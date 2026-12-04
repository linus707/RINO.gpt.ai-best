// 자료실 서버(cloud/worker.js) 침투 테스트 — AI 해커
// 진짜 Cloudflare 대신 메모리 R2 를 붙여 두고, 공격 요청이 막히는지/정상 요청이 되는지 확인해요. 추가 설치 불필요: node tests/cloud-worker.mjs
import worker, { firewallReset, signUrl, sniff, looksHostile } from '../cloud/worker.js';

const KEY = 'k'.repeat(40) + 'Q9x';
const ORIGIN = 'https://linuscompany.co.kr';
const SECRET_MARK = KEY; // 응답에 새면 안 되는 값
let pass = 0, fail = 0; const fails = [];
const ok = (name, cond, extra = '') => { if (cond) pass++; else { fail++; fails.push(`${name} ${extra}`); } };

// ── 메모리 R2 ──
function mkBucket() {
  const m = new Map();
  return {
    m,
    async put(k, body, opt = {}) { const buf = body instanceof Uint8Array ? body : new Uint8Array(await new Response(body).arrayBuffer()); m.set(k, { buf, customMetadata: opt.customMetadata || {}, httpMetadata: opt.httpMetadata || {} }); },
    async head(k) { const o = m.get(k); return o ? { key: k, size: o.buf.length, customMetadata: o.customMetadata } : null; },
    async get(k) { const o = m.get(k); return o ? { key: k, size: o.buf.length, customMetadata: o.customMetadata, body: new Response(o.buf).body } : null; },
    async delete(k) { m.delete(k); },
    async list({ prefix = '', limit = 1000 } = {}) { const objects = [...m.entries()].filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([k, o]) => ({ key: k, size: o.buf.length, customMetadata: o.customMetadata })); return { objects, truncated: false }; },
  };
}
const png = (extra = []) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...extra, ...new Array(64).fill(7)]);
const jpg = (extra = []) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, ...extra, ...new Array(64).fill(9), 0xff, 0xd9]);
const enc = (s) => new TextEncoder().encode(s);

let ipn = 0;
const call = async (env, path, { method = 'POST', headers = {}, body, ip, origin = ORIGIN, key = KEY, ct } = {}) => {
  const h = { 'CF-Connecting-IP': ip || `10.0.${(ipn++ >> 8) & 255}.${ipn & 255}`, ...headers };
  if (origin) h.Origin = origin;
  if (key !== null && !('x-cloud-key' in headers)) h['x-cloud-key'] = key;
  if (ct) h['content-type'] = ct;
  if (body && !h['Content-Length'] && !h['content-length']) h['content-length'] = String(body.length ?? new TextEncoder().encode(body).length);
  const res = await worker.fetch(new Request('https://cloud.test' + path, { method, headers: h, body: method === 'GET' ? undefined : body }), env, {});
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { s: res.status, j, text, h: res.headers };
};
const mkEnv = () => ({ CLOUD_KEY: KEY, BUCKET: mkBucket(), ALLOWED_ORIGIN: ORIGIN });
const up = (env, bytes, { type = 'image/png', name = 'a.png', folder = '트립', ip } = {}) => call(env, '/upload', { ct: type, body: bytes, headers: { 'x-name': encodeURIComponent(name), 'x-folder': encodeURIComponent(folder) }, ip });
const J = (o) => JSON.stringify(o);

// ═════ 1. 정상 사용 ═════
{
  firewallReset(); const env = mkEnv();
  const h = await call(env, '/health', { method: 'GET', origin: '', key: null }); ok('정상: health', h.s === 200 && h.j.cloud === true);
  ok('정상: health 가 비밀값을 안 보여줌', !h.text.includes(KEY));
  const r = await up(env, png(), { name: '여행 사진.png', folder: '트립' }); ok('정상: png 업로드', r.s === 200 && /^[0-9a-f]{32}$/.test(r.j.id), r.text);
  const id = r.j.id;
  const jp = await up(env, jpg(), { type: 'image/jpeg', name: 'x.jpg' }); ok('정상: jpeg 업로드', jp.s === 200);
  const th = await call(env, '/upload', { ct: 'image/jpeg', body: jpg(), headers: { 'x-thumb-of': id } }); ok('정상: 썸네일', th.s === 200);
  const l = await call(env, '/list', { ct: 'application/json', body: J({}) });
  ok('정상: 목록', l.s === 200 && l.j.items.length === 2 && l.j.items[0].view.startsWith('/f/'), l.text.slice(0, 200));
  const item = l.j.items.find((x) => x.id === id);
  ok('정상: 이름 복원', item && item.name === '여행 사진.png' && item.folder === '트립');
  const v = await call(env, item.view, { method: 'GET', origin: '', key: null }); ok('정상: 서명 주소로 이미지 열림', v.s === 200 && v.h.get('content-type') === 'image/png');
  ok('정상: 보안 헤더', v.h.get('x-content-type-options') === 'nosniff' && /sandbox/.test(v.h.get('content-security-policy') || ''));
  const t = await call(env, item.thumb, { method: 'GET', origin: '', key: null }); ok('정상: 썸네일 열림', t.s === 200 && t.h.get('content-type') === 'image/jpeg');
  const m = await call(env, '/meta', { ct: 'application/json', body: J({ id, name: '새 이름', tags: '파리, 에펠탑', folder: '포토' }) }); ok('정상: 이름·태그·폴더 변경', m.s === 200);
  const l2 = await call(env, '/list', { ct: 'application/json', body: J({}) }); const it2 = l2.j.items.find((x) => x.id === id);
  ok('정상: 변경 반영', it2.name === '새 이름' && it2.folder === '포토' && it2.tags.join() === '파리,에펠탑', J(it2));
  const noTag = await up(env, png([5]), { name: '태그없음.png', ip: '20.1.1.1' }); const l0 = await call(env, '/list', { ct: 'application/json', body: J({}) }); ok('정상: 태그를 안 쓰면 태그가 비어 있음', l0.j.items.find((x) => x.id === noTag.j.id).tags.length === 0);
  const d = await call(env, '/delete', { ct: 'application/json', body: J({ id }) }); ok('정상: 삭제(휴지통)', d.s === 200);
  const l3 = await call(env, '/list', { ct: 'application/json', body: J({}) }); ok('정상: 휴지통으로 가면 목록에서 빠짐', !l3.j.items.some((x) => x.id === id));
  const v2 = await call(env, item.view, { method: 'GET', origin: '', key: null }); ok('정상: 휴지통 파일은 보기 주소도 막힘', v2.s === 404);
  const l4 = await call(env, '/list', { ct: 'application/json', body: J({ trash: true }) }); ok('정상: 휴지통 목록', l4.j.items.some((x) => x.id === id));
  const rs = await call(env, '/restore', { ct: 'application/json', body: J({ id }) }); ok('정상: 복원', rs.s === 200);
  const us = await call(env, '/usage', { ct: 'application/json', body: J({}) }); ok('정상: 용량', us.s === 200 && us.j.count >= 2);
  // 휴지통 30일 정리
  await call(env, '/delete', { ct: 'application/json', body: J({ id }) });
  const k = [...env.BUCKET.m.keys()].find((x) => x.startsWith('o/' + id)); env.BUCKET.m.get(k).customMetadata.trashedAt = String(Date.now() - 31 * 86400000);
  env.BUCKET.list = async () => ({ objects: [...env.BUCKET.m.entries()].map(([key, o]) => ({ key, size: o.buf.length, customMetadata: o.customMetadata })), truncated: false });
  await worker.scheduled({}, env); ok('정상: 30일 지난 휴지통 파일 자동 삭제', ![...env.BUCKET.m.keys()].some((x) => x.includes(id)));
}

// ═════ 2. 인증 우회 시도 ═════
{
  firewallReset(); const env = mkEnv();
  for (const [name, key] of [['키 없음', null], ['빈 키', ''], ['틀린 키', 'wrong'], ['앞부분만 맞는 키', KEY.slice(0, 30)], ['키+덧붙임', KEY + 'x'], ['대소문자 변경', KEY.toUpperCase()], ['중간에 공백', KEY.slice(0, 20) + ' ' + KEY.slice(20)], ['SQL', "' OR '1'='1"], ['JSON 흉내', '{"$ne":null}'], ['매우 긴 키', 'a'.repeat(5000)]]) {
    const r = await call(env, '/list', { ct: 'application/json', body: '{}', key, ip: '9.9.9.' + Math.floor(Math.random() * 250) });
    ok(`인증: ${name} 거절`, r.s === 403 || r.s === 414 || r.s === 431, String(r.s));
  }
  for (const p of ['/list', '/upload', '/meta', '/delete', '/restore', '/usage']) { const r = await call(env, p, { ct: p === '/upload' ? 'image/png' : 'application/json', body: p === '/upload' ? png() : '{}', key: null }); ok(`인증: ${p} 키 없이 거절`, r.s === 403 || r.s === 415, String(r.s)); }
  ok('인증: 거절 응답에 비밀값 없음', !(await call(env, '/list', { ct: 'application/json', body: '{}', key: 'x' })).text.includes(KEY));
  const noSecret = await call({ BUCKET: mkBucket() }, '/list', { ct: 'application/json', body: '{}' }); ok('인증: 서버에 키가 설정 안 됐으면 503', noSecret.s === 503);
  const shortSecret = await call({ BUCKET: mkBucket(), CLOUD_KEY: 'short' }, '/list', { ct: 'application/json', body: '{}', key: 'short' }); ok('인증: 너무 짧은 서버 키는 거절(503)', shortSecret.s === 503);
}

// ═════ 3. 무차별 대입 → IP 차단 ═════
{
  firewallReset(); const env = mkEnv(); let blocked = 0, ip = '6.6.6.6';
  for (let i = 0; i < 12; i++) { const r = await call(env, '/list', { ct: 'application/json', body: '{}', key: 'guess' + i, ip }); if (r.j && r.j.error === 'blocked') blocked++; }
  ok('무차별 대입: 몇 번 틀리면 IP 차단', blocked >= 5, 'blocked=' + blocked);
  const good = await call(env, '/list', { ct: 'application/json', body: '{}', key: KEY, ip }); ok('무차별 대입: 차단된 IP 는 맞는 키로도 거절', good.s === 403 && good.j.error === 'blocked');
  const other = await call(env, '/list', { ct: 'application/json', body: '{}', key: KEY, ip: '7.7.7.7' }); ok('무차별 대입: 다른 IP 는 정상', other.s === 200);
}

// ═════ 4. 방화벽: 정찰·스캐너·경로 조작 ═════
{
  const paths = ['/.env', '/wp-admin/', '/admin.php', '/.git/config', '/../../etc/passwd', '/f/../../etc/passwd', '/f/%2e%2e%2f%2e%2e%2fetc%2fpasswd', '/o/abc.jpg', '/list/../usage', '/%00', '/list%00', '/phpmyadmin', '/actuator/health', '/cgi-bin/x', '//list', '/f//aaaa', '/upload/..%2fdelete', '/list?x=<script>alert(1)</script>', '/list?id=1 union select 1', '/f/${jndi:ldap://x}', '/backup.sql', '/config.yml', '/\\windows\\win.ini'];
  for (const p of paths) { firewallReset(); const env = mkEnv(); const r = await call(env, p, { method: 'GET', origin: '', key: KEY }); ok(`방화벽: ${p} 차단`, r.s >= 400 && r.s < 500, String(r.s)); ok(`방화벽: ${p} 내부 정보 없음`, !r.text.includes('BUCKET') && !r.text.includes(KEY)); }
  firewallReset(); let env = mkEnv();
  const ua = await call(env, '/health', { method: 'GET', origin: '', headers: { 'User-Agent': 'sqlmap/1.7' }, ip: '5.5.5.5' }); ok('방화벽: 스캐너 UA 차단', ua.s === 403);
  const after = await call(env, '/health', { method: 'GET', origin: '', ip: '5.5.5.5' }); ok('방화벽: 스캐너 IP 는 이후에도 차단', after.s === 403);
  for (const m of ['PUT', 'DELETE', 'PATCH', 'TRACE', 'CONNECT']) { try { const r = await call(env, '/list', { method: m, ct: 'application/json', body: undefined, ip: '4.4.4.' + m.length }); ok(`방화벽: ${m} 거절`, r.s >= 400, String(r.s)); } catch { ok(`방화벽: ${m} 거절`, true); } }
  const get = await call(env, '/upload', { method: 'GET', origin: '', key: KEY }); ok('방화벽: /upload 를 GET 으로 못 부름', get.s === 405);
  const longUrl = await call(env, '/list?' + 'a=b&'.repeat(400), { method: 'GET' }); ok('방화벽: 너무 긴 주소 거절', longUrl.s === 414);
}

// ═════ 5. 방화벽: Origin·형식·크기 ═════
{
  firewallReset(); const env = mkEnv();
  for (const [name, origin] of [['다른 사이트', 'https://evil.example'], ['비슷한 주소', 'https://linuscompany.co.kr.evil.com'], ['http 로 위장', 'http://linuscompany.co.kr'], ['null', 'null'], ['하위 도메인', 'https://a.linuscompany.co.kr'], ['없음', '']]) {
    const r = await call(env, '/list', { ct: 'application/json', body: '{}', origin }); ok(`Origin: ${name} 거절`, r.s === 403, String(r.s));
  }
  const cors = await call(env, '/list', { ct: 'application/json', body: '{}', origin: 'https://evil.example' }); ok('Origin: 응답이 악성 사이트를 허용 목록에 올리지 않음', cors.h.get('access-control-allow-origin') === ORIGIN);
  const opt = await call(env, '/upload', { method: 'OPTIONS', origin: ORIGIN, key: null }); ok('Origin: 사전 확인(OPTIONS) 정상', opt.s === 204 && /x-cloud-key/.test(opt.h.get('access-control-allow-headers')));
  const form = await call(env, '/list', { ct: 'application/x-www-form-urlencoded', body: 'a=1' }); ok('형식: JSON 아닌 본문 거절', form.s === 415);
  const text = await call(env, '/upload', { ct: 'text/html', body: enc('<script>alert(1)</script>') }); ok('형식: HTML 업로드 거절', text.s === 415);
  const svg = await call(env, '/upload', { ct: 'image/svg+xml', body: enc('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') }); ok('형식: SVG 업로드 거절', svg.s === 415);
  const nolen = await worker.fetch(new Request('https://cloud.test/list', { method: 'POST', headers: { Origin: ORIGIN, 'x-cloud-key': KEY, 'content-type': 'application/json', 'CF-Connecting-IP': '3.3.3.3' }, body: new ReadableStream({ start(c) { c.enqueue(enc('{}')); c.close(); } }), duplex: 'half' }), env, {}); ok('형식: 길이 없는 본문 거절', nolen.status === 411);
  const big = await call(env, '/list', { ct: 'application/json', body: 'x'.repeat(10000) }); ok('크기: JSON 본문 한도 초과 거절', big.s === 413);
  const lie = await call(env, '/list', { ct: 'application/json', body: '{"a":"' + 'x'.repeat(9000) + '"}', headers: { 'content-length': '10' } }); ok('크기: 길이를 속여도 거절', lie.s >= 400);
  const badj = await call(env, '/list', { ct: 'application/json', body: '{"a":' }); ok('형식: 깨진 JSON 거절', badj.s === 400);
  const arr = await call(env, '/list', { ct: 'application/json', body: '[1,2,3]' }); ok('형식: 배열 JSON 거절', arr.s === 400);
  const proto = await call(env, '/meta', { ct: 'application/json', body: '{"__proto__":{"x":1},"id":"zz"}' }); ok('주입: 프로토타입 오염 시도 거절', proto.s === 400);
}

// ═════ 6. 업로드 공격 ═════
{
  firewallReset(); const env = mkEnv();
  const cases = {
    'HTML 을 png 로 위장': [enc('<html><script>alert(1)</script></html>'), 'image/png'],
    'PHP 를 jpeg 로 위장': [enc('<?php system($_GET["c"]); ?>' + ' '.repeat(40)), 'image/jpeg'],
    '실행 파일(MZ)': [new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0, ...new Array(60).fill(1)]), 'image/png'],
    'ZIP(PK)': [new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, ...new Array(60).fill(2)]), 'image/png'],
    'PDF': [enc('%PDF-1.7 ' + 'x'.repeat(60)), 'image/png'],
    '타입은 png 인데 내용은 jpeg': [jpg(), 'image/png'],
    '타입은 jpeg 인데 내용은 png': [png(), 'image/jpeg'],
    '빈 파일': [new Uint8Array(0), 'image/png'],
    '너무 짧은 png 머리': [new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 'image/png'],
    '이미지 안에 script 숨김(폴리글랏)': [png([...enc('<script>alert(document.cookie)</script>')]), 'image/png'],
    '이미지 끝에 html 붙임': [new Uint8Array([...png(), ...enc('<html><body onload=alert(1)>')]), 'image/png'],
    'svg 를 jpeg 로 위장': [new Uint8Array([0xff, 0xd8, 0xff, ...enc('<svg onload=alert(1)>')]), 'image/jpeg'],
    'gif 에 js': [new Uint8Array([...enc('GIF89a'), ...enc('javascript:alert(1)'), ...new Array(40).fill(0)]), 'image/gif'],
  };
  for (const [name, [bytes, type]] of Object.entries(cases)) { const r = await call(env, '/upload', { ct: type, body: bytes, ip: '2.2.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250) }); ok(`업로드: ${name} 거절`, r.s >= 400 && r.s < 500, String(r.s) + ' ' + r.text.slice(0, 60)); }
  ok('업로드: 거절된 파일은 저장되지 않음', env.BUCKET.m.size === 0, 'size=' + env.BUCKET.m.size);
  const huge = await call(env, '/upload', { ct: 'image/png', body: new Uint8Array([...png(), ...new Uint8Array(13 * 1024 * 1024)]) }); ok('업로드: 12MB 초과 거절', huge.s === 413, String(huge.s));
  const wayHuge = await call(env, '/upload', { ct: 'image/png', body: new Uint8Array(1), headers: { 'content-length': String(500 * 1024 * 1024) } }); ok('업로드: 길이를 500MB 로 속여도 거절', wayHuge.s === 413);
  const ok1 = await up(env, png(), { name: '정상.png' }); ok('업로드: 정상 파일은 통과', ok1.s === 200);
  // 이름 공격: 경로·스크립트·제어문자·길이
  const nasty = ['../../etc/passwd', '<img src=x onerror=alert(1)>.png', 'a\r\nSet-Cookie: x=1.png', 'a\u0000b.png', '‮gpj.exe', 'x'.repeat(5000) + '.png', '`id`', "'; DROP TABLE x;--"];
  for (const n of nasty) {
    const r = await up(env, png(), { name: n, ip: '1.1.1.' + Math.floor(Math.random() * 250) });
    ok(`이름 공격 처리(${JSON.stringify(n).slice(0, 30)})`, r.s === 200 || r.s === 400);
    if (r.s === 200) { const k = [...env.BUCKET.m.keys()].find((x) => x.includes(r.j.id)); ok('이름 공격: 저장 경로에 사용자 입력이 안 들어감', /^o\/[0-9a-f]{32}\.png$/.test(k), k); const nm = decodeURIComponent(env.BUCKET.m.get(k).customMetadata.name); ok('이름 공격: 위험 문자 제거됨', !/[<>"'`\\/\u0000-\u001f]/.test(nm) && nm.length <= 80, nm.slice(0, 40)); }
  }
  const evilFolder = await up(env, png(), { folder: '../../admin', ip: '1.1.9.9' }); { const k = [...env.BUCKET.m.keys()].pop(); ok('폴더 이름 공격: 허용 목록 밖은 「기타」로', evilFolder.s === 200 && env.BUCKET.m.get(k).customMetadata.folder === '기타'); }
  const thFake = await call(env, '/upload', { ct: 'image/png', body: png(), headers: { 'x-thumb-of': 'a'.repeat(32) } }); ok('썸네일 공격: 없는 원본에 붙이기 거절', thFake.s === 400 || thFake.s === 404);
  const thBig = await call(env, '/upload', { ct: 'image/jpeg', body: new Uint8Array([...jpg(), ...new Uint8Array(500 * 1024)]), headers: { 'x-thumb-of': ok1.j.id } }); ok('썸네일 공격: 큰 파일 거절', thBig.s === 400);
  const thTraversal = await call(env, '/upload', { ct: 'image/jpeg', body: jpg(), headers: { 'x-thumb-of': '../../o/' + ok1.j.id } }); ok('썸네일 공격: 경로 조작 거절', thTraversal.s >= 400);
}

// ═════ 7. 서명 주소 공격 ═════
{
  firewallReset(); const env = mkEnv();
  const up1 = await up(env, png()); const id = up1.j.id; const other = await up(env, png([1]), { ip: '8.8.8.8' }); const id2 = other.j.id;
  const now = Math.floor(Date.now() / 1000);
  const good = await signUrl(env, id, false, now + 600);
  ok('서명: 정상 주소 열림', (await call(env, good, { method: 'GET', origin: '', key: null })).s === 200);
  const tamper = good.replace(/s=([0-9a-f])/, (m, c) => 's=' + (c === '0' ? '1' : '0'));
  ok('서명: 서명 한 글자 바꾸면 거절', (await call(env, tamper, { method: 'GET', origin: '', key: null, ip: '1.2.3.4' })).s === 403);
  ok('서명: 다른 파일 id 로 바꾸면 거절', (await call(env, good.replace(id, id2), { method: 'GET', origin: '', key: null, ip: '1.2.3.5' })).s === 403);
  ok('서명: 원본 서명을 썸네일에 쓰면 거절', (await call(env, good.replace('/f/' + id, '/f/' + id + '/t'), { method: 'GET', origin: '', key: null, ip: '1.2.3.6' })).s === 403);
  const expired = await signUrl(env, id, false, now - 5); ok('서명: 만료된 주소 거절', (await call(env, expired, { method: 'GET', origin: '', key: null, ip: '1.2.3.7' })).s === 403);
  const far = await signUrl(env, id, false, now + 86400 * 30); ok('서명: 비정상적으로 먼 만료일 거절', (await call(env, far, { method: 'GET', origin: '', key: null, ip: '1.2.3.8' })).s === 403);
  const bumped = good.replace(/e=\d+/, 'e=' + (now + 86000)); ok('서명: 만료 시각만 늘리면 거절', (await call(env, bumped, { method: 'GET', origin: '', key: null, ip: '1.2.3.9' })).s === 403);
  ok('서명: 서명 없이 거절', (await call(env, '/f/' + id, { method: 'GET', origin: '', key: null, ip: '1.2.4.1' })).s === 403);
  ok('서명: 빈 서명 거절', (await call(env, `/f/${id}?e=${now + 60}&s=`, { method: 'GET', origin: '', key: null, ip: '1.2.4.2' })).s === 403);
  ok('서명: 길이 다른 서명 거절', (await call(env, `/f/${id}?e=${now + 60}&s=abc`, { method: 'GET', origin: '', key: null, ip: '1.2.4.3' })).s === 403);
  const bad = await call(env, `/f/${id}?e=NaN&s=${'0'.repeat(64)}`, { method: 'GET', origin: '', key: null, ip: '1.2.4.4' }); ok('서명: NaN 만료 거절', bad.s === 403);
  const wrongKey = await signUrl({ CLOUD_KEY: 'z'.repeat(40) }, id, false, now + 600); ok('서명: 다른 키로 만든 서명 거절', (await call(env, wrongKey, { method: 'GET', origin: '', key: null, ip: '1.2.4.5' })).s === 403);
  const post = await call(env, good, { method: 'POST', ct: 'application/json', body: '{}', ip: '1.2.4.6' }); ok('서명: 보기 주소를 POST 로 못 씀', post.s === 405);
  // 휴지통 파일은 유효한 서명이어도 못 열림
  await call(env, '/delete', { ct: 'application/json', body: J({ id }) }); ok('서명: 휴지통 파일은 유효 서명도 거절', (await call(env, good, { method: 'GET', origin: '', key: null, ip: '1.2.4.7' })).s === 404);
  // 응답 헤더: 저장 형식이 위조돼도 이미지 형식만 내보냄
  const k = [...env.BUCKET.m.keys()].find((x) => x.includes(id2)); env.BUCKET.m.get(k).customMetadata.type = 'text/html';
  const g2 = await signUrl(env, id2, false, now + 600); ok('응답: 저장된 형식이 위조돼도 HTML 로 내보내지 않음', (await call(env, g2, { method: 'GET', origin: '', key: null, ip: '1.2.4.8' })).s === 404);
}

// ═════ 8. 변경 API 공격 ═════
{
  firewallReset(); const env = mkEnv(); const a = await up(env, png()); const id = a.j.id;
  for (const bad of ['', 'abc', '../x', id + 'x', id.toUpperCase(), '0'.repeat(32), '%2e%2e', '{"$ne":1}', id + '/t', 'a/b', null, 123, [id], { x: 1 }]) {
    const r = await call(env, '/delete', { ct: 'application/json', body: J({ id: bad }), ip: '11.1.' + Math.floor(Math.random() * 250) + '.1' }); ok(`변경: 이상한 id ${JSON.stringify(bad)} 거절`, r.s >= 400, String(r.s));
  }
  ok('변경: 이상한 id 로 기존 파일이 안 지워짐', env.BUCKET.m.size === 1);
  const huge = await call(env, '/meta', { ct: 'application/json', body: J({ id, name: 'n'.repeat(3000), tags: Array(500).fill('t').join(',') }) }); ok('변경: 이름·태그가 길어도 안전하게 잘림', huge.s === 200 || huge.s === 413);
  const l = await call(env, '/list', { ct: 'application/json', body: J({ cursor: '../../etc;DROP', prefix: '', trash: 'yes' }) }); ok('목록: 이상한 cursor·prefix 는 무시', l.s === 200 && l.j.items.length === 1);
  const pfx = await call(env, '/list', { ct: 'application/json', body: J({ prefix: 't/', limit: 100000 }) }); ok('목록: prefix 로 썸네일 폴더를 뒤질 수 없음', pfx.s === 200 && pfx.j.items.every((x) => /^[0-9a-f]{32}$/.test(x.id)));
}

// ═════ 9. 속도 제한 ═════
{
  firewallReset(); const env = mkEnv(); let limited = 0;
  for (let i = 0; i < 130; i++) { const r = await call(env, '/health', { method: 'GET', origin: '', key: null, ip: '12.0.0.1' }); if (r.s === 429) limited++; }
  ok('속도: 같은 IP 가 분당 90회를 넘기면 429', limited > 20, 'limited=' + limited);
  firewallReset(); let upl = 0;
  for (let i = 0; i < 60; i++) { const r = await up(env, png([i]), { ip: '12.0.0.2' }); if (r.s === 429) upl++; }
  ok('속도: 업로드는 분당 40개까지만', upl >= 15, 'limited=' + upl);
}

// ═════ 10. 용량 한도 ═════
{
  firewallReset(); const env = { ...mkEnv(), QUOTA_GB: '0.00001' };
  await up(env, new Uint8Array([...png(), ...new Uint8Array(20000)]), { ip: '13.0.0.1' });
  const r = await up(env, png([2]), { ip: '13.0.0.2' }); ok('용량: 한도를 넘으면 업로드 거절(507)', r.s === 507, String(r.s));
}

// ═════ 11. 응답 안전성 ═════
{
  firewallReset(); const env = mkEnv();
  const r = await call(env, '/health', { method: 'GET', origin: '' });
  for (const [h, re] of [['x-content-type-options', /nosniff/], ['x-frame-options', /DENY/], ['strict-transport-security', /max-age/], ['content-security-policy', /default-src 'none'/], ['referrer-policy', /no-referrer/]]) ok(`헤더: ${h}`, re.test(r.h.get(h) || ''));
  const e = await call(env, '/zzz', { method: 'GET', origin: '' }); ok('오류: 내부 구조(스택·경로)를 안 보여줌', !/at |\.js:|node_modules|BUCKET/.test(e.text));
  const boom = await worker.fetch(new Request('https://cloud.test/list', { method: 'POST', headers: { Origin: ORIGIN, 'x-cloud-key': KEY, 'content-type': 'application/json', 'content-length': '2', 'CF-Connecting-IP': '14.0.0.1' }, body: '{}' }), { CLOUD_KEY: KEY, BUCKET: { list: async () => { throw new Error('R2 secret path /root/x ' + KEY); } } }, {});
  const bt = await boom.text(); ok('오류: 내부 오류 때 비밀값·원인을 숨김', boom.status === 500 && !bt.includes(KEY) && !bt.includes('/root'));
  ok('단위: sniff 가 가짜 형식을 구분', sniff(enc('<svg xmlns="http://www.w3.org/2000/svg"/>')) === '' && sniff(png()) === 'image/png' && sniff(jpg()) === 'image/jpeg');
  ok('단위: looksHostile 이 숨은 스크립트를 잡음', looksHostile(enc('....<script>alert(1)</script>....')) && !looksHostile(jpg()));
}

console.log(`\n자료실 서버 침투 테스트: 통과 ${pass} / 실패 ${fail}`);
if (fail) { console.log('— 뚫린 곳 —\n' + fails.map((f) => ' ✗ ' + f).join('\n')); process.exit(1); }
console.log('모든 공격이 막혔고 정상 기능은 동작해요 ✅');

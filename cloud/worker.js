// Linus Company 자료실 서버 (Cloudflare Workers + R2)
// 사진·캡처 이미지를 비공개 버킷에 저장하고, 앱(linuscompany.co.kr)에서만 올리고·보고·지워요.
// 필요한 비밀값: CLOUD_KEY (32자 이상의 긴 무작위 문자열, 앱의 설정에도 같은 값을 넣어요)
// 선택값: ALLOWED_ORIGIN(쉼표로 여러 개), MAX_UPLOAD_MB(기본 12), QUOTA_GB(기본 9)
//
// 보안 구조 (바깥에서 안으로)
//  1) 방화벽: 정해진 주소·방식만 · 스캐너/탐색 주소 즉시 차단 · 허용 사이트(Origin)만 · 크기 제한 · 속도 제한 · 위반 누적 차단
//  2) 인증: 모든 API는 x-cloud-key 가 맞아야 해요(시간 일정한 비교, 틀리면 차단 누적). 이미지 보기 주소는 1시간짜리 서명 주소예요
//  3) 파일 검사: 진짜 이미지(JPEG·PNG·WebP·GIF)인지 앞부분 바이트로 확인, SVG·HTML·스크립트·실행 파일은 모두 거절
//  4) 저장 위치는 서버가 만든 무작위 이름만 써요(사용자가 보낸 이름은 경로에 절대 들어가지 않아요)
//  5) 내보낼 때: 저장해 둔 안전한 형식으로만 응답 + nosniff + 샌드박스 CSP + 다운로드 강제 옵션
// 외부 라이브러리 없이 WebCrypto만 써요.

const te = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, '0')).join('');
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const FOLDERS = ['트립', '슬립', '포토', '캡처', '기타'];
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const ID_RE = /^[0-9a-f]{32}$/;
const SIGN_TTL = 3600; // 이미지 보기 주소 유효 시간(초)

/* ---------- 방화벽 ---------- */
// 주소 → { 방식: 본문 최대 크기(바이트) }. 업로드 크기는 handle()에서 MAX_UPLOAD_MB 로 다시 확인해요.
export const ROUTES = {
  '/health': { GET: 0 },
  '/list': { POST: 4096 },
  '/upload': { POST: 64 * 1024 * 1024 },
  '/meta': { POST: 4096 },
  '/delete': { POST: 2048 },
  '/restore': { POST: 2048 },
  '/usage': { POST: 2048 },
};
const FILE_ROUTE = /^\/f\/[0-9a-f]{32}(\/t)?$/; // GET 만: 서명된 이미지 보기
const PROBE = /\.(php\d?|aspx?|jsp|cgi|env|git|svn|sql|bak|ini|ya?ml|log|sh|exe|dll)(\/|\?|$)|\/(wp-|wordpress|phpmyadmin|adminer|cgi-bin|vendor\/|actuator|\.well-known\/security)|\.\.|%2e%2e|%2f|%5c|\\|etc\/passwd|(<|%3c)script|union(\s|\+|%20)+select|\$\{jndi|\0|%00/i;
const BAD_UA = /sqlmap|nikto|nmap|masscan|zgrab|nuclei|dirbuster|gobuster|wpscan|acunetix|nessus|openvas|hydra|havij|fimap|burp|metasploit/i;
const STRIKE_LIMIT = 10, STRIKE_WINDOW = 600000, BAN_MS = 900000, RATE = 90, RATE_UP = 40;
const strikes = new Map(), bans = new Map(), hits = new Map();
const trim = (m, max = 2000, keep = 1000) => { if (m.size > max) for (const k of m.keys()) { m.delete(k); if (m.size < keep) break; } };
const ban = (ip, now = Date.now()) => { if (ip === 'x') return; bans.set(ip, now + BAN_MS); trim(bans); };
export function strike(ip, now = Date.now()) {
  if (ip === 'x') return;
  const a = (strikes.get(ip) || []).filter((t) => now - t < STRIKE_WINDOW);
  a.push(now); strikes.set(ip, a); trim(strikes);
  if (a.length >= STRIKE_LIMIT) { strikes.delete(ip); ban(ip, now); }
}
function throttled(key, limit, now = Date.now()) {
  const a = (hits.get(key) || []).filter((t) => now - t < 60000);
  a.push(now); hits.set(key, a); trim(hits);
  return a.length > limit;
}
export function firewallReset() { strikes.clear(); bans.clear(); hits.clear(); usageCache.v = null; }
// 통과면 null, 막으면 { status, error }
export function firewall(req, url, ip, okOrigin, now = Date.now()) {
  const until = bans.get(ip);
  if (until) { if (until > now) return { status: 403, error: 'blocked' }; bans.delete(ip); }
  const deny = (status, error) => { strike(ip, now); return { status, error }; };
  if (BAD_UA.test(req.headers.get('User-Agent') || '') || PROBE.test(url.pathname + url.search)) { ban(ip, now); return { status: 403, error: 'blocked' }; }
  if (req.url.length > 1024) return deny(414, 'too long');
  if (url.pathname.includes('//')) return deny(404, 'not found');
  const isFile = FILE_ROUTE.test(url.pathname);
  const route = isFile ? { GET: 0 } : ROUTES[url.pathname];
  if (!route) return deny(404, 'not found');
  if (req.method === 'OPTIONS') return throttled(`${ip}:o`, 120, now) ? { status: 429, error: 'slow down' } : null;
  if (!(req.method in route)) return deny(405, 'method not allowed');
  if (req.method === 'POST') {
    if (!okOrigin) return deny(403, 'forbidden');
    const ct = req.headers.get('Content-Type') || '';
    if (url.pathname === '/upload') { if (!/^image\/(jpeg|png|webp|gif)$/i.test(ct.split(';')[0].trim())) return deny(415, 'image only'); }
    else if (!/^application\/json\b/i.test(ct)) return deny(415, 'json only');
    const len = Number(req.headers.get('Content-Length'));
    if (!Number.isFinite(len) || len <= 0) return deny(411, 'length required');
    if (len > route.POST) return deny(413, 'too large');
  }
  if (throttled(ip, RATE, now)) return { status: 429, error: 'slow down' };
  if (url.pathname === '/upload' && throttled(`${ip}:u`, RATE_UP, now)) return { status: 429, error: 'slow down' };
  return null;
}
// 본문을 정해진 크기까지만 읽어요(길이를 속여도 한도를 넘는 순간 중단)
async function readCapped(req, max) {
  const parts = []; let n = 0;
  const rd = req.body && req.body.getReader();
  if (rd) for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await rd.cancel(); } catch {} return null; }
    parts.push(value);
  }
  const out = new Uint8Array(n); let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
}
async function readJson(req, max) {
  const b = await readCapped(req, max);
  if (!b) return { status: 413, error: 'too large' };
  try { const j = JSON.parse(new TextDecoder().decode(b)); if (j && typeof j === 'object' && !Array.isArray(j)) return { body: j }; } catch {}
  return { status: 400, error: 'bad request' };
}
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; sandbox",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'Permissions-Policy': 'interest-cohort=()',
};
function secure(res, cache) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SEC_HEADERS)) h.set(k, v);
  if (!h.has('Cache-Control')) h.set('Cache-Control', cache || 'no-store');
  return new Response(res.body, { status: res.status, headers: h });
}

/* ---------- 인증·서명 ---------- */
const sameKey = (a, b) => { // 길이와 무관하게 같은 시간이 걸리게 비교
  a = String(a || ''); b = String(b || '');
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length, 1); i++) d |= (a.charCodeAt(i % Math.max(a.length, 1)) || 0) ^ (b.charCodeAt(i % Math.max(b.length, 1)) || 0);
  return d === 0 && a.length > 0;
};
let _hk = null, _hkFor = '';
async function hmacKey(secret) {
  if (_hk && _hkFor === secret) return _hk;
  const base = await crypto.subtle.importKey('raw', te.encode(secret), 'HKDF', false, ['deriveKey']);
  _hk = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('linus-cloud-sign-v1'), info: te.encode('view-url') }, base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']);
  _hkFor = secret; return _hk;
}
export async function signUrl(env, id, thumb, exp) {
  const sig = hex(await crypto.subtle.sign('HMAC', await hmacKey(env.CLOUD_KEY), te.encode(`${id}.${thumb ? 't' : 'o'}.${exp}`)));
  return `/f/${id}${thumb ? '/t' : ''}?e=${exp}&s=${sig}`;
}
async function verifySigned(env, url, now) {
  const m = url.pathname.match(/^\/f\/([0-9a-f]{32})(\/t)?$/);
  const e = Number(url.searchParams.get('e')), s = String(url.searchParams.get('s') || '');
  if (!m || !Number.isFinite(e) || e * 1000 < now || e * 1000 > now + 86400000 * 2 || !/^[0-9a-f]{64}$/.test(s)) return null;
  const good = hex(await crypto.subtle.sign('HMAC', await hmacKey(env.CLOUD_KEY), te.encode(`${m[1]}.${m[2] ? 't' : 'o'}.${e}`)));
  return sameKey(good, s) ? { id: m[1], thumb: !!m[2] } : null;
}

/* ---------- 파일 검사 (앞부분 바이트로 진짜 이미지인지 확인) ---------- */
export function sniff(b) {
  if (b.length < 12) return '';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'image/gif';
  return '';
}
// 이미지 안에 스크립트·HTML 조각을 숨겨 넣은 파일(폴리글랏)도 거절해요
const SCRIPTY = /<\s*(script|html|svg|iframe|object|embed|body|img\s[^>]*onerror)|javascript:|<\?php|%PDF-|MZ\x90\x00/i;
export function looksHostile(b) {
  const head = new TextDecoder('latin1').decode(b.subarray(0, Math.min(b.length, 65536)));
  const tail = new TextDecoder('latin1').decode(b.subarray(Math.max(0, b.length - 4096)));
  return SCRIPTY.test(head) || SCRIPTY.test(tail);
}
const cleanName = (s) => Array.from(String(s || '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>"'`\\/:*?|]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 80).join('') || '이름 없음';
const cleanTags = (s) => String(s || '').split(/[,#\s]+/).filter(Boolean).map((t) => cleanName(t).replace(/\s/g, '')).filter(Boolean).slice(0, 8);
const folderOf = (f) => (FOLDERS.includes(f) ? f : '기타');

/* ---------- 용량 ---------- */
const usageCache = { v: null, t: 0 };
async function usage(env, now = Date.now()) {
  if (usageCache.v !== null && now - usageCache.t < 600000) return usageCache.v;
  let bytes = 0, count = 0, cursor;
  for (let i = 0; i < 20; i++) {
    const r = await env.BUCKET.list({ limit: 1000, cursor });
    for (const o of r.objects) { bytes += o.size; count++; }
    if (!r.truncated) break; cursor = r.cursor;
  }
  usageCache.v = { bytes, count }; usageCache.t = now; return usageCache.v;
}

/* ---------- 본 처리 ---------- */
const decode = (s) => { try { return decodeURIComponent(s); } catch { return ''; } };
function describe(o) {
  const m = o.customMetadata || {};
  return { id: o.key.split('/').pop().replace(/\.[a-z]+$/, ''), name: decode(m.name || ''), folder: m.folder || '기타', tags: decode(m.tags || '').split(',').filter(Boolean), type: m.type || '', size: Number(m.size) || o.size, at: Number(m.at) || 0, w: Number(m.w) || 0, h: Number(m.h) || 0, trashed: !!m.trashedAt, trashedAt: Number(m.trashedAt) || 0 };
}
async function findMain(env, id) { // 키 안에 확장자가 있어서 4가지 확장자만 확인해요
  for (const ext of Object.values(EXT)) { const k = `o/${id}.${ext}`; const h = await env.BUCKET.head(k); if (h) return { key: k, head: h }; }
  return null;
}

export default {
  async fetch(req, env, ctx) {
    try { return await handle(req, env, ctx); } catch { return secure(new Response('{"error":"failed"}', { status: 500, headers: { 'content-type': 'application/json' } })); }
  },
  async scheduled(_ev, env) { // 휴지통에 30일 넘은 파일 완전 삭제
    const cutoff = Date.now() - 30 * 86400000; let cursor;
    do {
      const r = await env.BUCKET.list({ limit: 1000, cursor, include: ['customMetadata'] });
      const kill = r.objects.filter((o) => Number(o.customMetadata && o.customMetadata.trashedAt) > 0 && Number(o.customMetadata.trashedAt) < cutoff);
      for (const o of kill) { await env.BUCKET.delete(o.key); const t = o.key.replace(/^o\//, 't/').replace(/\.[a-z]+$/, '.jpg'); await env.BUCKET.delete(t).catch(() => {}); }
      cursor = r.truncated ? r.cursor : undefined;
    } while (cursor);
    usageCache.v = null;
  },
};

async function handle(req, env, ctx, now = Date.now()) {
  const url = new URL(req.url);
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || 'https://linuscompany.co.kr').split(',').map((s) => s.trim());
  const okOrigin = allowed.includes(origin) || (env.ALLOW_LOCALHOST === '1' && /^http:\/\/localhost(:\d+)?$/.test(origin));
  const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : allowed[0], 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type, x-cloud-key, x-name, x-folder, x-tags, x-thumb-of, x-dims', 'Access-Control-Max-Age': '600' };
  const json = (obj, status = 200) => secure(new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...cors } }));
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  const fw = firewall(req, url, ip, okOrigin, now);
  if (fw) return json({ error: fw.error }, fw.status);
  if (req.method === 'OPTIONS') return secure(new Response(null, { status: 204, headers: cors }));
  const key = String(env.CLOUD_KEY || '').trim();
  if (key.length < 32) return json({ error: 'not configured' }, 503);
  env = { ...env, CLOUD_KEY: key };

  if (url.pathname === '/health') return secure(new Response(JSON.stringify({ ok: true, cloud: true, firewall: true, version: 1 }), { headers: { 'content-type': 'application/json', ...cors } }));

  // 서명된 이미지 보기 (키 없이도 열리지만, 서명이 맞고 1시간 안일 때만)
  if (FILE_ROUTE.test(url.pathname)) {
    const v = await verifySigned(env, url, now);
    if (!v) { strike(ip, now); return json({ error: 'forbidden' }, 403); }
    const f = await findMain(env, v.id);
    if (!f) return json({ error: 'not found' }, 404);
    if (f.head.customMetadata && f.head.customMetadata.trashedAt) return json({ error: 'not found' }, 404);
    const obj = v.thumb ? await env.BUCKET.get(`t/${v.id}.jpg`) : await env.BUCKET.get(f.key);
    if (!obj) return json({ error: 'not found' }, 404);
    const type = v.thumb ? 'image/jpeg' : (f.head.customMetadata && f.head.customMetadata.type) || 'application/octet-stream';
    if (!Object.keys(EXT).includes(type)) return json({ error: 'not found' }, 404);
    const nm = decode((f.head.customMetadata && f.head.customMetadata.name) || 'image').replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 80);
    const dl = url.searchParams.get('dl') === '1';
    return secure(new Response(obj.body, { headers: {
      'content-type': type, 'Content-Disposition': `${dl ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(nm)}`,
      'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'private, max-age=1800',
    } }), 'private, max-age=1800');
  }

  // 여기서부터는 모두 키가 필요해요
  if (!sameKey(req.headers.get('x-cloud-key') || '', env.CLOUD_KEY)) { strike(ip, now); strike(ip, now); return json({ error: 'forbidden' }, 403); }

  if (url.pathname === '/usage') {
    const u = await usage(env, now);
    return json({ ok: true, bytes: u.bytes, count: u.count, quotaBytes: quotaBytes(env) });
  }
  if (url.pathname === '/list') {
    const rb = await readJson(req, ROUTES['/list'].POST); if (rb.status) return json({ error: rb.error }, rb.status);
    const b = rb.body, cursor = typeof b.cursor === 'string' && /^[A-Za-z0-9_\-+=/.]{0,400}$/.test(b.cursor) ? b.cursor : undefined;
    const wantTrash = b.trash === true;
    const r = await env.BUCKET.list({ prefix: 'o/', limit: 200, cursor, include: ['customMetadata'] });
    const exp = Math.floor(now / 1000) + SIGN_TTL;
    const items = [];
    for (const o of r.objects) {
      const d = describe(o); if (d.trashed !== wantTrash || !ID_RE.test(d.id)) continue;
      items.push({ ...d, thumb: await signUrl(env, d.id, true, exp), view: await signUrl(env, d.id, false, exp) });
    }
    items.sort((a, c) => c.at - a.at);
    return json({ ok: true, items, cursor: r.truncated ? r.cursor : null, exp });
  }
  if (url.pathname === '/upload') {
    const max = Math.max(1, Math.min(32, Number(env.MAX_UPLOAD_MB) || 12)) * 1024 * 1024;
    const u = await usage(env, now);
    if (u.bytes > quotaBytes(env)) return json({ error: 'quota' }, 507);
    const buf = await readCapped(req, max);
    if (!buf) return json({ error: 'too large' }, 413);
    const type = sniff(buf);
    const claimed = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (!type || type !== claimed || looksHostile(buf)) { strike(ip, now); strike(ip, now); return json({ error: 'not an image' }, 415); }
    const thumbOf = req.headers.get('x-thumb-of');
    if (thumbOf) { // 썸네일: 이미 올라간 원본이 있어야 하고, 작은 JPEG 만 허용
      if (!ID_RE.test(thumbOf) || type !== 'image/jpeg' || buf.length > 400 * 1024) return json({ error: 'bad thumbnail' }, 400);
      if (!(await findMain(env, thumbOf))) return json({ error: 'not found' }, 404);
      await env.BUCKET.put(`t/${thumbOf}.jpg`, buf, { httpMetadata: { contentType: 'image/jpeg' } });
      usageCache.v = null; return json({ ok: true });
    }
    const id = randHex(16), ext = EXT[type];
    const dims = String(req.headers.get('x-dims') || '').match(/^(\d{1,5})x(\d{1,5})$/);
    await env.BUCKET.put(`o/${id}.${ext}`, buf, { httpMetadata: { contentType: type }, customMetadata: {
      name: encodeURIComponent(cleanName(decode(req.headers.get('x-name') || ''))), folder: folderOf(decode(req.headers.get('x-folder') || '')),
      tags: encodeURIComponent(cleanTags(decode(req.headers.get('x-tags') || '')).join(',')), type, size: String(buf.length), at: String(now), w: dims ? dims[1] : '0', h: dims ? dims[2] : '0',
    } });
    usageCache.v = null;
    return json({ ok: true, id });
  }
  const rb = await readJson(req, 4096); if (rb.status) return json({ error: rb.error }, rb.status);
  const id = rb.body.id;
  if (typeof id !== 'string' || !ID_RE.test(id)) return json({ error: 'bad id' }, 400); // 문자열이 아닌 값(배열·숫자·객체)은 거절
  const f = await findMain(env, id);
  if (!f) return json({ error: 'not found' }, 404);
  const m = { ...(f.head.customMetadata || {}) };
  if (url.pathname === '/meta') {
    if (typeof rb.body.name === 'string') m.name = encodeURIComponent(cleanName(rb.body.name));
    if (typeof rb.body.folder === 'string') m.folder = folderOf(rb.body.folder);
    if (typeof rb.body.tags === 'string') m.tags = encodeURIComponent(cleanTags(rb.body.tags).join(','));
  } else if (url.pathname === '/delete') m.trashedAt = String(now);
  else if (url.pathname === '/restore') delete m.trashedAt;
  const cur = await env.BUCKET.get(f.key);
  if (!cur) return json({ error: 'not found' }, 404);
  await env.BUCKET.put(f.key, cur.body, { httpMetadata: { contentType: m.type }, customMetadata: m });
  return json({ ok: true });
}
const quotaBytes = (env) => { const g = Number(env.QUOTA_GB); return (g > 0 && g < 1000 ? g : 9) * 1024 ** 3; };
export { handle as _handle };

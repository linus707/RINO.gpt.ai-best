// 맛집 지도(food-map) 테스트: 계산(core.js) + 실제 브라우저 화면
// 실행: node tests/food-map.mjs   (브라우저 부분은 Playwright·Chromium 필요. 계산만 보려면 끝에 --core)
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const C = require('../food-map/core.js');
let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log('✅', name); } catch (e) { failed++; console.log('❌', name, '\n  ', e.message); } };

// ── 1. 계산 ──
const HEAD = '나라,도시,지역,분류,종류,이름,메모,내평점,주소,위도,경도,구글맵,글링크,공개\n';
const load = (body) => C.toPlaces(C.parseCSV(HEAD + body));
const sample = C.toPlaces(C.parseCSV(readFileSync(path.join(ROOT, 'food-map/data/sample.csv'), 'utf8')));

await check('CSV: 따옴표·쉼표·줄바꿈', () => assert.deepEqual(C.parseCSV('\uFEFFa,b\r\n"x, ""y""","1\n2"'), [['a', 'b'], ['x, "y"', '1\n2']]));
await check('예시 데이터는 모두 읽혀요', () => { assert.equal(sample.places.length, 11); assert.deepEqual(sample.skipped, []); });
await check('좌표가 비거나 틀린 줄은 줄 번호와 함께 빠져요', () => {
  const r = load('일본,도쿄,긴자,맛집,라멘,A,,,,,,,,\n\n일본,도쿄,긴자,맛집,라멘,B,,,,999,1,,,\n일본,도쿄,,카페,,C,,,,35,139,,,\n');
  assert.deepEqual(r.skipped.map((s) => s.line), [2, 4]);
  assert.equal(r.places.length, 1); assert.equal(r.places[0].area, '그 외');
});
await check('공개 칸이 비공개면 숨겨요', () => assert.equal(load('일본,도쿄,긴자,맛집,라멘,A,,,,35,139,,,비공개').places.length, 0));
await check('위험한 링크는 버리고 구글맵 검색 주소를 만들어요', () => {
  const p = load('일본,도쿄,긴자,맛집,라멘,A,,,,35,139,javascript:alert(1),javascript:alert(1),').places[0];
  assert.match(p.map, /^https:\/\/www\.google\.com\/maps\/search\//); assert.equal(p.post, '');
});
await check('필수 칸이 없으면 알려줘요', () => assert.throws(() => C.toPlaces([['이름']]), /나라/));
await check('시트 주소 변환', () => {
  assert.equal(C.normalizeSheetUrl('https://docs.google.com/spreadsheets/d/abc/edit#gid=7'), 'https://docs.google.com/spreadsheets/d/abc/gviz/tq?tqx=out:csv&gid=7');
  assert.match(C.normalizeSheetUrl('https://docs.google.com/spreadsheets/d/e/xyz/pubhtml'), /\/pub\?output=csv$/);
  assert.equal(C.normalizeSheetUrl('https://evil.example/a.csv'), '');
});
await check('공유 주소는 왕복해도 같고, 없는 값은 버려요', () => {
  const s = { country: '일본', city: '오사카', area: '혼마치', cat: 'food', kind: '카레' };
  assert.deepEqual(C.readHash('#' + C.writeHash(s), sample.places), s);
  assert.equal(C.readHash('#country=일본&city=파리', sample.places).city, '');
});

await check('나라님 도쿄 모음 181곳이 모두 읽혀요', () => {
  const r = C.toPlaces(C.parseCSV(readFileSync(path.join(ROOT, 'food-map/data/tokyo-naraland.csv'), 'utf8')));
  assert.equal(r.places.length, 181); assert.deepEqual(r.skipped, []); assert.ok(r.places.every((p) => p.note && !p.rating));
});

await check('한 화면 맞추기: 모든 곳이 여백 안에 들어와요', () => {
  const v = C.fitView(sample.places, 1000, 600, 20, 15), c = C.project(v.lat, v.lng, v.zoom);
  for (const p of sample.places) { const q = C.project(p.lat, p.lng, v.zoom); assert.ok(Math.abs(q.x - c.x) <= 480.5 && Math.abs(q.y - c.y) <= 280.5, p.name); }
  assert.equal(C.fitView([sample.places[0]], 400, 400, 20, 15).zoom, 15);
});

// ── 2. 화면 ──
if (!process.argv.includes('--core')) {
  const { chromium } = require('playwright');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.csv': 'text/csv; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer(async (req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
    try { const buf = await readFile(path.join(ROOT, path.normalize(p))); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(buf); }
    catch { res.writeHead(404); res.end('nf'); }
  });
  await new Promise((r) => server.listen(0, r));
  const BASE = `http://localhost:${server.address().port}/food-map/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const open = async (hash = '', routes = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    ctx.setDefaultTimeout(5000);
    const page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', (e) => page.errs.push(String(e)));
    await page.addInitScript(() => { window.__v = []; document.addEventListener('securitypolicyviolation', (e) => window.__v.push(e.blockedURI)); });
    await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ status: 204 }));
    for (const [u, h] of Object.entries(routes)) await page.route(u, h);
    await page.goto(BASE + hash); await page.waitForFunction(() => !document.getElementById('status').textContent.includes('불러오고'));
    return page;
  };
  const chip = (page, name) => page.locator('#chips button', { hasText: name }).click();
  const title = (page) => page.locator('#list-title').textContent();

  await check('나라 → 도시 → 동네 → 뒤로, 주소창 공유', async () => {
    const page = await open();
    assert.equal(await title(page), '전세계 192곳');
    await chip(page, '일본'); assert.equal(await title(page), '일본 183곳');
    await chip(page, '도쿄'); await chip(page, '긴자'); assert.equal(await title(page), '긴자·츠키지 23곳');
    await page.click('[data-cat=cafe]'); assert.equal(await title(page), '긴자·츠키지 11곳');
    const shared = await open(new URL(page.url()).hash); assert.equal(await title(shared), '긴자·츠키지 11곳');
    await page.click('[data-back]'); await page.click('[data-back]'); assert.equal(await title(page), '전세계 94곳');
    assert.deepEqual(page.errs, []); assert.deepEqual(await page.evaluate(() => window.__v), []);
  });
  await check('핀 묶음 → 핀 누르기 → 카드 → 닫기', async () => {
    const page = await open(); assert.ok(await page.locator('.bubble').count() > 0);
    await chip(page, '이탈리아'); await page.locator('.pin').click();
    assert.match(await page.locator('#popup').innerText(), /산트 에우스타키오/);
    assert.equal(await page.locator('.row.on').count(), 1);
    await page.click('[data-close]'); assert.equal(await page.locator('#popup').isVisible(), false);
  });
  await check('종류 고르기, 지도에서 보기, 가로 넘침 없음', async () => {
    const page = await open(); await page.selectOption('#kind', '라멘'); assert.equal(await title(page), '전세계 20곳');
    await page.locator('[data-show]').last().click(); await page.waitForSelector('.pin.on');
    assert.ok(await page.locator('#popup').isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  });
  await check('허락받은 모음은 가게마다 출처가 보여요', async () => {
    const page = await open('#country=일본&city=도쿄');
    assert.equal(await page.locator('.row').count(), 181);
    assert.equal(await page.locator('.row .credit a[href="https://www.instagram.com/naraland.s2/"]').count(), 181);
    assert.match(await page.locator('#credits').textContent(), /허락을 받아/);
  });
  await check('시트 연결: HTML 주입 막기, 빠진 줄 안내, 실패 안내', async () => {
    const cfg = (await readFile(path.join(ROOT, 'food-map/config.js'), 'utf8')).replace("sheetCsvUrl: ''", "sheetCsvUrl: 'https://docs.google.com/spreadsheets/d/abc/edit#gid=0'");
    const routes = (r) => ({ '**/food-map/config.js': (x) => x.fulfill({ contentType: 'text/javascript; charset=utf-8', body: cfg }), 'https://docs.google.com/**': (x) => x.fulfill({ contentType: 'text/csv; charset=utf-8', headers: { 'access-control-allow-origin': '*' }, ...r }) });
    const page = await open('', routes({ body: HEAD + '일본,도쿄,긴자,맛집,라멘,<img src=x onerror=window.__x=1>,,,,35,139,,,\n일본,도쿄,긴자,맛집,라멘,B,,,,,,,,' }));
    assert.equal(await page.locator('.row img').count(), 0); assert.equal(await page.evaluate(() => window.__x), undefined);
    assert.match(await page.locator('#status').textContent(), /3번째 줄/); assert.equal(await page.locator('#sample-badge').isVisible(), false);
    const bad = await open('', routes({ status: 404, body: '' })); assert.match(await bad.locator('#status').textContent(), /404/); assert.equal(await title(bad), '전세계 181곳');
  });
  // 구글 지도: 가짜 구글 응답으로 확인해요 (실제 구글을 부르지 않아서 횟수를 쓰지 않아요)
  const FAKE = `(() => { class OverlayView { static preventMapHitsFrom() {} setMap(m) { if (m) { this.m = m; this.onAdd(); this.draw(); } else this.onRemove(); }
    getPanes() { return { overlayMouseTarget: this.m.el }; } getProjection() { return { fromLatLngToDivPixel: () => ({ x: 100, y: 200 }) }; } }
    class Map { constructor(el, o) { this.el = el; this.z = o.zoom; window.__g = this; } addListener(n, f) { this.f = f; } getZoom() { return this.z; } moveCamera(o) { this.cam = o; this.z = o.zoom; this.f(); } }
    window.google = { maps: { OverlayView, Map, LatLng: class {} } }; window.__foodMapReady(); })()`;
  const keyCfg = (await readFile(path.join(ROOT, 'food-map/config.js'), 'utf8')).replace(/googleMapsKey: '.*?'/, "googleMapsKey: 'TEST_KEY_TEST_KEY_TEST_KEY'");
  const google = (r) => ({ '**/food-map/config.js': (x) => x.fulfill({ contentType: 'text/javascript; charset=utf-8', body: keyCfg }), 'https://maps.googleapis.com/**': r });
  const fake = (x) => x.fulfill({ contentType: 'text/javascript', body: FAKE });
  await check('구글 지도: 핀·카드가 똑같이 돼요', async () => {
    const page = await open('#country=이탈리아', google(fake)); await page.locator('.gpin').click();
    assert.match(await page.locator('#popup').innerText(), /산트 에우스타키오/);
    assert.equal(await page.locator('.leaflet-pane').count(), 0); assert.ok((await page.evaluate(() => window.__g.cam.center.lat)) > 41);
    assert.deepEqual(page.errs, []); assert.deepEqual(await page.evaluate(() => window.__v), []);
  });
  await check('구글 지도: 키 오류·한도 초과·연결 실패면 무료 지도로 바뀌어요', async () => {
    for (const [r, act] of [[fake, () => window.gm_authFailure()], [fake, () => { const b = document.createElement('button'); b.className = 'dismissButton'; window.__g.el.append(b); }], [(x) => x.abort(), () => {}]]) {
      const page = await open('#country=이탈리아', google(r)); await page.evaluate(act);
      await page.locator('.leaflet-marker-icon .pin').click(); assert.ok(await page.locator('#popup').isVisible());
      assert.equal(await page.locator('.gpin').count(), 0); assert.deepEqual(page.errs, []);
    }
  });
  await browser.close(); server.close();
}
console.log(failed ? `\n실패 ${failed}개` : '\n모두 통과');
process.exit(failed ? 1 : 0);

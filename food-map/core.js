// 화면과 상관없는 계산만 모은 파일이에요 (CSV 읽기, 거르기, 핀 묶기, 주소 만들기).
// 브라우저에서는 window.FoodMapCore, 테스트(node)에서는 require 로 써요.
(function (root) {
  'use strict';

  const CATS = { food: '맛집', cafe: '카페/디저트' };

  function parseCSV(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    const s = String(text).replace(/^\uFEFF/, '');
    const endRow = () => { row.push(cell); rows.push(row); row = []; cell = ''; };
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') endRow();
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) endRow();
    return rows;
  }

  // 시트 주소를 CSV 주소로 바꿔요. 구글 시트가 아닌 주소는 받지 않아요.
  function normalizeSheetUrl(raw) {
    let u; try { u = new URL(String(raw || '').trim()); } catch { return ''; }
    if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com') return '';
    if (u.pathname.includes('/d/e/')) { // '웹에 게시' 주소
      u.pathname = u.pathname.replace(/\/pubhtml$/, '/pub'); u.searchParams.set('output', 'csv'); return u.href;
    }
    const m = u.pathname.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/);
    if (!m) return '';
    const gid = ((u.hash + '&' + u.search).match(/gid=(\d+)/) || [])[1] || '0';
    return `https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv&gid=${gid}`;
  }

  const safeUrl = (raw) => { // https 링크만 통과 (javascript: 같은 위험한 주소 차단)
    try { const u = new URL(String(raw || '').trim()); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
  };
  const mapUrl = (p) => safeUrl(p.map)
    || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.name, p.address || p.city].filter(Boolean).join(' '));

  // CSV → 맛집 목록. 쓸 수 없는 줄은 몇 번째 줄이 왜 빠졌는지 함께 돌려줘요.
  function toPlaces(rows) {
    const head = (rows[0] || []).map((h) => h.trim());
    const missing = ['나라', '도시', '분류', '이름', '위도', '경도'].filter((h) => !head.includes(h));
    if (missing.length) throw new Error(`시트 첫 줄에 '${missing.join("', '")}' 칸이 없어요.`);
    const places = [], skipped = [];
    rows.slice(1).forEach((r, i) => {
      if (!r.some((c) => c.trim())) return;
      const get = (k) => (r[head.indexOf(k)] || '').trim();
      if (/^(x|n|no|아니오|비공개|숨김)$/i.test(get('공개'))) return;
      const coord = (k, max) => { const v = get(k); const n = Number(v); return v && Number.isFinite(n) && Math.abs(n) <= max ? n : null; };
      const lat = coord('위도', 90), lng = coord('경도', 180);
      const cat = get('분류').startsWith('맛집') ? 'food' : /^(카페|디저트)/.test(get('분류')) ? 'cafe' : '';
      const why = !get('이름') ? '이름이 비었어요' : !get('나라') || !get('도시') ? '나라·도시가 비었어요'
        : !cat ? "분류는 '맛집' 또는 '카페'로 적어주세요" : lat === null || lng === null ? '위도·경도를 확인해주세요' : '';
      if (why) { skipped.push({ line: i + 2, why }); return; }
      const p = { id: places.length, country: get('나라'), city: get('도시'), area: get('지역') || '그 외', cat, kind: get('종류') || CATS[cat],
        name: get('이름'), note: get('메모'), rating: get('내평점'), address: get('주소'), lat, lng, map: get('구글맵'), post: safeUrl(get('글링크')) };
      p.map = mapUrl(p);
      places.push(p);
    });
    return { places, skipped };
  }

  // 지금 고른 조건에 맞는 곳만. ignore 에 적은 조건은 무시해요 (버튼 옆 개수를 셀 때 써요).
  const FIELDS = ['country', 'city', 'area', 'cat', 'kind'];
  const filterPlaces = (places, state, ignore = []) =>
    places.filter((p) => FIELDS.every((k) => ignore.includes(k) || !state[k] || p[k] === state[k]));

  // [이름, 개수] 목록, 많은 순
  function countBy(places, key) {
    const m = new Map();
    places.forEach((p) => m.set(p[key], (m.get(p[key]) || 0) + 1));
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
  }

  // 지역 버튼 줄에 지금 무엇을 보여줄지: 전세계 → 나라 → 도시 → 동네
  const levelOf = (state) => (!state.country ? 'country' : !state.city ? 'city' : 'area');

  // 주소창(#country=일본&city=도쿄)으로 지금 화면을 그대로 공유해요. 데이터에 없는 값은 버려요.
  function readHash(hash, places) {
    const q = new URLSearchParams(String(hash).replace(/^#/, ''));
    const state = {}; let pool = places;
    FIELDS.forEach((k) => {
      let v = q.get(k) || '';
      if ((k === 'city' && !state.country) || (k === 'area' && !state.city)) v = '';
      const hit = v ? pool.filter((p) => p[k] === v) : [];
      state[k] = hit.length ? v : '';
      if (hit.length) pool = hit;
    });
    return state;
  }
  function writeHash(state) {
    const q = new URLSearchParams();
    FIELDS.forEach((k) => { if (state[k]) q.set(k, state[k]); });
    return q.toString();
  }

  // 위도·경도 → 그 확대 수준의 픽셀 위치 (웹 지도 공통 계산법)
  function project(lat, lng, zoom) {
    const size = 256 * 2 ** zoom, sin = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
    return { x: (lng / 360 + 0.5) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
  }
  // 모든 곳이 한 화면에 들어오는 가운데 위치와 확대 수준
  function fitView(places, width, height, pad, maxZoom) {
    const pts = places.map((p) => project(p.lat, p.lng, 0));
    const x = pts.map((p) => p.x), y = pts.map((p) => p.y);
    const [x1, x2, y1, y2] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
    const room = (n) => Math.max(n - pad * 2, 40);
    const zoom = Math.min(maxZoom, Math.log2(room(width) / Math.max(x2 - x1, 1e-9)), Math.log2(room(height) / Math.max(y2 - y1, 1e-9)));
    const n = Math.PI * (1 - (y1 + y2) / 256);
    return { lat: Math.atan(Math.sinh(n)) * 180 / Math.PI, lng: ((x1 + x2) / 512 - 0.5) * 360, zoom: Math.max(0, Math.floor(zoom)) };
  }

  // 화면에서 가까운 핀끼리 묶기. points: [{x, y, place}] (픽셀)
  function cluster(points, radius) {
    const groups = [];
    points.forEach((pt) => {
      const g = groups.find((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < radius);
      if (g) g.places.push(pt.place); else groups.push({ x: pt.x, y: pt.y, places: [pt.place] });
    });
    return groups;
  }

  const api = { CATS, parseCSV, normalizeSheetUrl, safeUrl, toPlaces, filterPlaces, countBy, levelOf, readHash, writeHash, project, fitView, cluster };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FoodMapCore = api;
})(typeof window !== 'undefined' ? window : globalThis);

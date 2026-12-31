// 여행지 화면 안의 숙소 영역 — 예전 「숙소 지도」·「숙소 순위」를 새 디자인으로 섞었어요.
// ① 숙소 지도(동네 영역 점선·명소·번호 숙소, 누르면 숙소 카드) ② 추천 숙소 6곳(종합 점수 순) ③ 찜한 숙소 ④ 내 여행 저장
// 자료는 숙소 지도와 같은 구글 시트(CSV)를 그대로 읽어요. 찜·내 여행은 이 기기에만 저장돼요.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  const num = (v) => { const t = String(v ?? '').replace(/,/g, '').trim(); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
  const cu = (u) => esc(String(u).replace(/['()\\]/g, (c) => '%' + c.charCodeAt(0).toString(16)));
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const TMC = window.TRAVEL_MAP_CONFIG || {};
  const PALETTE = ['#b4472f', '#3b7a70', '#566688', '#a8660c', '#7d5a86', '#5f7d5c'];

  // ───────── 시트 읽기 (숙소 지도 app.js 와 같은 규칙) ─────────
  function parseCSV(text) {
    const rows = []; let row = []; let cell = ''; let q = false; text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim());
    return rows.filter((r) => r.some((v) => v.trim() !== '')).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }
  const okLL = (p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
  function poly(s) {
    if (!s) return null;
    try {
      if (s.trim().startsWith('[')) { let a = JSON.parse(s); while (Array.isArray(a[0]) && Array.isArray(a[0][0])) a = a[0]; const p = a.map((x) => [Number(x[1]), Number(x[0])]); return p.length >= 3 && p.every(okLL) ? p : null; }
      const p = s.split(/[;/\n]/).map((x) => x.split(',').map(Number)).filter((x) => x.length === 2); return p.length >= 3 && p.every(okLL) ? p : null;
    } catch { return null; }
  }
  function model(rows) {
    const areas = new Map(), hotels = [], marks = [];
    const ensure = (n) => { if (n && !areas.has(n)) areas.set(n, { name: n, desc: '', polygon: null, color: '' }); return areas.get(n); };
    rows.forEach((r) => {
      const t = r['구분'], ar = r['동네'];
      if (t === '제목') return;
      if (t === '동네') { Object.assign(ensure(ar || r['이름']), { desc: r['한줄소개'], polygon: poly(r['영역좌표']), color: /^#[0-9a-f]{6}$/i.test(r['색상'] || '') ? r['색상'] : '' }); return; }
      const lat = num(r['위도']), lng = num(r['경도']); if (lat === null || lng === null || !okLL([lat, lng])) return;
      ensure(ar);
      if (t === '명소') marks.push({ name: r['이름'], lat, lng });
      else if (t === '호텔' || !t) hotels.push({
        area: ar, lat, lng, name: r['이름'], en: r['영문이름'] || '', no: r['번호'] || String(hotels.length + 1), kind: r['유형'] || '호텔', stars: num(r['성급']),
        tags: (r['태그'] || '').split(/[,#·]/).map((x) => x.trim()).filter(Boolean),
        rating: num(r['아고다평점'] || r['평점']), reviews: num(r['아고다후기수'] || r['후기수']), gRating: num(r['구글평점']), gReviews: num(r['구글후기수']),
        walk: r['역까지'], price: r['가격'], photo: safeUrl(r['사진']), agoda: safeUrl(r['아고다']), trip: safeUrl(r['트립닷컴']), rakuten: safeUrl(r['라쿠텐']), gUrl: safeUrl(r['구글맵']),
        desc: r['한줄소개'], good: r['장점'], bad: r['아쉬운점'], forWho: r['추천대상'], cin: r['체크인'], cout: r['체크아웃'],
      });
    });
    const list = [...areas.values()]; list.forEach((a, i) => { if (!a.color) a.color = PALETTE[i % PALETTE.length]; });
    hotels.forEach((h) => { h.color = (areas.get(h.area) || {}).color || PALETTE[0]; h.score = score(h); h.key = (h.en || h.name).toLowerCase().replace(/\s+/g, '-'); });
    return { areas: list, hotels, marks };
  }
  // 종합 점수 — 숙소 순위(ranking.js)와 같은 공식: 후기가 적으면 평균(8.0) 쪽으로 당겨요
  function score(h) {
    const sh = (s, n) => (s == null ? null : ((n || 0) * s + 300 * 8) / ((n || 0) + 300));
    const p = [sh(h.rating, h.reviews), sh(h.gRating != null ? h.gRating * 2 : null, h.gReviews)].filter((x) => x != null);
    return p.length ? p.reduce((a, b) => a + b, 0) / p.length : null;
  }
  const normSheet = (u) => { const m = u.match(/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})\/(edit|view)/); if (m) { const g = (u.match(/[#&?]gid=(\d+)/) || [])[1] || '0'; return `https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv&gid=${g}`; } return u; };
  function sheetOf(c) {
    if (!c.map) return '';
    let s = ''; try { s = new URL(c.map, location.href).searchParams.get('sheet') || ''; } catch {}
    s = s || TMC.sheetCsvUrl || ''; return s ? normSheet(s) : '../travel-map/data/sample.csv';
  }
  const cache = {};
  async function load(c) {
    const u = sheetOf(c); if (!u) return null;
    if (!cache[u]) cache[u] = fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => model(parseCSV(t))).catch(() => null);
    return cache[u];
  }

  // ───────── 찜 · 내 여행 (이 기기 저장) ─────────
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || '[]'); localStorage.setItem(k, JSON.stringify(v)); } catch { return []; } };
  const wish = () => LS('travel-wish'), trips = () => LS('travel-trips');
  const wished = (cid, key) => wish().some((w) => w.city === cid && w.key === key);
  function toggleWish(cid, h) {
    let w = wish(); const on = wished(cid, h.key);
    w = on ? w.filter((x) => !(x.city === cid && x.key === h.key)) : w.concat([{ city: cid, key: h.key, name: h.name, area: h.area, photo: h.photo, score: h.score, rating: h.rating, walk: h.walk, link: h.agoda || h.trip || h.rakuten || '', at: Date.now() }]);
    LS('travel-wish', w); toast(on ? '찜을 뺐어요' : '찜했어요 ♡'); return !on;
  }

  // ───────── 그리기 ─────────
  let C = null, M = null, map = null, layer = null, mk = new Map(), area = '전체';
  const leafletOK = () => !!window.L;
  function section() {
    const box = $('stay'); if (!box) return;
    const mbox = $('stay-map');
    // 도시를 바꾸면 지도 칸을 새로 만드니, 예전 지도는 정리해요
    if (map) { map.remove(); map = null; layer = null; }
    if (!C.map) { mbox.hidden = true; mbox.innerHTML = ''; box.innerHTML = `<div class="st-head"><h2>${esc(C.name)} 숙소</h2></div><div class="st-empty"><b>${esc(C.name)} 추천 숙소는 준비 중이에요</b><small>지도에서 호텔·동네를 직접 찾아볼 수 있어요</small><a class="btn blue sm" href="../travel-map/?q=${encodeURIComponent(C.name)}">지도에서 찾기</a></div>`; renderWish(); return; }
    mbox.hidden = false;
    box.innerHTML = `<div class="st-head"><h2>${esc(C.name)} 추천 숙소</h2><a class="st-link" href="${esc(C.map.replace(/#.*$/, '') + '#ranking')}">전체 순위 →</a></div>
      <div class="st-areas" id="st-areas"></div>
      <ol class="st-rank" id="st-rank"></ol>`;
    mbox.innerHTML = `<div class="st-head"><h2>숙소 지도</h2><a class="st-link" href="${esc(C.map)}">전체 지도 →</a></div>
      <div class="st-map"><div id="st-map"></div><div class="st-load" id="st-load">숙소를 불러오는 중…</div></div>`;
    const at = C; load(C).then((m) => { if (C !== at || !$('st-load')) return; M = m; if (!m || !m.hotels.length) { $('st-load').textContent = '숙소 자료를 불러오지 못했어요. 전체 지도에서 확인해 주세요.'; return; } $('st-load').remove(); area = '전체'; drawAreas(); drawMap(); drawRank(); });
    renderWish();
  }
  function drawAreas() {
    $('st-areas').innerHTML = ['전체', ...M.areas.map((a) => a.name)].map((n) => { const a = M.areas.find((x) => x.name === n); return `<button type="button" class="${n === area ? 'on' : ''}" data-a="${esc(n)}">${a ? `<i style="background:${a.color}"></i>` : ''}${esc(n)}</button>`; }).join('');
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('#st-areas button'); if (!b) return; area = b.dataset.a; drawAreas(); drawMap(); drawRank(); });
  const vis = () => M.hotels.filter((h) => area === '전체' || h.area === area);
  function drawMap() {
    if (!leafletOK()) { $('st-map').innerHTML = '<p class="st-note">지도를 불러오지 못했어요</p>'; return; }
    if (!map) {
      map = L.map('st-map', { zoomControl: false, attributionControl: true, scrollWheelZoom: false, tap: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      layer = L.layerGroup().addTo(map);
    } else { map.invalidateSize(); }
    layer.clearLayers(); mk = new Map(); const b = L.latLngBounds([]);
    M.areas.filter((a) => a.polygon && (area === '전체' || a.name === area)).forEach((a) => { const p = L.polygon(a.polygon, { color: a.color, weight: 2, dashArray: '6 6', fillColor: a.color, fillOpacity: 0.1 }).addTo(layer); p.on('click', () => { area = a.name; drawAreas(); drawMap(); drawRank(); }); b.extend(p.getBounds()); });
    M.marks.forEach((l) => { L.marker([l.lat, l.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: null, iconAnchor: [8, 10], html: `<div class="st-mark">★ ${esc(l.name)}</div>` }) }).addTo(layer); });
    vis().forEach((h) => { const m = L.marker([h.lat, h.lng], { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="st-pin" style="--c:${h.color}">${esc(h.no)}</div>` }) }).addTo(layer); m.on('click', () => openHotel(h)); mk.set(h, m); b.extend([h.lat, h.lng]); });
    if (b.isValid()) map.fitBounds(b, { padding: [26, 26], maxZoom: 16 });
  }
  const stock = (u) => /^https:\/\/images\.unsplash\.com\//.test(u || ''); // 실제 숙소가 아닌 예시 사진
  function drawRank() {
    const list = vis().slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 6);
    $('st-rank').innerHTML = list.map((h, i) => `<li><button type="button" class="st-row" data-k="${esc(h.key)}">
      <span class="st-ph"${h.photo ? ` style="background-image:url('${cu(h.photo)}')"` : ''}><i>${i + 1}</i>${stock(h.photo) ? '<u>예시 사진</u>' : ''}</span>
      <small>${esc(h.area)} · ${esc(h.walk || h.kind)}</small><b>${esc(h.name)}</b>
      <span class="st-sc">${h.score != null ? `<em>★ ${h.score.toFixed(1)}</em>` : ''}${h.reviews ? `<span>아고다 후기 ${fmt(h.reviews)}개</span>` : ''}</span>${h.price ? `<strong>${esc(h.price)}</strong>` : ''}</button>
      <button type="button" class="st-heart${wished(C.id, h.key) ? ' on' : ''}" data-w="${esc(h.key)}" aria-label="찜">♡</button></li>`).join('') || '<li class="st-note">이 동네에 숙소가 없어요</li>';
  }
  document.addEventListener('click', (e) => {
    const r = e.target.closest('.st-row'); if (r && M) { const h = M.hotels.find((x) => x.key === r.dataset.k); if (h) openHotel(h); return; }
    const w = e.target.closest('[data-w]'); if (w && M) { const h = M.hotels.find((x) => x.key === w.dataset.w); if (h) { const on = toggleWish(C.id, h); document.querySelectorAll(`[data-w="${CSS.escape(h.key)}"]`).forEach((x) => x.classList.toggle('on', on)); renderWish(); } }
  });

  // 숙소 카드(아래에서 올라오는 시트)
  function openHotel(h) {
    const st = window.__travelStay || {};
    const ag = h.agoda ? h.agoda + (st.checkIn ? (h.agoda.includes('?') ? '&' : '?') + `checkIn=${st.checkIn}&checkOut=${st.checkOut}&adults=${st.adults}` : '') : '';
    const links = [[ag, '아고다'], [h.trip, '트립닷컴'], [h.rakuten, '라쿠텐'], [h.gUrl, '구글 지도']].filter((x) => x[0]);
    $('hs-body').innerHTML = `<div class="hs-img"${h.photo ? ` style="background-image:url('${cu(h.photo)}')"` : ''}><span>${esc(h.area)}</span>${stock(h.photo) ? '<u>예시 사진</u>' : ''}<button type="button" class="st-heart big${wished(C.id, h.key) ? ' on' : ''}" data-w="${esc(h.key)}" aria-label="찜">♡</button></div>
      <h3>${esc(h.no)}. ${esc(h.name)}</h3><p class="hs-en">${esc(h.en)}${h.stars ? ' · ' + '★'.repeat(Math.min(5, h.stars)) : ''}</p>
      <dl class="hs-grid"><div><dt>종합</dt><dd>${h.score != null ? h.score.toFixed(1) : '-'}</dd></div><div><dt>아고다</dt><dd>${h.rating ?? '-'}<small>${h.reviews ? ' ' + fmt(h.reviews) : ''}</small></dd></div><div><dt>구글</dt><dd>${h.gRating ?? '-'}<small>${h.gReviews ? ' ' + fmt(h.gReviews) : ''}</small></dd></div><div><dt>역까지</dt><dd>${esc(h.walk || '-')}</dd></div></dl>
      ${h.desc ? `<p class="hs-desc">${esc(h.desc)}</p>` : ''}
      ${h.good ? `<p class="hs-gb"><b>👍</b>${esc(h.good)}</p>` : ''}${h.bad ? `<p class="hs-gb"><b>👀</b>${esc(h.bad)}</p>` : ''}${h.forWho ? `<p class="hs-gb"><b>🙋</b>${esc(h.forWho)}</p>` : ''}
      ${h.tags.length ? `<p class="hs-tags">${h.tags.map((t) => '#' + esc(t)).join(' ')}</p>` : ''}
      <div class="hs-btns">${links.map((l, i) => `<a class="${i ? '' : 'main'}" href="${esc(l[0])}" target="_blank" rel="noopener sponsored">${l[1]}${i ? '' : ' 가격 보기'}</a>`).join('') || `<a class="main" href="${esc(C.map)}">숙소 지도에서 보기</a>`}</div>
      <p class="hs-disc">${esc(TMC.disclosure || '예약 링크는 제휴 링크일 수 있어요. 가격은 같아요.')}</p>`;
    $('hs').hidden = false; $('hs-bg').hidden = false; requestAnimationFrame(() => $('hs').classList.add('on'));
    if (map && mk.get(h)) map.panTo([h.lat, h.lng]);
  }
  function closeHotel() { $('hs').classList.remove('on'); $('hs-bg').hidden = true; setTimeout(() => { $('hs').hidden = true; }, 250); }

  // 찜한 숙소
  function renderWish() {
    const box = $('wish'); if (!box) return; const w = wish();
    $('wish-n').textContent = w.length ? w.length : '';
    box.innerHTML = w.length ? w.slice().sort((a, b) => b.at - a.at).map((x) => { const c = (window.__travelHome && window.__travelHome.city(x.city)) || {}; return `<div class="wc"><div class="wc-ph"${x.photo ? ` style="background-image:url('${cu(x.photo)}')"` : ''}><button type="button" class="st-heart on" data-unw="${esc(x.city + '|' + x.key)}" aria-label="찜 빼기">♡</button></div><b>${esc(x.name)}</b><small>${esc(c.name || '')} · ${esc(x.area || '')}</small><em>${x.score ? '종합 ' + Number(x.score).toFixed(1) : ''}${x.walk ? ' · ' + esc(x.walk) : ''}</em>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener sponsored">가격 보기</a>` : ''}</div>`; }).join('')
      : '<p class="st-note">숙소 순위·지도에서 ♡를 누르면 여기에 모여요. 이 기기에만 저장돼요.</p>';
  }
  document.addEventListener('click', (e) => { const u = e.target.closest('[data-unw]'); if (!u) return; const [cid, key] = u.dataset.unw.split('|'); LS('travel-wish', wish().filter((x) => !(x.city === cid && x.key === key))); renderWish(); if (M && C && C.id === cid) drawRank(); });

  // 내 여행 저장
  const nights = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
  function renderTrips() {
    const t = trips(), box = $('mytrips'); if (!box) return;
    box.innerHTML = t.map((x) => { const c = (window.__travelHome && window.__travelHome.city(x.city)) || {}; return `<button type="button" class="tp" data-trip="${esc(x.id)}"><b>${esc(c.name || x.city)}</b><small>${esc(x.start.slice(5).replace('-', '/'))} – ${esc(x.end.slice(5).replace('-', '/'))} · ${nights(x.start, x.end)}박</small></button>`; }).join('');
    const cur = C && t.find((x) => x.city === C.id), d = $('s-date-t');
    if (d) d.textContent = cur ? `${cur.start.slice(5).replace('-', '.')} - ${cur.end.slice(5).replace('-', '.')} · ${nights(cur.start, cur.end)}박` : '날짜 정하기';
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#trip-add,#s-date')) { openTrip(); return; }
    const t = e.target.closest('[data-trip]'); if (t) { const x = trips().find((v) => v.id === t.dataset.trip); if (x) { window.__travelHome.pick(x.city); window.__travelHome.show('pass'); } }
  });
  function openTrip(edit) {
    const t = new Date(); t.setDate(t.getDate() + 14); const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const ex = trips().find((x) => x.city === C.id);
    const a = (ex && ex.start) || iso(t), b = (ex && ex.end) || iso(new Date(t.getTime() + 3 * 864e5));
    $('hs-body').innerHTML = `<h3>${esc(C.name)} 여행 저장</h3><p class="hs-en">날짜를 넣으면 여행 카드와 숙소 가격 버튼에 들어가요. 이 기기에만 저장돼요.</p>
      <div class="tr-f"><label>출발<input type="date" id="tr-a" value="${a}"></label><label>돌아옴<input type="date" id="tr-b" value="${b}"></label><label>인원<select id="tr-n">${[1, 2, 3, 4, 5, 6].map((n) => `<option${n === ((ex && ex.adults) || 2) ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <div class="hs-btns">${ex ? '<a href="#" id="tr-del">이 여행 지우기</a>' : ''}<a href="#" class="main" id="tr-save">저장</a></div>`;
    $('hs').hidden = false; $('hs-bg').hidden = false; requestAnimationFrame(() => $('hs').classList.add('on'));
  }
  document.addEventListener('click', (e) => {
    if (e.target.id === 'tr-save') { e.preventDefault(); const a = $('tr-a').value, b = $('tr-b').value; if (!a || !b || b <= a) { toast('돌아오는 날은 출발 다음 날 이후로 골라 주세요'); return; }
      const list = trips().filter((x) => x.city !== C.id).concat([{ id: C.id + '-' + Date.now().toString(36), city: C.id, start: a, end: b, adults: Number($('tr-n').value) || 2 }]).sort((x, y) => x.start.localeCompare(y.start));
      LS('travel-trips', list); window.__travelStay = { checkIn: a, checkOut: b, adults: Number($('tr-n').value) || 2 }; closeHotel(); renderTrips(); toast('내 여행에 저장했어요'); }
    if (e.target.id === 'tr-del') { e.preventDefault(); LS('travel-trips', trips().filter((x) => x.city !== C.id)); closeHotel(); renderTrips(); toast('여행을 지웠어요'); }
  });
  // 사이트 전체 동기화: 찜한 숙소·내 여행을 다른 기기와 맞춰요
  if (window.RinoSync) RinoSync.init({ 'travel-wish': {}, 'travel-trips': {} }, { onChange: () => { try { renderWish(); renderTrips(); } catch (e) {} } });
  let tt = 0; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800); }
  $('hs-bg').addEventListener('click', closeHotel); $('hs-x').addEventListener('click', closeHotel);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('hs').hidden) closeHotel(); });

  window.TravelStay = {
    city(c) { C = c; M = null; const ex = trips().find((x) => x.city === c.id); window.__travelStay = ex ? { checkIn: ex.start, checkOut: ex.end, adults: ex.adults || 2 } : window.__travelStay; renderTrips(); section(); },
    trip(cid) { return trips().find((x) => x.city === cid) || null; },
    wishOf(cid) { return wish().filter((x) => x.city === cid); },
  };
})();

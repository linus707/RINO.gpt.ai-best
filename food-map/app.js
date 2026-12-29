// 화면을 그리는 파일이에요. 계산은 core.js, 문구·설정은 config.js 에 있어요.
(function () {
  'use strict';
  const C = window.FoodMapCore, CFG = window.FOOD_MAP_CONFIG;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LABEL_ZOOM = 15;     // 이만큼 확대하면 핀 옆에 가게 이름이 나와요
  const CLUSTER_RADIUS = 40; // 이 픽셀보다 가까운 핀은 숫자 하나로 묶어요

  let places = [], skipped = [], state = {}, selected = null;
  const emoji = (kind, cat) => CFG.emojis[kind] || (cat === 'cafe' ? '☕' : '🍽️');
  const visible = () => C.filterPlaces(places, state);

  // ── 지도 ──
  const map = L.map('map', { minZoom: 0, zoomSnap: 0.5, worldCopyJump: true }).setView([25, 60], 2);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const pins = L.layerGroup().addTo(map);

  function pin(p) {
    const on = p.id === selected, size = on ? 40 : 30;
    const icon = L.divIcon({ className: '', iconSize: [size, size], iconAnchor: [size / 2, size],
      html: `<span class="pin ${p.cat}${on ? ' on' : ''}"><i>${emoji(p.kind, p.cat)}</i></span><span class="pin-label">${esc(p.name)}</span>` });
    return L.marker([p.lat, p.lng], { icon, alt: p.name, title: p.name, zIndexOffset: on ? 1000 : 0 }).on('click', () => select(p.id));
  }
  function bubble(group) {
    const bounds = L.latLngBounds(group.places.map((p) => [p.lat, p.lng]));
    const icon = L.divIcon({ className: '', iconSize: [40, 40], html: `<span class="bubble">${group.places.length}</span>` });
    return L.marker(bounds.getCenter(), { icon, alt: `${group.places.length}곳 묶음, 눌러서 확대` })
      .on('click', () => map.fitBounds(bounds, { padding: [60, 60], maxZoom: 17 }));
  }
  function drawPins() {
    const zoom = map.getZoom();
    $('map').classList.toggle('labels', zoom >= LABEL_ZOOM);
    pins.clearLayers();
    const shown = visible(), chosen = shown.find((p) => p.id === selected);
    const pts = shown.filter((p) => p !== chosen).map((p) => ({ ...map.project([p.lat, p.lng], zoom), place: p }));
    // 많이 확대하면 묶지 않아요 (거의 같은 자리에 있는 가게도 하나씩 누를 수 있게)
    C.cluster(pts, zoom >= 17 ? 0 : CLUSTER_RADIUS).forEach((g) => (g.places.length > 1 ? bubble(g) : pin(g.places[0])).addTo(pins));
    if (chosen) pin(chosen).addTo(pins);
  }
  map.on('zoomend', drawPins);

  function fitMap() {
    const shown = visible(); if (!shown.length) return;
    map.fitBounds(L.latLngBounds(shown.map((p) => [p.lat, p.lng])), { padding: state.country ? [44, 44] : [20, 20], maxZoom: 15, animate: false });
  }

  // ── 고르기 ──
  function select(id) { selected = id; drawPins(); drawPopup(); markRow(); }
  function change(patch) {
    state = { ...state, ...patch };
    // 분류나 지역을 바꿔서 그 종류가 하나도 없으면 종류 선택을 풀어요
    if (state.kind && !visible().length) state.kind = '';
    if (!visible().some((p) => p.id === selected)) selected = null;
    const hash = C.writeHash(state);
    history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search);
    render();
  }
  function render() { drawTabs(); drawChips(); drawKinds(); drawList(); drawPopup(); fitMap(); drawPins(); }

  // ── 버튼·목록 ──
  function drawTabs() {
    const base = C.filterPlaces(places, state, ['cat', 'kind']);
    const tab = (cat, name) => {
      const n = cat ? base.filter((p) => p.cat === cat).length : base.length;
      return `<button type="button" class="tab" data-cat="${cat}" aria-pressed="${state.cat === cat}"${n ? '' : ' disabled'}>${name} <small>${n}</small></button>`;
    };
    $('tabs').innerHTML = tab('', '전체') + tab('food', C.CATS.food) + tab('cafe', C.CATS.cafe);
  }
  function drawChips() {
    const level = C.levelOf(state);
    const base = C.filterPlaces(places, state, [level]);
    const flag = (name) => (level === 'country' ? (CFG.flags[name] || '🌍') + ' ' : '');
    const chip = (value, text, n) => `<button type="button" class="chip" data-value="${esc(value)}" aria-pressed="${(state[level] || '') === value}">${esc(text)} <small>${n}</small></button>`;
    const back = { country: '', city: '전세계', area: state.country }[level];
    const all = { country: '전세계', city: `${state.country} 전체`, area: `${state.city} 전체` }[level];
    $('chips').innerHTML = (back ? `<button type="button" class="chip back" data-back aria-label="${esc(back)}로 돌아가기">‹ ${esc(back)}</button>` : '')
      + chip('', all, base.length) + C.countBy(base, level).map(([name, n]) => chip(name, flag(name) + name, n)).join('');
    const on = $('chips').querySelector('[aria-pressed="true"]');
    if (on) $('chips').scrollLeft = on.offsetLeft - $('chips').clientWidth / 2 + on.offsetWidth / 2;
  }
  function drawKinds() {
    const base = C.filterPlaces(places, state, ['kind']);
    $('kind').innerHTML = `<option value="">모든 종류 (${base.length})</option>`
      + C.countBy(base, 'kind').map(([k, n]) => `<option value="${esc(k)}">${emoji(k, '')} ${esc(k)} (${n})</option>`).join('');
    $('kind').value = state.kind;
  }
  const links = (p) => `<a class="btn" href="${esc(p.map)}" target="_blank" rel="noopener">구글맵에서 열기</a>`
    + (p.post ? `<a class="btn line" href="${esc(p.post)}" target="_blank" rel="noopener">리노의 글 보기</a>` : '');
  const info = (p) => `<p class="meta">${esc([p.city, p.area, p.kind].join(' · '))}${p.rating ? ` · <b>★ ${esc(p.rating)}</b>` : ''}</p>`
    + (p.note ? `<p class="note">${esc(p.note)}</p>` : '')
    + (p.credit ? `<p class="credit">추천: <a href="${esc(C.safeUrl(p.credit.url))}" target="_blank" rel="noopener">${esc(p.credit.name)}</a></p>` : '');

  function drawList() {
    const shown = visible();
    $('list-title').textContent = `${state.area || state.city || state.country || '전세계'} ${shown.length}곳`;
    $('list').innerHTML = shown.map((p) => `<li class="row" data-id="${p.id}"><span class="thumb ${p.cat}" aria-hidden="true">${emoji(p.kind, p.cat)}</span>
      <div><h3>${esc(p.name)}</h3>${info(p)}${p.address ? `<p class="addr">${esc(p.address)}</p>` : ''}
      <div class="btns"><button type="button" class="btn line" data-show="${p.id}" aria-label="${esc(p.name)} 지도에서 보기">지도에서 보기</button>${links(p)}</div></div></li>`).join('');
    markRow();
  }
  function markRow() {
    document.querySelectorAll('.row').forEach((r) => r.classList.toggle('on', Number(r.dataset.id) === selected));
  }
  function drawPopup() {
    const p = places.find((x) => x.id === selected);
    $('popup').hidden = !p;
    $('popup').innerHTML = p ? `<button type="button" class="close" data-close aria-label="닫기">×</button><h3>${esc(p.name)}</h3>${info(p)}<div class="btns">${links(p)}</div>` : '';
  }

  // ── 누르기 ──
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) change({ cat: b.dataset.cat }); });
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('back' in b.dataset) change(state.city ? { city: '', area: '' } : { country: '' });
    else change({ [C.levelOf(state)]: b.dataset.value });
  });
  $('kind').addEventListener('change', (e) => change({ kind: e.target.value }));
  $('popup').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) select(null); });
  $('list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-show]'); if (!b) return;
    const p = places.find((x) => x.id === Number(b.dataset.show));
    map.setView([p.lat, p.lng], Math.max(map.getZoom(), 16), { animate: false });
    select(p.id);
    $('map-wrap').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  });
  window.addEventListener('hashchange', () => { state = C.readHash(location.hash, places); selected = null; render(); });

  // ── 설정 문구 ──
  function drawConfig() {
    const t = CFG.title;
    $('title').innerHTML = `${esc(t.before)}<em>${esc(t.accent)}</em>${esc(t.after)}`;
    document.title = t.before + t.accent + t.after;
    $('intro').innerHTML = CFG.intro.map((x) => `<p>${esc(x)}</p>`).join('');
    $('notices').innerHTML = CFG.notices.map((x) => `<li>${esc(x)}</li>`).join('');
    const url = C.safeUrl(CFG.follow.url), a = $('follow').querySelector('a');
    if (url) { $('follow').hidden = false; $('follow').querySelector('p').textContent = CFG.follow.text; a.textContent = CFG.follow.label; a.href = url; }
    $('credits').innerHTML = CFG.collections.map((c) => `<p>${esc(c.text)} <a href="${esc(C.safeUrl(c.url))}" target="_blank" rel="noopener">인스타그램 보기</a></p>`).join('');
    if (CFG.disclosure) { $('disclosure').hidden = false; $('disclosure').textContent = CFG.disclosure; }
  }

  async function readCsv(url) {
    let res;
    try { res = await fetch(url); } catch { throw new Error('맛집을 불러오지 못했어요. 인터넷 연결과 시트 공개 설정을 확인하고 새로고침해주세요.'); }
    if (!res.ok) throw new Error(`시트를 열 수 없어요 (${res.status}). 시트가 공개되어 있는지 확인해주세요.`);
    const text = await res.text();
    if (/^\s*</.test(text)) throw new Error("시트가 CSV로 열리지 않아요. '웹에 게시 → CSV'로 했는지 확인해주세요.");
    return C.toPlaces(C.parseCSV(text));
  }
  // 내 시트(없으면 예시) + 허락받은 모음. 하나가 실패해도 나머지는 보여줘요.
  async function load() {
    const raw = CFG.sheetCsvUrl.trim(), url = raw ? C.normalizeSheetUrl(raw) : 'data/sample.csv';
    const mine = url ? readCsv(url) : Promise.reject(new Error('config.js의 sheetCsvUrl이 구글 시트 주소가 아니에요.'));
    const [own, ...others] = await Promise.allSettled([mine, ...CFG.collections.map((c) => readCsv(c.file))]);
    const messages = [...new Set([own, ...others].filter((r) => r.status === 'rejected').map((r) => r.reason.message))];
    if (own.status === 'fulfilled') ({ places, skipped } = own.value);
    others.forEach((r, i) => {
      if (r.status === 'fulfilled') places = places.concat(r.value.places.map((p) => ({ ...p, credit: CFG.collections[i] })));
    });
    places.forEach((p, id) => { p.id = id; });
    $('sample-badge').hidden = !!raw;
    state = C.readHash(location.hash, places);
    render();
    if (skipped.length) messages.push(`시트에서 ${skipped.length}줄을 뺐어요: ${skipped.slice(0, 3).map((s) => `${s.line}번째 줄(${s.why})`).join(', ')}`);
    if (!places.length && !messages.length) messages.push('아직 등록된 맛집이 없어요. 시트에 한 줄을 추가해보세요.');
    $('status').textContent = messages.join(' ');
  }

  drawConfig();
  load().catch((e) => { console.error(e); $('status').textContent = '화면을 그리지 못했어요. 새로고침해주세요.'; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

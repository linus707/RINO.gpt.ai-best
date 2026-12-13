// 여행 홈 — 레퍼런스(여행 일정 앱) 구성: ① 여행지(사진 + 도시 탭 + 지도 카드 + 날씨 타임라인) ② 지도(서울 출발 경로) ③ 여행 카드(탑승권 모양 날씨 카드)
// 그대로 남긴 기능: 치는 대로 도시가 뜨는 검색(없으면 숙소 지도 검색으로), 숙소 지도·순위 링크, 월별 날씨, 사진 출처, (선택) 애드센스
(function () {
  'use strict';
  const CFG = Object.assign({ title: '여행 숙소 지도', subtitle: '', adsenseClient: '', adsenseSlot: '', cities: [], origin: { name: '서울', code: 'SEL', lat: 37.57, lon: 126.98 } }, window.TRAVEL_HOME_CONFIG || {});
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { if (!u) return ''; try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  const MAP_PAGE = '../travel-map/';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let climate = {};
  const cities = CFG.cities.map((c) => Object.assign({ aliases: [], colors: ['#5055B1', '#7C82D6'] }, c, { map: safeUrl(c.map), photo: safeUrl(c.photo) }));
  const O = CFG.origin;
  const rankUrl = (c) => (c.map ? c.map.replace(/#.*$/, '') + '#ranking' : '');
  const nowMonth = () => Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(new Date()));
  const mAdd = (k) => ((nowMonth() - 1 + k) % 12) + 1;
  const monthData = (id, m) => (climate[id] && climate[id].months ? climate[id].months[m - 1] : null);
  function outfit(hi, rain) {
    let t = hi >= 28 ? '반팔·자외선 차단' : hi >= 23 ? '반팔·얇은 겉옷' : hi >= 17 ? '긴팔·가디건' : hi >= 12 ? '자켓·니트' : hi >= 6 ? '코트' : '패딩·목도리';
    if (rain != null && rain >= 200) t += ' · 우산 필수';
    return t;
  }
  const wxIcon = (w) => (!w ? '·' : w.rain >= 180 ? '☔' : w.hi >= 28 ? '☀️' : w.hi <= 8 ? '❄️' : w.rain >= 110 ? '🌦' : '⛅');
  // 서울에서 직선 거리(km)
  function km(a, b) {
    const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)));
  }
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  let sel = cities.find((c) => c.id === (new URLSearchParams(location.search).get('city') || '')) || cities[0];

  // ───────── 검색 (예전 그대로: 도시 → 없으면 숙소 지도에서 찾기) ─────────
  const norm = (t) => String(t || '').replace(/\s/g, '').toLowerCase();
  const input = $('q'), box = $('results');
  let found = [], active = -1;
  const matches = (q) => { const n = norm(q); return n ? cities.filter((c) => [c.name, c.en, c.country, ...c.aliases].some((t) => norm(t).includes(n))) : []; };
  function closeList() { box.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; }
  function renderList() {
    const q = input.value.trim(); box.textContent = ''; found = []; active = -1;
    if (!q) { closeList(); return; }
    const add = (act, html, cls) => { const i = found.length; found.push(act); const a = document.createElement('a'); a.href = typeof act === 'string' ? act : '#'; a.id = 'opt-' + i; a.className = 'opt ' + (cls || ''); a.setAttribute('role', 'option'); a.innerHTML = html; a.addEventListener('mousedown', (e) => e.preventDefault()); a.addEventListener('click', (e) => { if (typeof act !== 'string') { e.preventDefault(); act(); } }); box.appendChild(a); };
    const hits = matches(q);
    if (hits.length) {
      const h = document.createElement('div'); h.className = 'opt-group'; h.textContent = '도시'; box.appendChild(h);
      hits.forEach((c) => { const w = monthData(c.id, mAdd(0)); add(() => { closeList(); input.value = ''; pick(c.id); }, `<b>${esc(c.flag)} ${esc(c.name)}</b> <small>${esc(c.en)} · ${esc(c.country)}</small><span class="opt-meta">${c.map ? '숙소 지도 있음' : '지도 준비 중'}${w ? ` · ${mAdd(0)}월 ${w.hi}°/${w.lo}°` : ''}</span>`); });
    }
    add(MAP_PAGE + '?q=' + encodeURIComponent(q), `🔍 <b>"${esc(q)}"</b> 지도에서 찾기 <small>호텔·동네·장소</small>`, 'opt-more');
    box.hidden = false; input.setAttribute('aria-expanded', 'true');
  }
  input.addEventListener('input', renderList);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeList();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; box.querySelectorAll('.opt').forEach((el, k) => el.setAttribute('aria-selected', String(k === active))); }
  });
  $('find').addEventListener('submit', (e) => { e.preventDefault(); if (box.hidden) renderList(); const a = found[active < 0 ? 0 : active]; if (!a) return; if (typeof a === 'string') location.href = a; else a(); });
  document.addEventListener('click', (e) => { if (!$('find').contains(e.target)) closeList(); });

  // ───────── 지도 그리기 (Natural Earth 육지 + 서울 출발 곡선) ─────────
  const L0 = -25, K = 4, TOP = 75, MW = 1440, MH = 532;
  const P = (c) => [(((c.lon - L0) % 360) + 360) % 360 * K, (TOP - c.lat) * K];
  function curve(a, b) { const [x1, y1] = P(a), [x2, y2] = P(b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.min(160, Math.hypot(x2 - x1, y2 - y1) * 0.28); return `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`; }
  function viewFor(list, pad, aspect) {
    const pts = list.map(P), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    let w = x1 - x0, h = y1 - y0;
    if (w / h < aspect) { const nw = h * aspect; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / aspect; y0 -= (nh - h) / 2; h = nh; }
    return `${x0.toFixed(0)} ${y0.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`;
  }
  const land = `<image href="img/world.svg" x="0" y="0" width="${MW}" height="${MH}" preserveAspectRatio="none"/>`;
  function drawMini() {
    const svg = $('rc-map'), r = svg.getBoundingClientRect(), asp = (r.width || 340) / (r.height || 164);
    const [x, y] = P(sel), [ox, oy] = P(O);
    svg.setAttribute('viewBox', viewFor([O, sel], 60, asp)); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.innerHTML = `${land}<path d="${curve(O, sel)}" stroke="#1f4d4a" stroke-width="3" fill="none" class="rc-path"/>
      <circle cx="${ox}" cy="${oy}" r="6" fill="#f5f0e7" stroke="#1f4d4a" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="#1f4d4a" stroke="#f5f0e7" stroke-width="2"/>`;
    draw(svg.querySelector('.rc-path'), 900);
  }
  function draw(path, ms) { if (!path || reduce) return; const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = `stroke-dashoffset ${ms}ms cubic-bezier(.3,.7,.2,1)`; path.style.strokeDashoffset = 0; }
  function drawBig() {
    const svg = $('map'), r = svg.getBoundingClientRect(), asp = (r.width || 400) / (r.height || 800);
    /* 아래 카드가 화면 아래쪽을 가리니, 보이지 않는 점을 아래에 하나 더 넣어 경로가 화면 위쪽 가운데에 오게 해요 */
    const dist = Math.hypot(P(O)[0] - P(sel)[0], P(O)[1] - P(sel)[1]), mid = { lat: (O.lat + sel.lat) / 2, lon: (O.lon + sel.lon) / 2 };
    const below = { lat: Math.min(O.lat, sel.lat) - Math.max(10, dist / K * 0.9) * (r.height > r.width ? 1 : 0.6), lon: mid.lon };
    const focus = [O, sel, below]; let vb = viewFor(focus, Math.max(60, dist * 0.25), asp);
    { const v = vb.split(' ').map(Number); if (v[1] < 0) v[1] = 0; if (v[1] + v[3] > MH) v[1] = Math.max(0, MH - v[3]); vb = v.join(' '); }
    svg.setAttribute('viewBox', vb); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    /* 화면 1px이 지도에서 몇 칸인지(slice라 더 많이 확대된 쪽 기준) — 글자·점 크기를 화면 기준으로 맞춰요 */
    const V = vb.split(' ').map(Number), s = 1 / Math.max((r.width || 400) / V[2], (r.height || 800) / V[3]);
    const pin = (c, n, on) => { const [x, y] = P(c); return `<g class="ct${on ? ' on' : ''}" data-id="${c.id || ''}" style="cursor:${c.id ? 'pointer' : 'default'}">${on ? `<circle cx="${x}" cy="${y}" r="${34 * s}" fill="#1f4d4a" opacity=".14"/>` : ''}<circle cx="${x}" cy="${y}" r="${(on ? 11 : 8) * s}" fill="${on ? '#1f4d4a' : '#f5f0e7'}" stroke="#1f4d4a" stroke-width="${2.5 * s}"/>${n ? `<text x="${x}" y="${y + 3.5 * s}" text-anchor="middle" style="font-size:${9 * s}px;fill:${on ? '#fff' : '#1f4d4a'};font-family:inherit;font-weight:700">${n}</text>` : ''}${on || !c.id ? `<text x="${x + 16 * s}" y="${y - 4 * s}" style="font-size:${17 * s}px">${esc(c.name)}</text><text class="sub" x="${x + 16 * s}" y="${y + 12 * s}" style="font-size:${10 * s}px">${esc(c.code || '')}${c.id ? ' · ' + fmt(km(O, c)) + 'KM' : ' · 출발'}</text>` : ''}</g>`; };
    svg.innerHTML = `${land}<path d="${curve(O, sel)}" stroke="#1f4d4a" stroke-width="${3.2 * s}" fill="none" class="big-path"/>
      ${cities.filter((c) => c !== sel).map((c) => `<path d="${curve(O, c)}" stroke="#a9a395" stroke-width="${1.4 * s}" stroke-dasharray="${2 * s} ${6 * s}" fill="none"/>`).join('')}
      ${pin(O, '', false)}${cities.map((c, i) => (c === sel ? '' : pin(c, i + 1, false))).join('')}${pin(sel, cities.indexOf(sel) + 1, true)}`;
    draw(svg.querySelector('.big-path'), 1300);
    countKm(km(O, sel));
  }
  function countKm(to) { const el = $('m-km'); if (reduce) { el.textContent = fmt(to) + ' km'; return; } const t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(to * e)) + ' km'; if (p < 1) requestAnimationFrame(f); })(t0); }
  $('map').addEventListener('click', (e) => { const g = e.target.closest('.ct'); if (g && g.dataset.id) { pick(g.dataset.id, true); } });

  // ───────── 화면 1: 여행지 ─────────
  function renderDays() {
    $('days').innerHTML = cities.map((c, i) => `<button class="day${c === sel ? ' on' : ''}" type="button" data-id="${c.id}" aria-pressed="${c === sel}"><b>${i + 1}</b><small>${esc(c.name)}</small></button>`).join('');
    const on = $('days').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  $('days').addEventListener('click', (e) => { const b = e.target.closest('.day'); if (b) pick(b.dataset.id); });
  function renderTrip() {
    const c = sel, m = mAdd(0), w = monthData(c.id, m), idx = cities.indexOf(c) + 1;
    const img = $('hero-img'); img.style.opacity = 0;
    setTimeout(() => { img.style.background = c.photo ? `#556 url("${c.photo}") center/cover no-repeat` : `linear-gradient(135deg, ${c.colors[0]}, ${c.colors[1]})`; img.style.opacity = 1; }, reduce ? 0 : 180);
    $('t-city').textContent = c.name; $('t-tail').textContent = c.en;
    $('t-sub').textContent = `${c.flag} ${c.country} · 서울에서 ${fmt(km(O, c))}km` + (w ? ` · ${m}월 ${w.hi}°/${w.lo}°` : '');
    document.title = `${c.name} · ${CFG.title}`;
    $('rc-sub').textContent = `서울 → ${c.name} · ${fmt(km(O, c))} km`;
    $('d-title').textContent = `${idx}. ${c.name}`;
    $('d-wx').textContent = w ? `${wxIcon(w)} ${w.hi}° · ${w.rain}mm` : '날씨 준비 중';
    // 타임라인: 이번 달·다음 달·그다음 달 날씨 + 숙소 지도·순위·여행 카드
    const rows = [0, 1, 2].map((k) => { const mm = mAdd(k), x = monthData(c.id, mm); return x ? { tm: mm + '월', ic: wxIcon(x), t: `${x.hi}° / ${x.lo}° · 💧${x.rain}mm`, s: outfit(x.hi, x.rain), now: k === 0, act: 'pass' } : null; }).filter(Boolean);
    if (c.map) rows.push({ tm: '숙소', ic: c.photo ? `<img src="${esc(c.photo)}" alt="">` : '🏨', t: `${c.name} 숙소 지도`, s: '동네별 추천 숙소 · 가격', href: c.map }, { tm: '순위', ic: '🏆', t: '숙소 순위', s: '평점·후기로 고른 순위', href: rankUrl(c) });
    else rows.push({ tm: '숙소', ic: c.photo ? `<img src="${esc(c.photo)}" alt="">` : '🏨', t: '숙소 지도 준비 중', s: '지도에서 호텔·동네로 직접 찾아볼 수 있어요', href: MAP_PAGE + '?q=' + encodeURIComponent(c.name) });
    // 리노 트립(여행 일정 앱)으로 이어지기: 이 도시로 새 여행을 바로 시작
    rows.push({ tm: '일정', ic: '🗓️', t: `${c.name} 여행 일정 짜기`, s: '리노 트립에서 일자별 일정·지도 동선·숙소 비교', href: '/trip/trip/new?city=' + encodeURIComponent(c.name) });
    if (!climate[c.id]) rows.unshift({ tm: m + '월', ic: '·', t: '날씨 자료 준비 중', s: '관측 자료가 부족해 비워 뒀어요', now: true });
    $('timeline').innerHTML = rows.map((r, i) => `<li><${r.href ? `a href="${esc(r.href)}"` : `div ${r.act ? `data-act="${r.act}" role="button" tabindex="0" style="cursor:pointer"` : ''}`} class="tl${r.now ? ' now' : ''}" style="animation-delay:${reduce ? 0 : i * 70}ms"><span class="tm">${r.tm}</span><span class="dot"></span><span class="ic">${r.ic}</span><span class="tx"><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span></${r.href ? 'a' : 'div'}></li>`).join('');
    const cta = $('cta');
    if (c.map) { cta.href = c.map; cta.classList.remove('soft'); $('cta-t').textContent = `${c.name} 숙소 지도 열기`; }
    else { cta.href = '#pass'; cta.classList.add('soft'); $('cta-t').textContent = `${c.name} 여행 카드 보기`; }
    drawMini();
    if (window.TravelStay) window.TravelStay.city(c);
  }
  $('timeline').addEventListener('click', (e) => { if (e.target.closest('[data-act=pass]')) show('pass'); });
  $('cta').addEventListener('click', (e) => { if ($('cta').getAttribute('href') === '#pass') { e.preventDefault(); show('pass'); } });
  $('route-card').addEventListener('click', () => show('map'));
  $('share').addEventListener('click', async () => {
    const url = location.origin + location.pathname + '?city=' + sel.id;
    try { if (navigator.share) await navigator.share({ title: `${sel.name} 여행 · ${CFG.title}`, url }); else { await navigator.clipboard.writeText(url); $('share').animate && $('share').animate([{ transform: 'scale(1.15)' }, { transform: 'none' }], 300); } } catch {}
  });

  // ───────── 화면 2: 지도 ─────────
  function renderMapSheet() {
    $('m-count').textContent = `${cities.length}개 도시, 서울 출발`;
    $('m-month').textContent = `${mAdd(0)}월 평균`;
    $('m-title').textContent = `경로 · 서울 → ${sel.name}`;
    $('ms-cards').innerHTML = cities.map((c, i) => { const w = monthData(c.id, mAdd(0)); return `<button class="mc${c === sel ? ' on' : ''}" type="button" data-id="${c.id}" style="${c.photo ? `background-image:url('${esc(c.photo)}')` : `background:linear-gradient(135deg,${c.colors[0]},${c.colors[1]})`}"><i>${i + 1}</i><b>${esc(c.name)}</b><small>${w ? `${w.hi}°/${w.lo}°` : '날씨 준비 중'}</small></button>`; }).join('');
    const on = $('ms-cards').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('ms-bar-t').textContent = `${O.code} → ${sel.code} · ${fmt(km(O, sel))} km`;
  }
  $('ms-cards').addEventListener('click', (e) => { const b = e.target.closest('.mc'); if (b) pick(b.dataset.id, true); });
  $('ms-bar').addEventListener('click', () => show('pass'));

  // ───────── 화면 3: 여행 카드 ─────────
  function renderPass() {
    const c = sel, m = mAdd(0), d = climate[c.id], w = monthData(c.id, m), nx = monthData(c.id, mAdd(1));
    $('p-img').style.background = c.photo ? `#889 url("${c.photo}") center/cover` : `linear-gradient(135deg,${c.colors[0]},${c.colors[1]})`;
    $('p-from').textContent = O.code; $('p-from-n').textContent = O.name;
    $('p-to').textContent = c.code || c.en.slice(0, 3).toUpperCase(); $('p-to-n').textContent = `${c.name} · ${c.country}`;
    $('p-km').textContent = `${fmt(km(O, c))} km · 직선`;
    const cell = (k, v, t) => `<div><dt>${k}</dt><dd${t ? ' class="t"' : ''}>${esc(v)}</dd></div>`;
    const T = window.TravelStay ? window.TravelStay.trip(c.id) : null, W = window.TravelStay ? window.TravelStay.wishOf(c.id) : [];
    const tm = T ? Number(T.start.slice(5, 7)) : m, tw = monthData(c.id, tm) || w;
    if (T) { const n = Math.round((Date.parse(T.end) - Date.parse(T.start)) / 864e5); $('p-grid').innerHTML = cell('출발', T.start.slice(5).replace('-', '/')) + cell('돌아옴', T.end.slice(5).replace('-', '/')) + cell('일정', `${n}박 · ${T.adults || 2}명`) + (tw ? cell('그때 기온', `${tw.hi}°/${tw.lo}°`) + cell('옷차림', outfit(tw.hi, tw.rain), 1) + cell('강수', tw.rain + 'mm') : '') + (W.length ? cell('찜한 숙소', W.slice(0, 2).map((x) => x.name).join(', ') + (W.length > 2 ? ` 외 ${W.length - 2}` : ''), 1).replace('<div>', '<div class="wide">') : ''); }
    else $('p-grid').innerHTML = w ? cell('여행 달', m + '월') + cell('최고', w.hi + '°') + cell('최저', w.lo + '°') + cell('옷차림', outfit(w.hi, w.rain), 1) + cell('강수', w.rain + 'mm') + cell('다음 달', nx ? `${nx.hi}°/${nx.lo}°` : '-')
      : cell('여행 달', m + '월') + cell('날씨', '준비 중') + cell('지도', c.map ? '있음' : '준비 중');
    $('p-bars').innerHTML = d ? d.months.map((x, i) => `<span class="${i + 1 === m ? 'cur' : ''}" data-h="${Math.max(6, Math.round((x.hi + 5) / 40 * 100))}" title="${i + 1}월 ${x.hi}°"></span>`).join('') : '';
    setTimeout(() => $('p-bars').querySelectorAll('span').forEach((s, i) => setTimeout(() => (s.style.height = s.dataset.h + '%'), reduce ? 0 : i * 40)), reduce ? 0 : 400);
    $('p-ft-k').textContent = d ? `12개월 최고 기온 · ${d.period || ''}` : '날씨 자료';
    $('p-ft-t').textContent = d ? `가장 따뜻한 달 ${d.months.reduce((a, x, i) => (x.hi > d.months[a].hi ? i : a), 0) + 1}월` : '준비 중';
    const a = $('p-ft-a'); a.href = c.map || MAP_PAGE + '?q=' + encodeURIComponent(c.name); a.textContent = c.map ? '↓ 숙소 지도 열기' : '↓ 지도에서 숙소 찾기';
    $('done-t').textContent = T ? `${c.name} 여행 저장됨` : `${c.name} 여행 저장하기`;
    $('done').onclick = () => { show('trip'); setTimeout(() => { const b = document.getElementById('trip-add'); if (b) b.click(); }, 350); };
  }

  // ───────── 화면 전환 ─────────
  let cur = 'trip';
  function show(v, push = true) {
    if (v === cur) return;
    ['trip', 'map', 'pass'].forEach((k) => { const el = $('v-' + k); el.hidden = k !== v; el.classList.toggle('in', k === v && !reduce); });
    cur = v; window.scrollTo(0, 0);
    if (v === 'map') { renderMapSheet(); requestAnimationFrame(drawBig); }
    if (v === 'pass') renderPass();
    if (v === 'trip') requestAnimationFrame(drawMini);
    if (push) history.pushState({ v }, '', v === 'trip' ? location.pathname + '?city=' + sel.id : '#' + v);
  }
  addEventListener('popstate', (e) => show((e.state && e.state.v) || 'trip', false));
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => (history.state && history.state.v ? history.back() : show('trip'))));
  function pick(id, stay) {
    const c = cities.find((x) => x.id === id); if (!c) return; sel = c;
    renderDays(); renderTrip();
    if (stay && cur === 'map') { renderMapSheet(); drawBig(); }
    try { history.replaceState(history.state, '', (cur === 'trip' ? location.pathname : location.pathname + location.hash).replace(/\?.*$/, '') + '?city=' + c.id + (cur === 'trip' ? '' : '#' + cur)); } catch {}
  }

  // ───────── 애드센스·사진 출처 (예전 그대로) ─────────
  function initAds() {
    const id = String(CFG.adsenseClient || '').trim(); if (!/^ca-pub-\d{10,20}$/.test(id)) return;
    const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(id); document.head.appendChild(s);
    const slot = String(CFG.adsenseSlot || '').trim();
    if (/^\d{5,20}$/.test(slot)) { const b = $('ad-top'); b.hidden = false; const ins = document.createElement('ins'); ins.className = 'adsbygoogle'; ins.style.display = 'block'; ins.dataset.adClient = id; ins.dataset.adSlot = slot; ins.dataset.adFormat = 'auto'; ins.dataset.fullWidthResponsive = 'true'; b.appendChild(ins); (window.adsbygoogle = window.adsbygoogle || []).push({}); }
    $('disclosure').textContent = '이 페이지에는 광고와 제휴 링크가 있어요. 예약하시면 일정 수수료를 받을 수 있고, 가격은 같아요.';
  }
  function renderCredits() {
    const list = $('credit-list'); list.textContent = '';
    cities.filter((c) => c.photo && c.photoCredit).forEach((c) => {
      const cr = c.photoCredit, li = document.createElement('li'), src = safeUrl(cr.source), lic = safeUrl(cr.licenseUrl);
      li.innerHTML = `<b>${esc(c.name)}</b> — ${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">원본 사진</a>` : '사진'}${cr.artist ? ` © ${esc(cr.artist)}` : ''}, ` + (lic ? `<a href="${esc(lic)}" target="_blank" rel="noopener license">${esc(cr.license)}</a>` : esc(cr.license || '')) + ' · 위키미디어 커먼즈';
      list.appendChild(li);
    });
    $('credits').hidden = !list.children.length;
  }

  async function start() {
    try { const r = await fetch('data/climate.json', { cache: 'no-cache' }); if (r.ok) climate = await r.json(); } catch { climate = {}; }
    renderDays(); renderTrip(); renderCredits(); initAds();
    const h = location.hash.slice(1); history.replaceState({ v: 'trip' }, '', location.pathname + '?city=' + sel.id); if (h === 'map' || h === 'pass') show(h);
    addEventListener('resize', () => { clearTimeout(start.t); start.t = setTimeout(() => (cur === 'map' ? drawBig() : cur === 'trip' ? drawMini() : 0), 200); });
  }
  start();
  window.__travelHome = { city: (id) => cities.find((c) => c.id === id), pick: (id) => pick(id), show: (v) => show(v), outfit, km: (id) => km(O, cities.find((c) => c.id === id)), matches: (q) => matches(q).map((c) => c.id) };
})();

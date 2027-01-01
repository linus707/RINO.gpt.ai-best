// 지도 고르기: config.js 의 googleMapsKey 가 있으면 구글 지도, 없으면 무료 OpenStreetMap.
// 구글 지도가 안 열리면(키 오류·하루 한도 초과·연결 문제) 보던 자리 그대로 무료 지도로 바꿔요.
// app.js 는 여기서 만든 FoodMapEngine.create() 만 써요. 핀: { lat, lng, html, size, anchorY, title, z, onClick }
(function () {
  'use strict';
  const HOME = { lat: 25, lng: 60, zoom: 2 };

  function leaflet(el, onZoom) {
    const map = L.map(el, { minZoom: 0, zoomSnap: 0.5, worldCopyJump: true }).setView([HOME.lat, HOME.lng], HOME.zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    map.on('zoomend', onZoom);
    return {
      name: 'osm',
      zoom: () => map.getZoom(),
      view: (lat, lng, zoom) => map.setView([lat, lng], zoom, { animate: false }),
      fit: (pts, pad, maxZoom) => map.fitBounds(pts.map((p) => [p.lat, p.lng]), { padding: [pad, pad], maxZoom, animate: false }),
      pins(list) {
        layer.clearLayers();
        list.forEach((p) => L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: '', iconSize: [p.size, p.size], iconAnchor: [p.size / 2, p.anchorY], html: p.html }),
          title: p.title, alt: p.title, zIndexOffset: p.z,
        }).on('click', p.onClick).addTo(layer));
      },
    };
  }

  function google_(el, onZoom) {
    const gm = google.maps;
    const map = new gm.Map(el, {
      center: { lat: HOME.lat, lng: HOME.lng }, zoom: HOME.zoom, gestureHandling: 'greedy', clickableIcons: false,
      mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
      styles: [{ featureType: 'poi.business', stylers: [{ visibility: 'off' }] }], // 우리 핀이 잘 보이게 다른 가게는 숨겨요
    });
    class Pin extends gm.OverlayView {
      constructor(p) {
        super(); this.p = p;
        const b = this.el = document.createElement('button');
        b.type = 'button'; b.className = 'gpin'; b.title = p.title; b.setAttribute('aria-label', p.title);
        b.style.cssText = `width:${p.size}px;height:${p.size}px;z-index:${p.z}`;
        b.innerHTML = p.html; b.addEventListener('click', p.onClick);
        gm.OverlayView.preventMapHitsFrom(b);
      }
      onAdd() { this.getPanes().overlayMouseTarget.appendChild(this.el); }
      draw() {
        const at = this.getProjection().fromLatLngToDivPixel(new gm.LatLng(this.p.lat, this.p.lng)); if (!at) return;
        this.el.style.left = at.x - this.p.size / 2 + 'px'; this.el.style.top = at.y - this.p.anchorY + 'px';
      }
      onRemove() { this.el.remove(); }
    }
    let pins = [];
    map.addListener('zoom_changed', onZoom);
    return {
      name: 'google',
      zoom: () => map.getZoom(),
      view: (lat, lng, zoom) => map.moveCamera({ center: { lat, lng }, zoom }),
      fit(pts, pad, maxZoom) {
        const v = FoodMapCore.fitView(pts, el.clientWidth, el.clientHeight, pad, maxZoom);
        map.moveCamera({ center: { lat: v.lat, lng: v.lng }, zoom: v.zoom });
      },
      pins(list) { pins.forEach((x) => x.setMap(null)); pins = list.map((p) => new Pin(p)); pins.forEach((x) => x.setMap(map)); },
    };
  }

  function loadGoogle(key) {
    return new Promise((ok, fail) => {
      window.__foodMapReady = ok;
      const s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({ key, v: 'weekly', language: 'ko', region: 'KR', loading: 'async', callback: '__foodMapReady' });
      s.onerror = () => fail(new Error('구글 지도를 불러오지 못했어요'));
      document.head.appendChild(s);
      setTimeout(() => fail(new Error('구글 지도 응답이 없어요')), 8000);
    });
  }

  // onZoom: 확대 수준이 바뀔 때, onSwitch: 무료 지도로 바뀌었을 때 (핀과 위치를 다시 그려야 해요)
  async function create(box, key, onZoom, onSwitch) {
    const fresh = () => { box.replaceChildren(); const el = document.createElement('div'); el.className = 'map-inner'; box.appendChild(el); return el; };
    const api = { current: null };
    const free = () => { api.current = leaflet(fresh(), onZoom); };
    if (!/^[A-Za-z0-9_-]{20,60}$/.test(String(key || '').trim())) { free(); return api; }

    let failed = false;
    const giveUp = (why) => {
      if (failed) return; failed = true;
      console.warn('무료 지도로 바꿨어요:', why);
      if (api.current) { free(); onSwitch(); }
    };
    window.gm_authFailure = () => giveUp('구글 지도 키를 확인해주세요');
    try { await loadGoogle(key.trim()); } catch (e) { giveUp(e.message); }
    if (failed) { free(); return api; }
    const el = fresh();
    api.current = google_(el, onZoom);
    // 한도 초과 같은 오류는 지도 위에 구글 안내 창으로만 떠요. 그 창이 보이면 바꿔요.
    const watch = new MutationObserver(() => { if (el.querySelector('.gm-err-container, .dismissButton')) { watch.disconnect(); giveUp('구글 지도 한도 또는 결제 설정을 확인해주세요'); } });
    watch.observe(el, { childList: true, subtree: true });
    return api;
  }
  window.FoodMapEngine = { create };
})();

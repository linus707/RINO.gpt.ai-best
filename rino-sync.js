/* Linus Company · 사이트 전체 동기화 (공용)
   워크스페이스 앱에 저장된 연결 정보(rino-cfg: 토큰·Gist)를 그대로 읽어, 같은 비공개 Gist의 「rino-extra.json」 파일에
   각 화면의 기록(번역 기록·일본어 학습·여행 찜/내 여행·메모 등)을 올리고 받아요. 새로 입력할 것은 없어요.
   · 화면마다 키(저장 항목)를 등록하면, 값이 바뀔 때 자동으로 올라가고 다른 기기에서 바뀐 값은 열 때/돌아올 때/20초마다 받아 와요.
   · 합치는 규칙은 항목마다 달라요(합치기 함수). 규칙이 없으면 나중에 고친 쪽이 이겨요.
   · strip: 올리면 안 되는 값(AI 키 등)을 걸러 내요. 걸러진 값은 이 기기에만 남아요. */
(function (g) {
  'use strict';
  var FILE = 'rino-extra.json', MK = 'rino-sync-meta';
  var specs = {}, opts = {}, busy = false, again = false, pt = 0, inited = false, applying = false, lastMsg = '';
  var rawSet = Storage.prototype.setItem;

  function cfg() { try { var c = JSON.parse(localStorage.getItem('rino-cfg') || '{}'); return c && c.token && c.gistId ? c : null; } catch (e) { return null; } }
  function meta() { try { return JSON.parse(localStorage.getItem(MK) || '{}') || {}; } catch (e) { return {}; } }
  function saveMeta(m) { try { rawSet.call(localStorage, MK, JSON.stringify(m)); } catch (e) {} }
  function hs(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return h + ':' + t.length; }
  function parse(s, spec) { if (s == null) return null; if (spec.raw) return s; try { return JSON.parse(s); } catch (e) { return null; } }
  function str(v, spec) { return spec.raw ? String(v) : JSON.stringify(v); }

  /* ───── 합치기 도구 ───── */
  var merges = {
    // 숫자는 큰 쪽, 참/거짓은 하나라도 참이면 참, 배열은 칸마다, 객체는 항목마다 합쳐요(학습 진도·읽음 표시처럼 줄어들면 안 되는 값)
    progress: function prog(a, b) {
      if (a == null) return b; if (b == null) return a;
      if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
      if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
      if (Array.isArray(a) && Array.isArray(b)) { var n = Math.max(a.length, b.length), o = []; for (var i = 0; i < n; i++) o.push(prog(a[i], b[i])); return o; }
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        var r = {}, k; for (k in b) r[k] = b[k]; for (k in a) r[k] = k in b ? prog(a[k], b[k]) : a[k]; return r;
      }
      return a;
    },
    // 배열을 항목 키로 합쳐요(양쪽에 있는 건 하나로). 앞쪽(이 기기) 순서를 먼저 두고 새 것은 뒤에 붙여요
    union: function (kf, cap) { return function (a, b) {
      a = Array.isArray(a) ? a : []; b = Array.isArray(b) ? b : []; var seen = {}, out = [];
      a.concat(b).forEach(function (x) { var k = kf(x); if (!seen[k]) { seen[k] = 1; out.push(x); } });
      return cap ? out.slice(0, cap) : out;
    }; }
  };

  /* ───── GitHub Gist ───── */
  function gh(c, path, init) {
    return fetch('https://api.github.com' + path, Object.assign({}, init || {}, { cache: 'no-store', headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' } }));
  }
  function fetchRemote(c) {
    return gh(c, '/gists/' + c.gistId).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      var f = j.files && j.files[FILE]; if (!f) return {};
      var p = f.truncated && f.raw_url ? fetch(f.raw_url, { cache: 'no-store' }).then(function (x) { return x.text(); }) : Promise.resolve(f.content);
      return p.then(function (t) { try { var d = JSON.parse(t); return d && d.k && typeof d.k === 'object' ? d.k : {}; } catch (e) { return {}; } });
    });
  }

  /* ───── 한 번 맞추기 ───── */
  function run() {
    var c = cfg(); if (!c || !navigator.onLine) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true; var changed = [];
    return fetchRemote(c).then(function (remote) {
      var m = meta(), out = {}, push = false, now = Date.now(), k;
      for (k in remote) out[k] = remote[k];
      Object.keys(specs).forEach(function (key) {
        var sp = specs[key], L = null; try { L = localStorage.getItem(key); } catch (e) {}
        var mk = m[key] || (m[key] = { h: '', at: 0 }), hL = hs(L == null ? '' : L);
        if (hL !== mk.h) { mk.h = hL; mk.at = now; }                           // 이 기기에서 바뀐 값
        var R = remote[key], lv = parse(L, sp), strip = sp.strip || function (x) { return x; };
        if (!R || typeof R.s !== 'string') {                                     // 서버에 아직 없음 → 올려요
          if (L != null && lv != null) { out[key] = { s: str(strip(lv), sp), at: mk.at || now }; push = true; }
          return;
        }
        var rv = parse(R.s, sp), merged;
        if (sp.merge && lv != null && rv != null) merged = sp.merge(lv, rv);
        else if (L == null || lv == null) merged = rv;                          // 이 기기에 없으면 받아요
        else if (mk.at > (R.at || 0)) merged = lv;                              // 이 기기가 더 늦게 고침
        else merged = rv;                                                       // 다른 기기가 더 늦게 고침
        if (merged == null) return;
        var ms = str(merged, sp);
        if (ms !== L) {                                                         // 받아서 이 기기에 적용
          applying = true; try { rawSet.call(localStorage, key, ms); } catch (e) {} applying = false;
          mk.h = hs(ms); changed.push(key);
        }
        var up = str(strip(merged), sp);
        if (up !== R.s) { out[key] = { s: up, at: now }; mk.at = now; push = true; }
        else mk.at = R.at || mk.at;
      });
      saveMeta(m);
      if (!push) return;
      return gh(c, '/gists/' + c.gistId, { method: 'PATCH', body: JSON.stringify({ files: (function () { var f = {}; f[FILE] = { content: JSON.stringify({ v: 1, at: now, k: out }) }; return f; })() }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); });
    }).then(function () { lastMsg = ''; if (changed.length && opts.onChange) { try { opts.onChange(changed); } catch (e) {} } })
      .catch(function (e) { lastMsg = '동기화 실패: ' + (e && e.message || e); })
      .then(function () { busy = false; if (again) { again = false; schedule(500); } });
  }
  function schedule(ms) { clearTimeout(pt); pt = setTimeout(run, ms == null ? 2000 : ms); }

  // 등록한 항목이 이 화면에서 바뀌면 곧바로 올려요
  Storage.prototype.setItem = function (k, v) {
    var r = rawSet.apply(this, arguments);
    if (!applying && this === localStorage && specs[k]) schedule(2000);
    return r;
  };

  g.RinoSync = {
    merges: merges,
    // keys: { 저장키: {merge(local, remote)→합친 값, strip(값)→올릴 값, raw:true(문자열 그대로)} }
    // onChange(바뀐 키 목록): 다른 기기 값을 받아 이 기기에 적용했을 때 호출 — 화면을 다시 읽어 그려 주세요
    init: function (keys, o) {
      Object.keys(keys).forEach(function (k) { specs[k] = keys[k] || {}; }); opts = o || opts;
      if (inited) return; inited = true;
      schedule(300);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(300); });
      g.addEventListener('online', function () { schedule(300); });
      g.addEventListener('pageshow', function (e) { if (e.persisted) schedule(300); });
      setInterval(function () { if (!document.hidden) run(); }, 20000);
    },
    now: run,
    status: function () { return !cfg() ? '연결 전(앱 설정에서 동기화 토큰을 저장하면 시작해요)' : lastMsg || '동기화 켜짐'; }
  };
})(window);

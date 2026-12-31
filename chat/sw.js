// AI auto chat 앱 전용 서비스 워커(/chat/ 안에서만 동작).
// 화면 파일만 담아 인터넷이 없어도 앱과 저장된 대화가 열려요. 대화 내용과 AI 요청은 담지 않아요.
const CACHE = 'rino-chat-v4';
const FILES = ['./', 'bridge.js', 'marked.min.js', 'purify.min.js', 'app.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rino-chat-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = url.origin + url.pathname.replace(/index\.html$/, '');
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {})); }
    return r;
  }).catch(async () => (await caches.match(key, { cacheName: CACHE })) || Response.error()));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((w) => w[0] ? w[0].focus() : self.clients.openWindow('./')));
});

// ひろばの ぺーじだけを あずかる（それぞれの くいずは じぶんの sw.js で あずかる）
const C = 'hiroba-v8';
const BASE = new URL('./', self.location).pathname;
const OWN = ['', 'index.html', 'icon-192.png', 'manifest.webmanifest', 'seesaw/icon-192.png', 'kage/icon-192.png', 'tsumiki/icon-192.png', 'kasane/icon-192.png', 'kaiten/icon-192.png', 'nakama/icon-192.png', 'kimari/icon-192.png', 'awase/icon-192.png', 'kakomi/icon-192.png', 'densha/densha.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(OWN.map((p) => BASE + p))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hiroba-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !OWN.some((p) => u.pathname === BASE + p)) return; // ほかは なにも しない
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

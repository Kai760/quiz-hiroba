// でんしゃずかんを でんぱが なくても みられるように する（しゃしんは みた ものから ためていく）
const C = 'densha-v2';
const CORE = ['./', 'index.html', 'zukan.css', 'zukan.js', 'densha.js', '../icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('densha-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), own = u.origin === location.origin, fixed = (own && u.pathname.includes('/img/')) || u.hostname.endsWith('gstatic.com');
  if (!own && !fixed && u.hostname !== 'fonts.googleapis.com') return;
  const net = () => fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; });
  e.respondWith(fixed ? caches.match(e.request).then((r) => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Keeps a copy of the app on the phone so it opens instantly and offline.
// Change VERSION with every release: that is what makes phones fetch the new files.
const VERSION = 'gym-log-3';
const FILES = ['./', 'index.html', 'style.css', 'photos.js', 'foods.js', 'food.js', 'app.js', 'vendor/zxing_reader.js', 'vendor/zxing_reader.wasm', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('gym-log-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});

/* Тютелька — service worker для установки и офлайна.
   Навигация: сеть первая, офлайн — из кэша. Ассеты: кэш первый.
   CSS и JS подключаются с версией (?v=...), поэтому после обновления
   браузер не может отдать старую логику или старые стили из HTTP-кэша. */
const CACHE = 'tyutelka-v1-6';
const V = '1.6.0';
const SHELL = [
  './',
  './index.html',
  `./styles.css?v=${V}`,
  `./js/core.js?v=${V}`,
  `./js/render.js?v=${V}`,
  `./js/actions.js?v=${V}`,
  `./manifest.webmanifest?v=${V}`,
  './favicon.svg?v=5',
  './favicon-32.png?v=5',
  './icon-192.png?v=5',
  './icon-512.png?v=5',
  './apple-touch-icon.png?v=5',
  './version.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => {
        // Заново тянем оболочку из сети, не доверяя HTTP-кэшу браузера.
        const requests = SHELL.map((url) => new Request(url, { cache: 'reload' }));
        return cache.addAll(requests);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isNav) {
    const scopePath = new URL('./', self.location).pathname;
    const isApp = url.pathname === scopePath || url.pathname === scopePath + 'index.html';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            if (isApp) caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
            else caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => (isApp ? caches.match('./index.html') : caches.match(req)))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) =>
      hit || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

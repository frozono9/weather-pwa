/* Offline app shell. Cache-first for same-origin GETs; nothing cross-origin
 * is ever fetched or cached. Bump CACHE_VERSION on every deploy. */

const CACHE_PREFIX = 'weather-pwa-';
const CACHE_VERSION = `${CACHE_PREFIX}v11`;
// Maps of the other cities are kept the first time they are shown
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/app.js',
  './src/trick.js',
  './src/cities.js',
  './src/sky.js',
  './src/card.js',
  './src/gl.js',
  './src/icons.js',
  './src/i18n.js',
  './src/live.js',
  './src/pool.js',
  './src/sheet.js',
  './src/map.js',
  './src/place.js',
  './maps/barcelona.jpg',
  './maps/seoul.jpg',
  './maps/zurich.jpg',
  './maps/paris.jpg',
  './maps/newyork.jpg',
  './maps/amsterdam.jpg',
  './maps/london.jpg',
  './maps/sanfrancisco.jpg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      // Wait for the button in Settings. Versions up to v7 have no button, so those are replaced at once.
      .then(() => caches.keys())
      .then(keys => { if (keys.some(k => /^weather-pwa-v[1-7]$/.test(k))) return self.skipWaiting(); })
  );
});

self.addEventListener('message', event => { if (event.data === 'install') self.skipWaiting(); });

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_VERSION).then(cache =>
        cache.match('./index.html').then(hit => hit || fetch(req)).catch(() => cache.match('./index.html'))
      )
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_VERSION).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(hit => {
        if (hit) return hit;
        return fetch(req).then(res => {
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        });
      })
    )
  );
});

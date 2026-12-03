const CACHE_NAME = 'itinox-talonario-v3';
const ASSETS = [
  '/Jura-Itinox/',
  '/Jura-Itinox/index.html',
  '/Jura-Itinox/style.css',
  '/Jura-Itinox/app.js',
  '/Jura-Itinox/manifest.json',
  '/Jura-Itinox/logo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});


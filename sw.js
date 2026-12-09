const CACHE_NAME = 'flores-bach-v10';

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './flores.json',
  './manifest.json',
  './js/app.js',
  './js/data.js',
  './js/recommender.js',
  './js/storage.js',
  './js/accessibility.js',
  './assets/flowers/hero.webp',
  './assets/fonts/lora-latin-400.woff2',
  './assets/fonts/lora-latin-600.woff2',
  './assets/fonts/lora-latin-400-italic.woff2',
  './assets/fonts/atkinson-latin-400.woff2',
  './assets/fonts/atkinson-latin-700.woff2',
  './assets/fonts/atkinson-latin-400-italic.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});

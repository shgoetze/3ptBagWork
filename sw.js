/**
 * ArcLab Offline Service Worker
 * Uses relative paths so it works seamlessly on GitHub Pages subpaths
 * (e.g. https://<user>.github.io/<repo>/) and offline inside gyms.
 */
const CACHE_NAME = 'arclab-3pt-v1';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './src/styles/main.css',
  './src/data/defaultMiniSets.js',
  './src/data/sampleSessions.js',
  './src/state/store.js',
  './src/components/courtSvg.js',
  './src/components/charts.js',
  './src/components/dashboardView.js',
  './src/components/builderView.js',
  './src/components/runnerView.js',
  './src/components/historyView.js',
  './src/components/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first for HTML/JS/CSS when online (so git push updates show up quickly),
// falling back to cache when offline in the gym.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});

// Version cache with deployment - increment on each update
const CACHE_VERSION = 'v45';
const CACHE_NAME = `discipline-tracker-${CACHE_VERSION}`;
const ASSETS = [
  '/discipline-tracker/',
  '/discipline-tracker/index.html',
  '/discipline-tracker/manifest.json',
  '/discipline-tracker/icon-192.png',
  '/discipline-tracker/icon-512.png'
];

// Install - cache assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch - network-first for HTML, cache-first for assets
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isNavigation = event.request.mode === 'navigate';
  const isHTML = url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const isKnownAsset = ASSETS.some(a => url.pathname.endsWith(a.replace('/discipline-tracker', '')));

  if (isNavigation || isHTML) {
    // Network-first for HTML/navigations - ensures updates are received
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then(r => r || caches.match('/discipline-tracker/index.html')))
    );
  } else if (isKnownAsset) {
    // Cache-first for known static assets
    event.respondWith(
      caches.match(event.request).then(cached => {
        return cached || fetch(event.request).then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
  } else {
    // Network-only for unknown requests
    event.respondWith(fetch(event.request));
  }
});

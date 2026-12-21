Const CACHE_NAME = 'hinditype-offline-v1';
const FILES_TO_CACHE = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE))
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
  const url = event.request.url;
  // पेमेंट (Razorpay), Worker और Wikipedia सिंक को सीधे इंटरनेट से चलने दें
  if (
    url.includes('razorpay.com') ||
    url.includes('workers.dev') ||
    url.includes('wikipedia.org')
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // बाकी ऐप को पहले फ़ोन की ऑफलाइन मेमोरी (Cache) से खोलें
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});

const CACHE_NAME = 'hinditype-offline-v1';
const FILES_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const BYPASS_HOSTS = [
  'razorpay.com',
  'workers.dev',
  'wikipedia.org'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const shouldBypass = BYPASS_HOSTS.some(
    (host) => url.hostname === host || url.hostname.endsWith(`.${host}`)
  );

  // Payment (Razorpay), Worker और Wikipedia हमेशा सीधे इंटरनेट से चलें
  if (shouldBypass) {
    event.respondWith(fetch(request));
    return;
  }

  // पहले Cache से खोलें, न मिले तो नेटवर्क से लाएँ और ऑफलाइन fallback दें
  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (url.origin === self.location.origin && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (err) {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        throw err;
      }
    })
  );
});

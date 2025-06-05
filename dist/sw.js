// public/sw.js

const CACHE_NAME = 'gun-media-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting(); // activate immediately
});

self.addEventListener('activate', (event) => {
  clients.claim(); // take control immediately
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Only cache Pinata CDN files
  if (url.includes('gateway.pinata.cloud')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;

          return fetch(event.request)
            .then((networkResponse) => {
              cache.put(event.request, networkResponse.clone());
              return networkResponse;
            })
            .catch(() => {
              // fallback image or message if offline
              return caches.match('/fallback-image.png');
            });
        })
      )
    );
  }
});

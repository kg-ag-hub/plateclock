// PLATECLOCK Network-First Service Worker (enables native Android WebAPK install + lock screen timer notifications)
const CACHE_NAME = 'plateclock-shell-v5';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache
        .addAll([
          '/manifest.webmanifest?v=3',
          '/icon-192.png?v=2',
          '/icon-512.png?v=2',
          '/icon-maskable-192.png?v=2',
          '/icon-maskable-512.png?v=2',
        ])
        .catch(() => undefined)
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never intercept cross-origin requests or live API routes
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Always network-first so deployed JS/HTML updates appear immediately with zero stale-chunk issues
  const isAssetFile = /\.(js|mjs|css)(\?.*)?$/i.test(url.pathname);
  event.respondWith(
    fetch(req)
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        // Never cache an HTML fallback response under a JS/CSS asset URL!
        const isSafeToCache =
          res &&
          res.status === 200 &&
          res.type === 'basic' &&
          (!isAssetFile || !contentType.includes('text/html'));
        if (isSafeToCache) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => undefined);
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          return isAssetFile ? Response.error() : caches.match('/');
        })
      )
  );
});

// Clicking the lock-screen rest timer notification focuses or opens PlateClock immediately
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});

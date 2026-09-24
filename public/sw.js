// ─────────────────────────────────────────────────────────────
// AI DIET ARCHITECT — minimal, conservative service worker.
// Strategy:
//   · static assets (icons, cinema art, _next/static) → cache-first
//   · navigations & API calls → network-only (plan data must be live)
// Registered in production only, so local dev is never cached.
// ─────────────────────────────────────────────────────────────
const VERSION = 'ada-v1';
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_ALLOW = [
  '/icons/',
  '/cinema/',
  '/logo.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(['/manifest.webmanifest'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Never cache API responses or HTML documents.
  if (url.pathname.startsWith('/api/') || event.request.mode === 'navigate') return;

  const cacheable =
    url.pathname.startsWith('/_next/static/') ||
    OFFLINE_ALLOW.some((p) => url.pathname.startsWith(p));
  if (!cacheable) return;

  // Cache-first for immutable static assets.
  event.respondWith(
    caches.match(event.request).then(
      (hit) =>
        hit ||
        fetch(event.request).then((res) => {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((c) => c.put(event.request, copy));
          return res;
        })
    )
  );
});

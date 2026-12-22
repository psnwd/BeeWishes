/* BeeWishes offline shell: caches pages, assets, the tree model and read-only tree data
   so opened letters stay readable on Christmas morning with a weak connection. */
const VERSION = 'beewishes-v2';
const SHELL = `${VERSION}-shell`;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) return;

  // Page navigations: network first, cached shell offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok) {
            const cache = await caches.open(SHELL);
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          const hit = (await caches.match(req)) || (await caches.match('/')) || (await caches.match('/index.html'));
          return hit || Response.error();
        }
      })(),
    );
    return;
  }

  // Static assets, fonts and models: cache first, refresh in the background.
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/models/') ||
    url.pathname.startsWith('/lottie/') ||
    /\.(woff2?|css|js|png|jpe?g|webp|svg|glb|mp3|m4a|lottie|wasm)$/.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL);
        const hit = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);
        if (hit) {
          event.waitUntil(network);
          return hit;
        }
        const res = await network;
        return res || Response.error();
      })(),
    );
  }
});

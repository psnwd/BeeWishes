/* BeeWishes offline shell: caches pages, assets, the tree model and read-only tree data
   so opened letters stay readable on Christmas morning with a weak connection. */
const VERSION = 'beewishes-v4';
const SHELL = `${VERSION}-shell`;

/**
 * Cache key for page navigations. Secrets such as the owner access code (`k`)
 * must never be written into Cache Storage keys, so strip them before caching.
 */
function navigationCacheUrl(rawUrl) {
  const url = new URL(rawUrl);
  url.searchParams.delete('k');
  url.searchParams.delete('nuevo');
  url.hash = '';
  return url.href;
}

/** UploadThing CDN hosts that serve the heavy static binaries (tree GLB, dotLottie WASM). */
function isCdnAsset(url) {
  return (
    url.protocol === 'https:' &&
    (url.hostname === 'utfs.io' || url.hostname === 'ufs.sh' || url.hostname.endsWith('.ufs.sh'))
  );
}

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

  // Heavy binaries on UploadThing's CDN (tree model, dotLottie WASM): cache
  // first so they survive offline and are not re-fetched on every visit.
  // Ranged and media-element requests (music) are left to the browser.
  if (url.origin !== self.location.origin) {
    if (isCdnAsset(url) && req.destination !== 'audio' && !req.headers.has('range')) {
      event.respondWith(
        (async () => {
          const cache = await caches.open(SHELL);
          const hit = await cache.match(req);
          const network = fetch(req)
            .then((res) => {
              if (res.ok && res.status === 200) cache.put(req, res.clone());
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
    return;
  }

  if (url.pathname.startsWith('/api/')) return;

  // Page navigations: network first, cached shell offline. Cache under a
  // secret-free URL so owner links with ?k= never persist in Cache Storage.
  if (req.mode === 'navigate') {
    const cacheKey = navigationCacheUrl(req.url);
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok) {
            const cache = await caches.open(SHELL);
            await cache.put(cacheKey, res.clone());
          }
          return res;
        } catch {
          const hit =
            (await caches.match(cacheKey)) ||
            (await caches.match(new URL(url.pathname, url.origin).href)) ||
            (await caches.match('/')) ||
            (await caches.match('/index.html'));
          return hit || Response.error();
        }
      })(),
    );
    return;
  }

  // Local static assets, fonts and fallback copies: cache first, refresh in the background.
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

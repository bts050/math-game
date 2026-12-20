// sw.js: service worker. Saves the game's files on the device so it opens
// with no connection. tools/build.js stamps @@VERSION@@ with a hash of the
// built files, so every release changes this file, and the browser downloads
// the new version in the background the next time the game opens online.
// All URLs are relative to this file, so it works under /math-game/.
const VERSION = '@@VERSION@@';
const CACHE = `math-game-${VERSION}`;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' skips the browser's HTTP cache, so a release is never
    // mixed with stale files.
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  })());
  // No skipWaiting here: the page decides when to switch (see pwa.js), so a
  // kid is never interrupted mid-problem.
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('math-game-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      // Any page address inside the app opens the saved game.
      return (await cache.match('./index.html')) || fetch(req);
    }
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});

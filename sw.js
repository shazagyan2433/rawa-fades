/* Service worker — Rawa Fades
 * Caches only the app files. It NEVER touches IndexedDB, so updating the app never erases data.
 * To ship an update: change the files, then bump VERSION below and upload again.
 */
const VERSION = 'v1.3.4';
const CACHE = 'dalak-' + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './Vazirmatn.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))
    )
  );
  // The first install activates immediately; later updates wait for the user to tap "update".
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('dalak-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // wa.me etc. go straight to the network

  if (req.mode === 'navigate') {
    // App shell: always answer from cache so the app opens in Airplane Mode.
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match('./index.html').then((hit) => hit || fetch(req))
      ).catch(() => fetch(req))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        });
      })
    )
  );
});

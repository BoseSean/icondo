// Offline support: same-origin GET requests go network-first (so a new deploy is
// picked up immediately when online) and fall back to the cache when offline.
// The app shell is precached on install, so the very first offline launch works.
// Bump CACHE_NAME whenever PRECACHE_URLS changes.
const CACHE_NAME = 'icondo-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './fonts/montserrat-latin.woff2',
  './icons/icon.svg',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/shortcut-gym.png',
  './icons/shortcut-tennis.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

async function matchCache(request) {
  const isNavigation = request.mode === 'navigate';
  // Navigations may carry ?tab=...; any cached copy of the page will do.
  const cached = await caches.match(request, { ignoreSearch: isNavigation });
  if (cached) return cached;
  if (isNavigation) {
    const shell = await caches.match('./');
    if (shell) return shell;
  }
  return Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const network = fetch(request);

  // Registered before respondWith() so the clone happens before the page reads the body.
  event.waitUntil(
    network
      .then((response) => {
        if (!response.ok) return undefined;
        const copy = response.clone();
        return caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      })
      .catch(() => {
        // Offline or cache write failed: nothing to update.
      }),
  );

  event.respondWith(network.catch(() => matchCache(request)));
});

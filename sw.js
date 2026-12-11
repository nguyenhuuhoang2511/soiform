/* Soi Form service worker.
   - App shell (index.html, manifest, icons): cached at install, network-first for
     navigations so a new deploy shows up on the next open.
   - MediaPipe wasm + pose model (jsdelivr, googleapis): cached the first time the
     camera screen loads them, so the second visit starts offline-fast.
   Bump VERSION when you deploy a changed index.html and want old copies dropped. */

const VERSION = 'soiform-7';
const SHELL = `${VERSION}-shell`;
const LIB = `${VERSION}-lib`;

const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon-180.png',
  './favicon-32.png',
  './favicon.ico',
  './avatar.png',
];

const LIB_HOSTS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];

self.addEventListener('install', (event) => {
  // cache:'reload' bypasses the browser HTTP cache, so a fresh deploy is never
  // populated from GitHub Pages' 10-minute cache copy.
  event.waitUntil(
    caches.open(SHELL)
      .then((cache) => Promise.all(SHELL_FILES.map((u) => fetch(new Request(u, { cache: 'reload' }))
        .then((res) => {
          if (!res || !res.ok) throw new Error('shell fetch failed: ' + u);
          return cache.put(u, res);
        }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // page loads: try the network first, fall back to the cached shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-store' }))
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  const sameOrigin = url.origin === self.location.origin;
  const isLib = LIB_HOSTS.includes(url.hostname);

  if (sameOrigin) {
    // local assets: serve from cache, refresh in the background
    event.respondWith(
      caches.match(req).then((hit) => {
        const network = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(SHELL).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => hit);
        return hit || network;
      })
    );
    return;
  }

  if (isLib) {
    // model + wasm: cache-first, then network, then whatever we have
    event.respondWith(
      caches.open(LIB).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
  }
});

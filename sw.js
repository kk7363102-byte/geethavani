/* ============================================================================
   GEETHAVANI — Offline-First Service Worker
   Caches the full multi-language storybook library for offline reading.
   ============================================================================ */

const CACHE_NAME = "geethavani-v3";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./stories.js",
  "./app.js",
  "./manifest.json",
  "./assets/logo.jpg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/cover-en.jpg",
  "./assets/cover-kn.svg",
  "./assets/cover-hi.jpg",
  "./assets/cover-te.jpg",
  "./assets/cover-ta.jpg",
  "./assets/cover-ml.svg",
  "./assets/cover-tcy.svg",
  "./assets/cover-es.svg",
  "./assets/cover-fr.jpg",
  "./assets/cover-en-2.svg",
  "./assets/cover-kn-2.svg",
  "./assets/cover-hi-2.svg",
  "./assets/cover-te-2.svg",
  "./assets/cover-ta-2.svg",
  "./assets/cover-ml-2.svg",
  "./assets/cover-tcy-2.svg",
  "./assets/cover-es-2.svg",
  "./assets/cover-fr-2.svg",
  "./assets/cover-en-love-1.svg",
  "./assets/cover-en-love-2.svg",
  "./assets/cover-en-love-3.svg",
  "./assets/cover-kn-love-1.svg",
  "./assets/cover-kn-love-2.svg",
  "./assets/cover-kn-love-3.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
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

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // Stale-while-revalidate for Google Fonts / external styling
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const network = fetch(req)
            .then((res) => {
              if (res && res.status === 200) cache.put(req, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  // Cache-first for local app shell and story assets
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});

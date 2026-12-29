// Versioned app shell. Bumping CACHE clears previous cached site files on visitor devices.
const CACHE = "isha-ecity-hub-v20";
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/brand-mark.svg",
  "./assets/css/styles.css",
  "./assets/js/config.js",
  "./assets/js/data.js",
  "./assets/js/app.js",
  "./admin/",
  "./admin/index.html",
  "./admin/admin.css",
  "./admin/admin.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      try {
        const response = await fetch(event.request, { cache: "no-cache" });
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      } catch (_) {
        return cached || Response.error();
      }
    })
  );
});

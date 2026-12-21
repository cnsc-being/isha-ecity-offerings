// Offline support: keeps a copy of the app on the device. Shows the saved copy straight away and
// fetches updates in the background (they appear the next time the app is opened).
// When you change the app, raise the version number so phones drop the old copy.
const CACHE = "mom-polaroid-v16";
const FILES = ["./", "index.html", "logo.png", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "manifest.webmanifest",
  "photo-keepsake/", "photo-keepsake/index.html", "photo-keepsake/assets-data.js", "photo-keepsake/assets/miracle-of-mind-logo.webp", "photo-keepsake/assets/miracle-of-mind-qr.webp",
  "fonts/caveat.woff2", "fonts/dancing-script.woff2", "fonts/kalam.woff2", "fonts/shadows-into-light.woff2",
  "fonts/satisfy.woff2", "fonts/indie-flower.woff2", "lib/heic2any.min.js",
  "frames/monkey-mind.webp", "frames/sadhguru-standee.webp", "frames/booom-buddy.webp",
  "frames/booom-buddy-2.webp", "frames/booom-buddies.webp",
  "frames/booom-buddy-3.webp", "frames/booom-buddies-3.webp",
  "frames/rameshwaram-cafe-5.webp", "frames/rameshwaram-cafe-6.webp", "frames/rameshwaram-cafe-7.webp"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

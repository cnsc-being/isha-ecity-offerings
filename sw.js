// Static, project-path-safe app shell. Bump CACHE_VERSION when the precache list changes.
const CACHE_VERSION = "isha-ec-hub-v1";
const CORE_FILES = [
  "./","index.html","tools/","tools/index.html",
  "tools/polaroid-studio/","tools/polaroid-studio/index.html",
  "tools/photo-keepsake/","tools/photo-keepsake/index.html",
  "photo-keepsake/","photo-keepsake/index.html","offerings/","offerings/index.html","offerings/calendar-app.html",
  "data/tools.json","styles/main.css","scripts/app.js","manifest.webmanifest",
  "icon-192.png","icon-512.png","apple-touch-icon.png","logo.png","logo-data.js","frames-data.js",
  "photo-keepsake/assets-data.js","photo-keepsake/assets/miracle-of-mind-logo.webp","photo-keepsake/assets/miracle-of-mind-qr.webp",
  "fonts/caveat.woff2","fonts/dancing-script.woff2","fonts/kalam.woff2","fonts/shadows-into-light.woff2","fonts/satisfy.woff2","fonts/indie-flower.woff2",
  "lib/heic2any.min.js","frames/monkey-mind.webp","frames/sadhguru-standee.webp","frames/booom-buddy.webp","frames/booom-buddy-2.webp",
  "frames/booom-buddies.webp","frames/booom-buddy-3.webp","frames/booom-buddies-3.webp",
  "frames/rameshwaram-cafe-5.webp","frames/rameshwaram-cafe-6.webp","frames/rameshwaram-cafe-7.webp"
];
self.addEventListener("install",(event)=>event.waitUntil(caches.open(CACHE_VERSION).then((cache)=>cache.addAll(CORE_FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",(event)=>event.waitUntil(caches.keys().then((keys)=>Promise.all(keys.filter((key)=>key!==CACHE_VERSION).map((key)=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",(event)=>{
  const request=event.request;
  if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_VERSION);
    const cached=await cache.match(request,{ignoreSearch:true});
    const navigation=request.mode==="navigate";
    const network=fetch(request).then((response)=>{if(response.ok)cache.put(request,response.clone());return response;});
    if(cached){event.waitUntil(network.catch(()=>undefined));return cached;}
    try{return await network;}catch(error){if(navigation){const home=await cache.match("./index.html");if(home)return home;}throw error;}
  })());
});

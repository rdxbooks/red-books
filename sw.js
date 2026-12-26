// القراءة دون إنترنت: نحاول الشبكة أولا، ونرجع إلى النسخة المحفوظة عند انقطاعها
const CACHE = "rdx-v1";
const CORE = ["./", "index.html", "features.js", "features.css", "firebase-config.js", "privacy.html", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "1000009145.jpg", "1000009223.jpg", "1000009242.png", "1000009255-clean.jpg", "1000009257.jpg"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(u))))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if(e.request.method !== "GET" || ![location.host, "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com"].includes(url.host)) return;
  e.respondWith(fetch(e.request).then(res => {
    if(res.ok){ const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(e.request, {ignoreSearch:url.host === location.host})) || Response.error()));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window"}).then(list => list[0] ? list[0].focus() : self.clients.openWindow("./")));
});

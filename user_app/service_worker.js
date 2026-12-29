// Bump the version whenever one of the cached files below changes,
// otherwise returning visitors keep getting the old ones
const CACHE_NAME = "gamescoretracker_v3";

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll([
        "/",
        "/index.html",
        "/user-app.mjs",
        "/user_style.css",
        "/manifest.json",
        "/views/login_view.html"
      ]);
    })
  );
});
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
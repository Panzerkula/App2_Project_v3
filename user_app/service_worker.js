// Bump the version whenever one of the cached files below changes,
// otherwise returning visitors keep getting the old ones
const CACHE_NAME = "gamescoretracker_v7";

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
      .then(cache_names => Promise.all(
        cache_names.filter(cache_name => cache_name !== CACHE_NAME).map(cache_name => caches.delete(cache_name))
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
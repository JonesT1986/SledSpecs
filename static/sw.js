/* SledSpecs service worker: pages load from the network when online, from cache when offline. */
var CORE = "ss-core-v1", PAGES = "ss-pages-v1", GARAGE = "ss-garage";
var CORE_URLS = ["/", "/garage/", "/offline/", "/assets/site.css", "/assets/app.js", "/assets/search.js",
  "/assets/garage.js", "/assets/logo-dark.webp", "/assets/icon-192.png"];
function trim(c) {  // keep the 80 most recent pages; saved sleds live in their own cache
  c.keys().then(function (k) { if (k.length > 80) c.delete(k[0]).then(function () { trim(c); }); });
}
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CORE).then(function (c) { return c.addAll(CORE_URLS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return [CORE, PAGES, GARAGE].indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(PAGES).then(function (c) { c.put(req, copy).then(function () { trim(c); }); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("/offline/"); });
    }));
    return;
  }
  if (url.pathname.indexOf("/assets/") === 0) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(CORE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return caches.match(req, { ignoreSearch: true }); });
    }));
  }
});

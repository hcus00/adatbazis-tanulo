/* Service worker: offline használat.
 * - Az oldal saját fájljai (HTML, CSS, JS): hálózat először, ha nincs net, a gyorsítótárból jön. Így a frissítés
 *   automatikusan megjelenik, nem kell verziószámot emelni.
 * - Csak a saját (adt- kezdetű) gyorsítótárunkat töröljük: ugyanazon a címen a PyTanuló is tárolhat. */
var APP = "adt-app";
/* Ha új fájlt veszel fel az index.html-be, ide is írd be (a node tools/build.mjs ellenőrzi). */
var SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/style.css", "favicon.ico",
  "js/config.js", "js/data/db.js", "js/engine/sql.js", "js/engine/access.js", "js/util.js", "js/icons.js", "js/check.js", "js/pont.js", "js/dbui.js", "js/qbe.js", "js/work.js", "js/own.js", "js/sound.js", "js/game.js", "js/mascot.js", "js/data/access.js", "js/data/sql.js", "js/data/erettsegi.js", "js/data/szotar.js", "js/exam.js", "js/feedback.js", "js/info.js", "js/sheet.js", "js/ref.js", "js/proj.js", "js/case.js", "js/daily.js", "js/quiz.js", "js/map.js", "js/lap.js", "js/app.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(APP).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return /^adt-/.test(k) && k !== APP; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = new URL(req.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(req).then(function (r) {
    if (r.ok) { var cp = r.clone(); caches.open(APP).then(function (c) { c.put(req, cp); }); }
    return r;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
    });
  }));
});

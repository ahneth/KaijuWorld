/* Kaiju World service worker: always fetch the newest release when
   online, fall back to the cached copy offline. Bump VERSION with
   every release (it must match the ?v= strings in index.html). */
var VERSION = '1.15.9';
var CACHE = 'kaiju-world-v' + VERSION;
var SHELL = [
  'index.html',
  'style.css?v=1.15.9',
  'three.min.js?v=1.15.9',
  'peerjs.min.js?v=1.15.9',
  'utils.js?v=1.15.9',
  'data.js?v=1.15.9',
  'profile.js?v=1.15.9',
  'scene-setup.js?v=1.15.9',
  'city.js?v=1.15.9',
  'landmarks.js?v=1.15.9',
  'kaiju.js?v=1.15.9',
  'army.js?v=1.15.9',
  'effects.js?v=1.15.9',
  'audio.js?v=1.15.9',
  'world.js?v=1.15.9',
  'world-config.js?v=1.15.9',
  'net.js?v=1.15.9',
  'app.js?v=1.15.9',
  'manifest.webmanifest?v=1.15.9',
  'images/title-poster.jpg?v=1.15.9',
  'images/banner.jpg?v=1.15.9',
  'images/favicon.ico',
  'images/favicon.svg',
  'images/favicon-32.png',
  'images/apple-touch-icon.png',
  'images/icon-192.png',
  'images/icon-512.png',
  'images/icon-maskable-512.png',
  'images/kaiju-godzilla.jpg?v=1.15.9',
  'images/kaiju-ghidorah.jpg?v=1.15.9',
  'images/kaiju-mecha.jpg?v=1.15.9',
  'images/kaiju-gamera.jpg?v=1.15.9',
  'images/kaiju-mothra.jpg?v=1.15.9',
  'images/kaiju-kong.jpg?v=1.15.9',
  'images/city-nyc.jpg?v=1.15.9',
  'images/city-tokyo.jpg?v=1.15.9',
  'images/city-hk.jpg?v=1.15.9',
  'images/city-paris.jpg?v=1.15.9',
  'images/city-london.jpg?v=1.15.9',
  'images/city-sf.jpg?v=1.15.9',
  'images/city-cairo.jpg?v=1.15.9',
  'images/city-rio.jpg?v=1.15.9',
  'images/city-delhi.jpg?v=1.15.9',
  'images/city-seoul.jpg?v=1.15.9',
  'images/city-beijing.jpg?v=1.15.9',
  'images/city-moscow.jpg?v=1.15.9',
  'images/city-rome.jpg?v=1.15.9',
  'images/city-sydney.jpg?v=1.15.9',
  'images/city-honolulu.jpg?v=1.15.9',
  'images/city-dubai.jpg?v=1.15.9',
  'images/city-buenosaires.jpg?v=1.15.9',
  'images/city-capetown.jpg?v=1.15.9',
  'images/city-mexicocity.jpg?v=1.15.9',
  'images/city-singapore.jpg?v=1.15.9',
  /* v1.15.9: first-tap audio precached; other bgm/sfx runtime-cache after first play */
  'sfx/godzilla-roar.mp3?v=1.15.9',
  'bgm/selection.mp3?v=1.15.9'
];
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(SHELL.map(function (u) {
        return new Request(u, { cache: 'no-cache' });
      })); })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: false }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      });
    })
  );
});

/* Kaiju World service worker: always fetch the newest release when
   online, fall back to the cached copy offline. Bump VERSION with
   every release (it must match the ?v= strings in index.html). */
var VERSION = '1.18.4';
var CACHE = 'kaiju-world-v' + VERSION;
var SHELL = [
  'index.html',
  'style.css?v=1.18.4',
  'three.min.js?v=1.18.4',
  'peerjs.min.js?v=1.18.4',
  'utils.js?v=1.18.4',
  'data.js?v=1.18.4',
  'profile.js?v=1.18.4',
  'scene-setup.js?v=1.18.4',
  'city.js?v=1.18.4',
  'landmarks.js?v=1.18.4',
  'kaiju.js?v=1.18.4',
  'kaiju3d.js?v=1.18.4',
  'army.js?v=1.18.4',
  'effects.js?v=1.18.4',
  'audio.js?v=1.18.4',
  'world.js?v=1.18.4',
  'world-config.js?v=1.18.4',
  'net.js?v=1.18.4',
  'app.js?v=1.18.4',
  'manifest.webmanifest?v=1.18.4',
  'images/title-poster.jpg?v=1.18.4',
  'images/banner.jpg?v=1.18.4',
  'images/favicon.ico',
  'images/favicon.svg',
  'images/favicon-32.png',
  'images/apple-touch-icon.png',
  'images/icon-192.png',
  'images/icon-512.png',
  'images/icon-maskable-512.png',
  'images/kaiju-godzilla.jpg?v=1.18.4',
  'images/kaiju-ghidorah.jpg?v=1.18.4',
  'images/kaiju-mecha.jpg?v=1.18.4',
  'images/kaiju-gamera.jpg?v=1.18.4',
  'images/kaiju-mothra.jpg?v=1.18.4',
  'images/kaiju-kong.jpg?v=1.18.4',
  'images/city-nyc.jpg?v=1.18.4',
  'images/city-tokyo.jpg?v=1.18.4',
  'images/city-hk.jpg?v=1.18.4',
  'images/city-paris.jpg?v=1.18.4',
  'images/city-london.jpg?v=1.18.4',
  'images/city-sf.jpg?v=1.18.4',
  'images/city-cairo.jpg?v=1.18.4',
  'images/city-rio.jpg?v=1.18.4',
  'images/city-delhi.jpg?v=1.18.4',
  'images/city-seoul.jpg?v=1.18.4',
  'images/city-beijing.jpg?v=1.18.4',
  'images/city-moscow.jpg?v=1.18.4',
  'images/city-rome.jpg?v=1.18.4',
  'images/city-sydney.jpg?v=1.18.4',
  'images/city-honolulu.jpg?v=1.18.4',
  'images/city-dubai.jpg?v=1.18.4',
  'images/city-buenosaires.jpg?v=1.18.4',
  'images/city-capetown.jpg?v=1.18.4',
  'images/city-mexicocity.jpg?v=1.18.4',
  'images/city-singapore.jpg?v=1.18.4',
  /* v1.16.3: first-tap audio precached; other bgm/sfx runtime-cache after first play */
  'sfx/godzilla-roar.mp3?v=1.18.4',
  'bgm/selection.mp3?v=1.18.4'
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

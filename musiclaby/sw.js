// sw.js — MusicLaby Servis Iscisi
const SURUM = 'musiclaby-v19';
const KABUK = SURUM + '-kabuk';
const GORSEL = SURUM + '-gorsel';

const KABUK_DOSYALAR = [
  '/',
  '/index.html',
  '/tumalbumler.html',
  '/gruplar.html',
  '/sarkicilar.html',
  '/sanatci.html',
  '/album-detay.html',
  '/turler.html',
  '/quiz.html',
  '/listeler.html',
  '/hesap.html',
  '/pro.html',
  '/offline.html',
  '/manifest.json',
  '/logo.svg',
  '/index.css',
  '/mobil.css',
  '/muzik-efekt.css',
  '/kullanici.css',
  '/pro-uygula.css',
  '/gunluk-bilgi.css',
  '/gunluk-quiz.css',
  '/poster-sec.css',
  '/ikonlar.css',
  '/kartlar.js',
  '/avatar.js',
  '/rozet.js',
  '/listeler-kurator.js',
  '/listeler-goster.js',
  '/kullanici.js',
  '/muzik-efekt.js',
  '/poster-sec.js',
  '/harf-filtre.js',
];

self.addEventListener('install', function (ev) {
  ev.waitUntil(
    caches.open(KABUK).then(function (c) {
      return Promise.all(KABUK_DOSYALAR.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== KABUK && k !== GORSEL;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== location.origin) return;

  ev.respondWith(
    caches.match(req, { ignoreSearch: /\.html$/i.test(url.pathname) }).then(function (cached) {
      var ag = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var klon = res.clone();
          caches.open(KABUK).then(function (c) { c.put(req, klon); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return cached || caches.match('/offline.html');
      });
      return cached || ag;
    })
  );
});

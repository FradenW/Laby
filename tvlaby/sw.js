// sw.js — CineLaby servis iscisi (hizli sayfa gecisi + PWA cevrimdisi destek)
//
// STRATEJI (Stale-While-Revalidate):
//   - /api/*           -> SADECE AG (kullanici verisi, puan, liste, vizyon her zaman taze)
//   - HTML sayfalari   -> ONBELLEKTEN ANINDA + arka planda agdan tazele (ignoreSearch)
//                         Detay sayfalari (/dizi-detay.html?id=...) tek HTML kabugunu
//                         paylastigi icin sayfa gecisi ag beklemeden (<5ms) acilir.
//   - CSS/JS/veri      -> ONBELLEKTEN ANINDA + arka planda agdan tazele
//                         (veriler-vitrin.js / veriler-liste.js gibi buyuk dosyalar
//                          sayfa gecislerinde tekrar ag beklemez)
//   - Afisler          -> ONBELLEKTEN ANINDA + arka planda tazele
//   - Font/ikon/diger  -> ONBELLEK ONCE
//
// YENI SURUM DAGITIMI:
//   Her guncellemede SURUM artirilir -> activate eski KABUK onbellegini siler
//   ve register('sw.js', { updateViaCache: 'none' }) taze surumu hemen devreye alir.

const SURUM = 'tvlaby-v31';
const KABUK = SURUM + '-kabuk';
const GORSEL = SURUM + '-gorsel';

// Uygulama kabugu ve ana sekmeler: kurulumda onbellege alinir -> ilk tiklamada bile aninda acilir.
const KABUK_DOSYALAR = [
  '/',
  '/index.html',
  '/quiz.html',
  '/tumdiziler.html',
  '/yonetmenler.html',
  '/oyuncular.html',
  '/turler.html',
  '/dizi-detay.html',
  '/listeler.html',
  '/hesap.html',
  '/pro.html',
  '/offline.html',
  '/manifest.json',
  '/logo.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/index.css',
  '/mobil.css',
  '/dizi-efekt.css',
  '/bolum-puan.css',
  '/kullanici.css',
  '/pro-uygula.css',
  '/gunluk-bilgi.css',
  '/gunluk-kesit.css',
  '/gunluk-quiz.css',
  '/poster-sec.css',
  '/ikonlar.css',
  '/pro-onizleme.js',
  '/pro-tema.js',
  '/pro-uygula.js',
  '/rozet.js',
  '/avatar.js',
  '/kartlar.js',
  '/kullanici.js',
  '/dizi-efekt.js',
  '/ikonlar.js',
  '/veriler-bilgi.js',
  '/gunluk-bilgi.js',
  '/veriler-kesit.js',
  '/veriler-studyo.js',
  '/harf-filtre.js',
  '/gunluk-kesit.js',
  '/gunluk-quiz.js',
  '/poster-sec.js',
  '/tembel-veri.js',
];

// ── Kurulum: kabugu onbellege al ─────────────────────────────────────────
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(KABUK).then(function (c) {
      return Promise.all(KABUK_DOSYALAR.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
          if (r && r.status === 200) return c.put(u, r);
        }).catch(function () { /* eksik dosya kurulumu bozmasin */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

// ── Etkinlesme: eski surum onbelleklerini sil ────────────────────────────
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar.map(function (a) {
        if (a !== KABUK && a !== GORSEL) return caches.delete(a);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Stale-While-Revalidate yardimcisi: onbellekte varsa ANINDA don, arka planda agdan tazele.
function hizliSun(e, cacheAdi, req, anahtar, yedekFn) {
  var hedef = anahtar || req;
  e.respondWith(
    caches.open(cacheAdi).then(function (c) {
      return c.match(hedef).then(function (onb) {
        var agIstegi = fetch(req).then(function (yanit) {
          if (yanit && yanit.status === 200) {
            c.put(hedef, yanit.clone());
          }
          return yanit;
        }).catch(function () {
          return onb || (yedekFn ? yedekFn() : new Response('', { status: 504 }));
        });

        if (onb) {
          e.waitUntil(agIstegi);
          return onb;
        }
        return agIstegi;
      });
    })
  );
}

// ── Getirme ──────────────────────────────────────────────────────────────
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // 1) API: SADECE AG — onbellege alma.
  if (url.pathname.indexOf('/api/') === 0) {
    e.respondWith(
      fetch(req).catch(function () {
        return new Response(JSON.stringify({ hata: 'cevrimdisi' }), {
          status: 503, headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // 2) Afisler: onbellekten ANINDA + arka planda tazele.
  const AFIS_MI = /^\/(resimler|afis|afis-duzeltme)\/(w200\/)?[^/]+\.jpe?g$/i.test(url.pathname);
  if (AFIS_MI) {
    hizliSun(e, GORSEL, req, req, function () {
      return new Response('', { status: 404 });
    });
    return;
  }

  // 3) Diger gorseller / fontlar / ikonlar: onbellek once.
  if (/\.(jpe?g|png|webp|avif|gif|ico|svg|woff2?)$/i.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(function (onb) {
        if (onb) return onb;
        return fetch(req).then(function (yanit) {
          if (yanit && yanit.status === 200) {
            const kopya = yanit.clone();
            caches.open(GORSEL).then(function (c) { c.put(req, kopya); });
          }
          return yanit;
        }).catch(function () { return new Response('', { status: 404 }); });
      })
    );
    return;
  }

  // 4) HTML sayfalari: onbellekten ANINDA (url.pathname ile ?id=... dahil aninda acilir)
  //    + arka planda agdan tazele.
  var htmlMi = (req.headers.get('accept') || '').indexOf('text/html') >= 0 ||
    /\.html($|\?)/.test(url.pathname) || url.pathname === '/';
  if (htmlMi) {
    hizliSun(e, KABUK, req, url.pathname, function () {
      return caches.match('/offline.html');
    });
    return;
  }

  // 5) CSS / JS / veri dosyalari: onbellekten ANINDA + arka planda agdan tazele.
  hizliSun(e, KABUK, req, url.pathname);
});

// sw.js — GameLaby service worker (PWA / Play Store TWA için).
//
// AMAÇ: (1) uygulama kabuğunu önbelleğe alıp açılışı hızlandırmak,
//       (2) çevrimdışıyken anlamlı bir sayfa göstermek,
//       (3) PWA "kurulabilir" kriterini karşılamak (Play TWA şartı).
//
// ⚠️ ÖNBELLEĞE ALINMAYACAKLAR (dikkatle seçildi):
//   - /api/*        → her zaman ağ. Kullanıcı/liste/puan verisi BAYAT olmamalı.
//                     (Giriş, oy, yorum, geri bildirim buraya gider.)
//   - .env, /sunucu/, /_* → sunucu zaten engelliyor; burada da dokunulmaz.
//   - veriler*.js / büyük JSON → sürümle değişiyor; "ağ önce" stratejisi
//     kullanılır ki içerik tazeliği bozulmasın, çevrimdışıysa önbellekten.
//
// STRATEJİ ÖZETİ:
//   HTML             : ağ önce, başarısızsa önbellek, o da yoksa offline.html
//   CSS/JS/veri      : ağ önce (taze), yedek önbellek
//   resimler/*.jpg   : önbellek önce (değişmez kabul edilir; hız)
//   /api/*           : SADECE ağ (önbellek yok)
//
// SÜRÜM: CACHE adını artırınca eski önbellek temizlenir.
//
// ⚠️ HER DEPLOY'DA ARTIR (16 Ekim 2026 — yasanan: "duzelttigin halde hata
// devam ediyor"). Bu servis caliskani (service worker) HER basarili HTML
// yanitini onbellege alir ve AG ISTEGI BASARISIZ oldugunda onbellekten
// sunar. Yavas/kesintili mobil baglantida istek zaman zaman basarisiz olur
// -> kullanici DUZELTME ONCESI kaydedilmis sayfayi gorur. Kod CANLIDA
// dogruydu (curl ile bakildi) ama kullanicinin cihazi eski surumu
// gosteriyordu. SURUM'u artirmak activate adiminda eski onbellegi siler.
// v1 -> v2: 16 Ekim 2026, tumdehlizler geri-donus duzeltmesi.
// v2 -> v3: 16 Ekim 2026, HTML artik ONBELLEGE ALINMIYOR (bayat sayfa
//           gosterme riski kaldirildi). Bu artirim eski HTML onbellegini
//           siler; kullanicinin cihazi ILK firsatta taze sayfayi alir.
// v3 -> v4: 23 Ekim 2026, AFISLER artik ONBELLEK ONCE DEGIL (asagi bakin).
//           v3 onbellegi, 18 Ekim'de YENILENEN afislerin ESKI kopyalarini
//           tutuyordu: kullanici "Esaretin Bedeli afisi hala farkli dilde"
//           diyordu. Dosya sunucuda Ingilizce'ydi (git gecmisiyle
//           dogrulandi: eskisi Шоушенк / Kiril idi) ama cihaz onbellegi
//           hic sormadan eski dosyayi donduruyordu. Artirim eski onbellegi
//           siler + afis yolu artik AGA SORAR.
const SURUM = 'gamelaby-v19';
const KABUK = SURUM + '-kabuk';
const GORSEL = SURUM + '-gorsel';

// Uygulama kabuğu: çevrimdışıyken bile açılabilmesi gereken çekirdek.
const KABUK_DOSYALAR = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/index.css',
  '/mobil.css',
];

// ── Kurulum: kabuğu önbelleğe al ─────────────────────────────────────────
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(KABUK).then(function (c) {
      // addAll tek dosya hatasında TÜMÜNÜ iptal eder; tek tek ekle.
      return Promise.all(KABUK_DOSYALAR.map(function (u) {
        return c.add(u).catch(function () { /* eksik dosya kurulumu bozmasın */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

// ── Etkinleşme: eski sürüm önbelleklerini sil ────────────────────────────
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar.map(function (a) {
        if (a !== KABUK && a !== GORSEL) return caches.delete(a);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// ── Getirme ──────────────────────────────────────────────────────────────
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;   // POST/PUT/DELETE asla önbelleğe girmez

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;   // çapraz kaynak (YouTube vb.) dokunma

  // 1) API: SADECE AĞ — önbelleğe alma, çevrimdışıysa temiz hata dön.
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

  // 1b) AFİŞLER: AĞ ÖNCE (23 Ekim 2026).
  //
  // ⚠️ NEDEN DEĞİŞTİ: aşağıdaki "önbellek önce" kuralı TÜM görselleri
  // değişmez sayıyordu. Kapakler DEĞİŞİR — 18 Ekim'de yanlış dildeki 4.471
  // kapak yenilendi (bkz. _afis_dil_duzelt.js). Cihazda kalan v3 önbelleği
  // eski dosyayı sonsuza kadar döndürdü; kullanıcı sunucuda İngilizce olan
  // posterin Kiril halini görmeye devam etti. Kareler ve oyuncu fotoğrafları
  // için "önbellek önce" doğru (gerçekten değişmezler) — yalnız kapak yolu
  // ayrılır: /resimler/<dosya>.jpg, /resimler/w200/<dosya>.jpg, /afis/*.
  //
  // Ağ başarısızsa önbellekten sunulur; çevrimdışı deneyim bozulmaz.
  // ⚠️ 200 DIŞI YANIT DA ÖNBELLEĞE DÜŞER: 20 Ekim'de sunucu /afis/ ucunda
  // R2 anahtarlarını okuyamadığı için 503 dönüyordu (bkz. sunucu/afis.js).
  // O günün "başarılı ağ" tanımı yalnız 200'dü; 503 alan kullanıcı boş
  // kare görüyordu. Artık 200 değilse eski kopya varsa o sunulur.
  const AFIS_MI = /^\/(resimler|afis)\/(w200\/)?[^/]+\.jpe?g$/i.test(url.pathname);
  if (AFIS_MI) {
    e.respondWith(
      fetch(req).then(function (yanit) {
        if (yanit && yanit.status === 200) {
          const kopya = yanit.clone();
          caches.open(GORSEL).then(function (c) { c.put(req, kopya); });
          return yanit;
        }
        return caches.match(req).then(function (onb) { return onb || yanit; });
      }).catch(function () {
        return caches.match(req).then(function (onb) {
          return onb || new Response('', { status: 404 });
        });
      })
    );
    return;
  }

  // 2) Diğer görseller: önbellek önce (oyuncu/tür/kare ikonları — değişmez).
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

  // 3) HTML SAYFALARI — ÖNBELLEĞE ALINMAZ, HER ZAMAN AĞ.
  //
  // ⚠️ NEDEN DEĞİŞTİ (16 Ekim 2026 — kullanıcı "düzelttin ama bende hâlâ
  // eski hâli var"). ÖNCE: HTML de önbelleğe alınıyordu ve AĞ İSTEĞİ
  // BAŞARISIZ olunca önbellekten sunuluyordu. Mobilde istek zaman zaman
  // başarısız olur (uygulama arkaplandan dönerken, zayıf bağlantıda) →
  // kullanıcı DUZELTME ONCESI sayfayı görür. Kod sunucuda DOĞRUYDU (curl ile
  // doğrulandı: yeni sürüm servis ediliyordu) ama cihaz eski kopyayı
  // gösteriyordu. HTML zaten küçük (yerel test: ~14 KB, brotli ~4 KB);
  // onbelleklemenin kazancı, bayat sayfa gösterme riskini karşılamaz.
  // Artık HTML her zaman ağdan gelir; ağ yoksa offline.html.
  var htmlMi = (req.headers.get('accept') || '').indexOf('text/html') >= 0 ||
    /\.html($|\?)/.test(url.pathname) || url.pathname === '/';
  if (htmlMi) {
    e.respondWith(
      fetch(req).catch(function () { return caches.match('/offline.html'); })
    );
    return;
  }

  // 4) CSS/JS/veri: AĞ ÖNCE (içerik taze kalsın), yedek önbellek.
  e.respondWith(
    fetch(req).then(function (yanit) {
      if (yanit && yanit.status === 200) {
        const kopya = yanit.clone();
        caches.open(KABUK).then(function (c) { c.put(req, kopya); });
      }
      return yanit;
    }).catch(function () {
      return caches.match(req).then(function (onb) {
        if (onb) return onb;
        return new Response('', { status: 504 });
      });
    })
  );
});

// tembel-veri.js — Veri dosyalarını YALNIZCA gerektiğinde yükler.
//
// ══════════════════════════════════════════════════════════════════════════
// NEDEN VAR
// ══════════════════════════════════════════════════════════════════════════
// Mobil ölçüm (1 Ekim 2026, yavaş 4G + CPU x4): album-detay.html FCP 4656 ms,
// JS ağırlığı 2791 KB. Bunun büyük kısmı İLK EKRANDA GEREKLİ OLMAYAN iki
// dosyaydı:
//
//   veriler-analiz.js  204 KB brotli — spoiler butonunun ARKASINDA
//                       (`#film-analiz-metni.gizli`, kullanıcı basmadan açılmaz)
//   veriler-odul.js     67 KB brotli — `display:none` konteynerde
//                       (`#odul-alani`, film ödülü varsa sonradan açılır)
//
// İkisi de `defer`sız yükleniyordu: HTML ayrıştırıcısını bloklayıp ilk
// boyamayı geciktiriyorlardı. Kullanıcı hedefi: "Google Play uygulaması
// olarak öne süreceğiz, çok hızlı olsun."
//
// ══════════════════════════════════════════════════════════════════════════
// KULLANIM
// ══════════════════════════════════════════════════════════════════════════
//   TembelVeri.yukle('veriler-analiz.js', function () {
//       // dosya yüklendi ve çalıştırıldı — FilmAnalizi artık hazır
//   });
//
//   TembelVeri.hazir('veriler-analiz.js')   // true/false
//
// GÜVENLİK: aynı dosya iki kez istenirse ikinci istek AĞA GİTMEZ; bekleyen
// geri çağrılar kuyruğa alınıp dosya yüklenince hep birlikte çalıştırılır.
// Böylece "aynı anda iki yerden isteme" yarışı (race) sorun olmaz.
//
// HATA: dosya yüklenemezse geri çağrı YİNE çalıştırılır (boş veriyle).
// Sebep: çağıran tarafın "analiz gelmedi" durumunda takılı kalmaması için.
// `TembelVeri.hata(dosya)` ile başarısızlık sorgulanabilir.
(function () {
    'use strict';

    var yukleniyor = {};   // dosya -> true (istek uçuşta)
    var yuklendi = {};     // dosya -> true (hazır)
    var hatali = {};       // dosya -> true (başarısız)
    var bekleyen = {};     // dosya -> [geriÇağrı, ...]

    function calistir(dosya) {
        var kuyruk = bekleyen[dosya] || [];
        bekleyen[dosya] = [];
        for (var i = 0; i < kuyruk.length; i++) {
            try { kuyruk[i](); } catch (e) { /* çağıranın hatası bizi çökertmesin */ }
        }
    }

    function yukle(dosya, geriCagri) {
        // Zaten yüklüyse hemen çağır (mikro görev — senkron çağrı sürpriz olmasın)
        if (yuklendi[dosya]) {
            if (geriCagri) setTimeout(geriCagri, 0);
            return;
        }
        // Yükleniyorsa kuyruğa ekle
        if (yukleniyor[dosya]) {
            if (geriCagri) (bekleyen[dosya] = bekleyen[dosya] || []).push(geriCagri);
            return;
        }
        // Başarısız olduysa tekrar DENEME (tekrar denemek her açılışta
        // gereksiz istek üretir); doğrudan çağır.
        if (hatali[dosya]) {
            if (geriCagri) setTimeout(geriCagri, 0);
            return;
        }

        yukleniyor[dosya] = true;
        if (geriCagri) (bekleyen[dosya] = bekleyen[dosya] || []).push(geriCagri);

        var s = document.createElement('script');
        s.src = dosya;
        s.async = false;   // sıra korunsun (defer benzeri davranış)
        s.onload = function () {
            yukleniyor[dosya] = false;
            yuklendi[dosya] = true;
            calistir(dosya);
        };
        s.onerror = function () {
            yukleniyor[dosya] = false;
            hatali[dosya] = true;
            if (window.console) console.warn('tembel-veri: yuklenemedi -> ' + dosya);
            calistir(dosya);   // çağıran takılmasın
        };
        document.head.appendChild(s);
    }

    window.TembelVeri = {
        yukle: yukle,
        hazir: function (d) { return !!yuklendi[d]; },
        hata: function (d) { return !!hatali[d]; },
    };
})();

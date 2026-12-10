// oyun-veri.js — oyun-detay.html icin VERI KATMANI (16 Ekim 2026)
//
// NEDEN VAR
// ---------
// film-detay sayfasi tek bir film gostermesine ragmen TAM `veriler.js`
// indiriyordu: 3.5 MB transfer (olculdu: sayfa toplaminin %94'u). Yavas
// baglantida bu 7-8 saniye demekti.
//
// Bu dosya iki KUCUK parcayi ceker ve oyun-detay.js'in bekledigi GLOBAL
// isimleri (FILM_KUTUPHANESI, OYUNCU_KUTUPHANESI) KURAR. Boylece
// oyun-detay.js'te tek satir degismeden calisir:
//
//   FILM_KUTUPHANESI  <- [ {bu film} ]        (1 kayit; /api/film/<id>)
//   OYUNCU_KUTUPHANESI<- [ {ad,resim}, ... ]  (~35 KB; /api/oyuncu-fotolari)
//
// "Benzer Oyunlar" icin veriler-liste.js zaten yuklenir (tum oyunların
// hafif kusurati) ve oyun-detay.js onu FILM_BENZER_KAYNAK olarak kullanir.
//
// ⚠️ GERI ÇEKİLME (fallback): sunucu yoksa/eski surumse (API 404) sayfa
// ESKI davranisa doner: oyun-detay.js'in kendi kendine veriler.js cagirma
// yolu devreye girer. Bu yuzden API cagrilari basarisiz oldugunda sessizce
// `window.FILM_VERI_HAZIR = false` birakilir.
//
// ⚠️ HAZIR SIRASI: oyun-detay.js GEC yuklendigi icin (defer, sonra) bu
// dosyanin da "defer" olmasi yetmez — API cevabi oyun-detay.js'ten SONRA
// gelebilir. Bu yuzden burada `FILM_HAZIR` adinda bir soz (promise) kurulur
// ve oyun-detay.js o sozu bekler.
(function () {
    'use strict';

    var filmId = null;
    try { filmId = new URLSearchParams(location.search).get('id'); } catch (e) { }

    // oyun-detay.js bu sozu bekler; icinde hazir/basarisiz bilgisi olur.
    var cozumle, reddet;
    window.FILM_HAZIR = new Promise(function (r, j) { cozumle = r; reddet = j; });

    if (!filmId) { reddet(new Error('id yok')); return; }

    // Küçük yardımcı: JSON çek, hatada null.
    function cek(yol) {
        return fetch(yol, { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .catch(function () { return null; });
    }

    // Actor anahtarı: oyun-detay.js'teki adAnahtari ile AYNI (yalnızca Türkçe
    // aksanlar sadeleşir; latin-dışı harfler KORUNUR — bkz. TUZAK 55).
    window.adAnahtariVarsaKur = function () { };

    Promise.all([
        cek('/api/film/' + encodeURIComponent(filmId)),
    ]).then(function (sonuc) {
        var filmCevap = sonuc[0];

        if (!filmCevap || !filmCevap.film) {
            // ── GÜVENLİ GERİ ÇEKİLME: API YOKSA TAM veriler.js YÜKLE ───────
            // Sunucu ucu erişilemezse (statik önizleme, API hatası) sayfa
            // BOŞ KALMAMALI. Eski davranışa dönülür: tam veriler.js dinamik
            // yüklenir ve film ondan bulunur. Normal çalışmada bu yol HİÇ
            // çalışmaz (API 1 KB ile anında yanıt verir); yalnızca acil
            // durumda devreye girer.
            window.FILM_VERI_HAZIR = false;
            var yedek = document.createElement('script');
            yedek.src = 'veriler.js';
            yedek.onload = function () { reddet(new Error('film_yok_yedek_yuklendi')); };
            yedek.onerror = function () { reddet(new Error('film_yok')); };
            document.head.appendChild(yedek);
            return;
        }

        window.FILM_VERI_HAZIR = true;

        // 1) BU FILMIN TAM KAYDI — ayri ad altinda.
        //    ⚠️ NEDEN `FILM_KUTUPHANESI`'ne YAZILMAZ: bu sayfada
        //    `veriler-liste.js` de yuklenir ve O da `const FILM_KUTUPHANESI`
        //    tanimlar. Ikisi çakisirsa "Identifier has already been
        //    declared" hatasi olur ve sayfa komple çoker (olculdu). Bu
        //    yuzden kesinlikle ayri isim: FILM_DETAY.
        window.FILM_DETAY = filmCevap.film;

        // 2) BENZER FILMLER kaynagi TEMBEL yuklenir (bkz. asagidaki
        //    benzerKaynagiYukle). `veriler-liste.js` 1.17 MB oldugu icin
        //    ilk ekranda INMEZ; bolum gorunur olunca cagrilir.
        window.FILM_BENZER_HAZIR = false;

        // 3) OYUNCU_KUTUPHANESI = BU oyunun kadrosundan, fotografi olanlar.
        //    (oyun-veri.js `o.ad`/`o.resim` bekler; oyun-detay.js anahtari
        //    `adAnahtari(o.ad)` ile uretir. Yalnizca kadro gonderilir —
        //    tum oyuncular ~1 MB tutuyordu, kadro ~1 KB.)
        var fotolar = filmCevap.oyuncuFotolari || {};
        var dizi = [];
        for (var ad in fotolar) {
            if (Object.prototype.hasOwnProperty.call(fotolar, ad)) {
                dizi.push({ ad: ad, resim: fotolar[ad] });
            }
        }
        window.OYUNCU_KUTUPHANESI = dizi;

        cozumle(filmCevap.film);
    }).catch(function (e) {
        window.FILM_VERI_HAZIR = false;
        reddet(e);
    });

    // ── BENZER FILMLER ICIN TEMBEL VERI YUKLEYICI ─────────────────────────
    // `veriler-liste.js` (1.17 MB br) TUM oyunların hafif kusuratini tasir;
    // benzerlik hesabi icin gereklidir ama ILK EKRANDA DEGIL. Bolum ekrana
    // yaklasinca bu fonksiyon cagrilir: dosya bir kez indirilir, sonra
    // `benzeriKur` yeniden tetiklenir. Ayni dosya tum liste sayfalarinda
    // kullanildigindan tarayici onbelleginde kalir.
    var benzerYukleniyor = false;
    window.benzerKaynagiYukle = function () {
        if (window.FILM_BENZER_HAZIR) return Promise.resolve(true);
        if (benzerYukleniyor) return window.FILM_BENZER_PROMISE;
        benzerYukleniyor = true;
        window.FILM_BENZER_PROMISE = new Promise(function (coz) {
            var s = document.createElement('script');
            s.src = 'veriler-liste.js';
            s.async = true;
            s.onload = function () {
                try {
                    if (typeof FILM_KUTUPHANESI !== 'undefined' && FILM_KUTUPHANESI.length) {
                        window.FILM_BENZER_KAYNAK = FILM_KUTUPHANESI;
                        window.FILM_BENZER_HAZIR = true;
                    }
                } catch (e) { }
                window.benzerHazirBildir();
                coz(true);
            };
            s.onerror = function () { window.benzerHazirBildir(); coz(false); };
            document.head.appendChild(s);
        });
        return window.FILM_BENZER_PROMISE;
    };

    // oyun-detay.js benzer kaynagi gelince bu olayi bekler.
    window.benzerHazirBildir = function () {
        try { document.dispatchEvent(new Event('benzer-veri-hazir')); } catch (e) { }
    };
})();

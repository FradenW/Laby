// afis-kuyruk.js - Wikipedia yedek afis getirici
//
// NEDEN BU DOSYA VAR:
// Sayfada yuzlerce film var ve cogunun afis dosyasi diskte yok. Tarayici hepsini
// AYNI ANDA Wikipedia'dan isterse, Wikipedia bir noktadan sonra 429 (rate limit)
// dondurur ve resimler yuklenmez. Belirti: alfabetik sirada belirli bir harften
// sonraki tum resimler bos kalir.
//
// COZUM:
//  - Istekleri kuyruga al, ayni anda en fazla 3 istek gonder.
//  - 429 gelirse bekleyip tekrar dene.
//  - Sayfa tarafi tembel yukleme (IntersectionObserver) kullanir; sadece ekranda
//    gorunen afisler istek atar.
//
// ONEMLI: Burada resim BOYUTU OLCULMEZ. Her aday icin resmi indirip boyutuna
// bakmak istek sayisini katlar ve sayfayi cok yavaslatir. Afis/afis olmayan
// ayrimi yapilmaz; Wikipedia'nin dondurdugu gorsel kullanilir.

(function () {
    'use strict';

    // Yerel afisler diskte oldugu icin (resimler/ klasoru) bu yedek mekanizma
    // nadiren devreye girer; sadece gercekten eksik olanlarda Wikipedia'ya gidilir.
    //
    // MOBIL: eszamanliligi 6 -> 3'e dusuruldu. Telefonda ayni anda 6 ag
    // istegi + donen gorselin cozulmesi kaydirmayi belirgin yavaslatiyor.
    // Yerel afisler diskte oldugu icin bu kuyruk nadiren calisir; yavac
    // yuklemenin kullaniciya gorunur bir gecikme yaratmasi beklenmez.
    var mobilMi = window.matchMedia &&
        window.matchMedia('(max-width: 900px)').matches;

    var MAX_ESZAMANLI = mobilMi ? 3 : 6;   // ayni anda en fazla bu kadar istek
    var ISTEK_GECIKME = mobilMi ? 110 : 60; // istekler arasi minimum bekleme (ms)
    var YENIDEN_DENEME = 1500;  // 429 gelince beklenecek sure (ms)

    var aktif = 0;
    var kuyruk = [];
    var sonIstekZamani = 0;

    function bekle(ms) {
        return new Promise(function (r) { setTimeout(r, ms); });
    }

    // Kuyruktan siradaki isi alip calistir
    function calistir() {
        if (aktif >= MAX_ESZAMANLI || kuyruk.length === 0) return;

        aktif++;
        var is = kuyruk.shift();

        // Iki istek arasinda en az ISTEK_GECIKME kadar bosluk birak
        var simdi = Date.now();
        var gecen = simdi - sonIstekZamani;
        var beklenecek = Math.max(0, ISTEK_GECIKME - gecen);
        sonIstekZamani = simdi + beklenecek;

        bekle(beklenecek)
            .then(function () { return is.gorev(); })
            .then(function (sonuc) { is.coz(sonuc); })
            .catch(function () { is.coz(null); })
            .then(function () {
                aktif--;
                calistir();
            });
    }

    function siraya(gorev) {
        return new Promise(function (coz) {
            kuyruk.push({ gorev: gorev, coz: coz });
            calistir();
        });
    }

    // 429 gelirse bekleyip ayni istegi tekrar dener
    function fetch429(url, deneme) {
        if (deneme === undefined) deneme = 3;
        return siraya(function () {
            return fetch(url).then(function (r) {
                if (r.status === 429) return { _429: true };
                return r.json().then(function (d) { return d; }, function () { return null; });
            }, function () { return null; });
        }).then(function (d) {
            if (d && d._429) {
                if (deneme <= 0) return null;
                return bekle(YENIDEN_DENEME * (4 - deneme)).then(function () {
                    return fetch429(url, deneme - 1);
                });
            }
            return d;
        });
    }

    // Baslik adaylarini sirayla dene, olmazsa arama API'sine dus
    function baslikDene(ad, yil, i) {
        var adaylar = [ad + '_(' + yil + '_film)', ad + '_(film)', ad];
        if (i >= adaylar.length) return aramaDene(ad, yil, 0);

        var url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(adaylar[i]);
        return fetch429(url).then(function (d) {
            // Anlam ayrimi sayfalari afis dondurmez; atla
            if (d && d.type === 'disambiguation') return baslikDene(ad, yil, i + 1);
            if (d && d.thumbnail && d.thumbnail.source) {
                // URL'deki "/330px-" DEGISTIRILMEZ: Wikipedia artik
                // thumb.wikimedia.org biciminde URL donuyor ve bu alan adi
                // bazi dosyalarda farkli boyut istegini 400 ile reddediyor.
                return d.thumbnail.source;
            }
            return baslikDene(ad, yil, i + 1);
        });
    }

    // Baslik tutmazsa arama endpoint'i (cok daha dayanikli)
    function aramaDene(ad, yil, j) {
        var sorgular = [ad + ' ' + yil + ' film', ad + ' film', ad];
        if (j >= sorgular.length) return Promise.resolve(null);

        var url = 'https://en.wikipedia.org/w/rest.php/v1/search/page?q=' +
            encodeURIComponent(sorgular[j]) + '&limit=3';
        return fetch429(url).then(function (d) {
            var sayfalar = (d && d.pages) || [];
            for (var k = 0; k < sayfalar.length; k++) {
                if (sayfalar[k].thumbnail && sayfalar[k].thumbnail.url) {
                    return sayfalar[k].thumbnail.url;
                }
            }
            return aramaDene(ad, yil, j + 1);
        });
    }

    // Diskte olmayan afisin yerine Wikipedia'dan gorsel bul
    window.afisBul = function (ad, yil) {
        return baslikDene(ad, yil, 0);
    };

    // Bir img elemanina yedek afis bagla.
    // ONEMLI: src atamasi bu fonksiyon cagrildiktan SONRA yapilmali,
    // yoksa hata olayi (error) handler baglanmadan once tetiklenir.
    window.afisYedekBagla = function (img, ad, yil) {
        img.onerror = function () {
            if (this.dataset.tried) return;
            this.dataset.tried = '1';
            var self = this;
            window.afisBul(ad, yil).then(function (url) {
                if (url) {
                    self.src = url;
                    self.style.opacity = '';
                } else {
                    // ⚠️ `display:none` DEĞİL `opacity:0` (5 Ekim 2026).
                    // NEDEN: `display:none` elemanın layout kutusunu KALDIRIR;
                    // iki zararı var:
                    //  1) kart yüksekliği ÇÖKER → altındaki içerik zıplar
                    //     (layout shift — "boş kapak" şikayetinin parçası).
                    //  2) IntersectionObserver elemanı HİÇ "görünür" saymaz,
                    //     sonradan kapak bulunsa bile yüklenmez.
                    // `opacity:0` kutuyu korur: ne zıplama ne gözlemci kaybı.
                    // (Aynı tuzak oyuncu kartlarında yaşanmıştı — bkz.
                    // hafıza: cinemaze-avatar-tuzagi, TUZAK 31.)
                    self.style.opacity = '0';
                }
            });
        };
    };
})();

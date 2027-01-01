// kartlar.js — Ortak film karti ureteci
//
// NEDEN VAR: Film kartlari 4 ayri sayfada, 4 ayri elle yazilmis sablonla
// uretiliyordu (index, tumdehlizler, turler, profil). "Listeye ekle"
// butonu eklemek icin hepsine ayri ayri dokunmak gerekiyordu ve afis yedek
// zinciri (onerror -> Wikipedia) de 4 yerde kirilgan bicimde tekrarlaniyordu.
// Bu dosya ikisini de tek yere toplar.
//
// KULLANIM:
//   kap.innerHTML = oyunlar.map(function(f){ return CMKart.html(f); }).join('');
//   CMKart.bagla(kap);
//
// KART YAPISI (onemli degisiklik):
//   ONCE: <a class="movie-card" href="..."> ...kart... </a>
//   SONRA: <div class="movie-card" data-film-id="...">
//            <a class="movie-card-link" href="..."> ...kart... </a>
//            <button class="cm-ekle" data-film-id="...">＋</button>
//          </div>
//
//   Neden: <a> etiketinin ICINE <button> koymak gecersiz HTML'dir ve
//   dokunmatikte iki tiklama catisir. Bu yuzden buton kardes eleman oldu.
//   Gorunumun bozulmamasi icin .movie-card-link { display: contents }
//   kullanilir (kullanici.css) — link yerlesimde yok sayilir, cocuklari
//   dogrudan kartin akisina girer.

(function () {
    'use strict';

    // ── Yardimci: HTML kacis ────────────────────────────────────────────
    // Film verisi veriler.js'ten gelir (bizim kontrolumuzde) ama yine de
    // kacis yapilir: bir gun veri baska kaynaktan gelirse acik olusmasin.
    function kacis(s) {
        if (s === undefined || s === null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    var sayac = 0;

    // ── Tembel yukleme gozlemcisi ───────────────────────────────────────
    // 200+ resim ayni anda istek atarsa Wikipedia 429 (rate limit) doner ve
    // listenin belirli bir noktasindan sonrasi bos kalir. Bu yuzden resimler
    // yalnizca ekrana yaklastiginda yuklenir.
    //
    // rootMargin NEDEN KUCULTULDU (2500px -> 600px):
    // Geniz margin, kaydirma sirasinda ekranin COK altindaki onlarca gorseli
    // AYNI ANDA yuklemeye baslar. Telefonda bu, tek bir karede onlarca ag
    // istegi + goruntu cozme islemi demek; kaydirma tam da o anda takilir.
    // 600px, kullanici o noktaya varmadan gorselin yuklenmesini bitirmeye
    // yeter (ekranin ~1.5 kati) ve yuku zamana yayar.
    //
    // Mobilde daha da daraltilir: dar ekranda tek karede gorunen kart
    // sayisi azdir, buyuk margin gereksiz yuk bindirir.
    var mobilMi = window.matchMedia &&
        window.matchMedia('(max-width: 900px)').matches;
    var yuklemeMarji = mobilMi ? '900px 0px' : '1200px 0px';

    var gozlemci = ('IntersectionObserver' in window)
        ? new IntersectionObserver(function (girisler) {
            girisler.forEach(function (g) {
                if (!g.isIntersecting) return;
                var img = g.target;
                gozlemci.unobserve(img);
                resmiYukle(img);
            });
        }, { rootMargin: yuklemeMarji })
        : null;

    // Resmi (varsa srcset'iyle birlikte) yukler. srcset ONCE atanir —
    // tarayici ikisini birlikte degerlendirip dogru varyanti secer.
    function resmiYukle(img) {
        var kart = img.closest && img.closest('[data-film-id]');
        var ozel = kart && typeof window.__labyOzelPosterAl === 'function' ? window.__labyOzelPosterAl(kart.getAttribute('data-film-id')) : null;
        if (ozel) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.src = ozel; return; }
        if (img.dataset.srcset) img.srcset = img.dataset.srcset;
        if (img.dataset.src) img.src = img.dataset.src;
    }

    function tembelYukle(img) {
        if (!gozlemci) {
            // Gozlemci yoksa (eski tarayici): hemen yukle
            resmiYukle(img);
            return;
        }
        gozlemci.observe(img);
    }

    // ── Afis yedek zinciri ──────────────────────────────────────────────
    // Yerel afis yoksa Wikipedia'dan dener. Kuyruk sistemi (afis-kuyruk.js)
    // yuklu ise onu kullanir; degilse dogrudan dener.
    //
    // DIKKAT: src ONCE baglanmaz. Dosyasi olmayan resim, onerror baglanmadan
    // hata verirse yedek hic tetiklenmez. Bu yuzden once handler, sonra src.
    function afisBagla(img, film, secenekler) {
        if (!img) return;
        secenekler = secenekler || {};

        if (typeof window.afisYedekBagla === 'function') {
            window.afisYedekBagla(img, film.ad, film.yil);
            // Tembel yukleme istenmisse gozlemciye ver; degilse hemen yukle.
            if (secenekler.tembel) tembelYukle(img);
            else resmiYukle(img);
            return;
        }

        // Yedek: basit Wikipedia denemesi (afis-kuyruk.js yuklu degilse)
        var denendi = false;
        img.addEventListener('error', function () {
            if (denendi) { img.style.opacity = '0.15'; return; }
            denendi = true;
            var ad = String(film.ad || '').replace(/ /g, '_');
            var adaylar = [
                'https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(ad + '_(film)'),
                'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(ad + '_(film)'),
                'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(ad),
            ];
            var sira = 0;
            function dene() {
                if (sira >= adaylar.length) { img.style.opacity = '0.15'; return; }
                fetch(adaylar[sira++])
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (v) {
                        var url = v && v.thumbnail && v.thumbnail.source;
                        if (url) img.src = url.replace(/\/\d+px-/, '/500px-');
                        else dene();
                    })
                    .catch(dene);
            }
            dene();
        });
        if (secenekler.tembel) tembelYukle(img);
        else resmiYukle(img);
    }

    // ── Kart ureteci ────────────────────────────────────────────────────
    // secenekler:
    //   sinif       : karta eklenecek ek sinif
    //   gorselSinif : gorsel sarmalayicisinin sinifi. Varsayilan 'movie-poster'.
    //                 kategoriler.html 'movie-img-wrapper' kullaniyor.
    //   resimSinif  : <img> sinifi. Varsayilan yok; kategoriler.html 'movie-img'.
    //                 NOT: kategoriler.html resmi HEMEN yukluyor (src), tembel degil.
    //   etiketler   : true ise tema etiketleri basilir (varsayilan true)
    //   etiketAdet  : kac tema gosterilecek (varsayilan 2)
    //   icerikHtml  : verilirse varsayilan .movie-info blogu yerine bu HTML
    //                 kullanilir. kategoriler.html yil+Metacritic satiri ve kendi
    //                 etiket bicimini kullandigi icin bu secenek var.
    // ── srcset üretimi (5 Ekim 2026, mobil hız) ─────────────────────────
    //
    // NEDEN: kapakler w500 (~85 KB) ve mobilde 114-200 px gösteriliyor.
    // Yavaş 4G'de ilk 42 kart ~1.3 MB ediyordu. `_afis_varyant.js` her
    // kapakin 200 px'lik kopyasını `resimler/w200/` altına üretir; burada
    // ikisini `srcset` ile sunup seçimi tarayıcıya bırakıyoruz.
    //
    // ⚠️ `data-srcset` + `sizes` kullanılır (`srcset` DEĞİL): asıl atama
    // `tembelYukle` içinde, gözlemci görünür olunca yapılır. Sebep — aynı
    // `data-src` deseni: kaynağı erkenden atamak, gözlemciden önce
    // yüklenmesine yol açar. `sizes`: yerleşim CSS'ini tarayıcıya bildirir
    // (mobilde ~200 px, masaüstünde 220 px kart).
    //
    // `afisYol` boşsa (nadir) srcset üretilmez — tek kaynak yetmez.
    function srcsetVer(film, resimSinif) {
        var yol = String(film.afis || '');
        if (!yol) return '';
        // "resimler/X.jpg" -> w200 kardeşi "resimler/w200/X.jpg"
        var m = yol.match(/^resimler\/([^/]+)$/);
        if (!m) return '';
        var w200 = 'resimler/w200/' + m[1];
        // ⚠️ VARYANT GENISLIGI YUVADAN KUCUK OLAMAZ (16 Ekim 2026 — olculdu).
        // Tarayici adayi `sizes` ile bildirilen yuvaya gore secer ve
        // GEREKLI PIKSELDEN KUCUK olan adayi REDDEDER:
        //   kart yuvasi masaustunde 231 px olculdu; "200w" adayi 200 < 220
        //   (sizes) oldugu icin hicbir cihazda secilmedi -> her zaman
        //   500w (tam boyut, ~90 KB) indi. "1w" yazmak da cozmedi: etkin
        //   yogunluk 1/220 < 1 kaldigi icin tarayici yine buyuk adayi secti.
        // COZUM: `_afis_varyant.js` artik 300 px uretir (GENISLIK=300) ve
        // burada durustce "300w" olarak bildirilir. Boylece 1x ekranda
        // (gereken ~220-275 px) kucuk aday secilir; 2x/3x ekranda
        // (gereken 440-690 px) tarayici kendiliginden 500w'ye cikar.
        // Kart basina tipik: 90 KB -> ~25 KB.
        var sizes = resimSinif ? '180px' : '(max-width:900px) 45vw, 220px';
        return ' data-srcset="' + kacis(w200) + ' 300w, ' + kacis(yol) + ' 500w"' +
            ' sizes="' + kacis(sizes) + '"';
    }

    function html(film, secenekler) {
        secenekler = secenekler || {};
        var gorselSinif = secenekler.gorselSinif || 'movie-poster';
        var etiketAdet = secenekler.etiketAdet === undefined ? 2 : secenekler.etiketAdet;
        var uid = 'cm-img-' + (sayac++);
        var ozelAfis = (typeof window.__labyOzelPosterAl === 'function' && window.__labyOzelPosterAl(film.id)) || '';
        var afisKaynak = ozelAfis || film.afis;
        var srcsetAttr = ozelAfis ? '' : srcsetVer(film, secenekler.resimSinif);

        var resimSinifAttr = secenekler.resimSinif
            ? ' class="' + kacis(secenekler.resimSinif) + '"' : '';

        // Gorsel + icerik: cagiran taraf kendi blogunu verdiyse onu kullan.
        // NOT: resim her zaman data-src ile yazilir, src ASLA burada
        // atanmaz. Sebep: dosyasi olmayan bir resim, yedek handler'i
        // baglanmadan hata verirse yedek hic tetiklenmez. Kaynagi atama isi
        // bagla() icinde, handler baglandiktan SONRA yapilir.
        var govde;
        if (secenekler.icerikHtml) {
            govde =
                (gorselSinif
                    ? '<div class="' + kacis(gorselSinif) + '">' +
                          '<img decoding="async" data-src="' + kacis(afisKaynak) + '"' + srcsetAttr +
                          ' alt="' + kacis(film.ad) + '"' +
                          resimSinifAttr + ' id="' + uid + '">' +
                      '</div>'
                    : '') +
                secenekler.icerikHtml;
        } else {
            var etiketHtml = '';
            if (secenekler.etiketler !== false) {
                etiketHtml = (film.temalar || []).slice(0, etiketAdet).map(function (t) {
                    var sid = temaSlug(t);
                    return '<span class="tag" onclick="event.stopPropagation();' +
                        ' window.location.href=\'kategoriler.html?tur=' + kacis(sid) + '\';' +
                        ' return false;">' + kacis(t) + '</span>';
                }).join('');
            }
            // ── OYUN KIMLIGI: KUNYE SATIRI ───────────────────────────────
            // SINEMA kartinda yalnizca baslik + etiketler vardi.
            // OYUN kartinda basligin USTUNDE mono bir kunye satiri durur:
            //   "1998 · 96"  (yil · Metacritic)
            // Bu, oyun magaza kartlarinin kendi dilidir ve kartin film
            // karti gibi degil "sayfa/kartus" gibi okunmasini saglar.
            // Puan yoksa (bazi oyunlarda Metacritic bos) yalnizca yil yazilir.
            var kunyeParcalari = [];
            if (film.yil) kunyeParcalari.push(kacis(film.yil));
            if (film.imdb) kunyeParcalari.push('&#9632; ' + kacis(film.imdb));
            var kunyeHtml = kunyeParcalari.length
                ? '<div class="oy-kunye">' + kunyeParcalari.join('<span class="oy-ayrac">·</span>') + '</div>'
                : '';

            govde =
                '<div class="' + kacis(gorselSinif) + '">' +
                    '<img decoding="async" data-src="' + kacis(afisKaynak) + '"' + srcsetAttr +
                    ' alt="' + kacis(film.ad) + '"' +
                    resimSinifAttr + ' id="' + uid + '">' +
                '</div>' +
                '<div class="movie-info">' +
                    kunyeHtml +
                    '<h3 class="movie-title">' + kacis(film.ad) + '</h3>' +
                    etiketHtml +
                '</div>';
        }

        // NOT: Eski surumde kart kosesinde bir "＋" dugmesi vardi. Kullanici
        // "kaba duruyor" dedi ve kaldirilmasini istedi; yerine afise UZUN
        // BASINCA acilan bir secenek menusu geldi (kullanici.js icinde).
        // Kart uzerindeki data-* alanlari o menusuye kaynaklik eder.
        return '<div class="movie-card' + (secenekler.sinif ? ' ' + kacis(secenekler.sinif) : '') +
            '" data-film-id="' + kacis(film.id) + '"' +
            ' data-film-ad="' + kacis(film.ad) + '">' +
            '<a class="movie-card-link" href="oyun-detay.html?id=' + kacis(film.id) + '">' +
                govde +
            '</a>' +
            '</div>';
    }

    // Tema etiketini tur id'sine cevirir (kategoriler.html ile ayni mantik)
    function temaSlug(etiket) {
        var s = String(etiket).replace(/^#/, '').toLowerCase();
        var harita = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
        s = s.replace(/[çğıöşü]/g, function (h) { return harita[h]; });
        return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // ── Baglama ─────────────────────────────────────────────────────────
    // Kap icindeki butun kartlarin afis yedegini ve "+" butonlarini baglar.
    // Sayfa kendi script'inden SONRA cagrilmali.
    function bagla(kap, secenekler) {
        var kok = kap || document;
        secenekler = secenekler || {};

        // 1) Afisler
        var resimler = kok.querySelectorAll('.movie-card img[data-src]');
        Array.prototype.forEach.call(resimler, function (img) {
            if (img.dataset.afisBagli) return;
            img.dataset.afisBagli = '1';

            // Kartin hangi oyuna ait oldugunu bul
            var kart = img.closest('.movie-card');
            var filmId = kart ? kart.getAttribute('data-film-id') : null;
            var film = { ad: img.alt || '', yil: null, afis: img.getAttribute('data-src') || '' };

            if (filmId && typeof FILM_KUTUPHANESI !== 'undefined') {
                var kayit = FILM_KUTUPHANESI.find(function (f) { return f.id === filmId; });
                if (kayit) film = { ad: kayit.ad, yil: kayit.yil, afis: kayit.afis };
            }
            afisBagla(img, film, { tembel: !!secenekler.tembel });
        });

        // 2) Ayraclar (16 oyunda bir)
        //
        // SECENEK: `ayracsiz: true` — PARCALI (sonsuz kaydirma) ciziminde
        // kullanilir. Sebep: ayraclariYerlestir() her cagrilda MEVCUT TUM
        // ayraclari silip bastan koyar; her partide cagrilirsa O(n^2) olur
        // ve ayraclar DOM'dan cikip yeniden girer (gereksiz reflow).
        // Parcali cizimde sayfa ayraclari KENDISI, o partinin araligindaki
        // 16'nin katlarina ekler (bkz. tumoyunlar.html).
        if (!secenekler.ayracsiz) {
            ayraclariYerlestir(kok);
        }

        // 3) "+" butonlari
        // YUKLEME SIRASI: sayfalarin kendi script'leri HTML ayristirilirken
        // calisir; kullanici.js ise "defer" oldugu icin ANCAK ayristirma
        // bittikten sonra. Yani bu noktada window.CM henuz olmayabilir.
        // Bu yuzden hazir degilse DOMContentLoaded'a kuyruklanir.
        // (kullanici.js de kendi basla() icinde butonlari baglar; buradaki
        //  cagri yalnizca erken baglama icin bir guvence.)
        butonlariBagla(kok);
    }

    // ══════════════════════════════════════════════════════════════════════
    //  AYRACLAR — her 16 oyunda bir bosluk (Letterboxd tarzi)
    // ══════════════════════════════════════════════════════════════════════

    // NEDEN AYRI BIR ELEMAN, NEDEN margin DEGIL:
    // Grid duzeninde bir karta `margin-top` vermek satiri asagi ITMEZ;
    // yalnizca o karti kendi hucresinin icinde kaydirir. Sonuc: bosluk
    // degil, tek bir karti "kaymis" gibi gosterir (kullanici bunu fark
    // etti: "bosluk sadece 16. oyunda en bastakine uygulanmis, o kisalmis").
    //
    // Gercek satir atlamasi icin izgaranin TAMAMINI kaplayan bir eleman
    // gerekir. CSS'te grid-column: 1 / -1 bunu yapar: eleman bulundugu
    // satiri tamamen kaplar ve sonraki kartlar ALT SATIRA gecer.
    //
    // ONCEKI DENEMELER (ikisi de basarisiz):
    //   1) ::before ile kart disina tasan cizgi -> .movie-card'daki
    //      overflow:hidden + contain:layout paint kirpar, gorunmez.
    //   2) Karta margin-top -> yukarida aciklandigi gibi satiri kaydirmaz.
    // ══════════════════════════════════════════════════════════════════════
    //  AYRAC ARALIGI ARTIK SABIT DEGIL — SUTUN SAYISININ KATI
    //
    //  YAŞANAN SORUN: aralik 16'ya sabitlenmisti ve mobilde izgara 3 sutun
    //  olunca (Ekim 2026 degisikligi) uyumsuz kaldi. Kabaca 16 / 3 = 5 tam
    //  satir + 1 TASAN kart. Yani ara bosluk, son satirda tek kalan bir
    //  kart yuzunden "kirik" gorunuyordu — kullanici: "her parcada 1 film
    //  tasmis, cok cirkin duruyor."
    //
    //  COZUM: aralik = sutun sayisinin katlari icinde, hedefe (~16) en
    //  yakin deger. Boylece her bolum TAM satirlarla biter:
    //      3 sutun -> 15 (5 satir)   4 sutun -> 16 (4 satir)
    //      2 sutun -> 16 (8 satir)   6 sutun -> 18 (3 satir)
    //
    //  Kalan oyunlar (toplam araligin kati degilse) son satirda toplanir;
    //  bu kacinilmaz ve kullanicinin de kabul ettigi durum:
    //  "toplam film uce bolunmuyorsa tasma en asagidaki son oyunda
    //   yasanabilir ama siralar ucer ucer simetrik olmali."
    // ══════════════════════════════════════════════════════════════════════
    var AYRAC_HEDEF = 16;   // istenen ortalama aralik (eski sabit deger)

    // Izgaranin o an kac sutun oldugunu OLCER (CSS'ten, tahmin etmeden).
    function sutunSayisi(izgara) {
        var s = getComputedStyle(izgara).gridTemplateColumns;
        if (!s || s === 'none') return 1;
        // "117px 117px 117px" -> 3 ; bazi tarayicilar "repeat(3, ...)" doner
        var tekrar = s.match(/repeat\(\s*(\d+)/);
        if (tekrar) return parseInt(tekrar[1], 10);
        return s.trim().split(/\s+/).length;
    }

    // Sutun sayisinin kati olan, hedefe en yakin aralik.
    function ayracAraligi(izgara) {
        var sutun = sutunSayisi(izgara);
        if (sutun <= 1) return AYRAC_HEDEF;
        var tur = Math.max(1, Math.round(AYRAC_HEDEF / sutun));
        return tur * sutun;
    }

    function ayraclariYerlestir(kok) {
        // DIKKAT — KOK NEDEN KONTROL EDILIYOR:
        // bagla() bu fonksiyonu `ayraclariYerlestir(grid)` seklinde cagiriyor,
        // yani gecirilen eleman ZATEN izgaranin kendisi. Ama asagidaki
        // querySelectorAll o elemanin ICINDE .movie-grid ariyor ve hicbir sey
        // bulamiyordu — ayraclar bu yuzden hic eklenmiyordu (test yakaladi).
        //
        // Cozum: hem kokun kendisi izgara olabilir, hem de kokun icinde
        // izgara(lar) olabilir. Ikisini birden topluyoruz.
        var izgaralar = [];
        if (kok && kok.classList && kok.classList.contains('movie-grid')) {
            izgaralar.push(kok);
        }
        var iceridekiler = kok.querySelectorAll('.movie-grid');
        Array.prototype.forEach.call(iceridekiler, function (g) {
            if (izgaralar.indexOf(g) < 0) izgaralar.push(g);
        });

        Array.prototype.forEach.call(izgaralar, function (izgara) {
            // Onceki ayraclari temizle (yeniden render edilirse ciftlenmesin)
            var eskiler = izgara.querySelectorAll('.cm-ayrac');
            Array.prototype.forEach.call(eskiler, function (e) {
                if (e.parentNode) e.parentNode.removeChild(e);
            });

            // DIKKAT: `:scope > .movie-card` kullanilmadi. Bazi tarayicilar
            // ve headless ortamlar :scope'u desteklemiyor ve sorgu sessizce
            // BOS donuyor — ayrac hic eklenmiyordu (test yakaladi).
            // Bunun yerine dogrudan cocuklari gezip filtreliyoruz.
            var tumCocuklar = izgara.children;
            var kartlar = [];
            for (var c = 0; c < tumCocuklar.length; c++) {
                if (tumCocuklar[c].classList &&
                    tumCocuklar[c].classList.contains('movie-card')) {
                    kartlar.push(tumCocuklar[c]);
                }
            }
            // Aralik, izgaranin O ANKI sutun sayisindan hesaplanir.
            var aralik = ayracAraligi(izgara);
            if (kartlar.length <= aralik) return;

            // Sondan basa ekle: araya giren elemanlar index'i kaydirmasin
            for (var i = kartlar.length - 1; i >= aralik; i--) {
                if (i % aralik !== 0) continue;

                var ayrac = document.createElement('div');
                ayrac.className = 'cm-ayrac';
                ayrac.setAttribute('aria-hidden', 'true');
                // Kartin HEMEN ONCESINE ekle
                izgara.insertBefore(ayrac, kartlar[i]);
            }
        });
    }

    // Sonsuz kaydirma (parcali cizim) icin: verilen GLOBAL indeks bir ayrac
    // konumuna denk geliyor mu? Sayfalar bunu kullanarak ayraclari partinin
    // ICINDE, dogru yerlere koyar (ayraclariYerlestir() cagrilmaz, bkz.
    // `secenekler.ayracsiz`). Aralik izgaradan olculur, sabit degildir.
    function ayracGerekliMi(izgara, indeks) {
        if (indeks <= 0) return false;
        return indeks % ayracAraligi(izgara) === 0;
    }

    var bekleyenKaplar = [];

    function butonlariBagla(kok) {
        if (window.CM && typeof window.CM.kartButonlariniBagla === 'function') {
            window.CM.kartButonlariniBagla(kok);
            return;
        }
        // kullanici.js hazir degil: kuyruga al
        if (bekleyenKaplar.indexOf(kok) < 0) bekleyenKaplar.push(kok);
        if (!butonlariBagla.kuyrukKuruldu) {
            butonlariBagla.kuyrukKuruldu = true;
            document.addEventListener('DOMContentLoaded', function () {
                var kuyruk = bekleyenKaplar.slice();
                bekleyenKaplar.length = 0;
                kuyruk.forEach(function (k) {
                    if (window.CM && typeof window.CM.kartButonlariniBagla === 'function') {
                        window.CM.kartButonlariniBagla(k);
                    }
                });
            });
        }
    }

    // ── Disariya acilan arayuz ──────────────────────────────────────────
    window.CMKart = {
        html: html,
        bagla: bagla,
        kacis: kacis,
        temaSlug: temaSlug,
        // Sonsuz kaydirmada partinin ICINE ayrac koymak icin (bkz. yukarida
        // ayracGerekliMi aciklamasi). Aralik izgaradan olculur, sabit degil.
        ayracGerekliMi: ayracGerekliMi,
    };
})();

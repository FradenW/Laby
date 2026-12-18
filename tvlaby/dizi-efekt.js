// dizi-efekt.js — TVLaby gorsel efekt katmani (canli yayin sinyali, studyo isiklari, ON-AIR monitor cercevesi)
//
// Icerik ve islevselligi DEGISTIRMEZ; sadece gorsel efekt ekler.
//   - Arka plan isik lekeleri (projektor isigi)
//   - Yildiz/parcacik dokusu
//   - Basliklara isik gecisi
//   - Afis cercevelerine isik vurgusu
//
// NOT: Kartlarin kaydirinca belirmesi KALDIRILDI. Afisler sayfa acilir
// acilmaz gorunur (kullanici istegi).
//
// Tum efektler susleme amaclidir; kapatilsa site normal calisir.

(function () {
    'use strict';

    // ══════════════════════════════════════════════════════════════════════
    //  ANA ANAHTAR — IMLEC EFEKTI
    //  15 Eylul 2026: kullanici "bu efekti tamamen kaldiralim, daha sonra
    //  tekrar uzerinde dururuz" dedi. Kod SILINMEDI, kapatildi.
    //
    //  Acmak icin: asagidaki degeri true yap. Baska degisiklik gerekmez;
    //  CSS ve cizim kodu yerinde duruyor.
    //
    //  KAPATINCA NE OLUR: fareye bagli serit cizilmez, mousemove dinleyicisi
    //  kurulmaz ve animasyon dongusu HIC baslamaz (bosa CPU harcamaz).
    //  Arka plan efektleri (aurora, isik lekeleri, parcaciklar...) ETKILENMEZ
    //  ve calismaya devam eder.
    // ══════════════════════════════════════════════════════════════════════
    var IMLEC_EFEKTI_ACIK = false;

    // Hareket azaltma tercihi varsa agir efektleri uygulama
    var azHareket = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── ARKA PLAN EFEKTLERI PRO'YA OZEL (12 Ekim 2026) ───────────────────
    // Kullanici istegi: efektleri begeniyor ama ESKI, efeksiz gorunum
    // SADE gorunuyor; efeksiz ekran VARSAYILAN olsun, efektler Pro'da
    // acilsin. `cinelaby_pro` bayragi YALNIZCA sunucunun /api/ben cevabiyla
    // yazilir (kullanici.js) — sitede odeme akisi yok, satin alma Play'de.
    // ⚠️ Masaustu + mobil AYRIMI YOK: Pro uyede her iki cihazda da efekt
    // vardir (mobilde de "uzerindeki yaziya efekt ver" istegi vardi;
    // asagidaki mobil kurallar aynen gecerli — parcacikler haric, onlar
    // mobilde hic kurulmaz).
    var proMu = false;
    try { proMu = localStorage.getItem('tvlaby_pro') === '1'; } catch (_) {}

    var efektTercihi = 'acik';
    try {
        var t = localStorage.getItem('tvlaby_efekt');
        if (t === 'kapali') efektTercihi = 'kapali';
    } catch (_) {}

    // Suslemeler "hareketi azalt" tercihinde, Pro degilse VEYA Pro Sade
    // sectiyse kurulmaz.
    var efektlerKapali = azHareket || !proMu || efektTercihi === 'kapali';

    // ══════════════════════════════════════════════════════════════════════
    //  MOBIL — EFEKTLER GERI ACILDI (16 Eylul, olcumden sonra)
    //
    //  ONCEKI DURUM: `efektlerKapali = azHareket || mobilMi` idi; yani
    //  mobilde susleme katmanlari HIC kurulmuyordu (asagidaki "2. DENEME").
    //  Kullanici: "mobildeki arka plan efektlerine noldu, hem onu kapamissin
    //  hem de hala sayfa acislari kasıyor. Efektleri geri getir."
    //
    //  OLCUM (bu karari tahminle degil veriyle vermek icin yapildi):
    //    - Efektler KAPALI, mobil kaydirma : 60 FPS, 0 takilma
    //    - Efektler ACIK  , mobil kaydirma : 60 FPS, 0 takilma
    //      (67 susleme elemani, 63 animasyon)
    //  Yani mobilde kasmanin kaynagi efektler DEGILDI. Kullanici da bunu
    //  zaten soyluyordu: efektler kapali oldugu halde kasma suruyordu.
    //  Gercek maliyet sayfa ACILISINDAKI JS calismasi (olculdu: 403-608 ms).
    //  Olcum araci: _efekt_maliyet.js
    //
    //  Bu yuzden suslemeler mobilde de kurulur. Maliyet kontrolu artik
    //  `dokunmatikMi` ile yapilir: pahali olan FARE etkilesimleri (kart
    //  egimi, MutationObserver, parallax dongusu) dokunmatikte ZATEN
    //  kapali — bkz. kartEgimi() ve degisiklikIzle() icindeki kontroller.
    //  Ayrica mobil.css'te blur yaricapi yariya indirilir.
    //
    //  GECMIS — iki yanlis deneme, tekrarlanmasin:
    //  1. DENEME: Katmanlar CSS ile gizlendi (display:none). Yetmedi;
    //     elementler yine DOM'a ekleniyor ve animasyonlari hesaplaniyordu.
    //  2. DENEME: Katmanlar hic kurulmadi. FPS duzeldi ama kullanici
    //     "tum CSS'i kesmissin, arka plan simsiyah" dedi.
    // ══════════════════════════════════════════════════════════════════════

    // Dokunmatik cihazda FARE etkilesimi anlamsizdir (kart egimi, parallax).
    // Bunlar yalnizca animasyon degil, her karta ayri olay dinleyicisi
    // baglar ve getBoundingClientRect() ile layout okumasi yapar —
    // 206 kartta kaydirma sirasinda olculebilir yavaslama demektir.
    var dokunmatikMi = ('ontouchstart' in window) ||
        (navigator.maxTouchPoints > 0);

    // ⚠️ ÇİFT TANIM TEMİZLENDİ (12 Ekim 2026): bu satır yukardaki
    // `efektlerKapali = azHareket || !proMu` tanımını EZDİĞİ için Pro
    // kapısı çalışmıyordu — ücretsizde de efektler kuruluyordu.
    // Tek tanım yukarıda, Pro kontrollü.

    // ── Ortak katman ekleyici ─────────────────────────────────────────────
    // Tum arka plan katmanlari bununla eklenir. Hepsinde:
    //   position:fixed, pointer-events:none  (icerigi etkilemez, tiklamayi engellemez)
    function katmanEkle(sinif, icerik) {
        // Varlik kontrolu: sinif adlarinin TAMAMI eslesmeli.
        // ("film-seridi sol" ve "film-seridi sag" ayri katmanlardir;
        //  sadece ".film-seridi" ile kontrol edilirse ikincisi atlanir.)
        var anahtar = '.' + sinif.trim().split(/\s+/).join('.');
        if (document.querySelector(anahtar)) return;
        var kap = document.createElement('div');
        kap.className = sinif;
        kap.setAttribute('aria-hidden', 'true');
        if (icerik) kap.innerHTML = icerik;
        document.body.appendChild(kap);
    }

    // Parcacik dokusu icin rastgele HTML uretir
    function parcacikHtml(adet) {
        var html = '';
        for (var i = 0; i < adet; i++) {
            var sol = Math.round(Math.random() * 100);
            var boyut = 2 + Math.round(Math.random() * 3);
            var gecikme = (Math.random() * 14).toFixed(1);
            var sure = (11 + Math.random() * 12).toFixed(1);
            html += '<i style="left:' + sol + '%;width:' + boyut + 'px;height:' + boyut +
                'px;animation-delay:' + gecikme + 's;animation-duration:' + sure + 's"></i>';
        }
        return html;
    }

    // ── Televizyon Yayin Kimligi: Kanal Frekans Raylari + Neon TV Simgeleri + Yayin Sinyali ──
    function tvKimligiKur() {
        if (azHareket || efektTercihi === 'kapali') return;

        // 1) Sol & Sag TV Kanal / Frekans Kadrani Raylari
        ['sol', 'sag'].forEach(function (yon) {
            if (document.querySelector('.tv-yayin-ray.' + yon)) return;
            var ray = document.createElement('div');
            ray.className = 'tv-yayin-ray ' + yon;
            ray.setAttribute('aria-hidden', 'true');
            document.body.appendChild(ray);
        });

        // 2) Ust Koselerden Yayilan TV Sinyal Yaylari
        if (!document.querySelector('.tv-sinyal-katman')) {
            var sin = document.createElement('div');
            sin.className = 'tv-sinyal-katman';
            sin.setAttribute('aria-hidden', 'true');
            sin.innerHTML =
                '<div class="tv-sinyal-yay sol"><i></i><i></i><i></i></div>' +
                '<div class="tv-sinyal-yay sag"><i></i><i></i><i></i></div>';
            document.body.insertBefore(sin, document.body.firstChild);
        }

        // 3) Yuzen Neon Televizyon & Yayin SVG Simgeleri
        if (!document.querySelector('.tv-ikon-katman')) {
            var tvSvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 10L8.5 5M23 10L27.5 5"/><rect x="4" y="10" width="28" height="20" rx="4"/><rect x="7.5" y="13.5" width="16" height="13" rx="1.8"/><circle cx="27.5" cy="16.5" r="1.4"/><circle cx="27.5" cy="21" r="1.1"/><path d="M26 24.8h3"/></svg>';
            var sinyalSvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="18" cy="18" r="2.6"/><path d="M12.5 12.5a7.8 7.8 0 0 0 0 11M23.5 12.5a7.8 7.8 0 0 1 0 11"/><path d="M8.2 8.2a13.8 13.8 0 0 0 0 19.6M27.8 8.2a13.8 13.8 0 0 1 0 19.6"/></svg>';
            var kumandaSvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="11" y="4" width="14" height="28" rx="4"/><circle cx="15.2" cy="9.2" r="1.1"/><circle cx="20.8" cy="9.2" r="1.1"/><circle cx="18" cy="16" r="2.6"/><path d="M14.5 23h7M14.5 27h7"/></svg>';
            var ekranPlaySvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="3.5" y="7" width="29" height="19" rx="3"/><path d="M15.5 12.6l7.5 4-7.5 4z"/><path d="M12 30h12M18 26v4"/></svg>';
            var uyduSvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11a11 11 0 0 0 16 15L9 11z"/><path d="M17 18.5l5.5-5.5"/><circle cx="24" cy="11.5" r="1.3"/><path d="M21.5 6.5a8 8 0 0 1 8 8M24.5 3.5a11.5 11.5 0 0 1 8 8"/><path d="M10 29l4.5-4.5M7 29h10"/></svg>';
            var canliSvg = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="18" cy="18" r="3.6" fill="currentColor" fill-opacity="0.35"/><circle cx="18" cy="18" r="8.5" stroke-dasharray="5 4"/><circle cx="18" cy="18" r="13.5" stroke-dasharray="3 6"/></svg>';

            var ikonlar = [
                { c: 'ti1', s: tvSvg },
                { c: 'ti2', s: sinyalSvg },
                { c: 'ti3', s: ekranPlaySvg },
                { c: 'ti4', s: kumandaSvg },
                { c: 'ti5', s: uyduSvg },
                { c: 'ti6', s: tvSvg },
                { c: 'ti7', s: canliSvg },
                { c: 'ti8', s: ekranPlaySvg },
                { c: 'ti9', s: sinyalSvg },
                { c: 'ti10', s: kumandaSvg }
            ];
            var kat = document.createElement('div');
            kat.className = 'tv-ikon-katman';
            kat.setAttribute('aria-hidden', 'true');
            kat.innerHTML = ikonlar.map(function (it) {
                return '<span class="tv-ikon-oge ' + it.c + '">' + it.s + '</span>';
            }).join('');
            document.body.insertBefore(kat, document.body.firstChild);
        }

        // 4) Ince TV Tarama Dalgasi & Ust Yayin Pariltisi
        katmanEkle('tv-tarama-dalga');
        katmanEkle('tv-ust-yansima');
    }

    // ── Pro arka plan katmanlari (film seridi ve capraz lazer KALDIRILDI!) ──
    function arkaPlaniKur() {
        if (efektlerKapali) return;
        katmanEkle('aurora',
            '<span></span><span></span><span></span><span></span><span></span><span></span>');
        katmanEkle('arka-plan-doku');
        katmanEkle('arka-plan-isik', '<span></span><span></span><span></span>');
        if (!dokunmatikMi) {
            katmanEkle('parcacik-kap', parcacikHtml(32));
        }
        katmanEkle('renk-perdesi');
    }

    // ── 3) Basliklara isik gecisi ─────────────────────────────────────────
    function baslikIsigi() {
        if (efektlerKapali) return;
        var basliklar = document.querySelectorAll('.section-title, h1');
        Array.prototype.forEach.call(basliklar, function (h) {
            if (h.dataset.isikEklendi) return;
            h.dataset.isikEklendi = '1';
            h.style.transition = 'text-shadow 0.8s ease';
            setTimeout(function () {
                h.style.textShadow = '0 0 26px rgba(var(--aksan2-rgb), 0.42)';
                setTimeout(function () { h.style.textShadow = ''; }, 900);
            }, 300);
        });
    }

    // ── 4) Afis cercevelerine isik vurgusu ────────────────────────────────
    // Kartlarin uzerine gelince baslikla birlikte cerceve de parlar.
    // (CSS ile yapiliyor; burada sadece gecikmeli parlama icin sinif eklenir.)
    function cerceveIsigi() {
        if (efektlerKapali) return;
        var afisler = document.querySelectorAll('.movie-poster');
        Array.prototype.forEach.call(afisler, function (p) {
            p.classList.add('isikli-cerceve');
        });
    }

    // ══════════════════════════════════════════════════════════════════════
    //  INTERAKTIF EFEKTLER
    //  Hepsi tek bir "requestAnimationFrame" dongusu icinde calisir;
    //  fare olaylari sadece hedef degeri gunceller (performans icin).
    // ══════════════════════════════════════════════════════════════════════

    // ── 5) IMLEC ISIGI + ARKA PLAN FARE TAKIBI ────────────────────────────
    var fareX = window.innerWidth / 2;
    var fareY = window.innerHeight / 2;
    // Yumusatilmis (gecikmeli) deger — ani ziplama olmasin
    var yumX = fareX, yumY = fareY;
    var hedefX = fareX, hedefY = fareY;
    var imlec = null;
    var katmanlar = [];

    // ── IMLEC: YONE UZANAN ISIK SERIDI ────────────────────────────────────
    // DIKKAT — burada DAİRE/HALKA YOK. Kullanici geri bildirimi: "cember
    // fikri hosuma gitmiyor, cizgisel bir sey olsa".
    //
    // Yapi: uc adet ince, ucu yuvarlak ISIK SERIDI. Hepsi farenin
    // uzerinde durur ve HAREKET YONUNE gore doner. Seritlerin uzunlugu
    // farenin HIZINA baglidir:
    //   dururken  -> kisa, yumusak bir cizgi (neredeyse bir cizgi parcasi)
    //   hizli     -> hareket yonunde uzayan bir huzme
    // Boylece ekranda daire degil, akan bir isik cizgisi gorunur.
    //
    // Uzunluk her karede `scaleX` ile verilir; genislik degistirmek yerine
    // transform kullanmak duzen (layout) hesabi tetiklemez.
    var CIZGILER = [
        { sinif: 'cizgi cizgi-1' },   // en uzun, en soluk: dis hale
        { sinif: 'cizgi cizgi-2' },   // orta
        { sinif: 'cizgi cizgi-3' }    // en kisa, en parlak: cekirdek
    ];
    var cizgiEls = [];
    var sonAci = 0;      // son gecerli hareket yonu (radyan)
    var hiz = 0;         // yumusatilmis hiz (px/kare)

    function imlecIsigiEkle() {
        if (efektlerKapali) return;
        if (document.querySelector('.cizgi')) return;

        imlec = document.createElement('div');
        imlec.className = 'imlec-kap';
        imlec.setAttribute('aria-hidden', 'true');

        for (var i = 0; i < CIZGILER.length; i++) {
            var el = document.createElement('i');
            el.className = CIZGILER[i].sinif;
            imlec.appendChild(el);
            cizgiEls.push(el);
        }
        document.body.appendChild(imlec);
    }

    // Fare hareketini dinle (sadece deger guncelle; DOM'a dokunma)
    function fareIzle() {
        if (efektlerKapali) return;
        window.addEventListener('mousemove', function (e) {
            hedefX = e.clientX;
            hedefY = e.clientY;
        }, { passive: true });

        // Parmak/dokunmatik icin de destekle
        window.addEventListener('touchmove', function (e) {
            if (e.touches && e.touches[0]) {
                hedefX = e.touches[0].clientX;
                hedefY = e.touches[0].clientY;
            }
        }, { passive: true });
    }

    // Tek animasyon dongusu: konum + yon + hiz, sonra tum katmanlara uygula
    function animasyonDongusu() {
        // Konum: yumusak takip (her karede hedefe %16 yaklas).
        // %16 secildi: daha kucuk deger seridi farenin arkasinda birakir,
        // bu tasarimda serit FAREYLE BIRLIKTE hareket etmeli.
        var oncekiX = yumX, oncekiY = yumY;
        yumX += (hedefX - yumX) * 0.16;
        yumY += (hedefY - yumY) * 0.16;

        // Kare basina gercek yerdeyim degisimi = hiz
        var dx = yumX - oncekiX, dy = yumY - oncekiY;
        var anlikHiz = Math.sqrt(dx * dx + dy * dy);

        // Hizi yumusat: tek karelik ziplamalar seridi titretmesin
        hiz += (anlikHiz - hiz) * 0.22;

        // Yon: anlamli bir hareket varsa aciyi guncelle.
        // Cok kucuk hareketlerde (fare dururken olusan gurultu) onceki aci
        // KORUNUR; yoksa serit durdukca kendi etrafinda doner.
        if (anlikHiz > 0.5) sonAci = Math.atan2(dy, dx);

        // Hizdan uzunluk: dururken ~34px, hizli harekette ~300px.
        // Karekok kullanildi: hiz algisi dogrusal degil, karekok daha
        // dogal bir buyume verir ve yavas hareketlerde asiri uzamaz.
        var uzunluk = 34 + Math.min(266, Math.sqrt(hiz) * 26);

        // Seritlerin uzunluk carpanlari (1.0 = ana serit)
        var CARPAN = [1.0, 0.62, 0.34];
        // Katmanlar arasi hafif gecikme: uc serit tam ust uste binmesin,
        // aralarinda ince bir kayma olusup derinlik hissi versin.
        var KAYMA = [0, 0.10, 0.20];

        for (var j = 0; j < cizgiEls.length; j++) {
            var u = uzunluk * CARPAN[j];
            // Serit, farenin noktasindan GERIYE dogru uzar: bu sayede uc
            // noktasi farenin altinda kalir (hedefi kapatmaz) ve iz
            // hareketin geldigi yone duser.
            var a = sonAci + KAYMA[j];
            cizgiEls[j].style.transform =
                'translate3d(' + yumX.toFixed(2) + 'px,' + yumY.toFixed(2) + 'px,0) ' +
                'rotate(' + (a * 180 / Math.PI).toFixed(2) + 'deg) ' +
                'translateX(' + (-u).toFixed(1) + 'px) ' +
                'scaleX(' + u.toFixed(3) + ')';
        }

        // Arka plan katmanlarini fareye gore hafif kaydir (parallax)
        // Her katmanin farkli derinlik katsayisi var.
        for (var i = 0; i < katmanlar.length; i++) {
            var k = katmanlar[i];
            var px = (yumX - window.innerWidth / 2) * k.derinlik;
            var py = (yumY - window.innerHeight / 2) * k.derinlik;
            k.el.style.transform =
                'translate3d(' + (-px).toFixed(2) + 'px,' + (-py).toFixed(2) + 'px,0)';
        }

        requestAnimationFrame(animasyonDongusu);
    }

    // Parallax katmanlarini topla
    function parallaxKatmanlari() {
        if (efektlerKapali) return;
        katmanlar = [
            { secici: '.aurora',           derinlik: 0.030 },
            { secici: '.arka-plan-isik',   derinlik: 0.022 },
            { secici: '.isik-huzmesi',     derinlik: 0.014 }
        ];
        // Sadece var olanlari al
        katmanlar = katmanlar.filter(function (k) {
            k.el = document.querySelector(k.secici);
            return !!k.el;
        });
    }

    // ── 6) KART 3D EGIMI — fareyle kart hafifce doner ─────────────────────
    // MOBIL: Bu efekt dokunmatikte hem anlamsiz hem pahali. Her karta ayri
    // bir mousemove dinleyicisi bagliyor ve her hareket getBoundingClientRect()
    // cagiriyor (layout okuma — en pahali DOM islemlerinden biri). 206 film
    // kartinda bu, kaydirma sirasinda olculur bir yavaslama yaratir.
    function kartEgimi() {
        if (efektlerKapali || dokunmatikMi) return;
        var kartlar = document.querySelectorAll(
            '.movie-card, .actor-card, .director-card'
        );
        Array.prototype.forEach.call(kartlar, function (kart) {
            if (kart.dataset.egimBagli) return;
            kart.dataset.egimBagli = '1';

            kart.addEventListener('mousemove', function (e) {
                var r = kart.getBoundingClientRect();
                // Kartin merkezine gore konum (-1 .. +1)
                var gx = (e.clientX - r.left) / r.width - 0.5;
                var gy = (e.clientY - r.top) / r.height - 0.5;
                var donX = (-gy * 7).toFixed(2);   // dikey eksen
                var donY = (gx * 7).toFixed(2);    // yatay eksen
                kart.style.transform =
                    'perspective(700px) rotateX(' + donX + 'deg) rotateY(' +
                    donY + 'deg) translateY(-8px) scale(1.02)';

                // Kartin icinde imleci takip eden isik lekesi
                kart.style.setProperty('--fare-x', ((gx + 0.5) * 100).toFixed(1) + '%');
                kart.style.setProperty('--fare-y', ((gy + 0.5) * 100).toFixed(1) + '%');
            }, { passive: true });

            kart.addEventListener('mouseleave', function () {
                kart.style.transform = '';
            });
        });
    }

    // ── 7) TIKLAMA DALGASI — tiklayinca halka yayilir ─────────────────────
    function tiklamaDalgasi() {
        if (efektlerKapali) return;
        document.addEventListener('click', function (e) {
            // Sadece gecerli bir hedefte calissin
            if (!e.clientX && !e.clientY) return;
            var halka = document.createElement('span');
            halka.className = 'tiklama-dalgasi';
            halka.style.left = e.clientX + 'px';
            halka.style.top = e.clientY + 'px';
            document.body.appendChild(halka);
            // Animasyon bitince temizle (DOM'da birikmesin)
            setTimeout(function () {
                if (halka.parentNode) halka.parentNode.removeChild(halka);
            }, 750);
        }, { passive: true });
    }

    // ── 8) BASLIKTA IMLEÇ PARLAMASI ───────────────────────────────────────
    // Site logosu fareye gore hafif egilir.
    function logoEtkilesim() {
        if (efektlerKapali) return;
        var logo = document.querySelector('.site-logo');
        if (!logo || logo.dataset.etkilesim) return;
        logo.dataset.etkilesim = '1';
        logo.style.transition = 'transform 0.25s ease-out';
        logo.style.display = 'inline-block';

        window.addEventListener('mousemove', function (e) {
            var gx = (e.clientX / window.innerWidth - 0.5);
            var gy = (e.clientY / window.innerHeight - 0.5);
            logo.style.transform =
                'translate(' + (gx * 10).toFixed(1) + 'px,' +
                (gy * 6).toFixed(1) + 'px) rotate(' + (gx * 1.5).toFixed(2) + 'deg)';
        }, { passive: true });
    }

    // ── Baslat ────────────────────────────────────────────────────────────
    function baslat() {
        try {
            tvKimligiKur();
            arkaPlaniKur();
            baslikIsigi();
            cerceveIsigi();

            // ── Imlec efekti (ana anahtara bagli) ──
            // Kapaliyken mousemove dinleyicisi de animasyon dongusu de
            // kurulmaz. Bu onemli: animasyon dongusu saniyede 60 kez
            // calisir ve kapaliyken bosa CPU harcamamalidir.
            if (IMLEC_EFEKTI_ACIK) {
                imlecIsigiEkle();
                fareIzle();
                parallaxKatmanlari();
                if (katmanlar.length || cizgiEls.length) {
                    requestAnimationFrame(animasyonDongusu);
                }
            }

            kartEgimi();
            tiklamaDalgasi();
            logoEtkilesim();
        } catch (e) {
            // Hata olursa efektler devre disi kalir; site normal calisir
        }
    }

    // Dinamik eklenen kartlara da efekt ekle (arama sonuclari vb.)
    // MOBIL: Kartlara eklenecek efekt kalmadigi icin (kartEgimi kapali)
    // tum sayfayi izleyen MutationObserver'in maliyeti bosa cikar. Sayfa
    // kaydirilirken DOM degisimlerini izlemek mobilde olculebilir yuk
    // yaratir; kapali tutulur.
    function degisiklikIzle() {
        if (efektlerKapali || dokunmatikMi) return;
        if (!('MutationObserver' in window)) return;
        var zaman = null;
        var izleyici = new MutationObserver(function () {
            if (zaman) clearTimeout(zaman);
            zaman = setTimeout(function () {
                cerceveIsigi();
                kartEgimi();
            }, 150);
        });
        izleyici.observe(document.body, { childList: true, subtree: true });
    }

    function hazir() {
        baslat();
        degisiklikIzle();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hazir);
    } else {
        hazir();
    }
})();

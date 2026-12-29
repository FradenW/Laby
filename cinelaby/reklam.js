// reklam.js — Google AdSense reklam yerleşimleri.
//
// DURUM (18 Ekim 2026): AdSense yayıncı kimliği HENÜZ YOK. Kullanıcı
// adsense.google.com'dan başvurup `ca-pub-XXXXXXXXXXXXXXXX` kimliğini alınca
// aşağıdaki YAYINCI değişkenine yazılacak; o zamana kadar modül sessizce
// hiçbir şey yapmaz (boş yer göstermez, hata vermez).
//
// YERLEŞİM — "az ve seçici" (kullanıcı kararı, 25 Ekim 2026):
//   1) Ana sayfada 1 yatay şerit (alt bilgiden önce): #reklam-ana
//   2) Film sayfasında içerik içi 1 kutu (analizin altı): #reklam-film
//   3) PRO ÜYELERDE TAMAMEN KAPALI — kutu da, istek de yok.
//   4) FİLM IZGARASI / OYUNCU-YÖNETMEN KARTLARINA REKLAM KOYULMAZ.
//      (Eski "her 12 kartta bir" kuralı KALDIRILDI: afişlerin görünürlüğünü
//       ve ızgara ritmini bozuyordu. tumdehlizler.html o çağrıyı bıraktı.)
//
// ⚠️ ÇEREZ İZNİ: kişiselleştirilmiş reklam için `CerezIzin.izin() === 'kabul'`
// olmalı. Reddedildiyse hiç yüklenmez (onay bekleniyor).
//
// ⚠️ YAYINCI KİMLİĞİ: AdSense onayı gelince AŞAĞIDAKİ tek satır değişir.
// Ondan önce modül sessizdir: ne kutu çizer ne istek atar. İstersen sayfada
// reklam.js'ten ÖNCE `window.CINELABY_ADSENSE = 'ca-pub-...'` tanımlayarak
// da verebilirsin (dosyaya dokunmadan).
(function () {
    'use strict';

    var YAYINCI = String(window.CINELABY_ADSENSE || '').trim();

    // ── PRO = REKLAMSIZ (25 Ekim 2026) ───────────────────────────────────
    // Pro'nun vaadi reklamsızdır. Bayrak `kullanici.js` tarafından
    // /api/ben yanıtından yazılır (sunucu doğrusu), burada yalnızca okunur.
    // Pro iken AdSense ÇEKİRDEK BETİĞİ BİLE yüklenmez — sadece kutuları
    // gizlemek yetmez, istek de gitmemeli.
    var PRO_ANAHTAR = 'cinelaby_pro';
    function proMu() {
        try { return localStorage.getItem(PRO_ANAHTAR) === '1'; } catch (_) { return false; }
    }

    // Reklam gösterilebilir mi? ÜÇÜ BİRDEN:
    //   1) yayıncı kimliği tanımlı,
    //   2) çerez izni 'kabul' (KVKK/GDPR + AdSense şartı),
    //   3) kullanıcı Pro DEĞİL (reklamsız deneyim Pro'nun vaadi).
    // ⚠️ İZİN KONTROLÜ BURADA OLMAZSA: izin yokken kutu çizilmese bile
    // `doldur()` çağrılırsa <ins> eklenip AdSense'e istek giderdi.
    var IZIN_ANAHTAR = 'cinelaby_cerez_izin';
    function cerezKabul() {
        if (window.CerezIzin && typeof window.CerezIzin.izin === 'function') {
            return window.CerezIzin.izin() === 'kabul';
        }
        try { return localStorage.getItem(IZIN_ANAHTAR) === 'kabul'; } catch (_) { return false; }
    }

    // ── UYGULAMA (WebView) İÇİNDE REKLAM YOK (25 Ekim 2026) ─────────────
    // Google AdSense şartları, reklamların uygulama/WebView içinde
    // gösterilmesini YASAKLAR (yalnızca web sayfalarında serbesttir).
    // Capacitor paketi siteyi bir WebView'de açar; orada AdSense betiği
    // yüklenirse hem Play incelemesi hem AdSense hesabı risk altına girer.
    // Uygulama içi reklam gerekiyorsa Google'ın uygulama SDK'sı (AdMob)
    // kullanılmalı — o ayrı bir entegrasyondur.
    //
    // TESPİT: Capacitor `window.Capacitor` bırakır. Ayrıca native katman
    // istemiyoruz ki tarayıcıyı yanlışlıkla engellemeyelim.
    function uygulamaIcinde() {
        if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function') {
            try { return !!window.Capacitor.isNativePlatform(); } catch (_) { return true; }
        }
        return !!window.Capacitor;
    }

    function hazirMi() {
        return !!YAYINCI && /^ca-pub-\d+$/.test(YAYINCI) &&
            !proMu() && cerezKabul() && !uygulamaIcinde();
    }

    // Pro olan bir ziyaretçide reklam kutularını VE betiği kaldır.
    // ÖNEMLİ: /api/ben ASENKRON gelir; sayfa ilk çizildiğinde bayrak henüz
    // yazılmamış olabilir. kullanici.js → kullaniciDinle ile sonradan da
    // temizlenir (bkz. basla()).
    function proTemizle() {
        var kutular = document.querySelectorAll('.reklam-kap');
        for (var i = 0; i < kutular.length; i++) {
            var k = kutular[i];
            if (k.parentNode) k.parentNode.removeChild(k);
        }
        if (window.adsbygoogle && window.adsbygoogle.length) window.adsbygoogle.length = 0;
    }

    // Reklam kutusu: sayfada reklamın nereye gireceğini belirten boş kap.
    // AdSense betiği yüklenince <ins> içeriği doldurulur.
    function kutu(id, etiket) {
        return '<div class="reklam-kap" id="' + id + '" aria-label="Reklam">' +
            '<span class="reklam-etiket">' + (etiket || 'Reklam') + '</span></div>';
    }

    function stil() {
        if (document.getElementById('reklam-stil')) return;
        var s = document.createElement('style');
        s.id = 'reklam-stil';
        s.textContent =
            '.reklam-kap{margin:22px auto;max-width:1000px;min-height:60px;display:flex;' +
            'align-items:center;justify-content:center;background:rgba(22,27,34,.5);' +
            'border:1px dashed #30363d;border-radius:8px;position:relative}' +
            '.reklam-etiket{position:absolute;top:4px;left:8px;font-size:.6rem;' +
            'color:#6e7681;letter-spacing:.5px;text-transform:uppercase}' +
            '.reklam-kap ins{display:block;width:100%}';
        document.head.appendChild(s);
    }

    // AdSense çekirdek betiğini BİR KEZ yükle.
    var cekirdekYuklendi = false;
    function cekirdegiYukle() {
        if (cekirdekYuklendi || !hazirMi()) return;
        cekirdekYuklendi = true;
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + YAYINCI;
        s.crossOrigin = 'anonymous';
        document.head.appendChild(s);
    }

    // Bir kaba <ins> reklamı yerleştir.
    function doldur(kapId, slot) {
        if (!hazirMi()) return;
        var kap = document.getElementById(kapId);
        if (!kap) return;
        var ins = document.createElement('ins');
        ins.className = 'adsbygoogle';
        ins.style.display = 'block';
        ins.setAttribute('data-ad-client', YAYINCI);
        if (slot) ins.setAttribute('data-ad-slot', slot);
        ins.setAttribute('data-ad-format', 'auto');
        ins.setAttribute('data-full-width-responsive', 'true');
        kap.appendChild(ins);
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    }

    // ── YERLEŞİM KURULUMU (çağıranlar) ────────────────────────────────
    // Liste sayfası: her 12 kartta bir. `grid` kapsayıcısına kartlardan
    // SONRA eklenemeyeceği için çağıran, kendi DÖNGÜSÜNDE kutu dizesi
    // basmalıdır (aşağıdaki `listeReklami()` HTML döndürür).
    function listeReklami(indeks, slot) {
        if (!hazirMi()) return '';
        // 12'nin katlarında (12,24,36...) — ilk 12 kart reklamsız.
        if (indeks === 0 || indeks % 12 !== 0) return '';
        var id = 'reklam-liste-' + indeks;
        // AdSense betiği DOM'a girince doldurulacak.
        setTimeout(function () { doldur(id, slot); }, 0);
        return kutu(id);
    }

    // ── YERLEŞİMLER ──────────────────────────────────────────────────────
    // Sayfa kendini bu kapaklarla işaretler; modül kutuyu kapakların
    // SONUNA ekler. Sayfada kapak yoksa o sayfada reklam yoktur.
    //   #reklam-ana   → ana sayfa, yatay şerit
    //   #reklam-film  → film detay, içerik içi kutu
    // Kutu ancak `hazirMi()` true ise (kimlik VAR + çerez kabul + Pro DEĞİL)
    // eklenir → onay öncesi sayfada BOŞ ÇERÇEVE görünmez.
    var YERLER = [
        { kapak: 'reklam-ana', slot: '1111111111' },
        { kapak: 'reklam-film', slot: '2222222222' }
    ];

    // Sayfa başına 1 kutu kuran kısayol. `hedefId`: kapsayıcının id'si; kutu
    // kapsayıcının SONUNA eklenir. Kartların İÇİNE asla girilmez.
    // ⚠️ YEREL fonksiyon (window.Reklam DEĞİL): bu dosya yüklenirken
    // `basla()` çalıştığı anda `window.Reklam` henüz atanmamış olur —
    // önceki sürüm tam bu yüzden "Cannot read properties of undefined
    // (reading 'yerlestir')" hatası veriyordu.
    function yerlestir(hedefId, slot) {
        if (!hazirMi()) return false;
        var hedef = document.getElementById(hedefId);
        if (!hedef || hedef.querySelector('.reklam-kap')) return false;
        var id = 'reklam-' + hedefId;
        hedef.insertAdjacentHTML('beforeend', kutu(id));
        doldur(id, slot);
        return true;
    }

    function yerlesimleriKur() {
        for (var i = 0; i < YERLER.length; i++) {
            yerlestir(YERLER[i].kapak, YERLER[i].slot);
        }
    }

    function basla() {
        stil();

        // Pro → reklam yok (istek de gitmez).
        if (proMu()) { proTemizle(); return; }

        // ⚠️ ÇEREZ BANDI SAYFA AÇILDIKTAN SONRA ONAYLANABİLİR. Baslangicta
        // izin yoksa yukarıdaki kontrol reklamı hiç kurmaz; kullanıcı "Kabul
        // et"e bastığında cerez-bildirimi.js `cerez-izin` olayını yayar.
        // Bu dinleyici olmadan reklam, sayfa YENİLENENE kadar yüklenmezdi.
        document.addEventListener('cerez-izin', function (e) {
            if (e && e.detail === 'kabul' && !proMu()) {
                cekirdegiYukle();
                yerlesimleriKur();
            }
        });

        // /api/ben geç gelirse (sayfa ilk çizimde bayrak yok) → sonradan temizle.
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function () {
                if (proMu()) proTemizle();
                else if (window.CerezIzin && window.CerezIzin.izin() === 'kabul') {
                    cekirdegiYukle();
                    yerlesimleriKur();
                }
            });
        }

        if (window.CerezIzin && window.CerezIzin.izin() === 'kabul') {
            cekirdegiYukle();
            yerlesimleriKur();
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
    else basla();

    window.Reklam = {
        listeReklami: listeReklami, doldur: doldur, hazirMi: hazirMi, kutu: kutu,
        yerlestir: yerlestir,
        proMu: proMu,
    };
})();

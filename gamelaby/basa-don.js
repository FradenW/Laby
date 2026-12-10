// basa-don.js — "Başa dön" yüzen düğmesi (16 Ekim 2026)
//
// NEDEN VAR
// ---------
// Liste sayfaları çok uzun ve kaydırma konumu KORUNUYOR (geri dönüşte aynı
// yerde kalıyorsun). Kullanıcı: "mesela B ile başlayan oyunlarda kalıyor,
// çıkıp girince de B'de kalıyor; başa dönmek isteyen dönebilsin."
// Yani tersi bir ihtiyaç: isteyen tek dokunuşla listenin BAŞINA dönsün.
//
// TASARIM
// -------
//   * Sayfa BİR MİKTAR kaydırılınca görünür (başta gereksiz durmaz).
//   * Sabit konum, sağ altta; mobilde parmağın ulaşacağı yerde.
//   * Kaydırma ANLIK (behavior:'instant'): yumuşak kaydırma çok uzak
//     mesafede tarayıcı tarafından iptal edilebiliyor (bkz. tumdehlizler
//     geri-dönüş notu) — burada da aynı güvence.
//   * İkon `ikonlar.js` varsa SVG ikon olarak, yoksa "↑" karakteri.
//
// KULLANIM: her liste sayfasına `<script src="basa-don.js" defer></script>`.
// Sayfada kaydırılabilir içerik yoksa düğme hiç kurulmaz.
(function () {
    'use strict';

    // Yalnızca gerçek liste sayfalarında gerekli. Kısa sayfalarda düğme
    // kendini zaten gizler (aşağıdaki esik kontrolü), bu yüzden ekstra
    // sayfa listesi tutmaya gerek yok.

    var ESIK = 700;   // bu kadar px kaydırılınca düğme görünür

    function kur() {
        if (!document.body) return;
        if (document.getElementById('basa-don-dugme')) return;   // zaten var

        var d = document.createElement('button');
        d.id = 'basa-don-dugme';
        d.type = 'button';
        d.setAttribute('aria-label', 'Başa dön');
        d.title = 'Başa dön';

        // İkon: ikonlar.js yüklüyse onun SVG'si, değilse ok karakteri.
        // ⚠️ Global ad `window.CMIkon` (ikonlar.js:317). Önce `Ikonlar` diye
        // yazılmıştı; yanlış olduğu için her zaman "↑" karakterine düşüyordu.
        // Ayrıca düğme `defer` script'lerden SONRA kuruluyor olabilir; ikon
        // o an hazır değilse kısa bir denemeyle tekrar dene.
        function ikonKoy() {
            try {
                if (window.CMIkon && typeof window.CMIkon.svg === 'function') {
                    var el = window.CMIkon.svg('yukari', 22);
                    if (el) { d.innerHTML = ''; d.appendChild(el); return true; }
                }
            } catch (e) {}
            return false;
        }
        if (!ikonKoy()) {
            d.textContent = '↑';   // geçici yedek
            var deneme = 0;
            var zaman = setInterval(function () {
                deneme++;
                if (ikonKoy() || deneme > 20) clearInterval(zaman);
            }, 150);
        }

        document.body.appendChild(d);

        var gorunur = false;
        function guncelle() {
            var y = window.scrollY || document.documentElement.scrollTop || 0;
            var gerekli = y > ESIK;
            if (gerekli === gorunur) return;
            gorunur = gerekli;
            if (gorunur) d.classList.add('gorunur');
            else d.classList.remove('gorunur');
        }

        // ── BAŞA DÖN — DOKUNMADA HEMEN, HAFİF (16 Ekim 2026) ────────────
        //
        // KULLANICI: "basınca site kasıyo, hareket etmiyor." Ölçüldü: derin
        // kaydırmada (8358 kart, 537.620 px) DOM çok büyük; dokunuş ile
        // kaydırma arasında tarayıcı kilitlenebiliyor. İki iyileştirme:
        //
        //  1) `touchend` DE dinlenir (mobilde `click` bazen 300 ms gecikir
        //     ya da dokunuş bir katmana gidip hiç gelmez). `touchstart`
        //     kullanılmaz: kullanıcı parmağını kaydırmak isteyebilir.
        //  2) Kaydırma `scrollIntoView` ile yapılır: hedef sayfanın en
        //     BAŞINDAKİ gerçek bir elemandır (`.container` / ilk çocuk),
        //     tarayıcı bunu `scrollTo`'dan daha hafif işler.
        var hedefUst = document.querySelector('.container, .kap, main, body > *') || document.body;
        var donusumde = false;
        function basaDon() {
            if (donusumde) return;
            donusumde = true;
            try {
                if (hedefUst && hedefUst.scrollIntoView) {
                    hedefUst.scrollIntoView({ behavior: 'instant', block: 'start' });
                } else {
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                }
            } catch (err) {
                window.scrollTo(0, 0);
            }
            // Yedek: scrollIntoView bazı tarayıcılarda kısa kalırsa düzelt.
            if ((window.scrollY || document.documentElement.scrollTop) > 4) {
                try { window.scrollTo(0, 0); } catch (err2) {}
                try { document.documentElement.scrollTop = 0; } catch (err3) {}
            }
            setTimeout(function () { donusumde = false; }, 400);
        }
        d.addEventListener('click', function (e) { e.preventDefault(); basaDon(); });
        d.addEventListener('touchend', function (e) { e.preventDefault(); basaDon(); }, { passive: false });

        window.addEventListener('scroll', guncelle, { passive: true });
        window.addEventListener('resize', guncelle, { passive: true });
        guncelle();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', kur);
    } else {
        kur();
    }
})();

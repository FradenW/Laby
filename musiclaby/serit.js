// serit.js — Yatay şerit kaydırma düğmeleri (ORTAK modül).
//
// NEDEN AYRI DOSYA: Bu mantık önce `film-detay.js` içinde lokaldi ve
// yalnızca "Diziden Kareler" + "Benzer Albümler" bölümleri kullanıyordu.
// Ana sayfaya "Yeni Albümler" şeridi eklenince ÜÇÜNCÜ bir nüsha doğacaktı.
// `film-detay.js`'teki not bunu zaten söylüyordu: "aynı mantığın iki nüshası
// zamanla ayrışır (projede bu bir kez yaşandı)". Gövde oradan BİREBİR
// taşındı, davranış değişmedi.
//
// KULLANIM:
//   Serit.kaydirmaKur(serit, geriDugmesi, ileriDugmesi, kartSecici, bosluk)
//   Serit.kaydirmaKur(document.getElementById('kareler'),
//       document.getElementById('kare-geri'),
//       document.getElementById('kare-ileri'), '.kare-kutu', 12);
//
// `kartSecici`: ilk kartı bulmak için seçici (ör. '.kare-kutu') — adım
//   genişliği buradan ölçülür.
// `bosluk`: şerit gap'i ile AYNI olmalı (CSS'te 12px). Yanlış verilirse
//   her tıklamada birikimli kayma olur.
//
// Uçlarda düğme `.soluk` sınıfı alır (tıklanamaz görünür).
(function () {
    'use strict';

    function kaydirmaKur(serit, geri, ileri, kartSecici, bosluk) {
        if (!serit || !geri || !ileri) return;
        bosluk = bosluk || 12;

        function adim() {
            var ilk = serit.querySelector(kartSecici);
            return ilk ? (ilk.offsetWidth + bosluk) : 312;
        }

        geri.addEventListener('click', function () {
            serit.scrollBy({ left: -adim(), behavior: 'smooth' });
        });
        ileri.addEventListener('click', function () {
            serit.scrollBy({ left: adim(), behavior: 'smooth' });
        });

        function guncelle() {
            var sol = serit.scrollLeft;
            var maxSol = serit.scrollWidth - serit.clientWidth;
            // İçerik ekrana sığıyorsa iki düğme de soluk kalsın
            var kaydirilabilir = maxSol > 4;
            geri.classList.toggle('soluk', !kaydirilabilir || sol <= 4);
            ileri.classList.toggle('soluk', !kaydirilabilir || sol >= maxSol - 4);
        }

        serit.addEventListener('scroll', guncelle, { passive: true });
        window.addEventListener('resize', guncelle);
        // Görseller yüklendikçe genişlik değişebilir
        setTimeout(guncelle, 400);
        guncelle();

        // NOT: Gizli bir elemanda (hidden/display:none) scrollWidth ve
        // clientWidth 0 döner ve tüm düğmeler yanlışlıkla "soluk" olur.
        // Çağıran taraf, bölümü GÖRÜNÜR yaptıktan SONRA çağırmalıdır.
    }

    window.Serit = { kaydirmaKur: kaydirmaKur };
})();

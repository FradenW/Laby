// pro-uygula.js — Pro ayarlarini SAYFAYA uygular (her sayfada yuklenir).
//
// pro-tema.js RENGI uygular (:root degiskenleri). Bu dosya ise YERLESIMI
// ve KIMLIGI uygular:
//   1) Izgara yogunlugu  -> film izgaralarinin sutun sayisi (CSS degiskeni)
//   2) Rozet             -> kullanici adinin yanindaki isaret (kullanici.js
//                           hesap seridini cizerken okur; burada yalnizca
//                           global bir yardimci sunuyoruz)
//
// IZGARA NASIL UYGULANIR:
//   Sitedeki film izgaralari farkli siniflarla cizilir (.movie-grid,
//   .liste-izgara, .izgara, #yeni-filmler...). Hepsini tek tek ezmek
//   yerine :root'a iki degisken yazariz:
//     --pro-pc-sutun, --pro-mob-sutun
//   ve pro-uygula.css'teki kurallar bu degiskenleri grid-template-columns
//   icinde kullanir. Pro degilse varsayilan (4 / 3) gecerli olur.
//
// ⚠️ Pro DEGILSE hicbir sey yapilmaz — CSS varsayilanlari gecerli.
'use strict';
(function () {
  function oku(k, v) { try { var x = localStorage.getItem(k); return x === null ? v : x; } catch (_) { return v; } }
  function proMu() { return oku('musiclaby_pro', '') === '1'; }

  // TEK SAYI (12 Ekim 2026). Eski {pc, mob} kaydı varsa masaüstü değeri
  // (pc) kabul edilir — bkz. pro.js izgaraOku notu.
  function izgaraOku() {
    try {
      var j = JSON.parse(oku('musiclaby_izgara', 'null'));
      if (j && typeof j.sayi === 'number') return j.sayi;
      if (j && typeof j.pc === 'number') return j.pc;
    } catch (_) {}
    return null;
  }

  function uygula() {
    if (!proMu()) return;

    var n = izgaraOku();
    if (n) {
      var kok = document.documentElement;
      kok.style.setProperty('--pro-sutun', n);
      kok.setAttribute('data-pro-izgara', '1');
      // 4+ sütunda film satırları daralır (liste.html: ~120px). CSS'in
      // buna göre yerleşim değiştirebilmesi için eşik ayrıca yazılır.
      kok.setAttribute('data-pro-yogun', n >= 4 ? '1' : '0');
    }
  }

  uygula();

  try {
    window.addEventListener('storage', function (e) {
      if (e.key === 'musiclaby_izgara' || e.key === 'musiclaby_pro') uygula();
    });
  } catch (_) {}

  // kullanici.js rozet icin bunu okur
  window.CineLabyPro = {
    proMu: proMu,
    rozet: function () { return oku('musiclaby_rozet', 'yok'); }
  };
})();

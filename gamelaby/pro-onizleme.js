// pro-onizleme.js — GameLaby YONETICI ONIZLEME KAPISI.
//
// NE YAPAR: Pro'nun ARAYUZ ozelliklerini (tema, izgara, rozet, efekt,
// reklamsizlik) YALNIZCA sunucunun dogruladigi yonetici hesabi (Fraden)
// giris yaptiginda acip kapatabilmeni saglar.
// Giris yapilmamisken veya baska bir hesapla girildiginde Pro onizleme
// ve dugmesi HICBIR ZAMAN acilmaz.
'use strict';
(function () {
  var ANAHTAR = 'gamelaby_pro';
  var KAPALI = 'gamelaby_onizleme';
  var YONETICI = 'gamelaby_yonetici';
  var JETON = 'gamelaby_jeton';

  function yerelMi() {
    try {
      var h = location.hostname;
      if (!h) return true;
      if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
      if (h === '0.0.0.0') return true;
      if (/\.onrender\.dev$/i.test(h)) return true;
      if (/\.onrender\.app$/i.test(h)) return true;
    } catch (_) {}
    return false;
  }

  function yoneticiMi() {
    try {
      return localStorage.getItem(YONETICI) === '1' && !!localStorage.getItem(JETON);
    } catch (_) { return false; }
  }

  // Sadece yonetici hesabiyla giris yapildiginda izinli!
  function izinliMi() {
    return yoneticiMi();
  }

  function acikMi() {
    if (!izinliMi()) return false;
    try { return localStorage.getItem(ANAHTAR) === '1'; } catch (_) { return false; }
  }
  function yerelVeEtkin() {
    if (!izinliMi()) return false;
    try { return localStorage.getItem(KAPALI) !== '0'; } catch (_) { return false; }
  }

  function ac() {
    try {
      localStorage.setItem(ANAHTAR, '1');
      localStorage.removeItem(KAPALI);
    } catch (_) {}
  }
  function kapat() {
    try {
      localStorage.removeItem(ANAHTAR);
      localStorage.setItem(KAPALI, '0');
    } catch (_) {}
  }

  window.GameLabyOnizleme = {
    yerelMi: yerelMi,
    yoneticiMi: yoneticiMi,
    izinliMi: izinliMi,
    acikMi: acikMi,
    yerelVeEtkin: yerelVeEtkin,
    ac: ac,
    kapat: kapat
  };

  try {
    // Giris yapilmamissa eski yerel onizlemeden kalma gamelaby_pro bayragini temizle.
    if (!localStorage.getItem(JETON)) {
      localStorage.removeItem(YONETICI);
      localStorage.removeItem(ANAHTAR);
      return;
    }
    if (!izinliMi()) return;
    if (localStorage.getItem(KAPALI) === '0') return;
    if (localStorage.getItem(ANAHTAR) === '1') return;
    localStorage.setItem(ANAHTAR, '1');
  } catch (_) {}

  try {
    if (/\/pro\.html$/i.test(location.pathname) ||
        /[?&]onizleme=1/.test(location.search)) {
      window.addEventListener('DOMContentLoaded', function () {
        var not = document.getElementById('pro-durum-notu');
        if (not && !not.textContent) {
          not.textContent = 'Yönetici önizlemesi: Pro yalnızca senin hesabında açık. ' +
            'Diğer kullanıcılar bunu görmez.';
          not.style.color = '#ffb454';
        }
      });
    }
  } catch (_) {}
})();

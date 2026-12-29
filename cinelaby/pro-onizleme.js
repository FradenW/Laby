// pro-onizleme.js — CineLaby YEREL & MOBIL ONIZLEME KAPISI.
//
// NE YAPAR: Pro'nun ARAYUZ ozelliklerini (tema, izgara, rozet, efekt,
// reklamsizlik) hem PC hem mobilde (canli adres dahil) pro.html uzerindeki
// onizleme dugmesiyle bu cihazda acip kapatabilmeni saglar.
// Yerel adreslerde (localhost/file) veya yonetici hesabinda (Fraden)
// varsayilan olarak acilir; canli adreste diger cihazlarda kullanici
// pro.html'den dugmeye basarak acip kapatabilir.
'use strict';
(function () {
  var ANAHTAR = 'cinelaby_pro';
  var KAPALI = 'cinelaby_onizleme';
  var YONETICI = 'cinelaby_yonetici';

  function yerelMi() {
    try {
      var h = location.hostname;
      if (!h) return true;                    // file:// -> hostname ''
      if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
      if (h === '0.0.0.0') return true;
      if (/\.onrender\.dev$/i.test(h)) return true;   // Render onizleme
      if (/\.onrender\.app$/i.test(h)) return true;   // Render onizleme
    } catch (_) {}
    return false;
  }

  function yoneticiMi() {
    try { return localStorage.getItem(YONETICI) === '1'; } catch (_) { return false; }
  }

  // Mobil dahil tum cihazlarda pro.html'de onizleme dugmesi kullanilabilsin.
  function izinliMi() {
    return true;
  }

  // Izinli mi + acik mi? kullanici.js ve pro.js bunu sorar.
  function acikMi() {
    try { return localStorage.getItem(ANAHTAR) === '1'; } catch (_) { return false; }
  }
  function yerelVeEtkin() {
    try {
      var k = localStorage.getItem(KAPALI);
      if (k === '1') return true;
      if (k === '0') return false;
      return yerelMi() || yoneticiMi();
    } catch (_) { return false; }
  }

  function ac() {
    try {
      localStorage.setItem(ANAHTAR, '1');
      localStorage.setItem(KAPALI, '1');
    } catch (_) {}
  }
  function kapat() {
    try {
      localStorage.removeItem(ANAHTAR);
      localStorage.setItem(KAPALI, '0');
    } catch (_) {}
  }

  window.CineLabyOnizleme = {
    yerelMi: yerelMi,
    yoneticiMi: yoneticiMi,
    izinliMi: izinliMi,
    acikMi: acikMi,
    yerelVeEtkin: yerelVeEtkin,
    ac: ac,
    kapat: kapat
  };

  try {
    var durum = localStorage.getItem(KAPALI);
    if (durum === '1') {
      localStorage.setItem(ANAHTAR, '1');
    } else if (durum !== '0' && (yerelMi() || yoneticiMi())) {
      localStorage.setItem(ANAHTAR, '1');
    }
  } catch (_) {}

  // Yalnizca pro.html'de kisa bir not goster.
  try {
    if (/\/pro\.html$/i.test(location.pathname) ||
        /[?&]onizleme=1/.test(location.search)) {
      window.addEventListener('DOMContentLoaded', function () {
        var not = document.getElementById('pro-durum-notu');
        if (not && !not.textContent && acikMi()) {
          not.textContent = 'Yerel önizleme: Pro bu cihazda açık.';
          not.style.color = '#ffb454';
        }
      });
    }
  } catch (_) {}
})();

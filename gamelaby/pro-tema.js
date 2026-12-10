// pro-tema.js — GameLaby Pro tema motoru. HER SAYFADA <head> icinde
// CSS'lerden ONCE yuklenir (boya oncesi tema uygular, flas yok).
//
// MANTIK: tema = bir renk paleti. :root degiskenlerine yazilir, tum efekt
// CSS'i bu degiskenleri okur. Varsayilan (ucretsiz) = zumrut-fosfor.
// Pro temalar localStorage'da saklanir; Pro degilsen secim YOK SAYILIR
// (ucretsiz kullanici URL ile tema acamaz — bu bir ARAYUZ kilididir;
// gercek kapi sunucuda). Sitede odeme akisi YOK: Pro yalnizca Google Play
// satin almasindan gelir (sunucu/play.js).
//
// DEGISKENLER (oyun-efekt.css + mobil.css + sayfa ici stiller okur):
//   --aksan      ana vurgu (logo parlama, baglanti, aktif sekme)
//   --aksan-2    ikincil vurgu (parlamanin en parlak ani, hover)
//   --aksan-rgb  --aksan'in "r, g, b" uclusu (rgba() icinde kullanilir)
//   --aksan2-rgb --aksan-2'nin uclusu
//   --isik-1/2/3 arka plan isik lekeleri (mobil.css body gradientleri)
'use strict';
(function () {
  // AURORA: arka plandaki 6 isik dalgasinin renkleri. Her tema KENDI
  // paletini tasir; efektin davranisi (surukleme, nefes, blur) AYNI kalir,
  // yalnizca ton degisir — kullanici istegi (12 Ekim 2026): "we need the old
  // effects just color changes". Once sabit turkuaz/mor/amber/pembe/yesil/
  // lacivert idi; artik tema paletinden gelir.
  var TEMALAR = {
    // ── VARSAYILAN (UCRETSIZ) — ZUMRUT FOSFOR ─────────────────────────
    // 29 Ekim 2026: onceki varsayilan "Gece Mavisi" (#40a9ff) idi ve bu
    // TAM OLARAK CineLaby'nin rengiydi; iki site yan yana konunca GameLaby
    // "mavi CineLaby" gibi okunuyordu. Taban renk artik zumrut fosfor:
    // hem kardes siteden ayrilir hem CRT/piksel kimligine oturur.
    // (Eski 'zumrut-arşiv' Pro temasi bu slota TASINDI — iki yesil kalmasin.)
    'zumrut-fosfor': {
      ad: 'Zümrüt Fosfor', ucretsiz: true,
      aksan: '#35e08a', aksan2: '#8dffc3',
      rgb: '53, 224, 138', rgb2: '141, 255, 195',
      // ZEMIN: sayfanin TABAN rengi. Tema yalnizca yaziyi degil, TUM
      // arka plani boyar — kullanici istegi (12 Ekim 2026): "sadece yazilarin
      // rengi degisiyor, arka plan da degissin".
      zemin: '#061310', zemin2: '#030a08',
      isik1: 'rgba(53, 224, 138, 0.12)', isik2: 'rgba(141, 255, 195, 0.08)',
      isik3: 'rgba(255, 180, 84, 0.06)',
      // ⚠️ YESIL, MAVIDEN DAHA PARLAK OKUNUR (olculdu, 29 Ekim 2026).
      // Ilk denemede eski mavi paletinin alfa degerleri (0.78/0.72/...) ile
      // yazildi; alti dalga da yesil olunca ust uste binip sayfayi
      // yikadi — yazi okunmuyordu. Iki duzeltme: (1) alfa ~%40 indirildi,
      // (2) renkler TEK TON degil, yesil merkezli bir YELPAZE (deniz
      // yesili, kehribar, camgobegi karsi agirlik verir) — mavi paletin
      // dagilimi korunur, boylece dalgalar birbirini bogmaz.
      aurora: [
        'rgba(40, 200, 130, 0.345)',
        'rgba(25, 140, 120, 0.285)',
        'rgba(255, 175, 75, 0.195)',
        'rgba(70, 190, 200, 0.225)',
        'rgba(110, 215, 130, 0.225)',
        'rgba(20, 105, 85, 0.255)'
      ],
      perde: [
        'rgba(40, 200, 130, 0.086)',
        'rgba(25, 140, 120, 0.071)',
        'rgba(255, 175, 75, 0.049)',
        'rgba(70, 190, 200, 0.056)',
        'rgba(110, 215, 130, 0.056)'
      ]
    },
    // ── PRO — KEHRIBAR ARCADE ─────────────────────────────────────────
    // Atari dolabi kehribari. Pro'nun ALTIN vurgusuyla (#d9a441) akraba
    // ama ondan daha doygun — ikisi bir arada okunur, cakismaz.
    'kehribar-arcade': {
      ad: 'Kehribar Arcade',
      aksan: '#ffb454', aksan2: '#ffdda1',
      rgb: '255, 180, 84', rgb2: '255, 221, 161',
      zemin: '#16110a', zemin2: '#0b0804',
      isik1: 'rgba(255, 180, 84, 0.15)', isik2: 'rgba(255, 221, 161, 0.10)',
      isik3: 'rgba(255, 90, 78, 0.07)',
      aurora: [
        'rgba(255, 180, 84, 0.45)',   // kehribar
        'rgba(255, 221, 161, 0.41)',  // kum
        'rgba(255, 140, 70, 0.30)',   // turuncu
        'rgba(255, 230, 120, 0.29)',  // sari
        'rgba(220, 130, 40, 0.27)',   // bal
        'rgba(255, 80, 90, 0.24)'     // kor
      ],
      perde: [
        'rgba(255, 180, 84, 0.115)',  // kehribar
        'rgba(255, 221, 161, 0.095)', // kum
        'rgba(255, 140, 70, 0.075)',  // turuncu
        'rgba(255, 230, 120, 0.070)', // sari
        'rgba(220, 130, 40, 0.065)'   // bal
      ]
    },
    // ── PRO — KIŞLAK (29 Ekim 2026'da YENİLENDİ) ────────────────────────
    // Eskiden CineLaby'nin "Kızıl Şafak"ıyla BİREBİR aynıydı (#ff5a4e).
    // İki site yan yana konunca aynı tema gibi duruyordu. Artık tek renk
    // değil, oyunun kendi paleti: KIZIL + BAKIR YEŞİLİ (verdigris).
    // Adını da bu yüzden değiştirdik — eski anahtar ('kizil-safak') korunur
    // ki kayıtlı seçim bozulmasın; görünen ad ayrışır.
    'kizil-safak': {
      ad: 'Kışlak',                    // görünen ad; anahtar eski
      aksan: '#e8434f', aksan2: '#5fd3a8',   // kızıl + bakır yeşili
      rgb: '232, 67, 79', rgb2: '95, 211, 168',
      zemin: '#12080c', zemin2: '#080406',
      isik1: 'rgba(232, 67, 79, 0.13)', isik2: 'rgba(95, 211, 168, 0.10)',
      isik3: 'rgba(255, 196, 120, 0.06)',
      aurora: [
        'rgba(232, 67, 79, 0.38)',    // kızıl
        'rgba(95, 211, 168, 0.26)',   // bakır yeşili (karşı ağırlık)
        'rgba(150, 35, 55, 0.28)',    // şarap
        'rgba(255, 150, 120, 0.20)',  // somon
        'rgba(60, 160, 130, 0.20)',   // koyu deniz
        'rgba(200, 60, 40, 0.24)'     // kiremit
      ],
      perde: [
        'rgba(232, 67, 79, 0.095)',   // kızıl
        'rgba(95, 211, 168, 0.065)',  // bakır yeşili
        'rgba(150, 35, 55, 0.070)',   // şarap
        'rgba(255, 150, 120, 0.050)', // somon
        'rgba(60, 160, 130, 0.050)'   // koyu deniz
      ]
    },
    // ── PRO — AMETİST SUNUCU (29 Ekim 2026'da YENİLENDİ) ────────────────
    // Eskiden CineLaby'nin "Mor Gece"siyle BİREBİR aynıydı (#b46bff).
    // Artık mor + MENEVİŞE/ördek moru: daha soğuk, daha "sunucu odası".
    'mor-gece': {
      ad: 'Ametist Sunucu',
      aksan: '#9b7dff', aksan2: '#6fe3d8',   // ametist + turkuaz
      rgb: '155, 125, 255', rgb2: '111, 227, 216',
      zemin: '#0d0b1c', zemin2: '#06050f',
      isik1: 'rgba(155, 125, 255, 0.13)', isik2: 'rgba(111, 227, 216, 0.09)',
      isik3: 'rgba(255, 120, 190, 0.06)',
      aurora: [
        'rgba(155, 125, 255, 0.36)',  // ametist
        'rgba(111, 227, 216, 0.24)',  // turkuaz (karşı ağırlık)
        'rgba(90, 70, 200, 0.28)',    // çivit
        'rgba(200, 110, 220, 0.20)',  // orkide
        'rgba(70, 130, 220, 0.20)',   // çelik mavisi
        'rgba(120, 60, 180, 0.22)'    // patlıcan
      ],
      perde: [
        'rgba(155, 125, 255, 0.095)', // ametist
        'rgba(111, 227, 216, 0.055)', // turkuaz
        'rgba(90, 70, 200, 0.070)',   // çivit
        'rgba(200, 110, 220, 0.048)', // orkide
        'rgba(70, 130, 220, 0.048)'   // çelik mavisi
      ]
    }
  };

  // Varsayilan tema anahtari TEK YERDE. Eski 'gece-mavisi' / 'zumrut-arşiv'
  // kayitlari bu sabite duser (eski Pro temasi artik varsayilanla ayni).
  var VARSAYILAN = 'zumrut-fosfor';

  function oku() {
    try {
      var t = localStorage.getItem('gamelaby_tema');
      var pro = localStorage.getItem('gamelaby_pro') === '1';
      if (t && TEMALAR[t] && (TEMALAR[t].ucretsiz || pro)) return t;
    } catch (_) {}
    return VARSAYILAN;
  }

  function uygula(ad) {
    var t = TEMALAR[ad] || TEMALAR[VARSAYILAN];
    var kok = document.documentElement;
    kok.style.setProperty('--aksan', t.aksan);
    kok.style.setProperty('--aksan-2', t.aksan2);
    kok.style.setProperty('--aksan-rgb', t.rgb);
    kok.style.setProperty('--aksan2-rgb', t.rgb2);
    kok.style.setProperty('--isik-1', t.isik1);
    kok.style.setProperty('--isik-2', t.isik2);
    kok.style.setProperty('--isik-3', t.isik3);
    // ZEMIN: sayfanin TABAN rengi. `html` kuralini ezmek icin yalnizca
    // degisken yetmez (o kural duz renk yaziyor) — pro-uygula.css
    // `html[data-tema]` secicisiyle bu degiskene baglar. Bkz. oradaki not.
    kok.style.setProperty('--zemin', t.zemin);
    kok.style.setProperty('--zemin-2', t.zemin2);
    // Aurora dalga renkleri (6 adet). oyun-efekt.css bunlari okur.
    if (t.aurora) {
      for (var i = 0; i < t.aurora.length; i++) {
        kok.style.setProperty('--aurora-' + (i + 1), t.aurora[i]);
      }
    }
    // ── RENK PERDESI (29 Ekim 2026 — OLCULDU) ─────────────────────────
    // `.renk-perdesi` tam ekran sabit bir katman ve aurora renklerini
    // DOGRUDAN okuyordu. Aurora'da blur(58px) + mix-blend-mode: screen
    // oldugu icin renkler orada yumusuyor; perdede ise BLUR YOK ve renk
    // ekranin yarisi boyunca tam alfayla duruyor. Mavi paletle fark
    // edilmiyordu (koyu mavi = koyu zemin); yesilde edildi — olculen
    // piksel 57,90,55 idi, zemin 6,19,16. Yani yazi okunmuyordu.
    // Cozum: perde KENDI soluk paletini kullanir (aurora'dan turetilmis,
    // alfa ~1/3). Kimlik ayni kalir, katman artik yikamaz.
    if (t.perde) {
      for (var j = 0; j < t.perde.length; j++) {
        kok.style.setProperty('--perde-' + (j + 1), t.perde[j]);
      }
    }
    kok.setAttribute('data-tema', ad);
  }

  uygula(oku());

  // Diger sekmelerde/sayfalarda degisince aninda uygula
  try {
    window.addEventListener('storage', function (e) {
      if (e.key === 'gamelaby_tema' || e.key === 'gamelaby_pro') uygula(oku());
    });
  } catch (_) {}

  window.GameLabyTema = {
    listele: function () { return TEMALAR; },
    oku: oku,
    uygula: uygula,
    // Varsayilan (ucretsiz) temanin anahtari — pro.js, "ucretsiz kullanici
    // bunu secebilir" kontrolunu buradan okur.
    varsayilan: function () { return VARSAYILAN; }
  };
})();

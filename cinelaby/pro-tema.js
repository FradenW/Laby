// pro-tema.js — CineLaby Pro tema motoru. HER SAYFADA <head> icinde
// CSS'lerden ONCE yuklenir (boya oncesi tema uygular, flas yok).
//
// YENILENEN SINEMA PALETLERI (10 Aralik 2026):
//   Onceki paletlerin tam yedegi `_eski_tema_yedek.json` ve git `a266acde`
//   icinde korunur. Yeni paletler daha derin kadife zemin, cift tonlu sinema
//   renk derecelendirmesi (teal-amber, kizil-altin, zumrut-pirinc, mor-gul)
//   ve goz yormayan kontrollu aurora + ayri --perde-* katmani kullanir.
'use strict';
(function () {
  var TEMALAR = {
    // ── VARSAYILAN (UCRETSIZ) — GECE MAVISI (Gece IMAX: Derin Mavi + Sicak Kehribar)
    'gece-mavisi': {
      ad: 'Gece Mavisi', ucretsiz: true,
      aksan: '#4aa8ff', aksan2: '#82d6ff',
      rgb: '74, 168, 255', rgb2: '130, 214, 255',
      zemin: '#060a12', zemin2: '#03050a',
      isik1: 'rgba(74, 168, 255, 0.11)', isik2: 'rgba(130, 214, 255, 0.08)',
      isik3: 'rgba(235, 168, 72, 0.06)',
      aurora: [
        'rgba(38, 152, 245, 0.48)',   // derin sinema mavisi
        'rgba(128, 86, 230, 0.40)',   // gece civit/mor
        'rgba(242, 174, 76, 0.30)',   // sicak projektor kehribari (karsi agirlik)
        'rgba(38, 200, 210, 0.34)',   // sinematik teal
        'rgba(195, 72, 128, 0.26)',   // los bordo derinlik
        'rgba(40, 96, 205, 0.36)'     // derin lacivert
      ],
      perde: [
        'rgba(38, 152, 245, 0.10)',
        'rgba(128, 86, 230, 0.08)',
        'rgba(242, 174, 76, 0.055)',
        'rgba(38, 200, 210, 0.068)',
        'rgba(40, 96, 205, 0.072)'
      ]
    },
    // ── PRO — KIZIL SAFAK (Kadife Sinema Perdesi: Yakut Kizil + Sampanya Altin)
    'kizil-safak': {
      ad: 'Kızıl Şafak',
      aksan: '#e84c58', aksan2: '#f2b96d',
      rgb: '232, 76, 88', rgb2: '242, 185, 109',
      zemin: '#110608', zemin2: '#070304',
      isik1: 'rgba(232, 76, 88, 0.12)', isik2: 'rgba(242, 185, 109, 0.09)',
      isik3: 'rgba(145, 38, 72, 0.07)',
      aurora: [
        'rgba(235, 72, 86, 0.48)',    // yakut kizil
        'rgba(245, 180, 92, 0.38)',   // sampanya altin (karsi agirlik)
        'rgba(165, 38, 68, 0.40)',    // kadife bordo
        'rgba(248, 125, 98, 0.30)',   // sicak mercan
        'rgba(195, 58, 98, 0.32)',    // sarap
        'rgba(115, 28, 56, 0.34)'     // derin koyu kizil
      ],
      perde: [
        'rgba(235, 72, 86, 0.10)',
        'rgba(245, 180, 92, 0.075)',
        'rgba(165, 38, 68, 0.082)',
        'rgba(248, 125, 98, 0.055)',
        'rgba(195, 58, 98, 0.062)'
      ]
    },
    // ── PRO — ZUMRUT DEHLIZ (Noir Zumrut + Antik Pirinc)
    'zumrut-dehliz': {
      ad: 'Zümrüt Dehliz',
      aksan: '#2ed48c', aksan2: '#8bf2c4',
      rgb: '46, 212, 140', rgb2: '139, 242, 196',
      zemin: '#05100d', zemin2: '#020807',
      isik1: 'rgba(46, 212, 140, 0.11)', isik2: 'rgba(139, 242, 196, 0.08)',
      isik3: 'rgba(222, 178, 72, 0.06)',
      aurora: [
        'rgba(44, 210, 140, 0.44)',   // noir zumrut
        'rgba(28, 152, 145, 0.36)',   // derin deniz
        'rgba(232, 185, 78, 0.28)',   // antik pirinc (karsi agirlik)
        'rgba(66, 198, 202, 0.32)',   // camgobegi
        'rgba(24, 125, 96, 0.34)',    // koyu orman
        'rgba(108, 218, 152, 0.26)'   // yumusak nane
      ],
      perde: [
        'rgba(44, 210, 140, 0.092)',
        'rgba(28, 152, 145, 0.075)',
        'rgba(232, 185, 78, 0.056)',
        'rgba(66, 198, 202, 0.064)',
        'rgba(24, 125, 96, 0.066)'
      ]
    },
    // ── PRO — MOR GECE (Gece Ametisti + Los Gul & Lacivert)
    'mor-gece': {
      ad: 'Mor Gece',
      aksan: '#a66eff', aksan2: '#ed82d0',
      rgb: '166, 110, 255', rgb2: '237, 130, 208',
      zemin: '#0c0716', zemin2: '#05030b',
      isik1: 'rgba(166, 110, 255, 0.12)', isik2: 'rgba(237, 130, 208, 0.09)',
      isik3: 'rgba(82, 128, 230, 0.06)',
      aurora: [
        'rgba(170, 105, 255, 0.46)',  // kadife ametist
        'rgba(242, 126, 206, 0.36)',  // los gul
        'rgba(90, 128, 240, 0.36)',   // gece mavisi (karsi agirlik)
        'rgba(202, 142, 255, 0.30)',  // lavanta
        'rgba(132, 66, 212, 0.34)',   // koyu mor
        'rgba(248, 175, 105, 0.24)'   // sicak altin dokunus
      ],
      perde: [
        'rgba(170, 105, 255, 0.10)',
        'rgba(242, 126, 206, 0.072)',
        'rgba(90, 128, 240, 0.074)',
        'rgba(202, 142, 255, 0.058)',
        'rgba(132, 66, 212, 0.066)'
      ]
    }
  };

  function oku() {
    try {
      var t = localStorage.getItem('cinelaby_tema');
      var pro = localStorage.getItem('cinelaby_pro') === '1';
      if (t && TEMALAR[t] && (TEMALAR[t].ucretsiz || pro)) return t;
    } catch (_) {}
    return 'gece-mavisi';
  }

  function uygula(ad) {
    var t = TEMALAR[ad] || TEMALAR['gece-mavisi'];
    var kok = document.documentElement;
    kok.style.setProperty('--aksan', t.aksan);
    kok.style.setProperty('--aksan-2', t.aksan2);
    kok.style.setProperty('--aksan-rgb', t.rgb);
    kok.style.setProperty('--aksan2-rgb', t.rgb2);
    kok.style.setProperty('--isik-1', t.isik1);
    kok.style.setProperty('--isik-2', t.isik2);
    kok.style.setProperty('--isik-3', t.isik3);
    kok.style.setProperty('--zemin', t.zemin);
    kok.style.setProperty('--zemin-2', t.zemin2);
    if (t.aurora) {
      for (var i = 0; i < t.aurora.length; i++) {
        kok.style.setProperty('--aurora-' + (i + 1), t.aurora[i]);
      }
    }
    if (t.perde) {
      for (var j = 0; j < t.perde.length; j++) {
        kok.style.setProperty('--perde-' + (j + 1), t.perde[j]);
      }
    }
    kok.setAttribute('data-tema', ad);
  }

  uygula(oku());

  try {
    window.addEventListener('storage', function (e) {
      if (e.key === 'cinelaby_tema' || e.key === 'cinelaby_pro') uygula(oku());
    });
  } catch (_) {}

  window.CineLabyTema = { listele: function () { return TEMALAR; }, oku: oku, uygula: uygula };
})();

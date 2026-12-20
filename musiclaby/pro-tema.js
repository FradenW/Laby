// pro-tema.js — MusicLaby Pro tema motoru. HER SAYFADA <head> icinde
// CSS'lerden ONCE yuklenir (boya oncesi tema uygular, flas yok).
// Varsayilan (ucretsiz) = kizil-yayin (Prime-Time Kizil & Mercan).
'use strict';
(function () {
  var TEMALAR = {
    // ── VARSAYILAN (UCRETSIZ) — KIZIL YAYIN (Prime-Time Ruby & Coral) ──
    'kizil-yayin': {
      ad: 'Kızıl Yayın', ucretsiz: true,
      aksan: '#10d97c', aksan2: '#ff9a62',
      rgb: '16, 217, 124', rgb2: '255, 154, 98',
      zemin: '#07110d', zemin2: '#080205',
      isik1: 'rgba(16, 217, 124, 0.14)', isik2: 'rgba(255, 154, 98, 0.10)',
      isik3: 'rgba(255, 110, 145, 0.06)',
      aurora: [
        'rgba(255, 65, 100, 0.34)',
        'rgba(255, 145, 85, 0.24)',
        'rgba(210, 35, 75, 0.26)',
        'rgba(255, 105, 130, 0.22)',
        'rgba(180, 45, 60, 0.24)',
        'rgba(110, 20, 40, 0.26)'
      ],
      perde: [
        'rgba(255, 65, 100, 0.08)',
        'rgba(255, 145, 85, 0.06)',
        'rgba(210, 35, 75, 0.06)',
        'rgba(255, 105, 130, 0.05)',
        'rgba(180, 45, 60, 0.05)'
      ]
    },
    // ── PRO — ALTIN EMMY (Gala Altını) ────────────────────────────────
    'altin-emmy': {
      ad: 'Altın Emmy',
      aksan: '#f5c451', aksan2: '#ffe59e',
      rgb: '245, 196, 81', rgb2: '255, 229, 158',
      zemin: '#140f06', zemin2: '#090602',
      isik1: 'rgba(245, 196, 81, 0.15)', isik2: 'rgba(255, 229, 158, 0.10)',
      isik3: 'rgba(235, 145, 60, 0.07)',
      aurora: [
        'rgba(245, 196, 81, 0.36)',
        'rgba(255, 224, 140, 0.28)',
        'rgba(218, 145, 50, 0.26)',
        'rgba(255, 180, 95, 0.22)',
        'rgba(175, 115, 35, 0.24)',
        'rgba(120, 75, 20, 0.24)'
      ],
      perde: [
        'rgba(245, 196, 81, 0.08)',
        'rgba(255, 224, 140, 0.06)',
        'rgba(218, 145, 50, 0.06)',
        'rgba(255, 180, 95, 0.05)',
        'rgba(175, 115, 35, 0.05)'
      ]
    },
    // ── PRO — BUZ EKRAN (Buzul Camgöbeği) ─────────────────────────────
    'buz-ekran': {
      ad: 'Buz Ekran',
      aksan: '#22d3ee', aksan2: '#a5f3fc',
      rgb: '34, 211, 238', rgb2: '165, 243, 252',
      zemin: '#051219', zemin2: '#02080d',
      isik1: 'rgba(34, 211, 238, 0.14)', isik2: 'rgba(165, 243, 252, 0.09)',
      isik3: 'rgba(56, 189, 248, 0.07)',
      aurora: [
        'rgba(34, 211, 238, 0.34)',
        'rgba(56, 189, 248, 0.26)',
        'rgba(14, 165, 233, 0.24)',
        'rgba(125, 211, 252, 0.20)',
        'rgba(6, 182, 212, 0.24)',
        'rgba(12, 74, 110, 0.28)'
      ],
      perde: [
        'rgba(34, 211, 238, 0.08)',
        'rgba(56, 189, 248, 0.06)',
        'rgba(14, 165, 233, 0.06)',
        'rgba(125, 211, 252, 0.05)',
        'rgba(6, 182, 212, 0.05)'
      ]
    },
    // ── PRO — BAKIR DRAMA (Sıcak Bakır & Kehribar) ────────────────────
    'bakir-drama': {
      ad: 'Bakır Drama',
      aksan: '#f97316', aksan2: '#fdba74',
      rgb: '249, 115, 22', rgb2: '253, 186, 116',
      zemin: '#150b05', zemin2: '#0a0502',
      isik1: 'rgba(249, 115, 22, 0.15)', isik2: 'rgba(253, 186, 116, 0.10)',
      isik3: 'rgba(234, 88, 12, 0.07)',
      aurora: [
        'rgba(249, 115, 22, 0.36)',
        'rgba(251, 146, 60, 0.28)',
        'rgba(234, 88, 12, 0.24)',
        'rgba(253, 186, 116, 0.22)',
        'rgba(194, 65, 12, 0.24)',
        'rgba(124, 45, 18, 0.26)'
      ],
      perde: [
        'rgba(249, 115, 22, 0.08)',
        'rgba(251, 146, 60, 0.06)',
        'rgba(234, 88, 12, 0.06)',
        'rgba(253, 186, 116, 0.05)',
        'rgba(194, 65, 12, 0.05)'
      ]
    },
    // ── PRO — LAVANTA GECE (Gece Moru & Pembe) ────────────────────────
    'lavanta-gece': {
      ad: 'Lavanta Gece',
      aksan: '#c06cff', aksan2: '#ff85c8',
      rgb: '192, 108, 255', rgb2: '255, 133, 200',
      zemin: '#0f0718', zemin2: '#07030d',
      isik1: 'rgba(192, 108, 255, 0.14)', isik2: 'rgba(255, 133, 200, 0.10)',
      isik3: 'rgba(147, 51, 234, 0.07)',
      aurora: [
        'rgba(192, 108, 255, 0.34)',
        'rgba(255, 133, 200, 0.26)',
        'rgba(147, 51, 234, 0.24)',
        'rgba(216, 180, 254, 0.20)',
        'rgba(168, 85, 247, 0.24)',
        'rgba(88, 28, 135, 0.26)'
      ],
      perde: [
        'rgba(192, 108, 255, 0.08)',
        'rgba(255, 133, 200, 0.06)',
        'rgba(147, 51, 234, 0.06)',
        'rgba(216, 180, 254, 0.05)',
        'rgba(168, 85, 247, 0.05)'
      ]
    },
    // ── PRO — SAFİR STÜDYO (İndigo & Gümüş) ───────────────────────────
    'safir-studyo': {
      ad: 'Safir Stüdyo',
      aksan: '#6366f1', aksan2: '#a5b4fc',
      rgb: '99, 102, 241', rgb2: '165, 180, 252',
      zemin: '#070918', zemin2: '#03040c',
      isik1: 'rgba(99, 102, 241, 0.15)', isik2: 'rgba(165, 180, 252, 0.10)',
      isik3: 'rgba(129, 140, 248, 0.07)',
      aurora: [
        'rgba(99, 102, 241, 0.36)',
        'rgba(129, 140, 248, 0.28)',
        'rgba(79, 70, 229, 0.26)',
        'rgba(165, 180, 252, 0.22)',
        'rgba(67, 56, 202, 0.24)',
        'rgba(30, 27, 75, 0.28)'
      ],
      perde: [
        'rgba(99, 102, 241, 0.08)',
        'rgba(129, 140, 248, 0.06)',
        'rgba(79, 70, 229, 0.06)',
        'rgba(165, 180, 252, 0.05)',
        'rgba(67, 56, 202, 0.05)'
      ]
    }
  };

  var VARSAYILAN = 'kizil-yayin';
  var SIRA = ['kizil-yayin', 'altin-emmy', 'buz-ekran', 'bakir-drama', 'lavanta-gece', 'safir-studyo'];

  function proMu() {
    try { return localStorage.getItem('tvlaby_pro') === '1'; } catch (_) { return false; }
  }

  function oku() {
    if (!proMu()) return VARSAYILAN;
    try {
      var id = localStorage.getItem('tvlaby_tema');
      if (id && TEMALAR[id]) return id;
    } catch (_) {}
    return VARSAYILAN;
  }

  function uygula(id) {
    var gercekId = TEMALAR[id] ? id : VARSAYILAN;
    var t = TEMALAR[gercekId];
    var r = document.documentElement.style;
    r.setProperty('--aksan', t.aksan);
    r.setProperty('--aksan-2', t.aksan2);
    r.setProperty('--aksan-rgb', t.rgb);
    r.setProperty('--aksan2-rgb', t.rgb2);
    r.setProperty('--zemin', t.zemin);
    r.setProperty('--zemin-2', t.zemin2);
    r.setProperty('--isik-1', t.isik1);
    r.setProperty('--isik-2', t.isik2);
    r.setProperty('--isik-3', t.isik3);
    r.setProperty('--neon-mavi', t.aksan);
    r.setProperty('--neon-turkuaz', t.aksan2);
    if (Array.isArray(t.aurora)) {
      t.aurora.forEach(function (c, i) { r.setProperty('--aurora-' + (i + 1), c); });
    }
    if (Array.isArray(t.perde)) {
      t.perde.forEach(function (c, i) { r.setProperty('--perde-' + (i + 1), c); });
    }
    document.documentElement.style.backgroundColor = t.zemin;
    document.documentElement.setAttribute('data-tema', gercekId);
    // Mobil tarayici adres cubugu rengini de guncelle
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.zemin);
  }

  uygula(oku());

  var API = {
    TEMALAR: TEMALAR,
    SIRA: SIRA,
    VARSAYILAN: VARSAYILAN,
    proMu: proMu,
    oku: oku,
    secili: oku,
    uygula: uygula,
    sec: function (id) {
      if (id !== VARSAYILAN && !proMu()) return false;
      if (!TEMALAR[id]) id = VARSAYILAN;
      try { localStorage.setItem('tvlaby_tema', id); } catch (_) {}
      uygula(id);
      return true;
    }
  };

  window.ProTema = API;
  window.MusicLabyTema = API;
  window.CineLabyTema = API; // pro.js ve ortak bilesenlerle tam uyumluluk
})();

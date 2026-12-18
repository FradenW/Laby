// pro-tema.js — TVLaby Pro tema motoru. HER SAYFADA <head> icinde
// CSS'lerden ONCE yuklenir (boya oncesi tema uygular, flas yok).
// Varsayilan (ucretsiz) = neon-yayin (Yayin Moru & Elektrik Pembe).
'use strict';
(function () {
  var TEMALAR = {
    // ── VARSAYILAN (UCRETSIZ) — NEON YAYIN ────────────────────────────
    'neon-yayin': {
      ad: 'Neon Yayın', ucretsiz: true,
      aksan: '#c06cff', aksan2: '#ff77c8',
      rgb: '192, 108, 255', rgb2: '255, 119, 200',
      zemin: '#0d0716', zemin2: '#07030c',
      isik1: 'rgba(192, 108, 255, 0.14)', isik2: 'rgba(255, 119, 200, 0.10)',
      isik3: 'rgba(34, 211, 238, 0.07)',
      aurora: [
        'rgba(180, 90, 255, 0.36)',
        'rgba(255, 85, 175, 0.28)',
        'rgba(34, 211, 238, 0.20)',
        'rgba(130, 70, 230, 0.26)',
        'rgba(235, 120, 220, 0.22)',
        'rgba(75, 30, 145, 0.28)'
      ],
      perde: [
        'rgba(180, 90, 255, 0.088)',
        'rgba(255, 85, 175, 0.068)',
        'rgba(34, 211, 238, 0.048)',
        'rgba(130, 70, 230, 0.062)',
        'rgba(235, 120, 220, 0.052)'
      ]
    },
    // ── PRO — ALTIN PRİME (EMMY GALASI) ───────────────────────────────
    'altin-prime': {
      ad: 'Altın Prime',
      aksan: '#f5c451', aksan2: '#ffe49e',
      rgb: '245, 196, 81', rgb2: '255, 228, 158',
      zemin: '#140f08', zemin2: '#090603',
      isik1: 'rgba(245, 196, 81, 0.14)', isik2: 'rgba(192, 108, 255, 0.09)',
      isik3: 'rgba(255, 119, 200, 0.06)',
      aurora: [
        'rgba(245, 196, 81, 0.42)',
        'rgba(255, 224, 140, 0.34)',
        'rgba(192, 108, 255, 0.24)',
        'rgba(218, 145, 50, 0.28)',
        'rgba(255, 180, 95, 0.25)',
        'rgba(140, 80, 20, 0.24)'
      ],
      perde: [
        'rgba(245, 196, 81, 0.10)',
        'rgba(255, 224, 140, 0.08)',
        'rgba(192, 108, 255, 0.06)',
        'rgba(218, 145, 50, 0.07)',
        'rgba(255, 180, 95, 0.06)'
      ]
    },
    // ── PRO — KIZIL SEZON (PRESTİJ DRAMA) ─────────────────────────────
    'kizil-sezon': {
      ad: 'Kızıl Sezon',
      aksan: '#ff4d6d', aksan2: '#ff9ebb',
      rgb: '255, 77, 109', rgb2: '255, 158, 187',
      zemin: '#15070c', zemin2: '#090305',
      isik1: 'rgba(255, 77, 109, 0.14)', isik2: 'rgba(255, 158, 187, 0.09)',
      isik3: 'rgba(168, 85, 247, 0.07)',
      aurora: [
        'rgba(255, 77, 109, 0.40)',
        'rgba(220, 45, 85, 0.32)',
        'rgba(168, 85, 247, 0.22)',
        'rgba(255, 130, 160, 0.26)',
        'rgba(190, 35, 70, 0.28)',
        'rgba(110, 20, 50, 0.26)'
      ],
      perde: [
        'rgba(255, 77, 109, 0.095)',
        'rgba(220, 45, 85, 0.075)',
        'rgba(168, 85, 247, 0.055)',
        'rgba(255, 130, 160, 0.065)',
        'rgba(190, 35, 70, 0.065)'
      ]
    },
    // ── PRO — SİBER KANAL (BİLİM KURGU TV) ────────────────────────────
    'siber-kanal': {
      ad: 'Siber Kanal',
      aksan: '#22d3ee', aksan2: '#a5f3fc',
      rgb: '34, 211, 238', rgb2: '165, 243, 252',
      zemin: '#06111a', zemin2: '#03080d',
      isik1: 'rgba(34, 211, 238, 0.14)', isik2: 'rgba(129, 140, 248, 0.10)',
      isik3: 'rgba(244, 114, 182, 0.06)',
      aurora: [
        'rgba(34, 211, 238, 0.38)',
        'rgba(99, 102, 241, 0.30)',
        'rgba(56, 189, 248, 0.28)',
        'rgba(244, 114, 182, 0.20)',
        'rgba(14, 165, 233, 0.26)',
        'rgba(30, 58, 138, 0.28)'
      ],
      perde: [
        'rgba(34, 211, 238, 0.09)',
        'rgba(99, 102, 241, 0.075)',
        'rgba(56, 189, 248, 0.068)',
        'rgba(244, 114, 182, 0.05)',
        'rgba(14, 165, 233, 0.065)'
      ]
    },
    // ── PRO — VHS GECE (RETRO KASET) ──────────────────────────────────
    'vhs-gece': {
      ad: 'VHS Gece',
      aksan: '#f472b6', aksan2: '#fbbf24',
      rgb: '244, 114, 182', rgb2: '251, 191, 36',
      zemin: '#120816', zemin2: '#08030a',
      isik1: 'rgba(244, 114, 182, 0.14)', isik2: 'rgba(251, 191, 36, 0.10)',
      isik3: 'rgba(56, 189, 248, 0.08)',
      aurora: [
        'rgba(244, 114, 182, 0.38)',
        'rgba(251, 191, 36, 0.26)',
        'rgba(56, 189, 248, 0.24)',
        'rgba(192, 132, 252, 0.28)',
        'rgba(236, 72, 153, 0.26)',
        'rgba(88, 28, 135, 0.26)'
      ],
      perde: [
        'rgba(244, 114, 182, 0.09)',
        'rgba(251, 191, 36, 0.065)',
        'rgba(56, 189, 248, 0.06)',
        'rgba(192, 132, 252, 0.07)',
        'rgba(236, 72, 153, 0.065)'
      ]
    },
    // ── PRO — ZÜMRÜT STÜDYO ───────────────────────────────────────────
    'zumrut-studyo': {
      ad: 'Zümrüt Stüdyo',
      aksan: '#2dd4bf', aksan2: '#99f6e4',
      rgb: '45, 212, 191', rgb2: '153, 246, 228',
      zemin: '#061314', zemin2: '#030a0b',
      isik1: 'rgba(45, 212, 191, 0.13)', isik2: 'rgba(153, 246, 228, 0.08)',
      isik3: 'rgba(192, 108, 255, 0.06)',
      aurora: [
        'rgba(45, 212, 191, 0.34)',
        'rgba(20, 184, 166, 0.28)',
        'rgba(192, 108, 255, 0.20)',
        'rgba(56, 189, 248, 0.22)',
        'rgba(94, 234, 212, 0.22)',
        'rgba(17, 94, 89, 0.26)'
      ],
      perde: [
        'rgba(45, 212, 191, 0.082)',
        'rgba(20, 184, 166, 0.068)',
        'rgba(192, 108, 255, 0.048)',
        'rgba(56, 189, 248, 0.055)',
        'rgba(94, 234, 212, 0.055)'
      ]
    }
  };

  var VARSAYILAN = 'neon-yayin';

  function proMu() {
    try { return localStorage.getItem('tvlaby_pro') === '1'; } catch (_) { return false; }
  }

  function seciliTemaId() {
    if (!proMu()) return VARSAYILAN;
    try {
      var id = localStorage.getItem('tvlaby_tema');
      if (id && TEMALAR[id]) return id;
    } catch (_) {}
    return VARSAYILAN;
  }

  function uygula(id) {
    var t = TEMALAR[id] || TEMALAR[VARSAYILAN];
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
    if (Array.isArray(t.aurora)) {
      t.aurora.forEach(function (c, i) { r.setProperty('--aurora-' + (i + 1), c); });
    }
    if (Array.isArray(t.perde)) {
      t.perde.forEach(function (c, i) { r.setProperty('--perde-' + (i + 1), c); });
    }
    document.documentElement.setAttribute('data-tema', TEMALAR[id] ? id : VARSAYILAN);
  }

  uygula(seciliTemaId());

  window.ProTema = {
    TEMALAR: TEMALAR,
    VARSAYILAN: VARSAYILAN,
    proMu: proMu,
    secili: seciliTemaId,
    uygula: uygula,
    sec: function (id) {
      if (!proMu()) return false;
      if (!TEMALAR[id]) id = VARSAYILAN;
      try { localStorage.setItem('tvlaby_tema', id); } catch (_) {}
      uygula(id);
      return true;
    }
  };
})();

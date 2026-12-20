// pro-tema.js — MusicLaby Pro tema motoru (100% muzik odakli temalar)
'use strict';
(function () {
  var TEMALAR = {
    'studyo-zumrut': {
      ad: 'Stüdyo Zümrüt', ucretsiz: true,
      aksan: '#10d97c', aksan2: '#18d4c8',
      rgb: '16, 217, 124', rgb2: '24, 212, 200',
      zemin: '#07110d', zemin2: '#040a07',
      isik1: 'rgba(16, 217, 124, 0.16)', isik2: 'rgba(24, 212, 200, 0.12)', isik3: 'rgba(255, 184, 56, 0.06)',
    },
    'altin-plak': {
      ad: 'Altın Plak',
      aksan: '#f5c451', aksan2: '#ffe59e',
      rgb: '245, 196, 81', rgb2: '255, 229, 158',
      zemin: '#140f06', zemin2: '#090602',
      isik1: 'rgba(245, 196, 81, 0.16)', isik2: 'rgba(255, 229, 158, 0.10)', isik3: 'rgba(235, 145, 60, 0.07)',
    },
    'akustik-camgobegi': {
      ad: 'Akustik Camgöbeği',
      aksan: '#22d3ee', aksan2: '#a5f3fc',
      rgb: '34, 211, 238', rgb2: '165, 243, 252',
      zemin: '#051219', zemin2: '#02080d',
      isik1: 'rgba(34, 211, 238, 0.15)', isik2: 'rgba(165, 243, 252, 0.09)', isik3: 'rgba(56, 189, 248, 0.07)',
    },
    'analog-bakir': {
      ad: 'Analog Bakır',
      aksan: '#f97316', aksan2: '#fdba74',
      rgb: '249, 115, 22', rgb2: '253, 186, 116',
      zemin: '#150b05', zemin2: '#0a0502',
      isik1: 'rgba(249, 115, 22, 0.16)', isik2: 'rgba(253, 186, 116, 0.10)', isik3: 'rgba(234, 88, 12, 0.07)',
    },
    'synthwave-gece': {
      ad: 'Synthwave Gece',
      aksan: '#c06cff', aksan2: '#ff85c8',
      rgb: '192, 108, 255', rgb2: '255, 133, 200',
      zemin: '#0f0718', zemin2: '#07030d',
      isik1: 'rgba(192, 108, 255, 0.15)', isik2: 'rgba(255, 133, 200, 0.10)', isik3: 'rgba(147, 51, 234, 0.07)',
    },
    'gece-cazi': {
      ad: 'Gece Cazı',
      aksan: '#6366f1', aksan2: '#a5b4fc',
      rgb: '99, 102, 241', rgb2: '165, 180, 252',
      zemin: '#070918', zemin2: '#03040c',
      isik1: 'rgba(99, 102, 241, 0.16)', isik2: 'rgba(165, 180, 252, 0.10)', isik3: 'rgba(129, 140, 248, 0.07)',
    }
  };

  var ESKI_ESLE = {
    'kizil-yayin': 'studyo-zumrut',
    'altin-emmy': 'altin-plak',
    'buz-ekran': 'akustik-camgobegi',
    'bakir-drama': 'analog-bakir',
    'lavanta-gece': 'synthwave-gece',
    'safir-studyo': 'gece-cazi'
  };

  var VARSAYILAN = 'studyo-zumrut';
  var SIRA = ['studyo-zumrut', 'altin-plak', 'akustik-camgobegi', 'analog-bakir', 'synthwave-gece', 'gece-cazi'];

  function proMu() {
    try { return localStorage.getItem('musiclaby_pro') === '1' || localStorage.getItem('tvlaby_pro') === '1'; } catch (_) { return false; }
  }

  function oku() {
    if (!proMu()) return VARSAYILAN;
    try {
      var t = localStorage.getItem('musiclaby_tema') || localStorage.getItem('tvlaby_tema');
      if (t && ESKI_ESLE[t]) t = ESKI_ESLE[t];
      return (t && TEMALAR[t]) ? t : VARSAYILAN;
    } catch (_) {
      return VARSAYILAN;
    }
  }

  function uygula(ad) {
    var anahtar = (ad && ESKI_ESLE[ad]) ? ESKI_ESLE[ad] : ad;
    var sec = (anahtar && TEMALAR[anahtar]) ? anahtar : oku();
    var t = TEMALAR[sec] || TEMALAR[VARSAYILAN];
    var r = document.documentElement;
    r.style.setProperty('--aksan', t.aksan);
    r.style.setProperty('--aksan-2', t.aksan2);
    r.style.setProperty('--aksan-rgb', t.rgb);
    r.style.setProperty('--aksan-2-rgb', t.rgb2);
    r.style.setProperty('--zemin', t.zemin);
    r.style.setProperty('--zemin-2', t.zemin2);
    r.setAttribute('data-tema', sec);
    return t;
  }

  uygula();

  window.Tema = {
    TEMALAR: TEMALAR,
    SIRA: SIRA,
    VARSAYILAN: VARSAYILAN,
    oku: oku,
    uygula: uygula,
    sec: function (ad) {
      var k = (ad && ESKI_ESLE[ad]) ? ESKI_ESLE[ad] : ad;
      if (!TEMALAR[k]) return;
      try { localStorage.setItem('musiclaby_tema', k); } catch (_) {}
      uygula(k);
    }
  };
})();

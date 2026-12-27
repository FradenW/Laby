// rozet.js — GameLaby Pro rozetleri: oyun dunyasina ozel cizim, renk ve kullanici adi tipografisi.
// TEK KAYNAK: header, yorumlar, listeler, profil ve pro.html burayi okur.
'use strict';
(function (kok) {
  // Eski rozet anahtarlari -> yeni oyun rozetleri (geriye uyumluluk)
  var ESKI_ESLE = {
    oyun: 'gamepad',
    sinema: 'gamepad',
    tac: 'kilic',
    elmas: 'platin',
    spot: 'yildirim',
    film: 'zar',
    yildiz: 'kalkan',
    parilti: 'piksel'
  };

  // Zengin oyun SVG icerigi (24x24 viewBox, neon dolgu + keskin cizgi)
  var SVG_ICERIK = {
    gamepad:
      '<path d="M6.5 8h11a4 4 0 0 1 3.9 4.8l-.8 3.6a2.5 2.5 0 0 1-4.3 1.1L14.5 15h-5l-1.8 2.5a2.5 2.5 0 0 1-4.3-1.1l-.8-3.6A4 4 0 0 1 6.5 8z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M7.5 11.5v3M6 13h3"/>' +
      '<circle cx="15.5" cy="11.5" r="0.9" fill="currentColor" stroke="none"/>' +
      '<circle cx="17.5" cy="13.5" r="0.9" fill="currentColor" stroke="none"/>',
    kilic:
      '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />' +
      '<path d="M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2" />',
    platin:
      '<path d="M7 4h10v6a5 5 0 0 1-10 0V4z" fill="currentColor" fill-opacity="0.22"/>' +
      '<path d="M7 6H4a2 2 0 0 0 2 3.5h1M17 6h3a2 2 0 0 1-2 3.5h-1M12 15v4M8 21h8"/>' +
      '<path d="M12 6.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="currentColor" stroke="none"/>',
    yildirim:
      '<path d="M13 2L4.5 13.5h6.5L9.5 22l10-12.5h-6.5L13 2z" fill="currentColor" fill-opacity="0.24"/>',
    zar:
      '<polygon points="12,2.5 20.5,7.5 20.5,16.5 12,21.5 3.5,16.5 3.5,7.5" fill="currentColor" fill-opacity="0.16"/>' +
      '<polygon points="12,5.5 17.8,15.5 6.2,15.5" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M12 2.5v3M20.5 7.5l-2.7 8M3.5 7.5l2.7 8M12 21.5l5.8-6M12 21.5l-5.8-6"/>',
    kalkan:
      '<path d="M12 2.8l7.5 3.2v5.8c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6V6L12 2.8z" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M12 7.5l3.2 4-3.2 4.5-3.2-4.5z" fill="currentColor" fill-opacity="0.4"/>',
    piksel:
      '<path d="M3 16V7l4.5 4L12 5l4.5 6L21 7v9H3z" fill="currentColor" fill-opacity="0.24"/>' +
      '<rect x="4" y="18.5" width="16" height="2" rx="0.5" fill="currentColor" stroke="none"/>'
  };

  // [yazi rengi, parlama rengi]
  var RENKLER = {
    gamepad:  ['#39ff88', 'rgba(57, 255, 136, 0.85)'],
    kilic:    ['#ff5c72', 'rgba(255, 92, 114, 0.88)'],
    platin:   ['#64e8ff', 'rgba(100, 232, 255, 0.88)'],
    yildirim: ['#ffe44d', 'rgba(255, 228, 77, 0.88)'],
    zar:      ['#c084fc', 'rgba(192, 132, 252, 0.86)'],
    kalkan:   ['#ff9248', 'rgba(255, 146, 72, 0.86)'],
    piksel:   ['#ff6be6', 'rgba(255, 107, 230, 0.88)']
  };

  // Her oyun rozeti icin ozel futuristik/oyuncu kullanici adi tipografisi
  var STILLER = {
    gamepad:  { font: "'Consolas', 'Courier New', monospace", harf: '0.8px', stil: 'normal' },
    kilic:    { font: "'Trebuchet MS', 'Arial Black', sans-serif", harf: '1.1px', stil: 'italic' },
    platin:   { font: "'Georgia', 'Palatino Linotype', serif", harf: '0.8px', stil: 'normal' },
    yildirim: { font: "'Trebuchet MS', 'Segoe UI', sans-serif", harf: '1.0px', stil: 'italic' },
    zar:      { font: "'Palatino Linotype', 'Georgia', serif", harf: '0.7px', stil: 'italic' },
    kalkan:   { font: "'Consolas', 'Lucida Console', monospace", harf: '0.9px', stil: 'normal' },
    piksel:   { font: "'Courier New', 'Consolas', monospace", harf: '1.1px', stil: 'normal' }
  };

  var ADLAR = {
    yok: 'Rozetsiz',
    gamepad: 'Pro Oyuncu',
    kilic: 'Boss Slayer',
    platin: 'Platin Kupa',
    yildirim: 'Speedrunner',
    zar: 'RPG Ustası',
    kalkan: 'Hardcore',
    piksel: 'Efsane (GG)'
  };

  var SIRA = ['yok', 'gamepad', 'kilic', 'platin', 'yildirim', 'zar', 'kalkan', 'piksel'];

  function coz(rozetId) {
    if (!rozetId || rozetId === 'yok') return 'yok';
    return ESKI_ESLE[rozetId] || rozetId;
  }

  function svg(rozetId, boyut, cinsiyet) {
    var id = coz(rozetId);
    var icerik = SVG_ICERIK[id];
    if (!icerik) return null;
    var span = document.createElement('span');
    span.className = 'cm-rozet cm-rozet-' + id;
    span.setAttribute('title', 'GameLaby Pro · ' + adAl(id, cinsiyet));
    var renk = RENKLER[id];
    if (renk) {
      span.style.setProperty('--rz-renk', renk[0]);
      span.style.setProperty('--rz-isik', renk[1]);
    }
    var b = boyut || 15;
    span.innerHTML =
      '<svg viewBox="0 0 24 24" width="' + b + '" height="' + b + '" ' +
      'fill="none" stroke="currentColor" stroke-width="1.85" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icerik + '</svg>';
    return span;
  }

  function stilAl(rozetId) {
    var id = coz(rozetId);
    return STILLER[id] || null;
  }

  function renkAl(rozetId) {
    var id = coz(rozetId);
    return RENKLER[id] || null;
  }

  Object.keys(ESKI_ESLE).forEach(function (eski) {
    RENKLER[eski] = RENKLER[ESKI_ESLE[eski]];
    STILLER[eski] = STILLER[ESKI_ESLE[eski]];
  });

  
  // ── Cinsiyete Ozel Pro Rozetleri & Unvanlar ────────────────────────────
  var __RZ_EK_SVG = {"valkyrie":"<path d=\"M3 11C4.5 6.5 7 4.5 9.5 4L8.5 11M21 11c-1.5-4.5-4-6.5-6.5-7l1 7\" fill=\"currentColor\" fill-opacity=\"0.22\"/><path d=\"M7.5 10.5a4.5 4.5 0 0 1 9 0v5.5L12 20.5 7.5 16v-5.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/>","sirene":"<path d=\"M4.5 15.5L7 7.5l5 3.5 5-3.5 2.5 8H4.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/><path d=\"M12 11.5l2.5 2.8-2.5 2.8-2.5-2.8z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M5 19.5h14\"/>","sovalye":"<path d=\"M6.5 9.5a5.5 5.5 0 0 1 11 0V16L12 20.5 6.5 16V9.5z\" fill=\"currentColor\" fill-opacity=\"0.25\"/><path d=\"M8.5 12h7M12 12v5.5M12 2.5v2.5\"/>","komutan":"<path d=\"M3.5 16L5.5 6.5l4.2 3.5L12 4.5l2.3 5.5 4.2-3.5L20.5 16h-17z\" fill=\"currentColor\" fill-opacity=\"0.28\"/><path d=\"M5 19.5h14\"/>"};
  var __RZ_EK_RENK = {"valkyrie":["#ff77c8","rgba(255, 119, 200, 0.92)"],"sirene":["#e879f9","rgba(232, 121, 249, 0.92)"],"sovalye":["#38bdf8","rgba(56, 189, 248, 0.92)"],"komutan":["#fbbf24","rgba(251, 191, 36, 0.94)"]};
  var __RZ_EK_STIL = {"valkyrie":{"font":"'Palatino Linotype', 'Georgia', serif","harf":"0.9px","stil":"italic"},"sirene":{"font":"'Georgia', serif","harf":"0.8px","stil":"italic"},"sovalye":{"font":"'Trebuchet MS', 'Arial Black', sans-serif","harf":"1.1px","stil":"normal"},"komutan":{"font":"'Georgia', 'Cambria', serif","harf":"1.2px","stil":"normal"}};
  var __RZ_EK_AD = {"valkyrie":"Valkyrie","sirene":"Oyun Kraliçesi","sovalye":"Karanlık Şövalye","komutan":"Arena Kralı"};
  var __RZ_KADIN_AD = {"kilic":"Boss Kraliçesi","platin":"Platin Leydi","piksel":"Efsane Kraliçe"};
  var __RZ_ERKEK_AD = {"kilic":"Boss Slayer","platin":"Platin Lord","piksel":"Efsane Kral"};
  var __RZ_KADIN_OZEL = ["valkyrie","sirene"];
  var __RZ_ERKEK_OZEL = ["komutan","sovalye"];

  Object.keys(__RZ_EK_SVG).forEach(function (k) {
    SVG_ICERIK[k] = __RZ_EK_SVG[k];
    RENKLER[k] = __RZ_EK_RENK[k];
    STILLER[k] = __RZ_EK_STIL[k];
    ADLAR[k] = __RZ_EK_AD[k];
  });

  function aktifCinsiyet(explicit) {
    if (explicit === 'kadin' || explicit === 'erkek' || explicit === 'notr') return explicit;
    try {
      if (kok.CM && typeof kok.CM.kullaniciAl === 'function') {
        var k = kok.CM.kullaniciAl();
        if (k && k.cinsiyet) return k.cinsiyet;
      }
      var ls = localStorage.getItem('laby_cinsiyet');
      if (ls === 'kadin' || ls === 'erkek') return ls;
    } catch (_) {}
    return 'notr';
  }

  function adAl(rozetId, cinsiyet) {
    var id = coz(rozetId);
    var c = aktifCinsiyet(cinsiyet);
    if (c === 'kadin' && __RZ_KADIN_AD[id]) return __RZ_KADIN_AD[id];
    if (c === 'erkek' && __RZ_ERKEK_AD[id]) return __RZ_ERKEK_AD[id];
    return ADLAR[id] || id;
  }

  function listele(cinsiyet) {
    var c = aktifCinsiyet(cinsiyet);
    var baz = SIRA.slice();
    if (c === 'kadin') return [baz[0]].concat(__RZ_KADIN_OZEL, baz.slice(1));
    if (c === 'erkek') return [baz[0]].concat(__RZ_ERKEK_OZEL, baz.slice(1));
    return [baz[0]].concat(baz.slice(1), __RZ_KADIN_OZEL, __RZ_ERKEK_OZEL);
  }

  kok.Rozet = {
    adAl: adAl,
    listele: listele,
    KADIN_OZEL: __RZ_KADIN_OZEL,
    ERKEK_OZEL: __RZ_ERKEK_OZEL,
    svg: svg,
    coz: coz,
    renkAl: renkAl,
    stilAl: stilAl,
    RENKLER: RENKLER,
    STILLER: STILLER,
    ADLAR: ADLAR,
    SIRA: SIRA,
    SVG_ICERIK: SVG_ICERIK
  };
})(typeof window !== 'undefined' ? window : globalThis);

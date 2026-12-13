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

  function svg(rozetId, boyut) {
    var id = coz(rozetId);
    var icerik = SVG_ICERIK[id];
    if (!icerik) return null;
    var span = document.createElement('span');
    span.className = 'cm-rozet cm-rozet-' + id;
    span.setAttribute('title', 'GameLaby Pro · ' + (ADLAR[id] || 'Pro'));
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

  kok.Rozet = {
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

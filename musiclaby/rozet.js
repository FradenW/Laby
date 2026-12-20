// rozet.js — MusicLaby Pro profil rozetleri (100% muzik dunyasina ozel SVG rozetler)
'use strict';
(function (kok) {
  var ESKI_ESLE = {
    emmy: 'plak', oskar: 'plak', tac: 'plak',
    ekran: 'nota', sinema: 'nota', klaket: 'nota',
    kumanda: 'kulaklik', film: 'kulaklik', kamera: 'kulaklik',
    anten: 'mikrofon', spot: 'mikrofon', projektor: 'mikrofon',
    sezon: 'gitar', yildiz: 'gitar', bilet: 'gitar',
    koltuk: 'ekolayzer', elmas: 'ekolayzer', makara: 'ekolayzer',
    parilti: 'kaset', galaksi: 'kaset'
  };

  var SVG_ICERIK = {
    plak:
      '<circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity="0.22"/>' +
      '<circle cx="12" cy="12" r="5.6" stroke-opacity="0.65"/>' +
      '<circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
    nota:
      '<path d="M9 17.5V6.5l10-2.2v11" fill="none"/>' +
      '<circle cx="6.5" cy="17.5" r="2.6" fill="currentColor" fill-opacity="0.35"/>' +
      '<circle cx="16.5" cy="15.3" r="2.6" fill="currentColor" fill-opacity="0.35"/>',
    kulaklik:
      '<path d="M4 13a8 8 0 0 1 16 0" fill="none"/>' +
      '<rect x="3" y="13" width="4" height="7" rx="1.8" fill="currentColor" fill-opacity="0.28"/>' +
      '<rect x="17" y="13" width="4" height="7" rx="1.8" fill="currentColor" fill-opacity="0.28"/>',
    mikrofon:
      '<rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" fill-opacity="0.28"/>' +
      '<path d="M6 10.5a6 6 0 0 0 12 0M12 16.5V21M8.5 21h7"/>',
    gitar:
      '<path d="M12 3.2c4.4 0 7.6 2.8 7.6 6.4 0 4.8-5.4 10.2-7.6 11.4-2.2-1.2-7.6-6.6-7.6-11.4 0-3.6 3.2-6.4 7.6-6.4z" fill="currentColor" fill-opacity="0.24"/>' +
      '<path d="M9.5 9.5l5 1.8-5 2.4z" fill="currentColor" stroke="none"/>',
    ekolayzer:
      '<path d="M4.5 14v5M8.2 9v10M12 5v14M15.8 10v9M19.5 7v12" stroke-width="2.2"/>',
    kaset:
      '<rect x="2.5" y="6" width="19" height="12" rx="2.2" fill="currentColor" fill-opacity="0.2"/>' +
      '<circle cx="8" cy="12" r="2.1"/><circle cx="16" cy="12" r="2.1"/>' +
      '<path d="M8 14.1h8M6 6V8M18 6V8"/>'
  };

  var RENKLER = {
    plak:      ['#f5cf6b', 'rgba(245, 207, 107, 0.90)'],
    nota:      ['#10d97c', 'rgba(16, 217, 124, 0.88)'],
    kulaklik:  ['#38bdf8', 'rgba(56, 189, 248, 0.86)'],
    mikrofon:  ['#ff6b9d', 'rgba(255, 107, 157, 0.86)'],
    gitar:     ['#fb923c', 'rgba(251, 146, 60, 0.86)'],
    ekolayzer: ['#c084fc', 'rgba(192, 132, 252, 0.88)'],
    kaset:     ['#22d3ee', 'rgba(34, 211, 238, 0.88)']
  };

  var STILLER = {
    plak:      { font: "'Georgia', 'Cambria', serif", harf: '1px', stil: 'normal' },
    nota:      { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '0.8px', stil: 'normal' },
    kulaklik:  { font: "'Trebuchet MS', 'Segoe UI', sans-serif", harf: '0.7px', stil: 'normal' },
    mikrofon:  { font: "'Palatino Linotype', 'Georgia', serif", harf: '0.7px', stil: 'italic' },
    gitar:     { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '0.9px', stil: 'normal' },
    ekolayzer: { font: "'Courier New', monospace", harf: '0.9px', stil: 'normal' },
    kaset:     { font: "'Courier New', monospace", harf: '0.9px', stil: 'normal' }
  };

  var ADLAR = {
    yok: 'Rozetsiz',
    plak: 'Altın Plak',
    nota: 'Nota Ustası',
    kulaklik: 'Stüdyo Kulaklığı',
    mikrofon: 'Sahne Yıldızı',
    gitar: 'Elektro Ritim',
    ekolayzer: 'Ses Mühendisi',
    kaset: 'Analog Kaset'
  };

  var SIRA = ['yok', 'plak', 'nota', 'kulaklik', 'mikrofon', 'gitar', 'ekolayzer', 'kaset'];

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
    span.setAttribute('title', 'MusicLaby Pro · ' + (ADLAR[id] || 'Pro'));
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

  function stilAl(rozetId) { return STILLER[coz(rozetId)] || null; }
  function renkAl(rozetId) { return RENKLER[coz(rozetId)] || null; }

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

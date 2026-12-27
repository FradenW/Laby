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

  function svg(rozetId, boyut, cinsiyet) {
    var id = coz(rozetId);
    var icerik = SVG_ICERIK[id];
    if (!icerik) return null;
    var span = document.createElement('span');
    span.className = 'cm-rozet cm-rozet-' + id;
    span.setAttribute('title', 'MusicLaby Pro · ' + adAl(id, cinsiyet));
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

  
  // ── Cinsiyete Ozel Pro Rozetleri & Unvanlar ────────────────────────────
  var __RZ_EK_SVG = {"diva":"<path d=\"M4.5 15.5L7 7.5l5 3.5 5-3.5 2.5 8H4.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/><circle cx=\"12\" cy=\"5.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M5 19h14\"/>","ilham":"<path d=\"M12 3.5c3.5 0 5.5 2.4 5.5 5.4 0 3.6-4 6.2-5.5 11.6-1.5-5.4-5.5-8-5.5-11.6 0-3 2-5.4 5.5-5.4z\" fill=\"currentColor\" fill-opacity=\"0.24\"/><circle cx=\"12\" cy=\"9\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/>","maestro":"<path d=\"M3.5 16L5.5 6.5l4.2 3.5L12 4.5l2.3 5.5 4.2-3.5L20.5 16h-17z\" fill=\"currentColor\" fill-opacity=\"0.28\"/><path d=\"M5 19.5h14\"/>","rockstar":"<path d=\"M13 2L5 13h6l-1.5 9L19 10.5h-6L13 2z\" fill=\"currentColor\" fill-opacity=\"0.28\"/>"};
  var __RZ_EK_RENK = {"diva":["#ff77c8","rgba(255, 119, 200, 0.92)"],"ilham":["#e879f9","rgba(232, 121, 249, 0.90)"],"maestro":["#fbbf24","rgba(251, 191, 36, 0.94)"],"rockstar":["#fb923c","rgba(251, 146, 60, 0.92)"]};
  var __RZ_EK_STIL = {"diva":{"font":"'Palatino Linotype', 'Georgia', serif","harf":"0.8px","stil":"italic"},"ilham":{"font":"'Georgia', serif","harf":"0.8px","stil":"italic"},"maestro":{"font":"'Georgia', 'Cambria', serif","harf":"1.1px","stil":"normal"},"rockstar":{"font":"'Trebuchet MS', 'Arial Black', sans-serif","harf":"1.1px","stil":"italic"}};
  var __RZ_EK_AD = {"diva":"Sahne Divası","ilham":"Melodi Kraliçesi","maestro":"Usta Maestro","rockstar":"Rock Kralı"};
  var __RZ_KADIN_AD = {"plak":"Altın Plak Kraliçesi","mikrofon":"Sahne Yıldızı","nota":"Melodi Perisi"};
  var __RZ_ERKEK_AD = {"plak":"Altın Plak Kralı","mikrofon":"Sahne Kralı","nota":"Nota Üstadı"};
  var __RZ_KADIN_OZEL = ["diva","ilham"];
  var __RZ_ERKEK_OZEL = ["maestro","rockstar"];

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

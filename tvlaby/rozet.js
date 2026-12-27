// rozet.js — TVLaby Pro rozetleri: dizi & televizyon dunyasina ozel cizim, renk ve tipografi.
// TEK KAYNAK: header, yorumlar, listeler, profil ve pro.html burayi okur.
'use strict';
(function (kok) {
  var ESKI_ESLE = {
    sinema: 'ekran',
    film: 'kumanda',
    tac: 'emmy',
    spot: 'anten',
    yildiz: 'sezon',
    elmas: 'koltuk',
    parilti: 'kaset',
    klaket: 'ekran',
    kamera: 'kumanda',
    oskar: 'emmy',
    projektor: 'anten',
    bilet: 'sezon',
    makara: 'koltuk',
    galaksi: 'kaset'
  };

  var SVG_ICERIK = {
    emmy:
      '<path d="M12 3l2.2 3.6 4.2.9-2.8 3.2.5 4.2-4.1-1.7-4.1 1.7.5-4.2-2.8-3.2 4.2-.9z" fill="currentColor" fill-opacity="0.24"/>' +
      '<path d="M9 17.5h6M8 21h8M12 13.5v4"/>',
    ekran:
      '<rect x="3" y="7" width="18" height="12.5" rx="3" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M8.5 3.5L12 7l3.5-3.5M8 21.5h8"/>' +
      '<path d="M10 11l4.8 2.4L10 15.8z" fill="currentColor" fill-opacity="0.5"/>',
    kumanda:
      '<rect x="7" y="2.5" width="10" height="19" rx="3" fill="currentColor" fill-opacity="0.18"/>' +
      '<circle cx="12" cy="7.2" r="1.5" fill="currentColor"/>' +
      '<circle cx="10" cy="12" r="0.9" fill="currentColor" stroke="none"/>' +
      '<circle cx="14" cy="12" r="0.9" fill="currentColor" stroke="none"/>' +
      '<circle cx="10" cy="15.2" r="0.9" fill="currentColor" stroke="none"/>' +
      '<circle cx="14" cy="15.2" r="0.9" fill="currentColor" stroke="none"/>' +
      '<path d="M10 18.2h4"/>',
    anten:
      '<circle cx="12" cy="10" r="2.1" fill="currentColor" fill-opacity="0.35"/>' +
      '<path d="M8.2 6.8a5.2 5.2 0 0 0 0 6.4M15.8 6.8a5.2 5.2 0 0 1 0 6.4"/>' +
      '<path d="M5.4 4.4a8.8 8.8 0 0 0 0 11.2M18.6 4.4a8.8 8.8 0 0 1 0 11.2"/>' +
      '<path d="M12 12.2v8.8M8.5 21h7"/>',
    sezon:
      '<rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M3.5 9.5h17M8 5v4.5M12 5v4.5M16 5v4.5"/>' +
      '<path d="M9.8 12.2l5 2.3-5 2.3z" fill="currentColor" fill-opacity="0.45"/>',
    koltuk:
      '<path d="M4.5 11.5V8.5a2.5 2.5 0 0 1 2.5-2.5h10a2.5 2.5 0 0 1 2.5 2.5v3" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M3 13a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5V13z" fill="currentColor" fill-opacity="0.24"/>' +
      '<path d="M6 19v2M18 19v2"/>',
    kaset:
      '<rect x="2.5" y="6" width="19" height="12" rx="2.2" fill="currentColor" fill-opacity="0.18"/>' +
      '<circle cx="8" cy="12" r="2.2"/><circle cx="16" cy="12" r="2.2"/>' +
      '<path d="M8 14.2h8M6 6V8M18 6V8"/>'
  };

  var RENKLER = {
    emmy:    ['#f5cf6b', 'rgba(245, 207, 107, 0.90)'],
    ekran:   ['#c084fc', 'rgba(192, 132, 252, 0.88)'],
    kumanda: ['#ff6b9d', 'rgba(255, 107, 157, 0.86)'],
    anten:   ['#38bdf8', 'rgba(56, 189, 248, 0.86)'],
    sezon:   ['#fbbf24', 'rgba(251, 191, 36, 0.86)'],
    koltuk:  ['#34d399', 'rgba(52, 211, 153, 0.85)'],
    kaset:   ['#f472b6', 'rgba(244, 114, 182, 0.88)']
  };

  var STILLER = {
    emmy:    { font: "'Georgia', 'Cambria', serif", harf: '1px', stil: 'normal' },
    ekran:   { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '0.8px', stil: 'normal' },
    kumanda: { font: "'Trebuchet MS', 'Segoe UI', sans-serif", harf: '0.7px', stil: 'normal' },
    anten:   { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '1px', stil: 'normal' },
    sezon:   { font: "'Palatino Linotype', 'Georgia', serif", harf: '0.6px', stil: 'italic' },
    koltuk:  { font: "'Georgia', 'Times New Roman', serif", harf: '0.5px', stil: 'normal' },
    kaset:   { font: "'Courier New', monospace", harf: '0.9px', stil: 'normal' }
  };

  var ADLAR = {
    yok: 'Rozetsiz',
    emmy: 'Altın Emmy',
    ekran: 'Prime Time',
    kumanda: 'Maratoncu',
    anten: 'Canlı Yayın',
    sezon: 'Sezon Finali',
    koltuk: 'Binge Ustası',
    kaset: 'Kült Dizi'
  };

  var SIRA = ['yok', 'emmy', 'ekran', 'kumanda', 'anten', 'sezon', 'koltuk', 'kaset'];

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
    span.setAttribute('title', 'TVLaby Pro · ' + adAl(id, cinsiyet));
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
  var __RZ_EK_SVG = {"kralice":"<path d=\"M4.5 15.5L7 7.5l5 3.5 5-3.5 2.5 8H4.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/><circle cx=\"12\" cy=\"5.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M5 19h14\"/>","yildiz_k":"<path d=\"M12 2.5l2.4 5.8 6.1.6-4.6 4 1.4 6-5.3-3.2-5.3 3.2 1.4-6-4.6-4 6.1-.6z\" fill=\"currentColor\" fill-opacity=\"0.28\"/>","kral":"<path d=\"M3.5 16L5.5 6.5l4.2 3.5L12 4.5l2.3 5.5 4.2-3.5L20.5 16h-17z\" fill=\"currentColor\" fill-opacity=\"0.28\"/><path d=\"M5 19.5h14\"/>","lord":"<path d=\"M12 2.8l7.5 3.2v5.8c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6V6L12 2.8z\" fill=\"currentColor\" fill-opacity=\"0.24\"/><path d=\"M10 9.5l5 2.5-5 2.5z\" fill=\"currentColor\"/>"};
  var __RZ_EK_RENK = {"kralice":["#ff77c8","rgba(255, 119, 200, 0.92)"],"yildiz_k":["#f472b6","rgba(244, 114, 182, 0.90)"],"kral":["#fbbf24","rgba(251, 191, 36, 0.94)"],"lord":["#60a5fa","rgba(96, 165, 250, 0.90)"]};
  var __RZ_EK_STIL = {"kralice":{"font":"'Palatino Linotype', 'Georgia', serif","harf":"0.8px","stil":"italic"},"yildiz_k":{"font":"'Georgia', serif","harf":"0.9px","stil":"italic"},"kral":{"font":"'Georgia', 'Cambria', serif","harf":"1.2px","stil":"normal"},"lord":{"font":"'Space Grotesk', 'Segoe UI', sans-serif","harf":"1px","stil":"normal"}};
  var __RZ_EK_AD = {"kralice":"Ekran Kraliçesi","yildiz_k":"Prime Time Divası","kral":"Ekran Kralı","lord":"Sezon Lordu"};
  var __RZ_KADIN_AD = {"emmy":"Emmy Kraliçesi","kumanda":"Maraton Kraliçesi","koltuk":"Binge Leydisi"};
  var __RZ_ERKEK_AD = {"emmy":"Emmy Kralı","kumanda":"Maraton Kralı","koltuk":"Binge Lordu"};
  var __RZ_KADIN_OZEL = ["kralice","yildiz_k"];
  var __RZ_ERKEK_OZEL = ["kral","lord"];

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

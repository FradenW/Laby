// rozet.js — CineLaby Pro rozetleri: sinemaya ozel cizim, renk ve kullanici adi tipografisi.
// TEK KAYNAK: header, yorumlar, listeler, profil ve pro.html burayi okur.
'use strict';
(function (kok) {
  // Eski rozet anahtarlari -> yeni sinema rozetleri (geriye uyumluluk)
  var ESKI_ESLE = {
    sinema: 'klaket',
    film: 'kamera',
    tac: 'oskar',
    spot: 'projektor',
    yildiz: 'bilet',
    elmas: 'makara',
    parilti: 'galaksi'
  };

  // Zengin sinema SVG icerigi (24x24 viewBox, ince dolgu + keskin cizgi)
  var SVG_ICERIK = {
    klaket:
      '<rect x="3" y="9" width="18" height="12" rx="2" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M3 9l18-4-1-3-18 4 1 3z" fill="currentColor" fill-opacity="0.28"/>' +
      '<path d="M7.5 4.9L9.5 7.6M13 3.7L15 6.4M10 13l5 2.5-5 2.5z"/>',
    kamera:
      '<circle cx="8" cy="7" r="3" fill="currentColor" fill-opacity="0.2"/>' +
      '<circle cx="15" cy="7.5" r="2.5" fill="currentColor" fill-opacity="0.2"/>' +
      '<rect x="3" y="10" width="13" height="10" rx="2" fill="currentColor" fill-opacity="0.16"/>' +
      '<path d="M16 13l5-2.5v9L16 17z" fill="currentColor" fill-opacity="0.24"/>',
    oskar:
      '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z" fill="currentColor" fill-opacity="0.22"/>' +
      '<path d="M8 6H5a2 2 0 0 0 2 3h1M16 6h3a2 2 0 0 1-2 3h-1M12 13v5M8.5 21h7M10 18h4"/>' +
      '<circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/>',
    projektor:
      '<path d="M4 9h8v6H4z" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M12 10.5L21 6v12l-9-4.5z" fill="currentColor" fill-opacity="0.18"/>' +
      '<circle cx="6.5" cy="6" r="2"/><circle cx="10.5" cy="6.5" r="1.5"/>' +
      '<path d="M6 15l-1.5 5M10 15l1.5 5"/>',
    bilet:
      '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5V7z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M12 8.2l1.1 2.3 2.5.4-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.4z" fill="currentColor" fill-opacity="0.45"/>',
    makara:
      '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16"/>' +
      '<circle cx="12" cy="12" r="2.2"/>' +
      '<circle cx="12" cy="6.8" r="1.3" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="17.2" r="1.3" fill="currentColor" stroke="none"/>' +
      '<circle cx="6.8" cy="12" r="1.3" fill="currentColor" stroke="none"/>' +
      '<circle cx="17.2" cy="12" r="1.3" fill="currentColor" stroke="none"/>' +
      '<path d="M16 19.5h5"/>',
    galaksi:
      '<path d="M12 2.5l2.2 6.2L20.5 11l-6.3 2.3L12 19.5l-2.2-6.2L3.5 11l6.3-2.3z" fill="currentColor" fill-opacity="0.24"/>' +
      '<path d="M18.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor" stroke="none"/>' +
      '<circle cx="5.5" cy="18" r="1.2" fill="currentColor" stroke="none"/>'
  };

  // [yazi rengi, parlama rengi]
  var RENKLER = {
    klaket:    ['#ffb347', 'rgba(255, 179, 71, 0.85)'],
    kamera:    ['#c084fc', 'rgba(192, 132, 252, 0.85)'],
    oskar:     ['#f5cf6b', 'rgba(245, 207, 107, 0.90)'],
    projektor: ['#a5d8ff', 'rgba(165, 216, 255, 0.85)'],
    bilet:     ['#ff6b7d', 'rgba(255, 107, 125, 0.85)'],
    makara:    ['#5eead4', 'rgba(94, 234, 212, 0.85)'],
    galaksi:   ['#ff85d8', 'rgba(255, 133, 216, 0.88)']
  };

  // Her sinema rozeti icin ozel kullanici adi tipografisi
  var STILLER = {
    klaket:    { font: "'Georgia', 'Times New Roman', serif", harf: '0.6px', stil: 'normal' },
    kamera:    { font: "'Palatino Linotype', 'Georgia', serif", harf: '0.5px', stil: 'italic' },
    oskar:     { font: "'Georgia', 'Cambria', serif", harf: '1px', stil: 'normal' },
    projektor: { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '0.9px', stil: 'normal' },
    bilet:     { font: "'Palatino Linotype', 'Georgia', serif", harf: '0.6px', stil: 'normal' },
    makara:    { font: "'Space Grotesk', 'Segoe UI', sans-serif", harf: '0.7px', stil: 'normal' },
    galaksi:   { font: "'Georgia', 'Palatino Linotype', serif", harf: '0.5px', stil: 'italic' }
  };

  var ADLAR = {
    yok: 'Rozetsiz',
    klaket: 'Sinefil',
    kamera: 'Yönetmen',
    oskar: 'Altın Ödül',
    projektor: 'Noir Işığı',
    bilet: 'VIP Bilet',
    makara: '35mm Makara',
    galaksi: 'Kült Klasik'
  };

  var SIRA = ['yok', 'oskar', 'klaket', 'kamera', 'bilet', 'projektor', 'makara', 'galaksi'];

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
    span.setAttribute('title', 'CineLaby Pro · ' + adAl(id, cinsiyet));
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

  // Geriye uyumluluk icin RENKLER tablosuna eski anahtarlar da baglanir
  Object.keys(ESKI_ESLE).forEach(function (eski) {
    RENKLER[eski] = RENKLER[ESKI_ESLE[eski]];
    STILLER[eski] = STILLER[ESKI_ESLE[eski]];
  });

  
  // ── Cinsiyete Ozel Pro Rozetleri & Unvanlar ────────────────────────────
  var __RZ_EK_SVG = {"diva":"<path d=\"M4.5 15.5L7 7.5l5 3.5 5-3.5 2.5 8H4.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/><circle cx=\"12\" cy=\"5.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M5 19h14\"/>","femme":"<path d=\"M3 11.5c1.5-2.5 4.2-3 7-1.2l2 1.2 2-1.2c2.8-1.8 5.5-1.3 7 1.2-1.4 3.4-4.5 4.5-7 2.5l-2-1.2-2 1.2c-2.5 2-5.6.9-7-2.5z\" fill=\"currentColor\" fill-opacity=\"0.26\"/><circle cx=\"12\" cy=\"18.5\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/>","baron":"<path d=\"M7 11l1.5-5.5c1.8-.8 5.2-.8 7 0L17 11\" fill=\"currentColor\" fill-opacity=\"0.28\"/><path d=\"M3 12c5.5-1.6 12.5-1.6 18 0\"/><path d=\"M6.5 16l5.5 3.5 5.5-3.5\"/>","efendi":"<path d=\"M3.5 16L5.5 6.5l4.2 3.5L12 4.5l2.3 5.5 4.2-3.5L20.5 16h-17z\" fill=\"currentColor\" fill-opacity=\"0.28\"/><path d=\"M5 19.5h14\"/>"};
  var __RZ_EK_RENK = {"diva":["#ff77c8","rgba(255, 119, 200, 0.90)"],"femme":["#fb7185","rgba(251, 113, 133, 0.90)"],"baron":["#60a5fa","rgba(96, 165, 250, 0.90)"],"efendi":["#fbbf24","rgba(251, 191, 36, 0.94)"]};
  var __RZ_EK_STIL = {"diva":{"font":"'Palatino Linotype', 'Georgia', serif","harf":"0.8px","stil":"italic"},"femme":{"font":"'Georgia', 'Times New Roman', serif","harf":"0.9px","stil":"italic"},"baron":{"font":"'Georgia', 'Cambria', serif","harf":"1.1px","stil":"normal"},"efendi":{"font":"'Georgia', 'Cambria', serif","harf":"1.2px","stil":"normal"}};
  var __RZ_EK_AD = {"diva":"Gümüş Perde Divası","femme":"Femme Fatale","baron":"Noir Baronu","efendi":"Sinema Kralı"};
  var __RZ_KADIN_AD = {"oskar":"Altın Kraliçe","klaket":"Sinefil Hanım","kamera":"Kadın Yönetmen","bilet":"Gala Yıldızı","projektor":"Noir Gölgesi"};
  var __RZ_ERKEK_AD = {"oskar":"Altın Ödül Kralı","klaket":"Sinefil Bey","kamera":"Usta Yönetmen","bilet":"VIP Beyefendi","projektor":"Noir Dedektifi"};
  var __RZ_KADIN_OZEL = ["diva","femme"];
  var __RZ_ERKEK_OZEL = ["efendi","baron"];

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

// avatar.js — MusicLaby evrimlesen muzik dinleyicisi avatari (dinlenen album/sarki sayisina gore acilir)
'use strict';
(function (kok) {
  var SEVIYELER = [
    {
      id: 'temel',
      ad: 'Yeni Dinleyici',
      esik: 0,
      renk: '#9ca3af',
      isik: 'rgba(156, 163, 175, 0.35)',
      aciklama: 'Müzik yolculuğunun ilk parçası.',
      svg:
        '<circle cx="12" cy="8.2" r="3.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.7 3.1-6.2 7-6.2s7 2.5 7 6.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'kulaklikli',
      ad: 'Kulaklıklı Yolcu',
      esik: 5,
      renk: '#10d97c',
      isik: 'rgba(16, 217, 124, 0.65)',
      aciklama: '5 şarkı dinlendi · Stüdyo kulaklıkları takıldı.',
      svg:
        '<path d="M7.5 8.5a4.5 4.5 0 0 1 9 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
        '<rect x="6" y="7.8" width="2" height="3.8" rx="0.9" fill="currentColor"/>' +
        '<rect x="16" y="7.8" width="2" height="3.8" rx="0.9" fill="currentColor"/>' +
        '<circle cx="12" cy="9.4" r="3.2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5 20.8c0-3.4 3.1-5.8 7-5.8s7 2.4 7 5.8" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    },
    {
      id: 'gececi',
      ad: 'Gece Dinleyicisi',
      esik: 15,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.68)',
      aciklama: '15 şarkı dinlendi · Gece yarısı müzik seansları ve yüzen notalar.',
      svg:
        '<path d="M7.5 8.5a4.5 4.5 0 0 1 9 0" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
        '<circle cx="12" cy="9.4" r="3.2" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5.2 20.8c0-3.4 3-5.7 6.8-5.7s6.8 2.3 6.8 5.7" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M18 9.2V4.5l3-.8v3.8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" fill="none"/>' +
        '<circle cx="17.2" cy="9.2" r="1" fill="#fde047"/>'
    },
    {
      id: 'koleksiyoner',
      ad: 'Vinil Koleksiyoneri',
      esik: 35,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.72)',
      aciklama: '35 şarkı dinlendi · Plak arşivi ve analog ses tutkusu.',
      svg:
        '<circle cx="10.2" cy="8.4" r="3.4" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M4.2 20.8c0-3.4 2.7-5.8 6-5.8 2.4 0 4.5 1.1 5.5 2.8" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="17.6" cy="14.5" r="4.2" fill="#1b102c" stroke="#f5cf6b" stroke-width="1.4"/>' +
        '<circle cx="17.6" cy="14.5" r="1.3" fill="#f5cf6b"/>'
    },
    {
      id: 'muhendis',
      ad: 'Ses Mühendisi',
      esik: 75,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.75)',
      aciklama: '75 şarkı dinlendi · Stüdyo mikseri ve mastering kulağı.',
      svg:
        '<path d="M7.6 8.2a4.4 4.4 0 0 1 8.8 0" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
        '<circle cx="12" cy="9.2" r="3.2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5 20.8c0-3.5 3.1-5.8 7-5.8s7 2.3 7 5.8" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M17.5 6v3M19.5 4.5v4.5M21.5 6.5v2.5" stroke="#10d97c" stroke-width="1.4" stroke-linecap="round"/>'
    },
    {
      id: 'sahne',
      ad: 'Sahne Yıldızı',
      esik: 150,
      renk: '#f472b6',
      isik: 'rgba(244, 114, 182, 0.82)',
      aciklama: '150 şarkı dinlendi · Konser ışıkları ve sahne mikrofonu.',
      svg:
        '<circle cx="12" cy="8.2" r="3.5" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5 20.8c0-3.6 3.1-6 7-6s7 2.4 7 6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M19 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="#fde047"/>' +
        '<path d="M4.6 5.2l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z" fill="#22d3ee"/>'
    },
    {
      id: 'efsane',
      ad: 'Müzik Efsanesi',
      esik: 250,
      renk: '#f5c84c',
      isik: 'rgba(245, 200, 76, 0.92)',
      aciklama: '250 şarkı dinlendi · Altın plak halesi ve sonsuz melodi tacı!',
      svg:
        '<circle cx="12" cy="9.2" r="6.4" fill="none" stroke="#f5c84c" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
        '<path d="M7.6 8.4a4.4 4.4 0 0 1 8.8 0" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
        '<rect x="6" y="7.8" width="2" height="3.6" rx="0.9" fill="#10d97c"/>' +
        '<rect x="16" y="7.8" width="2" height="3.6" rx="0.9" fill="#10d97c"/>' +
        '<circle cx="12" cy="9.4" r="3.1" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5 21c.3-3.4 3.1-5.4 7-5.4s6.7 2 7 5.4" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M10.5 17.2h3" stroke="#fffbeb" stroke-width="1.4" stroke-linecap="round"/>'
    },
    {
      id: 'imparator',
      ad: 'Ses İmparatoru',
      esik: 350,
      renk: '#10d97c',
      isik: 'rgba(16, 217, 124, 0.95)',
      aciklama: '350 şarkı dinlendi · Dönen zümrüt plak halesi ve neon ekolayzer vizörü!',
      svg:
        '<circle cx="12" cy="9.2" r="7.4" fill="#062016" fill-opacity="0.55" stroke="#10d97c" stroke-width="1.25"/>' +
        '<circle cx="12" cy="9.2" r="5.5" fill="none" stroke="#6ee7b7" stroke-width="0.7" stroke-dasharray="3 2"/>' +
        '<circle cx="12" cy="9.4" r="3.6" fill="currentColor" fill-opacity="0.32" stroke="#a7f3d0" stroke-width="1.4"/>' +
        '<rect x="8.6" y="8.2" width="6.8" height="2.4" rx="1" fill="#03120c" stroke="#6ee7b7" stroke-width="0.8"/>' +
        '<path d="M9.8 10V8.8M11.2 10V8.5M12.8 10V8.9M14.2 10V8.6" stroke="#fde047" stroke-width="1" stroke-linecap="round"/>' +
        '<path d="M4.6 21.2c.4-3.7 3.3-5.8 7.4-5.8s7 2.1 7.4 5.8" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
    },
    {
      id: 'kral',
      ad: 'Rock & Metal Hükümdarı',
      esik: 500,
      renk: '#fb7185',
      isik: 'rgba(251, 113, 133, 0.96)',
      aciklama: '500 şarkı dinlendi · Çapraz elektro gitarlar, dikenli rock tacı ve deri ceket!',
      svg:
        '<path d="M2.6 2.8l5.6 7.8M21.4 2.8l-5.6 7.8" stroke="#e2e8f0" stroke-width="1.65" stroke-linecap="round"/>' +
        '<path d="M1.8 2.2l1.8.2-.4 1.8M22.2 2.2l-1.8.2.4 1.8" stroke="#fde047" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M7.6 6.4L9 2.4l1.5 2.4L12 1.8l1.5 3L15 2.4l1.4 4" fill="#fb7185" fill-opacity="0.52" stroke="#fda4af" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.8" r="3.4" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M8.8 9h2.8l-.4 1.6H9.2L8.8 9zm3.6 0h2.8l-.4 1.6h-2L12.4 9z" fill="#0f172a" stroke="#fde047" stroke-width="0.75"/>' +
        '<path d="M3.8 21.4l2.2-5.8 3.2-1.2L12 17.4l2.8-3 3.2 1.2 2.2 5.8" fill="currentColor" fill-opacity="0.4" stroke="#fecdd3" stroke-width="1.55" stroke-linejoin="round"/>' +
        '<circle cx="7.4" cy="17.2" r="0.55" fill="#fff"/><circle cx="16.6" cy="17.2" r="0.55" fill="#fff"/>'
    },
    {
      id: 'kozmik',
      ad: 'Kozmik Müzisyen',
      esik: 750,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.98)',
      aciklama: '750 şarkı dinlendi · Prizma spektrum vizörü, yüzen altın notalar ve ses dalgası yörüngesi!',
      svg:
        '<ellipse cx="12" cy="10.2" rx="9.2" ry="3.8" transform="rotate(-14 12 10.2)" stroke="#e9d5ff" stroke-width="1.05" stroke-dasharray="2.8 1.8"/>' +
        '<path d="M3.6 7.8V4l2.6-.7v3.3" stroke="#fde047" stroke-width="1.2" stroke-linecap="round"/><circle cx="3" cy="8" r="0.85" fill="#fde047"/>' +
        '<path d="M19.8 7.6V4.2l2.2-.6v3" stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round"/><circle cx="19.2" cy="7.8" r="0.8" fill="#38bdf8"/>' +
        '<circle cx="12" cy="9.5" r="3.6" fill="currentColor" fill-opacity="0.34" stroke="#e9d5ff" stroke-width="1.5"/>' +
        '<polygon points="12,7.2 14.3,11 9.7,11" fill="#130926" stroke="#fde047" stroke-width="0.95"/>' +
        '<path d="M13.6 9.5l3.2.8M13.6 9.5l3.2-.6" stroke="#f472b6" stroke-width="0.9" stroke-linecap="round"/>' +
        '<path d="M4.5 21.2c.4-3.8 3.4-6 7.5-6s7.1 2.2 7.5 6" fill="currentColor" fill-opacity="0.34" stroke="#d8b4fe" stroke-width="1.55" stroke-linecap="round"/>'
    },
    {
      id: 'olumsuz',
      ad: 'Ölümsüz Maestro',
      esik: 1000,
      renk: '#fde047',
      isik: 'rgba(253, 224, 71, 1)',
      aciklama: '1000 şarkı dinlendi · Zirve! Altın lir kanatları, şimşek senfoni tacı ve ışıklı nota kalbi!',
      svg:
        '<path d="M5.6 13.4C2.4 11.4 1.8 6.8 4.4 3.4c.8 1.8 1.4 3.2 2.4 4.2M18.4 13.4c3.2-2 3.8-6.6 1.2-10-.8 1.8-1.4 3.2-2.4 4.2" fill="#fde047" fill-opacity="0.28" stroke="#fef08a" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M4.6 7.4h2M4.4 9.6h2.2M19.4 7.4h-2M19.6 9.6h-2.2" stroke="#10d97c" stroke-width="0.95" stroke-linecap="round"/>' +
        '<path d="M8 5.8L9.8 2l2.2 2.2L14.2 2 16 5.8" fill="#fde047" fill-opacity="0.62" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.6" r="3.4" fill="currentColor" fill-opacity="0.4" stroke="#ffffff" stroke-width="1.35"/>' +
        '<path d="M10.2 9.4l1.2.4M13.8 9.4l-1.2.4" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M3.6 21.4l2.4-5.6 3.2-1.2L12 16.8l2.8-2.2 3.2 1.2 2.4 5.6" fill="currentColor" fill-opacity="0.42" stroke="#fef08a" stroke-width="1.55" stroke-linejoin="round"/>' +
        '<path d="M11.6 19.6v-2.6l2-.5v2.2" stroke="#10d97c" stroke-width="1.25" stroke-linecap="round"/><circle cx="11.1" cy="19.8" r="0.75" fill="#ffffff"/>'
    }
  ];

  var HARITA = {};
  SEVIYELER.forEach(function (s) { HARITA[s.id] = s; });

  function enYuksekAcik(sayi) {
    var n = Number(sayi) || 0;
    var son = SEVIYELER[0];
    for (var i = 0; i < SEVIYELER.length; i++) {
      if (n >= SEVIYELER[i].esik) son = SEVIYELER[i];
    }
    return son;
  }

  function sonrakiSeviye(sayi) {
    var n = Number(sayi) || 0;
    for (var i = 0; i < SEVIYELER.length; i++) {
      if (n < SEVIYELER[i].esik) return SEVIYELER[i];
    }
    return null;
  }


  // ── Cinsiyete Gore Avatar Varyantlari (kadin | erkek | notr) ───────────
  var __labyCinsiyetAvatar = {"temel":{"k":"Yeni Dinleyici","e":"Yeni Dinleyici","ov":"temel"},"kulaklikli":{"k":"Melodi Yolcusu","e":"Kulaklıklı Yolcu","ov":"mid"},"gececi":{"k":"Gece Yıldızı","e":"Gece Dinleyicisi","ov":"mid"},"koleksiyoner":{"k":"Vinil Kraliçesi","e":"Vinil Koleksiyoneri","ov":"gala"},"muhendis":{"k":"Stüdyo Şefi","e":"Ses Mühendisi","ov":"mid"},"sahne":{"k":"Sahne Divası","e":"Rock Yıldızı","ov":"gala","acK":"150 şarkı dinlendi · Taç, sahne ışıkları ve altın mikrofon!"},"efsane":{"k":"Büyük Diva","e":"Büyük Maestro","ov":"high"},"imparator":{"k":"Ses İmparatoriçesi","e":"Ses İmparatoru","ov":"high"},"kral":{"k":"Rock & Metal Kraliçesi","e":"Rock & Metal Kralı","ov":"high"},"kozmik":{"k":"Kozmik İlham Perisi","e":"Kozmik Maestro","ov":"high"},"olumsuz":{"k":"Müzik Tanrıçası","e":"Müzik Tanrısı","ov":"high"}};
  var __KADIN_OV = {"temel":"<path d=\"M7.6 8.2c0-2.6 1.9-4.6 4.4-4.6s4.4 2 4.4 4.6c.4 1.8.8 3.6.2 5.2M7.6 8.2c-.4 1.8-.8 3.6-.2 5.2\" stroke=\"currentColor\" stroke-width=\"1.35\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"15.8\" cy=\"10.2\" r=\"0.65\" fill=\"#fbcfe8\"/><circle cx=\"8.2\" cy=\"10.2\" r=\"0.65\" fill=\"#fbcfe8\"/>","mid":"<path d=\"M7.4 9.5c-.7 2-.8 3.6-.2 4.9M16.6 9.5c.7 2 .8 3.6.2 4.9\" stroke=\"#f9a8d4\" stroke-width=\"1.3\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M9.6 15.8c.7 1.1 1.5 1.5 2.4 1.5s1.7-.4 2.4-1.5\" stroke=\"#fbcfe8\" stroke-width=\"1\" stroke-linecap=\"round\" fill=\"none\"/>","gala":"<path d=\"M8.4 5.2L9.8 3l2.2 1.5L14.2 3l1.4 2.2\" fill=\"#f9a8d4\" fill-opacity=\"0.45\" stroke=\"#fbcfe8\" stroke-width=\"1.15\" stroke-linejoin=\"round\"/><path d=\"M7.2 9.4c-.7 2.2-.8 3.8-.1 5.1M16.8 9.4c.7 2.2.8 3.8.1 5.1\" stroke=\"#f9a8d4\" stroke-width=\"1.3\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"8.1\" cy=\"10.4\" r=\"0.7\" fill=\"#fde047\"/><circle cx=\"15.9\" cy=\"10.4\" r=\"0.7\" fill=\"#fde047\"/>","high":"<path d=\"M6.8 9.6c-.8 2.4-.9 4.2-.1 5.6M17.2 9.6c.8 2.4.9 4.2.1 5.6\" stroke=\"#fbcfe8\" stroke-width=\"1.35\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"12\" cy=\"3.2\" r=\"0.95\" fill=\"#f472b6\"/><circle cx=\"7.9\" cy=\"10.5\" r=\"0.65\" fill=\"#fde047\"/><circle cx=\"16.1\" cy=\"10.5\" r=\"0.65\" fill=\"#fde047\"/>"};
  var __ERKEK_OV = {"temel":"<path d=\"M8.4 6.6c1.1-1.3 2.8-1.9 4.8-1.6 1.1.2 2 .8 2.4 1.6\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M10.2 15.2l1.8 2.2 1.8-2.2\" stroke=\"#cbd5e1\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>","mid":"<path d=\"M4.6 18.8l2-2.8M19.4 18.8l-2-2.8\" stroke=\"#93c5fd\" stroke-width=\"1.25\" stroke-linecap=\"round\"/><path d=\"M10.4 15.4l1.6 2 1.6-2\" stroke=\"#e2e8f0\" stroke-width=\"1.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>","gala":"<path d=\"M8.6 5.6c1-1.1 2.4-1.5 3.8-1.4 1.2.1 2.2.6 2.9 1.4\" stroke=\"#93c5fd\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M9.4 15.2l2.6 3.2 2.6-3.2\" stroke=\"#fde047\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>","high":"<path d=\"M3.6 18.6l2.4-3.4M20.4 18.6l-2.4-3.4\" stroke=\"#fde047\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><path d=\"M10.2 15.4l1.8 2.4 1.8-2.4\" stroke=\"#ffffff\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>"};

  function aktifCinsiyet(kaynak, explicit) {
    if (explicit === 'kadin' || explicit === 'erkek' || explicit === 'notr') return explicit;
    if (kaynak && typeof kaynak === 'object' && (kaynak.cinsiyet === 'kadin' || kaynak.cinsiyet === 'erkek' || kaynak.cinsiyet === 'notr')) {
      return kaynak.cinsiyet;
    }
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

  function varyantUygula(av, cinsiyet) {
    if (!av) return av;
    var c = (cinsiyet === 'kadin' || cinsiyet === 'erkek') ? cinsiyet : 'notr';
    if (c === 'notr') return av;
    var g = __labyCinsiyetAvatar[av.id];
    if (!g) return av;
    var ovKey = g.ov || 'mid';
    var ekSvg = c === 'kadin' ? (__KADIN_OV[ovKey] || '') : (__ERKEK_OV[ovKey] || '');
    return {
      id: av.id,
      esik: av.esik,
      renk: av.renk,
      isik: av.isik,
      ad: c === 'kadin' ? (g.k || av.ad) : (g.e || av.ad),
      aciklama: (c === 'kadin' && g.acK) ? g.acK : ((c === 'erkek' && g.acE) ? g.acE : av.aciklama),
      svg: av.svg + ekSvg,
      cinsiyet: c
    };
  }

  function coz(kullaniciVeyaId, sayi, cinsiyet) {
    var c = aktifCinsiyet(kullaniciVeyaId, cinsiyet);
    var secili;
    if (kullaniciVeyaId && typeof kullaniciVeyaId === 'object') {
      var k = kullaniciVeyaId;
      var n = Number(k.izlenenSayi) || 0;
      var secim = k.avatar || 'otomatik';
      if (secim === 'otomatik' || !HARITA[secim]) secili = enYuksekAcik(n);
      else if (n >= HARITA[secim].esik || k.yonetici) secili = HARITA[secim];
      else secili = enYuksekAcik(n);
    } else if (kullaniciVeyaId === 'otomatik' || !kullaniciVeyaId) {
      secili = enYuksekAcik(sayi);
    } else {
      secili = HARITA[kullaniciVeyaId] || enYuksekAcik(sayi);
    }
    return varyantUygula(secili, c);
  }

  function svgHtml(kullaniciVeyaId, boyut, sayi, cinsiyet) {
    var av = coz(kullaniciVeyaId, sayi, cinsiyet);
    var b = boyut || 18;
    var parlama = av.id === 'temel' ? '' : 'filter:drop-shadow(0 0 4px ' + av.isik + ');';
    return '<span class="cm-avatar cm-avatar-' + av.id + '" title="' + av.ad + '" style="display:inline-flex;align-items:center;justify-content:center;color:' + av.renk + ';' + parlama + 'vertical-align:middle;line-height:0">' +
      '<svg viewBox="0 0 24 24" width="' + b + '" height="' + b + '" fill="none" aria-hidden="true">' + av.svg + '</svg>' +
    '</span>';
  }

  function seviyelerAl(cinsiyet) {
    var c = aktifCinsiyet(null, cinsiyet);
    return SEVIYELER.map(function (s) { return varyantUygula(s, c); });
  }

  kok.CMAvatar = kok.Avatar = {
    TUR: 'sarki',
    FIIL_ETIKET: 'Dinledim',
    FIIL_COGUL: 'Dinlediklerim',
    BIRIM: 'şarkı',
    SEVIYELER: SEVIYELER,
    HARITA: HARITA,
    enYuksekAcik: function (n, c) { return varyantUygula(enYuksekAcik(n), aktifCinsiyet(null, c)); },
    sonrakiSeviye: function (n, c) { var nx = sonrakiSeviye(n); return nx ? varyantUygula(nx, aktifCinsiyet(null, c)) : null; },
    seviyelerAl: seviyelerAl,
    aktifCinsiyet: aktifCinsiyet,
    coz: coz,
    svgHtml: svgHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);

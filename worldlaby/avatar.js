// worldlaby/avatar.js — WorldLaby LABY-stili insan figurlu evrimlesen SVG gezgin avatarlari (0 -> 500)
// TEK KAYNAK: ust bar (ortak.js) ve hesap sayfasi (hesap.html) burayi okur.
'use strict';
(function (kok) {
  var SEVIYELER = [
    {
      id: 'kasif-0',
      derece: 'Başlangıç',
      dereceRenk: '#94a3b8',
      ad: 'Yeni Gezgin',
      adKadin: 'Yeni Gezgin',
      esik: 0,
      renk: '#94a3b8',
      isik: 'rgba(148, 163, 184, 0.38)',
      aciklama: 'Dünya yolculuğunun ilk adımı. Gezdiğin her şehir ve yer seni yükseltir.',
      ov: 'temel',
      svg:
        '<circle cx="12" cy="8.2" r="3.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.7 3.1-6.2 7-6.2s7 2.5 7 6.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-5',
      derece: 'Bronz I',
      dereceRenk: '#cd7f32',
      ad: 'Turist Gezgin',
      adKadin: 'Turist Gezgin',
      esik: 5,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.62)',
      aciklama: '5 yer gezildi · Tatil güneş gözlüğü ve boyunda fotoğraf makinesi açıldı.',
      ov: 'mid',
      svg:
        '<circle cx="12" cy="8.1" r="3.6" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6"/>' +
        '<rect x="7.8" y="6.8" width="3.7" height="2.2" rx="0.8" fill="#0f172a" stroke="#67e8f9" stroke-width="0.9"/>' +
        '<rect x="12.5" y="6.8" width="3.7" height="2.2" rx="0.8" fill="#0f172a" stroke="#67e8f9" stroke-width="0.9"/>' +
        '<path d="M11.5 7.8h1" stroke="#67e8f9" stroke-width="1"/>' +
        '<path d="M5 20.6c0-3.5 3.1-5.9 7-5.9s7 2.4 7 5.9" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>' +
        '<rect x="9.3" y="16.1" width="5.4" height="3.6" rx="0.9" fill="#082f49" stroke="#fde047" stroke-width="1.05"/>' +
        '<circle cx="12" cy="17.9" r="1.05" fill="#fde047"/>'
    },
    {
      id: 'kasif-15',
      derece: 'Bronz II',
      dereceRenk: '#e59a54',
      ad: 'Sırt Çantalı',
      adKadin: 'Sırt Çantalı Gezgin',
      esik: 15,
      renk: '#22d3ee',
      isik: 'rgba(34, 211, 238, 0.68)',
      aciklama: '15 yer gezildi · Gezgin beresi, patika fuları ve sırt çantası askıları.',
      ov: 'mid',
      svg:
        '<path d="M7.6 6.8C8.1 3.9 10.2 2.9 12 2.9s3.9 1 4.4 3.9z" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="2.5" r="0.85" fill="#fde047"/>' +
        '<circle cx="12" cy="9.4" r="3.3" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.8" cy="9.2" r="0.55" fill="#e0f2fe"/><circle cx="13.2" cy="9.2" r="0.55" fill="#e0f2fe"/>' +
        '<path d="M4.8 20.8c0-3.4 3.1-5.7 7.2-5.7s7.2 2.3 7.2 5.7" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M8.5 15.6v5M15.5 15.6v5" stroke="#fde047" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M8.5 17.7h7" stroke="#67e8f9" stroke-width="1.15"/>'
    },
    {
      id: 'kasif-35',
      derece: 'Gümüş I',
      dereceRenk: '#cbd5e1',
      ad: 'Şehir Kaşifi',
      adKadin: 'Şehir Kaşifi',
      esik: 35,
      renk: '#34d399',
      isik: 'rgba(52, 211, 153, 0.72)',
      aciklama: '35 yer gezildi · Gezgin fötr şapkası ve göğsünde parlayan pusula madalyonu.',
      ov: 'mid',
      svg:
        '<path d="M8 6.4L9.2 3.3c1.2-.5 4.4-.5 5.6 0L16 6.4" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M4.8 6.9c4.4-1 10-1 14.4 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>' +
        '<path d="M8.8 7.5v2.1a3.2 3.2 0 0 0 6.4 0V7.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.7" cy="9.2" r="0.6" fill="#d1fae5"/><circle cx="13.3" cy="9.2" r="0.6" fill="#d1fae5"/>' +
        '<path d="M5 20.8c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="12" cy="18.1" r="1.9" fill="#06281e" stroke="#fde047" stroke-width="1.1"/>' +
        '<path d="M12 16.7l.55 1.4-.55 1.4-.55-1.4z" fill="#fde047"/>'
    },
    {
      id: 'kasif-60',
      derece: 'Gümüş II',
      dereceRenk: '#e2e8f0',
      ad: 'Safari Kaşifi',
      adKadin: 'Safari Kaşifi',
      esik: 60,
      renk: '#a3e635',
      isik: 'rgba(163, 230, 53, 0.72)',
      aciklama: '60 yer gezildi · Geniş safari kaşif şapkası ve çift lensli dürbün.',
      ov: 'mid',
      svg:
        '<path d="M7.4 6.7c.6-2.5 2.3-3.6 4.6-3.6s4 1.1 4.6 3.6" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M3.8 7.2c5.2-.9 11.2-.9 16.4 0" stroke="#fde047" stroke-width="1.75" stroke-linecap="round"/>' +
        '<circle cx="12" cy="9.8" r="3.1" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M5 20.8c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="10.2" cy="17.8" r="1.5" fill="#0f172a" stroke="#fde047" stroke-width="1.1"/>' +
        '<circle cx="13.8" cy="17.8" r="1.5" fill="#0f172a" stroke="#fde047" stroke-width="1.1"/>' +
        '<path d="M11.7 17.8h.6" stroke="#fde047" stroke-width="1.2"/>'
    },
    {
      id: 'kasif-100',
      derece: 'Altın I',
      dereceRenk: '#fbbf24',
      ad: 'Denizci Kaptan',
      adKadin: 'Kaptan Gezgin',
      esik: 100,
      renk: '#60a5fa',
      isik: 'rgba(96, 165, 250, 0.78)',
      aciklama: '100 yer gezildi · Altın şeritli kaptan şapkası ve okyanus apoletleri.',
      ov: 'gala',
      svg:
        '<path d="M6.6 6.2L12 3.4l5.4 2.8-.9 1.7H7.5z" fill="currentColor" fill-opacity="0.38" stroke="#fde047" stroke-width="1.35" stroke-linejoin="round"/>' +
        '<path d="M7.4 7.9h9.2" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="12" cy="5.7" r="0.8" fill="#fde047"/>' +
        '<circle cx="12" cy="10.3" r="3.1" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M4.8 20.8c.2-3.4 3.2-5.6 7.2-5.6s7 2.2 7.2 5.6" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M6.4 16.6h2.2M15.4 16.6h2.2" stroke="#fde047" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M12 16.4v3.4M10.8 18.6h2.4" stroke="#bae6fd" stroke-width="1.15" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-150',
      derece: 'Altın II',
      dereceRenk: '#f59e0b',
      ad: 'Zirve Dağcısı',
      adKadin: 'Zirve Kraliçesi',
      esik: 150,
      renk: '#a78bfa',
      isik: 'rgba(167, 139, 250, 0.82)',
      aciklama: '150 yer gezildi · Kar gözlüklü zirve kaskı, eşarp ve omuzda zirve bayrağı.',
      ov: 'gala',
      svg:
        '<path d="M7.6 8.2a4.4 4.4 0 0 1 8.8 0" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="8.3" y="6.8" width="7.4" height="2.6" rx="1.2" fill="#0f172a" stroke="#67e8f9" stroke-width="1.05"/>' +
        '<path d="M8.8 9.6a3.2 3.2 0 0 0 6.4 0" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M4.6 20.8c.2-3.4 3.2-5.7 7.4-5.7s7.2 2.3 7.4 5.7" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M8.6 15.3c1.8 1.2 5 1.2 6.8 0" stroke="#fde047" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M18.6 13.8V5.2l3 1.4-3 1.4" fill="#fde047" stroke="#fde047" stroke-width="1.2" stroke-linejoin="round"/>'
    },
    {
      id: 'kasif-225',
      derece: 'Platin',
      dereceRenk: '#67e8f9',
      ad: 'Göklerin Pilotu',
      adKadin: 'Göklerin Kraliçesi',
      esik: 225,
      renk: '#06b6d4',
      isik: 'rgba(6, 182, 212, 0.88)',
      aciklama: '225 yer gezildi · Klasik havacı kaskı, çift pilot gözlüğü ve rüzgârda uçan fular!',
      ov: 'high',
      svg:
        '<path d="M7.3 9.4V7.6a4.7 4.7 0 0 1 9.4 0v1.8" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.1" cy="7.3" r="1.45" fill="#082f49" stroke="#fde047" stroke-width="1.1"/>' +
        '<circle cx="13.9" cy="7.3" r="1.45" fill="#082f49" stroke="#fde047" stroke-width="1.1"/>' +
        '<path d="M8.8 9.6a3.2 3.2 0 0 0 6.4 0" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M4.6 21c.3-3.5 3.2-5.7 7.4-5.7s7.1 2.2 7.4 5.7" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M14.6 15.2c2.2.2 4.2-.6 5.6-1.8" stroke="#f43f5e" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M14.8 16.4c1.8.4 3.4.1 4.6-.7" stroke="#fda4af" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M10.2 18.2l1.8-1 1.8 1-1.8.7z" fill="#fde047"/>'
    },
    {
      id: 'kasif-300',
      derece: 'Elmas',
      dereceRenk: '#f472b6',
      ad: 'Marco Polo',
      adKadin: 'İpek Yolu Kraliçesi',
      esik: 300,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.92)',
      aciklama: '300 yer gezildi · Altın pusula tacı, seyyah vizörü ve kadife kaşif pelerini!',
      ov: 'high',
      svg:
        '<circle cx="12" cy="9.6" r="7.4" fill="none" stroke="#fde047" stroke-width="0.95" stroke-dasharray="2.5 1.8"/>' +
        '<path d="M7.5 6L9.4 2.7 12 4.6l2.6-1.9L16.5 6" fill="#fde047" fill-opacity="0.42" stroke="#fde047" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.7" r="3.4" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="8.9" y="8.4" width="6.2" height="2.2" rx="1" fill="#0f172a" stroke="#fffbeb" stroke-width="0.85"/>' +
        '<circle cx="10.7" cy="9.5" r="0.55" fill="#fde047"/><circle cx="13.3" cy="9.5" r="0.55" fill="#fde047"/>' +
        '<path d="M4 21.2l2.2-5.6 3.2-1.2L12 17l2.6-2.6 3.2 1.2 2.2 5.6" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M12 17.5l.7 1.3-.7 1.3-.7-1.3z" fill="#67e8f9"/>'
    },
    {
      id: 'kasif-400',
      derece: 'Efsanevi',
      dereceRenk: '#f43f5e',
      ad: 'Evliya Çelebi',
      adKadin: 'Seyahatname Kraliçesi',
      esik: 400,
      renk: '#f43f5e',
      isik: 'rgba(244, 63, 94, 0.95)',
      aciklama: '400 yer gezildi · Altın defne çelengi, efsane tacı ve kraliyet seyyah pelerini!',
      ov: 'high',
      svg:
        '<path d="M4.5 13.8C2.5 10.6 3 6.2 6.2 3.5M19.5 13.8c2-3.2 1.5-7.6-1.7-10.3" stroke="#fbbf24" stroke-width="1.45" stroke-linecap="round"/>' +
        '<path d="M4.1 8.2l2-.8M4.6 11l2-.4M5.4 5.6l1.8-.3M19.9 8.2l-2-.8M19.4 11l-2-.4M18.6 5.6l-1.8-.3" stroke="#fde047" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M8.5 5.6L10.3 2.5 12 4.4l1.7-1.9 1.8 3.1" fill="#fbbf24" fill-opacity="0.5" stroke="#fde047" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.6" r="3.5" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.6" cy="9.3" r="0.65" fill="#fffbeb"/><circle cx="13.4" cy="9.3" r="0.65" fill="#fffbeb"/>' +
        '<path d="M3.6 21.4l2.4-6 3.4-1.3L12 16.8l2.6-2.7 3.4 1.3 2.4 6" fill="currentColor" fill-opacity="0.38" stroke="#fda4af" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="18.7" r="1.2" fill="#fde047"/>'
    },
    {
      id: 'kasif-500',
      derece: 'Ölümsüz',
      dereceRenk: '#facc15',
      ad: 'Dünya Hükümdarı',
      adKadin: 'Dünya Kraliçesi',
      esik: 500,
      renk: '#facc15',
      isik: 'rgba(250, 204, 21, 1)',
      aciklama: '500 yer gezildi · ZİRVE! Güneş patlaması halesi, yörünge halkası, altın taç ve küre zırhı!',
      ov: 'high',
      svg:
        '<path d="M12 1v1.7M5.5 3l1.1 1.3M18.5 3l-1.1 1.3M2.2 8.2l1.8.4M21.8 8.2l-1.8.4M3 13l1.7-.7M21 13l-1.7-.7" stroke="#fef08a" stroke-width="1.35" stroke-linecap="round"/>' +
        '<ellipse cx="12" cy="9.8" rx="9.2" ry="3.1" transform="rotate(-14 12 9.8)" fill="none" stroke="#67e8f9" stroke-width="1" stroke-dasharray="2.8 1.6"/>' +
        '<path d="M7.6 6.2L9.4 2.6 12 4.6l2.6-2 1.8 3.6-4.4 1.1-4.4-1.1z" fill="#fde047" fill-opacity="0.6" stroke="#ffffff" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<path d="M8.3 7.8a3.7 3.7 0 0 1 7.4 0v2.1a3.7 3.7 0 0 1-7.4 0V7.8z" fill="currentColor" fill-opacity="0.36" stroke="#fffbeb" stroke-width="1.35"/>' +
        '<path d="M9.8 9.2l1.2.4M14.2 9.2l-1.2.4" stroke="#ffffff" stroke-width="1.45" stroke-linecap="round"/>' +
        '<path d="M3.4 21.4l2.2-5.6 3.5-1.4L12 16.4l2.9-2 3.5 1.4 2.2 5.6" fill="currentColor" fill-opacity="0.4" stroke="#fde047" stroke-width="1.55" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="18.8" r="1.85" fill="#082f49" stroke="#67e8f9" stroke-width="1"/>' +
        '<path d="M10.4 18.8h3.2M12 17v3.6" stroke="#fde047" stroke-width="0.8"/>'
    }
  ];

  // Eski avatar ID'leri icin geriye donuk esleme
  var ESKI_ESLEME = {
    'kasif-3': 'kasif-5',
    'kasif-10': 'kasif-15',
    'kasif-20': 'kasif-35',
    'kasif-50': 'kasif-60',
    'kasif-75': 'kasif-100',
    'kasif-250': 'kasif-300'
  };

  var __KADIN_OV = {
    temel: '<path d="M7.6 8.2c0-2.6 1.9-4.6 4.4-4.6s4.4 2 4.4 4.6c.4 1.8.8 3.6.2 5.2M7.6 8.2c-.4 1.8-.8 3.6-.2 5.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/><circle cx="15.8" cy="10.2" r="0.65" fill="#fbcfe8"/><circle cx="8.2" cy="10.2" r="0.65" fill="#fbcfe8"/>',
    mid: '<path d="M7.4 9.5c-.7 2-.8 3.6-.2 4.9M16.6 9.5c.7 2 .8 3.6.2 4.9" stroke="#f9a8d4" stroke-width="1.25" stroke-linecap="round" fill="none"/>',
    gala: '<path d="M7.2 9.4c-.7 2.2-.8 3.8-.1 5.1M16.8 9.4c.7 2.2.8 3.8.1 5.1" stroke="#f9a8d4" stroke-width="1.25" stroke-linecap="round" fill="none"/><circle cx="8.1" cy="10.4" r="0.65" fill="#fde047"/><circle cx="15.9" cy="10.4" r="0.65" fill="#fde047"/>',
    high: '<path d="M6.8 9.6c-.8 2.4-.9 4.2-.1 5.6M17.2 9.6c.8 2.4.9 4.2.1 5.6" stroke="#fbcfe8" stroke-width="1.3" stroke-linecap="round" fill="none"/><circle cx="7.9" cy="10.5" r="0.6" fill="#fde047"/><circle cx="16.1" cy="10.5" r="0.6" fill="#fde047"/>'
  };

  var __ERKEK_OV = {
    temel: '<path d="M8.4 6.6c1.1-1.3 2.8-1.9 4.8-1.6 1.1.2 2 .8 2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" fill="none"/><path d="M10.2 15.2l1.8 2.2 1.8-2.2" stroke="#cbd5e1" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    mid: '<path d="M4.6 18.8l2-2.8M19.4 18.8l-2-2.8" stroke="#93c5fd" stroke-width="1.2" stroke-linecap="round"/>',
    gala: '<path d="M9.4 15.2l2.6 3.2 2.6-3.2" stroke="#fde047" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    high: '<path d="M3.6 18.6l2.4-3.4M20.4 18.6l-2.4-3.4" stroke="#fde047" stroke-width="1.25" stroke-linecap="round"/>'
  };

  function aktifCinsiyet(explicit) {
    if (explicit === 'kadin' || explicit === 'erkek' || explicit === 'notr') return explicit;
    try {
      if (kok.WL && typeof kok.WL.kullaniciAl === 'function') {
        var k = kok.WL.kullaniciAl();
        if (k && k.cinsiyet) return k.cinsiyet;
      }
      var ls = localStorage.getItem('laby_cinsiyet');
      if (ls === 'kadin' || ls === 'erkek') return ls;
    } catch (_) {}
    return 'notr';
  }

  function bul(id) {
    var temiz = ESKI_ESLEME[id] || id;
    return SEVIYELER.find(function (s) { return s.id === temiz; }) || SEVIYELER[0];
  }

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

  function adAl(seviye, cinsiyet) {
    var c = aktifCinsiyet(cinsiyet);
    if (c === 'kadin' && seviye.adKadin) return seviye.adKadin;
    return seviye.ad;
  }

  function svgHtml(id, boyut, cinsiyet) {
    var s = bul(id);
    var b = boyut || 36;
    var c = aktifCinsiyet(cinsiyet);
    var ovKey = s.ov || 'mid';
    var ek = c === 'kadin' ? (__KADIN_OV[ovKey] || '') : (c === 'erkek' ? (__ERKEK_OV[ovKey] || '') : '');
    return (
      '<span class="wl-av-rozet" style="width:' + b + 'px;height:' + b + 'px;' +
      'color:' + s.renk + ';border-color:' + s.renk + ';box-shadow:0 0 14px ' + s.isik + ';">' +
      '<svg viewBox="0 0 24 24" width="' + Math.round(b * 0.72) + '" height="' + Math.round(b * 0.72) + '" aria-hidden="true">' +
      s.svg + ek + '</svg></span>'
    );
  }

  kok.WLAvatar = {
    SEVIYELER: SEVIYELER,
    bul: bul,
    enYuksekAcik: enYuksekAcik,
    sonrakiSeviye: sonrakiSeviye,
    adAl: adAl,
    svgHtml: svgHtml
  };
})(window);

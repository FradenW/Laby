// avatar.js — GameLaby evrimlesen oyun karakteri avatari (oynanan oyun sayisina gore acilir)
// TEK KAYNAK: ust bar (kullanici.js), hesap sayfasi (hesap.html) ve yorumlar burayi okur.
'use strict';
(function (kok) {
  var SEVIYELER = [
    {
      id: 'temel',
      ad: 'Acemi Oyuncu',
      esik: 0,
      renk: '#9ca3af',
      isik: 'rgba(156, 163, 175, 0.35)',
      aciklama: 'Oyun yolculuğunun başlangıcı.',
      svg:
        '<circle cx="12" cy="8.2" r="3.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.7 3.1-6.2 7-6.2s7 2.5 7 6.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'oyuncu',
      ad: 'Kulaklıklı Oyuncu',
      esik: 5,
      renk: '#39ff88',
      isik: 'rgba(57, 255, 136, 0.65)',
      aciklama: '5 oyun oynandı · Gaming kulaklık ve mikrofon açıldı.',
      svg:
        '<path d="M6.4 9.2a5.6 5.6 0 0 1 11.2 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '<rect x="5" y="7.8" width="2.2" height="3.8" rx="1" fill="currentColor"/>' +
        '<rect x="16.8" y="7.8" width="2.2" height="3.8" rx="1" fill="currentColor"/>' +
        '<path d="M6.5 11.4c.5 1.4 1.6 2 3.3 2" fill="none" stroke="#d1fae5" stroke-width="1.1" stroke-linecap="round"/>' +
        '<circle cx="12" cy="9.2" r="3.2" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5.2 20.8c0-3.4 3-5.8 6.8-5.8s6.8 2.4 6.8 5.8" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    },
    {
      id: 'kasif',
      ad: 'Gölge Kaşif',
      esik: 15,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.7)',
      aciklama: '15 oyun oynandı · Kapüşonlu RPG suikastçı / kaşif.',
      svg:
        '<path d="M12 2.4L6.4 8.2l1.4 5.2h8.4l1.4-5.2L12 2.4z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M9 8.8l3-1.4 3 1.4-.9 3.6h-4.2L9 8.8z" fill="#0b1220"/>' +
        '<path d="M9.8 9.8l1.2.4M14.2 9.8l-1.2.4" stroke="#7dd3fc" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M4.6 21l2-6.2 5.4 1.8 5.4-1.8 2 6.2" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
    },
    {
      id: 'buyucu',
      ad: 'Kadim Büyücü',
      esik: 35,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.72)',
      aciklama: '35 oyun oynandı · Sivri büyücü şapkası ve rün enerjisi.',
      svg:
        '<path d="M12 2L7.8 8.2h8.4L12 2z" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M5 8.4c4.5-1 9.5-1 14 0" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M8.8 8.6v2.1a3.2 3.2 0 0 0 6.4 0V8.6" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.4"/>' +
        '<circle cx="10.7" cy="10.2" r="0.7" fill="#f5d0fe"/>' +
        '<circle cx="13.3" cy="10.2" r="0.7" fill="#f5d0fe"/>' +
        '<path d="M5 21l2.2-6 4.8 1.5 4.8-1.5 2.2 6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M19.5 4.2l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#fde047"/>'
    },
    {
      id: 'sovalye',
      ad: 'Demir Şövalye',
      esik: 75,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.78)',
      aciklama: '75 oyun oynandı · Vizörlü şövalye miğferi ve zırh.',
      svg:
        '<path d="M12 2.2v2.4" stroke="#fde047" stroke-width="1.9" stroke-linecap="round"/>' +
        '<path d="M7.6 7.5a4.4 4.4 0 0 1 8.8 0v3.2c0 2.1-1.9 3.6-4.4 4.1-2.5-.5-4.4-2-4.4-4.1V7.5z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M9.3 8.8h5.4M12 8.8v3.6" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M4.2 21l1.8-5.4 3.4-1.2 2.6 1.6 2.6-1.6 3.4 1.2L19.8 21" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
    },
    {
      id: 'siber',
      ad: 'Siber Efsane',
      esik: 150,
      renk: '#ff5c93',
      isik: 'rgba(255, 92, 147, 0.82)',
      aciklama: '150 oyun oynandı · Neon cyberpunk vizör ve zırh.',
      svg:
        '<path d="M7.5 6.8l1.6-2.8h5.8l1.6 2.8v4.1a4.5 4.5 0 0 1-9 0V6.8z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M8 8.2h8l-.8 2.2H8.8L8 8.2z" fill="#38bdf8" stroke="#ffffff" stroke-width="0.7"/>' +
        '<path d="M17.2 5.4l2.2-1.8" stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M4.4 21l2.2-5.8 2.8-1 2.6 2.2 2.6-2.2 2.8 1 2.2 5.8" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
    },
    {
      id: 'savasci',
      ad: 'Efsane Savaşçı',
      esik: 250,
      renk: '#ffe44d',
      isik: 'rgba(255, 228, 77, 0.92)',
      aciklama: '250 oyun oynandı · Boynuzlu miğfer ve çift kılıçlı savaşçı lordu!',
      svg:
        '<path d="M3.2 4.2l5 5M20.8 4.2l-5 5" stroke="#e2e8f0" stroke-width="1.7" stroke-linecap="round"/>' +
        '<path d="M7.4 6.6C5.6 5.6 4.8 4 5.4 2.4c1.2.8 2.2 1.8 3.2 2.4M16.6 6.6c1.8-1 2.6-2.6 2-4.2-1.2.8-2.2 1.8-3.2 2.4" fill="currentColor" fill-opacity="0.45" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M7.8 7.4a4.2 4.2 0 0 1 8.4 0v3.2c0 2-1.8 3.4-4.2 3.9-2.4-.5-4.2-1.9-4.2-3.9V7.4z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M9.6 9.1l1.5.5M14.4 9.1l-1.5.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M4 21l2-5.6 3.4-1.3 2.6 1.8 2.6-1.8 3.4 1.3L20 21" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
    },
    {
      id: 'imparator',
      ad: 'Mecha İmparatoru',
      esik: 350,
      renk: '#22d3ee',
      isik: 'rgba(34, 211, 238, 0.95)',
      aciklama: '350 oyun oynandı · Gundam V-fin mecha miğferi, plazma vizör ve enerji zırhı!',
      svg:
        '<path d="M12 5.4L6.2 2.2l1.8 4.4M12 5.4l5.8-3.2-1.8 4.4" fill="#67e8f9" fill-opacity="0.45" stroke="#e0f2fe" stroke-width="1.25" stroke-linejoin="round"/>' +
        '<path d="M7.6 6.8h8.8l-.8 4.6-3.6 2.1-3.6-2.1-.8-4.6z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>' +
        '<path d="M8.8 8.7h6.4l-.6 1.5H9.4l-.6-1.5z" fill="#e0f2fe"/>' +
        '<path d="M3.2 16.4l3.6-1.8 2.4 1.2L12 17.4l2.8-1.6 2.4-1.2 3.6 1.8-.8 4.8H4l-.8-4.8z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>' +
        '<path d="M12 17.4l1.1 1.6-1.1 1.6-1.1-1.6z" fill="#fde047"/>'
    },
    {
      id: 'kral',
      ad: 'Ejderha Lordu',
      esik: 500,
      renk: '#ff4d4f',
      isik: 'rgba(255, 77, 79, 0.96)',
      aciklama: '500 oyun oynandı · Alevli ejderha boynuzlu boss miğferi, yakut gözler ve dikenli zırh!',
      svg:
        '<path d="M7.8 6.4C4.8 5.2 3.2 3.2 4 1.4c1.6 1.4 3.4 2.2 5 2.7M16.2 6.4c3-1.2 4.6-3.2 3.8-5-1.6 1.4-3.4 2.2-5 2.7" fill="#fb923c" fill-opacity="0.55" stroke="#fde047" stroke-width="1.25" stroke-linejoin="round"/>' +
        '<path d="M7.6 6.8l4.4-1.8 4.4 1.8-.7 4.9-3.7 2.4-3.7-2.4-.7-4.9z" fill="currentColor" fill-opacity="0.38" stroke="#fca5a5" stroke-width="1.45" stroke-linejoin="round"/>' +
        '<path d="M9 8.8l2.2.8M15 8.8l-2.2.8" stroke="#fde047" stroke-width="1.65" stroke-linecap="round"/>' +
        '<path d="M12 6.4v6.2" stroke="#1f0809" stroke-width="1.2"/>' +
        '<path d="M2.6 17.2l3.8-2.6 2.8 1.2L12 17.8l2.8-2 2.8-1.2 3.8 2.6-1.4 4.2H4l-1.4-4.2z" fill="currentColor" fill-opacity="0.36" stroke="#fda4af" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<polygon points="12,17.8 13.5,19.4 12,21 10.5,19.4" fill="#fde047"/>'
    },
    {
      id: 'kozmik',
      ad: 'Hiçlik Büyücüsü',
      esik: 750,
      renk: '#a855f7',
      isik: 'rgba(168, 85, 247, 0.98)',
      aciklama: '750 oyun oynandı · Kozmik hiçlik kapüşonu, uçan rün kristalleri ve üçlü astral göz!',
      svg:
        '<path d="M12 2L6 8.8l1.6 5.2h8.8L18 8.8 12 2z" fill="currentColor" fill-opacity="0.36" stroke="#e9d5ff" stroke-width="1.45" stroke-linejoin="round"/>' +
        '<path d="M8.8 9l3.2-2 3.2 2-1 3.8H9.8L8.8 9z" fill="#0d061a"/>' +
        '<circle cx="10.4" cy="10.1" r="0.65" fill="#38bdf8"/><circle cx="13.6" cy="10.1" r="0.65" fill="#38bdf8"/><circle cx="12" cy="8.7" r="0.6" fill="#fde047"/>' +
        '<polygon points="3.5,8.2 4.6,6.4 5.7,8.2 4.6,10" fill="#38bdf8" stroke="#e0f2fe" stroke-width="0.7"/>' +
        '<polygon points="18.3,8.2 19.4,6.4 20.5,8.2 19.4,10" fill="#f472b6" stroke="#fbcfe8" stroke-width="0.7"/>' +
        '<path d="M4.2 21.4l2.2-6.2 5.6 1.8 5.6-1.8 2.2 6.2" fill="currentColor" fill-opacity="0.34" stroke="#d8b4fe" stroke-width="1.5" stroke-linejoin="round"/>'
    },
    {
      id: 'olumsuz',
      ad: 'Ölümsüz Tanrı-Oyuncu',
      esik: 1000,
      renk: '#fde047',
      isik: 'rgba(253, 224, 71, 1)',
      aciklama: '1000 oyun oynandı · Zirve! Çift serafim enerji kanadı, çapraz efsane kılıçlar ve platin kupa zırhı!',
      svg:
        '<path d="M1.8 7.5c2.2-1.8 4.4-1.4 6.2.8M2.2 11.4c1.8-.9 3.6-.6 5.2.8M22.2 7.5c-2.2-1.8-4.4-1.4-6.2.8M21.8 11.4c-1.8-.9-3.6-.6-5.2.8" stroke="#67e8f9" stroke-width="1.45" stroke-linecap="round"/>' +
        '<path d="M4.2 2.4l4.6 4.8M19.8 2.4l-4.6 4.8" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M8.2 5.6L10 2.2l2 2 2-2 1.8 3.4" fill="#fde047" fill-opacity="0.62" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M8.2 6.8h7.6l-.6 4.5-3.2 2-3.2-2-.6-4.5z" fill="currentColor" fill-opacity="0.4" stroke="#fffbeb" stroke-width="1.35" stroke-linejoin="round"/>' +
        '<path d="M9.4 8.9h5.2" stroke="#ffffff" stroke-width="1.55" stroke-linecap="round"/>' +
        '<path d="M3.6 21.4l2.2-5.6 3.2-1.3L12 16.5l3-2 3.2 1.3 2.2 5.6" fill="currentColor" fill-opacity="0.44" stroke="#fef08a" stroke-width="1.55" stroke-linejoin="round"/>' +
        '<path d="M12 17l1.3 1.8L12 20.8l-1.3-2z" fill="#38bdf8" stroke="#ffffff" stroke-width="0.7"/>'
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
  var __labyCinsiyetAvatar = {"temel":{"k":"Acemi Oyuncu","e":"Acemi Oyuncu","ov":"temel"},"oyuncu":{"k":"Kulaklıklı Oyuncu","e":"Kulaklıklı Oyuncu","ov":"mid"},"kasif":{"k":"Gölge Avcısı","e":"Gölge Kaşif","ov":"mid"},"buyucu":{"k":"Kadim Büyücü","e":"Kadim Büyücü","ov":"gala"},"sovalye":{"k":"Savaşçı Valkyrie","e":"Karanlık Şövalye","ov":"gala","acK":"75 oyun oynandı · Kanatlı Valkyrie miğferi ve destansı zırh!"},"siber":{"k":"Siber Kraliçe","e":"Siber Savaşçı","ov":"gala"},"savasci":{"k":"Oyun Kraliçesi","e":"Efsane Savaşçı","ov":"high"},"imparator":{"k":"Mecha İmparatoriçesi","e":"Mecha İmparatoru","ov":"high"},"kral":{"k":"Ejderha Kraliçesi","e":"Ejderha Lordu","ov":"high"},"kozmik":{"k":"Hiçlik Kraliçesi","e":"Hiçlik Büyücüsü","ov":"high"},"olumsuz":{"k":"Oyun Tanrıçası","e":"Oyun Tanrısı","ov":"high"}};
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
    TUR: 'oyun',
    FIIL_ETIKET: 'Oynadım',
    FIIL_COGUL: 'Oynadıklarım',
    BIRIM: 'oyun',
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

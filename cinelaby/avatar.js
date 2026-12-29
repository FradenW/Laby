// avatar.js — CineLaby evrimlesen sinema karakteri avatari (izlenen film sayisina gore acilir)
// TEK KAYNAK: ust bar (kullanici.js), hesap sayfasi (hesap.html) ve yorumlar burayi okur.
'use strict';
(function (kok) {
  var SEVIYELER = [
    {
      id: 'temel',
      ad: 'Yeni İzleyici',
      esik: 0,
      renk: '#9ca3af',
      isik: 'rgba(156, 163, 175, 0.35)',
      aciklama: 'Sinema yolculuğunun ilk adımı.',
      svg:
        '<circle cx="12" cy="8.2" r="3.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.7 3.1-6.2 7-6.2s7 2.5 7 6.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'seyirci',
      ad: '3D Gözlüklü Seyirci',
      esik: 5,
      renk: '#60a5fa',
      isik: 'rgba(96, 165, 250, 0.6)',
      aciklama: '5 film izlendi · Retro 3D sinema gözlüğü açıldı.',
      svg:
        '<circle cx="12" cy="8.4" r="3.8" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6"/>' +
        '<rect x="7.3" y="6.8" width="4.1" height="2.7" rx="0.7" fill="#ff4d6d" stroke="#ffffff" stroke-width="0.9"/>' +
        '<rect x="12.6" y="6.8" width="4.1" height="2.7" rx="0.7" fill="#38bdf8" stroke="#ffffff" stroke-width="0.9"/>' +
        '<path d="M11.4 8h1.2" stroke="#ffffff" stroke-width="1"/>' +
        '<path d="M5.2 20.5c0-3.5 3-5.9 6.8-5.9s6.8 2.4 6.8 5.9" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    },
    {
      id: 'elestirmen',
      ad: 'Sinefil Eleştirmen',
      esik: 15,
      renk: '#34d399',
      isik: 'rgba(52, 211, 153, 0.65)',
      aciklama: '15 film izlendi · Sanat beresi ve sinefil gözlüğü.',
      svg:
        '<path d="M6.8 6.4C7.5 3.6 10.2 2.8 13 3.2c2.8.4 4.8 1.8 4.4 3.4l-10.6-.2z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M12.2 2.9l.8-1.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
        '<circle cx="12" cy="9.6" r="3.4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.4" cy="9.5" r="1.2" fill="none" stroke="#e2f8ef" stroke-width="1"/>' +
        '<circle cx="13.6" cy="9.5" r="1.2" fill="none" stroke="#e2f8ef" stroke-width="1"/>' +
        '<path d="M11.6 9.5h.8" stroke="#e2f8ef" stroke-width="1"/>' +
        '<path d="M5.2 20.8c0-3.4 3-5.6 6.8-5.6s6.8 2.2 6.8 5.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M9.2 15.6l2.8 2 2.8-2" fill="none" stroke="#e2f8ef" stroke-width="1.2" stroke-linecap="round"/>'
    },
    {
      id: 'dedektif',
      ad: 'Noir Dedektifi',
      esik: 35,
      renk: '#a78bfa',
      isik: 'rgba(167, 139, 250, 0.7)',
      aciklama: '35 film izlendi · Fedora şapka ve kalkık trençkot yakası.',
      svg:
        '<path d="M7.8 6.6L9.1 3.3c1.2-.5 4.6-.5 5.8 0l1.3 3.3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M4.5 7.2c4.5-1.1 10.5-1.1 15 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M8.7 7.8v2.1a3.3 3.3 0 0 0 6.6 0V7.8" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.6" cy="9.4" r="0.65" fill="#f3e8ff"/>' +
        '<circle cx="13.4" cy="9.4" r="0.65" fill="#f3e8ff"/>' +
        '<path d="M4.8 21l1.8-6.4 3.2-1.4 2.2 2.8 2.2-2.8 3.2 1.4L19.2 21" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
    },
    {
      id: 'yonetmen',
      ad: 'Usta Yönetmen',
      esik: 75,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.72)',
      aciklama: '75 film izlendi · Yönetmen şapkası ve omzunda sinema kamerası.',
      svg:
        '<path d="M7.2 6.8a4.2 4.2 0 0 1 8.4 0H5.2" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="11.4" cy="9.6" r="3.1" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M4.5 20.8c0-3.4 2.8-5.7 6.6-5.7 2.4 0 4.5.9 5.6 2.4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<rect x="14.2" y="10.2" width="5.8" height="4.2" rx="0.9" fill="#1e293b" stroke="currentColor" stroke-width="1.3"/>' +
        '<path d="M20 11.2l2.2-1v4.2L20 13.4" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="16.2" cy="11.9" r="0.7" fill="#ff4d6d"/>'
    },
    {
      id: 'yildiz',
      ad: 'Gala Yıldızı',
      esik: 150,
      renk: '#f472b6',
      isik: 'rgba(244, 114, 182, 0.78)',
      aciklama: '150 film izlendi · Smokin, papyon ve kırmızı halı ışığı.',
      svg:
        '<circle cx="12" cy="8.2" r="3.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="9.1" y="7.1" width="2.4" height="1.6" rx="0.5" fill="#111827" stroke="#fbcfe8" stroke-width="0.8"/>' +
        '<rect x="12.5" y="7.1" width="2.4" height="1.6" rx="0.5" fill="#111827" stroke="#fbcfe8" stroke-width="0.8"/>' +
        '<path d="M5 20.8c0-3.6 3.1-6 7-6s7 2.4 7 6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M10.1 15.1l1.9 1.1 1.9-1.1v2.2l-1.9-1.1-1.9 1.1z" fill="#fbcfe8"/>' +
        '<path d="M19.2 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="#fde047"/>' +
        '<path d="M4.6 5.2l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z" fill="#fbcfe8"/>'
    },
    {
      id: 'efsane',
      ad: 'Sinema Efsanesi',
      esik: 250,
      renk: '#f5c84c',
      isik: 'rgba(245, 200, 76, 0.92)',
      aciklama: '250 film izlendi · Altın projektör vizörü, ışık halesi ve kristal yıldız!',
      svg:
        '<circle cx="12" cy="9.5" r="7.2" fill="none" stroke="#fde047" stroke-width="0.9" stroke-dasharray="2.4 1.8"/>' +
        '<path d="M7.2 5.8L9 2.8l3 1.9 3-1.9 1.8 3" fill="#fde047" fill-opacity="0.4" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>' +
        '<rect x="6.5" y="6.8" width="11" height="6.2" rx="2" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="9.6" cy="9.9" r="1.4" fill="#0f172a" stroke="#fffbeb" stroke-width="0.9"/>' +
        '<circle cx="14.4" cy="9.9" r="1.4" fill="#0f172a" stroke="#fffbeb" stroke-width="0.9"/>' +
        '<circle cx="9.6" cy="9.9" r="0.5" fill="#fde047"/>' +
        '<circle cx="14.4" cy="9.9" r="0.5" fill="#fde047"/>' +
        '<path d="M4.8 21c.3-3.5 3.2-5.6 7.2-5.6s6.9 2.1 7.2 5.6" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M9.6 16l2.4 2.4L14.4 16" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: 'imparator',
      ad: 'Gümüş Perde İmparatoru',
      esik: 350,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.94)',
      aciklama: '350 film izlendi · Çift sinema makarası tacı ve gümüş projektör vizörü!',
      svg:
        '<circle cx="7.4" cy="4.4" r="2.2" fill="#0c1929" stroke="#7dd3fc" stroke-width="1.3"/>' +
        '<circle cx="7.4" cy="4.4" r="0.65" fill="#e0f2fe"/>' +
        '<circle cx="16.6" cy="4.4" r="2.2" fill="#0c1929" stroke="#7dd3fc" stroke-width="1.3"/>' +
        '<circle cx="16.6" cy="4.4" r="0.65" fill="#e0f2fe"/>' +
        '<path d="M9.6 4.4h4.8" stroke="#38bdf8" stroke-width="1.3"/>' +
        '<path d="M7.8 7.2h8.4v4.2a4.2 4.2 0 0 1-8.4 0V7.2z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="8.6" y="8.4" width="6.8" height="2.4" rx="1.1" fill="#082f49" stroke="#e0f2fe" stroke-width="0.9"/>' +
        '<circle cx="10.6" cy="9.6" r="0.65" fill="#38bdf8"/><circle cx="13.4" cy="9.6" r="0.65" fill="#38bdf8"/>' +
        '<path d="M4.2 21.2l2.2-5.4 3.2-1.2L12 17l2.4-2.4 3.2 1.2 2.2 5.4" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M10.4 18.8h3.2" stroke="#bae6fd" stroke-width="1.2" stroke-linecap="round"/>'
    },
    {
      id: 'kral',
      ad: 'Altın Palmiye Hükümdarı',
      esik: 500,
      renk: '#f43f5e',
      isik: 'rgba(244, 63, 94, 0.96)',
      aciklama: '500 film izlendi · Altın defne çelengi, sinema maskesi ve kırmızı kadife pelerin!',
      svg:
        '<path d="M4.6 13.6C2.6 10.6 3.1 6.2 6.2 3.6M19.4 13.6c2-3 1.5-7.4-1.6-10" stroke="#fbbf24" stroke-width="1.45" stroke-linecap="round"/>' +
        '<path d="M4.2 8.2l2-.8M4.6 11l2.1-.4M5.4 5.6l1.8-.3M19.8 8.2l-2-.8M19.4 11l-2.1-.4M18.6 5.6l-1.8-.3" stroke="#fde047" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M8.6 5.6L10.3 2.5 12 4.4l1.7-1.9 1.7 3.1" fill="#fbbf24" fill-opacity="0.45" stroke="#fde047" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.6" r="3.6" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.45"/>' +
        '<path d="M8.5 8.9c1.2-.8 2.4-.5 3.5.3 1.1-.8 2.3-1.1 3.5-.3-.3 1.5-1.3 2.1-2.5 1.8l-1-.5-1 .5c-1.2.3-2.2-.3-2.5-1.8z" fill="#fbbf24" stroke="#fffbeb" stroke-width="0.65"/>' +
        '<circle cx="10.4" cy="9.4" r="0.55" fill="#111827"/><circle cx="13.6" cy="9.4" r="0.55" fill="#111827"/>' +
        '<path d="M3.6 21.4l2.4-6 3.4-1.3L12 16.8l2.6-2.7 3.4 1.3 2.4 6" fill="currentColor" fill-opacity="0.38" stroke="#fda4af" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="18.6" r="1.1" fill="#fde047"/>'
    },
    {
      id: 'kozmik',
      ad: 'Kozmik Sinefil',
      esik: 750,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.96)',
      aciklama: '750 film izlendi · Yıldızlararası astronot kaskı, gezegen halkası ve nebula vizörü!',
      svg:
        '<ellipse cx="12" cy="9.8" rx="9.4" ry="3.4" transform="rotate(-16 12 9.8)" stroke="#e9d5ff" stroke-width="1.05" stroke-dasharray="3 1.8"/>' +
        '<circle cx="12" cy="9.6" r="4.6" fill="currentColor" fill-opacity="0.26" stroke="#d8b4fe" stroke-width="1.5"/>' +
        '<rect x="8.6" y="7.6" width="6.8" height="4" rx="1.9" fill="#120924" stroke="#f5d0fe" stroke-width="1"/>' +
        '<path d="M12 8.2l.45.95.95.45-.95.45-.45.95-.45-.95-.95-.45.95-.45z" fill="#fde047"/>' +
        '<circle cx="9.8" cy="9.4" r="0.45" fill="#38bdf8"/><circle cx="14.2" cy="10.1" r="0.45" fill="#f472b6"/>' +
        '<path d="M4.6 21.2c.4-3.8 3.3-6 7.4-6s7 2.2 7.4 6" fill="currentColor" fill-opacity="0.32" stroke="#d8b4fe" stroke-width="1.55" stroke-linecap="round"/>' +
        '<path d="M9.4 17.6h5.2M10.4 19.6h3.2" stroke="#e9d5ff" stroke-width="1.15" stroke-linecap="round"/>'
    },
    {
      id: 'olumsuz',
      ad: 'Ölümsüz Başyapıt',
      esik: 1000,
      renk: '#facc15',
      isik: 'rgba(250, 204, 21, 1)',
      aciklama: '1000 film izlendi · Zirve! Güneş patlaması halesi, altın heykelcik tacı ve elmas klaket zırhı!',
      svg:
        '<path d="M12 1v1.7M5.5 3l1.1 1.3M18.5 3l-1.1 1.3M2.2 8.2l1.8.4M21.8 8.2l-1.8.4M3 13l1.7-.7M21 13l-1.7-.7" stroke="#fef08a" stroke-width="1.35" stroke-linecap="round"/>' +
        '<path d="M7.6 6.2L9.4 2.6 12 4.6l2.6-2 1.8 3.6-4.4 1.1-4.4-1.1z" fill="#fde047" fill-opacity="0.58" stroke="#ffffff" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<path d="M8.3 7.8a3.7 3.7 0 0 1 7.4 0v2.1a3.7 3.7 0 0 1-7.4 0V7.8z" fill="currentColor" fill-opacity="0.36" stroke="#fffbeb" stroke-width="1.35"/>' +
        '<path d="M9.8 9.2l1.2.4M14.2 9.2l-1.2.4" stroke="#ffffff" stroke-width="1.45" stroke-linecap="round"/>' +
        '<path d="M3.4 21.4l2.2-5.6 3.5-1.4L12 16.4l2.9-2 3.5 1.4 2.2 5.6" fill="currentColor" fill-opacity="0.4" stroke="#fde047" stroke-width="1.55" stroke-linejoin="round"/>' +
        '<rect x="9.7" y="17.2" width="4.6" height="3.2" rx="0.6" fill="#0f172a" stroke="#ffffff" stroke-width="0.95"/>' +
        '<path d="M9.7 18.2h4.6M11 17.2l.8 1M13 17.2l.8 1" stroke="#fde047" stroke-width="0.85"/>'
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
  var __labyCinsiyetAvatar = {"temel":{"k":"Yeni Sinefil","e":"Yeni İzleyici","ov":"temel"},"seyirci":{"k":"3D Gözlüklü Sinefil","e":"3D Gözlüklü Seyirci","ov":"mid"},"elestirmen":{"k":"Sanat Eleştirmeni","e":"Sinefil Eleştirmen","ov":"mid"},"dedektif":{"k":"Femme Fatale","e":"Noir Dedektifi","ov":"gala","acK":"35 film izlendi · Gizemli Femme Fatale silueti ve noir havası."},"yonetmen":{"k":"Usta Kadın Yönetmen","e":"Usta Yönetmen","ov":"mid"},"yildiz":{"k":"Gala Kraliçesi","e":"Gala Yıldızı","ov":"gala","acK":"150 film izlendi · Taç, inci küpeler ve kırmızı halı ışıltısı."},"efsane":{"k":"Sinema Divası","e":"Sinema Efsanesi","ov":"high","acK":"250 film izlendi · Altın vizör, yıldız halesi ve gümüş perde zarafeti!"},"imparator":{"k":"Gümüş Perde İmparatoriçesi","e":"Gümüş Perde İmparatoru","ov":"high"},"kral":{"k":"Altın Palmiye Kraliçesi","e":"Altın Palmiye Kralı","ov":"high"},"kozmik":{"k":"Kozmik Diva","e":"Kozmik Lord","ov":"high"},"olumsuz":{"k":"Sinema Tanrıçası","e":"Sinema Tanrısı","ov":"high"}};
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

  kok.CMAvatar = {
    TUR: 'film',
    FIIL_ETIKET: 'İzledim',
    FIIL_COGUL: 'İzlediklerim',
    BIRIM: 'film',
    SEVIYELER: SEVIYELER,
    HARITA: HARITA,
    enYuksekAcik: function (n, c) { return varyantUygula(enYuksekAcik(n), aktifCinsiyet(null, c)); },
    sonrakiSeviye: function (n, c) { var nx = sonrakiSeviye(n); return nx ? varyantUygula(nx, aktifCinsiyet(null, c)) : null; },
    seviyelerAl: seviyelerAl,
    aktifCinsiyet: aktifCinsiyet,
    coz: coz,
    svgHtml: svgHtml
  };
})(window);

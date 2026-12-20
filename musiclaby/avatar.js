// avatar.js — MusicLaby evrimlesen dizi karakteri avatari (izlenen dizi sayisina gore acilir)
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
      aciklama: 'Albüm maratonunun ilk bölümü.',
      svg:
        '<circle cx="12" cy="8.2" r="3.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.7 3.1-6.2 7-6.2s7 2.5 7 6.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'kumandali',
      ad: 'Kumandalı İzleyici',
      esik: 5,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.65)',
      aciklama: '5 dizi izlendi · Neon kumanda ve kanal kontrolü açıldı.',
      svg:
        '<circle cx="10.5" cy="8.2" r="3.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M4.2 20.5c0-3.5 2.8-5.9 6.3-5.9 2.2 0 4.2.9 5.3 2.4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '<rect x="16.2" y="9.2" width="4.8" height="9.2" rx="1.4" fill="#1e1033" stroke="currentColor" stroke-width="1.4"/>' +
        '<circle cx="18.6" cy="11.5" r="0.8" fill="#ff4fa3"/>' +
        '<circle cx="18.6" cy="14.2" r="0.6" fill="#22d3ee"/>' +
        '<path d="M17.2 7.2c.9-.7 1.9-.7 2.8 0" stroke="#22d3ee" stroke-width="1.2" stroke-linecap="round"/>'
    },
    {
      id: 'maratoncu',
      ad: 'Gece Maratoncusu',
      esik: 15,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.68)',
      aciklama: '15 dizi izlendi · Stüdyo kulaklığı ve sabahlara kadar bir bölüm daha.',
      svg:
        '<path d="M7.5 8.5a4.5 4.5 0 0 1 9 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
        '<rect x="6.2" y="7.8" width="2" height="3.6" rx="0.9" fill="currentColor"/>' +
        '<rect x="15.8" y="7.8" width="2" height="3.6" rx="0.9" fill="currentColor"/>' +
        '<circle cx="12" cy="9.4" r="3.2" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M5.2 20.8c0-3.4 3-5.7 6.8-5.7s6.8 2.3 6.8 5.7" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M18.6 4.2a2.2 2.2 0 1 0 2.2 2.6 1.8 1.8 0 0 1-2.2-2.6z" fill="#fde047"/>'
    },
    {
      id: 'teorisyen',
      ad: 'Senaryo Dedektifi',
      esik: 35,
      renk: '#f472b6',
      isik: 'rgba(244, 114, 182, 0.72)',
      aciklama: '35 dizi izlendi · Sezon teorileri kuran gizem gözlüğü ve not panosu.',
      svg:
        '<circle cx="12" cy="8.4" r="3.6" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="10.4" cy="8.3" r="1.4" fill="#1e1033" stroke="#fbcfe8" stroke-width="1.1"/>' +
        '<circle cx="13.6" cy="8.3" r="1.4" fill="#1e1033" stroke="#fbcfe8" stroke-width="1.1"/>' +
        '<path d="M11.8 8.3h.4" stroke="#fbcfe8" stroke-width="1"/>' +
        '<path d="M5 20.8c0-3.5 3.1-6 7-6s7 2.5 7 6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M17.2 14.5l3.2 3.2" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="16.5" cy="13.8" r="1.7" fill="#1e1033" stroke="#fde047" stroke-width="1.2"/>'
    },
    {
      id: 'showrunner',
      ad: 'Usta Showrunner',
      esik: 75,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.75)',
      aciklama: '75 dizi izlendi · Canlı yayın kulaklığı, mikrofon ve stüdyo kontrolü.',
      svg:
        '<path d="M7.6 8.2a4.4 4.4 0 0 1 8.8 0" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
        '<circle cx="12" cy="9.2" r="3.2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M15.6 9.8c0 1.4-1.2 2.2-2.6 2.2" fill="none" stroke="#ff4fa3" stroke-width="1.3" stroke-linecap="round"/>' +
        '<circle cx="12.7" cy="12" r="0.7" fill="#ff4fa3"/>' +
        '<path d="M5 20.8c0-3.5 3.1-5.8 7-5.8s7 2.3 7 5.8" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="18.8" cy="4.8" r="1.6" fill="#ff3b5c"/>'
    },
    {
      id: 'primetime',
      ad: 'Prime Time Yıldızı',
      esik: 150,
      renk: '#e879f9',
      isik: 'rgba(232, 121, 249, 0.80)',
      aciklama: '150 dizi izlendi · Emmy galası, neon gözlük ve spot ışığı.',
      svg:
        '<circle cx="12" cy="8.2" r="3.5" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="9.1" y="7.1" width="2.4" height="1.6" rx="0.5" fill="#140721" stroke="#f5d0fe" stroke-width="0.8"/>' +
        '<rect x="12.5" y="7.1" width="2.4" height="1.6" rx="0.5" fill="#140721" stroke="#f5d0fe" stroke-width="0.8"/>' +
        '<path d="M5 20.8c0-3.6 3.1-6 7-6s7 2.4 7 6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M10.1 15.1l1.9 1.1 1.9-1.1v2.2l-1.9-1.1-1.9 1.1z" fill="#f5d0fe"/>' +
        '<path d="M19.2 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="#22d3ee"/>' +
        '<path d="M4.6 5.2l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z" fill="#fde047"/>'
    },
    {
      id: 'efsane',
      ad: 'Televizyon Efsanesi',
      esik: 250,
      renk: '#f5c84c',
      isik: 'rgba(245, 200, 76, 0.92)',
      aciklama: '250 dizi izlendi · Altın ekran başlığı, çift yayın anteni ve sonsuz sinyal halesi!',
      svg:
        '<path d="M9.5 6.2L6.6 2.8M14.5 6.2L17.4 2.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
        '<circle cx="6.2" cy="2.5" r="1" fill="#ff3b6b"/>' +
        '<circle cx="17.8" cy="2.5" r="1" fill="#38bdf8"/>' +
        '<path d="M9.6 3.7a3.6 3.6 0 0 1 4.8 0" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M3.7 8.2a3.8 3.8 0 0 0 0 4.4M20.3 8.2a3.8 3.8 0 0 1 0 4.4" stroke="#ff4fa3" stroke-width="1.35" stroke-linecap="round"/>' +
        '<rect x="5.8" y="6.2" width="12.4" height="8.4" rx="2.3" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="7.4" y="7.6" width="9.2" height="5.6" rx="1.1" fill="#17091e" stroke="#fde68a" stroke-width="0.7"/>' +
        '<path d="M12 8.2l.65 1.55 1.55.65-1.55.65L12 12.6l-.65-1.55-1.55-.65 1.55-.65z" fill="#fffbeb"/>' +
        '<circle cx="8.9" cy="10.4" r="0.55" fill="#38bdf8"/>' +
        '<circle cx="15.1" cy="10.4" r="0.55" fill="#ff3b6b"/>' +
        '<path d="M5 21.2c.3-3.4 3.1-5.4 7-5.4s6.7 2 7 5.4" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M9.4 16.2L12 18.7l2.6-2.5" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="19.6" r="0.85" fill="#ff3b6b"/>'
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

  function coz(kullaniciVeyaId, sayi) {
    if (kullaniciVeyaId && typeof kullaniciVeyaId === 'object') {
      var k = kullaniciVeyaId;
      var n = Number(k.izlenenSayi) || 0;
      var secim = k.avatar || 'otomatik';
      if (secim === 'otomatik' || !HARITA[secim]) return enYuksekAcik(n);
      if (n >= HARITA[secim].esik || k.yonetici) return HARITA[secim];
      return enYuksekAcik(n);
    }
    if (kullaniciVeyaId === 'otomatik' || !kullaniciVeyaId) return enYuksekAcik(sayi);
    return HARITA[kullaniciVeyaId] || enYuksekAcik(sayi);
  }

  function svgHtml(kullaniciVeyaId, boyut, sayi) {
    var av = coz(kullaniciVeyaId, sayi);
    var b = boyut || 18;
    var parlama = av.id === 'temel' ? '' : 'filter:drop-shadow(0 0 4px ' + av.isik + ');';
    return '<span class="cm-avatar cm-avatar-' + av.id + '" title="' + av.ad + '" style="display:inline-flex;align-items:center;justify-content:center;color:' + av.renk + ';' + parlama + 'vertical-align:middle;line-height:0">' +
      '<svg viewBox="0 0 24 24" width="' + b + '" height="' + b + '" fill="none" aria-hidden="true">' + av.svg + '</svg>' +
      '</span>';
  }

  kok.CMAvatar = kok.Avatar = {
    SEVIYELER: SEVIYELER,
    HARITA: HARITA,
    enYuksekAcik: enYuksekAcik,
    sonrakiSeviye: sonrakiSeviye,
    coz: coz,
    svgHtml: svgHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);

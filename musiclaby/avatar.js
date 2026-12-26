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
      aciklama: '5 albüm dinlendi · Stüdyo kulaklıkları takıldı.',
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
      aciklama: '15 albüm dinlendi · Gece yarısı albüm seansları ve yüzen notalar.',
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
      aciklama: '35 albüm dinlendi · Plak arşivi ve analog ses tutkusu.',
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
      aciklama: '75 albüm dinlendi · Stüdyo mikseri ve mastering kulağı.',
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
      aciklama: '150 albüm dinlendi · Konser ışıkları ve sahne mikrofonu.',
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
      aciklama: '250 albüm dinlendi · Altın plak halesi ve sonsuz melodi tacı!',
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
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.95)',
      aciklama: '350 albüm dinlendi · Kristal frekans tacı ve neon ses halesi!',
      svg:
        '<circle cx="12" cy="10" r="8" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 2"/>' +
        '<path d="M6.4 6.2L8.4 2l3.6 2.4L15.6 2l2 4.2" fill="#bae6fd" fill-opacity="0.38" stroke="#38bdf8" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.6" r="3.5" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M4.6 21c.4-3.7 3.3-5.8 7.4-5.8s7 2.1 7.4 5.8" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6"/>'
    },
    {
      id: 'kral',
      ad: 'Ritim Hükümdarı',
      esik: 500,
      renk: '#fb7185',
      isik: 'rgba(251, 113, 133, 0.96)',
      aciklama: '500 albüm dinlendi · Yakut armoni tacı ve yüksek volüm aurası!',
      svg:
        '<path d="M3.5 11.5C2.5 8 4 4.5 7 3M20.5 11.5C21.5 8 20 4.5 17 3" stroke="#fda4af" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M7.5 6.4L9.2 2.4l2.8 2.2 2.8-2.2 1.7 4" fill="#fb7185" fill-opacity="0.45" stroke="#fecdd3" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.8" r="3.4" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.5"/>' +
        '<path d="M4.2 21.2l2.2-5.4 3.1-1.1L12 17l2.5-2.3 3.1 1.1 2.2 5.4" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
    },
    {
      id: 'kozmik',
      ad: 'Kozmik Müzisyen',
      esik: 750,
      renk: '#c084fc',
      isik: 'rgba(192, 132, 252, 0.98)',
      aciklama: '750 albüm dinlendi · Galaktik plak yörüngesi ve yıldız notası!',
      svg:
        '<ellipse cx="12" cy="10.2" rx="9" ry="4.5" transform="rotate(-18 12 10.2)" stroke="#e9d5ff" stroke-width="1" stroke-dasharray="2.5 1.8"/>' +
        '<circle cx="12" cy="9.5" r="3.5" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M12 6.8l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff"/>' +
        '<path d="M4.5 21.2c.4-3.8 3.4-6 7.5-6s7.1 2.2 7.5 6" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.6"/>'
    },
    {
      id: 'olumsuz',
      ad: 'Ölümsüz Maestro',
      esik: 1000,
      renk: '#fde047',
      isik: 'rgba(253, 224, 71, 1)',
      aciklama: '1000 albüm dinlendi · Zirve! Kanatlı altın taç ve sonsuz senfoni ışığı!',
      svg:
        '<path d="M2.5 11.5c1.2-3.5 3.4-5.5 5.6-6.2M21.5 11.5c-1.2-3.5-3.4-5.5-5.6-6.2" stroke="#fef08a" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M7 6.2L9 1.8l3 2.4 3-2.4 2 4.4" fill="#fde047" fill-opacity="0.55" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="9.8" r="3.4" fill="currentColor" fill-opacity="0.4" stroke="#ffffff" stroke-width="1.4"/>' +
        '<path d="M4 21.4l2.4-5.6 3.2-1.2L12 17.2l2.4-2.6 3.2 1.2 2.4 5.6" fill="currentColor" fill-opacity="0.42" stroke="#fef08a" stroke-width="1.6" stroke-linejoin="round"/>'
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
      var adet = Number(k.izlenenSayi) || 0;
      if (k.avatar && k.avatar !== 'otomatik' && HARITA[k.avatar] && (k.yonetici || adet >= HARITA[k.avatar].esik)) {
        return HARITA[k.avatar];
      }
      return enYuksekAcik(adet);
    }
    if (kullaniciVeyaId && HARITA[kullaniciVeyaId]) return HARITA[kullaniciVeyaId];
    return enYuksekAcik(sayi || 0);
  }

  function svgEleman(kullaniciVeyaId, boyut, sayi) {
    var sv = coz(kullaniciVeyaId, sayi);
    var span = document.createElement('span');
    span.className = 'cm-avatar cm-avatar-' + sv.id;
    span.setAttribute('title', sv.ad);
    span.style.setProperty('--av-renk', sv.renk);
    span.style.setProperty('--av-isik', sv.isik);
    var b = boyut || 22;
    span.innerHTML = '<svg viewBox="0 0 24 24" width="' + b + '" height="' + b + '" fill="none" aria-hidden="true">' + sv.svg + '</svg>';
    return span;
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
    svg: svgEleman,
    svgHtml: svgHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);

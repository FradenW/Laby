// worldlaby/avatar.js — WorldLaby LABY-stili evrimlesen SVG gezgin avatarlari
'use strict';
(function (kok) {
  var SEVIYELER = [
    {
      id: 'kasif-0',
      ad: 'Yeni Gezgin',
      adKadin: 'Yeni Gezgin',
      esik: 0,
      renk: '#94a3b8',
      isik: 'rgba(148, 163, 184, 0.35)',
      aciklama: 'Dünya yolculuğunun ilk adımı.',
      svg:
        '<circle cx="12" cy="8.2" r="3.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8"/>' +
        '<path d="M5 20.5c0-3.6 3.1-6.1 7-6.1s7 2.5 7 6.1" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-3',
      ad: 'Sırt Çantalı',
      adKadin: 'Sırt Çantalı Gezgin',
      esik: 3,
      renk: '#22d3ee',
      isik: 'rgba(34, 211, 238, 0.62)',
      aciklama: '3 konum gezildi · Çanta hazır, yollar seni bekliyor.',
      svg:
        '<rect x="15.2" y="12.5" width="4.2" height="6.2" rx="1.5" fill="#fde047" fill-opacity="0.25" stroke="#fde047" stroke-width="1.3"/>' +
        '<circle cx="11" cy="8.2" r="3.4" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7"/>' +
        '<path d="M4.5 20.6c0-3.4 2.9-5.8 6.5-5.8s6.5 2.4 6.5 5.8" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-10',
      ad: 'Pusula Yolcusu',
      adKadin: 'Pusula Yolcusu',
      esik: 10,
      renk: '#38bdf8',
      isik: 'rgba(56, 189, 248, 0.68)',
      aciklama: '10 konum gezildi · Yönünü daima yıldızlardan bulur.',
      svg:
        '<circle cx="10.5" cy="8.4" r="3.3" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M4.2 20.6c0-3.3 2.8-5.6 6.3-5.6 2.3 0 4.3 1 5.4 2.6" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="17.8" cy="14.5" r="3.8" fill="#061420" stroke="#fde047" stroke-width="1.4"/>' +
        '<path d="M17.8 11.8l1.1 2.7-1.1 2.7-1.1-2.7z" fill="#fde047"/>'
    },
    {
      id: 'kasif-20',
      ad: 'Şehir Kaşifi',
      adKadin: 'Şehir Kaşifi',
      esik: 20,
      renk: '#10d97c',
      isik: 'rgba(16, 217, 124, 0.68)',
      aciklama: '20 konum gezildi · Sokakların ve meydanların fotoğrafçısı.',
      svg:
        '<circle cx="12" cy="8" r="3.3" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M5 20.5c0-3.3 3.1-5.6 7-5.6s7 2.3 7 5.6" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6"/>' +
        '<rect x="8.5" y="15.2" width="7" height="4.4" rx="1.2" fill="#061a14" stroke="#6ee7b7" stroke-width="1.3"/>' +
        '<circle cx="12" cy="17.4" r="1.3" fill="#fde047"/>'
    },
    {
      id: 'kasif-35',
      ad: 'Denizci Kaptan',
      adKadin: 'Denizci Kaptan',
      esik: 35,
      renk: '#60a5fa',
      isik: 'rgba(96, 165, 250, 0.72)',
      aciklama: '35 konum gezildi · Okyanus ötesi rotaların ustası.',
      svg:
        '<path d="M7.5 6.8L12 4.5l4.5 2.3v1.4h-9z" fill="#fde047" fill-opacity="0.35" stroke="#fde047" stroke-width="1.3"/>' +
        '<circle cx="12" cy="10.2" r="3.1" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M5.2 20.4c0-3.1 3-5.2 6.8-5.2s6.8 2.1 6.8 5.2" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M3.5 21.5c1.5-.8 3-.8 4.5 0s3 .8 4.5 0 3-.8 4.5 0 3 .8 3.5 0" stroke="#67e8f9" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-50',
      ad: 'Dağlar Fatihi',
      adKadin: 'Zirve Kaşifi',
      esik: 50,
      renk: '#a78bfa',
      isik: 'rgba(167, 139, 250, 0.74)',
      aciklama: '50 konum gezildi · Alplerden Himalayalara zirve yürüyüşçüsü.',
      svg:
        '<path d="M2.5 19.5L8.2 9.5l3.8 5.5 3.6-6.5 5.9 11z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M15.6 8.5V4.2l3.4 1.3-3.4 1.3" fill="#fde047" stroke="#fde047" stroke-width="1.2"/>'
    },
    {
      id: 'kasif-75',
      ad: 'Kıta Seyyahı',
      adKadin: 'Kıta Seyyahı',
      esik: 75,
      renk: '#fb923c',
      isik: 'rgba(251, 146, 60, 0.76)',
      aciklama: '75 konum gezildi · Kıtalar arasında sınır tanımayan gezgin.',
      svg:
        '<circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.5"/>' +
        '<ellipse cx="12" cy="12" rx="3.8" ry="8.2" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
        '<path d="M4.2 12h15.6" stroke="currentColor" stroke-width="1.2"/>' +
        '<path d="M16.8 5.8l2.6-.9-.9 2.6-2.4.7z" fill="#fde047"/>'
    },
    {
      id: 'kasif-100',
      ad: 'Dünya Vatandaşı',
      adKadin: 'Dünya Vatandaşı',
      esik: 100,
      renk: '#06b6d4',
      isik: 'rgba(6, 182, 212, 0.8)',
      aciklama: '100 konum gezildi · Her kıtada bir anısı var.',
      svg:
        '<circle cx="12" cy="12" r="9.2" fill="none" stroke="#67e8f9" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
        '<circle cx="12" cy="8.8" r="3.2" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.7"/>' +
        '<path d="M5.6 19.6c0-3 2.9-5 6.4-5s6.4 2 6.4 5" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '<circle cx="12" cy="3.5" r="1.4" fill="#fde047"/>'
    },
    {
      id: 'kasif-150',
      ad: 'Marco Polo',
      adKadin: 'İpek Yolu Kraliçesi',
      esik: 150,
      renk: '#fbbf24',
      isik: 'rgba(251, 191, 36, 0.84)',
      aciklama: '150 konum gezildi · Kadim ticaret yollarının efsane anlatıcısı.',
      svg:
        '<path d="M6.5 7.5L9 4.5l3 2.2 3-2.2 2.5 3" fill="none" stroke="#fde047" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="11" r="3.4" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7"/>' +
        '<path d="M5 20.6c0-3.2 3.1-5.4 7-5.4s7 2.2 7 5.4" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-250',
      ad: 'Evliya Çelebi',
      adKadin: 'Seyahatname Ustası',
      esik: 250,
      renk: '#f472b6',
      isik: 'rgba(244, 114, 182, 0.86)',
      aciklama: '250 konum gezildi · Seyahatnamesi kitaplara sığmayan efsane.',
      svg:
        '<circle cx="12" cy="12" r="9.8" fill="none" stroke="#fde047" stroke-width="1.4"/>' +
        '<path d="M12 2.8l1.6 4.4 4.4 1.6-4.4 1.6L12 14.8l-1.6-4.4L6 8.8l4.4-1.6z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.4"/>' +
        '<path d="M6.5 20.2c1.4-2.2 3.4-3.3 5.5-3.3s4.1 1.1 5.5 3.3" fill="none" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>'
    },
    {
      id: 'kasif-400',
      ad: 'Efsanevi Dünya Kaşifi',
      adKadin: 'Efsanevi Dünya Kraliçesi',
      esik: 400,
      renk: '#fb7185',
      isik: 'rgba(251, 113, 133, 0.92)',
      aciklama: '400+ konum gezildi · WorldLaby\'nin en üst efsane rütbesi!',
      svg:
        '<circle cx="12" cy="12" r="10.2" fill="none" stroke="#fde047" stroke-width="1.6"/>' +
        '<circle cx="12" cy="12" r="7.4" fill="currentColor" fill-opacity="0.2" stroke="#67e8f9" stroke-width="1.3"/>' +
        '<path d="M12 4.6l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2-5.2-1.8 5.2-1.8z" fill="#fde047"/>' +
        '<circle cx="12" cy="11.6" r="1.8" fill="#06121c"/>'
    }
  ];

  function bul(id) {
    return SEVIYELER.find(function (s) { return s.id === id; }) || SEVIYELER[0];
  }

  function adAl(seviye, cinsiyet) {
    if (cinsiyet === 'kadin' && seviye.adKadin) return seviye.adKadin;
    return seviye.ad;
  }

  function svgHtml(id, boyut) {
    var s = bul(id);
    var b = boyut || 36;
    return (
      '<span class="wl-av-rozet" style="width:' + b + 'px;height:' + b + 'px;' +
      'color:' + s.renk + ';border-color:' + s.renk + ';box-shadow:0 0 14px ' + s.isik + ';">' +
      '<svg viewBox="0 0 24 24" width="' + Math.round(b * 0.68) + '" height="' + Math.round(b * 0.68) + '" aria-hidden="true">' +
      s.svg + '</svg></span>'
    );
  }

  kok.WLAvatar = {
    SEVIYELER: SEVIYELER,
    bul: bul,
    adAl: adAl,
    svgHtml: svgHtml
  };
})(window);

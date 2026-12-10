// rozet.js — Herkese acik Pro rozeti: TEK ikon tanimi, her yerde ayni cizim.
//
// NEDEN AYRI DOSYA (12 Ekim 2026): rozet ikonlari once UC AYRI YERDE
// tanimliydi (pro.js, kullanici.js) ve birbirinden sapmaya baslamisti.
// Artik TEK KAYNAK burasi; header seridi, yorum kartlari, liste kartlari,
// profil basligi hepsi bunu kullanir.
//
// KULLANIM:
//   Rozet.svg('yildiz')            -> <span class="cm-rozet">…svg…</span>
//   Rozet.adi(Rozet.svg('tac'), 'Fraden') -> ad + rozet sarmalayici
//   Rozet.RENKLER['tac']           -> ['#e8c660', 'rgba(...)']
'use strict';
(function (kok) {
  var YOLLAR = {
    tac:     'M3 8l4 3.5L12 5l5 6.5L21 8l-1.5 10h-15zM4 21h16',
    elmas:   'M12 3l7 6-7 12L5 9zM5 9h14M12 3l-3 6 3 12 3-12-3-6',
    yildiz:  'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    oyun:  'M3 7h18v11H3zM3 10h18M7 7v3M12 7v3M17 7v3M9 14l4 2-4 2z',
    spot:    'M12 3l4 6H8zM9 9h6l2 11H7zM10 14h4',
    film:    'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 4v16M8 8H4M8 16H4M16 8h4M16 16h4',
    parilti: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z'
  };

  // Her rozetin KENDI RENGI: [yazi, parlama]. pro.js'teki onizleme ve
  // kullanici.js'teki header parlamasiyla AYNI degerler.
  var RENKLER = {
    tac:     ['#e8c660', 'rgba(232, 198, 96, 0.85)'],
    elmas:   ['#7dfcc0', 'rgba(125, 252, 192, 0.85)'],
    yildiz:  ['#ffe45e', 'rgba(255, 228, 94, 0.85)'],
    oyun:  ['#ff9e6b', 'rgba(255, 158, 107, 0.85)'],
    spot:    ['#c9d1ff', 'rgba(201, 209, 255, 0.85)'],
    film:    ['#b46bff', 'rgba(180, 107, 255, 0.85)'],
    parilti: ['#ff7ad9', 'rgba(255, 122, 217, 0.85)']
  };

  var NS = 'http://www.w3.org/2000/svg';

  function svg(rozetId, boyut) {
    var yol = YOLLAR[rozetId];
    if (!yol) return null;
    var span = document.createElement('span');
    span.className = 'cm-rozet';
    span.setAttribute('title', 'GameLaby Pro');
    // Kendi rengini tasir (yazi + golge icin CSS degiskenleri).
    var renk = RENKLER[rozetId];
    if (renk) {
      span.style.setProperty('--rz-renk', renk[0]);
      span.style.setProperty('--rz-isik', renk[1]);
    }
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', boyut || 14);
    s.setAttribute('height', boyut || 14);
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', yol);
    s.appendChild(p);
    span.appendChild(s);
    return span;
  }

  kok.Rozet = { svg: svg, YOLLAR: YOLLAR, RENKLER: RENKLER };
})(typeof window !== 'undefined' ? window : globalThis);

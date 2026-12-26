// rastgele-sec.js — Tum veri havuzu sayfalarina baglama uygun "Rastgele Sec" butonu ekler
(function () {
  'use strict';
  if (window.__labyRastgeleKuruldu) return;
  window.__labyRastgeleKuruldu = true;

  var yol = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (['hesap.html', 'pro.html', 'quiz.html', 'gizlilik.html', 'kosullar.html', 'offline.html'].indexOf(yol) >= 0) return;
  if (yol.indexOf('-detay.html') >= 0) return;

  function havuzTopla() {
    // 1. Liste / grid kartlari sayfada varsa (yonetmenler, oyuncular, turler, listeler, gruplar, sarkicilar, platform)
    var seciciler = [
      '.izgara a.kart[href]',
      '.yonetmen-izgara a[href]',
      '.oyuncu-izgara a[href]',
      '.kartlar a[href]',
      '.tur-izgara a[href]',
      '.movie-grid a.movie-card[href]',
      '#izgara a[href]',
      '#liste-izgara a[href]',
      'main a.kart[href]'
    ];
    for (var i = 0; i < seciciler.length; i++) {
      var els = document.querySelectorAll(seciciler[i]);
      if (els && els.length >= 2) {
        var urls = [];
        els.forEach(function (a) {
          var h = a.getAttribute('href');
          if (h && h !== '#' && urls.indexOf(h) < 0) urls.push(h);
        });
        if (urls.length >= 2) return { tip: 'link', liste: urls };
      }
    }
    // 2. Global veri havuzlari (index, tumdehlizler, tumdiziler, tumalbumler)
    if (typeof FILM_KUTUPHANESI !== 'undefined' && Array.isArray(FILM_KUTUPHANESI) && FILM_KUTUPHANESI.length) {
      var detaySayfa = location.hostname.indexOf('tvlaby') >= 0 || location.pathname.indexOf('tvlaby') >= 0
        ? 'dizi-detay.html'
        : (location.hostname.indexOf('gamelaby') >= 0 || location.pathname.indexOf('gamelaby') >= 0 ? 'oyun-detay.html' : 'film-detay.html');
      return { tip: 'film', liste: FILM_KUTUPHANESI, detay: detaySayfa };
    }
    if (typeof VITRIN_FILMLERI !== 'undefined' && Array.isArray(VITRIN_FILMLERI) && VITRIN_FILMLERI.length) {
      var d2 = location.pathname.indexOf('tvlaby') >= 0 ? 'dizi-detay.html' : (location.pathname.indexOf('gamelaby') >= 0 ? 'oyun-detay.html' : 'film-detay.html');
      return { tip: 'film', liste: VITRIN_FILMLERI, detay: d2 };
    }
    return null;
  }

  function etiketBelirle() {
    if (yol.indexOf('yonetmen') >= 0) return '🎲 Rastgele Yönetmen Seç';
    if (yol.indexOf('oyuncu') >= 0) return '🎲 Rastgele Oyuncu Seç';
    if (yol.indexOf('grup') >= 0) return '🎲 Rastgele Grup Seç';
    if (yol.indexOf('sarkici') >= 0 || yol.indexOf('muzisyen') >= 0) return '🎲 Rastgele Müzisyen Seç';
    if (yol.indexOf('tur') >= 0) return '🎲 Rastgele Tür Seç';
    if (yol.indexOf('platform') >= 0) return '🎲 Rastgele Seç';
    if (yol.indexOf('liste') >= 0) return '🎲 Rastgele Liste Seç';
    if (location.pathname.indexOf('musiclaby') >= 0 || location.hostname.indexOf('musiclaby') >= 0) return '🎲 Rastgele Albüm Seç';
    if (location.pathname.indexOf('tvlaby') >= 0 || location.hostname.indexOf('tvlaby') >= 0) return '🎲 Rastgele Dizi Seç';
    if (location.pathname.indexOf('gamelaby') >= 0 || location.hostname.indexOf('gamelaby') >= 0) return '🎲 Rastgele Oyun Seç';
    return '🎲 Rastgele Film Seç';
  }

  function rastgeleGit() {
    var h = havuzTopla();
    if (h && h.tip === 'link') {
      var sec = h.liste[Math.floor(Math.random() * h.liste.length)];
      location.href = sec;
      return;
    }
    if (h && h.tip === 'film') {
      var f = h.liste[Math.floor(Math.random() * h.liste.length)];
      if (f && f.id) { location.href = h.detay + '?id=' + encodeURIComponent(f.id); return; }
    }
    // MusicLaby fallback via API
    if (location.pathname.indexOf('musiclaby') >= 0 || location.hostname.indexOf('musiclaby') >= 0) {
      fetch('/api/muzik/liste-ara?limit=24&q=').then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
        var albs = (v && v.albumler) || [];
        if (albs.length) location.href = albs[Math.floor(Math.random() * albs.length)].url;
      }).catch(function () {});
    }
  }

  function kur() {
    if (document.getElementById('laby-rastgele-btn')) return;
    var hedef = document.querySelector('h1') || document.querySelector('.filtre-cubugu') || document.querySelector('main');
    if (!hedef) return;
    var btn = document.createElement('button');
    btn.id = 'laby-rastgele-btn';
    btn.type = 'button';
    btn.textContent = etiketBelirle();
    btn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:8px 0 12px;padding:8px 14px;border-radius:999px;border:1px solid rgba(var(--aksan-rgb,217,164,65),0.45);background:rgba(var(--aksan-rgb,217,164,65),0.14);color:var(--aksan,#d9a441);font-weight:800;font-size:0.82rem;cursor:pointer;font-family:inherit;transition:transform .15s,background .15s;';
    btn.addEventListener('mouseenter', function () { btn.style.transform = 'translateY(-1px)'; });
    btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
    btn.addEventListener('click', rastgeleGit);
    hedef.insertAdjacentElement('afterend', btn);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();

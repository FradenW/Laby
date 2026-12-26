// rastgele-sec.js — Kararli, ayni boyutta, en ust solda tek kart gosteren "Rastgele Sec"
(function () {
  'use strict';
  if (window.__labyRastgeleKuruldu) return;
  window.__labyRastgeleKuruldu = true;

  var yol = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (['', 'index.html', 'hesap.html', 'pro.html', 'quiz.html', 'gizlilik.html', 'kosullar.html', 'offline.html'].indexOf(yol) >= 0) return;
  if (yol.indexOf('-detay.html') >= 0) return;

  var BILINEN_KAPLAR = [
    '.directors-grid', '#directorsGrid', '#actorsGrid', '.actors-grid',
    '.izgara', '.movie-grid', '#izgara', '#liste-izgara',
    '.yonetmen-izgara', '.oyuncu-izgara', '.kart-izgara', '.yil-izgara', '.tur-izgara', '.kartlar', '#sonuclar'
  ];

  var aktifRastgele = false;
  var gizliKaplar = [];

  function gorunurMu(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var st = getComputedStyle(el);
    return st.display !== 'none' && st.visibility !== 'hidden';
  }

  function ustteMi(a, b) {
    return a !== b && (a.contains(b) || b.contains(a));
  }

  function tumKaplariBul() {
    var kaplar = [];
    function ekle(el) {
      if (!gorunurMu(el) || el.id === 'laby-rastgele-sar' || el.id === 'laby-rastgele-kap') return;
      if (el.closest && (el.closest('header') || el.closest('nav') || el.closest('footer') || el.closest('.sekmeler'))) return;
      if (kaplar.some(function (k) { return k === el || ustteMi(k, el); })) return;
      kaplar.push(el);
    }

    for (var i = 0; i < BILINEN_KAPLAR.length; i++) {
      document.querySelectorAll(BILINEN_KAPLAR[i]).forEach(function (k) {
        if (k.children && k.children.length >= 2) ekle(k);
      });
    }
    if (!kaplar.length) {
      var adaylar = document.querySelectorAll('main div, main section, .kap div, .container div, body > div div');
      for (var j = 0; j < adaylar.length; j++) {
        var el = adaylar[j];
        var cocuklar = Array.prototype.filter.call(el.children || [], function (c) {
          var tag = c.tagName;
          if (tag !== 'A' && tag !== 'DIV' && tag !== 'ARTICLE' && tag !== 'LI') return false;
          return !!(c.querySelector('img, h2, h3, h4, .director-name, .movie-title, .kart-ad') || (tag === 'A' && c.getAttribute('href')));
        });
        if (cocuklar.length >= 2) ekle(el);
      }
    }
    return kaplar;
  }

  function etiketBelirle() {
    var tvMi = location.pathname.indexOf('tvlaby') >= 0 || location.hostname.indexOf('tvlaby') >= 0;
    var aktifSekme = document.querySelector('.yaratici-sekme.aktif, .sekme.aktif, [role="tab"][aria-selected="true"]');
    var sekmeId = aktifSekme ? (aktifSekme.id + ' ' + aktifSekme.textContent).toLowerCase() : '';
    if (sekmeId.indexOf('stüdyo') >= 0 || sekmeId.indexOf('studyo') >= 0) return '🎲 Rastgele Stüdyo Seç';
    if (sekmeId.indexOf('yayıncı') >= 0 || sekmeId.indexOf('yayinci') >= 0) return '🎲 Rastgele Yayıncı Seç';
    if (sekmeId.indexOf('geliştirici') >= 0 || sekmeId.indexOf('gelistirici') >= 0) return '🎲 Rastgele Geliştirici Seç';
    if (sekmeId.indexOf('yönetmen') >= 0 || sekmeId.indexOf('yonetmen') >= 0) return tvMi ? '🎲 Rastgele Yaratıcı Seç' : '🎲 Rastgele Yönetmen Seç';

    if (yol.indexOf('gelistirici') >= 0) return '🎲 Rastgele Geliştirici Seç';
    if (yol.indexOf('yayinci') >= 0) return '🎲 Rastgele Yayıncı Seç';
    if (yol.indexOf('yonetmen') >= 0) return tvMi ? '🎲 Rastgele Yaratıcı Seç' : '🎲 Rastgele Yönetmen Seç';
    if (yol.indexOf('oyuncu') >= 0) return '🎲 Rastgele Oyuncu Seç';
    if (yol.indexOf('grup') >= 0) return '🎲 Rastgele Grup Seç';
    if (yol.indexOf('sarkici') >= 0 || yol.indexOf('muzisyen') >= 0) return '🎲 Rastgele Müzisyen Seç';
    if (yol.indexOf('tur') >= 0 || yol.indexOf('kategori') >= 0) return '🎲 Rastgele Tür Seç';
    if (yol.indexOf('platform') >= 0) return '🎲 Rastgele Platform Seç';
    if (yol.indexOf('liste') >= 0) return '🎲 Rastgele Liste Seç';
    if (yol.indexOf('tumoyun') >= 0) return '🎲 Rastgele Oyun Seç';
    if (yol.indexOf('tumdizi') >= 0) return '🎲 Rastgele Dizi Seç';
    if (yol.indexOf('tumalbum') >= 0) return '🎲 Rastgele Albüm Seç';
    if (yol.indexOf('tumdehliz') >= 0) return '🎲 Rastgele Film Seç';
    return '🎲 Rastgele Seç';
  }

  function tumunuGoster(temizleBtn) {
    aktifRastgele = false;
    gizliKaplar = [];
    var rKap = document.getElementById('laby-rastgele-kap');
    if (rKap) rKap.remove();
    document.querySelectorAll('[data-laby-rastgele-gizli="1"]').forEach(function (el) {
      el.style.display = '';
      el.removeAttribute('data-laby-rastgele-gizli');
    });
    if (temizleBtn) temizleBtn.style.display = 'none';
  }

  function gizliTut(el) {
    if (!el || el.id === 'laby-rastgele-sar' || el.id === 'laby-rastgele-kap') return;
    if (el.contains && (el.contains(document.getElementById('laby-rastgele-sar')) || el.contains(document.getElementById('laby-rastgele-kap')))) return;
    if (el.style.display !== 'none') {
      el.style.display = 'none';
      el.setAttribute('data-laby-rastgele-gizli', '1');
    }
  }

  function kur() {
    if (document.getElementById('laby-rastgele-btn')) return;
    var hedef = document.querySelector('h1') || document.querySelector('.filtre-cubugu') || document.querySelector('main');
    if (!hedef) return;

    var sar = document.createElement('div');
    sar.id = 'laby-rastgele-sar';
    sar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 14px;';

    var btn = document.createElement('button');
    btn.id = 'laby-rastgele-btn';
    btn.type = 'button';
    btn.textContent = etiketBelirle();
    btn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid rgba(var(--aksan-rgb,217,164,65),0.48);background:rgba(var(--aksan-rgb,217,164,65),0.15);color:var(--aksan,#d9a441);font-weight:800;font-size:0.82rem;cursor:pointer;font-family:inherit;';

    var temizleBtn = document.createElement('button');
    temizleBtn.id = 'laby-rastgele-temizle';
    temizleBtn.type = 'button';
    temizleBtn.textContent = '↺ Tümünü Göster';
    temizleBtn.style.cssText = 'display:none;align-items:center;gap:5px;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.06);color:#e6edf3;font-weight:700;font-size:0.8rem;cursor:pointer;font-family:inherit;';

    btn.addEventListener('click', function () {
      tumunuGoster(temizleBtn);
      var kaplar = tumKaplariBul();
      if (!kaplar.length) return;

      var tumKartlar = [];
      kaplar.forEach(function (kap) {
        Array.prototype.forEach.call(kap.children || [], function (c) {
          if (c.tagName === 'A' || c.tagName === 'DIV' || c.tagName === 'ARTICLE' || c.tagName === 'LI') {
            tumKartlar.push({ kap: kap, kart: c });
          }
        });
      });
      if (!tumKartlar.length) return;

      var secim = tumKartlar[Math.floor(Math.random() * tumKartlar.length)];
      var st = getComputedStyle(secim.kap);

      // Orijinal izgara sinifini ve sutun olcusunu birebir kopyalayan sabit ust kap
      var rKap = document.createElement('div');
      rKap.id = 'laby-rastgele-kap';
      rKap.className = secim.kap.className || '';
      rKap.style.display = st.display === 'grid' ? 'grid' : 'grid';
      if (st.gridTemplateColumns && st.gridTemplateColumns !== 'none') {
        rKap.style.gridTemplateColumns = st.gridTemplateColumns;
      }
      if (st.gap) rKap.style.gap = st.gap;
      rKap.style.marginTop = '8px';

      var klon = secim.kart.cloneNode(true);
      klon.style.display = '';
      klon.querySelectorAll('img').forEach(function (im) {
        if (im.dataset && im.dataset.src && !im.getAttribute('src')) im.src = im.dataset.src;
        im.loading = 'eager';
        im.style.opacity = '1';
      });
      var fb = klon.querySelector('.director-fallback');
      if (fb && klon.querySelector('img[src]')) fb.style.display = 'none';
      rKap.appendChild(klon);

      sar.insertAdjacentElement('afterend', rKap);

      // Tum orijinal kaplari, basliklari, sayfalamayi ve footer'i gizle
      aktifRastgele = true;
      gizliKaplar = kaplar.slice();
      kaplar.forEach(gizliTut);
      document.querySelectorAll('h2, h3, .sayfalama, .daha-fazla, #daha-fazla, .harf-filtre-cubugu, .pagination, footer').forEach(function (x) {
        if (x.closest && (x.closest('#laby-rastgele-kap') || x.closest('header') || x.closest('nav'))) return;
        gizliTut(x);
      });

      temizleBtn.style.display = 'inline-flex';
    });

    // Oyuncular sayfasi gibi asenkron yeniden cizim yapan sayfalarda kap tekrar acilirsa gizli tut
    var korumaSayac = 0;
    setInterval(function () {
      if (!aktifRastgele) return;
      korumaSayac++;
      if (korumaSayac > 40) return;
      gizliKaplar.forEach(gizliTut);
    }, 250);

    temizleBtn.addEventListener('click', function () { tumunuGoster(temizleBtn); });

    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.yaratici-sekme, [role="tab"]')) {
        setTimeout(function () {
          tumunuGoster(temizleBtn);
          btn.textContent = etiketBelirle();
        }, 30);
      }
    });

    sar.appendChild(btn);
    sar.appendChild(temizleBtn);
    hedef.insertAdjacentElement('afterend', sar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();

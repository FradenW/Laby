// rastgele-sec.js — Yerinde tek kart gosteren "Rastgele Sec" filtresi (ana sayfa haric)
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
    '.yonetmen-izgara', '.oyuncu-izgara', '.tur-izgara', '.kartlar', '#sonuclar'
  ];

  function gorunurMu(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var st = getComputedStyle(el);
    return st.display !== 'none' && st.visibility !== 'hidden';
  }

  function tumKaplariBul() {
    var kaplar = [];
    for (var i = 0; i < BILINEN_KAPLAR.length; i++) {
      document.querySelectorAll(BILINEN_KAPLAR[i]).forEach(function (k) {
        if (gorunurMu(k) && k.children && k.children.length >= 2 && kaplar.indexOf(k) < 0) {
          kaplar.push(k);
        }
      });
    }
    if (!kaplar.length) {
      var adaylar = document.querySelectorAll('main div, main section, .kap div, .container div, body > div div');
      for (var j = 0; j < adaylar.length; j++) {
        var el = adaylar[j];
        if (!gorunurMu(el) || el.id === 'laby-rastgele-sar') continue;
        if (el.closest && (el.closest('header') || el.closest('nav') || el.closest('footer') || el.closest('.sekmeler'))) continue;
        var cocuklar = Array.prototype.filter.call(el.children || [], function (c) {
          var tag = c.tagName;
          if (tag !== 'A' && tag !== 'DIV' && tag !== 'ARTICLE' && tag !== 'LI') return false;
          return !!(c.querySelector('img, h2, h3, h4, .director-name, .movie-title, .kart-ad') || (tag === 'A' && c.getAttribute('href')));
        });
        if (cocuklar.length >= 2 && kaplar.indexOf(el) < 0) {
          kaplar.push(el);
        }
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
    document.querySelectorAll('[data-laby-rastgele-gizli="1"]').forEach(function (el) {
      el.style.display = '';
      el.removeAttribute('data-laby-rastgele-gizli');
    });
    if (temizleBtn) temizleBtn.style.display = 'none';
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

      // Tum gorunur kaplardaki kartlari tek havuzda topla (turler + yillar + metaforlar karisik!)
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

      // Secilmeyen tum kartlari ve secilenin icinde olmadigi kaplari/bolumleri gizle
      tumKartlar.forEach(function (item) {
        if (item.kart !== secim.kart) {
          item.kart.style.display = 'none';
          item.kart.setAttribute('data-laby-rastgele-gizli', '1');
        }
      });
      kaplar.forEach(function (kap) {
        if (kap !== secim.kap) {
          kap.style.display = 'none';
          kap.setAttribute('data-laby-rastgele-gizli', '1');
          var sec = kap.closest && kap.closest('section');
          if (sec && !sec.contains(secim.kart) && sec.style.display !== 'none') {
            sec.style.display = 'none';
            sec.setAttribute('data-laby-rastgele-gizli', '1');
          }
        }
      });
      // Secilmeyen bolum basliklarini gizle
      document.querySelectorAll('h2, h3').forEach(function (hb) {
        if (hb.closest && hb.closest('header, footer, nav')) return;
        var sec = hb.closest && hb.closest('section');
        if (sec && sec.contains(secim.kart)) return;
        if (!sec && hb.nextElementSibling && hb.nextElementSibling === secim.kap) return;
        if (hb.style.display !== 'none' && !hb.contains(secim.kart)) {
          hb.style.display = 'none';
          hb.setAttribute('data-laby-rastgele-gizli', '1');
        }
      });

      document.querySelectorAll('.sayfalama, .daha-fazla, #daha-fazla, .harf-filtre-cubugu, .pagination, footer').forEach(function (x) {
        if (x && x.style.display !== 'none') {
          x.style.display = 'none';
          x.setAttribute('data-laby-rastgele-gizli', '1');
        }
      });

      temizleBtn.style.display = 'inline-flex';
    });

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

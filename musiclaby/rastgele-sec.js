// rastgele-sec.js — Veri havuzu sayfalarinda (ana sayfa haric) yerinde "Rastgele Sec" filtresi
(function () {
  'use strict';
  if (window.__labyRastgeleKuruldu) return;
  window.__labyRastgeleKuruldu = true;

  var yol = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (['', 'index.html', 'hesap.html', 'pro.html', 'quiz.html', 'gizlilik.html', 'kosullar.html', 'offline.html'].indexOf(yol) >= 0) return;
  if (yol.indexOf('-detay.html') >= 0) return;

  function kartlariBul() {
    var kapSeciciler = [
      '.izgara', '.movie-grid', '#izgara', '#liste-izgara',
      '.yonetmen-izgara', '.oyuncu-izgara', '.tur-izgara', '.kartlar', '#sonuclar'
    ];
    for (var i = 0; i < kapSeciciler.length; i++) {
      var kap = document.querySelector(kapSeciciler[i]);
      if (kap && kap.children && kap.children.length >= 2) {
        return Array.prototype.slice.call(kap.children);
      }
    }
    var tekil = document.querySelectorAll('a.kart, a.movie-card, .sanatci-kart, .tur-kart');
    if (tekil && tekil.length >= 2) return Array.prototype.slice.call(tekil);
    return [];
  }

  function etiketBelirle() {
    var tvMi = location.pathname.indexOf('tvlaby') >= 0 || location.hostname.indexOf('tvlaby') >= 0;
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
      var kartlar = kartlariBul();
      if (!kartlar.length) return;
      var secilen = kartlar[Math.floor(Math.random() * kartlar.length)];
      kartlar.forEach(function (k) {
        if (k !== secilen) {
          k.style.display = 'none';
          k.setAttribute('data-laby-rastgele-gizli', '1');
        }
      });
      temizleBtn.style.display = 'inline-flex';
      try { secilen.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
    });

    temizleBtn.addEventListener('click', function () { tumunuGoster(temizleBtn); });

    sar.appendChild(btn);
    sar.appendChild(temizleBtn);
    hedef.insertAdjacentElement('afterend', sar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();

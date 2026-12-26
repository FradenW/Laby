// rastgele-sec.js — Evrensel yerinde "Rastgele Sec" filtresi (ana sayfa haric)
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

  function kapVeKartlariBul() {
    for (var i = 0; i < BILINEN_KAPLAR.length; i++) {
      var kap = document.querySelector(BILINEN_KAPLAR[i]);
      if (kap && gorunurMu(kap) && kap.children && kap.children.length >= 2) {
        return { kap: kap, kartlar: Array.prototype.slice.call(kap.children) };
      }
    }
    // Otomatik algilama: icinde en az 2 tane kart benzeri cocuk olan ilk gorunur grid/kapsayici
    var adaylar = document.querySelectorAll('main div, main section, .kap div, .container div, body > div div');
    var enIyi = null;
    for (var j = 0; j < adaylar.length; j++) {
      var el = adaylar[j];
      if (!gorunurMu(el) || el.id === 'laby-rastgele-sar' || el.id === 'laby-rastgele-sonuc') continue;
      if (el.closest && (el.closest('header') || el.closest('nav') || el.closest('footer') || el.closest('.sekmeler'))) continue;
      var cocuklar = Array.prototype.filter.call(el.children || [], function (c) {
        var tag = c.tagName;
        if (tag !== 'A' && tag !== 'DIV' && tag !== 'ARTICLE' && tag !== 'LI') return false;
        return !!(c.querySelector('img, h2, h3, h4, .director-name, .movie-title, .kart-ad') || (tag === 'A' && c.getAttribute('href')));
      });
      if (cocuklar.length >= 3 && (!enIyi || cocuklar.length > enIyi.kartlar.length)) {
        enIyi = { kap: el, kartlar: cocuklar };
      }
    }
    return enIyi;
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
    var sonuc = document.getElementById('laby-rastgele-sonuc');
    if (sonuc) sonuc.remove();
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
      var bulunan = kapVeKartlariBul();
      if (!bulunan || !bulunan.kartlar.length) return;
      var secilen = bulunan.kartlar[Math.floor(Math.random() * bulunan.kartlar.length)];

      // Diger tum kartlari ve sayfalama/harf bloklarini gizle; secileni en uste tek basina koy
      bulunan.kap.style.display = 'none';
      bulunan.kap.setAttribute('data-laby-rastgele-gizli', '1');
      document.querySelectorAll('.sayfalama, .daha-fazla, #daha-fazla, .harf-filtre-cubugu, .pagination').forEach(function (x) {
        if (x && x.style.display !== 'none') {
          x.style.display = 'none';
          x.setAttribute('data-laby-rastgele-gizli', '1');
        }
      });

      var sonuc = document.createElement('div');
      sonuc.id = 'laby-rastgele-sonuc';
      sonuc.style.cssText = 'display:grid;grid-template-columns:minmax(180px,240px);gap:12px;margin:10px 0 24px;';
      var klon = secilen.cloneNode(true);
      klon.style.display = '';
      sonuc.appendChild(klon);

      sar.insertAdjacentElement('afterend', sonuc);
      temizleBtn.style.display = 'inline-flex';
      try { sar.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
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

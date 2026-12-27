// rastgele-sec.js — Tum veri havuzundan (0-9..Z tam katalog) en ust solda tek kart gosteren "Rastgele Sec"
(function () {
  'use strict';
  if (window.__labyRastgeleKuruldu) return;
  window.__labyRastgeleKuruldu = true;

  var yol = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (['', 'index.html', 'hesap.html', 'pro.html', 'quiz.html', 'gizlilik.html', 'kosullar.html', 'offline.html'].indexOf(yol) >= 0) return;
  if (yol.indexOf('-detay.html') >= 0) return;

  var BILINEN_KAPLAR = [
    '.directors-grid', '#directorsGrid', '#actorsGrid', '.actors-grid',
    '.sanatci-grid', '.lst-grid', '#tek-lst-grid',
    '.filmler', '.filmler-izgara', '.albümler-izgara',
    '.izgara', '.movie-grid', '#izgara', '#liste-izgara',
    '.yonetmen-izgara', '.oyuncu-izgara', '.kart-izgara', '.yil-izgara', '.tur-izgara', '.ml-tur-izgara', '.kartlar', '#sonuclar'
  ];

  var aktifRastgele = false;
  var gizliKaplar = [];
  var sonSecimAnahtar = '';

  function kacis(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function norm(s) {
    if (typeof window.__labyHarfNorm === 'function') return window.__labyHarfNorm(s);
    return String(s || '')
      .replace(/[İIı]/g, 'i').replace(/[Ğğ]/g, 'g').replace(/[Üü]/g, 'u')
      .replace(/[Şş]/g, 's').replace(/[Öö]/g, 'o').replace(/[Çç]/g, 'c')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function gorunurMu(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    var p = el.parentElement;
    while (p && p !== document.body) {
      if (getComputedStyle(p).display === 'none') return false;
      p = p.parentElement;
    }
    return true;
  }

  function ustteMi(a, b) {
    return a !== b && (a.contains(b) || b.contains(a));
  }

  function siteTuru() {
    var h = (location.hostname + ' ' + location.pathname + ' ' + document.title).toLowerCase();
    if (h.indexOf('tvlaby') >= 0) return 'tv';
    if (h.indexOf('gamelaby') >= 0) return 'game';
    if (h.indexOf('musiclaby') >= 0) return 'music';
    return 'cine';
  }

  function diziOku(ad) {
    try {
      if (ad === 'VITRIN_FILMLERI' && typeof VITRIN_FILMLERI !== 'undefined' && Array.isArray(VITRIN_FILMLERI)) return VITRIN_FILMLERI;
      if (ad === 'FILM_KUTUPHANESI' && typeof FILM_KUTUPHANESI !== 'undefined' && Array.isArray(FILM_KUTUPHANESI)) return FILM_KUTUPHANESI;
      if (ad === 'YONETMEN_KUTUPHANESI' && typeof YONETMEN_KUTUPHANESI !== 'undefined' && Array.isArray(YONETMEN_KUTUPHANESI)) return YONETMEN_KUTUPHANESI;
      if (ad === 'OYUNCU_KUTUPHANESI' && typeof OYUNCU_KUTUPHANESI !== 'undefined' && Array.isArray(OYUNCU_KUTUPHANESI)) return OYUNCU_KUTUPHANESI;
      if (ad === 'STUDYO_KUTUPHANESI' && typeof STUDYO_KUTUPHANESI !== 'undefined' && Array.isArray(STUDYO_KUTUPHANESI)) return STUDYO_KUTUPHANESI;
    } catch (_) {}
    return (Array.isArray(window[ad]) ? window[ad] : null);
  }

  function rastgeleOgeSec(dizi, anahtarFn) {
    if (!dizi || !dizi.length) return null;
    if (dizi.length === 1) return dizi[0];
    var sec = null;
    for (var d = 0; d < 6; d++) {
      sec = dizi[Math.floor(Math.random() * dizi.length)];
      var k = anahtarFn ? String(anahtarFn(sec) || '') : '';
      if (!k || k !== sonSecimAnahtar) {
        sonSecimAnahtar = k;
        return sec;
      }
    }
    return sec;
  }

  function wikiFotoGetir(img, fb, ad) {
    if (!img || !ad) return;
    var diller = ['tr', 'en'];
    var i = 0;
    function dene() {
      if (i >= diller.length) return;
      var dil = diller[i++];
      fetch('https://' + dil + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(ad))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var src = j && j.thumbnail && j.thumbnail.source;
          if (src) {
            img.onload = function () { img.style.opacity = '1'; if (fb) fb.style.display = 'none'; };
            img.src = src;
          } else {
            dene();
          }
        })
        .catch(dene);
    }
    dene();
  }

  function aramaFiltresiAl() {
    var inp = document.querySelector('#movieSearch, #searchBox, #directorSearch, #actorSearch, #album-arama, #grup-arama, #sarkici-arama, input[type="search"]');
    return inp && gorunurMu(inp) ? norm((inp.value || '').trim()) : '';
  }

  // Tam veri havuzundan kart uret (sayfalama / sonsuz kaydirma yuzunden sadece A harfinde takilmamak icin!)
  function tamHavuzdanKartUret() {
    var st = siteTuru();
    var q = aramaFiltresiAl();

    // 1) Tum Filmler / Diziler / Oyunlar / Albumler (10.199 film, 5.229 dizi, 6.396 oyun, 4.559 album)
    if (yol === 'tumdehlizler.html' || yol === 'tumdiziler.html' || yol === 'tumoyunlar.html' || yol === 'tumalbumler.html') {
      var filmler = diziOku('VITRIN_FILMLERI') || diziOku('FILM_KUTUPHANESI');
      if (filmler && filmler.length && window.CMKart && typeof window.CMKart.html === 'function') {
        var havuz = filmler;
        if (q) {
          havuz = filmler.filter(function (f) {
            var m = norm((f.ad || '') + ' ' + (f.ad_tr || '') + ' ' + (f.sanatci || '') + ' ' + (f.yonetmen_adi || ''));
            return m.indexOf(q) >= 0;
          });
        }
        if (!havuz.length) havuz = filmler;
        var sec = rastgeleOgeSec(havuz, function (x) { return x.id || x.ad; });
        if (sec) {
          var gec = document.createElement('div');
          gec.innerHTML = window.CMKart.html(sec);
          var kart = gec.firstElementChild;
          if (kart) {
            return { kart: kart, cmBagla: true, film: sec };
          }
        }
      }
    }

    // 2) Yonetmenler / Yaraticilar / Gelistiriciler (Studyolar sekmesi haric)
    var aktifSekme = document.querySelector('.yaratici-sekme.aktif, .sekme.aktif, [role="tab"][aria-selected="true"]');
    var sekmeTxt = aktifSekme ? (aktifSekme.id + ' ' + aktifSekme.textContent).toLowerCase() : '';
    var studyoSekme = sekmeTxt.indexOf('stüdyo') >= 0 || sekmeTxt.indexOf('studyo') >= 0;

    if ((yol === 'yonetmenler.html' || yol === 'gelistiriciler.html') && !studyoSekme) {
      var yon = diziOku('YONETMEN_KUTUPHANESI');
      if (yon && yon.length) {
        var yHavuz = q ? yon.filter(function (y) { return norm(y.ad).indexOf(q) >= 0; }) : yon;
        if (!yHavuz.length) yHavuz = yon;
        var ySec = rastgeleOgeSec(yHavuz, function (x) { return x.id || x.ad; });
        if (ySec) {
          var eserEt = st === 'tv' ? 'dizi' : (st === 'game' ? 'oyun' : 'film');
          var rolP = st === 'game' ? 'gelistirici' : 'yonetmen';
          var a = document.createElement('a');
          a.href = 'profil.html?isim=' + encodeURIComponent(ySec.ad) + '&rol=' + rolP;
          a.className = 'director-card';
          var adet = Number(ySec.adet) || 0;
          a.innerHTML =
            '<div class="director-img-wrapper">' +
              '<div class="director-fallback" style="display:flex;">' + kacis((ySec.ad || '?').charAt(0)) + '</div>' +
              '<img alt="' + kacis(ySec.ad) + '" class="director-img" style="opacity:0;">' +
            '</div>' +
            '<div class="director-info">' +
              '<h3 class="director-name">' + kacis(ySec.ad) + '</h3>' +
              (adet > 0 ? '<p class="director-sub">' + adet + ' ' + eserEt + '</p>' : '') +
            '</div>';
          var img = a.querySelector('img');
          var fb = a.querySelector('.director-fallback');
          if (ySec.gorsel) {
            img.onload = function () { img.style.opacity = '1'; if (fb) fb.style.display = 'none'; };
            img.onerror = function () { wikiFotoGetir(img, fb, ySec.ad); };
            img.src = ySec.gorsel;
          } else {
            wikiFotoGetir(img, fb, ySec.ad);
          }
          return { kart: a, cmBagla: false };
        }
      }
    }

    // 3) Oyuncular / Yayincilar (tum A-Z havuz)
    if (yol === 'oyuncular.html' || yol === 'yayincilar.html') {
      var oyu = diziOku('OYUNCU_KUTUPHANESI');
      if (oyu && oyu.length) {
        var oHavuz = q ? oyu.filter(function (o) { return norm(o.ad).indexOf(q) >= 0; }) : oyu;
        if (!oHavuz.length) oHavuz = oyu;
        var oSec = rastgeleOgeSec(oHavuz, function (x) { return x.ad; });
        if (oSec) {
          var baseUrl = oSec.url || ('profil.html?isim=' + encodeURIComponent(oSec.ad));
          var rolO = st === 'game' ? 'yayinci' : 'oyuncu';
          var href = baseUrl + (baseUrl.indexOf('?') >= 0 ? '&' : '?') + 'rol=' + rolO;
          var oa = document.createElement('a');
          oa.href = href;
          oa.className = 'actor-card';
          oa.innerHTML =
            '<div class="actor-avatar-wrapper">' +
              '<div class="avatar-fallback" style="display:flex;">' + kacis((oSec.ad || '?').charAt(0)) + '</div>' +
              '<img alt="' + kacis(oSec.ad) + '" class="actor-img" style="opacity:0;">' +
            '</div>' +
            '<div class="actor-details">' +
              '<h3 class="actor-name">' + kacis(oSec.ad) + '</h3>' +
            '</div>';
          var oImg = oa.querySelector('img');
          var oFb = oa.querySelector('.avatar-fallback');
          if (oSec.resim) {
            oImg.onload = function () { oImg.style.opacity = '1'; if (oFb) oFb.style.display = 'none'; };
            oImg.onerror = function () { wikiFotoGetir(oImg, oFb, oSec.ad); };
            oImg.src = oSec.resim;
          } else {
            wikiFotoGetir(oImg, oFb, oSec.ad);
          }
          return { kart: oa, cmBagla: false };
        }
      }
    }

    // 4) MusicLaby Gruplar & Muzisyenler (tum 230 grup ve 1000+ muzisyen + grup uyeleri)
    if ((yol === 'gruplar.html' || yol === 'sarkicilar.html') && window.CMKart && typeof window.CMKart.sanatciHtml === 'function') {
      var san = Array.isArray(window.SANATCI_KUTUPHANESI) ? window.SANATCI_KUTUPHANESI : [];
      var mHavuz = [];
      if (yol === 'gruplar.html') {
        mHavuz = san.filter(function (s) { return s.tip === 'grup'; });
      } else {
        var gor = {};
        san.filter(function (s) { return s.tip === 'sarkici'; }).forEach(function (x) { gor[x.id] = 1; mHavuz.push(x); });
        (window.GRUP_UYELERI_LISTE || []).forEach(function (x) { if (x && x.id && !gor[x.id]) { gor[x.id] = 1; mHavuz.push(x); } });
      }
      if (q) {
        mHavuz = mHavuz.filter(function (x) { return norm((x.ad || '') + ' ' + (x.grupAd || '') + ' ' + (x.tur || '')).indexOf(q) >= 0; });
      }
      if (mHavuz.length) {
        var mSec = rastgeleOgeSec(mHavuz, function (x) { return x.id || x.ad; });
        var mg = document.createElement('div');
        mg.innerHTML = window.CMKart.sanatciHtml(mSec);
        if (mg.firstElementChild) return { kart: mg.firstElementChild, cmBagla: true };
      }
    }

    return null;
  }

  function tumKaplariBul() {
    var kaplar = [];
    var minCocuk = (yol.indexOf('liste') >= 0 || yol.indexOf('kesfet') >= 0) ? 1 : 2;
    function ekle(el) {
      if (!gorunurMu(el) || el.id === 'laby-rastgele-sar' || el.id === 'laby-rastgele-kap') return;
      if (el.closest && (el.closest('header') || el.closest('nav') || el.closest('footer') || el.closest('.sekmeler'))) return;
      if (kaplar.some(function (k) { return k === el || ustteMi(k, el); })) return;
      var gorunurCocuk = Array.prototype.filter.call(el.children || [], function (c) {
        var tag = c.tagName;
        if (tag !== 'A' && tag !== 'DIV' && tag !== 'ARTICLE' && tag !== 'LI') return false;
        if (c.classList && (c.classList.contains('bos') || c.classList.contains('hata'))) return false;
        return gorunurMu(c);
      });
      if (gorunurCocuk.length < minCocuk) return;
      kaplar.push(el);
    }

    for (var i = 0; i < BILINEN_KAPLAR.length; i++) {
      document.querySelectorAll(BILINEN_KAPLAR[i]).forEach(function (k) {
        if (k.children && k.children.length >= minCocuk) ekle(k);
      });
    }
    if (!kaplar.length) {
      var adaylar = document.querySelectorAll('main div, main section, .kap div, .container div, .liste-kap div, .kesfet-kap div, body > div div');
      for (var j = 0; j < adaylar.length; j++) {
        var el = adaylar[j];
        var cocuklar = Array.prototype.filter.call(el.children || [], function (c) {
          var tag = c.tagName;
          if (tag !== 'A' && tag !== 'DIV' && tag !== 'ARTICLE' && tag !== 'LI') return false;
          return !!(c.querySelector('img, h2, h3, h4, .director-name, .movie-title, .kart-ad, .film-ad, .satir-ad') || (tag === 'A' && c.getAttribute('href')));
        });
        if (cocuklar.length >= minCocuk) ekle(el);
      }
    }
    return kaplar;
  }

  function etiketBelirle() {
    var st = siteTuru();
    var tvMi = st === 'tv';
    var aktifSekme = document.querySelector('.yaratici-sekme.aktif, .sekme.aktif, [role="tab"][aria-selected="true"]');
    var sekmeId = aktifSekme ? (aktifSekme.id + ' ' + aktifSekme.textContent).toLowerCase() : '';
    if (sekmeId.indexOf('stüdyo') >= 0 || sekmeId.indexOf('studyo') >= 0) return '🎲 Rastgele Stüdyo Seç';
    if (sekmeId.indexOf('yayıncı') >= 0 || sekmeId.indexOf('yayinci') >= 0) return '🎲 Rastgele Yayıncı Seç';
    if (sekmeId.indexOf('geliştirici') >= 0 || sekmeId.indexOf('gelistirici') >= 0) return '🎲 Rastgele Geliştirici Seç';
    if (sekmeId.indexOf('yönetmen') >= 0 || sekmeId.indexOf('yonetmen') >= 0) return tvMi ? '🎲 Rastgele Yaratıcı Seç' : '🎲 Rastgele Yönetmen Seç';

    if (yol.indexOf('kesfet') >= 0) return '🎲 Rastgele Kullanıcı Listesi Seç';

    var listeDetayMi = (yol === 'liste.html') || (yol === 'listeler.html' && !!new URLSearchParams(location.search).get('id'));
    if (listeDetayMi) {
      if (st === 'tv') return '🎲 Rastgele Dizi Seç';
      if (st === 'game') return '🎲 Rastgele Oyun Seç';
      if (st === 'music') return yol === 'liste.html' ? '🎲 Rastgele İçerik Seç' : '🎲 Rastgele Albüm Seç';
      return '🎲 Rastgele Film Seç';
    }
    if (yol === 'listeler.html') return '🎲 Rastgele Popüler Liste Seç';

    if (yol.indexOf('gelistirici') >= 0) return '🎲 Rastgele Geliştirici Seç';
    if (yol.indexOf('yayinci') >= 0) return '🎲 Rastgele Yayıncı Seç';
    if (yol.indexOf('yonetmen') >= 0) return tvMi ? '🎲 Rastgele Yaratıcı Seç' : '🎲 Rastgele Yönetmen Seç';
    if (yol.indexOf('oyuncu') >= 0) return '🎲 Rastgele Oyuncu Seç';
    if (yol.indexOf('grup') >= 0) return '🎲 Rastgele Grup Seç';
    if (yol.indexOf('sarkici') >= 0 || yol.indexOf('muzisyen') >= 0) return '🎲 Rastgele Müzisyen Seç';
    if (yol.indexOf('tur') >= 0 || yol.indexOf('kategori') >= 0) return '🎲 Rastgele Tür Seç';
    if (yol.indexOf('platform') >= 0) return '🎲 Rastgele Platform Seç';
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

  function gorunurHedefBul() {
    var h1ler = document.querySelectorAll('h1');
    for (var i = 0; i < h1ler.length; i++) {
      if (gorunurMu(h1ler[i])) {
        var h1 = h1ler[i];
        var ust = h1.closest && h1.closest('.lst-ust-bar, .baslik-alani');
        return ust && gorunurMu(ust) ? ust : h1;
      }
    }
    var alt = document.querySelector('.filtre-cubugu');
    if (alt && gorunurMu(alt)) return alt;
    return null;
  }

  function kur() {
    var mevcut = document.getElementById('laby-rastgele-sar');
    if (mevcut && gorunurMu(mevcut)) {
      var b = document.getElementById('laby-rastgele-btn');
      if (b) b.textContent = etiketBelirle();
      return;
    }
    if (mevcut) mevcut.remove();

    var hedef = gorunurHedefBul();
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

      var referansKap = kaplar[0];
      var secilenKart = null;
      var cmBaglaGerek = false;

      // Once sayfalama/sonsuz-kaydirma olan tam katalog havuzundan sec (tum 10.000+ icerik!)
      var tamSec = tamHavuzdanKartUret();
      if (tamSec && tamSec.kart) {
        secilenKart = tamSec.kart;
        cmBaglaGerek = !!tamSec.cmBagla;
      } else {
        // Tum icerigi DOM'da olan sayfalar (turler, listeler, kesfet, liste ici, studyolar)
        var tumKartlar = [];
        kaplar.forEach(function (kap) {
          Array.prototype.forEach.call(kap.children || [], function (c) {
            if (c.tagName === 'A' || c.tagName === 'DIV' || c.tagName === 'ARTICLE' || c.tagName === 'LI') {
              if (c.classList && (c.classList.contains('bos') || c.classList.contains('hata'))) return;
              if (!gorunurMu(c)) return;
              tumKartlar.push({ kap: kap, kart: c });
            }
          });
        });
        if (!tumKartlar.length) return;
        var secim = rastgeleOgeSec(tumKartlar, function (x) { return (x.kart.textContent || '').trim().slice(0, 60); });
        referansKap = secim.kap;
        secilenKart = secim.kart.cloneNode(true);
        secilenKart.style.display = '';
        secilenKart.querySelectorAll('img').forEach(function (im) {
          if (im.dataset && im.dataset.src && !im.getAttribute('src')) im.src = im.dataset.src;
          im.loading = 'eager';
          im.style.opacity = '1';
        });
        var fb = secilenKart.querySelector('.director-fallback, .avatar-fallback');
        if (fb && secilenKart.querySelector('img[src]')) fb.style.display = 'none';
      }

      var st = getComputedStyle(referansKap);
      var rKap = document.createElement('div');
      rKap.id = 'laby-rastgele-kap';
      rKap.className = referansKap.className || '';
      rKap.style.display = st.display === 'flex' ? 'flex' : 'grid';
      if (st.display !== 'flex' && st.gridTemplateColumns && st.gridTemplateColumns !== 'none') {
        rKap.style.gridTemplateColumns = st.gridTemplateColumns;
      }
      if (st.gap) rKap.style.gap = st.gap;
      rKap.style.marginTop = '8px';
      rKap.appendChild(secilenKart);

      sar.insertAdjacentElement('afterend', rKap);

      if (cmBaglaGerek && window.CMKart && typeof window.CMKart.bagla === 'function') {
        try { window.CMKart.bagla(rKap, { tembel: false, ayracsiz: true }); } catch (_) {}
        setTimeout(function () {
          rKap.querySelectorAll('img').forEach(function (im) {
            if (im.dataset && im.dataset.srcset && !im.getAttribute('srcset')) im.srcset = im.dataset.srcset;
            if (!im.getAttribute('src') && im.dataset && im.dataset.src) im.src = im.dataset.src;
            im.loading = 'eager';
            im.style.opacity = '1';
          });
        }, 40);
      }

      aktifRastgele = true;
      gizliKaplar = kaplar.slice();
      kaplar.forEach(gizliTut);
      document.querySelectorAll('h2, h3, .sayfalama, .daha-fazla, #daha-fazla, #dirDahaFazlaBtn, .ml-daha-btn, .harf-filtre-cubugu, .pagination, #durum, .ekle-kutu, footer').forEach(function (x) {
        if (x.closest && (x.closest('#laby-rastgele-kap') || x.closest('header') || x.closest('nav'))) return;
        gizliTut(x);
      });

      temizleBtn.style.display = 'inline-flex';
    });

    temizleBtn.addEventListener('click', function () { tumunuGoster(temizleBtn); });

    sar.appendChild(btn);
    sar.appendChild(temizleBtn);
    hedef.insertAdjacentElement('afterend', sar);
  }

  var gozlemZaman = null;
  function kurZamanla() {
    clearTimeout(gozlemZaman);
    gozlemZaman = setTimeout(kur, 120);
  }

  setInterval(function () {
    if (!aktifRastgele) return;
    gizliKaplar.forEach(gizliTut);
  }, 300);

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.closest && ev.target.closest('.yaratici-sekme, [role="tab"], #laby-liste-ici-filtre button')) {
      setTimeout(function () {
        tumunuGoster(document.getElementById('laby-rastgele-temizle'));
        var b = document.getElementById('laby-rastgele-btn');
        if (b) b.textContent = etiketBelirle();
      }, 30);
    }
  });

  function baslat() {
    kur();
    if (window.MutationObserver && document.body) {
      new MutationObserver(function () {
        if (!document.getElementById('laby-rastgele-sar') || !gorunurMu(document.getElementById('laby-rastgele-sar'))) {
          kurZamanla();
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
  else baslat();
})();

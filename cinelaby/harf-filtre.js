// harf-filtre.js — Arama çubuğunun yanında aşağıya kaydırmalı A-Z harf seçici.
// Kullanıcı örn. "D" harfini seçtiğinde D harfinden son içeriğe (Z) kadar
// alfabetik olarak filtreler ve sıralar. (CineLaby / TVLaby / GameLaby ortak)
(function (kok) {
  'use strict';

  var HARFLER = [
    '0-9', 'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H',
    'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'Q',
    'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'W', 'X', 'Y', 'Z'
  ];

  var SIRA = Object.create(null);
  for (var i = 0; i < HARFLER.length; i++) SIRA[HARFLER[i]] = i;

  var trKars = (typeof Intl !== 'undefined' && Intl.Collator)
    ? new Intl.Collator('tr', { sensitivity: 'base' }).compare
    : function (a, b) { return String(a || '').localeCompare(String(b || ''), 'tr'); };

  function basHarfKod(metin) {
    var s = String(metin || '').trim();
    // Başındaki tırnak, parantez, noktalama işaretlerini atla
    var temiz = s.replace(/^[^0-9A-Za-zÇçĞğİıÖöŞşÜüÀ-ÖØ-öø-ÿ]+/, '');
    if (!temiz) return '';
    var ch = temiz.charAt(0);
    if (ch >= '0' && ch <= '9') return '0-9';
    if (ch === 'i' || ch === 'İ') return 'İ';
    if (ch === 'ı' || ch === 'I') return 'I';
    var up = ch.toLocaleUpperCase('tr-TR');
    if (SIRA[up] !== undefined) return up;
    // Diğer aksanlı Latin karakterleri temel harfe indirge (É->E, Á->A, Ñ->N...)
    if (ch.normalize) {
      var baz = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (baz && SIRA[baz] !== undefined) return baz;
    }
    return '';
  }

  function harfSirasi(metin) {
    var k = basHarfKod(metin);
    return k && SIRA[k] !== undefined ? SIRA[k] : 99;
  }

  function uygula(liste, seciliHarf, adAl) {
    if (!Array.isArray(liste)) return [];
    if (!seciliHarf || SIRA[seciliHarf] === undefined) return liste;
    var minSira = SIRA[seciliHarf];
    var al = typeof adAl === 'function'
      ? adAl
      : function (x) { return (x && (x.name || x.ad)) || ''; };

    var sonuc = [];
    for (var i = 0; i < liste.length; i++) {
      var item = liste[i];
      var ad = al(item);
      if (harfSirasi(ad) >= minSira) sonuc.push(item);
    }
    sonuc.sort(function (a, b) {
      var aa = al(a), bb = al(b);
      var sa = harfSirasi(aa), sb = harfSirasi(bb);
      if (sa !== sb) return sa - sb;
      return trKars(aa, bb);
    });
    return sonuc;
  }

  function stilEkle() {
    if (document.getElementById('cm-harf-filtre-css')) return;
    var st = document.createElement('style');
    st.id = 'cm-harf-filtre-css';
    st.textContent = [
      '.page-search-container.cm-harf-satir,.cm-harf-satir{display:flex !important;align-items:center !important;gap:10px !important;max-width:560px;width:100% !important;box-sizing:border-box !important;}',
      '.page-search-container.cm-harf-satir>input,.cm-harf-satir>input{flex:1 1 0% !important;min-width:0 !important;max-width:none !important;width:0 !important;box-sizing:border-box !important;}',
      '.cm-harf-satir.pl-mod{flex:1 1 240px !important;max-width:none !important;}',
      '.cm-harf-secici{position:relative;flex:0 0 auto;}',
      '.cm-harf-btn{display:inline-flex;align-items:center;gap:7px;padding:10px 14px;min-height:40px;box-sizing:border-box;',
      '  background:#161b22;border:1px solid #30363d;border-radius:20px;color:#d0d7de;',
      '  font-family:inherit;font-size:0.86rem;font-weight:700;cursor:pointer;white-space:nowrap;',
      '  transition:border-color .18s,background .18s,color .18s,box-shadow .18s;}',
      '.cm-harf-satir.pl-mod .cm-harf-btn{border-radius:9px;}',
      '.cm-harf-btn:hover{border-color:var(--aksan);color:#fff;}',
      '.cm-harf-btn.secili{background:rgba(var(--aksan-rgb),0.18);border-color:var(--aksan);color:var(--aksan-2,#fff);',
      '  box-shadow:0 0 0 1px rgba(var(--aksan-rgb),0.25);}',
      '.cm-harf-ok{width:14px;height:14px;opacity:0.75;transition:transform .18s;flex-shrink:0;}',
      '.cm-harf-secici.acik .cm-harf-ok{transform:rotate(180deg);}',
      '.cm-harf-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:154px;max-height:270px;',
      '  overflow-y:auto;overscroll-behavior:contain;z-index:960;',
      '  background:rgba(15,20,28,0.98);border:1px solid rgba(var(--aksan-rgb),0.42);',
      '  border-radius:14px;padding:6px;box-shadow:0 16px 38px rgba(0,0,0,0.68);',
      '  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
      '  scrollbar-width:thin;scrollbar-color:rgba(var(--aksan-rgb),0.55) transparent;}',
      '.cm-harf-menu[hidden]{display:none !important;}',
      '.cm-harf-menu::-webkit-scrollbar{width:6px;}',
      '.cm-harf-menu::-webkit-scrollbar-track{background:transparent;}',
      '.cm-harf-menu::-webkit-scrollbar-thumb{background:rgba(var(--aksan-rgb),0.48);border-radius:99px;}',
      '.cm-harf-oge{display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box;',
      '  padding:8px 11px;border:0;border-radius:9px;background:transparent;color:#d0d7de;',
      '  font-family:inherit;font-size:0.86rem;font-weight:700;cursor:pointer;text-align:left;',
      '  transition:background .14s,color .14s;}',
      '.cm-harf-oge:hover{background:rgba(var(--aksan-rgb),0.16);color:#ffffff;}',
      '.cm-harf-oge.aktif{background:var(--aksan);color:#090d14;}',
      '.cm-harf-ipucu{font-size:0.72rem;font-weight:600;opacity:0.65;}',
      '.cm-harf-oge.aktif .cm-harf-ipucu{opacity:0.85;color:#090d14;}',
      '.cm-harf-ayrac{height:1px;background:rgba(255,255,255,0.08);margin:4px 6px;}',
      '@media (max-width:640px){',
      '  .cm-harf-satir{gap:8px;max-width:100%;}',
      '  .cm-harf-btn{padding:10px 11px;font-size:0.82rem;}',
      '  .cm-harf-menu{max-height:240px;min-width:144px;}',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function bagla(inputEl, onDegis, secenekler) {
    stilEkle();
    var opt = secenekler || {};
    var secili = '';

    var kap = document.createElement('div');
    kap.className = 'cm-harf-secici';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cm-harf-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Harfe göre sırala');

    var yazi = document.createElement('span');
    yazi.className = 'cm-harf-yazi';
    yazi.textContent = 'Harf: A–Z';

    var ok = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ok.setAttribute('viewBox', '0 0 24 24');
    ok.setAttribute('fill', 'none');
    ok.setAttribute('stroke', 'currentColor');
    ok.setAttribute('stroke-width', '2.4');
    ok.setAttribute('stroke-linecap', 'round');
    ok.setAttribute('stroke-linejoin', 'round');
    ok.setAttribute('class', 'cm-harf-ok');
    ok.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M6 9l6 6 6-6');
    ok.appendChild(p);

    btn.appendChild(yazi);
    btn.appendChild(ok);

    var menu = document.createElement('div');
    menu.className = 'cm-harf-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', 'Başlangıç harfi seç');
    menu.hidden = true;

    function ogeOlustur(deger, etiket, ipucu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-harf-oge' + (deger === '' ? ' aktif' : '');
      b.setAttribute('role', 'option');
      b.setAttribute('data-harf', deger);
      b.setAttribute('aria-selected', deger === '' ? 'true' : 'false');
      var sp1 = document.createElement('span');
      sp1.textContent = etiket;
      b.appendChild(sp1);
      if (ipucu) {
        var sp2 = document.createElement('span');
        sp2.className = 'cm-harf-ipucu';
        sp2.textContent = ipucu;
        b.appendChild(sp2);
      }
      b.addEventListener('click', function () {
        sec(deger);
        kapat();
      });
      return b;
    }

    menu.appendChild(ogeOlustur('', 'Tümü', 'Varsayılan'));
    var ayr = document.createElement('div');
    ayr.className = 'cm-harf-ayrac';
    menu.appendChild(ayr);

    for (var i = 0; i < HARFLER.length; i++) {
      var h = HARFLER[i];
      var ipucu = h === 'Z' ? 'Sadece Z' : (h + ' → Z');
      menu.appendChild(ogeOlustur(h, h, ipucu));
    }

    kap.appendChild(btn);
    kap.appendChild(menu);

    // Input'un hemen yanına yerleştir
    if (inputEl && inputEl.parentNode) {
      if (opt.platformModu) {
        var sar = document.createElement('div');
        sar.className = 'cm-harf-satir pl-mod';
        inputEl.parentNode.insertBefore(sar, inputEl);
        sar.appendChild(inputEl);
        sar.appendChild(kap);
      } else {
        inputEl.parentNode.classList.add('cm-harf-satir');
        if (inputEl.nextSibling) inputEl.parentNode.insertBefore(kap, inputEl.nextSibling);
        else inputEl.parentNode.appendChild(kap);
      }
    }

    function ac() {
      menu.hidden = false;
      kap.classList.add('acik');
      btn.setAttribute('aria-expanded', 'true');
      var aktifEl = menu.querySelector('.cm-harf-oge.aktif');
      if (aktifEl && aktifEl.scrollIntoView) {
        try { aktifEl.scrollIntoView({ block: 'nearest' }); } catch (_) {}
      }
    }

    function kapat() {
      menu.hidden = true;
      kap.classList.remove('acik');
      btn.setAttribute('aria-expanded', 'false');
    }

    var kayitAnahtar = 'cm_harf_' + ((typeof location !== 'undefined' && location.pathname) || '');
    var kaliciAnahtar = kayitAnahtar + '_kalici';
    var GECERLIK_MS = 6 * 60 * 60 * 1000;

    function harfiKaydet(h) {
      if (opt.kalici === false) return;
      try {
        if (!h) {
          sessionStorage.removeItem(kayitAnahtar);
          localStorage.removeItem(kaliciAnahtar);
        } else {
          var veri = JSON.stringify({ h: h, t: Date.now() });
          sessionStorage.setItem(kayitAnahtar, veri);
          localStorage.setItem(kaliciAnahtar, veri);
        }
      } catch (_) {}
    }

    function kayitliHarfiOku() {
      if (opt.kalici === false) return '';
      var veri = null;
      try { veri = JSON.parse(sessionStorage.getItem(kayitAnahtar) || 'null'); } catch (_) {}
      if (!veri || !veri.h) {
        try { veri = JSON.parse(localStorage.getItem(kaliciAnahtar) || 'null'); } catch (_) {}
      }
      if (!veri || !veri.h) return '';
      if (veri.t && (Date.now() - veri.t) > GECERLIK_MS) {
        try { localStorage.removeItem(kaliciAnahtar); } catch (_) {}
        return '';
      }
      return SIRA[veri.h] !== undefined ? veri.h : '';
    }

    function sec(yeniHarf, sessiz) {
      secili = yeniHarf || '';
      btn.classList.toggle('secili', !!secili);
      yazi.textContent = secili
        ? (secili === 'Z' ? 'Harf: Z' : secili + ' – Z')
        : 'Harf: A–Z';

      var ogeler = menu.querySelectorAll('.cm-harf-oge');
      for (var j = 0; j < ogeler.length; j++) {
        var aktif = ogeler[j].getAttribute('data-harf') === secili;
        ogeler[j].classList.toggle('aktif', aktif);
        ogeler[j].setAttribute('aria-selected', aktif ? 'true' : 'false');
      }
      harfiKaydet(secili);
      if (!sessiz && typeof onDegis === 'function') onDegis(secili);
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (menu.hidden) ac(); else kapat();
    });

    document.addEventListener('click', function (e) {
      if (!menu.hidden && !kap.contains(e.target)) kapat();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) kapat();
    });

    // Onceki secili harfi sayfa donusunde otomatik geri yukle
    var oncekiHarf = kayitliHarfiOku();
    if (oncekiHarf) sec(oncekiHarf, true);

    return {
      deger: function () { return secili; },
      sec: sec,
      sifirla: function (sessiz) { sec('', sessiz); },
      uygula: function (liste, adAl) { return uygula(liste, secili, adAl); }
    };
  }

  kok.CMHarfFiltre = {
    HARFLER: HARFLER,
    basHarfKod: basHarfKod,
    harfSirasi: harfSirasi,
    uygula: uygula,
    bagla: bagla
  };
})(typeof window !== 'undefined' ? window : globalThis);

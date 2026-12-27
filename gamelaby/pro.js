// pro.js — GameLaby Pro sayfasi (pro.html) mantigi.
//
// NE YAPAR:
//   - Tema kartlarini cizer (renk ornegi + secim), secimi uygular
//   - Izgara yogunlugu dugmeleri (PC 4-8, mobil 1-6) + canli onizleme
//   - Rozet secenekleri
//   - Pro durumunu gosterir (pro-tema.js + kullanici.js ile)
//
// KALICILIK: secimler localStorage'da:
//   gamelaby_tema      -> tema id (pro-tema.js okur)
//   gamelaby_izgara    -> {pc: N, mob: N}
//   gamelaby_rozet     -> rozet id
//   gamelaby_pro       -> '1' ise Pro (tek kaynak: sunucu /api/ben; odeme Google Play uzerinden)
//
// ⚠️ TEMA ORNEKLERI: pro-tema.js renkleri :root degiskenlerine yazar; kart
// ornegi icin her temanin iki rengi BURADA sabit tutulur (pro-tema.js'ten
// okunur). Boylece kullanici tiklamadan once de dogru renk gorunur.
'use strict';
(function () {
  // Önizleme renkleri: [zemin, aksan, aksan2, ışık1, ışık2].
  //
  // ⚠️ 29 Ekim 2026: BURADAKİ KOPYA KALDIRILDI. Renkler TEK KAYNAKTAN —
  // pro-tema.js'in TEMALAR nesnesinden — okunur. Önceki sürümde aynı
  // palet burada elle tekrarlanıyordu ve tema değişince ikisi ayrışıyordu
  // (kartta mavi görünüp sayfada yeşil açılması). pro-tema.js <head>'te,
  // CSS'ten ÖNCE yüklenir; yani burada hazır.
  //   ışık1/ışık2 = aksan renginin %45 ve %30 saydamlığı.
  function rgbaCoz(hex, alfa) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(255,255,255,' + alfa + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alfa + ')';
  }

  function temaRenkleri(ad) {
    var T = (window.GameLabyTema && window.GameLabyTema.listele())
      ? window.GameLabyTema.listele() : {};
    var t = T[ad];
    if (!t) return null;
    return [t.zemin, t.aksan, t.aksan2, rgbaCoz(t.aksan, 0.45), rgbaCoz(t.aksan2, 0.30)];
  }

  // Rozet secenekleri — kullanici adinin yaninda gorunen isaret.
  //
  // ⚠️ ARTIK SVG CIZIM (12 Ekim 2026). Eskiden emoji idi (👑💎⭐🎬🔥) ve
  // kullanici hakli olarak "berbat" dedi: emoji her isletim sisteminde
  // FARKLI ciziliyor, sitenin cizgi dilini hic tutmuyor, altin temayla
  // uyumsuz duruyordu. Rozetler artik ikonlar.js gibi cizgi SVG —
  // currentColor ile temanin aksanini alir, sitenin diliyle aynidir.
  // Rozet adlari burada, cizim + renk rozet.js'te (TEK KAYNAK).
  // rozet.js yuklenmemisse yol/renk bos kalir — sayfa bozulmaz.
  var R_MOD = window.Rozet || {};
  var ROZET_ADLARI = R_MOD.ADLAR || {
    yok: 'Rozetsiz', gamepad: 'Pro Oyuncu', kilic: 'Boss Slayer', platin: 'Platin Kupa',
    yildirim: 'Speedrunner', zar: 'RPG Ustası', kalkan: 'Hardcore', piksel: 'Efsane (GG)'
  };
  var ROZET_SIRA = R_MOD.SIRA || ['yok', 'gamepad', 'kilic', 'platin', 'yildirim', 'zar', 'kalkan', 'piksel'];

  function rozetBilgi(id) {
    var R = window.Rozet || {};
    var renk = (R.renkAl ? R.renkAl(id) : (R.RENKLER || {})[id]) || [];
    var stil = (R.stilAl ? R.stilAl(id) : (R.STILLER || {})[id]) || null;
    return {
      id: id,
      ad: ROZET_ADLARI[id] || id,
      renk: renk[0] || null,
      isik: renk[1] || null,
      stil: stil
    };
  }
  var ROZETLER = ROZET_SIRA.map(rozetBilgi);

  var MEVCUT_IZGARA = { pc: 4, mob: 3 };

  function oku(anahtar, varsa) {
    try { var v = localStorage.getItem(anahtar); return v === null ? varsa : v; }
    catch (_) { return varsa; }
  }
  function yaz(anahtar, deger) {
    try { localStorage.setItem(anahtar, deger); } catch (_) {}
  }
  function proMu() { return oku('gamelaby_pro', '') === '1'; }

  // ── Tema kartlari ──────────────────────────────────────────────────────
  function temaKartlariniKur() {
    var izgara = document.getElementById('pro-tema-izgara');
    if (!izgara) return;
    var secili = (window.GameLabyTema && window.GameLabyTema.oku()) || 'zumrut-fosfor';

    izgara.querySelectorAll('.pro-tema').forEach(function (kart) {
      var ad = kart.getAttribute('data-tema');
      var ornek = kart.querySelector('.pro-tema-ornek');
      // Renkler pro-tema.js'ten (TEK KAYNAK); nesne yoksa kart renksiz kalir.
      var renk = temaRenkleri(ad) || ['#10151c', '#8b98a9', '#c9d1d9',
        'rgba(139,152,169,0.45)', 'rgba(201,209,217,0.30)'];

      // Örnek, o temanın sayfada NASIL görüneceğini taklit eder: zemin rengi
      // + aksan ışıkları + parlayan başlık çubuğu. Renkler satır içi verilir
      // çünkü her kart FARKLI bir temayı gösterir (:root değişkeni o an
      // seçili temayı taşır, kart için işe yaramaz).
      if (ornek) {
        ornek.style.background = renk[0];
        ornek.style.setProperty('--o-aksan', renk[1]);
        ornek.style.setProperty('--o-aksan2', renk[2]);
        ornek.style.setProperty('--o-isik1', renk[3]);
        ornek.style.setProperty('--o-isik2', renk[4]);
        // Alt köşedeki ince aksan çizgisi (::after başlık çubuğu zaten var)
        if (!ornek.querySelector('.pro-tema-cizgi')) {
          var cizgi = document.createElement('span');
          cizgi.className = 'pro-tema-cizgi';
          ornek.appendChild(cizgi);
        }
      }
      if (ad === secili) kart.classList.add('secili');

      kart.addEventListener('click', function () {
        // Pro olmayan kullanici VARSAYILAN tema disinda tema secemez.
        // Varsayilan anahtari burada sabit YAZILMAZ — pro-tema.js'ten sorulur
        // (29 Ekim 2026: tema adi 'zumrut-fosfor' olarak degisti, iki yerde
        // tutmak birinin unutulmasi demekti).
        var varsayilan = (window.GameLabyTema && window.GameLabyTema.varsayilan)
          ? window.GameLabyTema.varsayilan() : 'zumrut-fosfor';
        if (ad !== varsayilan && !proMu()) {
          durumYaz('Bu tema Pro üyelere özel. Önce Pro\'ya geçin.');
          return;
        }
        yaz('gamelaby_tema', ad);
        if (window.GameLabyTema) window.GameLabyTema.uygula(ad);
        izgara.querySelectorAll('.pro-tema').forEach(function (k) {
          k.classList.toggle('secili', k.getAttribute('data-tema') === ad);
        });
        durumYaz('');
      });
    });
  }

  // ── Izgara yogunlugu ───────────────────────────────────────────────────
  // TEK SAYI, TEK SATIR (12 Ekim 2026). Eskiden {pc, mob} ikilisi vardi ve
  // ayni deger iki blokta soruluyordu; kullanici "iki satir, ayni seyi
  // seciyor, onizleme yok" dedi. Simdi tek secim: 1-8, tek satir.
  //
  // ⚠️ ESKI KAYIT UYUMU: daha once {pc:6,mob:4} kaydedilmisse, masaustu
  // degerini (pc) kabul ederiz — kullanicinin gordugu deger o idi.
  function izgaraOku() {
    try {
      var j = JSON.parse(localStorage.getItem('gamelaby_izgara') || 'null');
      if (j && typeof j.sayi === 'number') return Math.min(8, Math.max(1, j.sayi));
      if (j && typeof j.pc === 'number') return Math.min(8, Math.max(1, j.pc));
    } catch (_) {}
    return 4;
  }

  // Her dugme: N dikey cizgi + altinda sayi. Seciliyken altin.
  function yogunlukDugme(sayi) {
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'pro-yogunluk-dugme';
    d.setAttribute('aria-label', sayi + ' sütun');
    d.setAttribute('data-sayi', sayi);
    var ciz = document.createElement('span');
    ciz.className = 'pro-yogunluk-cizgi';
    for (var i = 0; i < sayi; i++) ciz.appendChild(document.createElement('i'));
    d.appendChild(ciz);
    var s = document.createElement('span');
    s.className = 'pro-yogunluk-sayi';
    s.textContent = sayi;
    d.appendChild(s);
    return d;
  }

  function izgaraKur() {
    var kap = document.getElementById('pro-yogunluk');
    if (!kap) return;

    MEVCUT_IZGARA = izgaraOku();
    if (!kap.querySelector('.pro-yogunluk-dugme')) {
      for (var s = 1; s <= 8; s++) kap.appendChild(yogunlukDugme(s));
    }

    function isaretle() {
      kap.querySelectorAll('.pro-yogunluk-dugme').forEach(function (d) {
        d.classList.toggle('secili', Number(d.getAttribute('data-sayi')) === MEVCUT_IZGARA);
      });
    }

    kap.addEventListener('click', function (e) {
      var d = e.target.closest('.pro-yogunluk-dugme');
      if (!d) return;
      if (!proMu()) { durumYaz('Ekran yoğunluğu Pro üyelere özel.'); return; }
      MEVCUT_IZGARA = Number(d.getAttribute('data-sayi'));
      yaz('gamelaby_izgara', JSON.stringify({ sayi: MEVCUT_IZGARA }));
      // ⚠️ ANINDA UYGULA: pro-uygula.js bu degiskenleri SAYFA YUKLENIRKEN
      // yazar; burada elle yazmazsak degisiklik ancak yenilemeden gorunur.
      var kok = document.documentElement;
      kok.style.setProperty('--pro-sutun', MEVCUT_IZGARA);
      kok.setAttribute('data-pro-izgara', '1');
      kok.setAttribute('data-pro-yogun', MEVCUT_IZGARA >= 4 ? '1' : '0');
      isaretle();
      durumYaz('');
    });

    isaretle();
  }

  // ── Rozetler ───────────────────────────────────────────────────────────
  function rozetKur() {
    // __labyProCinsiyetRozet
    var kap = document.getElementById('pro-rozet-izgara');
    if (!kap) return;
    kap.innerHTML = '';
    var R = window.Rozet || {};
    var kulObj = (window.CM && typeof window.CM.kullaniciAl === 'function') ? window.CM.kullaniciAl() : null;
    var cinsiyet = (kulObj && kulObj.cinsiyet) || oku('laby_cinsiyet', 'notr') || 'notr';
    var hamSecili = oku('gamelaby_rozet', 'yok');
    var secili = R.coz ? R.coz(hamSecili) : hamSecili;
    var kadi = (kulObj && kulObj.kadi) || 'Fraden';
    try {
      if (!kulObj && window.CMKullanici && window.CMKullanici.kadi) kadi = window.CMKullanici.kadi;
    } catch (_) {}

    var sira = (typeof R.listele === 'function') ? R.listele(cinsiyet) : ROZET_SIRA;
    var kOzel = R.KADIN_OZEL || [];
    var eOzel = R.ERKEK_OZEL || [];

    sira.forEach(function (id) {
      var renk = (R.renkAl ? R.renkAl(id) : (R.RENKLER || {})[id]) || [];
      var stil = (R.stilAl ? R.stilAl(id) : (R.STILLER || {})[id]) || null;
      var adMetin = (typeof R.adAl === 'function') ? R.adAl(id, cinsiyet) : ((R.ADLAR || {})[id] || id);
      var r = { id: id, ad: adMetin, renk: renk[0] || null, isik: renk[1] || null, stil: stil };

      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'pro-rozet';
      d.setAttribute('data-rozet', r.id);
      if (r.id === secili) d.classList.add('secili');

      if (r.renk) { d.style.setProperty('--rr-renk', r.renk); d.style.setProperty('--rr-isik', r.isik); }
      if (r.stil) {
        d.style.setProperty('--rr-font', r.stil.font);
        d.style.setProperty('--rr-harf', r.stil.harf);
        d.style.setProperty('--rr-stil', r.stil.stil);
      }
      var ornek = document.createElement('span');
      ornek.className = 'pro-rozet-ornek';
      var kul = document.createElement('span');
      kul.className = 'pro-rozet-kullanici';
      kul.textContent = kadi;
      ornek.appendChild(kul);
      var isaret = document.createElement('span');
      isaret.className = 'pro-rozet-isaret';
      if (r.id !== 'yok' && R.svg) {
        var rzEl = R.svg(r.id, 17, cinsiyet);
        if (rzEl) isaret.appendChild(rzEl);
      }
      ornek.appendChild(isaret);
      d.appendChild(ornek);

      var ad = document.createElement('span');
      ad.className = 'pro-rozet-ad';
      var etiket = kOzel.indexOf(r.id) >= 0 ? ' · ♀ Özel' : (eOzel.indexOf(r.id) >= 0 ? ' · ♂ Özel' : '');
      ad.textContent = r.ad + etiket;
      d.appendChild(ad);

      d.addEventListener('click', function () {
        if (r.id !== 'yok' && !proMu()) { durumYaz('Rozetler Pro üyelere özel.'); return; }
        yaz('gamelaby_rozet', r.id);
        rozetiSunucuyaYaz(r.id);
        kap.querySelectorAll('.pro-rozet').forEach(function (k) {
          k.classList.toggle('secili', k.getAttribute('data-rozet') === r.id);
        });
        if (window.CM && typeof window.CM.seritGuncelle === 'function') window.CM.seritGuncelle();
        durumYaz('');
      });

      kap.appendChild(d);
    });
  }

  // ── Rozeti sunucuya yaz ────────────────────────────────────────────────
  // Yerel secim ANINDA uygulanir (beklemez); sunucu kaydi arka planda.
  // Basarisiz olursa (giris yok / Pro degil) yerel secim korunur.
  function rozetiSunucuyaYaz(rozetId) {
    var jeton = null;
    try { jeton = localStorage.getItem('gamelaby_jeton'); } catch (_) {}
    if (!jeton) return;
    var taban = '';
    try {
      taban = localStorage.getItem('gamelaby_api') || '';
      if (taban.charAt(taban.length - 1) === '/') taban = taban.slice(0, -1);
    } catch (_) {}
    fetch(taban + '/api/rozet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + jeton },
      body: JSON.stringify({ rozet: rozetId })
    }).then(function (r) {
      if (!r.ok && r.status === 403) {
        durumYaz('Bu rozet icin Pro uyelik gerekli.');
      }
    }).catch(function () {});
  }

  // ── Giriste yerel secimi sunucuya senkronla (12 Ekim 2026) ─────────────
  // SENARYO: kullanici giris YAPMADAN rozet secti (yerel kayit), SONRA
  // giris yapti. Sunucuda hala 'yok' duruyor; pro.html acilinca sunucu
  // cevabi ('yok') yerel secimi EZECEKTI (kullanici.js duzeltmesi bunu
  // engelliyor) ama sunucu hicbir zaman gercek secimi OGRENEMEYECEKTI.
  // COZUM: pro.html acildiginda, giris varsa + yerel secim 'yok' degilse,
  // secimi sunucuya GONDER. Boylece ilk giriste tek seferde senkron olur.
  function rozetSenkronla() {
    var yerel = null, jeton = null;
    try {
      yerel = localStorage.getItem('gamelaby_rozet');
      jeton = localStorage.getItem('gamelaby_jeton');
    } catch (_) {}
    if (!jeton || !yerel || yerel === 'yok') return;
    rozetiSunucuyaYaz(yerel);
  }

  // ── Pro durumu (satin alma Google Play; webde odeme yok)
  function durumYaz(metin) {
    var el = document.getElementById('pro-durum-notu');
    if (el) el.textContent = metin || '';
  }

  // ⚠️ İKİ YÖNLÜ (25 Ekim 2026). ÖNCEKİ HAL yalnızca "Pro ise" yazıyordu;
  // Pro OLMAYAN kullanıcıda düğme eski metninde ("139,99 TL · Pro'ya Geç")
  // kalıyordu ve bu artık YANLIŞ bir vaat. Ayrıca yarış durumu vardı:
  // pro.js, /api/ben yanıtından ÖNCE çiziliyor; bayrak sonradan gelince
  // etiket güncellenmiyordu. Artık her iki durum da yazılır ve
  // CM.kullaniciDinle ile sunucu yanıtı geldiğinde yeniden çizilir.
  function proDurumGuncelle() {
    var btn = document.getElementById('pro-al');
    var btnAlt = document.getElementById('pro-al-alt');
    var pro = proMu();

    // ── WEB'DE ÖDEME YOK (25 Ekim 2026) ─────────────────────────────────
    // Satın alma yalnızca Android uygulamasında (Google Play). Sitede
    // ödeme akışı, kart alanı veya sağlayıcı çerçevesi YOK.
    // Pro yine SUNUCUDAN gelir (`/api/ben` → kullanici.pro): uygulama
    // satın alma jetonunu sunucuya gönderir, sunucu Play'e sorar.
    var t = pro ? '✓ Pro üyesiniz — özellikler açık'
                : 'Pro · Android uygulamasında';

    [btn, btnAlt].forEach(function (b) {
      if (!b) return;
      b.textContent = t;
      // Site içinde her zaman pasiftir: tıklanacak bir ödeme akışı yok.
      b.disabled = true;
      b.style.opacity = pro ? '0.75' : '0.7';
      b.style.cursor = 'default';
    });

    onizlemeDugmesiCiz(pro);
  }

  // ── YEREL ONIZLEME DUGMESI (29 Ekim 2026) ──────────────────────────────
  // Pro'yu PC'de/telefonda gorebilmek icin. Yalnizca YEREL adreslerde
  // (file://, localhost, onrender onay adresi) cizilir — canli adreste
  // dugme de kapı da yok. Mantik pro-onizleme.js'te.
  function onizlemeDugmesiCiz(pro) {
    var O = window.GameLabyOnizleme;
    var izinli = O && (O.izinliMi ? O.izinliMi() : O.yerelMi());
    if (!izinli) return;

    var kap = document.querySelector('.pro-kahraman');
    if (!kap) return;

    var d = document.getElementById('pro-onizleme-dugme');
    if (!d) {
      d = document.createElement('button');
      d.id = 'pro-onizleme-dugme';
      d.type = 'button';
      d.className = 'pro-onizleme-dugme';
      var not = document.getElementById('pro-durum-notu');
      if (not && not.parentNode) not.parentNode.insertBefore(d, not);
      else kap.appendChild(d);
    }

    d.textContent = pro
      ? 'Yerel önizleme AÇIK — kapat (Pro kapalı görünsün)'
      : 'Yerel önizlemeyi aç (Pro bu cihazda)';

    d.onclick = function () {
      if (pro) O.kapat(); else O.ac();
      location.reload();
    };
  }


  // ── Efekt seçimi (12 Ekim 2026) ────────────────────────────────────────
  // `gamelaby_efekt` = 'acik' | 'kapali'. Varsayılan AÇIK (Pro'nun vaadi
  // efektli deneyim), ama isteyen Sade'yi seçer ve sade varsayılan gibi
  // kalır. Seçim localStorage'da; oyun-efekt.js her sayfada okur.
  // ⚠️ Ücretsizde düğmeler KİLİTLİDİR (efekt zaten yok); seçim bir şey
  // değiştirmez ama kayıt da edilmez.
  var EFEKT_ANAHTAR = 'gamelaby_efekt';

  function efektOku() {
    try {
      var v = localStorage.getItem(EFEKT_ANAHTAR);
      return v === 'kapali' ? 'kapali' : 'acik';
    } catch (_) { return 'acik'; }
  }

  function efektSecimiKur() {
    var acik = document.getElementById('pro-efekt-acik');
    var kapali = document.getElementById('pro-efekt-kapali');
    var not = document.getElementById('pro-efekt-notu');
    if (!acik || !kapali) return;

    function isaretle() {
      var secim = efektOku();
      acik.classList.toggle('secili', secim === 'acik');
      kapali.classList.toggle('secili', secim === 'kapali');
      if (not) not.textContent = secim === 'acik'
        ? 'Efektler açık — değişiklik anında uygulanır.'
        : 'Sade görünüm — arka plan rengi kalır, hareketli katmanlar kurulmaz.';
    }

    function sec(deger) {
      if (!proMu()) { durumYaz('Efekt seçimi Pro üyelere özel.'); return; }
      try { localStorage.setItem(EFEKT_ANAHTAR, deger); } catch (_) {}
      isaretle();
      durumYaz(deger === 'kapali'
        ? 'Efektler kapatıldı. Sayfayı yenileyince sade görünüm gelir.'
        : 'Efektler açıldı. Sayfayı yenileyince geri gelir.');
    }

    acik.addEventListener('click', function () { sec('acik'); });
    kapali.addEventListener('click', function () { sec('kapali'); });
    isaretle();
  }

  function basla() {
    temaKartlariniKur();
    izgaraKur();
    rozetKur();
    efektSecimiKur();
    proDurumGuncelle();

    // ⚠️ YARIŞ DÜZELTMESİ (25 Ekim 2026): /api/ben ASENKRON. Bu satır
    // olmadan düğme, sunucu yanıtı gelmeden çiziliyor ve eski etikette
    // kalıyordu (ölçüldü: bayrak null iken "✓ Pro üyesiniz" yazıyordu çünkü
    // pro.js, kullanici.js'in yanıtını beklemiyor). Dinleyici sunucu yanıtı
    // gelince yeniden çizer. kullanici.js yüklenmemişse sessizce atlanır.
    if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
      window.CM.kullaniciDinle(function () { proDurumGuncelle(); rozetKur(); });
    }
    // Girisli kullanicinin yerel rozet secimini sunucuya senkronla.
    rozetSenkronla();

    // WEB'DE ÖDEME YOK (25 Ekim 2026): modal, sağlayıcı sorgusu, dönüş
    // işleyicisi ve tıklama bağlayıcısı kaldırıldı. Satın alma Play'de;
    // Pro'nun tek kaynağı sunucunun `/api/ben` yanıtıdır.

    // ikonlar.js yuklendiyse data-ikon span'larini doldur
    if (window.CMIkon && typeof window.CMIkon.doldur === 'function') {
      window.CMIkon.doldur(document);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', basla);
  } else {
    basla();
  }
})();

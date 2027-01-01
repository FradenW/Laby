// worldlaby/ortak.js — WorldLaby ortak istemci motoru (SSO, Gezdim, SVG Avatar, HD Lightbox, Pro AI, LABY Header & 7-ogeli Kaydirmasiz Alt Bar)
(function () {
  'use strict';

  const JETON_KEY = 'wl_jeton';
  const KUL_KEY = 'wl_kullanici';
  const REELS_KAYIT_KEY = 'wl_kayitli_reels';

  let _kullanici = null;
  let _gezilenSet = new Set();
  const _dinleyiciler = [];

  try {
    const k = localStorage.getItem(KUL_KEY);
    if (k) _kullanici = JSON.parse(k);
  } catch (_) {}

  function jetonAl() {
    try { return localStorage.getItem(JETON_KEY) || ''; } catch (_) { return ''; }
  }
  function jetonYaz(j) {
    try {
      if (j) localStorage.setItem(JETON_KEY, j);
      else localStorage.removeItem(JETON_KEY);
    } catch (_) {}
  }
  function kulYaz(k) {
    _kullanici = k || null;
    try {
      if (k) localStorage.setItem(KUL_KEY, JSON.stringify(k));
      else localStorage.removeItem(KUL_KEY);
    } catch (_) {}
    _dinleyiciler.forEach((fn) => { try { fn(_kullanici); } catch (_) {} });
    hesapButonGuncelle();
  }

  async function api(yol, secenek) {
    const opt = Object.assign({ method: 'GET', headers: {} }, secenek || {});
    const j = jetonAl();
    if (j) opt.headers['Authorization'] = 'Bearer ' + j;
    if (opt.body && typeof opt.body === 'object') {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(opt.body);
    }
    const r = await fetch(yol, opt);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.mesaj || data.hata || ('HTTP ' + r.status));
      err.status = r.status;
      err.veri = data;
      throw err;
    }
    return data;
  }

  function toast(mesaj) {
    let el = document.getElementById('wl-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wl-toast';
      el.className = 'wl-toast';
      document.body.appendChild(el);
    }
    el.textContent = mesaj;
    el.classList.add('acik');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('acik'), 3000);
  }

  function sayiBicim(n) {
    if (!n) return '—';
    return Number(n).toLocaleString('tr-TR');
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function capTr(s) {
    const t = String(s || '').trim();
    return t ? t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1) : '';
  }

  function tipEtiket(tip) {
    if (tip === 'kita') return 'Kıta';
    if (tip === 'ulke') return 'Ülke';
    if (tip === 'eyalet') return 'Eyalet';
    if (tip === 'sehir') return 'Şehir';
    if (tip === 'ilce') return 'İlçe';
    if (tip === 'yer') return 'Ünlü Yer';
    return 'Konum';
  }

  function proMu() {
    if (!_kullanici) return false;
    return !!(
      _kullanici.pro ||
      _kullanici.yonetici ||
      String(_kullanici.kadi || '').toLowerCase() === 'fraden'
    );
  }

  // ── Kart HTML uretici ────────────────────────────────────────────────────
  function kartHtml(o) {
    const gezildi = _gezilenSet.has(o.id);
    const rozet = o.turkiyeIli
      ? `TR · ${String(o.plaka || '').padStart(2, '0')}`
      : (o.kategori || tipEtiket(o.tip));
    const alt = [
      o.ilAd ? capTr(o.ilAd) : '',
      o.ulkeAd && o.tip !== 'ulke' ? capTr(o.ulkeAd) : '',
      o.baskent ? 'Başkent: ' + o.baskent : '',
      o.nufus && !o.ilAd && !o.baskent ? sayiBicim(o.nufus) + ' nüfus' : '',
    ].filter(Boolean).slice(0, 2).join(' · ');

    const il = o.ilerleme;
    let ilerlemeHtml = '';
    if (il && (o.tip === 'ulke' || o.tip === 'kita')) {
      ilerlemeHtml = il.tamamlandi
        ? `<span class="wl-kart-ilerleme tam">🏆 LEGENDARY (${il.gezilen}/${il.hedef})</span>`
        : `<span class="wl-kart-ilerleme">${il.gezilen}/${il.hedef} ${esc(il.birim)}</span>`;
    }

    const foto = o.foto || o.afis || o.bayrak || '';
    let detayUrl = `detay.html?id=${encodeURIComponent(o.id)}`;
    if (String(o.id || '').startsWith('canli-yer-')) {
      detayUrl += `&w=${encodeURIComponent(o.en || o.ad || '')}`;
      if (o.sehirId) detayUrl += `&sid=${encodeURIComponent(o.sehirId)}`;
    }
    return `<a class="wl-kart" href="${detayUrl}" data-wl-id="${esc(o.id)}">
      <div class="wl-kart-foto-sar">
        ${foto ? `<img class="wl-kart-foto" src="${esc(foto)}" alt="${esc(o.ad)}" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <span class="wl-kart-rozet">${esc(rozet)}</span>
        ${o.bayrak && o.tip === 'ulke' ? `<img class="wl-kart-bayrak" src="${esc(o.bayrak)}" alt="" loading="lazy">` : ''}
        ${ilerlemeHtml}
        ${gezildi && !ilerlemeHtml ? `<span class="wl-kart-gezdim-isaret">✓ Gezdim</span>` : ''}
      </div>
      <div class="wl-kart-govde">
        <div class="wl-kart-ad">${esc(capTr(o.ad))}</div>
        ${alt ? `<div class="wl-kart-meta">${esc(alt)}</div>` : ''}
      </div>
    </a>`;
  }

  // ── SSO & Oturum senkronu ────────────────────────────────────────────────
  async function oturumKontrol() {
    const params = new URLSearchParams(location.search);
    const sso = params.get('laby_sso') || params.get('sso');
    if (sso) {
      try {
        const res = await api('/api/laby/sso-giris', { method: 'POST', body: { kod: sso } });
        if (res.jeton) jetonYaz(res.jeton);
        if (res.kullanici) kulYaz(res.kullanici);
        params.delete('laby_sso');
        params.delete('sso');
        const yeniUrl = location.pathname + (params.toString() ? '?' + params.toString() : '');
        history.replaceState({}, '', yeniUrl);
      } catch (_) {}
    }

    if (jetonAl()) {
      try {
        const [ben, iz] = await Promise.all([
          api('/api/ben'),
          api('/api/izlediklerim').catch(() => ({ idler: [] })),
        ]);
        if (ben && ben.kullanici) kulYaz(ben.kullanici);
        _gezilenSet = new Set(iz.idler || []);
        gezdimRozetleriniYenile();
      } catch (e) {
        if (e.status === 401) { jetonYaz(''); kulYaz(null); }
      }
    }
  }

  function gezdimRozetleriniYenile() {
    document.querySelectorAll('[data-wl-id]').forEach((el) => {
      const id = el.getAttribute('data-wl-id');
      const sar = el.querySelector('.wl-kart-foto-sar');
      if (!sar || sar.querySelector('.wl-kart-ilerleme')) return;
      const mevcut = sar.querySelector('.wl-kart-gezdim-isaret');
      if (_gezilenSet.has(id) && !mevcut) {
        const sp = document.createElement('span');
        sp.className = 'wl-kart-gezdim-isaret';
        sp.textContent = '✓ Gezdim';
        sar.appendChild(sp);
      } else if (!_gezilenSet.has(id) && mevcut) {
        mevcut.remove();
      }
    });
  }

  async function gezdimDegistir(id) {
    if (!jetonAl()) {
      toast('Gezdim işaretlemek için giriş yapmalısın.');
      setTimeout(() => { location.href = 'hesap.html'; }, 700);
      return null;
    }
    try {
      const r = await api('/api/izlendi/' + encodeURIComponent(id), { method: 'POST' });
      if (r.gezildi) {
        _gezilenSet.add(id);
        toast(r.yeniLegendary || `✓ Gezdim işaretlendi! (Toplam ${r.toplam} konum)`);
      } else {
        _gezilenSet.delete(id);
        toast('Gezilenlerden çıkarıldı.');
      }
      gezdimRozetleriniYenile();
      return r;
    } catch (e) {
      toast(e.message || 'İşaretlenemedi.');
      return null;
    }
  }

  // ── Fullscreen HD Lightbox ───────────────────────────────────────────────
  let _lbFotolar = [];
  let _lbIdx = 0;

  function lightboxKur() {
    if (document.getElementById('wl-lightbox')) return;
    const div = document.createElement('div');
    div.id = 'wl-lightbox';
    div.className = 'wl-lightbox';
    div.innerHTML = `
      <button class="wl-lightbox-kapat" id="wl-lb-kapat" aria-label="Kapat">✕</button>
      <button class="wl-lightbox-ok sol" id="wl-lb-sol" aria-label="Önceki">‹</button>
      <img id="wl-lb-img" src="" alt="">
      <div class="wl-lightbox-alt" id="wl-lb-alt"></div>
      <button class="wl-lightbox-ok sag" id="wl-lb-sag" aria-label="Sonraki">›</button>
    `;
    document.body.appendChild(div);
    div.addEventListener('click', (e) => { if (e.target === div) lightboxKapat(); });
    document.getElementById('wl-lb-kapat').onclick = lightboxKapat;
    document.getElementById('wl-lb-sol').onclick = () => lightboxGit(-1);
    document.getElementById('wl-lb-sag').onclick = () => lightboxGit(1);
    document.addEventListener('keydown', (e) => {
      if (!div.classList.contains('acik')) return;
      if (e.key === 'Escape') lightboxKapat();
      else if (e.key === 'ArrowLeft') lightboxGit(-1);
      else if (e.key === 'ArrowRight') lightboxGit(1);
    });
  }

  function lightboxAc(fotolar, idx) {
    lightboxKur();
    _lbFotolar = (fotolar || []).filter((x) => x && (x.url || typeof x === 'string'));
    if (!_lbFotolar.length) return;
    _lbIdx = Math.max(0, Math.min(idx || 0, _lbFotolar.length - 1));
    lightboxCiz();
    document.getElementById('wl-lightbox').classList.add('acik');
  }
  function lightboxKapat() {
    const el = document.getElementById('wl-lightbox');
    if (el) el.classList.remove('acik');
  }
  function lightboxGit(delta) {
    if (!_lbFotolar.length) return;
    _lbIdx = (_lbIdx + delta + _lbFotolar.length) % _lbFotolar.length;
    lightboxCiz();
  }
  function lightboxCiz() {
    const cur = _lbFotolar[_lbIdx];
    const url = typeof cur === 'string' ? cur : cur.url;
    const baslik = typeof cur === 'string' ? '' : (cur.baslik || '');
    document.getElementById('wl-lb-img').src = url;
    document.getElementById('wl-lb-alt').textContent =
      `${baslik}${_lbFotolar.length > 1 ? ` (${_lbIdx + 1} / ${_lbFotolar.length})` : ''}`;
    document.getElementById('wl-lb-sol').style.display = _lbFotolar.length > 1 ? 'grid' : 'none';
    document.getElementById('wl-lb-sag').style.display = _lbFotolar.length > 1 ? 'grid' : 'none';
  }

  // ── CineLaby / LABY Ağı Birebir 3 Bölgeli Sabit Header + 7 Öğeli Kaydırmasız Alt Bar ──
  const ROZET_IKON = {
    tac: '👑', elmas: '💎', yildiz: '⭐', parilti: '✦', sinema: '🧭', spot: '🌍', film: '✈️'
  };

  function hesapButonGuncelle() {
    const btn = document.getElementById('wl-hesap-btn');
    if (!btn) return;
    const c = _kullanici && _kullanici.cinsiyet;
    if (_kullanici && _kullanici.kadi) {
      const avHtml = window.WLAvatar ? window.WLAvatar.svgHtml(_kullanici.avatar || 'kasif-0', 26, c) : '';
      const pro = proMu();
      const rozetKey = _kullanici.rozet && _kullanici.rozet !== 'yok' ? _kullanici.rozet : (pro ? 'tac' : '');
      const rozetIkon = rozetKey ? (ROZET_IKON[rozetKey] || '✦') : '';
      const rozetHtml = rozetIkon
        ? `<span class="wl-hesap-rozet" title="${pro ? 'Laby Pro' : 'Rozet'}">${rozetIkon}</span>`
        : '';
      btn.classList.toggle('pro-aktif', pro);
      btn.innerHTML = `${avHtml}<span class="wl-hesap-ad">${esc(_kullanici.kadi)}</span>${rozetHtml}`;
    } else {
      const avHtml = window.WLAvatar ? window.WLAvatar.svgHtml('kasif-0', 26) : '';
      btn.classList.remove('pro-aktif');
      btn.innerHTML = `${avHtml}<span class="wl-hesap-ad">Hesabım</span>`;
    }
  }

  function navKur() {
    const sayfa = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const sekme = new URLSearchParams(location.search).get('sekme') || '';
    const sehirAktif = sayfa === 'kesfet.html' && (sekme === 'sehirler' || sekme === 'eyaletler' || sekme === 'turkiye');

    const header = document.createElement('header');
    header.className = 'cm-header';
    const labyUrl = /^\/worldlaby(\/|$)/i.test(location.pathname) ? '/' : 'https://laby-portal.onrender.com/';
    header.innerHTML = `
      <a class="cm-header-logo" href="index.html" aria-label="WorldLaby ana sayfa">
        <img src="logo.svg" alt="" width="36" height="36">
        <span class="cm-header-ad">WorldLaby</span>
      </a>

      <div class="cm-header-arama">
        <input id="wl-arama" type="search" placeholder="Ülke, şehir, eyalet, ilçe veya yer ara..." autocomplete="off" aria-label="Sitede ara">
        <div id="wl-arama-sonuc" class="wl-arama-sonuc"></div>
      </div>

      <div class="cm-header-son">
        <a class="cm-header-laby" href="${labyUrl}" aria-label="Laby ana sayfasına dön" title="Laby Ana Sayfa">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
          <span>Laby</span>
        </a>
        <a class="cm-header-pro" href="pro.html" aria-label="WorldLaby Pro">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 8l4 3.5L12 5l5 6.5L21 8l-1.5 10h-15z"/>
            <path d="M4 21h16"/>
          </svg>
          <span>Pro</span>
        </a>
        <a id="wl-hesap-btn" class="wl-hesap-btn" href="hesap.html">Hesabım</a>
      </div>
    `;
    document.body.prepend(header);

    // Kaydirmasiz 7 ogeli alt bar (eyaletler Sehirler'in icinde iki secenek olarak yer alir)
    const mbar = document.createElement('nav');
    mbar.className = 'wl-mobil-bar';
    mbar.setAttribute('aria-label', 'Alt gezinme');
    mbar.innerHTML = `
      <a href="index.html" class="${sayfa === 'index.html' ? 'aktif' : ''}"><span>🏠</span><em>Ana Sayfa</em></a>
      <a href="kesfet.html?sekme=kitalar" class="${sayfa === 'kesfet.html' && sekme === 'kitalar' ? 'aktif' : ''}"><span>🌐</span><em>Kıtalar</em></a>
      <a href="kesfet.html?sekme=ulkeler" class="${sayfa === 'kesfet.html' && sekme === 'ulkeler' ? 'aktif' : ''}"><span>🚩</span><em>Ülkeler</em></a>
      <a href="kesfet.html?sekme=sehirler" class="${sehirAktif ? 'aktif' : ''}"><span>🏙️</span><em>Şehirler</em></a>
      <a href="kesfet.html?sekme=ilceler" class="${sayfa === 'kesfet.html' && sekme === 'ilceler' ? 'aktif' : ''}"><span>📍</span><em>İlçeler</em></a>
      <a href="hesap.html" class="${sayfa === 'hesap.html' ? 'aktif' : ''}"><span>🧭</span><em>Hesabım</em></a>
      <a href="pro.html" class="pro-oge ${sayfa === 'pro.html' ? 'aktif' : ''}"><span>✦</span><em>Pro</em></a>
    `;
    document.body.appendChild(mbar);
    hesapButonGuncelle();

    // Canli arama
    const inp = document.getElementById('wl-arama');
    const kutu = document.getElementById('wl-arama-sonuc');
    let timer = null;
    inp.addEventListener('input', () => {
      clearTimeout(timer);
      const q = inp.value.trim();
      if (q.length < 2) { kutu.classList.remove('acik'); kutu.innerHTML = ''; return; }
      timer = setTimeout(async () => {
        try {
          const r = await api('/api/ara?limit=14&q=' + encodeURIComponent(q));
          const list = r.sonuclar || [];
          if (!list.length) {
            kutu.innerHTML = '<div style="padding:14px;color:#8fa6bc;font-size:.82rem;">Sonuç bulunamadı.</div>';
          } else {
            kutu.innerHTML = list.map((o) => `
              <a class="wl-arama-satir" href="detay.html?id=${encodeURIComponent(o.id)}">
                <img src="${esc(o.foto || o.bayrak || '')}" alt="" referrerpolicy="no-referrer">
                <div style="min-width:0;">
                  <div class="wl-arama-ad">${esc(o.ad)}</div>
                  <div class="wl-arama-alt">${esc(tipEtiket(o.tip))}${o.ilAd ? ' · ' + esc(o.ilAd) : (o.ulkeAd && o.tip !== 'ulke' ? ' · ' + esc(o.ulkeAd) : '')}</div>
                </div>
              </a>
            `).join('');
          }
          kutu.classList.add('acik');
        } catch (_) {}
      }, 180);
    });
    document.addEventListener('click', (e) => {
      if (!header.contains(e.target)) kutu.classList.remove('acik');
    });
  }

  // ── Laby Pro AI Seyahat Rehberi ──────────────────────────────────────────
  const AI_SORULAR = [
    '🧭 Gezdiğim yerlere göre nasıl bir gezginim?',
    '🏛️ Beni hangi efsanevi kaşife benzetiyorsun?',
    '✈️ Gezdiğim yerlere göre sıradaki rotam neresi olmalı?',
    '🇹🇷 Türkiye\'de 3 günlük efsane bir hafta sonu rotası öner',
    '🌍 Vizesiz gidilebilecek en güzel 5 şehir hangisi?',
    '📊 WorldLaby seyahat özetimi (Recap) çıkar',
  ];

  function aiWidgetKur() {
    const fab = document.createElement('button');
    fab.className = 'wl-ai-fab';
    fab.title = 'WorldLaby Pro Yapay Zeka Seyahat Rehberi';
    fab.textContent = '🧭';
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.className = 'wl-ai-panel';
    panel.innerHTML = `
      <div class="wl-ai-ust">
        <strong style="font-size:.9rem;">✦ WorldLaby AI Rehber</strong>
        <div style="display:flex;gap:6px;">
          <button id="wl-ai-sorular-btn" class="wl-sekme" style="padding:4px 9px;font-size:.72rem;">🔥 Sorular</button>
          <button id="wl-ai-kapat" class="wl-sekme" style="padding:4px 9px;font-size:.72rem;">✕</button>
        </div>
      </div>
      <div id="wl-ai-liste" class="wl-ai-liste"></div>
      <form id="wl-ai-form" class="wl-ai-alt">
        <input id="wl-ai-girdi" type="text" placeholder="Şehir, rota veya kişilik analizi sor..." autocomplete="off">
        <button class="wl-btn wl-btn-ana" type="submit" style="padding:8px 13px;">→</button>
      </form>
    `;
    document.body.appendChild(panel);

    const liste = document.getElementById('wl-ai-liste');
    const girdi = document.getElementById('wl-ai-girdi');
    const gecmis = [];
    let basladi = false;

    function mesajEkle(rol, metin) {
      const d = document.createElement('div');
      d.className = 'wl-ai-msg ' + rol;
      d.innerHTML = esc(metin).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
      liste.appendChild(d);
      liste.scrollTop = liste.scrollHeight;
      return d;
    }

    function sorularGoster() {
      const k = document.createElement('div');
      k.style.cssText = 'display:grid;gap:6px;';
      AI_SORULAR.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wl-ai-soru-cip';
        b.textContent = s;
        b.onclick = () => sorGonder(s.replace(/^[^\s]+\s+/, ''));
        k.appendChild(b);
      });
      liste.appendChild(k);
      liste.scrollTop = liste.scrollHeight;
    }

    async function sorGonder(metin) {
      if (!metin.trim()) return;
      if (!proMu()) {
        mesajEkle('robot', '✦ Yapay Zeka Seyahat Rehberi yalnızca Laby Pro üyelerine özeldir. Pro sayfasından aktif edebilirsin.');
        return;
      }
      mesajEkle('kullanici', metin);
      girdi.value = '';
      const yuk = mesajEkle('robot', 'Rota hesaplanıyor…');
      try {
        const r = await api('/api/robot', { method: 'POST', body: { soru: metin, gecmis: gecmis.slice(-8) } });
        yuk.remove();
        const cvp = r.cevap || r.yanit || 'Yanıt alınamadı.';
        mesajEkle('robot', cvp);
        gecmis.push({ rol: 'kullanici', metin }, { rol: 'robot', metin: cvp });
      } catch (e) {
        yuk.textContent = e.status === 403
          ? 'Bu özellik yalnızca Laby Pro üyelerine özeldir.'
          : 'Şu an cevap veremiyorum. Birazdan tekrar dener misin?';
      }
    }

    fab.onclick = () => {
      panel.classList.toggle('acik');
      if (panel.classList.contains('acik') && !basladi) {
        basladi = true;
        if (!proMu()) {
          mesajEkle('robot', '✦ WorldLaby Yapay Zeka Seyahat Rehberi Laby Pro\'ya özeldir. Pro sayfasından aktif edebilirsin!');
        } else {
          mesajEkle('robot', 'Merhaba gezgin! Dünya şehirleri, gezi rotaları veya gezdiğin yerlere göre kişilik analizin hakkında sorabilirsin:');
          sorularGoster();
        }
      }
    };
    document.getElementById('wl-ai-kapat').onclick = () => panel.classList.remove('acik');
    document.getElementById('wl-ai-sorular-btn').onclick = sorularGoster;
    document.getElementById('wl-ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      sorGonder(girdi.value);
    });
  }

  // ── Yuzen Site Yorum / Geri Bildirim Kutusu (CineLaby yorum-kutusu.js birebir) ──
  function yorumKutusuKur() {
    const fab = document.createElement('button');
    fab.className = 'wl-yorum-fab';
    fab.type = 'button';
    fab.title = 'Yorum Kutusu — öneri, şikâyet ya da yorum yaz';
    fab.setAttribute('aria-label', 'Yorum Kutusu');
    fab.textContent = '💬';
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.className = 'wl-yorum-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Yorum Kutusu');
    panel.innerHTML = `
      <div class="wl-ai-ust">
        <strong style="font-size:.9rem;color:#fde68a;">💬 Yorum Kutusu</strong>
        <button id="wl-yk-kapat" class="wl-sekme" type="button" style="padding:4px 9px;font-size:.72rem;">✕</button>
      </div>
      <div id="wl-yk-govde" style="padding:14px;"></div>
    `;
    document.body.appendChild(panel);

    function cizGovde() {
      const govde = document.getElementById('wl-yk-govde');
      if (!jetonAl()) {
        govde.innerHTML = `
          <p style="margin:0 0 12px;font-size:.84rem;color:#cbd5e1;line-height:1.5;">
            Öneri, şikâyet veya geri bildirim göndermek için giriş yapmalısın.
          </p>
          <a class="wl-btn wl-btn-ana" href="hesap.html" style="width:100%;">Giriş Yap</a>
        `;
        return;
      }
      govde.innerHTML = `
        <textarea id="wl-yk-metin" class="wl-girdi" rows="4" maxlength="2000"
          placeholder="Öneri, eksik şehir/yer veya şikâyetini buraya yaz…"
          style="width:100%;resize:vertical;margin-bottom:10px;"></textarea>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span id="wl-yk-durum" style="font-size:.76rem;color:#8b949e;"></span>
          <button id="wl-yk-gonder" class="wl-btn wl-btn-altin" type="button">Gönder</button>
        </div>
        <p style="margin:10px 0 0;font-size:.72rem;color:#8b949e;">Mesajın doğrudan WorldLaby yöneticisine ulaşır.</p>
      `;
      document.getElementById('wl-yk-gonder').onclick = async () => {
        const inp = document.getElementById('wl-yk-metin');
        const dur = document.getElementById('wl-yk-durum');
        const btn = document.getElementById('wl-yk-gonder');
        const mesaj = (inp.value || '').trim();
        if (mesaj.length < 3) { dur.style.color = '#fb7185'; dur.textContent = 'En az 3 karakter yaz.'; return; }
        btn.disabled = true;
        btn.textContent = 'Gönderiliyor…';
        try {
          await api('/api/geri-bildirim', { method: 'POST', body: { mesaj, sayfa: location.pathname + location.search } });
          inp.value = '';
          dur.style.color = '#10d97c';
          dur.textContent = '✓ Teşekkürler! Mesajın iletildi.';
          toast('💬 Mesajın yöneticiye iletildi!');
        } catch (e) {
          dur.style.color = '#fb7185';
          dur.textContent = e.message || 'Gönderilemedi.';
        } finally {
          btn.disabled = false;
          btn.textContent = 'Gönder';
        }
      };
    }

    fab.onclick = () => {
      cizGovde();
      panel.classList.toggle('acik');
    };
    document.getElementById('wl-yk-kapat').onclick = () => panel.classList.remove('acik');
  }

  window.WL = {
    REELS_KAYIT_KEY,
    api,
    esc,
    capTr,
    sayiBicim,
    tipEtiket,
    kartHtml,
    toast,
    jetonAl,
    jetonYaz,
    kulYaz,
    kullaniciAl: () => _kullanici,
    proMu,
    gezildiMi: (id) => _gezilenSet.has(id),
    gezdimDegistir,
    lightboxAc,
    kullaniciDinle: (fn) => _dinleyiciler.push(fn),
  };

  // ── Gorunur Dunya & Gezi Arka Plan Efektleri (Kure, Ucus Rotalari, Pusula, Aurora) ──
  function efektSahnesiKur() {
    if (document.getElementById('wl-efekt-sahne')) return;
    const sahne = document.createElement('div');
    sahne.id = 'wl-efekt-sahne';
    sahne.className = 'wl-efekt-sahne';
    sahne.setAttribute('aria-hidden', 'true');
    sahne.innerHTML = `
      <div class="wl-aurora"><span></span><span></span><span></span></div>
      <div class="wl-atlas-izgara"></div>
      <svg class="wl-kure-bg" viewBox="0 0 400 400" fill="none">
        <defs>
          <radialGradient id="wlKureParla" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.22"/>
            <stop offset="70%" stop-color="#0284c7" stop-opacity="0.08"/>
            <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="185" fill="url(#wlKureParla)"/>
        <g class="wl-kure-donen" stroke="#38bdf8" stroke-opacity="0.26" stroke-width="1.2">
          <circle cx="200" cy="200" r="165"/>
          <ellipse cx="200" cy="200" rx="165" ry="52"/>
          <ellipse cx="200" cy="200" rx="165" ry="112"/>
          <ellipse cx="200" cy="200" rx="58" ry="165"/>
          <ellipse cx="200" cy="200" rx="118" ry="165"/>
          <line x1="35" y1="200" x2="365" y2="200"/>
          <line x1="200" y1="35" x2="200" y2="365"/>
        </g>
        <circle cx="200" cy="200" r="180" stroke="#e8c660" stroke-opacity="0.28" stroke-width="1.3" stroke-dasharray="6 10" class="wl-yorunge-donen"/>
      </svg>
      <svg class="wl-pusula-bg" viewBox="0 0 220 220" fill="none">
        <circle cx="110" cy="110" r="96" stroke="#e8c660" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="3 6"/>
        <circle cx="110" cy="110" r="72" stroke="#22d3ee" stroke-opacity="0.2" stroke-width="1"/>
        <g class="wl-pusula-igne">
          <polygon points="110,20 122,110 110,126 98,110" fill="#e8c660" fill-opacity="0.28"/>
          <polygon points="110,200 122,110 110,94 98,110" fill="#22d3ee" fill-opacity="0.22"/>
          <polygon points="20,110 110,98 126,110 110,122" fill="#38bdf8" fill-opacity="0.16"/>
          <polygon points="200,110 110,98 94,110 110,122" fill="#38bdf8" fill-opacity="0.16"/>
          <circle cx="110" cy="110" r="7" fill="#e8c660" fill-opacity="0.5"/>
        </g>
      </svg>
      <svg class="wl-rota-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        <path id="wlRota1" class="wl-rota-cizgi" d="M -40,680 Q 380,260 760,420 T 1500,190" stroke="#22d3ee" stroke-opacity="0.32" stroke-width="1.8" stroke-dasharray="8 10"/>
        <path id="wlRota2" class="wl-rota-cizgi wl-rota-cizgi-2" d="M -60,260 Q 420,580 900,280 T 1520,560" stroke="#e8c660" stroke-opacity="0.26" stroke-width="1.6" stroke-dasharray="6 12"/>
        <g fill="#67e8f9">
          <circle r="4"><animateMotion dur="22s" repeatCount="indefinite"><mpath href="#wlRota1"/></animateMotion></circle>
          <circle r="9" fill-opacity="0.25"><animateMotion dur="22s" repeatCount="indefinite"><mpath href="#wlRota1"/></animateMotion></circle>
        </g>
        <g fill="#fde68a">
          <circle r="3.5"><animateMotion dur="28s" repeatCount="indefinite"><mpath href="#wlRota2"/></animateMotion></circle>
          <circle r="8" fill-opacity="0.22"><animateMotion dur="28s" repeatCount="indefinite"><mpath href="#wlRota2"/></animateMotion></circle>
        </g>
        <circle class="wl-pin-nabiz" cx="290" cy="430" r="3.5" fill="#67e8f9"/>
        <circle class="wl-pin-nabiz" cx="760" cy="420" r="4" fill="#fde68a" style="animation-delay:1.2s"/>
        <circle class="wl-pin-nabiz" cx="1140" cy="295" r="3.5" fill="#67e8f9" style="animation-delay:2.4s"/>
        <circle class="wl-pin-nabiz" cx="510" cy="410" r="3" fill="#fde68a" style="animation-delay:3.1s"/>
        <circle class="wl-pin-nabiz" cx="980" cy="390" r="3.5" fill="#22d3ee" style="animation-delay:0.7s"/>
      </svg>
    `;
    document.body.prepend(sahne);
  }

  document.addEventListener('DOMContentLoaded', () => {
    efektSahnesiKur();
    navKur();
    aiWidgetKur();
    yorumKutusuKur();
    oturumKontrol();
  });
})();

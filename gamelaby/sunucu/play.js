// sunucu/play.js — Google Play satın alma doğrulaması
//
// ⚠️ TEK ÖDEME YOLU (25 Ekim 2026). Web sitesinde iyzico/PayTR YOK;
// satın alma yalnızca Android uygulamasında (Google Play Faturalandırma).
// Bu dosya, uygulamadan gelen `purchaseToken`ı Google'a SORAR. Pro yalnızca
// Google "bu satın alma geçerli" dediğinde yazılır.
//
// ═══ GÜVENLİK MODELİ ═════════════════════════════════════════════════════
// İstemciye ASLA güvenilmez. Uygulama "ben Pro aldım" diyebilir; sunucu
// yalnızca kendi servis hesabıyla Play Developer API'ye sorduğu cevaba bakar.
// Dört kapı:
//   1) purchaseState === 0 (PURCHASED) — abonelikte abonelikDurumu AKTİF,
//   2) purchaseToken daha önce BAŞKA bir hesaba bağlanmamış (UNIQUE),
//   3) ürün kimliği bizim beklediğimiz ürünlerden biri,
//   4) Pro bitişi Google'ın verdiği tarihten gelir (biz uydurmayız).
//
// ═══ ORTAM DEĞİŞKENLERİ (Render paneli) ══════════════════════════════════
//   GOOGLE_PLAY_SA_JSON  — servis hesabı JSON'u (TEK SATIR; aşağıya bak)
//   GOOGLE_PLAY_PAKET    — uygulama kimliği, ör. com.fraden.cinelaby
//   PLAY_URUN_ABONELIK   — abonelik ürün kimliği, ör. cinelaby_pro_yillik
//   PLAY_URUN_TEK        — tek seferlik ürün kimliği (opsiyonel)
//
// Anahtarlar yoksa uçlar 404 `play_hazir_degil` döner → deploy kırılmaz.
//
// ⚠️ NEDEN googleapis PAKETİ YOK: tek iş için onlarca MB bağımlılık ve
//    kendi güncelleme zinciri gelir. İhtiyacımız olan tek şey imzalı JWT →
//    erişim jetonu → iki REST çağrısı. Node 18+ `fetch` + `crypto` yeter.
//
// ⚠️ SERVİS HESABI JSON'U NEDEN TEK SATIR: Render'da çok satırlı değer
//    kopyalarken satır sonları bozulur ve JSON parse edilemez (bkz.
//    [[cinemaze-render-env-tuzagi]] — env'in servise ulaşmama tuzağı).
//    Panelde `{"type":"service_account",...}` tek parça yapıştırılır.
//    Alternatif: GOOGLE_PLAY_SA_DOSYA ile bir yolu göstermek.

const crypto = require('crypto');
const vt = require('./veritabani');
const { istemciIp } = require('./ip');

const KAPSAM = 'https://www.googleapis.com/auth/androidpublisher';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';

const HIZ_PENCERE_MS = 60 * 1000;
const HIZ_EN_COK = 10;          // kullanıcı başına dakikada 10 doğrulama
const hizKayit = new Map();

function hizAsildi(anahtar) {
  const simdi = Date.now();
  const liste = (hizKayit.get(anahtar) || []).filter((t) => simdi - t < HIZ_PENCERE_MS);
  liste.push(simdi);
  hizKayit.set(anahtar, liste);
  if (hizKayit.size > 2000) {
    for (const [k, v] of hizKayit) {
      if (!v.some((t) => simdi - t < HIZ_PENCERE_MS)) hizKayit.delete(k);
    }
  }
  return liste.length > HIZ_EN_COK;
}

// Ortam her çağrıda okunur (afis.js dersi: module yüklenirken sabitleme).
function ortam(ad) {
  const v = process.env[ad];
  return (typeof v === 'string' && v.trim()) ? v.trim() : '';
}

function ayar() {
  let sa = null;
  const ham = ortam('GOOGLE_PLAY_SA_JSON');
  if (ham) {
    try { sa = JSON.parse(ham); } catch (e) {
      console.log('play: GOOGLE_PLAY_SA_JSON JSON degil — ' + (e && e.message));
    }
  }
  return {
    sa: sa,
    paket: ortam('GOOGLE_PLAY_PAKET'),
    abonelik: ortam('PLAY_URUN_ABONELIK'),
    tek: ortam('PLAY_URUN_TEK'),
  };
}

function hazirMi() {
  const a = ayar();
  return !!(a.sa && a.sa.client_email && a.sa.private_key && a.paket &&
    (a.abonelik || a.tek));
}

function gelSekli(res, kod, hata, ek) {
  return res.status(kod).json(Object.assign({ hata: hata }, ek || {}));
}

// ── Erişim jetonu (servis hesabı → OAuth2) ────────────────────────────────
// JWT imzası RS256; `crypto.createSign` ile private_key'den. Önbellek:
// jetonun `expires_in` süresinden 60 sn önce yenilenir.
let onbellek = { jeton: null, son: 0 };

async function erisimJetonu(sa) {
  const simdi = Math.floor(Date.now() / 1000);
  if (onbellek.jeton && onbellek.son > simdi + 60) return onbellek.jeton;

  const bas = {
    iss: sa.client_email,
    scope: KAPSAM,
    aud: TOKEN_URL,
    iat: simdi,
    exp: simdi + 3600,
  };
  const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8')
    .toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const imzalanacak = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64(bas);

  let imza;
  try {
    imza = crypto.createSign('RSA-SHA256').update(imzalanacak)
      .sign(sa.private_key, 'base64')
      .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  } catch (e) {
    console.log('play: ozel anahtar imzalanamadi — ' + (e && e.message));
    return null;
  }

  const govde = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: imzalanacak + '.' + imza,
  });

  let y;
  try {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: govde.toString(),
    });
    y = await r.json();
  } catch (e) {
    console.log('play: token istegi — ' + (e && e.message));
    return null;
  }
  if (!y || !y.access_token) {
    console.log('play: token alinamadi — ' + ((y && (y.error_description || y.error)) || '?'));
    return null;
  }
  onbellek = { jeton: y.access_token, son: simdi + (Number(y.expires_in) || 3600) };
  return onbellek.jeton;
}

async function cagir(jeton, yol, secenek) {
  const r = await fetch(API + yol, Object.assign({
    headers: {
      'Authorization': 'Bearer ' + jeton,
      'Content-Type': 'application/json',
    },
  }, secenek || {}));
  const metin = await r.text();
  let govde = null;
  try { govde = metin ? JSON.parse(metin) : null; } catch (_) { govde = { ham: metin.slice(0, 300) }; }
  return { kod: r.status, govde: govde };
}

// ── Abonelik yorumlama ────────────────────────────────────────────────────
// subscriptionsv2 `subscriptionState` değerleri. Yalnızca ACTIVE ve
// IN_GRACE_PERIOD "hâlâ erişim var" sayılır: grace döneminde Google kartı
// yeniden dener, kullanıcı mağdur edilmez. ON_HOLD/PAUSED/CANCELED'ta
// erişim yoktur (Google'ın kendi kuralı).
const ERISIM_VAR = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'];

function abonelikYorumla(g) {
  const durum = String((g && g.subscriptionState) || '');
  const cizgi = g && Array.isArray(g.lineItems) && g.lineItems[0];
  // Bitiş: lineItems[].expiryTime (ISO). Süresiz değil — abonelik yenilenir.
  const bitisStr = (cizgi && (cizgi.expiryTime || cizgi.expiry_time)) || null;
  const bitis = bitisStr ? new Date(bitisStr) : null;

  let sonuc;
  if (ERISIM_VAR.indexOf(durum) >= 0) sonuc = 'aktif';
  else if (/ON_HOLD|PAUSED|PENDING|CANCELED|EXPIRED/.test(durum)) sonuc = 'iptal';
  else sonuc = 'beklemede';

  // Aktif bile olsa bitiş geçmişse erişim yok (Google gecikmeli olabilir).
  if (sonuc === 'aktif' && bitis && bitis <= new Date()) sonuc = 'iptal';

  return { durum: sonuc, bitis: bitis, urun: (cizgi && cizgi.productId) || null,
    hamDurum: durum, autoRenew: !!(g && g.autoRenewingPlan) };
}

// ── Uçlar ─────────────────────────────────────────────────────────────────

// GET /api/play/durum — uygulama "ödeme kurulu mu" sorar (giriş gerekmez)
async function durum(req, res) {
  const a = ayar();
  return res.json({
    hazir: hazirMi(),
    paket: a.paket || null,
    urunler: { abonelik: a.abonelik || null, tek: a.tek || null },
  });
}

// POST /api/play/dogrula  { purchaseToken, urun }  — GİRİŞ ZORUNLU
// Uygulama satın alma sonrası bunu çağırır. Pro burada açılır.
async function dogrula(req, res) {
  if (!hazirMi()) return gelSekli(res, 404, 'play_hazir_degil');

  const kullaniciId = req.kullanici.alt;
  if (hizAsildi('p' + kullaniciId) || hizAsildi('i' + istemciIp(req))) {
    return gelSekli(res, 429, 'cok_fazla_deneme');
  }

  const b = req.body || {};
  const token = String(b.purchaseToken || b.token || '').trim();
  if (!token || token.length > 4000) return gelSekli(res, 400, 'token_yok');

  const a = ayar();
  const istenenUrun = String(b.urun || a.abonelik || a.tek || '').trim();

  // Ürün kimliği BİZİM listemizden olmalı — istemcinin seçtiği keyfi değer
  // Play'e sorulmaz (yoksa başka uygulamanın ürününü deneyebilirdi).
  const urunler = [a.abonelik, a.tek].filter(Boolean);
  if (urunler.indexOf(istenenUrun) < 0) return gelSekli(res, 400, 'gecersiz_urun');
  const abonelikMi = (istenenUrun === a.abonelik);

  // 1) Aynı jeton başka hesaba bağlı mı? (UNIQUE + açık kontrol:
  //    daha anlaşılır hata dönmek için)
  try {
    const varMi = await vt.sorgu(
      'SELECT kullanici_id, durum FROM play_satinalmalar WHERE purchase_token = $1',
      [token]);
    const s = varMi.rows[0];
    if (s && Number(s.kullanici_id) !== Number(kullaniciId)) {
      return gelSekli(res, 409, 'baska_hesaba_bagli');
    }
    if (s && s.durum === 'aktif') {
      // Yeniden gönderim: Pro zaten açık, Play'e tekrar sormaya gerek yok
      // (ama bitiş tarihini tazelemek için aşağıdaki akış yine çalışır).
    }
  } catch (e) {
    console.log('play.dogrula: sorgu — ' + (e && e.message));
    return gelSekli(res, 500, 'sorgu_hatasi');
  }

  // 2) Google'a sor — KENDİ servis hesabımızla.
  const jeton = await erisimJetonu(a.sa);
  if (!jeton) return gelSekli(res, 502, 'play_ulasilamadi');

  let sonuc, ham;
  if (abonelikMi) {
    const r = await cagir(jeton, '/' + encodeURIComponent(a.paket) +
      '/purchases/subscriptionsv2/tokens/' + encodeURIComponent(token));
    if (r.kod === 404) return gelSekli(res, 400, 'satin_alma_bulunamadi');
    if (r.kod === 401 || r.kod === 403) {
      console.log('play.dogrula: yetki — ' + JSON.stringify(r.govde).slice(0, 200));
      return gelSekli(res, 502, 'play_yetki');
    }
    if (r.kod !== 200 || !r.govde) return gelSekli(res, 502, 'play_hatasi');
    ham = r.govde;
    const y = abonelikYorumla(r.govde);
    if (y.urun && y.urun !== istenenUrun) {
      console.log('play.dogrula: urun uyusmadi (' + y.urun + ' != ' + istenenUrun + ')');
      return gelSekli(res, 400, 'urun_uyusmadi');
    }
    sonuc = y;
  } else {
    const r = await cagir(jeton, '/' + encodeURIComponent(a.paket) +
      '/purchases/products/' + encodeURIComponent(istenenUrun) +
      '/tokens/' + encodeURIComponent(token));
    if (r.kod === 404) return gelSekli(res, 400, 'satin_alma_bulunamadi');
    if (r.kod === 401 || r.kod === 403) return gelSekli(res, 502, 'play_yetki');
    if (r.kod !== 200 || !r.govde) return gelSekli(res, 502, 'play_hatasi');
    ham = r.govde;
    // purchaseState: 0 alındı, 1 iptal, 2 beklemede (ör. yavaş ödeme)
    const ps = Number(r.govde.purchaseState);
    const bitis = ps === 0
      ? new Date(Date.now() + (istemciUrunSuresi(istenenUrun) * 86400000))
      : null;
    sonuc = { durum: ps === 0 ? 'aktif' : (ps === 2 ? 'beklemede' : 'iptal'),
      bitis: bitis, urun: istenenUrun, hamDurum: 'purchaseState=' + ps };
  }

  // 3) Kaydet (UPSERT: aynı jeton tekrar gelirse satır güncellenir).
  try {
    await vt.sorgu(
      'INSERT INTO play_satinalmalar ' +
      '(kullanici_id, purchase_token, urun, durum, bitis, ham_veri, kontrol) ' +
      'VALUES ($1,$2,$3,$4,$5,$6, now()) ' +
      'ON CONFLICT (purchase_token) DO UPDATE SET ' +
      '  durum = EXCLUDED.durum, bitis = EXCLUDED.bitis, ' +
      '  ham_veri = EXCLUDED.ham_veri, kontrol = now()',
      [kullaniciId, token, sonuc.urun || istenenUrun, sonuc.durum,
       sonuc.bitis ? sonuc.bitis.toISOString() : null,
       JSON.stringify(ham).slice(0, 8000)]);
  } catch (e) {
    console.log('play.dogrula: kayit — ' + (e && e.message));
    return gelSekli(res, 500, 'kayit_hatasi');
  }

  // 4) Pro'yu yaz — yalnızca erişim VAR ise.
  if (sonuc.durum === 'aktif' && sonuc.bitis) {
    try {
      await vt.sorgu(
        'UPDATE kullanicilar SET pro = true, ' +
        'pro_baslangic = COALESCE(pro_baslangic, now()), pro_bitis = $1 ' +
        'WHERE id = $2',
        [sonuc.bitis.toISOString(), kullaniciId]);
    } catch (e) {
      console.log('play.dogrula: pro yazma — ' + (e && e.message));
      return gelSekli(res, 500, 'kayit_hatasi');
    }

    // 5) ACKNOWLEDGE — Google, 3 gün içinde onaylanmayan satın almayı
    //    OTOMATİK İADE EDER. Bu yüzden bu çağrı isteğe bağlı değil.
    //    Başarısız olursa Pro'yu GERİ ALMIYORUZ (kullanıcı ödedi); sadece
    //    logluyoruz ve uygulama bir sonraki açılışta tekrar dener.
    if (abonelikMi) {
      const r = await cagir(jeton, '/' + encodeURIComponent(a.paket) +
        '/purchases/subscriptions/' + encodeURIComponent(istenenUrun) +
        '/tokens/' + encodeURIComponent(token) + ':acknowledge', { method: 'POST' });
      if (r.kod !== 200 && r.kod !== 204) {
        console.log('play.dogrula: acknowledge BASARISIZ (' + r.kod + ') — ' +
          JSON.stringify(r.govde).slice(0, 200));
      }
    } else if (Number(ham && ham.acknowledgementState) !== 1) {
      const r = await cagir(jeton, '/' + encodeURIComponent(a.paket) +
        '/purchases/products/' + encodeURIComponent(istenenUrun) +
        '/tokens/' + encodeURIComponent(token) + ':acknowledge', { method: 'POST' });
      if (r.kod !== 200 && r.kod !== 204) {
        console.log('play.dogrula: acknowledge BASARISIZ (' + r.kod + ')');
      }
    }
  }

  // Pro durumunu /api/ben ile aynı biçimde dön (istemci tek yerden okusun).
  return res.json({
    tamam: sonuc.durum === 'aktif',
    pro: sonuc.durum === 'aktif',
    proBitis: sonuc.bitis ? sonuc.bitis.toISOString() : null,
    durum: sonuc.durum,
  });
}

// Tek seferlik ürünün süresi gün cinsinden. Play API tek seferlik ürün için
// bitiş tarihi vermez (ürün süresizdir); biz GameLaby Pro'yu yıllık satıyoruz.
// Ürün kimliğine göre süre: PLAY_URUN_SURESI_GUN (varsayılan 365).
function istemciUrunSuresi() {
  const n = Number(ortam('PLAY_URUN_SURESI_GUN') || 365);
  return (Number.isFinite(n) && n > 0) ? n : 365;
}

module.exports = { durum: durum, dogrula: dogrula, hazirMi: hazirMi };

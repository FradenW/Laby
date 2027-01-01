// sunucu/uclar/laby-ortak.js — Ortak Laby Hesabi, Toplam Seviye, SSO & Laby Pro (300 TL/ay)
//
// Tum Laby siteleri (CineLaby, TVLaby, GameLaby ve gelecek siteler) ayni PostgreSQL
// veritabanindaki `laby_ortak` semasini paylasir. Boylece:
//   1) Kullanici tek bir Laby hesabiyla tum sitelere tekrar kayit olmadan girer.
//   2) Laby ana sayfasinda tum sitelerdeki quiz seviyelerinin TOPLAMI gorunur.
//   3) Laby Pro (aylik 300 TL) alan kullanici tum Laby sitelerinde otomatik Pro olur.
//   4) Laby ana sayfasindan alt sitelere gecerken tek kullanimlik SSO koduyla otomatik giris yapilir.

const crypto = require('crypto');
const veritabani = require('../veritabani');
const sifre = require('../sifre');
const jeton = require('../jeton');
const quizMod = require('./quiz');

const YONETICI_KADI = 'Fraden';
const KADI_DESENI = /^[a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+$/;

const SITE_BILGI = [
  { site: 'cinelaby',  ad: 'CineLaby',  renk: '#40a9ff', url: 'https://cinemaze.onrender.com' },
  { site: 'tvlaby',    ad: 'TVLaby',    renk: '#ff4769', url: 'https://tvlaby.onrender.com' },
  { site: 'gamelaby',  ad: 'GameLaby',  renk: '#ffb454', url: 'https://gamelaby.onrender.com' },
  { site: 'musiclaby', ad: 'MusicLaby', renk: '#10d97c', url: 'https://musiclaby.onrender.com' },
];

const IZINLI_ORIGIN_RE = /^https?:\/\/(localhost(:\d+)?|127\.0\.0\.1(:\d+)?|[a-z0-9-]+\.onrender\.com)$/i;

function cinsiyetNorm(c) {
  const v = String(c || '').trim().toLowerCase();
  if (v === 'erkek' || v === 'kadin') return v;
  return 'notr';
}

function normalle(ad) {
  return String(ad || '').trim().toLocaleLowerCase('tr');
}

function yoneticiMi(kadi, flag) {
  return !!flag || (!!kadi && normalle(kadi) === normalle(YONETICI_KADI));
}

// ── CORS (Laby Portal -> alt site API cagrilari icin) ────────────────────
function corsAraKatman(req, res, next) {
  const origin = req.headers.origin;
  if (origin && IZINLI_ORIGIN_RE.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
}

// ── Ortak veritabani havuzu (TVLaby/MusicLaby ayri DB kullaniyorsa laby_ortak ortak DATABASE_URL'de kalir) ──
let ortakHavuz = null;
function ortakSorgu(sql, params) {
  const siteUrl = process.env.DATABASE_URL_TVLABY || process.env.DATABASE_URL_CINELABY;
  const ortakUrl = process.env.DATABASE_URL;
  if (siteUrl && ortakUrl && siteUrl !== ortakUrl && process.env.CINEMAZE_TEST !== '1') {
    if (!ortakHavuz) {
      const { Pool } = require('pg');
      const yerelMi = /localhost|127\.0\.0\.1/.test(ortakUrl);
      ortakHavuz = new Pool({
        connectionString: ortakUrl,
        ssl: yerelMi ? false : { rejectUnauthorized: false },
        max: 2,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 25000,
      });
      ortakHavuz.on('error', function (e) { console.error('[laby-ortak havuz]', e.message); });
    }
    return ortakHavuz.query(sql, params);
  }
  return veritabani.sorgu(sql, params);
}

// ── Ortak sema (idempotent, ilk istekte bir kez kurulur) ─────────────────
let ortakHazirSoz = null;

function ortakSemaHazirla() {
  if (ortakHazirSoz) return ortakHazirSoz;
  ortakHazirSoz = (async function () {
    await ortakSorgu('CREATE SCHEMA IF NOT EXISTS laby_ortak');
    await ortakSorgu(`
      CREATE TABLE IF NOT EXISTS laby_ortak.hesaplar (
        id             SERIAL PRIMARY KEY,
        kadi           TEXT NOT NULL,
        kadi_normal    TEXT NOT NULL UNIQUE,
        sifre_hash     TEXT NOT NULL,
        laby_pro       BOOLEAN NOT NULL DEFAULT false,
        laby_pro_bitis TIMESTAMPTZ,
        olusturma      TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await ortakSorgu(`
      ALTER TABLE laby_ortak.hesaplar ADD COLUMN IF NOT EXISTS cinsiyet TEXT NOT NULL DEFAULT 'notr'
    `);
    await ortakSorgu(`
      CREATE TABLE IF NOT EXISTS laby_ortak.site_xp (
        kadi_normal TEXT NOT NULL,
        site        TEXT NOT NULL,
        xp          INTEGER NOT NULL DEFAULT 0,
        level       INTEGER NOT NULL DEFAULT 1,
        quiz_seri   INTEGER NOT NULL DEFAULT 0,
        guncelleme  TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (kadi_normal, site)
      )
    `);
    await ortakSorgu(`
      CREATE TABLE IF NOT EXISTS laby_ortak.sso_jetonlar (
        kod          TEXT PRIMARY KEY,
        kadi         TEXT NOT NULL,
        kadi_normal  TEXT NOT NULL,
        son_kullanma TIMESTAMPTZ NOT NULL
      )
    `);
  })().catch(function (e) {
    ortakHazirSoz = null;
    throw e;
  });
  return ortakHazirSoz;
}

// ── Yardimcilar (kimlik.js & quiz.js tarafindan kullanilir) ──────────────
async function hesapSenkronla(kadi, kadiNormal, sifreHash, cinsiyet) {
  try {
    await ortakSemaHazirla();
    await ortakSorgu(
      `INSERT INTO laby_ortak.hesaplar (kadi, kadi_normal, sifre_hash, cinsiyet)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (kadi_normal) DO NOTHING`,
      [kadi, kadiNormal, sifreHash, cinsiyetNorm(cinsiyet)]
    );
  } catch (e) {
    console.warn('[laby-ortak] hesapSenkronla uyari:', e.message);
  }
}

async function ortakHesapBul(kadiNormal) {
  try {
    await ortakSemaHazirla();
    const r = await ortakSorgu(
      'SELECT id, kadi, kadi_normal, sifre_hash, laby_pro, laby_pro_bitis, COALESCE(cinsiyet, \'notr\') AS cinsiyet FROM laby_ortak.hesaplar WHERE kadi_normal = $1',
      [kadiNormal]
    );
    return r.rows[0] || null;
  } catch (_) {
    return null;
  }
}

const PRO_ONBELLEK = new Map(); // kadiNormal -> { d, t }
const PRO_ONBELLEK_MS = 5 * 60 * 1000;

async function labyProAktifMi(kadiNormal) {
  const cached = PRO_ONBELLEK.get(kadiNormal);
  if (cached && Date.now() - cached.t < PRO_ONBELLEK_MS) return cached.d;
  try {
    await ortakSemaHazirla();
    const r = await ortakSorgu(
      'SELECT laby_pro, laby_pro_bitis FROM laby_ortak.hesaplar WHERE kadi_normal = $1',
      [kadiNormal]
    );
    const row = r.rows[0];
    const aktif = !!(row && row.laby_pro && (!row.laby_pro_bitis || new Date(row.laby_pro_bitis) > new Date()));
    PRO_ONBELLEK.set(kadiNormal, { d: aktif, t: Date.now() });
    return aktif;
  } catch (_) {
    return false;
  }
}

async function siteXpYaz(kadiNormal, siteKey, xp, level, seri) {
  if (!kadiNormal || !siteKey) return;
  try {
    await ortakSemaHazirla();
    await ortakSorgu(
      `INSERT INTO laby_ortak.site_xp (kadi_normal, site, xp, level, quiz_seri, guncelleme)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (kadi_normal, site)
       DO UPDATE SET xp = EXCLUDED.xp, level = EXCLUDED.level, quiz_seri = EXCLUDED.quiz_seri, guncelleme = now()`,
      [kadiNormal, siteKey, Math.max(0, Number(xp) || 0), Math.max(1, Number(level) || 1), Math.max(0, Number(seri) || 0)]
    );
  } catch (e) {
    console.warn('[laby-ortak] siteXpYaz uyari:', e.message);
  }
}

async function yerelKullaniciSagla(kadi, kadiNormal, sifreHash, cinsiyet) {
  const varMi = await veritabani.sorgu(
    'SELECT id, kadi, yonetici, xp, quiz_seri, COALESCE(cinsiyet, \'notr\') AS cinsiyet FROM kullanicilar WHERE kadi_normal = $1',
    [kadiNormal]
  );
  const c = cinsiyetNorm(cinsiyet);
  if (varMi.rows.length) {
    if (c !== 'notr' && varMi.rows[0].cinsiyet !== c) {
      await veritabani.sorgu('UPDATE kullanicilar SET cinsiyet = $1 WHERE id = $2', [c, varMi.rows[0].id]).catch(function () {});
      varMi.rows[0].cinsiyet = c;
    }
    return varMi.rows[0];
  }
  const ek = await veritabani.sorgu(
    'INSERT INTO kullanicilar (kadi, kadi_normal, sifre_hash, cinsiyet) VALUES ($1, $2, $3, $4) RETURNING id, kadi, yonetici, xp, quiz_seri, cinsiyet',
    [kadi, kadiNormal, sifreHash, c]
  );
  return ek.rows[0];
}

async function cinsiyetGuncelle(kadiNormal, cinsiyet) {
  const c = cinsiyetNorm(cinsiyet);
  try {
    await ortakSemaHazirla();
    await ortakSorgu('UPDATE laby_ortak.hesaplar SET cinsiyet = $1 WHERE kadi_normal = $2', [c, kadiNormal]);
  } catch (e) {
    console.warn('[laby-ortak] cinsiyetGuncelle uyari:', e.message);
  }
  try {
    await veritabani.sorgu('UPDATE kullanicilar SET cinsiyet = $1 WHERE kadi_normal = $2', [c, kadiNormal]);
  } catch (_) {}
  return c;
}

async function toplamProfilOlustur(kadi, kadiNormal) {
  await ortakSemaHazirla();
  // Once bu sitenin guncel XP'sini ortak tabloya senkronla
  try {
    const yer = await veritabani.sorgu('SELECT xp, quiz_seri FROM kullanicilar WHERE kadi_normal = $1', [kadiNormal]);
    if (yer.rows.length) {
      const sKey = quizMod.siteAnahtari();
      const sev = quizMod.seviyeHesapla(yer.rows[0].xp || 0, sKey);
      await siteXpYaz(kadiNormal, sKey, sev.xp, sev.level, Number(yer.rows[0].quiz_seri) || 0);
    }
  } catch (_) {}

  const [hesapR, xpR] = await Promise.all([
    ortakSorgu(
      'SELECT kadi, laby_pro, laby_pro_bitis, COALESCE(cinsiyet, \'notr\') AS cinsiyet, olusturma FROM laby_ortak.hesaplar WHERE kadi_normal = $1',
      [kadiNormal]
    ),
    ortakSorgu(
      'SELECT site, xp, level, quiz_seri FROM laby_ortak.site_xp WHERE kadi_normal = $1',
      [kadiNormal]
    ),
  ]);

  const xpHarita = {};
  for (const row of xpR.rows) {
    xpHarita[row.site] = {
      xp: Number(row.xp) || 0,
      level: Math.max(1, Number(row.level) || 1),
      seri: Number(row.quiz_seri) || 0,
    };
  }

  // Bilinen 3 site + gelecekte eklenebilecek tum siteler
  const hPre = hesapR.rows[0];
  const cinsiyet = cinsiyetNorm(hPre && hPre.cinsiyet);
  const bilinenSet = new Set(SITE_BILGI.map(s => s.site));
  const siteler = SITE_BILGI.map(function (s) {
    const kay = xpHarita[s.site] || { xp: 0, level: 1, seri: 0 };
    const sev = quizMod.seviyeHesapla(kay.xp, s.site, cinsiyet);
    return {
      site: s.site,
      ad: s.ad,
      renk: s.renk,
      url: s.url,
      xp: sev.xp,
      level: sev.level,
      levelAd: sev.levelAd,
      seviyeIciXp: sev.seviyeIciXp,
      sonrakiSeviyeXp: sev.sonrakiSeviyeXp,
      yuzde: sev.yuzde,
      seri: kay.seri,
    };
  });

  // Gelecekte yeni bir Laby sitesi eklendiginde otomatik toplama dahil olur!
  for (const row of xpR.rows) {
    if (bilinenSet.has(row.site)) continue;
    const sev = quizMod.seviyeHesapla(row.xp, row.site, cinsiyet);
    siteler.push({
      site: row.site,
      ad: row.site,
      renk: '#7c5cff',
      url: '#',
      xp: sev.xp,
      level: sev.level,
      levelAd: sev.levelAd,
      seviyeIciXp: sev.seviyeIciXp,
      sonrakiSeviyeXp: sev.sonrakiSeviyeXp,
      yuzde: sev.yuzde,
      seri: Number(row.quiz_seri) || 0,
    });
  }

  const toplamLevel = siteler.reduce(function (t, s) { return t + s.level; }, 0);
  const toplamXp = siteler.reduce(function (t, s) { return t + s.xp; }, 0);
  const h = hesapR.rows[0];
  const yonetici = yoneticiMi(kadi, false);
  const labyPro = yonetici || !!(h && h.laby_pro && (!h.laby_pro_bitis || new Date(h.laby_pro_bitis) > new Date()));

  return {
    kadi: (h && h.kadi) || kadi,
    cinsiyet: cinsiyet,
    labyPro: labyPro,
    labyProBitis: (h && h.laby_pro_bitis) || null,
    yonetici: yonetici,
    toplamLevel: toplamLevel,
    toplamXp: toplamXp,
    siteler: siteler,
    fiyatlar: {
      tekSiteAylik: 140,
      labyProAylik: 300,
    },
  };
}

// ── POST /api/laby/kayit ─────────────────────────────────────────────────
async function labyKayit(req, res) {
  await ortakSemaHazirla();
  const govde = req.body || {};
  const kadi = typeof govde.kullanici_adi === 'string' ? govde.kullanici_adi.trim() : '';
  const sif = govde.sifre;

  if (kadi.length < 3) return res.status(400).json({ hata: 'kullanici_adi_kisa' });
  if (kadi.length > 32) return res.status(400).json({ hata: 'kullanici_adi_uzun' });
  if (!KADI_DESENI.test(kadi)) return res.status(400).json({ hata: 'kullanici_adi_gecersiz' });
  const sifK = sifre.sifreGecerliMi(sif);
  if (!sifK.uygun) return res.status(400).json({ hata: sifK.hata });

  const kadiNormal = normalle(kadi);
  const [ortakVar, yerelVar] = await Promise.all([
    ortakSorgu('SELECT id FROM laby_ortak.hesaplar WHERE kadi_normal = $1', [kadiNormal]),
    veritabani.sorgu('SELECT id FROM kullanicilar WHERE kadi_normal = $1', [kadiNormal]),
  ]);
  if (ortakVar.rows.length || yerelVar.rows.length) {
    return res.status(409).json({ hata: 'kullanici_adi_alindi' });
  }

  const cinsiyet = cinsiyetNorm(govde.cinsiyet);
  const hash = await sifre.hashle(sif);
  await ortakSorgu(
    'INSERT INTO laby_ortak.hesaplar (kadi, kadi_normal, sifre_hash, cinsiyet) VALUES ($1, $2, $3, $4)',
    [kadi, kadiNormal, hash, cinsiyet]
  );
  const kul = await yerelKullaniciSagla(kadi, kadiNormal, hash, cinsiyet);
  const t = jeton.uret({ alt: kul.id, kadi: kul.kadi });
  const hesap = await toplamProfilOlustur(kul.kadi, kadiNormal);
  return res.status(201).json({ jeton: t, hesap: hesap });
}

// ── POST /api/laby/giris ─────────────────────────────────────────────────
async function labyGiris(req, res) {
  await ortakSemaHazirla();
  const govde = req.body || {};
  const ad = typeof govde.kullanici_adi === 'string' ? govde.kullanici_adi.trim() : '';
  const sif = govde.sifre;
  const GENEL_HATA = { hata: 'kullanici_adi_veya_sifre_hatali' };
  if (!ad || typeof sif !== 'string') return res.status(400).json(GENEL_HATA);

  const kadiNormal = normalle(ad);
  let kaynak = await ortakHesapBul(kadiNormal);

  if (!kaynak) {
    const yr = await veritabani.sorgu('SELECT id, kadi, sifre_hash FROM kullanicilar WHERE kadi_normal = $1', [kadiNormal]);
    if (yr.rows.length) {
      kaynak = { kadi: yr.rows[0].kadi, kadi_normal: kadiNormal, sifre_hash: yr.rows[0].sifre_hash };
    }
  }
  if (!kaynak) {
    await sifre.dogrula(sif, 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
    return res.status(401).json(GENEL_HATA);
  }
  const ok = await sifre.dogrula(sif, kaynak.sifre_hash);
  if (!ok) return res.status(401).json(GENEL_HATA);

  await hesapSenkronla(kaynak.kadi, kadiNormal, kaynak.sifre_hash, kaynak.cinsiyet);
  const kul = await yerelKullaniciSagla(kaynak.kadi, kadiNormal, kaynak.sifre_hash, kaynak.cinsiyet);
  const t = jeton.uret({ alt: kul.id, kadi: kul.kadi });
  const hesap = await toplamProfilOlustur(kul.kadi, kadiNormal);
  return res.json({ jeton: t, hesap: hesap });
}

// ── GET /api/laby/hesap ──────────────────────────────────────────────────
async function labyHesap(req, res) {
  const kulR = await veritabani.sorgu('SELECT kadi, kadi_normal, sifre_hash FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
  if (!kulR.rows.length) return res.status(401).json({ hata: 'oturum_yok' });
  const r = kulR.rows[0];
  await hesapSenkronla(r.kadi, r.kadi_normal, r.sifre_hash);
  const hesap = await toplamProfilOlustur(r.kadi, r.kadi_normal);
  return res.json({ hesap: hesap });
}

// ── POST /api/laby/sso-olustur ───────────────────────────────────────────
async function ssoOlustur(req, res) {
  await ortakSemaHazirla();
  const kulR = await veritabani.sorgu('SELECT kadi, kadi_normal, sifre_hash FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
  if (!kulR.rows.length) return res.status(401).json({ hata: 'oturum_yok' });
  const r = kulR.rows[0];
  await hesapSenkronla(r.kadi, r.kadi_normal, r.sifre_hash);

  const kod = crypto.randomBytes(24).toString('base64url');
  const son = new Date(Date.now() + 90 * 1000); // 90 saniye gecerli, tek kullanimlik
  await ortakSorgu(
    'INSERT INTO laby_ortak.sso_jetonlar (kod, kadi, kadi_normal, son_kullanma) VALUES ($1, $2, $3, $4)',
    [kod, r.kadi, r.kadi_normal, son]
  );
  // Suresi dolan eski jetonlari sessizce temizle
  ortakSorgu('DELETE FROM laby_ortak.sso_jetonlar WHERE son_kullanma < now()').catch(function () {});
  return res.json({ kod: kod });
}

// ── POST /api/laby/sso-giris ─────────────────────────────────────────────
async function ssoGiris(req, res) {
  await ortakSemaHazirla();
  const kod = req.body && typeof req.body.kod === 'string' ? req.body.kod.trim() : '';
  if (!kod || kod.length < 16) return res.status(400).json({ hata: 'gecersiz_sso' });

  const r = await ortakSorgu(
    'DELETE FROM laby_ortak.sso_jetonlar WHERE kod = $1 AND son_kullanma > now() RETURNING kadi, kadi_normal',
    [kod]
  );
  if (!r.rows.length) return res.status(401).json({ hata: 'sso_suresi_doldu' });
  const { kadi, kadi_normal } = r.rows[0];
  const ortak = await ortakHesapBul(kadi_normal);
  if (!ortak) return res.status(401).json({ hata: 'hesap_bulunamadi' });

  const kul = await yerelKullaniciSagla(ortak.kadi, kadi_normal, ortak.sifre_hash, ortak.cinsiyet);
  const t = jeton.uret({ alt: kul.id, kadi: kul.kadi });
  return res.json({ jeton: t, kullanici: { id: kul.id, kadi: kul.kadi, cinsiyet: cinsiyetNorm(ortak.cinsiyet || kul.cinsiyet), yonetici: yoneticiMi(kul.kadi, kul.yonetici) } });
}

// ── POST /api/laby/cinsiyet ──────────────────────────────────────────────
async function labyCinsiyet(req, res) {
  const kulR = await veritabani.sorgu('SELECT kadi, kadi_normal, sifre_hash FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
  if (!kulR.rows.length) return res.status(401).json({ hata: 'oturum_yok' });
  const r = kulR.rows[0];
  const c = cinsiyetNorm(req.body && req.body.cinsiyet);
  await hesapSenkronla(r.kadi, r.kadi_normal, r.sifre_hash, c);
  await cinsiyetGuncelle(r.kadi_normal, c);
  const hesap = await toplamProfilOlustur(r.kadi, r.kadi_normal);
  return res.json({ cinsiyet: c, hesap: hesap });
}

module.exports = {
  cinsiyetNorm: cinsiyetNorm,
  cinsiyetGuncelle: cinsiyetGuncelle,
  labyCinsiyet: labyCinsiyet,
  corsAraKatman: corsAraKatman,
  ortakSemaHazirla: ortakSemaHazirla,
  hesapSenkronla: hesapSenkronla,
  ortakHesapBul: ortakHesapBul,
  labyProAktifMi: labyProAktifMi,
  siteXpYaz: siteXpYaz,
  yerelKullaniciSagla: yerelKullaniciSagla,
  labyKayit: labyKayit,
  labyGiris: labyGiris,
  labyHesap: labyHesap,
  ssoOlustur: ssoOlustur,
  ssoGiris: ssoGiris,
};

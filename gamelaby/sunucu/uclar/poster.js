// sunucu/uclar/poster.js — Ultra-Hizli Pro Alternatif Poster Secici (Yalnizca Farkli Gorseller)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const veritabani = require('../veritabani');
const filmler = require('../filmler');
const quizMod = require('./quiz');
const labyOrtak = require('./laby-ortak');

const YONETICI_KADI = 'Fraden';
const ARSIV_YOLU = path.join(__dirname, '..', 'alternatif-posterler.json.gz');
const ONBELLEK = new Map();
const ONBELLEK_MS = 24 * 60 * 60 * 1000;

const GECERLI_URL_RE = /^(resimler\/[a-zA-Z0-9._\/-]+|https:\/\/(image\.tmdb\.org|static\.tvmaze\.com|shared\.fastly\.steamstatic\.com|shared\.akamai\.steamstatic\.com|cdn\.cloudflare\.steamstatic\.com|cdn\.akamai\.steamstatic\.com|steamcdn-a\.akamaihd\.net|upload\.wikimedia\.org)\/[^\s"'<>]+)$/;

let arsivVeri = null;
let arsivDenendi = false;

function arsivOku() {
  if (arsivDenendi) return arsivVeri;
  arsivDenendi = true;
  try {
    if (fs.existsSync(ARSIV_YOLU)) {
      arsivVeri = JSON.parse(zlib.gunzipSync(fs.readFileSync(ARSIV_YOLU)).toString('utf8'));
    }
  } catch (e) {
    console.warn('[poster] arsiv okunamadi:', e.message);
  }
  return arsivVeri;
}

function normalle(ad) {
  return String(ad || '').trim().toLocaleLowerCase('tr');
}

async function fetchJson(url, ms) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'LabyPosterPicker/3.0' }, signal: AbortSignal.timeout(ms || 4000) });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; }
}

async function tvmazePosterleriGetir(kayit) {
  if (!kayit.tvmazeId) return [];
  const arr = await fetchJson(`https://api.tvmaze.com/shows/${kayit.tvmazeId}/images`, 3800);
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (x) { return x && x.type === 'poster' && x.resolutions && (x.resolutions.medium || x.resolutions.original); })
    .slice(0, 10)
    .map(function (x, i) {
      const u = (x.resolutions.medium && x.resolutions.medium.url) || x.resolutions.original.url;
      return { url: u, etiket: 'Alternatif #' + (i + 1) };
    });
}

async function alternatifleriTopla(filmId) {
  const simdi = Date.now();
  const cached = ONBELLEK.get(filmId);
  if (cached && simdi - cached.zaman < ONBELLEK_MS) return cached.liste;

  const kayit = filmler.bul(filmId);
  if (!kayit) return null;
  const site = quizMod.siteAnahtari();

  const liste = [];
  const gorulen = new Set();
  function ekle(url, etiket, varsayilan) {
    if (!url || typeof url !== 'string' || gorulen.has(url)) return;
    if (!varsayilan && !GECERLI_URL_RE.test(url)) return;
    gorulen.add(url);
    liste.push({ url: url, etiket: etiket || 'Alternatif', varsayilan: !!varsayilan });
  }

  if (kayit.afis) ekle(kayit.afis, 'Varsayılan Poster', true);

  // 1) Hazir tekil-gorsel arsivinden oku (0ms)
  const arsiv = arsivOku();
  if (arsiv && arsiv.m && Array.isArray(arsiv.m[filmId])) {
    const onEk = arsiv.p || '';
    arsiv.m[filmId].forEach(function (yol, i) {
      const tamUrl = onEk ? (onEk + yol) : yol;
      ekle(tamUrl, 'Alternatif #' + (i + 1), false);
    });
  }

  // 2) TVLaby'de arsivde yoksa TVMaze poster yedeği
  if (liste.length <= 1 && site === 'tvlaby') {
    const tvmList = await tvmazePosterleriGetir(kayit);
    tvmList.forEach(function (x) { ekle(x.url, x.etiket, false); });
  }

  // Gercek alternatif yoksa (yalnizca varsayilan varsa) bos liste dondur -> buton hic gosterilmez!
  const sonuc = liste.length > 1 ? liste : [];

  ONBELLEK.set(filmId, { zaman: simdi, liste: sonuc });
  if (ONBELLEK.size > 2000) {
    const ilk = ONBELLEK.keys().next().value;
    if (ilk) ONBELLEK.delete(ilk);
  }
  return sonuc;
}

async function proYetkiliMi(kulId) {
  const r = await veritabani.sorgu(
    'SELECT kadi, kadi_normal, pro, pro_bitis, yonetici FROM kullanicilar WHERE id = $1',
    [kulId]
  );
  const row = r.rows[0];
  if (!row) return false;
  if (row.yonetici || normalle(row.kadi) === normalle(YONETICI_KADI)) return true;
  if (row.pro && (!row.pro_bitis || new Date(row.pro_bitis) > new Date())) return true;
  return await labyOrtak.labyProAktifMi(row.kadi_normal);
}

async function secenekler(req, res) {
  const filmId = String(req.params.filmId || '').trim();
  if (!filmId || filmId.length > 160) return res.status(400).json({ hata: 'gecersiz_id' });
  const liste = await alternatifleriTopla(filmId);
  if (liste === null) return res.status(404).json({ hata: 'bulunamadi' });
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.json({ filmId: filmId, posterler: liste });
}

async function benimPosterlerim(req, res) {
  const r = await veritabani.sorgu(
    'SELECT film_id, poster_url FROM ozel_posterler WHERE kullanici_id = $1',
    [req.kullanici.alt]
  );
  const harita = {};
  for (const row of r.rows) harita[row.film_id] = row.poster_url;
  return res.json({ posterler: harita });
}

async function posterSec(req, res) {
  const filmId = String(req.params.filmId || '').trim();
  const posterUrl = req.body && typeof req.body.posterUrl === 'string' ? req.body.posterUrl.trim() : '';
  if (!filmId || filmId.length > 160) return res.status(400).json({ hata: 'gecersiz_id' });
  if (!posterUrl || posterUrl.length > 500 || !GECERLI_URL_RE.test(posterUrl)) {
    return res.status(400).json({ hata: 'gecersiz_poster_url' });
  }
  const yetkili = await proYetkiliMi(req.kullanici.alt);
  if (!yetkili) return res.status(403).json({ hata: 'pro_gerekli' });

  await veritabani.sorgu(
    `INSERT INTO ozel_posterler (kullanici_id, film_id, poster_url, guncelleme)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (kullanici_id, film_id)
     DO UPDATE SET poster_url = EXCLUDED.poster_url, guncelleme = now()`,
    [req.kullanici.alt, filmId, posterUrl]
  );
  return res.json({ filmId: filmId, posterUrl: posterUrl });
}

async function posterSifirla(req, res) {
  const filmId = String(req.params.filmId || '').trim();
  if (!filmId) return res.status(400).json({ hata: 'gecersiz_id' });
  await veritabani.sorgu(
    'DELETE FROM ozel_posterler WHERE kullanici_id = $1 AND film_id = $2',
    [req.kullanici.alt, filmId]
  );
  return res.json({ filmId: filmId, sifirlandi: true });
}

module.exports = {
  secenekler: secenekler,
  benimPosterlerim: benimPosterlerim,
  posterSec: posterSec,
  posterSifirla: posterSifirla,
};

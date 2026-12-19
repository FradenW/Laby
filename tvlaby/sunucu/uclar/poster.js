// sunucu/uclar/poster.js — Ultra-Hizli Pro Alternatif Poster Secici (Letterboxd tarzi)
//
// Oncelik:
//   1) sunucu/alternatif-posterler.json.gz (0ms RAM esleme, dis API beklemez, Render'da API key gerektirmez!)
//   2) Yoksa siteye ozel hizli yedek (TVMaze images / Steam CDN / TMDB env key / kareler)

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

const GECERLI_URL_RE = /^(resimler\/[a-zA-Z0-9._\/-]+|https:\/\/(image\.tmdb\.org|static\.tvmaze\.com|shared\.fastly\.steamstatic\.com|cdn\.cloudflare\.steamstatic\.com|cdn\.akamai\.steamstatic\.com|steamcdn-a\.akamaihd\.net|upload\.wikimedia\.org)\/[^\s"'<>]+)$/;

let arsivVeri = null;
let arsivDenendi = false;

function arsivOku() {
  if (arsivDenendi) return arsivVeri;
  arsivDenendi = true;
  try {
    if (fs.existsSync(ARSIV_YOLU)) {
      const ham = zlib.gunzipSync(fs.readFileSync(ARSIV_YOLU)).toString('utf8');
      arsivVeri = JSON.parse(ham);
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
    const r = await fetch(url, {
      headers: { 'User-Agent': 'LabyPosterPicker/2.0' },
      signal: AbortSignal.timeout(ms || 4500),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) {
    return null;
  }
}

async function tmdbPosterleriGetir(site, kayit) {
  const key = process.env.TMDB_API_KEY;
  if (!key) return [];
  const tur = site === 'tvlaby' ? 'tv' : 'movie';
  let tmdbId = kayit.tmdbId || null;

  if (!tmdbId) {
    const yilParam = kayit.yil ? (tur === 'tv' ? '&first_air_date_year=' + kayit.yil : '&year=' + kayit.yil) : '';
    const ara = await fetchJson(
      `https://api.themoviedb.org/3/search/${tur}?api_key=${encodeURIComponent(key)}&query=${encodeURIComponent(kayit.ad)}${yilParam}`,
      4000
    );
    const ilk = ara && Array.isArray(ara.results) && ara.results[0];
    if (ilk && ilk.id) tmdbId = ilk.id;
  }
  if (!tmdbId) return [];

  const img = await fetchJson(`https://api.themoviedb.org/3/${tur}/${tmdbId}/images?api_key=${encodeURIComponent(key)}`, 4500);
  const posters = (img && Array.isArray(img.posters)) ? img.posters : [];
  posters.sort(function (a, b) { return (b.vote_count || 0) - (a.vote_count || 0) || (b.vote_average || 0) - (a.vote_average || 0); });
  return posters.slice(0, 14).map(function (p, i) {
    return { url: 'https://image.tmdb.org/t/p/w500' + p.file_path, etiket: 'Poster #' + (i + 1) };
  });
}

async function tvmazePosterleriGetir(kayit) {
  if (!kayit.tvmazeId) return [];
  const arr = await fetchJson(`https://api.tvmaze.com/shows/${kayit.tvmazeId}/images`, 4000);
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (x) { return x && x.type === 'poster' && x.resolutions && (x.resolutions.medium || x.resolutions.original); })
    .slice(0, 14)
    .map(function (x, i) {
      const u = (x.resolutions.medium && x.resolutions.medium.url) || x.resolutions.original.url;
      return { url: u, etiket: 'Poster #' + (i + 1) };
    });
}

function steamAnlikKapaklar(kayit) {
  const out = [];
  if (kayit.steamId) {
    const sid = String(kayit.steamId);
    out.push(
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_600x900_2x.jpg`, etiket: 'Dikey Kapak HD' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_600x900.jpg`, etiket: 'Klasik Dikey' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/hero_capsule.jpg`, etiket: 'Hero Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/capsule_616x353.jpg`, etiket: 'Vitrin Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/header.jpg`, etiket: 'Geniş Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_hero.jpg`, etiket: 'Arka Plan Sanat' }
    );
  }
  if (Array.isArray(kayit.kareler)) {
    kayit.kareler.slice(0, 6).forEach(function (u, i) {
      if (typeof u === 'string' && GECERLI_URL_RE.test(u)) {
        out.push({ url: u, etiket: 'Sanat Karesi #' + (i + 1) });
      }
    });
  }
  return out;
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

  // 1) Anlik 0ms hazir arsivden oku!
  const arsiv = arsivOku();
  if (arsiv && arsiv.m && Array.isArray(arsiv.m[filmId])) {
    const onEk = arsiv.p || '';
    const etiketler = site === 'gamelaby'
      ? ['Dikey Kapak HD', 'Klasik Dikey', 'Hero Kapak', 'Vitrin Kapak', 'Geniş Kapak', 'Arka Plan Sanat']
      : null;
    arsiv.m[filmId].forEach(function (yol, i) {
      const tamUrl = onEk ? (onEk + yol) : yol;
      const et = etiketler ? (etiketler[i] || ('Sanat #' + (i + 1))) : ('Alternatif #' + (i + 1));
      ekle(tamUrl, et, false);
    });
  }

  // 2) Arsivde yoksa (veya cok azsa) hizli site bazli yedek
  if (liste.length <= 2) {
    if (site === 'gamelaby') {
      steamAnlikKapaklar(kayit).forEach(function (x) { ekle(x.url, x.etiket, false); });
    } else {
      const [tmdbList, tvmList] = await Promise.all([
        tmdbPosterleriGetir(site, kayit),
        site === 'tvlaby' ? tvmazePosterleriGetir(kayit) : Promise.resolve([]),
      ]);
      tmdbList.forEach(function (x) { ekle(x.url, x.etiket, false); });
      tvmList.forEach(function (x) { ekle(x.url, x.etiket, false); });
      if (liste.length <= 2 && Array.isArray(kayit.kareler)) {
        kayit.kareler.slice(0, 6).forEach(function (u, i) { ekle(u, 'Sahne Karesi #' + (i + 1), false); });
      }
    }
  }

  ONBELLEK.set(filmId, { zaman: simdi, liste: liste });
  if (ONBELLEK.size > 2000) {
    const ilk = ONBELLEK.keys().next().value;
    if (ilk) ONBELLEK.delete(ilk);
  }
  return liste;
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
  if (!liste) return res.status(404).json({ hata: 'bulunamadi' });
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

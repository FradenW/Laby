// sunucu/uclar/poster.js — Pro Alternatif Poster Degistirme (Letterboxd tarzi)
//
// Uclar:
//   GET    /api/poster/secenekler/:filmId -> bu film/dizi/oyun icin resmi alternatif poster listesi
//   GET    /api/poster/benim              -> giris yapan kullanicinin tum ozel poster eslemeleri
//   PUT    /api/poster/:filmId            -> ozel poster sec (YALNIZCA Pro / Laby Pro / Yonetici)
//   DELETE /api/poster/:filmId            -> varsayilan postere don

const veritabani = require('../veritabani');
const filmler = require('../filmler');
const quizMod = require('./quiz');
const labyOrtak = require('./laby-ortak');

const YONETICI_KADI = 'Fraden';
const ONBELLEK = new Map(); // filmId -> { zaman, liste }
const ONBELLEK_MS = 24 * 60 * 60 * 1000;

const GECERLI_URL_RE = /^(resimler\/[a-zA-Z0-9._\/-]+|https:\/\/(image\.tmdb\.org|static\.tvmaze\.com|shared\.fastly\.steamstatic\.com|cdn\.cloudflare\.steamstatic\.com|cdn\.akamai\.steamstatic\.com|steamcdn-a\.akamaihd\.net|upload\.wikimedia\.org)\/[^\s"'<>]+)$/;

function normalle(ad) {
  return String(ad || '').trim().toLocaleLowerCase('tr');
}

async function fetchJson(url, ms) {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'LabyPosterPicker/1.0' },
      signal: AbortSignal.timeout(ms || 6000),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) {
    return null;
  }
}

async function urlCanliMi(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
    return r.ok;
  } catch (_) {
    return false;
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
      5000
    );
    const ilk = ara && Array.isArray(ara.results) && ara.results[0];
    if (ilk && ilk.id) tmdbId = ilk.id;
  }
  if (!tmdbId) return [];

  const img = await fetchJson(
    `https://api.themoviedb.org/3/${tur}/${tmdbId}/images?api_key=${encodeURIComponent(key)}`,
    5500
  );
  const posters = (img && Array.isArray(img.posters)) ? img.posters : [];
  posters.sort(function (a, b) {
    const dDil = (a.iso_639_1 === null ? 1 : 0) - (b.iso_639_1 === null ? 1 : 0);
    return (b.vote_count || 0) - (a.vote_count || 0) || (b.vote_average || 0) - (a.vote_average || 0) || dDil;
  });
  return posters.slice(0, 18).map(function (p) {
    return {
      url: 'https://image.tmdb.org/t/p/w500' + p.file_path,
      etiket: p.iso_639_1 ? p.iso_639_1.toUpperCase() : 'Metinsiz',
    };
  });
}

async function tvmazePosterleriGetir(kayit) {
  if (!kayit.tvmazeId) return [];
  const arr = await fetchJson(`https://api.tvmaze.com/shows/${kayit.tvmazeId}/images`, 5000);
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (x) { return x && x.type === 'poster' && x.resolutions && (x.resolutions.medium || x.resolutions.original); })
    .slice(0, 16)
    .map(function (x, i) {
      const u = (x.resolutions.medium && x.resolutions.medium.url) || x.resolutions.original.url;
      return { url: u, etiket: 'Poster #' + (i + 1) };
    });
}

async function steamKapaklariGetir(kayit) {
  const out = [];
  if (kayit.steamId) {
    const sid = String(kayit.steamId);
    const adaylar = [
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_600x900_2x.jpg`, etiket: 'Dikey Kapak HD' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_600x900.jpg`, etiket: 'Klasik Dikey' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/hero_capsule.jpg`, etiket: 'Hero Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/header.jpg`, etiket: 'Geniş Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/capsule_616x353.jpg`, etiket: 'Vitrin Kapak' },
      { url: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${sid}/library_hero.jpg`, etiket: 'Arka Plan Sanat' },
    ];
    const kontroller = await Promise.all(adaylar.map(async function (a) {
      return (await urlCanliMi(a.url)) ? a : null;
    }));
    for (const ok of kontroller) if (ok) out.push(ok);
  }
  if (Array.isArray(kayit.kareler)) {
    kayit.kareler.slice(0, 8).forEach(function (u, i) {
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

  if (site === 'gamelaby') {
    const st = await steamKapaklariGetir(kayit);
    st.forEach(function (x) { ekle(x.url, x.etiket, false); });
  } else {
    const [tmdbList, tvmList] = await Promise.all([
      tmdbPosterleriGetir(site, kayit),
      site === 'tvlaby' ? tvmazePosterleriGetir(kayit) : Promise.resolve([]),
    ]);
    tmdbList.forEach(function (x) { ekle(x.url, x.etiket, false); });
    tvmList.forEach(function (x) { ekle(x.url, x.etiket, false); });
    if (liste.length < 4 && Array.isArray(kayit.kareler)) {
      kayit.kareler.slice(0, 6).forEach(function (u, i) { ekle(u, 'Sahne Karesi #' + (i + 1), false); });
    }
  }

  ONBELLEK.set(filmId, { zaman: simdi, liste: liste });
  if (ONBELLEK.size > 1500) {
    const ilkAnahtar = ONBELLEK.keys().next().value;
    if (ilkAnahtar) ONBELLEK.delete(ilkAnahtar);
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

// ── GET /api/poster/secenekler/:filmId ───────────────────────────────────
async function secenekler(req, res) {
  const filmId = String(req.params.filmId || '').trim();
  if (!filmId || filmId.length > 160) return res.status(400).json({ hata: 'gecersiz_id' });
  const liste = await alternatifleriTopla(filmId);
  if (!liste) return res.status(404).json({ hata: 'bulunamadi' });
  return res.json({ filmId: filmId, posterler: liste });
}

// ── GET /api/poster/benim ────────────────────────────────────────────────
async function benimPosterlerim(req, res) {
  const r = await veritabani.sorgu(
    'SELECT film_id, poster_url FROM ozel_posterler WHERE kullanici_id = $1',
    [req.kullanici.alt]
  );
  const harita = {};
  for (const row of r.rows) harita[row.film_id] = row.poster_url;
  return res.json({ posterler: harita });
}

// ── PUT /api/poster/:filmId ──────────────────────────────────────────────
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

// ── DELETE /api/poster/:filmId ───────────────────────────────────────────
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

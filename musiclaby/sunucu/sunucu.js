// sunucu/sunucu.js — MusicLaby Uygulama Sunucusu (LABY Agi)
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');
const express = require('express');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const KOK = path.join(__dirname, '..');
const PORT = process.env.PORT || 3000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

// ── Guvenlik basliklari ──────────────────────────────────────────────────
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  }
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// ── Statik dosya korumasi ────────────────────────────────────────────────
const YASAKLI = [
  /^\/sunucu(\/|$)/i,
  /^\/node_modules(\/|$)/i,
  /^\/\.git(\/|$)/i,
  /^\/_/i,
  /\/_/i,
  /^\/\.env($|\.)/i,
  /\.env$/i,
  /musiclaby-yerel-db/i,
  /(^|\/)\.gitignore$/i,
  /(^|\/)package(-lock)?\.json$/i,
];

app.use(function (req, res, next) {
  let yol = req.path;
  try { yol = decodeURIComponent(req.path); } catch (_) {}
  for (const kalip of YASAKLI) {
    if (kalip.test(yol)) return res.status(404).type('text/plain').send('Bulunamadi');
  }
  next();
});

// Yerel DB yedekleme (pg-mem modunda)
app.use(function (req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  res.on('finish', function () {
    if (res.statusCode < 400) {
      try { require('./veritabani').yedekPlanla(); } catch (_) {}
    }
  });
  next();
});

const veritabani = require('./veritabani');
const filmler = require('./filmler');
const { zorunluKimlik, istegeBagliKimlik } = require('./ara-katman/kimlik');
const kimlik = require('./uclar/kimlik');
const listeler = require('./uclar/listeler');
const puanlar = require('./uclar/puanlar');
const izlenenler = require('./uclar/izlenenler');
const geriBildirim = require('./uclar/geri-bildirim');
const quiz = require('./uclar/quiz');
const labyOrtak = require('./uclar/laby-ortak');
const poster = require('./uclar/poster');
const robot = require('./robot');

function sarmala(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// ── Saglik kontrolu ──────────────────────────────────────────────────────
app.get('/api/saglik', sarmala(async function (req, res) {
  await veritabani.sorgu('SELECT 1');
  res.json({
    durum: 'hazir',
    site: 'musiclaby',
    albumSayisi: filmler.hepsi().length,
    sanatciSayisi: filmler.tumSanatcilar().length,
  });
}));

const play = require('./play');
// ── Kimlik & Hesap ───────────────────────────────────────────────────────
app.post('/api/kayit', sarmala(kimlik.kayit));
app.post('/api/giris', sarmala(kimlik.giris));
app.get('/api/ben', zorunluKimlik, sarmala(kimlik.ben));
app.put('/api/ben/rozet', zorunluKimlik, sarmala(kimlik.rozetSec));
app.post('/api/rozet', zorunluKimlik, sarmala(kimlik.rozetSec));
app.post('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
app.put('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
app.put('/api/ben/avatar', zorunluKimlik, sarmala(izlenenler.avatarSec));
app.post('/api/avatar', zorunluKimlik, sarmala(izlenenler.avatarSec));
app.delete('/api/hesap', zorunluKimlik, sarmala(kimlik.hesapSil));
app.get('/api/play/durum', sarmala(play.durum));
app.post('/api/play/dogrula', zorunluKimlik, sarmala(play.dogrula));

// ── Listeler & Kesfet ────────────────────────────────────────────────────
app.get('/api/listelerim', zorunluKimlik, sarmala(listeler.listelerim));
app.post('/api/listeler', zorunluKimlik, sarmala(listeler.listeOlustur));
app.get('/api/listeler/:id', istegeBagliKimlik, sarmala(listeler.listeGetir));
app.patch('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeGuncelle));
app.delete('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeSil));
app.post('/api/listeler/:id/filmler', zorunluKimlik, sarmala(listeler.filmEkle));
app.delete('/api/listeler/:id/filmler/:filmId', zorunluKimlik, sarmala(listeler.filmCikar));
app.put('/api/listeler/:id/sira', zorunluKimlik, sarmala(listeler.siraGuncelle));
app.post('/api/listeler/:id/begeni', zorunluKimlik, sarmala(listeler.begeniDegistir));
app.get('/api/kesfet', istegeBagliKimlik, sarmala(listeler.kesfet));
app.get('/api/kullanicilar/:kadi/listeler', sarmala(listeler.kullaniciListeleri));
app.get('/api/begendigim-listeler', zorunluKimlik, sarmala(listeler.begendigimListeler));

// ── Puanlar, Yorumlar, Dinlediklerim ─────────────────────────────────────
app.get('/api/filmler/:filmId/puan', istegeBagliKimlik, sarmala(puanlar.puanGetir));
app.put('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanVer));
app.delete('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanSil));
app.get('/api/filmler/:filmId/yorumlar', istegeBagliKimlik, sarmala(puanlar.yorumlariGetir));
app.put('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumYaz));
app.delete('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumSil));
app.get('/api/puanladiklarim', zorunluKimlik, sarmala(puanlar.puanladiklarim));
app.get('/api/yorumlarim', zorunluKimlik, sarmala(puanlar.yorumlarim));

app.get('/api/izlediklerim', zorunluKimlik, sarmala(izlenenler.izlediklerim));
app.get('/api/izlendi/:filmId', istegeBagliKimlik, sarmala(izlenenler.izlendiDurum));
app.post('/api/izlendi/:filmId', zorunluKimlik, sarmala(izlenenler.izlendiDegistir));
app.get('/api/filmler/:filmId/izledim', istegeBagliKimlik, sarmala(izlenenler.izlendiDurum));
app.post('/api/filmler/:filmId/izledim', zorunluKimlik, sarmala(izlenenler.izlendiDegistir));

// ── Geri Bildirim & AI Muzik Rehberi ─────────────────────────────────────
app.post('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.gonder));
app.get('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.listele));
app.get('/api/geri-bildirim/ben-yonetici-miyim', zorunluKimlik, sarmala(geriBildirim.benYoneticiMiyim));
app.patch('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.okunduIsaretle));
app.delete('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.sil));
app.get('/api/robot/durum', sarmala(robot.durum));
app.post('/api/robot', istegeBagliKimlik, sarmala(robot.sor));

// ── Gunluk Muzik Quizi & Laby Ortak Hesap (SSO + Toplam Level + Laby Pro) ─
app.get('/api/quiz/bugun', istegeBagliKimlik, sarmala(quiz.bugun));
app.post('/api/quiz/cevap', istegeBagliKimlik, sarmala(quiz.cevapla));
app.get('/api/quiz/liderlik', sarmala(quiz.liderlik));

app.use('/api/laby', labyOrtak.corsAraKatman);
app.post('/api/laby/kayit', sarmala(labyOrtak.labyKayit));
app.post('/api/laby/giris', sarmala(labyOrtak.labyGiris));
app.get('/api/laby/hesap', zorunluKimlik, sarmala(labyOrtak.labyHesap));
app.post('/api/laby/cinsiyet', zorunluKimlik, sarmala(labyOrtak.labyCinsiyet));
app.post('/api/laby/sso-olustur', zorunluKimlik, sarmala(labyOrtak.ssoOlustur));
app.post('/api/laby/sso-giris', sarmala(labyOrtak.ssoGiris));

// ── Pro Alternatif Album Kapagi Secici ───────────────────────────────────
app.get('/api/poster/secenekler/:filmId', sarmala(poster.secenekler));
app.get('/api/poster/benim', zorunluKimlik, sarmala(poster.benimPosterlerim));
app.put('/api/poster/:filmId', zorunluKimlik, sarmala(poster.posterSec));
app.delete('/api/poster/:filmId', zorunluKimlik, sarmala(poster.posterSifirla));

// ── Album & Detayli Sanatci/Grup Uclari ──────────────────────────────────
app.get('/api/filmler', sarmala(function (req, res) {
  const hepsi = filmler.hepsi();
  res.json({
    filmler: hepsi.map(function (f) {
      return { id: f.id, ad: f.ad, yil: f.yil, imdb: f.imdb, afis: f.afis, sanatci: f.sanatci, sanatciId: f.sanatciId, turler: f.turler || [] };
    }),
    toplam: hepsi.length,
  });
}));

const _canliTrackOnbellek = new Map();
const _CANLI_TRACK_TTL = 24 * 60 * 60 * 1000;

async function deezerSarkiCek(deezerId) {
  if (!deezerId) return null;
  const key = String(deezerId);
  const onb = _canliTrackOnbellek.get(key);
  if (onb && Date.now() - onb.t < _CANLI_TRACK_TTL) return onb.v;
  try {
    const ctrl = new AbortController();
    const tmr = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch('https://api.deezer.com/album/' + encodeURIComponent(key), {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'MusicLaby/1.0' },
    });
    clearTimeout(tmr);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || j.error) return null;
    const raw = (j.tracks && Array.isArray(j.tracks.data)) ? j.tracks.data : [];
    const sarkilar = raw.map(function (tr, idx) {
      return {
        n: tr.track_position || (idx + 1),
        t: String(tr.title || '').trim(),
        d: Number(tr.duration) || 0,
      };
    }).filter(function (x) { return x.t; });
    const sonuc = {
      sarkilar: sarkilar,
      parcaSayisi: j.nb_tracks || sarkilar.length,
      sureSn: j.duration || sarkilar.reduce(function (acc, x) { return acc + (x.d || 0); }, 0),
      plak: String(j.label || '').trim(),
    };
    if (_canliTrackOnbellek.size > 600) {
      const ilk = _canliTrackOnbellek.keys().next().value;
      if (ilk !== undefined) _canliTrackOnbellek.delete(ilk);
    }
    _canliTrackOnbellek.set(key, { t: Date.now(), v: sonuc });
    return sonuc;
  } catch (_) {
    return null;
  }
}

async function albumDetayCevap(req, res) {
  let a = filmler.bul(req.params.filmId);
  if (!a && /^dz-\d+$/.test(String(req.params.filmId || ''))) {
    const dzId = String(req.params.filmId).slice(3);
    try {
      const r = await fetch('https://api.deezer.com/album/' + encodeURIComponent(dzId), { headers: { 'User-Agent': 'MusicLaby/1.0' } });
      if (r.ok) {
        const j = await r.json();
        if (j && j.id && !j.error) {
          const sanAd = (j.artist && j.artist.name) || 'Bilinmiyor';
          a = {
            id: 'dz-' + j.id,
            ad: String(j.title || '').trim(),
            yil: parseInt((j.release_date || '').slice(0, 4), 10) || null,
            imdb: '8.3',
            imdb_oy: Number(j.fans) || 0,
            afis: (j.cover_big || j.cover_xl || j.cover_medium || '').replace('/250x250-', '/500x500-'),
            sanatci: sanAd,
            sanatciId: '',
            turler: (j.genres && Array.isArray(j.genres.data) ? j.genres.data.map(g => g.name).filter(Boolean).slice(0, 3) : ['Rock']),
            parcaSayisi: j.nb_tracks || 0,
            sureSn: j.duration || 0,
            plak: String(j.label || '').trim(),
            deezerId: j.id,
            ozet: sanAd + ' imzalı "' + String(j.title || '').trim() + '" albümü.',
          };
          filmler.canliAlbumKaydet(a);
        }
      }
    } catch (_) {}
  }
  if (!a) return res.status(404).json({ hata: 'album_yok' });
  let sarkilar = filmler.albumSarkilari(a.id);
  let ekstra = null;
  if ((!sarkilar || sarkilar.length === 0) && a.deezerId) {
    ekstra = await deezerSarkiCek(a.deezerId);
    if (ekstra && ekstra.sarkilar && ekstra.sarkilar.length > 0) {
      sarkilar = ekstra.sarkilar;
      filmler.canliSarkiKaydet(a.id, sarkilar);
    }
  }
  const sanatciObj = a.sanatciId ? filmler.sanatciBul(a.sanatciId) : null;
  const sanatciOzet = sanatciObj ? {
    id: sanatciObj.id,
    ad: sanatciObj.ad,
    tip: sanatciObj.tip,
    ulke: sanatciObj.ulke,
    koken: sanatciObj.koken || sanatciObj.ulke,
    aktifYillar: sanatciObj.aktifYillar || '',
    foto: sanatciObj.foto || '',
    ozet: sanatciObj.ozet || '',
    albumSayisi: sanatciObj.albumSayisi || 0,
  } : null;

  // Benzer albumler (ayni tur veya ayni sanatci)
  const benzerler = [];
  const aTur = new Set(a.turler || []);
  for (const diger of filmler.hepsi()) {
    if (diger.id === a.id) continue;
    let skor = 0;
    if (diger.sanatciId === a.sanatciId) skor += 40;
    for (const t of (diger.turler || [])) if (aTur.has(t)) skor += 15;
    if (skor > 0) benzerler.push({ a: diger, skor: skor + (Number(diger.imdb) || 0) * 0.1 });
  }
  benzerler.sort((x, y) => y.skor - x.skor);

  const filmVeri = Object.assign({}, a, { sarkilar: sarkilar });
  if (ekstra) {
    if (!filmVeri.parcaSayisi && ekstra.parcaSayisi) filmVeri.parcaSayisi = ekstra.parcaSayisi;
    if (!filmVeri.sureSn && ekstra.sureSn) filmVeri.sureSn = ekstra.sureSn;
    if (!filmVeri.plak && ekstra.plak) filmVeri.plak = ekstra.plak;
  }

  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.json({
    film: filmVeri,
    sanatci: sanatciOzet,
    benzerler: benzerler.slice(0, 12).map(x => filmler.sade(x.a)),
  });
}

app.get('/api/film/:filmId', sarmala(albumDetayCevap));
app.get('/api/album/:filmId', sarmala(albumDetayCevap));

const _canliSanatciOnbellek = new Map();
async function deezerSanatciCek(dzId) {
  if (!dzId) return null;
  const key = String(dzId);
  const onb = _canliSanatciOnbellek.get(key);
  if (onb && Date.now() - onb.t < _CANLI_TRACK_TTL) return onb.v;
  try {
    const ctrl = new AbortController();
    const tmr = setTimeout(() => ctrl.abort(), 7000);
    const [rInfo, rAlb] = await Promise.all([
      fetch('https://api.deezer.com/artist/' + encodeURIComponent(key), { signal: ctrl.signal, headers: { 'User-Agent': 'MusicLaby/1.0' } }),
      fetch('https://api.deezer.com/artist/' + encodeURIComponent(key) + '/albums?limit=18', { signal: ctrl.signal, headers: { 'User-Agent': 'MusicLaby/1.0' } }),
    ]);
    clearTimeout(tmr);
    const info = rInfo.ok ? await rInfo.json() : null;
    const albs = rAlb.ok ? await rAlb.json() : null;
    const pic = info && !info.error ? (info.picture_big || info.picture_xl || info.picture_medium || '') : '';
    const sonuc = {
      foto: (pic && !pic.includes('/images/artist//')) ? pic.replace('/250x250-', '/500x500-') : '',
      hayran: (info && !info.error && info.nb_fan) ? Number(info.nb_fan) : 0,
      albumler: ((albs && Array.isArray(albs.data)) ? albs.data : [])
        .filter(al => al && al.id && al.title && (!al.record_type || al.record_type === 'album' || al.record_type === 'ep'))
        .map(al => ({
          id: 'dz-' + al.id,
          ad: String(al.title || '').trim(),
          yil: parseInt((al.release_date || '').slice(0, 4), 10) || null,
          imdb: '8.2',
          imdb_oy: Number(al.fans) || 0,
          afis: (al.cover_big || al.cover_medium || '').replace('/250x250-', '/500x500-'),
          deezerId: al.id,
        })),
    };
    if (_canliSanatciOnbellek.size > 600) {
      const ilk = _canliSanatciOnbellek.keys().next().value;
      if (ilk !== undefined) _canliSanatciOnbellek.delete(ilk);
    }
    _canliSanatciOnbellek.set(key, { t: Date.now(), v: sonuc });
    return sonuc;
  } catch (_) {
    return null;
  }
}

app.get('/api/sanatci/:id', sarmala(async function (req, res) {
  const sOrig = filmler.sanatciBul(req.params.id);
  if (!sOrig) return res.status(404).json({ hata: 'sanatci_yok' });
  let s = Object.assign({}, sOrig);
  let albumler = filmler.hepsi()
    .filter(a => a.sanatciId === s.id)
    .sort((x, y) => (x.yil || 0) - (y.yil || 0));

  if (s.deezerArtistId && (!s.foto || albumler.length === 0)) {
    const canli = await deezerSanatciCek(s.deezerArtistId);
    if (canli) {
      if (!s.foto && canli.foto) s.foto = canli.foto;
      if (canli.hayran && (!s.hayran || s.hayran < 5000)) s.hayran = canli.hayran;
      if (albumler.length === 0 && canli.albumler && canli.albumler.length > 0) {
        albumler = canli.albumler.map(al => Object.assign({}, al, { sanatci: s.ad, sanatciId: s.id }));
        s.albumSayisi = albumler.length;
      }
    }
  }

  // Benzer gruplar / sarkicilar (ayni tur + ayni tip + ayni ulke oncelikli)
  const sTurler = new Set([s.tur].concat(s.turler || []).filter(Boolean));
  const trMi = (s.ulke || '').indexOf('Türkiye') !== -1;
  const benzerAday = [];
  for (const d of filmler.tumSanatcilar()) {
    if (d.id === s.id) continue;
    let skor = 0;
    if (d.tip === s.tip) skor += 25;
    if (d.tur && sTurler.has(d.tur)) skor += 35;
    for (const t of (d.turler || [])) if (sTurler.has(t)) skor += 12;
    const dTr = (d.ulke || '').indexOf('Türkiye') !== -1;
    if (dTr === trMi) skor += 18;
    if (skor > 25) {
      benzerAday.push({ s: d, skor: skor + Math.log10(Math.max(10, d.hayran || 10)) * 2 });
    }
  }
  benzerAday.sort((x, y) => y.skor - x.skor);
  const benzerSanatcilar = benzerAday.slice(0, 12).map(x => ({
    id: x.s.id,
    ad: x.s.ad,
    tip: x.s.tip,
    ulke: x.s.ulke,
    tur: x.s.tur,
    foto: x.s.foto,
    hayran: x.s.hayran,
    albumSayisi: x.s.albumSayisi,
  }));

  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.json({ sanatci: s, albumler: albumler, benzerSanatcilar: benzerSanatcilar });
}));

app.get('/api/muzik/gunun-sarkilari', sarmala(function (req, res) {
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.json(filmler.gununSarkilari());
}));

app.get('/api/muzik/liste-ara', sarmala(function (req, res) {
  const q = String(req.query.q || '').trim();
  const limit = Math.min(24, Math.max(4, parseInt(req.query.limit, 10) || 10));
  res.json(filmler.genelAra(q, limit));
}));

// Canli 30 saniyelik sarki onizleme URL getirici (Deezer API, 10dk bellek onbellekli)
const onizlemeOnbellek = new Map();
app.get('/api/muzik/onizleme/:deezerId', sarmala(async function (req, res) {
  const did = String(req.params.deezerId || '').replace(/\D/g, '');
  if (!did) return res.status(400).json({ hata: 'gecersiz_id' });
  const simdi = Date.now();
  const cached = onizlemeOnbellek.get(did);
  if (cached && simdi - cached.t < 10 * 60 * 1000) {
    return res.json({ onizlemeler: cached.map });
  }
  try {
    const r = await fetch('https://api.deezer.com/album/' + did, {
      headers: { 'User-Agent': 'MusicLaby/1.0' },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) return res.status(502).json({ onizlemeler: {} });
    const j = await r.json();
    const map = {};
    const tracks = (j && j.tracks && Array.isArray(j.tracks.data)) ? j.tracks.data : [];
    tracks.forEach(function (tr, idx) {
      if (tr && tr.preview) map[String(tr.track_position || (idx + 1))] = tr.preview;
    });
    onizlemeOnbellek.set(did, { t: simdi, map: map });
    if (onizlemeOnbellek.size > 400) {
      const ilk = onizlemeOnbellek.keys().next().value;
      if (ilk) onizlemeOnbellek.delete(ilk);
    }
    return res.json({ onizlemeler: map });
  } catch (_) {
    return res.json({ onizlemeler: {} });
  }
}));

// ── Sikistirma (Brotli / Gzip) + Statik Dosyalar ─────────────────────────
const SIKISTIRILABILIR = /\.(html|css|js|json|svg|txt|xml|webmanifest)$/i;
const sikistirmaOnbellek = new Map();

function mimeTipi(yol) {
  const ext = path.extname(yol).toLowerCase();
  return ({
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
  })[ext] || 'application/octet-stream';
}

app.use(function (req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let istenen;
  try { istenen = decodeURIComponent(req.path === '/' ? '/index.html' : req.path); } catch (_) { return next(); }
  if (!SIKISTIRILABILIR.test(istenen)) return next();
  const dosyaYolu = path.join(KOK, istenen);
  if (!dosyaYolu.startsWith(KOK)) return next();
  let st;
  try { st = fs.statSync(dosyaYolu); } catch (_) { return next(); }
  if (!st.isFile() || st.size > 16 * 1024 * 1024) return next();

  const kabul = req.headers['accept-encoding'] || '';
  const kodlama = /\bbr\b/.test(kabul) ? 'br' : (/\bgzip\b/.test(kabul) ? 'gzip' : null);
  if (!kodlama) return next();

  let kayit = sikistirmaOnbellek.get(dosyaYolu);
  if (!kayit || kayit.mtime !== st.mtimeMs) {
    let ham;
    try { ham = fs.readFileSync(dosyaYolu); } catch (_) { return next(); }
    if (ham.length < 1024) return next();
    const etag = '"' + crypto.createHash('md5').update(ham).digest('hex').slice(0, 12) + '"';
    kayit = { mtime: st.mtimeMs, hamLen: ham.length, ham: ham, etag: etag, gzip: null, br: null };
    if (sikistirmaOnbellek.size > 250) sikistirmaOnbellek.clear();
    sikistirmaOnbellek.set(dosyaYolu, kayit);
  }
  try {
    if (kodlama === 'br' && !kayit.br) {
      kayit.br = zlib.brotliCompressSync(kayit.ham, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: kayit.hamLen }
      });
    } else if (kodlama === 'gzip' && !kayit.gzip) {
      kayit.gzip = zlib.gzipSync(kayit.ham, { level: 6 });
    }
  } catch (_) { return next(); }

  const govde = kodlama === 'br' ? kayit.br : kayit.gzip;
  if (govde.length >= kayit.hamLen) return next();

  res.setHeader('Content-Encoding', kodlama);
  res.setHeader('Content-Type', mimeTipi(dosyaYolu));
  res.setHeader('Content-Length', govde.length);
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('ETag', kayit.etag);
  res.setHeader('Cache-Control', /\.html$/i.test(dosyaYolu) ? 'no-cache' : 'public, max-age=3600, stale-while-revalidate=86400');
  if (req.headers['if-none-match'] === kayit.etag) return res.status(304).end();
  if (req.method === 'HEAD') return res.end();
  res.end(govde);
});

app.use(express.static(KOK, {
  index: 'index.html',
  maxAge: '1h',
  setHeaders: function (res, yol) {
    if (/\.html$/i.test(yol) || /sw\.js$/i.test(yol)) {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (/\.(woff2|png|jpg|webp|svg)$/i.test(yol)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  }
}));

// Hata yakalayici
app.use(function (err, req, res, next) {
  console.error('[musiclaby hata]', err && err.message ? err.message : err);
  if (res.headersSent) return next(err);
  res.status(500).json({ hata: 'sunucu_hatasi' });
});

async function baslat() {
  filmler.hepsi();
  filmler.tumSanatcilar();
  app.listen(PORT, '0.0.0.0', function () {
    console.log('MusicLaby sunucusu hazir: http://localhost:' + PORT);

    // LABY agi capraz uyanik tutma: her 8 dk'da diger 4 Render servisinin /api/saglik ucunu pingler
    if (process.env.RENDER || process.env.NODE_ENV === 'production') {
      const DIGER_SITELER = [
        'https://cinemaze.onrender.com/api/saglik',
        'https://tvlaby.onrender.com/api/saglik',
        'https://gamelaby.onrender.com/api/saglik',
        'https://worldlaby.onrender.com/api/saglik',
      ];
      const agiUyanikTut = function () {
        DIGER_SITELER.forEach(function (u) {
          try { fetch(u, { signal: AbortSignal.timeout(15000) }).catch(function () {}); } catch (_) {}
        });
      };
      setTimeout(agiUyanikTut, 25000).unref();
      setInterval(agiUyanikTut, 8 * 60 * 1000).unref();
    }
  });
}

baslat().catch(function (e) {
  console.error('MusicLaby baslatilamadi:', e);
  process.exit(1);
});

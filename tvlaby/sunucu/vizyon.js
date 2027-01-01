// sunucu/vizyon.js — TVLaby canlı "Yeni Diziler" ve "Yakında Çıkacak Diziler" servisi (TVMaze API).
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const vm = require('vm');
const filmler = require('./filmler');

const KOK = path.join(__dirname, '..');
const STATIK_YOLU = path.join(KOK, 'veriler-vizyon.js');
const ARSIV_YOLU = path.join(KOK, 'veri-yeni-arsiv.json');
const ONBELLEK_MS = 30 * 60 * 1000;

let onbellekVeri = null;
let onbellekZaman = 0;
let ucusta = null;
const detayOnbellek = new Map();

function alJson(url) {
  return new Promise((resolve) => {
    try {
      const req = https.get(url, { headers: { 'User-Agent': 'TVLabyServer/1.0' } }, (r) => {
        if (r.statusCode !== 200) { r.resume(); resolve(null); return; }
        let b = '';
        r.on('data', (c) => { b += c; });
        r.on('end', () => { try { resolve(JSON.parse(b)); } catch (_) { resolve(null); } });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(12000, () => { req.destroy(); resolve(null); });
    } catch (_) { resolve(null); }
  });
}

function temizHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

const TUR_ESLE = {
  Drama: 'Dram', Crime: 'Suç', Thriller: 'Gerilim', 'Science-Fiction': 'Bilim Kurgu',
  Fantasy: 'Fantastik', Comedy: 'Komedi', Action: 'Aksiyon', Adventure: 'Macera',
  Mystery: 'Gizem', Horror: 'Korku', History: 'Tarih', Romance: 'Romantik', Anime: 'Anime', War: 'Savaş'
};

function isoTarih(d) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function gunFarki(iso) {
  if (!iso) return 999;
  const now = new Date();
  const bugun = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return 999;
  return Math.round((bugun - d) / 86400000);
}

async function trCevir(metin) {
  const s = temizHtml(metin).slice(0, 600);
  if (!s) return '';
  const j = await alJson('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=tr&q=' + encodeURIComponent(s));
  if (Array.isArray(j)) {
    const out = typeof j[0] === 'string' ? j.join(' ') : (Array.isArray(j[0]) ? j.map((x) => (Array.isArray(x) ? x[0] : '')).join(' ') : '');
    if (out && out.trim().length > 15) return out.replace(/\s+/g, ' ').trim();
  }
  return s;
}

function statikYedekOku() {
  try {
    const kod = fs.readFileSync(STATIK_YOLU, 'utf8');
    const kutu = {};
    vm.runInNewContext(kod + '\nthis.VIZYON_VERISI = VIZYON_VERISI;', kutu, { timeout: 500 });
    return kutu.VIZYON_VERISI || null;
  } catch (_) { return null; }
}

function arsivOku() {
  try {
    const a = JSON.parse(fs.readFileSync(ARSIV_YOLU, 'utf8'));
    return Array.isArray(a) ? a : [];
  } catch (_) { return []; }
}

function arsivListesi() { return arsivOku(); }
function arsivGetir(req, res) { res.json({ oyunlar: arsivOku(), filmler: arsivOku() }); }

async function canliCek() {
  const tum = filmler.hepsi();
  const byMaze = new Map();
  const byNorm = new Map();
  for (const f of tum) {
    if (f.tvmazeId) byMaze.set(Number(f.tvmazeId), f);
    byNorm.set(String(f.ad || '').toLowerCase().trim(), f);
  }

  // Son 10 gun + gelecek 14 gun TVMaze yayin takviminden yeni/yakinda diziler
  const gunlerGecmis = [];
  for (let i = 0; i < 8; i++) {
    const d = new Date(Date.now() - i * 864e5);
    gunlerGecmis.push(isoTarih(d));
  }
  const gunlerGelecek = [];
  for (let i = 1; i <= 14; i++) {
    const d = new Date(Date.now() + i * 864e5);
    gunlerGelecek.push(isoTarih(d));
  }

  const [gecmisWeb, gelecekWeb] = await Promise.all([
    Promise.all(gunlerGecmis.map((g) => alJson('https://api.tvmaze.com/schedule/web?date=' + g))),
    Promise.all(gunlerGelecek.map((g) => alJson('https://api.tvmaze.com/schedule/web?date=' + g))),
  ]);

  const gorYeni = new Set();
  const yeniListe = [];
  for (const arr of gecmisWeb) {
    if (!Array.isArray(arr)) continue;
    for (const ep of arr) {
      const sh = ep && ep._embedded && ep._embedded.show;
      if (!sh || !sh.id || !sh.name || !sh.image || !(sh.image.medium || sh.image.original)) continue;
      if (['News', 'Talk Show', 'Game Show', 'Reality', 'Sports', 'Variety'].includes(sh.type)) continue;
      if (gorYeni.has(sh.id)) continue;
      gorYeni.add(sh.id);
      const yerel = byMaze.get(sh.id) || byNorm.get(sh.name.toLowerCase().trim());
      const tarih = ep.airdate || sh.premiered || isoTarih(new Date());
      const gun = Math.max(0, gunFarki(tarih));
      const net = (sh.webChannel && sh.webChannel.name) || (sh.network && sh.network.name) || 'Dijital';
      const sezonNo = Number(ep.season) > 0 ? Number(ep.season) : null;
      const bolumNo = Number(ep.number) > 0 ? Number(ep.number) : null;
      const bolumEtiket = (sezonNo && bolumNo)
        ? (sezonNo + '. Sezon · ' + bolumNo + '. Bölüm')
        : (sezonNo ? (sezonNo + '. Sezon') : '');
      yeniListe.push(yerel ? {
        id: yerel.id,
        ad: yerel.ad,
        yil: yerel.yil,
        imdb: yerel.imdb,
        afis: yerel.afis,
        tarih, gun,
        sezonNo, bolumNo,
        bolum: bolumEtiket,
        platform: net,
        skor: (sh.weight || 50) + ((sh.rating && sh.rating.average) || 7) * 5,
      } : {
        id: 'tvmaze-' + sh.id,
        ad: sh.name,
        yil: sh.premiered ? parseInt(sh.premiered.slice(0, 4), 10) : new Date().getFullYear(),
        imdb: sh.rating && sh.rating.average ? sh.rating.average.toFixed(1) : null,
        afis: sh.image.medium || sh.image.original,
        tarih, gun,
        sezonNo, bolumNo,
        bolum: bolumEtiket,
        platform: net,
        skor: (sh.weight || 50) + ((sh.rating && sh.rating.average) || 7) * 5,
      });
    }
  }

  const gorYak = new Set();
  const yakindaListe = [];
  for (const arr of gelecekWeb) {
    if (!Array.isArray(arr)) continue;
    for (const ep of arr) {
      const sh = ep && ep._embedded && ep._embedded.show;
      if (!sh || !sh.id || !sh.name || !sh.image || !(sh.image.medium || sh.image.original)) continue;
      if (['News', 'Talk Show', 'Game Show', 'Reality', 'Sports', 'Variety'].includes(sh.type)) continue;
      if (gorYak.has(sh.id) || gorYeni.has(sh.id)) continue;
      gorYak.add(sh.id);
      const yerel = byMaze.get(sh.id) || byNorm.get(sh.name.toLowerCase().trim());
      const tarih = ep.airdate || isoTarih(new Date(Date.now() + 864e5));
      const gun = gunFarki(tarih); // negatif = gelecek
      if (gun >= 0) continue;
      const net = (sh.webChannel && sh.webChannel.name) || (sh.network && sh.network.name) || 'Dijital';
      const sezonNo = Number(ep.season) > 0 ? Number(ep.season) : null;
      const bolumNo = Number(ep.number) > 0 ? Number(ep.number) : null;
      const bolumEtiket = (sezonNo && bolumNo)
        ? (sezonNo + '. Sezon · ' + bolumNo + '. Bölüm')
        : (sezonNo ? (sezonNo + '. Sezon') : '');
      yakindaListe.push({
        id: yerel ? yerel.id : ('tvmaze-' + sh.id),
        ad: yerel ? yerel.ad : sh.name,
        yil: sh.premiered ? parseInt(sh.premiered.slice(0, 4), 10) : new Date().getFullYear(),
        imdb: (yerel && yerel.imdb) || (sh.rating && sh.rating.average ? sh.rating.average.toFixed(1) : null),
        afis: (yerel && yerel.afis) || sh.image.medium || sh.image.original,
        tarih, gun,
        sezonNo, bolumNo,
        bolum: bolumEtiket,
        platform: net,
        skor: (sh.weight || 50) + ((sh.rating && sh.rating.average) || 7) * 5,
      });
    }
  }

  const popSirali = yeniListe.slice().sort((a, b) => (b.skor - a.skor) || (a.gun - b.gun)).slice(0, 18);
  const tarihSirali = yeniListe.slice().sort((a, b) => (a.gun - b.gun) || (b.skor - a.skor)).slice(0, 18);
  const yakindaSirali = yakindaListe.slice().sort((a, b) => (b.gun - a.gun) || (b.skor - a.skor)).slice(0, 18);

  if (!popSirali.length) return statikYedekOku();

  // Statik verideki one cikan dijital platform dizilerini (orn. Blade Runner 2099) koru
  const statik = statikYedekOku();
  const sabitYeni = ((statik && statik.yeni) || []).filter((x) => x && x.populer && gunFarki(x.tarih) <= 60);
  const yeniBirlesik = [];
  const gorYeniId = new Set();
  for (const x of [...sabitYeni, ...popSirali]) {
    if (!x || !x.id || gorYeniId.has(x.id)) continue;
    gorYeniId.add(x.id);
    yeniBirlesik.push(x);
  }
  const yeniTarihBirlesik = [];
  const gorTarihId = new Set();
  for (const x of [...sabitYeni, ...tarihSirali]) {
    if (!x || !x.id || gorTarihId.has(x.id)) continue;
    gorTarihId.add(x.id);
    yeniTarihBirlesik.push(x);
  }

  return {
    uretim: isoTarih(new Date()),
    canli: true,
    bolge: 'TR',
    pencereGun: 30,
    vizyonda: popSirali,
    yeni: yeniBirlesik.slice(0, 12),
    vizyondaTarih: tarihSirali,
    yeniTarih: yeniTarihBirlesik.slice(0, 12),
    yakinda: yakindaSirali,
    baslik: 'Yeni Diziler',
    vizyonEtiket: 'Yayındaki Yeni Diziler',
    yeniEtiket: 'Dijital Platformlarda Yeni',
  };
}

async function guncelAl(zorla) {
  if (process.env.CINEMAZE_TEST === '1') return statikYedekOku();
  const simdi = Date.now();
  if (!zorla && onbellekVeri && (simdi - onbellekZaman) < ONBELLEK_MS) return onbellekVeri;
  if (!ucusta) {
    ucusta = canliCek().then((v) => {
      if (v) { onbellekVeri = v; onbellekZaman = Date.now(); }
      ucusta = null;
      return onbellekVeri || v || statikYedekOku();
    }).catch(() => {
      ucusta = null;
      return onbellekVeri || statikYedekOku();
    });
  }
  return onbellekVeri || ucusta;
}

async function getir(req, res) {
  const veri = await guncelAl(false);
  if (!veri) return res.status(404).json({ hata: 'vizyon_yok' });
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(veri);
}

async function tvmazeDetay(idSayi) {
  const sid = parseInt(idSayi, 10);
  if (!Number.isFinite(sid) || sid <= 0) return null;
  const key = 'tvmaze-' + sid;
  const eski = detayOnbellek.get(key);
  if (eski && (Date.now() - eski.zaman) < ONBELLEK_MS) return eski.veri;

  const d = await alJson(`https://api.tvmaze.com/shows/${sid}?embed[]=cast&embed[]=crew&embed[]=seasons`);
  if (!d || !d.name) return null;

  const cast = (d._embedded && d._embedded.cast || []).slice(0, 8);
  const crew = (d._embedded && d._embedded.crew || []);
  const seasons = (d._embedded && d._embedded.seasons || []).filter((s) => s && s.number > 0);
  const creator = crew.find((c) => /creator|showrunner|executive/i.test(c.type || '')) || crew[0];
  const epTotal = seasons.reduce((acc, s) => acc + (s.episodeOrder || 0), 0);
  const net = (d.webChannel && d.webChannel.name) || (d.network && d.network.name) || 'Televizyon';
  const roller = {};
  cast.forEach((c) => { if (c.person && c.character) roller[c.person.name] = c.character.name; });

  const ozet = await trCevir(d.summary || '');
  const turler = (d.genres || []).map((g) => TUR_ESLE[g]).filter(Boolean);
  if (!turler.length) turler.push('Dram');

  const dizi = {
    id: key,
    tvmazeId: sid,
    ad: d.name,
    yil: d.premiered ? parseInt(d.premiered.slice(0, 4), 10) : null,
    imdb: d.rating && d.rating.average ? d.rating.average.toFixed(1) : null,
    imdb_oy: null,
    sure: seasons.length ? (epTotal ? `${seasons.length} Sezon · ${epTotal} Bölüm` : `${seasons.length} Sezon`) : null,
    turler,
    ozet: ozet || `${d.name}, dikkat çekici yeni bir televizyon dizisidir.`,
    yonetmen_adi: (creator && creator.person && creator.person.name) || net,
    oyuncular: cast.map((c) => c.person && c.person.name).filter(Boolean).join(', '),
    roller,
    temalar: ['#Yeni Dizi'],
    afis: (d.image && (d.image.original || d.image.medium)) || '',
    izle: [{ ad: net, url: d.officialSite || d.url || 'https://www.google.com/search?q=' + encodeURIComponent(d.name + ' izle'), tip: 'abonelik' }],
    youtubeId: null,
    kareler: [],
    analiz: '',
  };

  detayOnbellek.set(key, { zaman: Date.now(), veri: dizi });
  return dizi;
}

function hizliBul(id) {
  if (!id) return null;
  const cached = detayOnbellek.get(id);
  if (cached && cached.veri) return cached.veri;
  const statik = statikYedekOku();
  if (statik) {
    const havuz = [...(statik.vizyonda || []), ...(statik.yeni || []), ...(statik.yakinda || [])];
    const s = havuz.find((x) => x && x.id === id);
    if (s) return s;
  }
  return null;
}

async function dinamikBul(id) {
  const m = /^tvmaze-(\d+)$/i.exec(String(id || ''));
  if (m) return await tvmazeDetay(m[1]);
  return hizliBul(id);
}

if (process.env.CINEMAZE_TEST !== '1') {
  setTimeout(() => { guncelAl(true); }, 3000).unref();
  setInterval(() => { guncelAl(true); }, ONBELLEK_MS).unref();
}

async function ozetiTurkcelestir(metin) {
  return String(metin || '').trim();
}

module.exports = { getir, guncelAl, canliCek, tvmazeDetay, arsivGetir, arsivListesi, hizliBul, dinamikBul, ozetiTurkcelestir };

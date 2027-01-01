// sunucu/vizyon.js — CineLaby canli "Yeni Filmler" ve "Platformlara Yeni Gelenler" servisi.
//
// NE YAPAR:
//   1) TMDB'den Turkiye'de vizyona giren filmleri (son 1 ay + ununu koruyan
//      buyuk filmler icin 2 aya kadar) ve abonelik platformlarina (Netflix,
//      Prime Video, Disney+ vb.) yeni dusen filmleri ceker; 30 dakikada bir tazeler.
//   2) Onemsiz/az bilinen filmler yerine populer ve cok konusulan yeni filmleri
//      en basta tutar (GameLaby ile ayni populerlik oncelikli mantik).
//   3) Kesfedilen yeni filmleri `veri-yeni-arsiv.json` dosyasina kalici olarak
//      kaydeder — seritten kalksalar bile "Tum Dehlizler"de kalmaya devam ederler.
//   4) `GET /api/film/tmdb-<id>` isteginde tam film detayini TMDB'den getirir;
//      TMDB_API_KEY canli sunucuda tanimli degilse `sunucu/vizyon-detay.json`
//      yedeginden eksiksiz sunar.

'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const vm = require('vm');
const filmler = require('./filmler');

const KOK = path.join(__dirname, '..');
const AYAR_YOLU = path.join(KOK, '_vizyon_ayar.json');
const STATIK_YOLU = path.join(KOK, 'veriler-vizyon.js');
const DETAY_YEDEK_YOLU = path.join(__dirname, 'vizyon-detay.json');
const CEVIRI_YOLU = path.join(__dirname, 'vizyon-ceviri.json');
const ARSIV_YOLU = path.join(KOK, 'veri-yeni-arsiv.json');
const PENCERE_GUN = 30;      // standart 1 ay
const DEV_PENCERE = 60;      // ununu koruyan buyuk vizyon filmleri (2 ay)
const ONBELLEK_MS = 30 * 60 * 1000;   // 30 dk

function envAl(ad) {
  if (process.env[ad]) return process.env[ad];
  try {
    const s = fs.readFileSync(path.join(KOK, '.env'), 'utf8');
    const m = s.match(new RegExp('^\\s*' + ad + '\\s*=\\s*(.*?)\\s*$', 'm'));
    return m ? m[1].replace(/^["']|["']$/g, '').trim() : null;
  } catch (_) { return null; }
}

function ayarOku() {
  const vars = {
    gun: 30, akisGun: 14, enAzOy: 20,
    akisAltSinir: 6, akisUstSinir: 30, onVizyonGun: 7,
  };
  try {
    const j = JSON.parse(fs.readFileSync(AYAR_YOLU, 'utf8'));
    const n = (v, d) => (Number.isFinite(v) ? v : d);
    return {
      gun: Math.max(n(j.gun, vars.gun), PENCERE_GUN),
      akisGun: n(j.akisGun, vars.akisGun),
      enAzOy: n(j.enAzOy, vars.enAzOy),
      akisAltSinir: n(j.akisAltSinir, vars.akisAltSinir),
      akisUstSinir: Math.max(n(j.akisUstSinir, vars.akisUstSinir), 30),
      onVizyonGun: n(j.onVizyonGun, vars.onVizyonGun),
    };
  } catch (_) { return vars; }
}

function alJson(url) {
  return new Promise((resolve) => {
    let req;
    try {
      req = https.get(url, { headers: { 'User-Agent': 'CineLabyServer/1.0' } }, (r) => {
        if (r.statusCode !== 200) { r.resume(); resolve(null); return; }
        let b = '';
        r.on('data', (c) => { b += c; });
        r.on('end', () => {
          try { resolve(JSON.parse(b)); } catch (_) { resolve(null); }
        });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(15000, () => { req.destroy(); resolve(null); });
    } catch (_) { resolve(null); }
  });
}

async function topluIsle(dizi, eszamanli, fn) {
  const sonuclar = new Array(dizi.length);
  let i = 0;
  async function isci() {
    while (i < dizi.length) {
      const idx = i++;
      sonuclar[idx] = await fn(dizi[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(eszamanli, dizi.length) }, isci));
  return sonuclar;
}

const bugunIso = () => new Date().toISOString().slice(0, 10);
const geriIso = (gun) => new Date(Date.now() - gun * 864e5).toISOString().slice(0, 10);
const ileriIso = (gun) => new Date(Date.now() + gun * 864e5).toISOString().slice(0, 10);
const gunFarkiMutlak = (a, b) => Math.round(Math.abs(new Date(a) - new Date(b)) / 864e5);

function dijitalPlatformTemizle(note) {
  const s = String(note || '').trim();
  if (!s) return 'Dijital';
  if (/netflix/i.test(s)) return 'Netflix';
  if (/amazon|prime/i.test(s)) return 'Prime Video';
  if (/disney/i.test(s)) return 'Disney+';
  if (/hbo|\bmax\b/i.test(s)) return 'Max';
  if (/apple tv/i.test(s)) return 'Apple TV';
  if (/mubi/i.test(s)) return 'MUBI';
  if (/paramount/i.test(s)) return 'Paramount+';
  if (/hulu/i.test(s)) return 'Hulu';
  if (/peacock/i.test(s)) return 'Peacock';
  if (/tv\+/i.test(s)) return 'TV+';
  if (/\btod\b/i.test(s)) return 'TOD';
  if (/crunchyroll/i.test(s)) return 'Crunchyroll';
  return null; // bolgesel yabanci platform (orn. Movistar+)
}

async function yakindaDijitalTarihBul(tmdbId, apiKey, basIso, bitIso) {
  const j = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId + '/release_dates?api_key=' + apiKey);
  if (!j || !Array.isArray(j.results)) return null;
  let trAday = null;
  let globalAday = null;
  for (const ulke of j.results) {
    for (const x of (ulke.release_dates || [])) {
      if (x.type !== 4 || !x.release_date) continue;
      const dt = x.release_date.slice(0, 10);
      if (dt < basIso || dt > bitIso) continue;
      const plat = dijitalPlatformTemizle(x.note);
      if (!plat && ulke.iso_3166_1 !== 'TR') continue;
      const aday = { tarih: dt, platform: plat || 'Dijital' };
      if (ulke.iso_3166_1 === 'TR') {
        if (!trAday || aday.tarih < trAday.tarih) trAday = aday;
      } else {
        if (!globalAday || aday.tarih < globalAday.tarih) globalAday = aday;
      }
    }
  }
  return trAday || globalAday;
}

function tmdbEslemeKur() {
  const harita = new Map();
  for (const f of filmler.hepsi()) {
    let tid = f.tmdbId;
    if (!tid && Array.isArray(f.izle)) {
      for (const iz of f.izle) {
        const m = iz && iz.url && String(iz.url).match(/themoviedb\.org\/movie\/(\d+)/);
        if (m) { tid = parseInt(m[1], 10); break; }
      }
    }
    if (tid) harita.set(Number(tid), f);
  }
  return harita;
}

async function trVizyonTarihi(tmdbId, apiKey) {
  const j = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId + '/release_dates?api_key=' + apiKey);
  const tr = j && j.results && j.results.find((x) => x.iso_3166_1 === 'TR');
  if (!tr || !Array.isArray(tr.release_dates)) return null;
  for (const tip of [3, 2]) {
    const uygun = tr.release_dates
      .filter((x) => x.type === tip && x.release_date)
      .map((x) => x.release_date.slice(0, 10))
      .sort();
    // ILK sinema gosterim tarihi alinir (uygun[0]): eski filmlerin yeniden
    // gosterimleri (re-release, orn. Dune 2021/2024) yeni vizyon sayilmaz.
    if (uygun.length) return uygun[0];
  }
  return null;
}

async function trSaglayicilar(tmdbId, apiKey) {
  const j = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId + '/watch/providers?api_key=' + apiKey);
  const tr = j && j.results && j.results.TR;
  if (!tr || !Array.isArray(tr.flatrate) || !tr.flatrate.length) return [];
  const gor = new Set();
  return tr.flatrate.map((x) => x.provider_name).filter((n) => {
    if (!n || gor.has(n)) return false;
    gor.add(n);
    return true;
  });
}

function htmlTemizle(s) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function turkceMi(metin) {
  const s = String(metin || '').trim();
  if (s.length < 4) return true;
  const trHarf = (s.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
  const trKelime = (s.match(/\b(bir|ve|bu|için|ile|olan|olarak|ancak|fakat|daha|çok|kendi|film|filmde|dünya|dünyasında|hikaye|hikâye|hayatta|karşı|yeni|tüm|kadar|sonra|önce|tarafından|gibi|üzerinde|içinde|arasında|başlar)\b/gi) || []).length;
  const enKelime = (s.match(/\b(the|and|with|from|into|that|this|their|when|where|which|about|after|before|through|between|against|while|your|you|are|is|was|were|have|has|had|will|must|can|his|her|they|them|who|what|world|story|life|man|woman|family|young|must|find|becomes|pulls|pulled|murder|investigation)\b/gi) || []).length;
  if (trHarf >= 2 && trKelime >= 1 && enKelime <= trKelime) return true;
  if (enKelime < 2 && trHarf >= 1) return true;
  if (enKelime === 0 && trKelime >= 1) return true;
  return false;
}

function parcalaraBol(metin, maxUzunluk) {
  if (metin.length <= maxUzunluk) return [metin];
  const cumleler = metin.match(/[^.!?]+[.!?]*\s*/g) || [metin];
  const parcalar = [];
  let guncel = '';
  for (const c of cumleler) {
    if (guncel && (guncel.length + c.length) > maxUzunluk) {
      parcalar.push(guncel.trim());
      guncel = c;
    } else {
      guncel += c;
    }
  }
  if (guncel.trim()) parcalar.push(guncel.trim());
  return parcalar.length ? parcalar : [metin.slice(0, maxUzunluk)];
}

const ceviriOnbellek = new Map();
let statikCeviriler = null;
function statikCeviriOku() {
  if (statikCeviriler) return statikCeviriler;
  try {
    const j = JSON.parse(fs.readFileSync(CEVIRI_YOLU, 'utf8'));
    statikCeviriler = (j && typeof j === 'object') ? j : {};
  } catch (_) { statikCeviriler = {}; }
  return statikCeviriler;
}

const GEMINI_MODELLER = [
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-3.6-flash',
];
let aktifGeminiModel = null;

function geminiPost(model, apiKey, metin) {
  return new Promise((resolve) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: 'Asagidaki film ozetini dogal ve akici Turkceye cevir. Sadece Turkce ceviriyi yaz, baska aciklama veya tirnak ekleme:\n\n' + metin }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
    });
    const req = https.request(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey),
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      (r) => {
        let d = '';
        r.on('data', (c) => { d += c; });
        r.on('end', () => {
          if (r.statusCode !== 200) { resolve({ ok: false, status: r.statusCode }); return; }
          try {
            const j = JSON.parse(d);
            const t = j && j.candidates && j.candidates[0] && j.candidates[0].content &&
              j.candidates[0].content.parts && j.candidates[0].content.parts.map((p) => p.text || '').join('').trim();
            resolve(t ? { ok: true, text: t } : { ok: false, status: 200 });
          } catch (_) { resolve({ ok: false, status: 200 }); }
        });
      }
    );
    req.on('error', () => resolve({ ok: false, status: 0 }));
    req.setTimeout(12000, () => { req.destroy(); resolve({ ok: false, status: 0 }); });
    req.write(body);
    req.end();
  });
}

async function geminiIleCevir(metin) {
  const apiKey = envAl('GEMINI_API_KEY');
  if (!apiKey) return null;
  const liste = aktifGeminiModel
    ? [aktifGeminiModel, ...GEMINI_MODELLER.filter((m) => m !== aktifGeminiModel)]
    : GEMINI_MODELLER;
  for (const m of liste) {
    const r = await geminiPost(m, apiKey, metin);
    if (r && r.ok && r.text) {
      aktifGeminiModel = m;
      return r.text.replace(/^["'«»]+|["'«»]+$/g, '').trim();
    }
    if (r && r.status !== 404 && r.status !== 429 && r.status !== 400) break;
  }
  return null;
}

async function ozetiTurkcelestir(metin, kayitId) {
  const statik = statikCeviriOku();
  if (kayitId && statik[kayitId]) return statik[kayitId];
  const temiz = htmlTemizle(metin);
  if (!temiz || turkceMi(temiz)) return temiz;
  if (ceviriOnbellek.has(temiz)) return ceviriOnbellek.get(temiz);

  // 1) Gemini API (Render dahil her sunucuda engellenmeden calisir)
  try {
    const g = await geminiIleCevir(temiz);
    if (g && g.length >= 10 && turkceMi(g)) {
      if (ceviriOnbellek.size > 600) ceviriOnbellek.clear();
      ceviriOnbellek.set(temiz, g);
      return g;
    }
  } catch (_) {}

  // 2) Google Translate lightweight endpoint (clients5)
  try {
    const parcalar = parcalaraBol(temiz, 900);
    const cevrilenler = [];
    let basarili = true;
    for (const p of parcalar) {
      const j = await alJson(
        'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=tr&q=' + encodeURIComponent(p)
      );
      let parcaCeviri = '';
      if (Array.isArray(j)) {
        if (typeof j[0] === 'string') parcaCeviri = j.join(' ');
        else if (Array.isArray(j[0]) && typeof j[0][0] === 'string') parcaCeviri = j.map((x) => (Array.isArray(x) ? x[0] : '')).join(' ');
      }
      if (!parcaCeviri || !parcaCeviri.trim()) { basarili = false; break; }
      cevrilenler.push(parcaCeviri.trim());
    }
    if (basarili && cevrilenler.length) {
      const sonuc = cevrilenler.join(' ').replace(/\s+/g, ' ').trim();
      if (ceviriOnbellek.size > 600) ceviriOnbellek.clear();
      ceviriOnbellek.set(temiz, sonuc);
      return sonuc;
    }
  } catch (_) {}

  // 3) Yedek: MyMemory API
  try {
    const parcalar = parcalaraBol(temiz, 450);
    const cevrilenler = [];
    let basarili = true;
    for (const p of parcalar) {
      const j = await alJson(
        'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(p) + '&langpair=en|tr'
      );
      const t = j && j.responseData && j.responseData.translatedText;
      if (!t || j.quotaFinished || /^MYMEMORY WARNING/i.test(t)) { basarili = false; break; }
      cevrilenler.push(htmlTemizle(t));
    }
    if (basarili && cevrilenler.length) {
      const sonuc = cevrilenler.join(' ').replace(/\s+/g, ' ').trim();
      if (ceviriOnbellek.size > 600) ceviriOnbellek.clear();
      ceviriOnbellek.set(temiz, sonuc);
      return sonuc;
    }
  } catch (_) {}

  return temiz;
}

const enBilgiOnbellek = new Map();

async function enBilgiAl(tmdbId, apiKey) {
  if (enBilgiOnbellek.has(tmdbId)) return enBilgiOnbellek.get(tmdbId);
  const en = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId + '?api_key=' + apiKey + '&language=en-US');
  if (en && en.id) {
    if (enBilgiOnbellek.size > 600) enBilgiOnbellek.clear();
    enBilgiOnbellek.set(tmdbId, en);
    return en;
  }
  return null;
}

async function ingilizceAdBul(tmdbId, r, apiKey) {
  if (r && r.original_language === 'en' && r.original_title) return r.original_title;
  const en = await enBilgiAl(tmdbId, apiKey);
  if (en && en.title) return en.title;
  return (r && (r.original_title || r.title)) || '';
}

async function ingilizceOzetVarMi(tmdbId, mevcutOzet, apiKey) {
  if ((mevcutOzet || '').trim().length >= 40) return mevcutOzet;
  const en = await enBilgiAl(tmdbId, apiKey);
  return (en && en.overview && en.overview.length > (mevcutOzet || '').length) ? en.overview : (mevcutOzet || '');
}

function statikYedekOku() {
  try {
    const kod = fs.readFileSync(STATIK_YOLU, 'utf8');
    const kutu = {};
    vm.runInNewContext(kod + '\nthis.VIZYON_VERISI = VIZYON_VERISI;', kutu, { timeout: 500 });
    return kutu.VIZYON_VERISI || null;
  } catch (_) { return null; }
}

function detayYedekOku() {
  try {
    const j = JSON.parse(fs.readFileSync(DETAY_YEDEK_YOLU, 'utf8'));
    return (j && typeof j === 'object') ? j : {};
  } catch (_) { return {}; }
}

// ── Kalici Arsiv ("Tum Dehlizler"de kalmasi icin) ────────────────────────
function arsivOku() {
  try {
    const j = JSON.parse(fs.readFileSync(ARSIV_YOLU, 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch (_) { return []; }
}

function arsivGuncelle(kayitlar) {
  if (!Array.isArray(kayitlar) || !kayitlar.length) return;
  const mevcut = arsivOku();
  const harita = new Map();
  for (const x of mevcut) {
    if (x && x.id) harita.set(x.id, x);
  }
  let degisti = false;
  for (const k of kayitlar) {
    if (!k || !k.id || !String(k.id).startsWith('tmdb-') || !k.ad || !k.afis) continue;
    const onceki = harita.get(k.id);
    const yeniKayit = {
      id: k.id,
      tmdbId: k.tmdbId || null,
      ad: k.ad,
      yil: k.yil || null,
      imdb: k.imdb || null,
      afis: k.afis,
      turler: Array.isArray(k.turler) ? k.turler : (onceki && onceki.turler) || [],
      temalar: Array.isArray(k.temalar) ? k.temalar : (onceki && onceki.temalar) || [],
      tarih: k.tarih || (onceki && onceki.tarih) || null,
    };
    if (!onceki || onceki.ad !== yeniKayit.ad || onceki.afis !== yeniKayit.afis) {
      harita.set(k.id, yeniKayit);
      degisti = true;
    }
  }
  if (degisti) {
    try {
      fs.writeFileSync(ARSIV_YOLU, JSON.stringify([...harita.values()], null, 2), 'utf8');
    } catch (_) {}
  }
}

function arsivListesi() {
  const yerelIdler = new Set(filmler.hepsi().map((f) => f.id));
  const yerelAdlar = new Set(filmler.hepsi().map((f) => String(f.ad || '').toLowerCase().trim()));
  return arsivOku().filter((x) => {
    if (!x || !x.id || !x.ad || !x.afis) return false;
    if (yerelIdler.has(x.id)) return false;
    if (yerelAdlar.has(String(x.ad).toLowerCase().trim())) return false;
    return true;
  });
}

function arsivGetir(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({ filmler: arsivListesi() });
}

function filmSkorHesapla(oy, pop, gun, eskiYenidenGosterim) {
  let skor = 0;
  if (pop > 0) skor += Math.log10(pop + 1) * 55;
  if (oy > 0) skor += Math.log10(oy + 1) * 28;
  // Taze cikis destegi (esit populerlikte yeniyi one alir, ama dev filmleri ezmez)
  if (gun >= -7 && gun <= 7) skor += 28;
  else if (gun <= 14) skor += 18;
  else if (gun <= PENCERE_GUN) skor += 8;
  else if (gun > PENCERE_GUN) skor -= (gun - PENCERE_GUN) * 0.9;
  // Yillar once cikmis yeniden gosterim filmleri yepyeni hitlerin onune gecmesin
  if (eskiYenidenGosterim) skor -= 22;
  return skor;
}

let onbellekVeri = null;
let onbellekZaman = 0;
let ucusta = null;

async function canliCek() {
  const apiKey = envAl('TMDB_API_KEY');
  if (!apiKey) return statikYedekOku();

  const ayar = ayarOku();
  const bugun = bugunIso();
  const buYil = new Date().getFullYear();
  const esleme = tmdbEslemeKur();

  // 1) Vizyonda (TR sinema gosterimi — ilk 2 sayfa ki buyuk filmler kacmasin)
  const [np1, np2] = await Promise.all([
    alJson('https://api.themoviedb.org/3/movie/now_playing?api_key=' + apiKey + '&region=TR&language=tr-TR&page=1'),
    alJson('https://api.themoviedb.org/3/movie/now_playing?api_key=' + apiKey + '&region=TR&language=tr-TR&page=2'),
  ]);
  const hamHarita = new Map();
  for (const r of [...((np1 && np1.results) || []), ...((np2 && np2.results) || [])]) {
    if (r && r.id && !hamHarita.has(r.id)) hamHarita.set(r.id, r);
  }
  const hamVizyon = [...hamHarita.values()].slice(0, 32);

  const vizyonIslenmis = await topluIsle(hamVizyon, 6, async (r) => {
    if (!r || !r.poster_path) return null;
    // Eski yillara ait yeniden gosterimleri (re-release) tamamen ele:
    // ilk global cikisi 450 gunden (~15 ay) eski filmler "Yeni Filmler"e girmez.
    if (r.release_date) {
      const globalYas = Math.round((new Date(bugun) - new Date(r.release_date)) / 864e5);
      if (Number.isFinite(globalYas) && globalYas > 450) return null;
    }
    const trTarih = await trVizyonTarihi(r.id, apiKey);
    if (!trTarih) return null;
    const ileri = new Date(trTarih) > new Date(bugun);
    const fark = gunFarkiMutlak(bugun, trTarih);
    const oy = r.vote_count || 0;
    const pop = r.popularity || 0;
    const buyukHit = pop >= 35 || oy >= 350;

    if (ileri && fark > ayar.onVizyonGun) return null;
    if (!ileri) {
      if (fark > DEV_PENCERE) return null;
      if (fark > PENCERE_GUN && !buyukHit) return null;
    }

    const ozet = await ingilizceOzetVarMi(r.id, r.overview, apiKey);
    if (ozet.trim().length < 40) return null;
    const ingAd = await ingilizceAdBul(r.id, r, apiKey);

    const yil = parseInt((r.release_date || '').slice(0, 4), 10) || null;
    const gun = ileri ? -fark : fark;

    return {
      tmdbId: r.id,
      ad: ingAd || r.original_title || r.title,
      yil: yil,
      imdb: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
      poster: r.poster_path,
      oy: oy,
      pop: pop,
      tarih: trTarih,
      gun: gun,
      maxGun: buyukHit ? DEV_PENCERE : PENCERE_GUN,
      populer: buyukHit,
      _skor: filmSkorHesapla(oy, pop, gun, false),
    };
  });

  const vizyonHavuz = vizyonIslenmis.filter(Boolean);
  const vizyon = vizyonHavuz.slice()
    .sort((x, y) => (y._skor - x._skor) || (x.gun - y.gun))
    .slice(0, 14);
  const vizyonTarih = vizyonHavuz.slice()
    .sort((x, y) => (x.gun - y.gun) || (y._skor - x._skor))
    .slice(0, 14);

  // 2) Platformlara Yeni Gelenler (TR flatrate — populerlik oncelikli)
  let hamAkis = [];
  for (let p = ayar.akisGun; p <= ayar.akisUstSinir; p += 4) {
    const dsc = await alJson(
      'https://api.themoviedb.org/3/discover/movie?api_key=' + apiKey +
      '&language=tr-TR&watch_region=TR&with_watch_monetization_types=flatrate' +
      '&sort_by=popularity.desc' +
      '&primary_release_date.gte=' + geriIso(p) +
      '&primary_release_date.lte=' + bugun +
      '&vote_count.gte=' + ayar.enAzOy + '&page=1'
    );
    hamAkis = (dsc && dsc.results) || [];
    if (hamAkis.length >= ayar.akisAltSinir || p >= ayar.akisUstSinir) break;
  }

  const vizyonIdSet = new Set(vizyon.map((v) => v.tmdbId));
  const akisIslenmis = await topluIsle(hamAkis.slice(0, 18), 6, async (r) => {
    if (!r || !r.poster_path || vizyonIdSet.has(r.id)) return null;
    const saglayicilar = await trSaglayicilar(r.id, apiKey);
    if (!saglayicilar.length) return null;
    const ozet = await ingilizceOzetVarMi(r.id, r.overview, apiKey);
    if (ozet.trim().length < 40) return null;
    const ingAd = await ingilizceAdBul(r.id, r, apiKey);
    const gun = r.release_date ? gunFarkiMutlak(bugun, r.release_date) : null;
    const oy = r.vote_count || 0;
    const pop = r.popularity || 0;
    return {
      tmdbId: r.id,
      ad: ingAd || r.original_title || r.title,
      yil: parseInt((r.release_date || '').slice(0, 4), 10) || null,
      imdb: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
      poster: r.poster_path,
      oy: oy,
      pop: pop,
      tarih: r.release_date || null,
      gun: gun,
      maxGun: DEV_PENCERE,
      populer: pop >= 30 || oy >= 200,
      platform: saglayicilar.join(', '),
      _skor: filmSkorHesapla(oy, pop, gun === null ? 15 : gun, false),
    };
  });

  const akisHavuz = akisIslenmis.filter(Boolean);
  const akis = akisHavuz.slice()
    .sort((x, y) => (y._skor - x._skor) || ((x.gun === null ? 999 : x.gun) - (y.gun === null ? 999 : y.gun)))
    .slice(0, 10);
  const akisTarih = akisHavuz.slice()
    .sort((x, y) => ((x.gun === null ? 999 : x.gun) - (y.gun === null ? 999 : y.gun)) || (y._skor - x._skor))
    .slice(0, 10);

  if (!vizyon.length && !akis.length) return statikYedekOku();

  const kayitDonustur = (a, tur) => {
    const yerel = esleme.get(Number(a.tmdbId));
    if (yerel) {
      const k = {
        id: yerel.id,
        tmdbId: a.tmdbId,
        ad: yerel.ad,
        yil: yerel.yil || a.yil || null,
        afis: yerel.afis || ('https://image.tmdb.org/t/p/w500' + a.poster),
        tarih: a.tarih,
        gun: a.gun,
        maxGun: a.maxGun,
        populer: a.populer,
        skor: Math.round(a._skor || 0),
      };
      if (tur === 'akis') k.platform = a.platform;
      return k;
    }
    const k = {
      id: 'tmdb-' + a.tmdbId,
      tmdbId: a.tmdbId,
      ad: a.ad,
      yil: a.yil,
      imdb: a.imdb,
      afis: 'https://image.tmdb.org/t/p/w500' + a.poster,
      tarih: a.tarih,
      gun: a.gun,
      maxGun: a.maxGun,
      populer: a.populer,
      skor: Math.round(a._skor || 0),
    };
    if (tur === 'akis') k.platform = a.platform;
    return k;
  };

  // 3) Yakinda Cikacaklar (gelecek 30 gun: TR sinema vizyonu + platformlara gelecekler)
  const yarin = ileriIso(1);
  const otuzGunSonra = ileriIso(30);
  const [yakVizHam, yakDigHam] = await Promise.all([
    alJson(
      'https://api.themoviedb.org/3/discover/movie?api_key=' + apiKey +
      '&region=TR&language=tr-TR&with_release_type=2|3' +
      '&release_date.gte=' + yarin + '&release_date.lte=' + otuzGunSonra +
      '&sort_by=popularity.desc&page=1'
    ),
    alJson(
      'https://api.themoviedb.org/3/discover/movie?api_key=' + apiKey +
      '&watch_region=TR&language=tr-TR&with_release_type=4' +
      '&release_date.gte=' + yarin + '&release_date.lte=' + otuzGunSonra +
      '&sort_by=popularity.desc&page=1'
    ),
  ]);

  const yakVizIslenmis = await topluIsle(((yakVizHam && yakVizHam.results) || []).slice(0, 20), 6, async (r) => {
    if (!r || !r.poster_path) return null;
    const trTarih = await trVizyonTarihi(r.id, apiKey);
    const hedefTarih = (trTarih && trTarih >= yarin && trTarih <= otuzGunSonra)
      ? trTarih
      : (r.release_date && r.release_date >= yarin && r.release_date <= otuzGunSonra ? r.release_date : null);
    if (!hedefTarih) return null;
    const ozet = await ingilizceOzetVarMi(r.id, r.overview, apiKey);
    if (ozet.trim().length < 20) return null;
    const ingAd = await ingilizceAdBul(r.id, r, apiKey);
    const fark = gunFarkiMutlak(bugun, hedefTarih);
    return {
      tmdbId: r.id,
      ad: ingAd || r.original_title || r.title,
      yil: parseInt(hedefTarih.slice(0, 4), 10) || null,
      imdb: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
      poster: r.poster_path,
      tarih: hedefTarih,
      gun: -fark,
      maxGun: 30,
      populer: (r.popularity || 0) >= 20,
      _skor: (r.popularity || 0) * 10,
    };
  });
  const yakViz = yakVizIslenmis.filter(Boolean)
    .sort((x, y) => (y.gun - x.gun) || (y._skor - x._skor))
    .slice(0, 14);

  const yakVizSet = new Set(yakViz.map((v) => v.tmdbId));
  const yakDigIslenmis = await topluIsle(((yakDigHam && yakDigHam.results) || []).slice(0, 20), 6, async (r) => {
    if (!r || !r.poster_path || yakVizSet.has(r.id)) return null;
    const dig = await yakindaDijitalTarihBul(r.id, apiKey, yarin, otuzGunSonra);
    if (!dig) return null;
    const ozet = await ingilizceOzetVarMi(r.id, r.overview, apiKey);
    if (ozet.trim().length < 20) return null;
    const ingAd = await ingilizceAdBul(r.id, r, apiKey);
    const fark = gunFarkiMutlak(bugun, dig.tarih);
    return {
      tmdbId: r.id,
      ad: ingAd || r.original_title || r.title,
      yil: parseInt((r.release_date || dig.tarih).slice(0, 4), 10) || null,
      imdb: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
      poster: r.poster_path,
      tarih: dig.tarih,
      gun: -fark,
      maxGun: 30,
      populer: (r.popularity || 0) >= 20,
      platform: dig.platform,
      _skor: (r.popularity || 0) * 10,
    };
  });
  const yakDig = yakDigIslenmis.filter(Boolean)
    .sort((x, y) => (y.gun - x.gun) || (y._skor - x._skor))
    .slice(0, 12);

  const vizyonKayitlar = vizyon.map((a) => kayitDonustur(a, 'vizyon'));
  const akisKayitlar = akis.map((a) => kayitDonustur(a, 'akis'));
  const vizyonTarihKayitlar = vizyonTarih.map((a) => kayitDonustur(a, 'vizyon'));
  const akisTarihKayitlar = akisTarih.map((a) => kayitDonustur(a, 'akis'));
  const yakindaVizyonKayitlar = yakViz.map((a) => kayitDonustur(a, 'vizyon'));
  const yakindaPlatformKayitlar = yakDig.map((a) => kayitDonustur(a, 'akis'));

  // Kesfedilen yeni filmleri "Tum Dehlizler" arsivine kalici kaydet
  arsivGuncelle(vizyonKayitlar.concat(akisKayitlar, vizyonTarihKayitlar, akisTarihKayitlar));

  return {
    uretim: bugun,
    canli: true,
    bolge: 'TR',
    pencereGun: DEV_PENCERE,
    vizyonda: vizyonKayitlar,
    yeni: akisKayitlar,
    vizyondaTarih: vizyonTarihKayitlar,
    yeniTarih: akisTarihKayitlar,
    yakindaVizyon: yakindaVizyonKayitlar,
    yakindaPlatform: yakindaPlatformKayitlar,
    baslik: 'Yeni Filmler',
    altYazi: "En yakın tarihte vizyona girenler ve platformlara yeni düşenler.",
    altYaziPopuler: "Yakın tarihte çıkan en popüler filmler — en popülerden aza doğru.",
    vizyonEtiket: 'Vizyonda Öne Çıkanlar',
    yeniEtiket: 'Platformlara Yeni Gelenler',
    yakindaPlatformEtiket: 'Platformlara Yakında',
    bildiri: "Tarihe göre görünümde en yakın tarihte vizyona giren filmler, Popülerliğe göre görünümde ise en çok konuşulan yeni filmler en başta sıralanır. Şeritten kalkan filmler Tüm Dehlizler arşivinde kalmaya devam eder.",
  };
}

async function guncelAl(zorla) {
  const simdi = Date.now();
  if (!zorla && onbellekVeri && (simdi - onbellekZaman) < ONBELLEK_MS) {
    return onbellekVeri;
  }
  if (!ucusta) {
    ucusta = canliCek().then((veri) => {
      if (veri) {
        onbellekVeri = veri;
        onbellekZaman = Date.now();
      }
      ucusta = null;
      return onbellekVeri || veri || statikYedekOku();
    }).catch(() => {
      ucusta = null;
      return onbellekVeri || statikYedekOku();
    });
  }
  return onbellekVeri ? onbellekVeri : ucusta;
}

async function getir(req, res) {
  const veri = await guncelAl(false);
  if (!veri) return res.status(404).json({ hata: 'vizyon_yok' });
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(veri);
}

// ── Dinamik film detayi (/api/film/tmdb-<id>) ───────────────────────────
const detayOnbellek = new Map();

async function tmdbFilmDetay(tmdbId) {
  const tid = parseInt(tmdbId, 10);
  if (!Number.isFinite(tid) || tid <= 0) return null;

  const eski = detayOnbellek.get(tid);
  if (eski && (Date.now() - eski.zaman) < ONBELLEK_MS) return eski.veri;

  const apiKey = envAl('TMDB_API_KEY');
  if (apiKey) {
    const d = await alJson(
      'https://api.themoviedb.org/3/movie/' + tid +
      '?api_key=' + apiKey +
      '&language=tr-TR&append_to_response=credits,videos,watch/providers,images&include_image_language=null,en'
    );
    if (d && d.id) {
      let en = null;
      let ozet = d.overview || '';
      if (ozet.trim().length < 20 || d.original_language !== 'en') {
        en = await enBilgiAl(tid, apiKey);
      }
      if (ozet.trim().length < 20 && en && en.overview) {
        ozet = en.overview;
      }
      ozet = await ozetiTurkcelestir(ozet, 'tmdb-' + tid);
      const ingAd = (d.original_language === 'en' && d.original_title)
        ? d.original_title
        : ((en && en.title) || d.original_title || d.title || ('Film #' + tid));
      const afisPath = d.poster_path || (en && en.poster_path) || '';

      const ekip = d.credits || {};
      const yonetmen = (ekip.crew || []).find((c) => c.job === 'Director');
      const kadro = (ekip.cast || []).slice(0, 6);
      const roller = {};
      kadro.forEach((c) => { if (c.name && c.character) roller[c.name] = c.character; });

      const videolar = (d.videos && d.videos.results) || [];
      const fragman = videolar.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
                      videolar.find((v) => v.site === 'YouTube');

      const trProv = d['watch/providers'] && d['watch/providers'].results && d['watch/providers'].results.TR;
      const izle = [];
      const link = (trProv && trProv.link) || ('https://www.themoviedb.org/movie/' + tid + '/watch?locale=TR');
      const ekleTip = (liste, tip) => {
        (liste || []).forEach((p) => {
          if (p && p.provider_name && !izle.some((x) => x.ad === p.provider_name && x.tip === tip)) {
            izle.push({ ad: p.provider_name, url: link, tip });
          }
        });
      };
      if (trProv) {
        ekleTip(trProv.flatrate, 'abonelik');
        ekleTip(trProv.rent, 'kiralik');
        ekleTip(trProv.buy, 'satin');
      }

      const kareler = ((d.images && d.images.backdrops) || [])
        .slice(0, 4)
        .map((b) => 'https://image.tmdb.org/t/p/w1280' + b.file_path);

      const film = {
        id: 'tmdb-' + tid,
        tmdbId: tid,
        ad: ingAd,
        ad_tr: d.title || null,
        yil: parseInt((d.release_date || '').slice(0, 4), 10) || null,
        imdb: d.vote_average ? Number(d.vote_average).toFixed(1) : null,
        imdb_oy: d.vote_count || 0,
        youtubeId: fragman ? fragman.key : null,
        sure: d.runtime || null,
        turler: (d.genres || []).map((g) => g.name).filter(Boolean),
        ozet: ozet,
        yonetmen_adi: yonetmen ? yonetmen.name : 'Bilinmiyor',
        oyuncular: kadro.map((c) => c.name).filter(Boolean).join(', '),
        temalar: [],
        afis: afisPath ? ('https://image.tmdb.org/t/p/w500' + afisPath) : '',
        izle: izle,
        roller: roller,
        kareler: kareler,
        analiz: '',
      };

      detayOnbellek.set(tid, { zaman: Date.now(), veri: film });
      return film;
    }
  }

  // Yedek 1: sunucu/vizyon-detay.json (Render'da TMDB_API_KEY yoksa bile tam detay acilsin)
  const yedekler = detayYedekOku();
  if (yedekler['tmdb-' + tid]) {
    const y = Object.assign({}, yedekler['tmdb-' + tid]);
    if (y.ozet && !turkceMi(y.ozet)) {
      y.ozet = await ozetiTurkcelestir(y.ozet, 'tmdb-' + tid);
    }
    detayOnbellek.set(tid, { zaman: Date.now(), veri: y });
    return y;
  }

  // Yedek 2: statik veriler-vizyon.js veya arsiv kaydindan temel kart
  const statik = statikYedekOku();
  const havuz = [
    ...((statik && statik.vizyonda) || []),
    ...((statik && statik.yeni) || []),
    ...((statik && statik.yakindaVizyon) || []),
    ...((statik && statik.yakindaPlatform) || []),
    ...arsivOku(),
  ];
  const temel = havuz.find((x) => x && (x.id === 'tmdb-' + tid || Number(x.tmdbId) === tid));
  if (temel && temel.ad) {
    return {
      id: 'tmdb-' + tid,
      tmdbId: tid,
      ad: temel.ad,
      ad_tr: temel.ad,
      yil: temel.yil || null,
      imdb: temel.imdb || null,
      imdb_oy: 0,
      youtubeId: null,
      sure: null,
      turler: temel.turler || [],
      ozet: '',
      yonetmen_adi: 'Bilinmiyor',
      oyuncular: '',
      temalar: temel.temalar || [],
      afis: temel.afis || '',
      izle: [{ ad: 'TMDB', url: 'https://www.themoviedb.org/movie/' + tid + '/watch?locale=TR', tip: 'bilgi' }],
      roller: {},
      kareler: [],
      analiz: '',
    };
  }
  return null;
}

// Statik veriler-vizyon.js + sunucu/vizyon-detay.json dosyalarini uretir
async function statikUret() {
  const veri = await canliCek();
  if (!veri) throw new Error('TMDB verisi alinamadi');
  const kopya = Object.assign({}, veri);
  delete kopya.canli;

  const govde =
    '// veriler-vizyon.js — Ana sayfadaki "Yeni Filmler" seridinin verisi.\n' +
    '// OTOMATIK URETILDI. Kaynak: TMDB (populerlik oncelikli)\n' +
    '// ' + kopya.uretim + ' | ' + (kopya.vizyonda || []).length + ' vizyon + ' +
    (kopya.yeni || []).length + ' platform\n\n' +
    'var VIZYON_VERISI = ' + JSON.stringify(kopya, null, 4) + ';\n';
  fs.writeFileSync(STATIK_YOLU, govde, 'utf8');

  // Tum tmdb-* kartlarinin detaylarini sunucu/vizyon-detay.json'a on-bellege al
  const detayHarita = detayYedekOku();
  const dinamikler = [
    ...(kopya.vizyonda || []),
    ...(kopya.yeni || []),
    ...(kopya.vizyondaTarih || []),
    ...(kopya.yeniTarih || []),
    ...(kopya.yakindaVizyon || []),
    ...(kopya.yakindaPlatform || []),
  ].filter((k) => k && String(k.id).startsWith('tmdb-') && k.tmdbId);
  const tekilDinamik = [...new Map(dinamikler.map((k) => [k.id, k])).values()];
  await topluIsle(tekilDinamik, 5, async (k) => {
    const d = await tmdbFilmDetay(k.tmdbId);
    if (d) detayHarita[d.id] = d;
  });
  fs.writeFileSync(DETAY_YEDEK_YOLU, JSON.stringify(detayHarita, null, 2), 'utf8');
  return kopya;
}

if (envAl('TMDB_API_KEY')) {
  setTimeout(() => { guncelAl(true); }, 2500).unref();
  setInterval(() => { guncelAl(true); }, ONBELLEK_MS).unref();
}

module.exports = { getir, guncelAl, canliCek, tmdbFilmDetay, arsivGetir, arsivListesi, statikUret, ozetiTurkcelestir };

// sunucu/vizyon.js — GameLaby canli coklu-platform "Yeni Oyunlar" servisi.
//
// NE YAPAR:
//   1) PC/Steam (Anlik En Cok Oynananlar + Global/TR Cok Satanlar + Populer Yeniler)
//      VE Konsol/Coklu-Platform (Metacritic: PS5, Xbox Series X|S, Nintendo Switch 2, PC)
//      kaynaklarini birlestirerek son 1-2 ayin en onemli oyunlarini ceker.
//   2) Kucuk/onemsiz oyunlari eler; GTA 6 gibi konsola ozel dev hitler dahil en
//      populer yeni oyunlari ununu korudugu surece (1-3 ay) EN BASTA tutar.
//   3) Kesfedilen tum onemli yeni oyunlar (`steam-*` ve `mc-*`) `veri-yeni-arsiv.json`
//      dosyasina kalici olarak arsivlenir — "Yeni Oyunlar" seridinden kalktiklarinda
//      bile "Tum Oyunlar" sayfasinda ve aramada kalmaya devam ederler.
//   4) `GET /api/film/steam-<appid>` ve `GET /api/film/mc-<slug>` uclariyla
//      dinamik oyun detay sayfasini acar.

'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const vm = require('vm');
const filmler = require('./filmler');

const KOK = path.join(__dirname, '..');
const STATIK_YOLU = path.join(KOK, 'veriler-vizyon.js');
const CEVIRI_YOLU = path.join(__dirname, 'vizyon-ceviri.json');
const ARSIV_YOLU = path.join(KOK, 'veri-yeni-arsiv.json');

function envAl(ad) {
  if (process.env[ad]) return process.env[ad];
  try {
    const s = fs.readFileSync(path.join(KOK, '.env'), 'utf8');
    const m = s.match(new RegExp('^\\s*' + ad + '\\s*=\\s*(.*?)\\s*$', 'm'));
    return m ? m[1].replace(/^["']|["']$/g, '').trim() : null;
  } catch (_) { return null; }
}
const PENCERE_GUN = 30;      // standart yeni oyun penceresi (1 ay)
const DEV_PENCERE = 60;      // ununu koruyan buyuk oyunlar (2 ay)
const EFSANE_PENCERE = 90;   // jenerasyonluk dev hitler (orn. GTA 6)
const ONBELLEK_MS = 30 * 60 * 1000;   // 30 dk
const MC_API_KEY = '1MOZgmNFxvmljaQR1X9KAij9Mo4xAY3u';
const MC_IMG_BASE = 'https://www.metacritic.com/a/img/catalog';

const AYLAR = {
  oca: 1, 'şub': 2, sub: 2, mar: 3, nis: 4, may: 5, haz: 6,
  tem: 7, 'ağu': 8, agu: 8, eyl: 9, eki: 10, kas: 11, ara: 12,
};

function tarihCozMetin(metin) {
  const m = String(metin || '').match(/(\d{1,2})\s+(\S+)\s+(\d{4})/);
  if (!m) return null;
  const ay = AYLAR[m[2].toLocaleLowerCase('tr').slice(0, 3)];
  if (!ay) return null;
  return new Date(+m[3], ay - 1, +m[1]);
}

function yereldeGunFarki(hedefTarih) {
  const simdi = new Date();
  const bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  const hedef = new Date(hedefTarih.getFullYear(), hedefTarih.getMonth(), hedefTarih.getDate());
  return Math.round((bugun - hedef) / 86400000);
}

function isoYerel(d) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function adNorm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[®™©:\-–—'’.,!/?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function alJson(url) {
  return new Promise((resolve) => {
    let req;
    try {
      req = https.get(url, { family: 4, headers: { 'User-Agent': 'GameLabyServer/1.0' } }, (r) => {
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
  const trKelime = (s.match(/\b(bir|ve|bu|için|ile|olan|olarak|ancak|fakat|daha|çok|kendi|oyun|oyunda|oyunu|dünya|dünyasında|hikaye|hikâye|hayatta|karşı|yeni|tüm|kadar|sonra|önce|tarafından|gibi|üzerinde|içinde|arasında|keşfet|savaş|mücadele)\b/gi) || []).length;
  const enKelime = (s.match(/\b(the|and|with|from|into|that|this|their|when|where|which|about|after|before|through|between|against|while|your|you|are|is|was|were|have|has|had|will|must|can|his|her|they|them|who|what|players|world|story|game|experience|discover|journey|set|find|take|make|become|fight|survive|explore|build|play|console|battle|action)\b/gi) || []).length;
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
      contents: [{ parts: [{ text: 'Asagidaki oyun aciklamasini dogal ve akici Turkceye cevir. Sadece Turkce ceviriyi yaz, baska aciklama veya tirnak ekleme:\n\n' + metin }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
    });
    const req = https.request(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey),
      { family: 4, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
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
  const temiz = htmlTemizle(metin).replace(/\s*\[[A-Z0-9\s:-]{2,18}\]\s*$/i, '').trim();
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

const TUR_CEVIRI = {
  'open-world action': 'Açık Dünya',
  'open world': 'Açık Dünya',
  'action adventure': 'Macera',
  'action-adventure': 'Macera',
  'action rpg': 'Rol Yapma',
  'role-playing': 'Rol Yapma',
  'rpg': 'Rol Yapma',
  'ryo': 'Rol Yapma',
  'turn-based tactics': 'Strateji',
  'turn-based strategy': 'Strateji',
  'real-time strategy': 'Strateji',
  'third person shooter': 'Aksiyon',
  'third-person shooter': 'Aksiyon',
  'first-person shooter': 'FPS',
  'first person shooter': 'FPS',
  'fps': 'FPS',
  'shooter': 'Aksiyon',
  'future racing': 'Yarış',
  'racing': 'Yarış',
  'flight combat': 'Aksiyon',
  'survival horror': 'Korku',
  'horror': 'Korku',
  'survival': 'Hayatta Kalma',
  'sci-fi': 'Bilim Kurgu',
  'science fiction': 'Bilim Kurgu',
  'fantasy': 'Fantastik',
  'stealth': 'Gizlilik',
  'roguelike': 'Roguelike',
  'strategy': 'Strateji',
  'adventure': 'Macera',
  'simulation': 'Simülasyon',
  'puzzle': 'Bulmaca',
  'platformer': 'Platform',
  'platform': 'Platform',
  'fighting': 'Aksiyon',
  'sports': 'Spor',
  'action': 'Aksiyon',
  'indie': 'Bağımsız',
  'bağımsız yapımcı': 'Bağımsız',
  'casual': 'Basit Eğlence',
  'free to play': 'Ücretsiz',
  'oynaması ücretsiz': 'Ücretsiz',
  'massively multiplayer': 'Çok Oyunculu',
  'devasa çok oyunculu': 'Çok Oyunculu',
  'multiplayer': 'Çok Oyunculu',
};

function turuTurkcelestir(tur) {
  const k = String(tur || '').trim().toLowerCase();
  return TUR_CEVIRI[k] || tur;
}

function yedekAfisBul(id) {
  const statik = statikYedekOku();
  const havuz = [
    ...((statik && statik.vizyonda) || []),
    ...((statik && statik.yeni) || []),
    ...((statik && statik.vizyondaTarih) || []),
    ...((statik && statik.yeniTarih) || []),
    ...arsivOku(),
  ];
  const kayit = havuz.find((x) => x && x.id === id && x.afis);
  return kayit ? kayit.afis : '';
}

function htmlAppIdleri(html) {
  const liste = [];
  const gor = new Set();
  const rx = /data-ds-appid="([0-9]+)"/g;
  let m;
  while ((m = rx.exec(html || '')) !== null) {
    const id = parseInt(m[1], 10);
    if (id && !gor.has(id)) {
      gor.add(id);
      liste.push(id);
    }
  }
  return liste;
}

function steamGorselUrl(assets) {
  if (!assets || !assets.asset_url_format) return '';
  const dosya = assets.library_capsule_2x || assets.library_capsule || assets.header;
  if (!dosya) return '';
  return 'https://shared.akamai.steamstatic.com/store_item_assets/' +
    assets.asset_url_format.replace('${FILENAME}', dosya);
}

function yerelEslemeKur() {
  const steamHarita = new Map();
  const adHarita = new Map();
  for (const f of filmler.hepsi()) {
    if (f.ad) adHarita.set(adNorm(f.ad), f);
    let sid = null;
    if (Array.isArray(f.izle)) {
      for (const iz of f.izle) {
        const m = iz && iz.url && String(iz.url).match(/store\.steampowered\.com\/app\/(\d+)/);
        if (m) { sid = parseInt(m[1], 10); break; }
      }
    }
    if (sid) steamHarita.set(sid, f);
  }
  return { steamHarita, adHarita };
}

function statikYedekOku() {
  try {
    const kod = fs.readFileSync(STATIK_YOLU, 'utf8');
    const kutu = {};
    vm.runInNewContext(kod + '\nthis.VIZYON_VERISI = VIZYON_VERISI;', kutu, { timeout: 500 });
    return kutu.VIZYON_VERISI || null;
  } catch (_) { return null; }
}

// ── Kalici Arsiv ("Tum Oyunlar" sayfasinda kalmasi icin) ─────────────────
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
    const idStr = String((k && k.id) || '');
    if (!idStr || (!idStr.startsWith('steam-') && !idStr.startsWith('mc-')) || !k.ad || !k.afis) continue;
    const onceki = harita.get(k.id);
    const yeniKayit = {
      id: k.id,
      steamId: k.steamId || (onceki && onceki.steamId) || null,
      mcSlug: k.mcSlug || (onceki && onceki.mcSlug) || null,
      ad: k.ad,
      yil: k.yil || null,
      imdb: k.imdb || (onceki && onceki.imdb) || null,
      afis: k.afis,
      turler: Array.isArray(k.turler) && k.turler.length ? k.turler : (onceki && onceki.turler) || [],
      temalar: Array.isArray(k.temalar) && k.temalar.length ? k.temalar : (onceki && onceki.temalar) || [],
      tarih: k.tarih || (onceki && onceki.tarih) || null,
    };
    if (!onceki || onceki.ad !== yeniKayit.ad || onceki.afis !== yeniKayit.afis || onceki.imdb !== yeniKayit.imdb) {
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
  const yerelAdlar = new Set(filmler.hepsi().map((f) => adNorm(f.ad)));
  const gorAd = new Set();
  return arsivOku().filter((x) => {
    if (!x || !x.id || !x.ad || !x.afis) return false;
    const norm = adNorm(x.ad);
    if (yerelIdler.has(x.id) || yerelAdlar.has(norm) || gorAd.has(norm)) return false;
    gorAd.add(norm);
    return true;
  });
}

function arsivGetir(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({ oyunlar: arsivListesi() });
}

// ── Konsol + Coklu Platform Kaynagi (Metacritic: PS5, Xbox, Switch 2, PC) ─
async function metacriticCek() {
  const buYil = new Date().getFullYear();
  const [byScore, byDate] = await Promise.all([
    alJson(
      'https://backend.metacritic.com/finder/metacritic/web?sortBy=-metaScore&productType=games' +
      '&releaseYearMin=' + (buYil - 1) + '&releaseYearMax=' + buYil +
      '&offset=0&limit=80&apiKey=' + MC_API_KEY
    ),
    alJson(
      'https://backend.metacritic.com/finder/metacritic/web?sortBy=-releaseDate&productType=games' +
      '&releaseYearMin=' + buYil + '&releaseYearMax=' + buYil +
      '&offset=0&limit=60&apiKey=' + MC_API_KEY
    ),
  ]);

  const ham = [
    ...((byScore && byScore.data && byScore.data.items) || []),
    ...((byDate && byDate.data && byDate.data.items) || []),
  ];
  const tekil = new Map();
  for (const x of ham) {
    if (x && x.slug && !tekil.has(x.slug)) tekil.set(x.slug, x);
  }

  const sonuclar = [];
  for (const x of tekil.values()) {
    if (!x.title || !x.releaseDate) continue;
    const d = new Date(x.releaseDate);
    if (isNaN(d.getTime())) continue;
    const gun = yereldeGunFarki(d);
    if (gun < 0 || gun > EFSANE_PENCERE) continue;

    const bucketPath = x.image && x.image.bucketPath;
    if (!bucketPath) continue;

    const ozet = x.criticScoreSummary || {};
    const score = Number(ozet.score) || 0;
    const revCount = Number(ozet.reviewCount) || 0;

    // Onemsiz / elestirmen incelemesi olmayan oyunlari ele
    let kabul = false;
    let populerKoruma = false;
    let maxGun = PENCERE_GUN;

    if (gun <= 7) {
      if (revCount >= 5) kabul = true;
    } else if (gun <= PENCERE_GUN) {
      if (revCount >= 10) kabul = true;
    } else if (gun <= DEV_PENCERE) {
      // 1-2 ay: yalnizca cok konusulan buyuk hitler
      if (revCount >= 40 && score >= 80) {
        kabul = true;
        populerKoruma = true;
        maxGun = DEV_PENCERE;
      }
    } else if (gun <= EFSANE_PENCERE) {
      // 2-3 ay: jenerasyonluk dev hitler (orn. GTA 6)
      if (revCount >= 75 && score >= 85) {
        kabul = true;
        populerKoruma = true;
        maxGun = EFSANE_PENCERE;
      }
    }

    if (!kabul) continue;

    // Konsol / elestirmen populerlik skoru (Steam skoruyla dengeli)
    let skor = Math.log10(revCount + 1) * 195;
    if (score >= 70) skor += (score - 65) * 4.5;
    if (revCount >= 80) skor += (revCount - 70) * 1.5;

    if (gun <= 7) skor += 35;
    else if (gun <= 14) skor += 20;
    else if (gun <= PENCERE_GUN) skor += 10;
    else skor -= (gun - PENCERE_GUN) * 1.5;

    const platformlar = (x.platforms || []).map((p) => p && p.name).filter(Boolean);
    const turler = (x.genres || []).map((g) => g && g.name).filter(Boolean);

    sonuclar.push({
      slug: x.slug,
      ad: x.title,
      yil: d.getFullYear(),
      imdb: score > 0 ? String(score) : null,
      revCount: revCount,
      score: score,
      afis: MC_IMG_BASE + bucketPath,
      tarih: isoYerel(d),
      gun: gun,
      maxGun: maxGun,
      populer: populerKoruma || revCount >= 50 || score >= 90,
      platformlar: platformlar,
      turler: turler,
      _skor: skor,
    });
  }

  return sonuclar;
}

let onbellekVeri = null;
let onbellekZaman = 0;
let ucusta = null;

async function canliCek() {
  const [mostPlayed, globTop, trTop, popYeni, vitrin, mcOyunlar] = await Promise.all([
    alJson('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/'),
    alJson('https://store.steampowered.com/search/results/?filter=globaltopsellers&category1=998&cc=TR&l=turkish&infinite=1&count=100'),
    alJson('https://store.steampowered.com/search/results/?filter=topsellers&category1=998&cc=TR&l=turkish&infinite=1&count=100'),
    alJson('https://store.steampowered.com/search/results/?filter=popularnew&category1=998&cc=TR&l=turkish&infinite=1&count=100'),
    alJson('https://store.steampowered.com/api/featuredcategories/?cc=TR&l=turkish'),
    metacriticCek().catch(() => []),
  ]);

  const mpRanks = (mostPlayed && mostPlayed.response && mostPlayed.response.ranks) || [];
  const mpHarita = new Map();
  for (const r of mpRanks) {
    if (r && r.appid) mpHarita.set(Number(r.appid), { rank: r.rank || 999, peak: r.peak_in_game || 0 });
  }

  const gtsListe = htmlAppIdleri(globTop && globTop.results_html);
  const tsListe = htmlAppIdleri(trTop && trTop.results_html);
  const popListe = htmlAppIdleri(popYeni && popYeni.results_html);
  const vitrinListe = ((vitrin && vitrin.new_releases && vitrin.new_releases.items) || [])
    .map((x) => x && parseInt(x.id, 10)).filter(Boolean);

  const gtsSira = new Map(gtsListe.map((id, i) => [id, i]));
  const tsSira = new Map(tsListe.map((id, i) => [id, i]));
  const popSira = new Map(popListe.map((id, i) => [id, i]));

  const adaySet = new Set([
    ...gtsListe,
    ...tsListe,
    ...mpRanks.map((r) => Number(r.appid)).filter(Boolean),
    ...popListe.slice(0, 50),
    ...vitrinListe.slice(0, 15),
  ]);

  const ogeler = [];
  if (adaySet.size) {
    const tumIdler = [...adaySet].slice(0, 180);
    for (let i = 0; i < tumIdler.length; i += 60) {
      const parca = tumIdler.slice(i, i + 60).map((appid) => ({ appid }));
      const inp = encodeURIComponent(JSON.stringify({
        ids: parca,
        context: { country_code: 'TR', language: 'turkish' },
        data_request: {
          include_assets: true,
          include_release: true,
          include_reviews: true,
          include_basic_info: true,
        },
      }));
      const browse = await alJson('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + inp);
      const parcaOge = (browse && browse.response && browse.response.store_items) || [];
      ogeler.push(...parcaOge);
    }
  }

  if (!ogeler.length && !mcOyunlar.length) return statikYedekOku();

  // Metacritic haritasi: Steam oyunlarini Metascore ile zenginlestirmek ve tekrari onlemek icin
  const mcAdHarita = new Map();
  for (const m of mcOyunlar) {
    mcAdHarita.set(adNorm(m.ad), m);
  }

  const { steamHarita, adHarita } = yerelEslemeKur();
  const yeniCikan = [];
  const erkenErisim = [];
  const yedekAdaylar = [];
  const eklenenAdlar = new Set();

  for (const item of ogeler) {
    if (!item || !item.visible || item.type !== 0) continue;
    const relTs = item.release && item.release.steam_release_date;
    if (!relTs) continue;
    const tarih = new Date(relTs * 1000);
    const gun = yereldeGunFarki(tarih);
    if (gun < 0 || gun > EFSANE_PENCERE) continue;

    const afis = steamGorselUrl(item.assets);
    if (!afis) continue;

    const sid = Number(item.appid);
    const rev = item.reviews && item.reviews.summary_filtered;
    const revSayi = (rev && rev.review_count) || 0;
    const olumluYuzde = (rev && rev.percent_positive) || 0;
    const mp = mpHarita.get(sid);
    const peak = mp ? mp.peak : 0;
    const mpRank = mp ? mp.rank : 0;
    const gts = gtsSira.has(sid) ? gtsSira.get(sid) : -1;
    const ts = tsSira.has(sid) ? tsSira.get(sid) : -1;
    const pop = popSira.has(sid) ? popSira.get(sid) : -1;

    if (revSayi >= 50 && olumluYuzde < 40 && mpRank === 0) continue;

    let kabul = false;
    let populerKoruma = false;
    let maxGun = PENCERE_GUN;

    if (gun <= 3) {
      if ((gts >= 0 && gts < 45) || (ts >= 0 && ts < 25) || mpRank > 0 || revSayi >= 200) {
        kabul = true;
      }
    } else if (gun <= PENCERE_GUN) {
      if (mpRank > 0 || revSayi >= 400 || (gts >= 0 && gts < 55) || (ts >= 0 && ts < 35 && revSayi >= 100)) {
        kabul = true;
      }
    } else if (gun <= DEV_PENCERE) {
      if (mpRank > 0 || (((gts >= 0 && gts < 65) || (ts >= 0 && ts < 40)) && revSayi >= 5000)) {
        kabul = true;
        populerKoruma = true;
        maxGun = DEV_PENCERE;
      }
    } else if (gun <= EFSANE_PENCERE) {
      if (mpRank > 0 && mpRank <= 30 && revSayi >= 25000 && ((gts >= 0 && gts < 30) || (ts >= 0 && ts < 20))) {
        kabul = true;
        populerKoruma = true;
        maxGun = EFSANE_PENCERE;
      }
    }

    let skor = 0;
    if (peak > 0) skor += Math.log10(peak + 1) * 45 + (101 - Math.min(mpRank, 100)) * 0.8;
    if (gts >= 0) skor += (100 - Math.min(gts, 99)) * 1.4;
    if (ts >= 0) skor += (100 - Math.min(ts, 99)) * 0.6;
    if (revSayi > 0) skor += Math.log10(revSayi + 1) * 32;
    if (pop >= 0 && pop < 40) skor += (40 - pop) * 0.35;

    if (gun <= 7) skor += 35;
    else if (gun <= 14) skor += 20;
    else if (gun <= PENCERE_GUN) skor += 10;
    else skor -= (gun - PENCERE_GUN) * 1.0;

    if (revSayi >= 50 && olumluYuzde < 45) skor -= 70;

    // Ayni oyun Metacritic'te de varsa Metascore ve prestij bonusu ekle
    const normAd = adNorm(item.name);
    const mcEs = mcAdHarita.get(normAd);
    if (mcEs) {
      if (mcEs.score >= 80) skor += (mcEs.score - 75) * 3;
      skor += Math.min(mcEs.revCount, 100) * 0.6;
      if (mcEs.maxGun > maxGun) maxGun = mcEs.maxGun;
      if (mcEs.populer) populerKoruma = true;
    }

    const yerel = steamHarita.get(sid) || adHarita.get(normAd);
    const kayit = yerel ? {
      id: yerel.id,
      tarih: isoYerel(tarih),
      gun: gun,
      steamId: sid,
      imdb: yerel.imdb || (mcEs && mcEs.imdb) || null,
      maxGun: maxGun,
      populer: populerKoruma || (mpRank > 0 && mpRank <= 50) || revSayi >= 10000,
      _skor: skor,
    } : {
      id: 'steam-' + sid,
      steamId: sid,
      ad: item.name,
      yil: tarih.getFullYear(),
      imdb: (mcEs && mcEs.imdb) || null,
      afis: afis,
      tarih: isoYerel(tarih),
      gun: gun,
      maxGun: maxGun,
      populer: populerKoruma || (mpRank > 0 && mpRank <= 50) || revSayi >= 10000,
      _skor: skor,
    };

    if (!kabul) {
      if (gun <= PENCERE_GUN && revSayi >= 80) yedekAdaylar.push({ kayit, ea: !!(item.release && item.release.is_early_access) });
      continue;
    }

    eklenenAdlar.add(normAd);
    if (item.release && item.release.is_early_access) {
      erkenErisim.push(kayit);
    } else {
      yeniCikan.push(kayit);
    }
  }

  // Konsola ozel / Steam'de olmayan buyuk cikislari (orn. GTA 6, Switch 2/PS5/Xbox oyunlari) ekle
  for (const m of mcOyunlar) {
    const normAd = adNorm(m.ad);
    if (eklenenAdlar.has(normAd)) continue;
    eklenenAdlar.add(normAd);

    const yerel = adHarita.get(normAd);
    const kayit = yerel ? {
      id: yerel.id,
      tarih: m.tarih,
      gun: m.gun,
      mcSlug: m.slug,
      imdb: yerel.imdb || m.imdb,
      maxGun: m.maxGun,
      populer: m.populer,
      _skor: m._skor,
    } : {
      id: 'mc-' + m.slug,
      mcSlug: m.slug,
      ad: m.ad,
      yil: m.yil,
      imdb: m.imdb,
      afis: m.afis,
      turler: m.turler,
      tarih: m.tarih,
      gun: m.gun,
      maxGun: m.maxGun,
      populer: m.populer,
      _skor: m._skor,
    };
    yeniCikan.push(kayit);
  }

  if (yeniCikan.length < 8 && yedekAdaylar.length) {
    yedekAdaylar
      .filter((x) => !x.ea)
      .sort((a, b) => b.kayit._skor - a.kayit._skor)
      .slice(0, 8 - yeniCikan.length)
      .forEach((x) => yeniCikan.push(x.kayit));
  }

  const siralaPop = (a, b) => (b._skor - a._skor) || (a.gun - b.gun);
  // Tarihe gore: en yakin tarihten (0 gun) en uzaga (ayni gunde populer once)
  const siralaTarih = (a, b) => (a.gun - b.gun) || (b._skor - a._skor);

  const temizle = (arr, limit) => arr.slice(0, limit).map((x) => {
    const kopya = Object.assign({}, x);
    kopya.skor = Math.round(x._skor || 0);
    delete kopya._skor;
    return kopya;
  });

  const popYeniSirali = yeniCikan.slice().sort(siralaPop);
  const popErkenSirali = erkenErisim.slice().sort(siralaPop);

  // Tarihe gore listede oncelik son 30 gun icinde en yakin cikanlarda;
  // yine de buyuk hitler (31-90 gun) listenin devamina eklenir.
  const tarihYeniSirali = yeniCikan.slice().sort(siralaTarih);
  const tarihErkenSirali = erkenErisim.slice().sort(siralaTarih);

  const secilenYeniPop = temizle(popYeniSirali, 16);
  const secilenErkenPop = temizle(popErkenSirali, 8);
  const secilenYeniTarih = temizle(tarihYeniSirali, 16);
  const secilenErkenTarih = temizle(tarihErkenSirali, 8);

  // ── Yakinda Cikacak Oyunlar (gelecek 1-30 gun: Steam + Metacritic) ──────
  async function yakindaOyunlariCek() {
    const [popYak, yakTarih] = await Promise.all([
      alJson('https://store.steampowered.com/search/results/?query&start=0&count=50&dynamic_data=&sort_by=_ASC&filter=popularcomingsoon&category1=998&infinite=1'),
      alJson('https://store.steampowered.com/search/results/?query&start=0&count=50&dynamic_data=&sort_by=Released_ASC&filter=comingsoon&category1=998&infinite=1'),
    ]);
    const popIds = htmlAppIdleri(popYak && popYak.results_html);
    const tarIds = htmlAppIdleri(yakTarih && yakTarih.results_html);
    const popSira = new Map(popIds.map((id, i) => [id, i]));
    const birlesik = [...new Set([...popIds, ...tarIds])].slice(0, 60);
    if (!birlesik.length) return [];

    const inp = encodeURIComponent(JSON.stringify({
      ids: birlesik.map((appid) => ({ appid })),
      context: { country_code: 'TR', language: 'english' },
      data_request: { include_assets: true, include_release: true, include_basic_info: true },
    }));
    const br = await alJson('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + inp);
    const items = (br && br.response && br.response.store_items) || [];
    const sonuc = [];
    const gor = new Set();

    for (const item of items) {
      if (!item || !item.visible || item.type !== 0) continue;
      if (item.content_descriptorids && item.content_descriptorids.includes(3)) continue;
      const relTs = item.release && item.release.steam_release_date;
      if (!relTs) continue;
      const tarih = new Date(relTs * 1000);
      const gun = yereldeGunFarki(tarih); // negatif = gelecek (orn. -5 = 5 gun sonra)
      if (gun >= 0 || gun < -30) continue;
      const afis = steamGorselUrl(item.assets);
      if (!afis) continue;
      const normAd = adNorm(item.name);
      if (!normAd || gor.has(normAd)) continue;
      gor.add(normAd);

      const sid = Number(item.appid);
      const yerel = steamHarita.get(sid) || adHarita.get(normAd);
      const ps = popSira.has(sid) ? (100 - popSira.get(sid)) : 10;
      sonuc.push(yerel ? {
        id: yerel.id,
        tarih: isoYerel(tarih),
        gun: gun,
        steamId: sid,
        imdb: yerel.imdb || null,
        maxGun: 30,
        populer: popSira.has(sid) && popSira.get(sid) < 25,
        skor: ps,
      } : {
        id: 'steam-' + sid,
        steamId: sid,
        ad: item.name,
        yil: tarih.getFullYear(),
        imdb: null,
        afis: afis,
        tarih: isoYerel(tarih),
        gun: gun,
        maxGun: 30,
        populer: popSira.has(sid) && popSira.get(sid) < 25,
        skor: ps,
      });
    }

    // En yakindan en uzaga (ayni gunde populer olan once): gun -1, -2, ..., -30
    sonuc.sort((a, b) => (b.gun - a.gun) || ((b.skor || 0) - (a.skor || 0)));
    return sonuc.slice(0, 18);
  }

  const yakindaOyunlar = await yakindaOyunlariCek();

  arsivGuncelle(secilenYeniPop.concat(secilenErkenPop, secilenYeniTarih, secilenErkenTarih));

  return {
    uretim: isoYerel(new Date()),
    canli: true,
    bolge: 'TR',
    pencereGun: EFSANE_PENCERE,
    vizyonda: secilenYeniPop,
    yeni: secilenErkenPop,
    vizyondaTarih: secilenYeniTarih,
    yeniTarih: secilenErkenTarih,
    yakinda: yakindaOyunlar,
    baslik: 'Yeni Oyunlar',
    altYazi: 'En yakın tarihte çıkan önemli oyunlar — yeniden eskiye.',
    altYaziPopuler: 'Yakın tarihte çıkan en popüler oyunlar — en popülerden aza doğru.',
    vizyonEtiket: 'Öne Çıkan Yeni Oyunlar',
    yeniEtiket: 'Erken Erişim',
    bildiri: "Tarihe göre görünümde en yakın tarihte çıkan oyunlar, Popülerliğe göre görünümde ise PC, PlayStation, Xbox ve Nintendo'da en çok konuşulan yeni oyunlar en başta sıralanır. Şeritten kalkan oyunlar Tüm Oyunlar arşivinde kalmaya devam eder.",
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

// ── Dinamik Steam oyun detayi (/api/film/steam-<appid>) ──────────────────
const detayOnbellek = new Map();

const ytFragmanOnbellek = new Map();
async function ytFragmanBul(ad) {
  const temiz = String(ad || '').replace(/[™®©]/g, '').trim();
  if (!temiz) return null;
  const key = temiz.toLowerCase();
  if (ytFragmanOnbellek.has(key)) return ytFragmanOnbellek.get(key);
  try {
    const q = encodeURIComponent(temiz + ' official trailer');
    const r = await fetch('https://www.youtube.com/results?search_query=' + q, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9' },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const html = await r.text();
    const ids = [...new Set([...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]))].slice(0, 5);
    for (const id of ids) {
      try {
        const oe = await fetch('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + id + '&format=json', {
          signal: AbortSignal.timeout(3000),
        });
        if (oe.ok) {
          ytFragmanOnbellek.set(key, id);
          if (ytFragmanOnbellek.size > 400) ytFragmanOnbellek.clear();
          return id;
        }
      } catch (_) {}
    }
  } catch (_) {}
  ytFragmanOnbellek.set(key, null);
  return null;
}

async function steamOyunDetay(appid) {
  const sid = parseInt(appid, 10);
  if (!Number.isFinite(sid) || sid <= 0) return null;

  const anahtar = 'steam-' + sid;
  const eski = detayOnbellek.get(anahtar);
  if (eski && (Date.now() - eski.zaman) < ONBELLEK_MS) return eski.veri;

  const inp = encodeURIComponent(JSON.stringify({
    ids: [{ appid: sid }],
    context: { country_code: 'TR', language: 'turkish' },
    data_request: { include_assets: true, include_release: true },
  }));

  const [detayYanit, browseYanit] = await Promise.all([
    alJson('https://store.steampowered.com/api/appdetails?appids=' + sid + '&l=turkish&cc=TR'),
    alJson('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + inp),
  ]);

  const d = detayYanit && detayYanit[String(sid)] && detayYanit[String(sid)].success
    ? detayYanit[String(sid)].data
    : null;
  if (!d) return null;

  const browseItem = browseYanit && browseYanit.response && browseYanit.response.store_items &&
    browseYanit.response.store_items[0];
  const kapak = (browseItem && steamGorselUrl(browseItem.assets)) || d.header_image || yedekAfisBul(anahtar) || '';

  const relMetin = (d.release_date && d.release_date.date) || '';
  const relTarih = tarihCozMetin(relMetin);
  const ym = String(relMetin).match(/\b(\d{4})\b/);
  const yil = relTarih ? relTarih.getFullYear() : (ym ? parseInt(ym[1], 10) : null);

  const [ozet, ytId] = await Promise.all([
    ozetiTurkcelestir(d.short_description || '', anahtar),
    ytFragmanBul(d.name || ''),
  ]);

  const oyun = {
    id: anahtar,
    ad: d.name || ('Oyun #' + sid),
    yil: yil,
    imdb: d.metacritic && d.metacritic.score ? String(d.metacritic.score) : null,
    imdb_oy: null,
    steamId: sid,
    sure: null,
    turler: (d.genres || []).map((g) => turuTurkcelestir(g.description)).filter(Boolean),
    ozet: ozet,
    yonetmen_adi: (d.developers || []).join(', ') || 'Bilinmiyor',
    oyuncular: (d.publishers || []).join(', ') || '',
    temalar: [],
    afis: kapak,
    izle: [{ ad: 'Steam', url: 'https://store.steampowered.com/app/' + sid + '/', tip: 'magaza' }],
    fragman: ytId || null,
    kareler: (d.screenshots || []).slice(0, 4).map((s) => s.path_full).filter(Boolean),
    analiz: '',
  };

  detayOnbellek.set(anahtar, { zaman: Date.now(), veri: oyun });
  return oyun;
}

// ── Dinamik Metacritic/Konsol oyun detayi (/api/film/mc-<slug>) ──────────
async function mcOyunDetay(slug) {
  const temizSlug = String(slug || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
  if (!temizSlug) return null;

  const anahtar = 'mc-' + temizSlug;
  const eski = detayOnbellek.get(anahtar);
  if (eski && (Date.now() - eski.zaman) < ONBELLEK_MS) return eski.veri;

  const j = await alJson(
    'https://backend.metacritic.com/composer/metacritic/pages/games/' + temizSlug +
    '/web?apiKey=' + MC_API_KEY
  );
  const comp = j && Array.isArray(j.components) && j.components.find((c) => c && c.data && c.data.item);
  const d = comp && comp.data && comp.data.item;
  if (!d || !d.title) return null;

  const imgs = Array.isArray(d.images) ? d.images : [];
  const cardImg = imgs.find((im) => im && im.typeName === 'cardImage' && im.bucketPath) || imgs[0];
  const mainImg = imgs.find((im) => im && im.typeName === 'mainImage' && im.bucketPath);
  const kapak = (cardImg && cardImg.bucketPath ? (MC_IMG_BASE + cardImg.bucketPath) : '') || yedekAfisBul(anahtar) || '';
  const kareler = mainImg && mainImg.bucketPath ? [MC_IMG_BASE + mainImg.bucketPath] : [];

  const sirketler = (d.production && Array.isArray(d.production.companies)) ? d.production.companies : [];
  const gelistiriciler = [...new Set(sirketler.filter((c) => c.typeName === 'Developer').map((c) => c.name))];
  const yayincilar = [...new Set(sirketler.filter((c) => c.typeName === 'Publisher').map((c) => c.name))];
  const platformlar = (d.platforms || []).map((p) => p && p.name).filter(Boolean);
  const turler = (d.genres || []).map((g) => g && turuTurkcelestir(g.name)).filter(Boolean);

  const mcUrl = 'https://www.metacritic.com/game/' + temizSlug + '/';
  const izle = [];
  if (platformlar.some((p) => /playstation/i.test(p))) {
    izle.push({ ad: 'PlayStation Store', url: 'https://store.playstation.com/en-tr/search/' + encodeURIComponent(d.title), tip: 'magaza' });
  }
  if (platformlar.some((p) => /xbox/i.test(p))) {
    izle.push({ ad: 'Xbox Store', url: 'https://www.xbox.com/tr-tr/Search/Results?q=' + encodeURIComponent(d.title), tip: 'magaza' });
  }
  if (platformlar.some((p) => /nintendo|switch/i.test(p))) {
    izle.push({ ad: 'Nintendo eShop', url: 'https://www.nintendo.com/us/search/#q=' + encodeURIComponent(d.title), tip: 'magaza' });
  }
  if (platformlar.some((p) => /^pc$/i.test(p))) {
    izle.push({ ad: 'Steam', url: 'https://store.steampowered.com/search/?term=' + encodeURIComponent(d.title), tip: 'magaza' });
  }
  izle.push({ ad: 'Metacritic', url: mcUrl, tip: 'bilgi' });

  const relDate = d.releaseDate ? new Date(d.releaseDate) : null;
  const yil = relDate && !isNaN(relDate.getTime()) ? relDate.getFullYear() : (d.premiereYear || null);
  const score = d.criticScoreSummary && d.criticScoreSummary.score;
  const [ozet, ytId] = await Promise.all([
    ozetiTurkcelestir(d.description || '', anahtar),
    ytFragmanBul(d.title || ''),
  ]);

  const oyun = {
    id: anahtar,
    mcSlug: temizSlug,
    ad: d.title,
    yil: yil,
    imdb: score ? String(score) : null,
    imdb_oy: (d.criticScoreSummary && d.criticScoreSummary.reviewCount) || null,
    sure: null,
    turler: turler,
    ozet: ozet,
    yonetmen_adi: gelistiriciler.join(', ') || 'Bilinmiyor',
    oyuncular: yayincilar.join(', ') || '',
    temalar: [],
    afis: kapak,
    izle: izle,
    fragman: ytId || null,
    kareler: kareler,
    analiz: '',
  };

  detayOnbellek.set(anahtar, { zaman: Date.now(), veri: oyun });
  return oyun;
}

function hizliBul(id) {
  if (!id) return null;
  const cached = detayOnbellek.get(id);
  if (cached && cached.veri) return cached.veri;
  const arsiv = arsivOku();
  const a = arsiv.find((x) => x && x.id === id);
  if (a) return a;
  const statik = statikYedekOku();
  if (statik) {
    const havuz = [
      ...(statik.vizyonda || []),
      ...(statik.yeni || []),
      ...(statik.vizyondaTarih || []),
      ...(statik.yeniTarih || []),
      ...(statik.yakinda || []),
    ];
    const s = havuz.find((x) => x && x.id === id);
    if (s) return s;
  }
  if (onbellekVeri) {
    const havuz = [
      ...(onbellekVeri.vizyonda || []),
      ...(onbellekVeri.yeni || []),
      ...(onbellekVeri.vizyondaTarih || []),
      ...(onbellekVeri.yeniTarih || []),
      ...(onbellekVeri.yakinda || []),
    ];
    const o = havuz.find((x) => x && x.id === id);
    if (o) return o;
  }
  return null;
}

async function dinamikBul(id) {
  const h = hizliBul(id);
  if (h && h.ad && h.afis && h.ozet) return h;
  try {
    if (/^steam-(\d+)$/i.test(id)) {
      const m = id.match(/^steam-(\d+)$/i);
      const d = await steamOyunDetay(m[1]);
      if (d) return d;
    } else if (/^mc-([a-z0-9-]+)$/i.test(id)) {
      const m = id.match(/^mc-([a-z0-9-]+)$/i);
      const d = await mcOyunDetay(m[1]);
      if (d) return d;
    }
  } catch (_) {}
  return h || null;
}

setTimeout(() => { guncelAl(true); }, 2500).unref();
setInterval(() => { guncelAl(true); }, ONBELLEK_MS).unref();

module.exports = { getir, guncelAl, canliCek, steamOyunDetay, mcOyunDetay, arsivGetir, arsivListesi, hizliBul, dinamikBul, PENCERE_GUN, ozetiTurkcelestir };

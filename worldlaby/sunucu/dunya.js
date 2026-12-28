'use strict';
// worldlaby/sunucu/dunya.js
// WorldLaby veri motoru: kitalar, ulkeler, sehirler, 81 il + 973 ilce ve unlu yerler.
// Turkce/aksan duyarli arama + gunun secimleri + canli Wikimedia Commons HD galeri zenginlestirici.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VERI_YOL = path.join(__dirname, 'dunya-veri.json.gz');
const UA = 'WorldLaby/1.0 (https://worldlaby.onrender.com; contact@laby.app)';

let _veri = null;
let _hepsi = null;
let _byId = null;

function sade(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slug(s) {
  return sade(s).replace(/\s+/g, '-').slice(0, 72);
}

function canliYerKaydet(yer) {
  if (!yer || !yer.id) return null;
  yukle();
  const mevcut = _byId.get(yer.id);
  if (mevcut) return mevcut;
  const o = Object.assign({
    tip: 'yer',
    kategori: 'Gezilecek Yer',
    afis: yer.foto || '',
  }, yer);
  _byId.set(o.id, o);
  return o;
}

function canliYerleriYukle(satirlar) {
  yukle();
  let n = 0;
  for (const r of (satirlar || [])) {
    if (!r || !r.id || _byId.has(r.id)) continue;
    canliYerKaydet({
      id: r.id,
      ad: r.ad,
      en: r.en || r.ad,
      sehirId: r.sehir_id || '',
      sehirAd: r.sehir_ad || '',
      ulkeKod: r.ulke_kod || '',
      ulkeAd: r.ulke_ad || '',
      kita: r.kita || '',
      foto: r.foto || '',
      afis: r.foto || '',
      ozet: r.ozet || '',
    });
    n++;
  }
  if (n > 0) console.log(`  worldlaby: ${n} kalici canli gezilecek yer bellege yuklendi.`);
}

async function canliYerWikiCek(id, baslik, sehirId) {
  if (!id || !baslik) return null;
  yukle();
  const mevcut = _byId.get(id);
  if (mevcut) return mevcut;
  const sehirObj = sehirId ? _byId.get(sehirId) : null;
  const diller = (sehirObj && sehirObj.ulkeKod === 'TR') ? ['tr', 'en'] : ['en', 'tr'];
  for (const lang of diller) {
    try {
      const p = new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', redirects: '1',
        prop: 'pageimages|extracts', piprop: 'thumbnail', pithumbsize: '960',
        exintro: '1', explaintext: '1', exsentences: '4', titles: baslik,
      });
      const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${p.toString()}`, {
        headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(7000),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const pg = j.query && j.query.pages && j.query.pages[0];
      if (!pg || pg.missing) continue;
      const foto = temizFotoUrl(pg.thumbnail && pg.thumbnail.source);
      return canliYerKaydet({
        id,
        ad: pg.title || baslik,
        en: pg.title || baslik,
        sehirId: sehirObj ? sehirObj.id : '',
        sehirAd: sehirObj ? sehirObj.ad : '',
        ulkeKod: sehirObj ? sehirObj.ulkeKod : '',
        ulkeAd: sehirObj ? sehirObj.ulkeAd : '',
        kita: sehirObj ? sehirObj.kita : '',
        foto: foto || (sehirObj && sehirObj.foto) || '',
        ozet: (pg.extract || '').replace(/\s+/g, ' ').trim(),
      });
    } catch (_) {}
  }
  return null;
}

function yukle() {
  if (_veri) return _veri;
  const raw = zlib.gunzipSync(fs.readFileSync(VERI_YOL));
  _veri = JSON.parse(raw.toString('utf8'));

  _byId = new Map();
  _hepsi = [];

  for (const k of _veri.kitalar) {
    const o = Object.assign({ tip: 'kita', afis: k.foto }, k);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }
  for (const u of _veri.ulkeler) {
    const o = Object.assign({ tip: 'ulke', afis: u.foto }, u);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }
  for (const e of (_veri.eyaletler || [])) {
    const o = Object.assign({ tip: 'eyalet', afis: e.foto }, e);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }
  for (const s of _veri.sehirler) {
    const o = Object.assign({ tip: 'sehir', afis: s.foto }, s);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }
  for (const d of _veri.ilceler) {
    const o = Object.assign({ tip: 'ilce', afis: d.foto }, d);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }
  for (const y of _veri.yerler) {
    const o = Object.assign({ tip: 'yer', afis: y.foto }, y);
    _byId.set(o.id, o);
    _hepsi.push(o);
  }

  console.log(
    `  worldlaby: ${_veri.kitalar.length} kita, ${_veri.ulkeler.length} ulke, ` +
    `${(_veri.eyaletler || []).length} eyalet, ${_veri.sehirler.length} sehir/il, ` +
    `${_veri.ilceler.length} ilce, ${_veri.yerler.length} unlu yer yuklendi.`
  );
  return _veri;
}

function kitalar() { return yukle().kitalar; }
function ulkeler() { return yukle().ulkeler; }
function eyaletler() { return yukle().eyaletler || []; }
function sehirler() { return yukle().sehirler; }
function ilceler() { return yukle().ilceler; }
function yerler() { return yukle().yerler; }
function hepsi() { yukle(); return _hepsi; }
function bul(id) { yukle(); return _byId.get(String(id || '')) || null; }

function ara(q, limit = 24, tipFiltre = null) {
  const sq = sade(q);
  if (!sq) return [];
  const kelimeler = sq.split(' ').filter(Boolean);
  const havuz = hepsi();
  const sonuclar = [];

  for (const o of havuz) {
    if (tipFiltre && o.tip !== tipFiltre) continue;
    const adS = sade(o.ad);
    const enS = sade(o.en || '');
    const ekstraS = sade([o.baskent, o.ulkeAd, o.ilAd, o.sehirAd, o.bolge, o.kategori].filter(Boolean).join(' '));
    let puan = 0;

    if (adS === sq || enS === sq) puan += 120;
    else if (adS.startsWith(sq) || enS.startsWith(sq)) puan += 80;
    else if (adS.includes(sq) || enS.includes(sq)) puan += 50;
    else if (ekstraS.includes(sq)) puan += 20;

    if (puan === 0 && kelimeler.length > 1) {
      let hepsiVar = true;
      const tum = adS + ' ' + enS + ' ' + ekstraS;
      for (const k of kelimeler) {
        if (!tum.includes(k)) { hepsiVar = false; break; }
      }
      if (hepsiVar) puan += 35;
    }

    if (puan > 0) {
      // Ulke/sehir/yer onceligi
      if (o.tip === 'ulke') puan += 8;
      else if (o.tip === 'sehir') puan += 6;
      else if (o.tip === 'yer') puan += 5;
      sonuclar.push({ oge: o, puan });
    }
  }

  sonuclar.sort((a, b) => b.puan - a.puan || (b.oge.nufus || 0) - (a.oge.nufus || 0));
  return sonuclar.slice(0, limit).map((x) => x.oge);
}

// Gunluk deterministik hash secici (Istanbul saatine gore her gun 00:00'da degisir)
function gunSeed(ek = '') {
  let tarih;
  try {
    tarih = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    tarih = new Date().toISOString().slice(0, 10);
  }
  const s = tarih + ':' + ek;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function gunlukSec(liste, adet, ek) {
  if (!liste.length) return [];
  const kopya = liste.slice();
  let seed = gunSeed(ek);
  const sonuc = [];
  for (let i = 0; i < Math.min(adet, kopya.length); i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const idx = seed % kopya.length;
    sonuc.push(kopya.splice(idx, 1)[0]);
  }
  return sonuc;
}

function gununVitrini() {
  yukle();
  const kaliteliUlkeler = _veri.ulkeler.filter((u) => u.foto && !/flagcdn/i.test(u.foto) && (u.nufus || 0) > 1000000);
  const kaliteliEyaletler = (_veri.eyaletler || []).filter((e) => e.foto);
  const kaliteliSehirler = _veri.sehirler.filter((s) => s.foto);
  // Kuresel ilceler + Turkiye populer ilceler karisik (sadece Turkiye degil!)
  const kaliteliIlceler = _veri.ilceler.filter((d) => d.populer && d.foto);
  const kureselIlceler = kaliteliIlceler.filter((d) => d.kuresel);
  const karmaIlceler = kureselIlceler.length >= 2
    ? gunlukSec(kureselIlceler, 2, 'ilceler-kuresel').concat(gunlukSec(kaliteliIlceler.filter((d) => !d.kuresel), 1, 'ilceler-tr'))
    : gunlukSec(kaliteliIlceler, 3, 'ilceler');
  const kaliteliYerler = _veri.yerler.filter((y) => y.foto);

  return {
    ulkeler: gunlukSec(kaliteliUlkeler, 3, 'ulkeler'),
    eyaletler: gunlukSec(kaliteliEyaletler, 3, 'eyaletler'),
    sehirler: gunlukSec(kaliteliSehirler, 3, 'sehirler'),
    ilceler: karmaIlceler.slice(0, 3),
    yerler: gunlukSec(kaliteliYerler, 3, 'yerler'),
  };
}

function ulkeSehirleri(ulkeKod) {
  yukle();
  const kod = String(ulkeKod || '').toUpperCase();
  return _veri.sehirler.filter((s) => s.ulkeKod === kod);
}

function ulkeIlerleme(ulkeKod, gezilenSet) {
  const kod = String(ulkeKod || '').toUpperCase();
  const sehs = ulkeSehirleri(kod);
  const set = gezilenSet || new Set();
  if (sehs.length > 0) {
    let gez = 0;
    for (const s of sehs) if (set.has(s.id)) gez++;
    return {
      gezilen: gez,
      hedef: sehs.length,
      birim: kod === 'TR' ? 'İl' : 'Şehir',
      tamamlandi: gez >= sehs.length,
      manuel: false,
    };
  }
  const uid = 'ulke-' + kod.toLowerCase();
  const ok = set.has(uid);
  return { gezilen: ok ? 1 : 0, hedef: 1, birim: 'Ülke', tamamlandi: ok, manuel: true };
}

function kitaIlerleme(kitaId, gezilenSet) {
  yukle();
  const ulks = _veri.ulkeler.filter((u) => u.kita === kitaId);
  const set = gezilenSet || new Set();
  let tam = 0;
  for (const u of ulks) {
    if (ulkeIlerleme(u.kod, set).tamamlandi) tam++;
  }
  return {
    gezilen: tam,
    hedef: ulks.length,
    birim: 'Ülke',
    tamamlandi: ulks.length > 0 && tam >= ulks.length,
    manuel: false,
  };
}

// ── Canli HD Wikimedia Commons Galeri & Yakindaki Gezilecek Yerler Onbellegi ──
const wikiOnbellek = new Map();
const WIKI_TTL_MS = 24 * 60 * 60 * 1000;

// Wikimedia standart thumbnail boyutlarini bozmadan koru (1400px gibi standart disi boyutlar HTTP 400 verir!)
function temizFotoUrl(url) {
  if (!url) return '';
  if (/\.svg(\.png)?$/i.test(url)) return '';
  if (/Flag_of_|Coat_of_arms|Locator_map|Map_of_|location_map|Commons-logo|Wikipedia-logo|Wiki_letter|Blank_map|BlankMap/i.test(url)) return '';
  return url;
}

const GEZILECEK_YASAK_RE = /^(Battle of|Siege of|Bombing of|Capture of|Fall of|Liberation of|Socialist Republic|People's Republic|Kingdom of|Empire of|List of|History of|Economy of|Demographics of|Geography of|Climate of|Education in|Sport in|Transport in|Politics of|Coat of arms|Flag of|\d{4}\s)/i;
const GEZILECEK_IC_YASAK_RE = /\b(Banovina|Statistical Region|Electoral|Election|Earthquake|Massacre|Treaty of|Airlines|Football Club|FK |FC |Basketball|Volleyball|University of|Municipality)\b/i;

async function wikiHdGaleriCek(oge) {
  const key = oge.id;
  const cached = wikiOnbellek.get(key);
  if (cached && Date.now() - cached.t < WIKI_TTL_MS) return cached.v;

  const fotolar = [];
  const seen = new Set();
  function fotoEkle(u, baslik) {
    const clean = temizFotoUrl(u);
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    fotolar.push({ url: clean, baslik: baslik || oge.ad });
  }

  if (oge.foto) fotoEkle(oge.foto, oge.ad);

  const aramaTerimi = oge.tip === 'ilce'
    ? `${oge.ad} ${oge.ilAd}`
    : (oge.en && oge.en !== oge.ad ? oge.en : oge.ad);

  // 1) Wikimedia Commons HD fotograf aramasi (standart 1280px genislik, HTTP 200 garantili)
  try {
    const p = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: aramaTerimi,
      gsrlimit: '16',
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      iiurlwidth: '1280',
    });
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${p.toString()}`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) {
      const j = await r.json();
      const pages = (j.query && j.query.pages) || [];
      for (const pg of pages) {
        const ii = pg.imageinfo && pg.imageinfo[0];
        if (!ii) continue;
        if (!/^image\/(jpeg|webp|png)$/i.test(ii.mime || '')) continue;
        if ((ii.width || 0) < 700 || (ii.height || 0) < 420) continue;
        const temizAd = String(pg.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
        fotoEkle(ii.thumburl || ii.url, temizAd);
        if (fotolar.length >= 12) break;
      }
    }
  } catch (_) {}

  // 2) Wikipedia detayli Turkce ozet + ana foto
  let detayOzet = oge.ozet || '';
  const yakindakiYerler = [];

  try {
    const p2 = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: 'extracts|pageimages',
      exintro: '1',
      explaintext: '1',
      exsentences: '5',
      piprop: 'thumbnail',
      pithumbsize: '960',
      titles: oge.ad,
    });
    const r2 = await fetch(`https://tr.wikipedia.org/w/api.php?${p2.toString()}`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(6000),
    });
    if (r2.ok) {
      const j2 = await r2.json();
      const pg = j2.query && j2.query.pages && j2.query.pages[0];
      if (pg && !pg.missing) {
        if (pg.extract && pg.extract.length > detayOzet.length) detayOzet = pg.extract.trim();
        if (pg.thumbnail && pg.thumbnail.source) fotoEkle(pg.thumbnail.source, oge.ad);
      }
    }
  } catch (_) {}

  // 3) Sehir ve ilceler icin canli gezilecek yerler (her biri tiklanabilir, incelenebilir, gezdim/liste/puan/yorum destekli!)
  if (oge.lat && oge.lng && (oge.tip === 'sehir' || oge.tip === 'ilce')) {
    const sehirId = oge.tip === 'sehir' ? oge.id : (oge.ilId || '');
    const sehirAd = oge.tip === 'sehir' ? oge.ad : (oge.ilAd || oge.ad);
    const eklenenAd = new Set([sade(oge.ad), sade(oge.en || '')]);
    // Ayni sehirdeki sabit yerlerle ciftlenmesin
    for (const sy of yerler()) {
      if (sy.sehirId === sehirId) eklenenAd.add(sade(sy.ad));
    }
    const diller = oge.ulkeKod === 'TR' ? ['tr', 'en'] : ['en', 'tr'];
    for (const langGeo of diller) {
      if (yakindakiYerler.length >= 24) break;
      try {
        const p3 = new URLSearchParams({
          action: 'query',
          format: 'json',
          formatversion: '2',
          generator: 'geosearch',
          ggscoord: `${oge.lat}|${oge.lng}`,
          ggsradius: '10000',
          ggslimit: '50',
          prop: 'pageimages|extracts',
          piprop: 'thumbnail',
          pithumbsize: '960',
          exintro: '1',
          explaintext: '1',
          exsentences: '3',
        });
        const r3 = await fetch(`https://${langGeo}.wikipedia.org/w/api.php?${p3.toString()}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(8000),
        });
        if (!r3.ok) continue;
        const j3 = await r3.json();
        const pages = (j3.query && j3.query.pages) || [];
        for (const pg of pages) {
          if (!pg.title) continue;
          const kAd = sade(pg.title);
          if (eklenenAd.has(kAd)) continue;
          if (GEZILECEK_YASAK_RE.test(pg.title) || GEZILECEK_IC_YASAK_RE.test(pg.title)) continue;
          const img = pg.thumbnail && pg.thumbnail.source ? temizFotoUrl(pg.thumbnail.source) : '';
          if (!img) continue;
          eklenenAd.add(kAd);
          const ySlug = slug(pg.title);
          if (!ySlug) continue;
          const yid = `canli-yer-${String(oge.ulkeKod || 'xx').toLowerCase()}-${ySlug}`;
          const yerObj = canliYerKaydet({
            id: yid,
            tip: 'yer',
            ad: pg.title,
            en: pg.title,
            sehirId,
            sehirAd,
            ulkeKod: oge.ulkeKod || '',
            ulkeAd: oge.ulkeAd || '',
            kita: oge.kita || '',
            kategori: 'Gezilecek Yer',
            foto: img,
            afis: img,
            ozet: (pg.extract || '').replace(/\s+/g, ' ').trim().slice(0, 260),
          });
          if (yerObj) yakindakiYerler.push(yerObj);
          if (yakindakiYerler.length >= 24) break;
        }
      } catch (_) {}
    }
  }

  const sonuc = { fotolar: fotolar.slice(0, 12), detayOzet, yakindakiYerler };
  if (wikiOnbellek.size > 400) {
    const ilk = wikiOnbellek.keys().next().value;
    if (ilk !== undefined) wikiOnbellek.delete(ilk);
  }
  wikiOnbellek.set(key, { t: Date.now(), v: sonuc });
  return sonuc;
}

module.exports = {
  yukle,
  sade,
  kitalar,
  ulkeler,
  eyaletler,
  sehirler,
  ilceler,
  yerler,
  hepsi,
  bul,
  ara,
  gununVitrini,
  ulkeSehirleri,
  ulkeIlerleme,
  kitaIlerleme,
  canliYerKaydet,
  canliYerleriYukle,
  canliYerWikiCek,
  wikiHdGaleriCek,
};

// sunucu/fiyatlar.js — GameLaby coklu platform canli fiyat ve indirim servisi
//
// Calisma sekli:
//   1. Baslangicta diskteki `veriler-fiyat.js` anlik goruntusunu bellege yukler (0ms).
//   2. `GET /api/fiyatlar` bellekten aninda doner; veri 6 saatten eskiyse arka planda
//      Steam (TR MENA-USD), Epic Games (TR TRY), Xbox (TR TRY), GOG (TR USD) ve
//      Nintendo Switch (EUR) magazalarindan hem normal hem indirimli fiyatlari yeniler.
//   3. `GET /api/fiyat/:filmId` tek oyun icin (ozellikle canli `steam-*` yeni oyunlar)
//      guncel fiyat dondurur.

'use strict';

const fs = require('fs');
const path = require('path');

const KOK = path.resolve(__dirname, '..');
const FIYAT_DOSYA = path.join(KOK, 'veriler-fiyat.js');
const VERILER_DOSYA = path.join(KOK, 'veriler.js');
const PLATFORM_DOSYA = path.join(KOK, 'veriler-platform.js');
const TTL_MS = 6 * 60 * 60 * 1000; // 6 saat
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' };
const JUNK_RE = /\b(soundtrack|ost|artbook|season pass|expansion pass|dlc|upgrade|starter pack|skin pack|costume pack|weapon pack|currency|points|coins|bundle|collection|hikaye modu|demo|trial|deneme|add-on|eklenti|pack|paket)\b/i;

let onbellek = { guncelleme: '', fiyatlar: {} };
let sonYenileme = 0;
let yenileniyor = false;
const tekOyunOnbellek = new Map();

function disktenYukle() {
  try {
    if (!fs.existsSync(FIYAT_DOSYA)) return;
    const raw = fs.readFileSync(FIYAT_DOSYA, 'utf8');
    const m = raw.match(/var\s+OYUN_FIYATLARI\s*=\s*(\{[\s\S]*\});/);
    if (!m) return;
    const parsed = JSON.parse(m[1]);
    if (parsed && parsed.fiyatlar && typeof parsed.fiyatlar === 'object') {
      onbellek = parsed;
      sonYenileme = Date.now();
    }
  } catch (e) {
    console.warn('[fiyatlar] Disk okuma uyarisi:', e.message);
  }
}

disktenYukle();

function temizSteamFiyat(str) {
  return String(str || '').replace(/\s*USD\s*$/i, '').trim();
}

function usdBicim(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return n <= 0 ? 'Ücretsiz' : ('$' + n.toFixed(2));
}

function tryBicim(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  if (n <= 0) return 'Ücretsiz';
  const tam = Math.abs(n - Math.round(n)) < 0.005;
  return n.toLocaleString('tr-TR', { minimumFractionDigits: tam ? 0 : 2, maximumFractionDigits: tam ? 0 : 2 }) + ' TL';
}

function normStrict(s) {
  return String(s || '').toLowerCase()
    .replace(/['’`™®©]/g, '')
    .replace(/["':\-–—.,!?&+/()[\]]/g, ' ')
    .replace(/\b(ps4|ps5|xbox one|xbox series x s|pc|windows|standard edition|tam oyun|sürümü|surumu)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function normBase(s) {
  return normStrict(s)
    .replace(/\b(the|edition|goty|game of the year|complete|definitive|remastered|enhanced|director s cut|ultimate|deluxe|gold|royal|classic|anniversary|hd|digital)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function baslikSkoru(oyunAd, adayAd) {
  const a1 = normStrict(oyunAd), b1 = normStrict(adayAd);
  if (!a1 || !b1) return 0;
  if (a1 === b1) return 100;
  const a2 = normBase(oyunAd), b2 = normBase(adayAd);
  if (a2 && a2 === b2) {
    if (JUNK_RE.test(adayAd) && !JUNK_RE.test(oyunAd)) return 0;
    return 85;
  }
  return 0;
}

function bekle(ms) { return new Promise(r => setTimeout(r, ms)); }

async function jsonAl(url, tekrar = 2) {
  for (let i = 0; i < tekrar; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 9000);
      const r = await fetch(url, { headers: UA, signal: ctrl.signal });
      clearTimeout(t);
      if (r.status === 429) { await bekle(1200 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch (_) {
      await bekle(500 * (i + 1));
    }
  }
  return null;
}

function katalogHaritasiKur() {
  const bySteamId = new Map();
  const adHarita = new Map();
  const freeSet = new Set();
  const steamIds = [];

  try {
    const raw = fs.readFileSync(VERILER_DOSYA, 'utf8');
    const blokRe = /id:\s*"([^"]+)"[\s\S]*?ad:\s*"([^"]+)"[\s\S]*?(?=,\s*\{\s*\r?\n\s*id:|$)/g;
    let m;
    while ((m = blokRe.exec(raw)) !== null) {
      const id = m[1];
      const ad = m[2];
      const blok = m[0];
      adHarita.set(id, ad);
      if (/Oynaması Ücretsiz|Ücretsiz/i.test(blok)) freeSet.add(id);
      const sm = blok.match(/\/app\/(\d+)/) || blok.match(/\/apps\/(\d+)\//);
      if (sm) {
        bySteamId.set(sm[1], id);
        steamIds.push(sm[1]);
      }
    }
  } catch (e) {
    console.warn('[fiyatlar] Katalog haritasi hatasi:', e.message);
  }

  let platIcerik = {};
  try {
    const pRaw = fs.readFileSync(PLATFORM_DOSYA, 'utf8');
    const pm = pRaw.match(/var\s+PLATFORM_ICERIK\s*=\s*(\{[\s\S]*?\});/);
    if (pm) platIcerik = JSON.parse(pm[1]);
  } catch (_) {}

  return { bySteamId, adHarita, freeSet, steamIds, platIcerik };
}

async function arkaPlandaYenile() {
  if (yenileniyor || process.env.CINEMAZE_TEST === '1') return;
  yenileniyor = true;
  try {
    const { bySteamId, adHarita, freeSet, steamIds, platIcerik } = katalogHaritasiKur();
    if (!steamIds.length) return;

    const yeni = {};
    for (const k of Object.keys(onbellek.fiyatlar || {})) {
      yeni[k] = Object.assign({}, onbellek.fiyatlar[k]);
    }
    const koy = (gid, plat, obj) => {
      if (!gid || !obj || !obj.f) return;
      if (!yeni[gid]) yeni[gid] = {};
      yeni[gid][plat] = obj;
    };

    // 1) Steam TR MENA-USD toplu yenileme (50'li paket)
    for (let i = 0; i < steamIds.length; i += 50) {
      const parca = steamIds.slice(i, i + 50);
      const d = await jsonAl(`https://store.steampowered.com/api/appdetails?appids=${parca.join(',')}&cc=tr&filters=price_overview`);
      if (d) {
        for (const sid of parca) {
          const gid = bySteamId.get(sid);
          const kayit = d[sid];
          if (kayit && kayit.success && kayit.data && kayit.data.price_overview) {
            const po = kayit.data.price_overview;
            const item = { f: temizSteamFiyat(po.final_formatted) || usdBicim(po.final / 100) };
            const pct = Number(po.discount_percent) || 0;
            if (pct > 0 && po.initial_formatted) {
              item.e = temizSteamFiyat(po.initial_formatted);
              item.i = pct;
            }
            koy(gid, 'steam', item);
          } else if (freeSet.has(gid)) {
            koy(gid, 'steam', { f: 'Ücretsiz' });
          }
        }
      }
      await bekle(280);
    }

    // 2) GOG resmi katalog (TR USD — hem normal hem indirimli)
    for (let page = 1; page <= 12; page++) {
      const d = await jsonAl(`https://catalog.gog.com/v1/catalog?limit=48&countryCode=TR&currencyCode=USD&order=desc:bestselling&productType=in:game&page=${page}`);
      const prods = (d && Array.isArray(d.products)) ? d.products : [];
      if (!prods.length) break;
      const gogIds = platIcerik.gog || [];
      for (const p of prods) {
        if (!p || !p.title || !p.price || !p.price.final) continue;
        for (const gid of gogIds) {
          const ad = adHarita.get(gid);
          if (ad && baslikSkoru(ad, p.title) >= 85) {
            const pct = parseInt(String(p.price.discount || '').replace(/[^0-9]/g, ''), 10) || 0;
            const fVal = p.price.final === '$0.00' ? 'Ücretsiz' : p.price.final;
            const item = { f: fVal };
            if (pct > 0 && p.price.base && p.price.base !== p.price.final) { item.e = p.price.base; item.i = pct; }
            koy(gid, 'gog', item);
            break;
          }
        }
      }
      await bekle(200);
    }

    // 3) Epic haftalik ucretsiz oyunlar (resmi TR uc)
    const ef = await jsonAl('https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=tr&country=TR&allowCountries=TR');
    const els = (ef && ef.data && ef.data.Catalog && ef.data.Catalog.searchStore && ef.data.Catalog.searchStore.elements) || [];
    for (const el of els) {
      const promos = (el.promotions && el.promotions.promotionalOffers && el.promotions.promotionalOffers[0] && el.promotions.promotionalOffers[0].promotionalOffers) || [];
      if (!promos.some(p => p && p.discountSetting && p.discountSetting.discountPercentage === 0)) continue;
      for (const gid of (platIcerik.epic || [])) {
        const ad = adHarita.get(gid);
        if (ad && baslikSkoru(ad, el.title) >= 85) {
          const orig = el.price && el.price.totalPrice && el.price.totalPrice.fmtPrice && el.price.totalPrice.fmtPrice.originalPrice;
          const item = { f: 'Ücretsiz', i: 100 };
          if (orig && orig !== '0') item.e = orig;
          koy(gid, 'epic', item);
          break;
        }
      }
    }

    onbellek = {
      guncelleme: new Date().toISOString().slice(0, 16).replace('T', ' '),
      fiyatlar: yeni
    };
    sonYenileme = Date.now();
  } catch (e) {
    console.warn('[fiyatlar] Yenileme uyarisi:', e.message);
  } finally {
    yenileniyor = false;
  }
}

function hepsiniGetir(req, res) {
  if (Date.now() - sonYenileme > TTL_MS) {
    arkaPlandaYenile();
  }
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.json(onbellek);
}

let katalogOnbellek = null;
function katalogAl() {
  if (!katalogOnbellek) katalogOnbellek = katalogHaritasiKur();
  return katalogOnbellek;
}

function eurBicim(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return n <= 0 ? 'Ücretsiz' : ('€' + n.toFixed(2));
}

async function tekPlatformCanliSorgula(plat, oyunAd, ucretsizMi) {
  const q = String(oyunAd || '').replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();
  if (!q) return null;
  if (plat === 'epic') {
    const d = await jsonAl(`https://api.egdata.app/search/v2/search?title=${encodeURIComponent(q)}&country=TR&limit=5`, 1);
    let best = null, bestSc = 0;
    for (const o of ((d && d.offers) || [])) {
      if (!o || !o.title || !o.price) continue;
      if (o.offerType && !/BASE_GAME|EDITION|OTHERS/i.test(o.offerType)) continue;
      const sc = baslikSkoru(oyunAd, o.title);
      if (sc <= 0) continue;
      const orig = Number(o.price.originalPrice), disc = Number(o.price.discountPrice);
      if (!Number.isFinite(orig) || !Number.isFinite(disc)) continue;
      const b = (o.offerType === 'BASE_GAME' ? 6 : 0) + (disc < orig ? 4 : 0);
      if (sc + b > bestSc) { bestSc = sc + b; best = o.price; }
    }
    if (!best) return null;
    const div = Math.pow(10, Number(best.precision ?? 2));
    const orig = Number(best.originalPrice) / div, disc = Number(best.discountPrice) / div;
    const fmt = best.currencyCode === 'TRY' ? tryBicim : (best.currencyCode === 'EUR' ? eurBicim : usdBicim);
    if (orig === 0 && disc === 0) return { f: 'Ücretsiz' };
    if (disc < orig && orig > 0) {
      const pct = Math.round((1 - disc / orig) * 100);
      return pct >= 1 ? { f: fmt(disc), e: fmt(orig), i: pct } : { f: fmt(disc) };
    }
    return orig > 0 ? { f: fmt(orig) } : null;
  }
  if (plat === 'xbox') {
    const d = await jsonAl(`https://displaycatalog.mp.microsoft.com/v7.0/productFamilies/Games/products?market=TR&languages=tr-TR&query=${encodeURIComponent(q)}&$top=5`, 1);
    let best = null, bestSc = 0;
    for (const p of ((d && d.Products) || [])) {
      const title = p && p.LocalizedProperties && p.LocalizedProperties[0] && p.LocalizedProperties[0].ProductTitle;
      const sc = baslikSkoru(oyunAd, title);
      if (sc <= 0) continue;
      for (const sk of (p.DisplaySkuAvailabilities || [])) {
        for (const av of (sk.Availabilities || [])) {
          const pr = av && av.OrderManagementData && av.OrderManagementData.Price;
          if (!pr || pr.CurrencyCode !== 'TRY') continue;
          const list = Number(pr.ListPrice), msrp = Number(pr.MSRP);
          if (!Number.isFinite(list) || !Number.isFinite(msrp)) continue;
          if (msrp === 0 && list === 0 && !ucretsizMi) continue;
          const b = (list < msrp && msrp > 0 ? 5 : 0) + (msrp > 0 ? 2 : 0);
          if (sc + b > bestSc) { bestSc = sc + b; best = { list, msrp }; }
        }
      }
    }
    if (!best) return null;
    if (best.msrp === 0 && best.list === 0) return { f: 'Ücretsiz' };
    if (best.list < best.msrp && best.msrp > 0) {
      const pct = Math.round((1 - best.list / best.msrp) * 100);
      return pct >= 1 ? { f: tryBicim(best.list), e: tryBicim(best.msrp), i: pct } : { f: tryBicim(best.list) };
    }
    return best.msrp > 0 ? { f: tryBicim(best.msrp) } : null;
  }
  if (plat === 'playstation') {
    const d = await jsonAl(`https://store.playstation.com/store/api/chihiro/00_09_000/tumbler/TR/tr/999/${encodeURIComponent(q)}?suggested_size=5&mode=game`, 1);
    let best = null, bestSc = 0;
    for (const x of ((d && d.links) || [])) {
      if (!x || !x.name || !x.default_sku || /\+|birlikte/i.test(x.name)) continue;
      const sc = baslikSkoru(oyunAd, x.name);
      if (sc <= 0) continue;
      const base = Number(x.default_sku.price);
      if (!Number.isFinite(base) || (base === 0 && !ucretsizMi)) continue;
      const b = /Tam Oyun/i.test(String(x.game_contentType || '')) ? 6 : 0;
      if (sc + b > bestSc) { bestSc = sc + b; best = x.default_sku; }
    }
    if (!best) return null;
    const baseTl = Number(best.price) / 100;
    if (baseTl === 0) return { f: 'Ücretsiz' };
    let saleTl = null, pct = 0;
    for (const rw of (best.rewards || [])) {
      if (rw && Number(rw.discount) > 0 && Number(rw.price) < Number(best.price)) {
        const c = Number(rw.price) / 100;
        if (saleTl === null || c < saleTl) { saleTl = c; pct = Math.round(Number(rw.discount)); }
      }
    }
    return (saleTl !== null && pct > 0) ? { f: tryBicim(saleTl), e: tryBicim(baseTl), i: pct } : { f: tryBicim(baseTl) };
  }
  if (plat === 'gog') {
    const d = await jsonAl(`https://catalog.gog.com/v1/catalog?limit=4&countryCode=TR&currencyCode=USD&query=like:${encodeURIComponent(q)}&productType=in:game`, 1);
    for (const p of ((d && d.products) || [])) {
      if (!p || !p.title || !p.price || !p.price.final) continue;
      if (baslikSkoru(oyunAd, p.title) >= 85) {
        const pct = parseInt(String(p.price.discount || '').replace(/[^0-9]/g, ''), 10) || 0;
        const fv = p.price.final === '$0.00' ? 'Ücretsiz' : p.price.final;
        return (pct > 0 && p.price.base && p.price.base !== p.price.final) ? { f: fv, e: p.price.base, i: pct } : { f: fv };
      }
    }
    return null;
  }
  if (plat === 'nintendo') {
    const d = await jsonAl(`https://searching.nintendo-europe.com/de/select?q=${encodeURIComponent(q)}&fq=type:GAME&rows=4&wt=json`, 1);
    for (const doc of ((d && d.response && d.response.docs) || [])) {
      if (!doc || !doc.title || baslikSkoru(oyunAd, doc.title) < 85) continue;
      const reg = Number(doc.price_regular_f), low = Number(doc.price_lowest_f), pct = Math.round(Number(doc.price_discount_percentage_f) || 0);
      if (reg === 0 && low === 0) return { f: 'Ücretsiz' };
      if (pct > 0 && Number.isFinite(low) && Number.isFinite(reg) && low < reg) return { f: eurBicim(low), e: eurBicim(reg), i: pct };
      if (Number.isFinite(reg) && reg > 0) return { f: eurBicim(reg) };
    }
    return null;
  }
  return null;
}

async function tekOyunGetir(req, res) {
  const id = String(req.params.filmId || '').trim();
  if (!id) return res.status(400).json({ hata: 'gecersiz_id' });

  const mevcut = Object.assign({}, (onbellek.fiyatlar && onbellek.fiyatlar[id]) || {});

  // Canli modda eksik kalan platform fiyatlarini (Epic/Xbox/PSN/GOG/Nintendo/Steam) tek seferde tamamla ve 6 saat onbellekle
  if (process.env.CINEMAZE_TEST !== '1') {
    const cached = tekOyunOnbellek.get(id);
    if (cached && Date.now() - cached.t < TTL_MS) {
      res.setHeader('Cache-Control', 'public, max-age=600');
      return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: Object.assign({}, mevcut, cached.v) });
    }

    const kat = katalogAl();
    const oyunAd = kat.adHarita.get(id);
    const ucretsizMi = kat.freeSet.has(id);
    const sorgular = [];

    if (oyunAd) {
      ['epic', 'xbox', 'playstation', 'gog', 'nintendo'].forEach(function (pl) {
        const list = kat.platIcerik && kat.platIcerik[pl];
        if (!mevcut[pl] && Array.isArray(list) && list.indexOf(id) >= 0) {
          sorgular.push(tekPlatformCanliSorgula(pl, oyunAd, ucretsizMi).then(function (v) { if (v) mevcut[pl] = v; }));
        }
      });
    } else {
      const sm = id.match(/^steam-(\d+)$/);
      if (sm && !mevcut.steam) {
        const appId = sm[1];
        sorgular.push(jsonAl(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=tr&filters=price_overview`, 1).then(function (d) {
          const entry = d && d[appId];
          if (entry && entry.success && entry.data && entry.data.price_overview) {
            const po = entry.data.price_overview;
            const item = { f: temizSteamFiyat(po.final_formatted) || usdBicim(po.final / 100) };
            const pct = Number(po.discount_percent) || 0;
            if (pct > 0 && po.initial_formatted) { item.e = temizSteamFiyat(po.initial_formatted); item.i = pct; }
            mevcut.steam = item;
          }
        }));
      }
    }

    if (sorgular.length) {
      await Promise.all(sorgular);
      if (Object.keys(mevcut).length) {
        if (!onbellek.fiyatlar) onbellek.fiyatlar = {};
        onbellek.fiyatlar[id] = Object.assign({}, onbellek.fiyatlar[id] || {}, mevcut);
      }
      tekOyunOnbellek.set(id, { t: Date.now(), v: mevcut });
    }
  }

  res.setHeader('Cache-Control', 'public, max-age=600');
  return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: mevcut });
}

module.exports = {
  hepsiniGetir,
  tekOyunGetir,
  arkaPlandaYenile,
  tryBicim
};

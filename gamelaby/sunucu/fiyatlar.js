// sunucu/fiyatlar.js — GameLaby coklu platform canli fiyat ve indirim servisi
//
// Calisma sekli:
//   1. Baslangicta diskteki `veriler-fiyat.js` anlik goruntusunu bellege yukler (0ms).
//   2. `GET /api/fiyatlar` bellekten aninda doner; veri 6 saatten eskiyse arka planda
//      Steam (TR MENA-USD) + CheapShark (Epic Games, GOG, Ubisoft) + Epic ucretsiz
//      oyunlardan sessizce yeniler.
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
const UA = { 'User-Agent': 'GameLaby/1.0 (https://gamelaby.onrender.com)' };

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
  if (n <= 0) return 'Ücretsiz';
  return '$' + n.toFixed(2);
}

function normExact(s) {
  return String(s || '').toLowerCase().replace(/[™®©’'`":\-–—.,!?+/()]/g, ' ').replace(/\s+/g, ' ').trim();
}

function norm(s) {
  return normExact(s)
    .replace(/\b(the|edition|goty|game of the year|complete|definitive|remastered|enhanced|director s cut)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bekle(ms) { return new Promise(r => setTimeout(r, ms)); }

async function jsonAl(url, tekrar = 2) {
  for (let i = 0; i < tekrar; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 9000);
      const r = await fetch(url, { headers: UA, signal: ctrl.signal });
      clearTimeout(t);
      if (r.status === 429) { await bekle(1500 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch (_) {
      await bekle(600 * (i + 1));
    }
  }
  return null;
}

function katalogHaritasiKur() {
  const bySteamId = new Map();
  const byExact = new Map();
  const byNorm = new Map();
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
      const ex = normExact(ad);
      if (ex && !byExact.has(ex)) byExact.set(ex, id);
      const nm = norm(ad);
      if (nm && !byNorm.has(nm)) byNorm.set(nm, id);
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

  return { bySteamId, byExact, byNorm, freeSet, steamIds, platIcerik };
}

async function arkaPlandaYenile() {
  if (yenileniyor || process.env.CINEMAZE_TEST === '1') return;
  yenileniyor = true;
  try {
    const { bySteamId, byExact, byNorm, freeSet, steamIds, platIcerik } = katalogHaritasiKur();
    if (!steamIds.length) return;

    const yeni = {};
    // Mevcut fiyatlari kopyala (kismi ag hatasinda bosalmasin)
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
      await bekle(260);
    }

    // 2) CheapShark canli indirimleri (Epic 25, GOG 7, Ubisoft 13)
    const JUNK_RE = /\b(soundtrack|ost|artbook|season pass|expansion pass|dlc|upgrade|starter pack|skin pack|bundle|collection)\b/i;
    for (const [storeId, platKey, maxP] of [[25, 'epic', 10], [7, 'gog', 10], [13, 'ubisoft', 5]]) {
      const izinli = new Set(platIcerik[platKey] || []);
      for (let page = 0; page < maxP; page++) {
        const arr = await jsonAl(`https://www.cheapshark.com/api/1.0/deals?storeID=${storeId}&pageSize=60&onSale=1&sortBy=Savings&pageNumber=${page}`);
        if (!Array.isArray(arr) || !arr.length) break;
        for (const d of arr) {
          let gid = (d.steamAppID && bySteamId.get(String(d.steamAppID))) || byExact.get(normExact(d.title));
          if (!gid && !JUNK_RE.test(d.title)) gid = byNorm.get(norm(d.title));
          if (!gid) continue;
          if (!izinli.has(gid) && !(d.steamAppID && bySteamId.get(String(d.steamAppID)) === gid)) continue;
          const sale = Number(d.salePrice);
          const normal = Number(d.normalPrice);
          const pct = Math.round(Number(d.savings) || 0);
          if (!Number.isFinite(sale)) continue;
          const item = { f: usdBicim(sale) };
          if (pct >= 5 && Number.isFinite(normal) && normal > sale) {
            item.e = usdBicim(normal);
            item.i = pct;
          }
          koy(gid, platKey, item);
        }
        if (arr.length < 60) break;
        await bekle(200);
      }
    }

    // 3) Epic haftalik ucretsiz oyunlar
    const ef = await jsonAl('https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=tr&country=TR&allowCountries=TR');
    const els = (ef && ef.data && ef.data.Catalog && ef.data.Catalog.searchStore && ef.data.Catalog.searchStore.elements) || [];
    for (const el of els) {
      const promos = (el.promotions && el.promotions.promotionalOffers && el.promotions.promotionalOffers[0] && el.promotions.promotionalOffers[0].promotionalOffers) || [];
      if (!promos.some(p => p && p.discountSetting && p.discountSetting.discountPercentage === 0)) continue;
      const gid = byExact.get(normExact(el.title)) || byNorm.get(norm(el.title));
      if (!gid) continue;
      const orig = el.price && el.price.totalPrice && el.price.totalPrice.fmtPrice && el.price.totalPrice.fmtPrice.originalPrice;
      const item = { f: 'Ücretsiz', i: 100 };
      if (orig && orig !== '0') item.e = orig;
      koy(gid, 'epic', item);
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

async function tekOyunGetir(req, res) {
  const id = String(req.params.filmId || '').trim();
  if (!id) return res.status(400).json({ hata: 'gecersiz_id' });

  const mevcut = onbellek.fiyatlar && onbellek.fiyatlar[id];
  if (mevcut) {
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: mevcut });
  }

  // Canli yeni cikan `steam-<appId>` oyunlari icin anlik Steam fiyat sorgusu
  const sm = id.match(/^steam-(\d+)$/);
  if (sm && process.env.CINEMAZE_TEST !== '1') {
    const cached = tekOyunOnbellek.get(id);
    if (cached && Date.now() - cached.t < TTL_MS) {
      res.setHeader('Cache-Control', 'public, max-age=600');
      return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: cached.v });
    }
    const appId = sm[1];
    const d = await jsonAl(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=tr&filters=price_overview`);
    const entry = d && d[appId];
    const sonuc = {};
    if (entry && entry.success && entry.data && entry.data.price_overview) {
      const po = entry.data.price_overview;
      const item = { f: temizSteamFiyat(po.final_formatted) || usdBicim(po.final / 100) };
      const pct = Number(po.discount_percent) || 0;
      if (pct > 0 && po.initial_formatted) {
        item.e = temizSteamFiyat(po.initial_formatted);
        item.i = pct;
      }
      sonuc.steam = item;
    }
    tekOyunOnbellek.set(id, { t: Date.now(), v: sonuc });
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: sonuc });
  }

  res.setHeader('Cache-Control', 'public, max-age=600');
  return res.json({ id, guncelleme: onbellek.guncelleme, fiyatlar: {} });
}

module.exports = {
  hepsiniGetir,
  tekOyunGetir,
  arkaPlandaYenile
};

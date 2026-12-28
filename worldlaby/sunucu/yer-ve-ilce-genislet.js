'use strict';
// worldlaby/sunucu/yer-ve-ilce-genislet.js
// Pure MediaWiki API (sifir timeout) ile:
//   1) Dunyanin onde gelen 200+ sehrinden canli geosearch ile 1.200+ GERCEK 960px fotografli gezilecek yer (yerler)
//   2) GeoNames PPLX'ten dunya sehirlerinin gercek fotografli ilceleri/semtleri (ilceler)
// ekleyip dunya-veri.json.gz dosyasini gunceller.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VERI_YOL = path.join(__dirname, 'dunya-veri.json.gz');
const GEONAMES_TXT = 'C:\\Users\\PC\\.gemini\\antigravity-cli\\brain\\45dccae8-9d73-4ad3-9264-71de7068087b\\scratch\\geonames\\cities15000.txt';
const UA = 'WorldLaby/1.2 (https://worldlaby.onrender.com; contact@laby.app)';

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function sade(s) { return slugify(s).replace(/-/g, ' '); }
function temizFoto(url) {
  if (!url) return '';
  if (/\.svg(\.png)?$/i.test(url)) return '';
  if (/Flag_of_|Coat_of_arms|Locator_map|Map_of_|location_map|Commons-logo|Wikipedia-logo|Wiki_letter|Blank_map|BlankMap|orthographic|Emblem_of_|Seal_of_/i.test(url)) return '';
  return url;
}

const YASAK_BAS = /^(Battle of|Siege of|Bombing of|Capture of|Fall of|Liberation of|Socialist Republic|People's Republic|Kingdom of|Empire of|List of|History of|Economy of|Demographics of|Geography of|Climate of|Education in|Sport in|Transport in|Politics of|Coat of arms|Flag of|Mayor of|Archdiocese of|Diocese of|\d{4}\s)/i;
const YASAK_IC = /\b(Banovina|Statistical Region|Electoral|Election|Earthquake|Massacre|Treaty of|Airlines|Football Club|FK |FC |Basketball|Volleyball|Municipality|Consulate|Embassy|High School|Elementary School|Hospital|Clinic|Railway station|Metro station|Subway station|Airport|Prison|Cemetery)\b/i;

async function wikiBatch(lang, titles, concurrency = 6) {
  const result = new Map();
  const clean = Array.from(new Set(titles.filter(Boolean)));
  const chunks = [];
  for (let i = 0; i < clean.length; i += 45) chunks.push(clean.slice(i, i + 45));
  let idx = 0;
  async function worker() {
    while (idx < chunks.length) {
      const chunk = chunks[idx++];
      const p = new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', redirects: '1',
        prop: 'pageimages|extracts', piprop: 'thumbnail', pithumbsize: '960',
        exintro: '1', explaintext: '1', exsentences: '2', titles: chunk.join('|'),
      });
      try {
        const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${p.toString()}`, {
          headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000),
        });
        if (!r.ok) continue;
        const j = await r.json();
        const q = j.query || {};
        const norm = new Map((q.normalized || []).map((x) => [x.from, x.to]));
        const redir = new Map((q.redirects || []).map((x) => [x.from, x.to]));
        const byT = new Map();
        for (const pg of (q.pages || [])) {
          if (pg.missing) continue;
          const foto = temizFoto(pg.thumbnail && pg.thumbnail.source);
          if (foto) byT.set(pg.title, { foto, ozet: (pg.extract || '').replace(/\s+/g, ' ').trim() });
        }
        for (const raw of chunk) {
          let cur = norm.get(raw) || raw;
          cur = redir.get(cur) || cur;
          if (byT.has(cur)) result.set(raw, byT.get(cur));
        }
      } catch (_) {}
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, chunks.length || 1) }, worker));
  return result;
}

async function calistir() {
  const veri = JSON.parse(zlib.gunzipSync(fs.readFileSync(VERI_YOL)).toString('utf8'));
  const ulkeByKod = new Map(veri.ulkeler.map((u) => [u.kod, u]));
  const sehirByUlke = new Map();
  for (const s of veri.sehirler) {
    if (!sehirByUlke.has(s.ulkeKod)) sehirByUlke.set(s.ulkeKod, []);
    sehirByUlke.get(s.ulkeKod).push(s);
  }

  // 1) Her ulkenin en buyuk 1-2 sehri + en unlu 220 dunya sehri icin MediaWiki geosearch ile gercek fotografli gezilecek yerler!
  const hedefSehirler = [];
  const goruldu = new Set();
  // Once her ulkeden en buyuk 2 sehir (Balkanlar/Avrupa/Asya/Amerika/Afrika tam kapsama)
  for (const [cc, list] of sehirByUlke.entries()) {
    list.sort((a, b) => (b.nufus || 0) - (a.nufus || 0));
    const maxN = ['TR', 'MK', 'US', 'IT', 'FR', 'ES', 'DE', 'GB', 'JP', 'GR'].includes(cc) ? 5 : 2;
    for (const s of list.slice(0, maxN)) {
      if (s.lat != null && s.lng != null && !goruldu.has(s.id)) {
        goruldu.add(s.id);
        hedefSehirler.push(s);
      }
    }
  }
  console.log(`1) ${hedefSehirler.length} sehir icin gercek 960px fotografli gezilecek yerler cekiliyor...`);

  const mevcutYerId = new Set(veri.yerler.map((y) => y.id));
  const mevcutYerAd = new Set(veri.yerler.map((y) => sade(y.ad)));
  let idx = 0;
  let eklenenYer = 0;

  async function geoWorker() {
    while (idx < hedefSehirler.length) {
      const s = hedefSehirler[idx++];
      const p = new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2',
        generator: 'geosearch', ggscoord: `${s.lat}|${s.lng}`, ggsradius: '10000', ggslimit: '24',
        prop: 'pageimages|extracts', piprop: 'thumbnail', pithumbsize: '960',
        exintro: '1', explaintext: '1', exsentences: '2',
      });
      try {
        const lang = s.turkiyeIli ? 'tr' : 'en';
        const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${p.toString()}`, {
          headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) continue;
        const j = await r.json();
        const pages = (j.query && j.query.pages) || [];
        let buSehir = 0;
        for (const pg of pages) {
          if (!pg.title) continue;
          const kAd = sade(pg.title);
          if (kAd === sade(s.ad) || kAd === sade(s.en || '') || mevcutYerAd.has(kAd)) continue;
          if (YASAK_BAS.test(pg.title) || YASAK_IC.test(pg.title)) continue;
          const foto = temizFoto(pg.thumbnail && pg.thumbnail.source);
          if (!foto) continue;
          let yid = 'yer-' + slugify(pg.title);
          if (!yid || yid === 'yer-') continue;
          if (mevcutYerId.has(yid)) yid = `${yid}-${s.ulkeKod.toLowerCase()}`;
          if (mevcutYerId.has(yid)) continue;
          mevcutYerId.add(yid);
          mevcutYerAd.add(kAd);
          veri.yerler.push({
            id: yid,
            ad: pg.title,
            en: pg.title,
            sehirId: s.id,
            sehirAd: s.ad,
            ulkeKod: s.ulkeKod,
            ulkeAd: s.ulkeAd,
            kita: s.kita,
            kategori: 'Gezilecek Yer',
            foto,
            ozet: (pg.extract || '').replace(/\s+/g, ' ').trim().slice(0, 220) || `${pg.title}, ${s.ad} (${s.ulkeAd}) bölgesinin öne çıkan noktalarındandır.`,
          });
          eklenenYer++;
          buSehir++;
          if (buSehir >= 6) break;
        }
      } catch (_) {}
    }
  }
  await Promise.all(Array.from({ length: 8 }, geoWorker));
  console.log(`   +${eklenenYer} gercek fotografli gezilecek yer eklendi! Toplam yer: ${veri.yerler.length}`);

  // 2) GeoNames PPLX'ten gercek dunya ilceleri/semtleri (sadece dogrulanmis 960px fotograflilar)
  console.log('2) GeoNames PPLX dunya ilceleri cekiliyor...');
  const mevcutIlceId = new Set(veri.ilceler.map((d) => d.id));
  const mevcutIlceAd = new Set(veri.ilceler.map((d) => `${d.ulkeKod}|${sade(d.ad)}`));
  const pplxAday = [];
  const lines = fs.readFileSync(GEONAMES_TXT, 'utf8').split('\n');
  for (const line of lines) {
    if (!line) continue;
    const c = line.split('\t');
    if (c.length < 15) continue;
    if (c[6] !== 'P' || c[7] !== 'PPLX') continue;
    const cc = c[8].trim().toUpperCase();
    if (!cc || cc === 'TR' || !ulkeByKod.has(cc)) continue;
    const ad = c[1].trim();
    const pop = parseInt(c[14], 10) || 0;
    if (pop < 25000) continue;
    if (mevcutIlceAd.has(`${cc}|${sade(ad)}`)) continue;
    pplxAday.push({ ad, cc, lat: parseFloat(c[4]), lng: parseFloat(c[5]), pop });
  }
  pplxAday.sort((a, b) => b.pop - a.pop);
  const secPplx = pplxAday.slice(0, 900);
  console.log(`   ${secPplx.length} dunya ilce adayi icin Wikipedia fotograflari cekiliyor...`);
  const pplxWiki = await wikiBatch('en', secPplx.map((x) => x.ad), 6);

  function enYakinSehir(cc, lat, lng) {
    const list = sehirByUlke.get(cc) || [];
    let best = null, bestD = 999999;
    for (const s of list) {
      if (s.lat == null || s.lng == null) continue;
      const d = (s.lat - lat) ** 2 + (s.lng - lng) ** 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    return bestD < 0.8 ? best : null;
  }

  let eklenenIlce = 0;
  for (const d of secPplx) {
    const hit = pplxWiki.get(d.ad);
    if (!hit || !hit.foto) continue;
    const seh = enYakinSehir(d.cc, d.lat, d.lng);
    if (!seh) continue;
    const u = ulkeByKod.get(d.cc);
    let did = `ilce-${d.cc.toLowerCase()}-${slugify(d.ad)}`;
    if (mevcutIlceId.has(did)) continue;
    mevcutIlceId.add(did);
    veri.ilceler.push({
      id: did,
      ad: d.ad,
      en: d.ad,
      ilId: seh.id,
      ilAd: seh.ad,
      ulkeKod: d.cc,
      ulkeAd: u.ad,
      kita: u.kita,
      nufus: d.pop,
      lat: Number(d.lat.toFixed(4)),
      lng: Number(d.lng.toFixed(4)),
      populer: d.pop >= 150000,
      kuresel: true,
      foto: hit.foto,
      ozet: hit.ozet || `${d.ad}, ${seh.ad} (${u.ad}) sınırları içinde yer alan önemli bir ilçe/bölgedir.`,
    });
    eklenenIlce++;
  }
  console.log(`   +${eklenenIlce} gercek fotografli dunya ilcesi eklendi! Toplam ilce: ${veri.ilceler.length}`);

  const mkS = veri.sehirler.filter((s) => s.ulkeKod === 'MK').length;
  const mkY = veri.yerler.filter((y) => y.ulkeKod === 'MK').length;
  console.log(`   Kuzey Makedonya (MK) son durum: ${mkS} sehir, ${mkY} gezilecek yer!`);
  console.log(`   GENEL TOPLAM -> Kita: ${veri.kitalar.length} | Ulke: ${veri.ulkeler.length} | Eyalet: ${veri.eyaletler.length} | Sehir: ${veri.sehirler.length} | Ilce: ${veri.ilceler.length} | Yer: ${veri.yerler.length}`);

  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(veri), 'utf8'), { level: 9 });
  fs.writeFileSync(VERI_YOL, gz);
  console.log(`   KAYDEDILDI! Boyut: ${(gz.length / 1024).toFixed(1)} KB`);
}

calistir().catch((e) => { console.error(e); process.exit(1); });

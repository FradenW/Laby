'use strict';
// worldlaby/sunucu/dunya-genislet.js
// GeoNames cities15000 + Wikipedia MediaWiki batch API + UNESCO/Wikidata ile
// WorldLaby veritabanini (dunya-veri.json.gz) eksiksiz gercek 960px Wikimedia fotograflariyla genisletir.
// KURAL: Wikimedia'nin dondurdugu EXACT thumbnail.source URL'sine asla dokunulmaz (HTTP 400 sifir!).

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VERI_YOL = path.join(__dirname, 'dunya-veri.json.gz');
const GEONAMES_TXT = process.argv[2] || 'C:\\Users\\PC\\.gemini\\antigravity-cli\\brain\\45dccae8-9d73-4ad3-9264-71de7068087b\\scratch\\geonames\\cities15000.txt';
const UA = 'WorldLaby/1.1 (https://worldlaby.onrender.com; contact@laby.app)';

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function sade(s) {
  return slugify(s).replace(/-/g, ' ');
}

function temizFoto(url) {
  if (!url) return '';
  if (/\.svg(\.png)?$/i.test(url)) return '';
  if (/Flag_of_|Coat_of_arms|Locator_map|Map_of_|location_map|Commons-logo|Wikipedia-logo|Wiki_letter|Blank_map|BlankMap|orthographic|Emblem_of_|Seal_of_/i.test(url)) return '';
  return url;
}

// MediaWiki batch sorgusu: 50 baslik / istek, 5 paralel isci, EXACT pithumbsize=960
async function wikiBatchParalel(lang, titles, concurrency = 5) {
  const result = new Map();
  const clean = Array.from(new Set(titles.filter(Boolean)));
  const chunks = [];
  for (let i = 0; i < clean.length; i += 45) chunks.push(clean.slice(i, i + 45));

  let idx = 0;
  async function worker() {
    while (idx < chunks.length) {
      const myIdx = idx++;
      const chunk = chunks[myIdx];
      const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        redirects: '1',
        prop: 'pageimages|extracts',
        piprop: 'thumbnail',
        pithumbsize: '960',
        exintro: '1',
        explaintext: '1',
        exsentences: '2',
        titles: chunk.join('|'),
      });
      try {
        const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(20000),
        });
        if (!r.ok) continue;
        const j = await r.json();
        const q = j.query || {};
        const normMap = new Map();
        for (const n of (q.normalized || [])) normMap.set(n.from, n.to);
        const redirMap = new Map();
        for (const rd of (q.redirects || [])) redirMap.set(rd.from, rd.to);

        const pageByTitle = new Map();
        for (const p of (q.pages || [])) {
          if (p.missing) continue;
          const foto = temizFoto(p.thumbnail && p.thumbnail.source);
          const ozet = (p.extract || '').replace(/\s+/g, ' ').trim();
          pageByTitle.set(p.title, { foto, ozet });
        }

        for (const raw of chunk) {
          let cur = normMap.get(raw) || raw;
          cur = redirMap.get(cur) || cur;
          const hit = pageByTitle.get(cur);
          if (hit) result.set(raw, hit);
        }
      } catch (_) {}
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, chunks.length || 1) }, worker));
  return result;
}

// Wikidata SPARQL ile tum dunyadan gercek UNESCO + unlu turistik yerler
async function wikidataUnluYerlerCek() {
  const sparql = `
SELECT ?item ?itemLabel ?countryCode ?coord ?image WHERE {
  { ?item wdt:P1435 wd:Q9259 . }
  UNION
  { ?item wdt:P31 wd:Q570116 ; wikibase:sitelinks ?sl . FILTER(?sl >= 28) }
  ?item wdt:P17 ?country .
  ?country wdt:P297 ?countryCode .
  ?item wdt:P625 ?coord .
  ?item wdt:P18 ?image .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
}
LIMIT 1600
`;
  try {
    const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(sparql), {
      headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' },
      signal: AbortSignal.timeout(35000),
    });
    if (!r.ok) return [];
    const j = await r.json();
    return (j.results && j.results.bindings) || [];
  } catch (e) {
    console.warn('Wikidata SPARQL uyari:', e.message);
    return [];
  }
}

// Wikimedia Special:FilePath -> gercek 960px thumb URL cozumleyici (batch commons imageinfo)
async function commonsDosyaUrlCoz(dosyaAdlari, concurrency = 5) {
  const map = new Map();
  const clean = Array.from(new Set(dosyaAdlari.filter(Boolean)));
  const chunks = [];
  for (let i = 0; i < clean.length; i += 45) chunks.push(clean.slice(i, i + 45));

  let idx = 0;
  async function worker() {
    while (idx < chunks.length) {
      const chunk = chunks[idx++];
      const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        prop: 'imageinfo',
        iiprop: 'url',
        iiurlwidth: '960',
        titles: chunk.map((f) => 'File:' + f).join('|'),
      });
      try {
        const r = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(20000),
        });
        if (!r.ok) continue;
        const j = await r.json();
        const q = j.query || {};
        const norm = new Map();
        for (const n of (q.normalized || [])) norm.set(n.from, n.to);
        const byTitle = new Map();
        for (const p of (q.pages || [])) {
          const ii = p.imageinfo && p.imageinfo[0];
          const url = temizFoto(ii && (ii.thumburl || ii.url));
          if (url) byTitle.set(p.title, url);
        }
        for (const raw of chunk) {
          const k = norm.get('File:' + raw) || ('File:' + raw);
          const u = byTitle.get(k);
          if (u) map.set(raw, u);
        }
      } catch (_) {}
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, chunks.length || 1) }, worker));
  return map;
}

const BUYUK_ULKELER = new Set([
  'US','DE','FR','IT','ES','GB','JP','CN','IN','BR','RU','CA','AU','MX','PL','GR','UA','KR','ID','EG','AR','CO','ZA','NL','BE','PT','SE','NO','CH','AT','CZ','RO','HU','BG','RS','HR','BA','MK','AL','ME','SI','SK','IE','FI','DK','MA','TH','VN','MY','PH','PE','CL','SA','AE','IL','JO','GE','AZ','KZ','UZ','PK','IR','NZ'
]);

async function calistir() {
  console.log('1) Mevcut dunya-veri.json.gz yukleniyor...');
  const veri = JSON.parse(zlib.gunzipSync(fs.readFileSync(VERI_YOL)).toString('utf8'));
  const ulkeByKod = new Map();
  for (const u of veri.ulkeler) ulkeByKod.set(u.kod, u);

  console.log(`   Baslangic: ${veri.ulkeler.length} ulke, ${veri.eyaletler.length} eyalet, ${veri.sehirler.length} sehir, ${veri.ilceler.length} ilce, ${veri.yerler.length} yer`);

  // ── A) Mevcut bozuk 1280px/1400px thumb URL'lerini exact 960px'e onar ──
  console.log('2) Mevcut kayitlarin fotograflari standart 960px ile dogrulaniyor...');
  const enOnarBasliklar = [];
  for (const u of veri.ulkeler) if (!u.foto || /\/(1280|1400)px-/.test(u.foto)) enOnarBasliklar.push(u.en || u.ad);
  for (const e of veri.eyaletler) if (!e.foto || /\/(1280|1400)px-/.test(e.foto)) enOnarBasliklar.push(e.en || e.ad);
  for (const s of veri.sehirler) if (!s.turkiyeIli && (!s.foto || /\/(1280|1400)px-/.test(s.foto))) enOnarBasliklar.push(s.en || s.ad);
  for (const d of veri.ilceler) if (d.kuresel && (!d.foto || /\/(1280|1400)px-/.test(d.foto))) enOnarBasliklar.push(d.en || d.ad);
  for (const y of veri.yerler) if (!y.foto || /\/(1280|1400)px-/.test(y.foto)) enOnarBasliklar.push(y.en || y.ad);

  const trOnarBasliklar = [];
  for (const s of veri.sehirler) if (s.turkiyeIli) trOnarBasliklar.push(s.ad);
  for (const d of veri.ilceler) if (!d.kuresel && (!d.foto || /\/(1280|1400)px-/.test(d.foto))) trOnarBasliklar.push(d.ad);

  const [enOnarMap, trOnarMap] = await Promise.all([
    wikiBatchParalel('en', enOnarBasliklar, 6),
    wikiBatchParalel('tr', trOnarBasliklar, 6),
  ]);

  function guvenli960(url) {
    if (!url) return '';
    // Wikimedia standart widthleri: 330, 500, 960, 1280 — eger eski 1400px/1280px kaldiysa 960px standartina cek
    return url.replace(/\/(1400|1280|1100|1000|900|800)px-/, '/960px-');
  }

  for (const u of veri.ulkeler) {
    const h = enOnarMap.get(u.en || u.ad);
    if (h && h.foto) u.foto = h.foto;
    else if (u.foto) u.foto = guvenli960(u.foto);
  }
  for (const e of veri.eyaletler) {
    const h = enOnarMap.get(e.en || e.ad);
    if (h && h.foto) e.foto = h.foto;
    else if (e.foto) e.foto = guvenli960(e.foto);
  }
  for (const s of veri.sehirler) {
    const h = s.turkiyeIli ? trOnarMap.get(s.ad) : enOnarMap.get(s.en || s.ad);
    if (h && h.foto) s.foto = h.foto;
    else if (s.foto) s.foto = guvenli960(s.foto);
  }
  for (const y of veri.yerler) {
    const h = enOnarMap.get(y.en || y.ad);
    if (h && h.foto) y.foto = h.foto;
    else if (y.foto) y.foto = guvenli960(y.foto);
  }

  // ── B) GeoNames cities15000.txt'den TUM DUNYA SEHIRLERINI EKLE ─────────
  console.log('3) GeoNames cities15000.txt okunuyor ve tum ulkeler icin sehir havuzu seciliyor...');
  const mevcutSehirAdKod = new Set();
  const mevcutSehirId = new Set();
  for (const s of veri.sehirler) {
    mevcutSehirId.add(s.id);
    mevcutSehirAdKod.add(`${s.ulkeKod}|${sade(s.ad)}`);
    if (s.en) mevcutSehirAdKod.add(`${s.ulkeKod}|${sade(s.en)}`);
  }

  const ulkeSehirAday = new Map();
  const lines = fs.readFileSync(GEONAMES_TXT, 'utf8').split('\n');
  for (const line of lines) {
    if (!line) continue;
    const cols = line.split('\t');
    if (cols.length < 15) continue;
    const name = cols[1].trim();
    const asciiname = cols[2].trim();
    const lat = parseFloat(cols[4]);
    const lng = parseFloat(cols[5]);
    const fclass = cols[6];
    const fcode = cols[7];
    const cc = cols[8].trim().toUpperCase();
    const pop = parseInt(cols[14], 10) || 0;
    if (fclass !== 'P' || !cc || cc === 'TR') continue; // TR 81 il zaten tam
    if (!ulkeByKod.has(cc)) continue;
    // Alt mahalle/bolum (PPLX) yerine gercek sehir/kasaba al
    if (fcode === 'PPLX') continue;
    if (mevcutSehirAdKod.has(`${cc}|${sade(name)}`) || mevcutSehirAdKod.has(`${cc}|${sade(asciiname)}`)) continue;

    if (!ulkeSehirAday.has(cc)) ulkeSehirAday.set(cc, []);
    ulkeSehirAday.get(cc).push({ name, asciiname, lat, lng, pop, cc });
  }

  const secilenAdaylar = [];
  for (const [cc, list] of ulkeSehirAday.entries()) {
    list.sort((a, b) => b.pop - a.pop);
    const limit = BUYUK_ULKELER.has(cc) ? 35 : 18;
    const seenLocal = new Set();
    for (const c of list) {
      const k = sade(c.name);
      if (seenLocal.has(k)) continue;
      seenLocal.add(k);
      secilenAdaylar.push(c);
      if (seenLocal.size >= limit) break;
    }
  }
  console.log(`   ${secilenAdaylar.length} yeni sehir adayi icin Wikipedia gercek 960px fotograflari cekiliyor...`);

  const sehirWikiBasliklar = [];
  for (const c of secilenAdaylar) {
    sehirWikiBasliklar.push(c.name);
    if (c.asciiname && c.asciiname !== c.name) sehirWikiBasliklar.push(c.asciiname);
  }
  const sehirWikiMap = await wikiBatchParalel('en', sehirWikiBasliklar, 6);

  let eklenenSehir = 0;
  for (const c of secilenAdaylar) {
    const hit = sehirWikiMap.get(c.name) || sehirWikiMap.get(c.asciiname);
    if (!hit || !hit.foto) continue; // SADECE gercek dogrulanmis fotografi olan sehirler!
    const u = ulkeByKod.get(c.cc);
    let sid = slugify(c.name);
    if (!sid) continue;
    if (mevcutSehirId.has(sid)) sid = `${sid}-${c.cc.toLowerCase()}`;
    if (mevcutSehirId.has(sid)) continue;
    mevcutSehirId.add(sid);
    veri.sehirler.push({
      id: sid,
      ad: c.name,
      en: c.name,
      ulkeKod: c.cc,
      ulkeAd: u.ad,
      kita: u.kita,
      turkiyeIli: false,
      nufus: c.pop,
      lat: Number(c.lat.toFixed(4)),
      lng: Number(c.lng.toFixed(4)),
      foto: hit.foto,
      ozet: hit.ozet || `${c.name}, ${u.ad} sınırları içinde yer alan önemli bir şehirdir.`,
    });
    eklenenSehir++;
  }
  console.log(`   +${eklenenSehir} gercek fotografli dunya sehri eklendi! Toplam sehir: ${veri.sehirler.length}`);

  // ── C) Ulke fotosu hala eksik olanlara kendi en buyuk sehrinin fotosunu ata ──
  const sehirByUlke = new Map();
  for (const s of veri.sehirler) {
    if (!sehirByUlke.has(s.ulkeKod)) sehirByUlke.set(s.ulkeKod, []);
    sehirByUlke.get(s.ulkeKod).push(s);
  }
  for (const u of veri.ulkeler) {
    if (!u.foto) {
      const sl = sehirByUlke.get(u.kod) || [];
      const f = sl.find((x) => x.foto);
      if (f) u.foto = f.foto;
    }
  }

  // ── D) Tum ilcelerin fotograflarini onar / eksiksiz tamamla ──────────────
  const sehirById = new Map();
  for (const s of veri.sehirler) sehirById.set(s.id, s);
  for (const d of veri.ilceler) {
    const h = d.kuresel ? enOnarMap.get(d.en || d.ad) : trOnarMap.get(d.ad);
    if (h && h.foto) d.foto = h.foto;
    else if (d.foto) d.foto = guvenli960(d.foto);
    if (!d.foto) {
      const parent = sehirById.get(d.ilId);
      if (parent && parent.foto) d.foto = parent.foto;
    }
  }

  // ── E) Wikidata UNESCO & Unlu Turistik Yerleri Ekle (100% gercek fotolu) ──
  console.log('4) Wikidata UNESCO & unlu turistik yerler cekiliyor...');
  const wdRows = await wikidataUnluYerlerCek();
  console.log(`   Wikidata ham sonuc: ${wdRows.length}`);

  const mevcutYerAd = new Set(veri.yerler.map((y) => sade(y.ad)));
  const mevcutYerId = new Set(veri.yerler.map((y) => y.id));
  const yerAdaylar = [];
  const commonsDosyalar = [];

  for (const row of wdRows) {
    const ad = row.itemLabel && row.itemLabel.value;
    const cc = row.countryCode && row.countryCode.value && row.countryCode.value.toUpperCase();
    const coordStr = row.coord && row.coord.value;
    const imgRaw = row.image && row.image.value;
    if (!ad || /^Q\d+$/.test(ad) || !cc || !ulkeByKod.has(cc) || !imgRaw) continue;
    if (mevcutYerAd.has(sade(ad))) continue;

    const m = String(coordStr || '').match(/Point\(([-\d.]+)\s+([-\d.]+)\)/);
    if (!m) continue;
    const lng = parseFloat(m[1]);
    const lat = parseFloat(m[2]);

    // http://commons.wikimedia.org/wiki/Special:FilePath/Example.jpg -> Example.jpg
    const fileName = decodeURIComponent(imgRaw.split('/Special:FilePath/')[1] || '').replace(/_/g, ' ');
    if (!fileName || /\.svg$/i.test(fileName)) continue;

    mevcutYerAd.add(sade(ad));
    commonsDosyalar.push(fileName);
    yerAdaylar.push({ ad, cc, lat, lng, fileName });
  }

  console.log(`   ${yerAdaylar.length} yeni gezilecek yer icin gercek 960px Wikimedia Commons URL cozumluyor...`);
  const dosyaUrlMap = await commonsDosyaUrlCoz(commonsDosyalar, 6);

  // Her yeri en yakin sehrine bagla (haversine yaklasimi)
  function enYakinSehir(cc, lat, lng) {
    const list = sehirByUlke.get(cc) || [];
    let best = null, bestD = 999999;
    for (const s of list) {
      if (s.lat == null || s.lng == null) continue;
      const d = (s.lat - lat) ** 2 + (s.lng - lng) ** 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    return bestD < 2.5 ? best : null;
  }

  let eklenenYer = 0;
  for (const y of yerAdaylar) {
    const foto = dosyaUrlMap.get(y.fileName);
    if (!foto) continue;
    const u = ulkeByKod.get(y.cc);
    let yid = 'yer-' + slugify(y.ad);
    if (mevcutYerId.has(yid)) yid = `${yid}-${y.cc.toLowerCase()}`;
    if (mevcutYerId.has(yid)) continue;
    mevcutYerId.add(yid);

    const seh = enYakinSehir(y.cc, y.lat, y.lng);
    veri.yerler.push({
      id: yid,
      ad: y.ad,
      en: y.ad,
      sehirId: seh ? seh.id : '',
      sehirAd: seh ? seh.ad : u.ad,
      ulkeKod: y.cc,
      ulkeAd: u.ad,
      kita: u.kita,
      kategori: 'UNESCO & Gezilecek Yer',
      lat: Number(y.lat.toFixed(4)),
      lng: Number(y.lng.toFixed(4)),
      foto,
      ozet: `${y.ad}, ${seh ? seh.ad + ' (' + u.ad + ')' : u.ad} bölgesinde mutlaka görülmesi gereken dünyaca ünlü bir noktadır.`,
    });
    eklenenYer++;
  }
  console.log(`   +${eklenenYer} gercek fotografli gezilecek yer eklendi! Toplam yer: ${veri.yerler.length}`);

  // ── F) Sehirlerin & Ulkelerin ozet sayilarini kontrol et ve kaydet ───────
  const mkSehir = veri.sehirler.filter((s) => s.ulkeKod === 'MK');
  const mkYer = veri.yerler.filter((y) => y.ulkeKod === 'MK');
  console.log(`   Kuzey Makedonya (MK): ${mkSehir.length} sehir (${mkSehir.slice(0, 8).map(s => s.ad).join(', ')}), ${mkYer.length} yer`);

  const ulkeFoto = veri.ulkeler.filter((u) => u.foto).length;
  const sehirFoto = veri.sehirler.filter((s) => s.foto).length;
  const ilceFoto = veri.ilceler.filter((d) => d.foto).length;
  const yerFoto = veri.yerler.filter((y) => y.foto).length;
  console.log(`   FOTO KAPSAMI -> Ulke: ${ulkeFoto}/${veri.ulkeler.length} | Sehir: ${sehirFoto}/${veri.sehirler.length} | Ilce: ${ilceFoto}/${veri.ilceler.length} | Yer: ${yerFoto}/${veri.yerler.length}`);

  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(veri), 'utf8'), { level: 9 });
  fs.writeFileSync(VERI_YOL, gz);
  console.log(`   TAMAMLANDI! dunya-veri.json.gz boyutu: ${(gz.length / 1024).toFixed(1)} KB`);
}

calistir().catch((e) => {
  console.error('HATA:', e);
  process.exit(1);
});

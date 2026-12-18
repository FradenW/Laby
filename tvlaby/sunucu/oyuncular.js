// sunucu/oyuncular.js — Oyuncu fotograf eslemesine erisim (16 Ekim 2026)
//
// NEDEN VAR: dizi-detay.html oyuncu ciplerini cizmek icin OYUNCU_KUTUPHANESI'nin
// TAMAMINI (2.4 MB) indiriyordu. Oysa gereken tek sey "ad -> fotograf yolu"
// eslemesiydi. Bu modul o eslemeyi cikarir; `/api/oyuncu-fotolari` ucu (~35 KB
// brotli) dondurur ve sayfa tam veriler.js'i hic indirmez.
//
// ⚠️ ESLEME ANAHTARINDA `sade()` KULLANILMAZ (bkz. hafiza TUZAK 55).
// `sade()` latin-disi adlari (Japonca/Cince/Rusca) BOS dizgeye indirir ve
// hepsi AYNI anahtara duser — o zaman butun Uzakdogu oyunculari tek bir
// fotografa isaret ederdi. Bu yuzden anahtar, istemci tarafindaki
// `adAnahtari()` ile AYNI mantigi kullanir: yalnizca Turkce aksanlar
// sadelesir, diger harfler KORUNUR.

const fs = require('fs');
const path = require('path');

const VERILER = path.join(__dirname, '..', 'veriler.js');
const VERILER_OYUNCU = path.join(__dirname, '..', 'veriler-oyuncu.js');

let onbellek = null;

// Turkce/aksanli harfleri ASCII'ye indir; latin-disi harfleri KORU.
function anahtar(s) {
  return String(s || '')
    .replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[ıİ]/g, 'i')
    .replace(/[öÖ]/g, 'o').replace(/[şŞ]/g, 's').replace(/[üÜ]/g, 'u')
    .replace(/[éèêë]/g, 'e').replace(/[áàâä]/g, 'a').replace(/[íìîï]/g, 'i')
    .replace(/[óòôõ]/g, 'o').replace(/[úùû]/g, 'u').replace(/ñ/g, 'n')
    .toLowerCase().trim();
}

// OYUNCU_KUTUPHANESI blogunu ayristirir: { ad, resim } ciftleri.
// TVLaby'de oyuncular ayri veriler-oyuncu.js dosyasinda (JSON formatinda) tutulur.
function oku() {
  if (onbellek) return onbellek;

  const harita = Object.create(null);
  const kaynakDosya = fs.existsSync(VERILER_OYUNCU) ? VERILER_OYUNCU : VERILER;
  const kaynak = fs.readFileSync(kaynakDosya, 'utf8');
  const bas = kaynak.indexOf('OYUNCU_KUTUPHANESI');
  if (bas < 0) return (onbellek = harita);
  const diziBas = kaynak.indexOf('[', bas);
  let derinlik = 0, i = diziBas, diziSon = -1;
  let metin = false, kacis = false, tirnak = '';
  for (; i < kaynak.length; i++) {
    const c = kaynak[i];
    if (kacis) { kacis = false; continue; }
    if (c === '\\') { kacis = true; continue; }
    if (metin) { if (c === tirnak) metin = false; continue; }
    if (c === '"' || c === "'") { metin = true; tirnak = c; continue; }
    if (c === '[') derinlik++;
    else if (c === ']') { derinlik--; if (!derinlik) { diziSon = i; break; } }
  }
  if (diziSon < 0) return (onbellek = harita);

  const blok = kaynak.slice(diziBas, diziSon + 1);
  try {
    const liste = JSON.parse(blok);
    for (const o of liste) {
      if (!o || !o.ad || !o.resim) continue;
      const k = anahtar(o.ad);
      if (k && harita[k] === undefined) harita[k] = o.resim;
    }
    return (onbellek = harita);
  } catch (_) {}

  // JSON degilse JS nesne sozdizimi yedegi
  const re = /"?ad"?\s*:\s*"((?:[^"\\]|\\.)*)"[\s\S]{0,400}?"?resim"?\s*:\s*"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(blok))) {
    const ad = m[1].replace(/\\(.)/g, '$1');
    const resim = m[2].replace(/\\(.)/g, '$1');
    if (!resim) continue;
    const k = anahtar(ad);
    if (k && harita[k] === undefined) harita[k] = resim;
  }
  return (onbellek = harita);
}

function fotoHaritasi() {
  return oku();
}

module.exports = { fotoHaritasi, anahtar };

// sunucu/filmler.js — MusicLaby album, sarki listesi ve detayli sanatci hikaye verisi
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ALBUM_GZ = path.join(__dirname, 'albumler.json.gz');
const SARKI_GZ = path.join(__dirname, 'sarkilar.json.gz');
const SANATCI_GZ = path.join(__dirname, 'sanatcilar-hikaye.json.gz');

let albumListe = null;
let albumHarita = null;
let sarkiHarita = null;
let sanatciHarita = null;
let sanatciListe = null;

function gunzipJson(dosyaYolu, varsayilan) {
  try {
    if (fs.existsSync(dosyaYolu)) {
      return JSON.parse(zlib.gunzipSync(fs.readFileSync(dosyaYolu)).toString('utf8'));
    }
  } catch (e) {
    console.warn('[filmler] okuma hatasi (' + path.basename(dosyaYolu) + '):', e.message);
  }
  return varsayilan;
}

function hepsi() {
  if (albumListe) return albumListe;
  const ham = gunzipJson(ALBUM_GZ, []);
  albumListe = Array.isArray(ham) ? ham : [];
  albumHarita = new Map();
  for (const a of albumListe) {
    if (a && a.id) albumHarita.set(a.id, a);
  }
  console.log('  musiclaby: ' + albumListe.length + ' album yuklendi');
  return albumListe;
}

function bul(id) {
  if (!albumHarita) hepsi();
  return albumHarita.get(String(id || '').trim()) || null;
}

function sabitBul(id) {
  return bul(id);
}

function varMi(id) {
  return !!bul(id);
}

function sarkilarOku() {
  if (sarkiHarita) return sarkiHarita;
  sarkiHarita = gunzipJson(SARKI_GZ, {});
  return sarkiHarita;
}

function albumSarkilari(id) {
  const h = sarkilarOku();
  return Array.isArray(h[id]) ? h[id] : [];
}

function sanatcilarOku() {
  if (sanatciHarita) return sanatciHarita;
  const arr = gunzipJson(SANATCI_GZ, []);
  sanatciListe = Array.isArray(arr) ? arr : [];
  sanatciHarita = new Map();
  for (const s of sanatciListe) {
    if (s && s.id) sanatciHarita.set(s.id, s);
  }
  console.log('  musiclaby: ' + sanatciListe.length + ' detayli sanatci/grup yuklendi');
  return sanatciHarita;
}

function sanatciBul(id) {
  const h = sanatcilarOku();
  return h.get(String(id || '').trim()) || null;
}

function tumSanatcilar() {
  if (!sanatciListe) sanatcilarOku();
  return sanatciListe || [];
}

function sade(a) {
  if (!a) return null;
  return {
    id: a.id,
    ad: a.ad,
    yil: a.yil,
    imdb: a.imdb,
    afis: a.afis,
    sanatci: a.sanatci,
    sanatciId: a.sanatciId,
    turler: a.turler || [],
  };
}

function ara(sorgu, enCok) {
  const q = String(sorgu || '').toLocaleLowerCase('tr').trim();
  if (!q) return [];
  const kelimeler = q.split(/\s+/).filter(Boolean);
  const sonuc = [];
  for (const a of hepsi()) {
    const ad = String(a.ad || '').toLocaleLowerCase('tr');
    const san = String(a.sanatci || '').toLocaleLowerCase('tr');
    const tur = (a.turler || []).join(' ').toLocaleLowerCase('tr');
    let puan = 0;
    for (const k of kelimeler) {
      if (ad.includes(k)) puan += 40;
      if (san.includes(k)) puan += 35;
      if (tur.includes(k)) puan += 15;
    }
    if (puan > 0) sonuc.push({ film: a, puan: puan + (Number(a.imdb) || 0) });
  }
  sonuc.sort((x, y) => y.puan - x.puan);
  return sonuc.slice(0, enCok || 8);
}

module.exports = {
  hepsi,
  bul,
  sabitBul,
  varMi,
  sade,
  ara,
  albumSarkilari,
  sanatciBul,
  tumSanatcilar,
};

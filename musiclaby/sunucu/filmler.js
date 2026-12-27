function harfNorm(v) {
  return String(v || '')
    .replace(/[İIı]/g, 'i').replace(/[Ğğ]/g, 'g').replace(/[Üü]/g, 'u')
    .replace(/[Şş]/g, 's').replace(/[Öö]/g, 'o').replace(/[Çç]/g, 'c')
    .replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
// sunucu/filmler.js — MusicLaby album, sarki listesi, sanatci/grup hikaye & cok-tip liste cozucu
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
const canliSarkiHarita = new Map();
const canliAlbumHarita = new Map();

function canliSarkiKaydet(albId, sarkilar) {
  if (!albId || !Array.isArray(sarkilar) || !sarkilar.length) return;
  if (canliSarkiHarita.size > 1200) {
    const ilk = canliSarkiHarita.keys().next().value;
    if (ilk !== undefined) canliSarkiHarita.delete(ilk);
  }
  canliSarkiHarita.set(String(albId), sarkilar);
}

function canliAlbumKaydet(album) {
  if (!album || !album.id) return;
  if (canliAlbumHarita.size > 600) {
    const ilk = canliAlbumHarita.keys().next().value;
    if (ilk !== undefined) canliAlbumHarita.delete(ilk);
  }
  canliAlbumHarita.set(String(album.id), album);
}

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

function sarkilarOku() {
  if (sarkiHarita) return sarkiHarita;
  sarkiHarita = gunzipJson(SARKI_GZ, {});
  return sarkiHarita;
}

function albumSarkilari(id) {
  const h = sarkilarOku();
  if (Array.isArray(h[id]) && h[id].length) return h[id];
  const canli = canliSarkiHarita.get(String(id || ''));
  return Array.isArray(canli) ? canli : [];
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

// Coklu tip destekli bul():
//   - "sanatci:<id>"       -> Grup veya Solo Sarkici
//   - "sarki:<albumId>:<n>"-> Tekil Sarki
//   - "<albumId>"          -> Album
function bul(rawId) {
  const id = String(rawId || '').trim();
  if (!id) return null;
  if (!albumHarita) hepsi();

  if (id.startsWith('sanatci:')) {
    const sId = id.slice(8);
    const s = sanatciBul(sId);
    if (s) {
      return {
        id: 'sanatci:' + s.id,
        ad: s.ad,
        yil: s.aktifYillar || '',
        afis: s.foto || '',
        sanatci: s.ulke || '',
        tip: s.tip,
        tipEtiket: s.tip === 'grup' ? 'Grup' : 'Müzisyen',
        url: 'sanatci.html?id=' + encodeURIComponent(s.id),
      };
    }
    if (/^[a-z0-9][a-z0-9-]{1,100}$/.test(sId)) {
      const guzelAd = sId.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join(' ');
      return {
        id: 'sanatci:' + sId,
        ad: guzelAd,
        yil: '',
        afis: '',
        sanatci: 'Müzisyen',
        tip: 'sarkici',
        tipEtiket: 'Müzisyen',
        url: 'sanatci.html?id=' + encodeURIComponent(sId),
      };
    }
    return null;
  }

  if (id.startsWith('sarki:')) {
    const rest = id.slice(6);
    const son = rest.lastIndexOf(':');
    if (son <= 0) return null;
    const albId = rest.slice(0, son);
    const no = parseInt(rest.slice(son + 1), 10);
    if (!Number.isInteger(no) || no < 1 || no > 99) return null;
    const a = albumHarita.get(albId) || canliAlbumHarita.get(albId);
    if (!a) return null;
    const sarkilar = albumSarkilari(albId);
    const tr = sarkilar.find(x => Number(x.n) === no) || sarkilar[no - 1];
    return {
      id: 'sarki:' + a.id + ':' + (tr ? tr.n : no),
      ad: tr ? tr.t : (a.ad + ' · Parça #' + no),
      yil: a.yil || '',
      afis: a.afis || '',
      sanatci: (a.sanatci ? a.sanatci + ' · ' : '') + a.ad,
      sureSn: (tr && tr.d) || 0,
      deezerId: a.deezerId || null,
      tip: 'sarki',
      tipEtiket: 'Şarkı',
      url: 'album-detay.html?id=' + encodeURIComponent(a.id),
    };
  }

  const a = albumHarita.get(id) || canliAlbumHarita.get(id);
  if (!a) return null;
  return Object.assign({}, a, {
    tip: 'album',
    tipEtiket: 'Albüm',
    url: 'album-detay.html?id=' + encodeURIComponent(a.id),
  });
}

function sabitBul(id) {
  return bul(id);
}

function varMi(id) {
  return !!bul(id);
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
    parcaSayisi: a.parcaSayisi || 0,
  };
}

function ara(sorgu, enCok) {
  const q = harfNorm(sorgu).trim();
  if (!q) return [];
  const kelimeler = q.split(/\s+/).filter(Boolean);
  const sonuc = [];
  for (const a of hepsi()) {
    const ad = harfNorm(a.ad);
    const san = harfNorm(a.sanatci);
    const tur = harfNorm((a.turler || []).join(' '));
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

// Listeye ekleme & ana sayfa arama: Sarki + Album + Grup + Sarkici birlesik arama
function genelAra(sorgu, limit) {
  const q = harfNorm(sorgu).trim();
  if (q.length < 2) return { sanatcilar: [], albumler: [], sarkilar: [] };
  const qNoDot = q.replace(/[.\s-]+/g, '');
  const esles = (metin) => {
    const n = harfNorm(metin);
    return n.includes(q) || (qNoDot.length >= 2 && n.replace(/[.\s-]+/g, '').includes(qNoDot));
  };
  const max = Math.min(30, Number(limit) || 12);

  const sanSonuc = [];
  for (const s of tumSanatcilar()) {
    if (esles(s.ad)) {
      const n = harfNorm(s.ad);
      const tam = n === q || n.replace(/[.\s-]+/g, '') === qNoDot ? 1 : 0;
      sanSonuc.push({
        id: 'sanatci:' + s.id,
        rawId: s.id,
        ad: s.ad,
        afis: s.foto || '',
        alt: (s.tip === 'grup' ? 'Grup' : 'Şarkıcı') + (s.ulke ? ' · ' + s.ulke : ''),
        tip: s.tip,
        tipEtiket: s.tip === 'grup' ? 'Grup' : 'Şarkıcı',
        url: 'sanatci.html?id=' + encodeURIComponent(s.id),
        hayran: s.hayran || 0,
        _tam: tam,
      });
    }
  }
  sanSonuc.sort((a, b) => b._tam - a._tam || b.hayran - a.hayran);

  const albSonuc = [];
  const sarkiSonuc = [];
  const sHarita = sarkilarOku();

  for (const a of hepsi()) {
    if (albSonuc.length < max && (esles(a.ad) || esles(a.sanatci))) {
      albSonuc.push({
        id: a.id,
        ad: a.ad,
        afis: a.afis || '',
        alt: a.sanatci + (a.yil ? ' · ' + a.yil : ''),
        tip: 'album',
        tipEtiket: 'Albüm',
        url: 'album-detay.html?id=' + encodeURIComponent(a.id),
      });
    }
    if (sarkiSonuc.length < max) {
      const tracks = sHarita[a.id];
      if (Array.isArray(tracks)) {
        for (const tr of tracks) {
          if (tr && tr.t && esles(tr.t)) {
            sarkiSonuc.push({
              id: 'sarki:' + a.id + ':' + tr.n,
              albumId: a.id,
              deezerId: a.deezerId || null,
              trackNo: tr.n,
              ad: tr.t,
              afis: a.afis || '',
              alt: a.sanatci + ' · ' + a.ad,
              sure: tr.d || 0,
              tip: 'sarki',
              tipEtiket: 'Şarkı',
              url: 'album-detay.html?id=' + encodeURIComponent(a.id),
            });
            if (sarkiSonuc.length >= max) break;
          }
        }
      }
    }
  }

  return {
    sanatcilar: sanSonuc.slice(0, max),
    albumler: albSonuc.slice(0, max),
    sarkilar: sarkiSonuc.slice(0, max),
  };
}

// Gunun Muzikleri: her gun Istanbul saatine gore 4 dunya + 4 Turkce ikonik sarki secer
function gununSarkilari() {
  let gunStr;
  try {
    gunStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    gunStr = new Date().toISOString().slice(0, 10);
  }
  const p = gunStr.split('-').map(Number);
  const gunNo = Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);

  const albs = hepsi();
  const sHarita = sarkilarOku();

  function havuzKur(trMi) {
    const gor = new Set();
    const out = [];
    for (const a of albs) {
      if (!!a.turkce !== trMi) continue;
      if (gor.has(a.sanatciId)) continue;
      const tracks = sHarita[a.id];
      if (!Array.isArray(tracks) || tracks.length < 3) continue;
      gor.add(a.sanatciId);
      // Ikincil / ikonik sarki secimi (ilk 5 parcada gunNo'ya gore deterministik)
      const pick = tracks[(gunNo + out.length) % Math.min(5, tracks.length)];
      if (!pick || !pick.t) continue;
      out.push({
        id: 'sarki:' + a.id + ':' + pick.n,
        albumId: a.id,
        albumAd: a.ad,
        deezerId: a.deezerId || null,
        trackNo: pick.n,
        sarkiAd: pick.t,
        sure: pick.d || 0,
        sanatci: a.sanatci,
        sanatciId: a.sanatciId,
        yil: a.yil || '',
        afis: a.afis || '',
        turkce: !!a.turkce,
      });
      if (out.length >= 64) break;
    }
    return out;
  }

  const dunya = havuzKur(false);
  const turkce = havuzKur(true);
  const sonuc = [];
  for (let i = 0; i < 4; i++) {
    if (dunya.length) sonuc.push(dunya[(gunNo * 4 + i) % dunya.length]);
    if (turkce.length) sonuc.push(turkce[(gunNo * 4 + i) % turkce.length]);
  }
  return { gun: gunStr, sarkilar: sonuc };
}

module.exports = {
  hepsi,
  bul,
  sabitBul,
  varMi,
  sade,
  ara,
  genelAra,
  gununSarkilari,
  albumSarkilari,
  canliSarkiKaydet,
  canliAlbumKaydet,
  sanatciBul,
  tumSanatcilar,
};

'use strict';
// instagram/havuz-olustur.js
// 4 LABY sitesinin gercek veritabanlarindan yuksek puanli, bilindik ve afisli
// 500'er iceriklik hizli Instagram havuzlari olusturur (GitHub Actions'ta
// tek basina ve saniyeler icinde calismasi icin).

const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, 'data');
fs.mkdirSync(OUT_DIR, { recursive: true });

function loadCineOrGameOrTv(filmlerModPath, label, limit) {
  const mod = require(filmlerModPath);
  const all = mod.hepsi();
  const filtered = all
    .filter((x) => {
      if (!x || !x.id || !x.ad || !x.afis) return false;
      if (!/^https?:\/\//i.test(String(x.afis))) return false;
      const imdb = parseFloat(String(x.imdb || '0').replace(',', '.')) || 0;
      const oy = Number(x.imdb_oy) || 0;
      // Populer ve kaliteli icerikler
      return imdb >= 6.8 && (oy >= 15000 || imdb >= 7.8);
    })
    .sort((a, b) => {
      const oyA = Number(a.imdb_oy) || 0;
      const oyB = Number(b.imdb_oy) || 0;
      const imA = parseFloat(String(a.imdb || '0').replace(',', '.')) || 0;
      const imB = parseFloat(String(b.imdb || '0').replace(',', '.')) || 0;
      const skorA = imA * 10 + Math.log10(oyA + 10) * 6;
      const skorB = imB * 10 + Math.log10(oyB + 10) * 6;
      return skorB - skorA;
    });

  // Yeterli degilse esigi gevset
  let pool = filtered;
  if (pool.length < limit) {
    const seen = new Set(pool.map((x) => x.id));
    const extra = all
      .filter((x) => x && x.id && x.ad && x.afis && /^https?:\/\//i.test(String(x.afis)) && !seen.has(x.id))
      .sort((a, b) => {
        const oyDiff = (Number(b.imdb_oy) || 0) - (Number(a.imdb_oy) || 0);
        if (oyDiff !== 0) return oyDiff;
        return (parseFloat(b.imdb) || 0) - (parseFloat(a.imdb) || 0);
      });
    pool = pool.concat(extra);
  }

  const clean = pool.slice(0, limit).map((x) => ({
    id: x.id,
    ad: x.ad,
    yil: x.yil || null,
    puan: x.imdb || null,
    oy: x.imdb_oy || 0,
    yaratici: x.yonetmen_adi || x.gelistirici || x.yayinci || x.studyo || '',
    turler: Array.isArray(x.turler) ? x.turler.slice(0, 3) : [],
    ozet: x.ozet ? String(x.ozet).replace(/\s+/g, ' ').trim().slice(0, 220) : '',
    afis: x.afis,
  }));

  console.log(`${label}: ${all.length} kayittan ${clean.length} havuza alindi.`);
  return clean;
}

function loadMusic(filmlerModPath, limit) {
  const mod = require(filmlerModPath);
  const all = mod.hepsi();
  const seenArtists = new Map();
  const candidates = all.filter((x) => {
    if (!x || !x.id || !x.ad || !x.afis) return false;
    if (!/^https?:\/\//i.test(String(x.afis))) return false;
    if (!x.sanatci) return false;
    return true;
  });

  // Yuksek puanli / bilindik albumleri one al, ayni sanatcidan en fazla 2 album
  candidates.sort((a, b) => {
    const pA = parseFloat(String(a.imdb || '0').replace(',', '.')) || 0;
    const pB = parseFloat(String(b.imdb || '0').replace(',', '.')) || 0;
    const sA = (Array.isArray(a.sarkilar) ? Math.min(a.sarkilar.length, 15) : 0) + pA * 3;
    const sB = (Array.isArray(b.sarkilar) ? Math.min(b.sarkilar.length, 15) : 0) + pB * 3;
    return sB - sA;
  });

  const picked = [];
  for (const x of candidates) {
    const art = String(x.sanatci).toLowerCase();
    const c = seenArtists.get(art) || 0;
    if (c >= 2) continue;
    seenArtists.set(art, c + 1);
    picked.push({
      id: x.id,
      ad: x.ad,
      yil: x.yil || null,
      puan: x.imdb || null,
      yaratici: x.sanatci,
      turler: Array.isArray(x.turler) ? x.turler.slice(0, 3) : [],
      sarkiSayisi: Array.isArray(x.sarkilar) ? x.sarkilar.length : 0,
      ozet: x.ozet ? String(x.ozet).replace(/\s+/g, ' ').trim().slice(0, 220) : '',
      afis: x.afis,
    });
    if (picked.length >= limit) break;
  }

  console.log(`MusicLaby: ${all.length} albumden ${picked.length} havuza alindi.`);
  return picked;
}

const cine = loadCineOrGameOrTv('C:\\Users\\PC\\Desktop\\CİNEMAZE\\sunucu\\filmler.js', 'CineLaby', 500);
const tv = loadCineOrGameOrTv(path.join(__dirname, '..', 'tvlaby', 'sunucu', 'filmler.js'), 'TVLaby', 500);
const game = loadCineOrGameOrTv(path.join(__dirname, '..', 'gamelaby', 'sunucu', 'filmler.js'), 'GameLaby', 500);
const music = loadMusic(path.join(__dirname, '..', 'musiclaby', 'sunucu', 'filmler.js'), 500);

fs.writeFileSync(path.join(OUT_DIR, 'cinelaby-havuz.json'), JSON.stringify(cine, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'tvlaby-havuz.json'), JSON.stringify(tv, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'gamelaby-havuz.json'), JSON.stringify(game, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'musiclaby-havuz.json'), JSON.stringify(music, null, 2), 'utf8');
console.log('Havuzlar hazir:', OUT_DIR);

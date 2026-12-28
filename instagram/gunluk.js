'use strict';
// instagram/gunluk.js
// Her gun 5 LABY Instagram hesabi (laby, cinelaby, gamelaby, tvlaby, musiclaby)
// icin 1080x1350 JPEG gorsel + Turkce aciklama uretir ve --yayinla ile paylasir.
//
// Kullanim:
//   node instagram/gunluk.js            -> Sadece uret (onizleme / Meta Business Suite icin)
//   node instagram/gunluk.js --yayinla  -> Uret + resmi Instagram Graph API ile paylas
//   node instagram/gunluk.js --sadece-yayinla --tarih=2026-12-28 -> Uretilmis paketi paylas

const fs = require('fs');
const path = require('path');
const { gorselDataUriAl, tekliHtmlKur, labyPortalHtmlKur, htmlToJpegToplu } = require('./gorsel-uret');
const { metinUret } = require('./metin-uret');
const { tekHesapYayinla } = require('./yayinla');

const DATA_DIR = path.join(__dirname, 'data');
const CIKTI_KOK = path.join(__dirname, 'cikti');
const GECMIS_YOL = path.join(__dirname, 'gecmis.json');

function trTarih() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

function trTarihEtiket(isoTarih) {
  const [y, m, d] = isoTarih.split('-').map(Number);
  const aylar = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  return `${d} ${aylar[(m || 1) - 1]} ${y}`;
}

function gecmisOku() {
  try {
    if (fs.existsSync(GECMIS_YOL)) {
      return JSON.parse(fs.readFileSync(GECMIS_YOL, 'utf8'));
    }
  } catch (_) {}
  return { cinelaby: [], gamelaby: [], tvlaby: [], musiclaby: [], sonTarih: null };
}

function havuzdanSec(siteKey, gecmisListe) {
  const havuzYol = path.join(DATA_DIR, `${siteKey}-havuz.json`);
  if (!fs.existsSync(havuzYol)) {
    throw new Error(`Havuz bulunamadi: ${havuzYol} (once node instagram/havuz-olustur.js calistirin)`);
  }
  const havuz = JSON.parse(fs.readFileSync(havuzYol, 'utf8'));
  const kullanilan = new Set(gecmisListe || []);
  let adaylar = havuz.filter((x) => !kullanilan.has(x.id));
  if (!adaylar.length) {
    // Tum 500 icerik kullanildiysa basa don
    adaylar = havuz.slice();
    gecmisListe.length = 0;
  }
  // Ilk 60 populer aday arasindan rastgele sec (bilindik ve kaliteli kalsin)
  const pencere = adaylar.slice(0, Math.min(60, adaylar.length));
  const secilen = pencere[Math.floor(Math.random() * pencere.length)];
  return secilen;
}

function eskiCiktilariTemizle(saklaGun) {
  if (!fs.existsSync(CIKTI_KOK)) return;
  const klasorler = fs
    .readdirSync(CIKTI_KOK)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  while (klasorler.length > saklaGun) {
    const sil = klasorler.shift();
    fs.rmSync(path.join(CIKTI_KOK, sil), { recursive: true, force: true });
  }
}

async function uret(tarih) {
  const ciktiDir = path.join(CIKTI_KOK, tarih);
  fs.mkdirSync(ciktiDir, { recursive: true });
  const tarihEtiket = trTarihEtiket(tarih);

  const gecmis = gecmisOku();
  const secimler = {
    cinelaby: havuzdanSec('cinelaby', gecmis.cinelaby),
    gamelaby: havuzdanSec('gamelaby', gecmis.gamelaby),
    tvlaby: havuzdanSec('tvlaby', gecmis.tvlaby),
    musiclaby: havuzdanSec('musiclaby', gecmis.musiclaby),
  };

  console.log(`Tarih: ${tarih} (${tarihEtiket})`);
  console.log(`  CineLaby : ${secimler.cinelaby.ad} (${secimler.cinelaby.yil || ''})`);
  console.log(`  GameLaby : ${secimler.gamelaby.ad} (${secimler.gamelaby.yil || ''})`);
  console.log(`  TVLaby   : ${secimler.tvlaby.ad} (${secimler.tvlaby.yil || ''})`);
  console.log(`  MusicLaby: ${secimler.musiclaby.ad} - ${secimler.musiclaby.yaratici} (${secimler.musiclaby.yil || ''})`);

  // Posterleri paralel indir (base64 data URI)
  const [pCine, pGame, pTv, pMusic] = await Promise.all([
    gorselDataUriAl(secimler.cinelaby.afis),
    gorselDataUriAl(secimler.gamelaby.afis),
    gorselDataUriAl(secimler.tvlaby.afis),
    gorselDataUriAl(secimler.musiclaby.afis),
  ]);
  const posterler = { cinelaby: pCine, gamelaby: pGame, tvlaby: pTv, musiclaby: pMusic };

  // 5 JPEG gorseli tek Chrome oturumunda olustur
  const gorevler = [
    { html: labyPortalHtmlKur(secimler, posterler, tarihEtiket), ciktiYol: path.join(ciktiDir, 'laby.jpg') },
    { html: tekliHtmlKur('cinelaby', secimler.cinelaby, pCine, tarihEtiket), ciktiYol: path.join(ciktiDir, 'cinelaby.jpg') },
    { html: tekliHtmlKur('gamelaby', secimler.gamelaby, pGame, tarihEtiket), ciktiYol: path.join(ciktiDir, 'gamelaby.jpg') },
    { html: tekliHtmlKur('tvlaby', secimler.tvlaby, pTv, tarihEtiket), ciktiYol: path.join(ciktiDir, 'tvlaby.jpg') },
    { html: tekliHtmlKur('musiclaby', secimler.musiclaby, pMusic, tarihEtiket), ciktiYol: path.join(ciktiDir, 'musiclaby.jpg') },
  ];

  await htmlToJpegToplu(gorevler);
  console.log('5 adet 1080x1350 JPEG gorsel uretildi.');

  // 5 aciklama metnini paralel uret
  const [mLaby, mCine, mGame, mTv, mMusic] = await Promise.all([
    metinUret('laby', secimler),
    metinUret('cinelaby', secimler.cinelaby),
    metinUret('gamelaby', secimler.gamelaby),
    metinUret('tvlaby', secimler.tvlaby),
    metinUret('musiclaby', secimler.musiclaby),
  ]);

  const metinler = { laby: mLaby, cinelaby: mCine, gamelaby: mGame, tvlaby: mTv, musiclaby: mMusic };
  for (const [k, txt] of Object.entries(metinler)) {
    fs.writeFileSync(path.join(ciktiDir, `${k}.txt`), txt, 'utf8');
  }

  const ozet = {
    tarih,
    tarihEtiket,
    secimler,
    dosyalar: ['laby', 'cinelaby', 'gamelaby', 'tvlaby', 'musiclaby'].map((k) => ({
      hesap: k,
      gorsel: `${k}.jpg`,
      metin: `${k}.txt`,
    })),
  };
  fs.writeFileSync(path.join(ciktiDir, 'ozet.json'), JSON.stringify(ozet, null, 2), 'utf8');

  // Gecmisi guncelle (tekrar paylasimi onle)
  for (const k of ['cinelaby', 'gamelaby', 'tvlaby', 'musiclaby']) {
    if (!gecmis[k].includes(secimler[k].id)) gecmis[k].push(secimler[k].id);
  }
  gecmis.sonTarih = tarih;
  fs.writeFileSync(GECMIS_YOL, JSON.stringify(gecmis, null, 2), 'utf8');

  eskiCiktilariTemizle(14);
  console.log('Gunluk paket hazir:', ciktiDir);
  return { ciktiDir, metinler };
}

async function yayinlaPaket(tarih) {
  const ciktiDir = path.join(CIKTI_KOK, tarih);
  const sonuclar = [];
  for (const hesap of ['laby', 'cinelaby', 'gamelaby', 'tvlaby', 'musiclaby']) {
    const imgPath = path.join(ciktiDir, `${hesap}.jpg`);
    const txtPath = path.join(ciktiDir, `${hesap}.txt`);
    if (!fs.existsSync(imgPath) || !fs.existsSync(txtPath)) {
      console.warn(`[IG] ${hesap} dosyalari bulunamadi, atlandi.`);
      continue;
    }
    const caption = fs.readFileSync(txtPath, 'utf8');
    try {
      const r = await tekHesapYayinla(hesap, imgPath, tarih, `${hesap}.jpg`, caption);
      sonuclar.push(r);
    } catch (e) {
      console.error(`[IG] ${hesap} HATA:`, e && e.message);
      sonuclar.push({ hesap, durum: 'hata', hata: e && e.message });
    }
  }
  console.log('Yayin ozeti:', JSON.stringify(sonuclar));
}

(async () => {
  const args = process.argv.slice(2);
  const tarihArg = args.find((a) => a.startsWith('--tarih='));
  const tarih = tarihArg ? tarihArg.split('=')[1] : trTarih();
  const sadeceYayinla = args.includes('--sadece-yayinla');
  const yayinla = args.includes('--yayinla') || sadeceYayinla;

  if (!sadeceYayinla) {
    await uret(tarih);
  }
  if (yayinla) {
    await yayinlaPaket(tarih);
  }
})().catch((e) => {
  console.error('HATA:', e);
  process.exit(1);
});

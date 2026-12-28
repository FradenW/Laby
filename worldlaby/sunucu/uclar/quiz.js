'use strict';
// worldlaby/sunucu/uclar/quiz.js
// 6 Kategorili Cografya & HD Fotografli Gezi Quizi:
//   karisik | bayrak | baskent | ulke-kita | turkiye | unlu-yerler
const crypto = require('crypto');
const { sorgu } = require('../veritabani');
const dunya = require('../dunya');

const PUAN_DOGRU = 15;
const SERI_BONUS = 5;

function levelHesapla(xp) {
  const n = Math.max(0, Number(xp) || 0);
  return Math.floor(Math.sqrt(n / 25)) + 1;
}

function unvanHesapla(xp, cinsiyet) {
  const lvl = levelHesapla(xp);
  const c = cinsiyet === 'kadin' ? 'k' : (cinsiyet === 'erkek' ? 'e' : 'n');
  if (lvl >= 25) return c === 'k' ? 'Efsane Seyyah Kraliçe' : 'Efsane Evliya Çelebi';
  if (lvl >= 18) return 'Dünya Atlası Ustası';
  if (lvl >= 12) return 'Kıtalararası Kaşif';
  if (lvl >= 8)  return 'Usta Gezgin';
  if (lvl >= 5)  return 'Pusula Yolcusu';
  if (lvl >= 3)  return 'Şehir Kaşifi';
  return 'Yeni Gezgin';
}

function bugunTr() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

function karistir(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const KITA_AD = {
  avrupa: 'Avrupa',
  asya: 'Asya',
  afrika: 'Afrika',
  'kuzey-amerika': 'Kuzey Amerika',
  'guney-amerika': 'Güney Amerika',
  okyanusya: 'Okyanusya',
  antarktika: 'Antarktika',
};

// Aktif oturum cevap anahtarlari (TTL 30 dk)
const soruAnahtari = new Map();
setInterval(() => {
  const simdi = Date.now();
  for (const [k, v] of soruAnahtari) {
    if (simdi - v.t > 30 * 60 * 1000) soruAnahtari.delete(k);
  }
}, 5 * 60 * 1000).unref();

function soruUret(kategori = 'karisik', adet = 8) {
  const ulkeler = dunya.ulkeler().filter((u) => (u.nufus || 0) > 1000000 && u.baskent && u.bayrak);
  const trIller = dunya.sehirler().filter((s) => s.turkiyeIli);
  const trIlceler = dunya.ilceler().filter((d) => d.populer);
  const yerler = dunya.yerler().filter((y) => y.foto);
  const sehirler = dunya.sehirler().filter((s) => !s.turkiyeIli && s.foto);

  const sorular = [];
  const kullanilan = new Set();

  function ekle(tip, metin, gorsel, dogru, yanlisAdaylar, aciklama, bayrakMi = false) {
    const uniq = Array.from(new Set(yanlisAdaylar.filter((x) => x && x !== dogru)));
    if (uniq.length < 3) return false;
    const siklar = karistir([dogru].concat(karistir(uniq).slice(0, 3)));
    const id = 'wq_' + crypto.randomBytes(8).toString('hex');
    soruAnahtari.set(id, { dogru, aciklama, t: Date.now() });
    sorular.push({
      id,
      tip,
      soru: metin,
      gorsel: gorsel || null,
      bayrakMi,
      siklar,
    });
    return true;
  }

  const modlar =
    kategori === 'karisik'
      ? ['bayrak', 'baskent', 'unlu-yerler', 'turkiye', 'ulke-kita', 'sehir-ulke']
      : [kategori];

  let guvenlik = 0;
  while (sorular.length < adet && guvenlik < 200) {
    guvenlik++;
    const m = modlar[sorular.length % modlar.length];

    if (m === 'bayrak') {
      const u = ulkeler[Math.floor(Math.random() * ulkeler.length)];
      if (!u || kullanilan.has('b:' + u.kod)) continue;
      kullanilan.add('b:' + u.kod);
      const ayniKita = ulkeler.filter((x) => x.kita === u.kita && x.ad !== u.ad).map((x) => x.ad);
      const diger = ulkeler.filter((x) => x.ad !== u.ad).map((x) => x.ad);
      ekle(
        'Bayrak',
        'Bu bayrak hangi ülkeye aittir?',
        u.bayrak,
        u.ad,
        ayniKita.length >= 3 ? ayniKita : diger,
        `Bu bayrak ${u.ad} ülkesine aittir (Başkent: ${u.baskent}).`,
        true
      );
    } else if (m === 'baskent') {
      const u = ulkeler[Math.floor(Math.random() * ulkeler.length)];
      if (!u || !u.baskent || kullanilan.has('c:' + u.kod)) continue;
      kullanilan.add('c:' + u.kod);
      const ayniKita = ulkeler.filter((x) => x.kita === u.kita && x.baskent && x.baskent !== u.baskent).map((x) => x.baskent);
      ekle(
        'Başkent',
        `${u.ad} ülkesinin başkenti neresidir?`,
        u.foto || u.bayrak,
        u.baskent,
        ayniKita.length >= 3 ? ayniKita : ulkeler.map((x) => x.baskent),
        `${u.ad} ülkesinin başkenti ${u.baskent} şehridir.`
      );
    } else if (m === 'ulke-kita') {
      const u = ulkeler[Math.floor(Math.random() * ulkeler.length)];
      const kAd = u && KITA_AD[u.kita];
      if (!u || !kAd || kullanilan.has('k:' + u.kod)) continue;
      kullanilan.add('k:' + u.kod);
      ekle(
        'Kıta',
        `${u.ad} hangi kıtada yer alır?`,
        u.foto || u.bayrak,
        kAd,
        Object.values(KITA_AD).filter((x) => x !== kAd && x !== 'Antarktika'),
        `${u.ad}, ${kAd} kıtasında bulunur.`
      );
    } else if (m === 'turkiye') {
      const alt = Math.random();
      if (alt < 0.55) {
        const d = trIlceler[Math.floor(Math.random() * trIlceler.length)];
        if (!d || kullanilan.has('ti:' + d.id)) continue;
        kullanilan.add('ti:' + d.id);
        ekle(
          'Türkiye İlçeleri',
          `${d.ad} ilçesi Türkiye'nin hangi iline bağlıdır?`,
          d.foto,
          d.ilAd,
          trIller.filter((x) => x.ad !== d.ilAd).map((x) => x.ad),
          `${d.ad}, ${d.ilAd} (Plaka ${String(d.plaka).padStart(2, '0')}) iline bağlıdır.`
        );
      } else {
        const il = trIller[Math.floor(Math.random() * trIller.length)];
        if (!il || !il.plaka || kullanilan.has('tp:' + il.id)) continue;
        kullanilan.add('tp:' + il.id);
        const plakaStr = String(il.plaka).padStart(2, '0');
        ekle(
          'Türkiye Plaka',
          `${plakaStr} plaka kodu Türkiye'nin hangi iline aittir?`,
          il.foto,
          il.ad,
          trIller.filter((x) => x.ad !== il.ad).map((x) => x.ad),
          `${plakaStr} plaka kodu ${il.ad} iline (${il.bolge} Bölgesi) aittir.`
        );
      }
    } else if (m === 'sehir-ulke') {
      const s = sehirler[Math.floor(Math.random() * sehirler.length)];
      if (!s || !s.ulkeAd || kullanilan.has('su:' + s.id)) continue;
      kullanilan.add('su:' + s.id);
      const ayniKita = ulkeler.filter((x) => x.kita === s.kita && x.ad !== s.ulkeAd).map((x) => x.ad);
      ekle(
        'Dünya Şehirleri',
        `${s.ad} şehri hangi ülkededir?`,
        s.foto,
        s.ulkeAd,
        ayniKita.length >= 3 ? ayniKita : ulkeler.map((x) => x.ad),
        `${s.ad}, ${s.ulkeAd} ülkesinin ünlü şehirlerinden biridir.`
      );
    } else {
      // unlu-yerler (HD fotografli!)
      const y = yerler[Math.floor(Math.random() * yerler.length)];
      if (!y || kullanilan.has('y:' + y.id)) continue;
      kullanilan.add('y:' + y.id);
      if (Math.random() < 0.5) {
        ekle(
          'Ünlü Yerler',
          `Fotoğraftaki ünlü yer (${y.ad}) hangi ülkede bulunur?`,
          y.foto,
          y.ulkeAd,
          ulkeler.filter((x) => x.ad !== y.ulkeAd).map((x) => x.ad),
          `${y.ad}, ${y.sehirAd ? y.sehirAd + ', ' : ''}${y.ulkeAd} konumundadır.`
        );
      } else {
        ekle(
          'Ünlü Yerler',
          'Fotoğraftaki bu dünyaca ünlü yer hangisidir?',
          y.foto,
          y.ad,
          yerler.filter((x) => x.ad !== y.ad).map((x) => x.ad),
          `Bu yer ${y.sehirAd ? y.sehirAd + ', ' : ''}${y.ulkeAd} bölgesindeki ${y.ad}.`
        );
      }
    }
  }

  return sorular;
}

async function bugunSorular(req, res) {
  const kat = String((req.query && req.query.kategori) || 'karisik');
  const adet = Math.min(15, Math.max(5, parseInt((req.query && req.query.adet) || '8', 10) || 8));
  const sorular = soruUret(kat, adet);
  let kullanici = null;
  if (req.kullanici && req.kullanici.alt) {
    const r = await sorgu('SELECT xp, quiz_seri, cinsiyet FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
    const row = r.rows[0];
    if (row) {
      kullanici = {
        xp: row.xp || 0,
        level: levelHesapla(row.xp || 0),
        seri: row.quiz_seri || 0,
        unvan: unvanHesapla(row.xp || 0, row.cinsiyet),
      };
    }
  }
  res.json({ kategori: kat, sorular, kullanici });
}

async function cevapla(req, res) {
  const { soru_id, cevap } = req.body || {};
  const kayit = soruAnahtari.get(String(soru_id || ''));
  if (!kayit) return res.status(400).json({ hata: 'soru_suresi_doldu' });
  soruAnahtari.delete(String(soru_id));

  const dogruMu = String(cevap || '').trim() === kayit.dogru;
  let kazanilanXp = 0;
  let toplamXp = null;
  let level = null;
  let seri = null;

  if (req.kullanici && req.kullanici.alt) {
    const kulId = req.kullanici.alt;
    const bugun = bugunTr();
    const r = await sorgu('SELECT kadi_normal, xp, quiz_seri, son_quiz_gun FROM kullanicilar WHERE id = $1', [kulId]);
    const row = r.rows[0];
    if (row) {
      let yeniSeri = row.quiz_seri || 0;
      if (row.son_quiz_gun !== bugun) {
        yeniSeri = yeniSeri + 1;
      }
      kazanilanXp = dogruMu ? PUAN_DOGRU + (yeniSeri >= 3 ? SERI_BONUS : 0) : 2;
      const yeniXp = (row.xp || 0) + kazanilanXp;
      await sorgu(
        'UPDATE kullanicilar SET xp = $1, quiz_seri = $2, son_quiz_gun = $3 WHERE id = $4',
        [yeniXp, yeniSeri, bugun, kulId]
      );
      toplamXp = yeniXp;
      level = levelHesapla(yeniXp);
      seri = yeniSeri;

      // Ortak Laby XP senkronu
      try {
        const labyOrtak = require('./laby-ortak');
        if (typeof labyOrtak.siteXpSenkronla === 'function') {
          await labyOrtak.siteXpSenkronla(row.kadi_normal, 'worldlaby', yeniXp, level, yeniSeri);
        }
      } catch (_) {}
    }
  }

  res.json({
    dogru: dogruMu,
    dogruCevap: kayit.dogru,
    aciklama: kayit.aciklama,
    kazanilanXp,
    xp: toplamXp,
    level,
    seri,
  });
}

async function liderlik(req, res) {
  const r = await sorgu(
    "SELECT kadi, xp, quiz_seri, COALESCE(cinsiyet,'notr') AS cinsiyet, avatar FROM kullanicilar WHERE xp > 0 ORDER BY xp DESC LIMIT 25"
  );
  res.json({
    liste: (r.rows || []).map((x, idx) => ({
      sira: idx + 1,
      kadi: x.kadi,
      xp: x.xp || 0,
      level: levelHesapla(x.xp || 0),
      seri: x.quiz_seri || 0,
      unvan: unvanHesapla(x.xp || 0, x.cinsiyet),
      avatar: x.avatar || null,
    })),
  });
}

function siteAnahtari() {
  return 'worldlaby';
}

function seviyeHesapla(xp, site, cinsiyet) {
  const n = Math.max(0, Number(xp) || 0);
  const level = levelHesapla(n);
  const simdikiEsik = Math.pow(level - 1, 2) * 25;
  const sonrakiEsik = Math.pow(level, 2) * 25;
  return {
    level,
    xp: n,
    unvan: unvanHesapla(n, cinsiyet),
    kalan: Math.max(0, sonrakiEsik - n),
    ilerleme: sonrakiEsik > simdikiEsik ? Math.min(100, Math.round(((n - simdikiEsik) / (sonrakiEsik - simdikiEsik)) * 100)) : 100,
  };
}

module.exports = {
  levelHesapla,
  unvanHesapla,
  seviyeHesapla,
  siteAnahtari,
  bugunSorular,
  cevapla,
  liderlik,
};

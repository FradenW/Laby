'use strict';
// worldlaby/sunucu/uclar/quiz.js
// CineLaby / LABY Agi ile birebir 5 soruluk Gunluk Cografya Quizi + XP + Seviye Atlama + Seri + Liderlik
const { sorgu } = require('../veritabani');
const dunya = require('../dunya');

const SORU_ADET = 5;
const XP_DOGRU = 20;
const XP_YANLIS = 5;
const XP_TAMAMLAMA = 25;
const XP_KUSURSUZ = 40;
const XP_SERI = 10;

function seviyeBilgi(xp, cinsiyet) {
  const toplam = Math.max(0, Number(xp) || 0);
  // Her seviye: 1->2: 100 XP, 2->3: 150 XP, 3->4: 200 XP... (CineLaby/LABY ile ayni)
  let level = 1;
  let harcanan = 0;
  let gereken = 100;
  while (toplam >= harcanan + gereken && level < 100) {
    harcanan += gereken;
    level++;
    gereken = 100 + (level - 1) * 50;
  }
  const seviyeIciXp = toplam - harcanan;
  const yuzde = Math.min(100, Math.round((seviyeIciXp / gereken) * 100));
  const c = cinsiyet === 'kadin' ? 'k' : (cinsiyet === 'erkek' ? 'e' : 'n');
  let levelAd = 'Yeni Gezgin';
  if (level >= 25) levelAd = c === 'k' ? 'Dünya Kraliçesi' : 'Efsane Evliya Çelebi';
  else if (level >= 18) levelAd = 'Dünya Atlası Ustası';
  else if (level >= 12) levelAd = 'Kıtalararası Kaşif';
  else if (level >= 8) levelAd = 'Usta Gezgin';
  else if (level >= 5) levelAd = 'Pusula Yolcusu';
  else if (level >= 3) levelAd = 'Şehir Kaşifi';

  return {
    xp: toplam,
    level,
    levelAd,
    unvan: levelAd,
    seviyeIciXp,
    sonrakiSeviyeXp: gereken,
    kalan: Math.max(0, gereken - seviyeIciXp),
    yuzde,
    ilerleme: yuzde,
  };
}

function bugunTr() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

function dunTr() {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(d);
  } catch (_) {
    return d.toISOString().slice(0, 10);
  }
}

function kalanSaniyeTr() {
  const simdi = new Date();
  // TR = UTC+3
  const trMs = simdi.getTime() + 3 * 3600 * 1000;
  const gunIci = trMs % 86400000;
  return Math.max(60, Math.floor((86400000 - gunIci) / 1000));
}

function tohumluRnd(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return function () {
    h = (h + 0x6D2B79F5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function karistir(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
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

function capTr(s) {
  const t = String(s || '').trim();
  return t ? t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1) : '';
}

// Gunluk deterministik 5 soru uretici (her gun tamamen yeni 5 soru: Bayrak, Baskent, Unlu Yer, Sehir, Turkiye/Kita)
const gunOnbellek = new Map();

function gunluk5SoruUret(gun) {
  if (gunOnbellek.has(gun)) return gunOnbellek.get(gun);

  const rnd = tohumluRnd('worldlaby-daily-quiz-v2-' + gun);
  const ulkeler = dunya.ulkeler().filter((u) => (u.nufus || 0) > 1500000 && u.baskent && u.bayrak);
  const trIller = dunya.sehirler().filter((s) => s.turkiyeIli && s.plaka);
  const yerler = dunya.yerler().filter((y) => y.foto && y.ulkeAd && y.ad.length <= 42);
  const dunyaSehirler = dunya.sehirler().filter((s) => !s.turkiyeIli && s.foto && (s.nufus || 0) >= 350000 && s.ulkeAd);

  const kullanilan = new Set();
  const sorular = [];

  function ekle(tip, metin, gorsel, dogru, yanlisAdaylar, aciklama, bayrakMi = false) {
    const dogruTemiz = capTr(dogru);
    const uniq = Array.from(new Set(yanlisAdaylar.map(capTr).filter((x) => x && x !== dogruTemiz)));
    if (uniq.length < 3) return false;
    const siklar = karistir([dogruTemiz].concat(karistir(uniq, rnd).slice(0, 3)), rnd);
    const dogruIndex = siklar.indexOf(dogruTemiz);
    sorular.push({
      index: sorular.length,
      tip,
      soru: metin,
      gorsel: gorsel || null,
      bayrakMi,
      siklar,
      dogruIndex,
      dogruCevap: dogruTemiz,
      aciklama,
    });
    return true;
  }

  // 5 sabit kaliteli soru tipi: 1) Bayrak 2) Baskent 3) Unlu Yer 4) Dunya Sehri 5) Turkiye Plaka/Kita
  const modlar = ['bayrak', 'baskent', 'unlu-yer', 'sehir-ulke', 'turkiye-kita'];
  for (const m of modlar) {
    let deneme = 0;
    while (deneme++ < 80) {
      if (m === 'bayrak') {
        const u = ulkeler[Math.floor(rnd() * ulkeler.length)];
        if (!u || kullanilan.has(u.kod)) continue;
        kullanilan.add(u.kod);
        const ayni = ulkeler.filter((x) => x.kita === u.kita && x.kod !== u.kod).map((x) => x.ad);
        if (ekle(
          '🚩 Bayrak',
          'Bu bayrak hangi ülkeye aittir?',
          u.bayrak,
          u.ad,
          ayni.length >= 3 ? ayni : ulkeler.map((x) => x.ad),
          `Bu bayrak ${capTr(u.ad)} ülkesine aittir (Başkent: ${u.baskent}).`,
          true
        )) break;
      } else if (m === 'baskent') {
        const u = ulkeler[Math.floor(rnd() * ulkeler.length)];
        if (!u || kullanilan.has(u.kod)) continue;
        kullanilan.add(u.kod);
        const ayni = ulkeler.filter((x) => x.kita === u.kita && x.baskent !== u.baskent).map((x) => x.baskent);
        if (ekle(
          '🏛️ Başkent',
          `${capTr(u.ad)} ülkesinin başkenti neresidir?`,
          u.foto || u.bayrak,
          u.baskent,
          ayni.length >= 3 ? ayni : ulkeler.map((x) => x.baskent),
          `${capTr(u.ad)} ülkesinin başkenti ${u.baskent} şehridir.`
        )) break;
      } else if (m === 'unlu-yer') {
        const y = yerler[Math.floor(rnd() * yerler.length)];
        if (!y || kullanilan.has(y.id)) continue;
        kullanilan.add(y.id);
        const ayni = ulkeler.filter((x) => x.kita === y.kita && x.ad !== y.ulkeAd).map((x) => x.ad);
        if (ekle(
          '📸 Ünlü Yer',
          `Fotoğraftaki "${y.ad}" hangi ülkede bulunur?`,
          y.foto,
          y.ulkeAd,
          ayni.length >= 3 ? ayni : ulkeler.map((x) => x.ad),
          `${y.ad}, ${y.sehirAd ? capTr(y.sehirAd) + ', ' : ''}${capTr(y.ulkeAd)} sınırlarındadır.`
        )) break;
      } else if (m === 'sehir-ulke') {
        const s = dunyaSehirler[Math.floor(rnd() * dunyaSehirler.length)];
        if (!s || kullanilan.has(s.ulkeKod)) continue;
        kullanilan.add(s.ulkeKod);
        const ayni = ulkeler.filter((x) => x.kita === s.kita && x.kod !== s.ulkeKod).map((x) => x.ad);
        if (ekle(
          '🏙️ Dünya Şehri',
          `${capTr(s.ad)} şehri hangi ülkededir?`,
          s.foto,
          s.ulkeAd,
          ayni.length >= 3 ? ayni : ulkeler.map((x) => x.ad),
          `${capTr(s.ad)}, ${capTr(s.ulkeAd)} ülkesinin önemli şehirlerinden biridir.`
        )) break;
      } else {
        if (rnd() < 0.55) {
          const il = trIller[Math.floor(rnd() * trIller.length)];
          if (!il) continue;
          const pl = String(il.plaka).padStart(2, '0');
          if (ekle(
            '🇹🇷 Türkiye Plaka',
            `${pl} plaka kodu Türkiye'nin hangi iline aittir?`,
            il.foto,
            il.ad,
            trIller.filter((x) => x.id !== il.id).map((x) => x.ad),
            `${pl} plaka kodu ${il.ad} (${il.bolge} Bölgesi) iline aittir.`
          )) break;
        } else {
          const u = ulkeler[Math.floor(rnd() * ulkeler.length)];
          const kAd = u && KITA_AD[u.kita];
          if (!u || !kAd || kullanilan.has(u.kod)) continue;
          kullanilan.add(u.kod);
          if (ekle(
            '🌐 Kıta',
            `${capTr(u.ad)} hangi kıtada yer alır?`,
            u.foto || u.bayrak,
            kAd,
            Object.values(KITA_AD).filter((x) => x !== kAd && x !== 'Antarktika'),
            `${capTr(u.ad)}, ${kAd} kıtasında yer alır.`
          )) break;
        }
      }
    }
  }

  if (gunOnbellek.size > 5) gunOnbellek.clear();
  gunOnbellek.set(gun, sorular);
  return sorular;
}

async function bugunSorular(req, res) {
  const gun = bugunTr();
  const hamSorular = gunluk5SoruUret(gun);

  let kulCevapMap = new Map();
  let kullaniciDurum = null;
  let bugunXp = 0;

  if (req.kullanici && req.kullanici.alt) {
    const kulId = req.kullanici.alt;
    const [kRes, cRes] = await Promise.all([
      sorgu("SELECT xp, quiz_seri, quiz_son_gun, COALESCE(cinsiyet,'notr') AS cinsiyet FROM kullanicilar WHERE id = $1", [kulId]),
      sorgu('SELECT soru_index, secilen, dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2', [kulId, gun]),
    ]);
    const kRow = kRes.rows[0];
    if (kRow) {
      const sb = seviyeBilgi(kRow.xp || 0, kRow.cinsiyet);
      kullaniciDurum = Object.assign({}, sb, { seri: kRow.quiz_seri || 0 });
    }
    for (const r of (cRes.rows || [])) {
      kulCevapMap.set(r.soru_index, r);
      bugunXp += Number(r.xp_kazanilan) || 0;
    }
  }

  let cevaplananSayi = 0;
  let bugunDogru = 0;
  const sorular = hamSorular.map((q) => {
    const cv = kulCevapMap.get(q.index);
    if (cv) {
      cevaplananSayi++;
      if (cv.dogru) bugunDogru++;
      return {
        index: q.index,
        tip: q.tip,
        soru: q.soru,
        gorsel: q.gorsel,
        bayrakMi: q.bayrakMi,
        siklar: q.siklar,
        cevaplandi: true,
        secilen: cv.secilen,
        dogruMu: !!cv.dogru,
        dogruIndex: q.dogruIndex,
        aciklama: q.aciklama,
        xpKazanilan: cv.xp_kazanilan || 0,
      };
    }
    return {
      index: q.index,
      tip: q.tip,
      soru: q.soru,
      gorsel: q.gorsel,
      bayrakMi: q.bayrakMi,
      siklar: q.siklar,
      cevaplandi: false,
    };
  });

  res.json({
    site: 'worldlaby',
    gun,
    soruSayisi: sorular.length,
    cevaplananSayi,
    bugunDogru,
    bugunXp,
    tamamlandi: cevaplananSayi >= sorular.length && sorular.length > 0,
    kalanSaniye: kalanSaniyeTr(),
    sorular,
    kullaniciDurum,
  });
}

async function cevapla(req, res) {
  const gun = bugunTr();
  const sorular = gunluk5SoruUret(gun);
  const b = req.body || {};
  const soruIndex = parseInt(b.soruIndex != null ? b.soruIndex : b.soru_index, 10);
  const secilen = parseInt(b.secilen, 10);

  if (!Number.isInteger(soruIndex) || soruIndex < 0 || soruIndex >= sorular.length) {
    return res.status(400).json({ hata: 'gecersiz_soru' });
  }
  if (!Number.isInteger(secilen) || secilen < 0 || secilen > 3) {
    return res.status(400).json({ hata: 'gecersiz_secenek' });
  }

  const q = sorular[soruIndex];
  const dogruMu = secilen === q.dogruIndex;
  let xpKazanilan = dogruMu ? XP_DOGRU : XP_YANLIS;
  const bonuslar = { tamamlama: 0, kusursuz: 0, seri: 0 };
  let seviyeAtladi = false;
  let kullaniciDurum = null;

  if (req.kullanici && req.kullanici.alt) {
    const kulId = req.kullanici.alt;
    const eski = await sorgu(
      'SELECT secilen, dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2 AND soru_index = $3',
      [kulId, gun, soruIndex]
    );
    if (eski.rows.length > 0) {
      const kRes = await sorgu("SELECT xp, quiz_seri, COALESCE(cinsiyet,'notr') AS cinsiyet FROM kullanicilar WHERE id = $1", [kulId]);
      const kr = kRes.rows[0] || {};
      kullaniciDurum = Object.assign(seviyeBilgi(kr.xp || 0, kr.cinsiyet), { seri: kr.quiz_seri || 0 });
      return res.json({
        dogruMu: !!eski.rows[0].dogru,
        dogruIndex: q.dogruIndex,
        aciklama: q.aciklama,
        xpKazanilan: eski.rows[0].xp_kazanilan || 0,
        bonuslar,
        seviyeAtladi: false,
        kullaniciDurum,
        zatenCevaplandi: true,
      });
    }

    await sorgu(
      'INSERT INTO quiz_cevaplar (kullanici_id, gun, soru_index, secilen, dogru, xp_kazanilan) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',
      [kulId, gun, soruIndex, secilen, dogruMu, xpKazanilan]
    );

    const [kRes, tumRes] = await Promise.all([
      sorgu("SELECT kadi_normal, xp, quiz_seri, quiz_son_gun, COALESCE(cinsiyet,'notr') AS cinsiyet FROM kullanicilar WHERE id = $1", [kulId]),
      sorgu('SELECT dogru FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2', [kulId, gun]),
    ]);
    const kr = kRes.rows[0];
    if (kr) {
      const eskiSeviye = seviyeBilgi(kr.xp || 0, kr.cinsiyet).level;
      const cevaplanan = tumRes.rows.length;
      const dogruTop = tumRes.rows.filter((x) => x.dogru).length;

      let yeniSeri = kr.quiz_seri || 0;
      let sonGun = kr.quiz_son_gun;
      let ekBonus = 0;

      if (cevaplanan >= sorular.length && sonGun !== gun) {
        yeniSeri = (sonGun === dunTr()) ? (yeniSeri + 1) : 1;
        sonGun = gun;
        bonuslar.tamamlama = XP_TAMAMLAMA;
        ekBonus += XP_TAMAMLAMA;
        if (dogruTop >= sorular.length) {
          bonuslar.kusursuz = XP_KUSURSUZ;
          ekBonus += XP_KUSURSUZ;
        }
        if (yeniSeri >= 2) {
          bonuslar.seri = XP_SERI;
          ekBonus += XP_SERI;
        }
      }

      const yeniXp = (kr.xp || 0) + xpKazanilan + ekBonus;
      await sorgu(
        'UPDATE kullanicilar SET xp = $1, quiz_seri = $2, quiz_son_gun = $3 WHERE id = $4',
        [yeniXp, yeniSeri, sonGun, kulId]
      );
      const yeniBilgi = seviyeBilgi(yeniXp, kr.cinsiyet);
      seviyeAtladi = yeniBilgi.level > eskiSeviye;
      kullaniciDurum = Object.assign({}, yeniBilgi, { seri: yeniSeri });

      // Ortak LABY portal XP senkronu
      try {
        const labyOrtak = require('./laby-ortak');
        if (typeof labyOrtak.siteXpSenkronla === 'function') {
          await labyOrtak.siteXpSenkronla(kr.kadi_normal, 'worldlaby', yeniXp, yeniBilgi.level, yeniSeri);
        }
      } catch (_) {}
    }
  }

  res.json({
    dogruMu,
    dogru: dogruMu,
    dogruIndex: q.dogruIndex,
    dogruCevap: q.dogruCevap,
    aciklama: q.aciklama,
    xpKazanilan,
    bonuslar,
    seviyeAtladi,
    kullaniciDurum,
  });
}

async function liderlik(req, res) {
  const r = await sorgu(
    "SELECT kadi, xp, quiz_seri, COALESCE(cinsiyet,'notr') AS cinsiyet, avatar FROM kullanicilar WHERE xp > 0 ORDER BY xp DESC LIMIT 25"
  );
  const liste = (r.rows || []).map((x, idx) => {
    const sb = seviyeBilgi(x.xp || 0, x.cinsiyet);
    return {
      sira: idx + 1,
      kadi: x.kadi,
      xp: sb.xp,
      level: sb.level,
      levelAd: sb.levelAd,
      unvan: sb.levelAd,
      seri: x.quiz_seri || 0,
      avatar: x.avatar || null,
    };
  });
  res.json({ liderler: liste, liste });
}

function siteAnahtari() { return 'worldlaby'; }
function levelHesapla(xp) { return seviyeBilgi(xp).level; }
function unvanHesapla(xp, cinsiyet) { return seviyeBilgi(xp, cinsiyet).levelAd; }
function seviyeHesapla(xp, site, cinsiyet) { return seviyeBilgi(xp, cinsiyet); }

module.exports = {
  siteAnahtari,
  levelHesapla,
  unvanHesapla,
  seviyeHesapla,
  bugunSorular,
  cevapla,
  liderlik,
};

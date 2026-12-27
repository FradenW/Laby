// sunucu/uclar/quiz.js — Gunluk 5 Soruluk Populer Icerik Quizi + XP & Seviye Sistemi
//
// Uclar:
//   GET  /api/quiz/bugun     (istegeBagliKimlik) -> bugunun 5 sorusu + kullanicinin ilerlemesi
//   POST /api/quiz/cevap     (istegeBagliKimlik) -> cevabi dogrula, XP/seviye/seri guncelle
//   GET  /api/quiz/liderlik  (acik)              -> en yuksek seviyeli ilk 10 uye
//
// GUVENLIK:
//   - Dogru sik (`dogru`) yanitlanmamis sorular icin istemciye ASLA gonderilmez.
//   - Ayni soru ayni gun iki kez XP vermez (PRIMARY KEY (kullanici_id, gun, soru_index)).
//   - Gun secimi Turkiye saatine (Europe/Istanbul) gore deterministiktir; her gece 00:00'da yenilenir.

const fs = require('fs');
const path = require('path');
const veritabani = require('../veritabani');

const HAVUZ_YOLU = path.join(__dirname, '..', 'quiz-havuzu.json');

const SORU_SAYISI = 5;
const XP_DOGRU = 20;
const XP_TAMAMLAMA = 10;
const XP_KUSURSUZ = 25;
const XP_SERI_ADIM = 5;

const UNVANLAR = {
  cinelaby: [
    [20, 'Sinema Efsanesi'],
    [16, 'Sinema Bilgesi'],
    [12, 'Altın Makara'],
    [8,  'Yönetmen Gözü'],
    [5,  'Film Gurmesi'],
    [3,  'Koltuk Yolcusu'],
    [1,  'Sinefil Adayı'],
  ],
  tvlaby: [
    [20, 'Müzik Efsanesi'],
    [16, 'Ekran Bilgesi'],
    [12, 'Prime Time Efsanesi'],
    [8,  'Albüm Gurmesi'],
    [5,  'Maraton Ustası'],
    [3,  'Sezon Avcısı'],
    [1,  'Pilot İzleyici'],
  ],
  gamelaby: [
    [20, 'Oyun Efsanesi'],
    [16, 'Oyun Bilgesi'],
    [12, 'Platin Kupa'],
    [8,  'Oyun Gurmesi'],
    [5,  'Boss Avcısı'],
    [3,  'Görev Avcısı'],
    [1,  'Çaylak Oyuncu'],
  ],
  musiclaby: [
    [20, 'Müzik Efsanesi'],
    [16, 'Ses Bilgesi'],
    [12, 'Altın Plak'],
    [8,  'Albüm Gurmesi'],
    [5,  'Ritim Ustası'],
    [3,  'Plak Avcısı'],
    [1,  'Melodi Yolcusu'],
  ],
};

let havuzOnbellek = null;

function havuzOku() {
  if (havuzOnbellek) return havuzOnbellek;
  try {
    const ham = JSON.parse(fs.readFileSync(HAVUZ_YOLU, 'utf8'));
    if (ham && Array.isArray(ham.sorular) && ham.sorular.length >= SORU_SAYISI) {
      havuzOnbellek = ham;
      return havuzOnbellek;
    }
  } catch (e) {
    console.error('[quiz] havuz okunamadi:', e.message);
  }
  return { site: 'cinelaby', sorular: [] };
}


const UNVANLAR_CINSIYET = {
  cinelaby: {
    kadin: [
      [20, 'Sinema Kraliçesi'],
      [16, 'Gümüş Perde Divası'],
      [12, 'Altın Makara Leydisi'],
      [8,  'Noir Kraliçesi'],
      [5,  'Sinefil Gurme'],
      [3,  'Koltuk Yolcusu'],
      [1,  'Sinefil Adayı'],
    ],
    erkek: [
      [20, 'Sinema Kralı'],
      [16, 'Gümüş Perde Üstadı'],
      [12, 'Altın Makara Lordu'],
      [8,  'Noir Baronu'],
      [5,  'Film Gurmesi'],
      [3,  'Koltuk Yolcusu'],
      [1,  'Sinefil Adayı'],
    ],
  },
  tvlaby: {
    kadin: [
      [20, 'Ekran Kraliçesi'],
      [16, 'Prime Time Divası'],
      [12, 'Sezon Leydisi'],
      [8,  'Dizi Gurmesi'],
      [5,  'Maraton Kraliçesi'],
      [3,  'Sezon Avcısı'],
      [1,  'Pilot İzleyici'],
    ],
    erkek: [
      [20, 'Ekran Kralı'],
      [16, 'Prime Time Lideri'],
      [12, 'Sezon Lordu'],
      [8,  'Dizi Gurmesi'],
      [5,  'Maraton Kralı'],
      [3,  'Sezon Avcısı'],
      [1,  'Pilot İzleyici'],
    ],
  },
  gamelaby: {
    kadin: [
      [20, 'Oyun Kraliçesi'],
      [16, 'Savaşçı Valkyrie'],
      [12, 'Platin Leydi'],
      [8,  'Arena Yıldızı'],
      [5,  'Boss Avcısı'],
      [3,  'Görev Avcısı'],
      [1,  'Çaylak Oyuncu'],
    ],
    erkek: [
      [20, 'Oyun Kralı'],
      [16, 'Karanlık Şövalye'],
      [12, 'Platin Lordu'],
      [8,  'Arena Komutanı'],
      [5,  'Boss Avcısı'],
      [3,  'Görev Avcısı'],
      [1,  'Çaylak Oyuncu'],
    ],
  },
  musiclaby: {
    kadin: [
      [20, 'Müzik Kraliçesi'],
      [16, 'Büyük Diva'],
      [12, 'Altın Plak Yıldızı'],
      [8,  'Melodi Perisi'],
      [5,  'Ritim Ustası'],
      [3,  'Plak Avcısı'],
      [1,  'Melodi Yolcusu'],
    ],
    erkek: [
      [20, 'Müzik Kralı'],
      [16, 'Büyük Maestro'],
      [12, 'Altın Plak Baronu'],
      [8,  'Rock Yıldızı'],
      [5,  'Ritim Ustası'],
      [3,  'Plak Avcısı'],
      [1,  'Melodi Yolcusu'],
    ],
  },
};

function seviyeHesapla(toplamXp, siteKey, cinsiyet) {
  const xp = Math.max(0, Math.floor(Number(toplamXp) || 0));
  let level = 1;
  let kalan = xp;
  let gereken = 100;
  while (kalan >= gereken && level < 999) {
    kalan -= gereken;
    level++;
    gereken = 100 + (level - 1) * 50;
  }
  const c = (cinsiyet === 'kadin' || cinsiyet === 'erkek') ? cinsiyet : null;
  const siteC = UNVANLAR_CINSIYET[siteKey] || UNVANLAR_CINSIYET.cinelaby;
  const liste = (c && siteC && siteC[c]) ? siteC[c] : (UNVANLAR[siteKey] || UNVANLAR.cinelaby);
  let levelAd = liste[liste.length - 1][1];
  for (const [esik, ad] of liste) {
    if (level >= esik) { levelAd = ad; break; }
  }
  return {
    xp: xp,
    level: level,
    levelAd: levelAd,
    seviyeIciXp: kalan,
    sonrakiSeviyeXp: gereken,
    yuzde: Math.min(100, Math.round((kalan / gereken) * 100)),
  };
}

function istanbulGun(tarih) {
  const d = tarih || new Date();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch (_) {
    // UTC+3 fallback
    const tr = new Date(d.getTime() + 3 * 3600 * 1000);
    return tr.toISOString().slice(0, 10);
  }
}

function dunGun(bugunStr) {
  const p = String(bugunStr).split('-').map(Number);
  const dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] - 1));
  return dt.toISOString().slice(0, 10);
}

function kalanSaniyeHesapla() {
  try {
    const simdi = new Date();
    const parcalar = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(simdi);
    const map = {};
    for (const p of parcalar) map[p.type] = Number(p.value) || 0;
    const gecen = (map.hour % 24) * 3600 + map.minute * 60 + map.second;
    return Math.max(1, 86400 - gecen);
  } catch (_) {
    return 3600;
  }
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function gunNo(gunStr) {
  const p = String(gunStr).split('-').map(Number);
  return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
}

function deterministikKaristir(dizi, tohum) {
  const a = dizi.slice();
  let s = hashStr(tohum);
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

let desteOnbellek = null;

// Tum havuzu tamamen ayrik (tekrarsiz) 5'li gunluk destelere boler.
// Her soru tum dongude YALNIZCA 1 kez yer alir, her gunde 5 farkli kategori ve 5 farkli eser olur.
function gunlukDestelerAl() {
  if (desteOnbellek) return desteOnbellek;
  const havuz = havuzOku();
  const tum = havuz.sorular || [];
  if (tum.length < SORU_SAYISI) { desteOnbellek = []; return desteOnbellek; }

  const katHarita = new Map();
  for (const q of tum) {
    if (!q || !q.qId) continue;
    const k = q.kategori || 'Genel';
    if (!katHarita.has(k)) katHarita.set(k, []);
    katHarita.get(k).push(q);
  }
  const kuyruklar = [];
  for (const [k, liste] of katHarita.entries()) {
    kuyruklar.push({
      kat: k,
      liste: deterministikKaristir(liste, havuz.site + ':deck-v2:' + k),
      idx: 0,
    });
  }
  kuyruklar.sort((a, b) => b.liste.length - a.liste.length || a.kat.localeCompare(b.kat));

  const desteler = [];
  let basOffset = 0;
  while (true) {
    const gun = [];
    const gunFilm = new Set();
    const gunKat = new Set();

    for (let step = 0; step < kuyruklar.length && gun.length < SORU_SAYISI; step++) {
      const kq = kuyruklar[(basOffset + step) % kuyruklar.length];
      if (gunKat.has(kq.kat)) continue;
      let bul = -1;
      for (let j = kq.idx; j < kq.liste.length; j++) {
        const fid = kq.liste[j].filmId;
        if (!fid || !gunFilm.has(fid)) { bul = j; break; }
      }
      if (bul !== -1) {
        const sec = kq.liste[bul];
        kq.liste[bul] = kq.liste[kq.idx];
        kq.idx++;
        gun.push(sec);
        gunKat.add(kq.kat);
        if (sec.filmId) gunFilm.add(sec.filmId);
      }
    }

    if (gun.length < SORU_SAYISI) {
      const sirali = kuyruklar.slice().sort((a, b) => (b.liste.length - b.idx) - (a.liste.length - a.idx));
      for (const kq of sirali) {
        if (gun.length >= SORU_SAYISI) break;
        let bul = -1;
        for (let j = kq.idx; j < kq.liste.length; j++) {
          const fid = kq.liste[j].filmId;
          if (!fid || !gunFilm.has(fid)) { bul = j; break; }
        }
        if (bul !== -1) {
          const sec = kq.liste[bul];
          kq.liste[bul] = kq.liste[kq.idx];
          kq.idx++;
          gun.push(sec);
          if (sec.filmId) gunFilm.add(sec.filmId);
        }
      }
    }

    if (gun.length < SORU_SAYISI) break;
    desteler.push(gun);
    basOffset = (basOffset + 1) % kuyruklar.length;
  }

  desteOnbellek = deterministikKaristir(desteler, havuz.site + ':deck-order-v2');
  return desteOnbellek;
}

function gununSorulari(gunStr) {
  const havuz = havuzOku();
  const desteler = gunlukDestelerAl();
  if (!desteler.length) return [];
  const gNo = gunNo(gunStr);
  const idx = ((gNo % desteler.length) + desteler.length) % desteler.length;
  return deterministikKaristir(desteler[idx], havuz.site + ':day-order-v2:' + gunStr);
}

// ── GET /api/quiz/bugun ──────────────────────────────────────────────────
async function bugun(req, res) {
  const havuz = havuzOku();
  const gun = istanbulGun();
  const sorular = gununSorulari(gun);
  if (!sorular.length) {
    return res.status(503).json({ hata: 'quiz_hazir_degil' });
  }

  const cevapHarita = {};
  let kullaniciDurum = null;
  let bugunXp = 0;
  let bugunDogru = 0;

  if (req.kullanici && req.kullanici.alt) {
    const kulId = req.kullanici.alt;
    const [cevR, kulR] = await Promise.all([
      veritabani.sorgu(
        'SELECT soru_index, secilen, dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2 ORDER BY soru_index ASC',
        [kulId, gun]
      ),
      veritabani.sorgu(
        'SELECT xp, quiz_seri, quiz_son_gun, cinsiyet FROM kullanicilar WHERE id = $1',
        [kulId]
      ),
    ]);
    for (const row of cevR.rows) {
      cevapHarita[row.soru_index] = {
        soruIndex: row.soru_index,
        secilen: row.secilen,
        dogru: !!row.dogru,
        xp: Number(row.xp_kazanilan) || 0,
      };
      bugunXp += Number(row.xp_kazanilan) || 0;
      if (row.dogru) bugunDogru++;
    }
    if (kulR.rows.length) {
      const kr = kulR.rows[0];
      const d = seviyeHesapla(kr.xp, havuz.site, kr.cinsiyet);
      const aktifSeri = (kr.quiz_son_gun === gun || kr.quiz_son_gun === dunGun(gun)) ? (Number(kr.quiz_seri) || 0) : 0;
      kullaniciDurum = Object.assign({}, d, { seri: aktifSeri });
    }
  }

  const istemciSorular = sorular.map(function (q, idx) {
    const cev = cevapHarita[idx] || null;
    const oge = {
      index: idx,
      kategori: q.kategori,
      soru: q.soru,
      secenekler: q.secenekler,
      filmId: q.filmId,
      filmAd: q.filmAd,
      afis: q.afis,
    };
    if (cev) {
      oge.cevaplandi = true;
      oge.secilen = cev.secilen;
      oge.dogruMu = cev.dogru;
      oge.dogruIndex = q.dogru;
      oge.aciklama = q.aciklama;
      oge.xpKazanilan = cev.xp;
    }
    return oge;
  });

  const cevaplananSayi = Object.keys(cevapHarita).length;

  return res.json({
    site: havuz.site,
    gun: gun,
    kalanSaniye: kalanSaniyeHesapla(),
    soruSayisi: sorular.length,
    cevaplananSayi: cevaplananSayi,
    tamamlandi: cevaplananSayi >= sorular.length,
    bugunDogru: bugunDogru,
    bugunXp: bugunXp,
    sorular: istemciSorular,
    kullaniciDurum: kullaniciDurum,
  });
}

// ── POST /api/quiz/cevap ─────────────────────────────────────────────────
async function cevapla(req, res) {
  const havuz = havuzOku();
  const gun = istanbulGun();
  const sorular = gununSorulari(gun);
  if (!sorular.length) return res.status(503).json({ hata: 'quiz_hazir_degil' });

  const govde = req.body || {};
  const soruIndex = Number(govde.soruIndex);
  const secilen = Number(govde.secilen);

  if (!Number.isInteger(soruIndex) || soruIndex < 0 || soruIndex >= sorular.length) {
    return res.status(400).json({ hata: 'gecersiz_soru' });
  }
  if (!Number.isInteger(secilen) || secilen < 0 || secilen > 3) {
    return res.status(400).json({ hata: 'gecersiz_secenek' });
  }

  const q = sorular[soruIndex];
  const dogruMu = (secilen === q.dogru);

  // Misafir (giris yapmamis) kullanici: cevabi dogrula ama DB'ye yazma
  if (!req.kullanici || !req.kullanici.alt) {
    return res.json({
      misafir: true,
      gun: gun,
      soruIndex: soruIndex,
      secilen: secilen,
      dogruMu: dogruMu,
      dogruIndex: q.dogru,
      aciklama: q.aciklama,
      filmId: q.filmId,
      filmAd: q.filmAd,
      afis: q.afis,
      xpKazanilan: dogruMu ? XP_DOGRU : 0,
      tamamlandi: false,
      seviyeAtladi: false,
      kullaniciDurum: null,
    });
  }

  const kulId = req.kullanici.alt;
  const sonuc = await veritabani.islem(async function (db) {
    // Zaten cevaplanmis mi? (cift XP engeli)
    const mevcut = await db.query(
      'SELECT secilen, dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2 AND soru_index = $3',
      [kulId, gun, soruIndex]
    );

    const kulR = await db.query(
      'SELECT kadi_normal, xp, quiz_seri, quiz_son_gun, cinsiyet FROM kullanicilar WHERE id = $1',
      [kulId]
    );
    if (!kulR.rows.length) return { hata: 401 };

    const kadiNormal = kulR.rows[0].kadi_normal;
    const eskiXp = Number(kulR.rows[0].xp) || 0;
    const eskiSeri = Number(kulR.rows[0].quiz_seri) || 0;
    const cinsiyet = kulR.rows[0].cinsiyet || 'notr';
    const sonGun = kulR.rows[0].quiz_son_gun || null;

    if (mevcut.rows.length) {
      const m = mevcut.rows[0];
      const tumCev = await db.query(
        'SELECT dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2',
        [kulId, gun]
      );
      const bugunDogru = tumCev.rows.filter(r => r.dogru).length;
      const bugunXp = tumCev.rows.reduce((a, r) => a + (Number(r.xp_kazanilan) || 0), 0);
      const aktifSeri = (sonGun === gun || sonGun === dunGun(gun)) ? eskiSeri : 0;
      return {
        tekrar: true,
        secilen: m.secilen,
        dogruMu: !!m.dogru,
        xpKazanilan: Number(m.xp_kazanilan) || 0,
        tamamlamaBonus: 0,
        kusursuzBonus: 0,
        seriBonus: 0,
        tamamlandi: tumCev.rows.length >= sorular.length,
        bugunDogru: bugunDogru,
        bugunXp: bugunXp,
        seviyeAtladi: false,
        kullaniciDurum: Object.assign({}, seviyeHesapla(eskiXp, havuz.site, cinsiyet), { seri: aktifSeri }),
      };
    }

    const temelXp = dogruMu ? XP_DOGRU : 0;
    await db.query(
      'INSERT INTO quiz_cevaplar (kullanici_id, gun, soru_index, secilen, dogru, xp_kazanilan) VALUES ($1, $2, $3, $4, $5, $6)',
      [kulId, gun, soruIndex, secilen, dogruMu, temelXp]
    );

    const tumCev = await db.query(
      'SELECT dogru, xp_kazanilan FROM quiz_cevaplar WHERE kullanici_id = $1 AND gun = $2',
      [kulId, gun]
    );
    const cevapSayisi = tumCev.rows.length;
    const bugunDogru = tumCev.rows.filter(r => r.dogru).length;
    const tamamlandi = cevapSayisi >= sorular.length;

    let tamamlamaBonus = 0;
    let kusursuzBonus = 0;
    let seriBonus = 0;
    let yeniSeri = (sonGun === gun || sonGun === dunGun(gun)) ? eskiSeri : 0;

    if (tamamlandi) {
      tamamlamaBonus = XP_TAMAMLAMA;
      if (bugunDogru === sorular.length) kusursuzBonus = XP_KUSURSUZ;
      if (sonGun !== gun) {
        yeniSeri = (sonGun === dunGun(gun)) ? (eskiSeri + 1) : 1;
        seriBonus = XP_SERI_ADIM * Math.min(yeniSeri, 5);
      }
    }

    const toplamEkle = temelXp + tamamlamaBonus + kusursuzBonus + seriBonus;
    const yeniXp = eskiXp + toplamEkle;

    if (tamamlandi && sonGun !== gun) {
      await db.query(
        'UPDATE kullanicilar SET xp = $1, quiz_seri = $2, quiz_son_gun = $3 WHERE id = $4',
        [yeniXp, yeniSeri, gun, kulId]
      );
      if (tamamlamaBonus + kusursuzBonus + seriBonus > 0) {
        await db.query(
          'UPDATE quiz_cevaplar SET xp_kazanilan = $1 WHERE kullanici_id = $2 AND gun = $3 AND soru_index = $4',
          [toplamEkle, kulId, gun, soruIndex]
        );
      }
    } else if (toplamEkle > 0) {
      await db.query('UPDATE kullanicilar SET xp = $1 WHERE id = $2', [yeniXp, kulId]);
    }

    const eskiSev = seviyeHesapla(eskiXp, havuz.site, cinsiyet);
    const yeniSev = seviyeHesapla(yeniXp, havuz.site, cinsiyet);
    const bugunXp = tumCev.rows.reduce((a, r) => a + (Number(r.xp_kazanilan) || 0), 0) + (tamamlamaBonus + kusursuzBonus + seriBonus);

    return {
      tekrar: false,
      secilen: secilen,
      dogruMu: dogruMu,
      xpKazanilan: temelXp,
      tamamlamaBonus: tamamlamaBonus,
      kusursuzBonus: kusursuzBonus,
      seriBonus: seriBonus,
      tamamlandi: tamamlandi,
      bugunDogru: bugunDogru,
      bugunXp: bugunXp,
      seviyeAtladi: yeniSev.level > eskiSev.level,
      _kadiNormal: kadiNormal,
      kullaniciDurum: Object.assign({}, yeniSev, { seri: yeniSeri }),
    };
  });

  if (sonuc && sonuc.hata === 401) {
    return res.status(401).json({ hata: 'oturum_yok' });
  }
  if (sonuc && sonuc._kadiNormal && sonuc.kullaniciDurum) {
    try {
      const lo = require('./laby-ortak');
      lo.siteXpYaz(sonuc._kadiNormal, havuz.site, sonuc.kullaniciDurum.xp, sonuc.kullaniciDurum.level, sonuc.kullaniciDurum.seri).catch(function () {});
    } catch (_) {}
    delete sonuc._kadiNormal;
  }

  return res.json(Object.assign({
    misafir: false,
    gun: gun,
    soruIndex: soruIndex,
    dogruIndex: q.dogru,
    aciklama: q.aciklama,
    filmId: q.filmId,
    filmAd: q.filmAd,
    afis: q.afis,
  }, sonuc));
}

// ── GET /api/quiz/liderlik ───────────────────────────────────────────────
async function liderlik(req, res) {
  const havuz = havuzOku();
  const r = await veritabani.sorgu(
    'SELECT kadi, xp, quiz_seri, rozet, avatar, cinsiyet FROM kullanicilar WHERE xp > 0 ORDER BY xp DESC, quiz_seri DESC, id ASC LIMIT 10'
  );
  const liste = r.rows.map(function (row, idx) {
    const s = seviyeHesapla(row.xp, havuz.site, row.cinsiyet);
    return {
      sira: idx + 1,
      kadi: row.kadi,
      xp: s.xp,
      level: s.level,
      levelAd: s.levelAd,
      seri: Number(row.quiz_seri) || 0,
      rozet: row.rozet || 'yok',
      avatar: row.avatar || 'otomatik',
    };
  });
  return res.json({ site: havuz.site, liderler: liste });
}

module.exports = {
  bugun: bugun,
  cevapla: cevapla,
  liderlik: liderlik,
  seviyeHesapla: seviyeHesapla,
  siteAnahtari: function () { return havuzOku().site; },
};

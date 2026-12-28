'use strict';
// worldlaby/sunucu/uclar/izlenenler.js
// "Gezdim" + Zorunlu Ulke/Kita Tamamlama (0/N Sehir -> Legendary Ulke Unvani, 0/N Ulke -> Ultra-Legendary Kita Unvani)
const { sorgu } = require('../veritabani');
const dunya = require('../dunya');

const AVATAR_ESIKLERI = {
  'kasif-0': 0,
  'kasif-5': 5,
  'kasif-15': 15,
  'kasif-35': 35,
  'kasif-60': 60,
  'kasif-100': 100,
  'kasif-150': 150,
  'kasif-225': 225,
  'kasif-300': 300,
  'kasif-400': 400,
  'kasif-500': 500,
};

async function kullaniciGezilenSet(kulId) {
  if (!kulId) return new Set();
  const r = await sorgu('SELECT film_id FROM izlenenler WHERE kullanici_id = $1 LIMIT 3000', [kulId]);
  return new Set((r.rows || []).map((x) => x.film_id));
}

async function gezilenSayisi(kulId) {
  const r = await sorgu('SELECT COUNT(*)::int AS n FROM izlenenler WHERE kullanici_id = $1', [kulId]);
  return (r.rows[0] && r.rows[0].n) || 0;
}

function buyukBas(s) {
  const t = String(s || '').trim();
  return t ? t.charAt(0).toLocaleUpperCase('tr') + t.slice(1) : '';
}

function legendaryHesapla(gezilenSet) {
  const tamamlananUlkeler = [];
  for (const u of dunya.ulkeler()) {
    const il = dunya.ulkeIlerleme(u.kod, gezilenSet);
    if (il.tamamlandi) {
      tamamlananUlkeler.push({
        id: u.id,
        kod: u.kod,
        ad: buyukBas(u.ad),
        bayrak: u.bayrak,
        unvan: `🏆 Efsanevi ${buyukBas(u.ad)} Fatihi`,
        hedef: il.hedef,
      });
    }
  }
  const tamamlananKitalar = [];
  for (const k of dunya.kitalar()) {
    const il = dunya.kitaIlerleme(k.id, gezilenSet);
    if (il.tamamlandi) {
      tamamlananKitalar.push({
        id: k.id,
        ad: k.ad,
        unvan: `👑 ULTRA-LEGENDARY ${k.ad.toUpperCase()} HÜKÜMDARI`,
        hedef: il.hedef,
      });
    }
  }
  return { tamamlananUlkeler, tamamlananKitalar };
}

async function izlediklerim(req, res) {
  const r = await sorgu(
    'SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 3000',
    [req.kullanici.alt]
  );
  const ogeler = [];
  const gezilenSet = new Set();
  const ilSet = new Set();
  const sehirSet = new Set();

  for (const row of (r.rows || [])) {
    gezilenSet.add(row.film_id);
    const o = dunya.bul(row.film_id);
    if (!o) continue;
    if (o.turkiyeIli) ilSet.add(o.id);
    if (o.tip === 'sehir') sehirSet.add(o.id);
    ogeler.push({
      id: o.id,
      ad: o.ad,
      tip: o.tip,
      afis: o.foto || o.afis || '',
      foto: o.foto || o.afis || '',
      bayrak: o.bayrak || '',
      ulkeAd: o.ulkeAd || '',
      ilAd: o.ilAd || '',
      kita: o.kita || '',
      olusturma: row.olusturma,
    });
  }

  const { tamamlananUlkeler, tamamlananKitalar } = legendaryHesapla(gezilenSet);

  res.json({
    toplam: ogeler.length,
    istatistik: {
      toplamYer: ogeler.length,
      sehirSayisi: sehirSet.size,
      tamamlananUlkeSayisi: tamamlananUlkeler.length,
      tamamlananKitaSayisi: tamamlananKitalar.length,
      turkiyeIlSayisi: ilSet.size,
    },
    tamamlananUlkeler,
    tamamlananKitalar,
    filmler: ogeler,
    idler: Array.from(gezilenSet),
  });
}

async function izlendiDurum(req, res) {
  const id = String(req.params.filmId || '').trim();
  const o = dunya.bul(id);
  if (!o) return res.status(404).json({ hata: 'bulunamadi' });

  const kulId = req.kullanici && req.kullanici.alt;
  const set = await kullaniciGezilenSet(kulId);

  if (o.tip === 'kita') {
    const il = dunya.kitaIlerleme(o.id, set);
    return res.json({ izlendi: il.tamamlandi, gezildi: il.tamamlandi, ilerleme: il, legendary: true });
  }
  if (o.tip === 'ulke') {
    const il = dunya.ulkeIlerleme(o.kod, set);
    return res.json({ izlendi: il.tamamlandi, gezildi: il.tamamlandi, ilerleme: il, legendary: true });
  }

  const ok = set.has(id);
  res.json({ izlendi: ok, gezildi: ok });
}

async function izlendiDegistir(req, res) {
  const id = String(req.params.filmId || '').trim();
  const o = dunya.bul(id);
  if (!o) return res.status(404).json({ hata: 'bulunamadi' });

  const kulId = req.kullanici.alt;

  // Kita manuel isaretlenemez -> icindeki tum ulkeleri tamamlamak zorunlu!
  if (o.tip === 'kita') {
    const set = await kullaniciGezilenSet(kulId);
    const il = dunya.kitaIlerleme(o.id, set);
    return res.status(400).json({
      hata: 'kita_tamamlama_gerekli',
      mesaj: `${o.ad} kıtasını tamamlamak için içindeki tüm ülkeleri (${il.gezilen}/${il.hedef}) bitirmelisin!`,
      ilerleme: il,
    });
  }

  // Ulke, icinde sehir varsa manuel isaretlenemez -> tum sehirlerini gezmek zorunlu!
  if (o.tip === 'ulke') {
    const set = await kullaniciGezilenSet(kulId);
    const il = dunya.ulkeIlerleme(o.kod, set);
    if (!il.manuel) {
      return res.status(400).json({
        hata: 'ulke_tamamlama_gerekli',
        mesaj: `${o.ad} ülkesini tamamlamak için tüm ${il.birim.toLowerCase()}lerini (${il.gezilen}/${il.hedef}) gezmelisin!`,
        ilerleme: il,
      });
    }
  }

  const mevcut = await sorgu(
    'SELECT 1 FROM izlenenler WHERE kullanici_id = $1 AND film_id = $2',
    [kulId, id]
  );

  let durum;
  if (mevcut.rows.length > 0) {
    await sorgu('DELETE FROM izlenenler WHERE kullanici_id = $1 AND film_id = $2', [kulId, id]);
    durum = false;
  } else {
    await sorgu(
      'INSERT INTO izlenenler (kullanici_id, film_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [kulId, id]
    );
    durum = true;
  }

  const sayi = await gezilenSayisi(kulId);
  let yeniLegendary = null;
  if (durum && o.ulkeKod) {
    const yeniSet = await kullaniciGezilenSet(kulId);
    const ulkeIl = dunya.ulkeIlerleme(o.ulkeKod, yeniSet);
    if (ulkeIl.tamamlandi) {
      const ulkeObj = dunya.bul('ulke-' + o.ulkeKod.toLowerCase());
      if (ulkeObj) yeniLegendary = `🏆 LEGENDARY UNVAN AÇILDI: Efsanevi ${buyukBas(ulkeObj.ad)} Fatihi!`;
    }
  }

  res.json({ izlendi: durum, gezildi: durum, toplam: sayi, izlenen_sayisi: sayi, yeniLegendary });
}

async function avatarSec(req, res) {
  const avatar = String((req.body && req.body.avatar) || '').trim();
  const kulId = req.kullanici.alt;

  if (!avatar) {
    await sorgu('UPDATE kullanicilar SET avatar = NULL WHERE id = $1', [kulId]);
    return res.json({ avatar: null });
  }
  if (!Object.prototype.hasOwnProperty.call(AVATAR_ESIKLERI, avatar)) {
    return res.status(400).json({ hata: 'gecersiz_avatar' });
  }

  const kRes = await sorgu('SELECT kadi, yonetici FROM kullanicilar WHERE id = $1', [kulId]);
  const kul = kRes.rows[0] || {};
  const yonetici = !!(kul.yonetici || String(kul.kadi || '').toLowerCase() === 'fraden');
  const sayi = await gezilenSayisi(kulId);
  const gereken = AVATAR_ESIKLERI[avatar];

  if (!yonetici && sayi < gereken) {
    return res.status(403).json({ hata: 'kilitli_avatar', gereken, mevcut: sayi });
  }

  await sorgu('UPDATE kullanicilar SET avatar = $1 WHERE id = $2', [avatar, kulId]);
  res.json({ avatar });
}

module.exports = {
  AVATAR_ESIKLERI,
  kullaniciGezilenSet,
  legendaryHesapla,
  izlediklerim,
  izlendiDurum,
  izlendiDegistir,
  avatarSec,
};

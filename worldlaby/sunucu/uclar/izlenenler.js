'use strict';
// worldlaby/sunucu/uclar/izlenenler.js — "Gezdim" (Visited) & Gezgin Avatar Seviyeleri
const { sorgu } = require('../veritabani');
const dunya = require('../dunya');

const AVATAR_ESIKLERI = {
  'kasif-0': 0,
  'kasif-3': 3,
  'kasif-10': 10,
  'kasif-20': 20,
  'kasif-35': 35,
  'kasif-50': 50,
  'kasif-75': 75,
  'kasif-100': 100,
  'kasif-150': 150,
  'kasif-250': 250,
  'kasif-400': 400,
};

async function gezilenSayisi(kulId) {
  const r = await sorgu('SELECT COUNT(*)::int AS n FROM izlenenler WHERE kullanici_id = $1', [kulId]);
  return (r.rows[0] && r.rows[0].n) || 0;
}

async function izlediklerim(req, res) {
  const r = await sorgu(
    'SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 2000',
    [req.kullanici.alt]
  );
  const ogeler = [];
  const ulkeSet = new Set();
  const kitaSet = new Set();
  const ilSet = new Set();

  for (const row of (r.rows || [])) {
    const o = dunya.bul(row.film_id);
    if (!o) continue;
    if (o.ulkeKod) ulkeSet.add(o.ulkeKod);
    if (o.kod) ulkeSet.add(o.kod);
    if (o.kita) kitaSet.add(o.kita);
    if (o.tip === 'kita') kitaSet.add(o.id);
    if (o.turkiyeIli) ilSet.add(o.id);
    if (o.ilId) ilSet.add(o.ilId);
    ogeler.push({
      id: o.id,
      ad: o.ad,
      tip: o.tip,
      afis: o.foto || o.afis || '',
      bayrak: o.bayrak || '',
      ulkeAd: o.ulkeAd || '',
      ilAd: o.ilAd || '',
      kita: o.kita || '',
      olusturma: row.olusturma,
    });
  }

  res.json({
    toplam: ogeler.length,
    istatistik: {
      toplamYer: ogeler.length,
      ulkeSayisi: ulkeSet.size,
      kitaSayisi: kitaSet.size,
      turkiyeIlSayisi: ilSet.size,
    },
    filmler: ogeler,
    idler: ogeler.map((x) => x.id),
  });
}

async function izlendiDurum(req, res) {
  const id = String(req.params.filmId || '').trim();
  if (!dunya.bul(id)) return res.status(404).json({ hata: 'bulunamadi' });
  if (!req.kullanici || !req.kullanici.alt) {
    return res.json({ izlendi: false, gezildi: false });
  }
  const r = await sorgu(
    'SELECT 1 FROM izlenenler WHERE kullanici_id = $1 AND film_id = $2',
    [req.kullanici.alt, id]
  );
  const ok = r.rows.length > 0;
  res.json({ izlendi: ok, gezildi: ok });
}

async function izlendiDegistir(req, res) {
  const id = String(req.params.filmId || '').trim();
  const o = dunya.bul(id);
  if (!o) return res.status(404).json({ hata: 'bulunamadi' });

  const kulId = req.kullanici.alt;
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
  res.json({ izlendi: durum, gezildi: durum, toplam: sayi, izlenen_sayisi: sayi });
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
  izlediklerim,
  izlendiDurum,
  izlendiDegistir,
  avatarSec,
};

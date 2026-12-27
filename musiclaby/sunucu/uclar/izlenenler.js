// sunucu/uclar/izlenenler.js — MusicLaby "Dinledim" takibi ve evrimlesen karakter avatari
const { sorgu } = require('../veritabani');
const filmler = require('../filmler');

// MusicLaby avatar esikleri (dinlenen album/sarki/sanatci sayisina gore acilir)
const AVATAR_ESIKLER = {
  temel: 0,
  kulaklikli: 5,
  gececi: 15,
  koleksiyoner: 35,
  muhendis: 75,
  sahne: 150,
  efsane: 250,
  imparator: 350,
  kral: 500,
  kozmik: 750,
  olumsuz: 1000,
};
const ESKI_AVATAR_ESLE = {
  seyirci: 'kulaklikli',
  kumandali: 'kulaklikli',
  elestirmen: 'gececi',
  maratoncu: 'gececi',
  dedektif: 'koleksiyoner',
  teorisyen: 'koleksiyoner',
  yonetmen: 'muhendis',
  showrunner: 'muhendis',
  yildiz: 'sahne',
  primetime: 'sahne',
};
const AVATAR_SIRA = ['temel', 'kulaklikli', 'gececi', 'koleksiyoner', 'muhendis', 'sahne', 'efsane', 'imparator', 'kral', 'kozmik', 'olumsuz'];
const SARKI_ID_DESEN = /^sarki:[a-zA-Z0-9_-]{1,140}:\d{1,3}$/;
const ID_DESEN = /^[a-zA-Z0-9_:-]{1,180}$/;

function esikBul(sayi) {
  let son = 'temel';
  for (const id of AVATAR_SIRA) {
    if (sayi >= AVATAR_ESIKLER[id]) son = id;
  }
  return son;
}

async function kullaniciSayisi(kulId) {
  const r = await sorgu("SELECT COUNT(*)::int AS n FROM izlenenler WHERE kullanici_id = $1 AND film_id LIKE 'sarki:%'", [kulId]);
  return (r.rows[0] && r.rows[0].n) || 0;
}

// GET /api/izlediklerim (yalnizca sarkilar)
async function izlediklerim(req, res) {
  const kulId = req.kullanici.alt;
  const [listeR, kulR] = await Promise.all([
    sorgu("SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 AND film_id LIKE 'sarki:%' ORDER BY olusturma DESC", [kulId]),
    sorgu('SELECT avatar FROM kullanicilar WHERE id = $1', [kulId]),
  ]);
  const kayitlar = listeR.rows.map((r) => {
    const f = filmler.bul(r.film_id);
    if (f) {
      return {
        film_id: f.id,
        ad: f.ad,
        yil: f.yil,
        imdb: f.imdb,
        imdb_oy: f.imdb_oy,
        afis: f.afis,
        sanatci: f.sanatci || f.yonetmen_adi || '',
        yonetmen_adi: f.yonetmen_adi || f.sanatci || '',
        tip: f.tip || 'album',
        tipEtiket: f.tipEtiket || 'Albüm',
        url: f.url || ('album-detay.html?id=' + encodeURIComponent(f.id)),
        olusturma: r.olusturma,
      };
    }
    return { film_id: r.film_id, ad: r.film_id, tip: 'album', olusturma: r.olusturma };
  });
  const ids = kayitlar.map((r) => r.film_id);
  const avatar = (kulR.rows[0] && kulR.rows[0].avatar) || 'otomatik';
  res.json({ ids: ids, kayitlar: kayitlar, adet: ids.length, avatar: avatar });
}

// GET /api/filmler/:filmId/izledim
async function izlendiDurum(req, res) {
  const filmId = req.params.filmId;
  if (!filmId || !ID_DESEN.test(filmId)) return res.status(400).json({ hata: 'gecersiz_id' });
  const topR = await sorgu('SELECT COUNT(*)::int AS n FROM izlenenler WHERE film_id = $1', [filmId]);
  let izlendi = false;
  if (req.kullanici) {
    const bR = await sorgu('SELECT 1 FROM izlenenler WHERE film_id = $1 AND kullanici_id = $2', [filmId, req.kullanici.alt]);
    izlendi = bR.rows.length > 0;
  }
  res.json({ izlendi: izlendi, toplam: (topR.rows[0] && topR.rows[0].n) || 0 });
}

// POST /api/filmler/:filmId/izledim (toggle — yalnizca sarkilar eklenebilir)
async function izlendiDegistir(req, res) {
  const filmId = req.params.filmId;
  if (!filmId || !ID_DESEN.test(filmId)) return res.status(400).json({ hata: 'gecersiz_id' });
  const kulId = req.kullanici.alt;

  const oncekiAdet = await kullaniciSayisi(kulId);
  const oncekiEnYuksek = esikBul(oncekiAdet);

  const varMi = await sorgu('SELECT 1 FROM izlenenler WHERE film_id = $1 AND kullanici_id = $2', [filmId, kulId]);
  let izlendi;
  if (varMi.rows.length) {
    await sorgu('DELETE FROM izlenenler WHERE film_id = $1 AND kullanici_id = $2', [filmId, kulId]);
    izlendi = false;
  } else {
    if (!SARKI_ID_DESEN.test(filmId)) return res.status(400).json({ hata: 'sadece_sarki' });
    await sorgu('INSERT INTO izlenenler (film_id, kullanici_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [filmId, kulId]);
    izlendi = true;
  }

  const [yeniAdet, topR, kulR] = await Promise.all([
    kullaniciSayisi(kulId),
    sorgu('SELECT COUNT(*)::int AS n FROM izlenenler WHERE film_id = $1', [filmId]),
    sorgu('SELECT avatar FROM kullanicilar WHERE id = $1', [kulId]),
  ]);

  const yeniEnYuksek = esikBul(yeniAdet);
  const yeniAcilan = izlendi && yeniEnYuksek !== oncekiEnYuksek ? yeniEnYuksek : null;
  const avatar = (kulR.rows[0] && kulR.rows[0].avatar) || 'otomatik';

  res.json({
    izlendi: izlendi,
    adet: yeniAdet,
    toplam: (topR.rows[0] && topR.rows[0].n) || 0,
    avatar: avatar,
    yeniAcilan: yeniAcilan,
  });
}

// POST /api/avatar  { avatar: 'otomatik' | 'temel' | 'seyirci' | ... }
async function avatarSec(req, res) {
  const kulId = req.kullanici.alt;
  let secim = typeof (req.body && req.body.avatar) === 'string' ? req.body.avatar.trim() : '';
  if (ESKI_AVATAR_ESLE[secim]) secim = ESKI_AVATAR_ESLE[secim];
  if (secim !== 'otomatik' && !Object.prototype.hasOwnProperty.call(AVATAR_ESIKLER, secim)) {
    return res.status(400).json({ hata: 'gecersiz_avatar' });
  }

  const adet = await kullaniciSayisi(kulId);
  if (secim !== 'otomatik' && adet < AVATAR_ESIKLER[secim]) {
    const kulR = await sorgu('SELECT kadi, yonetici FROM kullanicilar WHERE id = $1', [kulId]);
    const r = kulR.rows[0];
    const yoneticiMi = !!(r && (r.yonetici || String(r.kadi || '').toLowerCase() === 'fraden'));
    if (!yoneticiMi) {
      return res.status(403).json({ hata: 'avatar_kilitli', gereken: AVATAR_ESIKLER[secim], adet: adet });
    }
  }

  await sorgu('UPDATE kullanicilar SET avatar = $1 WHERE id = $2', [secim, kulId]);
  res.json({ avatar: secim, adet: adet });
}

module.exports = {
  izlediklerim: izlediklerim,
  izlendiDurum: izlendiDurum,
  izlendiDegistir: izlendiDegistir,
  avatarSec: avatarSec,
  AVATAR_ESIKLER: AVATAR_ESIKLER,
};

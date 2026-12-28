// sunucu/uclar/puanlar.js — Film puanlama ("dehliz derinliği") ve yorumlar
//
// Uclar:
//   GET    /api/filmler/:filmId/puan          dağılım + ortalama + kendi puanın
//   PUT    /api/filmler/:filmId/puan          {puan}          (giriş zorunlu)
//   DELETE /api/filmler/:filmId/puan                          (giriş zorunlu)
//   GET    /api/filmler/:filmId/yorumlar      yorum listesi + kendi yorumun
//   PUT    /api/filmler/:filmId/yorum         {metin}         (giriş zorunlu)
//   DELETE /api/filmler/:filmId/yorum                         (giriş zorunlu)
//   GET    /api/puanladiklarim                kendi tüm puanların  (giriş zorunlu)
//   GET    /api/yorumlarim                    kendi tüm yorumların (giriş zorunlu)
//
// NEDEN PUT (POST değil): bir kullanıcı bir filme TEK puan/yorum verir.
// POST "yeni kayıt oluştur" demektir; burada kayıt varsa güncelleniyor.
// PUT "bu kaynağı bu hale getir" anlamına gelir ve tekilliği yansıtır.
//
// GÜVENLİK:
//   - film_id, veriler.js'teki gerçek id'lere karşı doğrulanır (filmler.varMi).
//     Kullanıcı keyfi metin gönderip başka sayfalara yansıtamaz.
//   - Puan aralığı hem burada hem CHECK kısıtıyla korunur (çift katman).
//   - Yorum yalnızca SAHİBİ tarafından silinebilir; silme YUMUŞAK (silen=true).
//   - Yorum metni trim'lenir; boş yorum reddedilir.

const { sorgu } = require('../veritabani');
const filmler = require('../filmler');

// ── Sınırlar ──────────────────────────────────────────────────────────────
const PUAN_EN_AZ = 1;
const PUAN_EN_COK = 10;
const YORUM_EN_COK = 1500;
const LISTE_EN_COK = 100;          // tek yanıtta dönen yorum sayısı üst sınırı

// ── Yardımcılar ───────────────────────────────────────────────────────────
// Film var mı? Yoksa 404 döner ve true döner (çağıran erken çıkmalı).
function filmYoksa404(req, res) {
  const filmId = req.params.filmId;
  if (!filmId || (!/^reel:[A-Za-z0-9_-]{6,20}$/.test(filmId) && !filmler.varMi(filmId))) {
    res.status(404).json({ hata: 'film_yok' });
    return true;
  }
  return false;
}

// ── Puanlama ──────────────────────────────────────────────────────────────

// GET /api/filmler/:filmId/puan
// Yanıt: { ortalama, adet, dagilim: {1:0, ..., 10:3}, benim: 7|null }
async function puanGetir(req, res) {
  if (filmYoksa404(req, res)) return;
  const filmId = req.params.filmId;

  // Dağılım: kaç kişi hangi puanı verdi. Grafik için gerekli.
  const dagilimR = await sorgu(
    'SELECT puan, COUNT(*)::int AS n FROM puanlar WHERE film_id = $1 GROUP BY puan',
    [filmId]
  );

  // Tek sorguda hem toplam hem ortalama — iki ayrı sorgu gereksiz tur olurdu.
  const ozetR = await sorgu(
    'SELECT COUNT(*)::int AS adet, COALESCE(AVG(puan), 0)::float AS ortalama FROM puanlar WHERE film_id = $1',
    [filmId]
  );

  const dagilim = {};
  for (let i = PUAN_EN_AZ; i <= PUAN_EN_COK; i++) dagilim[i] = 0;
  for (const satir of dagilimR.rows) dagilim[satir.puan] = satir.n;

  // Kullanıcının kendi puanı — isteğe bağlı kimlik, giriş yoksa null.
  let benim = null;
  if (req.kullanici) {
    const b = await sorgu(
      'SELECT puan FROM puanlar WHERE film_id = $1 AND kullanici_id = $2',
      [filmId, req.kullanici.alt]
    );
    if (b.rows.length) benim = b.rows[0].puan;
  }

  const ozet = ozetR.rows[0] || { adet: 0, ortalama: 0 };
  res.json({
    ortalama: ozet.adet ? Math.round(ozet.ortalama * 10) / 10 : 0,
    adet: ozet.adet,
    dagilim: dagilim,
    benim: benim,
  });
}

// PUT /api/filmler/:filmId/puan   {puan}
//
// ON CONFLICT ... DO UPDATE: kullanıcı daha önce puan verdiyse günceller.
// Bu, "bir kullanıcı bir filme tek puan" kuralını yarış koşulunda da korur —
// önce SELECT edip sonra INSERT/UPDATE etmek iki istek aynı anda gelirse
// iki kayıt doğurabilirdi.
async function puanVer(req, res) {
  if (filmYoksa404(req, res)) return;
  const filmId = req.params.filmId;
  const puan = parseInt((req.body || {}).puan, 10);

  if (!Number.isFinite(puan) || puan < PUAN_EN_AZ || puan > PUAN_EN_COK) {
    return res.status(400).json({ hata: 'gecersiz_puan' });
  }

  await sorgu(
    'INSERT INTO puanlar (film_id, kullanici_id, puan) VALUES ($1, $2, $3) ' +
    'ON CONFLICT (film_id, kullanici_id) DO UPDATE SET puan = EXCLUDED.puan, guncelleme = now()',
    [filmId, req.kullanici.alt, puan]
  );

  res.json({ tamam: true, puan: puan });
}

// DELETE /api/filmler/:filmId/puan — kullanıcı puanını geri çeker
async function puanSil(req, res) {
  if (filmYoksa404(req, res)) return;
  await sorgu(
    'DELETE FROM puanlar WHERE film_id = $1 AND kullanici_id = $2',
    [req.params.filmId, req.kullanici.alt]
  );
  res.json({ tamam: true });
}

// ── Yorumlar ──────────────────────────────────────────────────────────────

// GET /api/filmler/:filmId/yorumlar
// Yanıt: { yorumlar: [{kadi, metin, olusturma, benim}], benim: {...}|null }
//
// silen=true olan yorumlar HİÇ dönmez — yumuşak silme kullanıcıya görünmez.
async function yorumlariGetir(req, res) {
  if (filmYoksa404(req, res)) return;
  const filmId = req.params.filmId;

  // ⚠️ Rozet herkese acik gorunur (12 Ekim 2026): yorum sahibinin Pro
  // rozeti yorum kartinda gosterilir. `pro` suresi gecmise dusmusse rozet
  // gosterilmez (bitis NULL = suresiz).
  const r = await sorgu(
    'SELECT y.id, y.kullanici_id, y.metin, y.olusturma, y.guncelleme, k.kadi, ' +
    'k.rozet, COALESCE(k.cinsiyet, \'notr\') AS cinsiyet, (k.pro AND (k.pro_bitis IS NULL OR k.pro_bitis > now())) AS sahip_pro ' +
    'FROM yorumlar y JOIN kullanicilar k ON k.id = y.kullanici_id ' +
    'WHERE y.film_id = $1 AND y.silen = false ' +
    'ORDER BY y.olusturma DESC LIMIT $2',
    [filmId, LISTE_EN_COK]
  );

  const benimId = req.kullanici ? req.kullanici.alt : null;
  const liste = [];
  let benim = null;

  for (const s of r.rows) {
    const kayit = {
      id: s.id,
      kadi: s.kadi,
      cinsiyet: s.cinsiyet || 'notr',
      // Yalnizca aktif Pro rozeti disari cikar; degilse 'yok'.
      rozet: (s.sahip_pro && s.rozet && s.rozet !== 'yok') ? s.rozet : 'yok',
      metin: s.metin,
      olusturma: s.olusturma,
      guncelleme: s.guncelleme,
      duzenlendi: s.guncelleme && s.olusturma &&
                  new Date(s.guncelleme).getTime() - new Date(s.olusturma).getTime() > 1000,
      benim: benimId !== null && s.kullanici_id === benimId,
    };
    if (kayit.benim) benim = kayit;
    liste.push(kayit);
  }

  res.json({ yorumlar: liste, benim: benim });
}

// PUT /api/filmler/:filmId/yorum   {metin}
async function yorumYaz(req, res) {
  if (filmYoksa404(req, res)) return;
  const filmId = req.params.filmId;

  let metin = (req.body || {}).metin;
  if (typeof metin !== 'string') return res.status(400).json({ hata: 'gecersiz_metin' });
  metin = metin.trim();
  if (!metin) return res.status(400).json({ hata: 'bos_yorum' });
  if (metin.length > YORUM_EN_COK) return res.status(400).json({ hata: 'yorum_cok_uzun' });

  await sorgu(
    'INSERT INTO yorumlar (film_id, kullanici_id, metin) VALUES ($1, $2, $3) ' +
    'ON CONFLICT (film_id, kullanici_id) DO UPDATE SET metin = EXCLUDED.metin, ' +
    'guncelleme = now(), silen = false',
    [filmId, req.kullanici.alt, metin]
  );

  res.json({ tamam: true, metin: metin });
}

// DELETE /api/filmler/:filmId/yorum — YUMUŞAK silme
//
// NEDEN silen=true: satır tamamen silinseydi aynı kullanıcı yeni yorum
// yazdığında UNIQUE(film_id, kullanici_id) kısıtına takılırdı ve hayalet
// kayıt yönetimi gerekirdi. Yumuşak silmede UPSERT yolu zaten `silen=false`
// yapıyor (yukarıda), yani kullanıcı yeniden yazabilir.
async function yorumSil(req, res) {
  if (filmYoksa404(req, res)) return;
  await sorgu(
    'UPDATE yorumlar SET silen = true, guncelleme = now() WHERE film_id = $1 AND kullanici_id = $2',
    [req.params.filmId, req.kullanici.alt]
  );
  res.json({ tamam: true });
}

// ── Profil listeleri (4 Ekim 2026) ────────────────────────────────────────
// KULLANICI ISTEGI: "profil kısmında ... puanladığım filmler, yorumlarım ...
// kısmı yapalım." Veri zaten yazılıyordu ama görüntüleyecek uç yoktu.
//
// NEDEN AYRI UÇLAR (mevcut film-bazlı uçlar yetmiyor): mevcut uçlar
// `WHERE film_id = $1` ile TEK film bağlamında çalışıyor; burada ise
// kullanıcının TÜM kayıtları gerekiyor.
//
// NEDEN LIMIT: kullanıcı 206 filmin hepsini puanlayabilir; sınırsız SELECT
// ileride büyük yanıt üretir. Bu ölçekte 100 fazlasıyla yeterli.

// GET /api/puanladiklarim — kullanıcının verdiği tüm puanlar (en yeni önce)
// Yanıt: { puanlar: [{film_id, ad, yil, imdb, afis, yonetmen_adi, puan, guncelleme}], adet }
async function puanladiklarim(req, res) {
  const r = await sorgu(
    'SELECT film_id, puan, guncelleme FROM puanlar WHERE kullanici_id = $1 ' +
    'ORDER BY guncelleme DESC LIMIT $2',
    [req.kullanici.alt, LISTE_EN_COK]
  );

  // Film detayları veriler.js'ten birleştirilir. Silinmiş/eski bir film_id
  // varsa atlanır (listeler.js listeGetir ile aynı desen) — aksi halde
  // ön yüz `undefined.ad` okumaya çalışıp çökerdi.
  const puanlar = [];
  for (const s of r.rows) {
    const f = filmler.bul(s.film_id);
    if (!f) continue;
    puanlar.push({
      film_id: f.id, ad: f.ad, yil: f.yil, imdb: f.imdb, imdb_oy: f.imdb_oy,
      afis: f.afis, sanatci: f.sanatci || f.yonetmen_adi || '',
      yonetmen_adi: f.yonetmen_adi || f.sanatci || '',
      tip: f.tip || 'album', tipEtiket: f.tipEtiket || 'Albüm',
      url: f.url || ('album-detay.html?id=' + encodeURIComponent(f.id)),
      puan: s.puan, guncelleme: s.guncelleme,
    });
  }
  res.json({ puanlar: puanlar, adet: puanlar.length });
}

// GET /api/yorumlarim — kullanıcının yazdığı tüm yorumlar (en yeni önce)
// Yanıt: { yorumlar: [{film_id, ad, yil, imdb, afis, yonetmen_adi, metin, olusturma, guncelleme}], adet }
async function yorumlarim(req, res) {
  // ⚠️ "silen = false" ŞART: yorum silme YUMUŞAK (yorumSil: silen=true).
  // Bu filtre olmasaydı kullanıcı sildiği yorumu profilinde görürdü.
  const r = await sorgu(
    'SELECT film_id, metin, olusturma, guncelleme FROM yorumlar ' +
    'WHERE kullanici_id = $1 AND silen = false ' +
    'ORDER BY olusturma DESC LIMIT $2',
    [req.kullanici.alt, LISTE_EN_COK]
  );

  const yorumlar = [];
  for (const s of r.rows) {
    const f = filmler.bul(s.film_id);
    if (!f) continue;
    yorumlar.push({
      film_id: f.id, ad: f.ad, yil: f.yil, imdb: f.imdb, imdb_oy: f.imdb_oy,
      afis: f.afis, sanatci: f.sanatci || f.yonetmen_adi || '',
      yonetmen_adi: f.yonetmen_adi || f.sanatci || '',
      tip: f.tip || 'album', tipEtiket: f.tipEtiket || 'Albüm',
      url: f.url || ('album-detay.html?id=' + encodeURIComponent(f.id)),
      metin: s.metin, olusturma: s.olusturma, guncelleme: s.guncelleme,
    });
  }
  res.json({ yorumlar: yorumlar, adet: yorumlar.length });
}

module.exports = {
  puanGetir: puanGetir,
  puanVer: puanVer,
  puanSil: puanSil,
  yorumlariGetir: yorumlariGetir,
  yorumYaz: yorumYaz,
  yorumSil: yorumSil,
  puanladiklarim: puanladiklarim,
  yorumlarim: yorumlarim,
};

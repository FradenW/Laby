// sunucu/uclar/geri-bildirim.js — "Yorum Kutusu" uclari
//
// NE YAPAR: Ana sayfadaki Yorum Kutusu'ndan gelen ziyaretci mesajlarini
//   (oneri / sikayet / ovgu) kaydeder ve YALNIZCA yoneticiye okutur.
//
// KULLANICI KARARI (8 Ekim 2026):
//   - "insanlar sikayet/oneri/iyi yorum yazsin"  -> gonderme HERKESE ACIK
//     (giris sart degil; ad/e-posta opsiyonel)
//   - "ama ben sadece ben goreyim"               -> okuma YALNIZCA yonetici
//
// YONETICI NASIL BELIRLENIR: `kullanicilar.yonetici` sutunu (25 Ekim 2026).
//   ONCEDEN sabit bir kullanici adina bakiliyordu; artik yetki VERIDE.
//   YONETICI_KADI yalnizca GECIS icin duruyor: mevcut kurulumda o ad ilk
//   girişte otomatik olarak `yonetici = true` isaretlenir ve sonrasinda
//   ad degistirse bile yetkisini korur. Ayrintilar: yoneticiMi() altinda.

const crypto = require('crypto');
const vt = require('../veritabani');

// Yönetici, kullanıcı adıyla belirlenir (9 Ekim 2026). Karşılaştırma
// Türkçe-duyarlı, küçük/büyük harf duyarsızdır (kadiMi).
const YONETICI_KADI = 'Fraden';

const MESAJ_EN_UZUN = 2000;
const AD_EN_UZUN = 60;
const HIZ_PENCERE_MS = 60 * 1000;      // 1 dakika
const HIZ_EN_COK = 3;                   // pencere basina en fazla 3 mesaj

// Basit bellek-ici hiz siniri. NA KADAR YETER: tek surec, kucuk trafik.
// Cok surecli bir dagitimda (birden fazla Render instance) bu PAYLASILMAZ ama
// site tek instance calisiyor; spam'in buyuk kismini yine keser.
const sonGonderim = new Map();          // ipHash -> [zaman damgalari]
function hizAsildi(ipHash) {
  const simdi = Date.now();
  const liste = (sonGonderim.get(ipHash) || []).filter((t) => simdi - t < HIZ_PENCERE_MS);
  liste.push(simdi);
  sonGonderim.set(ipHash, liste);
  // Bellek sismesin: eski kayitlari ara ara temizle.
  if (sonGonderim.size > 5000) {
    for (const [k, v] of sonGonderim) {
      if (!v.some((t) => simdi - t < HIZ_PENCERE_MS)) sonGonderim.delete(k);
    }
  }
  return liste.length > HIZ_EN_COK;
}

// ⚠️ IP COZUMU ORTAK MODULE TASINDI (25 Ekim 2026). Eski hal XFF'in ILK
// elemanini okuyordu; o deger istemci tarafindan yazilabildigi icin
// hiz siniri atlatilabiliyordu (bkz. sunucu/ip.js).
const { istemciIp } = require('../ip');

function ipHashla(req) {
  // Ham IP SAKLANMAZ (kullanici istegi: gizlilik). Yalnizca kisa bir hash.
  // JWT_SECRET tuz olarak kullanilir ki hash disaridan tahmin edilemesin.
  const ham = istemciIp(req);
  const tuz = process.env.JWT_SECRET || 'cinemaze';
  return crypto.createHash('sha256').update(tuz + '|' + ham).digest('hex').slice(0, 32);
}

function kadiMi(req, beklenen) {
  const k = (req.kullanici && req.kullanici.kadi) || '';
  return k.toLocaleLowerCase('tr') === String(beklenen).toLocaleLowerCase('tr');
}

// ══════════════════════════════════════════════════════════════════════════
// YETKI ARTIK VERIDE (25 Ekim 2026)
// ══════════════════════════════════════════════════════════════════════════
// ONCEKI HAL: yalnizca sabit kullanici adi karsilastiriliyordu. Sorunlari:
//   a) ad degistirilemez — degisse yonetici erisimi kaybolur,
//   b) adi ilk kapatan yonetici olur,
//   c) ikinci bir yonetici atanamaz.
// YENI SIRA:
//   1) `kullanicilar.yonetici` = true  -> yonetici (asil kaynak),
//   2) DEGILSE ve kullanici adi YONETICI_KADI ise -> yonetici VE sutun
//      kalici olarak isaretlenir (mevcut kurulumu bozmadan gecis).
//      Boylece bu surum canliya ciktigi anda 'Fraden' erisimini kaybetmez;
//      bir kez isaretlendikten sonra ad degistirse bile yetki kalir.
// Sorgu hatasi olursa GUVENLI tarafa duser: yetki YOK.
async function yoneticiMi(req) {
  if (!req.kullanici) return false;
  const id = req.kullanici.alt;
  if (!id) return false;

  try {
    const r = await vt.sorgu('SELECT yonetici FROM kullanicilar WHERE id = $1', [id]);
    const satir = r.rows[0];
    if (!satir) return false;
    if (satir.yonetici) return true;

    // Eski kural: yalnizca ILK isaretlemede (gecis icin).
    if (kadiMi(req, YONETICI_KADI)) {
      await vt.sorgu(
        'UPDATE kullanicilar SET yonetici = true WHERE id = $1 AND yonetici = false',
        [id]);
      return true;
    }
    return false;
  } catch (e) {
    console.log('yoneticiMi: sorgu hatasi — ' + (e && e.message));
    return false;   // guvenli taraf
  }
}

// POST /api/geri-bildirim   {mesaj}
// ⚠️ ARTIK GIRIS ZORUNLU (9 Ekim 2026, kullanici istegi):
// "yorum kutusuna yazan kisinin kullanici adini gormeliyim; o yuzden
//  yazmak isteyen siteye giris yapmali." Bu yuzden:
//   - ad/e-posta alanlari KALDIRILDI (kimligi giris belirler)
//   - kullanici_id ZORUNLU; yonetici listede kullanici adini gorur
async function gonder(req, res) {
  const b = req.body || {};
  const mesaj = String(b.mesaj == null ? '' : b.mesaj).trim();
  const sayfa = b.sayfa == null ? null : String(b.sayfa).trim().slice(0, 200) || null;

  if (mesaj.length < 3) return res.status(400).json({ hata: 'mesaj_cok_kisa' });
  if (mesaj.length > MESAJ_EN_UZUN) return res.status(400).json({ hata: 'mesaj_cok_uzun' });

  const ip = ipHashla(req);
  if (hizAsildi(ip)) return res.status(429).json({ hata: 'cok_sik_gonderdiniz' });

  await vt.sorgu(
    'INSERT INTO geri_bildirim (kullanici_id, mesaj, sayfa, ip_hash) ' +
    'VALUES ($1, $2, $3, $4)',
    [req.kullanici.alt, mesaj, sayfa, ip]
  );

  res.status(201).json({ tamam: true });
}

// GET /api/geri-bildirim  — YALNIZCA YONETICI. En yeni once.
// Kullanici adi JOIN ile gelir (kimligi giris belirledigi icin).
async function listele(req, res) {
  if (!(await yoneticiMi(req))) return res.status(403).json({ hata: 'yetki_yok' });
  const r = await vt.sorgu(
    'SELECT g.id, g.mesaj, g.sayfa, g.okundu, g.olusturma, ' +
    '       k.kadi AS kullanici_adi ' +
    'FROM geri_bildirim g ' +
    'LEFT JOIN kullanicilar k ON k.id = g.kullanici_id ' +
    'ORDER BY g.olusturma DESC LIMIT 500'
  );
  const okunmamis = await vt.sorgu(
    'SELECT COUNT(*)::int AS n FROM geri_bildirim WHERE okundu = false'
  );
  res.json({ mesajlar: r.rows, okunmamis: (okunmamis.rows[0] || { n: 0 }).n });
}

// PATCH /api/geri-bildirim/:id  {okundu: true|false}  — YALNIZCA YONETICI
async function okunduIsaretle(req, res) {
  if (!(await yoneticiMi(req))) return res.status(403).json({ hata: 'yetki_yok' });
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ hata: 'gecersiz_id' });
  const okundu = !!(req.body || {}).okundu;
  await vt.sorgu('UPDATE geri_bildirim SET okundu = $1 WHERE id = $2', [okundu, id]);
  res.json({ tamam: true });
}

// DELETE /api/geri-bildirim/:id  — YALNIZCA YONETICI
async function sil(req, res) {
  if (!(await yoneticiMi(req))) return res.status(403).json({ hata: 'yetki_yok' });
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ hata: 'gecersiz_id' });
  await vt.sorgu('DELETE FROM geri_bildirim WHERE id = $1', [id]);
  res.json({ tamam: true });
}

// GET /api/geri-bildirim/ben-yonetici-miyim  — arayuz kendi gorunumunu kurar
async function benYoneticiMiyim(req, res) {
  res.json({ yonetici: await yoneticiMi(req) });
}

module.exports = {
  gonder: gonder,
  listele: listele,
  okunduIsaretle: okunduIsaretle,
  sil: sil,
  benYoneticiMiyim: benYoneticiMiyim,
  YONETICI_KADI: YONETICI_KADI,
};

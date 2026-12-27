// sunucu/uclar/kimlik.js — Kayit, giris, oturum dogrulama
//
// Uclar:
//   POST /api/kayit   {kullanici_adi, sifre}  -> {jeton, kullanici}
//   POST /api/giris   {kullanici_adi, sifre}  -> {jeton, kullanici}
//   GET  /api/ben     (Bearer)                -> {kullanici}
//
// GUVENLIK KARARLARI:
//   - Giris hatasi hangi alanin yanlis oldugunu SOYLEMEZ. "Kullanici yok"
//     demek, saldirganin gecerli kullanici adlarini tek tek bulmasina
//     (kullanici numaralandirmasi) imkan verir.
//   - Kullanici adi karsilastirmasi tr-kucuk harfle yapilir: "Ahmet" ve
//     "ahmet" ayni hesaptir. Bu yuzden kadi_normal sutunu tutulur.
//   - Basarisiz denemelerde hiz siniri vardir (brute force korumasi).

const { sorgu } = require('../veritabani');
const sifre = require('../sifre');
const jeton = require('../jeton');
const quizMod = require('./quiz');
const labyOrtak = require('./laby-ortak');

// ── Kullanici adi kurallari ──────────────────────────────────────────────
const KADI_EN_AZ = 3;
const KADI_EN_COK = 32;
// Turkce harfler dahil; sadece harf, rakam ve alt cizgi
const KADI_DESENI = /^[a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+$/;

// Turkce "I/ı" tuzagi: normal toLowerCase() "I" harfini "i" yapar ama
// Turkcede "I"nin kucugu "ı"dir. Kullanici "AHMET" yazdigini "ahmet"
// olarak gormek ister. toLocaleLowerCase('tr') bunu dogru yapar.
function normalle(ad) {
  return String(ad).trim().toLocaleLowerCase('tr');
}

function kadiGecerliMi(ad) {
  if (typeof ad !== 'string') return { uygun: false, hata: 'kullanici_adi_gerekli' };
  const t = ad.trim();
  if (t.length < KADI_EN_AZ) return { uygun: false, hata: 'kullanici_adi_kisa' };
  if (t.length > KADI_EN_COK) return { uygun: false, hata: 'kullanici_adi_uzun' };
  if (!KADI_DESENI.test(t)) return { uygun: false, hata: 'kullanici_adi_gecersiz' };
  return { uygun: true, hata: null };
}

// ── Hiz siniri (bellek-ici) ──────────────────────────────────────────────
// Tek sunucu ornegi icin yeterlidir. Cok ornekli (cluster) dagitimda
// Redis gibi ortak bir depo gerekir; su anki olcek icin Map yeterli.
const denemeler = new Map();     // ip -> {sayi, pencereBasi}
const PENCERE_MS = 15 * 60 * 1000;
const EN_COK_DENEME = 20;

function hizSiniriAsildi(ip) {
  const simdi = Date.now();
  const kayit = denemeler.get(ip);

  if (!kayit || simdi - kayit.pencereBasi > PENCERE_MS) {
    denemeler.set(ip, { sayi: 1, pencereBasi: simdi });
    return false;
  }
  kayit.sayi++;
  return kayit.sayi > EN_COK_DENEME;
}

// Eski kayitlari ara ara temizle (bellek sismesin)
setInterval(function () {
  const simdi = Date.now();
  for (const [ip, kayit] of denemeler) {
    if (simdi - kayit.pencereBasi > PENCERE_MS) denemeler.delete(ip);
  }
}, 5 * 60 * 1000).unref();

// ⚠️ IP COZUMU ORTAK MODULE TASINDI (25 Ekim 2026 — OLCULEN ACIK).
// ONCEKI HALI `xff.split(',')[0]` idi; istemci bu basligi serbestce
// doldurabildigi icin her istekte farkli IP uydurup hiz sinirini tamamen
// atlatti (olculdu: 30 deneme -> 0 tane 429; 6 kayit -> 6 hesap).
// Ayrintili gerekce: sunucu/ip.js.
const { istemciIp } = require('../ip');
const ipAl = istemciIp;

const YONETICI_KADI = 'Fraden';

function yoneticiHesapMi(satir) {
  if (!satir) return false;
  if (satir.yonetici) return true;
  return !!(satir.kadi && normalle(satir.kadi) === normalle(YONETICI_KADI));
}

// ── Kayit ────────────────────────────────────────────────────────────────
async function kayit(req, res) {
  if (hizSiniriAsildi(ipAl(req))) {
    return res.status(429).json({ hata: 'cok_fazla_deneme' });
  }

  const govde = req.body || {};
  const ad = govde.kullanici_adi;
  const sif = govde.sifre;

  const adKontrol = kadiGecerliMi(ad);
  if (!adKontrol.uygun) return res.status(400).json({ hata: adKontrol.hata });

  const sifKontrol = sifre.sifreGecerliMi(sif);
  if (!sifKontrol.uygun) {
    return res.status(400).json({ hata: sifKontrol.hata, enAz: sifre.EN_AZ_KARAKTER });
  }

  const kadi = String(ad).trim();
  const kadiNormal = normalle(kadi);

  // Once var mi? (UNIQUE kisiti da korur ama net hata mesaji icin once bakiyoruz)
  const varMi = await sorgu('SELECT id FROM kullanicilar WHERE kadi_normal = $1', [kadiNormal]);
  const ortakVar = await labyOrtak.ortakHesapBul(kadiNormal);
  if (varMi.rows.length || ortakVar) {
    return res.status(409).json({ hata: 'kullanici_adi_alindi' });
  }

  const cinsiyet = labyOrtak.cinsiyetNorm(govde.cinsiyet);
  const hash = await sifre.hashle(sif);

  const yoneticiMi = kadiNormal === normalle(YONETICI_KADI);

  try {
    const sonuc = await sorgu(
      'INSERT INTO kullanicilar (kadi, kadi_normal, sifre_hash, yonetici, cinsiyet) VALUES ($1, $2, $3, $4, $5) RETURNING id, kadi, yonetici, cinsiyet',
      [kadi, kadiNormal, hash, yoneticiMi, cinsiyet]
    );
    const kul = sonuc.rows[0];
    await labyOrtak.hesapSenkronla(kul.kadi, kadiNormal, hash, cinsiyet);
    const t = jeton.uret({ alt: kul.id, kadi: kul.kadi });
    return res.status(201).json({ jeton: t, kullanici: { id: kul.id, kadi: kul.kadi, cinsiyet: kul.cinsiyet || 'notr', yonetici: yoneticiHesapMi(kul) } });
  } catch (e) {
    // Yarış durumu: iki istek ayni anda ayni adi kaydederse UNIQUE patlar
    if (e && e.code === '23505') {
      return res.status(409).json({ hata: 'kullanici_adi_alindi' });
    }
    throw e;
  }
}

// ── Giris ────────────────────────────────────────────────────────────────
async function giris(req, res) {
  if (hizSiniriAsildi(ipAl(req))) {
    return res.status(429).json({ hata: 'cok_fazla_deneme' });
  }

  const govde = req.body || {};
  const ad = govde.kullanici_adi;
  const sif = govde.sifre;

  // Tek bir genel hata mesaji: hangi alanin yanlis oldugu belli olmasin.
  const GENEL_HATA = { hata: 'kullanici_adi_veya_sifre_hatali' };

  if (typeof ad !== 'string' || typeof sif !== 'string') {
    return res.status(400).json(GENEL_HATA);
  }

  const kadiNorm = normalle(ad);
  const sonuc = await sorgu(
    'SELECT id, kadi, sifre_hash, yonetici, COALESCE(cinsiyet, \'notr\') AS cinsiyet FROM kullanicilar WHERE kadi_normal = $1',
    [kadiNorm]
  );

  let kul = sonuc.rows[0] || null;
  if (!kul) {
    // Ortak Laby hesabini kontrol et — baska bir Laby sitesinden kayit olduysa otomatik giris!
    const ortak = await labyOrtak.ortakHesapBul(kadiNorm);
    if (!ortak) {
      await sifre.dogrula(sif, 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
      return res.status(401).json(GENEL_HATA);
    }
    const ortakDogru = await sifre.dogrula(sif, ortak.sifre_hash);
    if (!ortakDogru) return res.status(401).json(GENEL_HATA);
    kul = await labyOrtak.yerelKullaniciSagla(ortak.kadi, kadiNorm, ortak.sifre_hash, ortak.cinsiyet);
  } else {
    const dogru = await sifre.dogrula(sif, kul.sifre_hash);
    if (!dogru) return res.status(401).json(GENEL_HATA);
    labyOrtak.hesapSenkronla(kul.kadi, kadiNorm, kul.sifre_hash, kul.cinsiyet).catch(function () {});
  }

  const t = jeton.uret({ alt: kul.id, kadi: kul.kadi });
  return res.json({ jeton: t, kullanici: { id: kul.id, kadi: kul.kadi, cinsiyet: labyOrtak.cinsiyetNorm(kul.cinsiyet), yonetici: yoneticiHesapMi(kul) } });
}

// ── Jeton dogrulama ──────────────────────────────────────────────────────
async function ben(req, res) {
  // Buraya kimlik ara katmanindan gecerek gelinir; req.kullanici doludur.
  // `pro` alani ISTEMCIYE doner: arayuz Pro ozelliklerini buna gore acar.
  // Yine de asil kapi SUNUCUDA (robot kotasi, bkz. robot.js) — istemci
  // bayragi taklit etse bile sunucu kendi kararini verir.
  const kul = await sorgu(
    'SELECT id, kadi, kadi_normal, olusturma, pro, pro_bitis, rozet, avatar, COALESCE(cinsiyet, \'notr\') AS cinsiyet, yonetici, xp, quiz_seri FROM kullanicilar WHERE id = $1',
    [req.kullanici.alt]
  );
  if (!kul.rows.length) return res.status(401).json({ hata: 'oturum_yok' });
  const r = kul.rows[0];
  const [izR, labyProAktif, ortakH] = await Promise.all([
    sorgu('SELECT COUNT(*)::int AS n FROM izlenenler WHERE kullanici_id = $1', [r.id]).catch(function () { return { rows: [] }; }),
    labyOrtak.labyProAktifMi(r.kadi_normal || normalle(r.kadi)),
    labyOrtak.ortakHesapBul(r.kadi_normal || normalle(r.kadi)),
  ]);
  let cinsiyet = labyOrtak.cinsiyetNorm((ortakH && ortakH.cinsiyet) || r.cinsiyet);
  if (ortakH && ortakH.cinsiyet && ortakH.cinsiyet !== r.cinsiyet) {
    sorgu('UPDATE kullanicilar SET cinsiyet = $1 WHERE id = $2', [cinsiyet, r.id]).catch(function () {});
  }
  const izlenenSayi = (izR.rows[0] && izR.rows[0].n) || 0;
  const proAktif = labyProAktif || (!!r.pro && (!r.pro_bitis || new Date(r.pro_bitis) > new Date()));
  const quizSeviye = quizMod.seviyeHesapla(r.xp || 0, quizMod.siteAnahtari(), cinsiyet);
  return res.json({
    kullanici: { id: r.id, kadi: r.kadi, cinsiyet: cinsiyet, pro: proAktif, labyPro: labyProAktif, proBitis: r.pro_bitis || null,
      rozet: r.rozet || 'yok', avatar: r.avatar || 'otomatik', izlenenSayi: izlenenSayi,
      xp: quizSeviye.xp, level: quizSeviye.level, levelAd: quizSeviye.levelAd,
      seviyeIciXp: quizSeviye.seviyeIciXp, sonrakiSeviyeXp: quizSeviye.sonrakiSeviyeXp,
      yuzde: quizSeviye.yuzde, quizSeri: Number(r.quiz_seri) || 0, yonetici: yoneticiHesapMi(r) },
  });
}

// ── Rozet secimi (12 Ekim 2026) ───────────────────────────────────────────
// POST /api/rozet  { rozet: 'tac' }
// Kullanicinin HERKESE ACIK gorunecek rozeti (yorumlarda, listelerde,
// profilde). Secim pro.html'de; burada DB'ye yazilir.
//
// ⚠️ DOGRULAMA SUNUCUDA:
//   - rozet, bilinen 8 degerden biri olmali (keyfi yazi YOK)
//   - 'yok' disinda rozet icin Pro uyelik SART (ucretsiz `yok` secebilir)
async function rozetSec(req, res) {
  const GECERLI = ['yok', 'gamepad', 'kilic', 'platin', 'yildirim', 'zar', 'kalkan', 'piksel',
    'tac', 'elmas', 'yildiz', 'oyun', 'sinema', 'spot', 'film', 'parilti', 'diva', 'femme', 'baron', 'efendi', 'kralice', 'yildiz_k', 'kral', 'lord', 'valkyrie', 'sirene', 'sovalye', 'komutan', 'ilham', 'maestro', 'rockstar'];
  const govde = req.body || {};
  const rozet = typeof govde.rozet === 'string' ? govde.rozet.trim() : '';
  if (!GECERLI.includes(rozet)) {
    return res.status(400).json({ hata: 'gecersiz_rozet' });
  }

  if (rozet !== 'yok') {
    const kul = await sorgu('SELECT kadi, kadi_normal, pro, pro_bitis, yonetici FROM kullanicilar WHERE id = $1',
      [req.kullanici.alt]);
    const r = kul.rows[0];
    const labyPro = r ? await labyOrtak.labyProAktifMi(r.kadi_normal || normalle(r.kadi)) : false;
    const proAktif = labyPro || !!(r && r.pro && (!r.pro_bitis || new Date(r.pro_bitis) > new Date()));
    if (!proAktif && !yoneticiHesapMi(r)) return res.status(403).json({ hata: 'pro_gerekli' });
  }

  await sorgu('UPDATE kullanicilar SET rozet = $1 WHERE id = $2', [rozet, req.kullanici.alt]);
  return res.json({ rozet: rozet });
}

// ── Hesap silme (25 Ekim 2026) ───────────────────────────────────────────
// DELETE /api/hesap  { sifre, onay: 'SIL' }
//
// NEDEN GEREKLI — iki zorunluluk birden:
//   1) GOOGLE PLAY: hesap oluşturulabilen uygulamalarda "hesabını sil"
//      yolu hem uygulama içinde hem de WEB'den erişilebilir olmalıdır;
//      bu olmadan Play başvurusu reddedilebilir.
//   2) KVKK/GDPR: veri sahibi silme hakkı.
//   Eski metin "yorum kutusuna yaz" diyordu; yorum kutusu GİRİŞ İSTER,
//   yani hesabı silmek isteyen kişi tam da bıraktığı hesaba girmek zorunda
//   kalıyordu. Bu uç o çıkmazı kapatır.
//
// NEDEN ŞİFRE TEKRAR İSTENİR: oturum jetonu çalınmışsa (XSS, paylaşılan
// cihaz) saldırgan tek istekle hesabı silemesin. `onay` alanı yanlış tıkla
// silmeyi engeller; arayüz zaten yazdırır ama SUNUCU da doğrular.
//
// NEDEN CASCADE YETERLİ: listeler, liste_filmler, puanlar, yorumlar,
// liste_begeniler ve play_satinalmalar `ON DELETE CASCADE`; geri_bildirim
// `ON DELETE SET NULL` (mesaj kalır, kim bağlantısı kopar). Yani tek
// DELETE yeterli, elle alt tablo temizliği YOK.
//
// ⚠️ SİLİNEN HESABIN PLAY SATIN ALMASI: `play_satinalmalar` satırı da
// gider. Aynı Play hesabıyla yeni bir GameLaby hesabı açılıp satın alma
// jetonu yeniden gönderilirse Pro yeniden açılır — bu DOĞRU davranış:
// ödeme Google'da duruyor, kullanıcı ödediği şeyi kaybetmemeli.
// ⚠️ TÜRKÇE I/İ TUZAĞI: kullanıcı "SİL" de yazabilir "SIL" de. Türkçe
// küçük harfe çeviride 'I' → 'ı' olur (noktasız), yani `normalle('SIL')`
// 'sıl' verir ve 'sil' ile EŞLEŞMEZ. Bu yüzden dört harfi de (I, İ, ı, i)
// aynı sayan bir sadeleştirme kullanıyoruz.
function onaySadelestir(metin) {
  return String(metin == null ? '' : metin)
    .trim().replace(/[İIıi]/g, 'i').toLowerCase();
}
const ONAY_METNI = 'sil';

async function hesapSil(req, res) {
  const ip = ipAl(req);
  if (hizSiniriAsildi(ip)) return res.status(429).json({ hata: 'cok_fazla_deneme' });

  const b = req.body || {};
  const sif = typeof b.sifre === 'string' ? b.sifre : '';
  const onay = onaySadelestir(b.onay);

  if (!sif) return res.status(400).json({ hata: 'sifre_gerekli' });
  if (onay !== ONAY_METNI) return res.status(400).json({ hata: 'onay_gerekli' });

  const id = req.kullanici.alt;
  let kul;
  try {
    const r = await sorgu('SELECT id, sifre_hash FROM kullanicilar WHERE id = $1', [id]);
    kul = r.rows[0];
  } catch (e) {
    console.log('hesapSil: sorgu — ' + (e && e.message));
    return res.status(500).json({ hata: 'sorgu_hatasi' });
  }
  if (!kul) return res.status(404).json({ hata: 'kullanici_bulunamadi' });

  let dogru;
  try { dogru = await sifre.dogrula(sif, kul.sifre_hash); }
  catch (e) { dogru = false; }
  if (!dogru) return res.status(403).json({ hata: 'sifre_hatali' });

  try {
    await sorgu('DELETE FROM kullanicilar WHERE id = $1', [id]);
  } catch (e) {
    console.log('hesapSil: silme — ' + (e && e.message));
    return res.status(500).json({ hata: 'silme_hatasi' });
  }

  // Aynı IP'de tekrar deneme için sayacı sıfırlama YOK: silme de bir
  // kimlik doğrulama denemesidir, sınır aynı kalsın.
  return res.json({ tamam: true });
}


// ── Cinsiyet tercihi (erkek | kadin | notr) ─────────────────────────────
async function cinsiyetSec(req, res) {
  const ham = req.body && typeof req.body.cinsiyet === 'string' ? req.body.cinsiyet.trim().toLowerCase() : '';
  if (!['erkek', 'kadin', 'notr'].includes(ham)) {
    return res.status(400).json({ hata: 'gecersiz_cinsiyet' });
  }
  const kulR = await sorgu('SELECT kadi, kadi_normal, sifre_hash, xp FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
  if (!kulR.rows.length) return res.status(404).json({ hata: 'kullanici_bulunamadi' });
  const r = kulR.rows[0];
  await sorgu('UPDATE kullanicilar SET cinsiyet = $1 WHERE id = $2', [ham, req.kullanici.alt]);
  await labyOrtak.hesapSenkronla(r.kadi, r.kadi_normal, r.sifre_hash, ham);
  await labyOrtak.cinsiyetGuncelle(r.kadi_normal, ham);
  const quizSeviye = quizMod.seviyeHesapla(r.xp || 0, quizMod.siteAnahtari(), ham);
  return res.json({ cinsiyet: ham, levelAd: quizSeviye.levelAd });
}

module.exports = {
  cinsiyetSec: cinsiyetSec,
  kayit: kayit,
  giris: giris,
  ben: ben,
  rozetSec: rozetSec,
  hesapSil: hesapSil,
  normalle: normalle,
};

// sunucu/sifre.js — Sifre hash'leme ve dogrulama
//
// NEDEN scrypt, bcrypt DEGIL: bcrypt native derleme gerektirir (node-gyp).
// Render gibi barindirma ortamlarinda derleme basarisiz olabilir ve
// dagitim kirilir. Node'un yerlesik crypto.scrypt'i sifir bagimlilikla
// ayni isi yapar — scrypt zaten bellek-zor bir KDF'dir ve bcrypt'ten
// daha gucludur.
//
// HASH BICIMI:  scrypt$N$r$p$<tuz-b64>$<anahtar-b64>
//   Ornek: scrypt$16384$8$1$k3Jh...$9f2a...
//
// Parametreler hash string'inin ICINDE tasinir. Bu onemli: ileride N
// degerini yukseltseniz bile ESKI kayitlar kendi parametreleriyle
// dogrulanmaya devam eder. Parametreleri koda gomersek, guclendirme
// yaptigimizda tum eski sifreler gecersiz olurdu.
//
// NEDEN tuz (salt): ayni sifreyi kullanan iki kullanicinin hash'i farkli
// olsun diye. Tuz olmadan, hash'lere bakan biri hangi kullanicilarin ayni
// sifreyi kullandigini gorur ve ortak sozluk saldirisi kolaylasir.

const crypto = require('crypto');

// scrypt parametreleri (RFC 7914 onerileri).
// N: CPU/bellek maliyeti (2^14 = 16384). Yuksek = guclu ama yavas.
// r: blok boyutu. p: paralelleme.
const N = 16384;
const r = 8;
const p = 1;
const ANAHTAR_UZUNLUK = 64;   // 64 bayt = 512 bit
const TUZ_UZUNLUK = 16;

// Sifre icin makul sinirlar.
// UST SINIR ONEMLI: scrypt sifre uzunluguna gore bellek ayirir. Sinirsiz
// sifre kabul etmek, saldirganin 10 MB'lik bir sifre gonderip sunucuyu
// kilitlemesine (DoS) imkan verir.
const EN_AZ_KARAKTER = 8;
const EN_COK_KARAKTER = 200;

function scryptAsync(sifre, tuz, uzunluk) {
  return new Promise(function (cozumle, reddet) {
    crypto.scrypt(sifre, tuz, uzunluk, { N: N, r: r, p: p }, function (hata, anahtar) {
      if (hata) return reddet(hata);
      cozumle(anahtar);
    });
  });
}

// Sifreyi hash'ler.  -> "scrypt$16384$8$1$<tuz>$<anahtar>"
async function hashle(sifre) {
  const tuz = crypto.randomBytes(TUZ_UZUNLUK);
  const anahtar = await scryptAsync(sifre, tuz, ANAHTAR_UZUNLUK);
  return ['scrypt', N, r, p, tuz.toString('base64'), anahtar.toString('base64')].join('$');
}

// Sifreyi saklanan hash ile karsilastirir. -> boolean
//
// GUVENLIK: karsilastirma crypto.timingSafeEqual ile yapilir. Normal
// "===" karsilastirmasi ilk farkli baytta durur ve gecen sureye bakilarak
// hash tahmin edilebilir (zamanlama saldirisi). timingSafeEqual her zaman
// ayni surede karsilastirir.
async function dogrula(sifre, saklanan) {
  try {
    if (typeof saklanan !== 'string') return false;
    const parcalar = saklanan.split('$');
    if (parcalar.length !== 6) return false;
    const [algoritma, nStr, rStr, pStr, tuzB64, anahtarB64] = parcalar;
    if (algoritma !== 'scrypt') return false;

    const n = parseInt(nStr, 10), rr = parseInt(rStr, 10), pp = parseInt(pStr, 10);
    if (!Number.isFinite(n) || !Number.isFinite(rr) || !Number.isFinite(pp)) return false;

    const tuz = Buffer.from(tuzB64, 'base64');
    const beklenen = Buffer.from(anahtarB64, 'base64');

    // Kayittaki parametrelerle yeniden hesapla (ileri uyumluluk icin).
    const hesaplanan = await new Promise(function (cozumle, reddet) {
      crypto.scrypt(sifre, tuz, beklenen.length, { N: n, r: rr, p: pp }, function (hata, anahtar) {
        if (hata) return reddet(hata);
        cozumle(anahtar);
      });
    });

    if (hesaplanan.length !== beklenen.length) return false;
    return crypto.timingSafeEqual(hesaplanan, beklenen);
  } catch (e) {
    // Bozuk hash kaydi: dogrulama basarisiz say (cokme yok).
    return false;
  }
}

// Sifre kurallarina uyuyor mu? -> { uygun: boolean, hata: string|null }
function sifreGecerliMi(sifre) {
  if (typeof sifre !== 'string') return { uygun: false, hata: 'sifre_gerekli' };
  if (sifre.length < EN_AZ_KARAKTER) {
    return { uygun: false, hata: 'sifre_kisa' };   // en az 8 karakter
  }
  if (sifre.length > EN_COK_KARAKTER) {
    return { uygun: false, hata: 'sifre_uzun' };
  }
  return { uygun: true, hata: null };
}

module.exports = {
  hashle: hashle,
  dogrula: dogrula,
  sifreGecerliMi: sifreGecerliMi,
  EN_AZ_KARAKTER: EN_AZ_KARAKTER,
  EN_COK_KARAKTER: EN_COK_KARAKTER,
};

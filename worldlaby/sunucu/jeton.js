// sunucu/jeton.js — Oturum jetonu (JWT, HS256)
//
// NEDEN COOKIE DEGIL JWT: Site ileride Play Store icin Capacitor ile
// sarmalandiginda sayfa "https://localhost" altinda, API ise
// "https://musiclaby.onrender.com" altinda calisir — yani cross-origin.
// Ucuncu taraf cerezler (SameSite=None) mobil WebView'lerde giderek
// guvenilmez hale geliyor ve iOS ITP tarafindan engelleniyor.
// "Authorization: Bearer" basligi origin'den bagimsiz calisir.
//
// NEDEN jsonwebtoken PAKETI YOK: HS256 imzalama, Node'un yerlesik
// crypto.createHmac'i ile 20 satirda yapilir. Bir bagimlilik eksik olur,
// bakim yuzeyi kucuk kalir.
//
// JETON YAPISI:  <base64url(header)>.<base64url(payload)>.<base64url(imza)>

const crypto = require('crypto');

// JWT_SECRET ortam degiskeninden gelir. YOKSA SUNUCU BASLAMAZ —
// sabit bir yedek anahtar kullanmak, herkesin jeton uretebilmesi demektir.
const SIRA = process.env.JWT_SECRET;

if (!SIRA) {
  console.error('');
  console.error('HATA: JWT_SECRET tanimli degil.');
  console.error('  .env dosyasina sunu ekleyin:');
  console.error('    JWT_SECRET=' + crypto.randomBytes(48).toString('base64url'));
  console.error('');
  console.error('  Bu anahtar olmadan kimlik dogrulama guvenli degildir;');
  console.error('  sunucu bilerek baslatilmadi.');
  process.exit(1);
}

// Jeton suresi: 30 gun.
// Neden 30: mobil uygulamada her acilista sifre sormak kotu deneyim.
// Suresi dolunca istemci sessizce cikis yapar ve giris ekranina doner.
const SURE_SANIYE = 30 * 24 * 60 * 60;

function base64url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlCoz(metin) {
  // base64url -> base64 (doldurma geri eklenir)
  let s = String(metin).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64');
}

function imzala(veri) {
  return base64url(crypto.createHmac('sha256', SIRA).update(veri).digest());
}

// Jeton uret. yuk: { alt: <kullanici id>, kadi: <gorunen ad> }
function uret(yuk) {
  const simdi = Math.floor(Date.now() / 1000);
  const govde = {
    alt: yuk.alt,
    kadi: yuk.kadi,
    iat: simdi,
    exp: simdi + SURE_SANIYE,
  };
  const baslik = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const icerik = base64url(JSON.stringify(govde));
  const imza = imzala(baslik + '.' + icerik);
  return baslik + '.' + icerik + '.' + imza;
}

// Jetonu dogrula. Gecerliyse yuk'u doner, degilse null.
function dogrula(jeton) {
  try {
    if (typeof jeton !== 'string') return null;
    const parcalar = jeton.split('.');
    if (parcalar.length !== 3) return null;
    const [baslik, icerik, imza] = parcalar;

    // 1) Imzayi dogrula (once bu — yuk'e guvenmeden once kaynagini kanitla)
    const beklenen = imzala(baslik + '.' + icerik);
    const a = Buffer.from(imza);
    const b = Buffer.from(beklenen);
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;

    // 2) Yuk'u coz
    const govde = JSON.parse(base64urlCoz(icerik).toString('utf8'));

    // 3) Suresi dolmus mu?
    const simdi = Math.floor(Date.now() / 1000);
    if (typeof govde.exp !== 'number' || govde.exp < simdi) return null;

    return { alt: govde.alt, kadi: govde.kadi };
  } catch (e) {
    return null;
  }
}

// "Authorization: Bearer <jeton>" basligindan jetonu cikarir
function basliktanAl(req) {
  const h = req.headers && (req.headers.authorization || req.headers.Authorization);
  if (!h || typeof h !== 'string') return null;
  const m = /^Bearer\s+(.+)$/i.exec(h.trim());
  return m ? m[1].trim() : null;
}

module.exports = {
  uret: uret,
  dogrula: dogrula,
  basliktanAl: basliktanAl,
  SURE_SANIYE: SURE_SANIYE,
};

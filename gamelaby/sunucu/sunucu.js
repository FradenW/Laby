// sunucu/sunucu.js — GameLaby uygulama sunucusu
//
// NE YAPAR: Iki isi birlikte yapar.
//   1) Statik dosyalari servis eder (index.html, veriler.js, resimler/...)
//   2) /api/* altinda kayit, giris ve liste uclarini calistirir
//
// NEDEN GEREKLI: Site onceden tamamen statiktir; Live Server yalnizca dosya
// gonderir, kod CALISTIRMAZ. Kayit/liste ozelligi icin istek alip veritabani
// ile konusan bir katman sart.
//
// CALISTIRMA: node sunucu/sunucu.js      (veya: npm run basla)
//
// GUVENLIK NOTU: Statik servis, kok dizini oldugu gibi acar. Ama kok dizinde
// gelistirme araclari (_kare_uret.js gibi) ve kaynak kod (sunucu/) duruyor.
// Bunlar ENGELLENIR — asagidaki ENGELLI listesine bak.

const path = require('path');
const fs = require('fs');
const express = require('express');

// .env dosyasini yukle (DATABASE_URL, JWT_SECRET, PORT...)
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const KOK = path.join(__dirname, '..');   // proje kok dizini (statik dosyalar burada)
const PORT = process.env.PORT || 3000;

const app = express();
app.disable('x-powered-by');

// ── Govde ayristirma ─────────────────────────────────────────────────────
// Liste aciklamasi 2000 karakter olabilir; varsayilan 100 KB sinirini
// kucultup DoS yuzeyini daraltiyoruz.
app.use(express.json({ limit: '64kb' }));
// Form-encoded govde: geriye uyumluluk icin duruyor (eski istemciler ve
// ileride form tabanli uclar). Ust sinir JSON ile ayni: DoS yuzeyi dar.
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

// ── Guvenlik basliklari ──────────────────────────────────────────────────
// helmet paketi kullanilmadi: tek islev icin 4 satir yeterli, bagimlilik
// eklemeye gerek yok.
//
// Referrer-Policy: 'same-origin' DEGIL 'strict-origin-when-cross-origin'.
// ONEMLI: YouTube fragmanlari (iframe) referrer bilgisi olmadan oynatilmaz.
// 'same-origin' secilirse tarayici youtube-nocookie.com'a referrer GONDERMEZ
// ve YouTube "Video player configuration error" hatasi verir. Site canliya
// alindiginda fragmanlar bu yuzden acilmamisti.
// 'strict-origin-when-cross-origin' ayni origin icin tam yolu, capraz
// origin icin yalnizca alan adini gonderir — guvenli VE YouTube uyumlu.
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  // ── HSTS (25 Ekim 2026) ────────────────────────────────────────────────
  // NEDEN: sifreler ve oturum jetonlari HTTPS uzerinden gidiyor. HSTS
  // olmadan tarayici bir kez `http://` deneyebilir; o istek agda duz metin
  // olarak gorulur (ortadaki adam saldirisina acik). Render zaten 301 ile
  // HTTPS'e yonlendiriyor ama HSTS bunu TARAYICIYA hatirlatir: 6 ay boyunca
  // bu alan adina http istegi hic yapilmaz.
  //
  // ⚠️ includeSubDomains YOK: ileride baska bir alt alan adi (ornegin
  // www veya bir API) HTTPS olmadan calisirsa site komple erisilemez olurdu.
  // ⚠️ `preload` YOK: preload listesine girmek geri alinamaz.
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000'); // 180 gun
  }

  // Tarayiciya "kamera/mikrofon/konum kullanmiyorum" demek; izin isteyen
  // kotu niyetli ucuncu taraf betiklere karsi ek katman.
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  next();
});

// ── Statik dosya koruması ────────────────────────────────────────────────
// Kok dizin oldugu gibi acildigi icin bazi yollar KAPATILMALI:
//   _*.js / _*.txt / _*.json -> kare uretme, tarama, denetim araclari
//   sunucu/                  -> API kaynak kodu, .env okuma yollari
//   .git/                    -> tum gecmis
//   node_modules/            -> bagimliliklar
//   .env                     -> SIRLAR
//   *.yedek-*                -> eski kopyalar
//
// NEDEN: Bu dosyalar tarayicidan indirilirse hem kaynak kod sizar hem
// .env gibi sirlar aciga cikabilir. Engel burada, statik servisten ONCE.
const YASAKLI = [
  /^\/sunucu(\/|$)/i,
  /^\/node_modules(\/|$)/i,
  /^\/\.git(\/|$)/i,
  /^\/extensions(\/|$)/i,
  /^\/GameLaby(\/|$)/i,        // eski/terk edilmis kopya klasoru (engellenir)
  /^\/cinamaze2(\/|$)/i,
  /^\/_/i,                    // /_kare_uret.js, /_kare_gecici/... ve tum _* yollari
  /\/_/i,                     // alt klasorlerde de _* dosyalari engellensin
  /^\/\.env($|\.)/i,
  /\.env$/i,
  /\.yedek/i,
  /(^|\/)\.gitignore$/i,
  /(^|\/)package(-lock)?\.json$/i,
  /(^|\/)\.gitattributes$/i,
];

app.use(function (req, res, next) {
  const yol = decodeURIComponent(req.path);
  for (const kalip of YASAKLI) {
    if (kalip.test(yol)) {
      return res.status(404).type('text/plain').send('Bulunamadi');
    }
  }
  next();
});

// ── Yerel veritabani dosyasi HTTP'den ERISILEMEZ ────────────────────────
// `gamelaby-yerel-db.json` kok dizinde duruyor (sunucu/yerel-db.js yazar).
// Statik servis onu indirmeye calisirsa kullanicilar / sifre hash'leri
// diske dokulmus olur. `YASAKLI` listesi `_*` ve `.env` desenlerini
// engelliyor ama bu dosya o desenlere UYMUYOR — ayri kural sart.
// (Sifreler scrypt ile hash'li; yine de kimseye servis edilmemeli.)
app.use(function (req, res, next) {
  if (/gamelaby-yerel-db/i.test(req.path)) {
    return res.status(404).type('text/plain').send('Bulunamadi');
  }
  next();
});

// ── Yerel DB yedegi: her YAZMA isteginden sonra ─────────────────────────
// Sadece pg-mem (yerel) modunda calisir; canlida aninda doner.
// Yanit GONDERILDIKTEN sonra cagrilir: yedek yazimi kullaniciyi bekletmez.
app.use(function (req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  res.on('finish', function () {
    if (res.statusCode < 400) {
      try { require('./veritabani').yedekPlanla(); } catch (_) {}
    }
  });
  next();
});

// ── API uclari ───────────────────────────────────────────────────────────
// Sunucu ayakta mi? (Render gibi servislerde "soguk baslangic" ping'i icin.)
app.get('/api/saglik', function (req, res) {
  res.json({ tamam: true, zaman: new Date().toISOString() });
});

// Kimlik: kayit, giris, oturum dogrulama
const kimlik = require('./uclar/kimlik');
const listeler = require('./uclar/listeler');
const puanlar = require('./uclar/puanlar');
const izlenenler = require('./uclar/izlenenler');
const quiz = require('./uclar/quiz');
const labyOrtak = require('./uclar/laby-ortak');
const posterler = require('./uclar/poster');
const filmler = require('./filmler');
const oyuncular = require('./oyuncular');
const vizyon = require('./vizyon');
const fiyatlar = require('./fiyatlar');
const { zorunluKimlik, istegeBagliKimlik } = require('./ara-katman/kimlik');

app.post('/api/kayit', sarmala(kimlik.kayit));
app.post('/api/giris', sarmala(kimlik.giris));
app.get('/api/ben', zorunluKimlik, sarmala(kimlik.ben));
// Rozet secimi: herkese acik gorunen isaret (12 Ekim 2026)
app.post('/api/rozet', zorunluKimlik, sarmala(kimlik.rozetSec));
app.post('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
app.put('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
// Oynadim takibi & evrimlesen karakter avatari
app.get('/api/izlediklerim', zorunluKimlik, sarmala(izlenenler.izlediklerim));
app.get('/api/filmler/:filmId/izledim', istegeBagliKimlik, sarmala(izlenenler.izlendiDurum));
app.post('/api/filmler/:filmId/izledim', zorunluKimlik, sarmala(izlenenler.izlendiDegistir));
app.post('/api/avatar', zorunluKimlik, sarmala(izlenenler.avatarSec));
// Gunluk 5 soruluk quiz + XP & seviye sistemi
app.get('/api/quiz/bugun', istegeBagliKimlik, sarmala(quiz.bugun));
app.post('/api/quiz/cevap', istegeBagliKimlik, sarmala(quiz.cevapla));
app.get('/api/quiz/liderlik', sarmala(quiz.liderlik));
// Ortak Laby hesabi, toplam seviye, SSO & Laby Pro
app.use('/api/laby', labyOrtak.corsAraKatman);
app.post('/api/laby/kayit', sarmala(labyOrtak.labyKayit));
app.post('/api/laby/giris', sarmala(labyOrtak.labyGiris));
app.get('/api/laby/hesap', zorunluKimlik, sarmala(labyOrtak.labyHesap));
app.post('/api/laby/cinsiyet', zorunluKimlik, sarmala(labyOrtak.labyCinsiyet));
app.post('/api/laby/sso-olustur', zorunluKimlik, sarmala(labyOrtak.ssoOlustur));
app.post('/api/laby/sso-giris', sarmala(labyOrtak.ssoGiris));
// Pro alternatif poster secimi (Letterboxd tarzi)
app.get('/api/poster/secenekler/:filmId', sarmala(posterler.secenekler));
app.get('/api/poster/benim', zorunluKimlik, sarmala(posterler.benimPosterlerim));
app.put('/api/poster/:filmId', zorunluKimlik, sarmala(posterler.posterSec));
app.delete('/api/poster/:filmId', zorunluKimlik, sarmala(posterler.posterSifirla));
// Hesap silme (25 Ekim 2026): Google Play "hesap silme" sarti + KVKK/GDPR.
// Sifre + 'SIL' onayi ister; alt tablolar CASCADE ile birlikte gider.
app.delete('/api/hesap', zorunluKimlik, sarmala(kimlik.hesapSil));

// ── Pro satin alma: YALNIZCA Google Play (25 Ekim 2026) ──────────────────
// ⚠️ WEB ODEMESI KALDIRILDI. iyzico ve PayTR uclari (ve sunucu/odeme.js)
// artik YOK: site kart bilgisi istemez, odeme sayfasina yonlendirmez.
// Satin alma Android uygulamasinda Play Faturalandirma ile yapilir; buradaki
// uc, uygulamadan gelen `purchaseToken`i Google'a sorar.
//
// Pro'nun TEK kaynagi `kullanicilar.pro`dur. Onu yazan yer de tek:
// sunucu/play.js → dogrula (Google `purchased`/`ACTIVE` dedikten sonra).
// durum: herkese acik (uygulama "kurulu mu, hangi urunler" diye sorar).
const play = require('./play');
app.get('/api/play/durum', sarmala(play.durum));
app.post('/api/play/dogrula', zorunluKimlik, sarmala(play.dogrula));

// ── Listeler ─────────────────────────────────────────────────────────────
// Dikkat: '/api/listelerim' ile '/api/listeler/:id' AYRI yollardir.
// 'listelerim' tek kelime oldugu icin :id ile catismaz.
app.get('/api/listelerim', zorunluKimlik, sarmala(listeler.listelerim));
app.post('/api/listeler', zorunluKimlik, sarmala(listeler.listeOlustur));
// Liste goruntuleme: kimlik ISTEGE BAGLI. Gizli listeyi sahibi gorebilsin,
// baskasi 404 alsin diye jeton varsa okunur, yoksa da devam edilir.
app.get('/api/listeler/:id', istegeBagliKimlik, sarmala(listeler.listeGetir));
app.patch('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeGuncelle));
app.delete('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeSil));
app.post('/api/listeler/:id/filmler', zorunluKimlik, sarmala(listeler.filmEkle));
app.delete('/api/listeler/:id/filmler/:filmId', zorunluKimlik, sarmala(listeler.filmCikar));
app.put('/api/listeler/:id/sira', zorunluKimlik, sarmala(listeler.siraGuncelle));

// Begeni: TEK UC, IKI IS (bkz. listeler.js → begeniDegistir).
// Begeni yoksa ekler, varsa kaldirir. Istemci durumu bilmek zorunda kalmaz.
app.post('/api/listeler/:id/begeni', zorunluKimlik, sarmala(listeler.begeniDegistir));

// ── Kesfet ve film listesi ───────────────────────────────────────────────
// Kesfet: kimlik ISTEGE BAGLI. NEDEN: giris yapmamis ziyaretci de listeyi
// gorebilmeli; ama giris yapmissa "bu listeyi ben begendim mi" bilgisi
// donmeli ki buton dolu gorunsun.
app.get('/api/kesfet', istegeBagliKimlik, sarmala(listeler.kesfet));
app.get('/api/kullanicilar/:kadi/listeler', sarmala(listeler.kullaniciListeleri));

// ── Puanlama ve yorumlar ─────────────────────────────────────────────────
// Okuma uclari ISTEGE BAGLI kimlik kullanir: giris yapmamis ziyaretci de
// ortalama puani ve yorumlari gorebilmeli ("benim" alani null doner).
// Yazma uclari zorunlu kimlik ister.
app.get('/api/filmler/:filmId/puan', istegeBagliKimlik, sarmala(puanlar.puanGetir));
app.put('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanVer));
app.delete('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanSil));

app.get('/api/filmler/:filmId/yorumlar', istegeBagliKimlik, sarmala(puanlar.yorumlariGetir));
app.put('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumYaz));
app.delete('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumSil));

// ── Profil listeleri (4 Ekim 2026) ───────────────────────────────────────
// Kullanicinin KENDI etkinligi: "kullanici olusturmasa bile puanladigi
// filmler, yorumlarim ve begendigim listeler" (kullanici istegi).
//
// NEDEN ZORUNLU KIMLIK (istegeBagliKimlik DEGIL): bunlar "kendi verim"
// uclari — kimlik yoksa gosterilecek veri de yok. 401 dogru davranistir.
// Veri zaten `req.kullanici.alt` ile filtreli; baskasinin verisi sizmaz.
app.get('/api/puanladiklarim', zorunluKimlik, sarmala(puanlar.puanladiklarim));
app.get('/api/yorumlarim', zorunluKimlik, sarmala(puanlar.yorumlarim));
app.get('/api/begendigim-listeler', zorunluKimlik, sarmala(listeler.begendigimListeler));

// ── Yapay zeka rehberi ───────────────────────────────────────────────────
// Kimlik GEREKMEZ: "dileyen kullanici sorabilir" (kullanici karari).
// Kotuye kullanima karsi hiz siniri robot.js icinde (dakikada 6 soru).
// Anahtar tanimli degilse durum.hazir=false doner ve arayuz dugmeyi gostermez.
const robot = require('./robot');
app.get('/api/robot/durum', sarmala(robot.durum));
app.post('/api/robot', istegeBagliKimlik, sarmala(robot.sor));

// ── Yorum Kutusu (geri bildirim) ─────────────────────────────────────────
// GONDERME giris GEREKTIRIR (9 Ekim 2026): yonetici mesaji kimin yazdigini
// (kullanici adi) gormeli. OKUMA yalnizca yoneticiye acik
// (uclar/geri-bildirim.js -> YONETICI_KADI).
const geriBildirim = require('./uclar/geri-bildirim');
app.post('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.gonder));
app.get('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.listele));
app.get('/api/geri-bildirim/ben-yonetici-miyim', zorunluKimlik, sarmala(geriBildirim.benYoneticiMiyim));
app.patch('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.okunduIsaretle));
app.delete('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.sil));

// Mobil uygulama ve arama icin film/oyun ozetleri (+ arsivlenen yeni oyunlar)
app.get('/api/filmler', sarmala(function (req, res) {
  const hepsi = filmler.hepsi().concat(vizyon.arsivListesi());
  res.json({
    filmler: hepsi.map(function (f) {
      return { id: f.id, ad: f.ad, yil: f.yil, imdb: f.imdb, afis: f.afis, temalar: f.temalar || [] };
    }),
    toplam: hepsi.length,
  });
}));

app.get('/api/arsiv-oyunlar', sarmala(vizyon.arsivGetir));

// ── TEK FILM (16 Ekim 2026 — mobil hiz) ──────────────────────────────────
// /api/film/<id>  ->  yalnizca O filmin kaydi (~1-2 KB).
//
// NEDEN: film-detay.html tam `veriler.js`'i (3.5 MB transfer) indiriyordu;
// tek bir film için. Yavas baglantida bu 7-8 saniye demekti (kullanici:
// "filme tiklayip 7-8 saniye bekliyorum"). Sayfa artik bu ucu kullaniyor.
// Bulunamazsa 404 (istemci yerel yedege duser).
// NOT: /api/filmler/:filmId/puan ile CAKISMASIN diye '/api/film/' (tekil).
app.get('/api/vizyon', sarmala(vizyon.getir));
app.get('/api/fiyatlar', sarmala(fiyatlar.hepsiniGetir));
app.get('/api/fiyat/:filmId', sarmala(fiyatlar.tekOyunGetir));

app.get('/api/film/:filmId', sarmala(async function (req, res) {
  let f = filmler.sabitBul(req.params.filmId);
  if (!f) {
    const m = /^steam-(\d+)$/.exec(req.params.filmId);
    if (m) {
      const canliOyun = await vizyon.steamOyunDetay(m[1]);
      if (canliOyun) return res.json({ film: canliOyun, oyuncuFotolari: {} });
    }
    const mc = /^mc-([a-z0-9-]+)$/i.exec(req.params.filmId);
    if (mc) {
      const konsolOyun = await vizyon.mcOyunDetay(mc[1]);
      if (konsolOyun) return res.json({ film: konsolOyun, oyuncuFotolari: {} });
    }
    f = filmler.bul(req.params.filmId);
    if (!f) return res.status(404).json({ hata: 'film_yok' });
  }

  // ── YALNIZCA BU FILMIN OYUNCU FOTOGRAFLARI ─────────────────────────────
  // NEDEN BURADA (ayri bir /api/oyuncu-fotolari YERINE): tum oyuncularin
  // eslemesi ~1 MB tutuyordu (19.571 kisi). Bir film sayfasi ise yalnizca
  // KENDI kadrosunu (~10 kisi) cizmek zorunda. Kadro fotograflarini film
  // yanitina katmak, ikinci bir istegi tamamen ortadan kaldirir ve yuk ~1 KB
  // olur. (Olculdu: ayni film icin 1.031.912 bayt -> ~1.150 bayt.)
  const tumFotolar = oyuncular.fotoHaritasi();
  const kadroFotolari = {};
  for (const ad of (f.oyuncular || [])) {
    const yol = tumFotolar[oyuncular.anahtar(ad)];
    if (yol) kadroFotolari[ad] = yol;
  }

  // ⚠️ `oyuncular` DIZI olarak donerse istemci coker: film-detay.js
  // `(film.oyuncular || '').split(',')` yapiyor ve veriler.js'te bu alan
  // DÜZ METİNDİR ("Willem Dafoe, Robert Pattinson"). Sunucu tarafi diziye
  // cevirdigi icin `.split is not a function` hatasi aliniyordu (olculdu).
  // Bu yuzden yanit verilirken veriler.js bicimine GERI cevrilir.
  const filmCikti = Object.assign({}, f, {
    oyuncular: Array.isArray(f.oyuncular) ? f.oyuncular.join(', ') : (f.oyuncular || ''),
    ozet: f.ozet ? await vizyon.ozetiTurkcelestir(f.ozet, f.id) : '',
  });

  res.json({ film: filmCikti, oyuncuFotolari: kadroFotolari });
}));

// ── Sikistirma (gzip / brotli) ───────────────────────────────────────────
// NEDEN: Olcum, sayfa acilisinin yavas agda 2-2.5 saniye surdugunu gosterdi
// (FCP 2028 ms). Sebep render'i bloklayan CSS: 4 dosya toplam 112 KB ve
// sunucu bunlari HAM gonderiyordu. Metin dosyalari (CSS/JS/HTML/SVG) kolayca
// 4-6 kat sikisir; bu, ilk boyamayi dogrudan one ceker.
//
// NEDEN PAKET DEGIL: 'compression' paketi yerine Node'un yerlesik zlib'i
// kullanildi. Tek islev icin bagimlilik eklemeye gerek yok (proje zaten
// bilinçli olarak az bagimliliga sahip; helmet de bu yuzden kullanilmadi).
//
// NEDEN SIKISTIRILMIS DOSYALAR ONBELLEKTE: her istekte yeniden sikistirmak
// CPU yakar. Dosya degismedigi surece (mtime ile karsilastirilir) sonuc
// bellekte tutulur. Kucuk is yuku ve buyuk kazanc.
//
// ZATEN SIKISTIRILMIS FORMATLAR ATLANIR: jpg/png/webp/woff2 gibi dosyalar
// zaten sikistirilmistir; tekrar denemek CPU'yu bosa yakar ve kazanc ~0.
const zlib = require('zlib');
const SIKISTIRILABILIR = /\.(html|css|js|json|svg|txt|xml|webmanifest)$/i;
const sikistirmaOnbellek = new Map();   // yol -> { mtime, gzip, br, ham }

// Sunucu acilisinda en buyuk veri dosyalarini arka planda Brotli Q4 ile on-isit (ilk istek <2ms)
setTimeout(function onIsitBrotli() {
  ['veriler-vitrin.js', 'veriler-yonetmen.js', 'veriler-oyuncu.js', 'veriler-liste.js'].forEach(function (ad, sira) {
    setTimeout(function () {
      var yol = path.join(KOK, ad);
      fs.stat(yol, function (err, st) {
        if (err || !st.isFile() || st.size > 16 * 1024 * 1024 || sikistirmaOnbellek.has(yol)) return;
        fs.readFile(yol, function (e2, ham) {
          if (e2 || !ham || ham.length < 1024) return;
          zlib.brotliCompress(ham, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: ham.length } }, function (e3, br) {
            if (!e3 && br) sikistirmaOnbellek.set(yol, { mtime: st.mtimeMs, hamLen: ham.length, ham: ham, gzip: null, br: br });
          });
        });
      });
    }, sira * 150);
  });
}, 400);

app.use(function (req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();

  // Yolu coz ve dosyanin varligini/uzantisini kontrol et
  var istenen;
  try { istenen = decodeURIComponent(req.path); } catch (e) { return next(); }
  if (!SIKISTIRILABILIR.test(istenen)) return next();

  var dosyaYolu = path.join(KOK, istenen);
  // Dizin disina cikma denemesi (../../etc/passwd gibi)
  if (!dosyaYolu.startsWith(KOK)) return next();

  var durum;
  try { durum = fs.statSync(dosyaYolu); } catch (e) { return next(); }
  if (!durum.isFile() || durum.size > 16 * 1024 * 1024) return next();

  // Kabul edilen kodlamayi sec (brotli > gzip)
  var kabul = req.headers['accept-encoding'] || '';
  var kodlama = /\bbr\b/.test(kabul) ? 'br'
    : (/\bgzip\b/.test(kabul) ? 'gzip' : null);
  if (!kodlama) return next();

  // Onbellekten al ya da uret
  var anahtar = dosyaYolu + '|' + durum.mtimeMs;
  var kayit = sikistirmaOnbellek.get(dosyaYolu);
  if (!kayit || kayit.mtime !== durum.mtimeMs) {
    var ham;
    try { ham = fs.readFileSync(dosyaYolu); } catch (e) { return next(); }
    if (ham.length < 1024) return next();
    kayit = { mtime: durum.mtimeMs, hamLen: ham.length, ham: ham, gzip: null, br: null };
    if (sikistirmaOnbellek.size > 300) sikistirmaOnbellek.clear();
    sikistirmaOnbellek.set(dosyaYolu, kayit);
  }
  try {
    if (kodlama === 'br' && !kayit.br) {
      kayit.br = zlib.brotliCompressSync(kayit.ham, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: kayit.hamLen }
      });
    } else if (kodlama === 'gzip' && !kayit.gzip) {
      kayit.gzip = zlib.gzipSync(kayit.ham, { level: 6 });
    }
  } catch (e) { return next(); }

  var govde = kodlama === 'br' ? kayit.br : kayit.gzip;
  // Sikistirilmis govde ham halden buyukse anlamsiz — ham gonder
  if (govde.length >= kayit.ham.length) return next();

  res.setHeader('Content-Encoding', kodlama);
  res.setHeader('Content-Type', mimeTipi(dosyaYolu));
  res.setHeader('Content-Length', govde.length);
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('X-Sikistirma', kodlama + ' ' + kayit.ham.length + '->' + govde.length);
  // Onbellek kurali (asagidaki express.static ile ayni mantik) — bknz
  // "ONBELLEK" notu. Kisaca: once "degisti mi?" diye sorulur; degismemisse
  // 304 doner ve GOVDE TEKRAR GONDERILMEZ (kazanc durur), degistiyse yeni
  // surum ANINDA gelir.
  var taze = onbellekBasliklari(res, durum.mtimeMs, kayit.ham, dosyaYolu);
  if (req.method === 'HEAD') return res.end();
  res.end(taze ? undefined : govde);   // 304'te govde YOK
});

// ── Onbellek stratejisi ──────────────────────────────────────────────────
// NEDEN DEGISTI (4 Ekim 2026): Eskiden prod'da CSS/JS'e `max-age=3600`
// veriliyordu. Sonuc: deploy edilen degisiklik 1 SAATE kadar gorunmuyordu —
// kullanici "mobilde hicbir degisiklik goremiyorum" dedi, oysa dosyalar
// sunucuda BIREBIR yeniydi (curl ile dogrulandi). Sorun kod degil onbellekti.
//
// COZUM — "tazeleme kontrolu" (revalidation): `no-cache` (dikkat: bu
// "onbellege alma" DEMEK DEGIL) + ETag. Tarayici dosyayi yine saklar ama
// her kullanimdan once sunucuya "su etag hala gecerli mi?" diye sorar.
//   - Degismemisse: 304 Not Modified, govde inmez -> hiz kaybi ~0
//   - Degistiyse: 200 + yeni govde -> degisiklik ANINDA gorunur
// Boylece hem tazelik hem hiz korunur; surum etiketi (?v=) elle guncelleme
// derdine gerek kalmaz (bir deploy'da unutulsa yine eski surum gorunurdu).
//
// ETag mtime + boyuttan uretilir: dosya degisince otomatik degisir, ek
// islem gerektirmez. Zayif ETag (W/) kullanilir — bayt bayt karsilastirma
// degil, "degisti mi" kontrolu yeterli.
function onbellekBasliklari(res, mtimeMs, ham, dosyaYolu) {
  var etag = 'W/"' + mtimeMs.toString(16) + '-' + ham.length.toString(16) + '"';

  // ⚠️ VERİ DOSYALARI 5 DK ÖNBELLEK (17 Ekim 2026). Sıkıştırma yolu
  // express.static'i ATLAR; bu yüzden statik bloktaki kural burada da
  // uygulanmalı — yoksa `veriler-liste.js` (brotli ile servis edilen en
  // büyük dosya) `no-cache` kalır ve her geçişte yeniden doğrulanır
  // (ölçüldü: canlıda hâlâ no-cache idi).
  var veriMi = VERI_DOSYASI.test(String(dosyaYolu || ''));
  var kural = veriMi ? 'public, max-age=3600, stale-while-revalidate=86400' : 'no-cache';

  // Istemci elindeki etag hala gecerliyse govdeyi gondermeden 304 don
  var istemciEtag = res.req && res.req.headers['if-none-match'];
  if (istemciEtag && istemciEtag.indexOf(etag) !== -1) {
    res.status(304);
    res.removeHeader('Content-Type');
    res.removeHeader('Content-Encoding');
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', kural);
    res.removeHeader('Content-Length');
    return true;   // 304 gonderildi
  }

  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', kural);
  return false;
}

// Basit uzanti -> MIME eslemesi (sikistirma yolunda express.static devre
// disi kaldigi icin tipi burada vermek gerekir)
function mimeTipi(yol) {
  var u = path.extname(yol).toLowerCase();
  var e = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
  };
  return e[u] || 'application/octet-stream';
}

// ── Film kareleri (R2 vekili) ────────────────────────────────────────────
// Kareler artik git deposunda DEGIL, Cloudflare R2'de. r2.dev genel URL'i
// Turkiye'de bloklu oldugu icin sunucu uzerinden AKTARILIR:
//   GET /kare/<film-id>/k1.jpg -> imzali istek -> R2 -> tarayiciya.
// ⚠️ express.static'ten ONCE gelmeli; aksi halde statik yol onu golgeler.
const kareModul = require('./kare');
app.get('/kare/:film/:dosya', sarmala(kareModul.kareUcu));

// ── Film AFİŞLERİ (R2 vekili) — 18 Ekim 2026 ───────────────────────────
// Afişler 919 MB tutuyordu ve dil düzeltmesi tek push'ta 524 MB ekleyince
// `git push` SSH zaman aşımına uğradı (depo 2.2 GB). Kareler gibi R2'ye
// taşınır: istemci `/afis/<dosya>.jpg` ister, bu uç R2'den çeker.
// ⚠️ express.static'ten ÖNCE olmalı; aksi halde /afis/ diskte aranır.
//   /afis/<dosya>.jpg  ve  /afis/w200/<dosya>.jpg
const afisModul = require('./afis');
app.get('/afis/*', sarmala(afisModul.afisUcu));

// ── Afiş yedeği: /resimler/<dosya>.jpg → R2 ──────────────────────────────
// Sayfalar (kartlar.js, film-detay.js, listeler-goster.js) hâlâ
// `resimler/<id>.jpg` ister — front-end'e dokunmadan R2'ye devrediyoruz.
// Sıra önemli: bu rota statikten ÖNCE gelir ama dosya diskte VARSA
// `next()` ile geçer. Böylece:
//   • afişler git'ten çıkarıldığında (deploy'da diskte yok) → R2
//   • yerel geliştirme / w200 diske kaldıysa → yerel dosya
//   • resimler/oyuncu, resimler/turler, resimler/kare → statik (R2'de yok)
//   • olmayan bir afiş → 404 (aşağıdaki statik + 404 sayfası)
// ⚠️ `.jpg` şart: klasör yolları (ör. /resimler/) ve .svg'ler R2'ye gitmesin.
const YEREL_RESIM = /\.jpe?g$/i;
app.get('/resimler/*', sarmala(function (req, res, next) {
  if (!YEREL_RESIM.test(req.path)) return next();          // svg/png → statik
  let yerel;
  try { yerel = path.join(KOK, decodeURIComponent(req.path)); }
  catch (e) { return next(); }
  if (!yerel.startsWith(KOK)) return next();               // dizin dışına çıkma
  if (fs.existsSync(yerel)) return next();                 // diske varsa statik
  return afisModul.afisUcu(req, res);
}));

// ── Digital Asset Links (Play Store TWA) ────────────────────────────────
// `.well-known/assetlinks.json`, site ile Android uygulamasinin AYNI
// kurulusa ait oldugunu Android'e kanitlar; TWA'da adres cubugu ancak bu
// dosya doğru servis edilirse gizlenir.
// ⚠️ `express.static` `dotfiles: 'deny'` kullaniyor ve `.well-known/...`
// noktayla basladigi icin ENGELLENIRDI. Bu rota static'ten ONCE gelir.
app.get('/.well-known/assetlinks.json', function (req, res) {
  const p = path.join(KOK, '.well-known', 'assetlinks.json');
  if (!fs.existsSync(p)) return res.status(404).type('text/plain').send('Bulunamadi');
  res.type('application/json').sendFile(p);
});

// ── Önbellek desenleri (statik servisden ÖNCE tanımlı — TDZ güvencesi) ──
// Gorseller: sayfada çok sayıda, değişmez → 1 saat.
const GORSEL_UZANTI = /\.(jpg|jpeg|png|webp|avif|gif|ico|woff2?|ttf|otf)$/i;
// Liste sayfalarının indirdiği VERİ dosyaları → 5 dk (17 Ekim 2026, geçiş hızı).
// Yalnız `veriler-*.js`; uygulama JS'i ve CSS dahil DEĞİL (deploy anında görünsün).
const VERI_DOSYASI = /[\\/]veriler-[a-z-]+\.js$/i;

// ── Statik dosyalar ──────────────────────────────────────────────────────
app.use(express.static(KOK, {
  // Uzantisi olmayan istekleri .html olarak dene: /hakkimda -> hakkimda.html
  extensions: ['html'],
  // Nokta ile baslayan dosyalari (gizli dosyalar) servis etme
  dotfiles: 'deny',
  // Onbellek — IKI KADEMELI (bkz. "ONBELLEK STRATEJISI" notu):
  //
  //   Kod/veri (css/js/html/json): TAZELEME KONTROLU (max-age=0 + etag).
  //     Deploy edilen degisiklik ANINDA gorunur; degismemisse 304 doner.
  //   Gorseller (jpg/png/webp/avif/ico/woff2...): KISA ONBELLEK (1 saat).
  //     Bunlar cogunlukla DEGISMEZ ve sayfada COK SAYIDA olur; her birine
  //     tazeleme sormak mobilde onlarca fazladan gidis-donus demekti —
  //     hiz onceligine aykiri. 1 saat sonra yine tazelenir.
  //
  // (Sikistirma yolundan gecen css/js zaten orada tazeleme aliyor; bu blok
  //  onlarin DISINDA kalanlar icin: gorseller, json veri, <1024 byte dosyalar.)
  etag: true,
  lastModified: true,
  maxAge: 0,
  setHeaders: function (res, dosyaYolu) {
    // HTML her zaman taze kalsin (sayfa guncellenince hemen gorunsun)
    if (dosyaYolu.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
      return;
    }
    // ── VERİ DOSYALARI: 5 DAKİKA ÖNBELLEK (17 Ekim 2026 — sayfa geçişi)
    // NEDEN: `veriler-liste.js` (565 KB br) her sayfa geçişinde yeniden
    // doğrulanıyordu (`no-cache` → 304 turu). Yavaş mobilde bu her geçişte
    // yüzlerce ms ekliyordu. 5 dk önbellek, geçişleri ANINDA yapar; yeni
    // film eklendiğinde en geç 5 dk içinde görünür (kullanıcı onayı).
    // ⚠️ Yalnız VERİ dosyaları: JS/CSS'in tazelenmesi (deploy anında görün)
    // korunur; HTML zaten yukarıda `no-cache`.
    if (VERI_DOSYASI.test(dosyaYolu)) {
      res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      return;
    }
    // Gorseller: 1 saat onbellek (tazeleme kontrolu YOK — sayida coklar)
    if (GORSEL_UZANTI.test(dosyaYolu)) {
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      return;
    }
    if (/\.(css|js)$/i.test(dosyaYolu) && !/[\\/]sw\.js$/i.test(dosyaYolu)) {
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
    }
  },
}));

// ── 404 ──────────────────────────────────────────────────────────────────
app.use(function (req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ hata: 'uc_bulunamadi' });
  }
  const sayfa404 = path.join(KOK, '404.html');
  if (fs.existsSync(sayfa404)) return res.status(404).sendFile(sayfa404);
  res.status(404).type('text/plain').send('Sayfa bulunamadi');
});

// ── Hata yakalayici ──────────────────────────────────────────────────────
// KRITIK: Express 4'te async fonksiyonlarda olusan hatalar otomatik olarak
// buraya DUSMEZ — reddedilen Promise "unhandled rejection" olur ve
// Node 15+ varsayilan olarak SURECU KAPATIR. Uclarimiz async oldugu icin
// tek bir veritabani hatasi tum sunucuyu oldururdu (test sirasinda
// yasadik: /api/listelerim bir sorgu hatasi verdi ve sunucu coktu).
//
// Cozum: her async uc sarmalanir; hata yakalanip next(hata) ile buraya
// yonlendirilir. Boylece tek istek 500 doner, sunucu AYAKTA kalir.
function sarmala(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
app.set('sarmala', sarmala);

// eslint-disable-next-line no-unused-vars
app.use(function (hata, req, res, next) {
  const mesaj = hata && hata.message ? hata.message : String(hata);
  console.error('[sunucu hatasi] ' + req.method + ' ' + req.originalUrl + ' -> ' + mesaj);
  if (res.headersSent) return;
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ hata: 'sunucu_hatasi' });
  }
  res.status(500).type('text/plain').send('Sunucu hatasi');
});

// Sureç seviyesinde son kale: yakalanmayan bir hata olursa logla ama
// sunucuyu ayakta tut. (Yalnizca loglar; sureci oldurmez.)
process.on('unhandledRejection', function (sebep) {
  console.error('[yakalanmayan promise hatasi]', sebep && sebep.message ? sebep.message : sebep);
});

// ── Baslat ───────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', function () {
  console.log('GameLaby sunucusu calisiyor: http://localhost:' + PORT);
  console.log('  statik kok : ' + KOK);

  // JWT_SECRET kontrolu: yoksa UYARI ver (henuz API uclari bagli degil).
  // Aşama 2'de bu kontrol ZORUNLU hale gelecek ve sunucu baslamayacak.
  if (!process.env.JWT_SECRET) {
    console.log('  NOT: JWT_SECRET tanimli degil (.env). Kimlik uclari icin gerekli.');
  }
  if (!process.env.DATABASE_URL) {
    console.log('  NOT: DATABASE_URL tanimli degil (.env). Veritabani uclari icin gerekli.');
  }

  // Yapay zeka rehberi teshisi.
  //
  // NEDEN LOG'A YAZIYORUZ: anahtar artik sunucu/anahtar.js icinde geldigi
  // icin normalde her zaman VAR olmali. YOK gorunuyorsa ya anahtar.js
  // guncellenmemis ya da ortam degiskeni bos bir dizeyle ezmis demektir.
  // Uzak sunucuda kabuk yok; tek bakis noktasi bu log satiridir.
  //
  // GUVENLIK: anahtarin KENDISI asla yazilmaz — yalnizca var/yok ve
  // uzunlugu. Uzunluk, "yanlislikla bosluk kopyalanmis" gibi tuzaklari
  // ayirt etmeye yarar.
  const anahtar = require('./anahtar').anahtarDurumu();
  console.log('  GEMINI_API_KEY : ' + anahtar);
  if (anahtar === 'YOK') {
    console.log('    -> rehber dugmesi gorunmez. sunucu/anahtar.js bos olabilir.');
  }

  // LABY agi capraz uyanik tutma: her 8 dk'da diger 4 Render servisinin /api/saglik ucunu pingler
  if (process.env.RENDER || process.env.NODE_ENV === 'production') {
    const DIGER_SITELER = [
      'https://cinemaze.onrender.com/api/saglik',
      'https://tvlaby.onrender.com/api/saglik',
      'https://musiclaby.onrender.com/api/saglik',
      'https://worldlaby.onrender.com/api/saglik',
    ];
    const agiUyanikTut = function () {
      DIGER_SITELER.forEach(function (u) {
        try { fetch(u, { signal: AbortSignal.timeout(15000) }).catch(function () {}); } catch (_) {}
      });
    };
    setTimeout(agiUyanikTut, 25000).unref();
    setInterval(agiUyanikTut, 8 * 60 * 1000).unref();
  }
});

// sunucu/veritabani.js — PostgreSQL baglanti havuzu
//
// NORMALDE: DATABASE_URL ortam degiskenindeki adrese baglanir (Neon).
//   Ornek: postgresql://kullanici:sifre@ep-xxx.neon.tech/cinemaze?sslmode=require
//
// TEST ICIN: DATABASE_URL yoksa veya GAMELABY_TEST=1 ise bellek-ici
//   PostgreSQL (pg-mem) kullanilir. Bu sayede yerelde PostgreSQL kurmadan
//   tum API uclari denenebilir. Bellek-ici oldugu icin sunucu kapaninca
//   veri silinir — yalnizca test/dogrulama icindir.
//
// GUVENLIK: Tum sorgular PARAMETRELI ($1, $2) yazilir. String birlestirme
//   ile SQL olusturulmaz — SQL enjeksiyonunu kokten engeller.

const path = require('path');
const fs = require('fs');

const SEMA_DOSYA = path.join(__dirname, 'sema.sql');

function semaSql() {
  return fs.readFileSync(SEMA_DOSYA, 'utf8');
}

// Sema metni: SQL yorum satirlari ayiklanir.
// sema.sql'deki cumleler "IF NOT EXISTS" icerdigi icin bu metin her
// acilista guvenle uygulanabilir — var olan tabloya ve VERIYE dokunmaz.
function semaMetni() {
  return semaSql()
    .split('\n')
    .filter((s) => !/^\s*--/.test(s))
    .join('\n');
}

// Semayi havuza uygula. Hem test (pg-mem) hem gercek (Neon) modda cagrilir.
function semaUygula(havuz) {
  return havuz.query(semaMetni());
}

// ── Test modu: bellek-ici veritabani ─────────────────────────────────────
function testHavuzu() {
  const { newDb } = require('pg-mem');
  const db = newDb();

  // pg-mem bazi PostgreSQL fonksiyonlarini bilmez; jetonlar icin gerekli
  // olanlari kaydediyoruz.
  db.public.registerFunction({
    name: 'now',
    returns: 'timestamptz',
    implementation: () => new Date(),
  });

  const pg = db.adapters.createPg();
  const havuz = new pg.Pool();

  // ⚠️ SIRA: once SEMA, sonra YEDEK. Sema tablolari olusturur (bos),
  // ardindan yedekteki satirlar eklenir ve pg-mem SERIAL sayaclari ilerletilir.
  return semaUygula(havuz).then(async function () {
    const yerel = require('./yerel-db');
    const yuklenen = await yerel.geriYukle(havuz, db);
    console.log('  veritabani: BELLEK-ICI (pg-mem) — yerel, DISKE YEDEKLENIYOR');
    console.log(yuklenen
      ? '    onceki veri geri yuklendi (' + yuklenen + ' satir)'
      : '    bos baslangic');
    return havuz;
  });
}

// ── Gercek mod: pg havuzu ────────────────────────────────────────────────
function gercekHavuz() {
  const { Pool } = require('pg');
  const baglanti = process.env.DATABASE_URL;

  // Neon ve benzeri bulut servisleri SSL ister. Yerel PostgreSQL istemez.
  const yerelMi = /localhost|127\.0\.0\.1/.test(baglanti);

  const havuz = new Pool({
    connectionString: baglanti,
    ssl: yerelMi ? false : { rejectUnauthorized: false },
    max: 10,                       // es zamanli baglanti ust siniri
    idleTimeoutMillis: 30000,      // bos baglantiyi 30 sn sonra kapat
    connectionTimeoutMillis: 10000, // baglanamazsa 10 sn'de hata ver
  });

  havuz.on('error', function (hata) {
    console.error('[veritabani] beklenmeyen havuz hatasi:', hata.message);
  });

  // Baglantiyi dogrula, SONRA semayi uygula. Sema "IF NOT EXISTS" icerdigi
  // icin her acilista calistirilabilir: ilk acilista tablolari olusturur,
  // sonrakilerde mevcut tablolara ve veriye hic dokunmaz.
  return havuz
    .query('SELECT 1')
    .then(function () { return semaUygula(havuz); })
    .then(function () {
      console.log('  veritabani: PostgreSQL (DATABASE_URL) — sema uygulandi');
      return havuz;
    });
}

// ── Baslangic ────────────────────────────────────────────────────────────
// Uygulama acilirken bir kez calisir; hazir havuza cozulen bir Promise doner.
let soz = null;
let testModu = false;

function baslat() {
  if (soz) return soz;

  testModu = process.env.GAMELABY_TEST === '1' || !process.env.DATABASE_URL;

  if (testModu) {
    console.log('  NOT: DATABASE_URL yok veya GAMELABY_TEST=1 -> bellek-ici test veritabani.');
    soz = testHavuzu().catch(function (hata) {
      console.error('Test veritabani kurulamadi:', hata.message);
      process.exit(1);
    });
  } else {
    soz = gercekHavuz().catch(function (hata) {
      console.error('Veritabanina baglanilamadi:', hata.message);
      console.error('  DATABASE_URL dogru mu? (.env)');
      process.exit(1);
    });
  }
  return soz;
}

// Sorgu yardimcisi: baslat()'i bekler, sonra sorguyu calistirir.
// Kullanim:  const r = await sorgu('SELECT * FROM listeler WHERE id=$1', [id]);
function sorgu(metin, parametreler) {
  return baslat().then(function (havuz) {
    return havuz.query(metin, parametreler);
  });
}

// Transaction: birden fazla sorgu ya hep birlikte basarili olur ya hic.
// Siralama guncellemesi (PUT /api/listeler/:id/sira) bunu kullanir.
async function islem(fn) {
  const havuz = await baslat();
  const istemci = await havuz.connect();
  try {
    await istemci.query('BEGIN');
    const sonuc = await fn(istemci);
    await istemci.query('COMMIT');
    return sonuc;
  } catch (e) {
    try { await istemci.query('ROLLBACK'); } catch (_) {}
    throw e;
  } finally {
    istemci.release();
  }
}

// ── Yerel veritabani yedegi (10 Kasim 2026) ──────────────────────────────
// Yalnizca pg-mem modunda calisir. Her YAZMA isteginden sonra cagrilir;
// yedegi kendisi (yerel-db.js) diske yazar. Canlida (DATABASE_URL tanimli)
// bu fonksiyon ANINDA doner — ek maliyet yok.
let yedekZamanlayici = null;
function yedekPlanla() {
  if (!testModu) return;
  // Ard arda gelen yazmalar icin tek yedek yeter; 400 ms bekleyip birlestir.
  if (yedekZamanlayici) return;
  yedekZamanlayici = setTimeout(function () {
    yedekZamanlayici = null;
    baslat().then(function (havuz) {
      return require('./yerel-db').yedekAl(havuz);
    }).catch(function (e) {
      console.warn('  UYARI: yerel db yedegi alinamadi (' + e.message + ')');
    });
  }, 400);
  if (yedekZamanlayici.unref) yedekZamanlayici.unref();
}

module.exports = {
  baslat: baslat,
  sorgu: sorgu,
  islem: islem,
  yedekPlanla: yedekPlanla,
  testModu: function () { return testModu; },
};

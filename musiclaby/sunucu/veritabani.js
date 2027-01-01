// sunucu/veritabani.js — PostgreSQL baglanti havuzu
//
// NORMALDE: DATABASE_URL ortam degiskenindeki adrese baglanir (Neon).
//   Ornek: postgresql://kullanici:sifre@ep-xxx.neon.tech/cinemaze?sslmode=require
//
// TEST ICIN: DATABASE_URL yoksa veya CINEMAZE_TEST=1 ise bellek-ici
//   PostgreSQL (pg-mem) kullanilir. Bu sayede yerelde PostgreSQL kurmadan
//   tum API uclari denenebilir. Bellek-ici oldugu icin sunucu kapaninca
//   veri silinir — yalnizca test/dogrulama icindir.
//
// GUVENLIK: Tum sorgular PARAMETRELI ($1, $2) yazilir. String birlestirme
//   ile SQL olusturulmaz — SQL enjeksiyonunu kokten engeller.

const path = require('path');
const fs = require('fs');

const SEMA_DOSYA = path.join(__dirname, 'sema.sql');
// Izole PostgreSQL semasi: ayni Neon veritabani CineLaby/TVLaby/GameLaby ile paylasilsa
// bile MusicLaby tablolari ayri `musiclaby` semasinda tutulur (sifir cakisma, PgBouncer uyumlu).
const SEMA_ADI = (process.env.PG_SCHEMA || 'musiclaby').replace(/[^a-zA-Z0-9_]/g, '') || 'musiclaby';
const TABLO_RE = /\b(FROM|JOIN|INTO|UPDATE|REFERENCES|TABLE(?:\s+IF\s+NOT\s+EXISTS)?|ON)\s+(kullanicilar|listeler|liste_filmler|puanlar|yorumlar|liste_begeniler|geri_bildirim|play_satinalmalar|izlenenler|quiz_cevaplar|ozel_posterler)\b/gi;

function semaOnEkle(sql) {
  if (!SEMA_ADI || SEMA_ADI === 'public') return sql;
  return String(sql).replace(TABLO_RE, function (_, anahtar, tablo) {
    return anahtar + ' ' + SEMA_ADI + '.' + tablo;
  });
}

function semaSql() {
  return fs.readFileSync(SEMA_DOSYA, 'utf8');
}

// Sema metni: SQL yorum satirlari ayiklanir.
// sema.sql'deki cumleler "IF NOT EXISTS" icerdigi icin bu metin her
// acilista guvenle uygulanabilir — var olan tabloya ve VERIYE dokunmaz.
function semaMetni(izole) {
  const ham = semaSql()
    .split('\n')
    .filter((s) => !/^\s*--/.test(s))
    .join('\n');
  if (!izole || !SEMA_ADI || SEMA_ADI === 'public') return ham;
  return 'CREATE SCHEMA IF NOT EXISTS ' + SEMA_ADI + ';\n' + semaOnEkle(ham);
}

// Semayi havuza uygula. Hem test (pg-mem) hem gercek (Neon) modda cagrilir.
function semaUygula(havuz, izole) {
  return havuz.query(semaMetni(!!izole));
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

  return semaUygula(havuz).then(function () {
    console.log('  veritabani: BELLEK-ICI (pg-mem) — test modu, kalici degil');
    return havuz;
  });
}

// ── Gercek mod: pg havuzu ────────────────────────────────────────────────
let sonHataKodu = null;

function temizBaglanti(ham) {
  return String(ham || '')
    .trim()
    .replace(/^DATABASE_URL\s*=\s*/i, '')
    .replace(/^['"]|['"]$/g, '')
    .replace(/\s+/g, '');
}

function gercekHavuz() {
  const { Pool } = require('pg');
  const baglanti = temizBaglanti(process.env.DATABASE_URL_MUSICLABY || process.env.DATABASE_URL_CINELABY || process.env.DATABASE_URL);

  // Neon ve benzeri bulut servisleri SSL ister. Yerel PostgreSQL istemez.
  const yerelMi = /localhost|127\.0\.0\.1/.test(baglanti);

  const havuz = new Pool({
    connectionString: baglanti,
    ssl: yerelMi ? false : { rejectUnauthorized: false },
    max: process.env.LABY_BIRLESIK === '1' ? 4 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 25000,
  });

  havuz.on('error', function (hata) {
    console.error('[veritabani] beklenmeyen havuz hatasi:', hata.message);
  });

  // Baglantiyi dogrula, SONRA semayi uygula. Sema "IF NOT EXISTS" icerdigi
  // icin her acilista calistirilabilir: ilk acilista tablolari olusturur,
  // sonrakilerde mevcut tablolara ve veriye hic dokunmaz.
  return havuz
    .query('SELECT 1')
    .then(function () { return semaUygula(havuz, true); })
    .then(function () {
      sonHataKodu = null;
      console.log('  veritabani: PostgreSQL (DATABASE_URL, sema=' + SEMA_ADI + ') — sema uygulandi');
      return havuz;
    });
}

// ── Baslangic ────────────────────────────────────────────────────────────
// Uygulama acilirken bir kez calisir; hazir havuza cozulen bir Promise doner.
let soz = null;

function baslat() {
  if (soz) return soz;

  const testModu = process.env.CINEMAZE_TEST === '1' || !(process.env.DATABASE_URL_MUSICLABY || process.env.DATABASE_URL_CINELABY || process.env.DATABASE_URL);

  if (testModu) {
    console.log('  NOT: DATABASE_URL yok veya CINEMAZE_TEST=1 -> bellek-ici test veritabani.');
    soz = testHavuzu().catch(function (hata) {
      sonHataKodu = (hata && (hata.code || hata.name)) || 'test_hata';
      console.error('Test veritabani kurulamadi:', hata.message);
      soz = null;
      throw hata;
    });
  } else {
    soz = gercekHavuz().catch(function (hata) {
      sonHataKodu = (hata && (hata.code || hata.name)) || 'db_hata';
      console.error('Veritabanina baglanilamadi (sonraki istekte yeniden denenecek):', hata.message);
      soz = null;
      throw hata;
    });
  }
  return soz;
}

// Sorgu yardimcisi: baslat()'i bekler, sonra sorguyu calistirir.
// Kullanim:  const r = await sorgu('SELECT * FROM listeler WHERE id=$1', [id]);
function gercekModMu() {
  return !!(process.env.DATABASE_URL && process.env.CINEMAZE_TEST !== '1');
}

function sorgu(metin, parametreler) {
  const sql = gercekModMu() ? semaOnEkle(metin) : metin;
  return baslat().then(function (havuz) {
    return havuz.query(sql, parametreler);
  });
}

// Transaction: birden fazla sorgu ya hep birlikte basarili olur ya hic.
// Siralama guncellemesi (PUT /api/listeler/:id/sira) bunu kullanir.
async function islem(fn) {
  const havuz = await baslat();
  const istemci = await havuz.connect();
  const gercek = gercekModMu();
  const sarili = gercek ? {
    query: function (m, p) { return istemci.query(semaOnEkle(m), p); }
  } : istemci;
  try {
    await istemci.query('BEGIN');
    const sonuc = await fn(sarili);
    await istemci.query('COMMIT');
    return sonuc;
  } catch (e) {
    try { await istemci.query('ROLLBACK'); } catch (_) {}
    throw e;
  } finally {
    istemci.release();
  }
}

module.exports = {
  baslat: baslat,
  sorgu: sorgu,
  islem: islem,
  mod: function () { return gercekModMu() ? 'postgresql' : 'bellek-ici'; },
  sonHataKodu: function () { return sonHataKodu; },
  semaAdi: SEMA_ADI,
};

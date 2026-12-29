// sunucu/sema-uygula.js — Veritabani semasini elle uygular
//
// NE YAPAR: sema.sql icerigini DATABASE_URL'deki veritabanina uygular.
//   npm run sema
//
// NE ZAMAN GEREKLI: Normalde GEREKMEZ. Sunucu her acilista semayi kendisi
// uygular (bkz. veritabani.js -> gercekHavuz). Bu betik yalnizca semayi
// sunucuyu baslatmadan dogrulamak/kurmak isterseniz vardir.
//
// GUVENLIK: sema.sql'deki tum cumleler "IF NOT EXISTS" icerir. Bu betik
// VAR OLAN TABLOLARA VE VERIYE DOKUNMAZ — yalnizca eksik olanlari olusturur.
// Silme/yeniden olusturma YAPMAZ, veri kaybi riski yoktur.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const vt = require('./veritabani');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('');
    console.error('HATA: DATABASE_URL tanimli degil.');
    console.error('  .env dosyasina Neon baglanti adresini ekleyin.');
    console.error('  (DATABASE_URL yoksa sunucu bellek-ici test moduna duser;');
    console.error('   bu betigin kalici bir veritabanina ihtiyaci var.)');
    console.error('');
    process.exit(1);
  }

  console.log('Sema uygulaniyor...');
  try {
    // baslat() baglanir ve semayi zaten uygular; burada amac ciktisini
    // gormek ve hata olursa net mesaj vermek.
    await vt.baslat();
    const sonuc = await vt.sorgu(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    );
    console.log('');
    console.log('Tablolar:');
    sonuc.rows.forEach(function (r) { console.log('  - ' + r.tablename); });
    console.log('');
    console.log('Sema hazir. Sorun yok.');
  } catch (e) {
    console.error('');
    console.error('Sema uygulanamadi: ' + (e && e.message ? e.message : e));
    console.error('  DATABASE_URL dogru mu? Neon adresi ?sslmode=require ile bitmeli.');
    process.exit(1);
  }
  process.exit(0);
}

main();

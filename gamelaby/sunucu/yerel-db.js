// sunucu/yerel-db.js — Yerel (bellek-ici) veritabaninin JSON yedegi
//
// SORUN (10 Kasim 2026, kullanici bildirimi): yerelde kayit olup liste
// olusturduktan sonra sunucu yeniden baslayinca hesap KAYBOLUYORDU. Giris
// yapamiyor, tekrar kayit olmak zorunda kaliyordu. Sebep: DATABASE_URL
// yokken pg-mem ile BELLEK-ICI veritabani kuruluyordu — her acilis sifir.
//
// pg-mem'in kendi `backup()` nesnesi JSON'a SERILESTIRILEMIYOR (icinde
// Transaction sinifi var, `restore()` "this.data.clone is not a function"
// veriyor — olculdu). Bu yuzden yedek, TABLO SATIRLARI olarak yazilir.
//
// ⚠️ YALNIZ YEREL ICIN. Canlida DATABASE_URL tanimlidir ve bu modul
// kullanilmaz. Hicbir sifre DUZ METIN saklanmaz — yalnizca `sifre_hash`
// (scrypt) tasinir; yani yedek dosyasi calinsa bile parolalar acilmaz.
//
// ⚠️ Dosya `.gitignore`'da (`gamelaby-yerel-db.json`).

const fs = require('fs');
const path = require('path');

const DOSYA = path.join(__dirname, '..', 'gamelaby-yerel-db.json');
const SURUM = 1;

// Silme sirasi: yabanci anahtar bagimliligi (cocuk tablolar once)
const TABLOLAR = [
  'ozel_posterler',
  'quiz_cevaplar',
  'geri_bildirim',
  'play_satinalmalar',
  'liste_begeniler',
  'liste_filmler',
  'yorumlar',
  'puanlar',
  'listeler',
  'kullanicilar',
];

// Geri yukleme sirasi: ebeveyn once
const YAZMA_SIRASI = TABLOLAR.slice().reverse();

function varMi() {
  return fs.existsSync(DOSYA);
}

// ── Yedek al ──────────────────────────────────────────────────────────────
// `havuz` bir pg Pool'dur; sorgular parametresiz oldugu icin guvenli.
async function yedekAl(havuz) {
  const veri = {};
  for (const tablo of TABLOLAR) {
    try {
      const r = await havuz.query('SELECT * FROM ' + tablo);
      if (r.rows.length) veri[tablo] = r.rows;
    } catch (e) {
      // Tablo henuz yoksa (sema uygulanmamis) atla — digerleri yazilsin.
      if (!/does not exist/i.test(e.message)) throw e;
    }
  }
  const gecici = DOSYA + '.tmp';
  fs.writeFileSync(gecici, JSON.stringify({
    surum: SURUM,
    tarih: new Date().toISOString(),
    veri,
  }), 'utf8');
  fs.renameSync(gecici, DOSYA);   // atomik: yazarken bozulma olmaz
  return Object.keys(veri).reduce((t, k) => t + veri[k].length, 0);
}

// ── Geri yukle ────────────────────────────────────────────────────────────
// Donus: yuklenen satir sayisi. Dosya bozuksa/yoksa 0 doner; sunucu sifirdan
// baslar (yedek yuzunden ACIK VERMEZ).
async function geriYukle(havuz, memDb) {
  if (!fs.existsSync(DOSYA)) return 0;
  let ham;
  try {
    ham = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
  } catch (e) {
    console.warn('  UYARI: yerel db dosyasi okunamadi (' + e.message + ')');
    return 0;
  }
  if (!ham || ham.surum !== SURUM || !ham.veri) {
    console.warn('  UYARI: yerel db dosyasi taninmadi — sifirdan baslaniyor');
    return 0;
  }

  let toplam = 0;
  for (const tablo of YAZMA_SIRASI) {
    const satirlar = ham.veri[tablo];
    if (!Array.isArray(satirlar) || !satirlar.length) continue;
    for (const satir of satirlar) {
      const alanlar = Object.keys(satir);
      if (!alanlar.length) continue;
      const yer = alanlar.map((_, i) => '$' + (i + 1)).join(', ');
      const degerler = alanlar.map((a) => satir[a]);
      try {
        await havuz.query(
          'INSERT INTO ' + tablo + ' (' + alanlar.join(', ') + ') VALUES (' + yer + ')',
          degerler
        );
        toplam++;
      } catch (e) {
        // ON CONFLICT / benzersizlik: satir zaten varsa sorun degil.
        if (!/duplicate|already exists|unique/i.test(e.message)) {
          console.warn('  UYARI: ' + tablo + ' satiri yuklenemedi (' + e.message.slice(0, 60) + ')');
        }
      }
    }
    // SERIAL sayacini ilerlet: yoksa yeni kayit (orn. /api/kayit veya yeni liste)
    // var olan id=1 ile cakisip 23505 (duplicate key) hatasi verir!
    if (tablo === 'kullanicilar' || tablo === 'listeler' ||
        tablo === 'yorumlar' || tablo === 'geri_bildirim' ||
        tablo === 'play_satinalmalar') {
      const maxId = satirlar.reduce((m, s) => {
        const n = Number(s && s.id);
        return Number.isFinite(n) && n > m ? n : m;
      }, 0);
      if (maxId > 0 && memDb && memDb.public && memDb.data) {
        try {
          const tbl = memDb.public.getTable(tablo);
          if (tbl && tbl.serialsId) {
            const harita = memDb.data.get(tbl.serialsId);
            if (harita && typeof harita.set === 'function') {
              memDb.data.set(tbl.serialsId, harita.set('id', maxId));
            }
          }
        } catch (_) {}
      } else if (maxId > 0) {
        try {
          await havuz.query(
            "SELECT setval('" + tablo + "_id_seq', (SELECT COALESCE(MAX(id), 1) FROM " + tablo + "))"
          );
        } catch (_) {}
      }
    }
  }
  return toplam;
}

module.exports = { yedekAl, geriYukle, varMi, DOSYA, TABLOLAR };

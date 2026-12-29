// _vizyon_guncelle.js — "Yeni Filmler" şeridini TEK KOMUTLA günceller.
//
// KULLANICI ISTEGI (30 Eylül 2026):
//   "bu kısmın yeni filmler vizyona ya da paralı platformlara eklendiği an
//    güncellenmesi lazım. Yani vizyondan kalkan filmler ordan silinsin
//    vizyona yeni gelenler eklensin, platformlar için de 1 haftası dolan
//    film kalksın yerine yeni gelen filmler eklensin."
//
// ══════════════════════════════════════════════════════════════════════════
// NEDEN AYRI BIR KOMUT
// ══════════════════════════════════════════════════════════════════════════
// `_yeni_filmler.js --yaz` yalnızca VERİYİ tazeler; kütüphaneye film EKLEMEZ.
// Yeni giren bir film kütüphanede yoksa şeritte görünmez (yeni-filmler.js
// bilinmeyen id'yi atlar). Yani tam güncelleme İKİ iş ister:
//     1) veriyi tazele
//     2) listede olup kütüphanede olmayan filmleri ekle
// Bu betik ikisini SIRAYLA yapar; ayrıca filmleri ekledikten sonra
// kütüphane dosyalarını yeniden üretir.
//
// ⚠️ Film ekleme UZUN sürer (afiş + fragman + kare + etiket + oyuncu +
// ödül; film başına ~1-2 dk, KARE üretimi Gemini kotasına bağlı).
// Bu yüzden varsayılan davranış YALNIZCA VERİYİ TAZELEMEK + EKSİK FİLMLERİ
// RAPORLAMAKTIR. Filmleri gerçekten eklemek için `--filmleri-ekle`.
//
// KULLANIM:
//   node _vizyon_guncelle.js                  veriyi tazeler, rapor verir
//   node _vizyon_guncelle.js --filmleri-ekle  eksik filmleri de ekler
//                                             (uzun sürer)
//   node _vizyon_guncelle.js --kontrol        yalnızca durum (ağa gitmez)
//
// OTURUM NOTU: Render'a deploy statik dosyalarla gider; bu betik yerelde
// çalışır ve ürettiği `veriler-vizyon.js` commit'lenir. Yani güncelleme
// ritmi senin çalıştırmana bağlıdır (haftada bir yeterli).
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const KOK = __dirname;

const FILMLERI_EKLE = process.argv.includes('--filmleri-ekle');
const KONTROL = process.argv.includes('--kontrol');

function calistir(dosya, args, baslik) {
  console.log('\n' + '─'.repeat(64));
  console.log('▶ ' + baslik);
  console.log('─'.repeat(64));
  try {
    execFileSync(process.execPath, [path.join(KOK, dosya), ...(args || [])],
      { cwd: KOK, stdio: 'inherit', timeout: 3600000 });
    return true;
  } catch (e) {
    console.error('!! ' + dosya + ' HATA ile bitti (kod ' + (e.status || '?') + ')');
    return false;
  }
}

// ── --kontrol: ağa gitmeden durum ───────────────────────────────────────
if (KONTROL) {
  const yol = path.join(KOK, 'veriler-vizyon.js');
  if (!fs.existsSync(yol)) { console.log('veriler-vizyon.js YOK — ilk kez uret.'); process.exit(0); }
  const t = fs.readFileSync(yol, 'utf8');
  const uretim = (t.match(/uretim:\s*"([^"]+)"/) || [])[1] || '?';
  const pencere = (t.match(/pencereGun:\s*(\d+)/) || [])[1] || '?';
  const v = (t.match(/vizyon[\s\S]*?\]/g) || [''])[0];
  const y = (t.match(/yeni:\s*\[[\s\S]*?\]/) || [''])[0];
  const say = (s) => (s.match(/id:\s*"/g) || []).length;
  const yas = Math.floor((Date.now() - new Date(uretim).getTime()) / 864e5);
  console.log('=== VIZYON SERIDI DURUMU ===');
  console.log('  uretim       : ' + uretim + '  (' + yas + ' gun once)');
  console.log('  vizyon kaydi : ' + say(v) + '  (pencere ' + pencere + ' gun)');
  console.log('  yeni kaydi   : ' + say(y));
  // Ayar dosyasi
  try {
    const a = JSON.parse(fs.readFileSync(path.join(KOK, '_vizyon_ayar.json'), 'utf8'));
    console.log('  ayarlar      : vizyon ' + a.gun + ' gun | platform ' + a.akisGun + ' gun | oy esigi ' + a.enAzOy);
  } catch (e) {}
  if (yas >= 7) console.log('\n  !! ' + yas + ' gun gecmis — guncelleme zamani:');
  else console.log('\n  Guncel. Yine de tazelemek icin:');
  console.log('     node _vizyon_guncelle.js');
  process.exit(0);
}

// ── 1) Veriyi tazele ────────────────────────────────────────────────────
// `--tazele` ile onbellegi atla: kullanici "an guncellensin" istiyor.
console.log('=== YENI FILMLER SERIDI GUNCELLEME ===');
calistir('_yeni_filmler.js', ['--tazele', '--yaz'], '1) TMDB verisi tazeleniyor');

// ── 2) Eksik filmleri kontrol et ────────────────────────────────────────
console.log('\n' + '─'.repeat(64));
console.log('▶ 2) Kutuphanede olmayan filmler');
console.log('─'.repeat(64));
let eksikSayi = 0;
try {
  const c = execFileSync(process.execPath, [path.join(KOK, '_yeni_filmler.js'), '--dogrula'],
    { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  console.log(c.trim());
  const m = c.match(/kutuphanede OLMAYAN\s*:\s*(\d+)/);
  eksikSayi = m ? parseInt(m[1], 10) : 0;
} catch (e) {
  const c = (e.stdout || '').toString();
  if (c) console.log(c.trim());
  const m = c.match(/kutuphanede OLMAYAN\s*:\s*(\d+)/);
  eksikSayi = m ? parseInt(m[1], 10) : 0;
}

if (!eksikSayi) {
  console.log('\nSerit guncel: butun filmler kutuphanede.');
  console.log('Ana sayfayi yenilemek yeterli.');
  process.exit(0);
}

// ── 3) Filmleri ekle (isteğe bağlı) ─────────────────────────────────────
console.log('\n  ' + eksikSayi + ' film seritte ama kutuphanede YOK —');
console.log('  bu haliyle seritte GORUNMEZLER (yeni-filmler.js bilinmeyen id atlar).');
if (!FILMLERI_EKLE) {
  console.log('\n  Eklemek icin:  node _vizyon_guncelle.js --filmleri-ekle');
  console.log('  (uzun surer: afis + fragman + KARE + etiket + oyuncu + odul)');
  process.exit(0);
}

calistir('_film_ekle.js', ['--liste', '_yeni_filmler_liste.txt', '--yaz'], '3) Filmler kutuphaneye ekleniyor');
calistir('_afis_kalan.js', ['--yaz'], '4) Afisler');
calistir('_yt_trailer_bul.js', ['--idler', '_yeni_filmler_idler.txt', '--yaz'], '5) Fragmanlar');

console.log('\n' + '─'.repeat(64));
console.log('▶ 6) Kareler (film basina ~20 sn, Gemini kotasi: 3 model x dk 5)');
console.log('─'.repeat(64));
const idler = fs.readFileSync(path.join(KOK, '_yeni_filmler_idler.txt'), 'utf8')
  .trim().split(/\r?\n/).filter(Boolean);
let kareOk = 0, kareHata = 0;
for (const id of idler) {
  try {
    execFileSync(process.execPath, [path.join(KOK, '_kare_oto.js'), id, '--yaz'],
      { cwd: KOK, stdio: 'ignore', timeout: 300000 });
    kareOk++;
    process.stdout.write('\r  kare: ' + kareOk + ' ok, ' + kareHata + ' hata  (' + id + ')        ');
  } catch (e) {
    kareHata++;   // TMDB'de 3 uygun sahne yoksa normal (kural: uydurulmaz)
  }
}
console.log('');

calistir('_tamamla.js', ['--yaz'], '7) Etiket + oyuncu + fotograf');
if (calistir('_odul_cek.js', [], '8a) Oduller cekiliyor')) {
  calistir('_odul_uygula.js', ['--yaz'], '8b) Oduller uygulaniyor');
}
calistir('_liste_uret.js', [], '9) Liste dosyalari uretiliyor');

// ── 10) Veriyi son kez tazele (yeni filmler artik kutuphanede) ──────────
calistir('_yeni_filmler.js', ['--yaz'], '10) Serit verisi son kez tazeleniyor');

console.log('\n=== BITTI ===');
console.log('  kare: ' + kareOk + ' uretildi, ' + kareHata + ' atlandi (TMDB sahnesi yetersiz)');
console.log('\n!! SUNUCUYU YENIDEN BASLATIN !!');
console.log('   Sunucu film listesini acilista okur; yeni filmleri tanimasi icin');
console.log('   yeniden baslatilmali, aksi halde yorum/puan "film_yok" doner.');
console.log('   -> Ctrl+C, sonra:  node sunucu/sunucu.js');

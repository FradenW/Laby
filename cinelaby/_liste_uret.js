// _liste_uret.js — veriler.js'i UC dosyaya bolen URETICI.
//
// ══════════════════════════════════════════════════════════════════════
// NEDEN: veriler.js 651 KB ham / 151 KB brotli ve HER sayfada iniyor.
// Ama iceriginin buyuk kismi yalnizca film-detay sayfasinda kullaniliyor:
//
//   film blogu     satir 3-3516     107,9 KB br   (izle, roller, youtubeId)
//   yonetmen blogu satir 3517-3611    5,6 KB br
//   oyuncu blogu   satir 3612-5416   43,3 KB br   (1802 oyuncu)
//
// Liste sayfalari verinin yalnizca ~%11'ini kullaniyor.
//
// URETILEN DOSYALAR:
//   veriler-liste.js   FILM_KUTUPHANESI — 11 alan + kirpilmis ozet (~55 KB br)
//   veriler-cerceve.js YONETMEN_KUTUPHANESI + OYUNCU_KUTUPHANESI (~49 KB br)
//   veriler.js         DEGISMEZ — tam film blogu (izle/roller/youtubeId)
//
// ══════════════════════════════════════════════════════════════════════
// DIKKAT — veriler.js'e DOKUNULMAZ. Sebepler:
//   1) sunucu/filmler.js:26 bu dosyayi METIN olarak regex ile ayristiriyor;
//      /api/filmler ucu ve dehliz-robot buna bagli.
//   2) film-detay.html izle / roller / youtubeId alanlarini kullaniyor;
//      roller kaybolursa hem oyuncu cipindeki karakter adi hem robotun
//      "hangi rolde oynadi" cevabi sessizce olur.
//
// Kullanim:
//   node _liste_uret.js            -> uretir + fark raporu
//   node _liste_uret.js --kontrol  -> yalnizca dogrular (yazmaz)
// ══════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const KOK = __dirname;
const KAYNAK = path.join(KOK, 'veriler.js');
const HEDEF_LISTE = path.join(KOK, 'veriler-liste.js');
// ⚠️ 5 Ekim 2026: çerçeve dosyası İKİYE AYRILDI (mobil hız).
// NEDEN: `veriler-cerceve.js` 910 KB ham / 174 KB br tutuyordu ve
// OYUNCU_KUTUPHANESI (8044 kayıt) dosyanın ~%90'ıydı. Ama yönetmenler.html
// ve 4 yönetmen sayfası yalnızca YONETMEN_KUTUPHANESI'ni (92 kayıt)
// kullanıyor — yani sayfa başına ~155 KB br BOŞA iniyordu. İki dizi
// hiçbir sayfada AYNI ANDA gerekli değil; ayırmak saf kazanç.
const HEDEF_YONETMEN = path.join(KOK, 'veriler-yonetmen.js');
const HEDEF_OYUNCU = path.join(KOK, 'veriler-oyuncu.js');
const HEDEF_ONE_CIKAN = path.join(KOK, 'veriler-one-cikan.js');
// Ana sayfa vitrinleri (17 Ekim 2026 — açılış hızı; ayrıntı VITRIN_ALANLARI).
const HEDEF_VITRIN = path.join(KOK, 'veriler-vitrin.js');

// ── Liste dosyasinda tutulacak alanlar ───────────────────────────────
// Her alan en az bir sayfa tarafindan OKUNUYOR (grep ile dogrulandi):
//   tumdehlizler : ad, yil, afis, temalar
//   turler       : + turler, imdb  (ozet 13 Ekim 2026'da KALDIRILDI)
//   oyuncular    : ad, oyuncular
//   yonetmenler  : ad, temalar, yonetmen_adi
//   index        : ad, temalar, oyuncular, turler
//   liste/listeler/profil : ad, yil, afis, yonetmen_adi, imdb
//   kartlar.js   : id, ad, afis, temalar, yil
//   gunluk-bilgi : id (filmBul icin ad/yil/afis)
// ⚠️ `imdb_oy` EKLENDİ (17 Ekim 2026): IMDb puanının yanında "… oy" gösterilir.
// CIKARILAN'a EKLEME — o zaman "beklenmeyen alan düşüşü" nöbetçisi reddeder.
//
// ⚠️⚠️ `ozet`, `sure`, `tersKose` ÇIKARILDI (17 Ekim 2026 — SAYFA HIZI).
// Ölçüm: `ozet` tek başına brotli 425 KB tutuyordu (dosya 1.007 → 582 KB);
// üçü birlikte ~490 KB. Hiçbir liste sayfası bunları GÖSTERMİYOR:
//   · ozet      → turler.html kartı 13 Ekim 2026'da özeti kaldırdı (tema
//                 çipleri/başlık kullanılıyor); film-detay özeti
//                 `/api/film/<id>`'den alır (bkz. film-veri.js). grep ile
//                 doğrulandı: veriler-liste.js yükleyen 18 sayfanın hiçbiri
//                 (turler.html dahil) `.ozet` okumuyor.
//   · sure      → liste sayfalarında hiç gösterilmiyor (film-detay API'den).
//   · tersKose  → SPOILER; zaten "hiçbir sayfada yazılmaz" kuralı vardı.
// Mobil ölçüm: bu dosya 1.25 MB iniyordu ve ana sayfa açılışını 8.6 sn
// yapıyordu (1.6 Mbit + 4× CPU).
// `ad_tr` (18 Ekim 2026): Türkçe ad — ARAMA için (görünümde `ad` kalır).
// "esaretin bedeli" yazınca The Shawshank Redemption bulunsun.
const LISTE_ALANLARI = ['id', 'ad', 'ad_tr', 'yil', 'imdb', 'imdb_oy', 'turler', 'temalar',
    'yonetmen_adi', 'oyuncular', 'afis'];

// NOT: `ozet` artık liste dosyasına hiç girmiyor (17 Ekim 2026, sayfa hızı) —
// özeti gösteren tek sayfa (film-detay) onu `/api/film/<id>`'den alır.

// ── Yardimci: dize-farkinda parantez eslestirme ──────────────────────
// Regex ile dizi cikarmak tehlikeli (iceride "]" ve "[" var). Bu yuzden
// tirnak/kacis durumunu izleyerek derinlik sayiyoruz.
function diziCikar(kaynak, baslangicIfadesi) {
    const bas = kaynak.indexOf(baslangicIfadesi);
    if (bas < 0) throw new Error('bulunamadi: ' + baslangicIfadesi);
    const acilis = kaynak.indexOf('[', bas);
    if (acilis < 0) throw new Error('dizi acilisi yok: ' + baslangicIfadesi);

    let derinlik = 0, tirnak = null, kacis = false;
    for (let i = acilis; i < kaynak.length; i++) {
        const c = kaynak[i];
        if (kacis) { kacis = false; continue; }
        if (c === '\\') { kacis = true; continue; }
        if (tirnak) { if (c === tirnak) tirnak = null; continue; }
        if (c === '"' || c === "'" || c === '`') { tirnak = c; continue; }
        if (c === '[') derinlik++;
        else if (c === ']') {
            derinlik--;
            if (derinlik === 0) return { metin: kaynak.slice(acilis, i + 1), bas: acilis, son: i + 1 };
        }
    }
    throw new Error('dizi kapanisi bulunamadi: ' + baslangicIfadesi);
}

// ── Kaynagi oku ──────────────────────────────────────────────────────
const kaynak = fs.readFileSync(KAYNAK, 'utf8');

const filmBlok = diziCikar(kaynak, 'FILM_KUTUPHANESI =');
const yonBlok = diziCikar(kaynak, 'YONETMEN_KUTUPHANESI =');
const oyuBlok = diziCikar(kaynak, 'OYUNCU_KUTUPHANESI =');

const FILMLER = eval(filmBlok.metin);
const YONETMENLER = eval(yonBlok.metin);
const OYUNCULAR = eval(oyuBlok.metin);

// KAYNAK sayilari — asagidaki "korundu" kontrolu BUNLARLA karsilastirir.
// Sabit deger (92 / 1802) kullanilmaz: film eklendikce oyuncu sayisi artar.
const kaynakYonetmen = YONETMENLER.length;
const kaynakOyuncu = OYUNCULAR.length;

console.log('=== KAYNAK ===');
console.log('  film: ' + FILMLER.length + ' | yonetmen: ' + YONETMENLER.length + ' | oyuncu: ' + OYUNCULAR.length);

// ── Liste verisini uret ──────────────────────────────────────────────
// Alanlar olduğu gibi kopyalanır (özel kırpma kuralı kalmadı — `ozet`
// artık liste dosyasına hiç girmiyor).
const listeVerisi = FILMLER.map(function (f) {
    var o = {};
    LISTE_ALANLARI.forEach(function (k) {
        if (f[k] === undefined) return;
        o[k] = f[k];
    });
    return o;
});

// ── Metne cevir (okunabilir, proje uslubuna yakin) ───────────────────
function filmSatiri(f) {
    var parcalar = [];
    LISTE_ALANLARI.forEach(function (k) {
        if (f[k] === undefined) return;
        parcalar.push(k + ': ' + JSON.stringify(f[k]));
    });
    return '    { ' + parcalar.join(', ') + ' }';
}
function basitSatiri(o) {
    return '    { ' + Object.keys(o).map(function (k) {
        return k + ': ' + JSON.stringify(o[k]);
    }).join(', ') + ' }';
}

const listeCikti =
    '// veriler-liste.js — FILM_KUTUPHANESI (HAFIF SURUM, OTOMATIK URETILDI)\n' +
    '//\n' +
    '// BU DOSYA ELLE DUZENLENMEZ. Kaynagi veriler.js\'tir; uretmek icin:\n' +
    '//     node _liste_uret.js\n' +
    '//\n' +
    '// NEDEN AYRI: tam veriler.js 651 KB ham / 151 KB brotli ve her sayfada\n' +
    '// iniyordu; oysa liste sayfalari icerigin yalnizca ~%11\'ini kullaniyor.\n' +
    '// Bu surum ' + LISTE_ALANLARI.length + ' alan tasir: ' + LISTE_ALANLARI.join(', ') + '\n' +
    '//\n' +
    '// CIKARILAN ALANLAR ve nerede kullanildiklari (hepsi YALNIZ film-detay):\n' +
    '//   izle (79 KB)  — platform rozetleri\n' +
    '//   roller (64 KB) — oyuncu-rol eslestirmesi + robotun rol cevabi\n' +
    '//   youtubeId     — fragman\n' +
    '//   analiz        — zaten bos; metinler veriler-analiz.js\'te\n' +
    '//\n' +
    '// DIZI ADI AYNI TUTULDU (FILM_KUTUPHANESI): 15 sayfa onu dogrudan\n' +
    '// dizi olarak kullaniyor; ad degistirmek hepsini kirardi. film-detay.html\n' +
    '// bu dosyayi YALNIZCA "benzer filmler" hesabi icin yukler; bu film\n' +
    '// ayrica `/api/film/<id>` ucundan gelir (film-veri.js).\n' +
    '// NOT: ozet/sure/tersKose bu dosyaya GİRMEZ (17 Ekim 2026 — sayfa hızı;\n' +
    '// hiçbir liste sayfası bunları göstermiyor).\n\n' +
    'const FILM_KUTUPHANESI = [\n' +
    listeVerisi.map(filmSatiri).join(',\n') + '\n' +
    '];\n';

// ── İKİYE AYRILMIŞ ÇERÇEVE DOSYALARI (5 Ekim 2026) ───────────────────
// `veriler-yonetmen.js` : yalnızca YONETMEN_KUTUPHANESI (92 kayıt, küçük)
// `veriler-oyuncu.js`   : yalnızca OYUNCU_KUTUPHANESI (~8000 kayıt, büyük)
// Hangi sayfa hangisini yükler:
//   yonetmenler.html + 4 yönetmen sayfası → veriler-yonetmen.js
//   oyuncular.html                        → veriler-oyuncu.js
//   index.html                            → İKİSİ (ikisini de kullanıyor)
//   film-detay.html                       → veriler.js (tam sürüm) yeter
const yonetmenCikti =
    '// veriler-yonetmen.js — YONETMEN_KUTUPHANESI (OTOMATIK URETILDI)\n' +
    '//\n' +
    '// BU DOSYA ELLE DUZENLENMEZ. Kaynagi veriler.js\'tir; uretmek icin:\n' +
    '//     node _liste_uret.js\n' +
    '//\n' +
    '// NEDEN AYRI (eskiden veriler-cerceve.js icinde OYUNCU ile birlikteydi):\n' +
    '// cerceve dosyasi 910 KB tutuyordu ve %90\'i OYUNCU_KUTUPHANESI\'ydi.\n' +
    '// yonetmenler.html ve 4 yonetmen sayfasi yalnizca bu diziyi kullandigi\n' +
    '// icin 8000 kisilik oyuncu listesini BOSUNA indiriyordu. Ayirmak,\n' +
    '// bu sayfalarda ~155 KB brotli tasarruf saglar.\n\n' +
    'const YONETMEN_KUTUPHANESI = [\n' +
    YONETMENLER.map(basitSatiri).join(',\n') + '\n' +
    '];\n';

const oyuncuCikti =
    '// veriler-oyuncu.js — OYUNCU_KUTUPHANESI (OTOMATIK URETILDI)\n' +
    '//\n' +
    '// BU DOSYA ELLE DUZENLENMEZ. Kaynagi veriler.js\'tir; uretmek icin:\n' +
    '//     node _liste_uret.js\n' +
    '//\n' +
    '// Yalnizca oyuncular.html kullanir. Yonetmen dizisi kardes dosyada\n' +
    '// (veriler-yonetmen.js) — ikisi ayni sayfada AYNI ANDA gerekli degil,\n' +
    '// bu yuzden ayri tutulur (bkz. _liste_uret.js notu).\n\n' +
    'const OYUNCU_KUTUPHANESI = [\n' +
    OYUNCULAR.map(basitSatiri).join(',\n') + '\n' +
    '];\n';

// ── ANA SAYFA VİTRİN DOSYASI (17 Ekim 2026 — ana sayfa hızı) ──────────
// ⚠️ NEDEN: index.html açılışta `veriler-liste.js`'in TAMAMINI indiriyordu
// (695 KB br) ve mobilde açılış ~6 sn sürüyordu. Oysa ÜST BÖLÜMDEKİ
// vitrinler (günün 3 filmi, günün oyuncuları, tür vitrini) yalnızca
// id/ad/yil/afis + turler/temalar okuyor → 223 KB yetiyor.
// `oyuncular` alanı (292 KB) yalnızca ARAMA için gerekir; arama kullanıcı
// yazınca `veriler-liste.js` tembel indirilir.
const VITRIN_ALANLARI = ['id', 'ad', 'ad_tr', 'yil', 'afis', 'temalar', 'turler'];
const vitrinVerisi = FILMLER.map(function (f) {
    var o = {};
    VITRIN_ALANLARI.forEach(function (k) { if (f[k] !== undefined) o[k] = f[k]; });
    return o;
});
const vitrinCikti =
    '// veriler-vitrin.js — ANA SAYFA vitrinleri (OTOMATIK URETILDI)\n' +
    '//\n' +
    '// BU DOSYA ELLE DUZENLENMEZ. Kaynagi veriler.js\'tir; uretmek icin:\n' +
    '//     node _liste_uret.js\n' +
    '//\n' +
    '// YALNIZCA index.html kullanir; yalniz 6 alan tasir (' +
    VITRIN_ALANLARI.join(', ') + ').\n' +
    '// Amaç: açılışta `veriler-liste.js` (695 KB br) yerine bunu (223 KB br)\n' +
    '// indirmek. Arama için gereken `oyuncular` alanı burada YOK —\n' +
    '// kullanıcı aramaya yazınca veriler-liste.js tembel indirilir.\n\n' +
    'const VITRIN_FILMLERI = [\n' +
    vitrinVerisi.map(filmSatiri).join(',\n') + '\n' +
    '];\n';

// ── Boyut raporu ─────────────────────────────────────────────────────
function boyut(metin) {
    const b = Buffer.from(metin, 'utf8');
    return {
        ham: b.length,
        br: zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length,
    };
}
const kb = (n) => (n / 1024).toFixed(1);
const tamB = boyut(kaynak);
const listeB = boyut(listeCikti);
const yonetmenB = boyut(yonetmenCikti);
const oyuncuB = boyut(oyuncuCikti);

// ── index için "öne çıkan oyuncular" (5 Ekim 2026, mobil hız) ────────
// index.html yalnızca "Günün Oyuncuları" kutusunu çizmek için
// OYUNCU_KUTUPHANESI'ni kullanıyor ve bunu 3+ filme sahip kişilerle
// SÜZÜYOR (index.html `oneCikanOyuncular`). Yani 8044 kişilik listenin
// yalnızca küçük bir kısmına ihtiyaç var. Tam dosya 891 KB ham / 169 KB br
// indiriliyordu; bu kutu için fazlasıyla israf.
// Aşağısı aynı süzgeci üretim anında uygular: 3+ filmde geçen kişiler.
const oyuncuSayisi = {};
FILMLER.forEach((f) => {
    if (!f.oyuncular) return;
    String(f.oyuncular).split(',').forEach((a) => {
        a = a.trim();
        if (a) oyuncuSayisi[a] = (oyuncuSayisi[a] || 0) + 1;
    });
});
// ⚠️ `filmSayisi` EKLENDİ (17 Ekim 2026 — ana sayfa hızı): index.html
// "N film" alt satırını çizmek için TÜM liste dosyasındaki `oyuncular`
// alanını tarayıp sayıyordu. Sayı artık üretimde hesaplanıp buraya yazılır;
// böylece index ağır listeye hiç ihtiyaç duymaz (bkz. veriler-vitrin.js).
const ONE_CIKAN = OYUNCULAR
    .filter((o) => (oyuncuSayisi[o.ad] || 0) >= 3)
    .map((o) => Object.assign({}, o, { filmSayisi: oyuncuSayisi[o.ad] }));
const oneCikanCikti =
    '// veriler-one-cikan.js — "Günün Oyuncuları" için ÖNE ÇIKAN oyuncular\n' +
    '// (OTOMATIK URETILDI)\n' +
    '//\n' +
    '// BU DOSYA ELLE DUZENLENMEZ. Kaynagi veriler.js\'tir; uretmek icin:\n' +
    '//     node _liste_uret.js\n' +
    '//\n' +
    '// NEDEN: index.html "Günün Oyuncuları" kutusu için OYUNCU_KUTUPHANESI\'ni\n' +
    '// KULLANIYOR ama yalnızca 3+ filmde geçenleri süzüyor (kullanıcı isteği:\n' +
    '// figüran değil tanıdık isim gelsin). Tam liste 891 KB; bu dosya yalnızca\n' +
    '// o süzülmüş kümeyi taşır. olcu: sulenmis ' + ONE_CIKAN.length +
    ' / toplam ' + OYUNCULAR.length + '\n' +
    '// `filmSayisi`: kutunun alt satırındaki "N film" — index.html bunu\n' +
    '// eskiden tüm liste dosyasını tarayarak hesaplıyordu (17 Ekim 2026).\n\n' +
    'const ONE_CIKAN_OYUNCULAR = [\n' +
    ONE_CIKAN.map(basitSatiri).join(',\n') + '\n' +
    '];\n';
const oneCikanB = boyut(oneCikanCikti);
const vitrinB = boyut(vitrinCikti);

console.log('\n=== URETILEN BOYUTLAR ===');
console.log('  veriler.js (tam, degismez) : ham ' + kb(tamB.ham) + 'KB | br ' + kb(tamB.br) + 'KB');
console.log('  veriler-vitrin.js          : ham ' + kb(vitrinB.ham) + 'KB | br ' + kb(vitrinB.br) +
    'KB (ANA SAYFA acilisi — arama haric)');
console.log('  veriler-liste.js           : ham ' + kb(listeB.ham) + 'KB | br ' + kb(listeB.br) + 'KB');
console.log('  veriler-yonetmen.js        : ham ' + kb(yonetmenB.ham) + 'KB | br ' + kb(yonetmenB.br) + 'KB');
console.log('  veriler-oyuncu.js          : ham ' + kb(oyuncuB.ham) + 'KB | br ' + kb(oyuncuB.br) + 'KB');
console.log('  veriler-one-cikan.js       : ham ' + kb(oneCikanB.ham) + 'KB | br ' + kb(oneCikanB.br) +
    'KB (' + ONE_CIKAN.length + ' kisi, index icin)');
console.log('  (eski veriler-cerceve.js ikisinin toplamiydi: ham ' +
    kb(yonetmenB.ham + oyuncuB.ham) + 'KB — artik bolundu;' +
    '\n   yonetmen sayfalari yalnizca ' + kb(yonetmenB.br) + 'KB br indirir)');
console.log('\n  Liste sayfasi bugun : ' + kb(tamB.br) + 'KB br');
console.log('  Liste sayfasi sonra : ' + kb(listeB.br) + 'KB br  (' +
    (100 - listeB.br / tamB.br * 100).toFixed(0) + '% az)');

// ── Veri kaybi kontrolu ──────────────────────────────────────────────
console.log('\n=== DOGRULAMA ===');
let hata = 0;
const listeIdler = new Set(listeVerisi.map((f) => f.id));
FILMLER.forEach((f) => {
    if (!listeIdler.has(f.id)) { console.log('  HATA  film kayip: ' + f.id); hata++; }
});
// Her kayitta zorunlu alanlar var mi?
const ZORUNLU = ['id', 'ad', 'yil', 'afis', 'turler', 'temalar'];
listeVerisi.forEach((f) => {
    ZORUNLU.forEach((k) => {
        if (f[k] === undefined || f[k] === null || f[k] === '') {
            console.log('  HATA  ' + f.id + ': "' + k + '" bos');
            hata++;
        }
    });
});

// ALAN KAPSAMA: kaynakta olan ama ciktiya girmeyen HER alan raporlanir.
// (Bu kontrol olmadan istege bagli alanlar — orn. tersKose — sessizce
//  dusebilirdi; Object.keys(ilkKayit) yaniltir cunku o alan yalnizca
//  bazi filmlerde var.)
const kaynakAlanlar = new Set();
FILMLER.forEach((f) => Object.keys(f).forEach((k) => kaynakAlanlar.add(k)));
const cikanAlanlar = new Set();
listeVerisi.forEach((f) => Object.keys(f).forEach((k) => cikanAlanlar.add(k)));
const dusen = [...kaynakAlanlar].filter((k) => !cikanAlanlar.has(k));
console.log('  cikarilan alanlar (bilincli): ' + dusen.join(', '));
// BILINCLI olarak liste dosyasina GIRMEYEN alanlar. Liste sayfalari bunlari
// kullanmaz; yalnizca film-detay sayfasi kullanir (tam veriler.js yukler).
//   izle/roller/youtubeId/analiz : agir alanlar (veri bolme karari)
//   tmdbId                       : detay sayfasinda KARE ureten araclarin
//                                  kullandigi kaynak kimligi (bkz. _kare_oto.js)
// Kasıtlı olarak çıkarılan alanlar. `ozet`/`sure`/`tersKose` 17 Ekim 2026'da
// eklendi (sayfa hızı — hiçbir liste sayfası bunları okumuyor; ayrıntı
// LISTE_ALANLARI başlığında).
const CIKARILAN = new Set(['izle', 'roller', 'youtubeId', 'analiz', 'tmdbId',
    'ozet', 'sure', 'tersKose']);
dusen.forEach((k) => {
    if (!CIKARILAN.has(k)) {
        console.log('  HATA  beklenmeyen alan dususu: "' + k + '"');
        hata++;
    }
});
// ⚠️ KORUNAN ALAN KONTROLÜ (17 Ekim 2026 — güncellendi).
// ÖNCE: `tersKose` ve `ozet` sayıları karşılaştırılıyordu. İkisi artık
// KASITLI olarak çıkarıldı (sayfa hızı; hiçbir liste sayfası okumuyor),
// bu yüzden eski kontrol "HATA" veriyordu. Kaldırılan alanları değil,
// KALAN alanların tam olduğunu doğruluyoruz.
const kalanTam = FILMLER.filter((f) => f.temalar && f.temalar.length > 0).length;
const kalanListe = listeVerisi.filter((f) => f.temalar && f.temalar.length > 0).length;
console.log('  temalar: kaynak ' + kalanTam + ' | cikti ' + kalanListe +
    (kalanTam === kalanListe ? ' (tam)' : '  <<< HATA'));
if (kalanTam !== kalanListe) hata++;
const oyTam = FILMLER.filter((f) => f.imdb_oy !== undefined).length;
const oyListe = listeVerisi.filter((f) => f.imdb_oy !== undefined).length;
console.log('  imdb_oy: kaynak ' + oyTam + ' | cikti ' + oyListe +
    (oyTam === oyListe ? ' (tam)' : '  <<< HATA'));
if (oyTam !== oyListe) hata++;
console.log('  film sayisi korundu: ' + (listeVerisi.length === FILMLER.length ? 'EVET' : 'HAYIR') +
    ' (' + listeVerisi.length + ')');
// ⚠️ SABIT BEKLENEN DEGER KULLANMA. Burada eskiden `=== 92` ve `=== 1802`
// yaziyordu; film eklendikce oyuncu sayisi arttigi icin kontrol SUREKLI
// "HATA" veriyordu ve gercek hatayi gizleyecek hale gelmisti.
console.log('  yonetmen korundu: ' + (YONETMENLER.length === kaynakYonetmen ? 'EVET (' + kaynakYonetmen + ')' : 'HATA: kaynak ' + kaynakYonetmen + ' -> cikti ' + YONETMENLER.length));
console.log('  oyuncu korundu: ' + (OYUNCULAR.length === kaynakOyuncu ? 'EVET (' + kaynakOyuncu + ')' : 'HATA: kaynak ' + kaynakOyuncu + ' -> cikti ' + OYUNCULAR.length));
console.log('  alan kontrolu: ' + (hata ? hata + ' HATA' : 'temiz'));

// tailwind benzeri sizinti kontrolu: 'izle'/'roller' liste dosyasina girmis mi?
['izle:', 'roller:', 'youtubeId:'].forEach((anahtar) => {
    if (listeCikti.indexOf(anahtar) >= 0) { console.log('  HATA  liste dosyasinda ' + anahtar + ' var!'); hata++; }
});
if (!hata) console.log('  agir alanlar (izle/roller/youtubeId) liste dosyasinda YOK: EVET');

if (process.argv.indexOf('--kontrol') >= 0) {
    console.log('\n(--kontrol: yazilmadi)');
    process.exit(hata ? 1 : 0);
}
if (hata) { console.log('\nHATA VAR — yazilmadi.'); process.exit(1); }

fs.writeFileSync(HEDEF_LISTE, listeCikti, 'utf8');
fs.writeFileSync(HEDEF_YONETMEN, yonetmenCikti, 'utf8');
fs.writeFileSync(HEDEF_OYUNCU, oyuncuCikti, 'utf8');
fs.writeFileSync(HEDEF_ONE_CIKAN, oneCikanCikti, 'utf8');
fs.writeFileSync(HEDEF_VITRIN, vitrinCikti, 'utf8');
console.log('\nYAZILDI:');
console.log('  ' + HEDEF_LISTE);
console.log('  ' + HEDEF_VITRIN);
console.log('  ' + HEDEF_YONETMEN);
console.log('  ' + HEDEF_OYUNCU);
console.log('  ' + HEDEF_ONE_CIKAN);

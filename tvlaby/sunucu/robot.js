// sunucu/robot.js — TVLaby yapay zeka rehberi (Gemini)
//
// NE YAPAR: Kullanici dogal dille soru sorar ("Natalie Portman baska hangi
// dizilerde oynadi?", "2001 yilinda ne cikmis?"). Bu modul:
//   1) Soruyu inceler, kütüphanede ARAMA yapar (filmler.js)
//   2) Bulunan GERCEK kayitlari modele baglam olarak verir
//   3) Model cevabi bizim veriye dayanarak yazar
//
// NEDEN ARAMA ONCE: model 206 dizii ezbere bilmez; bilse de uydurur.
// Kütüphaneden gelen veri KESIN. Model yalnizca onu dil'e cevirir.
//
// GUVENLIK KARARLARI:
//   - API anahtari YALNIZCA sunucuda durur (.env -> GEMINI_API_KEY).
//     Tarayiciya asla gitmez; istemci yalnizca /api/robot'a soru yollar.
//   - Ters kose (spoiler) korunur: modele, ters kose dizileri ISARETLENIR
//     ve "bu dizi ters kose mu" sorusuna cevap vermemesi SOYLENIR.
//   - Hiz siniri vardir (istemci basina dakikada N soru).
//   - Soru uzunlugu sinirlidir.
//
// MODEL SECIMI: gemini-2.0-flash — ucretsiz kotta en comert ve hizli.
// NEDEN flash: yanit suresi 1-2 sn; pro modeli 5+ sn surer ve ucretsiz
// kotta daha cabuk tukenir. Bu is icin flash fazlasiyla yeterli.

const filmler = require('./filmler');
const anahtarModul = require('./anahtar');
// Pro uyelik sorgusu icin (bkz. sor() — pro bayragi DB'den okunur).
const { sorgu } = require('./veritabani');

// ── Model secimi ─────────────────────────────────────────────────────────
// NEDEN SABIT TEK MODEL DEGIL (yasanan sorun): once MODEL = 'gemini-2.0-flash'
// yazilmisti. Kurulum testi sunu gosterdi:
//   "models/gemini-2.5-flash is no longer available to new users.
//    Please update your code to use models/gemini-3.6-flash"
// Yani Google modelleri emekliye ayiriyor ve yeni anahtarlar eski model
// adlarini kullanamiyor. Tek isme sabitlenmek, siteyi sessizce bozar.
//
// COZUM: aday listesi sirayla denenir; ILK CALISAN hatirlanir. Google bir
// modeli kaldirirsa sunucu kendiliginden bir sonrakine duser — kod
// degistirmeye gerek kalmaz.
//
// SIRA MANTIGI: once Google'in onerdigi guncel adlar, sonra "latest"
// takma adlari (bunlar kendiliginden guncellenir — en dayanikli secenek),
// en sonda eski adlar (bazi hesaplarda hala acik olabilir).
const MODEL_ADAYLARI = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

// Calisan model/strateji hatirlanir; her istekte listeyi bastan denemeyiz.
//
// ONEMLI: bu ikisi YALNIZCA basarili bir turdan sonra dolar. Ilk istek
// her zaman tam denemeyi yapar (kullanici biraz bekler), sonrakiler
// dogrudan hatirlanan ikiliye gider.
let secilenModel = null;
let secilenStrateji = null;   // STRATEJILER icindeki indeks

function ucAdresi(model) {
  return 'https://generativelanguage.googleapis.com/v1beta/models/' +
    model + ':generateContent?key=';
}

// ── KOTA KORUMASI (en onemli kisim) ──────────────────────────────────────
//
// YASANAN SORUN: 429 "You exceeded your current quota" ile karsilastik.
// Sebep, onceki surumun HER SORU icin 5 model × 2 strateji × 3 tekrar = 30
// cagri yapmasiydi. Ucretsiz kota ~200 istek/gun oldugu icin 7 SORU
// kotayi bitiriyordu.
//
// ARTIK KURAL: bir soru icin EN FAZLA 2 GERCEK CAGRI.
//   1. birincil: hatirlanan (veya ilk) model, dusunme kapali
//   2. yalnizca YAPISAL hata varsa (404 model yok / 400 ayar reddedildi)
//      bir kez yedek dene
//
// GUNCELLEME (22 Eylul 2026) — 429 YANLIS YORUMLANIYORDU:
// Yukaridaki "kota (429) gorulunce DUR" karari eksikti. 429 TEK BIR SEY
// demek degildir:
//   a) gunluk kota gercekten bitti        -> beklemek gerekir
//   b) BU MODELDE ucretsiz hak yok (0)    -> o model asla calismaz
// (b) cok yaygin: ucretsiz hesaplarda yeni modeller icin ayrilan kota sifir
// olabiliyor ve ILK istek bile aninda 429 donuyor. Eski kod bunu (a) sanip
// butun ozelligi 15 dakika kilitliyordu. Kullanici "daha ilk sorumda gunluk
// hak doldu dedi" diye bildirdi — teshis tam olarak buydu.
//
// COZUM: 429 alinca LISTEDEKI SONRAKI MODEL denenir. Bedavadir: reddedilen
// istek kota harcamaz (istek islenmeden geri cevrilir). Ancak TUM modeller
// 429 verirse gercekten kota dolmustur — kilit o zaman vurulur.
const EN_COK_CAGRI = 2;

// GECICI (yogunluk kaynakli) kodlar.
// DIKKAT: 429 BURADA YOK. 429 kota duvari demektir, "birazdan duzelir"
// degil. Onu tekrar denemek kotayi bosa harcar.
const GECICI_KODLAR = [500, 502, 503];
const ILK_BEKLEME_MS = 900;

function geciciMi(kod) {
  return GECICI_KODLAR.indexOf(kod) !== -1;
}

function uyu(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

// ── Cevap onbellegi ──────────────────────────────────────────────────────
// NEDEN: en etkili kota korumasi. Ayni soru ikinci kez soruldugunda
// API'ye HIC gidilmez. "Natalie Portman hangi dizilerde" gibi populer
// sorular tek cagriyla binlerce kez cevaplanabilir.
//
// SINIR: 6 saat TTL + 300 kayit. Dizi verisi degismedigi icin uzun TTL
// guvenli; yine de sinirli tutuyoruz ki bellek sismesin.
//
// ONEMLI: yalnizca GECMISSIZ sorular onbelleklenir. Takip sorulari
// ("peki rolu neydi?") onceki mesaja baglidir; onlar onbelleklenemez.
const cevapOnbellegi = new Map();
const ONBELLEK_TTL_MS = 6 * 60 * 60 * 1000;
const ONBELLEK_EN_COK = 300;

function onbellekAl(anahtar) {
  const kayit = cevapOnbellegi.get(anahtar);
  if (!kayit) return null;
  if (Date.now() - kayit.zaman > ONBELLEK_TTL_MS) {
    cevapOnbellegi.delete(anahtar);
    return null;
  }
  return kayit;
}

function onbellegeKoy(anahtar, cevap, kaynaklar) {
  if (cevapOnbellegi.size >= ONBELLEK_EN_COK) {
    // En eski kaydi at (Map ekleme sirasini korur)
    const ilk = cevapOnbellegi.keys().next().value;
    if (ilk !== undefined) cevapOnbellegi.delete(ilk);
  }
  cevapOnbellegi.set(anahtar, { cevap: cevap, kaynaklar: kaynaklar, zaman: Date.now() });
}

// Kota durumu: kota doldugunda bir sure yeni istek denemeyiz.
// NEDEN: kota doluyken gelen her soru bosa bir cagri yapar ve kotanin
// yenilenmesini beklemez. 15 dakika sessizlik makul bir varsayim.
let kotaDolduZamani = 0;
const KOTA_SESSIZLIK_MS = 15 * 60 * 1000;

// Kisa kilit: "dakikada N istek" siniri asildiginda. Bu GECICIDIR (saniyeler
// sonra duzelir), gunluk kota gibi saatlerce surmez. Ikisini ayni kefeye
// koymak, kullaniciyi dakikalarca bos yere bekletirdi.
let kisaKilitZamani = 0;
const KISA_KILIT_MS = 60 * 1000;

// Teshis: en son gorulen 429'un TURU. /api/robot/durum uzerinden
// gorunur — uzak sunucuda log okumadan sebebi anlamak icin.
let sonKotaTuru = null;

// Teshis: istemciye donen son hata kodu ('robot_yanit_vermedi' gibi).
// Kullanici "hata verdi" dediginde hangi hatayi gordugunu durum ucundan
// okuyabiliriz — log aramaya gerek kalmaz.
let sonHata = null;

function kotaDoldu() {
  kotaDolduZamani = Date.now();
}

function kisaKilit() {
  kisaKilitZamani = Date.now();
}

function kisaKilitliMi() {
  return !!kisaKilitZamani && (Date.now() - kisaKilitZamani) < KISA_KILIT_MS;
}

// 429 yanitinin GOVDESINI okur ve hangi sinirin asildigini cikarir.
//
// NEDEN GEREKLI (yasanan sorun): 429 gelince kod "gunluk kota doldu" diye
// 15 dakika kilit vuruyordu. Oysa 429'un en az uc ayri anlami var ve
// Google hangisi oldugunu govdede YAZIYOR:
//
//   ...PerDay...PerProject...    -> gunluk kota bitti (saatler surer)
//   ...PerMinute...              -> dakikalik hiz siniri (saniyeler surer)
//   ...PerModel...               -> yalnizca o MODEL tukendi; digeri denenir
//
// Google govdeyi su bicimde dondurur:
//   "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier"
//
// Buna bakmadan karar vermek, gecici bir hiz sinirini "bugunluk bitti"
// diye kullaniciya bildirmek demektir — tam olarak yasanan hata.
function kotaTuru(govdeMetni) {
  const m = /quotaId"\s*:\s*"([^"]+)"/.exec(String(govdeMetni || ''));
  const kimlik = m ? m[1] : '';
  if (/per\s*day/i.test(kimlik)) return 'gunluk';
  if (/per\s*minute/i.test(kimlik)) return 'dakikalik';
  if (kimlik) return 'dakikalik';     // bilinmeyen kimlik: temkinli ol, kisa kilitle
  // Govdede quotaId yok. Metinde ipucu ara.
  if (/exceeded your current quota/i.test(govdeMetni || '')) return 'gunluk';
  return 'bilinmiyor';
}

function kotaDoluMu() {
  // DIKKAT — burada `!!` SART. Onsuz `kotaDolduZamani` 0 iken ifade
  // `0 && ...` olur ve JS `&&` ilk FALSY degeri dondurdugu icin sonuc
  // `false` degil `0` olur. JSON'da "kotaDoldu": 0 cikar; istemcide
  // dogru calisir ama tip yanlistir ve `=== false` karsilastirmasi
  // sessizce bozulur. (Test bunu yakaladi.)
  return !!kotaDolduZamani && (Date.now() - kotaDolduZamani) < KOTA_SESSIZLIK_MS;
}

// ── Sinirlar ──────────────────────────────────────────────────────────────
// ⚠️ PRO (12 Ekim 2026): bu degerler artik UCRETSIZ varsayilanlardir.
// Pro uye icin PRO_* karsiliklari kullanilir (bkz. sinirlar(pro) asagida).
const SORU_EN_COK = 500;        // karakter
const GECMIS_EN_COK = 8;        // tasinan son mesaj sayisi (4 tur)
const BAGLAM_FILM_EN_COK = 12;  // modele verilecek en fazla dizi kaydi
const YANIT_EN_COK = 1200;      // govdede kabul edilen en fazla istek boyutu

// Pro karsiliklari — 4x baglam, 2x gecmis, 4x token, 4x hiz.
const PRO_GECMIS_EN_COK = 16;         // 8 tur
const PRO_BAGLAM_FILM_EN_COK = 48;    // 12 -> 48
const PRO_DAKIKADA_EN_COK = 24;       // 6 -> 24
const PRO_MAX_TOKEN = 8192;           // ust sinir

// Pro kullaniciya ozel limit seti. Tek yerden okunur ki tutarsizlik olmasin.
function sinirlar(pro) {
  return pro
    ? { gecmis: PRO_GECMIS_EN_COK, baglamDizi: PRO_BAGLAM_FILM_EN_COK,
        dakikada: PRO_DAKIKADA_EN_COK }
    : { gecmis: GECMIS_EN_COK, baglamDizi: BAGLAM_FILM_EN_COK,
        dakikada: DAKIKADA_EN_COK };
}

// ── Hiz siniri ────────────────────────────────────────────────────────────
// NEDEN AYRI: kimlik.js'teki sinir giris denemeleri icin (15 dakikada 20).
// Robotun ritmi farkli — dakikada birkac soru normal, 20'si anormal.
// Ucretsiz Gemini kotasi gunluk/dakikalik; kotayi tuketmemek icin siki tut.
//
// ⚠️ ANAHTAR artik IP DEGIL, girisli kullanici ise "u:<id>", degilse IP.
// NEDEN: Pro limiti kisiye baglidir; ayni ev/ofis IP'sindeki iki Pro uye
// birbirinin kotasini yemesin. Giris yapmamis ziyaretci IP ile sinirlanir.
const sayaclar = new Map();     // anahtar -> {sayi, pencereBasi}
const PENCERE_MS = 60 * 1000;
const DAKIKADA_EN_COK = 6;

function hizSiniriAsildi(anahtar, sinir) {
  const simdi = Date.now();
  const kayit = sayaclar.get(anahtar);
  if (!kayit || simdi - kayit.pencereBasi > PENCERE_MS) {
    sayaclar.set(anahtar, { sayi: 1, pencereBasi: simdi });
    return false;
  }
  kayit.sayi++;
  return kayit.sayi > sinir;
}

setInterval(function () {
  const simdi = Date.now();
  for (const [ip, kayit] of sayaclar) {
    if (simdi - kayit.pencereBasi > PENCERE_MS) sayaclar.delete(ip);
  }
}, 5 * 60 * 1000).unref();

// ── GUNLUK TOPLAM TAVAN (25 Ekim 2026) ────────────────────────────────────
// ⚠️ NEDEN GEREKLI: yukaridaki sinir KISI/ IP basina. IP cozumu duzeltildi
// ama bu uc KIMLIKSIZ; biri gercek farkli IP'lerden (veya VPN'den) istek
// atarsa kisi basina sinir hic devreye girmez. Bu uc UCRETLI bir API
// cagiriyor ve ucretsiz kota gunluk ~200 istek; asilirsa SITE GENELINDE
// rehber susar.
//
// Bu sayac IP'den BAGIMSIZ: gun boyunca tum ziyaretcilerin toplami.
// Boylece kotayi kimse tek basin­a tuketemez.
// ⚠️ TEK SUREC: Render tek instance calisiyor. Cok instance'a cikilirsa
// bu sayac paylasilmaz (hiz siniri icin de ayni durum, bkz. yukarisi).
const GUNLUK_EN_COK = 120;          // ucretsiz ~200 kotanin guvenli payi
let gunlukSayac = 0;
let gunlukGun = '';                  // 'YYYY-MM-DD' (UTC)

function gunlukKotaAsildi() {
  const bugun = new Date().toISOString().slice(0, 10);
  if (gunlukGun !== bugun) { gunlukGun = bugun; gunlukSayac = 0; }
  gunlukSayac++;
  return gunlukSayac > GUNLUK_EN_COK;
}

function gunlukKotaDurumu() {
  const bugun = new Date().toISOString().slice(0, 10);
  return { kullanilan: gunlukGun === bugun ? gunlukSayac : 0, enCok: GUNLUK_EN_COK };
}

// ⚠️ IP COZUMU ORTAK MODULE TASINDI (25 Ekim 2026 — OLCULEN ACIK).
// Bu uc KIMLIKSIZ ve UCRETLI bir API cagiriyor; eski `xff.split(',')[0]`
// kurali yuzunden 8 uydurma IP ile 8 istek gecti (kota yakilabilirdi).
// Ayrintili gerekce: sunucu/ip.js.
const { istemciIp } = require('./ip');
const ipAl = istemciIp;

// ── Sistem talimati ───────────────────────────────────────────────────────
// NEDEN BU KADAR AYRINTILI: modelin en sik hatasi, kütüphanede OLMAYAN
// dizileri varmis gibi anlatmak. Talimat bunu acikca yasaklar ve "bilmiyorum"
// demeyi mesru kilar. Ikinci sik hata: spoiler sizdirmak.
const SISTEM = [
  'Sen TVLaby sitesinin rehberisin. TVLaby bir dizi analiz (dehliz) sitesidir.',
  'Kullanicilar sana site icerigindeki diziler hakkinda soru sorar.',
  '',
  'KURALLAR:',
  '1. Yalnizca sana verilen KUTUPHANE VERISI\'ni kullan. Orada olmayan bir dizii',
  '   varmis gibi anlatma. Kütüphanede yoksa "bu dizi TVLaby kütüphanesinde yok" de.',
  '2. Bir oyuncu/dizi icin verilen liste DISINDA dizi uydurma. Genel dizi bilginle',
  '   kütüphane disi öneri yapma — kullanici site icerigini soruyor.',
  '3. Odul, festival, gişe gibi bilgiler kütüphane verisinde YOKTUR. Boyle bir soru',
  '   gelirse kendi genel bilginden kisa cevap verebilirsin ama cevabin sonuna',
  '   "(genel bilgi, sitede doğrulanmamıştır)" ekle.',
  '4. SPOILER: Sana verilen kayitlarda "tersKose: true" isaretli diziler vardir.',
  '   Bu isaret, diziin surpriz icerdigini gosterir ve KULLANICIYA SOYLENMEMELIDIR.',
  '   Kullanici "bu dizi ters kose mu", "surprizli mi", "twist var mi" diye sorarsa',
  '   cevap verme; "Bu konuda TVLaby bilgi vermiyor, spoiler olur" de. Dizi',
  '   listelerken tersKose alanini HIC yazma.',
  '5. Turkce yaz. Kisa ve net ol: gereksiz giris cumlesi kurma, madde isaretleri kullan.',
  '6. Dizi adlarini yazarken yilini de ekle: "Persona (1966)".',
  '7. Emin olmadigin hicbir seyi kesin dille soyleme.',
  '8. KISISEL ANALIZ & OZET (RECAP): Kullanici kendi kisiligini, benzedigi kurgusal karakteri,',
  '   bu ay veya tum zamanlarda en cok ne tarz izlediğini, favori yaratıcı/yönetmenlerini ya da',
  '   zevkine gore kisisel oneri sorarsa, mutlaka verilen KULLANICI KISISEL PROFILI verilerini',
  '   analiz et. Gercek dizilerini, turlerini ve puanlarini ornek gostererek eglenceli,',
  '   zekice ve icgorulu (YouTube Music Recap / Wrapped tadinda) cevap ver. Hic kaydi yoksa',
  '   istatistik uydurma; once birkac dizi isaretlemesini nazikce oner.',
  '',
  'SITE BILGISI:',
  '- Kütüphanede 7.100+ dizi var. Her diziin adi, yili, IMDb puani, yonetmeni,',
  '  oyunculari, turleri ve temalari tutulur.',
  '- "Dehliz" site dili: diziin ic atmosferi/analizi anlaminda kullanilir.',
  '- Puanlama sistemi "dehliz derinligi" adiyla 1-10 arasidir (yildiz degil).',
].join('\n');

// ── Baglam uretimi ────────────────────────────────────────────────────────
// Dizi kaydini modele verilecek ACIK metne cevirir.
// NEDEN acik metin (JSON degil): model JSON'u da okur ama duz metin daha az
// token harcar ve modelin dikkati dagilmaz. 206 dizilik kütüphane zaten
// sigmiyor; yalnizca ARAMADA BULUNANLAR gonderilir.
function diziMetni(f) {
  const parcalar = [];
  parcalar.push('AD: ' + f.ad + ' (' + (f.yil || '?') + ')');
  if (f.yonetmen_adi) parcalar.push('YONETMEN: ' + f.yonetmen_adi);
  if (f.imdb) parcalar.push('IMDB: ' + f.imdb);
  if (f.sure) parcalar.push('SURE: ' + f.sure + ' dk');
  if (f.turler && f.turler.length) parcalar.push('TURLER: ' + f.turler.join(', '));
  if (f.oyuncular && f.oyuncular.length) {
    parcalar.push('OYUNCULAR: ' + f.oyuncular.join(', '));
  }
  if (f.roller && Object.keys(f.roller).length) {
    const r = Object.keys(f.roller).map(function (o) {
      return o + ' -> ' + f.roller[o];
    }).join('; ');
    parcalar.push('ROLLER: ' + r);
  }
  if (f.ozet) parcalar.push('OZET: ' + f.ozet);
  if (f.temalar && f.temalar.length) parcalar.push('TEMALAR: ' + f.temalar.join(', '));
  // NOT: tersKose alani modele YALNIZCA filtre icin bildirilir; talimatta
  // kullaniciya soylenmemesi acikca yazili.
  if (f.tersKose) parcalar.push('tersKose: true');
  return parcalar.join('\n');
}

// Soruyu inceler, ilgili dizileri bulur, modele gonderilecek baglami kurar.
// NEDEN BIRDEN FAZLA ARAMA: kullanici "Natalie Portman dizileri" diye de
// sorar, "Black Swan'in oyunculari" diye de. Ikisini de yakalamak gerekir.
// `diziSinir`: kac dizi kaydi tasinacak. Ucretsiz 12, Pro 48 (sinirlar()).
function baglamKur(soru, diziSinir) {
  const LIMIT = diziSinir || BAGLAM_FILM_EN_COK;
  const bulunanlar = new Map();   // id -> dizi (ayni dizi iki kez eklenmesin)

  function ekle(f, puan) {
    const mevcut = bulunanlar.get(f.id);
    if (!mevcut || puan > mevcut.puan) bulunanlar.set(f.id, { dizi: f, puan: puan });
  }

  // 1) Genel arama
  for (const s of filmler.ara(soru, LIMIT)) ekle(s.film, s.puan);

  // 2) Oyuncu aramasi — cumledeki isimleri tek tek dene.
  // NEDEN: "Natalie Portman baska hangi dizilerde" cumlesinin tamami
  // genel aramada zayif kalir; ismi ayirip aramak cok daha isabetli.
  //
  // SORU KELIMELERI ATILIR: "hangi", "dizilerde", "oynadı" gibi kelimeler
  // oyuncu adi degildir; aranirsa yanlis diziler one cikar. Yalnizca
  // listede OLMAYAN kelimeler denenir.
  var SORU_KELIMELERI = {
    hangi: 1, hangileri: 1, dizi: 1, filmler: 1, dizileri: 1, dizilerde: 1,
    oynadi: 1, oynadı: 1, oynayan: 1, oyuncu: 1, oyuncular: 1, oyunculari: 1,
    oyuncuları: 1, kim: 1, kimler: 1, nedir: 1, nelerdir: 1, var: 1, mi: 1,
    bir: 1, bu: 1, su: 1, şu: 1, ile: 1, icin: 1, için: 1, baska: 1,
    başka: 1, nerede: 1, ne: 1, kac: 1, kaç: 1, yil: 1, yıl: 1, yilinda: 1,
    yılında: 1, hakkinda: 1, hakkında: 1, anlat: 1, goster: 1, göster: 1,
    liste: 1, listele: 1, yonetmen: 1, yönetmen: 1, yonetmeni: 1, yönetmeni: 1,
  };

  const kelimeler = filmler.sade(soru).split(' ').filter(function (k) {
    return k.length >= 4 && !SORU_KELIMELERI[k];
  });
  // Iki kelimelik adlari da dene (ad + soyad)
  for (let i = 0; i < kelimeler.length; i++) {
    const tekli = filmler.oyuncuAra(kelimeler[i]);
    if (tekli.length >= 2) {
      for (const s of tekli.slice(0, LIMIT)) ekle(s.film, 80);

      // Ayni oyuncunun TAM ADIYLA eslesen kayitlari one al
      const tamAd = tekli.find(function (s) { return s.tam; });
      if (tamAd && tamAd.oyuncuAdi) {
        for (const s of filmler.oyuncuAra(tamAd.oyuncuAdi).slice(0, LIMIT)) {
          ekle(s.film, 95);
        }
      }
    }
    // Ad + soyad ikilisi ("natalie portman")
    if (i + 1 < kelimeler.length) {
      const ikili = filmler.oyuncuAra(kelimeler[i] + ' ' + kelimeler[i + 1]);
      if (ikili.length) {
        for (const s of ikili.slice(0, LIMIT)) ekle(s.film, 100);
      }
    }
  }

  // 3) Yil aramasi: "2001 yilinda" / "2010 dizileri"
  const yilEsle = /\b(18\d{2}|19\d{2}|20\d{2})\b/.exec(soru);
  if (yilEsle) {
    const yil = parseInt(yilEsle[1], 10);
    for (const f of filmler.hepsi()) {
      if (f.yil === yil) ekle(f, 90);
    }
  }

  // Puana gore sirala, ilk N tanesini al
  const siralanmis = Array.from(bulunanlar.values())
    .sort(function (a, b) { return b.puan - a.puan; })
    .slice(0, LIMIT);

  if (!siralanmis.length) return null;

  return {
    metin: siralanmis.map(function (s) { return diziMetni(s.film); }).join('\n---\n'),
    filmler: siralanmis.map(function (s) { return s.film; }),
  };
}

// ── Gemini cagrisi ────────────────────────────────────────────────────────
// AbortController ile zaman asimi: Gemini yanit vermezse kullanici sonsuz
// beklemesin. Ucretsiz plan bazen yavaslar.
//
// NOT: guvenlik esikleri BLOCK_ONLY_HIGH. Dizi siddeti, psikolojik cokuse
// giren karakterler ve korku icerigi bu sitenin NORMAL konusudur; varsayilan
// esiklerle robot "cevap veremiyorum" der ve ise yaramaz hale gelir.
const ZAMAN_ASIMI_MS = 45000;

const GUVENLIK = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
];

// ── Uretim ayarlari: IKI STRATEJI ────────────────────────────────────────
// YASANAN SORUN: canli testte sunucu 502/504 dondu ama ciplak istek calisti.
// Sebep: gemini-3.x modelleri DUSUNEN (thinking) modellerdir. Cevabi yazmadan
// once token harcayarak "dusunurler". maxOutputTokens: 1024 verilince butce
// dusunmeye gidiyor, cevaba yer kalmiyor -> parts BOS donuyor -> 502.
// Uzun kütüphane baglaminda dusunme uzayinca 25 sn zaman asimi -> 504.
//
// COZUM: once dusunmeyi KAPATIP dene (bu is bir arama/ozetleme isi; derin
// akil yurutme gerekmiyor — hem hizli hem ucuz). Model dusunme ayarini
// reddederse, bol token vererek dusunmesine izin ver.
//
// SIRA: thinkingBudget 0 -> en hizli. Reddedilirse 4096 token ile dusunme
// serbest. Ikisi de ayni soruya ayni kalitede cevap verir.
const STRATEJILER = [
  {
    ad: 'dusunme kapali',
    ayar: {
      temperature: 0.4,
      maxOutputTokens: 2048,
      topP: 0.9,
      thinkingConfig: { thinkingBudget: 0 },
    },
  },
  {
    ad: 'dusunme serbest (genis butce)',
    ayar: { temperature: 0.4, maxOutputTokens: 8192, topP: 0.9 },
  },
];

// ── Ana uc ────────────────────────────────────────────────────────────────
// POST /api/robot  { soru, gecmis: [{rol:'kullanici'|'robot', metin}] }

function _topSay(map, n) {
  return Array.from(map.entries())
    .sort(function (a, b) { return b[1] - a[1]; })
    .slice(0, n)
    .map(function (kv) { return kv[0] + ' (' + kv[1] + ')'; });
}

async function kullaniciProfiliKur(kulId) {
  if (!kulId) return '';
  try {
    const [kulR, izR, puanR, listelerR] = await Promise.all([
      sorgu("SELECT kadi, COALESCE(cinsiyet,'notr') AS cinsiyet, xp, quiz_seri FROM kullanicilar WHERE id = $1", [kulId]),
      sorgu('SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 2000', [kulId]),
      sorgu('SELECT film_id, puan, guncelleme FROM puanlar WHERE kullanici_id = $1 ORDER BY puan DESC, guncelleme DESC LIMIT 500', [kulId]),
      sorgu('SELECT id, ad FROM listeler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 25', [kulId]),
    ]);

    const listeIdler = (listelerR.rows || []).map(function (l) { return l.id; });
    let lfRows = [];
    if (listeIdler.length) {
      const lfR = await sorgu(
        'SELECT liste_id, film_id FROM liste_filmler WHERE liste_id = ANY($1::int[]) ORDER BY liste_id, sira ASC, eklenme ASC',
        [listeIdler]
      );
      lfRows = lfR.rows || [];
    }

    const kul = (kulR.rows && kulR.rows[0]) || {};
    const simdi = new Date();
    const otuzGunOnce = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const ayBasi = Date.UTC(simdi.getUTCFullYear(), simdi.getUTCMonth(), 1);

    const turTum = new Map(), turAy = new Map();
    const yarTum = new Map(), yarAy = new Map();
    const sonOge = [], buAyOge = [];
    let buTakvimAyiSayi = 0;
    let son30GunSayi = 0;

    function ogeCoz(rawId) {
      const f = filmler.bul(rawId);
      if (f) {
        let alb = f;
        if (false) {
          const rest = String(rawId).slice(6);
          const son = rest.lastIndexOf(':');
          if (son > 0) alb = filmler.bul(rest.slice(0, son)) || f;
        }
        return {
          ad: f.ad || rawId,
          yil: f.yil || (alb && alb.yil) || '',
          yar: (alb && (alb.sanatci || alb.yonetmen_adi || alb.gelistirici || alb.yayinci)) || f.yonetmen_adi || f.gelistirici || f.yayinci || '',
          turler: Array.isArray(alb && alb.turler) ? alb.turler : (Array.isArray(f.turler) ? f.turler : []),
        };
      }
      return { ad: String(rawId || ''), yil: '', yar: '', turler: [] };
    }

    function katkiEkle(coz, tarih, agir) {
      const ts = tarih ? new Date(tarih).getTime() : 0;
      const son30 = ts >= otuzGunOnce;
      const takvimAy = ts >= ayBasi;
      if (coz.yar) {
        yarTum.set(coz.yar, (yarTum.get(coz.yar) || 0) + agir);
        if (son30) yarAy.set(coz.yar, (yarAy.get(coz.yar) || 0) + agir);
      }
      for (const t of coz.turler) {
        turTum.set(t, (turTum.get(t) || 0) + agir);
        if (son30) turAy.set(t, (turAy.get(t) || 0) + agir);
      }
      return { son30: son30, takvimAy: takvimAy };
    }

    for (const r of (izR.rows || [])) {
      const coz = ogeCoz(r.film_id);
      const z = katkiEkle(coz, r.olusturma, 2);
      if (z.son30) son30GunSayi++;
      if (z.takvimAy) buTakvimAyiSayi++;
      const et = coz.ad + (coz.yil ? ' (' + coz.yil + ')' : '') + ('');
      if (sonOge.length < 22) sonOge.push(et);
      if (z.son30 && buAyOge.length < 18) buAyOge.push(et);
    }

    const yuksekPuan = [];
    let puanTop = 0;
    for (const r of (puanR.rows || [])) {
      const p = Number(r.puan) || 0;
      puanTop += p;
      const coz = ogeCoz(r.film_id);
      katkiEkle(coz, r.guncelleme, p >= 8 ? 3 : 1);
      if (yuksekPuan.length < 20) {
        yuksekPuan.push(coz.ad + (coz.yil ? ' (' + coz.yil + ')' : '') + ' [' + p + '/10]');
      }
    }

    const listeOgeMap = new Map();
    for (const l of (listelerR.rows || [])) listeOgeMap.set(l.id, { ad: l.ad, toplam: 0, ornekler: [] });
    for (const row of lfRows) {
      const hedef = listeOgeMap.get(row.liste_id);
      if (!hedef) continue;
      hedef.toplam++;
      const coz = ogeCoz(row.film_id);
      katkiEkle(coz, null, 1);
      if (hedef.ornekler.length < 12) {
        hedef.ornekler.push(coz.ad + (coz.yil ? ' (' + coz.yil + ')' : ''));
      }
    }

    const s = [
      'KULLANICI KISISEL TVLABY PROFILI & OZETI (GERCEK VERITABANI KAYITLARI):',
      '- Kullanici: ' + (kul.kadi || 'Uye') + ' | Quiz XP: ' + (kul.xp || 0) + ' | Seri: ' + (kul.quiz_seri || 0) + ' gun',
      '- Toplam izlediği dizi: ' + (izR.rows || []).length + ' | Bu takvim ayinda izlediği: ' + buTakvimAyiSayi + ' | Son 30 gunde izlediği: ' + son30GunSayi,
      '- Toplam puanladigi dizi: ' + (puanR.rows || []).length + ((puanR.rows || []).length ? (' (ortalama ' + (puanTop / puanR.rows.length).toFixed(1) + '/10)') : ''),
    ];
    if (turTum.size) s.push('- En cok sevdigi turler (tum zamanlar): ' + _topSay(turTum, 8).join(', '));
    if (turAy.size) s.push('- Son 30 gunde en cok izlediği turler: ' + _topSay(turAy, 6).join(', '));
    if (yarTum.size) s.push('- En cok one cikan yaratıcı/yönetmenler (tum zamanlar): ' + _topSay(yarTum, 8).join(', '));
    if (yarAy.size) s.push('- Son 30 gunde one cikan yaratıcı/yönetmenler: ' + _topSay(yarAy, 6).join(', '));
    if (yuksekPuan.length) s.push('- En yuksek puanladiklari: ' + yuksekPuan.join(' | '));
    if (buAyOge.length) s.push('- Son 30 gunde izlediği diziler: ' + buAyOge.join(' | '));
    if (sonOge.length) s.push('- Son izlediği diziler: ' + sonOge.join(' | '));
    if (listeOgeMap.size) {
      const lo = Array.from(listeOgeMap.values()).slice(0, 8).map(function (l) {
        return '"' + l.ad + '" [' + l.toplam + ' oge: ' + (l.ornekler.join(', ') || 'bos') + ']';
      });
      s.push('- Kullanicinin kendi listeleri: ' + lo.join(' ; '));
    }
    if (!(izR.rows || []).length && !(puanR.rows || []).length && !lfRows.length) {
      s.push('- NOT: Kullanici henuz hic dizi isaretlememis, puanlamamis veya listeye eklememis.');
    }
    return s.join('\n');
  } catch (e) {
    console.warn('[robot] profil okuma hatasi:', e && e.message);
    return '';
  }
}

async function sor(req, res) {
  const anahtar = anahtarModul.anahtarAl();
  if (!anahtar) {
    // Anahtar yoksa arayuz "yapilandirilmamis" gosterir — site bozulmaz.
    sonHata = 'robot_yapilandirilmamis';
    return res.status(503).json({ hata: 'robot_yapilandirilmamis' });
  }

  // ── Pro mu? ──────────────────────────────────────────────────────────
  // Kimlik ISTEGE BAGLI: girisli kullanici varsa req.kullanici doludur.
  // Pro bayragi SUNUCUDAN (DB) okunur — istemci yalan soyleyemez.
  const kullaniciId = req.kullanici && req.kullanici.alt;
  let pro = false;
  if (kullaniciId) {
    try {
      const r = await sorgu(
        'SELECT kadi, kadi_normal, pro, pro_bitis, yonetici FROM kullanicilar WHERE id = $1', [kullaniciId]);
      const satir = r.rows[0];
      const labyP = (satir && satir.kadi_normal) ? await require('./uclar/laby-ortak').labyProAktifMi(satir.kadi_normal) : false;
      const yoneticiMi = !!(satir && (satir.yonetici || String(satir.kadi || '').toLowerCase() === 'fraden'));
      pro = !!(labyP || yoneticiMi || (satir && satir.pro && (!satir.pro_bitis || new Date(satir.pro_bitis) > new Date())));
    } catch (e) {
      // DB hatasi robotu DURDURMASIN — ucretsiz limitlerle devam et.
      console.log('robot: pro sorgusu basarisiz — ' + (e && e.message));
    }
  }

  if (!pro) {
    return res.status(403).json({
      hata: 'pro_gerekli',
      mesaj: 'Yapay Zeka Rehberi ve kişisel analizler yalnızca Laby Pro üyelerine özeldir.',
    });
  }

  const L = sinirlar(pro);
  // Hiz anahtari: girisli kullanici ise kisiye ozel, degilse IP.
  const hizAnahtar = kullaniciId ? ('u:' + kullaniciId) : ('ip:' + ipAl(req));

  if (hizSiniriAsildi(hizAnahtar, L.dakikada)) {
    sonHata = 'cok_fazla_soru';
    return res.status(429).json({ hata: 'cok_fazla_soru' });
  }

  // Gunluk toplam tavan (bkz. yukaridaki nota). Onbellek ISABETINDEN ONCE
  // sayilir mi? HAYIR — onbellek isabeti API'ye GITMEZ, kota harcamaz.
  // Bu yuzden sayac onbellek kontrolunden SONRA artirilir.

  const govde = req.body || {};
  const soru = typeof govde.soru === 'string' ? govde.soru.trim() : '';
  if (!soru) { sonHata = 'soru_gerekli'; return res.status(400).json({ hata: 'soru_gerekli' }); }
  if (soru.length > SORU_EN_COK) {
    sonHata = 'soru_uzun';
    return res.status(400).json({ hata: 'soru_uzun', enCok: SORU_EN_COK });
  }

  const gecmisVar = Array.isArray(govde.gecmis) && govde.gecmis.length > 0;

  // ── Onbellek: ayni soruyu tekrar API'ye gonderme ─────────────────────
  // Yalnizca gecmissiz (bagimsiz) sorular. Takip sorulari onceki mesaja
  // bagli oldugu icin onbelleklenemez.
  const kisiselSoruMu = /(kisili|karakter|benim|beni |izledig|oynadig|dinledig|bu ay|ozetim|rapor|sevdigim|puanlad|listem|zevk|bana |oner)/i.test(soru);
  const onbellekAnahtari = (gecmisVar || kisiselSoruMu) ? null : ('s:' + soru.toLowerCase());
  if (onbellekAnahtari) {
    const hazir = onbellekAl(onbellekAnahtari);
    if (hazir) {
      return res.json({ cevap: hazir.cevap, kaynaklar: hazir.kaynaklar, onbellek: true });
    }
  }

  // ── Kota/hiz kilidi varsa hic denemeyelim ────────────────────────────
  // Iki ayri kilit: gunluk (uzun) ve dakikalik (kisa). Ikisi de ayni
  // hata kodunu doner; istemci mesaji zaten "biraz sonra tekrar dene".
  if (kotaDoluMu() || kisaKilitliMi()) {
    sonHata = 'kota_doldu';
    return res.status(429).json({ hata: 'kota_doldu' });
  }

  // ── GUNLUK TOPLAM TAVAN (site geneli) ────────────────────────────────
  // Buradan asagisi GERCEK bir API cagrisi yapar. Onbellek isabeti yukarida
  // dondugu icin sayac yalnizca kota harcayan istekleri sayar.
  if (gunlukKotaAsildi()) {
    sonHata = 'gunluk_tavan';
    return res.status(429).json({
      hata: 'gunluk_tavan',
      mesaj: 'Rehber bugünlük dinlenmede. Yarın tekrar sorabilirsin.',
    });
  }

  // ── Baglam: kütüphanede ara ──────────────────────────────────────────
  // Pro ise 48 dizi baglami, degilse 12 (sinirlar()).
  const baglam = baglamKur(soru, L.baglamDizi);

  // ── Gemini icerigi kur ───────────────────────────────────────────────
  // Konusma gecmisi tasinir (kullanici "peki ya 2001?" diyebilsin), ama
  // yalnizca son birkac tur — token tasarrufu.
  const icerik = [];

  // Pro ise 16 mesaj gecmisi, degilse 8 (sinirlar()).
  const gecmis = Array.isArray(govde.gecmis) ? govde.gecmis.slice(-L.gecmis) : [];
  for (const g of gecmis) {
    if (!g || typeof g.metin !== 'string' || !g.metin.trim()) continue;
    const rol = g.rol === 'robot' ? 'model' : 'user';
    // TUZAK: Gemini `contents` dizisinin ILK elemaninin 'user' olmasini
    // sart kosar. Gecmis penceresi bir 'model' mesajiyla baslarsa (ornegin
    // son 6 mesajin ilki robot cevabiysa) API 400 doner. Basdaki model
    // mesajlarini atlariz; ayrica ardisik ayni roldeki mesajlari birlestiririz
    // — Gemini ardisik ayni rolu de kabul etmez.
    if (!icerik.length && rol === 'model') continue;
    const onceki = icerik[icerik.length - 1];
    if (onceki && onceki.role === rol) {
      onceki.parts[0].text += '\n' + g.metin.slice(0, SORU_EN_COK);
      continue;
    }
    icerik.push({ role: rol, parts: [{ text: g.metin.slice(0, SORU_EN_COK) }] });
  }

  // Son kullanici mesaji = baglam + soru. Gecmiste bos kalmasin diye
  // baglam HER ZAMAN son mesaja eklenir.
  const profilMetni = await kullaniciProfiliKur(kullaniciId);
  let sonMetin;
  if (baglam) {
    sonMetin = [
      'KUTUPHANE VERISI (TVLaby sitesindeki gercek kayitlar):',
      baglam.metin,
      '',
      'KULLANICININ SORUSU:',
      soru,
    ].join('\n');
  } else {
    sonMetin = [
      'KUTUPHANE VERISI: (bu soruyla ilgili kayit bulunamadi)',
      '',
      'KULLANICININ SORUSU:',
      soru,
    ].join('\n');
  }
  // Son mesaj daima 'user' olmali; gecmisin sonu 'user' ile bitiyorsa
  // birlestir (ayni rolden ardisik iki mesaj Gemini'de 400 verir).
  if (profilMetni) sonMetin = profilMetni + '\n\n' + sonMetin;
  const sonOnceki = icerik[icerik.length - 1];
  if (sonOnceki && sonOnceki.role === 'user') {
    sonOnceki.parts[0].text += '\n\n' + sonMetin;
  } else {
    icerik.push({ role: 'user', parts: [{ text: sonMetin }] });
  }

  // Sistem talimati ayri alanda verilir (v1beta: systemInstruction)
  const govdeJson = {
    systemInstruction: { parts: [{ text: SISTEM }] },
    contents: icerik,
  };

  // ── Cagri: EN FAZLA EN_COK_CAGRI GERCEK ISTEK ────────────────────────
  //
  // KOTA KURALI (bkz. dosya basindaki EN_COK_CAGRI aciklamasi): kota
  // yakmamak onceliklidir.
  //
  // DENEME SIRASI:
  //   1. hatirlanan (veya ilk) model + dusunme kapali
  //   2. AYNI model, diger strateji   -> 400 / bos yanit icin
  //   3. SIRADAKI modeller            -> 429 (bu modelde ucretsiz hak yok)
  //
  // 3. madde 22 Eylul 2026'da eklendi: ucretsiz hesaplarda bazi modeller
  // icin ayrilan kota SIFIR olabiliyor ve ilk istek bile 429 donuyor.
  // Reddedilen istek kota harcamadigi icin siradakini denemek bedavadir.
  const birincilModel = secilenModel || MODEL_ADAYLARI[0];
  var birincilStrateji = secilenStrateji === null ? 0 : secilenStrateji;

  // ⚠️ PRO DUSUNME KIPI (12 Ekim 2026): ucretsiz kullanici HIZLI yanit alir
  // (strateji 0: dusunme kapali — bu is icin yeterli). Pro kullanici DERIN
  // DUSUNME ile baslar (strateji 1: genis butce, 8192 token): daha uzun,
  // daha gerekceli yanit. Reddedilirse ikinci deneme zaten diger stratejiye
  // duser (asagidaki denemeler listesi ikisini de tasir).
  if (pro && birincilStrateji === 0) birincilStrateji = 1;

  const denemeler = [
    { model: birincilModel, s: birincilStrateji },
    { model: birincilModel, s: birincilStrateji === 0 ? 1 : 0 },
  ];
  {
    // Birincil model DISINDA kalan butun adaylar, liste sirasiyla.
    //
    // DIKKAT: "birincilden SONRAKILER" degil, HEPSI eklenir. Hatirlanan
    // model listenin ortasinda olabilir (orn. daha once gemini-flash-latest
    // basarili olmustu) ve sonradan 429 vermeye baslayabilir. Yalnizca
    // sonrakileri eklersek LISTEDE ONDE GELEN ve muhtemelen calisan adaylar
    // (gemini-3.6-flash gibi) hic denenmezdi.
    for (let m = 0; m < MODEL_ADAYLARI.length; m++) {
      if (MODEL_ADAYLARI[m] === birincilModel) continue;
      denemeler.push({ model: MODEL_ADAYLARI[m], s: birincilStrateji });
    }
  }

  let sonuc = null;
  let sonDurum = 502;

  // Bir soru icinde kac kez 429 goruldu. Butun adaylar 429 verirse
  // gercekten gunluk kota dolmustur; ondan once degil (bkz. 429 blogu).
  let kota429Sayisi = 0;

  // "Siradaki model" denemelerine izin var mi?
  //
  // KOTA KORUMASI: d >= 2 olan denemeler siradaki MODELLERI dener. Bu
  // yalnizca kota yakmayan retlerden sonra mesrulidir:
  //   429 -> istek islenmedi, kota harcanmadi
  //   404 -> model yok, istek islenmedi
  // 400 / 500 / bos yanit ise GERCEK bir islem demektir; onlarin ardindan
  // model model gezmek kotayi bosa harcar. Bu yuzden orada durulur.
  let sonrakiModelDene = false;

  // Elenen modeller: 429 (kota reddi) veya 404 (model yok) alanlar.
  // Ayni modele ikinci stratejiyle tekrar sormak anlamsizdir — ne kota reddi
  // ne de model yoklugu stratejiyle degisir. Bu kume o denemeyi atlar.
  const elenenModeller = new Set();

  // YALNIZCA 429 (kota reddi) alanlar. "Kota gercekten doldu mu" karari
  // bunlara bakar — 404 (model yok) kota ile ilgili DEGILDIR ve kilidi
  // tetiklememelidir.
  const kotaElenenModeller = new Set();

  for (let d = 0; d < denemeler.length; d++) {
    if (d >= 2 && !sonrakiModelDene) break;

    const model = denemeler[d].model;
    if (elenenModeller.has(model)) continue;
    const s = denemeler[d].s;
    const strateji = STRATEJILER[s];
    const yedekDeneme = d > 0;

    try {
      const kontrol = new AbortController();
      const zamanlayici = setTimeout(function () { kontrol.abort(); }, ZAMAN_ASIMI_MS);

      let yanit;
      try {
        yanit = await fetch(ucAdresi(model) + encodeURIComponent(anahtar), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({
            generationConfig: strateji.ayar,
            safetySettings: GUVENLIK,
          }, govdeJson)),
          signal: kontrol.signal,
        });
      } finally {
        clearTimeout(zamanlayici);
      }

      if (!yanit.ok) {
        const t = await yanit.text().catch(function () { return ''; });
        const kisa = t.replace(/\s+/g, ' ').slice(0, 160);

        // 429 = kota/hiz siniri. GOVDEYI OKURUZ: hangi sinirin asildigini
        // Google acikca yaziyor (bkz. kotaTuru).
        //
        //   'dakikalik' -> saniyeler sonra duzelir; KISA kilit
        //   'gunluk'    -> saatler surer
        //   'bilinmiyor'/'dakikalik' -> once diger modeller denenir
        //
        // Reddedilen istek kota harcamaz, o yuzden siradaki modeli denemek
        // bedava. Bunu ancak butun adaylar tukenince kilitleriz.
        if (yanit.status === 429) {
          const tur = kotaTuru(t);
          sonKotaTuru = tur;

          kota429Sayisi++;
          elenenModeller.add(model);
          kotaElenenModeller.add(model);
          sonrakiModelDene = true;

          console.error('[robot] 429 (' + tur + '): ' + model +
            ' -> sonraki aday deneniyor. Sunucu: ' + kisa);
          continue;
        }

        // 404 = model emekliye ayrilmis. Bu bir YAPISAL hatadir: istek
        // islenmeden reddedilir, kota harcanmaz. O yuzden sonraki modeli
        // denemek guvenli.
        //
        // NOT: `denemeler` listesi zaten SIRADAKI modelleri tasiyor
        // (asagida kuruluyor), bu yuzden burada liste degistirmeye gerek
        // yok — yalnizca izni acariz.
        if (yanit.status === 404) {
          sonrakiModelDene = true;
          elenenModeller.add(model);
          console.error('[robot] model yok (404): ' + model + ' -> sonraki aday');
          sonDurum = 502;
          continue;
        }

        // 503 / 500 = GECICI yogunluk. Son denemeyse bekle ve tekrar et.
        if (geciciMi(yanit.status)) {
          console.error('[robot] gecici hata ' + yanit.status + ' (' + model + '/' +
            strateji.ad + '): ' + kisa);
          if (!yedekDeneme) {
            await uyu(ILK_BEKLEME_MS);
            continue;   // yedek deneme (farkli strateji) hakki kullanilir
          }
          sonDurum = 502;
          continue;
        }

        // 400 = ayar reddedildi (orn. thinkingConfig desteklenmiyor)
        console.error('[robot] ' + model + ' "' + strateji.ad + '" reddedildi: ' + kisa);
        sonDurum = 502;
        continue;   // yedek strateji zaten sirada
      }

      const veri = await yanit.json();
      const aday = veri.candidates && veri.candidates[0];
      const parcalar = (aday && aday.content && aday.content.parts) || [];
      const metin = parcalar.map(function (p) { return p.text || ''; }).join('').trim();

      if (!metin) {
        const bitis = aday ? aday.finishReason : null;
        const token = veri.usageMetadata || {};
        console.error('[robot] bos yanit (' + model + '/' + strateji.ad + ') bitis=' +
          bitis + ' dusunme=' + (token.thoughtsTokenCount || 0) +
          ' cikti=' + (token.candidatesTokenCount || 0));
        sonDurum = 502;
        continue;   // yedek strateji hakki
      }

      // Basarili
      if (secilenModel !== model || secilenStrateji !== s) {
        secilenModel = model;
        secilenStrateji = s;
        console.log('[robot] kullanilan model: ' + model + ' / ' + strateji.ad);
      }
      sonuc = metin;
      break;
    } catch (e) {
      if (e && e.name === 'AbortError') {
        console.error('[robot] zaman asimi (' + model + '/' + strateji.ad + ')');
        sonDurum = 504;
        continue;   // yedek strateji (dusunme kapali genelde hizli biter)
      }
      console.error('[robot] baglanti hatasi (' + model + '/' + strateji.ad + '): ' +
        (e && e.message));
      sonDurum = 502;
      continue;
    }
  }

  if (!sonuc) {
    console.error('[robot] cevap alinamadi (429 sayisi: ' + kota429Sayisi +
      '). Son durum: ' + sonDurum);

    // BUTUN aday MODELLER 429 verdiyse kota tukenmistir. Ancak kilit
    // suresi TURE gore degisir:
    //
    //   gunluk    -> 15 dakika sessizlik (yeni soru denemesi bosa gider)
    //   dakikalik -> 1 dakika (kisa sure sonra zaten duzelir)
    //
    // Tek modelin 429'u buraya GELMEZ (o durumda siradakiler denenir).
    //
    // DIKKAT: olcu "denemeler.length" DEGIL, farkli MODEL sayisidir.
    // Ayni modelin ikinci stratejisi atlandigi icin (bkz. elenenModeller)
    // ikisi esit olmaz.
    const farkliModeller = new Set(denemeler.map(function (x) { return x.model; }));
    if (kota429Sayisi > 0 && kotaElenenModeller.size >= farkliModeller.size) {
      const gunluk = sonKotaTuru === 'gunluk';
      console.error('[robot] butun adaylar 429 verdi (' + kotaElenenModeller.size +
        ' model, tur=' + sonKotaTuru + ') -> ' +
        (gunluk ? 'GUNLUK kota kilitlendi' : 'kisa kilit'));
      if (gunluk) kotaDoldu(); else kisaKilit();
      sonHata = 'kota_doldu';
      return res.status(429).json({ hata: 'kota_doldu' });
    }

    if (sonDurum === 504) {
      sonHata = 'robot_zaman_asimi';
      return res.status(504).json({ hata: 'robot_zaman_asimi' });
    }
    sonHata = 'robot_yanit_vermedi';
    return res.status(502).json({ hata: 'robot_yanit_vermedi' });
  }

  // ── Yanit ────────────────────────────────────────────────────────────
  // Kaynak diziler ISTEMCIYE gonderilir: arayuz altta kucuk kartlar
  // gosterir, kullanici tek tikla dizie gidebilir. Sadece id + ad + yil.
  const kaynaklar = (baglam ? baglam.diziler : []).slice(0, 6).map(function (f) {
    return { id: f.id, ad: f.ad, yil: f.yil };
  });

  // Basarili cevabi onbelleğe koy (yalnizca gecmissiz sorular).
  // NEDEN: en etkili kota korumasi — ayni soru API'ye bir daha gitmez.
  if (onbellekAnahtari) onbellegeKoy(onbellekAnahtari, sonuc, kaynaklar);

  sonHata = null;   // basarili tur: onceki hata durumu temizlenir
  res.json({ cevap: sonuc, kaynaklar: kaynaklar });
}

// GET /api/robot/durum — arayuz "robot var mi" diye sorar.
// NEDEN: anahtar tanimli degilse dugmeyi hic gostermemek daha iyi;
// kullanici tiklayip "yapilandirilmamis" hatasi gormesin.
function durum(req, res) {
  res.json({
    hazir: anahtarModul.anahtarVarMi(),
    proOzel: true,
    // Teshis icin: hangi model/strateji secildi (henuz denenmediyse null).
    // Anahtar degeri ASLA donmez.
    model: secilenModel,
    strateji: secilenStrateji === null ? null : STRATEJILER[secilenStrateji].ad,
    // Kota durumu: dolduysa arayuz "biraz sonra tekrar dene" diyebilsin.
    kotaDoldu: kotaDoluMu(),
    onbellekAdet: cevapOnbellegi.size,
    // Site geneli gunluk tavan (25 Ekim 2026). Kullanilan/tavan disari
    // verilir ki panelden "ne kadar kaldi" gorulebilsin.
    gunluk: gunlukKotaDurumu(),

    // ── Teshis alanlari ────────────────────────────────────────────────
    // NEDEN: uzak sunucuda kabuk yok. Bir sorun cikinca "hangi tur kota
    // reddi geldi" sorusunun cevabini buradan okuruz — log aramaya gerek
    // kalmaz. Anahtar degeri ASLA donmez.
    kisaKilit: kisaKilitliMi(),
    sonKotaTuru: sonKotaTuru,        // 'gunluk' | 'dakikalik' | null
    sonHata: sonHata,                // istemciye donen son hata kodu
  });
}

module.exports = { sor: sor, durum: durum };

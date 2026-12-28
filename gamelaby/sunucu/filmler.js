// sunucu/filmler.js — Film verisine erisim
//
// Filmler veritabaninda DEGIL, veriler.js dosyasinda durur. Bu modul o
// dosyayi bir kez okuyup yalnizca GEREKLI alanlari cikarir.
//
// NEDEN veriler.js okunuyor da veritabani kullanilmiyor: 206 film sabit ve
// degismiyor. Veritabanina kopyalamak, iki ayri gercek kaynagi dogurur ve
// birini guncelleyip digerini unutma riski yaratir.
//
// GUVENLIK: veriler.js `eval` ile DEGIL, guvenli bir ayristirmayla okunur.
// Dosya bizim kontrolumuzde olsa da eval aliskanligi tehlikelidir —
// dosyaya bir gun disaridan veri gelirse kod calistirilabilir hale gelir.

const fs = require('fs');
const path = require('path');

const VERILER = path.join(__dirname, '..', 'veriler.js');

let onbellek = null;

// veriler.js'ten film dizisini cikarir.
// Dosya bicimi:  const FILM_KUTUPHANESI = [ { id: "...", ad: "...", ... }, ... ];
// Bu yuzden dizi kismini alip JSON'a cevirmek yerine, kayitlari tek tek
// regex ile okuyoruz. Daha dayanikli: dosyadaki baska degiskenler
// (YONETMEN_KUTUPHANESI vb.) bizi etkilemez.
function oku() {
  if (onbellek) return onbellek;

  const kaynak = fs.readFileSync(VERILER, 'utf8');

  // FILM_KUTUPHANESI dizisinin baslangicini bul
  const bas = kaynak.indexOf('FILM_KUTUPHANESI');
  if (bas < 0) throw new Error('veriler.js icinde FILM_KUTUPHANESI bulunamadi');

  const diziBas = kaynak.indexOf('[', bas);
  if (diziBas < 0) throw new Error('FILM_KUTUPHANESI dizisi bulunamadi');

  // Dizinin sonunu bul: ic ice parantezleri sayarak
  let derinlik = 0, i = diziBas, diziSon = -1;
  let metinIcinde = false, kacisVar = false, tirnak = '';
  for (; i < kaynak.length; i++) {
    const c = kaynak[i];
    if (kacisVar) { kacisVar = false; continue; }
    if (c === '\\') { kacisVar = true; continue; }
    if (metinIcinde) {
      if (c === tirnak) metinIcinde = false;
      continue;
    }
    if (c === '"' || c === "'") { metinIcinde = true; tirnak = c; continue; }
    if (c === '[') derinlik++;
    else if (c === ']') {
      derinlik--;
      if (derinlik === 0) { diziSon = i; break; }
    }
  }
  if (diziSon < 0) throw new Error('FILM_KUTUPHANESI dizisinin sonu bulunamadi');


  const tamDiziMetni = kaynak.slice(diziBas, diziSon + 1);
  // Hizli ve %100 kesin yol: veriler.js JSON dizisidir (tirnakli anahtarlar dahil).
  try {
    const hamListe = JSON.parse(tamDiziMetni);
    if (Array.isArray(hamListe) && hamListe.length > 0) {
      const filmler = hamListe.filter(function (f) { return f && f.id && f.ad; }).map(function (f) {
        return {
          id: f.id,
          ad: f.ad,
          ad_tr: f.ad_tr || null,
          yil: f.yil != null ? Number(f.yil) : null,
          imdb: f.imdb != null ? String(f.imdb) : null,
          imdb_oy: f.imdb_oy != null ? Number(f.imdb_oy) : null,
          afis: f.afis || null,
          yonetmen_adi: f.yonetmen_adi || f.gelistirici || f.yayinci || null,
          gelistirici: f.gelistirici || null,
          yayinci: f.yayinci || null,
          studyo: f.studyo || null,
          sure: f.sure || null,
          ozet: f.ozet || null,
          temalar: Array.isArray(f.temalar) ? f.temalar : [],
          turler: Array.isArray(f.turler) ? f.turler : [],
          oyuncular: Array.isArray(f.oyuncular)
            ? f.oyuncular
            : (typeof f.oyuncular === 'string'
                ? f.oyuncular.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
                : []),
          roller: (f.roller && typeof f.roller === 'object' && !Array.isArray(f.roller)) ? f.roller : {},
          tersKose: !!f.tersKose,
          youtubeId: f.youtubeId || null,
          tmdbId: f.tmdbId || null,
          steamId: f.steamId || null,
          kareler: Array.isArray(f.kareler) ? f.kareler.filter(function (u) { return typeof u === 'string'; }) : [],
          izle: Array.isArray(f.izle) ? f.izle : [],
          analiz: f.analiz || null,
        };
      });
      onbellek = filmler;
      console.log('  filmler: ' + filmler.length + ' kayit okundu (veriler.js JSON)');
      return filmler;
    }
  } catch (_) {}

  const diziMetni = kaynak.slice(diziBas + 1, diziSon);

  // Her kayit { ... } blogu. Kayitlar ic ice olmadigi icin bu ayristirma
  // guvenli. Soz dizimi hatasi olursa o kayit atlanir, tumu cokmez.
  const filmler = [];
  let derinlik2 = 0, kayitBas = -1;
  metinIcinde = false; kacisVar = false; tirnak = '';

  for (let j = 0; j < diziMetni.length; j++) {
    const c = diziMetni[j];
    if (kacisVar) { kacisVar = false; continue; }
    if (c === '\\') { kacisVar = true; continue; }
    if (metinIcinde) {
      if (c === tirnak) metinIcinde = false;
      continue;
    }
    if (c === '"' || c === "'") { metinIcinde = true; tirnak = c; continue; }
    if (c === '{') {
      if (derinlik2 === 0) kayitBas = j;
      derinlik2++;
    } else if (c === '}') {
      derinlik2--;
      if (derinlik2 === 0 && kayitBas >= 0) {
        const blok = diziMetni.slice(kayitBas, j + 1);
        const f = alanlariOku(blok);
        if (f && f.id && f.ad) filmler.push(f);
        kayitBas = -1;
      }
    }
  }

  onbellek = filmler;
  console.log('  filmler: ' + filmler.length + ' kayit okundu (veriler.js)');
  return filmler;
}

// Blok icinden `alan: { ... }` veya `alan: [ ... ]` govdesini cikarir.
// NEDEN GEREKLI: roller ve izle alanlari JSON'dur ama kaynak dosyada
// tirnakli anahtar kullanirlar ({"ad":"Apple TV Store"}). JSON.parse ile
// guvenle cozulur — eval KULLANILMAZ (bkz. dosya basligi).
//
// TUZAK: `izle` bazi kayitlarda HIC YOKTUR (TR'de platform bulunamayan
// filmler). O durumda null doner ve cagiran taraf bos dizi kullanir.
function jsonGovde(blok, alan) {
  const bas = blok.indexOf(alan + ':');
  if (bas < 0) return null;
  const acilis = blok.indexOf('{', bas);
  const acilisDizi = blok.indexOf('[', bas);
  // Ikisinden ONCE geleni al (obje ya da dizi)
  let i = -1, kapanisKarakteri = '';
  if (acilis >= 0 && (acilisDizi < 0 || acilis < acilisDizi)) { i = acilis; kapanisKarakteri = '}'; }
  else if (acilisDizi >= 0) { i = acilisDizi; kapanisKarakteri = ']'; }
  if (i < 0) return null;

  // Kapanisi bul: tirnak ICINDEKI parantezler sayilmamali.
  let derinlik = 0, metinIcinde = false, kacisVar = false, tirnak = '';
  for (let j = i; j < blok.length; j++) {
    const c = blok[j];
    if (kacisVar) { kacisVar = false; continue; }
    if (c === '\\') { kacisVar = true; continue; }
    if (metinIcinde) { if (c === tirnak) metinIcinde = false; continue; }
    if (c === '"' || c === "'") { metinIcinde = true; tirnak = c; continue; }
    if (c === '{' || c === '[') derinlik++;
    else if (c === '}' || c === ']') {
      derinlik--;
      if (derinlik === 0) {
        if (c !== kapanisKarakteri) return null;   // bozuk kayit
        try { return JSON.parse(blok.slice(i, j + 1)); }
        catch (e) { return null; }
      }
    }
  }
  return null;
}

// Tek bir kayit blogundan gerekli alanlari cikarir.
//
// NOT: `analiz` alani BILEREK okunmaz. O alan analiz HTML'i tasir ve
// robotun isine yaramaz; sunucu belleginde yuzlerce KB yer kaplardi.
function alanlariOku(blok) {
  // Deger okuyucu: "alan: deger" — deger "..." veya '...' veya sayi
  function metin(alan) {
    const re = new RegExp(alan + '\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"');
    const m = re.exec(blok);
    if (!m) {
      const re2 = new RegExp(alan + "\\s*:\\s*'((?:[^'\\\\]|\\\\.)*)'");
      const m2 = re2.exec(blok);
      return m2 ? m2[1] : null;
    }
    // Kacis dizilerini coz (\" \\ \n vb.)
    return m[1].replace(/\\(.)/g, function (_, c) {
      if (c === 'n') return '\n';
      if (c === 't') return '\t';
      if (c === 'r') return '\r';
      return c;
    });
  }
  function sayi(alan) {
    const re = new RegExp(alan + '\\s*:\\s*(-?\\d+(?:\\.\\d+)?)');
    const m = re.exec(blok);
    return m ? parseFloat(m[1]) : null;
  }

  const id = metin('id');
  const ad = metin('ad');
  if (!id || !ad) return null;

  // temalar bir dizi: temalar: ["#Dram", "#Ayna"]
  const temalar = diziMetni(blok, 'temalar');
  const turler  = diziMetni(blok, 'turler');

  // `oyuncular` duz metindir: "Willem Dafoe, Robert Pattinson, ..."
  // Robotta "X baska hangi filmde oynadi" sorusu bu alandan cevaplanir.
  const oyuncularHam = metin('oyuncular');
  const oyuncular = oyuncularHam
    ? oyuncularHam.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
    : [];

  // `roller` JSON objesidir: {"Robert Pattinson":"Thomas Howard", ...}
  // Rol adi, oyuncunun o filmdeki karakterini verir — robot bunu da bilmeli.
  let roller = jsonGovde(blok, 'roller');
  if (!roller || typeof roller !== 'object' || Array.isArray(roller)) roller = {};

  return {
    id: id,
    ad: ad,
    ad_tr: metin('ad_tr') || null,   // Türkçe ad (arama için; 18 Ekim 2026)
    yil: sayi('yil'),
    imdb: metin('imdb'),
    imdb_oy: sayi('imdb_oy'),   // IMDb oy sayısı (17 Ekim 2026)
    afis: metin('afis'),
    yonetmen_adi: metin('yonetmen_adi'),
    sure: sayi('sure'),
    ozet: metin('ozet'),
    temalar: temalar,
    turler: turler,
    oyuncular: oyuncular,
    roller: roller,
    tersKose: /tersKose\s*:\s*true/.test(blok),
    // ── DETAY SAYFASI İÇİN (16 Ekim 2026) ────────────────────────────────
    // NEDEN EKLENDİ: film-detay.html tam `veriler.js`'i (3.5 MB transfer)
    // indiriyordu, ama tek film için eksik kalan alanlar yalnızca bunlardı.
    // Yeni `/api/film/<id>` ucu bunları döndürünce sayfa 3.5 MB yerine
    // ~birkaç KB çeker (ölçüldü: toplam 3741 KB -> hedef <400 KB).
    youtubeId: metin('youtubeId'),
    tmdbId: sayi('tmdbId'),
    steamId: sayi('steamId'),
    // ── MEDYA (29 Ekim 2026) ──────────────────────────────────────────
    // `fragman`: dogrudan oynatilabilir mp4 adresi (Steam medya CDN'i).
    // CineLaby'deki `youtubeId` alaninin oyun karsiligi; ayni isi yapar
    // ama gomme yerine <video src> ile oynatilir.
    // `kareler`: oyun ekran goruntusu URL'leri (Steam `screenshots`).
    // ⚠️ `diziMetni()` KULLANILMAZ: o yardimci `["a","b"]` bicimini bekler;
    // buradaki deger JSON dizisidir ama icinde `?` ve `&` olan uzun URL'ler
    // var. `jsonGovde()` gercek JSON ayristirmasi yapar ve guvenli.
    fragman: metin('fragman'),
    // HLS akisi: mp4 yoksa detay sayfasi bunu hls.js ile oynatir.
    fragmanHls: metin('fragmanHls'),
    kareler: (function () {
      var d = jsonGovde(blok, 'kareler');
      return Array.isArray(d) ? d.filter(function (u) { return typeof u === 'string'; }) : [];
    })(),
    // ⚠️ `izle` NESNE dizisidir: [{ ad, url, tip }]. `diziMetni` ile
    // okunursa ANAHTARLAR da ("ad","url") dizge sanılıp sonuca karışır
    // (yaşandı). Bu yüzden gerçek JSON gövdesi ayrıştırılır.
    izle: jsonGovde(blok, 'izle') || [],
    analiz: metin('analiz'),         // eski kayıtlarda burada; yeni kayıtlarda veriler-analiz.js
  };
}

// `alan: ["a", "b"]` bicimindeki dizileri okur.
// NEDEN ayri: temalar ve turler ayni bicimde; tek yerde tutmak iki kere
// regex yazmaktan iyi. Kacis dizileri de dogru cozulur.
function diziMetni(blok, alan) {
  const m = new RegExp(alan + '\\s*:\\s*\\[([\\s\\S]*?)\\]').exec(blok);
  if (!m) return [];
  const sonuc = [];
  const re = /"((?:[^"\\]|\\.)*)"/g;
  let x;
  while ((x = re.exec(m[1]))) sonuc.push(x[1]);
  return sonuc;
}

// Butun filmler (ozet alanlarla)
function hepsi() {
  return oku();
}

// Id -> film sozlugu. Her cagrida lineer arama yapmamak icin bir kez kurulur.
let sozluk = null;
function sozlukAl() {
  if (sozluk) return sozluk;
  sozluk = new Map();
  for (const f of oku()) sozluk.set(f.id, f);
  return sozluk;
}

const DINAMIK_ID_RX = /^(steam-\d+|mc-[a-z0-9-]{2,100})$/i;

function dinamikAd(id) {
  return String(id || '')
    .replace(/^(mc-|steam-)/i, '')
    .split('-')
    .filter(Boolean)
    .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
    .join(' ') || id;
}

function vizyonModulu() {
  try { return require('./vizyon'); } catch (_) { return null; }
}

function sabitBul(id) {
  return sozlukAl().get(id) || null;
}

function bul(id) {
  const sabit = sozlukAl().get(id);
  if (sabit) return sabit;
  if (DINAMIK_ID_RX.test(String(id || ''))) {
    const v = vizyonModulu();
    const d = v && v.hizliBul ? v.hizliBul(id) : null;
    if (d) {
      return {
        id: d.id || id,
        ad: d.ad || dinamikAd(id),
        yil: d.yil || null,
        imdb: d.imdb || null,
        imdb_oy: d.imdb_oy || null,
        afis: d.afis || '',
        yonetmen_adi: d.yonetmen_adi || '',
        turler: d.turler || [],
        temalar: d.temalar || [],
      };
    }
    return {
      id: id,
      ad: dinamikAd(id),
      yil: null,
      imdb: null,
      imdb_oy: null,
      afis: '',
      yonetmen_adi: '',
      turler: [],
      temalar: [],
    };
  }
  return null;
}

async function bulAsync(id) {
  const sabit = sozlukAl().get(id);
  if (sabit) return sabit;
  if (DINAMIK_ID_RX.test(String(id || ''))) {
    const v = vizyonModulu();
    if (v && v.dinamikBul) {
      const d = await v.dinamikBul(id);
      if (d) {
        return {
          id: d.id || id,
          ad: d.ad || dinamikAd(id),
          yil: d.yil || null,
          imdb: d.imdb || null,
          imdb_oy: d.imdb_oy || null,
          afis: d.afis || '',
          yonetmen_adi: d.yonetmen_adi || '',
          turler: d.turler || [],
          temalar: d.temalar || [],
        };
      }
    }
    return bul(id);
  }
  return null;
}

function varMi(id) {
  if (!id || typeof id !== 'string') return false;
  return sozlukAl().has(id) || DINAMIK_ID_RX.test(id);
}

// ── Arama (robot icin) ───────────────────────────────────────────────────
// Turkce metin karsilastirmasi icin sadelestirme: aksanli harfler aksansiza
// indirilir, kucuk harfe cevrilir. NEDEN: kullanici "Natalie Portman" da
// yazabilir "natalie portman" da; "Bilincalti" ile "bilinçaltı" ayni kapiya
// cikmali. toLowerCase('tr') TEK BASINA yetmez — İ/ı ve ş/ğ gibi harfleri
// de eslestirmek gerekir.
var TR_HARITA = {
  'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a',
  'î': 'i', 'û': 'u', 'é': 'e', 'è': 'e', 'ê': 'e', 'á': 'a', 'à': 'a',
  'ä': 'a', 'ë': 'e', 'ï': 'i', 'ñ': 'n', 'ø': 'o', 'å': 'a', 'æ': 'ae',
};

// Noktalama temizligi: harf/rakam disindaki her sey bosluga cevrilir.
//
// NEDEN GEREKLI (gercek durum): kullanici "Black Swan'ın oyuncuları kim?"
// diye sorar. Kesme isareti temizlenmezse "swan'ın" kelimesi hicbir seyle
// eslesmez ve arama bos doner. Ayni sekilde "Natalie Portman?" sorusundaki
// "?" kelimeye yapisip eslesmeyi bozar.
//
// TUZAK: kesme isareti iki farkli karakter olabilir — duz ' (U+0027) ve
// tipografik ' (U+2019). Klavyeden gelen duz olandir ama panodan yapistirilan
// metin kivrik olani tasir. Ikisi de temizlenir.
function sadeles(metin) {
  return String(metin)
    .replace(/[’']/g, '')          // once kesme isaretlerini YOK et (bosluga cevirme!)
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')   // harf/rakam disi -> bosluk
    .replace(/\s+/g, ' ')
    .trim();
}

function sade(metin) {
  if (!metin) return '';
  return sadeles(String(metin).toLowerCase())
    .replace(/[çğıöşüâîûéèêáàäëïñøåæ]/g, function (h) { return TR_HARITA[h] || h; });
}

// Arama icin duz metin govdesi uretir. Robot bu metni gorur.
// NEDEN onceden uretiliyor: her sorguda 206 film icin string birlestirmek
// gereksiz; bir kez kurulup onbellekte tutulur.
var aramaOnbellek = null;

function aramaIndeksi() {
  if (aramaOnbellek) return aramaOnbellek;

  const kayitlar = oku().map(function (f) {
    // Oyuncu adlari + rol adlari tek havuzda aranabilir olsun
    const rolMetni = Object.keys(f.roller || {}).map(function (oyuncu) {
      return oyuncu + ' (' + f.roller[oyuncu] + ')';
    }).join(', ');

    return {
      film: f,
      id: f.id,
      ad: sade(f.ad),
      yonetmen: sade(f.yonetmen_adi),
      oyuncular: (f.oyuncular || []).map(sade),
      oyuncularHam: (f.oyuncular || []).join(', '),
      roller: sade(rolMetni),
      rollerHam: rolMetni,
      ozet: sade(f.ozet),
      ozetHam: f.ozet || '',
      turler: (f.turler || []).map(sade),
      temalar: (f.temalar || []).map(sade),
      yil: f.yil,
    };
  });

  aramaOnbellek = kayitlar;
  return kayitlar;
}

// Bir oyuncu adini kütüphanede arar: hangi filmlerde oynamis + rolu ne?
// NEDEN AYRI FONKSIYON: bu robotun EN GUCLU cevabi — kendi verimizden
// geldigi icin yanilma payi yok. Genel aramada bu isabet kaybolurdu.
function oyuncuAra(ad) {
  const hedef = sade(ad);
  if (hedef.length < 3) return [];

  const sonuc = [];
  for (const k of aramaIndeksi()) {
    // Tam eslesme once, sonra kelime bazli eslesme — kullanici "Portman"
    // yazsa da bulunsun ama "Natalie Portman" daha ustte ciksin.
    const tam = k.oyuncular.some(function (o) { return o === hedef; });
    const kismi = !tam && k.oyuncular.some(function (o) { return metinEslesir(o, hedef); });
    if (!tam && !kismi) continue;

    // Oyuncunun tam adini ve rolunu bul (ekranda gosterilecek)
    const eslesen = (k.film.oyuncular || []).find(function (o) {
      const so = sade(o);
      return so === hedef || metinEslesir(so, hedef);
    });
    sonuc.push({
      film: k.film,
      oyuncuAdi: eslesen || ad,
      rol: (k.film.roller && k.film.roller[eslesen]) || null,
      tam: tam,
    });
  }

  // Tam eslesmeler once, sonra yil (yeni -> eski)
  sonuc.sort(function (a, b) {
    if (a.tam !== b.tam) return a.tam ? -1 : 1;
    return (b.film.yil || 0) - (a.film.yil || 0);
  });
  return sonuc;
}

// Iki kelime birbirini tutuyor mu?
//
// NEDEN "esit mi" YETMEZ: Turkce ekler kelimenin SONUNA gelir. Kullanici
// "Black Swan'in oyuncuları" yazar; sadelesince "swanın" olur ve "swan" ile
// esit olmaz. Cozum: biri digerinin BASI ise de eslesme sayilir.
//
// EN_AZ_ONEK = 4: kisa kelimelerde onek eslesmesi yanlis pozitif uretir
// ("ali" -> "alice"). 4 harften kisa kelimeler yalnizca tam eslesir.
const EN_AZ_ONEK = 4;

function kelimeEslesir(hedef, kelime) {
  if (hedef === kelime) return true;
  if (kelime.length >= EN_AZ_ONEK && hedef.startsWith(kelime)) return true;
  if (hedef.length >= EN_AZ_ONEK && kelime.startsWith(hedef)) return true;
  return false;
}

// Hedef metnin KELIMELERINDEN biri sorgu kelimesiyle tutuyor mu?
function metinEslesir(hedefMetin, kelime) {
  if (!hedefMetin) return false;
  if (hedefMetin.indexOf(kelime) !== -1) return true;   // hizli yol
  const parcalar = hedefMetin.split(' ');
  for (let i = 0; i < parcalar.length; i++) {
    if (kelimeEslesir(parcalar[i], kelime)) return true;
  }
  return false;
}

// Genel arama: film adi, yonetmen, oyuncu, tur, tema, ozet icinde gecer.
// Puanlama: film adi eslesmesi en degerli; ozet eslesmesi en zayif.
function ara(sorguMetni, enCok) {
  const q = sade(sorguMetni);
  if (q.length < 2) return [];

  const kelimeler = q.split(' ').filter(function (k) { return k.length > 1; });
  if (!kelimeler.length) return [];

  const sonuc = [];
  for (const k of aramaIndeksi()) {
    var puan = 0;

    for (const kelime of kelimeler) {
      if (metinEslesir(k.ad, kelime)) puan += 60;
      if (metinEslesir(k.yonetmen, kelime)) puan += 30;
      // Oyuncu listesi: her ad ayri ayri karsilastirilir (tam eslesme daha
      // degerli — "Portman" tek basina da, "Natalie Portman" da bulunur)
      if (k.oyuncular.some(function (o) { return o === kelime; })) puan += 45;
      else if (k.oyuncular.some(function (o) { return metinEslesir(o, kelime); })) puan += 35;
      else if (metinEslesir(k.roller, kelime)) puan += 25;
      if (k.turler.indexOf(kelime) !== -1) puan += 20;
      if (k.temalar.indexOf(kelime) !== -1) puan += 15;
      if (k.ozet.indexOf(kelime) !== -1) puan += 5;
    }

    if (puan > 0) sonuc.push({ film: k.film, puan: puan });
  }

  sonuc.sort(function (a, b) {
    if (b.puan !== a.puan) return b.puan - a.puan;
    return (b.film.yil || 0) - (a.film.yil || 0);
  });
  return sonuc.slice(0, enCok || 8);
}

module.exports = {
  hepsi: hepsi,
  bul: bul,
  sabitBul: sabitBul,
  bulAsync: bulAsync,
  varMi: varMi,
  sozlukAl: sozlukAl,
  sade: sade,
  ara: ara,
  oyuncuAra: oyuncuAra,
};

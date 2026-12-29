// _yeni_filmler.js — Ana sayfadaki "Yeni Filmler" şeridi için veri üretir.
//
// NE ÜRETİR:
//   veriler-vizyon.js        site dosyası (ana sayfa okur)
//   _yeni_filmler_liste.txt  _film_ekle.js --liste biçimi (3 kolon)
//   _yeni_filmler_idler.txt  _yt_trailer_bul.js --idler biçimi
//   _yeni_filmler_ham.json   ham TMDB cevabı (6 saatlik önbellek)
//
// ══════════════════════════════════════════════════════════════════════════
// İKİ GRUP
// ══════════════════════════════════════════════════════════════════════════
//   1) VİZYONDA  — Türkiye'de son N günde (varsayılan 14) sinemaya girenler
//   2) YENİ      — TR'de Netflix/Prime/Disney+ aboneliğine yeni düşenler
//
// ⚠️ EN ÖNEMLİ TUZAK — `now_playing` YENİDEN VİZYON KİRLİLİĞİ.
//   `/movie/now_playing?region=TR` listesi ESKİ filmleri de döndürüyor
//   (ölçüldü: 2002, 2006, 2016 tarihli kayıtlar — TR'de yeniden gösterime
//   girenler). Yalnızca bu listeye bakmak, on yıllar önce çıkmış filmleri
//   "bu hafta vizyonda" diye göstermek demektir.
//
//   DOĞRU FİLTRE (iki adım, ikisi de şart):
//     a) /movie/{id}/release_dates → results[iso_3166_1 === 'TR']
//     b) release_dates[] → type === 3 (theatrical) → EN SON tarih
//   Sonra o tarih "bugünden N gün geriye" penceresinde mi diye bakılır.
//
//   "EN SON" demezsek filmin 2002'deki İLK TR vizyonunu alırız ve pencere
//   testi her şeyi eler (yanlış negatif). Ölçüm: 20 aday → 5 film geçti.
//
// KULLANIM:
//   node _yeni_filmler.js                 kuru çalışma (rapor, YAZMAZ)
//   node _yeni_filmler.js --yaz           yaz
//   node _yeni_filmler.js --dogrula       vizyon id'leri kütüphanede mi?
//   node _yeni_filmler.js --tum           elenenleri de göster (teşhis)
//   node _yeni_filmler.js --tazele        önbelleği yok say
//   node _yeni_filmler.js --gun 7         vizyon penceresi (varsayılan 14)
//   node _yeni_filmler.js --en-az-oy 10   streaming oy eşiği (varsayılan 20)
//
// SONRAKİ ADIM (bu araç filmleri KÜTÜPHANEYE EKLEMEZ, yalnızca listeler):
//   node _film_ekle.js --liste _yeni_filmler_liste.txt --yaz
//   ... (bkz. _tamamla.js başlığındaki 9 adımlı boru hattı)
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const KOK = __dirname;
const VERILER = path.join(KOK, 'veriler.js');
const CIKTI_SITE = path.join(KOK, 'veriler-vizyon.js');
const CIKTI_LISTE = path.join(KOK, '_yeni_filmler_liste.txt');
const CIKTI_IDLER = path.join(KOK, '_yeni_filmler_idler.txt');
const ONBELLEK = path.join(KOK, '_yeni_filmler_ham.json');

const YAZ = process.argv.includes('--yaz');
const DOGRULA = process.argv.includes('--dogrula');
const TAZELE = process.argv.includes('--tazele');
const TUM = process.argv.includes('--tum');

// ── AYAR DOSYASI (_vizyon_ayar.json) ────────────────────────────────────
// Pencere sureleri burada tutulur ki her seferinde bayrak yazmak
// gereekmesin. KOMUT SATIRI BAYRAGI AYARI EZER (acil durumda tek
// seferlik degistirmek icin).
// ⚠️ Bu degerler ayni zamanda "film listeden NE ZAMAN DUSER" kuralidir:
// pencere disina cikan film bir sonraki calistirmada listeden cikar,
// yerine yeni girenler gelir. Elle silme gerekmez.
function ayarOku() {
  const varsayilan = {
    gun: 14, akisGun: 7, enAzOy: 20, akisAltSinir: 6, akisUstSinir: 21, onVizyonGun: 7,
  };
  try {
    const j = JSON.parse(fs.readFileSync(path.join(KOK, '_vizyon_ayar.json'), 'utf8'));
    const n = (v, d) => (Number.isFinite(v) ? v : d);
    return {
      gun: n(j.gun, varsayilan.gun),
      akisGun: n(j.akisGun, varsayilan.akisGun),
      enAzOy: n(j.enAzOy, varsayilan.enAzOy),
      akisAltSinir: n(j.akisAltSinir, varsayilan.akisAltSinir),
      onVizyonGun: n(j.onVizyonGun, varsayilan.onVizyonGun),
      akisUstSinir: n(j.akisUstSinir, varsayilan.akisUstSinir),
    };
  } catch (e) { return varsayilan; }
}
const AYAR = ayarOku();
const argDeger = (ad, vars) => {
  const i = process.argv.indexOf(ad);
  return i >= 0 && process.argv[i + 1] ? parseInt(process.argv[i + 1], 10) : vars;
};
const PENCERE_GUN = argDeger('--gun', AYAR.gun);
const EN_AZ_OY = argDeger('--en-az-oy', AYAR.enAzOy);
let STREAM_GUN = argDeger('--akis-gun', AYAR.akisGun);
const ONBELLEK_SAAT = 6;

// ── ALT SINIR: serit bos gorunmesin ─────────────────────────────────────
// KULLANICI (30 Eylul 2026): platform penceresi 7 gune inince seritte
// yalnizca 2 film kaldi (once 11'di) ve serit seyrek gorundu. Cozum:
// 1 hafta kurali korunur, ama platform grubunda EN AZ `AKIS_ALT_SINIR`
// film olmasi saglanir. Yetmezse pencere kademeli genisler.
//
// NEDEN VERI ASAMASINDA: kesme islemi JS'te yapilsaydi `veriler-vizyon.js`
// gereksiz kayit tasirdi ve "gun" alanlari pencereyle celisirdi. Pencereyi
// veri asamasinda buyutmek tek dogru kaynagi korur.
const AKIS_ALT_SINIR = argDeger('--akis-alt-sinir', AYAR.akisAltSinir || 6);
const AKIS_UST_SINIR = AYAR.akisUstSinir || 21;   // pencere en fazla bu kadar genisler

// YAKIN GELECEK VIZYON PENCERESI (1 Ekim 2026).
// KULLANICI: "yeni film geldigi gibi oraya eklenmeli."
// Bir film vizyona girdigi GUN degil, birkac gun ONCESINDE de listeye
// girmeli — cuma gunu cikan filmi carsamba gunu arayan kullanici bulmali.
// ON_VIZYON_GUN: bugunden kac gun SONRASINA kadar listeye alinir.
// NOT: Bu deger PENCERE_GUN'den bagimsiz; o geriye, bu ileriye bakar.
const ON_VIZYON_GUN = argDeger('--on-vizyon-gun', AYAR.onVizyonGun || 7);

// ── TMDB anahtarı (.env) ────────────────────────────────────────────────
function envAnahtar() {
  try {
    const s = fs.readFileSync(path.join(KOK, '.env'), 'utf8');
    const m = s.match(/^\s*TMDB_API_KEY\s*=\s*(.+?)\s*$/m);
    if (m) return m[1].replace(/^["']|["']$/g, '');
  } catch (e) {}
  return null;
}
const API_KEY = process.env.TMDB_API_KEY || envAnahtar();
if (!API_KEY) { console.error('TMDB_API_KEY yok (.env)'); process.exit(1); }

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// Ağ katmanı: `_film_ekle.js:al()` iskeletiyle aynı (yönlendirme takibi,
// 25 sn zaman aşımı, asla throw etmez).
function al(url, derinlik) {
  if (derinlik === undefined) derinlik = 3;
  return new Promise((res) => {
    let req;
    try {
      req = https.get(url, { headers: { 'User-Agent': 'CinemazeLocal/1.0' } }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && derinlik > 0) {
          res(al(r.headers.location, derinlik - 1)); return;
        }
        let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => res({ durum: r.statusCode, govde: b }));
      });
      req.on('error', (e) => res({ durum: 0, govde: '', hata: e.message }));
      req.setTimeout(25000, () => { req.destroy(); res({ durum: 0, govde: '', hata: 'zaman asimi' }); });
    } catch (e) {
      res({ durum: 0, govde: '', hata: e.message });
    }
  });
}
const alJson = async (url) => {
  const r = await al(url);
  if (r.durum !== 200) return null;
  try { return JSON.parse(r.govde); } catch (e) { return null; }
};

// ── Slug: `_film_ekle.js` TR_MAP ile aynı kural ─────────────────────────
const TR_MAP = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
function slug(s) {
  return String(s || '').toLowerCase()
    .replace(/[çğıöşüâîû]/g, (h) => TR_MAP[h] || h)
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const gunFarki = (a, b) => Math.round(Math.abs(new Date(a) - new Date(b)) / 864e5);
const bugunIso = () => new Date().toISOString().slice(0, 10);
const geriIso = (gun) => new Date(Date.now() - gun * 864e5).toISOString().slice(0, 10);

// ── Mevcut kütüphane: id → tmdbId haritası ──────────────────────────────
// ÇAKIŞMA denetimi için şart: aynı slug farklı filmi gösteriyorsa
// (Nosferatu 1922 vs 2024 tuzağı) listeye YAZILMAZ.
function kutuphane() {
  const ham = fs.readFileSync(VERILER, 'utf8');
  const blok = (() => {
    const i = ham.indexOf('FILM_KUTUPHANESI'), k = ham.indexOf('[', i);
    let n = 0, e = 0;
    for (let j = k; j < ham.length; j++) {
      if (ham[j] === '[') n++; else if (ham[j] === ']') { n--; if (!n) { e = j; break; } }
    }
    return ham.slice(k, e + 1);
  })();
  const harita = new Map();
  // ⚠️ KONUM BAZLI ayırma (bkz. hafiza TUZAK 27): `split(/\n\s*\{\s*\n/)`
  // satir-bazli araclarin `},    {` biciminde yazdigi kayitlari KACIRIR
  // (olculdu 4 Ekim 2026: 2030 filmden 13'u — remake'ler — gorunmezdi).
  const kimlikler = [...blok.matchAll(/\bid:\s*"([^"]+)"/g)];
  for (let q = 0; q < kimlikler.length; q++) {
    const son = q + 1 < kimlikler.length ? kimlikler[q + 1].index : blok.length;
    const p = blok.slice(kimlikler[q].index, son);
    const id = kimlikler[q][1]; if (!id) continue;
    const t = p.match(/tmdbId:\s*(\d+)/);
    // tmdbId alanı yoksa `izle` URL'sinden çıkar (eski kayıtlar).
    const izle = p.match(/themoviedb\.org\/movie\/(\d+)-/);
    harita.set(id, {
      tmdbId: t ? parseInt(t[1], 10) : (izle ? parseInt(izle[1], 10) : null),
      ad: (p.match(/ad:\s*"([^"]+)"/) || [])[1],
      yil: parseInt((p.match(/yil:\s*(\d+)/) || [])[1], 10),
    });
  }
  return harita;
}

// ── Kütüphane: tmdbId → GERÇEK id ───────────────────────────────────────
// ⚠️ NEDEN ŞART (16 Ekim 2026 — ölçüldü, kartlar kayboldu): şerit kaydın
// `id`'sini filmin TÜRKÇE adından üretiyor (`slug(a.ad)`):
// "Balina Düşüşü" -> "balina-dususu". Ama kütüphanedeki kaydın id'si
// İNGİLİZCE adın slug'ı: "whalefall". Tarayıcı `FILM_KUTUPHANESI[i].id === id`
// ile aradığı için kartı BULAMAZ ve SESSİZCE ATLAR
// (`yeni-filmler.js`: "kütüphanede yok — atla"). Sonuç: film sitede OLDUĞU
// hâlde şeritte görünmüyordu. Gerçek örnekler:
//   Balina Düşüşü = Whalefall ✓ kütüphanede   -> şeritte YOK idi
//   Aşk ve Yaşam  = Sense and Sensibility ✓   -> şeritte YOK idi
// ÇÖZÜM: kayıt üretilirken tmdbId ile GERÇEK id bulunur ve o yazılır;
// bulunamazsa slug'a düşülür (o zaman film gerçekten kütüphanede yoktur).
function tmdbHaritasi() {
  const h = new Map();
  for (const [id, k] of kutuphane()) if (k.tmdbId) h.set(String(k.tmdbId), id);
  return h;
}

// ── TR vizyon tarihi ────────────────────────────────────────────────────
// type: 1=premiere 2=limited 3=theatrical 4=digital 5=physical 6=tv
async function trVizyonTarihi(tmdbId) {
  const j = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId +
    '/release_dates?api_key=' + API_KEY);
  if (!j || !j.results) return { tarih: null, tip: null };
  const tr = j.results.find((x) => x.iso_3166_1 === 'TR');
  if (!tr || !tr.release_dates || !tr.release_dates.length) return { tarih: null, tip: null };
  // Önce type 3 (theatrical). Yoksa type 2'ye (limited) düş.
  for (const tip of [3, 2]) {
    const uygun = tr.release_dates
      .filter((x) => x.type === tip && x.release_date)
      .map((x) => x.release_date.slice(0, 10)).sort();
    if (uygun.length) return { tarih: uygun[uygun.length - 1], tip: tip };  // EN SON
  }
  return { tarih: null, tip: null };
}

// ── TR abonelik sağlayıcıları ───────────────────────────────────────────
async function trSaglayicilar(tmdbId) {
  const j = await alJson('https://api.themoviedb.org/3/movie/' + tmdbId +
    '/watch/providers?api_key=' + API_KEY);
  const tr = j && j.results && j.results.TR;
  if (!tr || !tr.flatrate || !tr.flatrate.length) return [];
  // İsim tekrarını at, sırayı koru
  const gor = new Set();
  return tr.flatrate.map((x) => x.provider_name).filter((n) => {
    if (!n || gor.has(n)) return false; gor.add(n); return true;
  });
}

// ══ ANA AKIŞ ════════════════════════════════════════════════════════════
(async () => {
  const kutuphaneHaritasi = kutuphane();
  const tmdbIdHaritasi = tmdbHaritasi();   // tmdbId -> kütüphanedeki gerçek id
  console.log('=== CINEMAZE YENI FILMLER ===');
  console.log('kutuphane: ' + kutuphaneHaritasi.size + ' film');
  console.log('pencere: son ' + PENCERE_GUN + ' gun (vizyona giris) | akis: son ' +
    STREAM_GUN + ' gun | oy esigi: ' + EN_AZ_OY + '\n');

  // ── --dogrula: yalnızca mevcut dosyayı denetle ────────────────────────
  if (DOGRULA) {
    if (!fs.existsSync(CIKTI_SITE)) { console.error('veriler-vizyon.js yok.'); process.exit(1); }
    const t = fs.readFileSync(CIKTI_SITE, 'utf8');
    const idler = [...t.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
    const eksik = idler.filter((id) => !kutuphaneHaritasi.has(id));
    console.log('  vizyon verisindeki id: ' + idler.length);
    console.log('  kutuphanede OLMAYAN  : ' + eksik.length + (eksik.length ? '  -> ' + eksik.join(', ') : ''));
    console.log('\n  Eksik olanlar icin once: node _film_ekle.js --liste _yeni_filmler_liste.txt --yaz');
    process.exit(eksik.length ? 1 : 0);
  }

  // ── Önbellek ─────────────────────────────────────────────────────────
  let onbellek = null;
  if (!TAZELE && fs.existsSync(ONBELLEK)) {
    try {
      const o = JSON.parse(fs.readFileSync(ONBELLEK, 'utf8'));
      const yasSaat = (Date.now() - new Date(o.cekimZamani).getTime()) / 36e5;
      if (yasSaat < ONBELLEK_SAAT) {
        onbellek = o;
        console.log('onbellek kullanildi (' + yasSaat.toFixed(1) + ' saat once cekildi)\n');
      }
    } catch (e) {}
  }

  let vizyonAday, akisAday;
  if (onbellek) {
    vizyonAday = onbellek.vizyonAday;
    akisAday = onbellek.akisAday;
  } else {
    // ── 1) VİZYON: now_playing (TR) + release_dates filtresi ────────────
    console.log('1) VIZYON — now_playing(TR) cekiliyor...');
    const np = await alJson('https://api.themoviedb.org/3/movie/now_playing?api_key=' + API_KEY +
      '&region=TR&language=tr-TR&page=1');
    const ham = (np && np.results) || [];
    console.log('   aday: ' + ham.length + '  (release_dates ile TR tarihi dogrulanacak)');

    vizyonAday = [];
    for (const r of ham) {
      const { tarih, tip } = await trVizyonTarihi(r.id);
      // ⚠️ TÜRKÇE ÖZET ÇOĞU YENİ FİLMDE BOŞ. `now_playing?language=tr-TR`
      // yerelleştirilmiş ADI verir ama `overview` alanı sık sık boş kalır
      // (ölçüldü: Kehanet ve Charlie Harper'in TR özeti 0 karakter, İngilizce
      // özetleri 387/333). Sadece TR özete bakmak bu filmleri eler.
      let ozet = r.overview || '';
      if (ozet.trim().length < 40) {
        const en = await alJson('https://api.themoviedb.org/3/movie/' + r.id +
          '?api_key=' + API_KEY);   // language YOK = en-US
        if (en && (en.overview || '').length > ozet.length) ozet = en.overview;
        await bekle(140);
      }
      vizyonAday.push({
        tmdbId: r.id, ad: r.title, ozgunAd: r.original_title,
        yil: parseInt((r.release_date || '').slice(0, 4), 10) || null,
        poster: r.poster_path, ozet: ozet,
        oy: r.vote_count || 0, trTarih: tarih, trTip: tip,
      });
      await bekle(160);
    }

    // ── 2) AKIŞ: discover (flatrate TR) + watch/providers ───────────────
    // PENCERE KADEMELI GENISLER (bkz. AKIS_ALT_SINIR notu): once istenen
    // pencere denenir; aday sayisi alt sinirin altinda kalirsa pencere
    // 2'ser gun buyutulerek tekrar denenir. Boylece "1 haftasi dolan
    // kalksin" kurali korunur ama serit seyrek kalmaz.
    console.log('\n2) YENI — discover(TR abonelik) cekiliyor...');
    let ham2 = [];
    let kullanilanPencere = STREAM_GUN;
    for (let p = STREAM_GUN; p <= AKIS_UST_SINIR; p += 2) {
      const dsc = await alJson('https://api.themoviedb.org/3/discover/movie?api_key=' + API_KEY +
        '&language=tr-TR&watch_region=TR&with_watch_monetization_types=flatrate' +
        '&sort_by=primary_release_date.desc' +
        '&primary_release_date.gte=' + geriIso(p) +
        '&primary_release_date.lte=' + bugunIso() +
        '&vote_count.gte=' + EN_AZ_OY + '&page=1');
      ham2 = (dsc && dsc.results) || [];
      kullanilanPencere = p;
      if (ham2.length >= AKIS_ALT_SINIR || p >= AKIS_UST_SINIR) break;
      console.log('   ' + p + ' gunde yalnizca ' + ham2.length + ' aday (alt sinir ' +
        AKIS_ALT_SINIR + ') — pencere genisletiliyor');
      await bekle(300);
    }
    if (kullanilanPencere !== STREAM_GUN) {
      console.log('   pencere ' + STREAM_GUN + ' -> ' + kullanilanPencere + ' gun (serit dolgunluk alt siniri)');
      STREAM_GUN = kullanilanPencere;   // cikti dosyasina dogru deger yazilsin
    }
    console.log('   aday: ' + ham2.length);

    akisAday = [];
    for (const r of ham2) {
      const s = await trSaglayicilar(r.id);
      // TR özet boşsa İngilizce'ye düş (vizyon tarafındaki gerekçenin aynısı).
      let ozet = r.overview || '';
      if (ozet.trim().length < 40) {
        const en = await alJson('https://api.themoviedb.org/3/movie/' + r.id +
          '?api_key=' + API_KEY);
        if (en && (en.overview || '').length > ozet.length) ozet = en.overview;
        await bekle(140);
      }
      akisAday.push({
        tmdbId: r.id, ad: r.title, ozgunAd: r.original_title,
        yil: parseInt((r.release_date || '').slice(0, 4), 10) || null,
        poster: r.poster_path, ozet: ozet,
        oy: r.vote_count || 0, cikisTarih: r.release_date || null,
        platformlar: s,
      });
      await bekle(160);
    }

    if (YAZ) {
      fs.writeFileSync(ONBELLEK, JSON.stringify({
        cekimZamani: new Date().toISOString(),
        pencereGun: PENCERE_GUN, enAzOy: EN_AZ_OY, akisGun: STREAM_GUN,
        vizyonAday, akisAday,
      }, null, 1));
    }
  }

  // ══ SÜZGEÇLER ══════════════════════════════════════════════════════════
  const bugun = bugunIso();

  // VİZYON: TR tarihi pencerede + poster + özet
  const vizyon = [];
  const vizyonElenen = [];
  for (const a of vizyonAday) {
    let sebep = null;
    if (!a.trTarih) sebep = 'TR vizyon tarihi YOK (type 3/2 kaydi yok)';
    else {
      const f = gunFarki(bugun, a.trTarih);
      const ileri = new Date(a.trTarih) > new Date(bugun);
      // ⚠️ GELECEK TARIH ARTIK ELENMIYOR (1 Ekim 2026).
      // KULLANICI: "avengers endgame encore filmi cikmisti onu niye
      // goremiyorum vizyondakiler kisminda, yeni film geldigi gibi oraya
      // eklenmeli."
      // ONCEKI DAVRANIS: gelecek tarihli film "gelecek tarih" diye ELENIYORDU.
      // Bu, cuma gunu vizyona girecek filmi carsamba gunu seritte
      // GOSTERMEMEK demekti — oysa kullanici "yeni film geldigi gibi
      // eklenmeli" istiyor. Kullanici bir filmi sinemada gorup sitede
      // aradiginda bulamazsa bu bir eksikliktir.
      // YENI KURAL: yakin gelecek (ON_VIZYON_GUN icinde) listeye GIRER;
      // cok uzak gelecek (yil sonu tanitimlari) girer degil.
      if (ileri) {
        if (f > ON_VIZYON_GUN) sebep = 'uzak gelecek tarih: ' + a.trTarih + ' (' + f + ' gun sonra)';
      } else if (f > PENCERE_GUN) sebep = 'yeniden vizyon: ' + a.trTarih + ' (' + f + ' gun once)';
    }
    if (!sebep && !a.poster) sebep = 'afis yok';
    if (!sebep && (a.ozet || '').trim().length < 40) sebep = 'ozet cok kisa';
    if (sebep) { vizyonElenen.push({ ...a, sebep }); continue; }
    // ⚠️ ISARETLI GUN: gelecek tarih NEGATIF olur.
    // `gunFarki` mutlak deger dondurur; ama arayuz "1 gun once vizyonda" ile
    // "1 gun SONRA vizyonda" ayrimini yapabilmeli. Bu yuzden gelecek tarih
    // negatif yazilir: -1 = yarin vizyonda.
    const fIsaretli = new Date(a.trTarih) > new Date(bugun)
      ? -gunFarki(bugun, a.trTarih)
      : gunFarki(bugun, a.trTarih);
    vizyon.push({ ...a, gun: fIsaretli });
  }
  // SIRA: once yakin gelecek (gun en negatif), sonra bugun, sonra gecmis.
  // Negatif degerler kucuk oldugu icin varsayilan artan siralamasi bunu verir.
  vizyon.sort((x, y) => (x.gun - y.gun) || (y.oy - x.oy));

  // AKIŞ: platform var + poster + özet
  const akis = [];
  const akisElenen = [];
  const vizyonIdler = new Set(vizyon.map((v) => v.tmdbId));
  for (const a of akisAday) {
    let sebep = null;
    if (!a.platformlar || !a.platformlar.length) sebep = 'TR abonelik saglayicisi yok';
    else if (vizyonIdler.has(a.tmdbId)) sebep = 'VIZYONDA da var (vizyon kazanir)';
    else if (!a.poster) sebep = 'afis yok';
    else if ((a.ozet || '').trim().length < 40) sebep = 'ozet cok kisa';
    if (sebep) { akisElenen.push({ ...a, sebep }); continue; }
    akis.push({ ...a, gun: a.cikisTarih ? gunFarki(bugun, a.cikisTarih) : null });
  }
  akis.sort((x, y) => ((x.gun === null ? 999 : x.gun) - (y.gun === null ? 999 : y.gun)) || (y.oy - x.oy));

  console.log('\n=== SONUC ===');
  console.log('  VIZYONDA : ' + vizyon.length + '  (' + vizyonElenen.length + ' elendi)');
  console.log('  YENI     : ' + akis.length + '  (' + akisElenen.length + ' elendi)');

  if (TUM) {
    console.log('\n-- VIZYON ELENENLER --');
    vizyonElenen.forEach((a) => console.log('  ATLA ' + String(a.ad).slice(0, 34).padEnd(36) + a.sebep));
    console.log('\n-- AKIS ELENENLER --');
    akisElenen.forEach((a) => console.log('  ATLA ' + String(a.ad).slice(0, 34).padEnd(36) + a.sebep));
  }
  console.log('\n-- VIZYONDA --');
  vizyon.forEach((a) => console.log('  ' + String(a.gun).padStart(3) + ' gun | ' +
    String(a.ad).slice(0, 36).padEnd(38) + a.trTarih + '  (tmdb ' + a.tmdbId + ')'));
  console.log('\n-- YENI --');
  akis.forEach((a) => console.log('  ' + String(a.gun === null ? '?' : a.gun).padStart(3) + ' gun | ' +
    String(a.ad).slice(0, 34).padEnd(36) + (a.platformlar.join(', ') || '-').slice(0, 26)));

  // ══ KAYITLAR + ÇAKIŞMA DENETİMİ ═══════════════════════════════════════
  function kayitYap(a, tur) {
    // ⚠️ ID, filmin KÜTÜPHANEDEKİ gerçek id'sidir (bkz. tmdbHaritasi notu).
    // Türkçe addan slug üretilirse film bulunamaz ve kart kaybolur.
    const slugId = slug(a.ad);
    const gercekId = tmdbIdHaritasi.get(String(a.tmdbId)) || null;
    const id = gercekId || slugId;
    const mevcut = kutuphaneHaritasi.get(id);
    let catisma = null;
    // Çakışma yalnızca slug'a düşüldüğünde ve o slug BAŞKA bir filmi
    // gösteriyorsa anlamlıdır (Nosferatu 1922 vs 2024 tuzağı).
    if (!gercekId && mevcut && mevcut.tmdbId && mevcut.tmdbId !== a.tmdbId) {
      catisma = 'AYNI SLUG, FARKLI FILM: "' + id + '" kutuphanede tmdb ' +
        mevcut.tmdbId + ' (' + mevcut.ad + ', ' + mevcut.yil + '), bu aday tmdb ' +
        a.tmdbId + ' (' + a.ad + ', ' + a.yil + ')';
    }
    return {
      id, tmdbId: a.tmdbId, ad: a.ad, yil: a.yil, poster: a.poster,
      tur, catisma,
      tarih: tur === 'vizyon' ? a.trTarih : a.cikisTarih,
      gun: a.gun,
      platform: tur === 'akis' ? a.platformlar.join(', ') : null,
      zatenVar: !!mevcut,
    };
  }
  const vizyonKayit = vizyon.map((a) => kayitYap(a, 'vizyon'));
  const akisKayit = akis.map((a) => kayitYap(a, 'akis'));
  const catismalilar = [...vizyonKayit, ...akisKayit].filter((k) => k.catisma);
  if (catismalilar.length) {
    console.log('\n!! CATISMA (' + catismalilar.length + ') — bunlar listeye YAZILMAZ:');
    catismalilar.forEach((k) => console.log('   ' + k.catisma));
  }

  // Kütüphanede OLMAYANLAR (film_ekle için) — çakışmalılar hariç
  const eklenecek = [...vizyonKayit, ...akisKayit]
    .filter((k) => !k.zatenVar && !k.catisma);
  console.log('\nkutuphanede OLMAYAN: ' + eklenecek.length +
    '  (zaten var: ' + [...vizyonKayit, ...akisKayit].filter((k) => k.zatenVar).length + ')');

  // ══ DUSENLER: onceki veriler-vizyon.js'e gore DEGISIM ════════════════
  // KULLANICI ISTEGI (30 Eylul 2026): "vizyondan kalkan filmler oradan
  // silinsin, vizyona yeni gelenler eklensin; platformlar icin de 1
  // haftasi dolan film kalksin, yerine yeni gelenler eklensin."
  //
  // Bu OTOMATIK olur: pencere disina cikan film bir sonraki calistirmada
  // listede yer almaz. Ama sessizce kaybolmasi kullaniciya "film kayboldu"
  // gibi gorunur — bu yuzden NE GIRDIGI VE NE CIKTIGI acikca basilir.
  function oncekiIdler() {
    try {
      const eski = fs.readFileSync(CIKTI_SITE, 'utf8');
      const v = [...eski.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
      return v;
    } catch (e) { return []; }
  }
  // NOT: `sitedeVizyon`/`sitedeAkis` YALNIZCA --yaz modunda hesaplanir
  // (asagida). Kuru calismada da karsilastirma yapilabilsin diye ayni
  // suzgec burada tekrar uygulanir.
  const sitedeVizyonK = vizyonKayit.filter((k) => !k.catisma && (k.zatenVar || k.poster));
  const sitedeAkisK = akisKayit.filter((k) => !k.catisma && (k.zatenVar || k.poster));
  const eskiIdler = oncekiIdler();
  const yeniIdler = [...sitedeVizyonK, ...sitedeAkisK].map((k) => k.zatenVar ? k.id : ('tmdb-' + k.tmdbId));
  const dusenler = eskiIdler.filter((id) => !yeniIdler.includes(id));
  const girenler = yeniIdler.filter((id) => !eskiIdler.includes(id));
  if (eskiIdler.length) {
    console.log('\n=== DEGISIM (onceki veriler-vizyon.js ile karsilastirma) ===');
    console.log('  giren : ' + (girenler.length ? girenler.join(', ') : '(yok)'));
    console.log('  dusen : ' + (dusenler.length ? dusenler.join(', ') : '(yok)'));
    if (dusenler.length) console.log('  (pencere disina cikanlar: vizyon ' + PENCERE_GUN +
      ' gun, platform ' + STREAM_GUN + ' gun)');
  }

  // ══ YAZMA ═════════════════════════════════════════════════════════════
  if (!YAZ) {
    console.log('\n(KURU CALISMA — yazmak icin --yaz ekle)');
    console.log('Sonraki adim: node _film_ekle.js --liste _yeni_filmler_liste.txt --yaz');
    return;
  }

  // ── veriler-vizyon.js: YALNIZCA KÜTÜPHANEDE OLANLAR ──────────────────
  // Ana sayfa bu id'leri FILM_KUTUPHANESI'nde arar; olmayanı göstermenin
  // anlamı yok (kart boş çıkardı). Filmler eklendikce dosya yenilenir.
  const sitedeVizyon = sitedeVizyonK;
  const sitedeAkis = sitedeAkisK;
  const atlananSayi = (vizyonKayit.length - sitedeVizyon.length) + (akisKayit.length - sitedeAkis.length);

  const formatKayit = (k, akisMi) => {
    const obj = k.zatenVar
      ? { id: k.id, tmdbId: k.tmdbId, tarih: k.tarih, gun: k.gun }
      : {
          id: 'tmdb-' + k.tmdbId,
          tmdbId: k.tmdbId,
          ad: k.ad,
          yil: k.yil,
          afis: 'https://image.tmdb.org/t/p/w500' + k.poster,
          tarih: k.tarih,
          gun: k.gun,
        };
    if (akisMi) obj.platform = k.platform;
    return '        ' + JSON.stringify(obj) + ',';
  };

  const siteIcerik = [
    '// veriler-vizyon.js — Ana sayfadaki "Yeni Filmler" seridinin verisi.',
    '//',
    '// OTOMATIK URETILDI. ELLE DUZENLENMEZ. Kaynagi TMDB; uretmek icin:',
    '//     node _yeni_filmler.js --yaz',
    '//',
    '// NEDEN AYRI DOSYA (veriler-odul.js / veriler-bilgi.js ile ayni gerekce):',
    '//   Bu veri YALNIZCA ana sayfada kullanilir. veriler.js\'e konsaydi',
    '//   her sayfada inerdi.',
    '//',
    '// "gun" = bugunden kac gun once (rozet alti yazi icin).',
    '// "vizyonda" = TR sinema gosterim tarihi (release_dates type 3).',
    '// "yeni" = TR abonelik platformuna dusenler (flatrate).',
    '',
    'var VIZYON_VERISI = {',
    '    uretim: ' + JSON.stringify(new Date().toISOString().slice(0, 10)) + ',',
    '    bolge: "TR",',
    '    pencereGun: ' + PENCERE_GUN + ',',
    '    // SIRA: en yeni vizyon once (arac sirali uretir, JS yeniden siralar DEGIL)',
    '    vizyonda: [',
    sitedeVizyon.map((k) => formatKayit(k, false)).join('\n'),
    '    ],',
    '    yeni: [',
    sitedeAkis.map((k) => formatKayit(k, true)).join('\n'),
    '    ],',
    '    baslik: "Yeni Filmler",',
    '    altYazi: "Turkiye\'de bu hafta vizyona girenler ve platformlara yeni dusenler.",',
    '    vizyonEtiket: "Bu Hafta Vizyonda",',
    '    yeniEtiket: "Platformlara Yeni Gelenler",',
    '    bildiri: "Vizyondaki filmler Turkiye sinema gosterim tarihine gore secilir. " +',
    '             "Platform filmleri Netflix, Prime Video, Disney+ gibi abonelik " +',
    '             "servislerinde izlenebilenlerdir. Icerik TMDB\'den alinir."',
    '};',
    '',
  ].join('\n');
  try {
    await require('./sunucu/vizyon.js').statikUret();
  } catch (_) {
    fs.writeFileSync(CIKTI_SITE, siteIcerik);
  }

  // ── Liste dosyası: _film_ekle.js biçimi (3 kolon: Ad | Yıl | acik-id) ──
  const listeSatirlari = [
    '# _yeni_filmler.js tarafindan uretildi — ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
    '# Kaynak: TMDB (vizyonda: TR gosterim tarihi, yeni: TR abonelik)',
    '# KULLANIM: node _film_ekle.js --liste _yeni_filmler_liste.txt --yaz',
    '#',
  ];
  if (vizyonKayit.filter((k) => !k.zatenVar && !k.catisma).length) {
    listeSatirlari.push('# ── VIZYONDA ──');
    vizyonKayit.filter((k) => !k.zatenVar && !k.catisma).forEach((k) => {
      listeSatirlari.push(k.ad + ' | ' + k.yil + ' | ' + k.id);
    });
  }
  if (akisKayit.filter((k) => !k.zatenVar && !k.catisma).length) {
    listeSatirlari.push('', '# ── PLATFORMLARA YENI GELENLER ──');
    akisKayit.filter((k) => !k.zatenVar && !k.catisma).forEach((k) => {
      listeSatirlari.push(k.ad + ' | ' + k.yil + ' | ' + k.id);
    });
  }
  fs.writeFileSync(CIKTI_LISTE, listeSatirlari.join('\n') + '\n');

  // ── Fragman id listesi ───────────────────────────────────────────────
  fs.writeFileSync(CIKTI_IDLER, eklenecek.map((k) => k.id).join('\n') + (eklenecek.length ? '\n' : ''));

  console.log('\nYAZILDI:');
  console.log('  veriler-vizyon.js        ' + sitedeVizyon.length + ' vizyon + ' +
    sitedeAkis.length + ' yeni  (kutuphanede olmayan ' + atlananSayi + ' kart atlandi)');
  console.log('  _yeni_filmler_liste.txt  ' + eklenecek.length + ' film');
  console.log('  _yeni_filmler_idler.txt  ' + eklenecek.length + ' id');
  console.log('  _yeni_filmler_ham.json   onbellek');
  console.log('\nSONRAKI ADIM:');
  console.log('  node _film_ekle.js --liste _yeni_filmler_liste.txt --yaz');
  console.log('  ... sonra _tamamla.js basligindaki 9 adimli boru hattini izle.');
  console.log('  Filmler eklendikten SONRA bu araci tekrar calistir ki');
  console.log('  veriler-vizyon.js yeni kartlari da gostersin.');
})().catch((e) => { console.error('KRITIK:', e.message); process.exit(1); });

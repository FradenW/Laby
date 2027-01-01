'use strict';
// worldlaby/sunucu/sunucu.js — WorldLaby Uygulama Sunucusu (LABY Agi)
const path = require('path');
const express = require('express');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const KOK = path.join(__dirname, '..');
const PORT = process.env.PORT || 3000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

// Guvenlik basliklari
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  }
  next();
});

// Statik dosya korumasi
const YASAKLI = [/^\/sunucu(\/|$)/i, /^\/node_modules(\/|$)/i, /^\/\.git(\/|$)/i, /^\/\.env/i, /package(-lock)?\.json$/i];
app.use(function (req, res, next) {
  let yol = req.path;
  try { yol = decodeURIComponent(req.path); } catch (_) {}
  for (const k of YASAKLI) if (k.test(yol)) return res.status(404).type('text/plain').send('Bulunamadi');
  next();
});

const veritabani = require('./veritabani');
const dunya = require('./dunya');
const { zorunluKimlik, istegeBagliKimlik } = require('./ara-katman/kimlik');
const kimlik = require('./uclar/kimlik');
const listeler = require('./uclar/listeler');
const puanlar = require('./uclar/puanlar');
const izlenenler = require('./uclar/izlenenler');
const geriBildirim = require('./uclar/geri-bildirim');
const quiz = require('./uclar/quiz');
const labyOrtak = require('./uclar/laby-ortak');
const play = require('./play');
const robot = require('./robot');

app.use(labyOrtak.corsAraKatman);

function sarmala(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// ── Gunun Cografya Bilgileri (Pro 10x / Normal 1x) ───────────────────────
const GUNUN_BILGILERI = [
  { baslik: 'İki Kıtada Tek Şehir', metin: 'İstanbul, hem Avrupa hem de Asya kıtasında toprağı bulunan dünyanın en kalabalık metropolüdür.' },
  { baslik: 'En Çok Göl Bulunan Ülke', metin: 'Kanada, dünyadaki tüm diğer ülkelerin toplamından daha fazla doğal göle (879.000+) ev sahipliği yapar.' },
  { baslik: 'Çölü Olmayan Kıta', metin: 'Avrupa, sıcak çölü bulunmayan tek kıtadır; ancak İspanya\'daki Tabernas Avrupa\'nın tek yarı kurak çöl alanıdır.' },
  { baslik: 'En Derin Nokta', metin: 'Pasifik Okyanusu\'ndaki Mariana Çukuru yaklaşık 10.984 metre derinliğiyle Everest Dağı\'nı tamamen içine alabilir.' },
  { baslik: 'Dünyanın En Eski Tapınağı', metin: 'Şanlıurfa\'daki Göbeklitepe yaklaşık 12.000 yıllık geçmişiyle Stonehenge\'den 6.500 yıl daha eskidir.' },
  { baslik: '11 Saat Dilimli Ülke', metin: 'Rusya, batıdan doğuya tam 11 farklı saat dilimine yayılır; bir ucunda akşam olurken diğer ucunda güneş doğar.' },
  { baslik: 'En Küçük Ülke', metin: 'Vatikan yalnızca 0,44 km² yüzölçümüyle dünyanın en küçük bağımsız devletidir ve tamamı yürüyerek 30 dakikada gezilebilir.' },
  { baslik: 'Aynaya Dönüşen Çöl', metin: 'Bolivya\'daki Salar de Uyuni tuz düzlüğü, yağmur mevsiminde dev bir gökyüzü aynasına dönüşür.' },
  { baslik: 'Yüzyıllardır Bitmeyen Bazilika', metin: 'Barselona\'daki Sagrada Família\'nın inşası 1882\'de başlamıştır ve 140 yılı aşkın süredir devam etmektedir.' },
  { baslik: 'Deniz Seviyesinin Altındaki Ülke', metin: 'Hollanda topraklarının yaklaşık %26\'sı deniz seviyesinin altındadır ve devasa setlerle korunur.' },
  { baslik: 'En Çok Ada Sahibi Ülke', metin: 'İsveç 267.000\'den fazla adasıyla dünyanın en çok adaya sahip ülkesidir.' },
  { baslik: 'Güneşin Batmadığı Yaz', metin: 'Norveç\'in kuzeyindeki Tromsø şehrinde Mayıs sonundan Temmuz sonuna kadar güneş hiç batmaz.' },
  { baslik: 'En Yüksek Başkent', metin: 'Bolivya\'nın idari başkenti La Paz, deniz seviyesinden yaklaşık 3.640 metre yüksekliktedir.' },
  { baslik: 'Binlerce Merdivenli Şehir', metin: 'Peru\'daki Machu Picchu, 15. yüzyılda İnkalar tarafından And Dağları\'nda 2.430 metre rakıma harç kullanılmadan inşa edilmiştir.' },
  { baslik: 'Pamuk Kalesi', metin: 'Denizli\'deki Pamukkale travertenleri, termal suların binlerce yılda bıraktığı kalsiyum karbonat kristallerinden oluşur.' },
  { baslik: 'Mavi Şehir Şafşavan', metin: 'Fas\'taki Şafşavan kasabasının neredeyse tüm sokakları ve evleri huzur veren mavi tonlarına boyanmıştır.' },
  { baslik: 'Tek Kıtayı Kaplayan Ülke', metin: 'Avustralya hem bir ülke hem de tek başına bir kıtayı kaplayan yeryüzündeki tek devlettir.' },
  { baslik: '81 İl, 973 İlçe', metin: 'Türkiye 81 il ve 973 ilçesiyle 7 coğrafi bölgede dört mevsimi aynı anda yaşayabilen nadir ülkelerden biridir.' },
  { baslik: 'Dünyanın En Uzun Kıyı Şeridi', metin: 'Kanada 202.080 kilometrelik kıyı şeridiyle dünyanın en uzun sahiline sahiptir.' },
  { baslik: 'Antarktika\'nın Sessizliği', metin: 'Antarktika hiçbir ülkeye ait değildir ve 1959 Antarktika Antlaşması ile yalnızca barışçıl bilimsel araştırmalara ayrılmıştır.' },
];

// ── Dikey 9:16 Instagram Reels Tarzi Kisa Gezi Klipleri (~30-60 sn YouTube Shorts) ──
const REELS_HAVUZU = [
  { id: 'r-ger-metro', baslik: 'Berlin\'in İkonik Sarı U-Bahn Metro Çıkışı 🚇', konumId: 'berlin', konum: 'Berlin, Almanya', youtubeId: 'b50AOG2yQn0', etiket: 'Almanya' },
  { id: 'r-nor-lof',   baslik: 'Lofoten Adaları — Kuzey Kutup Kıyısında Yürüyüş 🇳🇴', konumId: 'bergen', konum: 'Lofoten, Norveç', youtubeId: 'KCyrkrZt1Xc', etiket: 'İskandinavya' },
  { id: 'r-ch-laut',   baslik: 'Lauterbrunnen — 72 Şelaleli Masal Vadisi 🇨🇭', konumId: 'zurih', konum: 'Lauterbrunnen, İsviçre', youtubeId: '_l2jlwm9smI', etiket: 'Alpler' },
  { id: 'r-is-skog',   baslik: 'Skógafoss — İzlanda\'nın Büyülü Şelalesi 🇮🇸', konumId: 'reykjavik', konum: 'Skógafoss, İzlanda', youtubeId: 'rIqA9kc__qg', etiket: 'İskandinavya' },
  { id: 'r-se-stoc',   baslik: 'Stockholm — Işıl Işıl İskandinav Sokakları 🇸🇪', konumId: 'stockholm', konum: 'Stockholm, İsveç', youtubeId: '7bfqeU9gpjM', etiket: 'İskandinavya' },
  { id: 'r-dk-cope',   baslik: 'Kopenhag — Renkli Kanal Sokakları 🇩🇰', konumId: 'kopenhag', konum: 'Kopenhag, Danimarka', youtubeId: 'Yuxq3HuPE2E', etiket: 'İskandinavya' },
  { id: 'r-it-dolo',   baslik: 'İtalya Dolomitler — Bulutların Üstündeki Zirveler 🇮🇹', konumId: 'venedik', konum: 'Dolomitler, İtalya', youtubeId: 't_a5ZSOdfb4', etiket: 'Avrupa' },
  { id: 'r-at-hall',   baslik: 'Hallstatt — Avrupa\'nın En Güzel Göl Köyü 🇦🇹', konumId: 'viyana', konum: 'Hallstatt, Avusturya', youtubeId: 'GIa8G9jsRIs', etiket: 'Avrupa' },
  { id: 'r-nl-amst',   baslik: 'Amsterdam Kanalları — Tekne & Sokak Turu 🇳🇱', konumId: 'amsterdam', konum: 'Amsterdam, Hollanda', youtubeId: 'nb3pamvsAGQ', etiket: 'Avrupa' },
  { id: 'r-jp-kyot',   baslik: 'Kyoto Gece Yürüyüşü — Geleneksel Japon Sokakları 🇯🇵', konumId: 'kyoto', konum: 'Kyoto, Japonya', youtubeId: 'QxrKzHizI30', etiket: 'Asya' },
  { id: 'r-tr-ist',    baslik: 'İstanbul — Eşsiz Boğaz & Tarihi Yarımada 🇹🇷', konumId: 'tr-istanbul', konum: 'İstanbul, Türkiye', youtubeId: 'Sxs2OQ_C6v4', etiket: 'Türkiye' },
  { id: 'r-tr-kap',    baslik: 'Kapadokya — Büyülü Gün Doğumu & Balonlar 🇹🇷', konumId: 'tr-nevsehir', konum: 'Kapadokya, Türkiye', youtubeId: 'XjsYQAcgT58', etiket: 'Türkiye' },
  { id: 'r-fr-par',    baslik: 'Paris — Gece Parlayan Eyfel Kulesi 🇫🇷', konumId: 'paris', konum: 'Paris, Fransa', youtubeId: 'EtpmmXaa_qY', etiket: 'Avrupa' },
  { id: 'r-cz-prag',   baslik: 'Prag — Karl Köprüsü & Eski Şehir Yürüyüşü 🇨🇿', konumId: 'prag', konum: 'Prag, Çekya', youtubeId: '1leT8PhOuLg', etiket: 'Avrupa' },
  { id: 'r-it-amal',   baslik: 'Positano — Amalfi Kıyısı\'nın Renkli Terasları 🇮🇹', konumId: 'napoli', konum: 'Amalfi, İtalya', youtubeId: 'r9-NiSpcBFM', etiket: 'Akdeniz' },
  { id: 'r-it-ven',    baslik: 'Venedik — Büyük Kanal\'da Akşamüstü 🇮🇹', konumId: 'venedik', konum: 'Venedik, İtalya', youtubeId: 'Qakkdy45BFg', etiket: 'Avrupa' },
  { id: 'r-gr-sant',   baslik: 'Santorini — Mavi Basamaklarda Gün Batımı 🇬🇷', konumId: 'santorini', konum: 'Santorini, Yunanistan', youtubeId: 'y2PtRnpO-FI', etiket: 'Akdeniz' },
  { id: 'r-jp-tok',    baslik: 'Tokyo Shibuya — Gece Işıkları Sürüşü 🇯🇵', konumId: 'tokyo', konum: 'Tokyo, Japonya', youtubeId: 'TZbLIxChmSI', etiket: 'Asya' },
  { id: 'r-jp-fuji',   baslik: 'Fuji Dağı — Japonya\'nın İkonik Manzarası 🇯🇵', konumId: 'tokyo', konum: 'Fuji Dağı, Japonya', youtubeId: 'xNTx5fIQHAk', etiket: 'Asya' },
  { id: 'r-gb-scot',   baslik: 'İskoçya Yaylaları — Sisli Sabah Manzarası 🏴󠁧󠁢󠁳󠁣󠁴󠁿', konumId: 'edinburgh', konum: 'Highlands, İskoçya', youtubeId: 'z_JaULvHn1c', etiket: 'Avrupa' },
];

// ── Saglik ───────────────────────────────────────────────────────────────
app.get('/api/saglik', sarmala(async function (req, res) {
  await veritabani.sorgu('SELECT 1');
  res.json({
    durum: 'hazir',
    site: 'worldlaby',
    kita: dunya.kitalar().length,
    ulke: dunya.ulkeler().length,
    eyalet: dunya.eyaletler().length,
    sehir: dunya.sehirler().length,
    ilce: dunya.ilceler().length,
    yer: dunya.yerler().length,
  });
}));

// ── WorldLaby Katalog API'leri ───────────────────────────────────────────
app.get('/api/vitrin', istegeBagliKimlik, sarmala(async function (req, res) {
  const v = dunya.gununVitrini();
  const kulSet = await izlenenler.kullaniciGezilenSet(req.kullanici && req.kullanici.alt);
  const zenginUlke = (u) => Object.assign({ tip: 'ulke', ilerleme: dunya.ulkeIlerleme(u.kod, kulSet) }, u);
  const zenginKita = (k) => Object.assign({ tip: 'kita', ilerleme: dunya.kitaIlerleme(k.id, kulSet) }, k);
  res.json({
    sayilar: {
      kita: dunya.kitalar().length,
      ulke: dunya.ulkeler().length,
      eyalet: dunya.eyaletler().length,
      sehir: dunya.sehirler().length,
      ilce: dunya.ilceler().length,
      yer: dunya.yerler().length,
    },
    kitalar: dunya.kitalar().map(zenginKita),
    vitrin: {
      ulkeler: (v.ulkeler || []).map(zenginUlke),
      eyaletler: v.eyaletler || [],
      sehirler: v.sehirler || [],
      ilceler: v.ilceler || [],
      yerler: v.yerler || [],
    },
  });
}));

function siralaUygula(list, sirala) {
  const arr = list.slice();
  if (sirala === 'ad') {
    return arr.sort((a, b) => String(a.ad || '').localeCompare(String(b.ad || ''), 'tr'));
  }
  if (sirala === 'ad-ters') {
    return arr.sort((a, b) => String(b.ad || '').localeCompare(String(a.ad || ''), 'tr'));
  }
  if (sirala === 'alan') {
    return arr.sort((a, b) =>
      (b.alan || 0) - (a.alan || 0) ||
      (b.nufus || 0) - (a.nufus || 0) ||
      String(a.ad || '').localeCompare(String(b.ad || ''), 'tr')
    );
  }
  if (sirala === 'plaka') {
    return arr.sort((a, b) =>
      (a.plaka || 9999) - (b.plaka || 9999) ||
      (b.nufus || 0) - (a.nufus || 0) ||
      String(a.ad || '').localeCompare(String(b.ad || ''), 'tr')
    );
  }
  // Varsayilan: nufus
  return arr.sort((a, b) =>
    (b.nufus || 0) - (a.nufus || 0) ||
    String(a.ad || '').localeCompare(String(b.ad || ''), 'tr')
  );
}

app.get('/api/kitalar', istegeBagliKimlik, sarmala(async function (req, res) {
  const ulk = dunya.ulkeler();
  const seh = dunya.sehirler();
  const yer = dunya.yerler();
  const q = dunya.sade(req.query.q || '');
  const sirala = String(req.query.sirala || 'nufus');
  const kulSet = await izlenenler.kullaniciGezilenSet(req.kullanici && req.kullanici.alt);
  let list = dunya.kitalar().map((k) => Object.assign({}, k, {
    tip: 'kita',
    ulkeSayisi: ulk.filter((u) => u.kita === k.id).length,
    sehirSayisi: seh.filter((s) => s.kita === k.id).length,
    yerSayisi: yer.filter((y) => y.kita === k.id).length,
    ilerleme: dunya.kitaIlerleme(k.id, kulSet),
  }));
  if (q) list = list.filter((k) => dunya.sade(k.ad + ' ' + k.en).includes(q));
  list = siralaUygula(list, sirala);
  res.json({ kitalar: list });
}));

app.get('/api/ulkeler', istegeBagliKimlik, sarmala(async function (req, res) {
  const kita = String(req.query.kita || '').trim();
  const q = dunya.sade(req.query.q || '');
  const sirala = String(req.query.sirala || 'nufus');
  let list = dunya.ulkeler();
  if (kita) list = list.filter((u) => u.kita === kita);
  if (q) list = list.filter((u) => dunya.sade(u.ad + ' ' + u.en + ' ' + u.baskent).includes(q));
  list = siralaUygula(list, sirala);
  const kulSet = await izlenenler.kullaniciGezilenSet(req.kullanici && req.kullanici.alt);
  res.json({
    toplam: list.length,
    ulkeler: list.map((u) => Object.assign({ tip: 'ulke', ilerleme: dunya.ulkeIlerleme(u.kod, kulSet) }, u)),
  });
}));

app.get('/api/eyaletler', function (req, res) {
  const kita = String(req.query.kita || '').trim();
  const ulke = String(req.query.ulke || '').trim().toUpperCase();
  const q = dunya.sade(req.query.q || '');
  const sirala = String(req.query.sirala || 'nufus');
  let list = dunya.eyaletler();
  if (kita) list = list.filter((e) => e.kita === kita);
  if (ulke) list = list.filter((e) => e.ulkeKod === ulke);
  if (q) list = list.filter((e) => dunya.sade(e.ad + ' ' + e.en + ' ' + e.ulkeAd).includes(q));
  list = siralaUygula(list, sirala);
  res.json({ toplam: list.length, eyaletler: list.map((e) => Object.assign({ tip: 'eyalet' }, e)) });
});

app.get('/api/sehirler', function (req, res) {
  const kita = String(req.query.kita || '').trim();
  const ulke = String(req.query.ulke || '').trim().toUpperCase();
  const sadeceTr = req.query.turkiye === '1';
  const sadeceDunya = req.query.dunya === '1';
  const q = dunya.sade(req.query.q || '');
  const sirala = String(req.query.sirala || 'nufus');
  let list = dunya.sehirler();
  if (kita) list = list.filter((s) => s.kita === kita);
  if (ulke) list = list.filter((s) => s.ulkeKod === ulke);
  if (sadeceTr) list = list.filter((s) => s.turkiyeIli);
  if (sadeceDunya) list = list.filter((s) => !s.turkiyeIli);
  if (q) list = list.filter((s) => dunya.sade(s.ad + ' ' + s.en + ' ' + s.ulkeAd + ' ' + (s.bolge || '')).includes(q));
  list = siralaUygula(list, sirala);
  res.json({ toplam: list.length, sehirler: list });
});

app.get('/api/ilceler', function (req, res) {
  const il = String(req.query.il || '').trim();
  const kita = String(req.query.kita || '').trim();
  const ulke = String(req.query.ulke || '').trim().toUpperCase();
  const q = dunya.sade(req.query.q || '');
  const populer = req.query.populer === '1';
  const sirala = String(req.query.sirala || 'nufus');
  const sayfa = Math.max(1, parseInt(req.query.sayfa || '1', 10) || 1);
  const limit = Math.min(200, Math.max(12, parseInt(req.query.limit || '60', 10) || 60));

  let list = dunya.ilceler();
  if (il) list = list.filter((d) => d.ilId === il || String(d.plaka) === il);
  if (kita) list = list.filter((d) => d.kita === kita);
  if (ulke) list = list.filter((d) => d.ulkeKod === ulke);
  if (populer) list = list.filter((d) => d.populer);
  if (q) list = list.filter((d) => dunya.sade(d.ad + ' ' + d.ilAd + ' ' + (d.ulkeAd || '')).includes(q));

  if (sirala === 'nufus' && !req.query.sirala) {
    list = list.slice().sort((a, b) =>
      (b.kuresel ? 2 : (b.populer ? 1 : 0)) - (a.kuresel ? 2 : (a.populer ? 1 : 0)) ||
      (b.nufus || 0) - (a.nufus || 0)
    );
  } else {
    list = siralaUygula(list, sirala);
  }
  const toplam = list.length;
  const bas = (sayfa - 1) * limit;
  res.json({ toplam, sayfa, limit, ilceler: list.slice(bas, bas + limit) });
});

app.get('/api/yerler', function (req, res) {
  const kita = String(req.query.kita || '').trim();
  const ulke = String(req.query.ulke || '').trim().toUpperCase();
  const sehir = String(req.query.sehir || '').trim();
  const kat = dunya.sade(req.query.kategori || '');
  const q = dunya.sade(req.query.q || '');
  const sirala = String(req.query.sirala || '');
  let list = dunya.yerler();
  if (kita) list = list.filter((y) => y.kita === kita);
  if (ulke) list = list.filter((y) => y.ulkeKod === ulke);
  if (sehir) list = list.filter((y) => y.sehirId === sehir);
  if (kat) list = list.filter((y) => dunya.sade(y.kategori).includes(kat));
  if (q) list = list.filter((y) => dunya.sade(y.ad + ' ' + y.sehirAd + ' ' + y.ulkeAd + ' ' + y.kategori).includes(q));
  if (sirala) list = siralaUygula(list, sirala);
  res.json({ toplam: list.length, yerler: list });
});

app.get('/api/ara', function (req, res) {
  const q = String(req.query.q || '').trim();
  const tip = req.query.tip ? String(req.query.tip).trim() : null;
  const limit = Math.min(60, Math.max(5, parseInt(req.query.limit || '24', 10) || 24));
  res.json({ sonuclar: dunya.ara(q, limit, tip) });
});

app.get('/api/rastgele', function (req, res) {
  const tip = String(req.query.tip || 'sehir');
  let havuz = [];
  if (tip === 'kita') havuz = dunya.kitalar();
  else if (tip === 'ulke') havuz = dunya.ulkeler().filter((u) => u.foto);
  else if (tip === 'eyalet') havuz = dunya.eyaletler();
  else if (tip === 'ilce') havuz = dunya.ilceler();
  else if (tip === 'turkiye') havuz = dunya.sehirler().filter((s) => s.turkiyeIli);
  else if (tip === 'yer') havuz = dunya.yerler();
  else havuz = dunya.sehirler().filter((s) => s.foto);
  if (!havuz.length) return res.status(404).json({ hata: 'bulunamadi' });
  const sec = havuz[Math.floor(Math.random() * havuz.length)];
  res.json({ oge: Object.assign({ tip: tip === 'turkiye' ? 'sehir' : tip }, sec) });
});

async function canliYerDbKaydet(y) {
  if (!y || !y.id || !String(y.id).startsWith('canli-yer-')) return;
  try {
    await veritabani.sorgu(
      `INSERT INTO canli_yerler (id, ad, en, sehir_id, sehir_ad, ulke_kod, ulke_ad, kita, foto, ozet)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      [y.id, y.ad, y.en || y.ad, y.sehirId || '', y.sehirAd || '', y.ulkeKod || '', y.ulkeAd || '', y.kita || '', y.foto || '', y.ozet || '']
    );
  } catch (_) {}
}

app.get('/api/detay/:id', istegeBagliKimlik, sarmala(async function (req, res) {
  let o = dunya.bul(req.params.id);
  if (!o && String(req.params.id || '').startsWith('canli-yer-')) {
    try {
      const rDb = await veritabani.sorgu('SELECT * FROM canli_yerler WHERE id = $1', [req.params.id]);
      if (rDb.rows && rDb.rows[0]) {
        dunya.canliYerleriYukle(rDb.rows);
        o = dunya.bul(req.params.id);
      }
    } catch (_) {}
    if (!o && req.query.w) {
      o = await dunya.canliYerWikiCek(req.params.id, String(req.query.w), String(req.query.sid || ''));
      if (o) canliYerDbKaydet(o);
    }
  }
  if (!o) return res.status(404).json({ hata: 'bulunamadi' });

  const kulSet = await izlenenler.kullaniciGezilenSet(req.kullanici && req.kullanici.alt);
  let ilerleme = null;
  let altUlkeler = [];
  let altEyaletler = [];
  let altSehirler = [];
  let altIlceler = [];
  let altYerler = [];

  // Kademeli hiyerarsi:
  //   Kita   -> SADECE Ulkeler
  //   Ulke   -> Eyaletler (varsa) + Sehirler
  //   Eyalet -> Sehirler (o ulkenin/eyaletin sehirleri)
  //   Sehir  -> Ilceler (un sirasina gore) + Gezilecek Unlu Yerler (un sirasina gore)
  //   Ilce   -> Gezilecek Unlu Yerler
  if (o.tip === 'kita') {
    ilerleme = dunya.kitaIlerleme(o.id, kulSet);
    altUlkeler = dunya.ulkeler()
      .filter((u) => u.kita === o.id)
      .map((u) => Object.assign({ tip: 'ulke', ilerleme: dunya.ulkeIlerleme(u.kod, kulSet) }, u));
  } else if (o.tip === 'ulke') {
    ilerleme = dunya.ulkeIlerleme(o.kod, kulSet);
    altEyaletler = dunya.eyaletler()
      .filter((e) => e.ulkeKod === o.kod)
      .map((e) => Object.assign({ tip: 'eyalet' }, e));
    altSehirler = dunya.sehirler()
      .filter((s) => s.ulkeKod === o.kod)
      .sort((a, b) => (b.nufus || 0) - (a.nufus || 0))
      .map((s) => Object.assign({ tip: 'sehir' }, s));
  } else if (o.tip === 'eyalet') {
    altSehirler = dunya.sehirler()
      .filter((s) => s.ulkeKod === o.ulkeKod)
      .sort((a, b) => (b.nufus || 0) - (a.nufus || 0))
      .map((s) => Object.assign({ tip: 'sehir' }, s));
  } else if (o.tip === 'sehir') {
    altIlceler = dunya.ilceler()
      .filter((d) => d.ilId === o.id)
      .sort((a, b) => (b.populer ? 1 : 0) - (a.populer ? 1 : 0) || (b.nufus || 0) - (a.nufus || 0))
      .map((d) => Object.assign({ tip: 'ilce' }, d));
    altYerler = dunya.yerler()
      .filter((y) => y.sehirId === o.id)
      .sort((a, b) => {
        const oa = a.kategori && a.kategori !== 'Gezilecek Yer' ? 1 : 0;
        const ob = b.kategori && b.kategori !== 'Gezilecek Yer' ? 1 : 0;
        return ob - oa;
      })
      .map((y) => Object.assign({ tip: 'yer' }, y));
  } else if (o.tip === 'ilce') {
    altYerler = dunya.yerler()
      .filter((y) => y.sehirId === o.ilId)
      .map((y) => Object.assign({ tip: 'yer' }, y));
  }

  res.json({
    oge: Object.assign({}, o, ilerleme ? { ilerleme } : {}),
    ilerleme,
    altUlkeler,
    altEyaletler,
    altSehirler,
    altIlceler,
    altYerler,
  });
}));

// Canli HD Wikimedia Commons Galeri + Yakindaki Gezilecek Yerler (kalici PostgreSQL kaydiyla)
app.get('/api/galeri/:id', sarmala(async function (req, res) {
  const o = dunya.bul(req.params.id);
  if (!o) return res.status(404).json({ hata: 'bulunamadi' });
  const veri = await dunya.wikiHdGaleriCek(o);
  if (veri.yakindakiYerler && veri.yakindakiYerler.length) {
    Promise.all(veri.yakindakiYerler.map(canliYerDbKaydet)).catch(() => {});
  }
  res.json(veri);
}));

app.get('/api/gunun-bilgisi', function (req, res) {
  const gunIdx = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % GUNUN_BILGILERI.length;
  const sirali = [];
  for (let i = 0; i < 10; i++) {
    sirali.push(GUNUN_BILGILERI[(gunIdx + i) % GUNUN_BILGILERI.length]);
  }
  res.json({ bilgiler: sirali });
});

app.get('/api/reels', function (req, res) {
  // Her gun 20 dikey kisa gezi Reels havuzundan gunluk rotasyonla 10 taze video (Pro 10 / Normal 3)
  const gunIdx = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % REELS_HAVUZU.length;
  const sirali = [];
  for (let i = 0; i < REELS_HAVUZU.length; i++) {
    sirali.push(REELS_HAVUZU[(gunIdx + i) % REELS_HAVUZU.length]);
  }
  res.json({ reels: sirali });
});

// ── Tematik Populer Gezi Listeleri (Gotik Mimari, Dogal Guzellikler, Balkanlar, Iskandinavya vb.) ──
app.get('/api/populer-listeler', function (req, res) {
  const yerler = dunya.yerler();
  const sehirler = dunya.sehirler();
  const listeler = [
    {
      id: 'gotik-mimari',
      ad: '🏰 Gotik Mimari Şaheserleri',
      aciklama: 'Notre-Dame\'dan Köln Katedrali\'ne, Prag\'dan Neuschwanstein\'a Avrupa\'nın en büyüleyici Gotik yapıları.',
      ogeler: yerler.filter((y) => /Gotik Mimari/i.test(y.kategori || '')).slice(0, 18),
    },
    {
      id: 'dogal-guzellikler',
      ad: '🌿 Nefes Kesen Doğal Güzellikler',
      aciklama: 'Matka Kanyonu, Plitvice, Trolltunga, Grand Canyon, Salar de Uyuni ve yeryüzünün eşsiz doğa harikaları.',
      ogeler: yerler.filter((y) => /Doğal Güzellik|Fiyort|Plaj|Yayla|Safari/i.test(y.kategori || '')).slice(0, 24),
    },
    {
      id: 'balkanlar-rotasi',
      ad: '🏔️ Balkanların Büyülü Durakları',
      aciklama: 'Üsküp Matka Kanyonu, Belgrad Kalesi, Saraybosna Latin Köprüsü, Mostar, Ohri, Kotor ve Dubrovnik.',
      ogeler: yerler.filter((y) => /Balkanlar/i.test(y.kategori || '')).slice(0, 24),
    },
    {
      id: 'iskandinavya',
      ad: '❄️ İskandinavya & Kuzey Işıkları',
      aciklama: 'Norveç fiyortları, Lofoten Adaları, İzlanda şelaleleri, Stockholm ve Kopenhag rotası.',
      ogeler: yerler.filter((y) => /İskandinavya/i.test(y.kategori || '') || ['NO','SE','DK','IS','FI'].includes(y.ulkeKod)).slice(0, 20),
    },
    {
      id: 'unesco-harikalari',
      ad: '🏛️ UNESCO & Antik Dünya Harikaları',
      aciklama: 'İnsanlık tarihinin izlerini taşıyan ölmeden önce görülmesi gereken simge yapılar.',
      ogeler: yerler.filter((y) => /Dünya Harikası|UNESCO|Tarihi/i.test(y.kategori || '')).slice(0, 20),
    },
    {
      id: 'turkiye-cennetleri',
      ad: '🇹🇷 Türkiye\'nin Eşsiz Rotaları',
      aciklama: 'İstanbul, Kapadokya, Efes, Pamukkale, Sümela ve Anadolu\'nun mutlaka görülmesi gereken hazineleri.',
      ogeler: yerler.filter((y) => y.ulkeKod === 'TR').slice(0, 24),
    },
    {
      id: 'avrupa-sehirleri',
      ad: '🇪🇺 Masalsı Avrupa Şehirleri',
      aciklama: 'Tarihi meydanlar, kanallar ve mimari şölen sunan Avrupa\'nın en güzel şehirleri.',
      ogeler: sehirler.filter((s) => s.kita === 'avrupa' && !s.turkiyeIli && s.foto).slice(0, 24),
    },
    {
      id: 'asya-kesifleri',
      ad: '⛩️ Uzak Doğu & Asya Metropolleri',
      aciklama: 'Tokyo\'dan Kyoto\'ya, Seul\'den Bali\'ye, Ha Long\'dan Zhangjiajie\'ye Asya durakları.',
      ogeler: sehirler.filter((s) => s.kita === 'asya' && !s.turkiyeIli && s.foto).slice(0, 24),
    },
  ];
  res.json({ listeler });
});

// ── Kimlik, Hesap, Ortak LABY SSO & Pro ──────────────────────────────────
app.post('/api/kayit', sarmala(kimlik.kayit));
app.post('/api/giris', sarmala(kimlik.giris));
app.get('/api/ben', zorunluKimlik, sarmala(kimlik.ben));
app.put('/api/ben/rozet', zorunluKimlik, sarmala(kimlik.rozetSec));
app.post('/api/rozet', zorunluKimlik, sarmala(kimlik.rozetSec));
app.post('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
app.put('/api/cinsiyet', zorunluKimlik, sarmala(kimlik.cinsiyetSec));
app.put('/api/ben/avatar', zorunluKimlik, sarmala(izlenenler.avatarSec));
app.post('/api/avatar', zorunluKimlik, sarmala(izlenenler.avatarSec));
app.delete('/api/hesap', zorunluKimlik, sarmala(kimlik.hesapSil));
app.get('/api/play/durum', sarmala(play.durum));
app.post('/api/play/dogrula', zorunluKimlik, sarmala(play.dogrula));

// Ortak LABY SSO + Pro uclari
app.post('/api/laby/giris', sarmala(labyOrtak.portalGiris));
app.post('/api/laby/kayit', sarmala(labyOrtak.portalKayit));
app.get('/api/laby/ben', zorunluKimlik, sarmala(labyOrtak.portalBen));
app.post('/api/laby/pro', zorunluKimlik, sarmala(labyOrtak.proDurum));
app.post('/api/laby/sso-olustur', zorunluKimlik, sarmala(labyOrtak.ssoOlustur));
app.post('/api/laby/sso-giris', sarmala(labyOrtak.ssoGiris));
app.post('/api/laby/sso-bozdur', sarmala(labyOrtak.ssoGiris));

// Listeler, Puanlar, Yorumlar, Gezdim (izlenenler)
app.get('/api/listelerim', zorunluKimlik, sarmala(listeler.listelerim));
app.post('/api/listeler', zorunluKimlik, sarmala(listeler.listeOlustur));
app.get('/api/listeler/:id', istegeBagliKimlik, sarmala(listeler.listeGetir));
app.patch('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeGuncelle));
app.delete('/api/listeler/:id', zorunluKimlik, sarmala(listeler.listeSil));
app.post('/api/listeler/:id/filmler', zorunluKimlik, sarmala(listeler.filmEkle));
app.delete('/api/listeler/:id/filmler/:filmId', zorunluKimlik, sarmala(listeler.filmCikar));
app.put('/api/listeler/:id/sira', zorunluKimlik, sarmala(listeler.siraGuncelle));
app.post('/api/listeler/:id/begeni', zorunluKimlik, sarmala(listeler.begeniDegistir));
app.get('/api/kesfet', istegeBagliKimlik, sarmala(listeler.kesfet));

app.get('/api/filmler/:filmId/puan', istegeBagliKimlik, sarmala(puanlar.puanGetir));
app.put('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanVer));
app.delete('/api/filmler/:filmId/puan', zorunluKimlik, sarmala(puanlar.puanSil));
app.get('/api/filmler/:filmId/yorumlar', istegeBagliKimlik, sarmala(puanlar.yorumlariGetir));
app.put('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumYaz));
app.delete('/api/filmler/:filmId/yorum', zorunluKimlik, sarmala(puanlar.yorumSil));
app.get('/api/puanladiklarim', zorunluKimlik, sarmala(puanlar.puanladiklarim));
app.get('/api/yorumlarim', zorunluKimlik, sarmala(puanlar.yorumlarim));

app.get('/api/izlediklerim', zorunluKimlik, sarmala(izlenenler.izlediklerim));
app.get('/api/izlendi/:filmId', istegeBagliKimlik, sarmala(izlenenler.izlendiDurum));
app.post('/api/izlendi/:filmId', zorunluKimlik, sarmala(izlenenler.izlendiDegistir));

// Quiz, AI Rehber, Geri Bildirim
app.get('/api/quiz/bugun', istegeBagliKimlik, sarmala(quiz.bugunSorular));
app.post('/api/quiz/cevapla', istegeBagliKimlik, sarmala(quiz.cevapla));
app.get('/api/quiz/liderlik', sarmala(quiz.liderlik));

app.get('/api/robot/durum', robot.durum);
app.post('/api/robot', istegeBagliKimlik, sarmala(robot.sor));
app.post('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.gonder));
app.get('/api/geri-bildirim', zorunluKimlik, sarmala(geriBildirim.listele));
app.patch('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.okunduIsaretle));
app.delete('/api/geri-bildirim/:id', zorunluKimlik, sarmala(geriBildirim.sil));
app.get('/api/geri-bildirim/ben-yonetici-miyim', istegeBagliKimlik, sarmala(geriBildirim.benYoneticiMiyim));

// Statik dosyalar
app.use(express.static(KOK, { index: 'index.html' }));

// Hata yakalayici
app.use(function (err, req, res, next) {
  console.error('[worldlaby hata]', err && err.message);
  res.status(500).json({ hata: 'sunucu_hatasi' });
});

async function hazirla() {
  dunya.yukle();
  await veritabani.baslat();
  try {
    const cy = await veritabani.sorgu('SELECT * FROM canli_yerler ORDER BY olusturma DESC LIMIT 5000');
    dunya.canliYerleriYukle(cy.rows || []);
  } catch (_) {}
}

async function baslat() {
  await hazirla();
  app.listen(PORT, function () {
    console.log(`WorldLaby sunucusu hazir: http://localhost:${PORT}`);

  });
}

if (require.main === module) {
  baslat().catch(function (e) {
    console.error('WorldLaby baslatilamadi:', e);
    process.exit(1);
  });
}

module.exports = { app, baslat, hazirla };

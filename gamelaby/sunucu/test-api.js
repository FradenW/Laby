// sunucu/test-api.js — API uctan uca test
//
// CALISTIRMA:  node sunucu/test-api.js
//
// SUNUCUYU KENDISI BASLATIR (degisiklik): onceden "baska bir terminalde
// npm run basla" gerekiyordu. Unutulunca test "BEKLENMEYEN HATA: Sunucu
// ayakta mi?" diye dusuyordu — kullaniciya hicbir sey soylemeden. Artik
// test kendi sunucusunu baslatir, isi bitince kapatir. Test icin AYRI
// PORT kullanilir, boylece zaten acik olan gelistirme sunucusuna
// dokunulmaz (ve onun veritabani oturumunu bozmaz).
//
// ZATEN ACIK SUNUCUYA KARSI TEST: TEST_ADRES verilirse o kullanilir.
//   TEST_ADRES=http://localhost:3000 node sunucu/test-api.js
//
// NE TEST EDER: kayit, giris, liste olusturma, film ekleme/cikarma,
// siralama, gizlilik ve YETKI kontrolu (bir kullanicinin digerinin
// listesine erisememesi).

const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

// Kendi sunucumuz icin port. 3000 DEGIL: gelistirme sunucusu genelde
// orada calisir ve iki sunucu ayni veritabanini paylasirsa sayaclar
// karisir (hiz siniri testleri yanlis sonuc verir).
const KENDI_PORT = Number(process.env.TEST_PORT || 3210);

// TEST_ADRES verilmediyse test kendi sunucusunu baslatir.
const KENDI_SUNUCUSU = !process.env.TEST_ADRES;
const ADRES = process.env.TEST_ADRES || ('http://localhost:' + KENDI_PORT);

let sunucu = null;

function bekle(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

// Sunucuyu baslat ve hazir olana kadar bekle (en fazla ~20 sn).
async function sunucuyuBaslat() {
  const cikti = [];
  sunucu = spawn(process.execPath, [path.join(__dirname, 'sunucu.js')], {
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, {
      PORT: String(KENDI_PORT),
      NODE_ENV: 'test',
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Sunucu loglarini sakla: baslamazsa sebebi gosterebilelim
  sunucu.stdout.on('data', function (d) { cikti.push(d.toString()); });
  sunucu.stderr.on('data', function (d) { cikti.push(d.toString()); });

  for (let i = 0; i < 40; i++) {
    await bekle(500);
    try {
      const r = await fetch(ADRES + '/api/saglik');
      if (r.ok) return { tamam: true };
    } catch (e) { /* henuz hazir degil */ }
  }
  return { tamam: false, cikti: cikti.join('').slice(0, 1200) };
}

function sunucuyuKapat() {
  if (sunucu && !sunucu.killed) sunucu.kill();
}

let gecti = 0, kaldi = 0;
const basarisizlar = [];

function bildir(ad, basarili, ayrinti) {
  if (basarili) { gecti++; console.log('  OK   ' + ad); }
  else { kaldi++; basarisizlar.push(ad + ' — ' + (ayrinti || '')); console.log('  HATA ' + ad + (ayrinti ? '  (' + ayrinti + ')' : '')); }
}

// HIZ SINIRI IZOLASYONU
//
// Sunucu, basarisiz giris/kayit denemelerini IP basina sayar (15 dk / 20
// deneme, bkz. uclar/kimlik.js). Testler arka arkaya kosunca bu sinir asilir
// ve DOGRU davranis olan 401 yerine 429 doner — testler yanlislikla duser.
//
// COZUM: her istek kendine ait bir X-Forwarded-For tasir. Sunucu proxy
// arkasinda gercek IP'yi bu basliktan okur (ipAl()), boylece testlerin
// sayaclari birikmez. URUN KODU DEGISMEZ — koruma aynen calismaya devam eder,
// yalnizca test kendi kimligini izole eder.
//
// NEDEN "test modunda sinirlamayi kapat" DEGIL: o zaman hiz sinirinin
// kendisi hic sinanmamis olur ve yayinda ilk kez calisir. Bu yolla koruma
// yerinde kalir; istersek ayrica sinanabilir.
let istekSayaci = 0;
function testIp() {
  // Her istege farkli bir IP: 10.90.x.y
  istekSayaci++;
  return '10.90.' + ((istekSayaci >> 8) & 255) + '.' + (istekSayaci & 255);
}

function istek(yol, secenekler) {
  secenekler = secenekler || {};
  return new Promise(function (cozumle, reddet) {
    const url = new URL(ADRES + yol);
    const govde = secenekler.govde ? JSON.stringify(secenekler.govde) : null;
    const basliklar = Object.assign({}, secenekler.basliklar || {});
    if (govde) {
      basliklar['Content-Type'] = 'application/json';
      basliklar['Content-Length'] = Buffer.byteLength(govde);
    }
    // Kimlik uclari icin IP izolasyonu (bkz. yukaridaki aciklama).
    // Diger uclarda zararsiz: ipAl yalnizca kayit/giris'te cagriliyor.
    if (!basliklar['X-Forwarded-For']) basliklar['X-Forwarded-For'] = testIp();
    const istekNesnesi = http.request({
      hostname: url.hostname, port: url.port, path: url.pathname + url.search,
      method: secenekler.yontem || 'GET', headers: basliklar,
    }, function (yanit) {
      let veri = '';
      yanit.on('data', function (p) { veri += p; });
      yanit.on('end', function () {
        let govdeJson = null;
        try { govdeJson = veri ? JSON.parse(veri) : null; } catch (_) {}
        cozumle({ kod: yanit.statusCode, govde: govdeJson, ham: veri });
      });
    });
    istekNesnesi.on('error', reddet);
    if (govde) istekNesnesi.write(govde);
    istekNesnesi.end();
  });
}

function jetonla(t) {
  return t ? { Authorization: 'Bearer ' + t } : {};
}

// Rastgele kullanici adi (testler tekrar calistirilabilir olsun)
function rastgele(onek) {
  return onek + Math.random().toString(36).slice(2, 8);
}

(async function () {
  console.log('=== CINEMAZE API TESTLERI ===');

  // Sunucuyu gerekirse kendimiz baslatalim
  if (KENDI_SUNUCUSU) {
    console.log('sunucu baslatiliyor (port ' + KENDI_PORT + ')...');
    const sonuc = await sunucuyuBaslat();
    if (!sonuc.tamam) {
      console.error('\nSUNUCU BASLATILAMADI.');
      if (sonuc.cikti) {
        console.error('\nSunucu ciktisi:');
        console.error(sonuc.cikti);
      }
      console.error('\nOlasi sebepler:');
      console.error('  - ' + KENDI_PORT + ' portu kullanimda (TEST_PORT=3211 ile deneyin)');
      console.error('  - Veritabani baglantisi kurulamadi (.env icindeki DATABASE_URL)');
      sunucuyuKapat();
      process.exit(1);
    }
  }

  console.log('adres: ' + ADRES + (KENDI_SUNUCUSU ? '  (test kendi sunucusu)' : '  (verilen adres)'));
  console.log('');

  // ── 0) Sunucu ayakta mi? ───────────────────────────────────────────────
  console.log('[0] Sunucu sagligi');
  const saglik = await istek('/api/saglik');
  bildir('GET /api/saglik 200 donuyor', saglik.kod === 200, 'HTTP ' + saglik.kod);

  // ── 1) Kayit ───────────────────────────────────────────────────────────
  console.log('\n[1] Kayit');
  const ad1 = rastgele('ayse_');
  const ad2 = rastgele('burak_');
  const sif = 'testSifresi123';

  const k1 = await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: ad1, sifre: sif } });
  bildir('kayit 201 donuyor', k1.kod === 201, 'HTTP ' + k1.kod);
  bildir('jeton donuyor', !!(k1.govde && k1.govde.jeton));
  const j1 = k1.govde && k1.govde.jeton;

  const k2 = await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: ad2, sifre: sif } });
  const j2 = k2.govde && k2.govde.jeton;
  bildir('ikinci kullanici olustu', k2.kod === 201, 'HTTP ' + k2.kod);

  const ayni = await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: ad1, sifre: sif } });
  bildir('ayni adla ikinci kayit 409', ayni.kod === 409, 'HTTP ' + ayni.kod);

  // TUZAK — bu test eskiden `ad1.toUpperCase()` kullaniyordu ve GUVENILMEZDI:
  // ad1 rastgele uretiliyor. Ad "i" ICERIYORSA JS'in toUpperCase'i (yerel
  // ayardan BAGIMSIZ) onu "I" yapar; sunucu ise tr kucultmesi uyguladigi
  // icin "I" -> "ı" (NOKTASIZ) olur. Sonuc: "ayse_i3k9x" ile "AYSE_I3K9X"
  // FARKLI adlardir ve kayit 201 doner -> test duser. Ad "i" icermiyorsa
  // toUpperCase hicbir sey degistirmez, ayni ad tekrar denenir ve 409 gelir
  // -> test gecer ama "buyuk harf" kuralini hic sinamamis olur.
  // Yani test hem guvenilmezdi hem de gectiginde yanlis seyi kanitliyordu.
  //
  // COZUM: sinama, "i/I" belirsizligi ICERMEYEN bir adla yapilir; boylece
  // yalnizca katlama (case folding) kurali olculur.
  //
  // ONEMLI: adlar rastgele uretilir. Sabit ad kullanilinca test idempotent
  // olmuyordu — pg-mem ayni oturumda yasadigi icin ikinci calistirmada ad
  // zaten kayitli oluyor ve 409 donuyordu (bu tam olarak yasandi).
  const katAd = rastgele('ayse_katlama_');   // "i" YOK: a,y,s,e,k,t,l,m
  await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: katAd, sifre: sif } });
  const katSonuc = await istek('/api/kayit', {
    yontem: 'POST', govde: { kullanici_adi: katAd.toUpperCase(), sifre: sif },
  });
  bildir('buyuk harf ayni ad sayiliyor (409)', katSonuc.kod === 409, 'HTTP ' + katSonuc.kod);

  // BILINEN DAVRANIS (hata degil, belgelenmis sinir): Turkce "I/ı" kurali
  // geregi "istanbul" ile "ISTANBUL" FARKLI sayilir. Sunucu tr kucultmesi
  // kullanir; "I" -> "ı" oldugu icin iki ad eslesmez ve yeni kayit acilir.
  // Bu, Turkce icin DOGRU davranistir (dilbilgisel olarak farkli harfler).
  //
  // NOT: bu davranis Node'un TAM ICU verisiyle calismasina baglidir. Kucuk
  // ICU ile derlenmis bir Node'da toLocaleLowerCase('tr') kok yerel ayara
  // duser ve "I" -> "i" olur; o durumda 409 beklenir. Test her iki durumu
  // da kabul eder ama HANGISININ gectigini yazar — boylece sessizce
  // yanlis seyi onaylamaz.
  const trAd = rastgele('ayse_istanbul_');
  const trBuyuk = trAd.toUpperCase().replace(/i/g, 'I');   // i -> I (noktasiz)
  await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: trAd, sifre: sif } });
  const trSonuc = await istek('/api/kayit', {
    yontem: 'POST', govde: { kullanici_adi: trBuyuk, sifre: sif },
  });
  const trAyirt = trSonuc.kod === 201 ? 'tr kurali etkin (I->ı, ayri ad)'
                                      : 'tr kurali ETKIN DEGIL (I->i, ayni ad)';
  bildir('"I"/"i" davranisi tutarli', trSonuc.kod === 201 || trSonuc.kod === 409,
    'HTTP ' + trSonuc.kod + ' — ' + trAyirt);

  const kisaSifre = await istek('/api/kayit', { yontem: 'POST', govde: { kullanici_adi: rastgele('x_'), sifre: 'kisa' } });
  bildir('kisa sifre 400', kisaSifre.kod === 400, 'HTTP ' + kisaSifre.kod);

  // ── 2) Giris ve jeton ─────────────────────────────────────────────────
  console.log('\n[2] Giris ve jeton');
  const g = await istek('/api/giris', { yontem: 'POST', govde: { kullanici_adi: ad1, sifre: sif } });
  bildir('dogru sifre ile giris', g.kod === 200 && !!(g.govde && g.govde.jeton), 'HTTP ' + g.kod);

  const gy = await istek('/api/giris', { yontem: 'POST', govde: { kullanici_adi: ad1, sifre: 'yanlisSifre1' } });
  bildir('yanlis sifre 401', gy.kod === 401, 'HTTP ' + gy.kod);

  const yok = await istek('/api/giris', { yontem: 'POST', govde: { kullanici_adi: 'olmayan_kullanici_xyz', sifre: sif } });
  bildir('olmayan kullanici 401', yok.kod === 401, 'HTTP ' + yok.kod);
  bildir('hata mesaji ayni (kullanici sizmasin)',
    yok.govde && gy.govde && yok.govde.hata === gy.govde.hata);

  const benKim = await istek('/api/ben', { basliklar: jetonla(j1) });
  bildir('jetonla /api/ben', benKim.kod === 200 && benKim.govde.kullanici.kadi.toLowerCase() === ad1.toLowerCase(), 'HTTP ' + benKim.kod);

  const bensiz = await istek('/api/ben');
  bildir('jetonsuz /api/ben 401', bensiz.kod === 401, 'HTTP ' + bensiz.kod);

  const bozuk = await istek('/api/ben', { basliklar: jetonla('bozuk.jeton.imza') });
  bildir('bozuk jeton 401', bozuk.kod === 401, 'HTTP ' + bozuk.kod);

  // ── 3) Liste olusturma ────────────────────────────────────────────────
  console.log('\n[3] Liste olusturma');
  const acik = await istek('/api/listeler', {
    yontem: 'POST', basliklar: jetonla(j1),
    govde: { ad: 'Watchlist', aciklama: 'Izleyeceklerim', gizli: false },
  });
  bildir('acik liste olustu', acik.kod === 201, 'HTTP ' + acik.kod);
  bildir('liste adi dogru dondu', acik.govde && acik.govde.liste && acik.govde.liste.ad === 'Watchlist');
  const L1 = acik.govde && acik.govde.liste && acik.govde.liste.id;

  const gizliL = await istek('/api/listeler', {
    yontem: 'POST', basliklar: jetonla(j1),
    govde: { ad: 'Ozel Notlar', gizli: true },
  });
  const L2 = gizliL.govde && gizliL.govde.liste && gizliL.govde.liste.id;
  bildir('gizli liste olustu', gizliL.kod === 201, 'HTTP ' + gizliL.kod);

  const adsiz = await istek('/api/listeler', { yontem: 'POST', basliklar: jetonla(j1), govde: { ad: '   ' } });
  bildir('bos ad 400', adsiz.kod === 400, 'HTTP ' + adsiz.kod);

  const jetonsuzListe = await istek('/api/listeler', { yontem: 'POST', govde: { ad: 'X' } });
  bildir('jetonsuz liste olusturma 401', jetonsuzListe.kod === 401, 'HTTP ' + jetonsuzListe.kod);

  // ── 4) Listelerim ─────────────────────────────────────────────────────
  console.log('\n[4] Listelerim');
  const lm = await istek('/api/listelerim', { basliklar: jetonla(j1) });
  bildir('listelerim 200', lm.kod === 200, 'HTTP ' + lm.kod);
  const benimListeler = (lm.govde && lm.govde.listeler) || [];
  bildir('iki liste gorunuyor', benimListeler.length >= 2, 'bulunan: ' + benimListeler.length);
  const wl = benimListeler.find(function (x) { return x.id === L1; });
  bildir('liste adi NULL degil', !!(wl && wl.ad === 'Watchlist'), wl ? ('ad=' + wl.ad) : 'bulunamadi');
  bildir('aciklama tasiniyor', !!(wl && wl.aciklama === 'Izleyeceklerim'));
  bildir('gizli liste de gorunuyor (sahibine)', benimListeler.some(function (x) { return x.id === L2; }));

  const lm2 = await istek('/api/listelerim', { basliklar: jetonla(j2) });
  bildir('baska kullanicinin listelerim\'i bos', lm2.govde && lm2.govde.listeler.length === 0,
    'bulunan: ' + (lm2.govde ? lm2.govde.listeler.length : '?'));

  // ── 5) Film ekleme ────────────────────────────────────────────────────
  console.log('\n[5] Film ekleme');
  const filmler = ['the-lighthouse', 'persona', 'black-swan', 'parasite'];
  for (const f of filmler) {
    const r = await istek('/api/listeler/' + L1 + '/filmler', {
      yontem: 'POST', basliklar: jetonla(j1), govde: { film_id: f },
    });
    bildir(f + ' eklendi', r.kod === 201, 'HTTP ' + r.kod);
  }

  const tekrar = await istek('/api/listeler/' + L1 + '/filmler', {
    yontem: 'POST', basliklar: jetonla(j1), govde: { film_id: 'persona' },
  });
  bildir('ayni film tekrar 409', tekrar.kod === 409, 'HTTP ' + tekrar.kod);

  const sahte = await istek('/api/listeler/' + L1 + '/filmler', {
    yontem: 'POST', basliklar: jetonla(j1), govde: { film_id: 'sahte-film-yok' },
  });
  bildir('olmayan film 400', sahte.kod === 400, 'HTTP ' + sahte.kod);

  // ── 6) Liste goruntuleme ve sira ──────────────────────────────────────
  console.log('\n[6] Liste goruntuleme');
  const lg = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  bildir('liste getir 200', lg.kod === 200, 'HTTP ' + lg.kod);
  bildir('4 film listelendi', lg.govde && lg.govde.filmler.length === 4,
    'bulunan: ' + (lg.govde ? lg.govde.filmler.length : '?'));
  bildir('film detaylari birlesti (ad var)', !!(lg.govde && lg.govde.filmler[0] && lg.govde.filmler[0].ad));
  bildir('benim=true (sahibiyim)', lg.govde && lg.govde.liste.benim === true);
  bildir('sira artan', lg.govde && lg.govde.filmler.every(function (f, i, a) {
    return i === 0 || a[i - 1].sira < f.sira;
  }));

  // Sirayi ters cevir
  const yeniSira = ['parasite', 'black-swan', 'persona', 'the-lighthouse'];
  const sr = await istek('/api/listeler/' + L1 + '/sira', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { film_idler: yeniSira },
  });
  bildir('siralama kaydedildi', sr.kod === 200, 'HTTP ' + sr.kod);

  const lg2 = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  const gelenSira = lg2.govde.filmler.map(function (f) { return f.id; });
  bildir('siralama kalici', JSON.stringify(gelenSira) === JSON.stringify(yeniSira),
    'gelen: ' + gelenSira.join(','));

  const eksikSira = await istek('/api/listeler/' + L1 + '/sira', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { film_idler: ['parasite'] },
  });
  bildir('eksik siralama listesi 400', eksikSira.kod === 400, 'HTTP ' + eksikSira.kod);

  // ── 7) Film cikarma ───────────────────────────────────────────────────
  console.log('\n[7] Film cikarma');
  const ck = await istek('/api/listeler/' + L1 + '/filmler/the-lighthouse', {
    yontem: 'DELETE', basliklar: jetonla(j1),
  });
  bildir('film cikarildi', ck.kod === 200, 'HTTP ' + ck.kod);

  const lg3 = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  bildir('3 film kaldi', lg3.govde.filmler.length === 3, 'bulunan: ' + lg3.govde.filmler.length);
  bildir('siralar siklasti (1,2,3)', lg3.govde.filmler.every(function (f, i) { return f.sira === i + 1; }),
    'siralar: ' + lg3.govde.filmler.map(function (f) { return f.sira; }).join(','));

  const ck2 = await istek('/api/listeler/' + L1 + '/filmler/the-lighthouse', {
    yontem: 'DELETE', basliklar: jetonla(j1),
  });
  bildir('listede olmayan filmi cikarma 404', ck2.kod === 404, 'HTTP ' + ck2.kod);

  // ── 8) Yetki: baskasinin listesi ──────────────────────────────────────
  console.log('\n[8] Yetki kontrolu (EN ONEMLI)');
  const baskasiAcik = await istek('/api/listeler/' + L1, { basliklar: jetonla(j2) });
  bildir('baskasi acik listeyi GOREBILIR', baskasiAcik.kod === 200, 'HTTP ' + baskasiAcik.kod);
  bildir('baskasi icin benim=false', baskasiAcik.govde && baskasiAcik.govde.liste.benim === false);

  const baskasiGizli = await istek('/api/listeler/' + L2, { basliklar: jetonla(j2) });
  bildir('baskasi GIZLI listeyi goremez (404)', baskasiGizli.kod === 404, 'HTTP ' + baskasiGizli.kod);

  const anonGizli = await istek('/api/listeler/' + L2);
  bildir('jetonsuz gizli liste 404', anonGizli.kod === 404, 'HTTP ' + anonGizli.kod);

  const anonAcik = await istek('/api/listeler/' + L1);
  bildir('jetonsuz acik liste gorunur', anonAcik.kod === 200, 'HTTP ' + anonAcik.kod);

  const baskasiEkler = await istek('/api/listeler/' + L1 + '/filmler', {
    yontem: 'POST', basliklar: jetonla(j2), govde: { film_id: 'parasite' },
  });
  bildir('baskasi listeye film EKLEYEMEZ (403)', baskasiEkler.kod === 403, 'HTTP ' + baskasiEkler.kod);

  const baskasiSiler = await istek('/api/listeler/' + L1, { yontem: 'DELETE', basliklar: jetonla(j2) });
  bildir('baskasi listeyi SILEMEZ (403)', baskasiSiler.kod === 403, 'HTTP ' + baskasiSiler.kod);

  const baskasiGunceller = await istek('/api/listeler/' + L1, {
    yontem: 'PATCH', basliklar: jetonla(j2), govde: { ad: 'Ele gecirildi' },
  });
  bildir('baskasi listeyi DEGISTIREMEZ (403)', baskasiGunceller.kod === 403, 'HTTP ' + baskasiGunceller.kod);

  const listeHala = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  bildir('liste adi degismedi', listeHala.govde.liste.ad === 'Watchlist', 'ad=' + listeHala.govde.liste.ad);

  // ── 9) Guncelleme ─────────────────────────────────────────────────────
  console.log('\n[9] Liste guncelleme');
  const gn = await istek('/api/listeler/' + L1, {
    yontem: 'PATCH', basliklar: jetonla(j1),
    govde: { ad: 'Izleyeceklerim', aciklama: 'Yeni aciklama', gizli: true },
  });
  bildir('guncelleme 200', gn.kod === 200, 'HTTP ' + gn.kod);
  bildir('ad degisti', gn.govde.liste.ad === 'Izleyeceklerim');
  bildir('gizlilik degisti', gn.govde.liste.gizli === true);

  const anonSimdi = await istek('/api/listeler/' + L1);
  bildir('artik gizli, jetonsuz 404', anonSimdi.kod === 404, 'HTTP ' + anonSimdi.kod);

  const kotuAlan = await istek('/api/listeler/' + L1, {
    yontem: 'PATCH', basliklar: jetonla(j1), govde: { kullanici_id: 999, ad: 'Test' },
  });
  const sahiplikKontrol = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  bildir('kullanici_id degistirilemedi (kitle atama korumasi)', sahiplikKontrol.kod === 200);

  // ── 10) Kesfet ────────────────────────────────────────────────────────
  console.log('\n[10] Kesfet');
  const acikYap = await istek('/api/listeler/' + L1, {
    yontem: 'PATCH', basliklar: jetonla(j1), govde: { gizli: false },
  });
  const ks = await istek('/api/kesfet');
  bildir('kesfet 200', ks.kod === 200, 'HTTP ' + ks.kod);
  const kesfetteVar = (ks.govde.listeler || []).some(function (x) { return x.id === L1; });
  bildir('acik liste kesfette gorunuyor', kesfetteVar);
  bildir('kapak afisi cozuldu', (ks.govde.listeler || []).some(function (x) { return !!x.kapak_afis; }));
  bildir('gizli liste kesfette YOK', !(ks.govde.listeler || []).some(function (x) { return x.id === L2; }));

  // ── 11) Film listesi ──────────────────────────────────────────────────
  console.log('\n[11] Film verisi');
  const fl = await istek('/api/filmler');
  bildir('/api/filmler 200', fl.kod === 200, 'HTTP ' + fl.kod);
  // ⚠️ SABIT SAYI KULLANILMAZ (25 Ekim 2026). Önceki test `toplam === 206`
  // idi; kütüphane büyüdükçe (artık 10.194 film) test HER ZAMAN düştü.
  // Burada sınanan şey "uç çalışıyor ve tüm veriyi döndürüyor" — sayının
  // kendisi değil. Beklenen sayı veriler.js'ten okunur, elle güncellenmez.
  const flBeklenen = new Function(
    require('fs').readFileSync(require('path').join(__dirname, '..', 'veriler.js'), 'utf8') +
    '\nreturn FILM_KUTUPHANESI.length;')();
  bildir('film listesi dolu ve sayi tutuyor',
    !!fl.govde && fl.govde.toplam === flBeklenen && fl.govde.filmler.length === flBeklenen,
    'toplam: ' + (fl.govde ? fl.govde.toplam : '?') + ', beklenen: ' + flBeklenen);

  // ── 12) Silme ─────────────────────────────────────────────────────────
  console.log('\n[12] Liste silme');
  const sil = await istek('/api/listeler/' + L1, { yontem: 'DELETE', basliklar: jetonla(j1) });
  bildir('liste silindi', sil.kod === 200, 'HTTP ' + sil.kod);
  const silSonra = await istek('/api/listeler/' + L1, { basliklar: jetonla(j1) });
  bildir('silinen liste 404', silSonra.kod === 404, 'HTTP ' + silSonra.kod);

  // ── 13) Puanlama ("dehliz derinligi") ─────────────────────────────────
  console.log('\n[13] Puanlama');
  // DIKKAT — testler MUTLAK degil FARK (delta) tabanli yazilir.
  //
  // NEDEN: pg-mem veritabani SUNUCU KAPANANA KADAR yasar. Testi ikinci kez
  // calistirdiginizda onceki turun puan ve yorumlari hala oradadir; "adet 1
  // olmali" gibi mutlak beklentiler 2, 4 gorup duser. Ilk turda tam olarak
  // bu yasandi (13 test kirmizi). Bu yuzden her test once MEVCUT durumu
  // olcer, sonra "1 artti mi" diye bakar. Test kac kez calisirsa calissin
  // gecerli kalir.
  //
  // AYRICA: kendine ait bir film secilir. Boylece baska testlerin (ya da
  // ileride elle yapilan denemelerin) puani bu testi kirletmez.
  const FILM = 'persona';   // testlere ozel; "the-lighthouse" [5]'te listeye ekleniyor

  // Baslangic durumu — bundan sonraki beklentiler buna gore olculur
  const baslangic = await istek('/api/filmler/' + FILM + '/puan');
  const basAdet = baslangic.govde.adet;
  const basBenim = baslangic.govde.benim;

  const puanBos = baslangic;
  bildir('puan durumu 200', puanBos.kod === 200, 'HTTP ' + puanBos.kod);
  bildir('dagilim 10 anahtarli', Object.keys(puanBos.govde.dagilim || {}).length === 10);
  bildir('girissiz "benim" null', puanBos.govde.benim === null);
  bildir('baslangic tutarli (adet >= 0)', Number.isFinite(basAdet) && basAdet >= 0,
    'adet: ' + basAdet);

  // Test oncesi kendi puanimizi temizle: onceki turdan kalmis olabilir.
  // (j1 yeni uretiliyor ama pg-mem ayni oturumda kalirsa jeton gecersiz olur;
  //  yine de silme denemesi zararsizdir.)
  if (basBenim !== null) {
    await istek('/api/filmler/' + FILM + '/puan', { yontem: 'DELETE', basliklar: jetonla(j1) });
  }

  const puanJetsiz = await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', govde: { puan: 7 },
  });
  bildir('jetonsuz puan 401', puanJetsiz.kod === 401, 'HTTP ' + puanJetsiz.kod);

  const gecersiz = await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { puan: 11 },
  });
  bildir('puan 11 reddedildi', gecersiz.kod === 400, 'HTTP ' + gecersiz.kod);

  const sifir = await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { puan: 0 },
  });
  bildir('puan 0 reddedildi', sifir.kod === 400, 'HTTP ' + sifir.kod);

  // DIKKAT — bu test TEK BASINA yetmez: rota hic tanimli olmasa da 404 doner
  // ve test yanlislikla GECER. Ilk turda tam olarak bu oldu (sunucu eski kodla
  // ayaktaydi, butun puan testleri 404 aldi ama bu satir "OK" gorundu).
  // Bu yuzden YANIT GOVDESI de kontrol edilir: rotanin var oldugunu kanitlar.
  const olmayanFilm = await istek('/api/filmler/boyle-bir-film-yok/puan', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { puan: 5 },
  });
  bildir('olmayan film 404', olmayanFilm.kod === 404, 'HTTP ' + olmayanFilm.kod);
  bildir('olmayan film: govde "film_yok" (rota VAR)',
    olmayanFilm.govde && olmayanFilm.govde.hata === 'film_yok',
    'govde: ' + JSON.stringify(olmayanFilm.govde));

  const p1 = await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { puan: 8 },
  });
  bildir('puan verildi', p1.kod === 200 && p1.govde.puan === 8, 'HTTP ' + p1.kod);

  const pSonra = await istek('/api/filmler/' + FILM + '/puan', { basliklar: jetonla(j1) });
  bildir('adet 1 ARTTI', pSonra.govde.adet === basAdet + 1,
    'once ' + basAdet + ' -> simdi ' + pSonra.govde.adet);
  bildir('benim 8', pSonra.govde.benim === 8, 'benim: ' + pSonra.govde.benim);
  bildir('dagilim[8] arttı', pSonra.govde.dagilim['8'] >= 1,
    'dagilim[8]: ' + pSonra.govde.dagilim['8']);

  // Ayni kullanici tekrar puan verirse GUNCELLENMELI, yeni kayit olmamali
  const pGuncelAdet = pSonra.govde.adet;
  await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { puan: 3 },
  });
  const pGuncel = await istek('/api/filmler/' + FILM + '/puan', { basliklar: jetonla(j1) });
  bildir('tekrar puan GUNCELLEDI (adet ayni kaldi)', pGuncel.govde.adet === pGuncelAdet,
    'adet: ' + pGuncel.govde.adet);
  bildir('yeni deger 3', pGuncel.govde.benim === 3);
  bildir('eskisi dagilimdan dustu (8 azaldi)',
    pGuncel.govde.dagilim['8'] === pSonra.govde.dagilim['8'] - 1,
    '8: ' + pSonra.govde.dagilim['8'] + ' -> ' + pGuncel.govde.dagilim['8']);

  // Ikinci kullanici ortalamayi degistirmeli
  await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'PUT', basliklar: jetonla(j2), govde: { puan: 9 },
  });
  const pOrt = await istek('/api/filmler/' + FILM + '/puan', { basliklar: jetonla(j1) });
  bildir('iki kisi eklendi (adet +1 daha)', pOrt.govde.adet === pGuncelAdet + 1,
    'adet: ' + pOrt.govde.adet);
  bildir('j1 icin benim 3 (degismedi)', pOrt.govde.benim === 3, 'j1 benim: ' + pOrt.govde.benim);
  // Ortalama artik iki kayit iceriyor: j1 -> 3, j2 -> 9. Diger eski kayitlar
  // varsa ortalama farkli cikar; bu yuzden ortalama ARALIK kontrolu yapilir.
  bildir('ortalama tutarli (3..9 arasi)', pOrt.govde.ortalama >= 3 && pOrt.govde.ortalama <= 9,
    'ort: ' + pOrt.govde.ortalama);

  const pGeriAl = await istek('/api/filmler/' + FILM + '/puan', {
    yontem: 'DELETE', basliklar: jetonla(j2),
  });
  bildir('puan geri alindi', pGeriAl.kod === 200, 'HTTP ' + pGeriAl.kod);
  const pSon = await istek('/api/filmler/' + FILM + '/puan', { basliklar: jetonla(j1) });
  bildir('geri alinca adet 1 AZALDI', pSon.govde.adet === pGuncelAdet,
    'adet: ' + pSon.govde.adet);
  bildir('dagilim[9] sifirlandi', pSon.govde.dagilim['9'] === 0,
    'dagilim[9]: ' + pSon.govde.dagilim['9']);

  // ── 14) Yorumlar ──────────────────────────────────────────────────────
  // Ayni sekilde FARK tabanli: once mevcut yorum sayisi olculur.
  const yBaslangic = await istek('/api/filmler/' + FILM + '/yorumlar');
  const yBasAdet = (yBaslangic.govde.yorumlar || []).length;
  console.log('\n[14] Yorumlar  (baslangic: ' + yBasAdet + ' mevcut yorum)');

  const yBos = yBaslangic;
  bildir('yorum listesi 200', yBos.kod === 200, 'HTTP ' + yBos.kod);
  bildir('yorumlar dizi', Array.isArray(yBos.govde.yorumlar));

  // Kendi yorumumuzu temizle (onceki turdan kalmis olabilir) ki asagidaki
  // "1 artti" olcumleri dogru olsun.
  await istek('/api/filmler/' + FILM + '/yorum', { yontem: 'DELETE', basliklar: jetonla(j1) });
  await istek('/api/filmler/' + FILM + '/yorum', { yontem: 'DELETE', basliklar: jetonla(j2) });
  const yTemiz = await istek('/api/filmler/' + FILM + '/yorumlar');
  const yTemizAdet = yTemiz.govde.yorumlar.length;
  bildir('temizlik sonrasi sayi dustu ya da ayni', yTemizAdet <= yBasAdet,
    yBasAdet + ' -> ' + yTemizAdet);

  const yJetsiz = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', govde: { metin: 'deneme' },
  });
  bildir('jetonsuz yorum 401', yJetsiz.kod === 401, 'HTTP ' + yJetsiz.kod);

  const yBosMetin = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { metin: '   ' },
  });
  bildir('bos yorum reddedildi', yBosMetin.kod === 400, 'HTTP ' + yBosMetin.kod);

  const yUzun = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { metin: 'x'.repeat(2000) },
  });
  bildir('asiri uzun yorum reddedildi', yUzun.kod === 400, 'HTTP ' + yUzun.kod);

  const y1 = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { metin: 'Fenerin ışığı hiç sönmüyor.' },
  });
  bildir('yorum yazildi', y1.kod === 200, 'HTTP ' + y1.kod);

  const yListe = await istek('/api/filmler/' + FILM + '/yorumlar', { basliklar: jetonla(j1) });
  // .length erisimi once GOVDE varligini kontrol etmeli: yorum yazma 500
  // donerse yanit beklenen sekilde olmaz ve test "Cannot read properties of
  // undefined" ile COKER, kalan testler hic kosmaz (ilk turda yasandi).
  const yListeVar = Array.isArray(yListe.govde && yListe.govde.yorumlar);
  const yBirAdet = yTemizAdet + 1;
  bildir('yorum listede (baslangic + 1)', yListeVar && yListe.govde.yorumlar.length === yBirAdet,
    'beklenen: ' + yBirAdet + ', gelen: ' + (yListeVar ? yListe.govde.yorumlar.length : '?'));
  if (yListeVar && yListe.govde.yorumlar.length) {
    const benimki = yListe.govde.yorumlar.filter(function (y) { return y.benim; })[0];
    bildir('yorum sahibi isaretli', !!benimki);
    bildir('kadi donuyor', !!(benimki && benimki.kadi));
    bildir('benim alani dolu', yListe.govde.benim !== null);
  }

  // Baska kullanici ayni filme yorum yazabilmeli
  await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j2), govde: { metin: 'Deniz hiç bu kadar uzak gelmemişti.' },
  });
  const yIki = await istek('/api/filmler/' + FILM + '/yorumlar', { basliklar: jetonla(j1) });
  const yIkiAdet = yTemizAdet + 2;
  bildir('iki yorum eklendi (baslangic + 2)', yIki.govde.yorumlar.length === yIkiAdet,
    'beklenen: ' + yIkiAdet + ', gelen: ' + yIki.govde.yorumlar.length);
  bildir('j1 kendi yorumunu isaretli goruyor',
    yIki.govde.yorumlar.filter(function (y) { return y.benim; }).length === 1);

  // Ayni kullanici tekrar yazarsa GUNCELLENMELI (yeni kayit olmamali)
  await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { metin: 'Duzenlenmis not.' },
  });
  const yGuncel = await istek('/api/filmler/' + FILM + '/yorumlar', { basliklar: jetonla(j1) });
  bildir('tekrar yorum GUNCELLEDI (sayi degismedi)', yGuncel.govde.yorumlar.length === yIkiAdet,
    'beklenen: ' + yIkiAdet + ', gelen: ' + yGuncel.govde.yorumlar.length);
  bildir('metin guncellendi',
    yGuncel.govde.yorumlar.some(function (y) { return y.metin === 'Duzenlenmis not.'; }));

  // Yumusak silme: silinen yorum listeden DUSER ama satir kalir
  const ySil = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'DELETE', basliklar: jetonla(j1),
  });
  bildir('yorum silindi', ySil.kod === 200, 'HTTP ' + ySil.kod);
  const ySon = await istek('/api/filmler/' + FILM + '/yorumlar', { basliklar: jetonla(j1) });
  bildir('silinen yorum listede YOK (sayi 1 dustu)', ySon.govde.yorumlar.length === yIkiAdet - 1,
    'beklenen: ' + (yIkiAdet - 1) + ', gelen: ' + ySon.govde.yorumlar.length);

  // Silme sonrasi ayni kullanici YENIDEN yazabilmeli (UNIQUE kisiti patlamamali)
  const yYeniden = await istek('/api/filmler/' + FILM + '/yorum', {
    yontem: 'PUT', basliklar: jetonla(j1), govde: { metin: 'Geri döndüm.' },
  });
  bildir('silme sonrasi yeniden yazilabildi', yYeniden.kod === 200, 'HTTP ' + yYeniden.kod);
  const yFinal = await istek('/api/filmler/' + FILM + '/yorumlar', { basliklar: jetonla(j1) });
  bildir('yorum sayisi geri geldi (baslangic + 2)', yFinal.govde.yorumlar.length === yIkiAdet,
    'beklenen: ' + yIkiAdet + ', gelen: ' + yFinal.govde.yorumlar.length);

  const yBaskaFilm = await istek('/api/filmler/boyle-bir-film-yok/yorumlar');
  bildir('olmayan film yorumlari 404', yBaskaFilm.kod === 404, 'HTTP ' + yBaskaFilm.kod);

  // ── 15) Hiz siniri (brute force korumasi) ─────────────────────────────
  //
  // NEDEN AYRI TEST: testlerin geri kalani her istege FARKLI bir
  // X-Forwarded-For verir (sayaclar birikip 429 uretmesin diye). Bu, hiz
  // sinirini gorunmez kilardi — koruma bozulsa bile hicbir test kirmizi
  // yanmazdi. Burada AYNI IP ile ust uste deneme yapilip sinirin gercekten
  // devreye girdigi kanitlanir.
  console.log('\n[15] Hiz siniri (ayni IP ile)');
  const SABIT_IP = '10.99.99.99';
  const SINIR = 20;   // uclar/kimlik.js -> EN_COK_DENEME

  let ilk429 = -1;
  for (let i = 1; i <= SINIR + 3; i++) {
    const r = await istek('/api/giris', {
      yontem: 'POST',
      govde: { kullanici_adi: 'olmayan_kullanici_hiz', sifre: 'yanlisSifre1' },
      basliklar: { 'X-Forwarded-For': SABIT_IP },
    });
    if (r.kod === 429 && ilk429 < 0) ilk429 = i;
  }
  bildir('hiz siniri devreye girdi (429)', ilk429 > 0, 'ilk 429: ' + (ilk429 > 0 ? ilk429 + '. istek' : 'hic gelmedi'));
  bildir('sinir beklenen yerde (' + (SINIR + 1) + '. istek civari)',
    ilk429 === SINIR + 1, 'ilk 429: ' + ilk429 + ', beklenen: ' + (SINIR + 1));

  // Sinir YALNIZCA o IP'yi etkilemeli — baska IP serbest kalmali
  const baskaIp = await istek('/api/giris', {
    yontem: 'POST',
    govde: { kullanici_adi: 'olmayan_kullanici_hiz', sifre: 'yanlisSifre1' },
    basliklar: { 'X-Forwarded-For': '10.99.99.100' },
  });
  bildir('baska IP etkilenmedi (429 degil)', baskaIp.kod !== 429, 'HTTP ' + baskaIp.kod);

  // ── 16) Yapay zeka rehberi ────────────────────────────────────────────
  //
  // ONEMLI — KOTA: bu bolum BILEREK gercek Gemini cagrisi YAPMAZ.
  // NEDEN: gunluk ucretsiz kota dardir (~200 istek) ve bu test dosyasi
  // gelistirme sirasinda sik sik kosar. Gercek cagri yapmak kotayi
  // tuketir ve testi kararsiz hale getirir (429 -> yanlis basarisizlik).
  //
  // Gercek uctan uca test ayri dosyada: _robot_uctan_uca.js
  // Orada bilerek az sayida soru sorulur ve onbellek kullanilir.
  //
  // BURADA SINANAN: uc ayakta mi, dogrulama calisiyor mu, kota durumu
  // dogru bildiriliyor mu. Bunlarin hepsi Gemini'siz dogrulanabilir.
  console.log('\n[16] Yapay zeka rehberi (API cagrisi YAPILMAZ)');

  const rDurum = await istek('/api/robot/durum');
  bildir('durum ucu yanit veriyor', rDurum.kod === 200, 'HTTP ' + rDurum.kod);
  bildir('durum.hazir boolean',
    rDurum.govde && typeof rDurum.govde.hazir === 'boolean',
    JSON.stringify(rDurum.govde));
  bildir('durum kota bilgisi donuyor',
    rDurum.govde && typeof rDurum.govde.kotaDoldu === 'boolean',
    'kotaDoldu=' + (rDurum.govde && rDurum.govde.kotaDoldu));

  // Bos soru her durumda reddedilmeli. Anahtar yoksa 503 once doner,
  // kota doluysa 429. Ucunu de kabul ediyoruz — once hangisi gelirse.
  // ONEMLI: bu istekler API'ye GITMEZ (dogrulama kota kontrolunden once).
  const rBos = await istek('/api/robot', { yontem: 'POST', govde: { soru: '' } });
  bildir('bos soru reddedildi (400/429/503)',
    rBos.kod === 400 || rBos.kod === 429 || rBos.kod === 503, 'HTTP ' + rBos.kod);

  // Soru uzunlugu siniri (SORU_EN_COK = 500)
  const rUzun = await istek('/api/robot', {
    yontem: 'POST', govde: { soru: 'a'.repeat(600) },
  });
  bildir('asiri uzun soru reddedildi (400/429/503)',
    rUzun.kod === 400 || rUzun.kod === 429 || rUzun.kod === 503, 'HTTP ' + rUzun.kod);

  // Anahtar YOKSA uc 503 dondurmeli — dugme gorunmez, site bozulmaz.
  // NOT: bu da API'ye gitmez (anahtar kontrolu en basta).
  if (!(rDurum.govde && rDurum.govde.hazir)) {
    const rKapali = await istek('/api/robot', {
      yontem: 'POST', govde: { soru: 'Persona filminin yonetmeni kim?' },
    });
    bildir('anahtar yokken uc 503 doner (temiz kapanma)',
      rKapali.kod === 503, 'HTTP ' + rKapali.kod);
  } else {
    console.log('  (anahtar tanimli — gercek cagri icin: node _robot_uctan_uca.js)');
  }

  // ── SONUC ─────────────────────────────────────────────────────────────
  console.log('\n' + '='.repeat(50));
  console.log('GECEN: ' + gecti + '   BASARISIZ: ' + kaldi);
  if (kaldi) {
    console.log('\nBasarisiz testler:');
    basarisizlar.forEach(function (b) { console.log('  - ' + b); });
    sunucuyuKapat();
    process.exit(1);
  } else {
    console.log('Tum testler gecti.');
  }
  sunucuyuKapat();
})().catch(function (e) {
  console.error('\nBEKLENMEYEN HATA:', e.message);
  if (e && e.message === 'fetch failed') {
    console.error('Sunucuya baglanilamadi: ' + ADRES);
    if (KENDI_SUNUCUSU) console.error('(test kendi sunucusunu baslatmisti)');
  }
  sunucuyuKapat();
  process.exit(1);
});

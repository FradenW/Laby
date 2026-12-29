'use strict';
// worldlaby/sunucu/ikonik-yerler-ekle.js
// Balkanlar (Matka Kanyonu, Belgrad Kalesi, Saraybosna Latin Koprusu vb.), Gotik Mimari Saheserleri
// ve Nefes Kesen Dogal Guzellikler icin 100% dogrulanmis 960px Wikimedia fotografli ikonik yerler ekler.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VERI_YOL = path.join(__dirname, 'dunya-veri.json.gz');
const UA = 'WorldLaby/1.3 (https://worldlaby.onrender.com; contact@laby.app)';

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function sade(s) { return slugify(s).replace(/-/g, ' '); }
function temizFoto(url) {
  if (!url) return '';
  if (/\.svg(\.png)?$/i.test(url)) return '';
  if (/Flag_of_|Coat_of_arms|Locator_map|Map_of_|location_map|Commons-logo|Wikipedia-logo|Wiki_letter/i.test(url)) return '';
  return url;
}

// [ad_tr, wiki_en, sehir_arama, ulkeKod, kategori, ozet_tr]
const IKONIK_YERLER = [
  // ── BALKANLAR (Üsküp, Belgrad, Saraybosna, Mostar, Ohri, Kotor, Dubrovnik, Bled, Sofya, Bükreş) ──
  ['Matka Kanyonu', 'Matka Canyon', 'uskup', 'MK', 'Doğal Güzellik · Balkanlar', 'Üsküp yakınlarında Treska Nehri boyunca uzanan, tekne turları ve Vrelo Mağarası ile ünlü muhteşem kanyon.'],
  ['Üsküp Kalesi (Kale)', 'Skopje Fortress', 'uskup', 'MK', 'Tarihi Kale · Balkanlar', 'Vardar Nehri\'ne bakan tepede 6. yüzyıldan kalma, Üsküp\'ün en etkileyici panoramik manzara noktası.'],
  ['Üsküp Eski Çarşısı', 'Old Bazaar, Skopje', 'uskup', 'MK', 'Tarihi Çarşı · Balkanlar', 'Osmanlı döneminden kalma hanları, hamamları ve taş sokaklarıyla Balkanlar\'ın en büyük tarihi çarşısı.'],
  ['Milenyum Haçı', 'Millennium Cross', 'uskup', 'MK', 'Simge Yapı · Balkanlar', 'Vodno Dağı\'nın zirvesinde yer alan ve teleferikle çıkılan 66 metrelik Üsküp simgesi.'],
  ['Mustafa Paşa Camii', 'Mustafa Pasha Mosque', 'uskup', 'MK', 'Osmanlı Mirası · Balkanlar', '1492 yılında inşa edilen, zarif kubbesi ve mermer işçiliğiyle Üsküp\'ün en önemli Osmanlı eseri.'],
  ['Rahibe Teresa Anıt Evi', 'Memorial House of Mother Teresa', 'uskup', 'MK', 'Müze · Balkanlar', 'Üsküp doğumlu Nobel Barış Ödüllü Rahibe Teresa\'ya adanmış modern anıt müze.'],
  ['Ohri Gölü', 'Lake Ohrid', 'ohrid', 'MK', 'Doğal Güzellik · UNESCO', 'Avrupa\'nın en eski ve en derin göllerinden biri; kristal berraklığında sularıyla UNESCO korumasında.'],
  ['Aziz Yuhanna Kaneo Kilisesi', 'Church of St. John at Kaneo', 'ohrid', 'MK', 'Tarihi Yapı · Balkanlar', 'Ohri Gölü üzerindeki kayalık burunda yer alan, Makedonya\'nın en çok fotoğraflanan ikonik kilisesi.'],

  ['Belgrad Kalesi (Kalemegdan)', 'Belgrade Fortress', 'belgrad', 'RS', 'Tarihi Kale · Balkanlar', 'Sava ve Tuna nehirlerinin birleştiği noktada yükselen, Belgrad\'ın kalbi niteliğindeki görkemli tarihi kale ve park.'],
  ['Aziz Sava Katedrali', 'Church of Saint Sava', 'belgrad', 'RS', 'Tarihi Yapı · Balkanlar', 'Dünyanın en büyük Ortodoks kiliselerinden biri; dev kubbesi ve altın mozaikleriyle Belgrad\'ın simgesi.'],
  ['Skadarlija Bohem Sokağı', 'Skadarlija', 'belgrad', 'RS', 'Tarihi Sokak · Balkanlar', 'Arnavut kaldırımlı, geleneksel restoranları ve canlı müziğiyle Belgrad\'ın 19. yüzyıldan kalma bohem mahallesi.'],
  ['Knez Mihailova Caddesi', 'Knez Mihailova Street', 'belgrad', 'RS', 'Tarihi Cadde · Balkanlar', 'Belgrad Kalesi\'ne uzanan, 19. yüzyıl mimarisiyle çevrili trafiğe kapalı ünlü yürüyüş caddesi.'],
  ['Nikola Tesla Müzesi', 'Nikola Tesla Museum', 'belgrad', 'RS', 'Müze · Balkanlar', 'Büyük mucit Nikola Tesla\'nın orijinal belgelerini, deney düzeneklerini ve kişisel eşyalarını barındıran müze.'],
  ['Gardoš Kulesi (Zemun)', 'Gardoš Tower', 'belgrad', 'RS', 'Tarihi Kule · Balkanlar', 'Tuna kıyısındaki tarihi Zemun bölgesine hakim tepede 1896\'da inşa edilen Milenyum Kulesi.'],
  ['Ada Ciganlija', 'Ada Ciganlija', 'belgrad', 'RS', 'Doğal Güzellik · Balkanlar', 'Sava Nehri üzerinde yer alan ve "Belgrad\'ın Denizi" olarak anılan yemyeşil ada ve plaj alanı.'],
  ['Avala Kulesi', 'Avala Tower', 'belgrad', 'RS', 'Simge Yapı · Balkanlar', 'Avala Dağı zirvesindeki 204 metrelik seyir ve telekomünikasyon kulesi.'],

  ['Latin Köprüsü (Franz Ferdinand Köprüsü)', 'Latin Bridge', 'saraybosna', 'BA', 'Tarihi Köprü · Balkanlar', 'Miljacka Nehri üzerindeki tarihi Osmanlı taş köprüsü; 1914\'te Arşidük Franz Ferdinand suikastının gerçekleştiği ve I. Dünya Savaşı\'nı tetikleyen nokta.'],
  ['Başçarşı (Baščaršija)', 'Baščaršija', 'saraybosna', 'BA', 'Tarihi Çarşı · Balkanlar', '15. yüzyılda kurulan, bakırcılar çarşısı, kahvehaneleri ve Osmanlı dokusuyla Saraybosna\'nın tarihi merkezi.'],
  ['Saraybosna Sebili', 'Sebilj in Sarajevo', 'saraybosna', 'BA', 'Simge Yapı · Balkanlar', 'Başçarşı meydanının ortasında yer alan, Saraybosna\'nın en ünlü ahşap Osmanlı çeşmesi.'],
  ['Gazi Hüsrev Bey Camii', 'Gazi Husrev-beg Mosque', 'saraybosna', 'BA', 'Osmanlı Mirası · Balkanlar', '1531\'de Mimar Sinan ekolüyle yapılan, Bosna-Hersek\'in en büyük ve en önemli tarihi camisi.'],
  ['Vijećnica (Saraybosna Belediye Binası)', 'Vijećnica', 'saraybosna', 'BA', 'Tarihi Yapı · Balkanlar', 'Mağribi mimarisi ve muhteşem vitraylarıyla Miljacka kıyısında parlayan ikonik yapı.'],
  ['Saraybosna Umut Tüneli', 'Sarajevo Tunnel', 'saraybosna', 'BA', 'Tarihi Müze · Balkanlar', '1993 kuşatması sırasında şehri dış dünyaya bağlayan 800 metrelik tarihi direniş tüneli ve müzesi.'],
  ['Sarı Tabya (Žuta Tabija)', 'Yellow Bastion', 'saraybosna', 'BA', 'Tarihi Kale · Balkanlar', 'Gün batımında tüm Saraybosna vadisini ve Başçarşı\'yı tepeden izlemek için en iyi seyir noktası.'],
  ['Vrelo Bosne Doğal Parkı', 'Vrelo Bosne', 'saraybosna', 'BA', 'Doğal Güzellik · Balkanlar', 'Bosna Nehri\'nin doğduğu, zümrüt yeşili göletleri, köprüleri ve kuğularıyla ünlü doğa cenneti.'],
  ['Mostar Köprüsü (Stari Most)', 'Stari Most', 'mostar', 'BA', 'UNESCO · Balkanlar', 'Mimar Hayruddin tarafından 1566\'da yapılan, Neretva Nehri üzerinde yükselen efsanevi taş köprü.'],
  ['Blagaj Tekkesi', 'Blagaj Tekke', 'mostar', 'BA', 'Osmanlı Mirası · Balkanlar', 'Buna Nehri\'nin mağaradan doğduğu sarp kayalıkların dibine kurulmuş 16. yüzyıl derviş tekkesi.'],
  ['Kravica Şelalesi', 'Kravica (waterfall)', 'mostar', 'BA', 'Doğal Güzellik · Balkanlar', 'Bosna-Hersek\'in güneyinde 25 metre yükseklikten dökülen, yüzülebilen turkuaz şelale amfitiyatrosu.'],

  ['Kotor Körfezi', 'Bay of Kotor', 'kotor', 'ME', 'Doğal Güzellik · Balkanlar', 'Adriyatik\'in güney fiyordu olarak bilinen, sarp dağlarla çevrili UNESCO mirası ortaçağ körfezi.'],
  ['Sveti Stefan Adası', 'Sveti Stefan', 'budva', 'ME', 'Doğal Güzellik · Balkanlar', 'Karadağ kıyısında ince bir geçitle karaya bağlanan kırmızı çatılı tarihi ada köyü.'],
  ['Dubrovnik Surları', 'Walls of Dubrovnik', 'dubrovnik', 'HR', 'UNESCO · Balkanlar', 'Adriyatik kıyısındaki taş şehri çevreleyen 2 kilometrelik efsanevi ortaçağ surları.'],
  ['Plitvice Gölleri Ulusal Parkı', 'Plitvice Lakes National Park', 'zagreb', 'HR', 'Doğal Güzellik · UNESCO', 'Birbirine şelalelerle bağlanan 16 turkuaz gölden oluşan Hırvatistan\'ın dünya harikası doğa parkı.'],
  ['Bled Gölü', 'Lake Bled', 'ljubljana', 'SI', 'Doğal Güzellik · Balkanlar', 'Ortasındaki kiliseli minik adası ve kayalık şatosuyla Slovenya Alpleri\'nin masalsı buzul gölü.'],
  ['Ljubljana Kalesi', 'Ljubljana Castle', 'ljubljana', 'SI', 'Tarihi Kale · Balkanlar', 'Slovenya başkentinin üzerinde yükselen ve fünikülerle çıkılan 900 yıllık ortaçağ kalesi.'],
  ['Aleksandr Nevski Katedrali', 'Alexander Nevsky Cathedral, Sofia', 'sofya', 'BG', 'Tarihi Yapı · Balkanlar', 'Altın kaplamalı kubbeleriyle Sofya\'nın en görkemli ve tanınmış simge yapısı.'],
  ['Rila Manastırı', 'Rila Monastery', 'sofya', 'BG', 'UNESCO · Balkanlar', 'Rila Dağları\'nın kalbinde renkli freskleri ve kemerli avlusuyla 10. yüzyıldan kalma UNESCO mirası.'],
  ['Bran Kalesi (Drakula Şatosu)', 'Bran Castle', 'bukres', 'RO', 'Gotik Mimari · Balkanlar', 'Transilvanya\'da sarp kayalıkların üzerine kurulu, Drakula efsanesiyle ünlenmiş ortaçağ şatosu.'],
  ['Peleș Kalesi', 'Peleș Castle', 'bukres', 'RO', 'Gotik Mimari · Balkanlar', 'Karpat Dağları\'nda Neo-Rönesans ve Gotik detaylarıyla Avrupa\'nın en büyüleyici masal saraylarından biri.'],
  ['Meteora Manastırları', 'Meteora', 'atina', 'GR', 'Doğal Güzellik · UNESCO', 'Yüzlerce metre yüksekliğindeki dev kaya sütunlarının tepesine inşa edilmiş büyüleyici manastırlar.'],

  // ── GOTİK MİMARİ ŞAHESERLERİ ────────────────────────────────────────────
  ['Notre-Dame Katedrali', 'Notre-Dame de Paris', 'paris', 'FR', 'Gotik Mimari · UNESCO', 'Seine Nehri üzerindeki Île de la Cité\'de yükselen, Fransız Gotik mimarisinin dünyadaki en ünlü başyapıtı.'],
  ['Sainte-Chapelle', 'Sainte-Chapelle', 'paris', 'FR', 'Gotik Mimari', '15 metre yüksekliğindeki göz kamaştırıcı vitray pencereleriyle Rayonnant Gotik tarzının incisi.'],
  ['Köln Katedrali', 'Cologne Cathedral', 'koln', 'DE', 'Gotik Mimari · UNESCO', '157 metrelik ikiz kuleleriyle Almanya\'nın en çok ziyaret edilen anıtı ve Yüksek Gotik mimarinin zirvesi.'],
  ['Milano Katedrali (Duomo)', 'Milan Cathedral', 'milano', 'IT', 'Gotik Mimari', '135 mermer kulesi ve binlerce heykeliyle tamamlanması 600 yıl süren devasa Gotik katedral.'],
  ['Sagrada Família', 'Sagrada Família', 'barselona', 'ES', 'Gotik Mimari · UNESCO', 'Antoni Gaudí\'nin Katalan Modernizmi ve Gotik formları harmanladığı dünyaca ünlü bazilika.'],
  ['Aziz Vitus Katedrali', 'St. Vitus Cathedral', 'prag', 'CZ', 'Gotik Mimari', 'Prag Kalesi içinde yükselen, dev gül penceresi ve kuleleriyle Çek Gotik mimarisinin kalbi.'],
  ['Aziz Stefan Katedrali', 'St. Stephen\'s Cathedral, Vienna', 'viyana', 'AT', 'Gotik Mimari', 'Renkli çini çatısı ve 136 metrelik güney kulesiyle Viyana\'nın simgesi Gotik katedral.'],
  ['Westminster Abbey', 'Westminster Abbey', 'londra', 'GB', 'Gotik Mimari · UNESCO', 'Bin yıllık tarihiyle İngiltere krallarının taç giydiği muhteşem Gotik manastır kilisesi.'],
  ['Mont-Saint-Michel', 'Mont-Saint-Michel', 'paris', 'FR', 'Gotik Mimari · UNESCO', 'Gelgitlerle adaya dönüşen kayalık tepede yükselen, masalsı Gotik manastır ve ortaçağ kasabası.'],
  ['Chartres Katedrali', 'Chartres Cathedral', 'paris', 'FR', 'Gotik Mimari · UNESCO', 'Orijinal 13. yüzyıl mavi vitraylarını neredeyse eksiksiz koruyan Yüksek Gotik başyapıtı.'],
  ['York Minster', 'York Minster', 'londra', 'GB', 'Gotik Mimari', 'Kuzey Avrupa\'nın en büyük Gotik katedrallerinden biri ve İngiltere\'nin en geniş ortaçağ vitrayına sahip yapı.'],
  ['Neuschwanstein Şatosu', 'Neuschwanstein Castle', 'munih', 'DE', 'Gotik Mimari', 'Bavyera Alpleri\'nde bulutların arasına kurulu, masal şatolarına ilham veren Neo-Gotik / Romantik kale.'],

  // ── NEFES KESEN DOĞAL GÜZELLİKLER & İSKANDİNAVYA ─────────────────────────
  ['Büyük Kanyon (Grand Canyon)', 'Grand Canyon', 'las-vegas', 'US', 'Doğal Güzellik · UNESCO', 'Kolorado Nehri\'nin milyonlarca yılda oyduğu 446 km uzunluğundaki kızıl kaya kanyonu.'],
  ['Niagara Şelalesi', 'Niagara Falls', 'toronto', 'CA', 'Doğal Güzellik', 'ABD-Kanada sınırında saniyede milyonlarca litre suyun döküldüğü dünyanın en güçlü şelalelerinden biri.'],
  ['Iguazu Şelaleleri', 'Iguazu Falls', 'buenos-aires', 'AR', 'Doğal Güzellik · UNESCO', 'Yağmur ormanlarının ortasında 275 ayrı şelaleden oluşan dünyanın en geniş şelale sistemi.'],
  ['Victoria Şelalesi', 'Victoria Falls', 'lusaka', 'ZM', 'Doğal Güzellik · UNESCO', 'Zambezi Nehri üzerinde "Gürleyen Duman" adıyla bilinen dünyanın en büyük su perdesi.'],
  ['Salar de Uyuni Tuz Çölü', 'Salar de Uyuni', 'la-paz', 'BO', 'Doğal Güzellik', 'Yağmur mevsiminde gökyüzünü kusursuzca yansıtan dünyanın en büyük tuz düzlüğü.'],
  ['Trolltunga Kayası', 'Trolltunga', 'bergen', 'NO', 'Doğal Güzellik · İskandinavya', 'Ringedalsvatnet Gölü\'nden 700 metre yükseklikte boşluğa uzanan Norveç\'in en ünlü fiyort kayası.'],
  ['Geirangerfjord', 'Geirangerfjord', 'bergen', 'NO', 'Doğal Güzellik · İskandinavya', 'Dik kayalıklardan dökülen şelaleleri ve derin mavi sularıyla UNESCO korumasındaki Norveç fiyordu.'],
  ['Lofoten Adaları', 'Lofoten', 'oslo', 'NO', 'Doğal Güzellik · İskandinavya', 'Kuzey Kutup Dairesi\'nde sarp dağlar, kırmızı balıkçı kulübeleri ve Kuzey Işıklarıyla ünlü takımada.'],
  ['Skógafoss Şelalesi', 'Skógafoss', 'reykjavik', 'IS', 'Doğal Güzellik · İskandinavya', '60 metre yükseklikten dökülen ve güneşli günlerde çift gökkuşağı oluşturan efsanevi İzlanda şelalesi.'],
  ['Kirkjufell Dağı', 'Kirkjufell', 'reykjavik', 'IS', 'Doğal Güzellik · İskandinavya', 'Önündeki şelale ve Kuzey Işıkları manzarasıyla İzlanda\'nın en çok fotoğraflanan ikonik dağı.'],
  ['Moraine Gölü (Banff)', 'Moraine Lake', 'vancouver', 'CA', 'Doğal Güzellik', 'Kanada Kayalık Dağları\'nda on zirvenin gölgesinde parlayan gerçeküstü turkuaz buzul gölü.'],
  ['Ha Long Körfezi', 'Hạ Long Bay', 'hanoi', 'VN', 'Doğal Güzellik · UNESCO', 'Zümrüt yeşili sulardan yükselen binlerce kireçtaşı adacığıyla Vietnam\'ın dünya harikası.'],
  ['Zhangjiajie Milli Parkı', 'Zhangjiajie National Forest Park', 'sanghay', 'CN', 'Doğal Güzellik · UNESCO', 'Avatar filmine ilham veren göğe uzanan kuvars kaya sütunlarıyla Çin\'in büyüleyici parkı.'],
  ['Milford Sound Fiyordu', 'Milford Sound', 'auckland', 'NZ', 'Doğal Güzellik · UNESCO', 'Yeni Zelanda\'nın Güney Adası\'nda yağmur ormanları ve şelalelerle çevrili nefes kesen fiyort.'],
  ['Antelope Kanyonu', 'Antelope Canyon', 'las-vegas', 'US', 'Doğal Güzellik', 'Işık huzmelerinin dalgalı turuncu kumtaşı duvarlardan süzüldüğü ABD\'nin en fotojenik slot kanyonu.'],
  ['Büyük Set Resifi', 'Great Barrier Reef', 'sidney', 'AU', 'Doğal Güzellik · UNESCO', 'Uzaydan görülebilen dünyanın en büyük mercan resifi sistemi.'],
];

async function calistir() {
  const veri = JSON.parse(zlib.gunzipSync(fs.readFileSync(VERI_YOL)).toString('utf8'));
  const ulkeByKod = new Map(veri.ulkeler.map((u) => [u.kod, u]));

  function sehirBul(arama, cc) {
    const k = sade(arama);
    return veri.sehirler.find((s) => s.ulkeKod === cc && (sade(s.id) === k || sade(s.ad) === k || sade(s.en) === k))
      || veri.sehirler.find((s) => s.ulkeKod === cc);
  }

  // Batch Wikipedia pageimages (exact 960px thumbnail.source!)
  const wikiBasliklar = IKONIK_YERLER.map((x) => x[1]);
  const fotoMap = new Map();
  for (let i = 0; i < wikiBasliklar.length; i += 40) {
    const chunk = wikiBasliklar.slice(i, i + 40);
    const p = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', redirects: '1',
      prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '960', titles: chunk.join('|'),
    });
    const r = await fetch('https://en.wikipedia.org/w/api.php?' + p.toString(), {
      headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) continue;
    const j = await r.json();
    const q = j.query || {};
    const norm = new Map((q.normalized || []).map((x) => [x.from, x.to]));
    const redir = new Map((q.redirects || []).map((x) => [x.from, x.to]));
    const byT = new Map();
    for (const pg of (q.pages || [])) {
      const f = temizFoto(pg.thumbnail && pg.thumbnail.source);
      if (f) byT.set(pg.title, f);
    }
    for (const raw of chunk) {
      let cur = norm.get(raw) || raw;
      cur = redir.get(cur) || cur;
      if (byT.has(cur)) fotoMap.set(raw, byT.get(cur));
    }
  }

  let eklenen = 0, guncellenen = 0;
  for (const [ad, wikiEn, sehirArama, cc, kategori, ozet] of IKONIK_YERLER) {
    const foto = fotoMap.get(wikiEn);
    const u = ulkeByKod.get(cc);
    if (!foto || !u) { console.log('ATLANDI (foto yok):', ad, wikiEn); continue; }
    const seh = sehirBul(sehirArama, cc);
    const mevcut = veri.yerler.find((y) => sade(y.ad) === sade(ad) || sade(y.en) === sade(wikiEn));
    if (mevcut) {
      mevcut.ad = ad;
      mevcut.kategori = kategori;
      mevcut.foto = foto;
      mevcut.ozet = ozet;
      if (seh) { mevcut.sehirId = seh.id; mevcut.sehirAd = seh.ad; }
      guncellenen++;
      continue;
    }
    const yid = 'yer-' + slugify(ad);
    veri.yerler.push({
      id: yid,
      ad,
      en: wikiEn,
      sehirId: seh ? seh.id : '',
      sehirAd: seh ? seh.ad : u.ad,
      ulkeKod: cc,
      ulkeAd: u.ad,
      kita: u.kita,
      kategori,
      foto,
      ozet,
    });
    eklenen++;
  }

  // Balkan kontrolu
  for (const [sid, ad] of [['uskup','Üsküp'], ['belgrad','Belgrad'], ['saraybosna','Saraybosna']]) {
    const seh = veri.sehirler.find((s) => sade(s.id) === sid || sade(s.ad) === sade(ad));
    const ys = seh ? veri.yerler.filter((y) => y.sehirId === seh.id) : [];
    console.log(`${ad} (${seh ? seh.id : 'YOK'}): ${ys.length} yer ->`, ys.slice(0, 8).map(y => y.ad).join(', '));
  }

  console.log(`EKLENEN: +${eklenen} | GUNCELLENEN: ${guncellenen} | TOPLAM YER: ${veri.yerler.length}`);
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(veri), 'utf8'), { level: 9 });
  fs.writeFileSync(VERI_YOL, gz);
  console.log(`KAYDEDILDI! Boyut: ${(gz.length / 1024).toFixed(1)} KB`);
}

calistir().catch((e) => { console.error(e); process.exit(1); });

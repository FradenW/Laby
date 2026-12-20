// sunucu/uclar/listeler.js — Liste CRUD + film ekleme/cikarma/siralama
//
// Uclar:
//   GET    /api/listelerim                    kendi listeleri (gizli dahil)
//   POST   /api/listeler                      {ad, aciklama, gizli}
//   GET    /api/listeler/:id                  liste + filmler (istege bagli kimlik)
//   PATCH  /api/listeler/:id                  {ad?, aciklama?, gizli?}
//   DELETE /api/listeler/:id
//   POST   /api/listeler/:id/filmler          {film_id}
//   DELETE /api/listeler/:id/filmler/:filmId
//   PUT    /api/listeler/:id/sira             {film_idler: [...]}
//
// GUVENLIK:
//   - Sahiplik kontrolu TEK YERDE: sahipMi(). Her yazma ucunda ilk is.
//   - Gizli liste, sahibi olmayan icin 404 doner (403 DEGIL). 403 demek
//     "boyle bir liste var ama goremezsin" demektir; bu listenin varligini
//     sizdirir. 404 ile "boyle bir sey yok" denir.
//   - film_id, veriler.js'teki gercek id'lere karsi dogrulanir. Kullanici
//     keyfi bir metin gonderip baska sayfalara yansitamaz.
//   - PATCH govdesinden YALNIZCA izinli alanlar okunur (kitle atama korumasi).

const { sorgu, islem } = require('../veritabani');
const filmler = require('../filmler');

// ── Sinirlar ─────────────────────────────────────────────────────────────
const AD_EN_COK = 120;
const ACIKLAMA_EN_COK = 2000;
const KULLANICI_LISTE_EN_COK = 50;
const LISTE_FILM_EN_COK = 500;      // dinamik oyunlar dahil ust sinir

// ── Yardimcilar ──────────────────────────────────────────────────────────
function idSayi(deger) {
  const n = parseInt(deger, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Liste satirlarina film sayisini ekler.
//
// NEDEN AYRI SORGU: once tek sorguda JOIN + GROUP BY denendi. Gercek
// PostgreSQL'de calisir, ama iki tasinabilirlik sorunu cikti:
//   1) "GROUP BY l.id" diger sutunlari tasima davranisi her motorda yok
//      (test veritabanimiz ad/aciklama alanlarini NULL donduruyordu).
//   2) Bagintili alt sorgu "(SELECT COUNT(*) ... WHERE lf.liste_id = l.id)"
//      de test motorunda desteklenmiyor.
// Iki ayri sorgu + JS'te birlestirme her yerde ayni sonucu verir. Liste
// sayisi kullanici basina en fazla 50 oldugu icin maliyeti onemsiz.
async function sayilariEkle(listeler, idAlani) {
  const alan = idAlani || 'id';
  if (!listeler.length) return listeler;

  const idler = listeler.map(function (l) { return l[alan]; });
  const yerTutucu = idler.map(function (_, i) { return '$' + (i + 1); }).join(',');

  const r = await sorgu(
    'SELECT liste_id, COUNT(*)::int AS n FROM liste_filmler WHERE liste_id IN (' + yerTutucu + ') GROUP BY liste_id',
    idler
  );

  const sayilar = new Map();
  for (const satir of r.rows) sayilar.set(satir.liste_id, satir.n);

  return listeler.map(function (l) {
    return Object.assign({}, l, { film_sayisi: sayilar.get(l[alan]) || 0 });
  });
}

// Bir listenin sahibi bu kullanici mi?
// Doner: 'yok' | 'gizli' | 'sahip'
//
// TEK SAHIPLIK NOKTASI: butun yazma uclari bunu kullanir. Kontrolu her
// ucta tekrar yazmak, birini unutma riski dogurur.
async function sahiplikDurumu(listeId, kullaniciId) {
  // TUM liste alanlari secilir: bu kayit hem yetki kontrolunde hem de
  // listeGetir() icinde dogrudan kullaniliyor. Ilk surumde yalnizca
  // id/kullanici_id/gizli secilmisti ve GET /api/listeler/:id yanitinda
  // ad/aciklama/olusturma alanlari undefined donuyordu.
  const r = await sorgu(
    'SELECT id, kullanici_id, ad, aciklama, gizli, olusturma FROM listeler WHERE id = $1',
    [listeId]
  );
  if (!r.rows.length) return { durum: 'yok', liste: null };
  const liste = r.rows[0];
  if (kullaniciId && liste.kullanici_id === kullaniciId) return { durum: 'sahip', liste: liste };
  return { durum: liste.gizli ? 'gizli' : 'acik', liste: liste };
}

// Yazma uclari icin: sahip degilse uygun hatayi doner, sahibiyse null.
async function sahipDogrula(req, res) {
  const listeId = idSayi(req.params.id);
  if (!listeId) { res.status(400).json({ hata: 'gecersiz_liste' }); return null; }

  const d = await sahiplikDurumu(listeId, req.kullanici.alt);
  if (d.durum === 'yok' || d.durum === 'gizli') {
    res.status(404).json({ hata: 'liste_bulunamadi' });   // varligi sizdirilmaz
    return null;
  }
  if (d.durum !== 'sahip') {
    // Acik liste ama baskasinin: duzenleme yetkisi yok
    res.status(403).json({ hata: 'yetki_yok' });
    return null;
  }
  return d.liste;
}

// ── GET /api/listelerim ──────────────────────────────────────────────────
async function listelerim(req, res) {
  const r = await sorgu(
    'SELECT id, ad, aciklama, gizli, olusturma FROM listeler WHERE kullanici_id = $1 ORDER BY olusturma DESC',
    [req.kullanici.alt]
  );
  const rows = r.rows || [];
  if (!rows.length) return res.json({ listeler: [] });

  const idler = rows.map(function (l) { return l.id; });
  const yerTutucu = idler.map(function (_, i) { return '$' + (i + 1); }).join(',');
  const fr = await sorgu(
    'SELECT liste_id, film_id FROM liste_filmler WHERE liste_id IN (' + yerTutucu + ')',
    idler
  );
  const idHarita = new Map();
  for (const s of (fr.rows || [])) {
    if (!idHarita.has(s.liste_id)) idHarita.set(s.liste_id, []);
    idHarita.get(s.liste_id).push(s.film_id);
  }
  const listeler = rows.map(function (l) {
    const fIdler = idHarita.get(l.id) || [];
    return Object.assign({}, l, { film_sayisi: fIdler.length, film_idleri: fIdler });
  });
  res.json({ listeler: listeler });
}

// ── POST /api/listeler ───────────────────────────────────────────────────
async function listeOlustur(req, res) {
  const govde = req.body || {};
  const ad = typeof govde.ad === 'string' ? govde.ad.trim() : '';
  const aciklama = typeof govde.aciklama === 'string' ? govde.aciklama.trim() : null;
  const gizli = govde.gizli === true;

  if (!ad) return res.status(400).json({ hata: 'ad_gerekli' });
  if (ad.length > AD_EN_COK) return res.status(400).json({ hata: 'ad_uzun', enCok: AD_EN_COK });
  if (aciklama && aciklama.length > ACIKLAMA_EN_COK) {
    return res.status(400).json({ hata: 'aciklama_uzun', enCok: ACIKLAMA_EN_COK });
  }

  // Liste sayisi siniri
  const say = await sorgu('SELECT COUNT(*)::int AS n FROM listeler WHERE kullanici_id = $1', [req.kullanici.alt]);
  if (say.rows[0].n >= KULLANICI_LISTE_EN_COK) {
    return res.status(400).json({ hata: 'liste_siniri', enCok: KULLANICI_LISTE_EN_COK });
  }

  const r = await sorgu(
    `INSERT INTO listeler (kullanici_id, ad, aciklama, gizli)
     VALUES ($1, $2, $3, $4)
     RETURNING id, ad, aciklama, gizli, olusturma`,
    [req.kullanici.alt, ad, aciklama || null, gizli]
  );
  res.status(201).json({ liste: r.rows[0] });
}

// ── GET /api/listeler/:id ────────────────────────────────────────────────
async function listeGetir(req, res) {
  const listeId = idSayi(req.params.id);
  if (!listeId) return res.status(400).json({ hata: 'gecersiz_liste' });

  const kimlikVar = req.kullanici ? req.kullanici.alt : null;
  const d = await sahiplikDurumu(listeId, kimlikVar);

  // Yok VEYA gizli ve sahibi degil -> 404 (ayni yanit, varlik sizmasin)
  if (d.durum === 'yok' || d.durum === 'gizli') {
    return res.status(404).json({ hata: 'liste_bulunamadi' });
  }

  const liste = d.liste;
  const sahip = d.durum === 'sahip';

  // Sahip bilgisi (kullanici adi)
  const kul = await sorgu('SELECT kadi FROM kullanicilar WHERE id = $1', [liste.kullanici_id]);
  const sahipAdi = kul.rows.length ? kul.rows[0].kadi : null;

  // Filmler, siraya gore
  const uyeler = await sorgu(
    'SELECT film_id, sira FROM liste_filmler WHERE liste_id = $1 ORDER BY sira ASC, eklenme ASC',
    [listeId]
  );

  // Oyun detaylarini veriler.js + dinamik vizyon/arsivden birlestir.
  const bulunanlar = await Promise.all(
    uyeler.rows.map(async function (u) {
      const f = await filmler.bulAsync(u.film_id);
      return f ? { ...f, sira: u.sira } : null;
    })
  );
  const filmListesi = bulunanlar.filter(Boolean);

  res.json({
    liste: {
      id: liste.id,
      ad: liste.ad,
      aciklama: liste.aciklama,
      gizli: liste.gizli,
      olusturma: liste.olusturma,
      sahip: sahipAdi,
      benim: sahip,
    },
    filmler: filmListesi,
  });
}

// ── PATCH /api/listeler/:id ──────────────────────────────────────────────
async function listeGuncelle(req, res) {
  const liste = await sahipDogrula(req, res);
  if (!liste) return;

  const govde = req.body || {};
  // KITLE ATAMA KORUMASI: yalnizca bu uc alan okunur. req.body dogrudan
  // SQL'e verilseydi kullanici "kullanici_id" gonderip listeyi calabilirdi.
  const alanlar = [];
  const degerler = [];
  let n = 1;

  if (typeof govde.ad === 'string') {
    const ad = govde.ad.trim();
    if (!ad) return res.status(400).json({ hata: 'ad_bos' });
    if (ad.length > AD_EN_COK) return res.status(400).json({ hata: 'ad_uzun', enCok: AD_EN_COK });
    alanlar.push('ad = $' + (n++));
    degerler.push(ad);
  }
  if (typeof govde.aciklama === 'string' || govde.aciklama === null) {
    const a = govde.aciklama === null ? null : govde.aciklama.trim();
    if (a && a.length > ACIKLAMA_EN_COK) {
      return res.status(400).json({ hata: 'aciklama_uzun', enCok: ACIKLAMA_EN_COK });
    }
    alanlar.push('aciklama = $' + (n++));
    degerler.push(a || null);
  }
  if (typeof govde.gizli === 'boolean') {
    alanlar.push('gizli = $' + (n++));
    degerler.push(govde.gizli);
  }

  if (!alanlar.length) return res.status(400).json({ hata: 'degisiklik_yok' });

  degerler.push(liste.id);
  const r = await sorgu(
    'UPDATE listeler SET ' + alanlar.join(', ') + ' WHERE id = $' + n +
    ' RETURNING id, ad, aciklama, gizli, olusturma',
    degerler
  );
  res.json({ liste: r.rows[0] });
}

// ── DELETE /api/listeler/:id ─────────────────────────────────────────────
async function listeSil(req, res) {
  const liste = await sahipDogrula(req, res);
  if (!liste) return;
  // liste_filmler kayitlari ON DELETE CASCADE ile birlikte silinir
  await sorgu('DELETE FROM listeler WHERE id = $1', [liste.id]);
  res.json({ tamam: true });
}

// ── POST /api/listeler/:id/filmler ───────────────────────────────────────
async function filmEkle(req, res) {
  const liste = await sahipDogrula(req, res);
  if (!liste) return;

  const filmId = req.body && typeof req.body.film_id === 'string' ? req.body.film_id : null;
  if (!filmId) return res.status(400).json({ hata: 'film_id_gerekli' });

  // FILM DOGRULAMA: yalnizca veriler.js'teki gercek id'ler kabul edilir.
  if (!filmler.varMi(filmId)) {
    return res.status(400).json({ hata: 'film_bulunamadi' });
  }

  const say = await sorgu('SELECT COUNT(*)::int AS n FROM liste_filmler WHERE liste_id = $1', [liste.id]);
  if (say.rows[0].n >= LISTE_FILM_EN_COK) {
    return res.status(400).json({ hata: 'film_siniri', enCok: LISTE_FILM_EN_COK });
  }

  // Son siraya ekle
  const son = await sorgu('SELECT COALESCE(MAX(sira), 0)::int AS s FROM liste_filmler WHERE liste_id = $1', [liste.id]);
  const yeniSira = son.rows[0].s + 1;

  try {
    await sorgu(
      'INSERT INTO liste_filmler (liste_id, film_id, sira) VALUES ($1, $2, $3)',
      [liste.id, filmId, yeniSira]
    );
    res.status(201).json({ tamam: true, sira: yeniSira });
  } catch (e) {
    // Birincil anahtar (liste_id, film_id) -> film zaten listede
    if (e && e.code === '23505') {
      return res.status(409).json({ hata: 'film_zaten_listede' });
    }
    throw e;
  }
}

// ── DELETE /api/listeler/:id/filmler/:filmId ─────────────────────────────
async function filmCikar(req, res) {
  const liste = await sahipDogrula(req, res);
  if (!liste) return;

  const filmId = String(req.params.filmId || '');
  const r = await sorgu(
    'DELETE FROM liste_filmler WHERE liste_id = $1 AND film_id = $2',
    [liste.id, filmId]
  );
  if (!r.rowCount) return res.status(404).json({ hata: 'film_listede_degil' });

  // Siralari siklastir (1,2,4 -> 1,2,3)
  await sirayiSiklastir(liste.id);
  res.json({ tamam: true });
}

// ── PUT /api/listeler/:id/sira ───────────────────────────────────────────
async function siraGuncelle(req, res) {
  const liste = await sahipDogrula(req, res);
  if (!liste) return;

  const idler = req.body && Array.isArray(req.body.film_idler) ? req.body.film_idler : null;
  if (!idler) return res.status(400).json({ hata: 'film_idler_gerekli' });
  if (idler.length > LISTE_FILM_EN_COK) {
    return res.status(400).json({ hata: 'film_siniri', enCok: LISTE_FILM_EN_COK });
  }

  // Gelen listedeki filmler gercekten bu listede mi?
  const mevcut = await sorgu('SELECT film_id FROM liste_filmler WHERE liste_id = $1', [liste.id]);
  const mevcutSet = new Set(mevcut.rows.map((r) => r.film_id));
  const gelenSet = new Set(idler);

  // Kume esitligi: eksik veya fazla film varsa istek bozuk
  if (mevcutSet.size !== gelenSet.size) {
    return res.status(400).json({ hata: 'sira_uyusmuyor' });
  }
  for (const id of gelenSet) {
    if (!mevcutSet.has(id)) return res.status(400).json({ hata: 'sira_uyusmuyor' });
  }

  // TRANSACTION: ya hepsi guncellenir ya hicbiri. Yarida kesilirse
  // siralamalar bozulur ve duzeltmek zor olur.
  await islem(async function (istemci) {
    for (let i = 0; i < idler.length; i++) {
      await istemci.query(
        'UPDATE liste_filmler SET sira = $1 WHERE liste_id = $2 AND film_id = $3',
        [i + 1, liste.id, idler[i]]
      );
    }
  });

  res.json({ tamam: true });
}

// Siralari 1..n olacak sekilde yeniden numaralar
async function sirayiSiklastir(listeId) {
  const r = await sorgu(
    'SELECT film_id FROM liste_filmler WHERE liste_id = $1 ORDER BY sira ASC, eklenme ASC',
    [listeId]
  );
  await islem(async function (istemci) {
    for (let i = 0; i < r.rows.length; i++) {
      await istemci.query(
        'UPDATE liste_filmler SET sira = $1 WHERE liste_id = $2 AND film_id = $3',
        [i + 1, listeId, r.rows[i].film_id]
      );
    }
  });
}

// ── GET /api/kesfet ──────────────────────────────────────────────────────
// Herkese acik listeler. Sayfalama: ?sayfa=1&limit=24
async function kesfet(req, res) {
  const sayfa = Math.max(1, idSayi(req.query.sayfa) || 1);
  const limit = Math.min(48, Math.max(1, idSayi(req.query.limit) || 24));
  const atla = (sayfa - 1) * limit;

  // Sayfalama ve siralama dogrudan SQL'de.
  //
  // SIRALAMA: begeni sayisi AZALAN, esitlikte en yeni once.
  //
  // Kullanici istegi: "en begenilen kullanici listeleri en basta olsun
  // begeniye gore gitsin."
  //
  // NEDEN ONCE OLUSTURMA IDI: yeni listeler ustte gorunuyordu, ama bu
  // iyi listeleri gorunmez kiliyordu — bir kez eskiyen liste bir daha
  // kimsenin gormedigi dibe iniyordu. Begeni siralamasi kaliteyi one
  // cikarir.
  //
  // ESITLIKTE `olusturma DESC`: hic begeni almamis listeler arasinda
  // en yenisi ustte kalir — yeni olusturulan bir liste yine de gorunur.
  //
  // NOT: begeni sayisi ALT SORGU ile hesaplaniyor; film_sayisi gibi ayri
  // sorguda degil. Cunku bu sayi SIRALAMADA kullaniliyor, ve sayfali
  // sonuclari JS'te siralamak YANLIS olurdu (yalnizca o sayfadaki 24
  // kayit siralanir, tumu degil).
  // `benim` alani: isteyen kullanici begendi mi. Giris yapmamis
  // ziyaretci icin `ben = -1` gonderilir; hicbir satirla eslesmez ve
  // alan false doner (buton bos gorunur).
  const ben = req.kullanici ? req.kullanici.alt : -1;

  // ⚠️ Sahip rozeti herkese acik (12 Ekim 2026): liste kartinda
  // `@sahip` adinin yaninda gosterilir. Aktif Pro degilse 'yok' doner.
  const r = await sorgu(
    'SELECT l.id, l.ad, l.aciklama, l.olusturma, k.kadi AS sahip, ' +
    '  k.rozet AS sahip_rozet_ham, ' +
    '  (k.pro AND (k.pro_bitis IS NULL OR k.pro_bitis > now())) AS sahip_pro, ' +
    '  (SELECT COUNT(*)::int FROM liste_begeniler lb WHERE lb.liste_id = l.id) AS begeni, ' +
    '  EXISTS (SELECT 1 FROM liste_begeniler lb2 WHERE lb2.liste_id = l.id ' +
    '          AND lb2.kullanici_id = $3) AS benim_begenim ' +
    'FROM listeler l JOIN kullanicilar k ON k.id = l.kullanici_id ' +
    'WHERE l.gizli = false ' +
    'ORDER BY begeni DESC, l.olusturma DESC LIMIT $1 OFFSET $2',
    [limit, atla, ben]
  );

  const sonuc = await kartlariKur(r.rows);

  const top = await sorgu('SELECT COUNT(*)::int AS n FROM listeler WHERE gizli = false');

  res.json({
    listeler: sonuc,
    toplam: top.rows[0].n,
    sayfa: sayfa,
    limit: limit,
  });
}

// Ham liste satirlarini (id, ad, aciklama, sahip, begeni, benim_begenim)
// arayuzun bekledigi KART sekline cevirir. Film sayisi ve kapak afisleri
// ayri sorgularla eklenir.
//
// NEDEN AYRI YARDIMCI (4 Ekim 2026): "Begendigim Listeler" ucu (bkz.
// begendigimListeler) kesfet() ile BIREBIR ayni kart seklini dondurmeli ki
// on yuz ayni cizim fonksiyonunu kullanabilsin. Kart kurma mantigini iki
// yerde kopyalamak, birinde yapilan duzeltmenin digerinde unutulmasi
// demekti.
async function kartlariKur(rows) {
  const listeler = await sayilariEkle(rows);
  const kapaklar = await kapakFilmleri(listeler.map(function (l) { return l.id; }));

  return Promise.all(listeler.map(async function (l) {
    // Kapak artik BIR LISTE (3 afis). Geriye uyumluluk icin `kapak_afis` ve
    // `kapak_ad` alanlari da donuyor (ilk film) — kesfet.html onlari
    // kullaniyor ve degistirmek zorunda kalmasin.
    const kapakIdler = kapaklar.get(l.id) || [];
    const kapakFilmler = (await Promise.all(
      kapakIdler.map(function (id) { return filmler.bulAsync(id); })
    )).filter(Boolean);

    const ilk = kapakFilmler[0] || null;

    return {
      id: l.id,
      ad: l.ad,
      aciklama: l.aciklama,
      sahip: l.sahip,
      // Sahip rozeti (12 Ekim 2026): aktif Pro degilse 'yok'.
      sahip_rozet: (l.sahip_pro && l.sahip_rozet_ham && l.sahip_rozet_ham !== 'yok')
        ? l.sahip_rozet_ham : 'yok',
      olusturma: l.olusturma,
      film_sayisi: l.film_sayisi,
      // Begeni: sayi + isteyen kullanici begendi mi.
      // `benim` alani butonun dolu/bos durumunu belirler. Giris YAPMAMIS
      // ziyaretci icin her zaman false — buton yine gorunur ama basinca
      // giris istenir (bkz. arayuz).
      begeni: l.begeni || 0,
      benim_begenim: !!l.benim_begenim,
      // Kaydirilabilir onizleme seridi icin ilk 10 kapak [{id, afis, ad, yil}, ...]
      kapaklar: kapakFilmler.map(function (f) {
        return { id: f.id, afis: f.afis, ad: f.ad, yil: f.yil || '' };
      }),
      // ESKI alanlar (kesfet.html kullaniyor)
      kapak_afis: ilk ? ilk.afis : null,
      kapak_ad: ilk ? ilk.ad : null,
    };
  }));
}

// Her liste icin ilk N filmi bulur -> Map<liste_id, [film_id, ...]>
//
// NEDEN N=3 (eskiden 1 idi): arayuz kapak kolajini 3 afisle ciziyor —
// solda buyuk, sagda iki kucuk (bkz. index.html .liste-kapak notu).
// Tek afis donunce liste karti ile film karti ayni gorunuyordu; kullanici
// "listelerin kapagi tek filmden olmasin, icindeki birkac filmin kucuk
// fotolari olsun" dedi.
//
// NEDEN HEPSINI CEKMIYORUZ: bir listede yuzlerce film olabilir. Kapak icin
// yalnizca ilk 3 gerekli; sorguya LIMIT koymak yerine SQL'de siraya gore
// cekip JS'te ilk 3'u aliyoruz. (liste basina LIMIT icin pencere fonksiyonu
// gerekirdi; bu olcekte gereksiz karmasiklik.)
const KAPAK_EN_COK = 10;

async function kapakFilmleri(listeIdler) {
  const harita = new Map();
  if (!listeIdler.length) return harita;

  const yerTutucu = listeIdler.map(function (_, i) { return '$' + (i + 1); }).join(',');
  const r = await sorgu(
    'SELECT liste_id, film_id, sira FROM liste_filmler WHERE liste_id IN (' + yerTutucu + ') ORDER BY sira ASC',
    listeIdler
  );

  // Siralama SQL'de yapildi; her liste icin ilk KAPAK_EN_COK film toplanir.
  for (const satir of r.rows) {
    if (!harita.has(satir.liste_id)) harita.set(satir.liste_id, []);
    const dizi = harita.get(satir.liste_id);
    if (dizi.length < KAPAK_EN_COK) dizi.push(satir.film_id);
  }
  return harita;
}

// ── GET /api/kullanicilar/:kadi/listeler ─────────────────────────────────
async function kullaniciListeleri(req, res) {
  const kadiNormal = require('./kimlik').normalle(req.params.kadi || '');
  // Profil basligi rozeti de tasir (12 Ekim 2026): ziyaretci, profil
  // sahibinin Pro rozetini baslikta gorur.
  const kul = await sorgu(
    'SELECT id, kadi, rozet, ' +
    '(pro AND (pro_bitis IS NULL OR pro_bitis > now())) AS pro_aktif ' +
    'FROM kullanicilar WHERE kadi_normal = $1', [kadiNormal]);
  if (!kul.rows.length) return res.status(404).json({ hata: 'kullanici_bulunamadi' });

  const r = await sorgu(
    `SELECT l.id, l.ad, l.aciklama, l.olusturma,
            (SELECT COUNT(*)::int FROM liste_filmler lf WHERE lf.liste_id = l.id) AS film_sayisi
       FROM listeler l
      WHERE l.kullanici_id = $1 AND l.gizli = false
      ORDER BY l.olusturma DESC`,
    [kul.rows[0].id]
  );

  const krow = kul.rows[0];
  res.json({
    kullanici: krow.kadi,
    rozet: (krow.pro_aktif && krow.rozet && krow.rozet !== 'yok') ? krow.rozet : 'yok',
    listeler: r.rows,
  });
}

// ── BEĞENİ ───────────────────────────────────────────────────────────────
//
// Kullanici istegi (23 Eylul 2026): "listelere bir de begeni butonu
// ekleyelim... en begenilen kullanici listeleri en basta olsun."
//
// TEK UC, IKI IS: POST /api/listeler/:id/begeni
//   Begeni YOKSA  -> ekler    (doner: {begeni: true, sayi: N})
//   Begeni VARSA  -> SILER    (doner: {begeni: false, sayi: N})
//
// NEDEN AYRI DELETE UCTI YOK: arayuzde tek bir buton var; kullanici onu
// acip kapatiyor. Iki ayri uc, istemcinin "su an begenili mi" durumunu
// bilmesini ve ona gore farkli istek atmasi gerekirirdi. Tek uc, ayni
// butona basmanin sonucunu sunucuya birakir — yaris durumlarinda
// (cift tik, gecikmeli istek) cok daha dayanikli.
//
// GIZLI LISTE BEGENILEMEZ: yalnizca sahibi gorebildigi bir listeyi
// begenmek anlamsiz olurdu; ayrica liste kimligi tahmin edilerek
// varlik sizmasini da engeller.
async function begeniDegistir(req, res) {
  const id = idSayi(req.params.id);
  if (!id) return res.status(400).json({ hata: 'gecersiz_id' });

  // Gizli listeler begenilemez (sahibi disinda kimse gormuyor)
  const l = await sorgu('SELECT id, gizli FROM listeler WHERE id = $1', [id]);
  if (!l.rows.length) return res.status(404).json({ hata: 'liste_bulunamadi' });
  if (l.rows[0].gizli) return res.status(404).json({ hata: 'liste_bulunamadi' });

  const kul = req.kullanici.alt;

  // ON CONFLICT: ayni anda iki istek gelirse (cift tik) ikincisi hata
  // vermesin, sessizce yok saysin.
  const ekle = await sorgu(
    'INSERT INTO liste_begeniler (liste_id, kullanici_id) VALUES ($1, $2) ' +
    'ON CONFLICT (liste_id, kullanici_id) DO NOTHING RETURNING liste_id',
    [id, kul]
  );

  // Ekleme olmadiysa zaten begenilmisti -> geri al
  if (!ekle.rows.length) {
    await sorgu(
      'DELETE FROM liste_begeniler WHERE liste_id = $1 AND kullanici_id = $2',
      [id, kul]
    );
  }

  const sayi = await sorgu(
    'SELECT COUNT(*)::int AS n FROM liste_begeniler WHERE liste_id = $1', [id]
  );

  res.json({
    begeni: ekle.rows.length > 0,       // islem sonrasi durum
    sayi: sayi.rows[0].n,
  });
}

// GET /api/begendigim-listeler — kullanicinin begendigi listeler (en yeni once)
//
// KULLANICI ISTEGI (4 Ekim 2026): "profil kısmında ... beğendiğim listeler
// kısmı yapalım."
//
// Yanit, kesfet() ile AYNI kart seklini doner (kartlariKur) — on yuz ayni
// cizim fonksiyonunu kullanabilsin diye.
//
// ⚠️ l.gizli = false SUZGECI (urun karari): kullanici bir listeyi
// begendikten SONRA sahibi listeyi gizlerse, begeni kaydi durur ama liste
// artik herkese kapalidir — profil listesinde de gosterilmez. Aksi halde
// gizli bir listenin adi/aciklamasi sizardi.
async function begendigimListeler(req, res) {
  const sayfa = Math.max(1, idSayi(req.query.sayfa) || 1);
  const limit = Math.min(48, Math.max(1, idSayi(req.query.limit) || 24));
  const atla = (sayfa - 1) * limit;
  const ben = req.kullanici.alt;

  // begeni sayisi ALT SORGU ile (kesfet ile ayni) — siralama/tutarlilik icin.
  // benim_begenim burada HER ZAMAN true: liste zaten begeniler uzerinden
  // geliyor. Alan, kart seklini bozmamak icin korunuyor.
  const r = await sorgu(
    'SELECT l.id, l.ad, l.aciklama, l.olusturma, k.kadi AS sahip, ' +
    '  k.rozet AS sahip_rozet_ham, ' +
    '  (k.pro AND (k.pro_bitis IS NULL OR k.pro_bitis > now())) AS sahip_pro, ' +
    '  (SELECT COUNT(*)::int FROM liste_begeniler lb WHERE lb.liste_id = l.id) AS begeni, ' +
    '  true AS benim_begenim ' +
    'FROM liste_begeniler mb ' +
    'JOIN listeler l ON l.id = mb.liste_id ' +
    'JOIN kullanicilar k ON k.id = l.kullanici_id ' +
    'WHERE mb.kullanici_id = $1 AND l.gizli = false ' +
    'ORDER BY mb.olusturma DESC LIMIT $2 OFFSET $3',
    [ben, limit, atla]
  );

  const listeler = await kartlariKur(r.rows);

  const top = await sorgu(
    'SELECT COUNT(*)::int AS n FROM liste_begeniler mb ' +
    'JOIN listeler l ON l.id = mb.liste_id ' +
    'WHERE mb.kullanici_id = $1 AND l.gizli = false',
    [ben]
  );

  res.json({
    listeler: listeler,
    toplam: top.rows[0].n,
    sayfa: sayfa,
    limit: limit,
  });
}

module.exports = {
  listelerim: listelerim,
  listeOlustur: listeOlustur,
  listeGetir: listeGetir,
  listeGuncelle: listeGuncelle,
  listeSil: listeSil,
  filmEkle: filmEkle,
  filmCikar: filmCikar,
  siraGuncelle: siraGuncelle,
  kesfet: kesfet,
  begeniDegistir: begeniDegistir,
  kullaniciListeleri: kullaniciListeleri,
  begendigimListeler: begendigimListeler,
};

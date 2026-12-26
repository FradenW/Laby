// ═══════════════════════════════════════════════════════════════════
//  oyun-detay.js  —  DÜZELTİLMİŞ TAM VERSİYON
//
//  DÜZELTME 1: İç içe DOMContentLoaded kaldırıldı
//              → Oyuncular artık tüm oyunlar için çalışıyor
//  DÜZELTME 2: Etiket URL'leri düzeltildi
//              ESKİ: slugify(tema) + ".html"   →  "klostrofobi.html"  ✗
//              YENİ: "kategoriler.html?tur=" + slug →  "kategoriler.html?tur=klostrofobi" ✓
// ═══════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  VERİ KATMANI (16 Ekim 2026 — mobil hız)
//
//  ÖNCE: bu dosya doğrudan `FILM_KUTUPHANESI` (tam veriler.js, 3.5 MB
//  transfer) üzerinden çalışıyordu. Artık `oyun-veri.js` önce iki küçük
//  parçayı çeker (bu film ~1 KB + oyuncu foto eşlemesi ~35 KB) ve
//  `window.FILM_KUTUPHANESI` / `window.OYUNCU_KUTUPHANESI`'ni KURAR; biz
//  yalnızca o hazır olana kadar bekleriz. Sunucu yoksa `oyun-veri.js`
//  `FILM_VERI_HAZIR=false` bırakır ve sayfa ESKİ davranışa döner
//  (oyun-detay.js-in veriler.js'i kendi çekme yolu).
// ══════════════════════════════════════════════════════════════════════
// Bu oyunun TAM kaydını döndürür.
//   - Öncelik: `window.FILM_DETAY` (oyun-veri.js, /api/film/<id> — ~1 KB)
//   - Yedek  : FILM_KUTUPHANESI içinde arama (sunucu eskiyse/geliştirmede)
function buOyunuBul(id) {
    if (window.FILM_DETAY && window.FILM_DETAY.id === id) return window.FILM_DETAY;
    if (typeof FILM_KUTUPHANESI !== 'undefined' && FILM_KUTUPHANESI.length) {
        var f = FILM_KUTUPHANESI.find(function (x) { return x.id === id; });
        if (f) return f;
    }
    return null;
}

function filmDetayBaslat() {
    document.dispatchEvent(new Event('film-detay-hazir'));
}

// Veri katmanı sözü varsa bekle; yoksa hemen başlat.
(function () {
    var soz = window.FILM_HAZIR;
    if (soz && typeof soz.then === 'function') {
        soz.then(function () { filmDetayBaslat(); })
           .catch(function () {
               // oyun-veri.js başarısız oldu. İki durum olabilir:
               //   (a) API yok -> oyun-veri.js `veriler.js`'i yükledi; o
               //       dosya bitince buraya düşeriz ve global hazırdır.
               //   (b) gerçekten film yok.
               // İki durumda da elimizde bir veri kaynağı varsa başlat;
               // yoksa bir tık bekle (yedek dosya hâlâ iniyor olabilir).
               if (typeof FILM_KUTUPHANESI !== 'undefined' && FILM_KUTUPHANESI.length) {
                   filmDetayBaslat();
               } else {
                   var deneme = 0;
                   var bekle = setInterval(function () {
                       deneme++;
                       if (typeof FILM_KUTUPHANESI !== 'undefined' && FILM_KUTUPHANESI.length) {
                           clearInterval(bekle); filmDetayBaslat();
                       } else if (deneme > 40) {   // ~8 sn
                           clearInterval(bekle); filmDetayBaslat();
                       }
                   }, 200);
               }
           });
    } else {
        filmDetayBaslat();
    }
})();

document.addEventListener("film-detay-hazir", () => {

    // ── Türkçe karakter destekli slug üretici (kategoriler.html ile birebir) ──
    const TUR_ESLE = {
        'ryo': 'rol-yapma',
        'rpg': 'rol-yapma',
        'bagimsiz-yapimci': 'bagimsiz',
        'devasa-cok-oyunculu': 'cok-oyunculu',
        'oynamasi-ucretsiz': 'ucretsiz',
        'hikaye': 'hikaye-odakli',
        'anlati': 'hikaye-odakli',
        'postapokaliptik': 'post-apokaliptik',
        'soulsbenzeri': 'souls'
    };
    function slugify(text) {
        const trMapping = {
            'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i',
            'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u',
            'â': 'a', 'Â': 'a', 'î': 'i', 'Î': 'i', 'û': 'u', 'Û': 'u'
        };
        const s = String(text || '').replace(/^#+/, '').trim()
            .split('').map(l => trMapping[l] || l).join('')
            .toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
        return TUR_ESLE[s] || s;
    }

    // ── URL'den film ID'sini oku ────────────────────────────────────────
    const filmId = new URLSearchParams(window.location.search).get('id');
    if (!filmId) return;

    const film = buOyunuBul(filmId);
    if (!film) return;

    // ── Analiz metnini ayri dosyadan tamamla ────────────────────────────
    // NEDEN: Analiz metinleri (163 KB) veriler.js'ten cikarilip
    // veriler-analiz.js'e tasindi; boylece liste sayfalari bu yuku
    // indirmiyor. Burada, analizi gosterecek sayfada geri birlestiriyoruz.
    //
    // Geriye uyumluluk: eski kayitlarda analiz hala veriler.js icinde
    // olabilir (veriler.js elle duzenlenirse). O yuzden once film.analiz'e
    // bakilir.
    //
    // ⚠️ TEMBEL ANALİZ (1 Ekim 2026). `veriler-analiz.js` (204 KB brotli)
    // artik SAYFA ACILISINDA YUKLENMEZ — burada yalnizca film.analiz bos
    // oldugu BILINIR. Metin, kullanici spoiler butonuna bastiginda
    // `TembelVeri.yukle` ile indirilir (bkz. analizKur asagisi).
    // Olcum: film-detay FCP 4656 ms idi; JS agirliginin en buyuk parcasi
    // bu dosyaydi ve ilk ekranda hic gerekmiyordu.
    var analizGerekli = !film.analiz;

    // ── Yardımcı: ID'ye göre innerText yaz ────────────────────────────
    function yaz(id, deger) {
        const el = document.getElementById(id);
        if (el) el.innerText = deger;
    }

    // ── Yardımcı: karşılaştırma anahtarı ──────────────────────────────
    // İki kullanıcısı var: ekibiKur() (oyuncu fotoğrafı eşleştirme) ve
    // benzeriKur() (film benzerliği). Tek kopya tutuluyor çünkü aynı
    // mantığın iki nüshası projede bir kez ayrışıp bakım borcu üretmişti
    // (bkz. aşağıdaki "slugify FONKSİYONU BURADA KULLANILAMAZ" notu).
    //
    // NEDEN sayfanın `slugify` FONKSİYONU KULLANILAMAZ: o fonksiyon
    // yalnızca Türkçe harfleri (ç ğ ı ö ş ü) çevirir; "Mélanie" ->
    // "melanie" olur ama "Toshirō" -> "toshirō" kalır (eşleşmez) ve daha
    // kötüsü Latin-dışı adlar için BOŞ STRING üretir: 山田五十鈴,
    // 木村拓哉, 三船敏郎 hepsi "" olup AYNI anahtara düşerdi — yani
    // yanlış kişinin fotoğrafı gösterilirdi. (Bu hata projede bir kez
    // yaşandı: bkz. oyuncu fotoğrafları hafızası, "slug() boş string"
    // vakası.) Ayrıca `slugify` 'İ' harfini da eşlemiyor (İzleyici ≠
    // Izleyici) — benzerlikte tema etiketlerinde bu harf geçebilir.
    // Bu yüzden aşağıdaki anahtar fonksiyonu üç iş yapar:
    //   1) Latin aksanlarını NFD ile ayırıp atar  (é ō ü á ...)
    //   2) Türkçe'ye özgü harfleri elle eşler       (ı İ ş ğ ...)
    //   3) Geriye harf kalmayan adlarda KOD NOKTASI kullanır
    //      (boş anahtar çakışmasını kesin olarak engeller)
    function adAnahtari(ad) {
        var tr = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g',
                   'ç': 'c', 'Ç': 'c', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u',
                   'â': 'a', 'î': 'i', 'û': 'u' };
        var s = String(ad).split('').map(function (c) { return tr[c] || c; }).join('');
        s = s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
        s = s.toLowerCase().replace(/[^a-z0-9]+/g, '');
        if (s) return s;
        // Latin harfi kalmadı (kanji, Kiril, Arapça...) -> kod noktası
        return 'u' + Array.from(String(ad)).map(function (c) {
            return c.codePointAt(0).toString(16);
        }).join('-');
    }

    // ── Yardımcı: yatay şerit kaydırma düğmeleri ─────────────────────
    // TAŞINDI (30 Eylül 2026): gövde artık `serit.js` içinde
    // (`window.Serit.kaydirmaKur`). Sebep: ana sayfaya "Yeni Oyunlar"
    // şeridi eklenince aynı mantığın ÜÇÜNCÜ nüshası doğacaktı; bu projede
    // kopya mantıklar bir kez ayrışmıştı (bkz. adAnahtari notu).
    // Davranış birebir aynı kaldı.
    //
    // Sayfa `serit.js`'i oyun-detay.js'ten ÖNCE yükler. Yüklenmezse
    // aşağıdaki boş fonksiyon devreye girer ve şerit yalnızca ok
    // düğmelerini kaybeder — sayfanın geri kalanı bozulmaz.
    var seritKaydirmaKur = (window.Serit && window.Serit.kaydirmaKur)
        ? window.Serit.kaydirmaKur
        : function () {};

    // ── Temel Alanlar ───────────────────────────────────────────────────
    yaz("film-adi",      film.ad);
    // Geliştirici adı meta satırında tıklanabilir (profil.html?isim=...)
    (function metaKur() {
        var el = document.getElementById('film-meta');
        if (!el) return;
        // Süre varsa yılın yanında gösterilir: "2019 • 133 dk • Geliştirici: ..."
        // YIL tıklanabilir: kategoriler.html?tur=yil-YYYY -> o yılın tüm oyunları.
        // Kullanıcı bir oyunu beğenip "aynı yıl ne çekilmiş" diye bakabilsin.
        if (Number.isFinite(Number(film.yil))) {
            var ya = document.createElement('a');
            ya.textContent = film.yil;
            ya.href = 'kategoriler.html?tur=yil-' + film.yil;
            ya.className = 'meta-yil';
            el.appendChild(ya);
        } else {
            el.appendChild(document.createTextNode(film.yil));
        }
        el.appendChild(document.createTextNode(
            (film.sure ? ' • ' + film.sure + ' dk' : '') + ' • Geliştirici: '
        ));
        if (film.yonetmen_adi && film.yonetmen_adi !== 'Bilinmiyor') {
            var a = document.createElement('a');
            a.textContent = film.yonetmen_adi;
            a.href = 'profil.html?isim=' + encodeURIComponent(film.yonetmen_adi);
            el.appendChild(a);
        } else {
            el.appendChild(document.createTextNode('Bilinmiyor'));
        }
    })();
    // Metacritic rozeti + oy sayısı (17 Ekim 2026). Oy yoksa yalnızca puan.
    // OyBicim yüklenmemişse (nadir) eski metne düşülür.
    var imdbMetni = (window.OyBicim && film.imdb)
        ? window.OyBicim.etiket(film).replace('Metacritic ', 'Metacritic: ')
        : (film.imdb ? `Metacritic: ${film.imdb}` : '');
    yaz("film-imdb",     imdbMetni);
    yaz("film-ozet",     film.ozet);

    // ── Oyuncular: küçük simetrik kartlar ───────────────────────────────
    // NOT: Geliştirici kartı KALDIRILDI — geliştirici zaten yukarıdaki meta
    // satırında tıklanabilir. Burası yalnızca oyuncular.
    //
    // ── OYUN TEMASI: BÖLÜM YAPISAL OLARAK DEĞİŞTİ ───────────────────────
    // SINEMA: film.oyuncular → KADRO. Her isim bir İNSAN; Vikipedi'den
    //         portre gelebiliyor, "rol" eşleşmesi anlamlı.
    // OYUN  : film.oyuncular → YAYINCI (şirket). Vikipedi'ye şirket adıyla
    //         gidilince ya logo ya ALAKASIZ bir yüz dönüyor; "V" harfi
    //         avatarı da bilgi vermiyor (yaşandı: Valve → tek harf "V").
    // ÇÖZÜM: Vikipedi sorgusunu KALDIR, kartı tek satırlık bir künye
    //         etiketine indir. Oyuncu fotoğrafı aramaya hiç gidilmez.
    (function ekibiKur() {
        var kutu = document.getElementById('film-ekip');
        if (!kutu) return;

        var oyuncuAdlari = (film.oyuncular || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        if (!oyuncuAdlari.length) return;

        var serit = document.createElement('div');
        serit.className = 'ekip-serit';

        // ── FOTOĞRAF EŞLEŞTİRME — TAM AD YETMİYOR ───────────────────
        // YAŞANAN HATA (25 Eylül 2026): burada `o.ad === ad` ile TAM
        // eşleşme aranıyordu. Ama kadro yazımı tutarsız:
        //     OYUNCU_KUTUPHANESI : "Sandra Huller"   (aksansız)
        //     film.oyuncular     : "Sandra Hüller"   (aksanlı)
        // İkisi aynı kişi olduğu halde eşleşmiyor, fotoğraf "yok"
        // sanılıp Wikipedia yedeğine düşülüyordu — o da çoğu zaman
        // bulamıyor, baş harf avatarı kalıyordu. Mevcut 685 yerel
        // fotoğrafın bir kısmı BOŞUNA kullanılmıyordu.
        //
        // ÇÖZÜM: sadeleştirilmiş ad üzerinden eşleştirme.
        // Karşılaştırma anahtarı `adAnahtari()` — gerekçesi ve neden
        // `slugify` kullanılamadığı oradaki yorumda anlatılmıştır.
        // (O fonksiyon bu IIFE'nin içinden dosya kapsamına taşındı
        //  çünkü benzeriKur() de aynı normalizasyona ihtiyaç duyuyor.)

        var fotoIndeks = null;
        try {
            if (typeof OYUNCU_KUTUPHANESI !== 'undefined') {
                fotoIndeks = Object.create(null);
                OYUNCU_KUTUPHANESI.forEach(function (o) {
                    var k = adAnahtari(o.ad);
                    if (fotoIndeks[k] === undefined) fotoIndeks[k] = o.resim;
                });
            }
        } catch (e) {}

        // ── 3 + DEVAMI (12 Ekim 2026) ─────────────────────────────────────
        // İlk 3 oyuncu ana şeritte (3 sütun); kalanlar ayrı bir 2 sütunlu
        // ızgarada, kapalı başlar. Düğme "Tümünü göster" / "Daha az göster"
        // arasında değişir (ödül kutusundaki desenle aynı).
        var ILK_SINIR = 3;
        var devamSerit = document.createElement('div');
        devamSerit.className = 'ekip-devam-serit';

        oyuncuAdlari.forEach(function (ad, sira) {
            var foto = null;
            try {
                if (fotoIndeks) foto = fotoIndeks[adAnahtari(ad)] || null;
            } catch (e) {}

            var a = document.createElement('a');
            a.className = 'ekip-kart';
            a.href = 'profil.html?isim=' + encodeURIComponent(ad);

            // ── YALNIZCA YEREL FOTOĞRAF (varsa) ──────────────────────────
            // Vikipedi'ye GİDİLMEZ (bkz. yukarıdaki not). Foto yoksa harf
            // avatarı yerine kart tamamen metin künyesi olarak çizilir —
            // tek harfli "V" kutusu bilgi vermiyordu.
            if (foto) {
                var img = document.createElement('img');
                img.className = 'ekip-foto';
                img.alt = ad;
                img.loading = 'lazy';
                img.onerror = function () { this.remove(); a.classList.add('ekip-fotosuz'); };
                img.src = foto;
                a.appendChild(img);
            } else {
                a.classList.add('ekip-fotosuz');
            }

            var alt = document.createElement('div');
            alt.className = 'ekip-alt';
            var adEl = document.createElement('div');
            adEl.className = 'ekip-isim';
            adEl.textContent = ad;
            alt.appendChild(adEl);
            var karakter = film.roller && film.roller[ad];
            if (karakter) {
                var kEl = document.createElement('div');
                kEl.className = 'ekip-karakter';
                kEl.textContent = '"' + karakter + '"';
                alt.appendChild(kEl);
            }
            a.appendChild(alt);
            // İlk 3 ana şeritte, kalanlar devam şeridinde (2 sütun)
            if (sira < ILK_SINIR) serit.appendChild(a);
            else devamSerit.appendChild(a);
        });

        var baslik = document.createElement('p');
        baslik.className = 'ekip-bolum-baslik';
        baslik.textContent = 'Yapımcı / Yayıncı';
        kutu.appendChild(baslik);
        kutu.appendChild(serit);

        // 3'ten fazla oyuncu varsa devam düğmesi
        if (oyuncuAdlari.length > ILK_SINIR) {
            kutu.appendChild(devamSerit);
            kutu.classList.add('ekip-daralt', 'ekip-kapali');

            var dugme = document.createElement('button');
            dugme.type = 'button';
            dugme.className = 'ekip-devam';
            var kalan = oyuncuAdlari.length - ILK_SINIR;
            dugme.textContent = 'Tümünü göster (' + kalan + ' yayıncı daha)';
            dugme.addEventListener('click', function () {
                var kapali = kutu.classList.toggle('ekip-kapali');
                dugme.textContent = kapali
                    ? 'Tümünü göster (' + kalan + ' yayıncı daha)'
                    : 'Daha az göster';
            });
            kutu.appendChild(dugme);
        }

        function wikiDene(imgEl, isim, i) {
            var adaylar = [isim, isim + ' (actor)', isim + ' (actress)'];
            if (i >= adaylar.length) return;
            fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(adaylar[i]))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) {
                if (d && d.thumbnail && d.thumbnail.source) {
                    imgEl.src = d.thumbnail.source;
                } else {
                    wikiDene(imgEl, isim, i + 1);
                }
            })
            .catch(function () { wikiDene(imgEl, isim, i + 1); });
        }
    })();

    // ── Kapak ───────────────────────────────────────────────────────────
    const elAfis = document.getElementById("film-afis");
    if (elAfis) {
        elAfis.alt = film.ad;
        // ONEMLI: onerror, src atanmadan ONCE baglanmali. Dosyasi olmayan afisler
        // handler baglanmadan hata verirse yedek mekanizma hic tetiklenmez.
        // ── OYUN TEMASI: VIKIPEDI YEDEGI KAPATILDI ───────────────────────
        // SINEMA: afis dosyasi yoksa Vikipedi sayfa ozeti denenirdi; film
        //         afisleri gercekten orada bulunuyor.
        // OYUN  : Steam kutuphane kapagi zaten `film.afis` icinde bir CDN
        //         adresidir; Vikipedi aramasi oyun adini "film" diye arayip
        //         ya ALAKASIZ bir sey ya da 404 donduruyordu (kartta kirik
        //         resim ikonu olarak gorundu).
        //         Yedek yalnizca CDN gercekten basarisiz olursa mantikli:
        //         ayni CDN'in yatay "capsule" gorseli (2:3 kutuya `cover`
        //         ile kirpilir, yine kapak gibi durur).
        elAfis.onerror = function() {
            // 1) Steam CDN yatay kapak: ayni appid, farkli gorsel.
            if (film.steamId && !this.dataset.capsuleDenendi) {
                this.dataset.capsuleDenendi = '1';
                this.src = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' +
                    film.steamId + '/header.jpg';
                return;
            }
            if (film.steamId && this.dataset.capsuleDenendi === '1') {
                this.dataset.capsuleDenendi = '2';
                this.src = 'https://cdn.cloudflare.steamstatic.com/steam/apps/' +
                    film.steamId + '/capsule_616x353.jpg';
                return;
            }
            // 2) Son care: gizle — kirik resim ikonu kalmasin.
            this.style.display = 'none';
        };
        // ⚠️ srcset + yüksek öncelik (5 Ekim 2026, mobil hız).
        // Detay kapaki sayfanın LCP öğesi; tembel yüklenmemeli, tersine
        // ÖNCELİKLİ olmalı. `_afis_varyant.js` küçük kopyaları üretir;
        // mobilde 200px, masaüstünde 500px iner (240px gösterim için).
                var ozelAfisYolu = (typeof window.__labyOzelPosterAl === 'function' && window.__labyOzelPosterAl(film.id)) || '';
        if (!ozelAfisYolu) { try { ozelAfisYolu = (JSON.parse(localStorage.getItem('laby_ozel_posterler_v1') || '{}'))[film.id] || ''; } catch (e) {} }
        var afisYolu = ozelAfisYolu || film.afis || '';
        elAfis.style.display = '';
        delete elAfis.dataset.capsuleDenendi;
        var mAfis = afisYolu.match(/^resimler\/([^/]+)$/);
        if (mAfis) {
            elAfis.srcset = 'resimler/w200/' + mAfis[1] + ' 200w, ' + afisYolu + ' 500w';
            elAfis.sizes = '(max-width:900px) 160px, 240px';
        } else {
            elAfis.removeAttribute('srcset');
            elAfis.removeAttribute('sizes');
        }
        try { elAfis.fetchPriority = 'high'; } catch (e) {}
        elAfis.loading = 'eager';
        elAfis.src = afisYolu;
    }

    // ── Fragman (Resmi HD YouTube Embed) ────────────────────────────────
    (function fragmaniKur() {
        var fragKutu = document.getElementById('fragman-alani');
        var iframe   = document.getElementById('film-fragman');
        var link     = document.getElementById('youtube-link');
        if (!fragKutu || !iframe) return;

        var ham = String(film.fragman || '').trim();
        var ytId = '';
        if (/^[a-zA-Z0-9_-]{11}$/.test(ham)) {
            ytId = ham;
        } else {
            var m = ham.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
            if (m) ytId = m[1];
        }
        if (!ytId) {
            fragKutu.style.display = 'block';
        var __ytKontrolId = ytId;
        // Canli YouTube oEmbed dogrulamasi: silinmis/engelli veya inceleme videosuysa "Fragman bulunamadi" goster
        if (typeof fetch === 'function' && location.protocol !== 'file:') {
            fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + __ytKontrolId) + '&format=json')
                .then(function (r) {
                    if (!r.ok) throw new Error('yt_kapali');
                    return r.json();
                })
                .then(function (j) {
                    var bas = String((j && j.title) || '').toLowerCase();
                    if (/inceleme|eleştiri|elestiri|review|react|ending explained|özet|analiz|neden izlemeli|puanladım/i.test(bas) &&
                        !/trailer|fragman|teaser|tanıtım|tanitim|gameplay|official|resmi/i.test(bas)) {
                        throw new Error('yt_yanlis');
                    }
                })
                .catch(function (err) {
                    if (err && (err.message === 'yt_kapali' || err.message === 'yt_yanlis')) {
                        fragKutu.innerHTML = '<div style="padding:18px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.16);color:#9ca3af;text-align:center;font-size:0.88rem;">🎬 Fragman bulunamadı.</div>';
                    }
                });
        }
            fragKutu.innerHTML = '<div style="padding:18px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.16);color:#9ca3af;text-align:center;font-size:0.88rem;">🎬 Fragman bulunamadı.</div>';
            return;
        }

        iframe.src = 'https://www.youtube.com/embed/' + ytId + '?rel=0&modestbranding=1';
        iframe.title = (film.ad || 'Oyun') + ' — Resmi Fragman';
        if (link) {
            link.href = 'https://www.youtube.com/watch?v=' + ytId;
        }
        fragKutu.style.display = 'block';
    })();

    // ── İkonik Klipler (Reels havuzu veriler-kesit.js ile tam senkron) ──
    (function ikonikKlipleriKur() {
        var kutu = document.getElementById('ikonik-klipler-alani');
        var serit = document.getElementById('film-ikonik-klipler');
        if (!kutu || !serit) return;
        if (typeof GUNUN_KESITLERI === 'undefined' || !Array.isArray(GUNUN_KESITLERI)) return;

        var klipler = GUNUN_KESITLERI.filter(function (k) { return k && k.id === film.id && k.yt; });
        if (!klipler.length) return;

        serit.innerHTML = '';

        function ytKapakYedek(imgEl, yt) {
            var adim = parseInt(imgEl.dataset.kapakAdim || '0', 10);
            if (adim === 0) {
                imgEl.dataset.kapakAdim = '1';
                imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/maxresdefault.jpg';
            } else if (adim === 1) {
                imgEl.dataset.kapakAdim = '2';
                imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/sddefault.jpg';
            } else if (adim === 2) {
                imgEl.dataset.kapakAdim = '3';
                imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/hqdefault.jpg';
            }
        }

        function klipModalAc(klip) {
            var modal = document.createElement('div');
            modal.className = 'klip-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-label', film.ad + ' — ' + (klip.sahne || 'İkonik Klip'));

            var kKutu = document.createElement('div');
            kKutu.className = 'klip-modal-kutu';

            var ust = document.createElement('div');
            ust.className = 'klip-modal-ust';
            var baslik = document.createElement('div');
            baslik.className = 'klip-modal-baslik';
            baslik.textContent = klip.s ? (film.ad + ' · Spoiler Korumalı Klip') : (klip.sahne || film.ad);
            var kapat = document.createElement('button');
            kapat.type = 'button';
            kapat.className = 'klip-modal-kapat';
            kapat.setAttribute('aria-label', 'Kapat');
            kapat.textContent = '✕';
            ust.appendChild(baslik);
            ust.appendChild(kapat);

            var sahne = document.createElement('div');
            sahne.className = 'klip-modal-sahne';

            function oynat() {
                sahne.innerHTML = '';
                baslik.textContent = klip.sahne || film.ad;
                var ifr = document.createElement('iframe');
                ifr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(klip.yt) +
                    '?autoplay=1&playsinline=1&rel=0&modestbranding=1&hl=tr';
                ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                ifr.allowFullscreen = true;
                sahne.appendChild(ifr);
            }

            if (klip.s) {
                var sp = document.createElement('div');
                sp.className = 'klip-modal-spoiler';
                var spYazi = document.createElement('p');
                spYazi.textContent = 'Bu klip oyunun önemli bir sürprizini içerebilir. Yine de izlemek istiyor musunuz?';
                var spBtn = document.createElement('button');
                spBtn.type = 'button';
                spBtn.textContent = 'Yine de İzle';
                spBtn.addEventListener('click', oynat);
                sp.appendChild(spYazi);
                sp.appendChild(spBtn);
                sahne.appendChild(sp);
            } else {
                oynat();
            }

            kKutu.appendChild(ust);
            kKutu.appendChild(sahne);
            modal.appendChild(kKutu);
            var kayitliScrollY = window.scrollY || document.documentElement.scrollTop || 0;
            document.documentElement.classList.add('klip-acik');
            document.body.classList.add('klip-acik');
            document.body.appendChild(modal);
            window.scrollTo(0, 0);

            function kapatFn() {
                if (modal.parentNode) modal.parentNode.removeChild(modal);
                document.documentElement.classList.remove('klip-acik');
                document.body.classList.remove('klip-acik');
                window.scrollTo(0, kayitliScrollY);
                document.removeEventListener('keydown', escFn);
            }
            function escFn(e) { if (e.key === 'Escape') kapatFn(); }

            kapat.addEventListener('click', kapatFn);
            modal.addEventListener('click', function (e) { if (e.target === modal) kapatFn(); });
            document.addEventListener('keydown', escFn);
        }

        klipler.forEach(function (k) {
            var kart = document.createElement('div');
            kart.className = 'klip-kart' + (k.s ? ' klip-spoiler' : '');
            kart.setAttribute('role', 'button');
            kart.tabIndex = 0;

            var kapak = document.createElement('div');
            kapak.className = 'klip-kapak';

            var img = document.createElement('img');
            img.alt = film.ad + ' — ' + (k.sahne || 'İkonik Klip');
            img.loading = 'lazy';
            img.dataset.kapakAdim = '0';
            img.onload = function () { if (this.naturalWidth && this.naturalWidth <= 120) ytKapakYedek(this, k.yt); };
            img.onerror = function () { ytKapakYedek(this, k.yt); };
            img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(k.yt) + '/oar2.jpg';
            kapak.appendChild(img);

            if (k.kaynak) {
                var rozet = document.createElement('span');
                rozet.className = 'klip-rozet';
                rozet.textContent = k.kaynak;
                kapak.appendChild(rozet);
            }
            if (k.s) {
                var spR = document.createElement('span');
                spR.className = 'klip-rozet klip-rozet-spoiler';
                spR.textContent = '⚠ Spoiler';
                kapak.appendChild(spR);
            }

            var playBtn = document.createElement('span');
            playBtn.className = 'klip-oynat';
            playBtn.setAttribute('aria-hidden', 'true');
            playBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
            kapak.appendChild(playBtn);

            var bilgi = document.createElement('div');
            bilgi.className = 'klip-bilgi';
            var baslik = document.createElement('p');
            baslik.className = 'klip-baslik';
            baslik.textContent = k.s ? 'Spoiler Korumalı Sahne' : (k.sahne || film.ad);
            bilgi.appendChild(baslik);
            if (!k.s && k.aciklama) {
                var ac = document.createElement('p');
                ac.className = 'klip-aciklama';
                ac.textContent = k.aciklama;
                bilgi.appendChild(ac);
            }

            kart.appendChild(kapak);
            kart.appendChild(bilgi);
            kart.addEventListener('click', function () { klipModalAc(k); });
            kart.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klipModalAc(k); }
            });
            serit.appendChild(kart);
        });

        kutu.style.display = 'block';
        seritKaydirmaKur(serit,
            document.getElementById('klip-geri'),
            document.getElementById('klip-ileri'), '.klip-kart', 14);
    })();

    // ── Oyundan Kareler ─────────────────────────────────────────────────
    // Kareler SUNUCU VEKILI ile gelir: /kare/<film-id>/k1.jpg -> R2.
    //
    // NEDEN: YouTube'un sundugu maxres1/2/3 kareleri cogu oyunda 640x480
    // cekilip 1280x720'ye buyutulur (bulanik) ve 4 kare videonun sabit
    // yuzdelerinden alindigi icin ayni sahneye duser. Bu kareler
    // _kare_uret.js ile fragmandan cikarilir: keskinlik + parlaklik +
    // kontrast esigini gecen, birbirinden farkli sahneler secilir.
    //
    // Yerel kare yoksa eski YouTube yontemine dusulur (geriye uyumluluk).
    // Kareler YATAY seritte gosterilir; alta kaymaz.
    (function kareleriYukle() {
        var kutu = document.getElementById('kareler-alani');
        var serit = document.getElementById('film-kareleri');
        if (!kutu || !serit) return;

        var KARE_SAYISI = 4;

        // ── 0) VERİDEN GELEN KARELER (29 Ekim 2026) ─────────────────────
        // GameLaby'de kareler artık sunucudaki dosyalardan DEĞİL, doğrudan
        // kayıt içindeki `kareler` dizisinden gelir (_veri_uret.js, Steam
        // appdetails `screenshots` alanından üretir). CineLaby'deki
        // `/kare/<id>/k1.jpg` klasör deseni burada YOK; o yüzden önce bu
        // diziye bakılır. Dizi boşsa aşağıdaki dosya denemesi devreye girer
        // (geriye dönük uyumluluk: ileride statik kare eklenirse çalışır).
        if (film.kareler && film.kareler.length) {
            ciz(film.kareler.map(function (u) { return { url: u }; }));
            return;
        }

        // ── 1) Yerel kareleri dene ──────────────────────────────────────
        // Dosya yoksa onerror tetiklenir; hepsi bittiginde bolum GIZLENIR.
        // YouTube karelerine DUSULMEZ: onlar 640x480'den buyutulmus bulanik
        // goruntuler ve ayni sahneye dusuyor. Kural: kaliteli kare yoksa
        // hic gosterme.
        // ⚠️ KARELER KAYDIRINCA YÜKLENİR (1 Ekim 2026, mobil hız).
        // ESKİ: `resim.src = k.url` — `loading="lazy"` olsa da tarayıcı
        // görseli hemen çözüyordu (Chrome lazy eşiği geniş). 4 kare
        // ~653 KB olduğu için ilk yükleme ağırlaşıyordu.
        // YENİ: `data-src` + IntersectionObserver (kartlar.js:44-80 ile
        // AYNI desen, rootMargin mobil 350px / masaüstü 600px).
        // ⚠️ BÖLÜMÜN KENDİSİ GÖZLEMLENİR, TEK TEK GÖRSELLER DEĞİL.
        // NEDEN: ilk denemede her `<img>` ayrı gözlemlendi ve `rootMargin`
        // 350/600px idi. Ama kare şeridi kaydırılabilir bir kapsayıcı
        // olduğu için görsellerin genişliği kapsayıcıdan büyük; Chrome
        // hepsini "kesişiyor" sayıp ANINDA yükledi (ölçüldü: kaydırmadan
        // 4 istek gitti). Çözüm: gözlemciyi ŞERİDE değil, BÖLÜM
        // KONTEYNERİNE (`#kareler-alani`) bağlamak ve `rootMargin`i
        // 0 yapmak — bölüm gerçekten ekrana girince yükle.
        var kareGozlemci = null;
        if ('IntersectionObserver' in window) {
            kareGozlemci = new IntersectionObserver(function (girisler) {
                if (!girisler[0].isIntersecting) return;
                kareGozlemci.disconnect();
                var bekleyenler = serit.querySelectorAll('img[data-src]');
                for (var i = 0; i < bekleyenler.length; i++) {
                    bekleyenler[i].src = bekleyenler[i].dataset.src;
                }
            });
        }

        if (film.id) {
            // ⚠️ VARLIK KONTROLÜ KALDIRILDI (1 Ekim 2026, mobil hız).
            // ESKİ DAVRANIŞ: her kare için `new Image(); d.src = yol` ile
            // ÖN YÜKLEME yapılıp `naturalWidth >= 800` kontrol ediliyordu.
            // Bu, 4 karenin TAMAMINI (ölçüm: ~653 KB) sayfa açılışında
            // indiriyordu — oysa bölüm ekranın çok altında ve kullanıcı
            // belki hiç kaydırmayacak.
            //
            // Dosya adları SABİT (`k1.jpg`..`k4.jpg`) ve kareler
            // `_kare_oto.js` ile üretilirken hep 4'lü yazılır. Yani
            // "var mı" sorusunu indirip ölçmeye gerek yok: kare
            // `ciz()` içinde `data-src` ile kurulur ve kullanıcı bölüme
            // KAYDIRINCA yüklenir. Kare yoksa `onerror` bölümü gizler
            // (eski davranış korunur).
            // ⚠️ KARELER ARTIK R2'DEN, SUNUCU VEKILI UZERINDEN GELIR
            // (11 Ekim 2026). Kareler git'ten cikarilip R2'ye tasindi; depo
            // 3.6 GB -> ~1 MB oldu. r2.dev genel URL'i Turkiye'de bloklu
            // oldugu icin dogrudan R2'ye gidilemez: `/kare/<film>/k1.jpg`
            // istegi sunucuya gider, sunucu imzali istekle R2'den cekip
            // aktarir. Bkz. sunucu/kare.js.
            var yerel = [];
            for (var q = 0; q < KARE_SAYISI; q++) {
                yerel.push('kare/' + film.id + '/k' + (q + 1) + '.jpg');
            }
            ciz(yerel.map(function (u) { return { url: u }; }));
            return;
        }
        kutu.style.display = 'none';

        // Karelerin kaçı yüklendi? Hiçbiri yüklenmezse BÖLÜMÜ komple gizle
        // (başlık "Oyundan Kareler" boş şeritle kalmasın — ~39 oyunda
        // sahne bulunamıyor; işaret klasörü var ama k1..k4 yok → 404).
        var yuklenen = 0, hatali = 0, toplam = 0;
        function bolumGizle() {
            if (toplam && hatali >= toplam && !yuklenen) {
                kutu.style.display = 'none';
            }
        }

        function ciz(liste) {
            serit.innerHTML = '';
            toplam = liste.length; yuklenen = 0; hatali = 0;
            liste.forEach(function (k) {
                var kare = document.createElement('div');
                kare.className = 'kare-kutu';

                var resim = document.createElement('img');
                resim.alt = film.ad + ' — oyun karesi';
                resim.onload = function () { this.classList.add('yuklendi'); yuklenen++; };
                resim.onerror = function () {
                    // Kare gerçekten yoksa kutusunu gizle (bölüm boş kalmasın)
                    this.style.display = 'none';
                    hatali++; bolumGizle();
                };
                if (kareGozlemci) {
                    resim.dataset.src = k.url;   // bölüm görününce src'ye taşınır
                } else {
                    resim.src = k.url;           // gözlemci yoksa (eski tarayıcı)
                }

                kare.appendChild(resim);
                kare.addEventListener('click', function () { buyut(k.url, film.ad); });
                serit.appendChild(kare);
            });
            kutu.style.display = 'block';
            // Gözlemci EN SON bağlanır: elemanlar DOM'a girdikten ve
            // görünür olduktan sonra. (Aksi halde `display:none` halinde
            // gözlem kurulur, açılınca hepsi anında yüklenir.)
            if (kareGozlemci) kareGozlemci.observe(kutu);
            seritKaydirmaKur(serit,
                document.getElementById('kare-geri'),
                document.getElementById('kare-ileri'), '.kare-kutu', 12);
        }

        // ── Buyutme (lightbox) ───────────────────────────────────────────
        function buyut(url, baslik) {
            var katman = document.createElement('div');
            katman.className = 'kare-buyutme';
            katman.setAttribute('role', 'dialog');
            katman.setAttribute('aria-label', baslik + ' oyun karesi');

            var buyuk = document.createElement('img');
            buyuk.src = url;
            buyuk.alt = baslik + ' — oyun karesi';

            var kapat = document.createElement('span');
            kapat.className = 'kare-buyutme-kapat';
            kapat.textContent = '×';
            kapat.setAttribute('aria-label', 'Kapat');

            katman.appendChild(buyuk);
            katman.appendChild(kapat);
            document.body.appendChild(katman);

            requestAnimationFrame(function () { katman.classList.add('acik'); });

            function kapatFn() {
                katman.classList.remove('acik');
                setTimeout(function () {
                    if (katman.parentNode) katman.parentNode.removeChild(katman);
                }, 300);
                document.removeEventListener('keydown', escFn);
            }
            function escFn(e) { if (e.key === 'Escape') kapatFn(); }

            katman.addEventListener('click', kapatFn);
            document.addEventListener('keydown', escFn);
        }
    })();

    // ── Nereden Oynanır ────────────────────────────────────────────────
    // SINEMA SÜRÜMÜNDE "Nereden İzlenir?" idi: platform rozetleri + JustWatch.
    // OYUN karşılığı: mağaza rozetleri + Steam/istore araması.
    //
    // DÜRÜSTLÜK KURALI (korundu): bir oyunun hangi mağazada, hangi fiyatla
    // satıldığını BİLMİYORUZ — bölge, indirim ve platform desteği değişir.
    // Bu yüzden "Steam'de %50 indirimde" gibi iddia YAZILMAZ. Yalnızca:
    //   a) veride url'si OLAN mağaza kayıtları (bizim eklediğimiz, kesin)
    //   b) resmî mağaza sayfasına giden ARAYÜZ bağlantıları
    // verilir. JustWatch film/streaming servisi olduğu için KALDIRILDI;
    // yerine Steam araması geldi.
    (function izlemeyiKur() {
        var alan = document.getElementById('izle-alani');
        var rozetKutu = document.getElementById('izle-rozetler');
        var linkKutu = document.getElementById('izle-linkler');
        var altYazi = document.getElementById('izle-alt-yazi');
        if (!alan || !rozetKutu || !linkKutu) return;

        var temizAd = String(film.ad || '').trim();
        var adSorgu = encodeURIComponent(temizAd);
        var tamSorgu = encodeURIComponent(temizAd + (film.yil ? ' ' + film.yil : ''));

        // Doğrudan Steam sayfası bağlantısı varsa (veriler.js / vizyon steamId) sakla
        var dogrudanSteamUrl = null;
        if (Array.isArray(film.izle)) {
            film.izle.forEach(function (p) {
                if (p && p.url && /steampowered\.com/i.test(p.url) && !dogrudanSteamUrl) {
                    dogrudanSteamUrl = p.url;
                }
            });
        }
        if (!dogrudanSteamUrl && film.steamId) {
            dogrudanSteamUrl = 'https://store.steampowered.com/app/' + film.steamId + '/';
        }

        var PLATFORM_META = {
            steam:       { etiket: "Steam'de Oyna",           logo: 'resimler/platformlar/steam.svg',       url: function () { return dogrudanSteamUrl || ('https://store.steampowered.com/search/?term=' + adSorgu); } },
            epic:        { etiket: "Epic Games'te Oyna",      logo: 'resimler/platformlar/epic.svg',        url: function () { return 'https://store.epicgames.com/tr/browse?q=' + adSorgu + '&sortBy=relevancy'; } },
            playstation: { etiket: "PlayStation'da Oyna",     logo: 'resimler/platformlar/playstation.svg', url: function () { return 'https://store.playstation.com/tr-tr/search/' + adSorgu; } },
            psp:         { etiket: "PSP Klasik",              logo: 'resimler/platformlar/psp.svg',         url: function () { return 'platform.html?id=psp'; } },
            android:     { etiket: "Android'de Oyna",         logo: 'resimler/platformlar/android.svg',     url: function () { return 'https://play.google.com/store/search?q=' + adSorgu + '&c=apps'; } },
            xbox:        { etiket: "Xbox'ta Oyna",            logo: 'resimler/platformlar/xbox.svg',        url: function () { return 'https://www.xbox.com/tr-TR/Search/Results?q=' + adSorgu; } },
            ea:          { etiket: "EA App'te Oyna",          logo: 'resimler/platformlar/ea.svg',          url: function () { return 'https://www.ea.com/games/library?search=' + adSorgu; } },
            ubisoft:     { etiket: "Ubisoft Connect'te Oyna", logo: 'resimler/platformlar/ubisoft.svg',     url: function () { return 'https://store.ubisoft.com/tr/search?q=' + adSorgu; } },
            gog:         { etiket: "GOG'da Oyna",             logo: 'resimler/platformlar/gog.svg',         url: function () { return 'https://www.gog.com/en/games?query=' + adSorgu; } },
            nintendo:    { etiket: "Nintendo'da Oyna",        logo: 'resimler/platformlar/nintendo.svg',    url: function () { return 'https://www.nintendo.com/us/search/#q=' + adSorgu + '&p=1&cat=gme'; } },
            rockstar:    { etiket: "Rockstar Games'te Oyna",  logo: 'resimler/platformlar/rockstar.svg',    url: function () { return 'https://store.rockstargames.com/search?query=' + adSorgu; } },
            battlenet:   { etiket: "Battle.net'te Oyna",      logo: 'resimler/platformlar/battlenet.svg',   url: function () { return 'https://eu.shop.battle.net/en-us/search?q=' + adSorgu; } }
        };
        var SIRA = ['steam', 'epic', 'playstation', 'psp', 'xbox', 'ea', 'ubisoft', 'gog', 'nintendo', 'android', 'rockstar', 'battlenet'];

        // 1) Oyunun bulunduğu tüm platformları veriler-platform.js + film.izle'den topla
        var bulunanlar = [];
        var eklenen = {};
        function ekle(pid) {
            if (!PLATFORM_META[pid] || eklenen[pid]) return;
            eklenen[pid] = 1;
            bulunanlar.push(pid);
        }

        if (typeof PLATFORM_ICERIK !== 'undefined' && PLATFORM_ICERIK && film.id) {
            SIRA.forEach(function (pid) {
                var liste = PLATFORM_ICERIK[pid];
                if (Array.isArray(liste) && liste.indexOf(film.id) >= 0) ekle(pid);
            });
        }

        // film.izle kayitlarindaki platformlari da esle (yeni/dinamik oyunlar dahil)
        if (Array.isArray(film.izle)) {
            film.izle.forEach(function (p) {
                var ad = String((p && p.ad) || '');
                if (/steam/i.test(ad)) ekle('steam');
                else if (/epic/i.test(ad)) ekle('epic');
                else if (/playstation/i.test(ad)) ekle('playstation');
                else if (/\bpsp\b/i.test(ad)) ekle('psp');
                else if (/android|google play/i.test(ad)) ekle('android');
                else if (/xbox/i.test(ad)) ekle('xbox');
                else if (/\bea\b|ea app/i.test(ad)) ekle('ea');
                else if (/ubisoft/i.test(ad)) ekle('ubisoft');
                else if (/\bgog\b/i.test(ad)) ekle('gog');
                else if (/nintendo|switch/i.test(ad)) ekle('nintendo');
                else if (/rockstar/i.test(ad)) ekle('rockstar');
                else if (/battle\.?net/i.test(ad)) ekle('battlenet');
            });
        }

        // Canlı vizyon / henüz PLATFORM_ICERIK'te olmayan yeni oyunlar için eşleme
        if (!bulunanlar.length) {
            var metin = temizAd + ' ' + String(film.yonetmen_adi || '') + ' ' + String(film.oyuncular || '');
            if (dogrudanSteamUrl || /^steam-/.test(String(film.id || ''))) ekle('steam');
            if (/grand theft auto|\bgta\b|rockstar|red dead/i.test(metin)) { ekle('playstation'); ekle('xbox'); ekle('rockstar'); }
            if (/playstation|sony|ps5/i.test(metin)) ekle('playstation');
            if (/xbox|microsoft|bethesda/i.test(metin)) ekle('xbox');
            if (/ubisoft|assassin/i.test(metin)) ekle('ubisoft');
            if (/electronic arts|\bea\b|battlefield|fc 2/i.test(metin)) ekle('ea');
            if (/nintendo|zelda|mario|pokemon|metroid/i.test(metin)) ekle('nintendo');
        } else if (dogrudanSteamUrl && !eklenen.steam) {
            ekle('steam');
        }

        rozetKutu.innerHTML = '';
        var rozetVar = false;
        var rozetElemanlari = {};

        function fiyatKutusuCiz(kap, pFiyat) {
            kap.innerHTML = '';
            if (!pFiyat || !pFiyat.f) {
                var mg = document.createElement('span');
                mg.className = 'izle-fiyat-magaza';
                mg.textContent = 'Mağazada Gör ↗';
                kap.appendChild(mg);
                return;
            }
            if (pFiyat.i && pFiyat.i > 0) {
                var et = document.createElement('span');
                et.className = 'izle-indirim-etiket';
                et.textContent = 'İNDİRİMDE -%' + pFiyat.i;
                kap.appendChild(et);
                if (pFiyat.e) {
                    var eski = document.createElement('s');
                    eski.className = 'izle-fiyat-eski';
                    eski.textContent = pFiyat.e;
                    kap.appendChild(eski);
                }
                var yeni = document.createElement('span');
                yeni.className = 'izle-fiyat-yeni';
                yeni.textContent = pFiyat.f;
                kap.appendChild(yeni);
            } else if (pFiyat.f === 'Ücretsiz') {
                var u = document.createElement('span');
                u.className = 'izle-fiyat-ucretsiz';
                u.textContent = 'Ücretsiz';
                kap.appendChild(u);
            } else {
                var n = document.createElement('span');
                n.className = 'izle-fiyat-normal';
                n.textContent = pFiyat.f;
                kap.appendChild(n);
            }
        }

        var baslangicFiyatlar = (typeof OYUN_FIYATLARI !== 'undefined' && OYUN_FIYATLARI && OYUN_FIYATLARI.fiyatlar && OYUN_FIYATLARI.fiyatlar[film.id]) || {};

        bulunanlar.forEach(function (pid) {
            var m = PLATFORM_META[pid];
            var a = document.createElement('a');
            a.className = 'izle-rozet';
            a.href = m.url();
            if (pid !== 'psp') { a.target = '_blank'; a.rel = 'noopener'; }

            var sol = document.createElement('span');
            sol.className = 'izle-rozet-sol';
            var img = document.createElement('img');
            img.src = m.logo;
            img.alt = '';
            sol.appendChild(img);
            sol.appendChild(document.createTextNode(m.etiket));
            a.appendChild(sol);

            var sag = document.createElement('span');
            sag.className = 'izle-rozet-sag';
            fiyatKutusuCiz(sag, baslangicFiyatlar[pid]);
            a.appendChild(sag);

            rozetElemanlari[pid] = sag;
            rozetKutu.appendChild(a);
            rozetVar = true;
        });

        // Sunucudan canli guncel fiyati sessizce senkronize et (ozellikle yeni cikan oyunlar)
        if (typeof fetch === 'function' && location.protocol !== 'file:' && film.id) {
            fetch('/api/fiyat/' + encodeURIComponent(film.id), { credentials: 'same-origin' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (d) {
                    if (!d || !d.fiyatlar) return;
                    Object.keys(d.fiyatlar).forEach(function (pid) {
                        if (rozetElemanlari[pid]) fiyatKutusuCiz(rozetElemanlari[pid], d.fiyatlar[pid]);
                    });
                })
                .catch(function () {});
        }

        // Veride ekstra özel mağaza kaydı varsa (ör. bilinen 12 platform dışında) ekle
        if (Array.isArray(film.izle)) {
            film.izle.forEach(function (p) {
                if (!p || !p.ad || !p.url) return;
                if (p.tip === 'bilgi') return;
                if (/steam|epic|playstation|psp|android|google play|xbox|ea app|ubisoft|gog|nintendo|rockstar|battle\.?net/i.test(p.ad)) return;
                var a = document.createElement('a');
                a.className = 'izle-rozet';
                a.textContent = /^pc klasik$/i.test(p.ad) ? "PC'de Oyna" : (p.tip === 'kiralik' ? p.ad + ' (Kirala)' : p.ad + "'de Aç");
                a.href = p.url;
                a.target = '_blank';
                a.rel = 'noopener';
                rozetKutu.appendChild(a);
                rozetVar = true;
            });
        }
        rozetKutu.style.display = rozetVar ? 'flex' : 'none';

        // 2) Genel arama bağlantısı
        var baglantilar = [];
        if (!eklenen.steam) {
            baglantilar.push({ ad: "Steam'de Ara", ikon: 'arama', url: 'https://store.steampowered.com/search/?term=' + adSorgu });
        }
        baglantilar.push({ ad: "Google'da Ara", ikon: 'arama', url: 'https://www.google.com/search?q=' + tamSorgu + '+oyun+sat%C4%B1n+al' });
        linkKutu.innerHTML = '';
        baglantilar.forEach(function (b) {
            var a = document.createElement('a');
            a.className = 'izle-link';
            if (window.CMIkon) a.innerHTML = CMIkon.html(b.ikon, 15) + ' ';
            a.appendChild(document.createTextNode(b.ad));
            a.href = b.url;
            a.target = '_blank';
            a.rel = 'noopener';
            linkKutu.appendChild(a);
        });

        if (!rozetVar && altYazi) {
            altYazi.textContent = 'Bu oyunun mağaza durumu bölgeye ve indirime göre değişir; güncel fiyatları arama bağlantılarından kontrol edin.';
        }
        alan.style.display = 'block';
    })();

    // ── Oyun Türleri & Oynanış Etiketleri ───────────────────────────────
    // Önce oyunun ana türleri (`turler`, vurgulu rozet), ardından çakışmayan
    // oyun etiketleri (`temalar`) gösterilir; tümü kategoriler.html?tur=... açar.
    const temalarDiv = document.getElementById("film-temalar");
    if (temalarDiv) {
        temalarDiv.innerHTML = "";
        const gorulen = new Set();
        const TUR_AD_DUZELT = {
            'RYO': 'Rol Yapma',
            'Bağımsız Yapımcı': 'Bağımsız',
            'Devasa Çok Oyunculu': 'Çok Oyunculu',
            'Oynaması Ücretsiz': 'Ücretsiz'
        };
        (film.turler || []).forEach(tur => {
            const temizAd = TUR_AD_DUZELT[tur] || String(tur || '').trim();
            const sl = slugify(temizAd);
            if (!sl || sl === 'erken-erisim' || gorulen.has(sl)) return;
            gorulen.add(sl);
            const a = document.createElement("a");
            a.className = "tag tag-tur";
            a.innerText = temizAd;
            a.href = `kategoriler.html?tur=${sl}`;
            temalarDiv.appendChild(a);
        });
        (film.temalar || []).forEach(tema => {
            const sl = slugify(tema);
            if (!sl || gorulen.has(sl)) return;
            gorulen.add(sl);
            const a = document.createElement("a");
            a.className = "tag";
            a.innerText = String(tema).startsWith('#') ? tema : ('#' + tema);
            a.href = `kategoriler.html?tur=${sl}`;
            temalarDiv.appendChild(a);
        });
    }

    // ── Analiz Metni (spoiler korumalı) ─────────────────────────────────
    // Metin gizli başlar; okuyucu butona basarsa açılır. Analizi olmayan
    // oyunda uyarı kutusu da gizlenir (boş buton kalmasın).
    // (Analiz içinde <span class="tag"> öğesi varsa o da doğru yönlendirilir)
    const analizDiv = document.getElementById("film-analiz-metni");
    const uyariKutu = document.getElementById("spoiler-uyari");
    const uyariButon = document.getElementById("spoiler-buton");
    // ⚠️ SPOILER UYARISI FİLMİ ADIYLA SÖYLER (7 Ekim 2026).
    // Statik HTML genel metin taşır ("Bu analiz oyunun sürprizlerini…");
    // burada film adı yazılır ki kullanıcı NEYİN spoiler'ı olduğunu görsün.
    // (film.ad bu noktada hazır; sayfa başlığı da ondan besleniyor.)
    if (uyariKutu && film && film.ad) {
        var uyariP = uyariKutu.querySelector("p");
        if (uyariP) {
            uyariP.innerHTML =
                '<span class="cm-ikon-metin cm-ikon-uyari" data-ikon="uyari"></span> ' +
                '<strong>' + film.ad + '</strong> oyununun analizi ' +
                'sürprizlerini açık edebilir. Devam etmek istiyor musunuz?';
            // İkon span'ı sonradan basıldıysa ikonlar.js yeniden çizsin.
            if (window.CMIkon && typeof window.CMIkon.doldur === 'function') {
                window.CMIkon.doldur(uyariKutu);
            }
        }
    }
    if (analizDiv) {
        // Analiz verisi ilk ekranda YÜKLÜ DEĞİL (bkz. yukarıdaki not).
        // Bu yüzden "analiz var mı" sorusu dosya inmediği için
        // cevaplanamaz — butonu GÖSTERİRİZ ve veriyi butona basılınca
        // indiririz. Eski kayıtta film.analiz doluysa doğrudan yazılır.
        if (film.analiz) {
            analizDiv.innerHTML = film.analiz;
            if (uyariButon) {
                uyariButon.addEventListener("click", function () {
                    analizDiv.classList.remove("gizli");
                    if (uyariKutu) uyariKutu.style.display = "none";
                });
            }
        } else if (uyariButon && window.TembelVeri) {
            // TEMBEL YOL: butona basılınca dosya iner, sonra metin yazılır.
            // Buton metni yükleniyor durumunu göstersin (kullanıcı boş
            // butona iki kez basmasın).
            uyariButon.addEventListener("click", function () {
                var eskiMetin = uyariButon.textContent;
                uyariButon.disabled = true;
                uyariButon.textContent = 'Yükleniyor…';
                TembelVeri.yukle('veriler-analiz.js', function () {
                    uyariButon.disabled = false;
                    uyariButon.textContent = eskiMetin;
                    var metin = (typeof FilmAnalizi !== 'undefined') ? FilmAnalizi.al(film.id) : '';
                    if (!metin) {
                        // Analiz gerçekten yok — uyarı kutusunu kapat
                        if (uyariKutu) uyariKutu.style.display = 'none';
                        return;
                    }
                    analizDiv.innerHTML = metin;
                    analizDiv.classList.remove("gizli");
                    if (uyariKutu) uyariKutu.style.display = "none";
                });
            });
        } else if (uyariKutu) {
            // TembelVeri yok (script yüklenmedi): uyarı kutusunu gizle,
            // boş buton gösterme.
            uyariKutu.style.display = "none";
        }

        analizDiv.addEventListener("click", e => {
            if (e.target.classList.contains("tag")) {
                e.preventDefault();
                window.location.href = `kategoriler.html?tur=${slugify(e.target.textContent)}`;
            }
        });
    }

    // ── Benzer Oyunlar ──────────────────────────────────────────────────
    // Tür + tema + geliştirici + oyuncu ortaklığına göre puanlanan oyunlar
    // yatay şeritte gösterilir. Kartta yalnız kapak + ad + yıl var.
    //
    // NEDEN CLIENT-SIDE (ayrı bir veriler-benzer.js YOK):
    //   Hesap 427 film için ~30-50 ms sürüyor (ölçüldü) ve veriler.js
    //   zaten bu sayfada tam yüklü. Ayrı bir dosya üretmek yalnızca
    //   "bayat veri" riski eklerdi: bir oyunun teması düzeltildiğinde
    //   benzerlik, üretim betiği elle çalıştırılana kadar sessizce
    //   yanlış kalırdı. (Ödül/analiz verisinde ayrı dosya DOĞRU karardı
    //   çünkü o veri veriler.js'te YOKTU; burada veri zaten var,
    //   yalnızca ondan TÜRETİLİYOR.)
    //
    // AĞIRLIKLAR: tür 3, tema 2, geliştirici 3, oyuncu 1.
    //   Geliştirici 3: bir geliştiriciin oyun kataloğu en güçlü benzerlik
    //   sinyalidir (ölçüldü: The Lighthouse -> The Witch 18 puan).
    //   Oyuncu 1: kadro kesişimi zayıf sinyal — 5 kişilik kadroda
    //   tesadüfi örtüşme olabilir.
    //
    // ÇİFT SAYIM DÜZELTMESİ (kritik): 17 dizge hem turler hem temalar
    //   havuzunda (dram, korku, gerilim...). Ölçüldü: çiftlerin
    //   %42,6'sında AYNI dizge iki havuzda birden kesişiyor; düzeltilmezse
    //   o çift tek bir ortak özellikten 3+2=5 puan alır ve ağırlık 3
    //   katına şişer. Bu yüzden tema kesişiminden, tür kesişimiyle
    //   örtüşen dizgeler düşülür.
    // ── TEMBEL BAŞLATMA (16 Ekim 2026 — mobil hız) ─────────────────────
    // Benzer oyunlar kaynağı (`veriler-liste.js`, 1.17 MB) artık ilk ekranda
    // inmiyor. Bölüm ekrana yaklaşınca indirilir ve hesap bir kez çalışır.
    // Kaynak zaten hazırsa (eski davranış / liste sayfası) hemen kurulur.
    (function benzeriTembelKur() {
        var kutu = document.getElementById('benzer-alani');
        if (!kutu) return;
        var kuruldu = false;
        function kur() {
            if (kuruldu) return;
            kuruldu = true;
            benzeriKur();
        }
        if (typeof window.benzerKaynagiYukle !== 'function') { kur(); return; }
        // Kaynak zaten yüklüyse beklemeden kur
        if (window.FILM_BENZER_HAZIR) { kur(); return; }
        document.addEventListener('benzer-veri-hazir', kur, { once: true });

        // ⚠️ NEDEN KAYDIRMA DİNLEYİCİSİ (IntersectionObserver DEĞİL):
        // `#benzer-alani` oyunlar gelene kadar `display:none` (bkz. yukaridaki
        // "kutu.style.display = 'block'" satiri). `display:none` bir eleman
        // IntersectionObserver tarafından ASLA "kesişiyor" sayılmaz —
        // observer hiç tetiklenmez, kaynak hiç yüklenmez, bölüm boş kalır
        // (ölçüldü: benzerKart=0). Kaydırma olayı ise gizli elemandan
        // bağımsızdır: kullanıcı sayfayı kaydırınca ya da zaten sayfa kısaysa
        // ilk kontrol tetiklenir ve kaynak yüklenir.
        var yuklendi = false;
        function dene() {
            if (yuklendi) return;
            // Sayfanın altına yaklaşıldı mı? (bir ekran kala yükle)
            if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 900) {
                yuklendi = true;
                window.removeEventListener('scroll', dene);
                window.benzerKaynagiYukle();
            }
        }
        window.addEventListener('scroll', dene, { passive: true });
        window.addEventListener('resize', dene, { passive: true });
        // İlk kontrol (sayfa kısa olabilir / kullanıcı hiç kaydırmayabilir)
        setTimeout(dene, 1200);
    })();

    function benzeriKur() {
        var kutu  = document.getElementById('benzer-alani');
        var serit = document.getElementById('film-benzerleri');
        if (!kutu || !serit) return;

        var ESIK     = 5;    // ölçüm: bu eşikte 6 film boş kalıyor -> geri çekilme
        var EN_FAZLA = 15;   // 15. sıra puanı neredeyse her oyunda eşiğin üstünde
        var AGIRLIK  = { tur: 3, tema: 2, yonetmen: 3, oyuncu: 1 };

        // ── Anahtarları BİR KEZ üret ────────────────────────────────────
        // NEDEN önden: her karşılaştırmada yeniden normalize etmek aynı
        // işi 427x427 kez tekrarlardı.
        function anahtarListesi(dizi) {
            var c = [];
            for (var i = 0; i < (dizi || []).length; i++) {
                var k = adAnahtari(dizi[i]);
                if (k && c.indexOf(k) < 0) c.push(k);   // tekilleştir
            }
            return c;
        }

        // ── Nadirlik tablosu ────────────────────────────────────────────
        // Bir dizge kaç oyunda geçiyor? "Aynı tür" sebebi için EN AYIRT
        // EDİCİ olanı seçmek gerekiyor: Dram 327 oyunda var (neredeyse
        // bilgi taşımıyor), "Klostrofobi" ise 37 oyunda. Ölçüldü: bu
        // tablo olmadan sebeplerin %84'ü "Aynı tür -> Dram" çıkıyordu —
        // yani "ne açıdan benziyor" sorusunu yanıtlamıyordu.
        var nadirlik = Object.create(null);
        function nadirlikSay(liste) {
            for (var i = 0; i < liste.length; i++) {
                nadirlik[liste[i]] = (nadirlik[liste[i]] || 0) + 1;
            }
        }

        // ⚠️ KAYNAK: `veriler-liste.js` (tüm oyunların hafif küsuratı, 1.17 MB
        // ve TARAYICI ÖNBELLEĞİNDE) — tam `veriler.js` (3.5 MB) DEĞİL.
        // Benzerlik yalnızca tür/tema/geliştirici/oyuncu/ad/yıl alanlarını
        // okur; hepsi listede mevcut (doğrulandı). Eski davranış: 3.5 MB
        // indirip tek film sayfasında 427 film üzerinden hesap yapıyordu.
        var benzerKaynak = (typeof FILM_BENZER_KAYNAK !== 'undefined' && FILM_BENZER_KAYNAK.length)
            ? FILM_BENZER_KAYNAK
            : ((typeof window.FILM_KUTUPHANESI !== 'undefined' && window.FILM_KUTUPHANESI.length > 1)
                ? window.FILM_KUTUPHANESI : []);

        var kayitlar = [];
        for (var i = 0; i < benzerKaynak.length; i++) {
            var f = benzerKaynak[i];
            var kayit = {
                film: f,
                turler: anahtarListesi(f.turler),
                temalar: anahtarListesi(f.temalar),
                yonetmen: f.yonetmen_adi ? adAnahtari(f.yonetmen_adi) : '',
                oyuncular: anahtarListesi(String(f.oyuncular || '').split(','))
            };
            kayitlar.push(kayit);
            nadirlikSay(kayit.turler);
            nadirlikSay(kayit.temalar);
        }

        var hedef = null;
        for (var h = 0; h < kayitlar.length; h++) {
            if (kayitlar[h].film.id === film.id) { hedef = kayitlar[h]; break; }
        }
        // Dinamik yeni oyunlar (steam-* / mc-*) veriler-liste.js'te olmayabilir:
        // yine de benzer oyunlar onerilebilsin diye mevcut kayittan hedef kur.
        if (!hedef) {
            hedef = {
                film: film,
                turler: anahtarListesi(film.turler),
                temalar: anahtarListesi(film.temalar),
                yonetmen: film.yonetmen_adi ? adAnahtari(film.yonetmen_adi) : '',
                oyuncular: anahtarListesi(String(film.oyuncular || '').split(','))
            };
        }

        // ── Puanlama ────────────────────────────────────────────────────
        function kesisim(A, B) {
            var ortak = [];
            for (var i = 0; i < A.length; i++) {
                if (B.indexOf(A[i]) >= 0) ortak.push(A[i]);
            }
            return ortak;
        }

        function puanla(a, b) {
            var ortakTur = kesisim(a.turler, b.turler);
            var ortakTema = kesisim(a.temalar, b.temalar);

            // Aynı dizge hem türde hem temada varsa YALNIZ tür sayılır
            var cift = 0;
            for (var i = 0; i < ortakTema.length; i++) {
                if (ortakTur.indexOf(ortakTema[i]) >= 0) cift++;
            }

            var ayniYonetmen = !!(a.yonetmen && b.yonetmen && a.yonetmen === b.yonetmen);
            var ortakOyuncular = kesisim(a.oyuncular, b.oyuncular);

            var p = AGIRLIK.tur * ortakTur.length +
                    AGIRLIK.tema * (ortakTema.length - cift);
            if (ayniYonetmen) p += AGIRLIK.yonetmen;
            p += AGIRLIK.oyuncu * ortakOyuncular.length;

            return {
                puan: p,
                ortakTema: ortakTema.length,
                // Kart altında yazılacak sebep (bkz. sebepBul)
                ayniYonetmen: ayniYonetmen,
                ortakOyuncu: ortakOyuncular,
                ortakTur: ortakTur,
                ortakTemaListe: ortakTema
            };
        }

        // ── Benzerlik sebebi ────────────────────────────────────────────
        // Kartın altında "NEDEN benzer" yazar. TEK sebep seçilir: o çiftin
        // PUANINA EN ÇOK KATKI YAPAN. Katkı = ağırlık × adet:
        //     geliştirici 3 (tek kişi)
        //     tür      3 × ortak tür sayısı
        //     tema     2 × ortak tema sayısı
        //     oyuncu   1 × ortak oyuncu sayısı
        //
        // NEDEN PUANA GÖRE: sabit bir öncelik sırası (önce geliştirici, sonra
        // oyuncu...) kartın kendi puanıyla çelişebiliyordu — ör. 1 puanlık
        // ortak oyuncu, 3 puanlık ortak türden önce yazılabiliyordu. Puanı
        // en çok artıran sebebi yazmak "bu film NEDEN burada" sorusuna
        // kartın gerçek gerekçesiyle cevap verir.
        //
        // NEDEN TEK SEBEP: birden çok sebep alt alta yazılınca kartların
        // yüksekliği değişiyor ve şerit düzensiz görünüyordu.
        //
        // Dönen nesnede `etiket` (ör. "Aynı geliştirici") ve `deger`
        // (ör. "Robert Eggers") GÖRÜNÜR metindir; `href` tıklama
        // hedefidir. Adlar film verisinden gelir, anahtardan değil —
        // kullanıcı "Robert Eggers" görmeli, "roberteggers" değil.
        function sebepBul(s, adayKayit) {
            var enIyi = null, enIyiKatki = 0;

            function degerlendir(katki, sebep) {
                if (katki > enIyiKatki) { enIyiKatki = katki; enIyi = sebep; }
            }

            if (s.ayniYonetmen) {
                degerlendir(AGIRLIK.yonetmen, {
                    etiket: 'Aynı geliştirici',
                    deger: adayKayit.film.yonetmen_adi,
                    href: 'profil.html?isim=' + encodeURIComponent(adayKayit.film.yonetmen_adi)
                });
            }
            if (s.ortakOyuncu.length) {
                // Ortak oyuncunun GÖRÜNÜR adını bul (veri anahtar tutmuyor)
                var isim = ortakOyuncuAdi(s.ortakOyuncu[0], adayKayit.film);
                if (isim) {
                    degerlendir(AGIRLIK.oyuncu * s.ortakOyuncu.length, {
                        etiket: 'Aynı yayıncı',
                        deger: isim,
                        href: 'profil.html?isim=' + encodeURIComponent(isim)
                    });
                }
            }
            // Ortak tür/tema birden fazlaysa EN NADİR olanı yaz (en ayırt
            // edici). Ör. The Lighthouse + Pans Labyrinth ortak kategorileri
            // Dram ve Fantastik ise "Fantastik" yazar — "Dram" 327 oyunda
            // geçtiği için neredeyse hiçbir şey söylemez.
            if (s.ortakTur.length) {
                var tur = gercekAd(enNadir(s.ortakTur), adayKayit.film.turler);
                degerlendir(AGIRLIK.tur * s.ortakTur.length, {
                    etiket: 'Aynı tür',
                    deger: tur,
                    href: 'kategoriler.html?tur=' + slugify(tur)
                });
            }
            if (s.ortakTemaListe.length) {
                var tema = gercekAd(enNadir(s.ortakTemaListe), adayKayit.film.temalar);
                degerlendir(AGIRLIK.tema * s.ortakTemaListe.length, {
                    etiket: 'Aynı tema',
                    deger: tema,
                    href: 'kategoriler.html?tur=' + slugify(tema)
                });
            }
            return enIyi;
        }

        // Verilen anahtar listesinden oyunun EN NADİR özelliğini seçer
        // (kaç oyunda geçtiğine göre). Eşitlikte ilk gelen kalır.
        function enNadir(anahtarlar) {
            var enIyi = anahtarlar[0], enAz = Infinity;
            for (var i = 0; i < anahtarlar.length; i++) {
                var n = nadirlik[anahtarlar[i]] || 0;
                if (n < enAz) { enAz = n; enIyi = anahtarlar[i]; }
            }
            return enIyi;
        }

        // Normalize edilmiş anahtarı, film verisindeki GÖRÜNÜR karşılığına
        // çevirir (ör. 'roberteggers' -> 'Robert Eggers').
        function gercekAd(anahtar, liste) {
            for (var i = 0; i < (liste || []).length; i++) {
                if (adAnahtari(liste[i]) === anahtar) return liste[i];
            }
            return anahtar;   // beklenmedik durum: anahtarı göster
        }
        function ortakOyuncuAdi(anahtar, filmNesnesi) {
            var dizi = String(filmNesnesi.oyuncular || '').split(',');
            for (var i = 0; i < dizi.length; i++) {
                if (adAnahtari(dizi[i].trim()) === anahtar) return dizi[i].trim();
            }
            return '';
        }

        // ── Adayları topla ──────────────────────────────────────────────
        function adaylariTopla(esik) {
            var liste = [];
            for (var j = 0; j < kayitlar.length; j++) {
                var b = kayitlar[j];
                if (b === hedef) continue;                 // kendini önerme
                var s = puanla(hedef, b);
                if (s.puan >= esik) {
                    s.film = b.film;
                    s.kayit = b;      // sebepBul için (normalize anahtarlar)
                    s.yilFark = Math.abs(b.film.yil - film.yil);
                    liste.push(s);
                }
            }
            // Eşitlik sırası: puan -> ortak tema -> yıl yakınlığı -> Metacritic.
            // Metacritic son adım ZORUNLU: onsuz eşitlikte sıra keyfî olur ve
            // aynı film her yüklemede farklı sıralanır (bozuk görünür).
            liste.sort(function (x, y) {
                if (y.puan !== x.puan) return y.puan - x.puan;
                if (y.ortakTema !== x.ortakTema) return y.ortakTema - x.ortakTema;
                if (x.yilFark !== y.yilFark) return x.yilFark - y.yilFark;
                return (parseFloat(y.film.imdb) || 0) - (parseFloat(x.film.imdb) || 0);
            });
            return liste.slice(0, EN_FAZLA);
        }

        // Kademeli geri çekilme: eşik 5 tutmazsa 4, sonra 3.
        // Hiçbiri yoksa bölüm GİZLENİR (boş kutu göstermektense hiç yok).
        var adaylar = adaylariTopla(ESIK);
        if (!adaylar.length) adaylar = adaylariTopla(4);
        if (!adaylar.length) adaylar = adaylariTopla(3);
        if (!adaylar.length) { kutu.style.display = 'none'; return; }

        // ── Kartları bas ────────────────────────────────────────────────
        // Kapak src'si DOĞRUDAN atanır: afis-kuyruk.js bu sayfada yüklü
        // değil. 427/427 kapak dosyası diskte mevcut; yine de onerror'da
        // gizlenir ki kırık resim ikonu görünmesin.
        adaylar.forEach(function (s) {
            // KART <div>, FILM BAGLANTISI ic <a>: kartin tamami <a> olsaydi
            // alttaki sebep baglantisi ICI ICE <a> olurdu — HTML'de gecersiz
            // ve tarayicilar ic linki yok sayar.
            var kart = document.createElement('div');
            kart.className = 'benzer-kart';

            var filmLink = document.createElement('a');
            filmLink.className = 'benzer-baglanti';
            filmLink.href = 'oyun-detay.html?id=' + encodeURIComponent(s.film.id);
            filmLink.title = s.film.ad;

            var afisKap = document.createElement('div');
            afisKap.className = 'benzer-afis';

            var img = document.createElement('img');
            img.alt = s.film.ad + ' kapaki';
            img.loading = 'lazy';
            img.onload = function () { this.classList.add('yuklendi'); };
            img.onerror = function () { this.style.display = 'none'; };
            img.src = s.film.afis || '';
            afisKap.appendChild(img);

            var bilgi = document.createElement('div');
            bilgi.className = 'benzer-bilgi';

            var ad = document.createElement('h4');
            ad.className = 'benzer-ad';
            ad.textContent = s.film.ad;

            var yil = document.createElement('p');
            yil.className = 'benzer-yil';
            yil.textContent = s.film.yil;

            bilgi.appendChild(ad);
            bilgi.appendChild(yil);
            filmLink.appendChild(afisKap);
            filmLink.appendChild(bilgi);
            kart.appendChild(filmLink);

            // ── Benzerlik sebebi ────────────────────────────────────
            // "Aynı geliştirici" + tıklanabilir "Robert Eggers".
            // Değerin kendisi link: geliştirici/oyuncu -> profil sayfası,
            // tür/tema -> o türün listesi.
            var sebep = sebepBul(s, s.kayit);
            if (sebep) {
                var neden = document.createElement('div');
                neden.className = 'benzer-neden';

                var etiket = document.createElement('span');
                etiket.className = 'benzer-neden-etiket';
                etiket.textContent = sebep.etiket;

                var deger = document.createElement('a');
                deger.className = 'benzer-neden-deger';
                deger.href = sebep.href;
                deger.textContent = sebep.deger;
                deger.title = sebep.etiket + ': ' + sebep.deger;

                neden.appendChild(etiket);
                neden.appendChild(deger);
                kart.appendChild(neden);
            }

            serit.appendChild(kart);
        });

        kutu.style.display = 'block';
        seritKaydirmaKur(serit,
            document.getElementById('benzer-geri'),
            document.getElementById('benzer-ileri'), '.benzer-kart', 12);
    }   // ← benzeriKur sonu (artık tembel çağrılan isimli fonksiyon)

}); // ← film-detay-hazir tek dinleyici, iç içe değil ✓

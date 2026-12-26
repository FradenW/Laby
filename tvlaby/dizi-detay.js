// ═══════════════════════════════════════════════════════════════════
//  film-detay.js  —  DÜZELTİLMİŞ TAM VERSİYON
//
//  DÜZELTME 1: İç içe DOMContentLoaded kaldırıldı
//              → Oyuncular artık tüm filmler için çalışıyor
//  DÜZELTME 2: Etiket URL'leri düzeltildi
//              ESKİ: slugify(tema) + ".html"   →  "klostrofobi.html"  ✗
//              YENİ: "turler.html?tur=" + slug →  "turler.html?tur=klostrofobi" ✓
// ═══════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  VERİ KATMANI (16 Ekim 2026 — mobil hız)
//
//  ÖNCE: bu dosya doğrudan `FILM_KUTUPHANESI` (tam veriler.js, 3.5 MB
//  transfer) üzerinden çalışıyordu. Artık `film-veri.js` önce iki küçük
//  parçayı çeker (bu film ~1 KB + oyuncu foto eşlemesi ~35 KB) ve
//  `window.FILM_KUTUPHANESI` / `window.OYUNCU_KUTUPHANESI`'ni KURAR; biz
//  yalnızca o hazır olana kadar bekleriz. Sunucu yoksa `film-veri.js`
//  `FILM_VERI_HAZIR=false` bırakır ve sayfa ESKİ davranışa döner
//  (film-detay.js-in veriler.js'i kendi çekme yolu).
// ══════════════════════════════════════════════════════════════════════
// Bu filmin TAM kaydını döndürür.
//   - Öncelik: `window.FILM_DETAY` (film-veri.js, /api/film/<id> — ~1 KB)
//   - Yedek  : FILM_KUTUPHANESI içinde arama (sunucu eskiyse/geliştirmede)
function buFilmiBul(id) {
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
               // film-veri.js başarısız oldu. İki durum olabilir:
               //   (a) API yok -> film-veri.js `veriler.js`'i yükledi; o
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

    // ── Türkçe karakter destekli slug üretici ──────────────────────────
    function slugify(text) {
        const trMapping = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', ' ': '-' };
        return text.replace("#", "").trim().toLowerCase()
                   .split('').map(l => trMapping[l] || l).join('');
    }

    // ── URL'den dizi ID'sini oku ────────────────────────────────────────
    const filmId = new URLSearchParams(window.location.search).get('id');
    if (!filmId) return;

    const film = buFilmiBul(filmId);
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
    // (`window.Serit.kaydirmaKur`). Sebep: ana sayfaya "Yeni Diziler"
    // şeridi eklenince aynı mantığın ÜÇÜNCÜ nüshası doğacaktı; bu projede
    // kopya mantıklar bir kez ayrışmıştı (bkz. adAnahtari notu).
    // Davranış birebir aynı kaldı.
    //
    // Sayfa `serit.js`'i film-detay.js'ten ÖNCE yükler. Yüklenmezse
    // aşağıdaki boş fonksiyon devreye girer ve şerit yalnızca ok
    // düğmelerini kaybeder — sayfanın geri kalanı bozulmaz.
    var seritKaydirmaKur = (window.Serit && window.Serit.kaydirmaKur)
        ? window.Serit.kaydirmaKur
        : function () {};

    // ── Temel Alanlar ───────────────────────────────────────────────────
    yaz("film-adi",      film.ad);
    // Yönetmen adı meta satırında tıklanabilir (profil.html?isim=...)
    (function metaKur() {
        var el = document.getElementById('film-meta');
        if (!el) return;
        // Süre varsa yılın yanında gösterilir: "2019 • 133 dk • Yaratıcı: ..."
        // YIL tıklanabilir: turler.html?tur=yil-YYYY -> o yılın tüm filmleri.
        // Kullanıcı bir filmi beğenip "aynı yıl ne çekilmiş" diye bakabilsin.
        if (Number.isFinite(Number(film.yil))) {
            var ya = document.createElement('a');
            ya.textContent = film.yil;
            ya.href = 'turler.html?tur=yil-' + film.yil;
            ya.className = 'meta-yil';
            el.appendChild(ya);
        } else {
            el.appendChild(document.createTextNode(film.yil));
        }
        el.appendChild(document.createTextNode(
            (film.sure ? ' • ' + (/^\d+$/.test(String(film.sure).trim()) ? film.sure + ' dk' : film.sure) : '') + ' • Yaratıcı: '
        ));
        if (film.yonetmen_adi && film.yonetmen_adi !== 'Bilinmiyor') {
            var isimler = String(film.yonetmen_adi).split(/,(?!\s*(?:Jr\.?|Sr\.?|II|III|IV)\b)/i).map(function (s) { return s.trim(); }).filter(Boolean);
            isimler.forEach(function (ad, idx) {
                if (idx > 0) el.appendChild(document.createTextNode(', '));
                var a = document.createElement('a');
                a.textContent = ad;
                a.href = 'profil.html?isim=' + encodeURIComponent(ad) + '&rol=yonetmen';
                el.appendChild(a);
            });
        } else {
            el.appendChild(document.createTextNode('Bilinmiyor'));
        }
    })();
    // IMDb rozeti + oy sayısı (17 Ekim 2026). Oy yoksa yalnızca puan.
    // OyBicim yüklenmemişse (nadir) eski metne düşülür.
    var imdbMetni = (window.OyBicim && film.imdb)
        ? window.OyBicim.etiket(film).replace('IMDb ', 'IMDb: ')
        : `IMDb: ${film.imdb}`;
    yaz("film-imdb",     imdbMetni);
    yaz("film-ozet",     film.ozet);

    // ── Oyuncular: küçük simetrik kartlar ───────────────────────────────
    // NOT: Yönetmen kartı KALDIRILDI — yönetmen zaten yukarıdaki meta
    // satırında tıklanabilir. Burası yalnızca oyuncular.
    // Kart = foto üstte (kare, afiş oran diliyle simetrik), altında oyuncu
    // adı + filmdeki karakter adı (film.roller sözlüğünden, örn:
    // roller: { "Natalie Portman": "Nina Sayers" }).
    // Foto yoksa baş harf; yerel dosya 404 verirse Wikipedia yedeği.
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
            a.href = 'profil.html?isim=' + encodeURIComponent(ad) + '&rol=oyuncu';

            if (foto) {
                var img = document.createElement('img');
                img.className = 'ekip-foto';
                img.alt = ad;
                img.loading = 'lazy';
                img.onerror = function () {
                    if (this.dataset.tried) { this.remove(); return; }
                    this.dataset.tried = '1';
                    wikiDene(this, ad, 0);
                };
                img.src = foto;
                a.appendChild(img);
            } else {
                // Yerel foto kaydı yoksa direkt wiki dene, olmazsa baş harf
                var bekleyen = document.createElement('img');
                bekleyen.className = 'ekip-foto';
                bekleyen.alt = ad;
                bekleyen.loading = 'lazy';
                bekleyen.style.display = 'none';
                bekleyen.onload = function () { this.style.display = ''; if (harf.parentNode) harf.remove(); };
                a.appendChild(bekleyen);
                var harf = document.createElement('div');
                harf.className = 'ekip-foto-yok';
                harf.textContent = ad.charAt(0);
                a.appendChild(harf);
                wikiDene(bekleyen, ad, 0);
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
        baslik.textContent = 'Oyuncular';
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
            dugme.textContent = 'Tümünü göster (' + kalan + ' oyuncu daha)';
            dugme.addEventListener('click', function () {
                var kapali = kutu.classList.toggle('ekip-kapali');
                dugme.textContent = kapali
                    ? 'Tümünü göster (' + kalan + ' oyuncu daha)'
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

    // ── Afiş ───────────────────────────────────────────────────────────
    const elAfis = document.getElementById("film-afis");
    if (elAfis) {
        elAfis.alt = film.ad;
        // ONEMLI: onerror, src atanmadan ONCE baglanmali. Dosyasi olmayan afisler
        // handler baglanmadan hata verirse yedek mekanizma hic tetiklenmez.
        var afisDenendi = 0;
        elAfis.onerror = function() {
            var self = this;
            if (this.dataset.tried) return;
            this.dataset.tried = '1';
            // Once yilli, olmazsa yilsiz dene
            var adaylar = [
                film.ad + '_(' + film.yil + '_film)',
                film.ad + '_(film)',
                film.ad
            ];
            function dene(i) {
                if (i >= adaylar.length) { wikiAra(0); return; }
                fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(adaylar[i]))
                .then(function(r){ return r.json(); })
                .then(function(d){
                    if (d.thumbnail && d.thumbnail.source) {
                        // Boyut DEGISTIRILMEZ: Wikipedia'nin thumb.wikimedia.org
                        // alan adi farkli boyut istegini 400 ile reddediyor.
                        self.src = d.thumbnail.source;
                    } else {
                        dene(i + 1);
                    }
                })
                .catch(function(){ dene(i + 1); });
            }
            // Baslik tutmazsa arama API'siyle dene (cok daha dayanikli)
            function wikiAra(j) {
                var sorgular = [film.ad + ' ' + film.yil + ' dizi', film.ad + ' dizi', film.ad];
                if (j >= sorgular.length) { self.style.display = 'none'; return; }
                var u = 'https://en.wikipedia.org/w/rest.php/v1/search/page?q=' +
                    encodeURIComponent(sorgular[j]) + '&limit=3';
                fetch(u)
                .then(function(r){ return r.json(); })
                .then(function(d){
                    var sayfalar = d.pages || [];
                    for (var k = 0; k < sayfalar.length; k++) {
                        if (sayfalar[k].thumbnail && sayfalar[k].thumbnail.url) {
                            self.src = sayfalar[k].thumbnail.url;
                            return;
                        }
                    }
                    wikiAra(j + 1);
                })
                .catch(function(){ wikiAra(j + 1); });
            }
            dene(0);
        };
        // ⚠️ srcset + yüksek öncelik (5 Ekim 2026, mobil hız).
        // Detay afişi sayfanın LCP öğesi; tembel yüklenmemeli, tersine
        // ÖNCELİKLİ olmalı. `_afis_varyant.js` küçük kopyaları üretir;
        // mobilde 200px, masaüstünde 500px iner (240px gösterim için).
                var ozelAfisYolu = (typeof window.__labyOzelPosterAl === 'function' && window.__labyOzelPosterAl(film.id)) || '';
        if (!ozelAfisYolu) { try { ozelAfisYolu = (JSON.parse(localStorage.getItem('laby_ozel_posterler_v1') || '{}'))[film.id] || ''; } catch (e) {} }
        var afisYolu = ozelAfisYolu || film.afis || '';
        elAfis.style.display = '';
        delete elAfis.dataset.tried;
        var mAfis = afisYolu.match(/^resimler\/(.+)$/);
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

    // ── Fragman ─────────────────────────────────────────────────────────
    // ONEMLI: Fragman ve kareler BAGIMSIZ calisir. Fragman ID'si olu cikarsa
    // kareler bolumu yine de denenir; kareler varsa gosterilir.
    (function fragmaniKur() {
        var fragKutu = document.getElementById('fragman-alani');
        var iframe   = document.getElementById('film-fragman');
        var ytLink   = document.getElementById('youtube-link');
        if (!fragKutu || !iframe) return;
        if (!film.youtubeId || !/^[A-Za-z0-9_-]{11}$/.test(String(film.youtubeId))) {
            fragKutu.style.display = 'block';
        var __ytKontrolId = String(film.youtubeId);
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

        // Kalite parametreleri: vq=hd1080 yuksek cozunurluk ister,
        // rel=0 benzer videolari kisitlar, modestbranding YouTube logosunu azaltir.
        // youtube-nocookie: gizlilik dostu alan adi.
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + film.youtubeId +
            '?vq=hd1080&rel=0&modestbranding=1&playsinline=1';
        if (ytLink) ytLink.href = 'https://www.youtube.com/watch?v=' + film.youtubeId;

        // Video oynatilamiyorsa (silinmis/kisitli) uyari goster.
        // Embed hata durumunda bir olay yaymaz; bu yuzden kapak gorseli
        // kontrolu ile video gercekten var mi diye bakariz.
        var kontrol = new Image();
        kontrol.onload = function () {
            if (this.naturalWidth >= 300) {
                fragKutu.style.display = 'block';
            } else {
                fragKutu.style.display = 'none';   // yer tutucu: video yok
            }
        };
        kontrol.onerror = function () {
                if (fragKutu) {
                    fragKutu.innerHTML = '<div style="padding:18px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.16);color:#9ca3af;text-align:center;font-size:0.88rem;">🎬 Fragman bulunamadı.</div>';
                }
            // Kapak bile yoksa video oynatilamaz; bolumu gizle
            fragKutu.style.display = 'none';
        };
        kontrol.src = 'https://i.ytimg.com/vi/' + film.youtubeId + '/hqdefault.jpg';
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
                spYazi.textContent = 'Bu klip dizinin önemli bir sürprizini içerebilir. Yine de izlemek istiyor musunuz?';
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

    // ── Filmden Kareler ─────────────────────────────────────────────────
    // Kareler SUNUCU VEKILI ile gelir: /kare/<film-id>/k1.jpg -> R2.
    //
    // NEDEN: YouTube'un sundugu maxres1/2/3 kareleri cogu filmde 640x480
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

        if (film.kareler && film.kareler.length) {
            ciz(film.kareler.map(function (u) { return { url: u }; }));
            return;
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
        // (başlık "Diziden Kareler" boş şeritle kalmasın — ~39 filmde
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
                resim.alt = film.ad + ' — dizi karesi';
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
            katman.setAttribute('aria-label', baslik + ' dizi karesi');

            var buyuk = document.createElement('img');
            buyuk.src = url;
            buyuk.alt = baslik + ' — dizi karesi';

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

    // ── Nereden İzlenir ────────────────────────────────────────────────
    // DÜRÜSTLÜK KURALI: Hangi platformda oldugunu BILMIYORUZ (dagitim ulkeye
    // ve zamana gore degisir). O yuzden "Netflix'te var" gibi sabit iddia
    // YAZILMAZ. Bunun yerine canli arama baglantilari verilir.
    // film.izle dizisi varsa (ileride elle girilirse) platform rozetleri de
    // basilir; yoksa yalnizca arama baglantilari gosterilir.
    (function izlemeyiKur() {
        var alan = document.getElementById('izle-alani');
        var rozetKutu = document.getElementById('izle-rozetler');
        var linkKutu = document.getElementById('izle-linkler');
        var altYazi = document.getElementById('izle-alt-yazi');
        if (!alan || !rozetKutu || !linkKutu) return;

        var sorgu = encodeURIComponent(film.ad + ' ' + film.yil + ' izle');

        // 1) Bilinen platformlar (veriler.js'te film.izle varsa)
        //    KURAL: linki YALNIZCA o platformda oldugu BILINEN filmlere koy.
        //    Ornek: izle: [{ ad: "Netflix", url: "https://..." }]
        //    url'si olmayan kayit ROZET BASMAZ (genel aramaya yonlendirip
        //    "varmis" izlenimi verilmez).
        var rozetVar = false;
        if (Array.isArray(film.izle) && film.izle.length) {
            rozetKutu.innerHTML = '';
            film.izle.forEach(function (p) {
                if (!p || !p.ad || !p.url) return;
                var a = document.createElement('a');
                a.className = 'izle-rozet';
                // Kiralik/satin alma ise "Kirala" yaz (abonelik degil, yaniltmasin)
                a.textContent = (p.tip === 'kiralik' ? p.ad + ' (Kirala)' : p.ad + '\'te İzle');
                a.href = p.url;
                a.target = '_blank';
                a.rel = 'noopener';
                rozetKutu.appendChild(a);
                rozetVar = true;
            });
        }
        rozetKutu.style.display = rozetVar ? 'flex' : 'none';

        // 2) Arama baglantilari — bunlar "burada var" iddiasi DEGIL,
        //    genel aramadir; o yuzden her filmde durabilir.
        // `ikon` alani: emoji yerine ikonlar.js ikonu (bkz. ikonlar.js basligi).
        var baglantilar = [
            { ad: 'JustWatch Türkiye\'de Ara', ikon: 'arama', url: 'https://www.justwatch.com/tr/search?q=' + encodeURIComponent(film.ad) },
            { ad: 'Google\'da Ara', ikon: 'arama', url: 'https://www.google.com/search?q=' + sorgu }
        ];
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
            altYazi.textContent = 'Bu diziin ücretli platformlardaki durumu değişken; güncel durumu yukarıdan, ücretsiz alternatifleri Google aramasından kontrol edin.';
        }
        alan.style.display = 'block';
    })();

    // ── Tema Etiketleri ─────────────────────────────────────────────────
    // DÜZELTME 2: turler.html?tur=... formatı (index.html ile aynı)
    const temalarDiv = document.getElementById("film-temalar");
    if (temalarDiv && film.temalar) {
        temalarDiv.innerHTML = "";
        film.temalar.forEach(tema => {
            const a     = document.createElement("a");
            a.className = "tag";
            a.innerText = tema;
            a.href      = `turler.html?tur=${slugify(tema)}`;
            temalarDiv.appendChild(a);
        });
    }

    // ── Analiz Metni (spoiler korumalı) ─────────────────────────────────
    // Metin gizli başlar; okuyucu butona basarsa açılır. Analizi olmayan
    // filmde uyarı kutusu da gizlenir (boş buton kalmasın).
    // (Analiz içinde <span class="tag"> öğesi varsa o da doğru yönlendirilir)
    const analizDiv = document.getElementById("film-analiz-metni");
    const uyariKutu = document.getElementById("spoiler-uyari");
    const uyariButon = document.getElementById("spoiler-buton");
    // ⚠️ SPOILER UYARISI FİLMİ ADIYLA SÖYLER (7 Ekim 2026).
    // Statik HTML genel metin taşır ("Bu analiz dizinin sürprizlerini…");
    // burada film adı yazılır ki kullanıcı NEYİN spoiler'ı olduğunu görsün.
    // (film.ad bu noktada hazır; sayfa başlığı da ondan besleniyor.)
    if (uyariKutu && film && film.ad) {
        var uyariP = uyariKutu.querySelector("p");
        if (uyariP) {
            uyariP.innerHTML =
                '<span class="cm-ikon-metin cm-ikon-uyari" data-ikon="uyari"></span> ' +
                '<strong>' + film.ad + '</strong> diziinin analizi ' +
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
                window.location.href = `turler.html?tur=${slugify(e.target.textContent)}`;
            }
        });
    }

    // ── Benzer Filmler ──────────────────────────────────────────────────
    // Tür + tema + yönetmen + oyuncu ortaklığına göre puanlanan filmler
    // yatay şeritte gösterilir. Kartta yalnız afiş + ad + yıl var.
    //
    // NEDEN CLIENT-SIDE (ayrı bir veriler-benzer.js YOK):
    //   Hesap 427 film için ~30-50 ms sürüyor (ölçüldü) ve veriler.js
    //   zaten bu sayfada tam yüklü. Ayrı bir dosya üretmek yalnızca
    //   "bayat veri" riski eklerdi: bir filmin teması düzeltildiğinde
    //   benzerlik, üretim betiği elle çalıştırılana kadar sessizce
    //   yanlış kalırdı. (Ödül/analiz verisinde ayrı dosya DOĞRU karardı
    //   çünkü o veri veriler.js'te YOKTU; burada veri zaten var,
    //   yalnızca ondan TÜRETİLİYOR.)
    //
    // AĞIRLIKLAR: tür 3, tema 2, yönetmen 3, oyuncu 1.
    //   Yönetmen 3: bir yönetmenin filmografisi en güçlü benzerlik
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
    // Benzer filmler kaynağı (`veriler-liste.js`, 1.17 MB) artık ilk ekranda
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
        // `#benzer-alani` filmler gelene kadar `display:none` (bkz. yukaridaki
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
        var EN_FAZLA = 15;   // 15. sıra puanı neredeyse her filmde eşiğin üstünde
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
        // Bir dizge kaç filmde geçiyor? "Aynı tür" sebebi için EN AYIRT
        // EDİCİ olanı seçmek gerekiyor: Dram 327 filmde var (neredeyse
        // bilgi taşımıyor), "Klostrofobi" ise 37 filmde. Ölçüldü: bu
        // tablo olmadan sebeplerin %84'ü "Aynı tür -> Dram" çıkıyordu —
        // yani "ne açıdan benziyor" sorusunu yanıtlamıyordu.
        var nadirlik = Object.create(null);
        function nadirlikSay(liste) {
            for (var i = 0; i < liste.length; i++) {
                nadirlik[liste[i]] = (nadirlik[liste[i]] || 0) + 1;
            }
        }

        // ⚠️ KAYNAK: `veriler-liste.js` (tüm filmlerin hafif küsuratı, 1.17 MB
        // ve TARAYICI ÖNBELLEĞİNDE) — tam `veriler.js` (3.5 MB) DEĞİL.
        // Benzerlik yalnızca tür/tema/yönetmen/oyuncu/ad/yıl alanlarını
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
        if (!hedef) { hedef = { film: film, turler: anahtarListesi(film.turler), temalar: anahtarListesi(film.temalar), yonetmen: film.yonetmen_adi ? adAnahtari(film.yonetmen_adi) : '', oyuncular: anahtarListesi(String(film.oyuncular || '').split(',')) }; }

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
        //     yönetmen 3 (tek kişi)
        //     tür      3 × ortak tür sayısı
        //     tema     2 × ortak tema sayısı
        //     oyuncu   1 × ortak oyuncu sayısı
        //
        // NEDEN PUANA GÖRE: sabit bir öncelik sırası (önce yönetmen, sonra
        // oyuncu...) kartın kendi puanıyla çelişebiliyordu — ör. 1 puanlık
        // ortak oyuncu, 3 puanlık ortak türden önce yazılabiliyordu. Puanı
        // en çok artıran sebebi yazmak "bu dizi NEDEN burada" sorusuna
        // kartın gerçek gerekçesiyle cevap verir.
        //
        // NEDEN TEK SEBEP: birden çok sebep alt alta yazılınca kartların
        // yüksekliği değişiyor ve şerit düzensiz görünüyordu.
        //
        // Dönen nesnede `etiket` (ör. "Aynı yaratıcı") ve `deger`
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
                    etiket: 'Aynı yaratıcı',
                    deger: adayKayit.film.yonetmen_adi,
                    href: 'profil.html?isim=' + encodeURIComponent(adayKayit.film.yonetmen_adi)
                });
            }
            if (s.ortakOyuncu.length) {
                // Ortak oyuncunun GÖRÜNÜR adını bul (veri anahtar tutmuyor)
                var isim = ortakOyuncuAdi(s.ortakOyuncu[0], adayKayit.film);
                if (isim) {
                    degerlendir(AGIRLIK.oyuncu * s.ortakOyuncu.length, {
                        etiket: 'Aynı oyuncu',
                        deger: isim,
                        href: 'profil.html?isim=' + encodeURIComponent(isim)
                    });
                }
            }
            // Ortak tür/tema birden fazlaysa EN NADİR olanı yaz (en ayırt
            // edici). Ör. The Lighthouse + Pans Labyrinth ortak türleri
            // Dram ve Fantastik ise "Fantastik" yazar — "Dram" 327 filmde
            // geçtiği için neredeyse hiçbir şey söylemez.
            if (s.ortakTur.length) {
                var tur = gercekAd(enNadir(s.ortakTur), adayKayit.film.turler);
                degerlendir(AGIRLIK.tur * s.ortakTur.length, {
                    etiket: 'Aynı tür',
                    deger: tur,
                    href: 'turler.html?tur=' + slugify(tur)
                });
            }
            if (s.ortakTemaListe.length) {
                var tema = gercekAd(enNadir(s.ortakTemaListe), adayKayit.film.temalar);
                degerlendir(AGIRLIK.tema * s.ortakTemaListe.length, {
                    etiket: 'Aynı tema',
                    deger: tema,
                    href: 'turler.html?tur=' + slugify(tema)
                });
            }
            return enIyi;
        }

        // Verilen anahtar listesinden filmin EN NADİR özelliğini seçer
        // (kaç filmde geçtiğine göre). Eşitlikte ilk gelen kalır.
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
            // Eşitlik sırası: puan -> ortak tema -> yıl yakınlığı -> IMDb.
            // IMDb son adım ZORUNLU: onsuz eşitlikte sıra keyfî olur ve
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
        // Afiş src'si DOĞRUDAN atanır: afis-kuyruk.js bu sayfada yüklü
        // değil. 427/427 afiş dosyası diskte mevcut; yine de onerror'da
        // gizlenir ki kırık resim ikonu görünmesin.
        adaylar.forEach(function (s) {
            // KART <div>, FILM BAGLANTISI ic <a>: kartin tamami <a> olsaydi
            // alttaki sebep baglantisi ICI ICE <a> olurdu — HTML'de gecersiz
            // ve tarayicilar ic linki yok sayar.
            var kart = document.createElement('div');
            kart.className = 'benzer-kart';

            var filmLink = document.createElement('a');
            filmLink.className = 'benzer-baglanti';
            filmLink.href = 'dizi-detay.html?id=' + encodeURIComponent(s.film.id);
            filmLink.title = s.film.ad;

            var afisKap = document.createElement('div');
            afisKap.className = 'benzer-afis';

            var img = document.createElement('img');
            img.alt = s.film.ad + ' afişi';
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
            // "Aynı yaratıcı" + tıklanabilir "Robert Eggers".
            // Değerin kendisi link: yönetmen/oyuncu -> profil sayfası,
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

    // ── Sezon & Bölüm IMDb Puanlama Matrisi ─────────────────────────────
    // Resmi IMDb bölüm verisini yalnızca bu dizi için (/api/bolum-puan/:id)
    // tembel yükler; verisi olmayan dizilerde bölüm gizli kalır.
    (function sezonPuanlariniKur() {
        var alan = document.getElementById('sezon-puan-alani');
        if (!alan || !film || !film.id) return;

        function renkSinifi(p) {
            if (p >= 9.0) return 'bp-r-efsane';
            if (p >= 8.0) return 'bp-r-cokiyi';
            if (p >= 7.0) return 'bp-r-iyi';
            if (p >= 6.0) return 'bp-r-orta';
            return 'bp-r-dusuk';
        }

        function oyFormat(v) {
            if (!v || v < 1) return '';
            if (window.OyBicim && typeof window.OyBicim.oy === 'function') return window.OyBicim.oy(v) + ' oy';
            if (v >= 1000000) return (v / 1000000).toFixed(1).replace('.', ',') + 'M oy';
            if (v >= 1000) return Math.round(v / 1000) + 'B oy';
            return v + ' oy';
        }

        fetch('/api/bolum-puan/' + encodeURIComponent(film.id))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (veri) {
                if (!veri || !veri.sezonlar) return;
                var sezonNolar = Object.keys(veri.sezonlar)
                    .map(function (k) { return parseInt(k, 10); })
                    .filter(function (n) { return n > 0 && Array.isArray(veri.sezonlar[String(n)]) && veri.sezonlar[String(n)].length > 0; })
                    .sort(function (a, b) { return a - b; });
                if (!sezonNolar.length) return;

                var toplamBolum = 0;
                var toplamPuan = 0;
                var enYuksek = null;
                var sezonOrt = {};

                sezonNolar.forEach(function (sn) {
                    var liste = veri.sezonlar[String(sn)];
                    var sTop = 0;
                    liste.forEach(function (b) {
                        var p = Number(b[1]) || 0;
                        var oy = Number(b[2]) || 0;
                        sTop += p;
                        toplamPuan += p;
                        toplamBolum++;
                        if (!enYuksek || p > enYuksek.p || (p === enYuksek.p && oy > enYuksek.oy)) {
                            enYuksek = { s: sn, e: b[0], p: p, oy: oy, ad: b[3] || (b[0] + '. Bölüm') };
                        }
                    });
                    sezonOrt[sn] = Math.round((sTop / liste.length) * 10) / 10;
                });

                var genelOrt = (toplamPuan / Math.max(1, toplamBolum)).toFixed(1);
                var aktifSekme = sezonNolar.length === 1 ? String(sezonNolar[0]) : 'tumu';
                var seciliBolum = enYuksek;
                var acildiMi = false;

                alan.innerHTML = '';
                alan.classList.remove('acik');

                // 1) Acma / Kapama Butonu (varsayilan olarak kapali!)
                var acBtn = document.createElement('button');
                acBtn.type = 'button';
                acBtn.className = 'bp-ac-btn';
                acBtn.setAttribute('aria-expanded', 'false');

                var acSol = document.createElement('span');
                acSol.className = 'bp-ac-sol';
                var imdbSpan = document.createElement('span');
                imdbSpan.className = 'bp-imdb-rozet';
                imdbSpan.textContent = 'IMDb';
                var acBaslik = document.createElement('span');
                acBaslik.className = 'bp-ac-baslik';
                acBaslik.textContent = 'Sezon ve Bölüm Puanlamaları';
                var acOzet = document.createElement('span');
                acOzet.className = 'bp-ac-ozet';
                acOzet.textContent = sezonNolar.length + ' Sezon · ' + toplamBolum + ' Bölüm · Ort. ' + genelOrt;
                acSol.appendChild(imdbSpan);
                acSol.appendChild(acBaslik);
                acSol.appendChild(acOzet);

                var acSag = document.createElement('span');
                acSag.className = 'bp-ac-sag';
                var acEtiket = document.createElement('span');
                acEtiket.className = 'bp-ac-etiket';
                acEtiket.textContent = 'Göster';
                var acOk = document.createElement('span');
                acOk.className = 'bp-ac-ok';
                acOk.setAttribute('aria-hidden', 'true');
                acOk.textContent = '▾';
                acSag.appendChild(acEtiket);
                acSag.appendChild(acOk);

                acBtn.appendChild(acSol);
                acBtn.appendChild(acSag);
                alan.appendChild(acBtn);

                // 2) Acilir Govde (tiklanana kadar kapali)
                var govde = document.createElement('div');
                govde.className = 'bp-govde';
                alan.appendChild(govde);

                var haplar = document.createElement('div');
                haplar.className = 'bp-ozet-haplar';
                var h1 = document.createElement('span');
                h1.className = 'bp-hap';
                h1.textContent = sezonNolar.length + ' Sezon · ' + toplamBolum + ' Bölüm · Ort. ' + genelOrt;
                haplar.appendChild(h1);
                if (enYuksek) {
                    var h2 = document.createElement('span');
                    h2.className = 'bp-hap zirve';
                    h2.textContent = '★ En Yüksek: S' + enYuksek.s + 'B' + enYuksek.e + ' (' + enYuksek.p.toFixed(1) + ')';
                    haplar.appendChild(h2);
                }
                govde.appendChild(haplar);

                // Renk Skalasi
                var skala = document.createElement('div');
                skala.className = 'bp-skala';
                [
                    ['bp-r-efsane', '9.0+ Efsane'],
                    ['bp-r-cokiyi', '8.0–8.9 Çok İyi'],
                    ['bp-r-iyi', '7.0–7.9 İyi'],
                    ['bp-r-orta', '6.0–6.9 Orta'],
                    ['bp-r-dusuk', '<6.0 Düşük']
                ].forEach(function (it) {
                    var og = document.createElement('span');
                    og.className = 'bp-skala-oge';
                    var nk = document.createElement('i');
                    nk.className = 'bp-skala-nokta ' + it[0];
                    og.appendChild(nk);
                    og.appendChild(document.createTextNode(it[1]));
                    skala.appendChild(og);
                });
                govde.appendChild(skala);

                // Sezon Sekmeleri + Icerik
                var sekmeler = document.createElement('div');
                sekmeler.className = 'bp-sekmeler';
                govde.appendChild(sekmeler);

                var icerikKap = document.createElement('div');
                icerikKap.className = 'bp-icerik';
                govde.appendChild(icerikKap);

                acBtn.addEventListener('click', function () {
                    var simdiAcik = alan.classList.toggle('acik');
                    acBtn.setAttribute('aria-expanded', simdiAcik ? 'true' : 'false');
                    acEtiket.textContent = simdiAcik ? 'Gizle' : 'Göster';
                    if (simdiAcik && !acildiMi) {
                        acildiMi = true;
                        ciz();
                    }
                });

                function sekmeleriCiz() {
                    sekmeler.innerHTML = '';
                    if (sezonNolar.length > 1) {
                        var tumBtn = document.createElement('button');
                        tumBtn.type = 'button';
                        tumBtn.className = 'bp-sekme' + (aktifSekme === 'tumu' ? ' aktif' : '');
                        tumBtn.textContent = 'Tüm Sezonlar';
                        tumBtn.addEventListener('click', function () { aktifSekme = 'tumu'; ciz(); });
                        sekmeler.appendChild(tumBtn);
                    }
                    sezonNolar.forEach(function (sn) {
                        var btn = document.createElement('button');
                        btn.type = 'button';
                        btn.className = 'bp-sekme' + (aktifSekme === String(sn) ? ' aktif' : '');
                        btn.appendChild(document.createTextNode(sn + '. Sezon'));
                        var ortSp = document.createElement('span');
                        ortSp.className = 'bp-sekme-ort ' + renkSinifi(sezonOrt[sn]);
                        ortSp.textContent = sezonOrt[sn].toFixed(1);
                        btn.appendChild(ortSp);
                        btn.addEventListener('click', function () { aktifSekme = String(sn); ciz(); });
                        sekmeler.appendChild(btn);
                    });
                }

                function ciz() {
                    sekmeleriCiz();
                    icerikKap.innerHTML = '';

                    if (aktifSekme === 'tumu') {
                        // Secili bolum detay cubugu
                        var cubuk = document.createElement('div');
                        cubuk.className = 'bp-detay-cubuk';
                        function cubukGuncelle(b) {
                            if (!b) return;
                            cubuk.innerHTML = '';
                            var sol = document.createElement('div');
                            sol.className = 'bp-detay-sol';
                            var kod = document.createElement('span');
                            kod.className = 'bp-detay-kod';
                            kod.textContent = 'S' + b.s + ' · B' + b.e;
                            var ad = document.createElement('span');
                            ad.className = 'bp-detay-ad';
                            ad.textContent = b.ad || (b.e + '. Bölüm');
                            sol.appendChild(kod);
                            sol.appendChild(ad);

                            var sag = document.createElement('div');
                            sag.className = 'bp-detay-sag';
                            var pSp = document.createElement('span');
                            pSp.className = 'bp-detay-puan ' + renkSinifi(b.p);
                            pSp.textContent = '★ ' + b.p.toFixed(1);
                            sag.appendChild(pSp);
                            if (b.oy) {
                                var oySp = document.createElement('span');
                                oySp.className = 'bp-detay-oy';
                                oySp.textContent = oyFormat(b.oy);
                                sag.appendChild(oySp);
                            }
                            cubuk.appendChild(sol);
                            cubuk.appendChild(sag);
                        }
                        cubukGuncelle(seciliBolum);
                        icerikKap.appendChild(cubuk);

                        var sar = document.createElement('div');
                        sar.className = 'bp-matris-sar';
                        var matris = document.createElement('div');
                        matris.className = 'bp-matris';

                        var sonSeciliBtn = null;
                        sezonNolar.forEach(function (sn) {
                            var satir = document.createElement('div');
                            satir.className = 'bp-satir';

                            var sEt = document.createElement('button');
                            sEt.type = 'button';
                            sEt.className = 'bp-sezon-etiket';
                            sEt.title = sn + '. Sezon detaylarını aç';
                            var sAd = document.createElement('span');
                            sAd.textContent = 'S' + sn;
                            var sOrt = document.createElement('span');
                            sOrt.className = 'bp-sezon-ort';
                            sOrt.textContent = '★' + sezonOrt[sn].toFixed(1);
                            sEt.appendChild(sAd);
                            sEt.appendChild(sOrt);
                            sEt.addEventListener('click', function () { aktifSekme = String(sn); ciz(); });
                            satir.appendChild(sEt);

                            veri.sezonlar[String(sn)].forEach(function (b) {
                                var epObj = { s: sn, e: b[0], p: Number(b[1]) || 0, oy: Number(b[2]) || 0, ad: b[3] || (b[0] + '. Bölüm') };
                                var h = document.createElement('button');
                                h.type = 'button';
                                h.className = 'bp-hucre ' + renkSinifi(epObj.p);
                                h.textContent = epObj.p.toFixed(1);
                                h.title = 'S' + sn + 'B' + epObj.e + ' — ' + epObj.ad + ' (' + epObj.p.toFixed(1) + ')';
                                if (seciliBolum && seciliBolum.s === sn && seciliBolum.e === epObj.e) {
                                    h.classList.add('secili');
                                    sonSeciliBtn = h;
                                }
                                function sec() {
                                    if (sonSeciliBtn) sonSeciliBtn.classList.remove('secili');
                                    h.classList.add('secili');
                                    sonSeciliBtn = h;
                                    seciliBolum = epObj;
                                    cubukGuncelle(epObj);
                                }
                                h.addEventListener('mouseenter', sec);
                                h.addEventListener('click', sec);
                                satir.appendChild(h);
                            });

                            matris.appendChild(satir);
                        });

                        sar.appendChild(matris);

                        var kaydirBar = document.createElement('div');
                        kaydirBar.className = 'bp-kaydir-bar';
                        var kaydirNot = document.createElement('span');
                        kaydirNot.className = 'bp-kaydir-not';
                        kaydirNot.textContent = 'Bölümleri görmek için yana kaydırın';
                        var kaydirOklar = document.createElement('div');
                        kaydirOklar.className = 'bp-kaydir-oklar';
                        var geriBtn = document.createElement('button');
                        geriBtn.type = 'button';
                        geriBtn.className = 'bp-kaydir-ok';
                        geriBtn.setAttribute('aria-label', 'Sola kaydır');
                        geriBtn.textContent = '‹';
                        var ileriBtn = document.createElement('button');
                        ileriBtn.type = 'button';
                        ileriBtn.className = 'bp-kaydir-ok';
                        ileriBtn.setAttribute('aria-label', 'Sağa kaydır');
                        ileriBtn.textContent = '›';
                        geriBtn.addEventListener('click', function () {
                            sar.scrollBy({ left: -240, behavior: 'smooth' });
                        });
                        ileriBtn.addEventListener('click', function () {
                            sar.scrollBy({ left: 240, behavior: 'smooth' });
                        });
                        kaydirOklar.appendChild(geriBtn);
                        kaydirOklar.appendChild(ileriBtn);
                        kaydirBar.appendChild(kaydirNot);
                        kaydirBar.appendChild(kaydirOklar);

                        icerikKap.appendChild(kaydirBar);
                        icerikKap.appendChild(sar);
                        requestAnimationFrame(function () {
                            kaydirBar.style.display = sar.scrollWidth > sar.clientWidth + 4 ? 'flex' : 'none';
                        });
                    } else {
                        // Tek sezon detayli bolum listesi
                        var sListe = veri.sezonlar[aktifSekme] || [];
                        var iz = document.createElement('div');
                        iz.className = 'bp-liste';

                        sListe.forEach(function (b) {
                            var p = Number(b[1]) || 0;
                            var oy = Number(b[2]) || 0;
                            var adMetin = b[3] || (b[0] + '. Bölüm');

                            var kart = document.createElement('div');
                            kart.className = 'bp-bolum-kart';

                            var no = document.createElement('span');
                            no.className = 'bp-bolum-no';
                            no.textContent = 'B' + b[0];

                            var orta = document.createElement('div');
                            orta.className = 'bp-bolum-orta';
                            var ad = document.createElement('div');
                            ad.className = 'bp-bolum-ad';
                            ad.textContent = adMetin;
                            ad.title = adMetin;

                            var barArka = document.createElement('div');
                            barArka.className = 'bp-cubuk-arka';
                            var barDolgu = document.createElement('div');
                            barDolgu.className = 'bp-cubuk-dolgu ' + renkSinifi(p);
                            barDolgu.style.width = Math.max(8, Math.min(100, p * 10)) + '%';
                            barArka.appendChild(barDolgu);

                            orta.appendChild(ad);
                            orta.appendChild(barArka);

                            var sag = document.createElement('div');
                            sag.className = 'bp-bolum-sag';
                            var pSp = document.createElement('span');
                            pSp.className = 'bp-bolum-puan ' + renkSinifi(p);
                            pSp.textContent = p.toFixed(1);
                            sag.appendChild(pSp);
                            if (oy) {
                                var oySp = document.createElement('span');
                                oySp.className = 'bp-bolum-oy';
                                oySp.textContent = oyFormat(oy);
                                sag.appendChild(oySp);
                            }

                            kart.appendChild(no);
                            kart.appendChild(orta);
                            kart.appendChild(sag);
                            iz.appendChild(kart);
                        });

                        icerikKap.appendChild(iz);
                    }
                }

                // Varsayilan olarak kapali baslar; kullanici butona tiklayinca ciz() calisir.
                alan.style.display = 'block';
            })
            .catch(function () {});
    })();

}); // ← film-detay-hazir tek dinleyici, iç içe değil ✓

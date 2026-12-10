// listeler-goster.js — Ana sayfadaki "Listeler" bölümünü çizer.
//
// İKİ GRUP:
//   1) Küratörlü listeler — listeler-kurator.js'ten gelir (kural tabanlı)
//   2) Kullanıcı listeleri — GET /api/kesfet'ten gelir (herkese açık)
//
// NEDEN AYRI DOSYA: ana sayfa JS'i (index.html içindeki <script>) zaten
// 400+ satır. Liste çizimi bağımsız bir iş; kendi dosyasında durunca
// hem okunur hem de listeler.html aynı kodu yeniden kullanabilir.
//
// AFİŞ YEDEĞİ: Yerel kapakler diskte (resimler/). Eksik olanlar için
// afis-kuyruk.js'teki window.afisYedekBagla(img, ad, yil) kullanılır —
// Wikipedia'dan getirir, hız sınırına karşı kuyrukludur.

(function () {
    'use strict';

    // Ana sayfada her gruptan kaç kart gösterilsin.
    // Kullanıcı: "listelerden ana sayfada 2-3 tane örnek verelim."
    var KURATOR_EN_COK = 3;
    var KULLANICI_EN_COK = 3;

    function el(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    // ── Kapak kutusu ──────────────────────────────────────────────────────
    //
    // Kapak varsa <img>, yoksa nötr bir kare. Kırık resim simgesi
    // göstermektense boş kare daha temiz durur.
    //
    // `konum`: kolajdaki sıra (1, 2, 3...). CSS yerleşimi bu SINIFTAN alır
    // (`kolaj-1` solda büyük, `kolaj-2/3` sağda küçük). NEDEN sınıf:
    // `nth-child` kullanılsaydı kapaktaki sayı rozeti ve beğeni butonu da
    // sayılırdı ve yerleşim kayardı (bkz. index.html kolaj notu).
    function afisKutusu(film, konum) {
        var ek = '';
        if (konum && konum <= 3) ek = ' kolaj-' + konum;
        else if (konum) ek = ' kolaj-fazla';

        if (!film || !film.afis) {
            return el('div', 'bos-kare' + ek);
        }
        var img = el('img');
        img.className = ek.trim();
        // alt="" — kapak kolajındaki görseller SÜSLEME; liste adı zaten
        // ekran okuyucuya metin olarak okunuyor. Boş alt, tekrarı önler.
        img.alt = '';
        img.loading = 'lazy';
        // Yedek bağlama SRC'DEN ÖNCE olmalı (afis-kuyruk.js notu)
        if (window.afisYedekBagla) window.afisYedekBagla(img, film.ad, film.yil);
        img.src = film.afis;
        return img;
    }

    // ── Küratörlü liste kartı ────────────────────────────────────────────
    function kuratorKarti(l) {
        var a = el('a', 'liste-kart');
        a.href = 'listeler.html?id=' + encodeURIComponent(l.id);

        var kapak = el('div', 'liste-kapak');
        // 3'lü asimetrik kolaj (bkz. index.html .liste-kapak notu):
        // solda büyük, sağda iki küçük. Kapak yoksa yerine boş kare gelir,
        // ızgara bozulmaz. `i + 1` = kolajdaki sıra (CSS sınıfı olur).
        for (var i = 0; i < 3; i++) {
            kapak.appendChild(afisKutusu(l.kapaklar[i], i + 1));
        }
        if (l.sayi) kapak.appendChild(el('span', 'liste-sayi', l.sayi));
        a.appendChild(kapak);

        var bilgi = el('div', 'liste-bilgi');
        bilgi.appendChild(el('h3', null, l.ad));
        bilgi.appendChild(el('p', null, l.aciklama));
        a.appendChild(bilgi);

        return a;
    }

    // ── Beğeni butonu ────────────────────────────────────────────────────
    //
    // Kullanıcı isteği: "listelere bir de beğeni butonu ekleyelim... en
    // beğenilen kullanıcı listeleri en başta olsun."
    //
    // İKİ ÖNEMLİ AYRINTI:
    //
    // 1) Kart bir <a> (tümü tıklanabilir), buton onun İÇİNDE. Butona
    //    basınca kartın link'i de tetiklenir ve kullanıcı istemediği
    //    hâlde listeye gider. `preventDefault` + `stopPropagation` şart.
    //
    // 2) Giriş yapmamış ziyaretçi beğenemez. Butonu GİZLEMİYORUZ —
    //    gösterip basınca hesap sayfasına yönlendiriyoruz. Gizlemek,
    //    özelliğin varlığından haberdar etmezdi.
    function begeniDugmesi(l, kart) {
        var b = el('button', 'liste-begeni');
        b.type = 'button';

        var ikonKap = el('span', 'cm-ikon');
        if (window.CMIkon) ikonKap.innerHTML = CMIkon.html('alev', 13);
        b.appendChild(ikonKap);

        var sayi = el('span', null, l.begeni || 0);
        b.appendChild(sayi);

        function durumYaz(begenili, yeniSayi) {
            b.classList.toggle('begenili', !!begenili);
            sayi.textContent = yeniSayi;
            b.title = begenili ? 'Beğeniyi geri al' : 'Bu listeyi beğen';
            b.setAttribute('aria-label', b.title);
        }

        durumYaz(l.benim_begenim, l.begeni || 0);

        b.addEventListener('click', function (e) {
            // Kartın link'ine gitmesin (bkz. yukarıdaki 1. not)
            e.preventDefault();
            e.stopPropagation();

            // Giriş yoksa: hesap sayfasına yönlendir
            if (!(window.CM && CM.kullaniciAl && CM.kullaniciAl())) {
                if (window.CM && CM.bildir) {
                    CM.bildir('Beğenmek için giriş yapmalısın');
                }
                setTimeout(function () { location.href = 'hesap.html'; }, 700);
                return;
            }

            // Çift tıklamayı engelle: istek sürerken buton kapalı
            b.disabled = true;

            // CM.api KULLANILIR — ham fetch DEĞİL.
            //
            // YASANAN HATA (23 Eylül 2026): ilk sürüm ham `fetch` + elle
            // `Authorization: Bearer <jeton>` başlığı yazıyordu ve jetonu
            // `CM.jetonAl()` ile almaya çalışıyordu. AMA `CM` nesnesinde
            // `jetonAl` YOK — yalnızca `jetonaSahip()` var (bkz.
            // kullanici.js → window.CM). Sonuç: "jetonAl is not a function"
            // ve istek hiç gönderilmedi; kullanıcı "beğeniler
            // kaydedilemiyor" gördü.
            //
            // CM.api() jetonu KENDİSİ ekler (kullanici.js → api fonksiyonu)
            // ve hata durumunda kod/metin içeren bir nesne fırlatır. Ham
            // fetch kullanmak, jeton yönetimini iki yerde tekrarlamak
            // demekti — bu hatanın kaynağı da tam olarak oydu.
            CM.api('/api/listeler/' + encodeURIComponent(l.id) + '/begeni', {
                yontem: 'POST',
            })
                .then(function (v) {
                    durumYaz(v.begeni, v.sayi);
                })
                .catch(function (e) {
                    CM.bildir(e && e.message ? e.message : 'Beğeni kaydedilemedi');
                })
                .then(function () { b.disabled = false; });
        });

        return b;
    }

    // ── Kullanıcı liste kartı ────────────────────────────────────────────
    function kullaniciKarti(l) {
        // Topluluk listeleri de aynı sayfada açılır: liste.html?id=N
        var a = el('a', 'liste-kart');
        a.href = 'liste.html?id=' + encodeURIComponent(l.id);

        // Kullanıcı listeleri de 3'lü asimetrik kolaj kullanır — tıpkı
        // küratörlü listeler gibi. Sunucu `kapaklar` alanında ilk 3 oyunu
        // döndürüyor (bkz. listeler.js → kapakFilmleri).
        //
        // GERİYE UYUMLULUK: `kapaklar` yoksa (sunucu eski sürümse)
        // `kapak_afis` alanına düşeriz — tek kapakli kolaj da çalışır.
        var kapaklar = l.kapaklar;
        if (!kapaklar && l.kapak_afis) {
            kapaklar = [{ afis: l.kapak_afis, ad: l.kapak_ad || l.ad }];
        }

        var kapak = el('div', 'liste-kapak');
        if (kapaklar && kapaklar.length) {
            // KONUM PARAMETRESİ ŞART (i + 1).
            //
            // YASANAN HATA (23 Eylül 2026): burada `afisKutusu(kapaklar[i])`
            // yazıyordu — konum verilmiyordu. Sonuç: kolaj sınıfları
            // (`kolaj-1/2/3`) hiç eklenmiyor, kapakler CSS yerleşimi yerine
            // GRID OTOMATİK YERLEŞİMİNE düşüyordu. Otomatik yerleşim
            // sırayla soldan sağa doldurur: 1. kapak sol üste, 2. kapak sağ
            // üste, 3. kapak SOL ALTA. Yani büyük/sol düzen kayboluyordu.
            //
            // Kullanıcı bildirdi: "kullanıcı listelerini de öyle yap, niye
            // yer değiştirdin; büyük ve tek olanı sağa almışsın."
            //
            // Küratörlü kartta parametre VARDI, kullanıcı kartında yoktu —
            // iki fonksiyon ayrı yazıldığı için biri güncellenmemişti.
            for (var i = 0; i < 3; i++) {
                kapak.appendChild(afisKutusu(kapaklar[i], i + 1));
            }
        } else {
            // Liste boş: nötr kare. Kırık görsel yerine temiz boşluk.
            kapak.className = 'liste-kapak tek';
            kapak.appendChild(el('div', 'bos-kare'));
        }
        if (l.film_sayisi) kapak.appendChild(el('span', 'liste-sayi', l.film_sayisi));
        // Beğeni butonu kapağın SOL ALTINDA (sağ üstte sayı rozeti var).
        // Buton kartın içinde ama tıklaması karta gitmez (bkz. begeniDugmesi).
        kapak.appendChild(begeniDugmesi(l, a));
        a.appendChild(kapak);

        var bilgi = el('div', 'liste-bilgi');
        bilgi.appendChild(el('h3', null, l.ad));
        if (l.aciklama) bilgi.appendChild(el('p', null, l.aciklama));
        if (l.sahip) {
            var sahipSatir = el('span', 'liste-sahip', '@' + l.sahip);
            // ── Sahip rozeti (12 Ekim 2026) ──────────────────────────
            // Liste sahibinin HERKESE ACIK rozeti adin yaninda gorunur.
            if (l.sahip_rozet && l.sahip_rozet !== 'yok' &&
                window.Rozet && typeof window.Rozet.svg === 'function') {
                sahipSatir.appendChild(window.Rozet.svg(l.sahip_rozet, 12));
            }
            bilgi.appendChild(sahipSatir);
        }
        a.appendChild(bilgi);

        return a;
    }

    // ── Küratörlü listeleri çiz ──────────────────────────────────────────
    function kuratorCiz() {
        var izgara = document.getElementById('kurator-izgara');
        if (!izgara) return;

        // Bağımlılık yoksa (listeler-kurator.js yüklenmediyse) bölümü
        // tamamen gizle — boş başlık göstermek yanıltıcı olurdu.
        if (typeof ListelerKurator === 'undefined') {
            var bolum = document.getElementById('kurator-bolumu');
            if (bolum) bolum.style.display = 'none';
            return;
        }

        izgara.innerHTML = '';

        // Yalnızca DOLU listeler. Boş bir kural (henüz film yoksa) kart
        // olarak gösterilmez; oyunlar eklendikçe kendiliğinden görünür.
        // Kapak kolajı 3 kapak kullanır (solda büyük, sağda iki küçük) —
        // 4 istemek gereksiz veri çekerdi ve düzenle uyuşmazdı.
        var listeler = ListelerKurator.hepsi(3)
            .filter(function (l) { return l.sayi > 0; })
            .slice(0, KURATOR_EN_COK);

        if (!listeler.length) {
            var b = document.getElementById('kurator-bolumu');
            if (b) b.style.display = 'none';
            return;
        }

        listeler.forEach(function (l) {
            izgara.appendChild(kuratorKarti(l));
        });
    }

    // ── Kullanıcı listelerini çiz ────────────────────────────────────────
    function kullaniciCiz() {
        var izgara = document.getElementById('kullanici-izgara');
        if (!izgara) return;

        izgara.innerHTML = '';
        // Izgara görünümü her çizimde SIFIRLANIR. NEDEN: boş durumda
        // `display:block` yapıyoruz (davet kutusu tek sütuna yayılsın);
        // liste geldiğinde grid'e dönmezse kartlar alt alta dizilirdi.
        izgara.style.display = '';

        var api = (window.CM && window.CM.API) || '';

        fetch(api + '/api/kesfet?limit=' + KULLANICI_EN_COK + '&sayfa=1')
            .then(function (y) { return y.json(); })
            .then(function (v) {
                var listeler = (v && v.listeler) || [];

                if (!listeler.length) {
                    // HENÜZ KİMSE LİSTE YAYINLAMAMIŞ.
                    // Boş ızgara yerine davet: kullanıcı ne yapacağını bilsin.
                    var kutu = el('div', 'liste-bos');
                    kutu.appendChild(el('p', null,
                        'Henüz kimse herkese açık bir liste yayınlamamış. ' +
                        'İlk arşivi sen aç — oyunları bir listeye topla ve ' +
                        'paylaşıma aç.'));
                    var a = el('a', null, 'Liste oluştur');
                    a.href = 'hesap.html';
                    kutu.appendChild(a);
                    izgara.appendChild(kutu);
                    // Tek sütuna yay: davet kutusu ızgarada dar kalmasın
                    izgara.style.display = 'block';
                    return;
                }

                listeler.forEach(function (l) {
                    izgara.appendChild(kullaniciKarti(l));
                });
            })
            .catch(function () {
                // Ağ hatası: bölümü gizle. Sessiz kalmak, kırık kutu
                // göstermekten iyidir.
                var b = document.getElementById('kullanici-bolumu');
                if (b) b.style.display = 'none';
            });
    }

    // ── ÖDÜL VERİSİNİ TEMBEL YÜKLE (5 Ekim 2026, mobil hız) ──────────────
    //
    // NEDEN: `veriler-odul.js` 1028 KB ham / ~130 KB brotli ve index.html
    // onu ÖNDEN indiriyordu — oysa küratörlü listeler sayfanın ALTINDA.
    // Bu, DOMContentLoaded'ı geciktirip ilk kartların geç çizilmesine yol
    // açıyordu.
    //
    // ÇÖZÜM: liste bölümü ekrana YAKLAŞINCA yükle (`tembel-veri.js` zaten
    // oyun-detay.html'de aynı iş için kullanılıyor). `FilmOdulleri` yokken
    // `ListelerKurator` içindeki `odulAl()` boş dizi döner (bkz.
    // listeler-kurator.js), yani bölüm BOZULMAZ — yalnızca ödüle bağlı
    // sıralama geçici olarak boş kalır; veri gelince yeniden çizilir.
    function bolumYakinMi(el) {
        if (!el || !('IntersectionObserver' in window)) return Promise.resolve(true);
        return new Promise(function (resolve) {
            var goz = new IntersectionObserver(function (g) {
                if (g[0] && g[0].isIntersecting) { goz.disconnect(); resolve(true); }
            }, { rootMargin: '0px' });
            goz.observe(el);
        });
    }

    // ⚠️ ÜST BÖLÜM ÇİZİLENE KADAR BEKLE (17 Ekim 2026).
    // ÖLÇÜM: `veriler-odul.js` (193 KB) 3.748 ms'de inmeye BAŞLAYIP 7.686 ms'de
    // bitiyordu — "tembel" yükleme pratikte AÇILIŞTA iniyordu. Sebep: küratörlü
    // listeler bölümü ana sayfada `dailyMovies`'in hemen altında; 400px'lik
    // rootMargin onu sayfa çizilmeden tetikliyordu. Artık rootMargin 0 ve
    // üst bölüm (günün oyunları) çizildikten sonra bakılır.
    function ustBolumuBekle() {
        var kutu = document.getElementById('dailyMovies');
        if (!kutu) return Promise.resolve();      // bu sayfada üst bölüm yok
        return new Promise(function (resolve) {
            var d = 0;
            var zaman = setInterval(function () {
                if (document.querySelectorAll('#dailyMovies .movie-card').length > 0 || ++d > 40) {
                    clearInterval(zaman); resolve();
                }
            }, 100);
        });
    }

    function basla() {
        var bolum = document.getElementById('kurator-bolumu') || document.getElementById('kurator-izgara');
        var yukleyici = window.TembelVeri;
        // ⚠️ TEMBEL YÜKLEYİCİ YOKSA bile ÇİZ (17 Ekim 2026). Eski koşul
        // `typeof FilmOdulleri !== 'undefined' || !yukleyici` idi; yükleyici
        // yokken çiziyordu ama LİSTE VERİSİ yoksa küratör bölümü boş kalırdı.
        // Artık liste verisi de kontrol edilir.
        if (!yukleyici) {
            if (typeof FILM_KUTUPHANESI === 'undefined') {
                var b0 = document.getElementById('kurator-bolumu');
                if (b0) b0.style.display = 'none';   // veri yok — boş bölüm gösterme
                return;
            }
            kuratorCiz();
            kullaniciCiz();
            return;
        }
        // ⚠️ ÖNCE LİSTE VERİSİ (17 Ekim 2026 — KÜRATÖR LİSTELERİ KAYBOLDU).
        // `veriler-liste.js` artık açılışta inmiyor (ana sayfa hızı), ama
        // küratör listeleri TAM O DOSYADAN (`FILM_KUTUPHANESI`) hesaplanıyor:
        // onsuz `hepsi()` 24 liste döndürüyor ve HEPSİ `sayi: 0` oluyor →
        // "oyunlar eklendikçe görünür" süzgeci hepsini eliyor ve bölüm
        // `display:none` ile gizleniyordu (canlıda ölçüldü: kuratorKart=0).
        //
        // SIRA: üst bölüm çizilsin → liste verisi (gerekiyorsa) → ödül verisi
        // → çiz. Böylece açılış yine gecikmez (bölüm ekrana yaklaşınca).
        var listeZinciri = Promise.resolve();
        if (typeof FILM_KUTUPHANESI === 'undefined' && yukleyici) {
            listeZinciri = new Promise(function (coz) {
                yukleyici.yukle('veriler-liste.js', function () { coz(); });
            });
        }
        ustBolumuBekle()
            .then(function () { return bolumYakinMi(bolum); })
            .then(function () { return listeZinciri; })
            .then(function () {
                return new Promise(function (coz) {
                    yukleyici.yukle('veriler-odul.js', function () { coz(); });
                });
            })
            .then(function () {
                kuratorCiz();
                kullaniciCiz();
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

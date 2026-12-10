// dehliz-odul.js — Film detayında "Ödüller" kutusu.
//
// NE YAPAR: #odul-liste konteynerini, FilmOdulleri.al(filmId) verisiyle
// doldurur. Kazanılan ve adaylık ayrı gruplar halinde; her ödülün altında
// ödülü ALAN KİŞİNİN adı görünür.
//
// KULLANICI İSTEĞİ (23 Eylül 2026):
//   "yorum kısmının altına oyunların ödül bilgisini yazalım. Hangi ödülleri
//    kazanmış ya da aday gösterilmiş onun bilgisini verelim."
//   "mesela film en iyi kadın oyuncu ödülü almış, bu ödülü KİMİN aldığı
//    bilgisini de verelim."
//
// İkinci cümle bu modülün varlık sebebi: `i` alanı (kişi) boş değilse
// ödülün altında ayrı satırda gösterilir.
//
// VERİ KAYNAĞI: veriler-odul.js (AYRI dosya). NEDEN: ödül verisi 113 KB ve
// yalnızca bu sayfada gerekli; veriler.js'e konsaydı her sayfada inerdi.
// (Analiz metinleri için de aynı hata bir kez yaşanmıştı — bkz.
// veriler-analiz.js başlığı.) Liste sayfaları bu dosyayı YÜKLEMEZ, o yüzden
// FilmOdulleri tanımsız olabilir; `al()` bunu güvenle karşılar.
//
// BAĞIMSIZLIK: CM'e ihtiyaç duymaz (giriş gerektirmez). Yalnızca film
// id'sini URL'den okur ve DOM'u doldurur. Yükleme sırası önemsiz.

(function () {
    'use strict';

    // ── Film id'si ───────────────────────────────────────────────────────
    function filmIdAl() {
        return new URLSearchParams(window.location.search).get('id');
    }

    // ── Yardımcılar ──────────────────────────────────────────────────────
    function el(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    // Bir ödül satırı: ad (yıl ile) + varsa kişi.
    //
    // KİŞİ NEDEN AYRI SATIR: ödül adları uzun ("En İyi Kadın Oyuncu Akademi
    // Ödülü") ve sütun dar (320px). Aynı satıra sığdırmak ikisini de
    // okunmaz yapardı. Alt satır + "↳" işareti, ödülün BİR KİŞİYE
    // verildiğini görsel olarak anlatır.
    function satirKur(o) {
        var s = el('div', 'odul-satir');

        var ad = el('span', 'odul-ad');
        ad.appendChild(document.createTextNode(o.a));
        if (o.y) ad.appendChild(el('span', 'odul-yil', '  ' + o.y));
        s.appendChild(ad);

        // `i` alanı: ödülü alan kişi. Wikidata'da kaydedilmemişse yoktur —
        // bu durumda satır yalnızca ödül adıyla kalır (uydurma yapılmaz).
        if (o.i) s.appendChild(el('span', 'odul-kisi', o.i));

        return s;
    }

    function grupKur(baslik, kayitlar, kazandi) {
        var g = el('div', 'odul-grup' + (kazandi ? ' kazandi' : ''));
        g.appendChild(el('div', 'odul-grup-bas', baslik));
        kayitlar.forEach(function (o) { g.appendChild(satirKur(o)); });
        return g;
    }

    // ── Mobilde daralt (11 Ekim 2026, kullanici istegi) ───────────────
    // Mobilde (<=900px) odul listesi cok uzuyor; 3 satirdan fazlaysa
    // ilk 3'u goster, alta "Tümünü göster" dugmesi koy. Masaustu dokunulmaz.
    // matchMedia ile olculur ve degisiklik DINLENIR (telefon cevrilince
    // durum kendiliginden duzelir; tek seferlik olcum kirilir).
    var MOBIL_SINIR = 3;
    var daraltma = (typeof window.matchMedia === 'function')
        ? window.matchMedia('(max-width: 900px)') : null;

    // Her `.odul-satir` listede KACINCI satir? Ilk MOBIL_SINIR gosterilir,
    // gerisi kapaliysa gizlenir. Grup basligi: kendi tum satirlari gizliyse
    // o da gizlenir (yoksa tek basina "Adaylik" kalir).
    function satirlariIsaretle(kapali) {
        var liste = document.getElementById('odul-liste');
        if (!liste) return;
        var sira = 0;
        Array.prototype.forEach.call(
            liste.querySelectorAll('.odul-grup'), function (g) {
                var gizliHepsi = true;
                var satirlar = g.querySelectorAll('.odul-satir');
                Array.prototype.forEach.call(satirlar, function (s) {
                    sira++;
                    var gizle = kapali && sira > MOBIL_SINIR;
                    s.classList.toggle('odul-gizli', gizle);
                    if (!gizle) gizliHepsi = false;
                });
                // Sadece satir sayisi 0 olan ya da hepsi gizli gruplar gizlenir.
                // (Bos grup hic uretilmez ama guvence.)
                g.classList.toggle('odul-gizli', kapali && satirlar.length > 0 && gizliHepsi);
            });
    }

    function daraltUygula() {
        var liste = document.getElementById('odul-liste');
        var dugme = document.getElementById('odul-devam');
        if (!liste || !dugme) return;
        var mobil = !!(daraltma && daraltma.matches);
        var kapali = liste.classList.contains('odul-kapali');

        liste.classList.toggle('odul-daralt', mobil);

        // Masaustunde her sey acik olmali: kalmis gizlilikleri temizle.
        if (!mobil) {
            Array.prototype.forEach.call(
                liste.querySelectorAll('.odul-satir'), function (s) {
                    s.classList.remove('odul-gizli');
                });
            Array.prototype.forEach.call(
                liste.querySelectorAll('.odul-grup'), function (g) {
                    g.classList.remove('odul-gizli');
                });
        } else {
            satirlariIsaretle(kapali);
        }
        dugmeDurumu(mobil, kapali);
    }

    // Dugme: mobil + fazla satir varsa gorunur. Kapaliysa
    // "Tumunu goster", aciksa "Daha az goster" yazar (kullanici istegi).
    // Desktop'ta CSS de gizler, ama buradan da kapatilir (cift guvence).
    function dugmeDurumu(mobil, kapali) {
        var liste = document.getElementById('odul-liste');
        var dugme = document.getElementById('odul-devam');
        if (!liste || !dugme) return;
        var satirlar = liste.querySelectorAll('.odul-satir');
        if (!mobil || satirlar.length <= MOBIL_SINIR) {
            dugme.style.display = 'none';
            dugme.textContent = '';
            return;
        }
        dugme.style.display = 'block';
        if (kapali) {
            var kalan = satirlar.length - MOBIL_SINIR;
            dugme.textContent = 'Tümünü göster (' + kalan + ' ödül daha)';
        } else {
            dugme.textContent = 'Daha az göster';
        }
    }

    // ── Kur ──────────────────────────────────────────────────────────────
    function kur() {
        var kap = document.getElementById('odul-alani');
        var liste = document.getElementById('odul-liste');
        var sayi = document.getElementById('odul-sayi');
        if (!kap || !liste) return;

        var filmId = filmIdAl();
        if (!filmId) return;

        // FilmOdulleri yalnızca bu sayfada yüklenir. Yoksa (dosya
        // yüklenmediyse / ağ hatası) kutu HİÇ gösterilmez — boş bir
        // "Ödüller" başlığı göstermek yanıltıcı olurdu.
        if (typeof FilmOdulleri === 'undefined') return;

        var kayitlar = FilmOdulleri.al(filmId);
        if (!kayitlar.length) return;   // ödülü yok: kutu görünmez

        var kaz = kayitlar.filter(function (o) { return o.k; });
        var aday = kayitlar.filter(function (o) { return !o.k; });

        liste.innerHTML = '';

        // Kazanılanlar ÜSTTE — kullanıcı önce ne kazandığını görsün.
        if (kaz.length) liste.appendChild(grupKur('Kazanılan', kaz, true));
        if (aday.length) liste.appendChild(grupKur('Adaylık', aday, false));

        // ── "Tümünü göster / Daha az göster" düğmesi (sadece mobilde,
        // 3'ten fazla satırda). Acikken tiklanirsa tekrar 3'e daralir.
        var dugme = document.getElementById('odul-devam');
        if (!dugme) {
            dugme = el('button', 'odul-devam');
            dugme.type = 'button';
            dugme.id = 'odul-devam';
            dugme.addEventListener('click', function () {
                liste.classList.toggle('odul-kapali');
                daraltUygula();
            });
            kap.appendChild(dugme);
        }
        liste.classList.add('odul-kapali');
        daraltUygula();
        if (daraltma) {
            if (typeof daraltma.addEventListener === 'function') {
                daraltma.addEventListener('change', daraltUygula);
            } else if (typeof daraltma.addListener === 'function') {
                daraltma.addListener(daraltUygula);   // eski Safari
            }
        }

        if (sayi) {
            var parca = [];
            if (kaz.length) parca.push(kaz.length + ' kazanılan');
            if (aday.length) parca.push(aday.length + ' adaylık');
            sayi.textContent = '(' + parca.join(', ') + ')';
        }

        kap.style.display = 'block';
    }

    // ⚠️ TEMBEL YÜKLEME (1 Ekim 2026, mobil hız çalışması).
    // `veriler-odul.js` (67 KB brotli) artık oyun-detay.html'de script
    // etiketi olarak YOK — sayfa açılışında indirilmiyordu çünkü kutu
    // `display:none` başlıyor ve ilk ekranda görünmüyor.
    //
    // Bu modül önce veri dosyasını indirir, SONRA kurar. Dosya gelmezse
    // kutu hiç görünmez (boş "Ödüller" başlığı yanıltıcı olurdu).
    // Veri zaten yüklüyse (ör. ikinci çağrı) `yukle` anında döner.
    function basla() {
        if (typeof FilmOdulleri !== 'undefined') { kur(); return; }
        if (!window.TembelVeri) return;   // yükleyici yok: kutu gizli kalır

        // Ödül kutusu sayfanın ALTINDA ve `display:none` başlıyor.
        // Kullanıcı oraya kaydırmadan indirmeyi BAŞLATMA — ama ilk açılışta
        // da hiç indirmemek yanlış olurdu (bölüm boş görünürdü). Çözüm:
        // kutu ekrana yaklaşınca indir. IntersectionObserver yoksa
        // doğrudan indir (eski tarayıcı davranışı).
        var kap = document.getElementById('odul-alani');
        if (!kap || !('IntersectionObserver' in window)) {
            TembelVeri.yukle('veriler-odul.js', kur);
            return;
        }

        // ⚠️ GÖZLEMCİ `#odul-alani`'NI İZLEYEMEZ — o eleman `display:none`
        // ve DİSPLAY:NONE ELEMANIN LAYOUT KUTUSU YOKTUR; IntersectionObserver
        // onu hiç "kesişiyor" saymaz. Sonuç: `TembelVeri.yukle` HİÇ
        // çağrılmaz, veriler-odul.js hiç İNDİRİLMEZ, ödül kutusu hiç açılmaz.
        // ÖLÇÜLDÜ (2 Ekim 2026): 4 oyunda de ağ isteği YOK, kap `display:none`
        // kalıyor. Kullanıcı "ödül bilgileri kayboldu" diye bildirdi.
        //
        // Önceki sürüm tam da bunu yapıyordu ve riski KENDİ YORUMUNDA
        // yazıyordu ("Kap display:none olduğu için gözlemci onu GÖREMEZ")
        // ama hemen altında yine `observe(kap)` çağırıyordu.
        // Yorum doğruydu, KOD yanlıştı — yorum koda uymuyordu.
        //
        // ÇÖZÜM: GÖRÜNÜR bir eleman izlenir. Kutunun bir önceki kardeşi
        // (yorum bölümü) gerçek yer kaplar; onu izlemek kaydırma konusunu
        // doğru yansıtır.
        var hedef = kap.previousElementSibling || kap.parentElement || document.body;
        var gozlemci = new IntersectionObserver(function (girisler) {
            if (!girisler[0].isIntersecting) return;
            gozlemci.disconnect();
            TembelVeri.yukle('veriler-odul.js', kur);
        }, { rootMargin: '1200px' });
        gozlemci.observe(hedef);

        // GÜVENCE: sayfa çok kısaysa (kaydırma yoksa) gözlemci hiç
        // tetiklenmeyebilir. 3 sn sonra yine de indir — kutu boş kalmasın.
        setTimeout(function () {
            if (typeof FilmOdulleri === 'undefined') {
                gozlemci.disconnect();
                TembelVeri.yukle('veriler-odul.js', kur);
            }
        }, 3000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

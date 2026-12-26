// gunluk-bilgi.js — "Günlük Bilgi" modülü (ana sayfa).
//
// NE YAPAR: Sitedeki oyunlar hakkında ilginç üretim bilgilerini gösterir.
//   Bilgi GÜNDE BİR KEZ değişir (sayfa yenilense de aynı kalır), kullanıcı
//   butona basınca açılır. Bilgi bir oyuna aitse o oyunun adı ve kapaki
//   etiket olarak görünür, tıklanınca film sayfasına gider.
//
// SPOILER: Bilgi sürpriz bozuyorsa (veride `s: 1`) içerik ÖNCE GİZLENİR;
//   kullanıcıya uyarı gösterilir, "Yine de göster" derse açılır. Bu, sitedeki
//   "Ters Köşe" kapısıyla (kategoriler.html) aynı felsefe: spoiler bilgiyi
//   gizlemek değil, BİLİNÇLİ TERCİHLE açtırmak.
//
// NEDEN TARİHE GÖRE SEÇİM (rastgele değil):
//   `Math.random()` her çağrıda farklı bilgi verirdi — kullanıcı sayfayı
//   yenilediğinde bilgi değişir, "günlük" hissi kaybolurdu. Yılın gün
//   numarası kullanılınca bilgi tüm gün sabit kalır ve ertesi gün
//   kendiliğinden değişir. Ek sunucu/kayıt gerekmez.
//
// NOT — YENİLEMEDE DEĞİŞEN SÜRÜM İLERİDE PRO SÜRÜME AYRILDI:
//   25 Eylül 2026'da "her yenilemede değişsin" istendi, kod yazıldı, sonra
//   kullanıcı vazgeçti: "günlük kalsın... site tutarsa ve pro versiyonu
//   eklersek paralı o versiyonda yenilemeli bilgi yaparız, şuan gerek yok."
//   Yani yenilemeli seçim paralı sürümün ayırt edici özelliği olacak.
//   Burada BIRAKILMADI — günlük davranış korunuyor.
//
// BAĞIMLILIK: veriler-bilgi.js (FilmBilgileri), veriler.js (FILM_KUTUPHANESI)
//   İkisi de yoksa modül sessizce çalışmaz — sayfa bozulmaz.

(function (kok) {
    'use strict';

    // ── Günün indeksi ────────────────────────────────────────────────
    // Yıl başından bu yana geçen gün sayısı. Yerel saat kullanılır ki
    // kullanıcı gece yarısı yeni bilgiyi görsün.
    //
    // ⚠️ ADIM = 4 (16 Ekim 2026 — kullanıcı hatası raporu).
    // ESKİ: taban her gün SADECE +1 artıyordu. Ama bir günde 4 bilgi
    // GÖRÜLÜYOR (1 başlangıç + 3 Pro yenileme) → iki ardışık günün
    // kümeleri 3/4 örtüşüyordu. Kullanıcı örneği:
    //     dün: apocalypse, oppenheimer, matrix, inception
    //     bugün: oppenheimer, matrix, inception, 2001  ← yalnız 1 film yeniydi
    // YENİ: taban günde ADIM (4) ileri kayar → ardışık günlerin kümeleri
    // TAMAMEN FARKLI oyunlardan oluşur (kullanıcı isteği: "her gün hepsi
    // farklı oyunlar olmalı").
    //
    // ⚠️ KAPSAM KAYBI YOK: adımla uzunluk arasının BÖLÜNERİ 1 OLMALI
    // (gcd), yoksa taban yalnızca bir alt kümenin üstünden döner ve bazı
    // bilgiler hiç gösterilmez. Uzunluk çiftse 4 → 5 → 7 diye aranır.
    function ebBol(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
    function gununIndeksi(uzunluk) {
        var simdi = new Date();
        var yilBasi = new Date(simdi.getFullYear(), 0, 0);
        var gunSayisi = Math.floor((simdi - yilBasi) / 86400000);
        var adim = 16;
        while (uzunluk > 1 && ebBol(adim, uzunluk) !== 1) adim++;
        return (((gunSayisi * adim) % uzunluk) + uzunluk) % uzunluk;
    }

    // ── Oyun bilgisi (etiket + kapak için) ───────────────────────────
    function filmBul(id) {
        var kaynak = (typeof VITRIN_FILMLERI !== 'undefined' && VITRIN_FILMLERI.length)
            ? VITRIN_FILMLERI
            : (typeof FILM_KUTUPHANESI !== 'undefined' ? FILM_KUTUPHANESI : null);
        if (!kaynak) return null;
        for (var i = 0; i < kaynak.length; i++) {
            if (kaynak[i].id === id) return kaynak[i];
        }
        return null;
    }

    // ── HTML kaçışı ──────────────────────────────────────────────────
    // Bilgi metinleri BİZDEN gelir (küratörlü), kullanıcıdan değil. Yine de
    // kaçış uygulanır — alışkanlık ve güvenli taraf.
    function kacis(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ── Modül durumu ─────────────────────────────────────────────────
    var secili = null;      // o günün bilgisi
    var acildi = false;     // kullanıcı butona bastı mı
    var spoilerKabul = false;

    // ── Kart çizimi ──────────────────────────────────────────────────
    function kartHtml() {
        if (!secili) return '';

        var film = filmBul(secili.id);
        var filmAdi = film ? film.ad : secili.id;
        var yil = film && film.yil ? ' · ' + film.yil : '';

        // Oyun etiketi: kapak + ad, oyuna tıklanabilir bağlantı; genel oyun dünyası kaydında konu etiketi
        var etiket = '';
        if (film) {
            var afis = film.afis
                ? '<img class="gb-etiket-afis" src="' + kacis(film.afis) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
                : '';
            etiket =
                '<a class="gb-etiket" href="oyun-detay.html?id=' + encodeURIComponent(secili.id) + '">' +
                    afis +
                    '<span class="gb-etiket-metin">' + kacis(filmAdi) + kacis(yil) + '</span>' +
                '</a>';
        } else if (secili.etiket) {
            etiket =
                '<span class="gb-etiket gb-etiket-statik">' +
                    '<span class="gb-etiket-metin">' + kacis(secili.etiket) + '</span>' +
                '</span>';
        }

        // Gövde: spoiler değilse açık; spoiler ise kapı
        var govde = '';
        if (secili.s && !spoilerKabul) {
            // ── SPOILER KAPISI ──────────────────────────────────────
            // ⚠️ HANGİ FİLMİN spoiler'ı olduğu YAZILIR (7 Ekim 2026).
            // Kullanıcı: "'bu bilgi spoiler içeriyor' yetmiyor; hangi oyunun
            // spoiler'ı olduğunu söylesin." Bilgi bir oyuna bağlıysa o oyunun
            // adı verilir; adsız (genel) bilgide eski genel metne düşülür.
            var spoilerFilm = film ? ('<strong>' + kacis(filmAdi) + '</strong>') : '';
            govde =
                '<div class="gb-spoiler">' +
                    '<div class="gb-spoiler-ikon">!</div>' +
                    '<p class="gb-spoiler-baslik">' +
                        (spoilerFilm
                            ? 'Bu bilgi ' + spoilerFilm + ' oyunundan spoiler içeriyor'
                            : 'Bu bilgi spoiler içeriyor') +
                    '</p>' +
                    '<p class="gb-spoiler-yazi">Bu oyunu henüz oynamadıysanız bilgi sürprizinizi bozabilir.</p>' +
                    '<div class="gb-spoiler-dugme">' +
                        '<button type="button" class="gb-vazgec" data-gb="vazgec">Vazgeç</button>' +
                        '<button type="button" class="gb-goster" data-gb="goster">Yine de göster</button>' +
                    '</div>' +
                '</div>';
        } else {
            govde =
                '<p class="gb-bilgi">' + kacis(secili.b) + '</p>' +
                (secili.s ? '<p class="gb-spoiler-notu">Yukarıdaki bilgi oyunun sürprizini bozuyor.</p>' : '') +
                etiket;
        }

        // Köşedeki sayaç ("12 / 85 bilgi") KALDIRILDI (9 Ekim 2026, kullanıcı
        // isteği: "gereksiz"). Köşede yalnızca "Günün Bilgisi" rozeti kalır.

        return (
            '<div class="gb-kart">' +
                '<div class="gb-ust">' +
                    '<span class="gb-rozet">Günün Bilgisi</span>' +
                '</div>' +
                govde +
            '</div>'
        );
    }

    // ── Çizim ────────────────────────────────────────────────────────
    function ciz() {
        var kutu = document.getElementById('gunluk-bilgi-kutu');
        if (!kutu) return;

        if (!secili) {
            kutu.innerHTML = '<p class="gb-bos">Günün bilgisi yüklenemedi.</p>';
            return;
        }

        if (!acildi) {
            // ── KAPALI HÂL: davet + buton ───────────────────────────
            kutu.innerHTML =
                '<div class="gb-kapali">' +
                    '<div class="gb-kapali-metin">' +
                        '<p class="gb-kapali-baslik">Bugünün oyun bilgisi</p>' +
                        '<p class="gb-kapali-alt">Oyun dünyasından rekorlar, efsaneler ve az bilinen geliştirme hikâyeleri.</p>' +
                    '</div>' +
                    '<button type="button" class="gb-buton" data-gb="ac">' +
                        '<span class="gb-buton-parilti"></span>Bilgiyi göster' +
                    '</button>' +
                '</div>';
        } else {
            kutu.innerHTML = kartHtml();
        }
        bagla(kutu);
        // Yenileme düğmesi (Pro + açık hâl) — her çizimde tazelenir.
        yenileDugmesiCiz();
    }

    // ── Olay bağlama ─────────────────────────────────────────────────
    function bagla(kok) {
        var dugmeler = kok.querySelectorAll('[data-gb]');
        for (var i = 0; i < dugmeler.length; i++) {
            dugmeler[i].addEventListener('click', function (e) {
                var islev = this.getAttribute('data-gb');
                if (islev === 'ac') {
                    acildi = true;
                    ciz();
                } else if (islev === 'goster') {
                    spoilerKabul = true;
                    ciz();
                } else if (islev === 'vazgec') {
                    // Kapıyı kapat: kart kapanır, buton geri gelir.
                    // NOT: o günün bilgisi spoiler içeriyorsa kullanıcı
                    // "Vazgeç" diyip butona tekrar basınca AYNI kapı açılır —
                    // bu bilinçli. Gün içinde bilgi sabittir; "her seferinde
                    // başka bilgi" davranışı Pro sürüme ayrıldı.
                    acildi = false;
                    ciz();
                }
            });
        }
    }

    // ── Pro yenileme ────────────────────────────────────────────────────
    // Pro üye günde 9 kez bilgiyi yenileyebilir (toplam 10 yeni bilgi/gün).
    // Sayaç localStorage'da {tarih, adet, ek} tutulur; gece yarısı sıfırlanır.
    var PRO_EN_COK = 9;
    var PRO_ANAHTAR = 'gamelaby_bilgi_yenileme';
    var gununIndeks = 0;   // bugünün taban indeksi (basla'da hesaplanır)

    function bugun() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    function proMu() {
        try {
            if (localStorage.getItem('gamelaby_pro') === '1') return true;
            var k = window.CM && window.CM.kullaniciAl && window.CM.kullaniciAl();
            return !!(k && (k.pro || k.labyPro || k.yonetici));
        } catch (e) { return false; }
    }
    function yenilemeDurumu() {
        try {
            var j = JSON.parse(localStorage.getItem(PRO_ANAHTAR) || 'null');
            if (j && j.tarih === bugun()) return j;
        } catch (e) {}
        return { tarih: bugun(), adet: 0, ek: 0 };
    }
    function yenilemeKaydet(d) {
        try { localStorage.setItem(PRO_ANAHTAR, JSON.stringify(d)); } catch (e) {}
    }

    // ── Yenileme düğmesi — AÇIK hâle çizilir ─────────────────────────────
    // Kapalı hâlde (bilgi gösterilmeden) düğme YOKTUR: neyi yenileyeceğini
    // bilmeyen bir düğme anlamsızdır. Açık hâlde düğme, kartın ALTINDA
    // durur. `ciz()` bu fonksiyonu her çizimde çağırır.
    function yenileDugmesiCiz() {
        if (!proMu()) return;      // ücretsizde düğme hiç yok
        if (!acildi) return;       // kapalı hâlde düğme yok
        var kart = document.querySelector('#gunluk-bilgi-kutu .gb-kart');
        if (!kart || kart.querySelector('.gb-yenile')) return;

        var durum = yenilemeDurumu();
        var kalan = PRO_EN_COK - durum.adet;

        var d = document.createElement('button');
        d.type = 'button';
        d.className = 'gb-yenile' + (kalan <= 0 ? ' gb-yenile-bitti' : '');
        d.innerHTML = '<span aria-hidden="true">↻</span> ' +
            (kalan > 0 ? 'Yeni bilgi (' + kalan + ' kaldı)' : 'Bugünlük bilgiler bitti · Yarın yenileri gelecek');
        d.title = kalan > 0 ? ('Bugün ' + kalan + ' yeni bilgi hakkın kaldı') : 'Yarın gece yarısı yeni bilgiler açılır';
        if (kalan <= 0) d.disabled = true;
        kart.appendChild(d);

        d.addEventListener('click', function (e) {
            e.stopPropagation();
            var st = yenilemeDurumu();
            if (st.adet >= PRO_EN_COK) return;
            var hepsi = FilmBilgileri.hepsi();
            if (!hepsi.length) return;
            st.ek = (st.ek || 0) + 1;
            st.adet++;
            yenilemeKaydet(st);
            secili = hepsi[((gununIndeks + st.ek) % hepsi.length + hepsi.length) % hepsi.length];
            acildi = true;
            spoilerKabul = false;
            ciz();
        });
    }

    // ── Başlat ───────────────────────────────────────────────────────
    // ⚠️ YENİLEME DÜĞMESİ `ciz()` İÇİNDE ÇİZİLİR (12 Ekim 2026).
    // Önceki sürümde düğme `basla()`da bir kez ekleniyordu; ama `ciz()`
    // kutunun İÇİNİ sıfırdan yazıyor (innerHTML), yani düğme ilk açışta
    // SİLİNİYORDU. Sonuç: açılmadan önce düğme varmış, açılınca yokmuş
    // gibi görünüyordu — kullanıcı haklı olarak "tersi olmalı" dedi.
    // YENİ DAVRANIŞ: kapalı hâlde düğme YOK (açmadan yenilemek anlamsız),
    // açık hâlde düğme VAR. Düğme her çizimde yeniden eklenir.
    function basla() {
        if (typeof FilmBilgileri === 'undefined') return;
        var hepsi = FilmBilgileri.hepsi();
        if (!hepsi.length) return;

        // Aynı gün içinde hep aynı bilgi; ertesi gün kendiliğinden değişir.
        // Pro yenilemesi varsa 'ek' kadar ileri kayar (kaldığı yerden).
        gununIndeks = gununIndeksi(hepsi.length);
        var durum = yenilemeDurumu();
        var i = ((gununIndeks + (durum.ek || 0)) % hepsi.length + hepsi.length) % hepsi.length;
        secili = hepsi[i];
        ciz();
    }

    kok.GunlukBilgi = {
        basla: basla,
        // Test/araç için: belirli bir indeksi göster
        _goster: function (i) {
            var hepsi = FilmBilgileri.hepsi();
            secili = hepsi[((i % hepsi.length) + hepsi.length) % hepsi.length];
            acildi = true;
            spoilerKabul = false;
            ciz();
        },
        _hepsi: function () { return FilmBilgileri.hepsi(); },
        _yenilemeDurumu: yenilemeDurumu
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }

})(typeof window !== 'undefined' ? window : globalThis);

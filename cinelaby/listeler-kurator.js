// listeler-kurator.js — Küratörlü (hazır) film listeleri.
//
// NE YAPAR: "IMDb Top 250", "Oscar Kazananlar" gibi hazır listeleri üretir.
//
// EN ÖNEMLİ TASARIM KARARI — LİSTELER SABİT DEĞİL, KURAL:
//   Liste içeriğini elle yazmak (film id'lerini tek tek saymak) kolay
//   olurdu ama YANLIŞ olurdu. Kullanıcının söylediği şu:
//     "Filmlerimiz şuan az ama eklendikçe listelere dolar zaten"
//   Yani liste bir KURALDIR: "IMDb puanı 8.0 ve üzeri olan filmler".
//   Yeni film eklendiğinde kural onu kendiliğinden içeri alır — kimse
//   listeyi güncellemek zorunda kalmaz.
//
//   Bu, siteyi bakımsız bırakılamaz hale getirmekten kurtarır: 300. film
//   eklendiğinde "Oscar Kazananlar" listesine elle film eklemek gerekmez.
//
// VERİ KAYNAKLARI:
//   - Filmler : FILM_KUTUPHANESI (veriler.js)
//   - Ödüller : FilmOdulleri (veriler-odul.js) — a/k/i/y biçiminde
//
// BAĞIMSIZLIK: Hem tarayıcıda (window) hem Node'da (module.exports) çalışır.
// Böylece `node listeler-kurator.js` ile kuralın kaç film bulduğunu
// görebiliriz — arayüzü kurmadan önce veriyi doğrulamak için şart.
//
// KULLANIM (tarayıcı):
//   ListelerKurator.hepsi()          -> [{id, ad, aciklama, ikon, sayi, kapaklar}]
//   ListelerKurator.filmler('oscar-kazananlar')  -> [film, film, ...]

(function (kok) {
    'use strict';

    // ── Yardımcılar ──────────────────────────────────────────────────────

    // Ödül listesini al. FilmOdulleri yüklenmemişse (liste sayfaları bu
    // dosyayı yüklemez) boş dizi döner — kural çöker değil, boş sonuç verir.
    //
    // DIKKAT — `kok.` (window.) İLE OKUNMAZ: veriler-odul.js `var FilmOdulleri`
    // kullanıyor, bu window'a eklenir; ama güvenli yol her zaman `typeof`
    // kontrolü (aşağıdaki filmlerAl notuna bakın).
    function odulAl(id) {
        if (typeof FilmOdulleri === 'undefined') return [];
        return FilmOdulleri.al(id);
    }

    // ── FİLM VERİSİNİ OKUMA — KRİTİK TUZAK ──────────────────────────────
    //
    // YASANAN HATA (23 Eylül 2026, canlıda görüldü):
    //   Burada `kok.FILM_KUTUPHANESI` yazıyordu (kok = window). Tarayıcıda
    //   bu HER ZAMAN `undefined` döndü, çünkü veriler.js filmleri
    //       const FILM_KUTUPHANESI = [...]
    //   ile tanımlıyor. `const` bir SÖZEL (lexical) bildirimdir: global
    //   kapsamda olsa bile window'a ÖZELLİK OLARAK EKLENMEZ. Yalnızca
    //   çıplak adıyla (`FILM_KUTUPHANESI`) erişilebilir.
    //
    //   Sonuç: bütün küratörlü listeler BOŞ çıktı. Kullanıcı bildirdi:
    //   "yerel listeler yok direkt."
    //
    //   Aynı dosyada `var FILM_ANALIZLERI` ve `var FilmOdulleri` VAR ile
    //   tanımlı — onlar window'a eklenir. İkisi arasındaki fark bu hatayı
    //   doğurdu: bir veri okunuyor, diğeri okunmuyordu.
    //
    // NEDEN TEST YAKALAMADI: test betiği veriyi `globalThis.FILM_KUTUPHANESI =`
    //   diye ÖZELLİK olarak atıyordu — yani tarayıcıdan farklı davranıyordu
    //   ve hatayı gizliyordu. Test artık dosyaları TEK kapsamda çalıştırıp
    //   tarayıcıyı birebir taklit ediyor.
    //
    // DOĞRU YOL: `typeof` korumalı ÇIPLAK ad. Bu, hem sözel bildirimi hem
    // window özelliğini kapsar — dosya hangi yolla yüklenirse yüklensin çalışır.
    // (kartlar.js de aynı deseni kullanıyor: `typeof FILM_KUTUPHANESI !== 'undefined'`.)
    function filmlerAl() {
        if (typeof FILM_KUTUPHANESI === 'undefined') return [];
        return FILM_KUTUPHANESI;
    }

    // "7.4" -> 7.4 ; geçersizse null
    function puanCevir(deger) {
        var n = parseFloat(deger);
        return Number.isFinite(n) ? n : null;
    }

    // IMDb Agirlikli Bayes Puani: WR = (v/(v+m))*R + (m/(v+m))*C
    // Cok oy alip yuksek puan alan gercek basyapitlar onde olur; az oylu
    // bilinmedik filmler sadece yuksek puanla ust siralara cikamaz.
    function agirlikliPuan(f, mEsik) {
        var r = puanCevir(f.imdb);
        if (r === null) return -1;
        var v = Number(f.imdb_oy) || 0;
        var m = mEsik || 50000;
        var C = 7.0;
        return (v / (v + m)) * r + (m / (v + m)) * C;
    }

    function puanOySirala(a, b) {
        var wb = agirlikliPuan(b, 50000);
        var wa = agirlikliPuan(a, 50000);
        if (Math.abs(wb - wa) > 0.0001) return wb - wa;
        return (Number(b.imdb_oy) || 0) - (Number(a.imdb_oy) || 0);
    }

    // OSCAR TESPİTİ — Türkçe etiketlerde Akademi Ödülleri "Akademi Ödülü"
    // içerir ("En İyi Film Akademi Ödülü"). DİKKAT: "Saturn Ödülü",
    // "Hugo Ödülü", "Altın Küre Ödülü" de "Ödülü" içerir ama Oscar DEĞİL.
    // Bu yüzden yalnızca "Akademi" kelimesine bakıyoruz — dar ve kesin.
    function akademiMi(ad) {
        return /akademi/i.test(ad);
    }

    // Bir filmdeki Oscar kayıtları: {kazanilan, adaylik}
    function oscarSay(film) {
        var sonuc = { kazanilan: 0, adaylik: 0 };
        var liste = odulAl(film.id);
        for (var i = 0; i < liste.length; i++) {
            if (!akademiMi(liste[i].a)) continue;
            if (liste[i].k) sonuc.kazanilan++; else sonuc.adaylik++;
        }
        return sonuc;
    }

    // Bir filmdeki TOPLAM ödül sayısı (her tür)
    function odulSay(film) {
        var liste = odulAl(film.id);
        var k = 0, a = 0;
        for (var i = 0; i < liste.length; i++) {
            if (liste[i].k) k++; else a++;
        }
        return { kazanilan: k, adaylik: a, toplam: liste.length };
    }

    // ── KURAL TİPLERİ ────────────────────────────────────────────────────
    //
    // Kural tabanlı liste çoğu zaman yeterli (tür + puan). Ama iki durum
    // kurala SIĞMAZ ve ayrı araç gerekir:
    //
    //  1) SERİ/FRANCHISE (Marvel, Star Wars...): "Marvel filmi" bir tür
    //     değildir; ad desenine bakılır. Desen DAR tutulur — `blade`
    //     yazmak "Blade Runner"ı da yakalar (yanlış), o yüzden `^blade$`
    //     gibi çapa kullanılır.
    //
    //  2) ÖZNEL TEMA ("zihin bükücü", "rahatsız edici sinema"): bunun
    //     ölçülebilir kuralı yoktur; kürasyon gerekir. Yine de liste
    //     KOPMAMASI için kimlikler kütüphaneye karşı süzülür — film
    //     silinirse listeden kendiliğinden düşer.

    // Ad deseni ile seçim (franchise).
    function adKurali(re) {
        return function (f) { return re.test(f.ad || ''); };
    }

    // Açık kimlik listesi (özel tema). Sıra KORUNUR — en önemli film
    // başta. `sec` kütüphanede olmayan kimliği sessizce yok sayar.
    function kimlikListesi(idler) {
        var sira = {};
        for (var i = 0; i < idler.length; i++) sira[idler[i]] = i;
        return {
            sec: function (f) { return sira[f.id] !== undefined; },
            sirala: function (a, b) { return sira[a.id] - sira[b.id]; },
        };
    }

    // ── ÖZEL TEMA KİMLİK LİSTELERİ ───────────────────────────────────────
    // Açık liste TEK YERDE tanımlanır; hem `sec` hem `sirala` buradan
    // beslenir (aynı diziyi iki kez yazmak kayma riskidir).
    var ZIHIN_BUKUCU_IDLER = [
        '2001-space-odyssey', 'inception', 'the-matrix', 'memento', 'interstellar',
        'the-prestige', 'shutter-island', 'mulholland-drive', 'donnie-darko', 'fight-club',
        'arrival', 'eternal-sunshine', 'se7en', 'the-sixth-sense', 'the-truman-show',
        'blade-runner', 'blade-runner-2049', 'perfect-blue', 'paprika', 'akira',
        'ghost-in-the-shell', 'annihilation', 'under-the-skin', 'solaris', 'stalker',
        'la-jetee', 'twelve-monkeys', 'being-john-malkovich', 'synecdoche-new-york',
        'enemy', 'predestination', 'the-fountain', 'mr-nobody', 'lost-highway',
        'primer', 'coherence', 'moon', 'ex-machina', 'her', 'oldboy', 'gone-girl',
        'prisoners', 'source-code', 'the-game', 'everything-everywhere-all-at-once',
        'the-lobster', 'sorry-to-bother', 'eraserhead',
    ];
    var RAHATSIZ_IDLER = [
        'sal-or-the-120-days-of-sodom', 'a-clockwork-orange', 'requiem-for-a-dream',
        'come-and-see', 'antichrist', 'nymphomaniac', 'dogville', 'funny-games',
        'trainspotting', 'eraserhead', 'blue-velvet', 'videodrome', 'audition',
        'ichi-the-killer', 'oldboy', 'sympathy-for-mr-vengeance', 'lady-vengeance',
        'the-chaser', 'dogtooth', 'titane', 'the-skin-i-live-in', 'melancholia',
        'under-the-skin', 'nightcrawler', 'el-topo', 'the-holy-mountain',
        'the-wailing', 'the-lighthouse', 'suspiria', 'deep-red',
    ];

    // ── KÜRATÖRLÜ LİSTELER ───────────────────────────────────────────────
    //
    // Her liste: nasıl SEÇİLECEK (kural) + nasıl SIRALANACAK (sirala) +
    // kaç film gösterilecek (enCok).
    //
    // `enCok` neden var: "IMDb Top 250" adı 250 film vaat ediyor ama
    // kütüphanede 206 film var. 250'yi zorlamak yerine en iyi N tanesini
    // gösteriyoruz. Liste adının yanındaki sayı GERÇEK sayıyı söyler
    // ("Top 250" yazıp 12 film göstermek yanıltıcı olurdu).
    //
    // ── 24 Eylul 2026: 60 -> 250 ────────────────────────────────────────
    // Kullanici bildirdi: "listelerin sayisi 60 da kalmis demekki yeni
    // filmler eklenmiyor". Kural tabanli yapi CALISIYORDU (yeni filmler
    // kurala uyuyorsa girer) ama enCok: 60 her listeyi 60 ta KESIYORDU.
    // 427 filmle "Altin Cag" (1980 oncesi) ve "IMDb Zirvesi" 60 i coktan
    // asmis durumda; kullanici eklenen filmleri goremiyordu cunku listeler
    // doluydu ve kesme noktasi onlarin ALTINDA kaliyordu.
    //
    // 250 secildi: kutuphanenin tamami (427) icin ust sinir olmaya devam
    // ediyor ama hicbir liste pratikte bu sinira dayanmiyor. Boylece
    // "kesme" davranisi korunuyor (bozuk veri durumunda liste sonsuz
    // uzamasin) ama yeni filmler gorunur hale geliyor.

    var TANIMLAR = [
        {
            id: 'imdb-zirve',
            ad: 'IMDb Zirvesi',
            // NEDEN "Top 250" DEĞİL: kütüphane 206 film. "Top 250" yazıp
            // 206 film göstermek (ya da 250'ye ulaşmadan liste bitirmek)
            // yanıltıcı olurdu. Ad, kütüphanenin kendi zirvesini anlatıyor.
            aciklama: 'Kütüphanedeki en yüksek IMDb puanlı filmler.',
            ikon: 'yildiz',
            renk: '#f5c518',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return p !== null && p >= 8.0;
            },
            sirala: function (a, b) {
                return puanOySirala(a, b);
            },
            enCok: 250,
        },
        {
            id: 'oscar-kazananlar',
            ad: 'Oscar Kazananlar',
            aciklama: 'Akademi Ödülü kazanmış filmler.',
            ikon: 'kupa',
            renk: '#d9a441',
            sec: function (f) { return oscarSay(f).kazanilan > 0; },
            sirala: function (a, b) {
                var fark = oscarSay(b).kazanilan - oscarSay(a).kazanilan;
                return fark !== 0 ? fark : b.yil - a.yil;
            },
            enCok: 250,
        },
        {
            id: 'oscar-adaylari',
            ad: 'Oscar Adayları',
            aciklama: 'Akademi Ödülleri\'ne aday gösterilmiş filmler.',
            ikon: 'yildiz',
            renk: '#8b949e',
            sec: function (f) {
                var s = oscarSay(f);
                // Yalnızca ADAY olup hiç kazanmamış olanlar: "aday" listesinde
                // kazananları da göstermek listeyi anlamsızlaştırırdı.
                return s.adaylik > 0 && s.kazanilan === 0;
            },
            sirala: function (a, b) {
                return oscarSay(b).adaylik - oscarSay(a).adaylik;
            },
            enCok: 250,
        },
        {
            id: 'en-cok-odullu',
            ad: 'En Çok Ödüllü',
            aciklama: 'Her ödül töreninden toplamda en çok ödül almış filmler.',
            ikon: 'parilti',
            renk: '#58a6ff',
            sec: function (f) { return odulSay(f).toplam >= 3; },
            sirala: function (a, b) {
                var fark = odulSay(b).kazanilan - odulSay(a).kazanilan;
                return fark !== 0 ? fark : b.yil - a.yil;
            },
            enCok: 250,
        },
        {
            id: 'klasikler',
            ad: 'Altın Çağ',
            aciklama: '1980 öncesi sinemanın temel taşları.',
            ikon: 'film',
            renk: '#c9d1d9',
            sec: function (f) { return f.yil < 1980; },
            // Eskiden yeniye: sinema tarihi sırası, "altın çağ" anlatısına uyar
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },
        {
            id: 'yeni-usta-isleri',
            ad: 'Modern Başyapıtlar',
            aciklama: '2000 sonrası, eleştirmenlerin ve seyircinin ortak beğendiği filmler.',
            ikon: 'kamera',
            renk: '#79b8ff',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return f.yil >= 2000 && p !== null && p >= 7.8;
            },
            sirala: function (a, b) { return b.yil - a.yil; },
            enCok: 250,
        },

        // ══ FRANCHISE / SERİ LİSTELERİ (4 Ekim 2026) ═══════════════════════
        // Kullanıcı isteği: "marvel filmleri, en iyi korku filmleri gibi
        // listeler ekleyelim."
        //
        // ⚠️ DESEN NEDEN ÇAPALI (`^`): naif `blade` deseni "Blade Runner"ı,
        // `logan` deseni "Logan's Run"ı yakalar — ikisi de Marvel DEĞİL.
        // Bu yüzden ad BAŞINDAN eşleşme + yanlış pozitifler açıkça elenir.
        {
            id: 'marvel',
            ad: 'Marvel Evreni',
            aciklama: 'Marvel karakterlerinin beyazperde uyarlamaları — Avengers\'tan X-Men\'e.',
            ikon: 'maske',
            renk: '#e23636',
            sec: function (f) {
                // Yanlış pozitifler: "Blade Runner" (1982/2017) Bilim Kurgu;
                // "Logan's Run" (1976) distopya. İkisi de Marvel değil.
                if (/^blade runner|^logan's run|^logan s run/i.test(f.ad)) return false;
                return /^(the )?(avengers|iron man|captain america|thor|the incredible hulk|guardians of the galaxy|ant-man|doctor strange|black panther|spider-man|the amazing spider-man|captain marvel|black widow|shang-chi|eternals|deadpool|venom|x-men|the wolverine|logan|blade|fantastic four|morbius|kraven)/i.test(f.ad);
            },
            sirala: function (a, b) { return a.yil - b.yil; },   // kronolojik
            enCok: 250,
        },
        {
            id: 'dc',
            ad: 'DC Evreni',
            aciklama: 'DC karakterlerinin sinema uyarlamaları — Batman\'den Superman\'e.',
            ikon: 'maske',
            renk: '#0476f2',
            sec: adKurali(/^(the )?(batman|superman|wonder woman|justice league|suicide squad|the suicide squad|aquaman|shazam|joker|birds of prey|the flash|black adam|green lantern|constantine|watchmen|v for vendetta)/i),
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },
        {
            id: 'star-wars',
            ad: 'Star Wars',
            aciklama: 'Uzak, çok uzak bir galaksideki tüm filmler.',
            ikon: 'girdap',
            renk: '#ffe81f',
            sec: adKurali(/^star wars|^rogue one|^solo: a star wars/i),
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },
        {
            id: 'harry-potter',
            ad: 'Harry Potter',
            aciklama: 'Hogwarts büyücülük dünyasının tamamı.',
            ikon: 'yildiz',
            renk: '#c9a227',
            sec: adKurali(/^harry potter|^fantastic beasts/i),
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },
        {
            id: 'orta-dunya',
            ad: 'Orta Dünya',
            aciklama: 'Yüzüklerin Efendisi ve Hobbit üçlemeleri.',
            ikon: 'pusula',
            renk: '#d4af37',
            sec: adKurali(/lord of the rings|^the hobbit/i),
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },

        // ══ TÜR ZİRVELERİ (4 Ekim 2026) ════════════════════════════════════
        // Eşikler ÖLÇÜLEREK seçildi (bkz. _liste_kural_olc.js): her liste
        // ne çok dar (boş/tek film) ne de çok geniş (anlamsız) olsun.
        {
            id: 'korku-zirve',
            ad: 'En İyi Korku Filmleri',
            aciklama: 'Puanı en yüksek korku filmleri — klasiklerden modern kabuslara.',
            ikon: 'alev',
            renk: '#e05a5a',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Korku') >= 0 && p !== null && p >= 7.0;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'bilim-kurgu-zirve',
            ad: 'En İyi Bilim Kurgu',
            aciklama: 'Uzaydan yapay zekâya, türün en yüksek puanlı filmleri.',
            ikon: 'girdap',
            renk: '#58a6ff',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Bilim Kurgu') >= 0 && p !== null && p >= 7.8;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'suc-zirve',
            ad: 'En İyi Suç Filmleri',
            aciklama: 'Mafyadan polisiye\'ye, suç türünün zirvesi.',
            ikon: 'kilit',
            renk: '#8b949e',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Suç') >= 0 && p !== null && p >= 7.8;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'animasyon-zirve',
            ad: 'En İyi Animasyon',
            aciklama: 'Çizimden CGI\'ya, animasyonun en beğenilen örnekleri.',
            ikon: 'parilti',
            renk: '#7ee787',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Animasyon') >= 0 && p !== null && p >= 7.8;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'western',
            ad: 'Western',
            aciklama: 'Vahşi Batı\'nın tozlu yolları ve sessiz kahramanları.',
            ikon: 'pusula',
            renk: '#c9a227',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Western') >= 0 && p !== null && p >= 7.0;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'savas',
            ad: 'Savaş Filmleri',
            aciklama: 'Cepheden cepheye, savaşın sinemadaki en güçlü anlatımları.',
            ikon: 'uyari',
            renk: '#a3714f',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Savaş') >= 0 && p !== null && p >= 7.5;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },

        // ══ ÖZEL TEMA LİSTELERİ (kürasyon) ═════════════════════════════════
        {
            id: 'zihin-bukucu',
            ad: 'Zihin Bükücüler',
            aciklama: 'Seyirciyi yanıltan, zamanı ve gerçeği eğip büken filmler.',
            ikon: 'girdap',
            renk: '#a371f7',
            sec: kimlikListesi(ZIHIN_BUKUCU_IDLER).sec,
            sirala: kimlikListesi(ZIHIN_BUKUCU_IDLER).sirala,
            enCok: 250,
        },
        {
            id: 'rahatsiz-edici',
            ad: 'Rahatsız Edici Sinema',
            aciklama: 'Sınırları zorlayan, seyirciyi huzursuz bırakmayı amaçlayan filmler. (Ağır içerik.)',
            ikon: 'uyari',
            renk: '#8b2f2f',
            sec: kimlikListesi(RAHATSIZ_IDLER).sec,
            sirala: kimlikListesi(RAHATSIZ_IDLER).sirala,
            enCok: 250,
        },

        // ══ DÖNEM / KÖKEN LİSTELERİ ═════════════════════════════════════════
        {
            id: 'sessiz-sinema',
            ad: 'Sessiz Sinema',
            aciklama: 'Sesin gelişinden önce, 1930 öncesi sinemanın kurucu filmleri.',
            ikon: 'film',
            renk: '#c9d1d9',
            sec: function (f) { return f.yil < 1930; },
            sirala: function (a, b) { return a.yil - b.yil; },
            enCok: 250,
        },
        {
            id: 'anime',
            ad: 'Anime',
            aciklama: 'Japon animasyonunun ustalarından seçkin yapımlar.',
            ikon: 'yildiz',
            renk: '#ff7b72',
            sec: function (f) {
                if ((f.turler || []).indexOf('Animasyon') < 0) return false;
                return /Miyazaki|Satoshi Kon|Shinkai|Takahata|Mamoru Oshii|Otomo|Anno|Hosoda|Yoshiaki|Masaaki|Katsuhiro|Isao|Makoto|Hayao|Satoshi|Şinkay/i.test(f.yonetmen_adi || '');
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'turk-sinemasi',
            ad: 'Türk Sineması',
            aciklama: 'Yerli sinemanın öne çıkan yönetmenleri ve filmleri.',
            ikon: 'film',
            renk: '#e05252',
            sec: function (f) {
                return /Ceylan|Demirkubuz|Kaplanoğlu|Özpetek|Yılmaz Erdoğan|Yılmaz Güney|Emin Alper|Ömer Kavur|Atıf Yılmaz|Kartal Tibet|Reha Erdem|Zeki Ökten|Metin Erksan|Lütfi Akad|Yavuz Turgul|Çağan Irmak|Can Ulkay|Ferzan|Onur Ünlü|Tolga Karaçelik/i.test(f.yonetmen_adi || '');
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
        {
            id: 'epik',
            ad: 'Epik Filmler',
            aciklama: 'Üç saati aşan, sabır ve ihtişam isteyen büyük yapımlar.',
            ikon: 'saat',
            renk: '#d29922',
            sec: function (f) { return f.sure >= 170; },
            sirala: function (a, b) { return b.sure - a.sure; },
            enCok: 250,
        },
        {
            id: 'belgesel',
            ad: 'Belgeseller',
            aciklama: 'Gerçeğin peşindeki en iyi belgesel yapımlar.',
            ikon: 'kamera',
            renk: '#39c5cf',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (f.turler || []).indexOf('Belgesel') >= 0 && p !== null && p >= 7.0;
            },
            sirala: function (a, b) { return puanOySirala(a, b); },
            enCok: 250,
        },
    ];

    // ── Genel API ────────────────────────────────────────────────────────

    function filmleriSec(tanim) {
        var hepsi = filmlerAl().filter(tanim.sec);
        hepsi.sort(tanim.sirala);
        return hepsi.slice(0, tanim.enCok);
    }

    // Tüm listelerin ÖZETİ: sayaç ve kapak afişleriyle.
    // Ana sayfada ve listeler.html'de kart çizmek için kullanılır.
    //
    // `kapakSayisi` neden parametre: kart düzeni değişirse (3'lü kolaj yerine
    // 4'lü ızgara gibi) çağıran taraf karar verir, bu dosya düzeni bilmez.
    //
    // VARSAYILAN 3: arayüzdeki kolaj 3 afiş kullanıyor (solda büyük, sağda
    // iki küçük). Çağıran sayı vermezse 3 gelir — düzenle tutarlı olsun.
    function hepsi(kapakSayisi) {
        var kapak = kapakSayisi || 3;
        return TANIMLAR.map(function (t) {
            var filmler = filmleriSec(t);
            return {
                id: t.id,
                ad: t.ad,
                aciklama: t.aciklama,
                ikon: t.ikon,
                renk: t.renk,
                sayi: filmler.length,
                kapaklar: filmler.slice(0, kapak).map(function (f) {
                    return { id: f.id, ad: f.ad, afis: f.afis };
                }),
            };
        });
        // NOT: boş listeler de döner (sayi: 0). Gizleme kararı ARAYÜZDE
        // verilir — veri katmanı gerçeği söyler, sunum karar verir.
    }

    function filmler(id) {
        var tanim = null;
        for (var i = 0; i < TANIMLAR.length; i++) {
            if (TANIMLAR[i].id === id) { tanim = TANIMLAR[i]; break; }
        }
        if (!tanim) return null;
        return {
            id: tanim.id, ad: tanim.ad, aciklama: tanim.aciklama,
            ikon: tanim.ikon, renk: tanim.renk,
            filmler: filmleriSec(tanim),
        };
    }

    var API = {
        hepsi: hepsi,
        filmler: filmler,
        tanimlar: TANIMLAR,
        // Test/araç için açık yardımcılar
        _oscarSay: oscarSay,
        _odulSay: odulSay,
    };

    kok.ListelerKurator = API;
    if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : globalThis);

// ── Node'da doğrudan çalıştırılırsa: kural raporu ────────────────────────
//
// NEDEN: arayüzü kurmadan ÖNCE her kuralın kaç film bulduğunu görmek
// gerekir. Boş liste döndüren bir kural, sayfada boş kutu olarak görünür
// ve sebebi anlaşılmaz. Bu rapor "hangi kural işe yaramıyor" sorusunu
// arayüzü açmadan cevaplar.
if (typeof require !== 'undefined' && require.main === module) {
    const fs = require('fs');
    const path = require('path');
    const KOK = __dirname;

    // Veri dosyalarını yükle (tarayıcıdaki global'lerin Node karşılığı)
    const yukle = function (dosya, degisken) {
        try {
            const kod = fs.readFileSync(path.join(KOK, dosya), 'utf8');
            return new Function(kod + '\n; return typeof ' + degisken +
                ' !== "undefined" ? ' + degisken + ' : undefined;')();
        } catch (e) { return undefined; }
    };

    globalThis.FILM_KUTUPHANESI = yukle('veriler.js', 'FILM_KUTUPHANESI');
    const odulModul = yukle('veriler-odul.js', 'FilmOdulleri');
    globalThis.FilmOdulleri = odulModul;

    if (!globalThis.FILM_KUTUPHANESI) {
        console.error('veriler.js okunamadi');
        process.exit(1);
    }

    console.log('kutuphane : ' + globalThis.FILM_KUTUPHANESI.length + ' film');
    console.log('odul modulu: ' + (odulModul ? 'yuklendi' : 'YOK (odul listeleri bos kalir)'));
    console.log('');

    const sonuc = module.exports.hepsi(1);
    sonuc.forEach(function (l) {
        const dolu = l.sayi > 0 ? '' : '   <-- BOS!';
        console.log('  ' + String(l.sayi).padStart(4) + '  ' + l.ad +
            (l.kapaklar[0] ? '  (ilk: ' + l.kapaklar[0].ad + ')' : '') + dolu);
    });

    const bos = sonuc.filter((l) => l.sayi === 0);
    console.log('');
    if (bos.length) {
        console.log(bos.length + ' liste BOS. Kural esigini gevsetmek gerekebilir:');
        bos.forEach((l) => console.log('   - ' + l.ad));
    } else {
        console.log('Tum listeler dolu.');
    }
}

// listeler-kurator.js — TVLaby Popüler Dizi Listeleri (kural tabanlı, dinamik).
(function (kok) {
    'use strict';

    function filmlerAl() {
        if (typeof FILM_KUTUPHANESI === 'undefined') return [];
        return FILM_KUTUPHANESI;
    }

    function puanCevir(p) {
        var n = parseFloat(String(p || '').replace(',', '.'));
        return Number.isFinite(n) ? n : null;
    }

    function turVar(f, t) { return (f.turler || []).indexOf(t) >= 0; }
    function temaVar(f, t) { return (f.temalar || []).indexOf(t) >= 0; }

    // IMDb Agirlikli Bayes Puani: WR = (v/(v+m))*R + (m/(v+m))*C
    // Az oylu (orn. 5 oylu 9.8) bilinmedik kayitlarin gercek basyapitlarin onune gecmesini engeller.
    function agirlikliPuan(f, mEsik) {
        var r = puanCevir(f.imdb);
        if (r === null) return -1;
        var v = Number(f.imdb_oy) || 0;
        var m = mEsik || 25000;
        var C = 7.2;
        return (v / (v + m)) * r + (m / (v + m)) * C;
    }

    function puanSirala(a, b) {
        var wb = agirlikliPuan(b, 25000);
        var wa = agirlikliPuan(a, 25000);
        if (Math.abs(wb - wa) > 0.0001) return wb - wa;
        return (Number(b.imdb_oy) || 0) - (Number(a.imdb_oy) || 0);
    }

    function nisPuanSirala(a, b) {
        var wb = agirlikliPuan(b, 8000);
        var wa = agirlikliPuan(a, 8000);
        if (Math.abs(wb - wa) > 0.0001) return wb - wa;
        return (Number(b.imdb_oy) || 0) - (Number(a.imdb_oy) || 0);
    }

    function yeterliOy(f, alt) {
        return (Number(f.imdb_oy) || 0) >= (alt || 500);
    }

    var TANIMLAR = [
        {
            id: 'imdb-zirvesi-diziler',
            ad: 'IMDb Zirvesi Diziler',
            aciklama: 'Yüksek puan ve yüksek oy oranıyla televizyon tarihinin en güçlü başyapıt dizileri.',
            ikon: 'kupa',
            renk: '#f5c451',
            sec: function (f) { var p = puanCevir(f.imdb); return p !== null && p >= 8.2 && yeterliOy(f, 5000); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'turk-dizi-efsaneleri',
            ad: 'Türk Dizi Efsaneleri',
            aciklama: 'Kurtlar Vadisi\'nden Behzat Ç.\'ye, Ezel\'den Gibi\'ye unutulmaz yerli diziler.',
            ikon: 'yildiz',
            renk: '#ff4d6d',
            sec: function (f) { return (turVar(f, 'Türk Dizisi') || temaVar(f, '#Türk Dizisi')) && yeterliOy(f, 300); },
            sirala: nisPuanSirala,
            enCok: 150
        },
        {
            id: 'suc-ve-mafya',
            ad: 'Suç, Polisiye & Mafya',
            aciklama: 'Breaking Bad, The Sopranos, The Wire ve nefes kesen suç dünyaları.',
            ikon: 'hedef',
            renk: '#e84c58',
            sec: function (f) { var p = puanCevir(f.imdb); return turVar(f, 'Suç') && (p === null || p >= 7.5); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'bilim-kurgu-distopya',
            ad: 'Bilim Kurgu & Distopya',
            aciklama: 'Dark, Severance, Black Mirror, Westworld ve zihin açan gelecek evrenleri.',
            ikon: 'yildizlar',
            renk: '#22d3ee',
            sec: function (f) { var p = puanCevir(f.imdb); return turVar(f, 'Bilim Kurgu') && (p === null || p >= 7.4); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'fantastik-evrenler',
            ad: 'Fantastik Evrenler',
            aciklama: 'Game of Thrones, House of the Dragon, The Witcher ve destansı dünyalar.',
            ikon: 'alev',
            renk: '#c06cff',
            sec: function (f) { var p = puanCevir(f.imdb); return turVar(f, 'Fantastik') && (p === null || p >= 7.4); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'gizem-ve-gerilim',
            ad: 'Gizem & Psikolojik Gerilim',
            aciklama: 'Her bölümde yeni bir soru işareti bırakan, teoriler kurduran gerilim dizileri.',
            ikon: 'goz',
            renk: '#a855f7',
            sec: function (f) { var p = puanCevir(f.imdb); return (turVar(f, 'Gizem') || turVar(f, 'Gerilim')) && (p === null || p >= 7.5); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'komedi-ve-sitcom',
            ad: 'Komedi & Sitcom Klasikleri',
            aciklama: 'Friends, The Office, Brooklyn Nine-Nine, Gibi ve kahkaha garantili yapımlar.',
            ikon: 'kalp',
            renk: '#fbbf24',
            sec: function (f) { var p = puanCevir(f.imdb); return turVar(f, 'Komedi') && (p === null || p >= 7.5); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'anime-basypitlari',
            ad: 'Anime Başyapıtları',
            aciklama: 'Attack on Titan, Death Note, Fullmetal Alchemist ve unutulmaz Japon animeleri.',
            ikon: 'parilti',
            renk: '#f47521',
            sec: function (f) { return turVar(f, 'Anime') || temaVar(f, '#Anime'); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'k-drama-seckisi',
            ad: 'Kore Dizileri (K-Drama)',
            aciklama: 'Squid Game\'den duygusal ve gerilimli Kore başyapıtlarına özel seçki.',
            ikon: 'kalp',
            renk: '#ff77c8',
            sec: function (f) { return temaVar(f, '#K-Drama'); },
            sirala: puanSirala,
            enCok: 150
        },
        {
            id: 'korku-ve-karanlik',
            ad: 'Korku & Karanlık Geceler',
            aciklama: 'Işıkları kapatıp izlemeye cesaret isteyen korku ve doğaüstü diziler.',
            ikon: 'uyari',
            renk: '#ef4444',
            sec: function (f) { return turVar(f, 'Korku'); },
            sirala: puanSirala,
            enCok: 150
        },
        {
            id: 'tarihi-ve-donem',
            ad: 'Tarih & Dönem Dizileri',
            aciklama: 'Vikings, Peaky Blinders, Chernobyl, Muhteşem Yüzyıl ve tarihi destanlar.',
            ikon: 'saat',
            renk: '#d9a441',
            sec: function (f) { return turVar(f, 'Tarih') || turVar(f, 'Savaş'); },
            sirala: puanSirala,
            enCok: 150
        },
        {
            id: 'aksiyon-ve-macera',
            ad: 'Aksiyon & Adrenalin',
            aciklama: 'Temposu bir an bile düşmeyen yüksek aksiyonlu diziler.',
            ikon: 'simsek',
            renk: '#38bdf8',
            sec: function (f) { var p = puanCevir(f.imdb); return (turVar(f, 'Aksiyon') || turVar(f, 'Macera')) && (p === null || p >= 7.5); },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'animasyon-dunyasi',
            ad: 'Yetişkin & Kült Animasyon',
            aciklama: 'Arcane, Rick and Morty, BoJack Horseman, Avatar ve en iyi animasyon dizileri.',
            ikon: 'yildizlar',
            renk: '#34d399',
            sec: function (f) { return turVar(f, 'Animasyon'); },
            sirala: puanSirala,
            enCok: 150
        },
        {
            id: 'son-yillarin-en-iyileri',
            ad: '2020 Sonrası En İyiler',
            aciklama: 'Yeni nesil dijital platformların son yıllarda öne çıkan en güçlü dizileri.',
            ikon: 'takvim',
            renk: '#c084fc',
            sec: function (f) { var p = puanCevir(f.imdb); return (f.yil || 0) >= 2020 && (p === null || p >= 7.6); },
            sirala: function (a, b) { return (b.yil || 0) - (a.yil || 0) || puanSirala(a, b); },
            enCok: 200
        },
        {
            id: 'tamamlanmis-maraton',
            ad: 'Baştan Sona Bitmiş Diziler',
            aciklama: 'Yeni sezon beklemeden tek nefeste bitirebileceğin tamamlanmış efsaneler.',
            ikon: 'tik',
            renk: '#2dd4bf',
            sec: function (f) { var p = puanCevir(f.imdb); return temaVar(f, '#Tamamlandı') && p !== null && p >= 8.0; },
            sirala: puanSirala,
            enCok: 200
        },
        {
            id: 'belgesel-diziler',
            ad: 'Belgesel Diziler',
            aciklama: 'Gerçek olaylar, doğa, suç ve tarih üzerine çarpıcı belgesel serileri.',
            ikon: 'kamera',
            renk: '#60a5fa',
            sec: function (f) { return turVar(f, 'Belgesel'); },
            sirala: puanSirala,
            enCok: 150
        }
    ];

    function filmleriSec(tanim) {
        var hepsi = filmlerAl().filter(tanim.sec);
        hepsi.sort(tanim.sirala);
        return hepsi.slice(0, tanim.enCok);
    }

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
                })
            };
        });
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
            filmler: filmleriSec(tanim)
        };
    }

    var API = {
        hepsi: hepsi,
        filmler: filmler,
        tanimlar: TANIMLAR,
        _oscarSay: function () { return 0; },
        _odulSay: function () { return 0; }
    };

    kok.ListelerKurator = API;
    if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

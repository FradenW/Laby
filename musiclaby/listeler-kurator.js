// listeler-kurator.js — MusicLaby Seçkin & Popüler Müzik Listeleri.
(function (kok) {
    'use strict';

    function albumlerAl() {
        if (typeof FILM_KUTUPHANESI === 'undefined') return [];
        return FILM_KUTUPHANESI;
    }

    function agirlikliSkor(a) {
        var r = parseFloat(String(a.imdb || a.puan || '0').replace(',', '.')) || 0;
        var v = Number(a.imdb_oy) || 0;
        if (r > 0 && v > 0) {
            var m = 25000, C = 7.5;
            var wr = (v / (v + m)) * r + (m / (v + m)) * C;
            return wr * Math.log10(v + 10);
        }
        return v;
    }

    function benzersizSec(filtre, limit) {
        var gor = {};
        var res = [];
        var list = albumlerAl().filter(filtre).sort(function (a, b) {
            return agirlikliSkor(b) - agirlikliSkor(a) || (b.imdb_oy || 0) - (a.imdb_oy || 0);
        });
        for (var i = 0; i < list.length && res.length < limit; i++) {
            if (gor[list[i].sanatciId]) continue;
            gor[list[i].sanatciId] = true;
            res.push(list[i]);
        }
        return res;
    }

    var TANIMLAR = [
        {
            id: 'tum-zamanlar',
            ad: 'Tüm Zamanların En Efsane Albümleri',
            aciklama: 'Müzik tarihine yön veren, kuşaklar boyu dinlenen kült başyapıtlar.',
            sec: function () { return benzersizSec(function () { return true; }, 40); }
        },
        {
            id: 'anadolu-ve-turkce-rock',
            ad: 'Anadolu Rock & Türkçe Rock Efsaneleri',
            aciklama: 'Barış Manço ve Cem Karaca\'dan Duman ve Mor ve Ötesi\'ne Türkçe rock mirası.',
            sec: function () {
                return benzersizSec(function (a) {
                    return a.turkce && (a.turler.indexOf('Anadolu Rock') !== -1 || a.turler.indexOf('Türkçe Rock') !== -1);
                }, 36);
            }
        },
        {
            id: 'turkce-rap-klasikleri',
            ad: 'Türkçe Rap\'in Temel Taşları',
            aciklama: 'Ceza, Sagopa Kajmer, Ezhel ve Türkçe rap sahnesinin unutulmaz albümleri.',
            sec: function () {
                return benzersizSec(function (a) { return a.turler.indexOf('Türkçe Rap') !== -1; }, 32);
            }
        },
        {
            id: 'metal-zirvesi',
            ad: 'Heavy Metal & Hard Rock Zirvesi',
            aciklama: 'Black Sabbath, Metallica, Iron Maiden, Tool ve metal tarihinin ağır topları.',
            sec: function () {
                return benzersizSec(function (a) {
                    return a.turler.indexOf('Metal') !== -1 || a.turler.indexOf('Hard Rock') !== -1;
                }, 36);
            }
        },
        {
            id: 'hip-hop-klasikleri',
            ad: 'Dünya Hip-Hop & Rap Klasikleri',
            aciklama: '2Pac ve Nas\'tan Kendrick Lamar, Eminem ve Kanye West\'e efsane albümler.',
            sec: function () {
                return benzersizSec(function (a) { return a.turler.indexOf('Hip-Hop / Rap') !== -1; }, 36);
            }
        },
        {
            id: 'progressive-psychedelic',
            ad: 'Progressive & Psychedelic Yolculuk',
            aciklama: 'Pink Floyd, King Crimson, Tool, Tame Impala ve konsept albüm başyapıtları.',
            sec: function () {
                return benzersizSec(function (a) {
                    return a.turler.indexOf('Progressive Rock') !== -1 || a.turler.indexOf('Psychedelic Rock') !== -1;
                }, 30);
            }
        },
        {
            id: 'gece-alternatif',
            ad: 'Gece Dinlenecek Alternatif & Indie Albümler',
            aciklama: 'Radiohead, Arctic Monkeys, Lana Del Rey, Cigarettes After Sex ve derin atmosferler.',
            sec: function () {
                return benzersizSec(function (a) {
                    return a.turler.indexOf('Alternatif') !== -1 || a.turler.indexOf('Indie Rock') !== -1;
                }, 36);
            }
        },
        {
            id: 'caz-ve-soul',
            ad: 'Caz & Soul Başyapıtları',
            aciklama: 'Miles Davis, John Coltrane, Amy Winehouse, Frank Ocean ve zamansız kayıtlar.',
            sec: function () {
                return benzersizSec(function (a) {
                    return a.turler.indexOf('Caz') !== -1 || a.turler.indexOf('R&B / Soul') !== -1;
                }, 32);
            }
        }
    ];

    function hepsi(kapakSayisi) {
        var kapak = kapakSayisi || 10;
        return TANIMLAR.map(function (t) {
            var liste = t.sec();
            return {
                id: t.id,
                ad: t.ad,
                aciklama: t.aciklama,
                sayi: liste.length,
                kapaklar: liste.slice(0, kapak).map(function (a) {
                    return { id: a.id, ad: a.ad, afis: a.afis, yil: a.yil || '', sanatci: a.sanatci || '' };
                })
            };
        });
    }

    function filmler(id) {
        for (var i = 0; i < TANIMLAR.length; i++) {
            if (TANIMLAR[i].id === id) {
                return {
                    id: TANIMLAR[i].id,
                    ad: TANIMLAR[i].ad,
                    aciklama: TANIMLAR[i].aciklama,
                    filmler: TANIMLAR[i].sec()
                };
            }
        }
        return null;
    }

    var API = { hepsi: hepsi, filmler: filmler, tanimlar: TANIMLAR };
    kok.ListelerKurator = API;
    if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

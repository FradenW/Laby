// yeni-filmler.js — Ana sayfadaki "Yeni Diziler" şeridi.
//
// NE YAPAR: `veriler-vizyon.js`'teki id listesini okur, film kayıtlarını
//   FILM_KUTUPHANESI'nden bulur ve TEK bir yatay şeride basar:
//       [vizyondaki kartlar] [ayraç] [platformlara yeni gelen kartlar]
//
// NEDEN TAM KAYIT TUTMUYOR: `veriler-vizyon.js` yalnızca id + rozet bilgisi
//   taşır. Film kaydı TEK yerde (veriler.js) kalır; ikisi ayrışamaz.
//   Listede olup kütüphanede olmayan id SESSİZCE atlanır — böylece
//   `_yeni_diziler.js --yaz` ile film ekleme boru hattı arasındaki
//   pencerede sayfa bozulmaz (bkz. `_yeni_diziler.js --dogrula`).
//
// BAĞIMLILIK: veriler-vizyon.js (VIZYON_VERISI), veriler-liste.js
//   (FILM_KUTUPHANESI), kartlar.js (CMKart), serit.js (Serit.kaydirmaKur).
//   Biri yoksa bölüm GİZLENİR — sayfa bozulmaz (listeler-goster.js ile
//   aynı davranış).
//
// VERİ TAZELEME: `node _yeni_diziler.js --yaz` (bkz. o dosyanın başlığı).
//   Bu dosya HİÇBİR ZAMAN ağ çağrısı yapmaz; statik veriyle çalışır.

(function () {
    'use strict';

    var EN_COK = 24;   // güvenlik tavanı (araç zaten 10+10 civarı üretir)
    var SIRA_ANAHTAR = 'tvlaby_yf_sira';
    var aktifSira = 'tarih';  // varsayilan: en yakin tarihten en uzaga
    try {
        var kayitli = sessionStorage.getItem(SIRA_ANAHTAR);
        if (kayitli === 'populer' || kayitli === 'tarih' || kayitli === 'yakinda' || kayitli === 'devameden') aktifSira = kayitli;
    } catch (_) {}

    function siralaSecenekKur(bolum) {
        var bas = bolum && bolum.querySelector('.yf-bas');
        if (!bas) return;
        var oklar = bas.querySelector('.yf-oklar');
        var sag = bas.querySelector('.yf-bas-sag');
        if (!sag) {
            sag = document.createElement('div');
            sag.className = 'yf-bas-sag';
            if (oklar && oklar.parentNode === bas) {
                bas.insertBefore(sag, oklar);
                sag.appendChild(oklar);
            } else {
                bas.appendChild(sag);
            }
        }
        var grup = sag.querySelector('.yf-sirala');
        if (!grup) {
            grup = document.createElement('div');
            grup.className = 'yf-sirala';
            grup.setAttribute('role', 'group');
            grup.setAttribute('aria-label', 'Sıralama seçimi');
            [
                { id: 'tarih', ad: 'Tarihe göre' },
                { id: 'populer', ad: 'Popülerliğe göre' },
                { id: 'yakinda', ad: 'Yakında' },
                { id: 'devameden', ad: 'Devam Eden' }
            ].forEach(function (s) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'yf-sirala-btn';
                b.setAttribute('data-sira', s.id);
                b.textContent = s.ad;
                b.addEventListener('click', function () {
                    if (aktifSira === s.id) return;
                    aktifSira = s.id;
                    try { sessionStorage.setItem(SIRA_ANAHTAR, aktifSira); } catch (_) {}
                    var serit = document.getElementById('yf-serit');
                    if (serit) serit.scrollLeft = 0;
                    if (s.id === 'devameden' && typeof FILM_KUTUPHANESI === 'undefined' && window.TembelVeri && typeof window.TembelVeri.yukle === 'function') {
                        window.TembelVeri.yukle('veriler-liste.js', function () { ciz(); });
                    } else {
                        ciz();
                    }
                });
                grup.appendChild(b);
            });
            if (oklar) sag.insertBefore(grup, oklar);
            else sag.appendChild(grup);
        }
        grup.querySelectorAll('.yf-sirala-btn').forEach(function (b) {
            var secili = b.getAttribute('data-sira') === aktifSira;
            b.classList.toggle('aktif', secili);
            b.setAttribute('aria-pressed', secili ? 'true' : 'false');
        });
    }

    function tariheGoreSirala(liste) {
        return (liste || []).slice().sort(function (a, b) {
            var ga = gunHesapla(a), gb = gunHesapla(b);
            var na = (typeof ga === 'number') ? ga : 999;
            var nb = (typeof gb === 'number') ? gb : 999;
            return (na - nb) || ((Number(b.skor) || 0) - (Number(a.skor) || 0));
        });
    }

    // ⚠️ FILM_KUTUPHANESI ve VITRIN_FILMLERI `const` ile tanımlı →
    // `window.*` HER ZAMAN undefined. Çıplak ad + typeof koruması kullanılmalı.
    // Ana sayfada açılışta yalnızca VITRIN_FILMLERI yüklenir (hız için),
    // veriler-liste.js arama yapılınca iner. Bu yüzden önce mevcut
    // havuzlara, yoksa canlı /api/vizyon kaydının kendi meta verisine bakılır.
    function filmBul(id, kayit) {
        if (typeof FILM_KUTUPHANESI !== 'undefined') {
            for (var i = 0; i < FILM_KUTUPHANESI.length; i++) {
                if (FILM_KUTUPHANESI[i].id === id) return FILM_KUTUPHANESI[i];
            }
        }
        if (typeof VITRIN_FILMLERI !== 'undefined') {
            for (var j = 0; j < VITRIN_FILMLERI.length; j++) {
                if (VITRIN_FILMLERI[j].id === id) return VITRIN_FILMLERI[j];
            }
        }
        if (kayit && kayit.ad && kayit.afis) {
            return {
                id: kayit.id,
                ad: kayit.ad,
                yil: kayit.yil || '',
                afis: kayit.afis,
                turler: kayit.turler || [],
                temalar: kayit.temalar || []
            };
        }
        return null;
    }

    // ⚠️ GÜN SAYISI BURADA HESAPLANIR, VERİDEN OKUNMAZ (7 Ekim 2026).
    // Yaşanan hata: `veriler-vizyon.js` içindeki `gun` alanı araç çalıştığı
    // GÜN sabitleniyordu ("uretim: 2026-10-04" → "Heart of the Beast" 2 gün
    // önce diyordu, oysa 5 gün önceydi). `tarih` alanı DOĞRU olduğu için gün
    // farkı her açılışta `tarih`ten yeniden hesaplanır — veri bayatlasa da
    // metin doğru kalır. `tarih` yoksa (eski kayıt) donmuş `gun`a düşülür.
    //
    // Yerel gece yarısı baz alınır: "bugün" ile hedef gün arasındaki tam gün
    // farkı. Böylece saat dilimi/UTC kayması metni bir gün kaydırmaz.
    function gunHesapla(kayit) {
        if (!kayit) return null;
        var t = kayit.tarih;
        if (t) {
            var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
            if (m) {
                var hedef = new Date(+m[1], +m[2] - 1, +m[3]);
                var simdi = new Date();
                var bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
                var fark = Math.round((bugun - hedef) / 86400000);
                if (isFinite(fark)) return fark;
            }
        }
        return typeof kayit.gun === 'number' ? kayit.gun : null;
    }

    // Gün sayısını okunur metne çevir.
    // NEDEN "geçen hafta" YOK: ilk sürümde 7-13 gün arası "Geçen hafta
    // vizyonda" yazıyordu; yanındaki "5 gün önce yayında" ile AYNI görsel
    // ağırlıkta durup kafa karıştırıyordu (ekran görüntüsünde görüldü).
    // Tek biçim: "N gün önce yayında".
    //
    // ⚠️ NEGATİF GÜN = GELECEK (1 Ekim 2026). Kullanıcı: "yeni film geldiği
    // gibi oraya eklenmeli." Yakın gelecekte çıkacak filmler de şeritte
    // görünür; metin "Yarın yayında" / "3 gün sonra yayında" olur.
    function gunMetni(gun, kayit) {
        if (gun === null || gun === undefined) return 'Yeni eklendi';
        if (gun < 0) {
            var kalan = -gun;
            if (kalan === 1) return 'Yarın yayında';
            return kalan + ' gün sonra yayında';
        }
        if (gun === 0) return 'Bugün yayında';
        if (gun <= 0) return 'Bu hafta yayında';
        if (gun === 1) return 'Dün yayında';
        if (gun > 30 && kayit && kayit.populer) return gun + ' gün önce · Popüler';
        return gun + ' gün önce yayında';
    }

    function platformMetni(p) {
        if (!p) return 'Yeni eklendi';
        return p + ' aboneliğinde';
    }

    // ── Kart üretimi ────────────────────────────────────────────────────
    // NEDEN `icerikHtml`: rozet afişin KÖŞESİNDE, karta göre mutlak konumlu
    // bir düğüm olmalı. `sinif` seçeneği tek başına yetmez (rozet DOM'da
    // gerçek bir eleman olmalı). profil.html / turler.html ile aynı desen.
    var KISA_AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    function kisaTarih(t) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t || ''));
        if (!m) return '';
        return parseInt(m[3], 10) + ' ' + (KISA_AYLAR[parseInt(m[2], 10) - 1] || '');
    }

    function yakindaAltMetni(gun, kayit, tur) {
        var kt = kisaTarih(kayit && kayit.tarih);
        var kalan = (typeof gun === 'number' && gun < 0) ? -gun : null;
        if (tur === 'yakinda-platform') {
            var p = (kayit && kayit.platform) ? kayit.platform : 'Dijital';
            var sure = kalan === 1 ? 'Yarın' : (kalan ? kalan + ' gün sonra' : kt);
            return p + ' · ' + (kt ? kt + ' (' + sure + ')' : sure);
        }
        var vSure = kalan === 1 ? 'Yarın yayında' : (kalan ? kalan + ' gün sonra yayında' : 'Yakında yayında');
        return kt ? (kt + ' · ' + vSure) : vSure;
    }

    function kartHtml(film, kayit, tur) {
        var vizyon = tur === 'vizyon';
        var yakViz = tur === 'yakinda-vizyon';
        var yakPlat = tur === 'yakinda-platform';
        var gun = gunHesapla(kayit);
        var gelecek = (vizyon && typeof gun === 'number' && gun < 0) || yakViz || yakPlat;
        var rozet = yakViz
            ? 'YAKINDA'
            : (yakPlat
                ? ((kayit && kayit.platform) || 'YAKINDA')
                : (vizyon
                    ? (gelecek ? null : (kayit && kayit.populer && typeof gun === 'number' && gun > 30 ? 'POPÜLER' : 'YAYINDA'))
                    : (kayit.platform || 'YENİ')));

        var rozetSinif = 'yf-rozet' +
            (vizyon ? ' yf-rozet-vizyon' : '') +
            (yakViz ? ' yf-rozet-yakinda' : '') +
            (yakPlat ? ' yf-rozet-yakinda-plat' : '');

        return CMKart.html(film, {
            sinif: 'yf-kart ' + (vizyon || yakViz ? 'yf-kart-vizyon' : 'yf-kart-yeni') +
                   (gelecek ? ' yf-kart-gelecek' : ''),
            etiketler: false,          // şeritte tema etiketi yok (dar kart)
            icerikHtml:
                (rozet
                    ? '<span class="' + rozetSinif + '">' +
                        CMKart.kacis(rozet) + '</span>'
                    : '') +
                '<div class="movie-info">' +
                    '<h3 class="movie-title">' + CMKart.kacis(film.ad) + '</h3>' +
                '</div>'
        });
    }

    function ciz() {
        var bolum = document.getElementById('yeni-diziler-bolumu');
        var serit = document.getElementById('yf-serit');
        if (!bolum || !serit) return;

        // Bağımlılık yoksa sessizce çekil — boş başlık göstermek yanıltıcı.
        if (typeof VIZYON_VERISI === 'undefined' || typeof CMKart === 'undefined') {
            bolum.hidden = true;
            return;
        }

        var html = '';
        var eklenen = {};

        if (aktifSira === 'devameden') {
            var kaynak = (typeof FILM_KUTUPHANESI !== 'undefined' && FILM_KUTUPHANESI.length)
                ? FILM_KUTUPHANESI
                : (typeof VITRIN_FILMLERI !== 'undefined' ? VITRIN_FILMLERI : []);
            var devamListe = kaynak.filter(function (f) {
                if (!f || !f.id) return false;
                if ((f.temalar || []).indexOf('#Tamamlandı') >= 0) return false;
                var devamTemali = (f.temalar || []).indexOf('#Devam Ediyor') >= 0;
                var devamMetin = /devam|ongoing|günümüz/i.test(String(f.sure || '') + ' ' + String(f.durum || ''));
                return devamTemali || devamMetin;
            }).sort(function (a, b) {
                var aBilgi = (a.sezonNo && a.sonBolum) ? 1 : 0;
                var bBilgi = (b.sezonNo && b.sonBolum) ? 1 : 0;
                if (bBilgi !== aBilgi) return bBilgi - aBilgi;
                return (Number(b.imdb_oy) || 0) - (Number(a.imdb_oy) || 0) ||
                       (parseFloat(b.imdb) || 0) - (parseFloat(a.imdb) || 0);
            }).slice(0, 60);

            devamListe.forEach(function (film) {
                var sMatch = String(film.sure || '').match(/(\d+)\s*Sezon/i);
                var bMatch = String(film.sure || '').match(/(?:S\d+B|·\s*)(\d+)\s*(?:Bölüm|$)/i);
                var sezonNo = Number(film.sezonNo) || (sMatch ? Number(sMatch[1]) : 0);
                var bolumNo = Number(film.sonBolum) || (bMatch ? Number(bMatch[1]) : 0);
                var etiket;
                if (sezonNo && bolumNo) {
                    etiket = sezonNo + '. Sezon · ' + bolumNo + '. Bölüm · Devam Ediyor';
                } else if (sezonNo) {
                    etiket = sezonNo + '. Sezon · Devam Ediyor';
                } else {
                    etiket = 'Devam Ediyor';
                }
                var rozetTxt = sezonNo
                    ? (bolumNo ? (sezonNo + '. Sezon · ' + bolumNo + '. Bölüm') : (sezonNo + '. Sezon'))
                    : 'DEVAM EDİYOR';
                html += '<div class="yf-hucre">' + CMKart.html(film, {
                    sinif: 'yf-kart yf-kart-vizyon',
                    etiketler: false,
                    icerikHtml: '<span class="yf-rozet yf-rozet-vizyon">' + CMKart.kacis(rozetTxt) + '</span><div class="movie-info"><h3 class="movie-title">' + CMKart.kacis(film.ad) + '</h3></div>'
                }) + '<p class="yf-hucre-alt">' + CMKart.kacis(etiket) + '</p></div>';
            });
            if (!html) { bolum.hidden = true; return; }
            serit.innerHTML = html;
            bolum.hidden = false;
            siralaSecenekKur(bolum);
            if (typeof CMKart.bagla === 'function') CMKart.bagla(serit, { tembel: true, ayracsiz: true });
            if (typeof window.__labyOzelPosterUygula === 'function') window.__labyOzelPosterUygula(serit);
            if (window.Serit && window.Serit.kaydirmaKur) {
                window.Serit.kaydirmaKur(serit,
                    document.getElementById('yf-geri'),
                    document.getElementById('yf-ileri'), '.yf-hucre', 12);
            }
            return;
        }
        // id tekrarını engelle
        var vSayi = 0, ySayi = 0;

        function grup(liste, tur) {
            var n = 0;
            (liste || []).slice(0, EN_COK).forEach(function (k) {
                if (!k || !k.id || eklenen[k.id]) return;   // tekrar
                var film = filmBul(k.id, k);
                if (!film) return;                          // kütüphanede yok — atla
                eklenen[k.id] = 1;

                // Ara ayraç: platform grubu başlarken
                if ((tur === 'akis' || tur === 'yakinda-platform') && n === 0 && vSayi > 0) {
                    var araMetin = tur === 'yakinda-platform'
                        ? (VIZYON_VERISI.yakindaPlatformEtiket || 'Platformlara Yakında')
                        : (VIZYON_VERISI.yeniEtiket || 'Platformlara Yeni Gelenler');
                    html += '<div class="yf-ara" aria-hidden="true">' +
                                '<span class="yf-ara-bas">' +
                                    '<span data-ikon="tv" data-ikon-boyut="15"></span>' +
                                    CMKart.kacis(araMetin) +
                                '</span>' +
                            '</div>';
                }

                var gun = gunHesapla(k);
                var alt = (tur === 'yakinda-vizyon' || tur === 'yakinda-platform')
                    ? yakindaAltMetni(gun, k, tur)
                    : (tur === 'vizyon' ? gunMetni(gun, k) : platformMetni(k.platform));
                var bolumEt = '';
                if (k.bolum) {
                    bolumEt = k.bolum;
                } else if (k.sezonNo && k.bolumNo) {
                    bolumEt = k.sezonNo + '. Sezon · ' + k.bolumNo + '. Bölüm';
                } else if (k.bolumBilgi) {
                    bolumEt = k.bolumBilgi;
                } else if (film && film.sezonNo && film.sonBolum) {
                    bolumEt = film.sezonNo + '. Sezon · ' + film.sonBolum + '. Bölüm';
                } else if (film && film.sure && /\d+\s*Sezon/i.test(film.sure)) {
                    bolumEt = film.sure;
                }
                if (bolumEt && alt.indexOf('Sezon') < 0 && alt.indexOf('Bölüm') < 0) alt = bolumEt + ' · ' + alt;

                html += '<div class="yf-hucre">' + kartHtml(film, k, tur) +
                        '<p class="yf-hucre-alt">' + CMKart.kacis(alt) + '</p></div>';
                n++;
                if (tur === 'vizyon' || tur === 'yakinda-vizyon') vSayi++;
                else ySayi++;
            });
            return n;
        }

        siralaSecenekKur(bolum);

        if (aktifSira === 'yakinda') {
            var suzGelecek = function (arr) {
                return (arr || []).filter(function (k) {
                    var g = gunHesapla(k);
                    return typeof g === 'number' && g <= -1 && g >= -30;
                }).sort(function (a, b) {
                    return (gunHesapla(b) - gunHesapla(a)) || ((Number(b.skor) || 0) - (Number(a.skor) || 0));
                });
            };
            grup(suzGelecek(VIZYON_VERISI.yakindaVizyon || VIZYON_VERISI.yakinda), 'yakinda-vizyon');
            grup(suzGelecek(VIZYON_VERISI.yakindaPlatform), 'yakinda-platform');
            if (!vSayi && !ySayi) {
                html = '<div class="yf-bos">Önümüzdeki 30 gün içinde planlanan yeni çıkış bulunmuyor.</div>';
            }
        } else {
            var yakindaCikan = (VIZYON_VERISI.yakindaVizyon || VIZYON_VERISI.yakinda || []).filter(function (k) {
                var g = gunHesapla(k);
                return typeof g === 'number' && g >= 0 && g <= 30;
            });
            var hamAna = aktifSira === 'tarih'
                ? (Array.isArray(VIZYON_VERISI.vizyondaTarih) && VIZYON_VERISI.vizyondaTarih.length
                    ? VIZYON_VERISI.vizyondaTarih
                    : tariheGoreSirala(VIZYON_VERISI.vizyonda))
                : (VIZYON_VERISI.vizyonda || []);
            var anaListe = yakindaCikan.length
                ? (aktifSira === 'tarih' ? tariheGoreSirala(yakindaCikan.concat(hamAna)) : yakindaCikan.concat(hamAna))
                : hamAna;
            var ekListe = aktifSira === 'tarih'
                ? (Array.isArray(VIZYON_VERISI.yeniTarih) && VIZYON_VERISI.yeniTarih.length
                    ? VIZYON_VERISI.yeniTarih
                    : tariheGoreSirala(VIZYON_VERISI.yeni))
                : (VIZYON_VERISI.yeni || []);

            grup(anaListe, 'vizyon');
            grup(ekListe, 'akis');
            if (!vSayi && !ySayi) { bolum.hidden = true; return; }
        }

        serit.innerHTML = html;

        var altEl = document.getElementById('yf-alt-yazi');
        if (altEl) altEl.textContent = '';

        var bildiri = document.getElementById('yf-bildiri');
        if (bildiri) {
            bildiri.textContent = '';
            bildiri.hidden = true;
        }

        // Afiş yedek zinciri + tembel yükleme.
        //   `ayracsiz`: şerit `.movie-grid` DEĞİL; kartlar arası ayraç
        //   taraması gereksiz iş (kartlar.js'in 16'lık gruplama mantığı).
        CMKart.bagla(serit, { tembel: true, ayracsiz: true });

        // ⚠️ SIRA ÖNEMLİ: önce görünür yap, SONRA kaydırma kur.
        // Gizli elemanda (hidden) scrollWidth/clientWidth 0 döner ve
        // Serit.kaydirmaKur tüm ok düğmelerini yanlışlıkla "soluk" yapar.
        bolum.hidden = false;

        if (window.Serit && window.Serit.kaydirmaKur) {
            window.Serit.kaydirmaKur(serit,
                document.getElementById('yf-geri'),
                document.getElementById('yf-ileri'), '.yf-hucre', 12);
        }
    }

    function canliTazele() {
        if (typeof fetch !== 'function' || location.protocol === 'file:') return;
        fetch('/api/vizyon', { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (veri) {
                if (!veri || (!Array.isArray(veri.vizyonda) && !Array.isArray(veri.yeni))) return;
                if ((veri.vizyonda || []).length === 0 && (veri.yeni || []).length === 0) return;
                window.VIZYON_VERISI = veri;
                ciz();
            })
            .catch(function () {});
    }

    function basla() {
        if (aktifSira === 'devameden' && typeof FILM_KUTUPHANESI === 'undefined' && window.TembelVeri && typeof window.TembelVeri.yukle === 'function') {
            ciz();
            window.TembelVeri.yukle('veriler-liste.js', function () { ciz(); });
            canliTazele();
            return;
        }
        if (typeof VITRIN_FILMLERI !== 'undefined' || typeof FILM_KUTUPHANESI !== 'undefined') {
            ciz();
            canliTazele();
            return;
        }
        if (window.TembelVeri && typeof window.TembelVeri.yukle === 'function') {
            window.TembelVeri.yukle('veriler-liste.js', function () {
                ciz();
                canliTazele();
            });
            return;
        }
        ciz();
        canliTazele();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }

    // Dışa açık: elle yeniden çizim / teşhis için.
    window.YeniFilmler = { ciz: ciz, _filmBul: filmBul };
})();

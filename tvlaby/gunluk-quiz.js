// gunluk-quiz.js — Gunluk 5 Soruluk Quiz + XP & Seviye Sistemi (CineLaby / TVLaby / GameLaby)
(function () {
    'use strict';

    var HARFLER = ['A', 'B', 'C', 'D'];
    var DETAY_SAYFA = {
        cinelaby: 'film-detay.html',
        tvlaby: 'dizi-detay.html',
        gamelaby: 'oyun-detay.html',
    };
    var TUR_AD = {
        cinelaby: 'film',
        tvlaby: 'dizi',
        gamelaby: 'oyun',
    };

    var kap = null;
    var durum = null;       // GET /api/quiz/bugun yaniti
    var aktifIndex = 0;     // 0..4
    var ozetModu = false;
    var liderAcik = false;
    var liderVeri = null;
    var mesgul = false;
    var sonSeviyeAtladi = false;
    var sonBonus = { tamamlama: 0, kusursuz: 0, seri: 0 };
    var sayacTimer = null;

    function kacis(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function misafirAnahtar(site, gun) {
        return 'laby_quiz_misafir_' + (site || 'site') + '_' + (gun || '');
    }

    function misafirOku(site, gun) {
        try {
            var ham = localStorage.getItem(misafirAnahtar(site, gun));
            return ham ? JSON.parse(ham) : {};
        } catch (_) { return {}; }
    }

    function misafirKaydet(site, gun, harita) {
        try { localStorage.setItem(misafirAnahtar(site, gun), JSON.stringify(harita)); } catch (_) {}
    }

    function sureBicim(sn) {
        var s = Math.max(0, Math.floor(sn || 0));
        var saat = Math.floor(s / 3600);
        var dk = Math.floor((s % 3600) / 60);
        return saat + 's ' + (dk < 10 ? '0' : '') + dk + 'dk';
    }

    function apiIstek(yol, secenek) {
        if (window.CM && typeof window.CM.api === 'function') {
            return window.CM.api(yol, secenek);
        }
        var opts = {
            method: (secenek && secenek.yontem) || 'GET',
            headers: { 'Content-Type': 'application/json' },
        };
        if (secenek && secenek.govde) opts.body = JSON.stringify(secenek.govde);
        return fetch(yol, opts).then(function (r) { return r.json(); });
    }

    function sayaciBaslat() {
        if (sayacTimer) clearInterval(sayacTimer);
        sayacTimer = setInterval(function () {
            if (!durum) return;
            durum.kalanSaniye = Math.max(0, (durum.kalanSaniye || 0) - 60);
            var el = kap && kap.querySelector('.gq-sayac');
            if (el) el.textContent = 'Yenilenmesine: ' + sureBicim(durum.kalanSaniye);
            if (durum.kalanSaniye <= 0) yukle();
        }, 60000);
    }

    function ilkCevapsizIndex() {
        if (!durum || !durum.sorular) return 0;
        for (var i = 0; i < durum.sorular.length; i++) {
            if (!durum.sorular[i].cevaplandi) return i;
        }
        return 0;
    }

    function cevaplananSayisi() {
        if (!durum || !durum.sorular) return 0;
        var n = 0;
        for (var i = 0; i < durum.sorular.length; i++) if (durum.sorular[i].cevaplandi) n++;
        return n;
    }

    function dogruSayisi() {
        if (!durum || !durum.sorular) return 0;
        var n = 0;
        for (var i = 0; i < durum.sorular.length; i++) if (durum.sorular[i].dogruMu) n++;
        return n;
    }

    function seviyeSeridiHtml() {
        var u = durum && durum.kullaniciDurum;
        if (u) {
            return (
                '<div class="gq-seviye-serit">' +
                    '<div class="gq-lvl-daire">Lv. ' + u.level + '</div>' +
                    '<div class="gq-xp-orta">' +
                        '<div class="gq-xp-ust">' +
                            '<span class="gq-unvan">' + kacis(u.levelAd) + '</span>' +
                            '<span class="gq-xp-rakam">' + u.seviyeIciXp + ' / ' + u.sonrakiSeviyeXp + ' XP (Toplam ' + u.xp + ')</span>' +
                        '</div>' +
                        '<div class="gq-xp-bar"><div class="gq-xp-dolgu" style="width:' + Math.max(3, u.yuzde || 0) + '%"></div></div>' +
                    '</div>' +
                    (u.seri > 0 ? '<span class="gq-seri-hap">🔥 ' + u.seri + ' Gün Seri</span>' : '') +
                '</div>'
            );
        }
        return (
            '<div class="gq-misafir-bar">' +
                '<span>Soruları hemen çözebilirsin! <strong>XP kazanmak ve seviye atlamak</strong> için giriş yap.</span>' +
                '<a class="gq-misafir-link" href="hesap.html?sekme=giris&don=' + encodeURIComponent('index.html#gunluk-quiz-bolumu') + '">Giriş Yap</a>' +
            '</div>'
        );
    }

    function liderPanelHtml() {
        if (!liderAcik) return '';
        if (!liderVeri) {
            return '<div class="gq-lider-panel"><p class="gq-alt" style="margin:0;">Sıralama yükleniyor…</p></div>';
        }
        if (!liderVeri.length) {
            return '<div class="gq-lider-panel"><h3 class="gq-lider-baslik">🏆 En Yüksek Seviyeler</h3><p class="gq-alt" style="margin:0;">Henüz XP kazanan üye yok — ilk sen ol!</p></div>';
        }
        var satirlar = liderVeri.map(function (l) {
            return (
                '<div class="gq-lider-satir' + (l.sira <= 3 ? ' ilk3' : '') + '">' +
                    '<div class="gq-lider-sol">' +
                        '<span class="gq-lider-sira">#' + l.sira + '</span>' +
                        '<span class="gq-lider-ad">' + kacis(l.kadi) + '</span>' +
                        (l.seri > 1 ? '<span style="font-size:0.72rem;color:#fbbf24;">🔥' + l.seri + '</span>' : '') +
                    '</div>' +
                    '<div class="gq-lider-sag">' +
                        '<span class="gq-lider-lvl">Lv. ' + l.level + ' · ' + kacis(l.levelAd) + '</span>' +
                        '<span class="gq-lider-xp">' + l.xp + ' XP</span>' +
                    '</div>' +
                '</div>'
            );
        }).join('');
        return '<div class="gq-lider-panel"><h3 class="gq-lider-baslik">🏆 En Yüksek Seviyeler</h3>' + satirlar + '</div>';
    }

    function ciz() {
        if (!kap || !durum) return;
        var site = durum.site || 'cinelaby';
        var detay = DETAY_SAYFA[site] || 'film-detay.html';
        var tur = TUR_AD[site] || 'içerik';
        var sorular = durum.sorular || [];
        var toplam = sorular.length;
        var tamamlandi = cevaplananSayisi() >= toplam;

        var ustHtml =
            '<div class="gq-ust">' +
                '<div class="gq-baslik-grup">' +
                    '<div class="gq-baslik-satir">' +
                        '<h2 class="gq-baslik">Günün Quizi</h2>' +
                        '<span class="gq-etiket">5 Soru · Her Gün Yeni</span>' +
                    '</div>' +
                    '<p class="gq-alt">Sitenin en popüler ' + tur + 'lerinden günlük bilgi testi — doğru bil, XP kazan, seviye atla!</p>' +
                '</div>' +
                '<div class="gq-sag-araclar">' +
                    '<span class="gq-sayac">Yenilenmesine: ' + sureBicim(durum.kalanSaniye) + '</span>' +
                    '<button type="button" class="gq-lider-btn' + (liderAcik ? ' aktif' : '') + '" id="gq-lider-btn">🏆 Sıralama</button>' +
                '</div>' +
            '</div>';

        var govdeHtml = '';

        if (ozetModu && tamamlandi) {
            var dogru = dogruSayisi();
            var mesaj = dogru === toplam
                ? 'Kusursuz! Bugünün tüm sorularını doğru bildin!'
                : dogru >= 4 ? 'Harika gidiyorsun, gerçek bir uzman!'
                : dogru >= 2 ? 'Güzel skor! Yarın yeni 5 soruyla devam et.'
                : 'Zorlu sorulardı! Yarın yeni sorularla şansını tekrar dene.';
            var bugunXp = Number(durum.bugunXp) || (dogru * 20);
            var girisli = !!durum.kullaniciDurum;

            govdeHtml =
                '<div class="gq-ozet">' +
                    '<div class="gq-ozet-skor">' + dogru + ' / ' + toplam + ' Doğru</div>' +
                    '<p class="gq-ozet-mesaj">' + kacis(mesaj) + '</p>' +
                    (sonSeviyeAtladi && durum.kullaniciDurum
                        ? '<div class="gq-levelup">✦ Seviye Atladın! Lv. ' + durum.kullaniciDurum.level + ' — ' + kacis(durum.kullaniciDurum.levelAd) + '</div>'
                        : '') +
                    '<div class="gq-ozet-haplar">' +
                        '<span class="gq-ozet-hap altin">+' + bugunXp + ' XP ' + (girisli ? 'Kazanıldı' : '(Giriş Yapınca Kaydolur)') + '</span>' +
                        (sonBonus.tamamlama ? '<span class="gq-ozet-hap">+' + sonBonus.tamamlama + ' XP Tamamlama</span>' : '') +
                        (sonBonus.kusursuz ? '<span class="gq-ozet-hap altin">+' + sonBonus.kusursuz + ' XP Kusursuz 5/5</span>' : '') +
                        (sonBonus.seri ? '<span class="gq-ozet-hap">+' + sonBonus.seri + ' XP Seri Bonusu</span>' : '') +
                    '</div>' +
                    '<div class="gq-ozet-aksiyon">' +
                        '<button type="button" class="gq-ikincil-btn" id="gq-incele-btn">Soruları İncele</button>' +
                        (!girisli ? '<a class="gq-sonraki-btn" style="text-decoration:none;" href="hesap.html?sekme=kayit">XP İçin Hesap Oluştur</a>' : '') +
                    '</div>' +
                '</div>';
        } else {
            var q = sorular[aktifIndex] || sorular[0];
            var noktalarHtml = sorular.map(function (s, idx) {
                var cls = 'gq-nokta';
                if (idx === aktifIndex) cls += ' aktif';
                if (s.cevaplandi) cls += (s.dogruMu ? ' dogru' : ' yanlis');
                return '<button type="button" class="' + cls + '" data-gq-idx="' + idx + '">' + (idx + 1) + '</button>';
            }).join('');

            var secHtml = (q.secenekler || []).map(function (sec, idx) {
                var cls = 'gq-secenek';
                if (q.cevaplandi) {
                    if (idx === q.dogruIndex) cls += ' dogru';
                    else if (idx === q.secilen && !q.dogruMu) cls += ' yanlis';
                    else cls += ' soluk';
                }
                return (
                    '<button type="button" class="' + cls + '" data-gq-sec="' + idx + '"' + (q.cevaplandi ? ' disabled' : '') + '>' +
                        '<span class="gq-harf">' + HARFLER[idx] + '</span>' +
                        '<span class="gq-sec-metin">' + kacis(sec) + '</span>' +
                    '</button>'
                );
            }).join('');

            var gbHtml = '';
            if (q.cevaplandi) {
                var kalanVar = !tamamlandi;
                var sonrakiIdx = -1;
                for (var k = aktifIndex + 1; k < toplam; k++) {
                    if (!sorular[k].cevaplandi) { sonrakiIdx = k; break; }
                }
                if (sonrakiIdx === -1 && kalanVar) sonrakiIdx = ilkCevapsizIndex();
                var ileriYazi = kalanVar ? 'Sonraki Soru →' : 'Sonuçları Gör →';
                var afisHtml = q.afis
                    ? '<img class="gq-eser-afis" src="' + kacis(q.afis) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
                    : '';

                gbHtml =
                    '<div class="gq-geri-bildirim ' + (q.dogruMu ? 'dogru' : 'yanlis') + '">' +
                        '<div class="gq-gb-sol">' +
                            afisHtml +
                            '<div class="gq-gb-metin">' +
                                '<div class="gq-gb-durum ' + (q.dogruMu ? 'dogru' : 'yanlis') + '">' +
                                    '<span>' + (q.dogruMu ? '✓ Doğru Bildin!' : '✕ Yanlış Cevap') + '</span>' +
                                    (q.xpKazanilan > 0 ? '<span class="gq-xp-pop">+' + q.xpKazanilan + ' XP</span>' : '') +
                                '</div>' +
                                '<p class="gq-gb-aciklama">' + kacis(q.aciklama || '') + '</p>' +
                                (q.filmId ? '<a class="gq-eser-link" href="' + detay + '?id=' + encodeURIComponent(q.filmId) + '">' + kacis(q.filmAd || '') + ' detayına git →</a>' : '') +
                            '</div>' +
                        '</div>' +
                        '<button type="button" class="gq-sonraki-btn" id="gq-ileri-btn" data-sonraki="' + sonrakiIdx + '">' + ileriYazi + '</button>' +
                    '</div>';
            }

            govdeHtml =
                '<div class="gq-adimlar">' +
                    '<div class="gq-noktalar">' + noktalarHtml + '</div>' +
                    '<span class="gq-kat-hap">' + kacis(q.kategori || 'Quiz') + ' · ' + (aktifIndex + 1) + '/' + toplam + '</span>' +
                '</div>' +
                '<p class="gq-soru-metin">' + kacis(q.soru) + '</p>' +
                '<div class="gq-secenekler">' + secHtml + '</div>' +
                gbHtml;
        }

        kap.innerHTML = ustHtml + seviyeSeridiHtml() + govdeHtml + liderPanelHtml();

        // Olay dinleyicileri bagla
        var liderBtn = kap.querySelector('#gq-lider-btn');
        if (liderBtn) {
            liderBtn.addEventListener('click', function () {
                liderAcik = !liderAcik;
                if (liderAcik && !liderVeri) {
                    apiIstek('/api/quiz/liderlik').then(function (r) {
                        liderVeri = (r && r.liderler) || [];
                        ciz();
                    }).catch(function () { liderVeri = []; ciz(); });
                }
                ciz();
            });
        }

        var inceleBtn = kap.querySelector('#gq-incele-btn');
        if (inceleBtn) {
            inceleBtn.addEventListener('click', function () {
                ozetModu = false;
                aktifIndex = 0;
                ciz();
            });
        }

        var ileriBtn = kap.querySelector('#gq-ileri-btn');
        if (ileriBtn) {
            ileriBtn.addEventListener('click', function () {
                var sIdx = parseInt(ileriBtn.getAttribute('data-sonraki'), 10);
                if (sIdx >= 0 && sIdx < toplam) {
                    aktifIndex = sIdx;
                    ozetModu = false;
                } else {
                    ozetModu = true;
                }
                ciz();
            });
        }

        kap.querySelectorAll('[data-gq-idx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var i = parseInt(btn.getAttribute('data-gq-idx'), 10);
                if (!isNaN(i)) { aktifIndex = i; ozetModu = false; ciz(); }
            });
        });

        kap.querySelectorAll('[data-gq-sec]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (mesgul) return;
                var sec = parseInt(btn.getAttribute('data-gq-sec'), 10);
                cevapGonder(aktifIndex, sec);
            });
        });
    }

    function cevapGonder(soruIdx, secilen) {
        if (!durum || !durum.sorular || !durum.sorular[soruIdx] || durum.sorular[soruIdx].cevaplandi) return;
        mesgul = true;
        apiIstek('/api/quiz/cevap', {
            yontem: 'POST',
            govde: { soruIndex: soruIdx, secilen: secilen },
        }).then(function (r) {
            mesgul = false;
            if (!r || r.hata) return;
            var q = durum.sorular[soruIdx];
            q.cevaplandi = true;
            q.secilen = secilen;
            q.dogruMu = !!r.dogruMu;
            q.dogruIndex = r.dogruIndex;
            q.aciklama = r.aciklama;
            q.xpKazanilan = Number(r.xpKazanilan) || 0;

            if (r.misafir) {
                var m = misafirOku(durum.site, durum.gun);
                m[soruIdx] = { secilen: secilen, dogruMu: q.dogruMu, dogruIndex: q.dogruIndex, aciklama: q.aciklama, xp: q.xpKazanilan };
                misafirKaydet(durum.site, durum.gun, m);
                durum.bugunXp = (durum.bugunXp || 0) + q.xpKazanilan;
            } else {
                if (typeof r.bugunXp === 'number') durum.bugunXp = r.bugunXp;
                if (r.kullaniciDurum) {
                    durum.kullaniciDurum = r.kullaniciDurum;
                    if (window.CM && typeof window.CM.quizDurumGuncelle === 'function') {
                        window.CM.quizDurumGuncelle(r.kullaniciDurum);
                    }
                }
                if (r.seviyeAtladi) {
                    sonSeviyeAtladi = true;
                    if (window.CM && typeof window.CM.bildir === 'function' && r.kullaniciDurum) {
                        window.CM.bildir('Seviye Atladın! Lv. ' + r.kullaniciDurum.level + ' — ' + r.kullaniciDurum.levelAd, 'basari');
                    }
                }
                if (r.tamamlandi) {
                    sonBonus = {
                        tamamlama: Number(r.tamamlamaBonus) || 0,
                        kusursuz: Number(r.kusursuzBonus) || 0,
                        seri: Number(r.seriBonus) || 0,
                    };
                    liderVeri = null; // Siralama tazelensin
                }
            }
            ciz();
        }).catch(function () {
            mesgul = false;
        });
    }

    function yukle() {
        if (!kap) return;
        apiIstek('/api/quiz/bugun').then(function (veri) {
            if (!veri || !Array.isArray(veri.sorular) || !veri.sorular.length) {
                kap.style.display = 'none';
                return;
            }
            durum = veri;
            // Misafir ise bugunku yerel cevaplari geri yukle
            if (!durum.kullaniciDurum) {
                var m = misafirOku(durum.site, durum.gun);
                var mXp = 0;
                durum.sorular.forEach(function (q, idx) {
                    if (m[idx]) {
                        q.cevaplandi = true;
                        q.secilen = m[idx].secilen;
                        q.dogruMu = !!m[idx].dogruMu;
                        q.dogruIndex = m[idx].dogruIndex;
                        q.aciklama = m[idx].aciklama;
                        q.xpKazanilan = Number(m[idx].xp) || 0;
                        mXp += q.xpKazanilan;
                    }
                });
                durum.bugunXp = mXp;
            } else if (window.CM && typeof window.CM.quizDurumGuncelle === 'function') {
                window.CM.quizDurumGuncelle(durum.kullaniciDurum);
            }

            if (cevaplananSayisi() >= durum.sorular.length) {
                ozetModu = true;
            } else {
                ozetModu = false;
                aktifIndex = ilkCevapsizIndex();
            }
            kap.style.display = 'block';
            ciz();
            sayaciBaslat();
        }).catch(function () {
            if (kap) kap.style.display = 'none';
        });
    }

    function baslat() {
        kap = document.getElementById('gunluk-quiz-bolumu');
        if (!kap) return;
        var sonKulId = undefined;
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function (kul) {
                var yeniId = kul ? kul.id : null;
                if (yeniId === sonKulId) return;
                sonKulId = yeniId;
                liderVeri = null;
                sonSeviyeAtladi = false;
                yukle();
            });
        } else {
            yukle();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', baslat);
    } else {
        baslat();
    }
})();

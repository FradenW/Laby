// gunluk-quiz.js — Ana Sayfa Kompakt Quiz Giris Butonu + Tam Ekran Uygulama Tarzi quiz.html
(function () {
    'use strict';

    var HARFLER = ['A', 'B', 'C', 'D'];
    var DETAY_SAYFA = {
        cinelaby: 'film-detay.html',
        tvlaby: 'dizi-detay.html',
        gamelaby: 'oyun-detay.html',
        musiclaby: 'album-detay.html',
    };
    var TUR_AD = {
        cinelaby: 'film',
        tvlaby: 'dizi',
        gamelaby: 'oyun',
        musiclaby: 'albüm ve sanatçı',
    };
    var MARKA_AD = {
        cinelaby: 'CineLaby',
        tvlaby: 'TVLaby',
        gamelaby: 'GameLaby',
        musiclaby: 'MusicLaby',
    };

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

    function misafirBirlestir(veri) {
        if (!veri || veri.kullaniciDurum) return;
        var m = misafirOku(veri.site, veri.gun);
        var mXp = 0;
        var cevaplanan = 0;
        var dogru = 0;
        (veri.sorular || []).forEach(function (q, idx) {
            if (m[idx]) {
                q.cevaplandi = true;
                q.secilen = m[idx].secilen;
                q.dogruMu = !!m[idx].dogruMu;
                q.dogruIndex = m[idx].dogruIndex;
                q.aciklama = m[idx].aciklama;
                q.xpKazanilan = Number(m[idx].xp) || 0;
                mXp += q.xpKazanilan;
                cevaplanan++;
                if (q.dogruMu) dogru++;
            }
        });
        veri.cevaplananSayi = cevaplanan;
        veri.tamamlandi = cevaplanan >= (veri.sorular || []).length;
        veri.bugunDogru = dogru;
        veri.bugunXp = mXp;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  MOD 1: ANA SAYFA KOMPAKT GIRIS BUTONU (#gunluk-quiz-bolumu)
    // ═══════════════════════════════════════════════════════════════════════
    function anaSayfaKur(kap) {
        function girisKartiCiz(veri) {
            var site = (veri && veri.site) || (document.body.getAttribute('data-site') || 'cinelaby');
            var tur = TUR_AD[site] || 'içerik';
            var tamamlandi = !!(veri && veri.tamamlandi);
            var cevaplanan = (veri && veri.cevaplananSayi) || 0;
            var toplam = (veri && veri.soruSayisi) || 5;
            var dogru = (veri && veri.bugunDogru) || 0;
            var u = veri && veri.kullaniciDurum;

            var rozetHtml = tamamlandi
                ? '<span class="gq-giris-rozet tamam">✓ Tamamlandı (' + dogru + '/' + toplam + ')</span>'
                : (cevaplanan > 0
                    ? '<span class="gq-giris-rozet">' + cevaplanan + '/' + toplam + ' Devam Ediyor</span>'
                    : '<span class="gq-giris-rozet">5 Soru · Her Gün Yeni</span>');

            var lvlHtml = u
                ? '<span class="gq-giris-rozet">Lv. ' + u.level + ' · ' + u.xp + ' XP' + (u.seri > 0 ? ' · 🔥' + u.seri : '') + '</span>'
                : '';

            var ctaMetin = tamamlandi
                ? 'Sonuçları Gör →'
                : (cevaplanan > 0 ? 'Devam Et →' : "Quiz'e Başla →");

            kap.innerHTML =
                '<a class="gq-giris-kart" href="quiz.html">' +
                    '<div class="gq-giris-sol">' +
                        '<div class="gq-giris-ikon" aria-hidden="true">' +
                            '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
                                '<path d="M12 2l2.6 6.2L21 9l-4.8 4.4L17.6 20 12 16.6 6.4 20l1.4-6.6L3 9l6.4-.8L12 2z"/>' +
                            '</svg>' +
                        '</div>' +
                        '<div class="gq-giris-metin">' +
                            '<div class="gq-giris-ust">' +
                                '<span class="gq-giris-baslik">Günün Quizi</span>' +
                                rozetHtml +
                                lvlHtml +
                            '</div>' +
                            '<p class="gq-giris-alt">En popüler ' + tur + 'lerden 5 günlük şıklı soru — doğru bil, XP kazan, seviye atla!</p>' +
                        '</div>' +
                    '</div>' +
                    '<div class="gq-giris-sag">' +
                        '<span class="gq-giris-cta">' + ctaMetin + '</span>' +
                    '</div>' +
                '</a>';
            kap.style.display = 'block';
        }

        // Ilk acilista beklemeden temiz giris kartini hemen goster, API gelince canli durumla guncelle
        girisKartiCiz(null);

        function durumCek() {
            apiIstek('/api/quiz/bugun').then(function (veri) {
                if (!veri || !Array.isArray(veri.sorular)) return;
                misafirBirlestir(veri);
                girisKartiCiz(veri);
            }).catch(function () {});
        }

        var sonKulId = undefined;
        var zamanlayici = null;
        function erteliCek() {
            if (zamanlayici) clearTimeout(zamanlayici);
            zamanlayici = setTimeout(durumCek, 650);
        }
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function (kul) {
                var id = kul ? kul.id : null;
                if (id === sonKulId) return;
                sonKulId = id;
                erteliCek();
            });
        } else {
            erteliCek();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  MOD 2: TAM EKRAN QUIZ UYGULAMASI (quiz.html → #quiz-uygulama)
    // ═══════════════════════════════════════════════════════════════════════
    function uygulamaKur(kok) {
        var durum = null;
        var aktifIndex = 0;
        var finalModu = false;
        var liderAcik = false;
        var liderVeri = null;
        var mesgul = false;
        var sonSeviyeAtladi = false;
        var sonBonus = { tamamlama: 0, kusursuz: 0, seri: 0 };
        var sayacTimer = null;

        function ilkCevapsiz() {
            if (!durum || !durum.sorular) return 0;
            for (var i = 0; i < durum.sorular.length; i++) if (!durum.sorular[i].cevaplandi) return i;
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

        function sayaciBaslat() {
            if (sayacTimer) clearInterval(sayacTimer);
            sayacTimer = setInterval(function () {
                if (!durum) return;
                durum.kalanSaniye = Math.max(0, (durum.kalanSaniye || 0) - 60);
                var el = document.getElementById('qz-sayac-hap');
                if (el) el.textContent = 'Yeni sorulara: ' + sureBicim(durum.kalanSaniye);
                if (durum.kalanSaniye <= 0) yukle();
            }, 60000);
        }

        function oyuncuBarHtml() {
            var u = durum && durum.kullaniciDurum;
            if (u) {
                return (
                    '<div class="qz-oyuncu-bar">' +
                        '<div class="qz-lvl-rozet">Lv. ' + u.level + '</div>' +
                        '<div class="qz-xp-orta">' +
                            '<div class="qz-xp-ust">' +
                                '<span class="qz-unvan">' + kacis(u.levelAd) + '</span>' +
                                '<span class="qz-xp-metin">' + u.seviyeIciXp + ' / ' + u.sonrakiSeviyeXp + ' XP · Toplam ' + u.xp + '</span>' +
                            '</div>' +
                            '<div class="qz-xp-bar"><div class="qz-xp-dolgu" style="width:' + Math.max(3, u.yuzde || 0) + '%"></div></div>' +
                        '</div>' +
                        (u.seri > 0 ? '<span class="qz-seri-hap">🔥 ' + u.seri + ' Gün Seri</span>' : '') +
                    '</div>'
                );
            }
            return (
                '<div class="qz-misafir-uyari">' +
                    '<span>Soruları hemen çözebilirsin! <strong>XP kazanmak ve seviye atlamak</strong> için giriş yap.</span>' +
                    '<a class="qz-misafir-btn" href="hesap.html?sekme=giris&don=quiz.html">Giriş Yap</a>' +
                '</div>'
            );
        }

        function liderHtml() {
            if (!liderAcik) return '';
            if (!liderVeri) {
                return '<div class="qz-lider-kart"><p style="margin:0;color:#8b949e;font-size:0.85rem;">Sıralama yükleniyor…</p></div>';
            }
            if (!liderVeri.length) {
                return '<div class="qz-lider-kart"><div class="qz-lider-bas"><h3>🏆 En Yüksek Seviyeler</h3></div><p style="margin:0;color:#8b949e;font-size:0.85rem;">Henüz XP kazanan üye yok — ilk sırayı kap!</p></div>';
            }
            var satirlar = liderVeri.map(function (l) {
                return (
                    '<div class="qz-lider-satir' + (l.sira <= 3 ? ' ilk3' : '') + '">' +
                        '<div class="qz-lider-sol">' +
                            '<span class="qz-lider-sira">#' + l.sira + '</span>' +
                            '<span class="qz-lider-ad">' + kacis(l.kadi) + '</span>' +
                            (l.seri > 1 ? '<span style="font-size:0.74rem;color:#fbbf24;">🔥' + l.seri + '</span>' : '') +
                        '</div>' +
                        '<div class="qz-lider-sag">' +
                            '<span class="qz-lider-lvl">Lv. ' + l.level + ' · ' + kacis(l.levelAd) + '</span>' +
                            '<span class="qz-lider-xp">' + l.xp + ' XP</span>' +
                        '</div>' +
                    '</div>'
                );
            }).join('');
            return '<div class="qz-lider-kart"><div class="qz-lider-bas"><h3>🏆 En Yüksek Seviyeler</h3></div>' + satirlar + '</div>';
        }

        function ciz() {
            if (!durum) return;
            var site = durum.site || 'cinelaby';
            var detay = DETAY_SAYFA[site] || 'film-detay.html';
            var marka = MARKA_AD[site] || 'Laby';
            var sorular = durum.sorular || [];
            var toplam = sorular.length;
            var tamamlandi = cevaplananSayisi() >= toplam;

            var ustBar =
                '<header class="qz-ustbar">' +
                    '<a class="qz-geri" href="index.html">← Ana Sayfa</a>' +
                    '<div class="qz-marka">' + kacis(marka) + ' <span class="qz-marka-etiket">Günlük Quiz</span></div>' +
                    '<div class="qz-ust-sag">' +
                        '<span class="qz-sayac-hap" id="qz-sayac-hap">Yeni sorulara: ' + sureBicim(durum.kalanSaniye) + '</span>' +
                        '<button type="button" class="qz-lider-btn' + (liderAcik ? ' aktif' : '') + '" id="qz-lider-btn">🏆 Sıralama</button>' +
                    '</div>' +
                '</header>';

            var izHtml =
                '<div class="qz-iz" role="tablist" aria-label="Soru ilerlemesi">' +
                sorular.map(function (s, idx) {
                    var cls = 'qz-iz-parca';
                    if (!finalModu && idx === aktifIndex) cls += ' aktif';
                    if (s.cevaplandi) cls += (s.dogruMu ? ' dogru' : ' yanlis');
                    return '<button type="button" class="' + cls + '" data-qz-idx="' + idx + '" aria-label="Soru ' + (idx + 1) + '"></button>';
                }).join('') +
                '</div>';

            var kartHtml = '';
            if (finalModu && tamamlandi) {
                var dogru = dogruSayisi();
                var baslik = dogru === toplam ? 'Kusursuz Performans!'
                    : dogru >= 4 ? 'Harika Skor!'
                    : dogru >= 2 ? 'Güzel Deneme!'
                    : 'Yarın Tekrar Dene!';
                var altYazi = dogru === toplam
                    ? 'Bugünün 5 sorusunu da doğru bilerek kusursuz bonusu kaptın!'
                    : 'Yeni 5 soru gece yarısı (00:00) açılacak.';
                var bugunXp = Number(durum.bugunXp) || (dogru * 20);
                var girisli = !!durum.kullaniciDurum;

                kartHtml =
                    '<div class="qz-kart"><div class="qz-final">' +
                        '<div class="qz-skor-halka">' +
                            '<span class="qz-skor-rakam">' + dogru + '/' + toplam + '</span>' +
                            '<span class="qz-skor-etiket">Doğru</span>' +
                        '</div>' +
                        '<h1 class="qz-final-baslik">' + baslik + '</h1>' +
                        '<p class="qz-final-alt">' + altYazi + '</p>' +
                        (sonSeviyeAtladi && durum.kullaniciDurum
                            ? '<div class="qz-levelup-banner">✦ Seviye Atladın! Lv. ' + durum.kullaniciDurum.level + ' — ' + kacis(durum.kullaniciDurum.levelAd) + '</div>'
                            : '') +
                        '<div class="qz-odul-haplar">' +
                            '<span class="qz-odul-hap altin">+' + bugunXp + ' XP ' + (girisli ? 'Kazanıldı' : '(Giriş Yapınca Kaydolur)') + '</span>' +
                            (sonBonus.tamamlama ? '<span class="qz-odul-hap">+' + sonBonus.tamamlama + ' XP Tamamlama</span>' : '') +
                            (sonBonus.kusursuz ? '<span class="qz-odul-hap altin">+' + sonBonus.kusursuz + ' XP Kusursuz 5/5</span>' : '') +
                            (sonBonus.seri ? '<span class="qz-odul-hap">+' + sonBonus.seri + ' XP Seri</span>' : '') +
                        '</div>' +
                        '<div class="qz-final-aksiyon">' +
                            '<button type="button" class="qz-ikincil-btn" id="qz-incele-btn">Soruları İncele</button>' +
                            '<a class="qz-ikincil-btn" href="index.html">← Ana Sayfaya Dön</a>' +
                            (!girisli ? '<a class="qz-ikincil-btn" style="background:var(--aksan);color:#090d13;border-color:transparent;" href="hesap.html?sekme=kayit">XP İçin Kayıt Ol</a>' : '') +
                        '</div>' +
                    '</div></div>';
            } else {
                var q = sorular[aktifIndex] || sorular[0];
                var secHtml = (q.secenekler || []).map(function (sec, idx) {
                    var cls = 'qz-secenek';
                    if (q.cevaplandi) {
                        if (idx === q.dogruIndex) cls += ' dogru';
                        else if (idx === q.secilen && !q.dogruMu) cls += ' yanlis';
                        else cls += ' soluk';
                    }
                    return (
                        '<button type="button" class="' + cls + '" data-qz-sec="' + idx + '"' + (q.cevaplandi ? ' disabled' : '') + '>' +
                            '<span class="qz-harf">' + HARFLER[idx] + '</span>' +
                            '<span class="qz-sec-yazi">' + kacis(sec) + '</span>' +
                        '</button>'
                    );
                }).join('');

                var sonucHtml = '';
                if (q.cevaplandi) {
                    var sonrakiIdx = -1;
                    for (var k = aktifIndex + 1; k < toplam; k++) {
                        if (!sorular[k].cevaplandi) { sonrakiIdx = k; break; }
                    }
                    if (sonrakiIdx === -1 && !tamamlandi) sonrakiIdx = ilkCevapsiz();
                    var ileriYazi = !tamamlandi ? 'Sonraki Soru →' : 'Sonuç Ekranına Geç →';
                    var afisHtml = q.afis
                        ? '<img class="qz-eser-afis" src="' + kacis(q.afis) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
                        : '';

                    sonucHtml =
                        '<div class="qz-sonuc-kutu ' + (q.dogruMu ? 'dogru' : 'yanlis') + '">' +
                            '<div class="qz-sonuc-icerik">' +
                                afisHtml +
                                '<div class="qz-sonuc-metin">' +
                                    '<div class="qz-sonuc-baslik ' + (q.dogruMu ? 'dogru' : 'yanlis') + '">' +
                                        '<span>' + (q.dogruMu ? '✓ Doğru Cevap!' : '✕ Yanlış Cevap') + '</span>' +
                                        (q.xpKazanilan > 0 ? '<span class="qz-xp-pop">+' + q.xpKazanilan + ' XP</span>' : '') +
                                    '</div>' +
                                    '<p class="qz-aciklama">' + kacis(q.aciklama || '') + '</p>' +
                                    (q.filmId ? '<a class="qz-eser-link" href="' + detay + '?id=' + encodeURIComponent(q.filmId) + '">' + kacis(q.filmAd || '') + ' sayfasına git →</a>' : '') +
                                '</div>' +
                            '</div>' +
                            '<button type="button" class="qz-ana-btn" id="qz-ileri-btn" data-sonraki="' + sonrakiIdx + '">' + ileriYazi + '</button>' +
                        '</div>';
                }

                kartHtml =
                    '<div class="qz-kart">' +
                        '<div class="qz-kart-ust">' +
                            '<span class="qz-kat-rozet">' + kacis(q.kategori || 'Quiz') + '</span>' +
                            '<span class="qz-soru-no">Soru ' + (aktifIndex + 1) + ' / ' + toplam + '</span>' +
                        '</div>' +
                        '<h1 class="qz-soru">' + kacis(q.soru) + '</h1>' +
                        '<div class="qz-secenekler">' + secHtml + '</div>' +
                        sonucHtml +
                    '</div>' +
                    '<div class="qz-ipucu">Kısayol: A–D veya 1–4 ile cevapla · Enter ile geç</div>';
            }

            kok.innerHTML =
                ustBar +
                '<main class="qz-sahne">' +
                    oyuncuBarHtml() +
                    izHtml +
                    kartHtml +
                    liderHtml() +
                '</main>';

            var liderBtn = document.getElementById('qz-lider-btn');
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

            var inceleBtn = document.getElementById('qz-incele-btn');
            if (inceleBtn) {
                inceleBtn.addEventListener('click', function () {
                    finalModu = false;
                    aktifIndex = 0;
                    ciz();
                });
            }

            var ileriBtn = document.getElementById('qz-ileri-btn');
            if (ileriBtn) {
                ileriBtn.addEventListener('click', function () {
                    var sIdx = parseInt(ileriBtn.getAttribute('data-sonraki'), 10);
                    if (sIdx >= 0 && sIdx < toplam) {
                        aktifIndex = sIdx;
                        finalModu = false;
                    } else {
                        finalModu = true;
                    }
                    ciz();
                });
            }

            kok.querySelectorAll('[data-qz-idx]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var i = parseInt(btn.getAttribute('data-qz-idx'), 10);
                    if (!isNaN(i)) { aktifIndex = i; finalModu = false; ciz(); }
                });
            });

            kok.querySelectorAll('[data-qz-sec]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    if (mesgul) return;
                    cevapGonder(aktifIndex, parseInt(btn.getAttribute('data-qz-sec'), 10));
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
                        liderVeri = null;
                    }
                }
                ciz();
            }).catch(function () {
                mesgul = false;
            });
        }

        // Klavye kisayollari: 1-4 / A-D ile sec, Enter ile sonraki soru
        document.addEventListener('keydown', function (ev) {
            if (!durum || finalModu || mesgul) return;
            var tag = (ev.target && ev.target.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;
            var k = ev.key.toLowerCase();
            var q = durum.sorular[aktifIndex];
            if (!q) return;
            if (!q.cevaplandi) {
                var harfIdx = { '1': 0, 'a': 0, '2': 1, 'b': 1, '3': 2, 'c': 2, '4': 3, 'd': 3 }[k];
                if (typeof harfIdx === 'number') {
                    ev.preventDefault();
                    cevapGonder(aktifIndex, harfIdx);
                }
            } else if (k === 'enter' || k === ' ') {
                var ileriBtn = document.getElementById('qz-ileri-btn');
                if (ileriBtn) { ev.preventDefault(); ileriBtn.click(); }
            }
        });

        function yukle() {
            apiIstek('/api/quiz/bugun').then(function (veri) {
                if (!veri || !Array.isArray(veri.sorular) || !veri.sorular.length) {
                    kok.innerHTML = '<main class="qz-sahne"><div class="qz-kart" style="text-align:center;"><p>Günün quizi şu an yüklenemedi.</p><a class="qz-ikincil-btn" href="index.html">← Ana Sayfaya Dön</a></div></main>';
                    return;
                }
                durum = veri;
                misafirBirlestir(durum);
                if (durum.kullaniciDurum && window.CM && typeof window.CM.quizDurumGuncelle === 'function') {
                    window.CM.quizDurumGuncelle(durum.kullaniciDurum);
                }
                finalModu = cevaplananSayisi() >= durum.sorular.length;
                aktifIndex = finalModu ? 0 : ilkCevapsiz();
                ciz();
                sayaciBaslat();
            }).catch(function () {
                kok.innerHTML = '<main class="qz-sahne"><div class="qz-kart" style="text-align:center;"><p>Sunucuya bağlanılamadı.</p><a class="qz-ikincil-btn" href="index.html">← Ana Sayfaya Dön</a></div></main>';
            });
        }

        var sonKulId = undefined;
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function (kul) {
                var id = kul ? kul.id : null;
                if (id === sonKulId) return;
                sonKulId = id;
                liderVeri = null;
                sonSeviyeAtladi = false;
                yukle();
            });
        } else {
            yukle();
        }
    }

    function baslat() {
        var appKap = document.getElementById('quiz-uygulama');
        if (appKap) { uygulamaKur(appKap); return; }
        var anaKap = document.getElementById('gunluk-quiz-bolumu');
        if (anaKap) { anaSayfaKur(anaKap); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', baslat);
    } else {
        baslat();
    }
})();

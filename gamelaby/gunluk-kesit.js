// gunluk-kesit.js — GameLaby "Günün Kesidi" + Dikey 9:16 Shorts / Reels Oynatıcı
//
// AKICILIK & SIFIR SİYAH/BEYAZ EKRAN:
//   - 3 slaytlık kayan ön-yükleme penceresi (aktif - 1, aktif, aktif + 1):
//     Bir sonraki kesit sen mevcut videoyu izlerken arka planda `autoplay=0&enablejsapi=1`
//     ile hazır bekler; kaydırdığın anda `playVideo` komutuyla anında oynar!
//   - iframe yüklenene kadar `opacity: 0` kalır, arkasında kesitin kapağı görünür;
//     `onload` sonrası yumuşak geçişle açılır — beyaz ekran kesinlikle oluşmaz.
//   - Reels açıkken `html.kr-acik` / `body.kr-acik` ile sitenin tüm arka plan
//     efektleri ve oyun simgeleri gizlenir.

(function (kok) {
    'use strict';

    var SITE_AD = 'GameLaby';
    var DETAY_SAYFA = 'oyun-detay.html';
    var PRO_ANAHTAR = 'gamelaby_pro';
    var ESER_TEKIL = 'oyun';
    var IZLE_FIIL = 'oynamadıysan';
    var PRO_GUNLUK_ADET = 10;

    function kacis(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function proMu() {
        try { return localStorage.getItem(PRO_ANAHTAR) === '1'; } catch (e) { return false; }
    }

    function ebBol(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

    function gunlukKesitleriSec(havuz, adet) {
        if (!havuz || !havuz.length) return [];
        var simdi = new Date();
        var yilBasi = new Date(simdi.getFullYear(), 0, 0);
        var gunSayisi = Math.floor((simdi - yilBasi) / 86400000);
        var n = havuz.length;
        var adim = Math.min(adet, Math.max(1, n - 1));
        while (n > 1 && ebBol(adim, n) !== 1) adim++;
        var taban = (((gunSayisi * adim) % n) + n) % n;
        var sonuc = [];
        var max = Math.min(adet, n);
        for (var i = 0; i < max; i++) {
            sonuc.push(havuz[(taban + i) % n]);
        }
        return sonuc;
    }

    function eserBul(id) {
        var kaynak = (typeof VITRIN_FILMLERI !== 'undefined' && VITRIN_FILMLERI.length)
            ? VITRIN_FILMLERI
            : (typeof FILM_KUTUPHANESI !== 'undefined' ? FILM_KUTUPHANESI : null);
        if (!kaynak) return null;
        for (var i = 0; i < kaynak.length; i++) {
            if (kaynak[i].id === id) return kaynak[i];
        }
        return null;
    }

    function ytKapak(yt) {
        return 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/hq2.jpg';
    }

    function ytEmbedUrl(yt, autoPlay, basla, bitis) {
        var origin = '';
        try { if (window.location.origin && window.location.origin !== 'null') origin = '&origin=' + encodeURIComponent(window.location.origin); } catch (_) {}
        var zaman = '';
        if (basla && basla > 0) zaman += '&start=' + Math.floor(basla);
        if (bitis && bitis > 0) zaman += '&end=' + Math.floor(bitis);
        return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yt) +
            '?enablejsapi=1&autoplay=' + (autoPlay ? '1' : '0') +
            zaman +
            '&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&cc_load_policy=1&cc_lang_pref=tr&hl=tr' + origin;
    }

    function ytKomut(ifr, komut) {
        if (!ifr || !ifr.contentWindow) return;
        try {
            ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: komut, args: [] }), '*');
        } catch (_) {}
    }

    function tostGoster(mesaj) {
        if (!katman) return;
        var eski = katman.querySelector('.kr-tost');
        if (eski) eski.remove();
        var t = document.createElement('div');
        t.className = 'kr-tost';
        t.textContent = mesaj;
        katman.appendChild(t);
        setTimeout(function () { if (t.parentNode) t.remove(); }, 2000);
    }

    function anaSayfaKartiCiz() {
        var kutu = document.getElementById('gunluk-kesit-kutu');
        if (!kutu) return;
        if (typeof GUNUN_KESITLERI === 'undefined' || !GUNUN_KESITLERI.length) {
            kutu.innerHTML = '<p class="gb-bos">Günün kesidi yüklenemedi.</p>';
            return;
        }

        var bugunku = gunlukKesitleriSec(GUNUN_KESITLERI, PRO_GUNLUK_ADET);
        var ilk = bugunku[0];
        var eser = eserBul(ilk.id);
        var eserAdi = eser ? eser.ad : ilk.id;
        var isPro = proMu();

        var rozetHtml = isPro
            ? '<span class="gk-rozet gk-rozet-pro">PRO REELS · ' + bugunku.length + ' KESİT</span>'
            : '<span class="gk-rozet">GÜNÜN KESİDİ · 1/1</span>' +
              '<span class="gk-rozet gk-rozet-pro">Pro\'da Reels Akışı</span>';

        var spoilerRozet = ilk.s ? '<span class="gk-spoiler-mini">SPOILER</span>' : '';
        var baslikMetin = ilk.s
            ? (kacis(eserAdi) + ' · Spoiler Korumalı Sahne')
            : (kacis(eserAdi) + ' — ' + kacis(ilk.sahne));
        var altMetin = isPro
            ? 'Reels akışında bugünün ' + bugunku.length + ' kısa ve filigransız ikonik oyun sahnesini izle.'
            : 'Bugünün kısa ikonik oyun sahnesi hazır. Pro ile kaydırarak günde ' + PRO_GUNLUK_ADET + ' kesit izle.';

        kutu.innerHTML =
            '<div class="gk-kart">' +
                '<div class="gk-onizleme' + (ilk.s ? ' gk-onizleme-spoiler' : '') + '" data-gk-ac="1" role="button" tabindex="0" aria-label="Günün kesidini aç">' +
                    '<img src="' + ytKapak(ilk.yt) + '" alt="" loading="lazy">' +
                    spoilerRozet +
                    '<div class="gk-play-rozet"><span class="gk-play-daire" aria-hidden="true">' +
                        '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
                    '</span></div>' +
                '</div>' +
                '<div class="gk-metin">' +
                    '<div class="gk-ust-rozetler">' + rozetHtml + '</div>' +
                    '<p class="gk-baslik">' + baslikMetin + '</p>' +
                    '<p class="gk-alt">' + altMetin + '</p>' +
                    '<button type="button" class="gk-buton" data-gk-ac="1">' +
                        '<span class="gb-buton-parilti"></span>' +
                        '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' +
                        (isPro ? 'Reels Akışını Aç' : 'Kesidi İzle') +
                    '</button>' +
                '</div>' +
            '</div>';

        var acicilar = kutu.querySelectorAll('[data-gk-ac]');
        for (var i = 0; i < acicilar.length; i++) {
            acicilar[i].addEventListener('click', reelsAc);
            acicilar[i].addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reelsAc(); }
            });
        }
    }

    var katman = null;
    var gozlemci = null;
    var acikSpoilerlar = {};
    var aktifIndeks = 0;
    var toplamSlayt = 0;
    var kesitSayisi = 0;
    var seciliListe = [];
    var tusDinleyici = null;
    var boyutDinleyici = null;
    var kayitliScrollY = 0;
    var mobilZamanlayici = null;
    var mobilModAktif = false;

    function mobilMi() {
        return window.innerWidth <= 768;
    }

    function mobilVideoBoyut() {
        var w = Math.max(300, Math.round(document.documentElement.clientWidth || window.innerWidth || 390));
        return { w: w, h: Math.round(w * 9 / 16) };
    }

    function mobilIframeOlustur(k, eserAdi, w, h) {
        var ifr = document.createElement('iframe');
        ifr.src = ytEmbedUrl(k.yt, true, k.basla || 0, k.bitis || 0);
        ifr.title = (eserAdi || SITE_AD) + ' - Kesit';
        ifr.width = String(w);
        ifr.height = String(h);
        ifr.setAttribute('frameborder', '0');
        ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        ifr.allowFullscreen = true;
        ifr.referrerPolicy = 'strict-origin-when-cross-origin';
        ifr.style.display = 'block';
        ifr.style.width = '100%';
        ifr.style.height = h + 'px';
        ifr.style.border = '0';
        ifr.style.background = '#000000';
        return ifr;
    }

    function mobilSlaytCiz(idx) {
        if (!katman) return;
        var govde = katman.querySelector('#kr-mobil-govde');
        if (!govde) return;

        var clamped = Math.max(0, Math.min(toplamSlayt - 1, idx));
        aktifIndeks = clamped;
        ustBarGuncelle(clamped);

        var isPro = proMu();
        if (clamped >= kesitSayisi) {
            govde.innerHTML = '<div class="kr-mobil-son-sarici">' + sonSlaytHtml(clamped, isPro) + '</div>';
            return;
        }

        var k = seciliListe[clamped];
        var eser = eserBul(k.id);
        var eserAdi = eser ? eser.ad : k.id;
        var yil = eser && eser.yil ? ' · ' + eser.yil : '';
        var afis = eser && eser.afis
            ? '<img class="kr-afis" src="' + kacis(eser.afis) + '" alt="" onerror="this.style.display=\'none\'">'
            : '';
        var altyaziMetin = k.tr ? 'TR Altyazılı' : 'TR Altyazı Açık';
        var gizliSpoiler = !!(k.s && !acikSpoilerlar[String(clamped)]);
        var gorunenSahne = gizliSpoiler ? 'Spoiler Korumalı Sahne' : k.sahne;
        var gorunenAciklama = gizliSpoiler
            ? 'Sahne başlığı ve detayları, yukarıdaki spoiler uyarısını onayladıktan sonra açılır.'
            : k.aciklama;
        var sureSn = (k.bitis && k.basla != null && k.bitis > k.basla) ? (k.bitis - k.basla) : 0;
        var sureRozet = sureSn ? '<span class="kr-altyazi-hap">' + sureSn + ' sn</span>' : '';
        var boyut = mobilVideoBoyut();

        var videoIcerikHtml = '';
        if (gizliSpoiler) {
            var spNot = k.sn ? ' · ' + kacis(k.sn) : '';
            videoIcerikHtml =
                '<div class="kr-mobil-spoiler-kutu" style="min-height:' + boyut.h + 'px">' +
                    '<span class="kr-spoiler-etiket">⚠ SPOILER UYARISI</span>' +
                    '<p class="kr-spoiler-baslik">' + kacis(eserAdi) + spNot + '</p>' +
                    '<p class="kr-spoiler-aciklama">Bu ' + ESER_TEKIL + 'u henüz ' + IZLE_FIIL + ' bu sahne önemli bir sürprizi bozabilir.</p>' +
                    '<div class="kr-spoiler-butonlar">' +
                        '<button type="button" class="kr-sp-ac" data-sp-ac="' + clamped + '">Yine de İzle</button>' +
                        '<button type="button" class="kr-sp-gec" data-sp-gec="' + clamped + '">Sonrakine Geç ↓</button>' +
                    '</div>' +
                '</div>';
        }

        govde.innerHTML =
            '<div class="kr-mobil-video-kutu" id="kr-mobil-video-kutu">' + videoIcerikHtml + '</div>' +
            '<div class="kr-mobil-alt" data-kr-swipe-alan="1">' +
                '<div class="kr-mobil-bilgi">' +
                    '<div class="kr-bilgi-sol">' +
                        afis +
                        '<div class="kr-bilgi-metin">' +
                            '<div class="kr-ust-satir">' +
                                '<a class="kr-eser-link" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '">' +
                                    kacis(eserAdi) + kacis(yil) +
                                '</a>' +
                                sureRozet +
                                '<span class="kr-altyazi-hap">' + altyaziMetin + '</span>' +
                                (k.s ? '<span class="kr-altyazi-hap" style="color:#f2c45a;border-color:rgba(210,153,34,0.45);background:rgba(210,153,34,0.14)">Spoiler</span>' : '') +
                            '</div>' +
                            '<h3 class="kr-sahne-ad">' + kacis(gorunenSahne) + '</h3>' +
                            '<p class="kr-sahne-aciklama">' + kacis(gorunenAciklama) + '</p>' +
                        '</div>' +
                    '</div>' +
                    '<div class="kr-mobil-aksiyonlar">' +
                        '<a class="kr-aksiyon-hap" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '">Oyuna Git →</a>' +
                        '<button type="button" class="kr-aksiyon-hap" data-kr-paylas-inline="1">Paylaş</button>' +
                    '</div>' +
                '</div>' +
                '<div class="kr-mobil-gezinme">' +
                    '<div class="kr-mobil-ipucu">↕ Yukarı veya aşağı kaydırarak kesit değiştir</div>' +
                    '<div class="kr-mobil-tuslar">' +
                        '<button type="button" class="kr-mobil-tus" data-kr-nav="up"' + (clamped <= 0 ? ' disabled' : '') + '>↑ Önceki</button>' +
                        '<button type="button" class="kr-mobil-tus kr-mobil-tus-ileri" data-kr-nav="down"' + (clamped >= toplamSlayt - 1 ? ' disabled' : '') + '>Sonraki ↓</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        if (!gizliSpoiler) {
            var vKutu = govde.querySelector('#kr-mobil-video-kutu');
            if (vKutu) {
                vKutu.appendChild(mobilIframeOlustur(k, eserAdi, boyut.w, boyut.h));
            }
        }
        window.scrollTo(0, 0);
    }

    function iframeKaldir(slayt) {
        if (!slayt) return;
        var kap = slayt.querySelector('.kr-video-kap');
        if (!kap) return;
        var ifr = kap.querySelector('iframe');
        if (ifr) ifr.remove();
        var kapak = kap.querySelector('.kr-kapak-bekle');
        if (kapak) kapak.classList.remove('kr-gizli');
    }

    function iframeKur(slayt, oynat) {
        if (!slayt) return;
        var yt = slayt.getAttribute('data-yt');
        if (!yt) return;
        var idx = slayt.getAttribute('data-idx');
        var spoiler = slayt.getAttribute('data-spoiler') === '1';
        if (spoiler && !acikSpoilerlar[idx]) return;

        var kap = slayt.querySelector('.kr-video-kap');
        if (!kap) return;
        var mevcut = kap.querySelector('iframe');
        if (mevcut) {
            ytKomut(mevcut, oynat ? 'playVideo' : 'pauseVideo');
            if (oynat && mevcut.getAttribute('data-yuklendi') === '1') {
                mevcut.classList.add('kr-hazir');
                var kp = kap.querySelector('.kr-kapak-bekle');
                if (kp) kp.classList.add('kr-gizli');
            }
            return;
        }

        var basla = parseInt(slayt.getAttribute('data-basla'), 10) || 0;
        var bitis = parseInt(slayt.getAttribute('data-bitis'), 10) || 0;
        var ifr = document.createElement('iframe');
        ifr.src = ytEmbedUrl(yt, oynat, basla, bitis);
        ifr.title = slayt.getAttribute('data-baslik') || (SITE_AD + ' Reels');
        ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        ifr.allowFullscreen = true;
        ifr.referrerPolicy = 'strict-origin-when-cross-origin';
        ifr.setAttribute('data-istek-oynat', oynat ? '1' : '0');

        ifr.addEventListener('load', function () {
            ifr.setAttribute('data-yuklendi', '1');
            setTimeout(function () {
                ifr.classList.add('kr-hazir');
                var kp = kap.querySelector('.kr-kapak-bekle');
                if (kp) kp.classList.add('kr-gizli');
                var slIdx = parseInt(slayt.getAttribute('data-idx'), 10);
                if (slIdx === aktifIndeks) {
                    ytKomut(ifr, 'playVideo');
                } else {
                    ytKomut(ifr, 'pauseVideo');
                }
            }, 140);
        });

        kap.appendChild(ifr);
    }

    function pencereyiGuncelle(merkezIdx) {
        if (!katman) return;
        if (mobilZamanlayici) { clearTimeout(mobilZamanlayici); mobilZamanlayici = null; }
        var slaytlar = katman.querySelectorAll('.kr-slayt');

        if (mobilMi()) {
            var hedefSlayt = null;
            for (var m = 0; m < slaytlar.length; m++) {
                var slM = slaytlar[m];
                var idxM = parseInt(slM.getAttribute('data-idx'), 10);
                if (idxM === merkezIdx) {
                    hedefSlayt = slM;
                } else {
                    iframeKaldir(slM);
                }
            }
            if (hedefSlayt) {
                mobilZamanlayici = setTimeout(function () {
                    mobilZamanlayici = null;
                    if (!katman || aktifIndeks !== merkezIdx) return;
                    iframeKur(hedefSlayt, true);
                }, 90);
            }
            return;
        }

        for (var i = 0; i < slaytlar.length; i++) {
            var sl = slaytlar[i];
            var idx = parseInt(sl.getAttribute('data-idx'), 10);
            var fark = Math.abs(idx - merkezIdx);
            if (idx === merkezIdx) {
                iframeKur(sl, true);
            } else if (fark === 1) {
                iframeKur(sl, false);
            } else {
                iframeKaldir(sl);
            }
        }
    }

    function ustBarGuncelle(idx) {
        if (!katman) return;
        var sayac = katman.querySelector('.kr-sayac');
        if (sayac) {
            if (idx >= kesitSayisi) {
                sayac.textContent = proMu() ? 'Tamamlandı' : 'Pro Reels';
            } else {
                sayac.textContent = (idx + 1) + ' / ' + kesitSayisi;
            }
        }

        var cubuklar = katman.querySelectorAll('.kr-ilerleme-cubuk');
        for (var i = 0; i < cubuklar.length; i++) {
            cubuklar[i].classList.toggle('gecildi', i < idx);
            cubuklar[i].classList.toggle('aktif', i === idx);
        }

        var yukari = katman.querySelector('[data-kr-nav="up"]');
        var asagi = katman.querySelector('[data-kr-nav="down"]');
        if (yukari) yukari.disabled = (idx <= 0);
        if (asagi) asagi.disabled = (idx >= toplamSlayt - 1);

        var detayBtn = katman.querySelector('[data-kr-detay]');
        var paylasBtn = katman.querySelector('[data-kr-paylas]');
        var aktifKayit = seciliListe[idx];
        if (detayBtn) {
            if (aktifKayit) {
                detayBtn.href = DETAY_SAYFA + '?id=' + encodeURIComponent(aktifKayit.id);
                detayBtn.style.display = '';
            } else {
                detayBtn.style.display = 'none';
            }
        }
        if (paylasBtn) {
            paylasBtn.style.display = aktifKayit ? '' : 'none';
        }
    }

    function slaytaGit(hedefIdx) {
        if (!katman) return;
        var clamped = Math.max(0, Math.min(toplamSlayt - 1, hedefIdx));
        if (mobilModAktif) {
            mobilSlaytCiz(clamped);
            return;
        }
        var akis = katman.querySelector('.kr-akis');
        if (!akis) return;
        var slayt = akis.querySelector('.kr-slayt[data-idx="' + clamped + '"]');
        if (slayt) slayt.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function reelsKapat() {
        var acikti = !!katman;
        if (mobilZamanlayici) { clearTimeout(mobilZamanlayici); mobilZamanlayici = null; }
        if (gozlemci) { gozlemci.disconnect(); gozlemci = null; }
        if (tusDinleyici) { document.removeEventListener('keydown', tusDinleyici); tusDinleyici = null; }
        if (boyutDinleyici) { window.removeEventListener('resize', boyutDinleyici); boyutDinleyici = null; }
        mobilModAktif = false;
        if (katman) {
            var slaytlar = katman.querySelectorAll('.kr-slayt');
            for (var i = 0; i < slaytlar.length; i++) iframeKaldir(slaytlar[i]);
            katman.remove();
            katman = null;
        }
        document.documentElement.classList.remove('kr-acik');
        document.body.classList.remove('kr-acik');
        if (acikti) {
            window.scrollTo(0, kayitliScrollY);
        }
    }

    function aktifKesitPaylas() {
        var kayit = seciliListe[aktifIndeks];
        if (!kayit) return;
        var eser = eserBul(kayit.id);
        var eserAdi = eser ? eser.ad : kayit.id;
        var url = window.location.origin + '/' + DETAY_SAYFA + '?id=' + encodeURIComponent(kayit.id);
        var metin = SITE_AD + ' Günün Kesidi: ' + eserAdi;
        if (navigator.share) {
            navigator.share({ title: metin, text: metin, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
                tostGoster('Bağlantı kopyalandı');
            }).catch(function () { tostGoster('Paylaşım hazır'); });
        } else {
            tostGoster(url);
        }
    }

    function slaytHtml(k, idx) {
        var eser = eserBul(k.id);
        var eserAdi = eser ? eser.ad : k.id;
        var yil = eser && eser.yil ? ' · ' + eser.yil : '';
        var afis = eser && eser.afis
            ? '<img class="kr-afis" src="' + kacis(eser.afis) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
            : '';
        var kapak = ytKapak(k.yt);
        var altyaziMetin = k.tr ? 'TR Altyazılı' : 'TR Altyazı Açık';

        var gizliSpoiler = !!(k.s && !acikSpoilerlar[idx]);
        var spoilerHtml = '';
        if (gizliSpoiler) {
            var spNot = k.sn ? ' · ' + kacis(k.sn) : '';
            spoilerHtml =
                '<div class="kr-spoiler-perde" data-sp-perde="' + idx + '">' +
                    '<span class="kr-spoiler-etiket">⚠ SPOILER UYARISI</span>' +
                    '<p class="kr-spoiler-baslik">' + kacis(eserAdi) + spNot + '</p>' +
                    '<p class="kr-spoiler-aciklama">Bu ' + ESER_TEKIL + 'u henüz ' + IZLE_FIIL + ' bu sahne önemli bir sürprizi bozabilir.</p>' +
                    '<div class="kr-spoiler-butonlar">' +
                        '<button type="button" class="kr-sp-ac" data-sp-ac="' + idx + '">Yine de İzle</button>' +
                        '<button type="button" class="kr-sp-gec" data-sp-gec="' + idx + '">Sonrakine Geç ↓</button>' +
                    '</div>' +
                '</div>';
        }

        var gorunenSahne = gizliSpoiler ? 'Spoiler Korumalı Sahne' : k.sahne;
        var gorunenAciklama = gizliSpoiler
            ? 'Sahne başlığı ve detayları, yukarıdaki spoiler uyarısını onayladıktan sonra açılır.'
            : k.aciklama;

        var sureSn = (k.bitis && k.basla != null && k.bitis > k.basla) ? (k.bitis - k.basla) : 0;
        var sureRozet = sureSn ? '<span class="kr-altyazi-hap">' + sureSn + ' sn</span>' : '';

        return (
            '<article class="kr-slayt" data-idx="' + idx + '" data-yt="' + kacis(k.yt) + '" ' +
                'data-basla="' + (k.basla || 0) + '" data-bitis="' + (k.bitis || 0) + '" ' +
                'data-spoiler="' + (k.s ? '1' : '0') + '" data-baslik="' + kacis(eserAdi + ' - Kesit') + '">' +
                '<div class="kr-arka-parlama" style="background-image:url(\'' + kapak + '\')"></div>' +
                '<div class="kr-slayt-icerik">' +
                    '<div class="kr-video-kap">' +
                        '<div class="kr-kapak-bekle" data-manuel-oynat="' + idx + '">' +
                            '<img src="' + kapak + '" alt="" loading="eager">' +
                            '<span class="kr-yukleniyor" aria-hidden="true"></span>' +
                        '</div>' +
                        spoilerHtml +
                    '</div>' +
                    '<div class="kr-bilgi-kart">' +
                        '<div class="kr-bilgi-sol">' +
                            afis +
                            '<div class="kr-bilgi-metin">' +
                                '<div class="kr-ust-satir">' +
                                    '<a class="kr-eser-link" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '">' +
                                        kacis(eserAdi) + kacis(yil) +
                                    '</a>' +
                                    sureRozet +
                                    '<span class="kr-altyazi-hap">' + altyaziMetin + '</span>' +
                                    (k.s ? '<span class="kr-altyazi-hap" style="color:#f2c45a;border-color:rgba(210,153,34,0.45);background:rgba(210,153,34,0.14)">Spoiler</span>' : '') +
                                '</div>' +
                                '<h3 class="kr-sahne-ad" data-sp-baslik="' + idx + '">' + kacis(gorunenSahne) + '</h3>' +
                                '<p class="kr-sahne-aciklama" data-sp-aciklama="' + idx + '">' + kacis(gorunenAciklama) + '</p>' +
                            '</div>' +
                        '</div>' +
                        '<div class="kr-bilgi-sag">' +
                            '<a class="kr-aksiyon-hap" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '">Oyuna Git →</a>' +
                            '<button type="button" class="kr-aksiyon-hap" data-kr-paylas-inline="1">Paylaş</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</article>'
        );
    }

    function sonSlaytHtml(idx, isPro) {
        if (!isPro) {
            return (
                '<article class="kr-slayt kr-slayt-son" data-idx="' + idx + '">' +
                    '<div class="kr-son-kart kr-son-pro">' +
                        '<div class="kr-son-ikon" aria-hidden="true">👑</div>' +
                        '<h3 class="kr-son-baslik">Bugünlük Kesit Hakkın Doldu</h3>' +
                        '<p class="kr-son-yazi">Ücretsiz sürümde günde 1 ikonik oyun sahnesi açılır. ' +
                            SITE_AD + ' Pro ile kaydırarak her gün ' + PRO_GUNLUK_ADET + ' farklı ikonik kesit izleyebilirsin.</p>' +
                        '<div class="kr-son-butonlar">' +
                            '<a class="kr-son-cta" href="pro.html">Pro\'yu Keşfet</a>' +
                            '<button type="button" class="kr-son-ikincil" data-kr-basa="1">Keside Dön ↑</button>' +
                        '</div>' +
                    '</div>' +
                '</article>'
            );
        }
        return (
            '<article class="kr-slayt kr-slayt-son" data-idx="' + idx + '">' +
                '<div class="kr-son-kart">' +
                    '<div class="kr-son-ikon" aria-hidden="true">✓</div>' +
                    '<h3 class="kr-son-baslik">Bugünlük Kesitler Bitti!</h3>' +
                    '<p class="kr-son-yazi">Bugünün ' + kesitSayisi + ' ikonik oyun sahnesini tamamladın. Gece yarısından sonra yepyeni kesitler seni bekliyor.</p>' +
                    '<div class="kr-son-butonlar">' +
                        '<button type="button" class="kr-son-cta" data-kr-basa="1">Başa Dön ↑</button>' +
                        '<button type="button" class="kr-son-ikincil" data-kr-kapat="1">Kapat</button>' +
                    '</div>' +
                '</div>' +
            '</article>'
        );
    }

    function reelsAc() {
        if (typeof GUNUN_KESITLERI === 'undefined' || !GUNUN_KESITLERI.length) return;
        reelsKapat();

        var isPro = proMu();
        seciliListe = gunlukKesitleriSec(GUNUN_KESITLERI, isPro ? PRO_GUNLUK_ADET : 1);
        kesitSayisi = seciliListe.length;
        toplamSlayt = kesitSayisi + 1;
        aktifIndeks = 0;
        mobilModAktif = mobilMi();

        var ilerlemeHtml = '';
        for (var i = 0; i < seciliListe.length; i++) {
            ilerlemeHtml += '<span class="kr-ilerleme-cubuk' + (i === 0 ? ' aktif' : '') + '"></span>';
        }

        katman = document.createElement('div');
        katman.className = mobilModAktif ? 'kr-katman kr-mobil-mod' : 'kr-katman';
        katman.id = 'kesit-reels-katman';
        katman.setAttribute('role', 'dialog');
        katman.setAttribute('aria-modal', 'true');
        katman.setAttribute('aria-label', SITE_AD + ' Reels');

        if (mobilModAktif) {
            katman.innerHTML =
                '<div class="kr-mobil-ust" data-kr-swipe-alan="1">' +
                    '<div class="kr-ilerleme" aria-hidden="true">' + ilerlemeHtml + '</div>' +
                    '<div class="kr-ust-bar">' +
                        '<div class="kr-ust-sol">' +
                            '<span class="kr-marka-hap"><img src="logo.svg?v=5" alt="">' + SITE_AD + ' Reels</span>' +
                            '<span class="kr-sayac">1 / ' + kesitSayisi + '</span>' +
                            (isPro ? '<span class="kr-pro-hap">PRO</span>' : '') +
                        '</div>' +
                        '<div class="kr-ust-sag">' +
                            '<button type="button" class="kr-kapat" data-kr-kapat="1" aria-label="Kapat">✕</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="kr-mobil-govde" id="kr-mobil-govde"></div>';
        } else {
            var slaytlarHtml = '';
            for (var sIdx = 0; sIdx < seciliListe.length; sIdx++) {
                slaytlarHtml += slaytHtml(seciliListe[sIdx], sIdx);
            }
            slaytlarHtml += sonSlaytHtml(seciliListe.length, isPro);

            katman.innerHTML =
                '<div class="kr-ilerleme" aria-hidden="true">' + ilerlemeHtml + '</div>' +
                '<div class="kr-ust-bar">' +
                    '<div class="kr-ust-sol">' +
                        '<span class="kr-marka-hap"><img src="logo.svg?v=5" alt="">' + SITE_AD + ' Reels</span>' +
                        '<span class="kr-sayac">1 / ' + kesitSayisi + '</span>' +
                        (isPro ? '<span class="kr-pro-hap">PRO</span>' : '') +
                    '</div>' +
                    '<div class="kr-ust-sag">' +
                        '<button type="button" class="kr-kapat" data-kr-kapat="1" aria-label="Kapat">✕</button>' +
                    '</div>' +
                '</div>' +
                '<div class="kr-akis">' + slaytlarHtml + '</div>' +
                '<div class="kr-nav" aria-label="Kesit kontrolleri">' +
                    '<button type="button" class="kr-nav-btn" data-kr-nav="up" aria-label="Önceki kesit" disabled>↑</button>' +
                    '<button type="button" class="kr-nav-btn" data-kr-nav="down" aria-label="Sonraki kesit">↓</button>' +
                    '<a class="kr-nav-btn" data-kr-detay="1" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(seciliListe[0].id) + '" aria-label="Oyun detayı" title="Oyuna git">' +
                        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
                    '</a>' +
                    '<button type="button" class="kr-nav-btn" data-kr-paylas="1" aria-label="Paylaş" title="Paylaş">' +
                        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>' +
                    '</button>' +
                '</div>';
        }

        kayitliScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        document.documentElement.classList.add('kr-acik');
        document.body.classList.add('kr-acik');
        document.body.appendChild(katman);
        window.scrollTo(0, 0);

        katman.addEventListener('click', function (e) {
            if (e.target.closest('[data-kr-kapat]')) { reelsKapat(); return; }
            if (e.target.closest('[data-kr-basa]')) { slaytaGit(0); return; }
            if (e.target.closest('[data-kr-paylas]') || e.target.closest('[data-kr-paylas-inline]')) {
                aktifKesitPaylas();
                return;
            }

            var navBtn = e.target.closest('[data-kr-nav]');
            if (navBtn) {
                var yon = navBtn.getAttribute('data-kr-nav');
                slaytaGit(yon === 'up' ? aktifIndeks - 1 : aktifIndeks + 1);
                return;
            }

            var spAc = e.target.closest('[data-sp-ac]');
            if (spAc) {
                var idx = spAc.getAttribute('data-sp-ac');
                var numIdx = parseInt(idx, 10);
                acikSpoilerlar[idx] = true;
                if (mobilModAktif) {
                    mobilSlaytCiz(numIdx);
                    return;
                }
                var perde = katman.querySelector('[data-sp-perde="' + idx + '"]');
                if (perde) perde.remove();
                var kayit = seciliListe[numIdx];
                if (kayit) {
                    var bEl = katman.querySelector('[data-sp-baslik="' + idx + '"]');
                    var aEl = katman.querySelector('[data-sp-aciklama="' + idx + '"]');
                    if (bEl) bEl.textContent = kayit.sahne;
                    if (aEl) aEl.textContent = kayit.aciklama;
                }
                var sl = katman.querySelector('.kr-slayt[data-idx="' + idx + '"]');
                if (mobilZamanlayici) { clearTimeout(mobilZamanlayici); mobilZamanlayici = null; }
                requestAnimationFrame(function () { iframeKur(sl, true); });
                return;
            }

            var spGec = e.target.closest('[data-sp-gec]');
            if (spGec) {
                var idx2 = parseInt(spGec.getAttribute('data-sp-gec'), 10) || 0;
                slaytaGit(idx2 + 1);
                return;
            }

            var manuel = e.target.closest('[data-manuel-oynat]');
            if (manuel) {
                var idx3 = manuel.getAttribute('data-manuel-oynat');
                var sl3 = katman.querySelector('.kr-slayt[data-idx="' + idx3 + '"]');
                iframeKur(sl3, true);
            }
        });

        if (mobilModAktif) {
            var dokBasX = 0;
            var dokBasY = 0;
            var dokIzle = false;
            katman.addEventListener('touchstart', function (e) {
                if (!e.touches || e.touches.length !== 1) return;
                if (e.target.closest('button, a')) { dokIzle = false; return; }
                dokIzle = true;
                dokBasX = e.touches[0].clientX;
                dokBasY = e.touches[0].clientY;
            }, { passive: true });
            katman.addEventListener('touchend', function (e) {
                if (!dokIzle || !e.changedTouches || !e.changedTouches.length) return;
                dokIzle = false;
                var dx = e.changedTouches[0].clientX - dokBasX;
                var dy = e.changedTouches[0].clientY - dokBasY;
                if (Math.abs(dy) >= 44 && Math.abs(dy) > Math.abs(dx) * 1.15) {
                    if (dy < 0 && aktifIndeks < toplamSlayt - 1) {
                        slaytaGit(aktifIndeks + 1);
                    } else if (dy > 0 && aktifIndeks > 0) {
                        slaytaGit(aktifIndeks - 1);
                    }
                }
            }, { passive: true });

            boyutDinleyici = function () {
                if (!katman || !mobilModAktif) return;
                var ifr = katman.querySelector('#kr-mobil-video-kutu iframe');
                if (ifr) {
                    var b = mobilVideoBoyut();
                    ifr.width = String(b.w);
                    ifr.height = String(b.h);
                    ifr.style.height = b.h + 'px';
                }
            };
            window.addEventListener('resize', boyutDinleyici);
        }

        tusDinleyici = function (e) {
            if (e.key === 'Escape') { reelsKapat(); }
            else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); slaytaGit(aktifIndeks + 1); }
            else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); slaytaGit(aktifIndeks - 1); }
        };
        document.addEventListener('keydown', tusDinleyici);

        if (mobilModAktif) {
            mobilSlaytCiz(0);
            return;
        }

        var akis = katman.querySelector('.kr-akis');
        var slaytlar = katman.querySelectorAll('.kr-slayt');

        if ('IntersectionObserver' in window) {
            gozlemci = new IntersectionObserver(function (entries) {
                for (var j = 0; j < entries.length; j++) {
                    var entry = entries[j];
                    if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
                        var yeniIdx = parseInt(entry.target.getAttribute('data-idx'), 10) || 0;
                        aktifIndeks = yeniIdx;
                        ustBarGuncelle(yeniIdx);
                        pencereyiGuncelle(yeniIdx);
                    }
                }
            }, { root: akis, threshold: [0.55] });

            for (var m = 0; m < slaytlar.length; m++) {
                gozlemci.observe(slaytlar[m]);
            }
        }
        ustBarGuncelle(0);
        pencereyiGuncelle(0);
    }

    function basla() {
        anaSayfaKartiCiz();
    }

    kok.GunlukKesit = {
        basla: basla,
        ac: reelsAc,
        kapat: reelsKapat
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})(typeof window !== 'undefined' ? window : globalThis);

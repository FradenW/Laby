// gunluk-kesit.js — GameLaby "Günün Kesidi" + Tam Ekran Instagram Reels Oynatıcı
//
// TEK KALICI YT.PLAYER MİMARİSİ:
//   - Kaydırmada iframe yok edilip yeniden kurulmaz; tek kalıcı YT.Player üzerinde
//     `loadVideoById` çağrılır -> her kaydırmada ANINDA OTOMATİK OYNATMA (sıfır basma!).
//   - Mobilde %100 tam ekran (100vw x 100dvh) dikey Reels kadrajı + tek tıkla 16:9 Sinema geçişi.
//   - Ekranın her yerinden 60 FPS parmak takip eden Instagram Reels sürükleme fiziği.
//   - Klip bitmeden 0.35sn önce başa sarar -> YouTube bitiş ekranı çıkmadan kesintisiz döner.

(function (kok) {
    'use strict';

    var SITE_AD = 'GameLaby';
    var DETAY_SAYFA = 'oyun-detay.html';
    var PRO_ANAHTAR = 'gamelaby_pro';
    var ESER_TEKIL = 'oyun';
    var ESER_ETIKET = 'Oyun';
    var ESER_EKI = 'u';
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

    function mobilMi() {
        return window.innerWidth <= 768;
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
        return 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/maxresdefault.jpg';
    }

    function ytKapakYedek(imgEl, yt) {
        if (!imgEl || !yt) return;
        var adim = parseInt(imgEl.getAttribute('data-kapak-adim') || '0', 10);
        if (adim === 0) {
            imgEl.setAttribute('data-kapak-adim', '1');
            imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/sddefault.jpg';
        } else if (adim === 1) {
            imgEl.setAttribute('data-kapak-adim', '2');
            imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/hqdefault.jpg';
        }
    }

    function ytKapakYukle(imgEl, yt) {
        if (!imgEl || !yt) return;
        imgEl.setAttribute('data-kapak-adim', '0');
        imgEl.onload = function () {
            if (imgEl.naturalWidth && imgEl.naturalWidth <= 120) {
                ytKapakYedek(imgEl, yt);
            }
        };
        imgEl.onerror = function () { ytKapakYedek(imgEl, yt); };
        imgEl.src = ytKapak(yt);
    }

    var ytApiIstendi = false;
    var ytApiBekleyenler = [];

    function ytApiHazirMi() {
        return !!(window.YT && typeof window.YT.Player === 'function');
    }

    function ytApiYukle(cb) {
        if (ytApiHazirMi()) {
            if (cb) cb();
            return;
        }
        if (cb) ytApiBekleyenler.push(cb);
        if (ytApiIstendi) return;
        ytApiIstendi = true;

        var oncekiCb = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () {
            if (typeof oncekiCb === 'function') {
                try { oncekiCb(); } catch (_) {}
            }
            var liste = ytApiBekleyenler.slice();
            ytApiBekleyenler = [];
            for (var i = 0; i < liste.length; i++) {
                try { liste[i](); } catch (_) {}
            }
        };

        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
            var sc = document.createElement('script');
            sc.src = 'https://www.youtube.com/iframe_api';
            sc.async = true;
            document.head.appendChild(sc);
        }

        var deneme = 0;
        var tmr = setInterval(function () {
            deneme++;
            if (ytApiHazirMi()) {
                clearInterval(tmr);
                var liste = ytApiBekleyenler.slice();
                ytApiBekleyenler = [];
                for (var j = 0; j < liste.length; j++) {
                    try { liste[j](); } catch (_) {}
                }
            } else if (deneme > 80) {
                clearInterval(tmr);
            }
        }, 120);
    }

    var IKON_SES_ACIK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    var IKON_SES_KAPALI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    var IKON_KADRAJ = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
    var IKON_BILGI = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    var IKON_PAYLAS = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
    var IKON_OYNAT = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    var IKON_DURAKLAT = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';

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
            ? 'Tam ekran Reels akışında bugünün ' + bugunku.length + ' filigransız ikonik oyun sahnesini kaydırarak izle.'
            : 'Bugünün kısa ikonik oyun sahnesi hazır. Pro ile kaydırarak günde ' + PRO_GUNLUK_ADET + ' kesit izle.';

        kutu.innerHTML =
            '<div class="gk-kart">' +
                '<div class="gk-onizleme' + (ilk.s ? ' gk-onizleme-spoiler' : '') + '" data-gk-ac="1" role="button" tabindex="0" aria-label="Günün kesidini aç">' +
                    '<img src="' + ytKapak(ilk.yt) + '" alt="" loading="lazy" onerror="if(this.src.indexOf(\'maxresdefault\')>-1){this.src=this.src.replace(\'maxresdefault\',\'sddefault\');}else if(this.src.indexOf(\'sddefault\')>-1){this.src=this.src.replace(\'sddefault\',\'hqdefault\');}">' +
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
    var oynatici = null;
    var oynaticiHazir = false;
    var bekleyenKesit = null;
    var acikSpoilerlar = {};
    var aktifIndeks = 0;
    var toplamSlayt = 0;
    var kesitSayisi = 0;
    var seciliListe = [];
    var tusDinleyici = null;
    var boyutDinleyici = null;
    var tekerKilit = 0;
    var kayitliScrollY = 0;
    var zamanlayici = null;
    var bekciZamanlayici = null;
    var ikonZamanlayici = null;
    var doldurMod = true;
    var kullaniciSessiz = false;
    var otomatikSessiz = false;
    var duraklatildi = false;
    var gecisKilidi = false;
    var hedefBaslaAtlandi = false;

    function tostGoster(mesaj) {
        if (!katman) return;
        var sahne = katman.querySelector('.kr-sahne');
        if (!sahne) return;
        var eski = sahne.querySelector('.kr-tost');
        if (eski) eski.remove();
        var t = document.createElement('div');
        t.className = 'kr-tost';
        t.textContent = mesaj;
        sahne.appendChild(t);
        setTimeout(function () { if (t.parentNode) t.remove(); }, 1800);
    }

    function durumIkonGoster(svgHtml) {
        if (!katman) return;
        var el = katman.querySelector('#kr-durum-ikon');
        if (!el) return;
        if (ikonZamanlayici) clearTimeout(ikonZamanlayici);
        el.innerHTML = svgHtml;
        el.classList.add('kr-goster');
        ikonZamanlayici = setTimeout(function () {
            el.classList.remove('kr-goster');
        }, 520);
    }

    function sesDugmesiGuncelle() {
        if (!katman) return;
        var sessiz = kullaniciSessiz || otomatikSessiz;
        var btn = katman.querySelector('[data-kr-ses]');
        var etiket = katman.querySelector('[data-kr-ses-etiket]');
        var uyari = katman.querySelector('#kr-ses-uyari');
        if (btn) btn.innerHTML = sessiz ? IKON_SES_KAPALI : IKON_SES_ACIK;
        if (etiket) etiket.textContent = sessiz ? 'Sessiz' : 'Ses';
        if (uyari) uyari.classList.toggle('kr-gorunur', otomatikSessiz && !kullaniciSessiz);
    }

    function kadrajDugmesiGuncelle() {
        if (!katman) return;
        var btn = katman.querySelector('[data-kr-kadraj]');
        var etiket = katman.querySelector('[data-kr-kadraj-etiket]');
        if (btn) btn.classList.toggle('kr-aktif-buton', doldurMod);
        if (etiket) etiket.textContent = doldurMod ? 'Reels' : 'Geniş';
    }

    function oynaticiBoyutla() {
        if (!katman) return;
        var sahne = katman.querySelector('.kr-sahne');
        var kap = katman.querySelector('#kr-oynatici-katman');
        if (!sahne || !kap) return;
        var sw = Math.max(300, Math.round(sahne.clientWidth || window.innerWidth));
        var sh = Math.max(240, Math.round(sahne.clientHeight || window.innerHeight));
        var ifr = kap.querySelector('iframe');

        kap.classList.toggle('kr-sigdir', !doldurMod);
        if (!ifr) return;

        var w, h, ml = 0, mt = 0;
        if (doldurMod) {
            h = sh;
            w = Math.ceil(h * 16 / 9);
            if (w < sw) {
                w = sw;
                h = Math.ceil(sw * 9 / 16);
            }
            ml = -Math.round((w - sw) / 2);
            mt = -Math.round((h - sh) / 2);
        } else {
            w = sw;
            h = Math.round(sw * 9 / 16);
            if (h > sh) {
                h = sh;
                w = Math.round(sh * 16 / 9);
            }
        }

        ifr.width = String(w);
        ifr.height = String(h);
        ifr.style.width = w + 'px';
        ifr.style.height = h + 'px';
        ifr.style.marginLeft = ml + 'px';
        ifr.style.marginTop = mt + 'px';
    }

    function zamanCubuguBaslat() {
        if (zamanlayici) clearInterval(zamanlayici);
        zamanlayici = setInterval(function () {
            if (!katman || !oynatici || !oynaticiHazir) return;
            var k = seciliListe[aktifIndeks];
            if (!k) return;
            var durum = -1;
            try { durum = oynatici.getPlayerState(); } catch (_) { return; }
            if (durum !== 1) return;

            var simdi = 0;
            try { simdi = oynatici.getCurrentTime() || 0; } catch (_) { return; }
            var bas = k.basla || 0;
            var bit = k.bitis || 0;

            if (bit > bas && simdi >= bit - 0.35) {
                try {
                    oynatici.seekTo(bas, true);
                    oynatici.playVideo();
                } catch (_) {}
                simdi = bas;
            }

            var dolgu = katman.querySelector('#kr-zaman-dolgu');
            if (dolgu) {
                var toplam = bit > bas ? (bit - bas) : (oynatici.getDuration ? (oynatici.getDuration() || 60) : 60);
                var oran = Math.max(0, Math.min(100, ((simdi - bas) / Math.max(1, toplam)) * 100));
                dolgu.style.width = oran.toFixed(1) + '%';
            }
        }, 200);
    }

    function otomatikOynatBekcisiKur() {
        if (bekciZamanlayici) clearTimeout(bekciZamanlayici);
        bekciZamanlayici = setTimeout(function () {
            if (!katman || !oynatici || !oynaticiHazir || duraklatildi) return;
            if (aktifIndeks >= kesitSayisi) return;
            var k = seciliListe[aktifIndeks];
            if (k && k.s && !acikSpoilerlar[String(aktifIndeks)]) return;

            var durum = -1;
            try { durum = oynatici.getPlayerState(); } catch (_) {}
            if (durum === 1) {
                onizlemeGizle();
                return;
            }
            if (durum !== 3) {
                try {
                    otomatikSessiz = true;
                    oynatici.mute();
                    oynatici.playVideo();
                    sesDugmesiGuncelle();
                } catch (_) {}
            }
            setTimeout(function () {
                if (!katman || !oynatici || !oynaticiHazir) return;
                try {
                    if (oynatici.getPlayerState() === 1 || (oynatici.getCurrentTime && oynatici.getCurrentTime() > 0)) {
                        onizlemeGizle();
                    }
                } catch (_) {}
            }, 900);
        }, 650);
    }

    function sesiAc() {
        if (!oynatici || !oynaticiHazir) return;
        kullaniciSessiz = false;
        otomatikSessiz = false;
        try {
            oynatici.unMute();
            oynatici.setVolume(100);
            if (oynatici.getPlayerState() !== 1) oynatici.playVideo();
        } catch (_) {}
        sesDugmesiGuncelle();
        durumIkonGoster(IKON_SES_ACIK);
    }

    function sesDegistir() {
        if (!oynatici || !oynaticiHazir) return;
        if (kullaniciSessiz || otomatikSessiz) {
            sesiAc();
        } else {
            kullaniciSessiz = true;
            otomatikSessiz = false;
            try { oynatici.mute(); } catch (_) {}
            sesDugmesiGuncelle();
            durumIkonGoster(IKON_SES_KAPALI);
        }
    }

    function oynatDuraklat() {
        if (!oynatici || !oynaticiHazir) return;
        if (otomatikSessiz && !kullaniciSessiz) {
            sesiAc();
            return;
        }
        var durum = -1;
        try { durum = oynatici.getPlayerState(); } catch (_) {}
        if (durum === 1 || durum === 3) {
            duraklatildi = true;
            try { oynatici.pauseVideo(); } catch (_) {}
            durumIkonGoster(IKON_DURAKLAT);
        } else {
            duraklatildi = false;
            try { oynatici.playVideo(); } catch (_) {}
            durumIkonGoster(IKON_OYNAT);
        }
    }

    function onizlemeGoster(ytId) {
        if (!katman) return;
        var onz = katman.querySelector('#kr-onizleme-katman');
        var img = katman.querySelector('#kr-onizleme-img');
        if (img && ytId) ytKapakYukle(img, ytId);
        if (onz) onz.classList.remove('kr-gizli');
    }

    function onizlemeGizle() {
        if (!katman) return;
        var onz = katman.querySelector('#kr-onizleme-katman');
        if (onz) onz.classList.add('kr-gizli');
    }

    function oynaticiKurVeyaYukle(k) {
        if (!k || !katman) return;
        duraklatildi = false;
        hedefBaslaAtlandi = false;
        onizlemeGoster(k.yt);

        if (oynatici && oynaticiHazir) {
            try {
                if (kullaniciSessiz || otomatikSessiz) {
                    oynatici.mute();
                } else {
                    oynatici.unMute();
                }
                oynatici.loadVideoById(k.yt);
                try { oynatici.setPlaybackQuality('hd1080'); } catch (_) {}
                try { if (oynatici.setPlaybackQualityRange) oynatici.setPlaybackQualityRange('hd1080', 'highres'); } catch (_) {}
                oynatici.playVideo();
                oynaticiBoyutla();
                otomatikOynatBekcisiKur();
            } catch (_) {}
            return;
        }

        bekleyenKesit = k;
        if (oynatici) return;

        ytApiYukle(function () {
            if (!katman || oynatici) return;
            var ilk = bekleyenKesit || k;
            var kap = katman.querySelector('#kr-oynatici-katman');
            if (!kap) return;
            kap.innerHTML = '<div id="kr-yt-hedef"></div>';

            var sahne = katman.querySelector('.kr-sahne');
            var sw = Math.max(300, Math.round((sahne && sahne.clientWidth) || window.innerWidth));
            var sh = Math.max(240, Math.round((sahne && sahne.clientHeight) || window.innerHeight));
            var initW = doldurMod ? Math.ceil(sh * 16 / 9) : sw;
            var initH = doldurMod ? sh : Math.round(sw * 9 / 16);

            var baslangicSessiz = mobilMi() || kullaniciSessiz;
            if (baslangicSessiz && !kullaniciSessiz) {
                otomatikSessiz = true;
                sesDugmesiGuncelle();
            }

            var pVars = {
                autoplay: 1,
                mute: baslangicSessiz ? 1 : 0,
                controls: 0,
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                iv_load_policy: 3,
                fs: 0,
                disablekb: 1,
                cc_load_policy: 1,
                cc_lang_pref: 'tr',
                hl: 'tr',
                vq: 'hd1080'
            };
            try {
                if (window.location.origin && window.location.origin !== 'null') {
                    pVars.origin = window.location.origin;
                }
            } catch (_) {}

            oynatici = new window.YT.Player('kr-yt-hedef', {
                videoId: ilk.yt,
                width: String(initW),
                height: String(initH),
                playerVars: pVars,
                events: {
                    onReady: function () {
                        if (!katman) return;
                        oynaticiHazir = true;
                        oynaticiBoyutla();
                        var hedef = bekleyenKesit || seciliListe[aktifIndeks];
                        bekleyenKesit = null;
                        if (hedef && aktifIndeks < kesitSayisi && !(hedef.s && !acikSpoilerlar[String(aktifIndeks)])) {
                            try {
                                if (hedef.yt !== ilk.yt) {
                                    hedefBaslaAtlandi = false;
                                    oynatici.loadVideoById(hedef.yt);
                                }
                                try { oynatici.setPlaybackQuality('hd1080'); } catch (_) {}
                                try { if (oynatici.setPlaybackQualityRange) oynatici.setPlaybackQualityRange('hd1080', 'highres'); } catch (_) {}
                                if (kullaniciSessiz || otomatikSessiz) oynatici.mute();
                                oynatici.playVideo();
                            } catch (_) {}
                            otomatikOynatBekcisiKur();
                        } else {
                            try { oynatici.pauseVideo(); } catch (_) {}
                        }
                        zamanCubuguBaslat();
                    },
                    onStateChange: function (ev) {
                        if (!katman || !ev) return;
                        if (ev.data === 3) {
                            try { oynatici.setPlaybackQuality('hd1080'); } catch (_) {}
                            try { if (oynatici.setPlaybackQualityRange) oynatici.setPlaybackQualityRange('hd1080', 'highres'); } catch (_) {}
                        } else if (ev.data === 1) {
                            if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
                            try { oynatici.setPlaybackQuality('hd1080'); } catch (_) {}
                            try { if (oynatici.setPlaybackQualityRange) oynatici.setPlaybackQualityRange('hd1080', 'highres'); } catch (_) {}
                            var curK = seciliListe[aktifIndeks];
                            if (!hedefBaslaAtlandi && curK && curK.basla > 0) {
                                hedefBaslaAtlandi = true;
                                var tSimdi = 0;
                                try { tSimdi = oynatici.getCurrentTime() || 0; } catch (_) {}
                                if (tSimdi < curK.basla - 2) {
                                    try { oynatici.seekTo(curK.basla, true); } catch (_) {}
                                    setTimeout(function () {
                                        if (katman && oynatici && oynaticiHazir) {
                                            try { if (oynatici.getPlayerState() === 1) onizlemeGizle(); } catch (_) {}
                                        }
                                    }, 1500);
                                    return;
                                }
                            }
                            setTimeout(onizlemeGizle, 60);
                        } else if (ev.data === 0) {
                            var curK = seciliListe[aktifIndeks];
                            if (curK && !duraklatildi) {
                                try {
                                    oynatici.seekTo(curK.basla || 0, true);
                                    oynatici.playVideo();
                                } catch (_) {}
                            }
                        }
                    },
                    onError: function () {
                        if (aktifIndeks < kesitSayisi - 1) {
                            slaytaGit(aktifIndeks + 1);
                        }
                    }
                }
            });
        });
    }

    function ustBarGuncelle(idx) {
        if (!katman) return;
        var sayac = katman.querySelector('.kr-sayac');
        if (sayac) {
            sayac.textContent = idx >= kesitSayisi
                ? (proMu() ? 'Tamamlandı' : 'Pro Reels')
                : ((idx + 1) + ' / ' + kesitSayisi);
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
        var yanRay = katman.querySelector('.kr-yan-ray');
        var aktifKayit = seciliListe[idx];
        if (yanRay) yanRay.style.display = aktifKayit ? '' : 'none';
        if (detayBtn && aktifKayit) {
            detayBtn.href = DETAY_SAYFA + '?id=' + encodeURIComponent(aktifKayit.id);
        }
        if (paylasBtn) paylasBtn.style.display = aktifKayit ? '' : 'none';
    }

    function altHudGuncelle(idx) {
        if (!katman) return;
        var altHud = katman.querySelector('#kr-alt-hud');
        var spoilerPerde = katman.querySelector('#kr-spoiler-perde');
        var sonPerde = katman.querySelector('#kr-son-perde');
        var dolgu = katman.querySelector('#kr-zaman-dolgu');
        if (dolgu) dolgu.style.width = '0%';

        if (idx >= kesitSayisi) {
            if (altHud) altHud.style.display = 'none';
            if (spoilerPerde) spoilerPerde.classList.remove('kr-gorunur');
            if (sonPerde) {
                var isPro = proMu();
                sonPerde.innerHTML = isPro
                    ? '<div class="kr-son-kart">' +
                          '<div class="kr-son-ikon" aria-hidden="true">✓</div>' +
                          '<h3 class="kr-son-baslik">Bugünlük Kesitler Bitti!</h3>' +
                          '<p class="kr-son-yazi">Bugünün ' + kesitSayisi + ' ikonik oyun sahnesini tamamladın. Gece yarısından sonra yepyeni kesitler seni bekliyor.</p>' +
                          '<div class="kr-son-butonlar">' +
                              '<button type="button" class="kr-son-cta" data-kr-basa="1">Başa Dön ↑</button>' +
                              '<button type="button" class="kr-son-ikincil" data-kr-kapat="1">Kapat</button>' +
                          '</div>' +
                      '</div>'
                    : '<div class="kr-son-kart kr-son-pro">' +
                          '<div class="kr-son-ikon" aria-hidden="true">👑</div>' +
                          '<h3 class="kr-son-baslik">Bugünlük Kesit Hakkın Doldu</h3>' +
                          '<p class="kr-son-yazi">Ücretsiz sürümde günde 1 ikonik sahne açılır. ' +
                              SITE_AD + ' Pro ile kaydırarak her gün ' + PRO_GUNLUK_ADET + ' farklı ikonik kesit izleyebilirsin.</p>' +
                          '<div class="kr-son-butonlar">' +
                              '<a class="kr-son-cta" href="pro.html">Pro\'yu Keşfet</a>' +
                              '<button type="button" class="kr-son-ikincil" data-kr-basa="1">Keside Dön ↑</button>' +
                          '</div>' +
                      '</div>';
                sonPerde.classList.add('kr-gorunur');
            }
            return;
        }

        if (sonPerde) sonPerde.classList.remove('kr-gorunur');
        if (altHud) altHud.style.display = '';

        var k = seciliListe[idx];
        var eser = eserBul(k.id);
        var eserAdi = eser ? eser.ad : k.id;
        var yil = eser && eser.yil ? ' · ' + eser.yil : '';
        var afis = eser && eser.afis
            ? '<a href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '"><img class="kr-afis" src="' + kacis(eser.afis) + '" alt="" onerror="this.style.display=\'none\'"></a>'
            : '';
        var gizliSpoiler = !!(k.s && !acikSpoilerlar[String(idx)]);
        var sureSn = (k.bitis && k.basla != null && k.bitis > k.basla) ? (k.bitis - k.basla) : 0;
        var sureRozet = sureSn ? '<span class="kr-altyazi-hap">' + sureSn + ' sn</span>' : '';
        var gorunenSahne = gizliSpoiler ? 'Spoiler Korumalı Sahne' : k.sahne;
        var gorunenAciklama = gizliSpoiler
            ? 'Sahne başlığı ve detayları, spoiler uyarısını onayladıktan sonra açılır.'
            : k.aciklama;

        if (altHud) {
            altHud.innerHTML =
                '<div class="kr-bilgi-sol">' +
                    afis +
                    '<div class="kr-bilgi-metin">' +
                        '<div class="kr-ust-satir">' +
                            '<a class="kr-eser-link" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '">' +
                                kacis(eserAdi) + kacis(yil) +
                            '</a>' +
                            sureRozet +
                            (k.s ? '<span class="kr-altyazi-hap" style="color:#f2c45a;border-color:rgba(210,153,34,0.5);background:rgba(210,153,34,0.16)">Spoiler</span>' : '') +
                        '</div>' +
                        '<h3 class="kr-sahne-ad">' + kacis(gorunenSahne) + '</h3>' +
                        '<p class="kr-sahne-aciklama">' + kacis(gorunenAciklama) + '</p>' +
                        (idx === 0 && kesitSayisi > 1 ? '<div class="kr-kaydir-ipucu">↑ Sonraki kesit için yukarı kaydır · Duraklatmak için dokun</div>' : '') +
                    '</div>' +
                '</div>';
        }

        if (spoilerPerde) {
            if (gizliSpoiler) {
                var spNot = k.sn ? ' · ' + kacis(k.sn) : '';
                spoilerPerde.innerHTML =
                    '<span class="kr-spoiler-etiket">⚠ SPOILER UYARISI</span>' +
                    '<p class="kr-spoiler-baslik">' + kacis(eserAdi) + spNot + '</p>' +
                    '<p class="kr-spoiler-aciklama">Bu ' + ESER_TEKIL + ESER_EKI + ' henüz ' + IZLE_FIIL + ' bu sahne önemli bir sürprizi bozabilir.</p>' +
                    '<div class="kr-spoiler-butonlar">' +
                        '<button type="button" class="kr-sp-ac" data-sp-ac="' + idx + '">Yine de İzle</button>' +
                        '<button type="button" class="kr-sp-gec" data-sp-gec="' + idx + '">Sonrakine Geç ↓</button>' +
                    '</div>';
                spoilerPerde.classList.add('kr-gorunur');
            } else {
                spoilerPerde.classList.remove('kr-gorunur');
            }
        }
    }

    function slaytaGit(hedefIdx) {
        if (!katman) return;
        var clamped = Math.max(0, Math.min(toplamSlayt - 1, hedefIdx));
        aktifIndeks = clamped;
        ustBarGuncelle(clamped);
        altHudGuncelle(clamped);
        sesDugmesiGuncelle();

        if (seciliListe[clamped + 1]) {
            var pre = new Image();
            pre.src = ytKapak(seciliListe[clamped + 1].yt);
        }

        if (clamped >= kesitSayisi) {
            if (oynatici && oynaticiHazir) { try { oynatici.pauseVideo(); } catch (_) {} }
            onizlemeGizle();
            return;
        }

        var k = seciliListe[clamped];
        var gizliSpoiler = !!(k.s && !acikSpoilerlar[String(clamped)]);
        if (gizliSpoiler) {
            if (oynatici && oynaticiHazir) { try { oynatici.pauseVideo(); } catch (_) {} }
            onizlemeGizle();
            return;
        }

        oynaticiKurVeyaYukle(k);
    }

    function surukleKartHtml(idx, konum) {
        if (idx < 0 || idx >= toplamSlayt) {
            return '<div class="kr-surukle-kart" data-konum="' + konum + '"></div>';
        }
        if (idx >= kesitSayisi) {
            return '<div class="kr-surukle-kart" data-konum="' + konum + '" style="display:grid;place-items:center;background:#050d0b;">' +
                '<div style="text-align:center;padding:24px;">' +
                    '<div style="font-size:2rem;margin-bottom:8px;">' + (proMu() ? '✓' : '👑') + '</div>' +
                    '<div style="font-size:1.1rem;font-weight:800;color:#fff;">' + (proMu() ? 'Bugünlük Kesitler Bitti!' : 'Pro Reels Akışını Keşfet') + '</div>' +
                '</div></div>';
        }
        var k = seciliListe[idx];
        var eser = eserBul(k.id);
        var eserAdi = eser ? eser.ad : k.id;
        var gizliSp = !!(k.s && !acikSpoilerlar[String(idx)]);
        return '<div class="kr-surukle-kart' + (gizliSp ? ' kr-surukle-spoiler' : '') + '" data-konum="' + konum + '">' +
            '<img src="' + ytKapak(k.yt) + '" alt="" onerror="if(this.src.indexOf(\'maxresdefault\')>-1){this.src=this.src.replace(\'maxresdefault\',\'sddefault\');}else if(this.src.indexOf(\'sddefault\')>-1){this.src=this.src.replace(\'sddefault\',\'hqdefault\');}">' +
            '<div class="kr-surukle-bilgi">' +
                '<div class="kr-surukle-eser">' + kacis(eserAdi) + '</div>' +
                '<div class="kr-surukle-baslik">' + kacis(gizliSp ? '⚠ Spoiler Korumalı Sahne' : k.sahne) + '</div>' +
            '</div>' +
        '</div>';
    }

    function animasyonluGecis(hedefIdx) {
        if (!katman || gecisKilidi) return;
        var clamped = Math.max(0, Math.min(toplamSlayt - 1, hedefIdx));
        if (clamped === aktifIndeks) return;
        var yon = clamped > aktifIndeks ? -1 : 1;
        var kat = katman.querySelector('#kr-surukle-katman');
        var serit = katman.querySelector('#kr-surukle-serit');
        if (!kat || !serit) { slaytaGit(clamped); return; }

        gecisKilidi = true;
        serit.innerHTML =
            surukleKartHtml(yon === 1 ? clamped : aktifIndeks - 1, 'onceki') +
            surukleKartHtml(aktifIndeks, 'aktif') +
            surukleKartHtml(yon === -1 ? clamped : aktifIndeks + 1, 'sonraki');
        serit.style.transition = 'none';
        serit.style.transform = 'translate3d(0, 0px, 0)';
        kat.classList.add('kr-aktif');

        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                serit.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
                serit.style.transform = 'translate3d(0, ' + (yon * 100) + '%, 0)';
                setTimeout(function () {
                    slaytaGit(clamped);
                    kat.classList.remove('kr-aktif');
                    serit.style.transition = 'none';
                    serit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 240);
            });
        });
    }

    function reelsKapat() {
        var acikti = !!katman;
        if (zamanlayici) { clearInterval(zamanlayici); zamanlayici = null; }
        if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
        if (ikonZamanlayici) { clearTimeout(ikonZamanlayici); ikonZamanlayici = null; }
        if (tusDinleyici) { document.removeEventListener('keydown', tusDinleyici); tusDinleyici = null; }
        if (boyutDinleyici) { window.removeEventListener('resize', boyutDinleyici); boyutDinleyici = null; }
        if (oynatici) {
            try { oynatici.destroy(); } catch (_) {}
            oynatici = null;
        }
        oynaticiHazir = false;
        bekleyenKesit = null;
        gecisKilidi = false;
        if (katman) {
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

    function reelsAc() {
        if (typeof GUNUN_KESITLERI === 'undefined' || !GUNUN_KESITLERI.length) return;
        reelsKapat();

        var isPro = proMu();
        seciliListe = gunlukKesitleriSec(GUNUN_KESITLERI, isPro ? PRO_GUNLUK_ADET : 1);
        kesitSayisi = seciliListe.length;
        toplamSlayt = kesitSayisi + 1;
        aktifIndeks = 0;
        doldurMod = mobilMi();
        otomatikSessiz = false;
        duraklatildi = false;

        var ilerlemeHtml = '';
        for (var i = 0; i < seciliListe.length; i++) {
            ilerlemeHtml += '<span class="kr-ilerleme-cubuk' + (i === 0 ? ' aktif' : '') + '"></span>';
        }

        katman = document.createElement('div');
        katman.className = 'kr-katman';
        katman.id = 'kesit-reels-katman';
        katman.setAttribute('role', 'dialog');
        katman.setAttribute('aria-modal', 'true');
        katman.setAttribute('aria-label', SITE_AD + ' Reels');
        katman.innerHTML =
            '<div class="kr-sahne">' +
                '<div class="kr-oynatici-katman" id="kr-oynatici-katman"></div>' +
                '<div class="kr-onizleme-katman" id="kr-onizleme-katman">' +
                    '<img id="kr-onizleme-img" src="' + ytKapak(seciliListe[0].yt) + '" alt="">' +
                    '<span class="kr-yukleniyor" aria-hidden="true"></span>' +
                '</div>' +
                '<div class="kr-surukle-katman" id="kr-surukle-katman"><div class="kr-surukle-serit" id="kr-surukle-serit"></div></div>' +
                '<div class="kr-dokunma-katmani" id="kr-dokunma-katmani"></div>' +
                '<div class="kr-durum-ikon" id="kr-durum-ikon" aria-hidden="true"></div>' +
                '<div class="kr-spoiler-perde" id="kr-spoiler-perde"></div>' +
                '<div class="kr-son-perde" id="kr-son-perde"></div>' +
                '<div class="kr-ust-hud">' +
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
                '<button type="button" class="kr-ses-uyari" id="kr-ses-uyari" data-kr-ses-ac="1">🔇 Sesi Açmak İçin Dokun</button>' +
                '<div class="kr-yan-ray" aria-label="Kesit işlemleri">' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-ses="1" aria-label="Ses">' + IKON_SES_ACIK + '</button>' +
                        '<span class="kr-ray-etiket" data-kr-ses-etiket="1">Ses</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-kadraj="1" aria-label="Kadraj">' + IKON_KADRAJ + '</button>' +
                        '<span class="kr-ray-etiket" data-kr-kadraj-etiket="1">' + (doldurMod ? 'Reels' : 'Geniş') + '</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<a class="kr-ray-btn" data-kr-detay="1" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(seciliListe[0].id) + '" aria-label="' + ESER_ETIKET + ' detayı">' + IKON_BILGI + '</a>' +
                        '<span class="kr-ray-etiket">' + ESER_ETIKET + '</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-paylas="1" aria-label="Paylaş">' + IKON_PAYLAS + '</button>' +
                        '<span class="kr-ray-etiket">Paylaş</span>' +
                    '</div>' +
                '</div>' +
                '<div class="kr-alt-hud" id="kr-alt-hud"></div>' +
                '<div class="kr-zaman-cubuk" aria-hidden="true"><div class="kr-zaman-dolgu" id="kr-zaman-dolgu"></div></div>' +
            '</div>' +
            '<div class="kr-masaustu-oklar">' +
                '<button type="button" class="kr-ray-btn" data-kr-nav="up" aria-label="Önceki kesit" disabled>↑</button>' +
                '<button type="button" class="kr-ray-btn" data-kr-nav="down" aria-label="Sonraki kesit">↓</button>' +
            '</div>';

        kayitliScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        document.documentElement.classList.add('kr-acik');
        document.body.classList.add('kr-acik');
        document.body.appendChild(katman);
        window.scrollTo(0, 0);

        kadrajDugmesiGuncelle();
        sesDugmesiGuncelle();

        katman.addEventListener('click', function (e) {
            if (e.target.closest('[data-kr-kapat]')) { reelsKapat(); return; }
            if (e.target.closest('[data-kr-basa]')) { animasyonluGecis(0); return; }
            if (e.target.closest('[data-kr-paylas]')) { aktifKesitPaylas(); return; }
            if (e.target.closest('[data-kr-ses-ac]')) { sesiAc(); return; }
            if (e.target.closest('[data-kr-ses]')) { sesDegistir(); return; }
            if (e.target.closest('[data-kr-kadraj]')) {
                doldurMod = !doldurMod;
                kadrajDugmesiGuncelle();
                oynaticiBoyutla();
                tostGoster(doldurMod ? 'Tam Ekran Reels Kadrajı' : 'Geniş Sinema Kadrajı (16:9)');
                return;
            }
            var navBtn = e.target.closest('[data-kr-nav]');
            if (navBtn) {
                var yon = navBtn.getAttribute('data-kr-nav');
                animasyonluGecis(yon === 'up' ? aktifIndeks - 1 : aktifIndeks + 1);
                return;
            }
            var spAc = e.target.closest('[data-sp-ac]');
            if (spAc) {
                var idx = spAc.getAttribute('data-sp-ac');
                acikSpoilerlar[idx] = true;
                slaytaGit(parseInt(idx, 10) || 0);
                return;
            }
            var spGec = e.target.closest('[data-sp-gec]');
            if (spGec) {
                var idx2 = parseInt(spGec.getAttribute('data-sp-gec'), 10) || 0;
                animasyonluGecis(idx2 + 1);
                return;
            }
        });

        var sahneEl = katman.querySelector('.kr-sahne');
        var dokunmaKatmani = katman.querySelector('#kr-dokunma-katmani');
        var surukleKatman = katman.querySelector('#kr-surukle-katman');
        var surukleSerit = katman.querySelector('#kr-surukle-serit');
        var basY = 0, basX = 0, basZaman = 0, sonDy = 0, surukleniyor = false, dokunuldu = false;

        function surukleBasla(x, y) {
            if (gecisKilidi) return;
            dokunuldu = true;
            surukleniyor = false;
            basX = x;
            basY = y;
            sonDy = 0;
            basZaman = Date.now();
        }

        function surukleHareket(x, y) {
            if (!dokunuldu || gecisKilidi) return;
            var dx = x - basX;
            var dy = y - basY;
            if (!surukleniyor) {
                if (Math.abs(dy) < 10 || Math.abs(dy) < Math.abs(dx)) return;
                surukleniyor = true;
                surukleSerit.innerHTML =
                    surukleKartHtml(aktifIndeks - 1, 'onceki') +
                    surukleKartHtml(aktifIndeks, 'aktif') +
                    surukleKartHtml(aktifIndeks + 1, 'sonraki');
                surukleSerit.style.transition = 'none';
                surukleKatman.classList.add('kr-aktif');
            }
            if ((dy > 0 && aktifIndeks === 0) || (dy < 0 && aktifIndeks >= toplamSlayt - 1)) {
                dy = dy * 0.28;
            }
            sonDy = dy;
            surukleSerit.style.transform = 'translate3d(0, ' + dy.toFixed(1) + 'px, 0)';
        }

        function surukleBitir() {
            if (!dokunuldu) return;
            dokunuldu = false;
            var sure = Math.max(1, Date.now() - basZaman);

            if (!surukleniyor) {
                if (sure < 320 && aktifIndeks < kesitSayisi) {
                    var k = seciliListe[aktifIndeks];
                    if (!(k && k.s && !acikSpoilerlar[String(aktifIndeks)])) {
                        oynatDuraklat();
                    }
                }
                return;
            }

            surukleniyor = false;
            var sh = Math.max(300, sahneEl.clientHeight || window.innerHeight);
            var hiz = sonDy / sure;
            var ileri = (sonDy < -sh * 0.14 || (sonDy < -32 && hiz < -0.32)) && aktifIndeks < toplamSlayt - 1;
            var geri = (sonDy > sh * 0.14 || (sonDy > 32 && hiz > 0.32)) && aktifIndeks > 0;

            gecisKilidi = true;
            surukleSerit.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
            if (ileri) {
                surukleSerit.style.transform = 'translate3d(0, -100%, 0)';
                setTimeout(function () {
                    slaytaGit(aktifIndeks + 1);
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 220);
            } else if (geri) {
                surukleSerit.style.transform = 'translate3d(0, 100%, 0)';
                setTimeout(function () {
                    slaytaGit(aktifIndeks - 1);
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 220);
            } else {
                surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                setTimeout(function () {
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    gecisKilidi = false;
                }, 220);
            }
        }

        var sonDokunma = 0;
        sahneEl.addEventListener('touchstart', function (e) {
            if (!e.touches || e.touches.length !== 1) return;
            if (e.target.closest('button, a')) return;
            sonDokunma = Date.now();
            surukleBasla(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        sahneEl.addEventListener('touchmove', function (e) {
            if (!dokunuldu || !e.touches || !e.touches.length) return;
            surukleHareket(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        sahneEl.addEventListener('touchend', function () { sonDokunma = Date.now(); surukleBitir(); }, { passive: true });
        sahneEl.addEventListener('touchcancel', surukleBitir, { passive: true });

        dokunmaKatmani.addEventListener('click', function () {
            if (Date.now() - sonDokunma < 500) return;
            oynatDuraklat();
        });

        katman.addEventListener('wheel', function (e) {
            e.preventDefault();
            var now = Date.now();
            if (now - tekerKilit < 420 || Math.abs(e.deltaY) < 18) return;
            tekerKilit = now;
            animasyonluGecis(e.deltaY > 0 ? aktifIndeks + 1 : aktifIndeks - 1);
        }, { passive: false });

        tusDinleyici = function (e) {
            if (e.key === 'Escape') { reelsKapat(); }
            else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); animasyonluGecis(aktifIndeks + 1); }
            else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); animasyonluGecis(aktifIndeks - 1); }
            else if (e.key === ' ' || e.key === 'k' || e.key === 'K') { e.preventDefault(); oynatDuraklat(); }
            else if (e.key === 'm' || e.key === 'M') { sesDegistir(); }
        };
        document.addEventListener('keydown', tusDinleyici);

        boyutDinleyici = function () { oynaticiBoyutla(); };
        window.addEventListener('resize', boyutDinleyici);

        slaytaGit(0);
    }

    function basla() {
        anaSayfaKartiCiz();
        ytApiYukle();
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

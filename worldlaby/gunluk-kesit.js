// gunluk-kesit.js — CineLaby "Günün Kesidi" + Akıcı A/B Ön-Hazırlıklı Reels Oynatıcı
//
// ÇİFT SLOT (A/B PING-PONG) MİMARİSİ:
//   - Aktif slot mevcut kesidi oynatırken, yedek slot bir sonraki kesidi arka planda
//     `cueVideoById` ile sessizce ön-hazırlar.
//   - Parmak kaydırması bittiği AN (touchend içinde senkron -> kullanıcı jesti kaybolmaz!)
//     aktif/yedek slot anında yer değiştirir ve `playVideo()` tetiklenir.
//   - Mobilde `iframe` genişliği ASLA ekran genişliğini (100vw) aşmaz -> Android GPU
//     siyah ekran / SurfaceView kopması %0; arka planda canlı sinema ambiyansı akar.

(function (kok) {
    'use strict';

    var SITE_AD = 'WorldLaby';
    var DETAY_SAYFA = 'detay.html';
    var PRO_ANAHTAR = 'cinelaby_pro';
    var ESER_TEKIL = 'konum';
    var ESER_ETIKET = 'Konum';
    var ESER_EKI = 'u';
    var IZLE_FIIL = 'gezmediysen';
    var PRO_GUNLUK_ADET = 10;

    function kacis(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function proMu() {
        if (window.WL && typeof window.WL.proMu === 'function' && window.WL.proMu()) return true;
        try { return localStorage.getItem(PRO_ANAHTAR) === '1'; } catch (e) { return false; }
    }

    function mobilMi() {
        return window.innerWidth <= 768;
    }

    function tohumluRastgele(tohum) {
        var t = (tohum >>> 0) + 0x6D2B79F5;
        return function () {
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function diziKaristir(dizi, tohum) {
        var kopya = dizi.slice();
        var rnd = tohumluRastgele(tohum);
        for (var i = kopya.length - 1; i > 0; i--) {
            var j = Math.floor(rnd() * (i + 1));
            var tmp = kopya[i];
            kopya[i] = kopya[j];
            kopya[j] = tmp;
        }
        return kopya;
    }

    function turSirasiUret(temizHavuz, turNo, max) {
        var n = temizHavuz.length;
        // n >= 2*max ise iki ayrık yarıya böl (TR kesitler iki yarıya eşit dağılır).
        // Her tur [karışık(Yarı0), karışık(Yarı1)] sıralandığından, bir turun sonu (Yarı1)
        // ile sonraki turun başı (Yarı0) tamamen ayrıktır -> ardışık iki gün %0 çakışır!
        if (n >= max * 2) {
            var yari0 = [];
            var yari1 = [];
            for (var i = 0; i < n; i++) {
                if (i % 2 === 0) yari0.push(temizHavuz[i]);
                else yari1.push(temizHavuz[i]);
            }
            var t0 = (((turNo + 1) * 2654435761) ^ (n * 1597334677)) >>> 0;
            var t1 = (((turNo + 1) * 2246822519) ^ (n * 3266489917)) >>> 0;
            return diziKaristir(yari0, t0).concat(diziKaristir(yari1, t1));
        }
        return diziKaristir(temizHavuz, (((turNo + 1) * 2654435761) ^ (n * 1597334677)) >>> 0);
    }

    function gunlukKesitleriSec(havuz, adet, tarihOps) {
        if (!havuz || !havuz.length) return [];
        var temizHavuz = [];
        var gorulen = {};
        for (var i = 0; i < havuz.length; i++) {
            var k = havuz[i];
            if (k && k.yt && !gorulen[k.yt]) {
                gorulen[k.yt] = 1;
                temizHavuz.push(k);
            }
        }
        var n = temizHavuz.length;
        if (!n) return [];
        var max = Math.min(adet || PRO_GUNLUK_ADET, n);

        // Yerel takvim gününe göre kesintisiz gün numarası (her gün tamamen ayrı 10'lu blok)
        var simdi = tarihOps instanceof Date ? tarihOps : new Date();
        var gunNo = Math.floor(Date.UTC(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()) / 86400000);
        var mutlakBas = gunNo * max;
        var turNo = Math.floor(mutlakBas / n);
        var ofset = mutlakBas % n;

        var turA = turSirasiUret(temizHavuz, turNo, max);
        var turB = (ofset + max > n) ? turSirasiUret(temizHavuz, turNo + 1, max) : null;

        var sonuc = [];
        var kullanilan = {};
        for (var a = ofset; a < n && sonuc.length < max; a++) {
            var itemA = turA[a];
            if (!kullanilan[itemA.yt]) {
                kullanilan[itemA.yt] = 1;
                sonuc.push(itemA);
            }
        }
        if (sonuc.length < max && turB) {
            for (var b = 0; b < turB.length && sonuc.length < max; b++) {
                var itemB = turB[b];
                if (!kullanilan[itemB.yt]) {
                    kullanilan[itemB.yt] = 1;
                    sonuc.push(itemB);
                }
            }
        }
        // Bugünün 10 klibi içinde: önce spoilersız (TR öncelikli), sonra spoilerlılar
        sonuc.sort(function (x, y) {
            var sx = x.s ? 1 : 0;
            var sy = y.s ? 1 : 0;
            if (sx !== sy) return sx - sy;
            var tx = x.tr ? 1 : 0;
            var ty = y.tr ? 1 : 0;
            return ty - tx;
        });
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
        return 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/oar2.jpg';
    }

    function ytKapakYedek(imgEl, yt) {
        if (!imgEl || !yt) return;
        var adim = parseInt(imgEl.getAttribute('data-kapak-adim') || '0', 10);
        if (adim === 0) {
            imgEl.setAttribute('data-kapak-adim', '1');
            imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/maxresdefault.jpg';
        } else if (adim === 1) {
            imgEl.setAttribute('data-kapak-adim', '2');
            imgEl.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(yt) + '/sddefault.jpg';
        } else if (adim === 2) {
            imgEl.setAttribute('data-kapak-adim', '3');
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

    var KAPAK_FALLBACK_ATTR = 'onerror="if(this.src.indexOf(\'oar2\')>-1){this.src=this.src.replace(\'oar2\',\'maxresdefault\');}else if(this.src.indexOf(\'maxresdefault\')>-1){this.src=this.src.replace(\'maxresdefault\',\'sddefault\');}else if(this.src.indexOf(\'sddefault\')>-1){this.src=this.src.replace(\'sddefault\',\'hqdefault\');}"';

    // ── YouTube IFrame API ön-yükleyici ──────────────────────────────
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
            if (typeof oncekiCb === 'function') { try { oncekiCb(); } catch (_) {} }
            var liste = ytApiBekleyenler.slice();
            ytApiBekleyenler = [];
            for (var i = 0; i < liste.length; i++) { try { liste[i](); } catch (_) {} }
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
                for (var j = 0; j < liste.length; j++) { try { liste[j](); } catch (_) {} }
            } else if (deneme > 80) {
                clearInterval(tmr);
            }
        }, 120);
    }

    // ── SVG ikonlar ──────────────────────────────────────────────────
    var IKON_SES_ACIK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    var IKON_SES_KAPALI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    var IKON_AMBIYANS = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
    var IKON_BILGI = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    var IKON_PAYLAS = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
    var IKON_OYNAT = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    var IKON_DURAKLAT = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';

    // ── Ana sayfa kartını çiz ────────────────────────────────────────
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
        var eserAdi = (eser && eser.ad) || ilk.ad || ilk.id;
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
            ? 'Reels akışında bugünün ' + bugunku.length + ' gerçek kamera kısa gezi videosunu kaydırarak izle.'
            : 'Bugünün kısa gezi videosu hazır. Pro ile kaydırarak günde ' + PRO_GUNLUK_ADET + ' gezi Reels\'i izle.';

        kutu.innerHTML =
            '<div class="gk-kart">' +
                '<div class="gk-onizleme' + (ilk.s ? ' gk-onizleme-spoiler' : '') + '" data-gk-ac="1" role="button" tabindex="0" aria-label="Günün kesidini aç">' +
                    '<img src="' + ytKapak(ilk.yt) + '" alt="" loading="lazy" ' + KAPAK_FALLBACK_ATTR + '>' +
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
                        (isPro ? 'Reels Akışını Aç' : 'Reels İzle') +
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

    // ── A/B Ön-Hazırlıklı Reels Oynatıcı Durumu ──────────────────────
    var katman = null;
    var slotlar = [
        { pl: null, hazir: false, kuruyor: false, yt: '', bekleyenOynat: false },
        { pl: null, hazir: false, kuruyor: false, yt: '', bekleyenOynat: false }
    ];
    var aktifSlot = 0;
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
    var onHazirlaZamanlayici = null;
    var ikonZamanlayici = null;
    var ambiyansAcik = true;
    var kullaniciSessiz = false;
    var otomatikSessiz = false;
    var duraklatildi = false;
    var bilgiGizleZaman = null;
    function bilgiGoster() {
        if (bilgiGizleZaman) { clearTimeout(bilgiGizleZaman); bilgiGizleZaman = null; }
        if (katman) katman.classList.remove('kr-oynuyor');
    }
    function bilgi3SnSonraGizle() {
        if (bilgiGizleZaman) { clearTimeout(bilgiGizleZaman); bilgiGizleZaman = null; }
        if (!katman) return;
        katman.classList.remove('kr-oynuyor');
        bilgiGizleZaman = setTimeout(function () {
            bilgiGizleZaman = null;
            if (katman && !duraklatildi) katman.classList.add('kr-oynuyor');
        }, 3000);
    }
    var gecisKilidi = false;
    var onIsitmaDestekli = true;
    var sonOnIsitmaZamani = 0;

    function aktifPl() {
        var s = slotlar[aktifSlot];
        return (s && s.hazir && s.pl) ? s.pl : null;
    }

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

    function durumIkonGoster() {
        // Kaldırıldı: kaydırma ve duraklatma sırasında ekranda pause/play ikonu gösterilmez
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

    function ambiyansGuncelle(ytId) {
        if (!katman) return;
        var amb = katman.querySelector('#kr-ambiyans');
        var img = katman.querySelector('#kr-ambiyans-img');
        var btn = katman.querySelector('[data-kr-ambiyans]');
        if (img && ytId) ytKapakYukle(img, ytId);
        if (amb) amb.classList.toggle('kr-kapali', !ambiyansAcik);
        if (btn) btn.classList.toggle('kr-aktif-buton', ambiyansAcik);
    }

    // Android siyah ekran koruması: iframe genişliği ASLA ekran genişliğini (sw) aşmaz!
    function slotBoyutla(slotIdx) {
        if (!katman) return;
        var sahne = katman.querySelector('.kr-sahne');
        var slotEl = katman.querySelector('#kr-slot-' + slotIdx);
        if (!sahne || !slotEl) return;
        var sw = Math.max(300, Math.round(sahne.clientWidth || window.innerWidth));
        var sh = Math.max(240, Math.round(sahne.clientHeight || window.innerHeight));
        var ifr = slotEl.querySelector('iframe');
        if (!ifr) return;

        // 9:16 dikey Reels tam ekran: iframe daima sahneyi %100 kaplar, ASLA 100vw taşmaz!
        ifr.width = String(sw);
        ifr.height = String(sh);
        ifr.style.width = sw + 'px';
        ifr.style.height = sh + 'px';
    }

    function tumSlotlariBoyutla() {
        slotBoyutla(0);
        slotBoyutla(1);
    }

    function slotGorunurlukGuncelle() {
        if (!katman) return;
        for (var i = 0; i < 2; i++) {
            var el = katman.querySelector('#kr-slot-' + i);
            if (!el) continue;
            el.classList.toggle('kr-slot-aktif', i === aktifSlot);
            el.classList.toggle('kr-slot-yedek', i !== aktifSlot);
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

    function zamanCubuguBaslat() {
        if (zamanlayici) clearInterval(zamanlayici);
        zamanlayici = setInterval(function () {
            var pl = aktifPl();
            if (!katman || !pl) return;
            var k = seciliListe[aktifIndeks];
            if (!k) return;
            var durum = -1;
            try { durum = pl.getPlayerState(); } catch (_) { return; }
            if (durum !== 1) return;
            try {
                if (pl.getPlaybackRate && pl.getPlaybackRate() !== 1) pl.setPlaybackRate(1);
            } catch (_) {}
            onizlemeGizle();

            // Yedek slot arka planda sessiz 0.25x ön-ısıtılıyorsa başlangıç penceresinde (0-6 sn) tut
            var yedek = slotlar[1 - aktifSlot];
            if (yedek && yedek.hazir && yedek.pl) {
                try {
                    if (yedek.pl.getPlayerState && yedek.pl.getPlayerState() === 1) {
                        if (yedek.pl.isMuted && !yedek.pl.isMuted()) yedek.pl.mute();
                        if (yedek.pl.getPlaybackRate && yedek.pl.getPlaybackRate() !== 1) yedek.pl.setPlaybackRate(1);
                        var ytSure = yedek.pl.getCurrentTime ? (yedek.pl.getCurrentTime() || 0) : 0;
                        if (ytSure >= 6) yedek.pl.seekTo(0, true);
                    }
                } catch (_) {}
            }

            var simdi = 0;
            try { simdi = pl.getCurrentTime() || 0; } catch (_) { return; }
            var toplam = 58;
            try {
                var gercekSure = pl.getDuration ? (pl.getDuration() || 0) : 0;
                if (gercekSure > 5 && gercekSure < 58) toplam = gercekSure - 0.4;
            } catch (_) {}

            if (simdi >= toplam) {
                try {
                    pl.seekTo(0, true);
                    pl.playVideo();
                } catch (_) {}
                simdi = 0;
            }

            var dolgu = katman.querySelector('#kr-zaman-dolgu');
            if (dolgu) {
                var oran = Math.max(0, Math.min(100, (simdi / Math.max(1, toplam)) * 100));
                dolgu.style.width = oran.toFixed(1) + '%';
            }
        }, 200);
    }

    function otomatikOynatBekcisiKur() {
        if (bekciZamanlayici) clearTimeout(bekciZamanlayici);
        bekciZamanlayici = setTimeout(function () {
            var pl = aktifPl();
            if (!katman || !pl || duraklatildi) return;
            if (aktifIndeks >= kesitSayisi) return;
            var k = seciliListe[aktifIndeks];
            if (k && k.s && !acikSpoilerlar[String(aktifIndeks)]) return;

            var durum = -1;
            try { durum = pl.getPlayerState(); } catch (_) {}
            if (durum === 1) {
                if (katman && !duraklatildi && !bilgiGizleZaman && !katman.classList.contains('kr-oynuyor')) bilgi3SnSonraGizle();
                onizlemeGizle();
                return;
            }
            if (durum === -1 || durum === 5) {
                try {
                    otomatikSessiz = true;
                    if (!pl.isMuted || !pl.isMuted()) pl.mute();
                    pl.playVideo();
                    sesDugmesiGuncelle();
        kaydetDugmeGuncelle();
        var yForm = katman.querySelector('#kr-yorum-form');
        if (yForm) {
            yForm.addEventListener('submit', function (ev) {
                ev.preventDefault();
                var k = seciliListe[aktifIndeks];
                var inp = katman.querySelector('#kr-yorum-girdi');
                var metin = inp && inp.value.trim();
                if (!k || !metin) return;
                if (!window.WL || !window.WL.api || !window.WL.jetonAl || !window.WL.jetonAl()) {
                    tostGoster('Yorum yazmak için giriş yapmalısın');
                    return;
                }
                window.WL.api('/api/filmler/' + encodeURIComponent(k.id) + '/yorum', { method: 'POST', body: { metin: metin } }).then(function () {
                    inp.value = '';
                    reelYorumAc();
                    tostGoster('Yorum gönderildi');
                }).catch(function () {
                    tostGoster('Yorum gönderilemedi');
                });
            });
        }
                } catch (_) {}
            }
        }, 1500);
    }

    function sesiAc() {
        var pl = aktifPl();
        kullaniciSessiz = false;
        otomatikSessiz = false;
        if (pl) {
            try {
                pl.unMute();
                pl.setVolume(100);
                if (pl.getPlayerState() !== 1) pl.playVideo();
            } catch (_) {}
        }
        sesDugmesiGuncelle();
        durumIkonGoster(IKON_SES_ACIK);
    }

    function sesDegistir() {
        var pl = aktifPl();
        if (kullaniciSessiz || otomatikSessiz) {
            sesiAc();
        } else {
            kullaniciSessiz = true;
            otomatikSessiz = false;
            if (pl) { try { pl.mute(); } catch (_) {} }
            sesDugmesiGuncelle();
            durumIkonGoster(IKON_SES_KAPALI);
        }
    }

    
    var KAYIT_KEY = 'wl_kayitli_reels';
    function kayitliReelsOku() {
        try { return JSON.parse(localStorage.getItem(KAYIT_KEY) || '[]') || []; } catch (_) { return []; }
    }
    function kayitliReelsYaz(dizi) {
        try { localStorage.setItem(KAYIT_KEY, JSON.stringify(dizi.slice(0, 100))); } catch (_) {}
    }
    function reelKayitliMi(yt) {
        return kayitliReelsOku().some(function (r) { return r && r.yt === yt; });
    }
    function kaydetDugmeGuncelle() {
        if (!katman) return;
        var btn = katman.querySelector('[data-kr-kaydet]');
        var k = seciliListe[aktifIndeks];
        if (!btn || !k) return;
        var varMi = reelKayitliMi(k.yt);
        btn.classList.toggle('kr-kayitli', varMi);
        btn.textContent = varMi ? '★' : '☆';
        var et = katman.querySelector('[data-kr-kaydet-etiket]');
        if (et) et.textContent = varMi ? 'Kaydedildi' : 'Kaydet';
    }
    function aktifReelKaydet() {
        var k = seciliListe[aktifIndeks];
        if (!k) return;
        var liste = kayitliReelsOku();
        var idx = liste.findIndex(function (r) { return r && r.yt === k.yt; });
        if (idx >= 0) {
            liste.splice(idx, 1);
            tostGoster('Reels kayıtlardan çıkarıldı');
        } else {
            var eser = eserBul(k.id);
            liste.unshift({
                yt: k.yt,
                id: k.id,
                baslik: k.sahne || k.ad || k.id, konum: k.ad || k.id, konumId: k.id, youtubeId: k.yt, ad: (eser && eser.ad) || k.ad || k.id,
                sahne: k.sahne || '',
                aciklama: k.aciklama || '',
                url: DETAY_SAYFA + '?id=' + encodeURIComponent(k.id),
                site: SITE_AD,
                tarih: new Date().toISOString().slice(0, 10)
            });
            tostGoster('Reels hesabına kaydedildi');
        }
        kayitliReelsYaz(liste);
        kaydetDugmeGuncelle();
    }
    function reelYorumAc() {
        if (!katman) return;
        var k = seciliListe[aktifIndeks];
        if (!k) return;
        var cek = katman.querySelector('#kr-yorum-cekmecesi');
        if (!cek) return;
        cek.classList.add('acik');
        var listeEl = cek.querySelector('#kr-yorum-liste');
        listeEl.innerHTML = '<div style="color:#8b949e;font-size:0.8rem;">Yorumlar yükleniyor...</div>';
        var reelFilmId = 'reel:' + k.yt;
        var apiFn = window.WL && window.WL.api;
        if (apiFn) {
            apiFn('/api/filmler/' + encodeURIComponent(k.id) + '/yorumlar').then(function (v) {
                var arr = (v && v.yorumlar) || [];
                listeEl.innerHTML = arr.length ? arr.map(function (y) {
                    return '<div class="kr-yorum-oge"><strong>' + kacis(y.kadi || y.kullanici_adi || 'Üye') + '</strong>' + kacis(y.metin) + '</div>';
                }).join('') : '<div style="color:#8b949e;font-size:0.8rem;">Henüz yorum yok. İlk yorumu sen yaz!</div>';
            }).catch(function () {
                listeEl.innerHTML = '<div style="color:#8b949e;font-size:0.8rem;">Henüz yorum yok.</div>';
            });
        } else {
            listeEl.innerHTML = '<div style="color:#8b949e;font-size:0.8rem;">Yorumlar için giriş yapmalısın.</div>';
        }
    }

    function oynatDuraklat() {
        var pl = aktifPl();
        if (!pl) return;
        if (otomatikSessiz && !kullaniciSessiz) {
            sesiAc();
            return;
        }
        var durum = -1;
        try { durum = pl.getPlayerState(); } catch (_) {}
        if (durum === 1 || durum === 3) {
            duraklatildi = true;
            bilgiGoster();
            if (katman) katman.classList.add('kr-duraklatildi');
            try { pl.pauseVideo(); } catch (_) {}
            durumIkonGoster(IKON_DURAKLAT);
        } else {
            duraklatildi = false;
            if (katman) katman.classList.remove('kr-duraklatildi');
            bilgi3SnSonraGizle();
            try {
                if (pl.setPlaybackRate) pl.setPlaybackRate(1);
                pl.playVideo();
            } catch (_) {}
            durumIkonGoster(IKON_OYNAT);
        }
    }

    // Belirli slotta YT.Player oluştur veya mevcut oynatıcıyı yükle/hazırla
    function slotuKurVeyaHazirla(slotIdx, ytId, hemenOynat) {
        if (!katman || !ytId) return;
        var s = slotlar[slotIdx];
        var sessizOl = kullaniciSessiz || otomatikSessiz;

        if (s.pl && s.hazir) {
            try {
                if (hemenOynat) {
                    if (s.pl.setPlaybackRate) s.pl.setPlaybackRate(1);
                    var suAnSessiz = false;
                    try { suAnSessiz = !!(s.pl.isMuted && s.pl.isMuted()); } catch (_) {}
                    if (sessizOl) { if (!suAnSessiz) s.pl.mute(); }
                    else { if (suAnSessiz) { s.pl.unMute(); s.pl.setVolume(100); } }
                    if (s.yt === ytId) {
                        // ZATEN ÖN-ISITILMIŞ! Oynuyorsa playVideo/seekTo çağırma -> 0ms geçiş + 0 pause ikonu!
                        var st = -1;
                        try { st = s.pl.getPlayerState(); } catch (_) {}
                        if (st === 1) {
                            onizlemeGizle();
                            sonrakiniOnHazirlaPlanla();
                        } else if (st !== 3) {
                            s.pl.playVideo();
                        }
                    } else {
                        s.yt = ytId;
                        s.pl.loadVideoById(ytId);
                    }
                    slotBoyutla(slotIdx);
                    otomatikOynatBekcisiKur();
                } else {
                    // Yedek slot: arka planda sessiz + 0.25x hızda ön-ısıt -> 0ms geçiş + YouTube || ikonu gizliyken kaybolur!
                    if (s.yt !== ytId) {
                        s.yt = ytId;
                        s.pl.mute();
                        if (onIsitmaDestekli) {
                            sonOnIsitmaZamani = Date.now();
                            s.pl.loadVideoById(ytId);
                            if (s.pl.setPlaybackRate) s.pl.setPlaybackRate(1);
                        } else {
                            s.pl.cueVideoById(ytId);
                        }
                    }
                }
            } catch (_) {}
            return;
        }

        s.yt = ytId;
        s.bekleyenOynat = !!hemenOynat;
        if (s.kuruyor) return;
        s.kuruyor = true;

        ytApiYukle(function () {
            if (!katman || s.pl) return;
            var slotEl = katman.querySelector('#kr-slot-' + slotIdx);
            if (!slotEl) return;
            var hedefId = 'kr-yt-slot-' + slotIdx;
            slotEl.innerHTML = '<div id="' + hedefId + '"></div>';

            var sahne = katman.querySelector('.kr-sahne');
            var sw = Math.max(300, Math.round((sahne && sahne.clientWidth) || window.innerWidth));
            var sh = Math.max(240, Math.round((sahne && sahne.clientHeight) || window.innerHeight));
            var initW = sw;
            var initH = sh;

            var ilkSessiz = !s.bekleyenOynat || mobilMi() || kullaniciSessiz || otomatikSessiz;
            if (s.bekleyenOynat && mobilMi() && !kullaniciSessiz) {
                otomatikSessiz = true;
                sesDugmesiGuncelle();
            }

            var pVars = {
                autoplay: (s.bekleyenOynat || onIsitmaDestekli) ? 1 : 0,
                mute: ilkSessiz ? 1 : 0,
                controls: 0,
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                iv_load_policy: 3,
                fs: 0,
                disablekb: 1,
                cc_load_policy: 0,
                cc_lang_pref: 'tr',
                hl: 'tr'
            };
            try {
                if (window.location.origin && window.location.origin !== 'null') {
                    pVars.origin = window.location.origin;
                }
            } catch (_) {}

            s.pl = new window.YT.Player(hedefId, {
                videoId: s.yt,
                width: String(initW),
                height: String(initH),
                playerVars: pVars,
                events: {
                    onReady: function () {
                        if (!katman) return;
                        s.hazir = true;
                        s.kuruyor = false;
                        slotBoyutla(slotIdx);
                        if (slotIdx === aktifSlot && s.bekleyenOynat && aktifIndeks < kesitSayisi) {
                            var aktifK = seciliListe[aktifIndeks];
                            if (aktifK && !(aktifK.s && !acikSpoilerlar[String(aktifIndeks)])) {
                                try {
                                    var yeniYuklendi = false;
                                    if (s.yt !== aktifK.yt) {
                                        s.yt = aktifK.yt;
                                        s.pl.loadVideoById(aktifK.yt);
                                        yeniYuklendi = true;
                                    }
                                    var rSessiz = false;
                                    try { rSessiz = !!(s.pl.isMuted && s.pl.isMuted()); } catch (_) {}
                                    if (kullaniciSessiz || otomatikSessiz) { if (!rSessiz) s.pl.mute(); }
                                    else { if (rSessiz) { s.pl.unMute(); s.pl.setVolume(100); } }
                                    var stR = -1;
                                    try { stR = s.pl.getPlayerState(); } catch (_) {}
                                    if (s.pl.setPlaybackRate) s.pl.setPlaybackRate(1);
                                    if (!yeniYuklendi && (stR === 5 || stR === 2)) s.pl.playVideo();
                                } catch (_) {}
                                otomatikOynatBekcisiKur();
                            }
                        } else if (slotIdx !== aktifSlot) {
                            try {
                                s.pl.mute();
                                if (onIsitmaDestekli) {
                                    sonOnIsitmaZamani = Date.now();
                                    if (s.pl.setPlaybackRate) s.pl.setPlaybackRate(1);
                                    var stY = -1;
                                    try { stY = s.pl.getPlayerState(); } catch (_) {}
                                    if (stY !== 1 && stY !== 3) s.pl.playVideo();
                                } else {
                                    s.pl.cueVideoById(s.yt);
                                }
                            } catch (_) {}
                        }
                        zamanCubuguBaslat();
                    },
                    onStateChange: function (ev) {
                        if (!katman || !ev) return;
                        if (slotIdx !== aktifSlot) {
                            if (ev.data === 1) {
                                try {
                                    s.pl.mute();
                                    if (s.pl.setPlaybackRate) s.pl.setPlaybackRate(1);
                                } catch (_) {}
                            }
                            return;
                        }
                        if (ev.data === 1) {
                            if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
                            try { if (s.pl && s.pl.setPlaybackRate) s.pl.setPlaybackRate(1); } catch (_) {}
                            if (!duraklatildi) { if (katman) katman.classList.remove('kr-duraklatildi'); bilgi3SnSonraGizle(); }
                            try {
                                if (s.pl.getPlaybackRate && s.pl.getPlaybackRate() !== 1) s.pl.setPlaybackRate(1);
                            } catch (_) {}
                            onizlemeGizle();
                            // Mevcut video akmaya başladı -> 150ms sonra bir sonrakini yedek slotta sessiz 0.25x ön-ısıt!
                            sonrakiniOnHazirlaPlanla();
                        } else if (ev.data === 2 && !duraklatildi && (Date.now() - sonOnIsitmaZamani) < 1600) {
                            // Cihaz çift eşzamanlı videoyu desteklemiyorsa (eski Android), ön-ısıtmayı kapat ve aktif videoyu sürdür
                            onIsitmaDestekli = false;
                            var yd = slotlar[1 - aktifSlot];
                            if (yd && yd.pl && yd.hazir) { try { yd.pl.pauseVideo(); } catch (_) {} }
                            try { s.pl.playVideo(); } catch (_) {}
                        } else if (ev.data === 0) {
                            if (!duraklatildi) {
                                try {
                                    s.pl.seekTo(0, true);
                                    s.pl.playVideo();
                                } catch (_) {}
                            }
                        }
                    },
                    onError: function () {
                        if (slotIdx === aktifSlot && aktifIndeks < kesitSayisi - 1) {
                            slaytaGit(aktifIndeks + 1);
                        }
                    }
                }
            });
        });
    }

    function sonrakiniOnHazirlaPlanla() {
        if (onHazirlaZamanlayici) clearTimeout(onHazirlaZamanlayici);
        onHazirlaZamanlayici = setTimeout(function () {
            if (!katman) return;
            var sonrakiIdx = aktifIndeks + 1;
            if (sonrakiIdx >= kesitSayisi) return;
            var sonrakiK = seciliListe[sonrakiIdx];
            if (!sonrakiK) return;
            // Kapağını şimdiden önbelleğe al
            var preImg = new Image();
            preImg.src = ytKapak(sonrakiK.yt);
            // Spoiler değilse yedek slotta cueVideoById ile ön-hazırla!
            if (sonrakiK.s && !acikSpoilerlar[String(sonrakiIdx)]) return;
            var yedek = 1 - aktifSlot;
            slotuKurVeyaHazirla(yedek, sonrakiK.yt, false);
        }, 150);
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
        if (katman) katman.classList.remove('kr-duraklatildi');
        kaydetDugmeGuncelle();
        var ycek = katman && katman.querySelector('#kr-yorum-cekmecesi');
        if (ycek) ycek.classList.remove('acik');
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
                          '<p class="kr-son-yazi">Bugünün ' + kesitSayisi + ' gezi Reels\'ini tamamladın. Gece yarısından sonra yeni rotalar seni bekliyor.</p>' +
                          '<div class="kr-son-butonlar">' +
                              '<button type="button" class="kr-son-cta" data-kr-basa="1">Başa Dön ↑</button>' +
                              '<button type="button" class="kr-son-ikincil" data-kr-kapat="1">Kapat</button>' +
                          '</div>' +
                      '</div>'
                    : '<div class="kr-son-kart kr-son-pro">' +
                          '<div class="kr-son-ikon" aria-hidden="true">👑</div>' +
                          '<h3 class="kr-son-baslik">Bugünlük Kesit Hakkın Doldu</h3>' +
                          '<p class="kr-son-yazi">Ücretsiz sürümde günde 1 gezi Reels\'i açılır. ' +
                              SITE_AD + ' Pro ile kaydırarak her gün ' + PRO_GUNLUK_ADET + ' farklı gezi Reels\'i izleyebilirsin.</p>' +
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
        var eserAdi = (eser && eser.ad) || k.ad || k.id;
        var yil = eser && eser.yil ? ' · ' + eser.yil : '';
        var afis = eser && eser.afis
            ? '<a href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(k.id) + '"><img class="kr-afis" src="' + kacis(eser.afis) + '" alt="" onerror="this.style.display=\'none\'"></a>'
            : '';
        var gizliSpoiler = !!(k.s && !acikSpoilerlar[String(idx)]);
        var trRozet = k.kaynak
            ? '<span class="kr-altyazi-hap">' + kacis(k.kaynak) + '</span>'
            : (k.tr === 2
                ? '<span class="kr-altyazi-hap">TR Dublaj</span>'
                : (k.tr ? '<span class="kr-altyazi-hap">TR Altyazılı</span>' : '<span class="kr-altyazi-hap">Resmi Kanal</span>'));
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
                            trRozet +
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

    // SENKRON slayt değişimi (touchend / click içinde ANINDA çağrılır -> kullanıcı jesti korunur!)
    function slaytaGit(hedefIdx) {
        if (!katman) return;
        if (onHazirlaZamanlayici) { clearTimeout(onHazirlaZamanlayici); onHazirlaZamanlayici = null; }
        var clamped = Math.max(0, Math.min(toplamSlayt - 1, hedefIdx));
        aktifIndeks = clamped;
        duraklatildi = false;
        if (katman) katman.classList.remove('kr-duraklatildi');
        bilgiGoster();
        ustBarGuncelle(clamped);
        altHudGuncelle(clamped);
        sesDugmesiGuncelle();

        var eskiSlot = slotlar[aktifSlot];
        if (clamped >= kesitSayisi) {
            if (eskiSlot.pl && eskiSlot.hazir) { try { eskiSlot.pl.pauseVideo(); } catch (_) {} }
            onizlemeGizle();
            return;
        }

        var k = seciliListe[clamped];
        ambiyansGuncelle(k.yt);

        var gizliSpoiler = !!(k.s && !acikSpoilerlar[String(clamped)]);
        if (gizliSpoiler) {
            if (eskiSlot.pl && eskiSlot.hazir) { try { eskiSlot.pl.pauseVideo(); } catch (_) {} }
            onizlemeGizle();
            return;
        }

        // Yedek slot bu videoyu ZATEN ön-ısıtmışsa ANINDA slot değiştir -> 0ms bekleme, 0 yükleme ikonu, 0 pause ikonu!
        var yedekIdx = 1 - aktifSlot;
        var yedekSlot = slotlar[yedekIdx];
        if (yedekSlot.pl && yedekSlot.hazir && yedekSlot.yt === k.yt) {
            var yDurum = -1;
            try { yDurum = yedekSlot.pl.getPlayerState(); } catch (_) {}
            if (yDurum === 1) {
                onizlemeGizle();
            } else {
                onizlemeGoster(k.yt);
            }
            if (eskiSlot.pl && eskiSlot.hazir) {
                try { eskiSlot.pl.mute(); eskiSlot.pl.pauseVideo(); } catch (_) {}
            }
            aktifSlot = yedekIdx;
            slotGorunurlukGuncelle();
            slotuKurVeyaHazirla(aktifSlot, k.yt, true);
        } else {
            onizlemeGoster(k.yt);
            slotGorunurlukGuncelle();
            slotuKurVeyaHazirla(aktifSlot, k.yt, true);
        }
    }

    function surukleKartHtml(idx, konum) {
        if (idx < 0 || idx >= toplamSlayt) {
            return '<div class="kr-surukle-kart" data-konum="' + konum + '"></div>';
        }
        if (idx >= kesitSayisi) {
            return '<div class="kr-surukle-kart" data-konum="' + konum + '" style="display:grid;place-items:center;background:#070c14;">' +
                '<div style="text-align:center;padding:24px;">' +
                    '<div style="font-size:2rem;margin-bottom:8px;">' + (proMu() ? '✓' : '👑') + '</div>' +
                    '<div style="font-size:1.1rem;font-weight:800;color:#fff;">' + (proMu() ? 'Bugünlük Kesitler Bitti!' : 'Pro Reels Akışını Keşfet') + '</div>' +
                '</div></div>';
        }
        var k = seciliListe[idx];
        var eser = eserBul(k.id);
        var eserAdi = (eser && eser.ad) || k.ad || k.id;
        var gizliSp = !!(k.s && !acikSpoilerlar[String(idx)]);
        return '<div class="kr-surukle-kart' + (gizliSp ? ' kr-surukle-spoiler' : '') + '" data-konum="' + konum + '">' +
            '<img src="' + ytKapak(k.yt) + '" alt="" ' + KAPAK_FALLBACK_ATTR + '>' +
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

        // SENKRON: animasyon başlarken videoyu ANINDA tetikle (kullanıcı jesti canlı!)
        slaytaGit(clamped);

        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                serit.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
                serit.style.transform = 'translate3d(0, ' + (yon * 100) + '%, 0)';
                setTimeout(function () {
                    kat.classList.remove('kr-aktif');
                    serit.style.transition = 'none';
                    serit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 205);
            });
        });
    }

    function reelsKapat() {
        var acikti = !!katman;
        if (zamanlayici) { clearInterval(zamanlayici); zamanlayici = null; }
        if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
        if (onHazirlaZamanlayici) { clearTimeout(onHazirlaZamanlayici); onHazirlaZamanlayici = null; }
        if (ikonZamanlayici) { clearTimeout(ikonZamanlayici); ikonZamanlayici = null; }
        if (tusDinleyici) { document.removeEventListener('keydown', tusDinleyici); tusDinleyici = null; }
        if (boyutDinleyici) { window.removeEventListener('resize', boyutDinleyici); boyutDinleyici = null; }
        for (var i = 0; i < 2; i++) {
            if (slotlar[i].pl) { try { slotlar[i].pl.destroy(); } catch (_) {} }
            slotlar[i] = { pl: null, hazir: false, kuruyor: false, yt: '', bekleyenOynat: false };
        }
        aktifSlot = 0;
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
        var eserAdi = (eser && eser.ad) || kayit.ad || kayit.id;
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
        var gunlukHavuz = gunlukKesitleriSec(GUNUN_KESITLERI, PRO_GUNLUK_ADET);
        seciliListe = isPro ? gunlukHavuz : gunlukHavuz.slice(0, 1);
        kesitSayisi = seciliListe.length;
        toplamSlayt = kesitSayisi + 1;
        aktifIndeks = 0;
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
                '<div class="kr-oynatici-katman" id="kr-oynatici-katman">' +
                    '<div class="kr-slot kr-slot-aktif" id="kr-slot-0"></div>' +
                    '<div class="kr-slot kr-slot-yedek" id="kr-slot-1"></div>' +
                '</div>' +
                '<div class="kr-onizleme-katman" id="kr-onizleme-katman">' +
                    '<img id="kr-onizleme-img" src="' + ytKapak(seciliListe[0].yt) + '" alt="" ' + KAPAK_FALLBACK_ATTR + '>' +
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
                            '<span class="kr-marka-hap"><img src="logo.svg" alt="">' + SITE_AD + ' Reels</span>' +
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
                        '<a class="kr-ray-btn" data-kr-detay="1" href="' + DETAY_SAYFA + '?id=' + encodeURIComponent(seciliListe[0].id) + '" aria-label="' + ESER_ETIKET + ' detayı">' + IKON_BILGI + '</a>' +
                        '<span class="kr-ray-etiket">' + ESER_ETIKET + '</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-kaydet="1" aria-label="Kaydet">☆</button>' +
                        '<span class="kr-ray-etiket" data-kr-kaydet-etiket="1">Kaydet</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-yorum="1" aria-label="Yorumlar">💬</button>' +
                        '<span class="kr-ray-etiket">Yorum</span>' +
                    '</div>' +
                    '<div class="kr-ray-oge">' +
                        '<button type="button" class="kr-ray-btn" data-kr-paylas="1" aria-label="Paylaş">' + IKON_PAYLAS + '</button>' +
                        '<span class="kr-ray-etiket">Paylaş</span>' +
                    '</div>' +
                '</div>' +
                '<div class="kr-alt-hud" id="kr-alt-hud"></div>' +
                '<div class="kr-yorum-cekmecesi" id="kr-yorum-cekmecesi">' +
                    '<div class="kr-yorum-ust"><span>Reels Yorumları</span><button type="button" class="kr-yorum-kapat" data-kr-yorum-kapat="1">✕</button></div>' +
                    '<div class="kr-yorum-liste" id="kr-yorum-liste"></div>' +
                    '<form class="kr-yorum-form" id="kr-yorum-form"><input type="text" id="kr-yorum-girdi" placeholder="Yorum yaz..." maxlength="400" required><button type="submit">Gönder</button></form>' +
                '</div>' +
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

        sesDugmesiGuncelle();
        kaydetDugmeGuncelle();
        var wlYorumForm = katman.querySelector('#kr-yorum-form');
        if (wlYorumForm) {
            wlYorumForm.addEventListener('submit', function (ev) {
                ev.preventDefault();
                var k = seciliListe[aktifIndeks];
                var inp = katman.querySelector('#kr-yorum-girdi');
                var metin = inp && inp.value.trim();
                if (!k || !metin) return;
                if (!window.WL || !window.WL.api || !window.WL.jetonAl || !window.WL.jetonAl()) {
                    tostGoster('Yorum yazmak için giriş yapmalısın');
                    return;
                }
                window.WL.api('/api/filmler/' + encodeURIComponent(k.id) + '/yorum', {
                    method: 'POST',
                    body: { metin: metin }
                }).then(function () {
                    inp.value = '';
                    reelYorumAc();
                    tostGoster('Yorum gönderildi');
                }).catch(function () {
                    tostGoster('Yorum gönderilemedi');
                });
            });
        }

        katman.addEventListener('click', function (e) {
            if (e.target.closest('[data-kr-kapat]')) { reelsKapat(); return; }
            if (e.target.closest('[data-kr-basa]')) { animasyonluGecis(0); return; }
            if (e.target.closest('[data-kr-paylas]')) { aktifKesitPaylas(); return; }
            if (e.target.closest('[data-kr-kaydet]')) { aktifReelKaydet(); return; }
            if (e.target.closest('[data-kr-yorum]')) { reelYorumAc(); return; }
            if (e.target.closest('[data-kr-yorum-kapat]')) { var yc = katman.querySelector('#kr-yorum-cekmecesi'); if (yc) yc.classList.remove('acik'); return; }
            if (e.target.closest('[data-kr-ses-ac]')) { sesiAc(); return; }
            if (e.target.closest('[data-kr-ses]')) { sesDegistir(); return; }
            if (e.target.closest('[data-kr-ambiyans]')) {
                ambiyansAcik = !ambiyansAcik;
                var curK = seciliListe[aktifIndeks];
                ambiyansGuncelle(curK ? curK.yt : null);
                tostGoster(ambiyansAcik ? 'Sinema Ambiyansı Açık' : 'Saf Siyah Arka Plan');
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

        // ── 60 FPS Parmak Takip Eden Reels Sürükleme + SENKRON Autoplay ──
        var sahneEl = katman.querySelector('.kr-sahne');
        var dokunmaKatmani = katman.querySelector('#kr-dokunma-katmani');
        var surukleKatman = katman.querySelector('#kr-surukle-katman');
        var surukleSerit = katman.querySelector('#kr-surukle-serit');
        var basY = 0, basX = 0, basZaman = 0, sonDy = 0, surukleniyor = false, dokunuldu = false, sonDokunma = 0;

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
            surukleSerit.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
            if (ileri) {
                // KRİTİK: touchend içinde SENKRON başlat -> mobil ses/autoplay kilidi asla devreye girmez!
                slaytaGit(aktifIndeks + 1);
                surukleSerit.style.transform = 'translate3d(0, -100%, 0)';
                setTimeout(function () {
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 205);
            } else if (geri) {
                slaytaGit(aktifIndeks - 1);
                surukleSerit.style.transform = 'translate3d(0, 100%, 0)';
                setTimeout(function () {
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                    gecisKilidi = false;
                }, 205);
            } else {
                surukleSerit.style.transform = 'translate3d(0, 0px, 0)';
                setTimeout(function () {
                    surukleKatman.classList.remove('kr-aktif');
                    surukleSerit.style.transition = 'none';
                    gecisKilidi = false;
                }, 205);
            }
        }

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
            if (now - tekerKilit < 380 || Math.abs(e.deltaY) < 18) return;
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

        boyutDinleyici = function () { tumSlotlariBoyutla(); };
        window.addEventListener('resize', boyutDinleyici);

        slaytaGit(0);
    }

    var sonGunAnahtar = '';
    function gunAnahtari() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    var proDinleyiciBaglandi = false;
    function proDurumuBagla(deneme) {
        if (proDinleyiciBaglandi) return;
        if (window.WL && typeof window.WL.kullaniciDinle === 'function') {
            proDinleyiciBaglandi = true;
            window.WL.kullaniciDinle(function () {
                anaSayfaKartiCiz();
            });
            return;
        }
        if ((deneme || 0) < 20) {
            setTimeout(function () { proDurumuBagla((deneme || 0) + 1); }, 150);
        }
    }

    function basla() {
        sonGunAnahtar = gunAnahtari();
        anaSayfaKartiCiz();
        proDurumuBagla(0);
        ytApiYukle();
    }

    window.addEventListener('storage', function (e) {
        if (!e || !e.key || e.key === PRO_ANAHTAR) {
            anaSayfaKartiCiz();
        }
    });

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && sonGunAnahtar && gunAnahtari() !== sonGunAnahtar) {
            sonGunAnahtar = gunAnahtari();
            anaSayfaKartiCiz();
        }
    });

    kok.GunlukKesit = {
        basla: basla,
        ac: reelsAc,
        kapat: reelsKapat,
        gunlukSec: gunlukKesitleriSec
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})(typeof window !== 'undefined' ? window : globalThis);

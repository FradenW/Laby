// listeler-goster.js — MusicLaby Ana sayfadaki "Popüler Listeler" ve "Kullanıcı Listeleri" bölümleri.
// En baştaki 3 liste, içindeki albüm/sanatçı/şarkıların kaydırılabilir önizleme şeridiyle gösterilir;
// listeye tıklayan doğrudan o listenin sayfasına gider. "Tüm Listeler →" bağlantısı korunur.

(function () {
    'use strict';

    var KURATOR_EN_COK = 3;
    var KULLANICI_EN_COK = 3;
    var ONIZLEME_EN_COK = 10;
    var OGE_TEKIL = 'albüm';
    var OGE_KULLANICI_TEKIL = 'içerik';
    var KARE_KAPAK = true;
    var DAVET_METIN = 'Henüz kimse herkese açık bir müzik listesi yayınlamamış. İlk listeyi sen aç — sevdiğin albüm, grup ve şarkıları bir araya getir.';

    function stilEkle() {
        if (document.getElementById('laby-liste-serit-stili')) return;
        var st = document.createElement('style');
        st.id = 'laby-liste-serit-stili';
        st.textContent =
            '.listeler-duzen { display: flex !important; flex-direction: column !important; gap: 32px !important; margin-top: 26px; width: 100%; }' +
            '.listeler-bolumu { width: 100%; min-width: 0; }' +
            '.listeler-bolumu .listeler-bas { display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 12px; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid rgba(var(--aksan-rgb, 16, 217, 124), 0.22); }' +
            '.listeler-bolumu .listeler-bas h2 { margin: 0; font-size: 1rem; font-weight: 800; color: var(--aksan, #10d97c); }' +
            '.listeler-bolumu .listeler-tumu { font-size: 0.78rem; font-weight: 700; color: #9ec0b0; text-decoration: none; white-space: nowrap; }' +
            '.listeler-bolumu .listeler-tumu:hover { color: var(--aksan, #10d97c); }' +
            '#kurator-izgara, #kullanici-izgara { display: flex !important; flex-direction: column !important; gap: 16px !important; width: 100%; }' +
            '.laby-liste-satir { background: rgba(13, 26, 20, 0.72); border: 1px solid rgba(var(--aksan-rgb, 16, 217, 124), 0.16); border-radius: 14px; padding: 13px 13px 9px; min-width: 0; transition: border-color .2s; }' +
            '.laby-liste-satir:hover { border-color: rgba(var(--aksan-rgb, 16, 217, 124), 0.45); }' +
            '.laby-ls-bas { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 9px; }' +
            '.laby-ls-baslik-bag { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; text-decoration: none; color: #f0f8f4; min-width: 0; flex: 1; }' +
            '.laby-ls-baslik-bag:hover .laby-ls-ad { color: var(--aksan, #10d97c); }' +
            '.laby-ls-ad { margin: 0; font-size: 0.96rem; font-weight: 800; line-height: 1.25; color: #f0f8f4; transition: color .16s; }' +
            '.laby-ls-sayi { font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(var(--aksan-rgb, 16, 217, 124), 0.16); color: var(--aksan, #10d97c); white-space: nowrap; }' +
            '.laby-ls-sahip { display: inline-flex; align-items: center; gap: 4px; font-size: 0.76rem; color: #8ea89c; font-weight: 600; }' +
            '.laby-ls-sag { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }' +
            '.laby-ls-begeni { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.14); background: rgba(7, 17, 13, 0.8); color: #cde0d6; font: inherit; font-size: 0.74rem; font-weight: 700; cursor: pointer; transition: border-color .16s, background .16s, color .16s; }' +
            '.laby-ls-begeni:hover { border-color: var(--aksan, #10d97c); color: #ffffff; }' +
            '.laby-ls-begeni.begenili { background: rgba(var(--aksan-rgb, 16, 217, 124), 0.22); border-color: var(--aksan, #10d97c); color: var(--aksan, #10d97c); }' +
            '.laby-ls-git { font-size: 0.76rem; font-weight: 700; color: var(--aksan, #10d97c); text-decoration: none; white-space: nowrap; padding: 5px 10px; border-radius: 999px; background: rgba(var(--aksan-rgb, 16, 217, 124), 0.12); border: 1px solid rgba(var(--aksan-rgb, 16, 217, 124), 0.3); transition: background .16s, color .16s; }' +
            '.laby-ls-git:hover { background: var(--aksan, #10d97c); color: #05160e; }' +
            '.laby-ls-serit { display: flex; gap: 10px; overflow-x: auto; padding: 6px 2px 10px; scroll-snap-type: none; scroll-behavior: auto; overscroll-behavior-x: contain; touch-action: pan-x pan-y; -webkit-overflow-scrolling: touch; scrollbar-width: thin; scrollbar-color: rgba(var(--aksan-rgb, 16, 217, 124), 0.35) transparent; }' +
            '.laby-ls-serit::-webkit-scrollbar { height: 5px; }' +
            '.laby-ls-serit::-webkit-scrollbar-thumb { background: rgba(var(--aksan-rgb, 16, 217, 124), 0.35); border-radius: 999px; }' +
            '.laby-ls-kart { flex: 0 0 130px; width: 130px; user-select: none; text-decoration: none; color: inherit; background: rgba(7, 17, 13, 0.85); border: 1px solid rgba(var(--aksan-rgb, 16, 217, 124), 0.14); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; transition: transform .18s, border-color .18s; }' +
            '.laby-ls-kart:hover { transform: translateY(-3px); border-color: rgba(var(--aksan-rgb, 16, 217, 124), 0.65); }' +
            '.laby-ls-kapak { width: 100%; aspect-ratio: 1 / 1; background: #10241b; overflow: hidden; flex-shrink: 0; }' +
            '.laby-ls-kapak img { width: 100%; height: 100%; object-fit: cover; display: block; }' +
            '.laby-ls-kapak .bos-kare { width: 100%; height: 100%; background: #10241b; }' +
            '.laby-ls-kart-ad { padding: 6px 7px 7px; font-size: 0.74rem; font-weight: 700; color: #eaf6f0; line-height: 1.24; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; hyphens: auto; }' +
            '.laby-ls-daha { justify-content: center; align-items: center; text-align: center; padding: 12px 8px; gap: 6px; background: linear-gradient(155deg, rgba(var(--aksan-rgb, 16, 217, 124), 0.15), rgba(7, 17, 13, 0.9)); border-style: dashed; border-color: rgba(var(--aksan-rgb, 16, 217, 124), 0.42); color: var(--aksan, #10d97c); }' +
            '.laby-ls-daha-sayi { font-size: 1.12rem; font-weight: 900; }' +
            '.laby-ls-daha-yazi { font-size: 0.74rem; font-weight: 700; color: #d8f2e4; }' +
            '.laby-ls-bos { padding: 14px 12px; font-size: 0.82rem; color: #8ea89c; text-decoration: none; display: block; border-radius: 9px; background: rgba(7,17,13,0.55); border: 1px dashed rgba(var(--aksan-rgb, 16, 217, 124), 0.2); }' +
            '.liste-bos { padding: 18px 16px; border-radius: 12px; background: rgba(13, 26, 20, 0.75); border: 1px dashed rgba(var(--aksan-rgb, 16, 217, 124), 0.28); text-align: center; color: #9ec0b0; font-size: 0.84rem; }' +
            '.liste-bos p { margin: 0 0 10px; }' +
            '.liste-bos a { display: inline-block; padding: 7px 14px; border-radius: 999px; background: var(--aksan, #10d97c); color: #05160e; text-decoration: none; font-weight: 800; font-size: 0.8rem; }' +
            '.laby-ls-kart-ad.uzun { font-size: 0.68rem; line-height: 1.2; }' +
            '.laby-ls-kart-ad.cok-uzun { font-size: 0.62rem; line-height: 1.18; }' +
            '.laby-ls-kart img { -webkit-user-drag: none; user-select: none; }' +
            '@media (hover: hover) and (pointer: fine) { .laby-ls-serit { cursor: grab; } }' +
            '.laby-ls-serit.surukleniyor { cursor: grabbing; }' +
            '.laby-ls-serit.surukleniyor .laby-ls-kart { pointer-events: none; }' +
            '@media (max-width: 720px) {' +
                '.laby-liste-satir { padding: 10px 9px 7px; border-radius: 11px; }' +
                '.laby-ls-ad { font-size: 0.88rem; }' +
                '.laby-ls-git { font-size: 0.7rem; padding: 4px 8px; }' +
                '.laby-ls-kart { flex: 0 0 106px; width: 106px; }' +
                '.laby-ls-kart-ad { font-size: 0.68rem; padding: 5px 6px 6px; }' +
                '.laby-ls-kart-ad.uzun { font-size: 0.63rem; }' +
                '.laby-ls-kart-ad.cok-uzun { font-size: 0.58rem; }' +
            '}';
        document.head.appendChild(st);
    }

    function el(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    function afisAl(oge) {
        if (oge && oge.id && typeof window.__labyOzelPosterAl === 'function') {
            var ozel = window.__labyOzelPosterAl(oge.id);
            if (ozel) return ozel;
        }
        return (oge && oge.afis) || '';
    }

    function onizlemeKarti(oge, listeUrl) {
        var a = el('a', 'laby-ls-kart');
        a.href = listeUrl;

        var kapak = el('div', 'laby-ls-kapak');
        var src = afisAl(oge);
        if (src) {
            var img = el('img');
            img.alt = '';
            img.loading = 'lazy';
            img.decoding = 'async';
            img.draggable = false;
            if (oge.id) img.setAttribute('data-film-id', oge.id);
            if (oge.afis) img.setAttribute('data-orig-src', oge.afis);
            img.src = src;
            kapak.appendChild(img);
        } else {
            kapak.appendChild(el('div', 'bos-kare'));
        }
        a.appendChild(kapak);

        var ad = el('div', 'laby-ls-kart-ad', (oge && oge.ad) || '');
        var adMetin = String((oge && oge.ad) || '');
        var enUzunKelime = adMetin.split(/\s+/).reduce(function (n, k) { return Math.max(n, k.length); }, 0);
        if (adMetin.length > 30 || enUzunKelime > 13) ad.classList.add('cok-uzun');
        else if (adMetin.length > 18 || enUzunKelime > 10) ad.classList.add('uzun');
        if (adMetin) { ad.title = adMetin; a.title = adMetin; }
        a.appendChild(ad);
        return a;
    }

    function dahaKarti(listeUrl, toplamSayi, gosterilen) {
        var a = el('a', 'laby-ls-kart laby-ls-daha');
        a.href = listeUrl;
        var kalan = Math.max(0, (toplamSayi || 0) - gosterilen);
        a.appendChild(el('span', 'laby-ls-daha-sayi', kalan > 0 ? ('+' + kalan) : '→'));
        a.appendChild(el('span', 'laby-ls-daha-yazi', 'Listeye Git'));
        return a;
    }

    function begeniDugmesi(l) {
        var b = el('button', 'laby-ls-begeni');
        b.type = 'button';

        var ikonKap = el('span', 'cm-ikon');
        if (window.CMIkon) ikonKap.innerHTML = CMIkon.html('alev', 13);
        else ikonKap.textContent = '🔥';
        b.appendChild(ikonKap);

        var sayi = el('span', null, l.begeni || 0);
        b.appendChild(sayi);

        function durumYaz(begenili, yeniSayi) {
            b.classList.toggle('begenili', !!begenili);
            sayi.textContent = yeniSayi;
            b.title = begenili ? 'Beğeniyi geri al' : 'Bu listeyi beğen';
            b.setAttribute('aria-label', b.title);
        }

        durumYaz(l.benim_begenim, l.begeni || 0);

        b.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            if (!(window.CM && CM.kullaniciAl && CM.kullaniciAl())) {
                if (window.CM && CM.bildir) CM.bildir('Beğenmek için giriş yapmalısın');
                setTimeout(function () { location.href = 'hesap.html'; }, 700);
                return;
            }

            b.disabled = true;
            CM.api('/api/listeler/' + encodeURIComponent(l.id) + '/begeni', { yontem: 'POST' })
                .then(function (v) { durumYaz(v.begeni, v.sayi); })
                .catch(function (err) {
                    if (window.CM && CM.bildir) CM.bildir(err && err.message ? err.message : 'Beğeni kaydedilemedi');
                })
                .then(function () { b.disabled = false; });
        });

        return b;
    }

    // ── Kaydirma: masaustunde fareyle surukle + atalet (mobilde yerel kaydirma) ──
    // NEDEN: scroll-snap (proximity) seridi her birakista karta "ziplatiyordu";
    // kaydirma takilir gibi hissediliyordu. Snap kaldirildi, fareyle
    // surukleyen kullanici icin akici bir atalet eklendi.
    function surukleKaydir(serit) {
        var basX = 0, basScroll = 0, aktif = false, tasindi = false;
        var sonX = 0, sonT = 0, hiz = 0, rafId = 0;

        function ataletDur() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }

        serit.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            ataletDur();
            aktif = true; tasindi = false;
            basX = sonX = e.clientX; sonT = performance.now();
            basScroll = serit.scrollLeft; hiz = 0;
        });

        window.addEventListener('pointermove', function (e) {
            if (!aktif) return;
            var dx = e.clientX - basX;
            if (!tasindi && Math.abs(dx) > 5) {
                tasindi = true;
                serit.classList.add('surukleniyor');
            }
            if (!tasindi) return;
            e.preventDefault();
            serit.scrollLeft = basScroll - dx;
            var simdi = performance.now();
            var dt = Math.max(1, simdi - sonT);
            hiz = 0.8 * ((sonX - e.clientX) / dt) + 0.2 * hiz;
            sonX = e.clientX; sonT = simdi;
        }, { passive: false });

        function birak() {
            if (!aktif) return;
            aktif = false;
            if (!tasindi) return;
            setTimeout(function () { serit.classList.remove('surukleniyor'); }, 0);
            var v = hiz * 16;
            var onceki = performance.now();
            function adim(t) {
                var dt = Math.min(32, t - onceki) / 16; onceki = t;
                v *= Math.pow(0.94, dt);
                if (Math.abs(v) < 0.4) { rafId = 0; return; }
                serit.scrollLeft += v * dt;
                rafId = requestAnimationFrame(adim);
            }
            if (Math.abs(v) > 1) rafId = requestAnimationFrame(adim);
        }
        window.addEventListener('pointerup', birak);
        window.addEventListener('pointercancel', birak);

        // Surukleme sonrasi istemsiz tiklamayi (karta gitmeyi) engelle
        serit.addEventListener('click', function (e) {
            if (tasindi) { e.preventDefault(); e.stopPropagation(); tasindi = false; }
        }, true);
        // Dokunmatikte/tekerlekte atalet calisiyorsa kullanici yeniden dokununca durdur
        serit.addEventListener('wheel', ataletDur, { passive: true });
        serit.addEventListener('touchstart', ataletDur, { passive: true });
    }

    function listeSatiriKur(secenek) {
        var satir = el('div', 'laby-liste-satir');

        var bas = el('div', 'laby-ls-bas');
        var baslikBag = el('a', 'laby-ls-baslik-bag');
        baslikBag.href = secenek.url;
        baslikBag.appendChild(el('h3', 'laby-ls-ad', secenek.ad));
        if (secenek.sayi) {
            baslikBag.appendChild(el('span', 'laby-ls-sayi', secenek.sayi + ' ' + (secenek.birim || OGE_TEKIL)));
        }
        if (secenek.sahip) {
            var sahipSatir = el('span', 'laby-ls-sahip', '@' + secenek.sahip);
            if (secenek.sahip_rozet && secenek.sahip_rozet !== 'yok' &&
                window.Rozet && typeof window.Rozet.svg === 'function') {
                sahipSatir.appendChild(window.Rozet.svg(secenek.sahip_rozet, 12));
            }
            baslikBag.appendChild(sahipSatir);
        }
        bas.appendChild(baslikBag);

        var sag = el('div', 'laby-ls-sag');
        if (secenek.begeniButon) sag.appendChild(secenek.begeniButon);
        var git = el('a', 'laby-ls-git', 'Listeye Git →');
        git.href = secenek.url;
        sag.appendChild(git);
        bas.appendChild(sag);
        satir.appendChild(bas);

        var kapaklar = (secenek.kapaklar || []).slice(0, ONIZLEME_EN_COK);
        if (kapaklar.length) {
            var serit = el('div', 'laby-ls-serit');
            kapaklar.forEach(function (oge) {
                serit.appendChild(onizlemeKarti(oge, secenek.url));
            });
            serit.appendChild(dahaKarti(secenek.url, secenek.sayi || kapaklar.length, kapaklar.length));
            surukleKaydir(serit);
            satir.appendChild(serit);
        } else {
            var bos = el('a', 'laby-ls-bos', 'Listeyi incele →');
            bos.href = secenek.url;
            satir.appendChild(bos);
        }

        return satir;
    }

    function kuratorCiz() {
        var izgara = document.getElementById('kurator-izgara');
        if (!izgara) return;

        if (typeof ListelerKurator === 'undefined') {
            var bolum = document.getElementById('kurator-bolumu');
            if (bolum) bolum.style.display = 'none';
            return;
        }

        stilEkle();
        izgara.innerHTML = '';

        var listeler = ListelerKurator.hepsi(ONIZLEME_EN_COK)
            .filter(function (l) { return l.sayi > 0; })
            .slice(0, KURATOR_EN_COK);

        if (!listeler.length) {
            var b = document.getElementById('kurator-bolumu');
            if (b) b.style.display = 'none';
            return;
        }

        listeler.forEach(function (l) {
            izgara.appendChild(listeSatiriKur({
                ad: l.ad,
                sayi: l.sayi,
                birim: OGE_TEKIL,
                kapaklar: l.kapaklar || [],
                url: 'listeler.html?id=' + encodeURIComponent(l.id)
            }));
        });
    }

    function kullaniciCiz() {
        var izgara = document.getElementById('kullanici-izgara');
        if (!izgara) return;

        stilEkle();
        izgara.innerHTML = '';

        var api = (window.CM && window.CM.API) || '';

        fetch(api + '/api/kesfet?limit=' + KULLANICI_EN_COK + '&sayfa=1')
            .then(function (y) { return y.json(); })
            .then(function (v) {
                var listeler = (v && v.listeler) || [];

                if (!listeler.length) {
                    var kutu = el('div', 'liste-bos');
                    kutu.appendChild(el('p', null, DAVET_METIN));
                    var a = el('a', null, 'Liste oluştur');
                    a.href = 'hesap.html';
                    kutu.appendChild(a);
                    izgara.appendChild(kutu);
                    return;
                }

                listeler.forEach(function (l) {
                    var kapaklar = l.kapaklar;
                    if ((!kapaklar || !kapaklar.length) && l.kapak_afis) {
                        kapaklar = [{ afis: l.kapak_afis, ad: l.kapak_ad || l.ad }];
                    }
                    izgara.appendChild(listeSatiriKur({
                        ad: l.ad,
                        sayi: l.film_sayisi || (kapaklar ? kapaklar.length : 0),
                        birim: OGE_KULLANICI_TEKIL,
                        sahip: l.sahip,
                        sahip_rozet: l.sahip_rozet,
                        kapaklar: kapaklar || [],
                        url: 'liste.html?id=' + encodeURIComponent(l.id),
                        begeniButon: begeniDugmesi(l)
                    }));
                });
            })
            .catch(function () {
                var b = document.getElementById('kullanici-bolumu');
                if (b) b.style.display = 'none';
            });
    }

    document.addEventListener('laby-ozel-poster-hazir', function () {
        if (typeof window.__labyOzelPosterAl !== 'function') return;
        document.querySelectorAll('.laby-ls-kapak img[data-film-id]').forEach(function (img) {
            var ozel = window.__labyOzelPosterAl(img.getAttribute('data-film-id'));
            if (ozel && img.src !== ozel) img.src = ozel;
        });
    });

    function basla() {
        kuratorCiz();
        kullaniciCiz();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

// oyun-kimlik.js — GameLaby'ye OZGU yapisal suslemeler.
//
// oyun-efekt.js'ten FARKI:
//   oyun-efekt.js   = Pro kapisina bagli, kullanici kapatabilir (susleme).
//   oyun-kimlik.js  = SITE KIMLIGI, her zaman acik, Pro'ya bagli DEGIL.
//                     Kapaliysa site "baska bir renkli CineLaby" gibi durur.
//
// Ekledigi tek sey: neon perspektif izgara (.oy-ufuk).
//   - Ekranin alt yarisinda, ufka dogru daralan 80'ler arcade manzarasi.
//   - pointer-events:none — tiklamayi engellemez.
//   - prefers-reduced-motion'da animasyonsuz sabit kalir (doku kaybolmaz).
//   - Mobilde daha kisa ve soluk (CSS'te).
//
// NOT: Bu dosya <body> sonunda, oyun-kimlik.css'ten SONRA yuklenmeli.

(function () {
    'use strict';

    function basla() {
        // 1) NEON PERSPEKTIF IZGARA
        if (!document.querySelector('.oy-ufuk')) {
            var ufuk = document.createElement('div');
            ufuk.className = 'oy-ufuk';
            ufuk.setAttribute('aria-hidden', 'true');
            // EN ARKAYA koy: body'nin ilk cocugu olsun. Efekt katmanlari
            // (aurora, isik lekeleri) z-index:-1/-2 ile arkada durur; ufuk
            // z-index:0 ile ONLARIN onunde ama ICERIGIN arkasinda kalir.
            document.body.insertBefore(ufuk, document.body.firstChild);
        }

        // 2) CRT TARAMA KATMANI
        if (!document.querySelector('.oy-crt')) {
            var crt = document.createElement('div');
            crt.className = 'oy-crt';
            crt.setAttribute('aria-hidden', 'true');
            document.body.appendChild(crt);
        }

        // 3) HUD KOSE BRAKETLERI
        // ⚠️ NEDEN BURADA (oyun-efekt.js'te DEGIL): o dosyadaki katmanlar
        // Pro kapisina bagli. Ucretsiz kullanici bu koseleri gormuyordu —
        // oysa koseler site KIMLIGI, susleme degil. Buraya tasindi.
        // oyun-efekt.js'te ayni siniflar ciziliyor; `katmanEkle` varlik
        // kontrolu yaptigi icin CIFT olusmaz, bos bir cagri olur.
        [['sol-ust'], ['sag-ust'], ['sol-alt'], ['sag-alt']].forEach(function (k) {
            var sinif = 'hud-kose ' + k[0];
            if (document.querySelector('.' + sinif.split(' ').join('.'))) return;
            var e = document.createElement('div');
            e.className = sinif;
            e.setAttribute('aria-hidden', 'true');
            document.body.appendChild(e);
        });

        // 4) KONSOL TUSLARI (1-12: × ○ △ □ +) & DEVRE NABIZ CIZGILERI (13-16)
        // Site kimliginin parcasi: Pro girisi gerektirmeden tum ziyaretcilerde
        // (masaustu + mobil) acik olur; yalnizca kullanici efekti kapattiysa
        // veya sistem "hareketi azalt" aciksa kurulmaz.
        var azHareket = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var efektKapali = false;
        try { efektKapali = localStorage.getItem('gamelaby_efekt') === 'kapali'; } catch (_) {}
        if (!azHareket && !efektKapali && !document.querySelector('.isik-huzmesi')) {
            var huzme = document.createElement('div');
            huzme.className = 'isik-huzmesi';
            huzme.setAttribute('aria-hidden', 'true');
            huzme.innerHTML =
                '<span></span><span></span><span></span><span></span>' +
                '<span></span><span></span><span></span><span></span>' +
                '<span></span><span></span><span></span><span></span>' +
                '<span></span><span></span><span></span><span></span>';
            document.body.appendChild(huzme);
        }

        // 5) OYUN HUD YAN ENERJI & TELEMETRI BARLARI (sol + sag kenar)
        if (!azHareket && !efektKapali) {
            ['sol', 'sag'].forEach(function (yon) {
                if (document.querySelector('.film-seridi.' + yon)) return;
                var ray = document.createElement('div');
                ray.className = 'film-seridi ' + yon;
                ray.setAttribute('aria-hidden', 'true');
                document.body.appendChild(ray);
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

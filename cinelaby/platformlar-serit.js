// platformlar-serit.js — Ana sayfadaki kaydirilabilir Platformlar seridi
(function () {
    'use strict';
    var PLATFORMLAR = [{"id":"netflix","ad":"Netflix","aciklama":"Netflix kütüphanesindeki filmler — en yeniler en üstte.","renk":"#e50914","logo":"resimler/platformlar/netflix.svg","sayi":755},{"id":"prime","ad":"Prime Video","aciklama":"Amazon Prime Video filmleri — en yeniler en üstte.","renk":"#00a8e1","logo":"resimler/platformlar/prime.svg","sayi":1338},{"id":"disney","ad":"Disney+","aciklama":"Disney+ kataloğundaki tüm filmler — en yeniler en üstte.","renk":"#38bdf8","logo":"resimler/platformlar/disney.svg","sayi":755},{"id":"max","ad":"Max","aciklama":"Max / HBO kütüphanesindeki filmler — en yeniler en üstte.","renk":"#3b82f6","logo":"resimler/platformlar/max.svg","sayi":257},{"id":"appletv","ad":"Apple TV","aciklama":"Apple TV kataloğundaki filmler — en yeniler en üstte.","renk":"#e2e8f0","logo":"resimler/platformlar/appletv.svg","sayi":2553},{"id":"mubi","ad":"MUBI","aciklama":"MUBI seçkisi ve sanat sineması filmleri.","renk":"#60a5fa","logo":"resimler/platformlar/mubi.svg","sayi":196},{"id":"tvplus","ad":"TV+","aciklama":"TV+ kütüphanesindeki filmler.","renk":"#fbbf24","logo":"resimler/platformlar/tvplus.svg","sayi":661},{"id":"tod","ad":"TOD","aciklama":"TOD kütüphanesindeki filmler.","renk":"#2dd4bf","logo":"resimler/platformlar/tod.svg","sayi":164},{"id":"googleplay","ad":"Google Play","aciklama":"Google Play Filmler kataloğu.","renk":"#34a853","logo":"resimler/platformlar/googleplay.svg","sayi":2365},{"id":"crunchyroll","ad":"Crunchyroll","aciklama":"Crunchyroll anime film seçkisi.","renk":"#f47521","logo":"resimler/platformlar/crunchyroll.svg","sayi":35}];

    function ciz() {
        var serit = document.getElementById('pl-serit');
        if (!serit) return;
        serit.innerHTML = '';

        PLATFORMLAR.forEach(function (p) {
            var a = document.createElement('a');
            a.className = 'pl-kart';
            a.href = 'platform.html?id=' + encodeURIComponent(p.id);
            a.style.setProperty('--pl-renk', p.renk || '#58a6ff');

            var logoKap = document.createElement('div');
            logoKap.className = 'pl-logo-kap';
            var img = document.createElement('img');
            img.className = 'pl-logo';
            img.src = p.logo;
            img.alt = p.ad;
            img.decoding = 'async';
            logoKap.appendChild(img);

            var bilgi = document.createElement('div');
            bilgi.className = 'pl-bilgi';
            var ad = document.createElement('span');
            ad.className = 'pl-ad';
            ad.textContent = p.ad;
            var sayi = document.createElement('span');
            sayi.className = 'pl-sayi';
            sayi.textContent = p.sayi + ' film';
            bilgi.appendChild(ad);
            bilgi.appendChild(sayi);

            a.appendChild(logoKap);
            a.appendChild(bilgi);
            serit.appendChild(a);
        });

        if (window.Serit && window.Serit.kaydirmaKur) {
            window.Serit.kaydirmaKur(serit, {
                geri: document.getElementById('pl-geri'),
                ileri: document.getElementById('pl-ileri'),
                adim: 320
            });
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ciz);
    else ciz();
})();

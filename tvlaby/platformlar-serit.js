// platformlar-serit.js — Ana sayfadaki kaydirilabilir Platformlar seridi
(function () {
    'use strict';
    var PLATFORMLAR = [{"id":"netflix","ad":"Netflix","renk":"#e50914","logo":"resimler/platformlar/netflix.svg","aciklama":"Netflix kütüphanesindeki diziler — en yeniler en üstte.","sayi":707},{"id":"prime","ad":"Prime Video","renk":"#00a8e1","logo":"resimler/platformlar/prime.svg","aciklama":"Amazon Prime Video dizileri — en yeniler en üstte.","sayi":1673},{"id":"disney","ad":"Disney+","renk":"#38bdf8","logo":"resimler/platformlar/disney.svg","aciklama":"Disney+, FX ve Hulu dizileri — en yeniler en üstte.","sayi":723},{"id":"max","ad":"Max","renk":"#3b82f6","logo":"resimler/platformlar/max.svg","aciklama":"HBO & Max prestij dizileri — en yeniler en üstte.","sayi":459},{"id":"appletv","ad":"Apple TV+","renk":"#e2e8f0","logo":"resimler/platformlar/appletv.svg","aciklama":"Apple TV+ orijinal dizileri — en yeniler en üstte.","sayi":111},{"id":"blutv","ad":"BluTV","renk":"#38bdf8","logo":"resimler/platformlar/blutv.svg","aciklama":"BluTV orijinal yerli ve yabancı dizileri.","sayi":13},{"id":"gain","ad":"GAIN","renk":"#ff3b5c","logo":"resimler/platformlar/gain.svg","aciklama":"GAIN kısa ve özgün yerli dizileri.","sayi":6},{"id":"exxen","ad":"EXXEN","renk":"#facc15","logo":"resimler/platformlar/exxen.svg","aciklama":"Exxen komedi ve yerli yapım dizileri.","sayi":3},{"id":"tabii","ad":"tabii","renk":"#10b981","logo":"resimler/platformlar/tabii.svg","aciklama":"tabii ve TRT arşiv dizileri.","sayi":10},{"id":"tod","ad":"TOD","renk":"#2dd4bf","logo":"resimler/platformlar/tod.svg","aciklama":"TOD / beIN seçkisi yabancı ve yerli diziler.","sayi":775},{"id":"tvplus","ad":"TV+","renk":"#fbbf24","logo":"resimler/platformlar/tvplus.svg","aciklama":"TV+ kütüphanesindeki popüler yerli ve yabancı diziler.","sayi":142},{"id":"crunchyroll","ad":"Crunchyroll","renk":"#f47521","logo":"resimler/platformlar/crunchyroll.svg","aciklama":"Crunchyroll efsane anime dizileri.","sayi":456}];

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
            sayi.textContent = p.sayi + ' dizi';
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

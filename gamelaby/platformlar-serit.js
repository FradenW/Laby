// platformlar-serit.js — Ana sayfadaki kaydirilabilir Platformlar seridi
(function () {
    'use strict';
    var PLATFORMLAR = [{"id":"steam","ad":"Steam","aciklama":"Steam kütüphanesindeki tüm PC oyunları — en yeniler en üstte.","renk":"#66c0f4","logo":"resimler/platformlar/steam.svg","sayi":5524},{"id":"playstation","ad":"PlayStation","aciklama":"PlayStation Studios ve PS4 / PS5 konsol efsaneleri.","renk":"#3b82f6","logo":"resimler/platformlar/playstation.svg","sayi":1216},{"id":"android","ad":"Android","aciklama":"Android ve mobil cihazların en popüler, efsane telefon oyunları.","renk":"#3ddc84","logo":"resimler/platformlar/android.svg","sayi":478},{"id":"psp","ad":"PSP","aciklama":"PlayStation Portable (PSP) — Efsane el konsolu klasikleri.","renk":"#38bdf8","logo":"resimler/platformlar/psp.svg","sayi":86},{"id":"xbox","ad":"Xbox","aciklama":"Xbox Game Studios, Game Pass ve konsol hitleri.","renk":"#52b043","logo":"resimler/platformlar/xbox.svg","sayi":987},{"id":"epic","ad":"Epic Games","aciklama":"Epic Games Store kataloğundaki öne çıkan PC oyunları.","renk":"#ffffff","logo":"resimler/platformlar/epic.svg","sayi":987},{"id":"nintendo","ad":"Nintendo","aciklama":"Switch’te de oynanabilen bağımsız klasikler, JRPG’ler ve aksiyon oyunları.","renk":"#ef4444","logo":"resimler/platformlar/nintendo.svg","sayi":572},{"id":"gog","ad":"GOG","aciklama":"DRM’siz klasik RPG’ler, CD PROJEKT ve bağımsız başyapıtlar.","renk":"#c084fc","logo":"resimler/platformlar/gog.svg","sayi":590},{"id":"ea","ad":"EA App","aciklama":"Electronic Arts, Battlefield, Star Wars, EA SPORTS ve BioWare oyunları.","renk":"#ff4747","logo":"resimler/platformlar/ea.svg","sayi":183},{"id":"ubisoft","ad":"Ubisoft Connect","aciklama":"Assassin’s Creed, Far Cry, Rainbow Six, Watch Dogs ve Anno serileri.","renk":"#38bdf8","logo":"resimler/platformlar/ubisoft.svg","sayi":93},{"id":"battlenet","ad":"Battle.net","aciklama":"Blizzard & Activision yapımları — Diablo, Overwatch, Call of Duty.","renk":"#38bdf8","logo":"resimler/platformlar/battlenet.svg","sayi":44},{"id":"rockstar","ad":"Rockstar Games","aciklama":"Grand Theft Auto, Red Dead Redemption, Max Payne, L.A. Noire ve Bully.","renk":"#f59e0b","logo":"resimler/platformlar/rockstar.svg","sayi":28}];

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
            sayi.textContent = p.sayi + ' oyun';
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

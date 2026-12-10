// cerez-bildirimi.js — Çerez izni bandı (KVKK / GDPR + AdSense şartı).
//
// NEDEN: Google AdSense onayı ve AB/Türkiye mevzuatı, kişiselleştirilmiş
// reklam çerezlerinden ÖNCE kullanıcıdan izin istemeyi şart koşar. İzin
// verilene kadar reklam çerezleri çalıştırılmaz.
//
// DAVRANIŞ:
//   · Kullanıcı daha önce seçim yaptıysa (localStorage) bant hiç gösterilmez.
//   · "Kabul et"  -> localStorage.cerez_izin = 'kabul'  -> reklam çerezleri açılır.
//   · "Reddet"    -> localStorage.cerez_izin = 'red'    -> yalnız zorunlu çerezler.
//   · Seçim `window.CerezIzin.izin()` ile okunur; reklam yükleyicisi buna bakar.
//
// ⚠️ REKLAM YÜKLEYİCİSİ BUNA BAĞLANMALI: AdSense betiği YALNIZ
// `CerezIzin.izin() === 'kabul'` iken eklenmeli (bkz. reklam.js).
(function () {
    'use strict';
    var ANAHTAR = 'gamelaby_cerez_izin';
    var secim = null;
    try { secim = localStorage.getItem(ANAHTAR); } catch (e) {}

    function izin() { return secim; }                       // 'kabul' | 'red' | null
    function kaydet(deger) {
        secim = deger;
        try { localStorage.setItem(ANAHTAR, deger); } catch (e) {}
        bantiKaldir();
        // Kararı dinleyenlere haber ver (reklam.js bekliyor).
        try { document.dispatchEvent(new CustomEvent('cerez-izin', { detail: deger })); } catch (e) {}
    }
    function bantiKaldir() {
        var b = document.getElementById('cerez-bandi');
        if (b && b.parentNode) b.parentNode.removeChild(b);
    }

    function goster() {
        if (secim === 'kabul' || secim === 'red') return;   // karar verilmiş
        if (document.getElementById('cerez-bandi')) return;

        var b = document.createElement('div');
        b.id = 'cerez-bandi';
        b.setAttribute('role', 'dialog');
        b.setAttribute('aria-label', 'Çerez bildirimi');
        b.innerHTML =
            '<div class="cb-metin">Sitemiz deneyimini iyileştirmek ve (izin verirsen) ' +
            'sana daha uygun reklamlar göstermek için çerezler kullanır. ' +
            '<a href="gizlilik.html">Detaylar</a></div>' +
            '<div class="cb-dugme">' +
            '<button type="button" class="cb-red" id="cb-red">Reddet</button>' +
            '<button type="button" class="cb-kabul" id="cb-kabul">Kabul et</button>' +
            '</div>';

        var stil = document.createElement('style');
        stil.textContent =
            '#cerez-bandi{position:fixed;left:0;right:0;bottom:0;z-index:100000;' +
            'background:rgba(13,17,22,.97);border-top:1px solid #30363d;' +
            'padding:14px 18px calc(14px + env(safe-area-inset-bottom));' +
            'display:flex;gap:14px;align-items:center;justify-content:space-between;' +
            'flex-wrap:wrap;font-size:.85rem;color:#c9d1d9;box-shadow:0 -4px 20px rgba(0,0,0,.5)}' +
            '#cerez-bandi .cb-metin{flex:1;min-width:200px;line-height:1.5}' +
            '#cerez-bandi a{color:var(--aksan,#f5c518)}' +
            '#cerez-bandi .cb-dugme{display:flex;gap:9px;flex-shrink:0}' +
            '#cerez-bandi button{padding:8px 18px;border-radius:20px;font-size:.85rem;' +
            'font-weight:700;cursor:pointer;font-family:inherit;border:1px solid transparent}' +
            '.cb-kabul{background:var(--aksan,#f5c518);color:#0c1116}' +
            '.cb-red{background:transparent;color:#c9d1d9;border-color:#30363d}' +
            '.cb-red:hover{border-color:#8b949e}' +
            '@media(max-width:600px){#cerez-bandi{flex-direction:column;align-items:stretch}' +
            '#cerez-bandi .cb-dugme{justify-content:stretch}' +
            '#cerez-bandi button{flex:1}}';

        document.head.appendChild(stil);
        document.body.appendChild(b);
        document.getElementById('cb-kabul').addEventListener('click', function () { kaydet('kabul'); });
        document.getElementById('cb-red').addEventListener('click', function () { kaydet('red'); });
    }

    function baslat() { if (!document.body) return; goster(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
    else baslat();

    window.CerezIzin = { izin: izin, kaydet: kaydet, goster: goster };
})();

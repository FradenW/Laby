// ml-nav.js — Ortak MusicLaby ust gezinme & net SVG ikonlu mobil alt cubuk + PWA kaydi
(function () {
    'use strict';

    var sayfa = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (!sayfa || sayfa === '/') sayfa = 'index.html';

    function aktifMi(hedef) {
        if (hedef === sayfa) return ' aktif';
        if (hedef === 'tumalbumler.html' && sayfa === 'album-detay.html') return ' aktif';
        if (hedef === 'listeler.html' && (sayfa === 'liste.html' || sayfa === 'kesfet.html')) return ' aktif';
        return '';
    }

    function svgIkon(d) {
        return '<svg class="mb-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    }

    function kur() {
        var navEl = document.getElementById('ml-ust-nav');
        if (navEl) {
            navEl.className = 'ml-nav';
            navEl.innerHTML =
                '<div class="ml-nav-ic">' +
                    '<a class="ml-marka" href="index.html">' +
                        '<img src="logo.svg" alt="MusicLaby">' +
                        '<span>MusicLaby</span>' +
                    '</a>' +
                    '<nav class="ml-linkler" aria-label="Ana menü">' +
                        '<a href="index.html" class="' + aktifMi('index.html').trim() + '">Ana Sayfa</a>' +
                        '<a href="tumalbumler.html" class="' + aktifMi('tumalbumler.html').trim() + '">Albümler</a>' +
                        '<a href="gruplar.html" class="' + aktifMi('gruplar.html').trim() + '">Gruplar</a>' +
                        '<a href="sarkicilar.html" class="' + aktifMi('sarkicilar.html').trim() + '">Müzisyenler</a>' +
                        '<a href="turler.html" class="' + aktifMi('turler.html').trim() + '">Türler</a>' +
                        '<a href="listeler.html" class="' + aktifMi('listeler.html').trim() + '">Listeler</a>' +
                        '<a href="hesap.html" class="' + aktifMi('hesap.html').trim() + '">Hesap</a>' +
                        '<a href="pro.html" class="ml-pro-link' + aktifMi('pro.html') + '">✦ Pro</a>' +
                    '</nav>' +
                    '<div class="ml-nav-sag" id="ml-nav-sag"></div>' +
                '</div>';
        }

        if (!document.querySelector('.ml-mobil-bar')) {
            var bar = document.createElement('nav');
            bar.className = 'ml-mobil-bar';
            bar.setAttribute('aria-label', 'Mobil menü');
            bar.innerHTML =
                '<a href="index.html" class="' + aktifMi('index.html').trim() + '">' +
                    svgIkon('<path d="M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5"/>') +
                    '<span>Ana Sayfa</span></a>' +
                '<a href="tumalbumler.html" class="' + aktifMi('tumalbumler.html').trim() + '">' +
                    svgIkon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/>') +
                    '<span>Albümler</span></a>' +
                '<a href="gruplar.html" class="' + aktifMi('gruplar.html').trim() + '">' +
                    svgIkon('<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>') +
                    '<span>Gruplar</span></a>' +
                '<a href="sarkicilar.html" class="' + aktifMi('sarkicilar.html').trim() + '">' +
                    svgIkon('<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 10.5a6 6 0 0 0 12 0M12 16.5V21M8.5 21h7"/>') +
                    '<span>Müzisyenler</span></a>' +
                '<a href="turler.html" class="' + aktifMi('turler.html').trim() + '">' +
                    svgIkon('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>') +
                    '<span>Türler</span></a>' +
                '<a href="hesap.html" class="' + aktifMi('hesap.html').trim() + '">' +
                    svgIkon('<circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"/>') +
                    '<span>Hesap</span></a>' +
                '<a href="pro.html" class="ml-mb-pro' + aktifMi('pro.html') + '">' +
                    svgIkon('<path d="M3 8l4 3.5L12 5l5 6.5L21 8l-1.5 10h-15zM4 21h16"/>') +
                    '<span>Pro</span></a>';
            document.body.appendChild(bar);
        }

        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
            navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
    else kur();
})();

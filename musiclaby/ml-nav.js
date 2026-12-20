// ml-nav.js — Ortak MusicLaby ust gezinme & mobil alt cubuk + PWA kaydi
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
                        '<a href="sarkicilar.html" class="' + aktifMi('sarkicilar.html').trim() + '">Şarkıcılar</a>' +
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
                '<a href="index.html" class="' + aktifMi('index.html').trim() + '"><span class="mb-ic">♪</span><span>Ana Sayfa</span></a>' +
                '<a href="tumalbumler.html" class="' + aktifMi('tumalbumler.html').trim() + '"><span class="mb-ic">◉</span><span>Albümler</span></a>' +
                '<a href="gruplar.html" class="' + aktifMi('gruplar.html').trim() + '"><span class="mb-ic">♫</span><span>Gruplar</span></a>' +
                '<a href="sarkicilar.html" class="' + aktifMi('sarkicilar.html').trim() + '"><span class="mb-ic">★</span><span>Şarkıcılar</span></a>' +
                '<a href="turler.html" class="' + aktifMi('turler.html').trim() + '"><span class="mb-ic">▤</span><span>Türler</span></a>' +
                '<a href="hesap.html" class="' + aktifMi('hesap.html').trim() + '"><span class="mb-ic">●</span><span>Hesap</span></a>' +
                '<a href="pro.html" class="ml-mb-pro' + aktifMi('pro.html') + '"><span class="mb-ic">✦</span><span>Pro</span></a>';
            document.body.appendChild(bar);
        }

        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
            navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
    else kur();
})();

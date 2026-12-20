// muzik-efekt.js — MusicLaby hafif akustik dalga & ekolayzer arka plan ambiyansi
(function () {
    'use strict';
    function kur() {
        if (document.querySelector('.ml-efekt-katman')) return;
        var katman = document.createElement('div');
        katman.className = 'ml-efekt-katman';
        katman.setAttribute('aria-hidden', 'true');
        katman.innerHTML =
            '<div class="ml-dalga ml-dalga-1"></div>' +
            '<div class="ml-dalga ml-dalga-2"></div>' +
            '<div class="ml-dalga ml-dalga-3"></div>' +
            '<div class="ml-ekolayzer">' +
                Array.from({ length: 12 }, function (_, i) {
                    var dur = (1.1 + ((i * 37) % 10) * 0.14).toFixed(2);
                    var del = (-((i * 23) % 10) * 0.18).toFixed(2);
                    return '<span class="ml-eq-bar" style="animation-duration:' + dur + 's;animation-delay:' + del + 's;"></span>';
                }).join('') +
            '</div>';
        document.body.insertBefore(katman, document.body.firstChild);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
    else kur();
})();

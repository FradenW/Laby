// muzik-efekt.js — MusicLaby gorunur muzik ambiyansi (vinil halkalari, yuzen notalar, ekolayzer)
(function () {
    'use strict';

    function kapaliMi() {
        try {
            return localStorage.getItem('musiclaby_efekt') === 'kapali';
        } catch (_) {
            return false;
        }
    }

    function kur() {
        if (kapaliMi()) return;
        if (document.querySelector('.ml-efekt-katman')) return;
        var katman = document.createElement('div');
        katman.className = 'ml-efekt-katman';
        katman.setAttribute('aria-hidden', 'true');

        var notalar = [
            { s: '♪', x: 9,  d: 14, del: -2  },
            { s: '♫', x: 22, d: 18, del: -9  },
            { s: '♪', x: 37, d: 16, del: -5  },
            { s: '♬', x: 54, d: 19, del: -13 },
            { s: '♫', x: 71, d: 15, del: -4  },
            { s: '♪', x: 86, d: 17, del: -11 },
            { s: '♫', x: 93, d: 20, del: -7  }
        ];

        var notaHtml = notalar.map(function (n) {
            return '<span class="ml-nota" style="left:' + n.x + '%;animation-duration:' + n.d + 's;animation-delay:' + n.del + 's;">' + n.s + '</span>';
        }).join('');

        var eqHtml = Array.from({ length: 14 }, function (_, i) {
            var dur = (1.05 + ((i * 37) % 10) * 0.13).toFixed(2);
            var del = (-((i * 23) % 10) * 0.16).toFixed(2);
            return '<span class="ml-eq-bar" style="animation-duration:' + dur + 's;animation-delay:' + del + 's;"></span>';
        }).join('');

        katman.innerHTML =
            '<div class="ml-vinil ml-vinil-1"></div>' +
            '<div class="ml-vinil ml-vinil-2"></div>' +
            notaHtml +
            '<div class="ml-ekolayzer">' + eqHtml + '</div>';

        document.body.insertBefore(katman, document.body.firstChild);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
    else kur();
})();

// kartlar.js — MusicLaby 1:1 HD kare album kartlari, sanatci/grup kartlari ve tum ogeler icin Listeye Ekle
(function () {
    'use strict';

    function kacis(s) {
        if (s === undefined || s === null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function kapakUrlAl(album) {
        if (!album) return '';
        if (typeof window.__labyOzelPosterAl === 'function') {
            var ozel = window.__labyOzelPosterAl(album.id);
            if (ozel) return ozel;
        }
        return album.afis || '';
    }

    function html(album) {
        if (!album || !album.id) return '';
        var url = 'album-detay.html?id=' + encodeURIComponent(album.id);
        var kapak = kapakUrlAl(album);
        var puan = album.imdb ? '<span class="ml-puan-rozet">★ ' + kacis(album.imdb) + '</span>' : '';
        var parcaBilgi = album.parcaSayisi ? (album.parcaSayisi + ' parça') : '';
        return (
            '<div class="movie-card" data-film-id="' + kacis(album.id) + '">' +
                '<a class="movie-card-link" href="' + url + '">' +
                    '<div class="movie-poster">' +
                        '<img src="' + kacis(kapak) + '" data-orig-src="' + kacis(album.afis || '') + '" alt="' + kacis(album.ad) + '" loading="lazy" decoding="async">' +
                        puan +
                    '</div>' +
                    '<div class="movie-info">' +
                        '<h3 class="movie-title">' + kacis(album.ad) + '</h3>' +
                        '<div class="ml-kart-sanatci">' + kacis(album.sanatci || '') + '</div>' +
                        '<div class="ml-kart-meta">' +
                            '<span>' + kacis(album.yil || '') + '</span>' +
                            '<span>' + kacis(parcaBilgi) + '</span>' +
                        '</div>' +
                    '</div>' +
                '</a>' +
                '<button type="button" class="cm-ekle" data-film-id="' + kacis(album.id) + '" data-film-ad="' + kacis(album.ad) + '" title="Listeye ekle" aria-label="Listeye ekle">＋</button>' +
            '</div>'
        );
    }

    function sanatciHtml(s) {
        if (!s || !s.id) return '';
        var tipEtiket = s.tip === 'grup' ? 'Grup' : 'Şarkıcı';
        var listeId = 'sanatci:' + s.id;
        return (
            '<div class="sanatci-kart" data-film-id="' + kacis(listeId) + '">' +
                '<a class="sanatci-kart-link" href="sanatci.html?id=' + encodeURIComponent(s.id) + '">' +
                    '<div class="sanatci-foto">' +
                        '<img src="' + kacis(s.foto || '') + '" alt="' + kacis(s.ad) + '" loading="lazy" decoding="async">' +
                    '</div>' +
                    '<h3 class="sanatci-ad">' + kacis(s.ad) + '</h3>' +
                    '<span class="sanatci-tur-hap">' + kacis(s.tur || tipEtiket) + '</span>' +
                    '<div class="sanatci-meta">' +
                        kacis(s.ulke || '') + (s.albumSayisi ? ' · ' + s.albumSayisi + ' albüm' : '') +
                    '</div>' +
                '</a>' +
                '<button type="button" class="cm-ekle" data-film-id="' + kacis(listeId) + '" data-film-ad="' + kacis(s.ad) + '" title="Listeye ekle" aria-label="Listeye ekle">＋</button>' +
            '</div>'
        );
    }

    // Tek noktadan tum album, sanatci, grup ve sarki Listeye Ekle (+) butonlarini calistir
    document.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('.cm-ekle[data-film-id], .ml-liste-ekle-btn[data-film-id]') : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        var fid = btn.getAttribute('data-film-id');
        var fad = btn.getAttribute('data-film-ad') || '';
        if (!fid) return;
        if (window.CM && typeof window.CM.listeSecimAc === 'function') {
            window.CM.listeSecimAc(fid, fad);
        }
    });

    function bagla(kap) {
        if (!kap) return;
        if (window.CM && typeof window.CM.kartButonlariniBagla === 'function') {
            window.CM.kartButonlariniBagla(kap);
        }
    }

    window.CMKart = {
        html: html,
        sanatciHtml: sanatciHtml,
        bagla: bagla,
    };
})();

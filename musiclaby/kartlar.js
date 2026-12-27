// kartlar.js — MusicLaby 1:1 HD kare album & sanatci kartlari (+ isareti yok; uzun basma / sag tik menusu kullanici.js tarafindan baglanir)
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
            '<div class="movie-card" data-film-id="' + kacis(album.id) + '" data-film-ad="' + kacis(album.ad) + '">' +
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
            '</div>'
        );
    }

    function sanatciHtml(s) {
        if (!s || !s.id) return '';
        var tipEtiket = s.tip === 'grup' ? 'Grup' : 'Müzisyen';
        var listeId = 'sanatci:' + s.id;
        return (
            '<div class="sanatci-kart" data-film-id="' + kacis(listeId) + '" data-film-ad="' + kacis(s.ad) + '">' +
                '<a class="sanatci-kart-link" href="' + kacis(s.href || ('sanatci.html?id=' + encodeURIComponent(s.id) + (s.grupId ? '&grup=' + encodeURIComponent(s.grupId) + '&ad=' + encodeURIComponent(s.ad) : ''))) + '">' +
                    '<div class="sanatci-foto">' +
                        '<img src="' + kacis(s.foto || '') + '" alt="' + kacis(s.ad) + '" loading="lazy" decoding="async">' +
                    '</div>' +
                    '<h3 class="sanatci-ad">' + kacis(s.ad) + '</h3>' +
                    '<span class="sanatci-tur-hap">' + kacis(s.tur || tipEtiket) + '</span>' +
                    '<div class="sanatci-meta">' +
                        kacis(s.grupAd ? s.grupAd : (s.ulke || '')) + (s.albumSayisi ? ' · ' + s.albumSayisi + ' albüm' : '') +
                    '</div>' +
                '</a>' +
            '</div>'
        );
    }

    // Detay sayfalarindaki "Listeye Ekle" butonlari (kartlar uzerinde + isareti yok)
    document.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('.ml-liste-ekle-btn[data-film-id]') : null;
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

    // ── Ortak "Dinledim" buton yonetimi (sarki, album, sanatci/grup) ──
    var dinlenenSet = new Set();
    var dinlenenYuklendi = false;
    var dinlenenYukleniyor = false;

    function dinledimButonGuncelle(btn, aktif) {
        btn.classList.toggle('aktif', !!aktif);
        btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
        var kisa = btn.getAttribute('data-kisa') === '1';
        if (kisa) {
            btn.textContent = '✓';
            btn.title = aktif ? 'Dinlediklerinden çıkar' : 'Dinledim olarak işaretle';
        } else {
            btn.textContent = aktif ? '✓ Dinlendi' : '✓ Dinledim';
        }
    }

    function tumDinledimButonlariniEsitle(kap) {
        var kok = kap || document;
        kok.querySelectorAll('.ml-dinledim-btn[data-film-id]').forEach(function (b) {
            var fid = b.getAttribute('data-film-id');
            dinledimButonGuncelle(b, dinlenenSet.has(fid));
        });
    }

    function dinlenenleriGetir() {
        if (dinlenenYukleniyor || !window.CM || !window.CM.jetonaSahip || !window.CM.jetonaSahip()) return;
        dinlenenYukleniyor = true;
        window.CM.api('/api/izlediklerim').then(function (r) {
            dinlenenYukleniyor = false;
            dinlenenYuklendi = true;
            dinlenenSet = new Set((r && Array.isArray(r.ids)) ? r.ids : []);
            tumDinledimButonlariniEsitle(document);
        }).catch(function () {
            dinlenenYukleniyor = false;
        });
    }

    document.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('.ml-dinledim-btn[data-film-id]') : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        var fid = btn.getAttribute('data-film-id');
        if (!fid) return;
        if (!window.CM || !window.CM.kullaniciAl || !window.CM.kullaniciAl()) {
            if (window.CM && window.CM.bildir) window.CM.bildir('Dinledim olarak işaretlemek için giriş yapmalısın', 'uyari');
            return;
        }
        btn.disabled = true;
        window.CM.api('/api/filmler/' + encodeURIComponent(fid) + '/izledim', { yontem: 'POST' })
            .then(function (r) {
                var aktif = !!(r && r.izlendi);
                if (aktif) dinlenenSet.add(fid);
                else dinlenenSet.delete(fid);
                document.querySelectorAll('.ml-dinledim-btn[data-film-id]').forEach(function (b) {
                    if (b.getAttribute('data-film-id') === fid) dinledimButonGuncelle(b, aktif);
                });
                var kul = window.CM.kullaniciAl();
                if (kul) {
                    kul.izlenenSayi = Number(r.adet) || 0;
                    if (r.avatar) kul.avatar = r.avatar;
                    if (window.CM.seritGuncelle) window.CM.seritGuncelle();
                }
                if (r.yeniAcilan && window.CMAvatar) {
                    var acAv = window.CMAvatar.coz ? window.CMAvatar.coz(r.yeniAcilan, null, kul && kul.cinsiyet) : (window.CMAvatar.HARITA && window.CMAvatar.HARITA[r.yeniAcilan]);
                    window.CM.bildir('Yeni karakter avatarı açıldı: ' + ((acAv && acAv.ad) || r.yeniAcilan) + '!', 'basari');
                } else if (aktif) {
                    window.CM.bildir('Dinlediklerine eklendi (' + (r.adet || 0) + ')', 'basari');
                } else {
                    window.CM.bildir('Dinlediklerinden çıkarıldı', 'uyari');
                }
                document.dispatchEvent(new CustomEvent('ml-dinledim-degisti', { detail: { id: fid, izlendi: aktif, adet: r.adet } }));
                btn.disabled = false;
            })
            .catch(function (err) {
                if (window.CM && window.CM.bildir) window.CM.bildir((err && err.message) || 'Dinledim işlemi başarısız', 'hata');
                btn.disabled = false;
            });
    });

    document.addEventListener('ml-dinledim-degisti', function (ev) {
        var d = ev && ev.detail;
        if (!d || !d.id) return;
        if (d.izlendi) dinlenenSet.add(d.id);
        else dinlenenSet.delete(d.id);
        document.querySelectorAll('.ml-dinledim-btn[data-film-id]').forEach(function (b) {
            if (b.getAttribute('data-film-id') === d.id) dinledimButonGuncelle(b, !!d.izlendi);
        });
    });

    function dinlenenBagla() {
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function (kul) {
                if (kul) {
                    if (!dinlenenYuklendi) dinlenenleriGetir();
                    else tumDinledimButonlariniEsitle(document);
                } else {
                    dinlenenSet.clear();
                    dinlenenYuklendi = false;
                    tumDinledimButonlariniEsitle(document);
                }
            });
        } else {
            setTimeout(dinlenenBagla, 150);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dinlenenBagla);
    else dinlenenBagla();

    function bagla(kap) {
        if (!kap) return;
        if (window.CM && typeof window.CM.kartButonlariniBagla === 'function') {
            window.CM.kartButonlariniBagla(kap);
        }
        tumDinledimButonlariniEsitle(kap);
    }

    window.CMKart = {
        html: html,
        sanatciHtml: sanatciHtml,
        bagla: bagla,
        dinledimEsitle: tumDinledimButonlariniEsitle,
    };
})();

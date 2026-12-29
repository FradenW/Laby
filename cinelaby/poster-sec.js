// poster-sec.js — Detay Sayfasi Alternatif Poster Secici (Alternatif yoksa buton hic gosterilmez!)
(function () {
    'use strict';

    var degistirBtn = null;
    var hazirPosterler = null;

    function kacis(s) {
        return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function proYetkiliMi() {
        var kul = window.CM && window.CM.kullaniciAl ? window.CM.kullaniciAl() : null;
        if (!kul) return false;
        if (kul.pro || kul.labyPro || kul.yonetici) return true;
        return !!(window.CineLabyPro && typeof window.CineLabyPro.proMu === 'function' && window.CineLabyPro.proMu());
    }

    function ozelAl(filmId) {
        return (typeof window.__labyOzelPosterAl === 'function' && window.__labyOzelPosterAl(filmId)) || null;
    }

    function butonMetniGuncelle() {
        if (!degistirBtn) return;
        var id = new URLSearchParams(location.search).get('id');
        var ozelVar = !!(id && ozelAl(id));
        var pro = proYetkiliMi();
        degistirBtn.innerHTML = (ozelVar ? '✦ Poster Değiştir' : 'Poster Değiştir') +
            (pro ? '' : ' <span class="ps-pro-etiket">PRO</span>');
    }

    function modalAc(filmId, liste) {
        if (!liste || liste.length <= 1) return;
        var arka = document.createElement('div');
        arka.className = 'ps-modal-arka';
        arka.setAttribute('role', 'dialog');
        arka.setAttribute('aria-modal', 'true');

        var pro = proYetkiliMi();
        var baslik = (document.getElementById('film-adi') && document.getElementById('film-adi').textContent) || 'Alternatif Posterler';
        var mevcutOzel = ozelAl(filmId);
        var seciliUrl = mevcutOzel || (liste[0] && liste[0].url);

        arka.innerHTML =
            '<div class="ps-modal">' +
                '<div class="ps-modal-ust">' +
                    '<h3>Alternatif Posterler <span class="ps-pro-etiket">PRO</span></h3>' +
                    '<button type="button" class="ps-kapat" aria-label="Kapat">✕</button>' +
                '</div>' +
                (!pro
                    ? '<div class="ps-pro-banner"><span>Alternatif poster seçmek Pro ve Laby Pro üyelerine özeldir (Tek site 140 TL/ay · Laby Pro 300 TL/ay).</span><a href="pro.html">Pro\'ya Geç →</a></div>'
                    : '') +
                '<div class="ps-govde"><div class="ps-izgara">' +
                    liste.map(function (p, i) {
                        var aktif = (p.url === seciliUrl) || (!mevcutOzel && p.varsayilan);
                        return (
                            '<button type="button" class="ps-oge' + (aktif ? ' secili' : '') + '" data-ps-idx="' + i + '" title="' + kacis(baslik) + '">' +
                                '<img src="' + kacis(p.url) + '" alt="' + kacis(p.etiket) + '" loading="lazy" onerror="var o=this.closest(\'.ps-oge\');if(o)o.remove();">' +
                                '<span class="ps-oge-etiket">' + (aktif ? '✓ Seçili' : kacis(p.etiket)) + '</span>' +
                            '</button>'
                        );
                    }).join('') +
                '</div></div>' +
            '</div>';

        function kapat() {
            if (arka.parentNode) arka.parentNode.removeChild(arka);
            document.removeEventListener('keydown', esc);
        }
        function esc(e) { if (e.key === 'Escape') kapat(); }
        arka.addEventListener('click', function (e) { if (e.target === arka) kapat(); });
        arka.querySelector('.ps-kapat').addEventListener('click', kapat);
        document.addEventListener('keydown', esc);
        document.body.appendChild(arka);

        arka.querySelectorAll('[data-ps-idx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var p = liste[parseInt(btn.getAttribute('data-ps-idx'), 10)];
                if (!p) return;
                if (!proYetkiliMi()) {
                    if (window.CM && window.CM.bildir) {
                        window.CM.bildir('Poster değiştirmek için Pro veya Laby Pro üyesi olmalısın', 'uyari');
                    }
                    return;
                }
                var istek = p.varsayilan
                    ? window.CM.api('/api/poster/' + encodeURIComponent(filmId), { yontem: 'DELETE' })
                    : window.CM.api('/api/poster/' + encodeURIComponent(filmId), { yontem: 'PUT', govde: { posterUrl: p.url } });

                istek.then(function () {
                    if (window.CM && typeof window.CM.ozelPosterGuncelle === 'function') {
                        window.CM.ozelPosterGuncelle(filmId, p.varsayilan ? null : p.url, p.url);
                    }
                    butonMetniGuncelle();
                    if (window.CM && window.CM.bildir) {
                        window.CM.bildir(p.varsayilan ? 'Varsayılan postere dönüldü' : 'Alternatif poster kaydedildi! Tüm sitede uygulanıyor.', 'basari');
                    }
                    kapat();
                }).catch(function (err) {
                    if (window.CM && window.CM.bildir) {
                        window.CM.bildir((err && err.hataKodu === 'pro_gerekli') ? 'Bu özellik Pro üyelerine özeldir' : 'Poster kaydedilemedi', 'hata');
                    }
                });
            });
        });
    }

    function baslat() {
        var afisAlan = document.querySelector('.film-afis-alani');
        var id = new URLSearchParams(location.search).get('id');
        if (!afisAlan || !id) return;

        // Sadece gercek alternatif posteri olan yapimlarda "Poster Degistir" butonunu goster!
        fetch('/api/poster/secenekler/' + encodeURIComponent(id))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (veri) {
                var liste = (veri && Array.isArray(veri.posterler)) ? veri.posterler : [];
                if (liste.length <= 1) return; // Alternatif yok -> buton hic konmaz!
                hazirPosterler = liste;
                if (document.getElementById('ps-degistir-btn')) return;
                degistirBtn = document.createElement('button');
                degistirBtn.type = 'button';
                degistirBtn.id = 'ps-degistir-btn';
                degistirBtn.className = 'ps-degistir-btn';
                butonMetniGuncelle();
                degistirBtn.addEventListener('click', function () { modalAc(id, hazirPosterler); });
                afisAlan.appendChild(degistirBtn);
            })
            .catch(function () {});

        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function () { butonMetniGuncelle(); });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', baslat);
    } else {
        baslat();
    }
})();

// poster-sec.js — Sifir-Yuk Pro Alternatif Poster Secici (Letterboxd tarzi)
(function () {
    'use strict';

    var DEPO_KEY = 'laby_ozel_posterler_v1';
    var OTURUM_KEY = 'laby_poster_cekildi_v1';
    var harita = {};
    var gozlemci = null;

    function depoOku() {
        try { var h = localStorage.getItem(DEPO_KEY); return h ? JSON.parse(h) : {}; }
        catch (_) { return {}; }
    }
    function depoYaz(obj) {
        try { localStorage.setItem(DEPO_KEY, JSON.stringify(obj || {})); } catch (_) {}
    }

    harita = depoOku();

    function proYetkiliMi() {
        var kul = window.CM && window.CM.kullaniciAl ? window.CM.kullaniciAl() : null;
        if (!kul) return false;
        if (kul.pro || kul.labyPro || kul.yonetici) return true;
        return !!(window.CineLabyPro && typeof window.CineLabyPro.proMu === 'function' && window.CineLabyPro.proMu());
    }

    function ogeyeUygula(el) {
        if (!el || el.nodeType !== 1) return;
        var fid = el.getAttribute && el.getAttribute('data-film-id');
        if (fid && harita[fid]) {
            var img = el.tagName === 'IMG' ? el : el.querySelector('img');
            if (img && img.getAttribute('src') !== harita[fid]) {
                img.removeAttribute('srcset');
                img.removeAttribute('sizes');
                img.src = harita[fid];
            }
        }
        if (el.querySelectorAll) {
            el.querySelectorAll('[data-film-id]').forEach(function (c) {
                var id = c.getAttribute('data-film-id');
                if (!id || !harita[id]) return;
                var im = c.tagName === 'IMG' ? c : c.querySelector('img');
                if (im && im.getAttribute('src') !== harita[id]) {
                    im.removeAttribute('srcset');
                    im.removeAttribute('sizes');
                    im.src = harita[id];
                }
            });
        }
    }

    function gozlemciYonet() {
        var ozelVar = Object.keys(harita).length > 0;
        if (!ozelVar) {
            if (gozlemci) { gozlemci.disconnect(); gozlemci = null; }
            return;
        }
        if (gozlemci || !window.MutationObserver) return;
        gozlemci = new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var eklenen = muts[i].addedNodes;
                for (var j = 0; j < eklenen.length; j++) ogeyeUygula(eklenen[j]);
            }
        });
        gozlemci.observe(document.body, { childList: true, subtree: true });
    }

    function tumPosterlereUygula() {
        if (!Object.keys(harita).length) { gozlemciYonet(); return; }

        var detayId = new URLSearchParams(location.search).get('id');
        if (detayId && harita[detayId]) {
            var dImg = document.getElementById('film-afis');
            if (dImg && dImg.getAttribute('src') !== harita[detayId]) {
                dImg.removeAttribute('srcset');
                dImg.removeAttribute('sizes');
                dImg.src = harita[detayId];
            }
        }

        ogeyeUygula(document.body);
        gozlemciYonet();
    }

    function kullaniciPosterleriniCek(kul) {
        if (!kul) {
            harita = {};
            depoYaz({});
            try { sessionStorage.removeItem(OTURUM_KEY); } catch (_) {}
            gozlemciYonet();
            return;
        }
        // Pro degilse gereksiz API istegi atma
        if (!kul.pro && !kul.labyPro && !kul.yonetici) return;
        // Bu oturumda bu kullanici icin zaten cekildiyse tekrar ag istegi atma!
        try {
            if (sessionStorage.getItem(OTURUM_KEY) === String(kul.id)) return;
        } catch (_) {}
        if (!window.CM || typeof window.CM.api !== 'function') return;

        window.CM.api('/api/poster/benim').then(function (r) {
            if (r && r.posterler && typeof r.posterler === 'object') {
                harita = r.posterler;
                depoYaz(harita);
                try { sessionStorage.setItem(OTURUM_KEY, String(kul.id)); } catch (_) {}
                tumPosterlereUygula();
                butonMetniGuncelle();
            }
        }).catch(function () {});
    }

    function kacis(s) {
        return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    var degistirBtn = null;
    function butonMetniGuncelle() {
        if (!degistirBtn) return;
        var id = new URLSearchParams(location.search).get('id');
        var ozelVar = !!(id && harita[id]);
        var pro = proYetkiliMi();
        degistirBtn.innerHTML = (ozelVar ? '✦ Poster Değiştir' : 'Poster Değiştir') +
            (pro ? '' : ' <span class="ps-pro-etiket">PRO</span>');
    }

    function modalAc(filmId) {
        var arka = document.createElement('div');
        arka.className = 'ps-modal-arka';
        arka.setAttribute('role', 'dialog');
        arka.setAttribute('aria-modal', 'true');

        var pro = proYetkiliMi();
        var baslik = (document.getElementById('film-adi') && document.getElementById('film-adi').textContent) || 'Alternatif Posterler';

        arka.innerHTML =
            '<div class="ps-modal">' +
                '<div class="ps-modal-ust">' +
                    '<h3>Alternatif Posterler <span class="ps-pro-etiket">PRO</span></h3>' +
                    '<button type="button" class="ps-kapat" aria-label="Kapat">✕</button>' +
                '</div>' +
                (!pro
                    ? '<div class="ps-pro-banner"><span>Alternatif poster seçmek Pro ve Laby Pro üyelerine özeldir (Tek site 140 TL/ay · Laby Pro 300 TL/ay).</span><a href="pro.html">Pro\'ya Geç →</a></div>'
                    : '') +
                '<div class="ps-govde"><p style="margin:0;color:#9ba4b0;text-align:center;">Resmi alternatif posterler yükleniyor…</p></div>' +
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

        fetch('/api/poster/secenekler/' + encodeURIComponent(filmId))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (veri) {
                var govde = arka.querySelector('.ps-govde');
                var liste = (veri && veri.posterler) || [];
                if (!liste.length) {
                    govde.innerHTML = '<p style="margin:0;color:#9ba4b0;text-align:center;">Bu yapım için alternatif poster bulunamadı.</p>';
                    return;
                }
                var seciliUrl = harita[filmId] || (liste[0] && liste[0].url);
                govde.innerHTML = '<div class="ps-izgara">' + liste.map(function (p, i) {
                    var aktif = (p.url === seciliUrl) || (!harita[filmId] && p.varsayilan);
                    return (
                        '<button type="button" class="ps-oge' + (aktif ? ' secili' : '') + '" data-ps-idx="' + i + '" title="' + kacis(baslik) + '">' +
                            '<img src="' + kacis(p.url) + '" alt="' + kacis(p.etiket) + '" loading="lazy" onerror="var o=this.closest(\'.ps-oge\');if(o)o.remove();">' +
                            '<span class="ps-oge-etiket">' + (aktif ? '✓ Seçili' : kacis(p.etiket)) + '</span>' +
                        '</button>'
                    );
                }).join('') + '</div>';

                govde.querySelectorAll('[data-ps-idx]').forEach(function (btn) {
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
                            if (p.varsayilan) {
                                delete harita[filmId];
                                var dImg = document.getElementById('film-afis');
                                if (dImg) { dImg.removeAttribute('srcset'); dImg.src = p.url; }
                            } else {
                                harita[filmId] = p.url;
                            }
                            depoYaz(harita);
                            tumPosterlereUygula();
                            butonMetniGuncelle();
                            if (window.CM && window.CM.bildir) {
                                window.CM.bildir(p.varsayilan ? 'Varsayılan postere dönüldü' : 'Alternatif poster kaydedildi!', 'basari');
                            }
                            kapat();
                        }).catch(function (err) {
                            if (window.CM && window.CM.bildir) {
                                window.CM.bildir((err && err.hataKodu === 'pro_gerekli') ? 'Bu özellik Pro üyelerine özeldir' : 'Poster kaydedilemedi', 'hata');
                            }
                        });
                    });
                });
            })
            .catch(function () {
                var govde = arka.querySelector('.ps-govde');
                if (govde) govde.innerHTML = '<p style="margin:0;color:#fca5a5;text-align:center;">Poster seçenekleri alınamadı.</p>';
            });
    }

    function detayButonuKur() {
        var afisAlan = document.querySelector('.film-afis-alani');
        var id = new URLSearchParams(location.search).get('id');
        if (!afisAlan || !id || document.getElementById('ps-degistir-btn')) return;

        degistirBtn = document.createElement('button');
        degistirBtn.type = 'button';
        degistirBtn.id = 'ps-degistir-btn';
        degistirBtn.className = 'ps-degistir-btn';
        butonMetniGuncelle();
        degistirBtn.addEventListener('click', function () { modalAc(id); });
        afisAlan.appendChild(degistirBtn);
    }

    function baslat() {
        detayButonuKur();
        tumPosterlereUygula();

        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            window.CM.kullaniciDinle(function (kul) {
                kullaniciPosterleriniCek(kul);
                butonMetniGuncelle();
            });
        }
    }

    window.LabyPoster = {
        uygula: tumPosterlereUygula,
        al: function (filmId) { return harita[filmId] || null; },
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', baslat);
    } else {
        baslat();
    }
})();

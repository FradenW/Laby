// kullanici.js — Hesap seridi, giris/kayit, liste secim modali
//
// NE YAPAR:
//   - Sayfanin sag ustune "hesap seridi" ekler (Giris Yap / kullanici adi)
//   - Jetonu localStorage'da tutar, /api/ben ile dogrular
//   - Film kartlarindaki "listeye ekle" butonunu listelere baglar
//   - Liste secim modalini acar (film-detay.js'teki buyut() kalibiyla)
//
// HER SAYFAYA EKLENIR: 7 sayfanin <body> sonuna, sayfanin KENDI script
// blogundan SONRA eklenir. Ortak header olmadigi icin arayuzu bu dosya
// kendisi olusturur — sayfa HTML'lerine dokunulmaz.
//
// GUVENLIK: Kullanici verisi (liste adi, aciklama, kullanici adi) DOM'a
// YALNIZCA textContent ile yazilir. innerHTML kullanilmaz — kullanici
// adini "<img onerror=...>" gibi yazip kod calistirmasin.

(function () {
    'use strict';

    // ══════════════════════════════════════════════════════════════════════
    //  API ADRESI — yapilandirilabilir
    //  Web'de (sunucudan servis edilirken) bos string: ayni origin, CORS yok.
    //  Live Server'da gelistirme yaparken localStorage.cinemaze_api ile
    //  http://localhost:3000 adresine yonlendirilir.
    //  Capacitor (Play Store) surumunde native katman CINEMAZE_API global
    //  degiskenini enjekte eder — kodda DEGISIKLIK GEREKMEZ.
    // ══════════════════════════════════════════════════════════════════════
    function apiAdresi() {
        if (window.CINEMAZE_API) return String(window.CINEMAZE_API).replace(/\/$/, '');
        var meta = document.querySelector('meta[name="cinemaze-api"]');
        if (meta && meta.content) return meta.content.replace(/\/$/, '');
        try {
            var ls = localStorage.getItem('cinemaze_api');
            if (ls) return String(ls).replace(/\/$/, '');
        } catch (_) {}
        // file:// altinda (Capacitor paketi) sunucu adresi sabit olmali
        if (location.protocol === 'file:') return 'https://musiclaby.onrender.com';
        return '';   // ayni origin
    }

    var API = apiAdresi();
    var JETON_ANAHTARI = 'cinemaze_jeton';

    // ── Jeton okuma/yazma ───────────────────────────────────────────────
    function jetonAl() {
        try { return localStorage.getItem(JETON_ANAHTARI) || null; } catch (_) { return null; }
    }
    function jetonYaz(t) {
        try { localStorage.setItem(JETON_ANAHTARI, t); } catch (_) {}
    }
    function jetonSil() {
        try { localStorage.removeItem(JETON_ANAHTARI); } catch (_) {}
    }

    // ── Durum ───────────────────────────────────────────────────────────
    var kullanici = null;      // {id, kadi} veya null
    var listelerOnbellek = null;  // liste secim modalini her acilista yeniden cekmemek icin

    // ══════════════════════════════════════════════════════════════════════
    //  DOM YARDIMCILARI — tum kullanici metni buradan gecer
    // ══════════════════════════════════════════════════════════════════════
    function cmEleman(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    // ══════════════════════════════════════════════════════════════════════
    //  API CAGRILARI
    // ══════════════════════════════════════════════════════════════════════
    function api(yol, secenekler) {
        secenekler = secenekler || {};
        var basliklar = { 'Content-Type': 'application/json' };
        var t = jetonAl();
        if (t && secenekler.kimlik !== false) basliklar['Authorization'] = 'Bearer ' + t;

        return fetch(API + yol, {
            method: secenekler.yontem || 'GET',
            headers: basliklar,
            body: secenekler.govde ? JSON.stringify(secenekler.govde) : undefined,
        }).then(function (yanit) {
            return yanit.json().catch(function () { return {}; }).then(function (govde) {
                if (!yanit.ok) {
                    var hata = new Error(govde.hata || ('HTTP ' + yanit.status));
                    hata.kod = yanit.status;
                    hata.hataKodu = govde.hata;
                    throw hata;
                }
                return govde;
            });
        });
    }

    // ══════════════════════════════════════════════════════════════════════
    //  HESAP SERIDI
    //  z-index 10002: efekt katmanlari 9996-9999, film-detay lightbox 10000.
    // ══════════════════════════════════════════════════════════════════════
    var serit = null, seritMenu = null;

    function seritKur() {
        if (serit) return;
        serit = cmEleman('div', 'cm-serit');
        serit.setAttribute('aria-label', 'Hesap');

        var dugme = cmEleman('button', 'cm-serit-dugme');
        dugme.type = 'button';
        serit.appendChild(dugme);

        seritMenu = cmEleman('div', 'cm-serit-menu');
        seritMenu.style.display = 'none';
        serit.appendChild(seritMenu);

        dugme.addEventListener('click', function (e) {
            e.stopPropagation();
            seritMenu.style.display = seritMenu.style.display === 'none' ? 'block' : 'none';
        });
        document.addEventListener('click', function () {
            if (seritMenu) seritMenu.style.display = 'none';
        });

        // Şerit normalde body'ye eklenir ve CSS'te `position: fixed` ile
        // sağ üste yapışır. ANA SAYFADA ise header'ın içine girer — orada
        // zaten logo ve arama var, şeridin ayrıca yüzen bir kutu olması
        // karmaşa yaratırdı.
        //
        // NEDEN BURADA KONTROL: kullanici.js 10 sayfada yükleniyor; header
        // yalnızca index.html'de var. Kap varsa header'a, yoksa eski
        // davranışla body'ye eklenir. Böylece diğer sayfalar etkilenmez.
        var kap = document.getElementById('cm-header-hesap');
        if (kap) {
            kap.appendChild(serit);
            serit.classList.add('cm-serit-header');
        } else {
            document.body.appendChild(serit);
        }

        seritGuncelle();
    }

    function seritGuncelle() {
        if (!serit) return;
        var dugme = serit.querySelector('.cm-serit-dugme');
        var menu = seritMenu;
        menu.innerHTML = '';

        if (kullanici) {
            try { if (kullanici.cinsiyet) localStorage.setItem('laby_cinsiyet', kullanici.cinsiyet); } catch (_) {}
            // Evrimlesen karakter avatari (avatar.js); henuz yuklenmediyse varsayilan ikon.
            dugme.textContent = '';
            if (window.CMAvatar && typeof window.CMAvatar.svgHtml === 'function') {
                dugme.innerHTML = window.CMAvatar.svgHtml(kullanici, 18) + ' ';
            } else if (window.CMIkon) {
                dugme.innerHTML = CMIkon.html('kullanici', 16) + ' ';
            }
            dugme.appendChild(document.createTextNode(kullanici.kadi));
            if (kullanici.level) {
                var lvlHap = cmEleman('span', 'cm-lvl-hap', 'Lv. ' + kullanici.level);
                lvlHap.title = 'Seviye ' + kullanici.level + (kullanici.levelAd ? ' · ' + kullanici.levelAd : '') + ' (' + (kullanici.xp || 0) + ' XP)';
                dugme.appendChild(lvlHap);
            }
            dugme.classList.add('cm-girisli');

            // ── Pro rozeti (12 Ekim 2026) ──────────────────────────────
            // Kullanici adinin yanindaki isaret. Rozet secimi pro.html'de;
            // pro-uygula.js CineLabyPro.rozet() ile sunar. Pro degilse
            // hicbir sey eklenmez.
            //
            // ⚠️ ÇİZGİ SVG, EMOJİ DEĞİL. Emoji her işletim sisteminde farklı
            // çiziliyor ve sitenin çizgi dilini tutmuyordu; kullanıcı haklı
            // olarak "berbat" dedi (12 Ekim 2026). Rozetler artık 24×24
            // viewBox çizgi ikonlar — currentColor ile tema aksanını alır.
            if (window.CineLabyPro && window.CineLabyPro.proMu()) {
                var rozetId = window.CineLabyPro.rozet();
                var rz = rozetSvgOlustur(rozetId, kullanici.cinsiyet);
                if (rz) dugme.appendChild(rz);
                // ── Ad parlamasi (12 Ekim 2026) ──────────────────────────
                // Secilen rozetin RENGI adin parlamasinda da kullanilir:
                // sari efekt -> yildiz ikonu ikisi de sari parlar.
                rozetShaderYaz(dugme, rozetId);
            } else {
                dugme.classList.remove('cm-pro-isim');
            }

            if (kullanici.levelAd) {
                var unv = cmEleman('div', 'cm-menu-unvan', (kullanici.cinsiyet === 'kadin' ? '♀ ' : (kullanici.cinsiyet === 'erkek' ? '♂ ' : '✦ ')) + kullanici.levelAd);
                unv.style.cssText = 'padding:7px 12px 6px;font-size:0.74rem;font-weight:800;color:var(--aksan,#d9a441);border-bottom:1px solid rgba(255,255,255,0.08);letter-spacing:0.02em;';
                menu.appendChild(unv);
            }
            menu.appendChild(menuSatiri('Günün Quizi', 'quiz.html'));
            menu.appendChild(menuSatiri('Avatarım & Ödüller', 'hesap.html?sekme=avatar'));
            menu.appendChild(menuSatiri('Dinlediklerim', 'hesap.html?sekme=izlediklerim'));
            menu.appendChild(menuSatiri('Listelerim', 'hesap.html?sekme=listelerim'));
            menu.appendChild(menuSatiri('Keşfet', 'kesfet.html'));
            menu.appendChild(menuSatiri('MusicLaby Pro ✦', 'pro.html'));

            var cik = cmEleman('button', 'cm-menu-cikis', 'Çıkış Yap');
            cik.type = 'button';
            cik.addEventListener('click', function (e) {
                e.stopPropagation();
                cikisYap();
            });
            menu.appendChild(cik);
        } else {
            dugme.textContent = 'Giriş Yap';
            dugme.classList.remove('cm-girisli');

            menu.appendChild(menuSatiri('Giriş Yap', 'hesap.html?sekme=giris'));
            menu.appendChild(menuSatiri('Kayıt Ol', 'hesap.html?sekme=kayit'));
            menu.appendChild(menuSatiri('Keşfet', 'kesfet.html'));
        }
    }

    function menuSatiri(metin, adres) {
        var a = cmEleman('a', 'cm-menu-satir', metin);
        a.href = adres;
        return a;
    }

    // ── Rozet: TEK KAYNAK rozet.js ──────────────────────────────────────────
    // Ikon yollari + renkler artik orada tanimli (Rozet.YOLLAR/RENKLER).
    // Eski kopyalar KALDIRILDI (12 Ekim 2026) — uc ayri tanim birbirinden
    // sapiyordu. rozet.js yuklenmemisse (tek basina test) sessizce atla.
    function rozetSvgOlustur(rozetId, cinsiyet) {
        if (window.Rozet && typeof window.Rozet.svg === 'function') {
            return window.Rozet.svg(rozetId, 14, cinsiyet);
        }
        return null;
    }

    // ── Rozet rengi -> ad parlamasi ────────────────────────────────────────
    // Dugmeye --rz-renk / --rz-isik yazilir; CSS nefes animasyonu bunlari
    // okur. Rozet yoksa parlayan isim de yok.
    function rozetShaderYaz(dugme, rozetId) {
        var R = window.Rozet;
        var renk = (R && R.renkAl) ? R.renkAl(rozetId) : (R && R.RENKLER ? R.RENKLER[rozetId] : null);
        if (!renk) {
            dugme.classList.remove('cm-pro-isim');
            return;
        }
        dugme.classList.add('cm-pro-isim');
        dugme.style.setProperty('--rz-renk', renk[0]);
        dugme.style.setProperty('--rz-isik', renk[1]);
        var stil = (R && R.stilAl) ? R.stilAl(rozetId) : null;
        if (stil) {
            dugme.style.setProperty('--rz-font', stil.font);
            dugme.style.setProperty('--rz-harf', stil.harf);
            dugme.style.setProperty('--rz-stil', stil.stil);
        }
    }

    function cikisYap() {
        jetonSil();
        kullanici = null;
        listelerOnbellek = null;
        // Cikis: Pro bayragi GERCEKTEN silinir (baska hesap acinca kalinti
        // kalmasin). Sunucu `false` donunce degil, YALNIZCA burada silinir.
        try { localStorage.removeItem('laby_cinsiyet'); } catch (_) {}
        proBayraginiTemizle();
        seritGuncelle();
        // Film detay sayfasindaki "Listeye Ekle" butonunu guncelle
        filmAksiyonGuncelle();
        kullaniciDegistiBildir();
        // Hesap sayfasindaysak sekmeyi yenile
        if (typeof window.cmHesapYenile === 'function') window.cmHesapYenile();
    }

    // ══════════════════════════════════════════════════════════════════════
    //  KUCUK BILDIRIM (toast)
    // ══════════════════════════════════════════════════════════════════════
    function bildir(metin, tur) {
        var k = cmEleman('div', 'cm-toast' + (tur ? ' cm-toast-' + tur : ''), metin);
        document.body.appendChild(k);
        requestAnimationFrame(function () { k.classList.add('acik'); });
        setTimeout(function () {
            k.classList.remove('acik');
            setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, 300);
        }, 2600);
    }

    // ══════════════════════════════════════════════════════════════════════
    //  LISTE SECIM MODALI
    //  Kalip film-detay.js:244-276 buyut() fonksiyonundan alindi:
    //  body'ye ekle -> rAF ile .acik -> ESC/dis tikla kapat -> 300ms sonra sil
    // ══════════════════════════════════════════════════════════════════════
    var modalAcik = null;

    function modalKapat() {
        if (!modalAcik) return;
        var k = modalAcik;
        modalAcik = null;
        k.classList.remove('acik');
        // Alt bar geri gelsin (modal acilirken gizlenmisti)
        document.body.classList.remove('cm-modal-acik');
        setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, 300);
        document.removeEventListener('keydown', escKapat);
    }

    function escKapat(e) {
        if (e.key === 'Escape') modalKapat();
    }

    // filmId: eklenecek film, filmAd: baslikta gosterilecek ad
    function listeSecimAc(filmId, filmAd) {
        if (!kullanici) {
            bildir('Listeye eklemek için giriş yapmalısın', 'uyari');
            setTimeout(function () {
                window.location.href = 'hesap.html?sekme=giris&don=' +
                    encodeURIComponent(location.pathname.split('/').pop() + location.search);
            }, 900);
            return;
        }

        var katman = cmEleman('div', 'cm-modal');
        katman.setAttribute('role', 'dialog');

        var kutu = cmEleman('div', 'cm-modal-kutu');

        kutu.appendChild(cmEleman('h3', 'cm-modal-baslik', 'Listeye Ekle'));
        var alt = cmEleman('p', 'cm-modal-alt', filmAd || '');
        kutu.appendChild(alt);

        var listeKap = cmEleman('div', 'cm-modal-liste');
        listeKap.appendChild(cmEleman('p', 'cm-yukleniyor', 'Yükleniyor…'));
        kutu.appendChild(listeKap);

        var kapat = cmEleman('button', 'cm-modal-kapat');
        if (window.CMIkon) kapat.innerHTML = CMIkon.html('capraz', 16);
        else kapat.textContent = '✕';   // ikon seti yoksa eski davranis
        kapat.type = 'button';
        kapat.setAttribute('aria-label', 'Kapat');
        kapat.addEventListener('click', modalKapat);
        kutu.appendChild(kapat);

        katman.appendChild(kutu);
        katman.addEventListener('click', function (e) {
            if (e.target === katman) modalKapat();
        });
        document.addEventListener('keydown', escKapat);

        document.body.appendChild(katman);
        modalAcik = katman;
        // Alt bar modal acikken gizlenir (CSS kurali bu sinifa bagli)
        document.body.classList.add('cm-modal-acik');
        requestAnimationFrame(function () { katman.classList.add('acik'); });

        listeleriYukle(listeKap, filmId);
    }

    var listelerIstek = null;
    function listelerimiAl() {
        if (!kullanici) return Promise.resolve([]);
        if (listelerOnbellek) return Promise.resolve(listelerOnbellek);
        if (!listelerIstek) {
            listelerIstek = api('/api/listelerim')
                .then(function (sonuc) {
                    listelerOnbellek = (sonuc.listeler || []).filter(function (l) { return l; });
                    listelerIstek = null;
                    return listelerOnbellek;
                })
                .catch(function (err) {
                    listelerIstek = null;
                    throw err;
                });
        }
        return listelerIstek;
    }

    function ekliListeleriBul(listeler, filmId) {
        return (listeler || []).filter(function (l) {
            return l && Array.isArray(l.film_idleri) && l.film_idleri.indexOf(filmId) >= 0;
        });
    }

    function listeleriYukle(kap, filmId) {
        kap.innerHTML = '';

        var islem = listelerOnbellek
            ? Promise.resolve({ listeler: listelerOnbellek })
            : api('/api/listelerim');

        islem.then(function (sonuc) {
            var listeler = (sonuc.listeler || []).filter(function (l) { return l; });
            listelerOnbellek = listeler;
            kap.innerHTML = '';

            if (!listeler.length) {
                kap.appendChild(cmEleman('p', 'cm-bos', 'Henüz listen yok. Aşağıdan oluştur.'));
            }

            listeler.forEach(function (l) {
                var zatenEkli = Array.isArray(l.film_idleri) && l.film_idleri.indexOf(filmId) >= 0;
                var satir = cmEleman('button', 'cm-liste-satir' + (zatenEkli ? ' cm-liste-ekli' : ''));
                satir.type = 'button';

                var ad = cmEleman('span', 'cm-liste-ad', l.ad);
                satir.appendChild(ad);

                var sag = cmEleman('span', 'cm-liste-sag');
                if (zatenEkli) {
                    sag.appendChild(cmEleman('span', 'cm-liste-ekli-rozet', '✓ Eklendi'));
                } else if (l.gizli) {
                    sag.appendChild(cmEleman('span', 'cm-rozet', 'gizli'));
                }
                sag.appendChild(cmFilmSayisi(l.film_sayisi));
                satir.appendChild(sag);

                if (zatenEkli) {
                    satir.disabled = true;
                    satir.setAttribute('aria-disabled', 'true');
                    satir.title = 'Bu albüm zaten bu listede';
                } else {
                    satir.addEventListener('click', function (e) {
                        e.stopPropagation();
                        filmeEkle(l.id, filmId, satir);
                    });
                }

                kap.appendChild(satir);
            });

            // Yeni liste olusturma formu
            var yeniKap = cmEleman('div', 'cm-yeni-liste');
            var giris = cmEleman('input', 'cm-girdi');
            giris.type = 'text';
            giris.placeholder = 'Yeni liste adı…';
            giris.maxLength = 120;
            yeniKap.appendChild(giris);

            var ekle = cmEleman('button', 'cm-kucuk-buton', 'Oluştur');
            ekle.type = 'button';
            ekle.addEventListener('click', function (e) {
                e.stopPropagation();
                yeniListeOlustur(giris.value, kap, filmId, giris);
            });
            yeniKap.appendChild(ekle);

            giris.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    yeniListeOlustur(giris.value, kap, filmId, giris);
                }
            });

            kap.appendChild(yeniKap);
        }).catch(function (e) {
            kap.innerHTML = '';
            kap.appendChild(cmEleman('p', 'cm-hata', 'Listeler yüklenemedi: ' + (e.message || '')));
        });
    }

    function cmFilmSayisi(n) {
        return cmEleman('span', 'cm-sayi', (n || 0) + ' albüm');
    }

    function filmeEkle(listeId, filmId, satir) {
        satir.disabled = true;
        api('/api/listeler/' + listeId + '/filmler', {
            yontem: 'POST',
            govde: { film_id: filmId },
        }).then(function () {
            bildir('Listeye eklendi', 'basari');
            listelerOnbellek = null;   // sayilar degisti
            modalKapat();
            filmAksiyonGuncelle();
            if (acikMenu && typeof acikMenu._listeleriYenile === 'function') {
                acikMenu._listeleriYenile();
            }
        }).catch(function (e) {
            satir.disabled = false;
            if (e.hataKodu === 'film_zaten_listede') {
                bildir('Bu albüm zaten listede', 'uyari');
            } else if (e.kod === 401) {
                bildir('Oturum süresi doldu, tekrar giriş yap', 'uyari');
                cikisYap();
            } else {
                bildir('Eklenemedi: ' + (e.message || ''), 'hata');
            }
        });
    }

    function yeniListeOlustur(ad, kap, filmId, giris) {
        ad = (ad || '').trim();
        if (!ad) { bildir('Liste adı boş olamaz', 'uyari'); return; }

        giris.disabled = true;
        api('/api/listeler', { yontem: 'POST', govde: { ad: ad, gizli: false } })
            .then(function (sonuc) {
                listelerOnbellek = null;
                giris.value = '';
                giris.disabled = false;
                bildir('"' + ad + '" oluşturuldu', 'basari');
                // Yeni liste acildi: filmi dogrudan ona ekle
                if (filmId && sonuc.liste) {
                    filmeEkle(sonuc.liste.id, filmId, kap);
                } else {
                    listeleriYukle(kap, filmId);
                }
            })
            .catch(function (e) {
                giris.disabled = false;
                var mesajlar = {
                    liste_siniri: 'Liste sınırına ulaştın (50)',
                    ad_uzun: 'Liste adı çok uzun (en fazla 120 karakter)',
                };
                bildir(mesajlar[e.hataKodu] || ('Oluşturulamadı: ' + (e.message || '')), 'hata');
            });
    }

    // ══════════════════════════════════════════════════════════════════════
    //  FILM KARTLARINDAKI "+" BUTONU
    //  kartlar.js tarafindan uretilen butonlara baglanir.
    // ══════════════════════════════════════════════════════════════════════
    // ══════════════════════════════════════════════════════════════════════
    //  UZUN BASMA MENUSU — karta basili tutunca acilir
    //
    //  Kullanici istegi: "filmlerin uzerindeki ekleme ikonunu kaldiralim,
    //  kaba duruyor. Isteyen afise uzun tiklayarak secenekler menusu acsin
    //  ve ordan listeye ekleyebilsin."
    //
    //  NEDEN UZUN BASMA: Kart kosesindeki "＋" dugmesi her afisin uzerinde
    //  duruyordu ve gorseli kirletiyordu. Uzun basma, gorsel alani temiz
    //  tutar; islem isteyene gorunur.
    //
    //  NASIL CALISIR:
    //    - Dokunmatik: 500ms basili tutunca menu acilir. Parmak kaydirirsa
    //      (10px'den fazla) iptal edilir — boylece sayfayi kaydirirken
    //      yanlislikla menu acilmaz.
    //    - Fare (masaustu): sag tik ile de acilir; ayrica 500ms basili
    //      tutma yine calisir (kullanici isterse).
    //
    //  ERISILEBILIRLIK: Menuye klavye ile erisilemez cunku odaklanabilir
    //  bir tetikleyici yok. Bu bilincli bir odun: kullanici gorsel sade-
    //  lik istedi. Masaustunde sag tik alternatifi var; mobilde ekran
    //  okuyucular icin kartin kendisi zaten film detayina goturur.
    // ══════════════════════════════════════════════════════════════════════

    var UZUN_BASMA_MS = 480;    // dengeli basili tutma suresi (ne cok hassas ne cok zor)
    var KAYDIRMA_TOLERANS = 14; // parmak mikro titremesine izin verir, gercek kaydirmada iptal eder

    var basmaZamanlayici = null;
    var baslangicX = 0, baslangicY = 0;
    // Kaydirma sirasinda yanlislikla uzun basma menusu acilmasini kesin olarak engelle
    var __ubSonKaydirma = 0;
    function __ubTumZamanlayicilariIptalEt() {
        __ubSonKaydirma = Date.now();
        if (basmaZamanlayici) { clearTimeout(basmaZamanlayici); basmaZamanlayici = null; }
        if (typeof __ubFareZaman !== 'undefined' && __ubFareZaman) { clearTimeout(__ubFareZaman); __ubFareZaman = null; }
    }
    window.addEventListener('scroll', __ubTumZamanlayicilariIptalEt, { passive: true, capture: true });
    window.addEventListener('wheel', __ubTumZamanlayicilariIptalEt, { passive: true, capture: true });
    window.addEventListener('touchcancel', __ubTumZamanlayicilariIptalEt, { passive: true, capture: true });

    var acikMenu = null;

    function menuKapat() {
        if (acikMenu && acikMenu.parentNode) acikMenu.parentNode.removeChild(acikMenu);
        acikMenu = null;
    }

    function menuAc(kart, x, y) {
        menuKapat();

        var filmId = kart.getAttribute('data-film-id');
        if (!filmId) {
            var aEl = kart.getAttribute('href') ? kart : (kart.querySelector && kart.querySelector('a[href*="id="]'));
            var href = (aEl && aEl.getAttribute('href')) || '';
            var hm = href.match(/[?&]id=([^&]+)/);
            if (hm) {
                var hamId = decodeURIComponent(hm[1]);
                filmId = href.indexOf('sanatci.html') >= 0 && hamId.indexOf('sanatci:') !== 0 ? ('sanatci:' + hamId) : hamId;
            }
        }
        var filmAd = kart.getAttribute('data-film-ad') || kart.getAttribute('data-track-ad') || kart.getAttribute('title') || '';
        if (!filmAd) {
            var adEl = kart.querySelector('.ad-sarki-ad, .gm-sarki-ad, .sanatci-ad, .ry-ad, .laby-ls-kart-ad, .benzer-ad, .film-ad, .movie-title, h3, h4, .ad, .kart-ad');
            if (adEl) filmAd = (adEl.textContent || '').trim();
        }
        if (!filmId) return;

        var menu = cmEleman('div', 'cm-menu');
        menu.setAttribute('role', 'menu');

        var baslik = cmEleman('div', 'cm-menu-baslik');
        baslik.appendChild(cmEleman('span', 'cm-menu-baslik-metin', filmAd));
        var kapatBtn = cmEleman('button', 'cm-menu-kapat', '✕');
        kapatBtn.type = 'button';
        kapatBtn.setAttribute('aria-label', 'Menüyü kapat');
        kapatBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            menuKapat();
        });
        baslik.appendChild(kapatBtn);
        menu.appendChild(baslik);

        var ekle = cmEleman('button', 'cm-menu-oge', '＋  Listeye ekle');
        ekle.type = 'button';
        ekle.setAttribute('role', 'menuitem');
        ekle.addEventListener('click', function (e) {
            e.stopPropagation();
            listeSecimAc(filmId, filmAd);
        });
        menu.appendChild(ekle);

        // "Dinledim" yalnizca sarkilara ozeldir (album, sanatci ve gruplarda gosterilmez)
        if (filmId.indexOf('sarki:') === 0) {
            var izleOge = cmEleman('button', 'cm-menu-oge cm-menu-izledim', '✓  Dinledim');
            izleOge.type = 'button';
            izleOge.setAttribute('role', 'menuitem');
            izleOge.addEventListener('click', function (e) {
                e.stopPropagation();
                if (!kullanici) {
                    menuKapat();
                    bildir('Dinledim olarak işaretlemek için giriş yapmalısın', 'uyari');
                    return;
                }
                izleOge.disabled = true;
                api('/api/filmler/' + encodeURIComponent(filmId) + '/izledim', { yontem: 'POST' })
                    .then(function (r) {
                        if (kullanici) {
                            kullanici.izlenenSayi = Number(r.adet) || 0;
                            if (r.avatar) kullanici.avatar = r.avatar;
                            seritGuncelle();
                            kullaniciDegistiBildir();
                        }
                        if (r.yeniAcilan && window.CMAvatar) {
                            var acAv = window.CMAvatar.coz ? window.CMAvatar.coz(r.yeniAcilan, null, kullanici && kullanici.cinsiyet) : (window.CMAvatar.HARITA && window.CMAvatar.HARITA[r.yeniAcilan]);
                            bildir('Yeni karakter avatarı açıldı: ' + ((acAv && acAv.ad) || r.yeniAcilan) + '!', 'basari');
                        } else if (r.izlendi) {
                            bildir('Dinlediklerine eklendi (' + (r.adet || 0) + ')', 'basari');
                        } else {
                            bildir('Dinlediklerinden çıkarıldı', 'uyari');
                        }
                        izleOge.textContent = r.izlendi ? '✓  Dinlendi (Çıkar)' : '✓  Dinledim';
                        izleOge.style.color = r.izlendi ? '#34d399' : '';
                        document.dispatchEvent(new CustomEvent('ml-dinledim-degisti', { detail: { id: filmId, izlendi: !!r.izlendi, adet: r.adet } }));
                        izleOge.disabled = false;
                    })
                    .catch(function (err) {
                        bildir((err && err.message) || 'Dinledim işlemi başarısız', 'hata');
                        izleOge.disabled = false;
                    });
            });
            menu.appendChild(izleOge);

            if (kullanici) {
                api('/api/filmler/' + encodeURIComponent(filmId) + '/izledim').then(function (r) {
                    if (acikMenu === menu && r && r.izlendi) {
                        izleOge.textContent = '✓  Dinlendi (Çıkar)';
                        izleOge.style.color = '#34d399';
                    }
                }).catch(function () {});
            }
        }

        // ── Uzun basma menüsünde eklendiği listeler (giriş yapılmışsa) ──
        var listelerSatir = cmEleman('div', 'cm-menu-listeler');
        listelerSatir.style.display = 'none';
        menu.insertBefore(listelerSatir, ekle);

        function menuKonumla() {
            var mw = menu.offsetWidth, mh = menu.offsetHeight;
            var sol = Math.min(x, window.innerWidth - mw - 8);
            var ust = Math.min(y, window.innerHeight - mh - 8);
            menu.style.left = Math.max(8, sol) + 'px';
            menu.style.top = Math.max(8, ust) + 'px';
        }

        function menuListeleriCiz() {
            if (!kullanici) return;
            listelerimiAl().then(function (tumListeler) {
                if (acikMenu !== menu) return;
                var ekli = ekliListeleriBul(tumListeler, filmId);
                if (!ekli.length) { listelerSatir.style.display = 'none'; return; }
                listelerSatir.innerHTML = '';
                listelerSatir.appendChild(cmEleman('span', 'cm-menu-listeler-etiket', 'Listelerinde:'));
                ekli.forEach(function (l) {
                    var hap = cmEleman('a', 'cm-menu-liste-hap', '✓ ' + l.ad);
                    hap.href = 'liste.html?id=' + encodeURIComponent(l.id);
                    hap.addEventListener('click', function (ev) { ev.stopPropagation(); });
                    listelerSatir.appendChild(hap);
                });
                listelerSatir.style.display = 'flex';
                menuKonumla();
            }).catch(function () {});
        }
        menu._listeleriYenile = menuListeleriCiz;
        menuListeleriCiz();

        // ── Uzun basma menüsünde hızlı 1–10 puanlama ──
        var puanKutu = cmEleman('div', 'cm-menu-puan');
        var puanUst = cmEleman('div', 'cm-menu-puan-ust');
        var puanBaslik = cmEleman('span', null, '★ Puanla');
        var puanDurum = cmEleman('span', 'cm-menu-puan-mevcut', '');
        var puanSilBtn = cmEleman('button', 'cm-menu-puan-sil', 'Kaldır');
        puanSilBtn.type = 'button';
        puanSilBtn.style.display = 'none';
        puanUst.appendChild(puanBaslik);
        puanUst.appendChild(puanDurum);
        puanUst.appendChild(puanSilBtn);
        puanKutu.appendChild(puanUst);

        var puanIzgara = cmEleman('div', 'cm-menu-puan-izgara');
        var puanButonlar = [];
        var aktifPuan = null;

        function puanGorunumGuncelle(val) {
            aktifPuan = val || null;
            puanDurum.textContent = aktifPuan ? (aktifPuan + '/10') : '';
            puanSilBtn.style.display = aktifPuan ? 'inline-block' : 'none';
            puanButonlar.forEach(function (b, idx) {
                b.classList.toggle('secili', aktifPuan === (idx + 1));
            });
        }

        for (var pS = 1; pS <= 10; pS++) {
            (function (deger) {
                var pb = cmEleman('button', 'cm-menu-puan-btn', String(deger));
                pb.type = 'button';
                pb.title = deger + ' / 10 puan ver';
                pb.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    if (!kullanici) {
                        menuKapat();
                        bildir('Puan vermek için giriş yapmalısın', 'uyari');
                        return;
                    }
                    pb.disabled = true;
                    api('/api/filmler/' + encodeURIComponent(filmId) + '/puan', {
                        yontem: 'PUT',
                        govde: { puan: deger }
                    }).then(function () {
                        puanGorunumGuncelle(deger);
                        bildir('Puanın kaydedildi: ' + deger + '/10', 'basari');
                        kullaniciDegistiBildir();
                        pb.disabled = false;
                    }).catch(function (err) {
                        bildir((err && err.message) || 'Puan kaydedilemedi', 'hata');
                        pb.disabled = false;
                    });
                });
                puanButonlar.push(pb);
                puanIzgara.appendChild(pb);
            })(pS);
        }
        puanKutu.appendChild(puanIzgara);

        puanSilBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (!kullanici) return;
            puanSilBtn.disabled = true;
            api('/api/filmler/' + encodeURIComponent(filmId) + '/puan', { yontem: 'DELETE' })
                .then(function () {
                    puanGorunumGuncelle(null);
                    bildir('Puanın kaldırıldı', 'uyari');
                    kullaniciDegistiBildir();
                    puanSilBtn.disabled = false;
                })
                .catch(function (err) {
                    bildir((err && err.message) || 'Puan kaldırılamadı', 'hata');
                    puanSilBtn.disabled = false;
                });
        });

        menu.appendChild(puanKutu);

        if (kullanici) {
            api('/api/filmler/' + encodeURIComponent(filmId) + '/puan').then(function (r) {
                if (acikMenu === menu && r && r.benim) puanGorunumGuncelle(Number(r.benim));
            }).catch(function () {});
        }

        var detayMetin = filmId.indexOf('sanatci:') === 0 ? '▶  Sanatçıyı aç'
            : (filmId.indexOf('sarki:') === 0 ? '▶  Şarkının albümünü aç' : '▶  Albümü aç');
        var detayUrl = 'album-detay.html?id=' + encodeURIComponent(filmId);
        if (filmId.indexOf('sanatci:') === 0) {
            detayUrl = 'sanatci.html?id=' + encodeURIComponent(filmId.slice(8));
        } else if (filmId.indexOf('sarki:') === 0) {
            var parca = filmId.slice(6);
            var sonIkiNokta = parca.lastIndexOf(':');
            if (sonIkiNokta > 0) detayUrl = 'album-detay.html?id=' + encodeURIComponent(parca.slice(0, sonIkiNokta));
        }
        var detay = cmEleman('a', 'cm-menu-oge', detayMetin);
        detay.href = detayUrl;
        detay.setAttribute('role', 'menuitem');
        menu.appendChild(detay);

        document.body.appendChild(menu);
        acikMenu = menu;
        menuKonumla();
    }

    // Kartlara uzun basma davranisi baglar. Yalnizca bir kez baglanir
    // (data-ub-bagli isareti ile).
    function uzunBasmaBagla(kap) {
        // Tum kartlar asagidaki tekil evrensel delegasyon ile yonetilir (cift listener / yetim timer onlenir).
        var kok = kap || document;
        var kartlar = kok.querySelectorAll('.movie-card:not([data-ub-bagli]), .satir:not([data-ub-bagli])');
        Array.prototype.forEach.call(kartlar, function (kart) { kart.dataset.ubBagli = '1'; });
    }

    // Menu disina dokununca / baska yere tiklayinca kapat (modal acikken kapatma)
    function modalAcikVeyaIcindeMi(hedef) {
        if (document.querySelector('.cm-modal')) return true;
        return !!(hedef && hedef.closest && hedef.closest('.cm-modal, .cm-toast'));
    }

    document.addEventListener('touchstart', function (e) {
        if (acikMenu && !acikMenu.contains(e.target) && !modalAcikVeyaIcindeMi(e.target)) menuKapat();
    }, { passive: true });

    document.addEventListener('click', function (e) {
        if (acikMenu && !acikMenu.contains(e.target) && !modalAcikVeyaIcindeMi(e.target)) menuKapat();
    });

    document.addEventListener('scroll', function () {
        if (acikMenu && !document.querySelector('.cm-modal')) menuKapat();
    }, { passive: true });

    // Geriye uyumluluk: eski cagrilar artik uzun basma baglar.
    // (kartlar.js "kartButonlariniBagla" adiyla cagiriyor.)
    
        // Tekil, kaydirma-korumali evrensel uzun basma / sag tik denetleyicisi
    // (cift touchstart cakismasi, yetim timer ve mobil 400ms contextmenu bug'i kesin cozuldu)
    if (!window.__labyEvrenselUb) {
        window.__labyEvrenselUb = true;
        var __ubSecici = '.movie-card, .sanatci-kart, .gm-kart, .ry-satir, .ad-sarki-satir, .film-afis-alani, .sn-portre, .satir, .film-satir, .benzer-kart, .laby-ls-kart, .vizyon-kart, a[href*="detay.html?id="], a[href*="sanatci.html?id="], [data-film-id]';
        var __ubHedef = null;
        var __ubDokunuyor = false;
        var __ubSonDokunmatik = 0;
        var __ubBasScrollY = 0, __ubBasScrollX = 0;
        var __ubKaydirmaKap = null, __ubBasKapLeft = 0, __ubBasKapTop = 0;
        var __ubFareZaman = null, __ubFareKart = null, __ubFareX = 0, __ubFareY = 0;

        function __ubHepsiniIptalEt(kaydirmaMi) {
            if (kaydirmaMi) __ubSonKaydirma = Date.now();
            if (basmaZamanlayici) { clearTimeout(basmaZamanlayici); basmaZamanlayici = null; }
            if (__ubFareZaman) { clearTimeout(__ubFareZaman); __ubFareZaman = null; }
            __ubFareKart = null;
            if (kaydirmaMi) { __ubHedef = null; __ubDokunuyor = false; }
        }

        function __ubKaydirmaKabiBul(el) {
            var p = el;
            while (p && p !== document.body && p !== document.documentElement) {
                if ((p.scrollWidth - p.clientWidth) > 4 || (p.scrollHeight - p.clientHeight) > 4) {
                    var st = getComputedStyle(p);
                    if (/auto|scroll/.test((st.overflowX || '') + ' ' + (st.overflowY || ''))) return p;
                }
                p = p.parentElement;
            }
            return null;
        }

        function __ubKartBul(t) {
            if (!t || !t.closest) return null;
            if (t.closest('button, input, textarea, select, .cm-menu, .cm-modal')) return null;
            var k = t.closest(__ubSecici);
            if (!k) return null;
            // Ic ice <a> + .movie-card durumunda her zaman dis karti sec (cift tetiklemeyi onler)
            var dis = k.closest('.movie-card, .sanatci-kart, .gm-kart, .ry-satir, .ad-sarki-satir, .film-afis-alani, .sn-portre, .satir, .film-satir, .benzer-kart, .laby-ls-kart, .vizyon-kart');
            return dis || k;
        }

        window.addEventListener('scroll', function () { __ubHepsiniIptalEt(true); }, { passive: true, capture: true });
        document.addEventListener('scroll', function () { __ubHepsiniIptalEt(true); }, { passive: true, capture: true });
        window.addEventListener('wheel', function () { __ubHepsiniIptalEt(true); }, { passive: true, capture: true });
        window.addEventListener('touchcancel', function () { __ubHepsiniIptalEt(true); }, { passive: true, capture: true });

        document.addEventListener('touchstart', function (e) {
            __ubSonDokunmatik = Date.now();
            __ubHepsiniIptalEt(false);
            if (!e.touches || e.touches.length !== 1) return;
            if ((Date.now() - __ubSonKaydirma) < 220) return;
            var k = __ubKartBul(e.target);
            if (!k) return;
            __ubHedef = k;
            __ubDokunuyor = true;
            baslangicX = e.touches[0].clientX;
            baslangicY = e.touches[0].clientY;
            __ubBasScrollY = window.scrollY || document.documentElement.scrollTop || 0;
            __ubBasScrollX = window.scrollX || document.documentElement.scrollLeft || 0;
            __ubKaydirmaKap = __ubKaydirmaKabiBul(k);
            __ubBasKapLeft = __ubKaydirmaKap ? __ubKaydirmaKap.scrollLeft : 0;
            __ubBasKapTop = __ubKaydirmaKap ? __ubKaydirmaKap.scrollTop : 0;

            basmaZamanlayici = setTimeout(function () {
                basmaZamanlayici = null;
                if (!__ubDokunuyor || __ubHedef !== k) return;
                if ((Date.now() - __ubSonKaydirma) < 250) return;
                var simdiY = window.scrollY || document.documentElement.scrollTop || 0;
                var simdiX = window.scrollX || document.documentElement.scrollLeft || 0;
                if (Math.abs(simdiY - __ubBasScrollY) > 6 || Math.abs(simdiX - __ubBasScrollX) > 6) return;
                if (__ubKaydirmaKap && (Math.abs(__ubKaydirmaKap.scrollLeft - __ubBasKapLeft) > 6 || Math.abs(__ubKaydirmaKap.scrollTop - __ubBasKapTop) > 6)) return;
                k.dataset.ubAcildi = String(Date.now());
                if (navigator.vibrate) { try { navigator.vibrate(14); } catch (_) {} }
                menuAc(k, baslangicX, baslangicY);
            }, UZUN_BASMA_MS);
        }, { passive: true });

        document.addEventListener('touchmove', function (e) {
            __ubSonDokunmatik = Date.now();
            if (!basmaZamanlayici || !__ubHedef || !e.touches || !e.touches[0]) return;
            if (e.touches.length !== 1 ||
                Math.abs(e.touches[0].clientX - baslangicX) > KAYDIRMA_TOLERANS ||
                Math.abs(e.touches[0].clientY - baslangicY) > KAYDIRMA_TOLERANS) {
                __ubHepsiniIptalEt(false);
                __ubHedef = null;
                __ubDokunuyor = false;
            }
        }, { passive: true });

        document.addEventListener('touchend', function (e) {
            __ubSonDokunmatik = Date.now();
            __ubDokunuyor = false;
            if (basmaZamanlayici) { clearTimeout(basmaZamanlayici); basmaZamanlayici = null; }
            if (__ubHedef && __ubHedef.dataset.ubAcildi) {
                if ((Date.now() - Number(__ubHedef.dataset.ubAcildi)) < 800) {
                    e.preventDefault();
                }
                __ubHedef.dataset.ubAcildi = '';
            }
            __ubHedef = null;
        });

        document.addEventListener('contextmenu', function (e) {
            var k = __ubKartBul(e.target);
            if (!k) return;
            e.preventDefault();
            // Mobilde tarayicinin ~400ms'de otomatik firlattigi contextmenu ile yanlis acilmayi engelle!
            var dokunmatikMi = (Date.now() - __ubSonDokunmatik) < 1500 ||
                e.pointerType === 'touch' ||
                (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !e.button);
            if (dokunmatikMi) return;
            menuAc(k, e.clientX, e.clientY);
        });

        // Masaustu fare ile uzun basma (yalnizca gercek fare — dokunmatik sentetik mousedown yok sayilir)
        document.addEventListener('dragstart', function (e) {
            if (__ubKartBul(e.target)) e.preventDefault();
        });
        document.addEventListener('mousedown', function (e) {
            if (e.button !== 0) return;
            if ((Date.now() - __ubSonDokunmatik) < 1200) return;
            if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
            if ((Date.now() - __ubSonKaydirma) < 220) return;
            var k = __ubKartBul(e.target);
            if (!k) return;
            __ubHepsiniIptalEt(false);
            __ubFareKart = k;
            __ubFareX = e.clientX;
            __ubFareY = e.clientY;
            __ubBasScrollY = window.scrollY || document.documentElement.scrollTop || 0;
            __ubFareZaman = setTimeout(function () {
                __ubFareZaman = null;
                if (!__ubFareKart) return;
                if ((Date.now() - __ubSonKaydirma) < 250) return;
                if (Math.abs((window.scrollY || 0) - __ubBasScrollY) > 6) return;
                __ubFareKart.dataset.ubFareAcildi = String(Date.now());
                menuAc(__ubFareKart, __ubFareX, __ubFareY);
            }, UZUN_BASMA_MS);
        });
        document.addEventListener('mousemove', function (e) {
            if (!__ubFareZaman) return;
            if (Math.abs(e.clientX - __ubFareX) > KAYDIRMA_TOLERANS || Math.abs(e.clientY - __ubFareY) > KAYDIRMA_TOLERANS) {
                __ubHepsiniIptalEt(false);
            }
        });
        document.addEventListener('mouseup', function () {
            __ubHepsiniIptalEt(false);
        });
        document.addEventListener('click', function (e) {
            var k = __ubKartBul(e.target);
            if (!k) return;
            var t1 = Number(k.dataset.ubFareAcildi || 0);
            var t2 = Number(k.dataset.ubAcildi || 0);
            if ((t1 && (Date.now() - t1) < 800) || (t2 && (Date.now() - t2) < 800)) {
                e.preventDefault();
                e.stopPropagation();
                k.dataset.ubFareAcildi = '';
                k.dataset.ubAcildi = '';
            }
        }, true);
    }
    // Rastgele sec modulu (tum veri havuzu sayfalarinda otomatik)
    if (!document.getElementById('laby-rastgele-js')) {
        var rsc = document.createElement('script');
        rsc.id = 'laby-rastgele-js';
        rsc.src = 'rastgele-sec.js?v=2';
        rsc.defer = true;
        document.head.appendChild(rsc);
    }

    
    // Alt siteden LABY Portal'a donerken girisli kullaniciyi otomatik tasi
    if (!window.__labyDonusSso) {
        window.__labyDonusSso = true;
        document.addEventListener('click', async function (ev) {
            var a = ev.target && ev.target.closest && ev.target.closest('a.cm-header-laby');
            if (!a || !kullanici) return;
            var j = jetonAl();
            if (!j) return;
            ev.preventDefault();
            var hedef = a.href;
            try {
                var r = await api('/api/laby/sso-olustur', { yontem: 'POST' });
                if (r && r.kod) {
                    location.href = hedef + (hedef.indexOf('?') >= 0 ? '&' : '?') + 'laby_sso=' + encodeURIComponent(r.kod);
                    return;
                }
            } catch (_) {}
            location.href = hedef;
        });
    }

    function kartButonlariniBagla(kap) {
        uzunBasmaBagla(kap);
    }

    // ══════════════════════════════════════════════════════════════════════
    //  KULLANICI DEGISIM KANCASI
    //
    // NEDEN GEREKLI: kullanici bilgisi ASENKRON geliyor (/api/ben, satir ~600).
    // Sayfa acilirken once `kullanici = null` olur, arayuz "Giris Yap" der;
    // yanit gelince kullanici dolar. Kendi arayuzunu kuran sayfalar (orn.
    // dehliz-puan.js) bu ani KACIRIR: bir kez cizip kalirlar ve giris yapmis
    // kullaniciya hala "giris yapmalisin" gosterirler.
    //
    // Bu kanca sayesinde ilgili modul kayit olur ve kullanici bilgisi
    // degistiginde kendini yeniden cizer. filmAksiyonGuncelle() zaten bu
    // deseni kullaniyordu; digerleri icin genel bir yol eklendi.
    // ══════════════════════════════════════════════════════════════════════
    var kullaniciDinleyiciler = [];

    function kullaniciDegistiBildir() {
        ozelPosterleriSunucudanCek(kullanici);
        for (var i = 0; i < kullaniciDinleyiciler.length; i++) {
            try { kullaniciDinleyiciler[i](kullanici); } catch (e) {}
        }
    }

    function kullaniciDinle(fn) {
        if (typeof fn !== 'function') return;
        kullaniciDinleyiciler.push(fn);
        // Kayit aninda mevcut durumu HEMEN bildir: ilk cizim de kacmasin.
        try { fn(kullanici); } catch (e) {}
    }

    // ══════════════════════════════════════════════════════════════════════
    //  FILM DETAY SAYFASI AKSIYONU
    // ══════════════════════════════════════════════════════════════════════
    function filmAksiyonGuncelle() {
        var kap = document.getElementById('cm-film-aksiyon');
        if (!kap) return;
        kap.innerHTML = '';

        var params = new URLSearchParams(location.search);
        var filmId = params.get('id');
        if (!filmId) return;

        // Sayfadaki baslik elemaninin GERCEK id'si "film-adi". Ilk surumde
        // yanlislikla "film-baslik" yazilmisti; buton yine olusuyordu ama
        // listede film adi bos gorunurdu.
        var filmAd = '';
        var baslik = document.getElementById('film-adi');
        if (baslik) filmAd = (baslik.textContent || '').trim();
        // Baslik henuz yuklenmediyse ("Film Bilgisi Yukleniyor...") film
        // verisinden adi al — boylece modal dogru adi gosterir.
        if ((!filmAd || /yükleniyor/i.test(filmAd)) && typeof FILM_KUTUPHANESI !== 'undefined') {
            var kayit = FILM_KUTUPHANESI.find(function (f) { return f.id === filmId; });
            if (kayit) filmAd = kayit.ad;
        }

        var dugme = cmEleman('button', 'cm-buton', '＋  Listeye Ekle');
        dugme.type = 'button';
        dugme.addEventListener('click', function () {
            listeSecimAc(filmId, filmAd);
        });
        kap.appendChild(dugme);

        // ── "Dinledim" — sinema sevgisini ölçen ve karakter avatarını geliştiren buton ──
        var izleBtn = cmEleman('button', 'cm-buton-izledim');
        izleBtn.type = 'button';
        izleBtn.setAttribute('aria-pressed', 'false');
        var izleDurum = { aktif: false, toplam: 0, mesgul: false };
        function izleBtnCiz() {
            var ikonSvg = izleDurum.aktif
                ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>'
                : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
            izleBtn.innerHTML = ikonSvg + '<span>' + (izleDurum.aktif ? 'Dinledim' : 'Dinledim') + '</span>' +
                (izleDurum.toplam > 0 ? '<span class="cm-buton-sayi">(' + izleDurum.toplam + ')</span>' : '');
            izleBtn.classList.toggle('aktif', izleDurum.aktif);
            izleBtn.setAttribute('aria-pressed', izleDurum.aktif ? 'true' : 'false');
            izleBtn.title = izleDurum.aktif ? 'Dinlediklerimden çıkar' : 'Bu dizii izledim olarak işaretle';
        }
        izleBtnCiz();
        api('/api/filmler/' + encodeURIComponent(filmId) + '/izledim').then(function (r) {
            izleDurum.aktif = !!r.izlendi;
            izleDurum.toplam = Number(r.toplam) || 0;
            izleBtnCiz();
        }).catch(function () {});

        izleBtn.addEventListener('click', function () {
            if (!kullanici) {
                bildir('Dinledim olarak işaretlemek için giriş yapmalısın', 'uyari');
                return;
            }
            if (izleDurum.mesgul) return;
            izleDurum.mesgul = true;
            izleBtn.disabled = true;
            api('/api/filmler/' + encodeURIComponent(filmId) + '/izledim', { yontem: 'POST' })
                .then(function (r) {
                    izleDurum.aktif = !!r.izlendi;
                    izleDurum.toplam = Number(r.toplam) || 0;
                    izleBtnCiz();
                    if (kullanici) {
                        kullanici.izlenenSayi = Number(r.adet) || 0;
                        if (r.avatar) kullanici.avatar = r.avatar;
                        seritGuncelle();
                        kullaniciDegistiBildir();
                    }
                    if (r.yeniAcilan && window.CMAvatar && window.CMAvatar.HARITA[r.yeniAcilan]) {
                        bildir('Yeni karakter avatarı açıldı: ' + window.CMAvatar.HARITA[r.yeniAcilan].ad + '!', 'basari');
                    } else if (r.izlendi) {
                        bildir('Dinlediklerine eklendi (' + (r.adet || 0) + ' albüm)', 'basari');
                    } else {
                        bildir('İzlediklerinden çıkarıldı', 'uyari');
                    }
                })
                .catch(function (e) { bildir(e.message || 'İşlem başarısız', 'hata'); })
                .then(function () { izleDurum.mesgul = false; izleBtn.disabled = false; });
        });
        kap.appendChild(izleBtn);

        // ── "Dehliz Notları" — birincil butonun SİMETRİĞİ ────────────────
        // Kullanıcı istegi: "yorum da listeye ekle butonunun yanında olsun
        // ama simetrik olması lazım." Stil .cm-buton-ikincil'de; ikisi aynı
        // yükseklik ve dolguda, yalnızca renkleri farklı.
        //
        // Sayfada DEĞİL, yorumlara KAYDIRIR. Mobilde yorumlar alt sıraya
        // düştüğü için (sağ sütun alta iner) kaydırma tek doğru davranış.
        var notlar = cmEleman('button', 'cm-buton-ikincil');
        notlar.type = 'button';
        notlar.appendChild(document.createTextNode('Dehliz Notları'));
        notlar.appendChild(cmEleman('span', 'cm-buton-sayi', ''));
        notlar.title = 'Bu dizie bırakılan notlara git';
        notlar.addEventListener('click', function () {
            var hedef = document.getElementById('yorum-alani');
            if (!hedef) return;
            hedef.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // Kaydırma bitince yazma alanına odaklan: kullanıcı butona
            // bastıysa muhtemelen not bırakmak istiyor. Kısa gecikme
            // şart — kaydırma sürerken odaklanmak zıplamaya yol açar.
            var ta = hedef.querySelector('textarea');
            if (ta) setTimeout(function () { ta.focus({ preventScroll: true }); }, 450);
        });
        kap.appendChild(notlar);

        // Buton üzerindeki yorum sayısını güncel tut. Yorumlar ayrı bir
        // uçtan geldiği için ilk çizimde sayı yok; dehliz-puan.js sayıyı
        // öğrenince bu olayı tetikler (bkz. orada yorumSayisiBildir).
        kap._notlarDugmesi = notlar;

        // ── Detay sayfasında ekli olunan kullanıcı listelerini göster ──
        if (kullanici) {
            listelerimiAl().then(function (tumListeler) {
                var ekli = ekliListeleriBul(tumListeler, filmId);
                if (!ekli.length) return;
                var mevcutSatir = kap.querySelector('.cm-ekli-listeler');
                if (mevcutSatir) mevcutSatir.remove();
                var satir = cmEleman('div', 'cm-ekli-listeler');
                satir.appendChild(cmEleman('span', 'cm-ekli-listeler-baslik', 'Listelerinde:'));
                ekli.forEach(function (l) {
                    var a = cmEleman('a', 'cm-ekli-liste-hap', '✓ ' + l.ad);
                    a.href = 'liste.html?id=' + encodeURIComponent(l.id);
                    satir.appendChild(a);
                });
                kap.appendChild(satir);
            }).catch(function () {});
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    //  BASLATMA
    // ══════════════════════════════════════════════════════════════════════
    // Dokunmatik cihaz tespiti.
    //
    // NEDEN JS ile: CSS'teki "@media (hover: none)" kurali cogu telefonda
    // dogru calisir, ama bazi ortamlarda (masaustu tarayicinin dokunmatik
    // modu, bazi WebView'ler, masaustu Chrome'un mobil taklidi) eslesmez —
    // test sirasinda opacity:0 kaldigini gorduk ve buton gorunmez olurdu.
    // Beden burada bir kez tespit edilip <html> etiketine sinif olarak
    // yazilir; CSS bu sinifi da hedefler. Iki katmanli garanti.
    function dokunmatikMi() {
        try {
            if (navigator.maxTouchPoints > 0) return true;
            if (window.matchMedia && window.matchMedia('(hover: none)').matches) return true;
            if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
        } catch (_) {}
        return false;
    }

    function dokunmatikSinifi() {
        if (dokunmatikMi()) {
            document.documentElement.classList.add('cm-dokunmatik');
        }
    }

    function avatarYukle() {
        if (window.CMAvatar || document.querySelector('script[data-cm-avatar]')) return;
        var s = document.createElement('script');
        s.src = 'avatar.js';
        s.dataset.cmAvatar = '1';
        s.onload = function () { seritGuncelle(); };
        document.head.appendChild(s);
    }

    function basla() {
        // Laby Portalindan tek tikla otomatik giris (SSO)
        try {
            var ssoParams = new URLSearchParams(location.search);
            var ssoKod = ssoParams.get('laby_sso');
            if (ssoKod) {
                ssoParams.delete('laby_sso');
                var temizQs = ssoParams.toString();
                if (history.replaceState) {
                    history.replaceState(null, '', location.pathname + (temizQs ? '?' + temizQs : '') + location.hash);
                }
                api('/api/laby/sso-giris', { yontem: 'POST', govde: { kod: ssoKod } }).then(function (r) {
                    if (r && r.jeton) {
                        jetonYaz(r.jeton);
                        bildir('Laby hesabınla giriş yapıldı!', 'basari');
                        return api('/api/ben').then(function (b) {
                            if (b && b.kullanici) {
                                kullanici = b.kullanici;
                                proBayraginiYaz(kullanici);
                                seritGuncelle();
                                filmAksiyonGuncelle();
                                kullaniciDegistiBildir();
                            }
                        });
                    }
                }).catch(function () {});
            }
        } catch (_) {}
        avatarYukle();
        dokunmatikSinifi();
        seritKur();
        filmAksiyonGuncelle();
        kartButonlariniBagla();

        // Jetonu dogrula (tek istek). Gecersizse sessizce temizle.
        if (jetonAl()) {
            api('/api/ben').then(function (sonuc) {
                kullanici = sonuc.kullanici || null;
                listelerOnbellek = null;
                proBayraginiYaz(kullanici);
                seritGuncelle();
                filmAksiyonGuncelle();
                kullaniciDegistiBildir();
            }).catch(function (e) {
                if (e.kod === 401) { jetonSil(); proBayraginiTemizle(); }
                kullanici = null;
                seritGuncelle();
                kullaniciDegistiBildir();
            });
        }
        // ⚠️ JETON YOKKEN BAYRAĞA DOKUNMA (12 Ekim 2026, testte yakalandı):
        // önce burada `proBayraginiYaz(null)` çağrılıyordu ve giriş
        // yapmamış kullanıcının yerel Pro bayrağını SİLİYORDU — demo/ödeme
        // akışıyla açılan Pro, sayfa yenilenince kayboluyordu. Doğru
        // davranış: yalnızca OTURUM SONLANDIĞINDA (401 / çıkış) temizle.
    }

    // ── Pro bayragi ───────────────────────────────────────────────────────
    // SUNUCUDAN gelen pro durumu localStorage'a yazilir; pro-tema.js,
    // pro-uygula.js ve gunluk-bilgi.js bunu okur. Boylece Pro uye hangi
    // sayfaya giderse gitsin ozellikleri acik kalir.
    //
    // ══════════════════════════════════════════════════════════════════════
    // ⚠️ SUNUCU TEK GERCEK KAYNAK (25 Ekim 2026 — DEGISTI)
    // ══════════════════════════════════════════════════════════════════════
    // ONCEKI KURAL "sunucu false derse yerel secime DOKUNMA" idi. O kural
    // pro.html'deki DEMO dugmesini korumak icin vardi (dugme yerel olarak
    // Pro aciyordu). Demo dugmesi KALDIRILDI: artik Pro yalnizca sunucudan
    // gelir. Dolayisiyla eski kural zararli hale geldi — demo ile Pro acmis
    // herkesin bayragı sonsuza kadar kalirdi.
    //
    // YENI KURAL: sunucu ne derse o. `pro: false` ise bayrak SILINIR.
    // Giris yapmamis ziyaretcide bu fonksiyon CAGRILMAZ (bkz. basla()),
    // yani Pro olmayan anonim kullanici etkilenmez.
    //
    // Bu hala bir ISTEMCI KOPYASI: elle '1' yazan biri temayi acabilir.
    // Odeme eklenince Pro'ya bagli GERCEK yetkiler sunucuda dogrulanmali —
    // robot kotasi bunun ornegi (DB'den okunur, istemciyi takmaz).
    function proBayraginiYaz(kul) {
        try {
            var O = window.CineLabyOnizleme;
            var yonetici = !!(kul && kul.yonetici);
            if (yonetici) localStorage.setItem('musiclaby_yonetici', '1');
            else localStorage.removeItem('musiclaby_yonetici');

            var k = localStorage.getItem('musiclaby_onizleme');
            var onizlemeAcik = (k === '1') ||
                (k !== '0' && (yonetici || (O && O.yerelMi && O.yerelMi())));

            if ((kul && kul.pro) || onizlemeAcik) {
                localStorage.setItem('musiclaby_pro', '1');
            } else {
                localStorage.removeItem('musiclaby_pro');
            }

            if (kul && kul.rozet && kul.rozet !== 'yok') {
                localStorage.setItem('musiclaby_rozet', kul.rozet);
            }
        } catch (_) {}
    }

    // Cikis/yetkisiz otorumda cagrilir: bayragi gercekten temizle (manuel onizleme haric).
    function proBayraginiTemizle() {
        try {
            localStorage.removeItem('musiclaby_yonetici');
            if (localStorage.getItem('musiclaby_onizleme') !== '1') {
                var O = window.CineLabyOnizleme;
                if (!O || !O.yerelMi || !O.yerelMi() || localStorage.getItem('musiclaby_onizleme') === '0') {
                    localStorage.removeItem('musiclaby_pro');
                }
            }
        } catch (_) {}
    }

    // Sayfa kendi script'iyle kart urettikten SONRA da butonlar baglanmali.
    // MutationObserver ile yeni eklenen kartlar yakalanir.
    function degisiklikIzle() {
        if (!('MutationObserver' in window)) return;
        var zaman = null;
        var izleyici = new MutationObserver(function () {
            if (zaman) clearTimeout(zaman);
            zaman = setTimeout(function () { kartButonlariniBagla(); }, 120);
        });
        izleyici.observe(document.body, { childList: true, subtree: true });
    }


    // ══════════════════════════════════════════════════════════════════════
    //  PRO OZEL POSTERLER — TUM SITEDE OTOMATIK UYGULA (Letterboxd tarzi)
    // ══════════════════════════════════════════════════════════════════════
    var OZEL_POSTER_KEY = 'laby_ozel_posterler_v1';
    var OZEL_POSTER_OTURUM = 'laby_poster_cekildi_v1';
    var ozelPosterHarita = (function () {
        try { var h = localStorage.getItem(OZEL_POSTER_KEY); return h ? JSON.parse(h) : {}; }
        catch (_) { return {}; }
    })();
    var ozelPosterGozlemci = null;

    window.__labyOzelPosterAl = function (filmId) {
        return (filmId && ozelPosterHarita[filmId]) || null;
    };

    function imgOzelPosterYap(img, url) {
        if (!img || !url) return;
        if (img.dataset && !img.dataset.origSrc) {
            img.dataset.origSrc = img.getAttribute('src') || img.dataset.src || '';
        }
        if (img.dataset) {
            if (img.dataset.srcset) delete img.dataset.srcset;
            if (img.dataset.src !== url) img.dataset.src = url;
        }
        img.removeAttribute('srcset');
        img.removeAttribute('sizes');
        if (img.getAttribute('src') !== url) img.src = url;
    }

    function imgVarsayilanaDon(img) {
        if (!img || !img.dataset || !img.dataset.origSrc) return;
        var orig = img.dataset.origSrc;
        if (img.getAttribute('src') !== orig) {
            img.dataset.src = orig;
            img.src = orig;
        }
    }

    function hrefIdCikar(href) {
        if (!href) return null;
        var m = String(href).match(/detay\.html\?(?:[^#]*&)?id=([^&#]+)/i);
        if (!m) return null;
        try { return decodeURIComponent(m[1]); } catch (_) { return m[1]; }
    }

    function dugumdePosterUygula(kok) {
        if (!kok || kok.nodeType !== 1) return;
        var haritaDolu = Object.keys(ozelPosterHarita).length > 0;
        if (!haritaDolu && !kok.querySelector('img[data-orig-src]')) return;

        // 1) [data-film-id] kartlari
        if (kok.getAttribute && kok.getAttribute('data-film-id')) {
            var fid0 = kok.getAttribute('data-film-id');
            if (ozelPosterHarita[fid0]) {
                imgOzelPosterYap(kok.tagName === 'IMG' ? kok : kok.querySelector('img'), ozelPosterHarita[fid0]);
            }
        }
        if (kok.querySelectorAll) {
            kok.querySelectorAll('[data-film-id]').forEach(function (el) {
                var fid = el.getAttribute('data-film-id');
                if (!fid) return;
                var targetImg = el.tagName === 'IMG' ? el : el.querySelector('img');
                if (ozelPosterHarita[fid]) imgOzelPosterYap(targetImg, ozelPosterHarita[fid]);
                else imgVarsayilanaDon(targetImg);
            });
            // 2) Tum detay linkleri (benzer serit, arama sonuclari, hesap.html, liste.html, vizyon, gunluk bilgi...)
            kok.querySelectorAll('a[href*="detay.html?"]').forEach(function (a) {
                var fid = hrefIdCikar(a.getAttribute('href'));
                if (!fid) return;
                var img = a.querySelector('img');
                if (!img && a.parentElement) {
                    var satir = a.closest('.film-satir, .movie-card, .arama-oge, .search-item, .liste-oge');
                    if (satir) img = satir.querySelector('img');
                }
                if (img) {
                    if (ozelPosterHarita[fid]) imgOzelPosterYap(img, ozelPosterHarita[fid]);
                    else imgVarsayilanaDon(img);
                }
            });
        }
    }

    function ozelPosterGozlemciYonet() {
        var varMi = Object.keys(ozelPosterHarita).length > 0;
        if (!varMi) {
            if (ozelPosterGozlemci) { ozelPosterGozlemci.disconnect(); ozelPosterGozlemci = null; }
            return;
        }
        if (ozelPosterGozlemci || !window.MutationObserver || !document.body) return;
        ozelPosterGozlemci = new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var ns = muts[i].addedNodes;
                for (var j = 0; j < ns.length; j++) dugumdePosterUygula(ns[j]);
            }
        });
        ozelPosterGozlemci.observe(document.body, { childList: true, subtree: true });
    }

    function tumSayfadaOzelPosterUygula() {
        var varMi = Object.keys(ozelPosterHarita).length > 0;
        if (!varMi && (!document.body || !document.body.querySelector('img[data-orig-src]'))) { ozelPosterGozlemciYonet(); return; }
        // Detay sayfasi ana afisi
        var dId = new URLSearchParams(location.search).get('id');
        if (dId && ozelPosterHarita[dId]) {
            imgOzelPosterYap(document.getElementById('film-afis'), ozelPosterHarita[dId]);
        }
        // Bellek içi katalog albümlerini de guncelle (varsa)
        if (typeof window.VITRIN_FILMLERI !== 'undefined' && Array.isArray(window.VITRIN_FILMLERI)) {
            for (var v = 0; v < window.VITRIN_FILMLERI.length; v++) {
                var vf = window.VITRIN_FILMLERI[v];
                if (vf && ozelPosterHarita[vf.id]) vf.afis = ozelPosterHarita[vf.id];
            }
        }
        if (typeof window.FILM_KUTUPHANESI !== 'undefined' && Array.isArray(window.FILM_KUTUPHANESI)) {
            for (var f = 0; f < window.FILM_KUTUPHANESI.length; f++) {
                var ff = window.FILM_KUTUPHANESI[f];
                if (ff && ozelPosterHarita[ff.id]) ff.afis = ozelPosterHarita[ff.id];
            }
        }
        if (document.body) dugumdePosterUygula(document.body);
        ozelPosterGozlemciYonet();
    }

    function ozelPosterleriSunucudanCek(kul) {
        if (!kul) {
            ozelPosterHarita = {};
            try { localStorage.removeItem(OZEL_POSTER_KEY); sessionStorage.removeItem(OZEL_POSTER_OTURUM); } catch (_) {}
            ozelPosterGozlemciYonet();
            return;
        }
        if (!kul.pro && !kul.labyPro && !kul.yonetici) return;
        try { if (sessionStorage.getItem(OZEL_POSTER_OTURUM) === String(kul.id)) return; } catch (_) {}
        api('/api/poster/benim').then(function (r) {
            if (r && r.posterler && typeof r.posterler === 'object') {
                ozelPosterHarita = r.posterler;
                try {
                    localStorage.setItem(OZEL_POSTER_KEY, JSON.stringify(ozelPosterHarita));
                    sessionStorage.setItem(OZEL_POSTER_OTURUM, String(kul.id));
                } catch (_) {}
                tumSayfadaOzelPosterUygula();
            }
        }).catch(function () {});
    }

    // Disariya acilan arayuz (hesap.html ve kartlar.js kullanir)
    window.CM = {
        api: api,
        cmEleman: cmEleman,
        bildir: bildir,
        listeSecimAc: listeSecimAc,
        kartButonlariniBagla: kartButonlariniBagla,
        listeOnbellegiSil: function () { listelerOnbellek = null; },
        kullaniciAl: function () { return kullanici; },
        jetonaSahip: function () { return !!jetonAl(); },
        // Giris/kayit sonrasi kullaniciyi burada tanit. NEDEN gerekli:
        // hesap.html formu dogrudan API'ye istek atiyor, kullanici.js'in
        // kendi /api/ben dogrulamasindan gecmiyor. Bu cagri olmadan serit
        // "Giris Yap" yazmaya devam ediyordu (gercek hata, test yakaladi).
        ozelPosterGuncelle: function (filmId, yeniUrl, gorunenUrl) {
            if (yeniUrl) ozelPosterHarita[filmId] = yeniUrl;
            else delete ozelPosterHarita[filmId];
            try { localStorage.setItem(OZEL_POSTER_KEY, JSON.stringify(ozelPosterHarita)); } catch (_) {}
            var dImg = document.getElementById('film-afis');
            var dId = new URLSearchParams(location.search).get('id');
            if (dImg && dId === filmId && (yeniUrl || gorunenUrl)) imgOzelPosterYap(dImg, yeniUrl || gorunenUrl);
            tumSayfadaOzelPosterUygula();
        },
        quizDurumGuncelle: function (d) {
            if (!kullanici || !d) return;
            kullanici.xp = Number(d.xp) || 0;
            kullanici.level = Number(d.level) || 1;
            kullanici.levelAd = d.levelAd || kullanici.levelAd || '';
            kullanici.seviyeIciXp = Number(d.seviyeIciXp) || 0;
            kullanici.sonrakiSeviyeXp = Number(d.sonrakiSeviyeXp) || 100;
            kullanici.yuzde = Number(d.yuzde) || 0;
            if (typeof d.seri === 'number') kullanici.quizSeri = d.seri;
            seritGuncelle();
            kullaniciDegistiBildir();
        },
        kullaniciAyarla: function (k) {
            kullanici = k || null;
            listelerOnbellek = null;
            if (kullanici) proBayraginiYaz(kullanici);
            seritGuncelle();
            filmAksiyonGuncelle();
            kullaniciDegistiBildir();
        },
        // Kendi arayuzunu kuran moduller icin (orn. dehliz-puan.js).
        // Kayit aninda mevcut durum hemen bildirilir, sonra her
        // degisiklikte tekrar cagrilir.
        kullaniciDinle: kullaniciDinle,
        cikisYap: cikisYap,
        seritGuncelle: seritGuncelle,
        filmAksiyonGuncelle: filmAksiyonGuncelle,
        API: API,
    };

    // ══════════════════════════════════════════════════════════════════════
    //  ALT BAR (mobil gezinme cubugu) — Letterboxd tarzi
    //
    //  Kullanici istegi: "letterboxd'da oldugu gibi asagiya bir bar yapalim,
    //  bu barda ikonlar olsun ve asagiya kaydirma ile bu bar kaymasin, hep
    //  asagidaki yerini korusun."
    //
    //  NEDEN BURADA: kullanici.js ZATEN her sayfaya yukleniyor (10 sayfa).
    //  Cubugu buraya koymak, her HTML dosyasina ayri ayri eklemekten cok
    //  daha az riskli ve bakimi tek yerden yapilir. Ortak header olmadigi
    //  icin arayuzu bu dosya kendisi olusturuyor (hesap seridi gibi).
    //
    //  GORUNURLUK: Yalnizca mobilde (900px alti). Masaustunde gizlenir —
    //  orada zaten ust menu var ve bar ekranin altini gereksiz kaplar.
    //  Gizleme CSS ile yapilir (mobil.css), JS ile degil.
    //
    //  KONUM: position: fixed; bottom: 0 — kaydirma ile KAYMAZ. z-index
    //  10001: hesap seridi 10002, efekt katmanlari 9996-9999, lightbox
    //  10000. Bar, lightbox'in ustunde kalmali ki modal acikken de erisim
    //  devam etsin; hesap seridinin altinda kalir.
    //
    //  ERISILEBILIRLIK: <nav> + aria-label, aktif sayfa aria-current="page"
    //  ile isaretlenir. Ikonlar SVG'dir (harici bagimlilik yok).
    // ══════════════════════════════════════════════════════════════════════

    var altBar = null;

    // Ikonlar: 24x24 SVG, currentColor ile renklenir.
    // NEDEN SVG: emoji her cihazda farkli gorunur ve hizali durmaz;
    // ikon fontu ise harici dosya indirmeyi gerektirir.
    function ikon(yol) {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '22');
        svg.setAttribute('height', '22');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.9');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        var p = document.createElementNS(ns, 'path');
        p.setAttribute('d', yol);
        svg.appendChild(p);
        return svg;
    }

    // Menu ogeleri: etiket + hedef sayfa + ikon yolu
    // Kullanici istegi (16 Eylul): "bardaki kesif kismini sil ve sira soyle
    // olsun: ana sayfa, dehlizler, yonetmenler, oyuncular, turler, hesap."
    // Kesfet sekmesi kaldirildi (sayfa duruyor, yalnizca bardan cikti).
    // Yonetmenler ve Müzisyenler eklendi — boylece ana sayfadaki "Yaraticilar"
    // kutusuna (mobilde gizlendi) gerek kalmadi.
    var BAR_OGELERI = [
        { ad: 'Ana Sayfa', sayfa: 'index.html',
          yol: 'M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5' },
        { ad: 'Albümler', sayfa: 'tumalbumler.html',
          yol: 'M4 5h16v14H4zM4 9h16M9 9v10' },
        { ad: 'Gruplar', sayfa: 'gruplar.html',
          yol: 'M4 4h16v12H4zM8 20h8M12 16v4M9 8l4 2.5L9 13z' },
        { ad: 'Müzisyenler', sayfa: 'sarkicilar.html',
          yol: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-2.9 3.1-5 7-5s7 2.1 7 5M17 11.5a3 3 0 1 0 0-6M18 20c0-2.4-.9-4.2-2.4-5.4' },
        { ad: 'Türler', sayfa: 'turler.html',
          yol: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
        { ad: 'Hesap', sayfa: 'hesap.html',
          yol: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5' },
        // Pro sekmesi (12 Ekim 2026): hesap bir sola kaydi, Pro en saga
        // geldi. Tac ikonu — ucretsiz/pro farkini bardan hissettirir.
        { ad: 'Pro', sayfa: 'pro.html', pro: true,
          yol: 'M3 8l4 3.5L12 5l5 6.5L21 8l-1.5 10h-15zM4 21h16' },
    ];

    // Sayfa eslesmesi: hangi HTML dosyasi hangi sekmeyi "aktif" yapar?
    function aktifSayfa() {
        var dosya = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (dosya === '') dosya = 'index.html';

        // Profil sayfasi Hesap sekmesinin altinda sayilir
        if (dosya === 'sanatci.html') return 'hesap.html';
        // Film detay sayfasi Dehlizler altinda sayilir
        if (dosya === 'album-detay.html') return 'tumalbumler.html';
        // Liste goruntuleme de Dehlizler altinda (paylasilan liste bir dehliz)
        if (dosya === 'liste.html') return 'tumalbumler.html';
        // Kesfet sayfasi bardan kaldirildi ama sayfa duruyor; oraya
        // dogrudan gidilirse hicbir sekme aktif gorunmez (dogru davranis).

        return dosya;
    }

    function altBarKur() {
        // MusicLaby tum sayfalarda tek tip .ml-mobil-bar (ml-nav.js) kullanir
        return;
    }

    function _eskiAltBarKurDevreDisi() {
        if (altBar) return;
        // Ayni sayfada iki kez cagrilirsa ikinci cubuk eklenmesin
        if (document.querySelector('.cm-altbar')) return;

        altBar = document.createElement('nav');
        altBar.className = 'cm-altbar';
        altBar.setAttribute('aria-label', 'Alt gezinme');

        var aktif = aktifSayfa();

        BAR_OGELERI.forEach(function (oge) {
            var a = document.createElement('a');
            a.className = 'cm-altbar-oge' + (oge.pro ? ' cm-altbar-pro' : '');
            a.href = oge.sayfa;

            // Aktif sayfa vurgusu hem renkle hem aria-current ile verilir
            // pro.html de bardaki Pro sekmesinin altinda sayilir
            if (oge.sayfa === aktif || (oge.pro && aktif === 'pro.html')) {
                a.classList.add('cm-altbar-aktif');
                a.setAttribute('aria-current', 'page');
            }

            a.appendChild(ikon(oge.yol));

            var etiket = document.createElement('span');
            etiket.textContent = oge.ad;
            a.appendChild(etiket);

            altBar.appendChild(a);
        });

        document.body.appendChild(altBar);
    }

    function ozelPosterDepodanYenile() {
        try { var h = localStorage.getItem(OZEL_POSTER_KEY); ozelPosterHarita = h ? JSON.parse(h) : {}; }
        catch (_) { ozelPosterHarita = {}; }
        tumSayfadaOzelPosterUygula();
    }
    window.addEventListener('pageshow', ozelPosterDepodanYenile);
    document.addEventListener('film-detay-hazir', ozelPosterDepodanYenile);
    window.addEventListener('storage', function (ev) { if (ev.key === OZEL_POSTER_KEY) ozelPosterDepodanYenile(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ozelPosterDepodanYenile(); });

    function hazir() {
        basla();
        tumSayfadaOzelPosterUygula();
        degisiklikIzle();
        altBarKur();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hazir);
    } else {
        hazir();
    }
})();

// Birlesik LABY sunucusunda (/musiclaby/) Laby ana sayfa dugmesini kok '/' adresine bagla
(function __labyBirlesikDonus() {
  if (!/^\/musiclaby(\/|$)/i.test(location.pathname)) return;
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('a.cm-header-laby, a[href*="laby-portal.onrender.com"]').forEach(function (a) {
      a.href = '/';
    });
  });
})();

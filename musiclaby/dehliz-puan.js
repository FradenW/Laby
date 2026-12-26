// dehliz-puan.js — Film detayında "Dehliz Derinliği" puanlaması ve yorumlar.
//
// NEDEN AYRI DOSYA: film-detay.js zaten 25 KB ve tek bir DOMContentLoaded
// blogu içinde; oraya 400 satır daha eklemek bakımı zorlaştırırdı. Bu dosya
// kendi kendine yeten bir modül: film id'sini URL'den okur, DOM'u kurar.
//
// YIKICI OLMAYAN TASARIM: film-detay.js ile aynı anda çalışır ama ona
// dokunmaz; kendi konteynerlerini kendisi doldurur (#dehliz-alani,
// #yorum-alani). Yükleme sırası önemsiz.
//
// BAĞIMLILIK: kullanici.js'in açtığı window.CM (api, kullaniciAl, bildir).
// CM yoksa (kullanici.js yüklenmediyse) sessizce çıkar — sayfa bozulmaz.

(function () {
    'use strict';

    // ── Bağımlılık kontrolü ──────────────────────────────────────────────
    // CM yoksa hiçbir şey yapma. album-detay.html kullanici.js'i defer ile
    // yüklüyor; bu dosya da defer olduğu için CM hazır olur, ama yine de
    // savunmacı davranıyoruz.
    function cmHazir(fn) {
        if (window.CM) return fn(window.CM);
        var deneme = 0;
        var zamanlayici = setInterval(function () {
            if (window.CM) { clearInterval(zamanlayici); fn(window.CM); }
            else if (++deneme > 40) clearInterval(zamanlayici);   // ~2 sn sonra vazgeç
        }, 50);
    }

    // ── Film id'si ───────────────────────────────────────────────────────
    function filmIdAl() {
        return new URLSearchParams(window.location.search).get('id');
    }

    // ── Görünüm yardımcıları ─────────────────────────────────────────────
    function eleman(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    // Tarihi "3 gün önce" biçiminde yaz — yorumlarda tam tarih gürültülü.
    function zamanMetni(iso) {
        var t = new Date(iso);
        if (isNaN(t.getTime())) return '';
        var fark = (Date.now() - t.getTime()) / 1000;
        if (fark < 60) return 'az önce';
        if (fark < 3600) return Math.floor(fark / 60) + ' dakika önce';
        if (fark < 86400) return Math.floor(fark / 3600) + ' saat önce';
        if (fark < 2592000) return Math.floor(fark / 86400) + ' gün önce';
        return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // ══════════════════════════════════════════════════════════════════════
    //  PUANLAMA — "Dehliz Derinliği"
    // ══════════════════════════════════════════════════════════════════════
    function puanlamaKur(CM, filmId) {
        var ozetKutu = document.getElementById('dehliz-ozet');
        var oyKutu   = document.getElementById('dehliz-oy');
        var girisNotu = document.getElementById('dehliz-giris-notu');
        if (!ozetKutu || !oyKutu) return;

        // Puanlama durumu her yenilendiginde saklanir ki kullanici degisince
        // agdan tekrar cekmek gerekmesin (tek istek yeter).
        //
        // ONEMLI: bu bildirim, kullaniciDinle'den ONCE tanimlanmali. Cunku
        // kullaniciDinle kayit aninda dinleyiciyi HEMEN cagirir; sonOzet
        // tanimli degilse "undefined" hatasi alinir.
        var sonOzet = { ortalama: 0, adet: 0, dagilim: {}, benim: null };

        // Kullanici bilgisi ASENKRON gelir (/api/ben). Bu modul bir kez
        // cizerse, giris yapmis kullaniciya hala "giris yapmalisin" gosterir
        // — gercekte yasanan hata buydu. Cozum: kullanici degisimini dinle ve
        // yeniden ciz. (Ozet/dagilim herkese ayni; yalnizca oy bolumu degisir.)
        CM.kullaniciDinle(function () {
            ciz(sonOzet);
        });

        // Başlıktaki rozet (IMDb'nin yanında). Film detay sayfasında yoksa
        // (başka bir sayfada çalışıyorsa) sessizce atlanır.
        //
        // NEDEN AYRI: rozet başlıkta, özet kutusu sağ sütunda. İkisi ayrı
        // yerlerde ama TEK veri kaynağından beslenmeli — o yüzden aynı
        // ciz() içinde güncellenir, ikinci bir ağ isteği yapılmaz.
        function rozetiGuncelle(veri) {
            var rozet = document.getElementById('film-dehliz-rozet');
            if (!rozet) return;
            rozet.innerHTML = '';

            if (!veri.adet) {
                rozet.className = 'dehliz-rozet bos';
                rozet.textContent = 'Henüz puanlanmadı';
                rozet.title = 'Bu dizie henüz kimse derinlik ölçüsü bırakmadı';
                return;
            }

            rozet.className = 'dehliz-rozet';
            rozet.appendChild(eleman('b', null, veri.ortalama.toFixed(1)));
            rozet.appendChild(document.createTextNode(
                '/10 · ' + veri.adet + ' kişi'));
            rozet.title = 'MusicLaby kullanıcılarının verdiği ortalama derinlik';
        }

        function ciz(veri) {
            sonOzet = veri;
            var kullanici = CM.kullaniciAl();

            // Başlıktaki rozeti de aynı veriyle tazele
            rozetiGuncelle(veri);

            // ── Ortalama + dağılım ──────────────────────────────────────
            ozetKutu.innerHTML = '';

            if (!veri.adet) {
                // Kısa tutuldu (kullanıcı: "açıklamaları silebilirsin").
                ozetKutu.appendChild(eleman('p', 'dehliz-alt-yazi',
                    'Henüz ölçen olmadı.'));
            } else {
                var ort = eleman('div', 'dehliz-ortalama');
                ort.appendChild(eleman('span', 'dehliz-buyuk', veri.ortalama.toFixed(1)));
                ort.appendChild(eleman('span', 'dehliz-buyuk-on', '/ 10  •  ' + veri.adet + ' kişi'));
                ozetKutu.appendChild(ort);

                // Dağılım grafiği: 10 çubuk, yüksekliği oy sayısıyla orantılı.
                // En yüksek çubuk 44px — kutu 48px, tepede nefes payı kalsın.
                var grafik = eleman('div', 'dehliz-dagilim');
                var enCok = 1;
                for (var i = 1; i <= 10; i++) enCok = Math.max(enCok, veri.dagilim[i] || 0);
                for (var p = 1; p <= 10; p++) {
                    var n = veri.dagilim[p] || 0;
                    var cubuk = eleman('div', 'dagilim-cubuk' + (n ? ' dolu' : ''));
                    if (veri.benim === p) cubuk.classList.add('vurgu');
                    cubuk.style.height = n ? Math.max(6, Math.round((n / enCok) * 44)) + 'px' : '3px';
                    cubuk.title = p + ' → ' + n + ' kişi';
                    grafik.appendChild(cubuk);
                }
                ozetKutu.appendChild(grafik);
            }

            // ── Oy ölçeği ───────────────────────────────────────────────
            oyKutu.innerHTML = '';

            if (!kullanici) {
                // Girişsiz ziyaretçi: ölçek gösterilmez, davet gösterilir.
                if (girisNotu) {
                    girisNotu.style.display = 'block';
                    girisNotu.innerHTML = '';
                    girisNotu.appendChild(document.createTextNode(
                        'Kendi derinlik ölçünü bırakmak için '));
                    var a = eleman('a', null, 'giriş yapmalısın');
                    a.href = 'hesap.html';
                    girisNotu.appendChild(a);
                    girisNotu.appendChild(document.createTextNode('.'));
                }
                return;
            }
            if (girisNotu) girisNotu.style.display = 'none';

            var olcek = eleman('div', 'dehliz-olcek');
            olcek.setAttribute('role', 'group');
            olcek.setAttribute('aria-label', 'Film derinliği puanı');

            for (var s = 1; s <= 10; s++) {
                (function (deger) {
                    var adim = eleman('button', 'dehliz-adim');
                    adim.type = 'button';
                    // Dolgu yüksekliği değerle artar: 1 → %14, 10 → %100
                    adim.style.setProperty('--dolgu', (14 + (deger - 1) * 9.6).toFixed(1) + '%');
                    adim.appendChild(eleman('span', null, deger));
                    adim.title = deger + ' / 10';
                    if (veri.benim === deger) adim.classList.add('secili');
                    adim.addEventListener('click', function () { gonder(deger); });
                    olcek.appendChild(adim);
                })(s);
            }
            oyKutu.appendChild(olcek);

            var alt = eleman('div', 'dehliz-olcek-alt');
            alt.appendChild(eleman('span', null, 'yüzey'));
            alt.appendChild(eleman('span', null, 'dip'));
            oyKutu.appendChild(alt);

            var aksiyon = eleman('div', 'dehliz-aksiyon');
            if (veri.benim) {
                // "✓" yerine ikon: emoji degil, dolu SVG (ikonlar.js doldurur).
                // data-ikon birakilir; ikonlar.js MutationObserver'i cevirir.
                var durum = eleman('span', 'dehliz-durum');
                var tik = eleman('span', 'cm-ikon-metin cm-ikon-onay');
                tik.setAttribute('data-ikon', 'onay');
                durum.appendChild(tik);
                durum.appendChild(document.createTextNode(
                    ' Senin ölçün: ' + veri.benim + '/10'));
                aksiyon.appendChild(durum);

                var geri = eleman('button', 'dehliz-geri-al', 'Puanı geri al');
                geri.type = 'button';
                geri.addEventListener('click', function () {
                    CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/puan',
                        { yontem: 'DELETE' })
                        .then(yenile)
                        .catch(function (e) { CM.bildir(e.message || 'Puan geri alınamadı'); });
                });
                aksiyon.appendChild(geri);
            } else {
                aksiyon.appendChild(eleman('span', 'dehliz-giris-notu',
                    'Bir çubuğa dokun, ölçünü bırak.'));
            }
            oyKutu.appendChild(aksiyon);
        }

        function gonder(deger) {
            CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/puan', {
                yontem: 'PUT',
                govde: { puan: deger },
            })
                .then(function () { CM.bildir('Ölçün kaydedildi: ' + deger + '/10'); return yenile(); })
                .catch(function (e) { CM.bildir(e.message || 'Puan kaydedilemedi'); });
        }

        function yenile() {
            return CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/puan')
                .then(ciz)
                .catch(function () {
                    ozetKutu.innerHTML = '';
                    ozetKutu.appendChild(eleman('p', 'dehliz-alt-yazi',
                        'Puanlar şu an yüklenemedi.'));
                });
        }

        yenile();
    }

    // ══════════════════════════════════════════════════════════════════════
    //  YORUMLAR — "Dehliz Notları"
    // ══════════════════════════════════════════════════════════════════════
    function yorumlariKur(CM, filmId) {
        var formKutu = document.getElementById('yorum-formu');
        var listeKutu = document.getElementById('yorum-liste');
        var sayiEtiket = document.getElementById('yorum-sayi');
        if (!formKutu || !listeKutu) return;

        var EN_COK = 1500;

        // Kullanici SABIT TUTULMAZ: asenkron gelir ve sonradan degisir.
        // Her cizimde CM.kullaniciAl() ile taze deger okunur. (Ilk surumde
        // bir kez okunuyordu; giris yapmis kullaniciya form hic cikmiyordu.)
        function kullaniciVarMi() { return !!CM.kullaniciAl(); }

        // Kullanici degisince yorumlari yeniden ciz (form + "sen" etiketleri)
        CM.kullaniciDinle(function () { yenile(); });

        function cizForm(benim) {
            formKutu.innerHTML = '';
            if (!kullaniciVarMi()) return;   // girişsiz: form yerine liste altında not var

            var kutu = eleman('div', 'yorum-yaz-kutu');

            var ta = eleman('textarea');
            ta.placeholder = 'Bu dehlizde ne gördün? Spoiler vermeden anlat…';
            ta.maxLength = EN_COK;
            ta.value = benim ? benim.metin : '';
            kutu.appendChild(ta);

            var alt = eleman('div', 'yorum-yaz-alt');
            var sayac = eleman('span', 'yorum-sayac', ta.value.length + ' / ' + EN_COK);
            alt.appendChild(sayac);

            var sagTaraf = eleman('div');

            var dugme = eleman('button', 'yorum-dugme', benim ? 'Güncelle' : 'Bırak');
            dugme.type = 'button';
            dugme.disabled = !ta.value.trim();

            ta.addEventListener('input', function () {
                sayac.textContent = ta.value.length + ' / ' + EN_COK;
                sayac.classList.toggle('asim', ta.value.length > EN_COK);
                dugme.disabled = !ta.value.trim();
            });

            dugme.addEventListener('click', function () {
                var metin = ta.value.trim();
                if (!metin) return;
                dugme.disabled = true;

                CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/yorum', {
                    yontem: 'PUT',
                    govde: { metin: metin },
                })
                    .then(function () {
                        CM.bildir(benim ? 'Notun güncellendi' : 'Notun bırakıldı');
                        return yenile();
                    })
                    .catch(function (e) {
                        dugme.disabled = false;
                        CM.bildir(e.message || 'Not kaydedilemedi');
                    });
            });

            sagTaraf.appendChild(dugme);

            if (benim) {
                var iptal = eleman('button', 'yorum-iptal', 'Vazgeç');
                iptal.type = 'button';
                iptal.addEventListener('click', function () {
                    ta.value = benim.metin;
                    sayac.textContent = ta.value.length + ' / ' + EN_COK;
                    dugme.disabled = false;
                });
                sagTaraf.appendChild(iptal);
            }

            alt.appendChild(sagTaraf);
            kutu.appendChild(alt);
            formKutu.appendChild(kutu);
        }

        function cizListe(veri) {
            listeKutu.innerHTML = '';

            if (sayiEtiket) {
                sayiEtiket.textContent = veri.yorumlar.length
                    ? '(' + veri.yorumlar.length + ')'
                    : '';
            }

            // Başlıktaki "Dehliz Notları" butonunun sayacını da tazele.
            // Butonu kullanici.js kurar (o dosya film aksiyonunu çizerken
            // yorum sayısını henüz BİLMEZ — yorumlar ayrı uçtan gelir).
            // Bu yüzden sayıyı buradan, öğrendiğimiz an yazıyoruz.
            var aksiyonKap = document.getElementById('cm-film-aksiyon');
            var notlarDugmesi = aksiyonKap && aksiyonKap._notlarDugmesi;
            if (notlarDugmesi) {
                var sayiSpan = notlarDugmesi.querySelector('.cm-buton-sayi');
                if (sayiSpan) {
                    sayiSpan.textContent = veri.yorumlar.length
                        ? ' (' + veri.yorumlar.length + ')' : '';
                }
            }

            if (!veri.yorumlar.length) {
                listeKutu.appendChild(eleman('p', 'yorum-bos',
                    kullaniciVarMi()
                        ? 'Bu dehlize henüz not bırakılmamış. İlk izi sen bırak.'
                        : 'Bu dehlize henüz not bırakılmamış.'));
                if (!kullaniciVarMi()) {
                    var not = eleman('p', 'yorum-bos');
                    not.appendChild(document.createTextNode('Not bırakmak için '));
                    var a = eleman('a', null, 'giriş yapmalısın');
                    a.href = 'hesap.html';
                    a.style.color = '#58a6ff';
                    not.appendChild(a);
                    not.appendChild(document.createTextNode('.'));
                    listeKutu.appendChild(not);
                }
                return;
            }

            veri.yorumlar.forEach(function (y) {
                var kart = eleman('div', 'yorum-kart');

                var bas = eleman('div', 'yorum-bas');
                var ad = eleman('a', 'yorum-ad', y.kadi);
                ad.href = 'sanatci.html?isim=' + encodeURIComponent(y.kadi);
                bas.appendChild(ad);

                // ── Sahip rozeti (12 Ekim 2026) ──────────────────────────
                // Yorum sahibinin HERKESE ACIK rozeti adin yaninda gorunur.
                // Sunucu yalnizca aktif Pro rozeti doner ('yok' ise atla).
                // rozet.js yuklenmemisse sessizce atla.
                if (y.rozet && y.rozet !== 'yok' &&
                    window.Rozet && typeof window.Rozet.svg === 'function') {
                    bas.appendChild(window.Rozet.svg(y.rozet, 13));
                }

                if (y.benim) bas.appendChild(eleman('span', 'yorum-benim-etiket', 'sen'));

                var zaman = eleman('span', 'yorum-tarih', zamanMetni(y.olusturma));
                if (y.duzenlendi) zaman.textContent += '  •  düzenlendi';
                bas.appendChild(zaman);
                kart.appendChild(bas);

                kart.appendChild(eleman('p', 'yorum-metin', y.metin));

                if (y.benim) {
                    var islem = eleman('div', 'yorum-islem');

                    var duzenle = eleman('button', null, 'Düzenle');
                    duzenle.type = 'button';
                    duzenle.addEventListener('click', function () {
                        var ta = formKutu.querySelector('textarea');
                        if (ta) {
                            ta.value = y.metin;
                            ta.dispatchEvent(new Event('input'));
                            ta.focus();
                            ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    });
                    islem.appendChild(duzenle);

                    var sil = eleman('button', 'sil', 'Sil');
                    sil.type = 'button';
                    sil.addEventListener('click', function () {
                        if (!window.confirm('Notun silinsin mi?')) return;
                        CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/yorum',
                            { yontem: 'DELETE' })
                            .then(function () { CM.bildir('Notun silindi'); return yenile(); })
                            .catch(function (e) { CM.bildir(e.message || 'Silinemedi'); });
                    });
                    islem.appendChild(sil);

                    kart.appendChild(islem);
                }

                listeKutu.appendChild(kart);
            });
        }

        function yenile() {
            return CM.api('/api/filmler/' + encodeURIComponent(filmId) + '/yorumlar')
                .then(function (veri) {
                    cizForm(veri.benim);
                    cizListe(veri);
                })
                .catch(function () {
                    listeKutu.innerHTML = '';
                    listeKutu.appendChild(eleman('p', 'yorum-hata',
                        'Yorumlar şu an yüklenemedi.'));
                });
        }

        yenile();
    }

    // ── Başlat ───────────────────────────────────────────────────────────
    function basla() {
        var filmId = filmIdAl();
        if (!filmId) return;   // film detay sayfası değil

        // Konteynerler bu dosya yüklenirken hazır olmayabilir (script head'de
        // defer ile geliyor, DOM parse'ı bitmiş olur — yine de kontrol).
        cmHazir(function (CM) {
            puanlamaKur(CM, filmId);
            yorumlariKur(CM, filmId);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();


    document.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest && ev.target.closest('[data-yorum-sikayet]');
        if (!btn) return;
        var yId = btn.getAttribute('data-yorum-sikayet');
        var sebep = prompt('Şikayet sebebini kısaca yazar mısın? (Spam, hakaret, spoiler vb.)');
        if (!sebep || !sebep.trim()) return;
        if (window.CM && window.CM.api) {
            window.CM.api('/api/geri-bildirim', {
                yontem: 'POST',
                govde: { tur: 'yorum_sikayet', mesaj: 'Yorum #' + yId + ': ' + sebep.trim() }
            }).then(function () {
                if (window.CM.bildir) window.CM.bildir('Şikayetiniz moderasyona iletildi');
            }).catch(function () {
                if (window.CM.bildir) window.CM.bildir('Şikayet gönderilemedi');
            });
        }
    });

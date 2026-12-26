// dehliz-robot.js — CineLaby yapay zeka rehberi (istemci arayuzu)
//
// NE YAPAR: Sag altta yuzen bir dugme koyar. Tiklayinca sohbet paneli acilir;
// kullanici sorusunu yazar, sunucudaki /api/robot'a gonderilir, cevap
// baloncuk olarak gelir. Cevabin altinda "kaynak albümler" kisayollari cikar.
//
// NEDEN AYRI DOSYA: film-detay.js ve dehliz-puan.js zaten kendi islerini
// yapiyor; robot HER sayfada calismali. Ayri bir kendine-yeten modul, her
// sayfaya tek <script> etiketiyle eklenir.
//
// GORUNURLUK KARARI: Panel HER sayfada var — kullanici film detayinda,
// turler sayfasinda ya da ana sayfada soru sorabilmeli. Mobilde tam ekran
// olur (alt bar'i kapatmaz, ustunde durur).
//
// BAGIMSIZLIK: window.CM'e IHTIYAC DUYMAZ (giris gerektirmiyor). Yalnizca
// kendi API cagrisini yapar. CM varsa bildir() ile toast gosterir.

(function () {
    'use strict';

    // API adresi: kullanici.js (CM) varsa oradan alinir — boylece jetonlu
    // istekler ve ortam farki (localhost / Render) dogru cozulur.
    // CM YOKSA bos birakilir: ayni origin'e istek gider, bu da dogru
    // davranistir (sayfa zaten ayni sunucudan servis ediliyor).
    //
    // NOT: bu dosya `defer` ile ve kullanici.js'ten SONRA yuklenir, yani
    // pratikte CM hazirdir. Yine de okuma anlik yapilmaz — asagida
    // apiAl() ile HER istekte taze okunur.
    function apiAl() {
        return (window.CM && window.CM.API) || '';
    }

    // ── Durum ────────────────────────────────────────────────────────────
    var panelAcik = false;
    var gecmis = [];          // [{rol:'kullanici'|'robot', metin}] — en fazla 8 tasinir
    var bekliyor = false;
    var hazir = null;         // sunucuda robot yapilandirilmis mi (null = bilinmiyor)

    var EN_COK_SORU = 500;

    // ── Kucuk yardimcilar ────────────────────────────────────────────────
    function el(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    // Metni guvenli HTML'e cevirir: satir sonlari <br>, **kalin** -> <strong>.
    // GUVENLIK: once TUM HTML kacirilir, sonra yalnizca izin verdigimiz iki
    // kalip geri acilir. Model cikti uretiyor ama yine de guvenmeyiz —
    // zararli bir <script> etiketi sayfaya sizamaz.
    function guvenliHtml(metin) {
        var k = String(metin)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');

        // **kalin** -> <strong>
        k = k.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
        // `kod` -> <code>
        k = k.replace(/`([^`\n]+)`/g, '<code>$1</code>');
        // Satir basindaki "- " veya "* " -> madde isareti
        k = k.replace(/^\s*[-*]\s+/gm, '• ');
        k = k.replace(/\n/g, '<br>');
        return k;
    }

    // ── Panel iskeleti ───────────────────────────────────────────────────
    var dugme, panel, liste, girdi, gonderDugmesi, durumYazisi;

    function iskeletKur() {
        if (dugme) return;

        // Yuzen dugme
        dugme = el('button', 'cm-robot-dugme');
        dugme.type = 'button';
        dugme.setAttribute('aria-label', 'MusicLaby rehberine sor');
        dugme.title = 'MusicLaby rehberine sor';
        if (window.CMIkon) dugme.innerHTML = CMIkon.html('parilti', 24);
        else dugme.textContent = '?';
        dugme.addEventListener('click', acKapa);
        document.body.appendChild(dugme);

        // Panel
        panel = el('div', 'cm-robot-panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'MusicLaby rehberi');
        panel.style.display = 'none';

        // Baslik
        var bas = el('div', 'cm-robot-bas');
        var basSol = el('div', 'cm-robot-bas-sol');
        var basIkon = el('span', 'cm-robot-bas-ikon');
        if (window.CMIkon) basIkon.innerHTML = CMIkon.html('girdap', 18);
        basSol.appendChild(basIkon);
        basSol.appendChild(el('span', 'cm-robot-bas-ad', 'MusicLaby Rehberi'));
        bas.appendChild(basSol);

        var kapat = el('button', 'cm-robot-kapat');
        kapat.type = 'button';
        kapat.setAttribute('aria-label', 'Kapat');
        if (window.CMIkon) kapat.innerHTML = CMIkon.html('capraz', 16);
        else kapat.textContent = '✕';
        kapat.addEventListener('click', acKapa);
        bas.appendChild(kapat);
        panel.appendChild(bas);

        // Mesaj listesi
        liste = el('div', 'cm-robot-liste');
        liste.setAttribute('aria-live', 'polite');
        panel.appendChild(liste);

        // Alt: giris alani
        var alt = el('div', 'cm-robot-alt');
        girdi = el('textarea', 'cm-robot-girdi');
        girdi.placeholder = 'Bir albüm, grup, müzisyen ya da yıl sor…';
        girdi.rows = 1;
        girdi.maxLength = EN_COK_SORU;
        girdi.addEventListener('input', function () {
            // Alan icerige gore buyusun (tek satirdan en fazla ~4 satira)
            girdi.style.height = 'auto';
            girdi.style.height = Math.min(girdi.scrollHeight, 96) + 'px';
        });
        girdi.addEventListener('keydown', function (e) {
            // Enter gonderir, Shift+Enter alt satir (yaygin sohbet aliskanligi)
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                gonder();
            }
        });
        alt.appendChild(girdi);

        gonderDugmesi = el('button', 'cm-robot-gonder');
        gonderDugmesi.type = 'button';
        gonderDugmesi.setAttribute('aria-label', 'Gönder');
        if (window.CMIkon) gonderDugmesi.innerHTML = CMIkon.html('ileri', 18);
        else gonderDugmesi.textContent = '→';
        gonderDugmesi.addEventListener('click', gonder);
        alt.appendChild(gonderDugmesi);
        panel.appendChild(alt);

        // Alt not
        durumYazisi = el('p', 'cm-robot-not',
            'Cevaplar sitenin kendi kütüphanesinden üretilir.');
        panel.appendChild(durumYazisi);

        document.body.appendChild(panel);

        // Karsilama mesaji
        karsilama();
    }

    function karsilama() {
        baloncukEkle('robot',
            'Merhaba. MusicLaby kütüphanesindeki albümleri, müzisyenleri, ' +
            'grupları, türleri ve yılları sorabilirsin.\n\n' +
            'Örnek: "Metallica en çok hangi albümleriyle tanınır?"');
    }

    // ── Mesaj baloncuklari ───────────────────────────────────────────────
    function baloncukEkle(rol, metin, kaynaklar) {
        var sar = el('div', 'cm-robot-satir cm-robot-' + rol);
        var b = el('div', 'cm-robot-baloncuk');
        if (rol === 'robot') {
            // Model ciktisi: guvenliHtml'den gecer (bkz. yukarisi)
            b.innerHTML = guvenliHtml(metin);
        } else {
            b.textContent = metin;
        }
        sar.appendChild(b);

        // Kaynak filmler: tek tikla filme giden kucuk cipler.
        // NEDEN: cevabin dayanagi gorunur olsun; kullanici "nereden biliyor"
        // diye sormak zorunda kalmasin.
        if (kaynaklar && kaynaklar.length) {
            var kaynakKutu = el('div', 'cm-robot-kaynaklar');
            kaynaklar.forEach(function (f) {
                var a = el('a', 'cm-robot-kaynak');
                a.href = 'album-detay.html?id=' + encodeURIComponent(f.id);
                a.textContent = f.ad + (f.yil ? ' (' + f.yil + ')' : '');
                kaynakKutu.appendChild(a);
            });
            sar.appendChild(kaynakKutu);
        }

        liste.appendChild(sar);
        kaydir();
        return sar;
    }

    function kaydir() {
        liste.scrollTop = liste.scrollHeight;
    }

    // "Yaziyor..." gostergesi — kullanici bekledigini anlasin
    var bekleyenSatir = null;
    function bekleyenGoster() {
        if (bekleyenSatir) return;
        bekleyenSatir = el('div', 'cm-robot-satir cm-robot-robot');
        var b = el('div', 'cm-robot-baloncuk cm-robot-yaziyor');
        b.appendChild(el('span', 'cm-robot-nokta'));
        b.appendChild(el('span', 'cm-robot-nokta'));
        b.appendChild(el('span', 'cm-robot-nokta'));
        bekleyenSatir.appendChild(b);
        liste.appendChild(bekleyenSatir);
        kaydir();
    }

    function bekleyenGizle() {
        if (bekleyenSatir && bekleyenSatir.parentNode) {
            bekleyenSatir.parentNode.removeChild(bekleyenSatir);
        }
        bekleyenSatir = null;
    }

    // ── Gonderme ─────────────────────────────────────────────────────────
    function gonder() {
        var soru = girdi.value.trim();
        if (!soru || bekliyor) return;

        baloncukEkle('kullanici', soru);
        girdi.value = '';
        girdi.style.height = 'auto';

        bekliyor = true;
        gonderDugmesi.disabled = true;
        girdi.disabled = true;
        bekleyenGoster();

        // Gecmisi gonder: sunucu son birkac turu tasir, "peki ya 2001?" gibi
        // takip sorulari baglam bulabilsin.
        var istekGovdesi = {
            soru: soru,
            gecmis: gecmis.slice(-6),
        };

        fetch(apiAl() + '/api/robot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(istekGovdesi),
        })
            .then(function (y) {
                return y.json().then(function (v) { return { kod: y.status, veri: v }; });
            })
            .then(function (s) {
                bekleyenGizle();

                if (s.kod === 200 && s.veri.cevap) {
                    baloncukEkle('robot', s.veri.cevap, s.veri.kaynaklar);
                    gecmis.push({ rol: 'kullanici', metin: soru });
                    gecmis.push({ rol: 'robot', metin: s.veri.cevap });
                    if (gecmis.length > 8) gecmis = gecmis.slice(-8);
                } else {
                    baloncukEkle('robot', hataMetni(s.kod, s.veri));
                }
            })
            .catch(function () {
                bekleyenGizle();
                baloncukEkle('robot',
                    'Bağlantı kurulamadı. İnternet bağlantını kontrol edip ' +
                    'tekrar dener misin?');
            })
            .then(function () {
                bekliyor = false;
                gonderDugmesi.disabled = false;
                girdi.disabled = false;
                girdi.focus();
            });
    }

    // Sunucu hata kodlarini kullanici diliyle karsilar.
    // NEDEN: "robot_yanit_vermedi" gibi ham kod kullaniciya hicbir sey demez.
    function hataMetni(kod, veri) {
        var h = veri && veri.hata;

        // KOTA DOLDU: bizim hiz sinirimizden FARKLI. Gunluk ucretsiz
        // kullanim hakki bitti demektir; beklemek dakikalar degil saatler
        // surer. Kullaniciya bunu acikca soylemek gerekir.
        if (h === 'kota_doldu') {
            return 'Rehberin günlük kullanım hakkı doldu. Yarın tekrar ' +
                   'deneyebilirsin — kütüphane ve sitenin geri kalanı ' +
                   'normal çalışmaya devam ediyor.';
        }

        if (kod === 429 || h === 'cok_fazla_soru') {
            return 'Çok hızlı soruyorsun. Bir dakika bekleyip tekrar dener misin?';
        }
        if (kod === 504 || h === 'robot_zaman_asimi') {
            return 'Cevap beklenenden uzun sürdü. Soruyu biraz daha kısa ' +
                   'sorup tekrar dener misin?';
        }
        if (kod === 503 || h === 'robot_yapilandirilmamis') {
            return 'Rehber şu an kullanılamıyor.';
        }
        if (h === 'soru_uzun') {
            return 'Soru çok uzun. Biraz kısaltır mısın?';
        }
        return 'Şu an cevap veremiyorum. Birazdan tekrar dener misin?';
    }

    // ── Ac / kapa ────────────────────────────────────────────────────────
    function acKapa() {
        panelAcik = !panelAcik;
        panel.style.display = panelAcik ? 'flex' : 'none';
        dugme.classList.toggle('acik', panelAcik);
        document.body.classList.toggle('cm-robot-acik', panelAcik);

        if (panelAcik) {
            // Klavye kisayolu: Esc kapatir
            document.addEventListener('keydown', escDinle);
            setTimeout(function () { girdi.focus(); }, 60);
            kaydir();
        } else {
            document.removeEventListener('keydown', escDinle);
        }
    }

    function escDinle(e) {
        if (e.key === 'Escape' && panelAcik) acKapa();
    }

    // ── Baslat ───────────────────────────────────────────────────────────
    // Sunucuya once "robot hazir mi" diye sorariz.
    //
    // KARAR: hazir=false ise dugme HIC gosterilmez. NEDEN: anahtar
    // tanimlanmamis bir kurulumda kalici olarak bozuk bir dugme gostermek
    // kullaniciyi yaniltir. Sunucu "bu ozellik kapali" diyorsa kapali kalsin.
    //
    // ANCAK ag hatasinda (durum sorgusu hic ulasmadi) davranis FARKLI
    // olmali: bu gecici bir durumdur ve kullanici yine de denemek isteyebilir.
    // O durumda dugmeyi gosteririz; sohbet acilinca hata mesaji cikar.
    function basla() {
        fetch(apiAl() + '/api/robot/durum')
            .then(function (y) { return y.json(); })
            .then(function (v) {
                hazir = !!(v && v.hazir);
                if (hazir) iskeletKur();
                // hazir === false: anahtar yok, dugme gosterme (dogru karar)
            })
            .catch(function () {
                // Sunucuya ulasilamadi: gecici olabilir, dugmeyi goster.
                hazir = true;
                iskeletKur();
                durumYazisi.textContent = 'Sunucuya ulaşılamıyor.';
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

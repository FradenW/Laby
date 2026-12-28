// dehliz-robot.js — MusicLaby Laby Pro Yapay Zeka Rehberi & Kişisel Recap Asistanı
(function () {
    'use strict';

    var SITE_AD = "MusicLaby";
    var DETAY_SAYFA = "album-detay.html";
    var PLACEHOLDER = "Müzik kişiliğini, bu ayki özetini, bir grubu ya da albümü sor…";
    var KARSILAMA_METIN = "Merhaba! Dinlediğin şarkılara, puanlarına ve listelerine göre kişisel müzik analizini çıkarabilir veya 15.200+ albümlük arşiv hakkında sorularını yanıtlayabilirim.";
    var KILIT_ALT = "Dinlediğin şarkılara göre kişilik analizi, benzediğin kurgusal karakter, bu ay en çok hangi tarzı ve grubu dinlediğinin özeti (Recap) yalnızca Laby Pro üyelerine özeldir.";
    var NOT_METIN = "Laby Pro Yapay Zeka · Kişisel müzik geçmişin ve 15.200+ albümlük arşivden üretilir.";
    var POPULER_SORULAR = [
        {
                "ikon": "🧠",
                "metin": "Dinlediğim müziklere göre nasıl bir kişiliğim var?"
        },
        {
                "ikon": "🎸",
                "metin": "Beni hangi kurgusal karaktere veya müzik ikonuna benzetiyorsun?"
        },
        {
                "ikon": "📊",
                "metin": "Bu ay en çok ne tarz dinledim ve hangi grubu dinledim?"
        },
        {
                "ikon": "❤️",
                "metin": "En çok hangi grubu/sanatçıyı seviyorum, müzik ruhum ne?"
        },
        {
                "ikon": "🎵",
                "metin": "Zevkime göre keşfetmem gereken 5 albüm ve grup öner"
        },
        {
                "ikon": "🏆",
                "metin": "Müzik özetimi çıkar (MusicLaby Recap)"
        }
];

    function apiAl() {
        return (window.CM && window.CM.API) || '';
    }

    function jetonAl() {
        try { return localStorage.getItem('cinemaze_jeton') || ''; } catch (_) { return ''; }
    }

    function kullaniciAl() {
        return (window.CM && typeof window.CM.kullaniciAl === 'function') ? window.CM.kullaniciAl() : null;
    }

    function proMu() {
        var k = kullaniciAl();
        if (k && (k.pro || k.labyPro || k.yonetici || String(k.kadi || '').toLowerCase() === 'fraden')) return true;
        return false;
    }

    var panelAcik = false;
    var gecmis = [];
    var bekliyor = false;
    var hazir = null;
    var EN_COK_SORU = 500;

    function el(etiket, sinif, metin) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metin !== undefined && metin !== null) e.textContent = String(metin);
        return e;
    }

    function guvenliHtml(metin) {
        var k = String(metin)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        k = k.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
        k = k.replace(/`([^`\n]+)`/g, '<code>$1</code>');
        k = k.replace(/^\s*[-*]\s+/gm, '• ');
        k = k.replace(/\n/g, '<br>');
        return k;
    }

    var dugme, panel, liste, altBar, girdi, gonderDugmesi, durumYazisi, kilitKap, sorularBtn, sorularBlok;
    var sohbetBasladi = false;

    function iskeletKur() {
        if (dugme) return;

        dugme = el('button', 'cm-robot-dugme');
        dugme.type = 'button';
        dugme.setAttribute('aria-label', SITE_AD + ' Pro Yapay Zeka Rehberi');
        dugme.title = SITE_AD + ' Pro Yapay Zeka Rehberi';
        if (window.CMIkon) dugme.innerHTML = CMIkon.html('parilti', 24);
        else dugme.textContent = '✦';
        dugme.appendChild(el('span', 'cm-robot-dugme-pro', 'PRO'));
        dugme.addEventListener('click', acKapa);
        document.body.appendChild(dugme);

        panel = el('div', 'cm-robot-panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', SITE_AD + ' Yapay Zeka Rehberi');
        panel.style.display = 'none';

        // Baslik
        var bas = el('div', 'cm-robot-bas');
        var basSol = el('div', 'cm-robot-bas-sol');
        var basIkon = el('span', 'cm-robot-bas-ikon');
        if (window.CMIkon) basIkon.innerHTML = CMIkon.html('girdap', 18);
        else basIkon.textContent = '✦';
        basSol.appendChild(basIkon);
        basSol.appendChild(el('span', 'cm-robot-bas-ad', SITE_AD + ' AI'));
        basSol.appendChild(el('span', 'cm-robot-pro-rozet', '✦ PRO'));
        bas.appendChild(basSol);

        var basSag = el('div', 'cm-robot-bas-sag');
        sorularBtn = el('button', 'cm-robot-sorular-toggle', '🔥 Sorular');
        sorularBtn.type = 'button';
        sorularBtn.title = 'En çok sorulan soruları göster';
        sorularBtn.addEventListener('click', function () {
            populerSorulariEkle(true);
        });
        basSag.appendChild(sorularBtn);

        var kapat = el('button', 'cm-robot-kapat');
        kapat.type = 'button';
        kapat.setAttribute('aria-label', 'Kapat');
        if (window.CMIkon) kapat.innerHTML = CMIkon.html('capraz', 16);
        else kapat.textContent = '✕';
        kapat.addEventListener('click', acKapa);
        basSag.appendChild(kapat);
        bas.appendChild(basSag);
        panel.appendChild(bas);

        // Pro Kilit Ekrani (ucretsiz veya girissiz kullanici icin)
        kilitKap = el('div', 'cm-robot-kilit');
        kilitKap.style.display = 'none';
        panel.appendChild(kilitKap);

        // Mesaj listesi (Pro kullanicilar icin)
        liste = el('div', 'cm-robot-liste');
        liste.setAttribute('aria-live', 'polite');
        panel.appendChild(liste);

        // Alt: giris alani
        altBar = el('div', 'cm-robot-alt');
        girdi = el('textarea', 'cm-robot-girdi');
        girdi.placeholder = PLACEHOLDER;
        girdi.rows = 1;
        girdi.maxLength = EN_COK_SORU;
        girdi.addEventListener('input', function () {
            girdi.style.height = 'auto';
            girdi.style.height = Math.min(girdi.scrollHeight, 96) + 'px';
        });
        girdi.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                gonder();
            }
        });
        altBar.appendChild(girdi);

        gonderDugmesi = el('button', 'cm-robot-gonder');
        gonderDugmesi.type = 'button';
        gonderDugmesi.setAttribute('aria-label', 'Gönder');
        if (window.CMIkon) gonderDugmesi.innerHTML = CMIkon.html('ileri', 18);
        else gonderDugmesi.textContent = '→';
        gonderDugmesi.addEventListener('click', function () { gonder(); });
        altBar.appendChild(gonderDugmesi);
        panel.appendChild(altBar);

        durumYazisi = el('p', 'cm-robot-not', NOT_METIN);
        panel.appendChild(durumYazisi);

        document.body.appendChild(panel);

        proGorunumGuncelle();
        kullaniciDinleBagla();
    }

    function kilitEkraniCiz() {
        var kul = kullaniciAl();
        kilitKap.innerHTML = '';

        var rozet = el('div', 'cm-robot-kilit-rozet', '✦ LABY PRO ÖZEL');
        kilitKap.appendChild(rozet);
        kilitKap.appendChild(el('h3', 'cm-robot-kilit-baslik', SITE_AD + ' Yapay Zeka & Kişisel Recap'));
        kilitKap.appendChild(el('p', 'cm-robot-kilit-metin', KILIT_ALT));

        var onizBas = el('div', 'cm-robot-sorular-baslik', '🔥 En Çok Sorulan Sorular (Pro)');
        kilitKap.appendChild(onizBas);

        var onizListe = el('div', 'cm-robot-sorular-izgara');
        POPULER_SORULAR.slice(0, 4).forEach(function (s) {
            var item = el('div', 'cm-robot-soru-cip kilitli');
            item.appendChild(el('span', 'cm-robot-soru-ikon', s.ikon));
            item.appendChild(el('span', 'cm-robot-soru-metin', s.metin));
            item.appendChild(el('span', 'cm-robot-soru-kilit', '🔒'));
            onizListe.appendChild(item);
        });
        kilitKap.appendChild(onizListe);

        var aksiyon = el('div', 'cm-robot-kilit-aksiyon');
        var proBtn = el('a', 'cm-robot-kilit-cta', '✦ Laby Pro\'ya Geç →');
        proBtn.href = 'pro.html';
        aksiyon.appendChild(proBtn);

        if (!kul) {
            var girisBtn = el('a', 'cm-robot-kilit-ikincil', 'Zaten Pro musun? Giriş Yap');
            girisBtn.href = 'hesap.html';
            aksiyon.appendChild(girisBtn);
        }
        kilitKap.appendChild(aksiyon);
    }

    function populerSorulariEkle(yenile) {
        if (!liste) return;
        if (yenile && sorularBlok && sorularBlok.parentNode) {
            sorularBlok.parentNode.removeChild(sorularBlok);
        }
        sorularBlok = el('div', 'cm-robot-sorular-kutu');
        sorularBlok.appendChild(el('div', 'cm-robot-sorular-baslik', '🔥 En Çok Sorulan Sorular'));
        var izgara = el('div', 'cm-robot-sorular-izgara');
        POPULER_SORULAR.forEach(function (s) {
            var btn = el('button', 'cm-robot-soru-cip');
            btn.type = 'button';
            btn.appendChild(el('span', 'cm-robot-soru-ikon', s.ikon));
            btn.appendChild(el('span', 'cm-robot-soru-metin', s.metin));
            btn.addEventListener('click', function () {
                if (bekliyor) return;
                gonder(s.metin);
            });
            izgara.appendChild(btn);
        });
        sorularBlok.appendChild(izgara);
        liste.appendChild(sorularBlok);
        kaydir();
    }

    function karsilamaKur() {
        if (sohbetBasladi) return;
        sohbetBasladi = true;
        baloncukEkle('robot', KARSILAMA_METIN);
        populerSorulariEkle(false);
    }

    function proGorunumGuncelle() {
        if (!panel) return;
        var acik = proMu();
        if (acik) {
            kilitKap.style.display = 'none';
            liste.style.display = 'flex';
            altBar.style.display = 'flex';
            durumYazisi.style.display = 'block';
            if (sorularBtn) sorularBtn.style.display = 'inline-flex';
            karsilamaKur();
        } else {
            kilitEkraniCiz();
            kilitKap.style.display = 'flex';
            liste.style.display = 'none';
            altBar.style.display = 'none';
            durumYazisi.style.display = 'none';
            if (sorularBtn) sorularBtn.style.display = 'none';
        }
    }

    var dinleyiciBagli = false;
    function kullaniciDinleBagla() {
        if (dinleyiciBagli) return;
        if (window.CM && typeof window.CM.kullaniciDinle === 'function') {
            dinleyiciBagli = true;
            window.CM.kullaniciDinle(function () { proGorunumGuncelle(); });
        } else {
            setTimeout(kullaniciDinleBagla, 200);
        }
    }

    function baloncukEkle(rol, metin, kaynaklar) {
        var sar = el('div', 'cm-robot-satir cm-robot-' + rol);
        var b = el('div', 'cm-robot-baloncuk');
        if (rol === 'robot') b.innerHTML = guvenliHtml(metin);
        else b.textContent = metin;
        sar.appendChild(b);

        if (kaynaklar && kaynaklar.length) {
            var kaynakKutu = el('div', 'cm-robot-kaynaklar');
            kaynaklar.forEach(function (f) {
                var a = el('a', 'cm-robot-kaynak');
                a.href = DETAY_SAYFA + '?id=' + encodeURIComponent(f.id);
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
        if (liste) liste.scrollTop = liste.scrollHeight;
    }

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

    function gonder(hazirSoru) {
        if (!proMu()) {
            proGorunumGuncelle();
            return;
        }
        var soru = (typeof hazirSoru === 'string' ? hazirSoru : girdi.value).trim();
        if (!soru || bekliyor) return;

        baloncukEkle('kullanici', soru);
        if (typeof hazirSoru !== 'string') {
            girdi.value = '';
            girdi.style.height = 'auto';
        }

        bekliyor = true;
        gonderDugmesi.disabled = true;
        girdi.disabled = true;
        bekleyenGoster();

        var basliklar = { 'Content-Type': 'application/json' };
        var jeton = jetonAl();
        if (jeton) basliklar['Authorization'] = 'Bearer ' + jeton;

        fetch(apiAl() + '/api/robot', {
            method: 'POST',
            headers: basliklar,
            body: JSON.stringify({
                soru: soru,
                mesaj: soru,
                gecmis: gecmis.slice(-8),
            }),
        })
            .then(function (y) {
                return y.json().catch(function () { return {}; }).then(function (v) { return { kod: y.status, veri: v }; });
            })
            .then(function (s) {
                bekleyenGizle();
                var yanitMetin = s.veri && (s.veri.cevap || s.veri.yanit);
                if (s.kod === 200 && yanitMetin) {
                    baloncukEkle('robot', yanitMetin, s.veri.kaynaklar);
                    gecmis.push({ rol: 'kullanici', metin: soru });
                    gecmis.push({ rol: 'robot', metin: yanitMetin });
                    if (gecmis.length > 10) gecmis = gecmis.slice(-10);
                } else if (s.kod === 403 && s.veri && s.veri.hata === 'pro_gerekli') {
                    proGorunumGuncelle();
                    baloncukEkle('robot', 'Bu özellik yalnızca Laby Pro üyelerine özeldir.');
                } else {
                    baloncukEkle('robot', hataMetni(s.kod, s.veri));
                }
            })
            .catch(function () {
                bekleyenGizle();
                baloncukEkle('robot', 'Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dener misin?');
            })
            .then(function () {
                bekliyor = false;
                gonderDugmesi.disabled = false;
                girdi.disabled = false;
                if (proMu() && panelAcik) girdi.focus();
            });
    }

    function hataMetni(kod, veri) {
        var h = veri && veri.hata;
        if (h === 'pro_gerekli' || kod === 403) {
            return 'Yapay Zeka Rehberi yalnızca Laby Pro üyelerine özeldir.';
        }
        if (h === 'kota_doldu' || h === 'gunluk_tavan') {
            return 'Rehberin günlük kullanım hakkı doldu. Yarın tekrar deneyebilirsin.';
        }
        if (kod === 429 || h === 'cok_fazla_soru') {
            return 'Çok hızlı soruyorsun. Bir dakika bekleyip tekrar dener misin?';
        }
        if (kod === 504 || h === 'robot_zaman_asimi') {
            return 'Cevap beklenenden uzun sürdü. Soruyu biraz daha kısa sorup tekrar dener misin?';
        }
        if (kod === 503 || h === 'robot_yapilandirilmamis' || h === 'robot_kapali') {
            return 'Rehber şu an kullanılamıyor.';
        }
        if (h === 'soru_uzun') {
            return 'Soru çok uzun. Biraz kısaltır mısın?';
        }
        return 'Şu an cevap veremiyorum. Birazdan tekrar dener misin?';
    }

    function acKapa() {
        panelAcik = !panelAcik;
        panel.style.display = panelAcik ? 'flex' : 'none';
        dugme.classList.toggle('acik', panelAcik);
        document.body.classList.toggle('cm-robot-acik', panelAcik);

        if (panelAcik) {
            proGorunumGuncelle();
            document.addEventListener('keydown', escDinle);
            if (proMu()) setTimeout(function () { girdi.focus(); }, 60);
            kaydir();
        } else {
            document.removeEventListener('keydown', escDinle);
        }
    }

    function escDinle(e) {
        if (e.key === 'Escape' && panelAcik) acKapa();
    }

    function basla() {
        fetch(apiAl() + '/api/robot/durum')
            .then(function (y) { return y.json(); })
            .then(function (v) {
                hazir = !!(v && v.hazir);
                if (hazir) iskeletKur();
            })
            .catch(function () {
                hazir = true;
                iskeletKur();
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

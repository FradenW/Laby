// yorum-kutusu.js — Sağ altta yüzen "Yorum Kutusu" ikonu (9 Ekim 2026)
//
// TASARIM: dehliz-robot.js ile BİREBİR aynı desen — sağ altta yüzen yuvarlak
//   ikon, tıklayınca panel açılır. Kullanıcı isteği: "tıpkı yapay zekâ
//   ikonu gibi olsun. İkondan ne olduğu anlaşılsın."
//
// İKON: 'konusma' (konuşma balonu) — yorum kutusu olduğu ikondan anlaşılır.
//
// GİRİŞ ZORUNLU: Mesaj kimin yazdığı görülsün diye yalnızca giriş yapan
//   kullanıcı yazabilir. Giriş yoksa panel "Giriş yap" çağrısı gösterir.
//
// Ad/e-posta alanları YOK (kullanıcı isteği) — kimlik girişten gelir.

(function () {
    'use strict';

    function apiAl() { return (window.CM && window.CM.API) || ''; }

    var panelAcik = false;
    var dugme, panel, metin, gonderDugmesi, durum;

    function el(etiket, sinif, metinDegeri) {
        var e = document.createElement(etiket);
        if (sinif) e.className = sinif;
        if (metinDegeri !== undefined && metinDegeri !== null) e.textContent = String(metinDegeri);
        return e;
    }

    function kullaniciVarMi() {
        return !!(window.CM && window.CM.jetonaSahip && window.CM.jetonaSahip());
    }

    // ── Panel iskeleti (robot ile aynı düzen) ────────────────────────────
    function iskeletKur() {
        if (dugme) return;

        dugme = el('button', 'cm-yorum-dugme');
        dugme.type = 'button';
        dugme.setAttribute('aria-label', 'Yorum kutusu');
        dugme.title = 'Yorum kutusu — öneri, şikâyet ya da yorum yaz';
        if (window.CMIkon) dugme.innerHTML = CMIkon.html('konusma', 24);
        else dugme.textContent = '💬';
        dugme.addEventListener('click', acKapa);
        document.body.appendChild(dugme);

        panel = el('div', 'cm-yorum-panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Yorum kutusu');
        panel.style.display = 'none';

        var bas = el('div', 'cm-yorum-bas');
        var basSol = el('div', 'cm-yorum-bas-sol');
        var basIkon = el('span', 'cm-yorum-bas-ikon');
        if (window.CMIkon) basIkon.innerHTML = CMIkon.html('konusma', 18);
        basSol.appendChild(basIkon);
        basSol.appendChild(el('span', 'cm-yorum-bas-ad', 'Yorum Kutusu'));
        bas.appendChild(basSol);

        var kapat = el('button', 'cm-yorum-kapat');
        kapat.type = 'button';
        kapat.setAttribute('aria-label', 'Kapat');
        if (window.CMIkon) kapat.innerHTML = CMIkon.html('capraz', 16);
        else kapat.textContent = '✕';
        kapat.addEventListener('click', acKapa);
        bas.appendChild(kapat);
        panel.appendChild(bas);

        // Gövde: giriş durumuna göre doldurulur
        govdeCiz();

        document.body.appendChild(panel);
    }

    function govdeCiz() {
        // Eski gövdeyi temizle (yeniden çizim için)
        var eski = panel.querySelector('.cm-yorum-govde');
        if (eski) panel.removeChild(eski);

        var govde = el('div', 'cm-yorum-govde');

        if (!kullaniciVarMi()) {
            // Giriş yapılmamış: mesaj yazılamaz, giriş çağrısı gösterilir.
            var kutu = el('div', 'cm-yorum-giris');
            kutu.appendChild(el('p', 'cm-yorum-giris-p',
                'Yorum yazabilmek için giriş yapmalısın.'));
            var a = el('a', 'cm-yorum-giris-dugme', 'Giriş yap');
            a.href = 'hesap.html?sekme=giris&don=' + encodeURIComponent(location.pathname + location.search);
            kutu.appendChild(a);
            govde.appendChild(kutu);
        } else {
            metin = el('textarea', 'cm-yorum-metin');
            metin.placeholder = 'Öneri, şikâyet ya da yorumunu buraya yaz…';
            metin.rows = 4;
            metin.maxLength = 2000;
            govde.appendChild(metin);

            var alt = el('div', 'cm-yorum-alt');
            durum = el('p', 'cm-yorum-durum');
            alt.appendChild(durum);

            gonderDugmesi = el('button', 'cm-yorum-gonder', 'Gönder');
            gonderDugmesi.type = 'button';
            gonderDugmesi.addEventListener('click', gonder);
            alt.appendChild(gonderDugmesi);
            govde.appendChild(alt);

            govde.appendChild(el('p', 'cm-yorum-not',
                'Mesajın doğrudan site yöneticisine ulaşır.'));
        }

        panel.appendChild(govde);
        return govde;
    }

    function bildir(mesaj, tur) {
        if (!durum) return;
        durum.textContent = mesaj;
        durum.className = 'cm-yorum-durum' + (tur ? ' cm-yorum-durum-' + tur : '');
    }

    // ── Gönderim ─────────────────────────────────────────────────────────
    function gonder() {
        if (!kullaniciVarMi()) { govdeCiz(); return; }
        var m = (metin.value || '').trim();
        if (m.length < 3) { bildir('Lütfen birkaç kelime yaz.', 'hata'); return; }

        gonderDugmesi.disabled = true;
        var eski = gonderDugmesi.textContent;
        gonderDugmesi.textContent = 'Gönderiliyor…';

        var basliklar = { 'Content-Type': 'application/json' };
        var t = null;
        try { t = localStorage.getItem('gamelaby_jeton'); } catch (_) {}
        if (t) basliklar['Authorization'] = 'Bearer ' + t;

        fetch(apiAl() + '/api/geri-bildirim', {
            method: 'POST',
            headers: basliklar,
            body: JSON.stringify({ mesaj: m, sayfa: location.pathname }),
        })
        .then(function (y) {
            return y.json().catch(function () { return {}; }).then(function (g) {
                if (!y.ok) { var e = new Error(g.hata || ('HTTP ' + y.status)); e.kod = y.status; e.hataKodu = g.hata; throw e; }
                return g;
            });
        })
        .then(function () {
            metin.value = '';
            bildir('Teşekkürler! Mesajın iletildi.', 'tamam');
        })
        .catch(function (err) {
            if (err && err.kod === 401) { bildir('Oturumun sona ermiş; tekrar giriş yap.', 'hata'); }
            else if (err && err.hataKodu === 'cok_sik_gonderdiniz') bildir('Çok sık gönderdiniz; biraz bekleyin.', 'hata');
            else if (err && err.hataKodu === 'mesaj_cok_uzun') bildir('Mesaj çok uzun (en fazla 2000 karakter).', 'hata');
            else bildir('Mesaj gönderilemedi.', 'hata');
        })
        .then(function () {
            gonderDugmesi.disabled = false;
            gonderDugmesi.textContent = eski;
        });
    }

    // ── Aç/kapa (robot ile aynı mantık) ──────────────────────────────────
    function acKapa() {
        panelAcik = !panelAcik;
        panel.style.display = panelAcik ? 'flex' : 'none';
        dugme.classList.toggle('acik', panelAcik);
        document.body.classList.toggle('cm-yorum-acik', panelAcik);
        if (panelAcik) {
            // Giriş durumu değişmiş olabilir → gövdeyi tazele
            govdeCiz();
            if (metin) metin.focus();
        }
    }

    function escDinle(e) {
        if (e.key === 'Escape' && panelAcik) acKapa();
    }

    // ── Başlat ───────────────────────────────────────────────────────────
    function basla() {
        iskeletKur();
        document.addEventListener('keydown', escDinle);
        // Giriş/çıkış olunca panel açıksa gövdeyi tazele (kullanıcı adı
        // değişince "Giriş yap" ↔ "yaz" geçişi doğru görünsün).
        if (window.CM && window.CM.kullaniciDinle) {
            window.CM.kullaniciDinle(function () { if (panelAcik) govdeCiz(); });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

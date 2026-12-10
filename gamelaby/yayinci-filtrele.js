// ═══════════════════════════════════════════════════════════════════
//  yayinci-filtrele.js  —  DÜZELTİLMİŞ TAM VERSİYON
//
//  DÜZELTME 1: FİLM_KÜTÜPHANESİ (Türkçe İ)  →  FILM_KUTUPHANESI  ✓
//  DÜZELTME 2: film.oyuncular.some(...)       →  film.oyuncular.includes()  ✓
//              (veriler.js'de oyuncular bir string, dizi değil)
//              Örn: "Willem Dafoe, Robert Pattinson"
//  DÜZELTME 3: href="../${film.id}.html"      →  "oyun-detay.html?id=${film.id}" ✓
//  DÜZELTME 4: Sayfa data-oyuncu-id yerine   URL'deki isim parametresini okuyor ✓
// ═══════════════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {

    const filmKutusu = document.getElementById("oyuncu-oyunları-kutusu");
    if (!filmKutusu) return;

    // ⚠️ OYUNCU ADI İKİ YERDEN GELİR (17 Ekim 2026 — sayfa BOŞ kalıyordu):
    // Sabit oyuncu sayfaları (oyuncular/willem-dafoe.html …) id'yi
    // `<body data-oyuncu-id="willem-dafoe">` niteliğinde taşır; URL'de isim
    // YOKTUR. profil.html ise ?isim= ile gelir. Script yalnızca URL'ye
    // baktığı için sabit sayfalar HİÇBİR film göstermiyordu (ekran görüntüsüyle
    // doğrulandı: başlık var, kartlar yok).
    let oyuncuAdi = new URLSearchParams(window.location.search).get('isim');
    if (!oyuncuAdi) {
        const oid = document.body.getAttribute('data-oyuncu-id');
        if (oid) {
            // id (slug) → OYUNCU_KUTUPHANESI'nde ad
            const kayit = (typeof OYUNCU_KUTUPHANESI !== 'undefined')
                ? OYUNCU_KUTUPHANESI.find(o => o.url && o.url.indexOf('isim=' + encodeURIComponent(oid)) >= 0
                    || o.url && o.url.indexOf('isim=' + oid) >= 0)
                : null;
            // Kütüphane yoksa slug'dan ad üret — KELİMELERİ BÜYÜK HARFE
            // çevir ("willem-dafoe" -> "Willem Dafoe"); aksi halde
            // `film.oyuncular.includes('willem dafoe')` hiç eşleşmez
            // (kadroda "Willem Dafoe" yazıyor — ölçüldü: 0 kart).
            oyuncuAdi = kayit ? kayit.ad
                : oid.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        }
    }
    if (!oyuncuAdi) return;

    // DÜZELTME 2: oyuncular bir string → .includes() ile ara
    // Örn: "Willem Dafoe, Robert Pattinson".includes("Willem Dafoe") → true
    const oyunlar = FILM_KUTUPHANESI.filter(film =>
        film.oyuncular && film.oyuncular.includes(oyuncuAdi)
    );

    if (oyunlar.length === 0) {
        filmKutusu.innerHTML = `
            <p style="color: #8b949e; font-style: italic;">
                Bu oyuncuya ait henüz bir film eklenmedi.
            </p>`;
        return;
    }

    let html = "";

    // ⚠️ ALT KLASÖR YOLU (17 Ekim 2026 — kapakler 404 veriyordu).
    // Bu sayfalar `oyuncular/<ad>.html` altında çalışır; `resimler/x.jpg`
    // ve `oyun-detay.html` buradan göreli çözülünce `/oyuncular/resimler/...`
    // olur → 404 (ölçüldü). Kök klasöre çıkmak için `../` öneki eklenir.
    const kok = '../';

    oyunlar.forEach(film => {
        html += `
            <a href="${kok}oyun-detay.html?id=${film.id}" style="
                display: flex;
                flex-direction: column;
                background-color: #161b22;
                border: 1px solid #30363d;
                border-radius: 8px;
                overflow: hidden;
                text-decoration: none;
                color: inherit;
                transition: transform 0.3s ease, border-color 0.3s ease;
                width: 200px;
            "
            onmouseover="this.style.transform='translateY(-5px)'; this.style.borderColor='#58a6ff';"
            onmouseout="this.style.transform=''; this.style.borderColor='#30363d';">
                <img src="${kok}${film.afis}" alt="${film.ad}" loading="lazy" style="
                    width: 100%;
                    height: 280px;
                    object-fit: cover;
                " onerror="this.style.display='none'">
                <!-- ⚠️ YIL + Metacritic + OY KALDIRILDI (17 Ekim 2026 — kullanıcı:
                     "oyunculara/geliştiricilere/kategorilere tıkladığımızda çıkan
                     oyunlarda Metacritic ve oy verisi var; onların kapaklerinden
                     Metacritic, oy ve yıl bilgisini sil, gerek yok." Kart artık
                     yalnızca BAŞLIK taşır; kalan tüm yer kapake gider. -->
                <div style="padding: 10px 12px;">
                    <h3 style="color:#ffffff; margin: 0; font-size: 0.95rem;">${film.ad}</h3>
                </div>
            </a>
        `;
    });

    filmKutusu.innerHTML = html;
});
// ═══════════════════════════════════════════════════════════════════
//  gelistirici-filtrele.js  —  DÜZELTİLMİŞ TAM VERSİYON
//
//  DÜZELTME 1: FİLM_KÜTÜPHANESİ (Türkçe İ)  →  FILM_KUTUPHANESI  ✓
//  DÜZELTME 2: film.yonetmen_id               →  film.yonetmen_adi  ✓
//              (veriler.js'de bu alan yonetmen_adi olarak tanımlı)
//  DÜZELTME 3: href="${film.id}.html"         →  "oyun-detay.html?id=${film.id}" ✓
//  DÜZELTME 4: Sayfa data-yonetmen-id yerine  URL'den id okuyor     ✓
// ═══════════════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {

    const filmKutusu = document.getElementById("yonetmen-oyunları-kutusu");
    if (!filmKutusu) return;

    // Geliştirici ID'sini URL'den oku (data-attribute yerine)
    // ⚠️ YÖNETMEN ID İKİ YERDEN GELİR (17 Ekim 2026 — sayfa BOŞ kalıyordu):
    // Sabit geliştirici sayfaları (roberteggers.html, davidlynch.html …) id'yi
    // `<body data-yonetmen-id="robert-eggers">` niteliğinde taşır; URL'de
    // ?id= YOKTUR. Script yalnızca URL parametresine baktığı için bu
    // sayfalar HİÇBİR film göstermiyordu. Artık önce URL, sonra body
    // niteliği okunur.
    const yonetmenId = new URLSearchParams(window.location.search).get('id')
        || document.body.getAttribute('data-yonetmen-id');
    if (!yonetmenId) return;

    // YONETMEN_KUTUPHANESI'nden geliştirici adını bul
    const yonetmen = YONETMEN_KUTUPHANESI.find(y => y.id === yonetmenId);
    if (!yonetmen) return;

    // DÜZELTME 2: yonetmen_adi alanı ile eşleştir
    const oyunlar = FILM_KUTUPHANESI.filter(film =>
        film.yonetmen_adi === yonetmen.ad
    );

    if (oyunlar.length === 0) {
        filmKutusu.innerHTML = `
            <p style="color: #8b949e; font-style: italic;">
                Bu geliştiricie ait henüz bir film eklenmedi.
            </p>`;
        return;
    }

    let html = "";

    oyunlar.forEach(film => {
        html += `
            <a href="oyun-detay.html?id=${film.id}" style="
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
                <img src="${film.afis}" alt="${film.ad}" style="
                    width: 100%;
                    height: 280px;
                    object-fit: cover;
                ">
                <!-- ⚠️ YIL + Metacritic + OY KALDIRILDI (17 Ekim 2026 — kullanıcı
                     isteği). Kart yalnızca başlık + kapak taşır. -->
                <div style="padding: 10px 12px;">
                    <h3 style="color:#ffffff; margin: 0; font-size: 0.95rem;">${film.ad}</h3>
                </div>
            </a>
        `;
    });

    filmKutusu.innerHTML = html;
});
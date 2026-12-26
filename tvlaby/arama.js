function __labyHarfNorm(s) {
  return String(s || '')
    .replace(/[İIı]/g, 'i')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Şş]/g, 's')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .replace(/[øØ]/g, 'o')
    .replace(/[æÆ]/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
// arama.js
document.getElementById('ana-arama').addEventListener('input', function(e) {
    const sorgu = __labyHarfNorm(e.target.value);
    const sonucAlani = document.getElementById('arama-sonuclari');
    
    if (sorgu.length < 2) {
        sonucAlani.style.display = 'none';
        return;
    }

    sonucAlani.innerHTML = '';
    sonucAlani.style.display = 'block';

    // 1. Film Arama
    FILM_KUTUPHANESI.forEach(film => {
        if (__labyHarfNorm(film.ad).includes(sorgu)) {
            ekleSonuc(sonucAlani, `Film: ${film.ad}`, `dizi-detay.html?id=${film.id}`);
        }
    });

    // 2. Oyuncu Arama
    FILM_KUTUPHANESI.forEach(film => {
        if (__labyHarfNorm(film.oyuncular).includes(sorgu)) {
            ekleSonuc(sonucAlani, `Oyuncu: ${sorgu.toUpperCase()}`, `#`); // Burayı kendi oyuncu listene göre yönlendirebilirsin
        }
    });

    // 3. Yönetmen Arama
    YONETMEN_KUTUPHANESI.forEach(yonetmen => {
        if (__labyHarfNorm(yonetmen.ad).includes(sorgu)) {
            ekleSonuc(sonucAlani, `Yaratıcı: ${yonetmen.ad}`, `profil.html?isim=${encodeURIComponent(yonetmen.ad)}&rol=yonetmen`);
        }
    });

    // 4. Tema Arama
    FILM_KUTUPHANESI.forEach(film => {
        film.temalar.forEach(tema => {
            if (__labyHarfNorm(tema).includes(sorgu.replace('#', ''))) {
                ekleSonuc(sonucAlani, `Tür: ${tema}`, `${slugify(tema)}.html`);
            }
        });
    });
});

function ekleSonuc(alan, metin, link) {
    const div = document.createElement('div');
    div.className = 'sonuc-item';
    div.innerHTML = `<a href="${link}">${metin}</a>`;
    alan.appendChild(div);
}

function slugify(text) {
    return text.replace("#", "").trim().toLowerCase().replace(/ /g, '-');
}

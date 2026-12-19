// arama.js
document.getElementById('ana-arama').addEventListener('input', function(e) {
    const sorgu = e.target.value.toLowerCase();
    const sonucAlani = document.getElementById('arama-sonuclari');
    
    if (sorgu.length < 2) {
        sonucAlani.style.display = 'none';
        return;
    }

    sonucAlani.innerHTML = '';
    sonucAlani.style.display = 'block';

    // 1. Film Arama
    FILM_KUTUPHANESI.forEach(film => {
        if (film.ad.toLowerCase().includes(sorgu)) {
            ekleSonuc(sonucAlani, `Film: ${film.ad}`, `dizi-detay.html?id=${film.id}`);
        }
    });

    // 2. Oyuncu Arama
    FILM_KUTUPHANESI.forEach(film => {
        if (film.oyuncular.toLowerCase().includes(sorgu)) {
            ekleSonuc(sonucAlani, `Oyuncu: ${sorgu.toUpperCase()}`, `#`); // Burayı kendi oyuncu listene göre yönlendirebilirsin
        }
    });

    // 3. Yönetmen Arama
    YONETMEN_KUTUPHANESI.forEach(yonetmen => {
        if (yonetmen.ad.toLowerCase().includes(sorgu)) {
            ekleSonuc(sonucAlani, `Yaratıcı: ${yonetmen.ad}`, `profil.html?isim=${encodeURIComponent(yonetmen.ad)}&rol=yonetmen`);
        }
    });

    // 4. Tema Arama
    FILM_KUTUPHANESI.forEach(film => {
        film.temalar.forEach(tema => {
            if (tema.toLowerCase().includes(sorgu.replace('#', ''))) {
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

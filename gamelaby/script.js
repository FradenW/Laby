// script.js - GameLaby Dinamik Arayüz ve Filtreleme Motoru

document.addEventListener("DOMContentLoaded", () => {
    // Sayfa yüklendiğinde ana fonksiyonları çalıştır
    filmListesiniYansit(FILM_KUTUPHANESI);
    yonetmenListesiniYansit(YONETMEN_KUTUPHANESI);
});

// 1. FİLMLERİ EKRANA BASAN FONKSİYON
function filmListesiniYansit(filmListesi) {
    const filmKonteynir = document.getElementById("film-listesi");
    if (!filmKonteynir) return;

    if (filmListesi.length === 0) {
        filmKonteynir.innerHTML = `<p class="bos-uyari">Aradığınız kriterlere uygun film bulunamadı.</p>`;
        return;
    }

    filmKonteynir.innerHTML = filmListesi.map(film => `
        <div class="film-karti" data-id="${film.id}">
            <img src="${film.afis}" alt="${film.ad}" class="film-resim">
            <div class="film-detay">
                <h3>${film.ad} (${film.yil}) <span class="imdb-puan">★ ${film.imdb}</span></h3>
                <p class="film-yonetmen"><strong>Geliştirici:</strong> <span class="link-yonetmen" onclick="yonetmenFiltrele('${film.yonetmen_adi}')">${film.yonetmen_adi}</span></p>
                <p class="film-oyuncular"><strong>Oyuncular:</strong> ${oyunculariLinkYap(film.oyuncular)}</p>
                <p class="film-ozet">${film.ozet}</p>
                <div class="film-temalar">
                    ${film.temalar.map(tema => `<span class="tema-etiket" onclick="temaFiltrele('${tema}')">${tema}</span>`).join('')}
                </div>
                <button class="analiz-buton" onclick="analizGoster('${film.id}')">Derin Analizi Oku</button>
            </div>
        </div>
    `).join('');
}

// 2. YÖNETMENLERİ EKRANA BASAN FONKSİYON
function yonetmenListesiniYansit(yonetmenListesi) {
    const yonetmenKonteynir = document.getElementById("yonetmen-listesi");
    if (!yonetmenKonteynir) return;

    yonetmenKonteynir.innerHTML = yonetmenListesi.map(yonetmen => `
        <div class="yonetmen-karti" onclick="yonetmenFiltrele('${yonetmen.ad}')">
            <img src="${yonetmen.gorsel}" alt="${yonetmen.ad}" class="yonetmen-resim">
            <div class="yonetmen-detay">
                <h4>${yonetmen.ad}</h4>
                <p class="yonetmen-tarz"><strong>Tarz:</strong> ${yonetmen.tarz}</p>
                <p class="yonetmen-biyo">${yonetmen.biyografi}</p>
            </div>
        </div>
    `).join('');
}

// 3. OYUNCU İSİMLERİNİ OTOMATİK TIKLANABİLİR LİNK YAPMA
function oyunculariLinkYap(oyuncularString) {
    return oyuncularString.split(',').map(oyuncu => {
        const temizAd = oyuncu.trim();
        return `<span class="link-oyuncu" onclick="oyuncuFiltrele('${temizAd}')">${temizAd}</span>`;
    }).join(', ');
}

// 4. FİLTRELEME FONKSİYONLARI (BAĞLANTILI MOTOR)
function yonetmenFiltrele(yonetmenAdi) {
    const filtrelenmiş = FILM_KUTUPHANESI.filter(film => film.yonetmen_adi.toLowerCase() === yonetmenAdi.toLowerCase());
    filmListesiniYansit(filtrelenmiş);
    vurgulaBaslik(`${yonetmenAdi} Oyunları`);
}

function oyuncuFiltrele(oyuncuAdi) {
    const filtrelenmiş = FILM_KUTUPHANESI.filter(film => film.oyuncular.toLowerCase().includes(oyuncuAdi.toLowerCase()));
    filmListesiniYansit(filtrelenmiş);
    vurgulaBaslik(`${oyuncuAdi} Oyunları`);
}

function temaFiltrele(tema) {
    const filtrelenmiş = FILM_KUTUPHANESI.filter(film => film.temalar.includes(tema));
    filmListesiniYansit(filtrelenmiş);
    vurgulaBaslik(`${tema} Temalı Oyunlar`);
}

// Tüm listeyi sıfırlamak için (Temizle Butonu için)
function filtreleriSifirla() {
    filmListesiniYansit(FILM_KUTUPHANESI);
    vurgulaBaslik("Tüm Oyunlar");
}

function vurgulaBaslik(metin) {
    const baslik = document.getElementById("film-bolum-basligi");
    if (baslik) baslik.innerText = metin;
}

// 5. MODAL / DETAYLI ANALİZ GÖSTERME PENCERESİ
function analizGoster(filmId) {
    const film = FILM_KUTUPHANESI.find(f => f.id === filmId);
    if (!film) return;

    // HTML sayfasında bir modal (pencere) olduğunu varsayıyoruz
    const modal = document.getElementById("analiz-modal");
    const modalIcerik = document.getElementById("modal-analiz-icerik");
    const modalBaslik = document.getElementById("modal-film-adi");

    if (modal && modalIcerik) {
        modalBaslik.innerText = `${film.ad} - Psikolojik ve Sembolik Derin Analiz`;
        modalIcerik.innerHTML = film.analiz;
        modal.style.display = "block";
    } else {
        // Eğer modal yapısı henüz HTML'de yoksa geçici alternatif
        alert(`${film.ad} analizi konsola yazdırıldı, HTML modal yapısını kurunca orada açılacak.`);
        console.log(film.analiz);
    }
}

// Modalı Kapatma
function modalKapat() {
    const modal = document.getElementById("analiz-modal");
    if (modal) modal.style.display = "none";
}
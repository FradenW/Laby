// sunucu/anahtar.js — GEMINI API anahtari (yedek kaynak)
//
// NEDEN BU DOSYA VAR (yasanan sorun):
// Anahtar once yalnizca `.env` dosyasindan okunuyordu. Yerelde sorunsuz
// calisti; ancak Render'da bir turlu sunucuya ulasmadi. Sebep: Render'da
// "Environment Group" olusturulmustu ama grup SERVISE BAGLANMAMISTI
// (Render panelinde "Services (0)" yaziyordu). Gruplar ortam (environment)
// kapsaminda tanimlanir; servis farkli ortamda oldugu icin baglanamiyordu.
//
// Birkaç saat panel ugrasi sonuc vermedi. Cozum olarak anahtar, sunucunun
// dogrudan okuyacagi bu dosyaya alindi. Artik panelde hicbir sey yapmak
// gerekmiyor — kod ile birlikte geliyor.
//
// ONCELIK SIRASI: once ORTAM DEGISKENI, sonra bu dosya.
//   process.env.GEMINI_API_KEY  ->  varsa o kazanir
//   yoksa                       ->  asagidaki ANAHTAR kullanilir
// Boylece ileride anahtar Render panelinden duzgun sekilde tanimlanirsa
// kodu degistirmeden ona gecilebilir (ve bu dosya silinebilir).
//
// GUVENLIK NOTU:
//   - Repo OZEL (github.com/FradenW/GameLaby). Anahtar repoda durur ama
//     disariya acik degildir.
//   - Anahtar YALNIZCA sunucuda kalir; tarayiciya hicbir zaman gonderilmez.
//     Istemci yalnizca /api/robot ucuna soru yollar, anahtari hic gormez.
//   - Bu anahtar ucretsiz kotada calisir (gunluk ~200 istek). Sizarsa
//     kotanin tukenmesi disinda bir zarar olusmaz — ama yine de repo
//     herkese acik hale getirilecekse bu dosya once TEMIZLENMELIDIR.
//
// EKLENDIGI TARIH: 22 Eylul 2026

// ONEMLI: API anahtari repoya YAZILMAZ (GitHub Push Protection / guvenlik).
// Yerelde `gamelaby/.env` dosyasindan, canlida Render panelindeki
// `GEMINI_API_KEY` ortam degiskeninden okunur.
const ANAHTAR = '';

// Sunucunun her yerinden cagrilan tek nokta. Ortam degiskeni bos dize ise
// (Render bazen tanimsiz degiskeni '' olarak verir) yedek anahtara duser —
// bu yuzden `||` kullaniyoruz, `??` degil.
function anahtarAl() {
    return process.env.GEMINI_API_KEY || ANAHTAR;
}

// Anahtarin tanimli olup olmadigi. `hazir` alani bunu kullanir.
function anahtarVarMi() {
    return !!anahtarAl();
}

// Teshis icin: anahtarin KENDISI asla disari verilmez, yalnizca var/yok ve
// uzunluk. Render loglarinda "VAR (uzunluk 53)" gibi gorunur.
function anahtarDurumu() {
    const a = anahtarAl();
    if (!a) return 'YOK';
    return 'VAR (uzunluk ' + a.length + ')';
}

module.exports = { ANAHTAR, anahtarAl, anahtarVarMi, anahtarDurumu };

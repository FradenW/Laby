// sunucu/anahtar.js — MusicLaby GEMINI API anahtari
// ONEMLI: API anahtari repoya YAZILMAZ (GitHub Push Protection / guvenlik).
// Yerelde `tvlaby/.env` dosyasindan, canlida Render panelindeki
// `GEMINI_API_KEY` ortam degiskeninden okunur.
const ANAHTAR = '';

function anahtarAl() {
    return process.env.GEMINI_API_KEY || ANAHTAR;
}

function anahtarVarMi() {
    return !!anahtarAl();
}

function anahtarDurumu() {
    const a = anahtarAl();
    if (!a) return 'YOK';
    return 'VAR (uzunluk ' + a.length + ')';
}

module.exports = { ANAHTAR, anahtarAl, anahtarVarMi, anahtarDurumu };

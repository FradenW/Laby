// sunucu/ara-katman/kimlik.js — Jeton dogrulama ara katmanlari
//
// Iki surum var:
//   zorunluKimlik  -> jeton YOKSA veya gecersizse 401 doner
//   istegeBagliKimlik -> varsa req.kullanici doldurur, yoksa null birakir
//                        (gizli listeleri sahibine gosterip baskasina 404
//                         vermek icin gerekli)

const jeton = require('../jeton');

function zorunluKimlik(req, res, next) {
  const t = jeton.basliktanAl(req);
  const yuk = t ? jeton.dogrula(t) : null;
  if (!yuk) {
    return res.status(401).json({ hata: 'oturum_yok' });
  }
  req.kullanici = yuk;
  next();
}

function istegeBagliKimlik(req, res, next) {
  const t = jeton.basliktanAl(req);
  req.kullanici = t ? jeton.dogrula(t) : null;
  next();
}

module.exports = {
  zorunluKimlik: zorunluKimlik,
  istegeBagliKimlik: istegeBagliKimlik,
};

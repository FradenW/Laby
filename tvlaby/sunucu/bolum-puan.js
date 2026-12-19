// sunucu/bolum-puan.js — Resmi IMDb sezon ve bolum puanlari servisi
// bolum-puanlari.json.gz dosyasini ilk istekte bir kez bellege acar (O(1) erisim).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const VERI_YOLU = path.join(__dirname, 'bolum-puanlari.json.gz');

let harita = null;
let yuklendi = false;

function yukle() {
  if (yuklendi) return harita;
  yuklendi = true;
  try {
    if (!fs.existsSync(VERI_YOLU)) return null;
    const gz = fs.readFileSync(VERI_YOLU);
    const json = zlib.gunzipSync(gz).toString('utf8');
    harita = JSON.parse(json);
  } catch (e) {
    console.error('[bolum-puan] veri okunamadi:', e && e.message);
    harita = null;
  }
  return harita;
}

function getir(req, res) {
  const id = String(req.params.id || '').trim().toLowerCase();
  if (!id || id.length > 140 || /[^a-z0-9\-_]/.test(id)) {
    return res.status(400).json({ hata: 'gecersiz_id' });
  }
  const veri = yukle();
  const kayit = veri && veri[id];
  if (!kayit || !kayit.s) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(404).json({ yok: true });
  }
  res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  return res.json({
    id: id,
    imdb: kayit.i || null,
    sezonlar: kayit.s,
  });
}

module.exports = { getir, yukle };

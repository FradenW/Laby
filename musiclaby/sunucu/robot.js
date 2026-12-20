// sunucu/robot.js — MusicLaby Yapay Zeka Muzik Rehberi (Gemini API)
const anahtarMod = require('./anahtar');
const filmler = require('./filmler');
const veritabani = require('./veritabani');
const labyOrtak = require('./uclar/laby-ortak');

const YONETICI_KADI = 'Fraden';
const GUNLUK_LIMIT_UCRETSIZ = 8;
const GUNLUK_LIMIT_PRO = 60;
const kullanimSayaci = new Map();

function normalle(ad) {
  return String(ad || '').trim().toLocaleLowerCase('tr');
}

function gunAnahtari() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

async function proMu(req) {
  if (!req.kullanici || !req.kullanici.alt) return false;
  try {
    const r = await veritabani.sorgu('SELECT kadi, kadi_normal, pro, pro_bitis, yonetici FROM kullanicilar WHERE id = $1', [req.kullanici.alt]);
    const row = r.rows[0];
    if (!row) return false;
    if (row.yonetici || normalle(row.kadi) === normalle(YONETICI_KADI)) return true;
    if (row.pro && (!row.pro_bitis || new Date(row.pro_bitis) > new Date())) return true;
    return await labyOrtak.labyProAktifMi(row.kadi_normal);
  } catch (_) {
    return false;
  }
}

async function sor(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  if (!apiKey) {
    return res.status(503).json({ hata: 'robot_kapali', mesaj: 'Yapay zeka müzik rehberi şu an yapılandırılıyor.' });
  }
  const mesaj = String((req.body && req.body.mesaj) || '').trim();
  if (!mesaj || mesaj.length > 600) {
    return res.status(400).json({ hata: 'gecersiz_mesaj' });
  }

  const pro = await proMu(req);
  const limit = pro ? GUNLUK_LIMIT_PRO : GUNLUK_LIMIT_UCRETSIZ;
  const kId = (req.kullanici && req.kullanici.alt) ? ('u:' + req.kullanici.alt) : ('ip:' + (req.ip || 'anon'));
  const anahtar = kId + '|' + gunAnahtari();
  const mevcut = kullanimSayaci.get(anahtar) || 0;
  if (mevcut >= limit) {
    return res.status(429).json({ hata: 'limit_doldu', mesaj: 'Günlük müzik rehberi limitine ulaştın.' });
  }
  kullanimSayaci.set(anahtar, mevcut + 1);

  const eslesen = filmler.ara(mesaj, 6).map(x => `${x.film.ad} — ${x.film.sanatci} (${x.film.yil}, ${x.film.turler.join(', ')})`);
  const baglam = eslesen.length ? ('MusicLaby arşivinden ilgili albümler:\n- ' + eslesen.join('\n- ')) : '';

  const sistem = 'Sen MusicLaby müzik arşivinin yapay zeka rehberisin. Albümler, müzik grupları, şarkıcılar, müzik tarihi, türler ve dinleme önerileri hakkında akıcı, sıcak ve bilgili Türkçe cevaplar verirsin. Cevaplarını kısa ve okunaklı tut (en fazla 3 paragraf).';

  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + encodeURIComponent(apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: sistem + '\n\n' + baglam + '\n\nKullanıcı sorusu: ' + mesaj }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 500 }
      }),
      signal: AbortSignal.timeout(15000)
    });
    const j = await r.json();
    const yanit = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
    if (!yanit) return res.status(502).json({ hata: 'yanit_yok' });
    return res.json({ yanit: yanit.trim(), kalan: Math.max(0, limit - (mevcut + 1)) });
  } catch (e) {
    return res.status(502).json({ hata: 'baglanti_hatasi', mesaj: 'Müzik rehberine şu an ulaşılamıyor.' });
  }
}

function durum(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  return res.json({ hazir: !!apiKey });
}

module.exports = { sor, durum };

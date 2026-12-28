'use strict';
// worldlaby/sunucu/robot.js — WorldLaby Laby Pro Yapay Zeka Seyahat Rehberi & Gezgin Recap
const anahtarMod = require('./anahtar');
const dunya = require('./dunya');
const veritabani = require('./veritabani');
const labyOrtak = require('./uclar/laby-ortak');

const YONETICI_KADI = 'Fraden';
const GUNLUK_LIMIT_PRO = 80;
const kullanimSayaci = new Map();

const MODEL_ADAYLARI = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
];
let secilenModel = null;
let sonHata = null;
let sonHataDetay = null;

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
    const r = await veritabani.sorgu(
      'SELECT kadi, kadi_normal, pro, pro_bitis, yonetici FROM kullanicilar WHERE id = $1',
      [req.kullanici.alt]
    );
    const row = r.rows[0];
    if (!row) return false;
    if (row.yonetici || normalle(row.kadi) === normalle(YONETICI_KADI)) return true;
    if (row.pro && (!row.pro_bitis || new Date(row.pro_bitis) > new Date())) return true;
    return await labyOrtak.labyProAktifMi(row.kadi_normal);
  } catch (_) {
    return false;
  }
}

async function kullaniciProfiliKur(kulId) {
  if (!kulId) return '';
  try {
    const [kulR, izR, puanR, listelerR] = await Promise.all([
      veritabani.sorgu("SELECT kadi, xp, quiz_seri FROM kullanicilar WHERE id = $1", [kulId]),
      veritabani.sorgu('SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 1000', [kulId]),
      veritabani.sorgu('SELECT film_id, puan FROM puanlar WHERE kullanici_id = $1 ORDER BY puan DESC LIMIT 300', [kulId]),
      veritabani.sorgu('SELECT id, ad FROM listeler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 20', [kulId]),
    ]);
    const kul = (kulR.rows && kulR.rows[0]) || {};
    const gezilen = [];
    const ulkeler = new Set();
    const kitalar = new Set();

    for (const r of (izR.rows || [])) {
      const o = dunya.bul(r.film_id);
      if (!o) continue;
      if (o.ulkeAd) ulkeler.add(o.ulkeAd);
      else if (o.tip === 'ulke') ulkeler.add(o.ad);
      if (o.kita) kitalar.add(o.kita);
      if (gezilen.length < 30) gezilen.push(`${o.ad} (${o.tip})`);
    }
    const puanlilar = (puanR.rows || []).slice(0, 15).map((p) => {
      const o = dunya.bul(p.film_id);
      return o ? `${o.ad} [${p.puan}/10]` : null;
    }).filter(Boolean);

    const s = [
      'KULLANICI KISISEL WORLDLABY GEZGIN PROFILI (GERCEK VERITABANI KAYITLARI):',
      `- Kullanici: ${kul.kadi || 'Gezgin'} | Quiz XP: ${kul.xp || 0} | Seri: ${kul.quiz_seri || 0} gun`,
      `- Toplam gezdigi yer: ${(izR.rows || []).length} | Ulke sayisi: ${ulkeler.size} | Kita sayisi: ${kitalar.size}`,
    ];
    if (gezilen.length) s.push(`- Gezdigi yerler: ${gezilen.join(', ')}`);
    if (puanlilar.length) s.push(`- En yuksek puanladiklari: ${puanlilar.join(' | ')}`);
    if (listelerR.rows && listelerR.rows.length) {
      s.push(`- Kendi listeleri: ${listelerR.rows.map((l) => l.ad).join(', ')}`);
    }
    if (!(izR.rows || []).length && !(puanR.rows || []).length) {
      s.push('- NOT: Kullanici henuz gezdigi bir yer isaretlememis.');
    }
    return s.join('\n');
  } catch (e) {
    return '';
  }
}

async function sor(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  if (!apiKey) {
    return res.status(503).json({ hata: 'robot_yapilandirilmamis' });
  }
  const pro = await proMu(req);
  if (!pro) {
    return res.status(403).json({
      hata: 'pro_gerekli',
      mesaj: 'Yapay Zeka Seyahat Rehberi yalnızca Laby Pro üyelerine özeldir.',
    });
  }

  const govde = req.body || {};
  const soru = String(govde.soru || govde.mesaj || '').trim();
  if (!soru || soru.length > 600) return res.status(400).json({ hata: 'soru_gerekli' });

  const anahtar = 'u:' + req.kullanici.alt + '|' + gunAnahtari();
  const mevcut = kullanimSayaci.get(anahtar) || 0;
  if (mevcut >= GUNLUK_LIMIT_PRO) return res.status(429).json({ hata: 'kota_doldu' });
  kullanimSayaci.set(anahtar, mevcut + 1);

  const sadeSoru = dunya.sade(soru);
  const kisiselMi = /(kisili|gezgin|gezdig|kasif|benim|beni|ozetim|rapor|siradaki|rota|bana|oner)/i.test(sadeSoru);
  const [profilMetni, bulunan] = await Promise.all([
    kullaniciProfiliKur(req.kullanici.alt),
    Promise.resolve(kisiselMi ? [] : dunya.ara(soru, 10)),
  ]);

  const baglam = bulunan.length
    ? 'WORLDLABY ARSIVINDEN ILGILI KONUMLAR:\n' +
      bulunan.map((o) => `- ${o.ad} (${o.tip}${o.ulkeAd ? ', ' + o.ulkeAd : ''}${o.baskent ? ', Baskent: ' + o.baskent : ''})`).join('\n')
    : '';

  const sistem = [
    'Sen WorldLaby seyahat ve coğrafya rehberinin Laby Pro Yapay Zeka Rehberisin.',
    'WorldLaby arşivinde 7 kıta, 250 ülke, 242 dünya şehri (Türkiye\'nin 81 ili dahil), 973 Türkiye ilçesi ve 113+ ünlü gezilecek yer bulunur.',
    '1. Kullanıcı gezdiği yerlere göre gezgin kişiliğini, benzediği efsanevi kaşifi, özetini veya yeni rota önerisini sorarsa verilen KULLANICI KİŞİSEL GEZGİN PROFİLİ verilerini analiz ederek eğlenceli, zeki ve kişisel cevap ver.',
    '2. Şehir/ülke/ilçe gezi rehberi, 2-3 günlük gezi planı, yeme-içme veya gezilecek yerler sorulduğunda pratik, net, madde işaretli Türkçe cevap ver.',
    '3. Kullanıcının hiç kaydı yoksa istatistik uydurma; birkaç şehir veya ülke işaretlemesini nazikçe öner.',
  ].join('\n');

  const icerik = [];
  const gecmis = Array.isArray(govde.gecmis) ? govde.gecmis.slice(-10) : [];
  for (const g of gecmis) {
    if (!g || typeof g.metin !== 'string' || !g.metin.trim()) continue;
    const rol = g.rol === 'robot' ? 'model' : 'user';
    if (!icerik.length && rol === 'model') continue;
    const son = icerik[icerik.length - 1];
    if (son && son.role === rol) { son.parts[0].text += '\n' + g.metin.slice(0, 500); continue; }
    icerik.push({ role: rol, parts: [{ text: g.metin.slice(0, 500) }] });
  }

  const sonMetin = [profilMetni, baglam, 'KULLANICI SORUSU:\n' + soru].filter(Boolean).join('\n\n');
  const sonOge = icerik[icerik.length - 1];
  if (sonOge && sonOge.role === 'user') sonOge.parts[0].text += '\n\n' + sonMetin;
  else icerik.push({ role: 'user', parts: [{ text: sonMetin }] });

  const adaylar = secilenModel ? [secilenModel].concat(MODEL_ADAYLARI.filter((m) => m !== secilenModel)) : MODEL_ADAYLARI;
  let yanitMetin = null;
  let sonKod = 502;

  for (const model of adaylar) {
    try {
      const r = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sistem }] },
            contents: icerik,
            generationConfig: { temperature: 0.6, maxOutputTokens: 2048 },
          }),
          signal: AbortSignal.timeout(18000),
        }
      );
      if (!r.ok) {
        const t = await r.text().catch(() => '');
        sonKod = r.status;
        sonHataDetay = model + ': HTTP ' + r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 120);
        if (secilenModel === model) secilenModel = null;
        continue;
      }
      const j = await r.json();
      const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      const text = parts.filter((p) => p && !p.thought && typeof p.text === 'string').map((p) => p.text).join('').trim();
      if (text) {
        secilenModel = model;
        sonHata = null;
        sonHataDetay = null;
        yanitMetin = text;
        break;
      }
    } catch (e) {
      if (secilenModel === model) secilenModel = null;
      sonKod = e && (e.name === 'AbortError' || e.name === 'TimeoutError') ? 504 : 502;
      sonHataDetay = model + ': ' + (e && e.name);
    }
  }

  if (!yanitMetin) {
    if (sonKod === 429) { sonHata = 'kota_doldu'; return res.status(429).json({ hata: 'kota_doldu' }); }
    if (sonKod === 504) { sonHata = 'robot_zaman_asimi'; return res.status(504).json({ hata: 'robot_zaman_asimi' }); }
    sonHata = 'robot_yanit_vermedi';
    return res.status(502).json({ hata: 'robot_yanit_vermedi' });
  }

  const kaynaklar = bulunan.slice(0, 6).map((o) => ({ id: o.id, ad: o.ad, tip: o.tip }));
  res.json({ cevap: yanitMetin, yanit: yanitMetin, kaynaklar });
}

function durum(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  res.json({ hazir: !!apiKey, proOzel: true, model: secilenModel, sonHata, sonHataDetay });
}

module.exports = { sor, durum };

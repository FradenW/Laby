// sunucu/robot.js — MusicLaby Pro Yapay Zeka Muzik Rehberi & Kisisel Recap Analisti (Gemini API)
const anahtarMod = require('./anahtar');
const filmler = require('./filmler');
const veritabani = require('./veritabani');
const labyOrtak = require('./uclar/laby-ortak');

const YONETICI_KADI = 'Fraden';
const GUNLUK_LIMIT_PRO = 80;
const kullanimSayaci = new Map();

const MODEL_ADAYLARI = [
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.0-flash',
  'gemini-3-flash-preview',
];
let secilenModel = null;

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

function topSay(map, n) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => `${k} (${v})`);
}

async function kullaniciProfiliKur(kulId) {
  if (!kulId) return '';
  try {
    const [kulR, izR, puanR, lstR] = await Promise.all([
      veritabani.sorgu("SELECT kadi, COALESCE(cinsiyet,'notr') AS cinsiyet, xp, quiz_seri FROM kullanicilar WHERE id = $1", [kulId]),
      veritabani.sorgu("SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 AND film_id LIKE 'sarki:%' ORDER BY olusturma DESC LIMIT 250", [kulId]),
      veritabani.sorgu('SELECT film_id, puan, guncelleme FROM puanlar WHERE kullanici_id = $1 ORDER BY puan DESC, guncelleme DESC LIMIT 120', [kulId]),
      veritabani.sorgu(
        'SELECT l.ad AS liste_ad, lf.film_id FROM listeler l LEFT JOIN liste_filmler lf ON lf.liste_id = l.id WHERE l.kullanici_id = $1 ORDER BY l.olusturma DESC, lf.sira ASC LIMIT 160',
        [kulId]
      ),
    ]);

    const kul = kulR.rows[0] || {};
    const otuzGunOnce = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const turTum = new Map();
    const turAy = new Map();
    const sanTum = new Map();
    const sanAy = new Map();
    const sonSarkilar = [];
    const buAySarkilar = [];

    function ogeIsle(rawId, tarih, agirlik, listeIcin) {
      const f = filmler.bul(rawId);
      if (!f) return null;
      const buAy = tarih ? (new Date(tarih).getTime() >= otuzGunOnce) : false;
      let alb = f;
      if (rawId.startsWith('sarki:')) {
        const rest = rawId.slice(6);
        const son = rest.lastIndexOf(':');
        if (son > 0) alb = filmler.bul(rest.slice(0, son)) || f;
      }
      const sanAd = (alb && alb.sanatci) || (f.tip === 'grup' || f.tip === 'sarkici' ? f.ad : '');
      if (sanAd) {
        sanTum.set(sanAd, (sanTum.get(sanAd) || 0) + agirlik);
        if (buAy) sanAy.set(sanAd, (sanAy.get(sanAd) || 0) + agirlik);
      }
      const turler = Array.isArray(alb && alb.turler) ? alb.turler : [];
      for (const t of turler) {
        turTum.set(t, (turTum.get(t) || 0) + agirlik);
        if (buAy) turAy.set(t, (turAy.get(t) || 0) + agirlik);
      }
      return { f, sanAd, buAy };
    }

    for (const r of izR.rows) {
      const res = ogeIsle(r.film_id, r.olusturma, 2);
      if (!res) continue;
      const etiket = res.f.ad + (res.sanAd ? ' — ' + res.sanAd : '');
      if (sonSarkilar.length < 18) sonSarkilar.push(etiket);
      if (res.buAy && buAySarkilar.length < 15) buAySarkilar.push(etiket);
    }

    const yuksekPuanlar = [];
    let puanTop = 0;
    for (const r of puanR.rows) {
      puanTop += Number(r.puan) || 0;
      const agir = Number(r.puan) >= 8 ? 3 : 1;
      const res = ogeIsle(r.film_id, r.guncelleme, agir);
      if (!res) continue;
      if (yuksekPuanlar.length < 18) {
        yuksekPuanlar.push(`${res.f.ad}${res.sanAd && res.sanAd !== res.f.ad ? ' (' + res.sanAd + ')' : ''} [${r.puan}/10]`);
      }
    }

    const listeHarita = new Map();
    for (const r of lstR.rows) {
      if (!listeHarita.has(r.liste_ad)) listeHarita.set(r.liste_ad, []);
      if (r.film_id) {
        const res = ogeIsle(r.film_id, null, 1, true);
        if (res && listeHarita.get(r.liste_ad).length < 8) {
          listeHarita.get(r.liste_ad).push(res.f.ad + (res.sanAd && res.sanAd !== res.f.ad ? ' — ' + res.sanAd : ''));
        }
      }
    }

    const satirlar = [
      'KULLANICI KISISEL MUZIK PROFILI & OZETI (GERCEK HESAP VERILERI):',
      `- Kullanici: ${kul.kadi || 'Uye'} | Quiz XP: ${kul.xp || 0} | Seri: ${kul.quiz_seri || 0} gun`,
      `- Toplam dinledigi sarki: ${izR.rows.length} (son 30 gun: ${buAySarkilar.length})`,
      `- Toplam puanladigi icerik: ${puanR.rows.length}` + (puanR.rows.length ? ` (ortalama ${(puanTop / puanR.rows.length).toFixed(1)}/10)` : ''),
    ];
    if (sanTum.size) satirlar.push('- En cok dinledigi/sevdigi grup & sanatcilar (tum zamanlar): ' + topSay(sanTum, 8).join(', '));
    if (sanAy.size) satirlar.push('- Bu ay (son 30 gun) en cok dinledigi grup & sanatcilar: ' + topSay(sanAy, 6).join(', '));
    if (turTum.size) satirlar.push('- En cok dinledigi turler (tum zamanlar): ' + topSay(turTum, 7).join(', '));
    if (turAy.size) satirlar.push('- Bu ay (son 30 gun) en cok dinledigi turler: ' + topSay(turAy, 5).join(', '));
    if (yuksekPuanlar.length) satirlar.push('- En yuksek puanladiklari: ' + yuksekPuanlar.slice(0, 12).join(' | '));
    if (sonSarkilar.length) satirlar.push('- Son dinledigi sarkilar: ' + sonSarkilar.slice(0, 12).join(' | '));
    if (listeHarita.size) {
      const lOzet = Array.from(listeHarita.entries()).slice(0, 5).map(([ad, og]) => `"${ad}" (${og.slice(0, 5).join(', ') || 'boş'})`);
      satirlar.push('- Kullanicinin kendi listeleri: ' + lOzet.join(' ; '));
    }
    if (!izR.rows.length && !puanR.rows.length && !listeHarita.size) {
      satirlar.push('- NOT: Kullanici henuz hic sarki dinledim isaretlememis, puan vermemis veya liste olusturmamis. Nazikce once birkac sarki/album isaretlemesini oner.');
    }
    return satirlar.join('\n');
  } catch (e) {
    console.warn('[musiclaby robot] profil okuma hatasi:', e.message);
    return '';
  }
}

async function sor(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  if (!apiKey) {
    return res.status(503).json({ hata: 'robot_yapilandirilmamis', mesaj: 'Yapay zeka müzik rehberi şu an yapılandırılıyor.' });
  }

  const pro = await proMu(req);
  if (!pro) {
    return res.status(403).json({
      hata: 'pro_gerekli',
      mesaj: 'Yapay Zeka Müzik Rehberi ve kişisel analizler yalnızca Laby Pro üyelerine özeldir.',
    });
  }

  const govde = req.body || {};
  const soru = String(govde.soru || govde.mesaj || '').trim();
  if (!soru || soru.length > 600) {
    return res.status(400).json({ hata: 'soru_gerekli' });
  }

  const kId = 'u:' + req.kullanici.alt;
  const anahtar = kId + '|' + gunAnahtari();
  const mevcut = kullanimSayaci.get(anahtar) || 0;
  if (mevcut >= GUNLUK_LIMIT_PRO) {
    return res.status(429).json({ hata: 'kota_doldu', mesaj: 'Günlük müzik rehberi limitine ulaştın.' });
  }
  kullanimSayaci.set(anahtar, mevcut + 1);

  const [profilMetni, bulunan] = await Promise.all([
    kullaniciProfiliKur(req.kullanici.alt),
    Promise.resolve(filmler.ara(soru, 10)),
  ]);

  const eslesen = bulunan.map(x => `${x.film.ad} — ${x.film.sanatci} (${x.film.yil || '?'}, ${(x.film.turler || []).join(', ')})`);
  const baglam = eslesen.length ? ('MUSICLABY ARŞİVİNDEN İLGİLİ ALBÜMLER:\n- ' + eslesen.join('\n- ')) : '';

  const sistem = [
    'Sen MusicLaby müzik arşivinin Laby Pro Yapay Zeka Rehberisin.',
    'MusicLaby arşivinde 15.200+ albüm, 10.100+ grup ve 20.100+ müzisyen bulunur.',
    '',
    'GÖREVLERİN:',
    '1. Kullanıcı kendi zevki, kişiliği, kurgusal karakter eşleşmesi, aylık/genel müzik özeti (YouTube Music Recap / Spotify Wrapped tarzı), en çok dinlediği tür/grup veya kişisel öneri sorarsa mutlaka verilen KULLANICI KİŞİSEL MÜZİK PROFİLİ verilerini analiz et. Gerçek şarkı, grup, tür ve puanlarını örnek göstererek eğlenceli, zeki, içgörülü ve kişiye özel cevap ver.',
    '2. Kullanıcı henüz hiç şarkı dinledim işaretlememiş, puanlamamış veya listeye eklememişse uydurma istatistik yazma; samimi bir dille önce birkaç şarkı/albüm işaretlemesini öner.',
    '3. Albüm, grup, müzisyen ve müzik tarihi sorularında akıcı, sıcak ve bilgili Türkçe cevaplar ver.',
    '4. Cevaplarını düzenli madde işaretleri ve kalın (**...**) vurgularla okunaklı tut.',
  ].join('\n');

  const icerik = [];
  const gecmis = Array.isArray(govde.gecmis) ? govde.gecmis.slice(-10) : [];
  for (const g of gecmis) {
    if (!g || typeof g.metin !== 'string' || !g.metin.trim()) continue;
    const rol = g.rol === 'robot' ? 'model' : 'user';
    if (!icerik.length && rol === 'model') continue;
    const son = icerik[icerik.length - 1];
    if (son && son.role === rol) {
      son.parts[0].text += '\n' + g.metin.slice(0, 500);
      continue;
    }
    icerik.push({ role: rol, parts: [{ text: g.metin.slice(0, 500) }] });
  }

  const sonMetin = [profilMetni, baglam, 'KULLANICI SORUSU:\n' + soru].filter(Boolean).join('\n\n');
  const sonOge = icerik[icerik.length - 1];
  if (sonOge && sonOge.role === 'user') sonOge.parts[0].text += '\n\n' + sonMetin;
  else icerik.push({ role: 'user', parts: [{ text: sonMetin }] });

  const adaylar = secilenModel ? [secilenModel].concat(MODEL_ADAYLARI.filter(m => m !== secilenModel)) : MODEL_ADAYLARI;
  let yanitMetin = null;
  let sonKod = 502;

  for (const model of adaylar) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sistem }] },
          contents: icerik,
          generationConfig: { temperature: 0.75, maxOutputTokens: 1200 },
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) {
        sonKod = r.status;
        if (r.status === 404 || r.status === 429) continue;
        break;
      }
      const j = await r.json();
      const cand = j && j.candidates && j.candidates[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const text = parts.map(p => p.text || '').join('').trim();
      if (text) {
        secilenModel = model;
        yanitMetin = text;
        break;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') sonKod = 504;
    }
  }

  if (!yanitMetin) {
    if (sonKod === 429) return res.status(429).json({ hata: 'kota_doldu' });
    if (sonKod === 504) return res.status(504).json({ hata: 'robot_zaman_asimi' });
    return res.status(502).json({ hata: 'robot_yanit_vermedi' });
  }

  const kaynaklar = bulunan.slice(0, 6).map(x => ({ id: x.film.id, ad: x.film.ad, yil: x.film.yil }));
  return res.json({
    cevap: yanitMetin,
    yanit: yanitMetin,
    kaynaklar: kaynaklar,
    kalan: Math.max(0, GUNLUK_LIMIT_PRO - (mevcut + 1)),
  });
}

function durum(req, res) {
  const apiKey = process.env.GEMINI_API_KEY || (anahtarMod && typeof anahtarMod.anahtarAl === 'function' ? anahtarMod.anahtarAl() : '');
  return res.json({ hazir: !!apiKey, proOzel: true });
}

module.exports = { sor, durum };

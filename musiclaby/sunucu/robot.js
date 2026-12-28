// sunucu/robot.js — MusicLaby Pro Yapay Zeka Muzik Rehberi & Kisisel Recap Analisti (Gemini API)
const anahtarMod = require('./anahtar');
const filmler = require('./filmler');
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

function topSay(map, n) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => `${k} (${v})`);
}

async function kullaniciProfiliKur(kulId) {
  if (!kulId) return '';
  try {
    const [kulR, izR, puanR, listelerR] = await Promise.all([
      veritabani.sorgu("SELECT kadi, COALESCE(cinsiyet,'notr') AS cinsiyet, xp, quiz_seri FROM kullanicilar WHERE id = $1", [kulId]),
      veritabani.sorgu("SELECT film_id, olusturma FROM izlenenler WHERE kullanici_id = $1 AND film_id LIKE 'sarki:%' ORDER BY olusturma DESC LIMIT 2000", [kulId]),
      veritabani.sorgu('SELECT film_id, puan, guncelleme FROM puanlar WHERE kullanici_id = $1 ORDER BY puan DESC, guncelleme DESC LIMIT 500', [kulId]),
      veritabani.sorgu('SELECT id, ad FROM listeler WHERE kullanici_id = $1 ORDER BY olusturma DESC LIMIT 25', [kulId]),
    ]);

    const listeIdler = (listelerR.rows || []).map(function (l) { return l.id; });
    let lfRows = [];
    if (listeIdler.length) {
      const lfR = await veritabani.sorgu(
        'SELECT liste_id, film_id FROM liste_filmler WHERE liste_id = ANY($1::int[]) ORDER BY liste_id, sira ASC, eklenme ASC',
        [listeIdler]
      );
      lfRows = lfR.rows || [];
    }

    const kul = (kulR.rows && kulR.rows[0]) || {};
    const simdi = new Date();
    const otuzGunOnce = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const ayBasi = Date.UTC(simdi.getUTCFullYear(), simdi.getUTCMonth(), 1);

    const turTum = new Map(), turAy = new Map();
    const yarTum = new Map(), yarAy = new Map();
    const sonOge = [], buAyOge = [];
    let buTakvimAyiSayi = 0;
    let son30GunSayi = 0;

    function ogeCoz(rawId) {
      const f = filmler.bul(rawId);
      if (f) {
        let alb = f;
        if (String(rawId).startsWith('sarki:')) {
          const rest = String(rawId).slice(6);
          const son = rest.lastIndexOf(':');
          if (son > 0) alb = filmler.bul(rest.slice(0, son)) || f;
        }
        return {
          ad: f.ad || rawId,
          yil: f.yil || (alb && alb.yil) || '',
          yar: (alb && (alb.sanatci || alb.yonetmen_adi || alb.gelistirici || alb.yayinci)) || f.yonetmen_adi || f.gelistirici || f.yayinci || '',
          turler: Array.isArray(alb && alb.turler) ? alb.turler : (Array.isArray(f.turler) ? f.turler : []),
        };
      }
      return { ad: String(rawId || ''), yil: '', yar: '', turler: [] };
    }

    function katkiEkle(coz, tarih, agir) {
      const ts = tarih ? new Date(tarih).getTime() : 0;
      const son30 = ts >= otuzGunOnce;
      const takvimAy = ts >= ayBasi;
      if (coz.yar) {
        yarTum.set(coz.yar, (yarTum.get(coz.yar) || 0) + agir);
        if (son30) yarAy.set(coz.yar, (yarAy.get(coz.yar) || 0) + agir);
      }
      for (const t of coz.turler) {
        turTum.set(t, (turTum.get(t) || 0) + agir);
        if (son30) turAy.set(t, (turAy.get(t) || 0) + agir);
      }
      return { son30: son30, takvimAy: takvimAy };
    }

    for (const r of (izR.rows || [])) {
      const coz = ogeCoz(r.film_id);
      const z = katkiEkle(coz, r.olusturma, 2);
      if (z.son30) son30GunSayi++;
      if (z.takvimAy) buTakvimAyiSayi++;
      const et = coz.ad + (coz.yil ? ' (' + coz.yil + ')' : '') + ((coz.yar ? ' — ' + coz.yar : ''));
      if (sonOge.length < 22) sonOge.push(et);
      if (z.son30 && buAyOge.length < 18) buAyOge.push(et);
    }

    const yuksekPuan = [];
    let puanTop = 0;
    for (const r of (puanR.rows || [])) {
      const p = Number(r.puan) || 0;
      puanTop += p;
      const coz = ogeCoz(r.film_id);
      katkiEkle(coz, r.guncelleme, p >= 8 ? 3 : 1);
      if (yuksekPuan.length < 20) {
        yuksekPuan.push(coz.ad + (coz.yil ? ' (' + coz.yil + ')' : '') + ' [' + p + '/10]');
      }
    }

    const listeOgeMap = new Map();
    for (const l of (listelerR.rows || [])) listeOgeMap.set(l.id, { ad: l.ad, toplam: 0, ornekler: [] });
    for (const row of lfRows) {
      const hedef = listeOgeMap.get(row.liste_id);
      if (!hedef) continue;
      hedef.toplam++;
      const coz = ogeCoz(row.film_id);
      katkiEkle(coz, null, 1);
      if (hedef.ornekler.length < 12) {
        hedef.ornekler.push(coz.ad + (coz.yil ? ' (' + coz.yil + ')' : ''));
      }
    }

    const s = [
      'KULLANICI KISISEL MUSICLABY PROFILI & OZETI (GERCEK VERITABANI KAYITLARI):',
      '- Kullanici: ' + (kul.kadi || 'Uye') + ' | Quiz XP: ' + (kul.xp || 0) + ' | Seri: ' + (kul.quiz_seri || 0) + ' gun',
      '- Toplam dinlediği şarkı: ' + (izR.rows || []).length + ' | Bu takvim ayinda dinlediği: ' + buTakvimAyiSayi + ' | Son 30 gunde dinlediği: ' + son30GunSayi,
      '- Toplam puanladigi şarkı: ' + (puanR.rows || []).length + ((puanR.rows || []).length ? (' (ortalama ' + (puanTop / puanR.rows.length).toFixed(1) + '/10)') : ''),
    ];
    if (turTum.size) s.push('- En cok sevdigi turler (tum zamanlar): ' + topSay(turTum, 8).join(', '));
    if (turAy.size) s.push('- Son 30 gunde en cok dinlediği turler: ' + topSay(turAy, 6).join(', '));
    if (yarTum.size) s.push('- En cok one cikan grup ve sanatçılar (tum zamanlar): ' + topSay(yarTum, 8).join(', '));
    if (yarAy.size) s.push('- Son 30 gunde one cikan grup ve sanatçılar: ' + topSay(yarAy, 6).join(', '));
    if (yuksekPuan.length) s.push('- En yuksek puanladiklari: ' + yuksekPuan.join(' | '));
    if (buAyOge.length) s.push('- Son 30 gunde dinlediği şarkıler: ' + buAyOge.join(' | '));
    if (sonOge.length) s.push('- Son dinlediği şarkıler: ' + sonOge.join(' | '));
    if (listeOgeMap.size) {
      const lo = Array.from(listeOgeMap.values()).slice(0, 8).map(function (l) {
        return '"' + l.ad + '" [' + l.toplam + ' oge: ' + (l.ornekler.join(', ') || 'bos') + ']';
      });
      s.push('- Kullanicinin kendi listeleri: ' + lo.join(' ; '));
    }
    if (!(izR.rows || []).length && !(puanR.rows || []).length && !lfRows.length) {
      s.push('- NOT: Kullanici henuz hic şarkı isaretlememis, puanlamamis veya listeye eklememis.');
    }
    return s.join('\n');
  } catch (e) {
    console.warn('[robot] profil okuma hatasi:', e && e.message);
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
          generationConfig: { temperature: 0.6, maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) {
        const errTxt = await r.text().catch(() => '');
        sonKod = r.status;
        sonHataDetay = model + ': HTTP ' + r.status + ' ' + errTxt.replace(/\s+/g, ' ').slice(0, 120);
        if (secilenModel === model) secilenModel = null;
        continue;
      }
      const j = await r.json();
      const cand = j && j.candidates && j.candidates[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const text = parts.filter(p => p && !p.thought && typeof p.text === 'string').map(p => p.text).join('').trim();
      if (text) {
        secilenModel = model;
        sonHata = null;
        sonHataDetay = null;
        yanitMetin = text;
        break;
      }
      sonHataDetay = model + ': bos yanit';
      if (secilenModel === model) secilenModel = null;
    } catch (e) {
      if (secilenModel === model) secilenModel = null;
      if (e && (e.name === 'AbortError' || e.name === 'TimeoutError')) {
        sonKod = 504;
        sonHataDetay = model + ': zaman asimi';
      } else {
        sonHataDetay = model + ': baglanti hatasi';
      }
    }
  }

  if (!yanitMetin) {
    if (sonKod === 429) { sonHata = 'kota_doldu'; return res.status(429).json({ hata: 'kota_doldu' }); }
    if (sonKod === 504) { sonHata = 'robot_zaman_asimi'; return res.status(504).json({ hata: 'robot_zaman_asimi' }); }
    sonHata = 'robot_yanit_vermedi';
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
  return res.json({ hazir: !!apiKey, proOzel: true, model: secilenModel, sonHata: sonHata, sonHataDetay: sonHataDetay });
}

module.exports = { sor, durum };

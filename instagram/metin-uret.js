'use strict';
// instagram/metin-uret.js
// 5 LABY hesabi icin etkileyici Turkce Instagram aciklama + hashtag uretir.
// GEMINI_API_KEY tanimliysa gemini-3.5-flash-lite ile taze/ozgun metin yazar,
// degilse yuksek kaliteli hazir sablonla %100 sorunsuz devam eder.

const fs = require('fs');
const path = require('path');

function geminiAnahtarBul() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const adaylar = [
    path.join(__dirname, '..', '.env'),
    'C:\\Users\\PC\\Desktop\\CİNEMAZE\\.env',
  ];
  for (const p of adaylar) {
    try {
      if (!fs.existsSync(p)) continue;
      const m = fs.readFileSync(p, 'utf8').match(/^GEMINI_API_KEY\s*=\s*(.+)$/m);
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    } catch (_) {}
  }
  return '';
}

const HASHTAGLER = {
  laby: '#laby #cinelaby #gamelaby #tvlaby #musiclaby #filmönerisi #oyunönerisi #diziönerisi #müzikönerisi #kültürsanat',
  cinelaby: '#cinelaby #laby #filmönerisi #sinema #gününfilmi #filmizle #sinefil #filmtavsiyesi #sinematografi #imdb',
  gamelaby: '#gamelaby #laby #oyunönerisi #gaming #oyun #gamer #gününoyunu #pcoyunları #oyuntavsiyesi #oyunhaberleri',
  tvlaby: '#tvlaby #laby #diziönerisi #dizitavsiyesi #günündizisi #diziizle #yabancıdizi #dizikeyfi #netflix #hbo',
  musiclaby: '#musiclaby #laby #müzikönerisi #gününalbümü #albümönerisi #rock #metal #müzik #plak #müzikkeyfi',
};

function sablonMetin(hesap, veri) {
  if (hesap === 'laby') {
    const { cinelaby: c, gamelaby: g, tvlaby: t, musiclaby: m } = veri;
    return [
      `Akşam planın hâlâ net değilse bugünün LABY dörtlüsü hazır! 👇`,
      ``,
      `🎬 Film: ${c.ad} (${c.yil || ''}) — CineLaby`,
      `🎮 Oyun: ${g.ad} (${g.yil || ''}) — GameLaby`,
      `📺 Dizi: ${t.ad} (${t.yil || ''}) — TVLaby`,
      `🎧 Albüm: ${m.ad} · ${m.yaratici} (${m.yil || ''}) — MusicLaby`,
      ``,
      `44.500+ içerik, kendi listelerin, avatar seviyelerin ve Laby Pro Yapay Zeka analizin tek çatı altında.`,
      `👉 Sen bu akşam hangisinden başlıyorsun? Yorumda yaz!`,
      `🔗 laby-portal.onrender.com`,
      ``,
      HASHTAGLER.laby,
    ].join('\n');
  }

  const etiketMap = {
    cinelaby: { emoji: '🎬', tur: 'film', yar: 'Yönetmen', soru: 'Sen bu filme 10 üzerinden kaç verirdin?', link: 'cinemaze.onrender.com' },
    gamelaby: { emoji: '🎮', tur: 'oyun', yar: 'Geliştirici', soru: 'Bu oyunu oynadın mı? En unutamadığın an hangisiydi?', link: 'gamelaby.onrender.com' },
    tvlaby: { emoji: '📺', tur: 'dizi', yar: 'Yaratıcı / Kanal', soru: 'Bu diziyi bitirdin mi yoksa listene yeni mi ekliyorsun?', link: 'tvlaby.onrender.com' },
    musiclaby: { emoji: '🎧', tur: 'albüm', yar: 'Sanatçı / Grup', soru: 'Bu albümden favori parçan hangisi? Yorumlara bırak!', link: 'musiclaby.onrender.com' },
  };
  const e = etiketMap[hesap];
  const satirlar = [
    `${e.emoji} Günün ${e.tur} seçimi: ${veri.ad}${veri.yil ? ` (${veri.yil})` : ''}`,
    ``,
  ];
  if (veri.yaratici) satirlar.push(`• ${e.yar}: ${veri.yaratici}`);
  if (veri.puan) satirlar.push(`• Puan: ★ ${veri.puan}`);
  if (veri.turler && veri.turler.length) satirlar.push(`• Tür: ${veri.turler.join(', ')}`);
  if (veri.ozet) satirlar.push(``, veri.ozet);
  satirlar.push(
    ``,
    `💬 ${e.soru}`,
    `🔗 Detaylı arşiv ve listeler için: ${e.link}`,
    ``,
    HASHTAGLER[hesap]
  );
  return satirlar.join('\n');
}

async function geminiIleZenginlestir(hesap, veri) {
  const key = geminiAnahtarBul();
  if (!key) return null;

  let prompt = '';
  if (hesap === 'laby') {
    prompt = `LABY (film, oyun, dizi, muzik birlesik arsiv platformu) ana Instagram hesabi icin samimi, merak uyandirici, kisa (en fazla 6 satir) Turkce bir aksam paylasimi yaz. Bugunun 4 secimi: Film: ${veri.cinelaby.ad} (${veri.cinelaby.yil}), Oyun: ${veri.gamelaby.ad} (${veri.gamelaby.yil}), Dizi: ${veri.tvlaby.ad} (${veri.tvlaby.yil}), Album: ${veri.musiclaby.ad} - ${veri.musiclaby.yaratici} (${veri.musiclaby.yil}). Sonda yorum ceken bir soru ve "laby-portal.onrender.com" linkini ekle. Hashtag yazma (ben ekleyecegim).`;
  } else {
    const adMap = { cinelaby: 'CineLaby (film)', gamelaby: 'GameLaby (oyun)', tvlaby: 'TVLaby (dizi)', musiclaby: 'MusicLaby (muzik/album)' };
    const linkMap = { cinelaby: 'cinemaze.onrender.com', gamelaby: 'gamelaby.onrender.com', tvlaby: 'tvlaby.onrender.com', musiclaby: 'musiclaby.onrender.com' };
    prompt = `${adMap[hesap]} Instagram hesabi icin spoiler vermeden, samimi ve etkileyici (en fazla 5-6 satir) Turkce bir aksam paylasimi yaz. Icerik: "${veri.ad}" (${veri.yil || ''}), Yaratici: "${veri.yaratici || ''}", Puan: ${veri.puan || '-'}, Turler: ${(veri.turler || []).join(', ')}. Kisa kanca cumlesiyle basla, neden degerli oldugunu 1-2 cumlede anlat, sonda yorum ceken bir soru sor ve "${linkMap[hesap]}" yaz. Hashtag yazma (ben ekleyecegim).`;
  }

  for (const model of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.75, maxOutputTokens: 450 },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );
      if (!r.ok) continue;
      const j = await r.json();
      const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      const txt = parts.filter((p) => p && !p.thought && typeof p.text === 'string').map((p) => p.text).join('').trim();
      if (txt && txt.length >= 40) {
        return txt + '\n\n' + HASHTAGLER[hesap];
      }
    } catch (_) {}
  }
  return null;
}

async function metinUret(hesap, veri) {
  const aiMetin = await geminiIleZenginlestir(hesap, veri);
  return aiMetin || sablonMetin(hesap, veri);
}

module.exports = { metinUret, sablonMetin, HASHTAGLER };

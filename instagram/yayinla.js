'use strict';
// instagram/yayinla.js
// Resmi Meta Instagram Graph API v21.0 uzerinden 5 hesaba otomatik paylasim yapar.
// Gerekli ortam degiskenleri (GitHub Secrets veya .env):
//   IG_LABY_ID, IG_LABY_TOKEN
//   IG_CINELABY_ID, IG_CINELABY_TOKEN
//   IG_GAMELABY_ID, IG_GAMELABY_TOKEN
//   IG_TVLABY_ID, IG_TVLABY_TOKEN
//   IG_MUSICLABY_ID, IG_MUSICLABY_TOKEN
//   Ve gorsel barindirma icin:
//     - IMGBB_API_KEY (ucretsiz, private repo'da bile calisir), VEYA
//     - IG_PUBLIC_BASE_URL (orn. https://raw.githubusercontent.com/FradenW/Laby/main/instagram/cikti)

const fs = require('fs');

const GRAPH = 'https://graph.facebook.com/v21.0';
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const HESAP_ENV = {
  laby: { id: 'IG_LABY_ID', token: 'IG_LABY_TOKEN' },
  cinelaby: { id: 'IG_CINELABY_ID', token: 'IG_CINELABY_TOKEN' },
  gamelaby: { id: 'IG_GAMELABY_ID', token: 'IG_GAMELABY_TOKEN' },
  tvlaby: { id: 'IG_TVLABY_ID', token: 'IG_TVLABY_TOKEN' },
  musiclaby: { id: 'IG_MUSICLABY_ID', token: 'IG_MUSICLABY_TOKEN' },
};

async function imgbbYukle(dosyaYolu) {
  const apiKey = (process.env.IMGBB_API_KEY || '').trim();
  if (!apiKey) return null;
  const b64 = fs.readFileSync(dosyaYolu).toString('base64');
  const form = new URLSearchParams();
  form.set('image', b64);
  const r = await fetch(`https://api.imgbb.com/1/upload?expiration=86400&key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(25000),
  });
  const j = await r.json();
  if (!r.ok || !j.success || !j.data || !j.data.url) {
    throw new Error('ImgBB yukleme hatasi: ' + JSON.stringify(j).slice(0, 160));
  }
  return j.data.url;
}

async function gorselUrlHazirla(dosyaYolu, tarih, dosyaAdi) {
  const imgbbUrl = await imgbbYukle(dosyaYolu);
  if (imgbbUrl) return imgbbUrl;

  const taban = (
    process.env.IG_PUBLIC_BASE_URL ||
    'https://raw.githubusercontent.com/FradenW/Laby/main/instagram/cikti'
  ).replace(/\/+$/, '');
  return `${taban}/${tarih}/${dosyaAdi}`;
}

async function tekHesapYayinla(hesap, resimYolu, tarih, dosyaAdi, caption) {
  const env = HESAP_ENV[hesap];
  const igUserId = (process.env[env.id] || '').trim();
  const token = (process.env[env.token] || '').trim();

  if (!igUserId || !token) {
    console.log(`[IG] ${hesap}: ${env.id} / ${env.token} tanimli degil, atlandi.`);
    return { hesap, durum: 'atlandi' };
  }

  const imageUrl = await gorselUrlHazirla(resimYolu, tarih, dosyaAdi);
  console.log(`[IG] ${hesap}: medya olusturuluyor...`);

  // 1) Media Container olustur
  const createForm = new URLSearchParams();
  createForm.set('image_url', imageUrl);
  createForm.set('caption', caption);
  createForm.set('access_token', token);

  const cRes = await fetch(`${GRAPH}/${encodeURIComponent(igUserId)}/media`, {
    method: 'POST',
    body: createForm,
    signal: AbortSignal.timeout(25000),
  });
  const cJson = await cRes.json();
  if (!cRes.ok || !cJson.id) {
    throw new Error(`${hesap} media olusturma hatasi: ${JSON.stringify(cJson).slice(0, 220)}`);
  }

  const creationId = cJson.id;

  // 2) Konteynerin islenmesini bekle (Instagram onerisi: en fazla ~20 sn)
  for (let i = 0; i < 8; i++) {
    await bekle(2500);
    const sRes = await fetch(
      `${GRAPH}/${encodeURIComponent(creationId)}?fields=status_code&access_token=${encodeURIComponent(token)}`
    );
    const sJson = await sRes.json().catch(() => ({}));
    if (sJson.status_code === 'FINISHED') break;
    if (sJson.status_code === 'ERROR') {
      throw new Error(`${hesap} media isleme hatasi: ${JSON.stringify(sJson)}`);
    }
  }

  // 3) Yayinla
  const pubForm = new URLSearchParams();
  pubForm.set('creation_id', creationId);
  pubForm.set('access_token', token);

  const pRes = await fetch(`${GRAPH}/${encodeURIComponent(igUserId)}/media_publish`, {
    method: 'POST',
    body: pubForm,
    signal: AbortSignal.timeout(25000),
  });
  const pJson = await pRes.json();
  if (!pRes.ok || !pJson.id) {
    throw new Error(`${hesap} media_publish hatasi: ${JSON.stringify(pJson).slice(0, 220)}`);
  }

  console.log(`[IG] ${hesap}: YAYINLANDI! media_id=${pJson.id}`);
  return { hesap, durum: 'yayinlandi', mediaId: pJson.id };
}

module.exports = { tekHesapYayinla, HESAP_ENV };

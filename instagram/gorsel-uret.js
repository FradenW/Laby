'use strict';
// instagram/gorsel-uret.js
// 5 LABY hesabi icin 1080x1350 (4:5 Instagram portre) editorial JPEG gorselleri uretir.
// Sifir harici npm bagimliligi: Node 22+ yerlesik WebSocket + Chrome/Edge CDP kullanir.

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const GENISLIK = 1080;
const YUKSEKLIK = 1350;

function tarayiciBul() {
  const adaylar = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of adaylar) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Edge bulunamadi. CHROME_PATH ortam degiskeni ile belirtilebilir.');
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function gorselDataUriAl(url) {
  if (!url) return '';
  try {
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'image/webp,image/apng,image/*,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return '';
    const ct = r.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1000) return '';
    return `data:${ct.split(';')[0]};base64,${buf.toString('base64')}`;
  } catch (_) {
    return '';
  }
}

const TEMALAR = {
  cinelaby: {
    site: 'CINELABY',
    rozet: 'GÜNÜN FİLMİ',
    alanAdi: 'cinemaze.onrender.com',
    aksan: '#f5c518',
    aksan2: '#ff9f1c',
    zemin1: '#0a0d14',
    zemin2: '#1a1408',
    puanEtiket: 'IMDb',
    karePoster: false,
    cta: 'Dehliz analizini ve 12.100+ filmi CineLaby\'de keşfet',
  },
  gamelaby: {
    site: 'GAMELABY',
    rozet: 'GÜNÜN OYUNU',
    alanAdi: 'gamelaby.onrender.com',
    aksan: '#38bdf8',
    aksan2: '#818cf8',
    zemin1: '#070c18',
    zemin2: '#0b1b33',
    puanEtiket: 'Puan',
    karePoster: false,
    cta: '10.100+ oyun arşivi ve kendi listelerin için GameLaby',
  },
  tvlaby: {
    site: 'TVLABY',
    rozet: 'GÜNÜN DİZİSİ',
    alanAdi: 'tvlaby.onrender.com',
    aksan: '#fb7185',
    aksan2: '#f43f5e',
    zemin1: '#12080d',
    zemin2: '#270c16',
    puanEtiket: 'IMDb',
    karePoster: false,
    cta: 'Yeni çıkanlar, devam edenler ve 7.100+ dizi TVLaby\'de',
  },
  musiclaby: {
    site: 'MUSICLABY',
    rozet: 'GÜNÜN ALBÜMÜ',
    alanAdi: 'musiclaby.onrender.com',
    aksan: '#10d97c',
    aksan2: '#34d399',
    zemin1: '#05110c',
    zemin2: '#09261a',
    puanEtiket: 'Puan',
    karePoster: true,
    cta: '15.200+ albüm, grup hikayeleri ve ekipmanları MusicLaby\'de',
  },
};

function kelimeKirp(metin, maxLen) {
  const s = String(metin || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const kes = s.slice(0, maxLen);
  const sonBosluk = kes.lastIndexOf(' ');
  return (sonBosluk > maxLen * 0.6 ? kes.slice(0, sonBosluk) : kes).replace(/[,.;:\-–—]+$/, '').trim() + '…';
}

function tekliHtmlKur(siteKey, oge, posterUri, tarihEtiket) {
  const t = TEMALAR[siteKey];
  const turlerHtml = (oge.turler || [])
    .slice(0, 3)
    .map((g) => `<span class="chip">${esc(g)}</span>`)
    .join('');

  const altSatir = [
    oge.yil ? String(oge.yil) : '',
    oge.yaratici ? String(oge.yaratici) : '',
    oge.sarkiSayisi ? `${oge.sarkiSayisi} Şarkı` : '',
  ]
    .filter(Boolean)
    .join('  •  ');

  const ozet = oge.ozet ? kelimeKirp(oge.ozet, 145) : '';

  const posterHtml = t.karePoster
    ? `<div class="vinyl-wrap">
         <div class="vinyl-disc"><div class="vinyl-center"></div></div>
         <div class="poster-box square">
           ${posterUri ? `<img src="${posterUri}" alt="">` : `<div class="poster-bos">${esc(t.site)}</div>`}
         </div>
       </div>`
    : `<div class="poster-box portrait">
         ${posterUri ? `<img src="${posterUri}" alt="">` : `<div class="poster-bos">${esc(t.site)}</div>`}
       </div>`;

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${GENISLIK}px; height: ${YUKSEKLIK}px; overflow: hidden;
      font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 20% 15%, ${t.zemin2} 0%, ${t.zemin1} 72%);
      color: #f8fafc; position: relative;
    }
    .bg-blur {
      position: absolute; inset: -40px;
      background-image: ${posterUri ? `url("${posterUri}")` : 'none'};
      background-size: cover; background-position: center;
      filter: blur(42px) saturate(1.35) brightness(0.32);
      transform: scale(1.1);
    }
    .bg-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(180deg, rgba(6,10,16,0.72) 0%, rgba(6,10,16,0.42) 38%, rgba(6,10,16,0.92) 78%, rgba(6,10,16,0.98) 100%);
    }
    .glow {
      position: absolute; top: 130px; left: 50%; transform: translateX(-50%);
      width: 680px; height: 680px; border-radius: 50%;
      background: radial-gradient(circle, ${t.aksan}30 0%, transparent 68%);
      pointer-events: none;
    }
    .frame {
      position: relative; z-index: 2; width: 100%; height: 100%;
      padding: 58px 66px 52px; display: flex; flex-direction: column;
      justify-content: space-between;
    }
    .top {
      display: flex; align-items: center; justify-content: space-between;
    }
    .brand {
      display: flex; align-items: center; gap: 14px;
    }
    .brand-dot {
      width: 16px; height: 16px; border-radius: 50%;
      background: linear-gradient(135deg, ${t.aksan}, ${t.aksan2});
      box-shadow: 0 0 22px ${t.aksan};
    }
    .brand-name {
      font-size: 32px; font-weight: 900; letter-spacing: 3.5px; color: #ffffff;
    }
    .pill-top {
      padding: 11px 24px; border-radius: 999px;
      background: ${t.aksan}22; border: 1.5px solid ${t.aksan}88;
      color: ${t.aksan}; font-size: 21px; font-weight: 800; letter-spacing: 2px;
    }
    .center {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      margin: 10px 0;
    }
    .poster-box {
      position: relative; border-radius: 26px; overflow: hidden;
      border: 2.5px solid ${t.aksan}70;
      box-shadow: 0 32px 70px rgba(0,0,0,0.75), 0 0 50px ${t.aksan}26;
      background: #0f172a;
    }
    .poster-box.portrait { width: 420px; height: 620px; }
    .poster-box.square { width: 490px; height: 490px; z-index: 2; }
    .poster-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .poster-bos {
      width: 100%; height: 100%; display: grid; place-items: center;
      font-size: 42px; font-weight: 900; color: ${t.aksan};
    }
    .vinyl-wrap {
      position: relative; display: flex; align-items: center; justify-content: center;
      padding-right: 120px; margin: 28px 0;
    }
    .vinyl-disc {
      position: absolute; right: 0; width: 455px; height: 455px; border-radius: 50%;
      background: repeating-radial-gradient(circle at center, #111 0px, #111 5px, #1f2428 6px, #0b0d0f 10px);
      border: 3px solid #2a3036;
      box-shadow: 0 24px 60px rgba(0,0,0,0.8);
      display: grid; place-items: center;
    }
    .vinyl-center {
      width: 155px; height: 155px; border-radius: 50%;
      background: radial-gradient(circle, #0a0f0d 0 22%, ${t.aksan} 23% 100%);
      border: 4px solid #0b0f0d;
    }
    .rating-float {
      margin-top: -28px; z-index: 5;
      padding: 10px 26px; border-radius: 999px;
      background: linear-gradient(135deg, ${t.aksan}, ${t.aksan2});
      color: #090d12; font-size: 26px; font-weight: 900;
      box-shadow: 0 12px 30px rgba(0,0,0,0.55);
      letter-spacing: 0.4px;
    }
    .info {
      text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px;
    }
    .title {
      font-size: ${oge.ad.length > 32 ? '44px' : (oge.ad.length > 20 ? '52px' : '60px')};
      font-weight: 900; line-height: 1.12; letter-spacing: -0.8px; color: #ffffff;
      text-shadow: 0 6px 24px rgba(0,0,0,0.65); max-width: 940px;
    }
    .meta {
      font-size: 27px; font-weight: 600; color: #cbd5e1;
    }
    .chips {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 12px;
    }
    .chip {
      padding: 8px 20px; border-radius: 999px;
      background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.18);
      font-size: 22px; font-weight: 600; color: #e2e8f0;
    }
    .ozet {
      font-size: 23px; line-height: 1.45; color: #cbd5e1; max-width: 880px;
      background: rgba(15,23,42,0.55); border: 1px solid rgba(255,255,255,0.1);
      padding: 18px 26px; border-radius: 18px;
    }
    .footer {
      display: flex; align-items: center; justify-content: space-between;
      border-top: 1px solid rgba(255,255,255,0.15); padding-top: 22px;
    }
    .cta { font-size: 21px; color: #94a3b8; font-weight: 600; }
    .url { font-size: 23px; font-weight: 800; color: ${t.aksan}; letter-spacing: 0.4px; }
  </style></head><body>
    <div class="bg-blur"></div>
    <div class="bg-overlay"></div>
    <div class="glow"></div>
    <div class="frame">
      <div class="top">
        <div class="brand">
          <div class="brand-dot"></div>
          <div class="brand-name">${esc(t.site)}</div>
        </div>
        <div class="pill-top">${esc(t.rozet)} · ${esc(tarihEtiket)}</div>
      </div>

      <div class="center">
        ${posterHtml}
        ${oge.puan ? `<div class="rating-float">★ ${esc(t.puanEtiket)} ${esc(oge.puan)}</div>` : ''}
      </div>

      <div class="info">
        <div class="title">${esc(oge.ad)}</div>
        ${altSatir ? `<div class="meta">${esc(altSatir)}</div>` : ''}
        ${turlerHtml ? `<div class="chips">${turlerHtml}</div>` : ''}
        ${ozet ? `<div class="ozet">${esc(ozet)}</div>` : ''}
      </div>

      <div class="footer">
        <div class="cta">${esc(t.cta)}</div>
        <div class="url">${esc(t.alanAdi)}</div>
      </div>
    </div>
  </body></html>`;
}

function labyPortalHtmlKur(secimler, posterler, tarihEtiket) {
  const kartlar = [
    { key: 'cinelaby', etiket: 'FİLM · CINELABY', renk: '#f5c518', oge: secimler.cinelaby, img: posterler.cinelaby },
    { key: 'gamelaby', etiket: 'OYUN · GAMELABY', renk: '#38bdf8', oge: secimler.gamelaby, img: posterler.gamelaby },
    { key: 'tvlaby', etiket: 'DİZİ · TVLABY', renk: '#fb7185', oge: secimler.tvlaby, img: posterler.tvlaby },
    { key: 'musiclaby', etiket: 'ALBÜM · MUSICLABY', renk: '#10d97c', oge: secimler.musiclaby, img: posterler.musiclaby },
  ];

  const kartHtml = kartlar
    .map(
      (k) => `
      <div class="card" style="border-color: ${k.renk}66;">
        <div class="card-img">
          ${k.img ? `<img src="${k.img}" alt="">` : ''}
          <div class="card-badge" style="background: ${k.renk};">${esc(k.etiket)}</div>
        </div>
        <div class="card-body">
          <div class="card-title">${esc(k.oge.ad)}</div>
          <div class="card-sub">${esc([k.oge.yaratici, k.oge.yil].filter(Boolean).join(' · '))}</div>
        </div>
      </div>`
    )
    .join('');

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${GENISLIK}px; height: ${YUKSEKLIK}px; overflow: hidden;
      font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 15% 10%, #1e1b4b 0%, #090d16 52%, #051812 100%);
      color: #f8fafc; position: relative;
    }
    .orb1 {
      position: absolute; top: -120px; left: -100px; width: 520px; height: 520px; border-radius: 50%;
      background: radial-gradient(circle, rgba(245,197,24,0.22), transparent 70%);
    }
    .orb2 {
      position: absolute; bottom: -140px; right: -100px; width: 560px; height: 560px; border-radius: 50%;
      background: radial-gradient(circle, rgba(16,217,124,0.22), transparent 70%);
    }
    .frame {
      position: relative; z-index: 2; width: 100%; height: 100%;
      padding: 54px 58px 48px; display: flex; flex-direction: column; justify-content: space-between;
    }
    .header { text-align: center; }
    .logo {
      display: inline-flex; align-items: center; gap: 14px;
      padding: 10px 28px; border-radius: 999px;
      background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16);
      margin-bottom: 18px;
    }
    .logo-txt { font-size: 28px; font-weight: 900; letter-spacing: 5px; }
    .logo-date { font-size: 20px; color: #94a3b8; font-weight: 700; }
    h1 {
      font-size: 52px; font-weight: 900; letter-spacing: -1px; line-height: 1.1;
      background: linear-gradient(90deg, #f5c518, #38bdf8, #fb7185, #10d97c);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .sub { font-size: 24px; color: #cbd5e1; margin-top: 10px; font-weight: 500; }
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
      gap: 24px;
      margin: 24px 0;
      flex: 1;
      min-height: 0;
    }
    .card {
      background: rgba(15, 23, 42, 0.84); border: 2px solid rgba(255,255,255,0.15);
      border-radius: 24px; overflow: hidden; display: flex; flex-direction: column;
      min-height: 0;
      box-shadow: 0 18px 42px rgba(0,0,0,0.45);
    }
    .card-img {
      position: relative; flex: 1; min-height: 0; background: #0b111c; overflow: hidden;
    }
    .card-img img {
      width: 100%; height: 100%; object-fit: cover; object-position: center top; display: block;
    }
    .card-badge {
      position: absolute; top: 14px; left: 14px;
      padding: 6px 14px; border-radius: 999px;
      color: #080c12; font-size: 16px; font-weight: 900; letter-spacing: 1px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.45);
    }
    .card-body {
      padding: 16px 20px 18px; background: rgba(9, 13, 22, 0.96);
    }
    .card-title {
      font-size: 25px; font-weight: 800; color: #ffffff;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .card-sub {
      font-size: 19px; color: #94a3b8; margin-top: 4px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .footer {
      display: flex; align-items: center; justify-content: space-between;
      border-top: 1px solid rgba(255,255,255,0.15); padding-top: 20px;
    }
    .pills { font-size: 20px; color: #cbd5e1; font-weight: 600; }
    .url { font-size: 24px; font-weight: 900; color: #ffffff; letter-spacing: 0.5px; }
  </style></head><body>
    <div class="orb1"></div>
    <div class="orb2"></div>
    <div class="frame">
      <div class="header">
        <div class="logo">
          <span class="logo-txt">LABY</span>
          <span class="logo-date">· ${esc(tarihEtiket)}</span>
        </div>
        <h1>Bugün LABY'de Ne Keşfetsem?</h1>
        <div class="sub">Film · Oyun · Dizi · Müzik — 4 Evren, Tek Arşiv</div>
      </div>
      <div class="grid">${kartHtml}</div>
      <div class="footer">
        <div class="pills">44.500+ İçerik · Kişisel Listeler · Laby Pro AI</div>
        <div class="url">laby-portal.onrender.com</div>
      </div>
    </div>
  </body></html>`;
}

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function cdpGet(port, yol) {
  return new Promise((coz, rej) => {
    http
      .get({ host: '127.0.0.1', port, path: yol }, (r) => {
        let d = '';
        r.on('data', (c) => (d += c));
        r.on('end', () => {
          try {
            coz(JSON.parse(d));
          } catch (_) {
            coz(d);
          }
        });
      })
      .on('error', rej);
  });
}

async function htmlToJpegToplu(gorevler) {
  // gorevler: [{ html, ciktiYol }]
  const chromePath = tarayiciBul();
  const port = 9410 + Math.floor(Math.random() * 400);
  const profilDir = fs.mkdtempSync(path.join(os.tmpdir(), 'laby-ig-chrome-'));

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profilDir}`,
      `--window-size=${GENISLIK},${YUKSEKLIK}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let ws = null;
  try {
    let hazir = false;
    for (let i = 0; i < 45; i++) {
      try {
        await cdpGet(port, '/json/version');
        hazir = true;
        break;
      } catch (_) {
        await bekle(200);
      }
    }
    if (!hazir) throw new Error('Chrome CDP baslatilamadi');

    const targets = await cdpGet(port, '/json/list');
    const pageTarget = targets.find((x) => x.type === 'page') || targets[0];
    if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
      throw new Error('CDP sayfa hedefi bulunamadi');
    }

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((coz, rej) => {
      ws.addEventListener('open', coz, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    let msgId = 0;
    const bekleyen = new Map();
    ws.addEventListener('message', (ev) => {
      try {
        const m = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
        if (m.id && bekleyen.has(m.id)) {
          const { coz, rej } = bekleyen.get(m.id);
          bekleyen.delete(m.id);
          if (m.error) rej(new Error(m.error.message || 'CDP error'));
          else coz(m.result);
        }
      } catch (_) {}
    });

    const cmd = (method, params) =>
      new Promise((coz, rej) => {
        const id = ++msgId;
        bekleyen.set(id, { coz, rej });
        ws.send(JSON.stringify({ id, method, params: params || {} }));
      });

    await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', {
      width: GENISLIK,
      height: YUKSEKLIK,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const g of gorevler) {
      const tmpHtml = path.join(profilDir, path.basename(g.ciktiYol) + '.html');
      fs.writeFileSync(tmpHtml, g.html, 'utf8');
      const fileUrl = 'file:///' + tmpHtml.replace(/\\/g, '/');
      await cmd('Page.navigate', { url: fileUrl });
      await bekle(650);
      const shot = await cmd('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 92,
      });
      if (!shot || !shot.data) throw new Error('Ekran goruntusu alinamadi: ' + g.ciktiYol);
      fs.writeFileSync(g.ciktiYol, Buffer.from(shot.data, 'base64'));
    }
  } finally {
    try {
      if (ws) ws.close();
    } catch (_) {}
    try {
      chrome.kill();
    } catch (_) {}
    await bekle(300);
    try {
      fs.rmSync(profilDir, { recursive: true, force: true });
    } catch (_) {}
  }
}

module.exports = {
  gorselDataUriAl,
  tekliHtmlKur,
  labyPortalHtmlKur,
  htmlToJpegToplu,
};

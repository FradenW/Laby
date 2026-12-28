'use strict';
// instagram/logo-uret.js
// LABY + CineLaby + GameLaby + TVLaby + MusicLaby icin 1080x1080 HD PNG
// Instagram profil fotograflari uretir (hem yazili hem saf ikon versiyon).

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BOYUT = 1080;
const OUT_DIR = path.join(__dirname, 'logolar');
fs.mkdirSync(OUT_DIR, { recursive: true });

function tarayiciBul() {
  const adaylar = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of adaylar) if (fs.existsSync(p)) return p;
  throw new Error('Chrome/Edge bulunamadi');
}

function svgOku(yol) {
  return fs.readFileSync(yol, 'utf8')
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<svg\b([^>]*)>/i, (_, attrs) => {
      const temiz = attrs.replace(/\s+(?:width|height)="[^"]*"/gi, '');
      return `<svg${temiz} width="100%" height="100%">`;
    });
}

// Ana LABY logosunu cok renkli gradyanli HD vektor haline getir
const LABY_HD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
  <defs>
    <linearGradient id="lb-grad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#f5c518"/>
      <stop offset="35%" stop-color="#38bdf8"/>
      <stop offset="70%" stop-color="#c084fc"/>
      <stop offset="100%" stop-color="#10d97c"/>
    </linearGradient>
    <filter id="lb-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="2.2" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g fill="none" stroke="url(#lb-grad)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#lb-glow)">
    <rect x="4" y="4" width="56" height="56" rx="10" opacity="0.55"/>
    <path d="M13 13v20h13V20h13v13h13V13"/>
    <path d="M13 51v-8h8v-8h8v8h8V27h8"/>
    <circle cx="32" cy="44" r="3.8" fill="url(#lb-grad)" stroke="none"/>
  </g>
</svg>`;

const LOGOLAR = [
  {
    key: 'laby',
    ad: 'LABY',
    alt: '4 EVREN · TEK ARŞİV',
    svg: LABY_HD_SVG,
    bg1: '#1a1038',
    bg2: '#070a14',
    glow1: 'rgba(168, 85, 247, 0.38)',
    glow2: 'rgba(56, 189, 248, 0.24)',
    ring: 'linear-gradient(135deg, #f5c518, #38bdf8, #c084fc, #10d97c)',
    yaziGrad: 'linear-gradient(90deg, #fde68a, #bae6fd, #e9d5ff, #a7f3d0)',
    svgBoyut: 450,
    ikonBoyut: 580,
  },
  {
    key: 'cinelaby',
    ad: 'CINELABY',
    alt: 'SİNEMA ARŞİVİ',
    svg: svgOku('C:\\Users\\PC\\Desktop\\CİNEMAZE\\logo.svg'),
    bg1: '#1f1608',
    bg2: '#080b12',
    glow1: 'rgba(255, 174, 54, 0.36)',
    glow2: 'rgba(43, 138, 255, 0.28)',
    ring: 'linear-gradient(135deg, #2b8aff, #ffaa30, #1cd4d4)',
    yaziGrad: 'linear-gradient(90deg, #93c5fd, #fde68a, #99f6e4)',
    svgBoyut: 510,
    ikonBoyut: 650,
  },
  {
    key: 'gamelaby',
    ad: 'GAMELABY',
    alt: 'OYUN ARŞİVİ',
    svg: svgOku(path.join(__dirname, '..', 'gamelaby', 'logo.svg')),
    bg1: '#081d2c',
    bg2: '#060a14',
    glow1: 'rgba(34, 212, 240, 0.34)',
    glow2: 'rgba(46, 224, 134, 0.28)',
    ring: 'linear-gradient(135deg, #2ee086, #ffae36, #22d4f0)',
    yaziGrad: 'linear-gradient(90deg, #86efac, #fde68a, #7dd3fc)',
    svgBoyut: 510,
    ikonBoyut: 650,
  },
  {
    key: 'tvlaby',
    ad: 'TVLABY',
    alt: 'DİZİ ARŞİVİ',
    svg: svgOku(path.join(__dirname, '..', 'tvlaby', 'logo.svg')),
    bg1: '#280a16',
    bg2: '#0c0609',
    glow1: 'rgba(255, 71, 105, 0.38)',
    glow2: 'rgba(255, 138, 71, 0.26)',
    ring: 'linear-gradient(135deg, #ff4769, #ff8a47, #f43f8e)',
    yaziGrad: 'linear-gradient(90deg, #fda4af, #fed7aa, #f9a8d4)',
    svgBoyut: 510,
    ikonBoyut: 640,
  },
  {
    key: 'musiclaby',
    ad: 'MUSICLABY',
    alt: 'MÜZİK ARŞİVİ',
    svg: svgOku(path.join(__dirname, '..', 'musiclaby', 'logo.svg')),
    bg1: '#072619',
    bg2: '#040c08',
    glow1: 'rgba(16, 217, 124, 0.36)',
    glow2: 'rgba(24, 212, 200, 0.26)',
    ring: 'linear-gradient(135deg, #10d97c, #18d4c8, #ffb838)',
    yaziGrad: 'linear-gradient(90deg, #6ee7b7, #99f6e4, #fde68a)',
    svgBoyut: 510,
    ikonBoyut: 650,
  },
];

function logoHtmlKur(cfg, yazili) {
  const sBoy = yazili ? cfg.svgBoyut : cfg.ikonBoyut;
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${BOYUT}px; height: ${BOYUT}px; overflow: hidden;
      font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 50% 42%, ${cfg.bg1} 0%, ${cfg.bg2} 74%);
      position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .glow1 {
      position: absolute; top: 140px; left: 160px; width: 520px; height: 520px; border-radius: 50%;
      background: radial-gradient(circle, ${cfg.glow1} 0%, transparent 70%);
      filter: blur(24px);
    }
    .glow2 {
      position: absolute; bottom: 130px; right: 150px; width: 520px; height: 520px; border-radius: 50%;
      background: radial-gradient(circle, ${cfg.glow2} 0%, transparent 70%);
      filter: blur(24px);
    }
    /* Instagram dairesel profil cercevesine uyumlu ince parlak halka */
    .ring-outer {
      position: absolute; inset: 42px; border-radius: 50%;
      padding: 4px;
      background: ${cfg.ring};
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      opacity: 0.42;
    }
    .content {
      position: relative; z-index: 2;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      margin-top: ${yazili ? '-16px' : '0px'};
    }
    .emblem {
      width: ${sBoy}px; height: ${sBoy}px;
      display: flex; align-items: center; justify-content: center;
      filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.65));
    }
    .emblem svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    .wordmark {
      margin-top: ${cfg.key === 'laby' ? '26px' : '-6px'};
      font-size: ${cfg.ad.length >= 9 ? '82px' : (cfg.ad.length >= 8 ? '88px' : '96px')};
      font-weight: 900;
      letter-spacing: ${cfg.key === 'laby' ? '16px' : '7px'};
      padding-left: ${cfg.key === 'laby' ? '16px' : '7px'};
      background: ${cfg.yaziGrad};
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 8px 22px rgba(0, 0, 0, 0.7));
      line-height: 1;
    }
    .sub {
      margin-top: 16px;
      font-size: 23px;
      font-weight: 700;
      letter-spacing: 6px;
      padding-left: 6px;
      color: rgba(226, 232, 240, 0.78);
    }
  </style></head><body>
    <div class="glow1"></div>
    <div class="glow2"></div>
    <div class="ring-outer"></div>
    <div class="content">
      <div class="emblem">${cfg.svg}</div>
      ${yazili ? `<div class="wordmark">${cfg.ad}</div><div class="sub">${cfg.alt}</div>` : ''}
    </div>
  </body></html>`;
}

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
function cdpGet(port, yol) {
  return new Promise((coz, rej) => {
    http.get({ host: '127.0.0.1', port, path: yol }, (r) => {
      let d = ''; r.on('data', (c) => (d += c));
      r.on('end', () => { try { coz(JSON.parse(d)); } catch (_) { coz(d); } });
    }).on('error', rej);
  });
}

(async () => {
  const chromePath = tarayiciBul();
  const port = 9460 + Math.floor(Math.random() * 200);
  const profilDir = fs.mkdtempSync(path.join(os.tmpdir(), 'laby-logo-'));
  const chrome = spawn(chromePath, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profilDir}`,
    `--window-size=${BOYUT},${BOYUT}`, 'about:blank',
  ], { stdio: 'ignore' });

  let ws = null;
  try {
    for (let i = 0; i < 40; i++) {
      try { await cdpGet(port, '/json/version'); break; } catch (_) { await bekle(200); }
    }
    const target = (await cdpGet(port, '/json/list')).find((x) => x.type === 'page');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));

    let n = 0;
    const bekleyen = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
      if (m.id && bekleyen.has(m.id)) { bekleyen.get(m.id)(m.result); bekleyen.delete(m.id); }
    });
    const cmd = (method, params) => new Promise((coz) => {
      const id = ++n; bekleyen.set(id, coz);
      ws.send(JSON.stringify({ id, method, params: params || {} }));
    });

    await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: BOYUT, height: BOYUT, deviceScaleFactor: 1, mobile: false });

    for (const cfg of LOGOLAR) {
      for (const yazili of [true, false]) {
        const dosyaAdi = yazili ? `${cfg.key}-profil.png` : `${cfg.key}-ikon.png`;
        const tmpHtml = path.join(profilDir, dosyaAdi + '.html');
        fs.writeFileSync(tmpHtml, logoHtmlKur(cfg, yazili), 'utf8');
        await cmd('Page.navigate', { url: 'file:///' + tmpHtml.replace(/\\/g, '/') });
        await bekle(450);
        const shot = await cmd('Page.captureScreenshot', { format: 'png' });
        const outPath = path.join(OUT_DIR, dosyaAdi);
        fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
        console.log('Uretildi:', outPath, Math.round(fs.statSync(outPath).size / 1024) + ' KB');
      }
    }
  } finally {
    try { if (ws) ws.close(); } catch (_) {}
    try { chrome.kill(); } catch (_) {}
    await bekle(300);
    try { fs.rmSync(profilDir, { recursive: true, force: true }); } catch (_) {}
  }
})();

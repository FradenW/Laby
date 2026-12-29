'use strict';
// laby-sunucu.js — LABY Birlesik Tek Node.js Sunucusu
// Tek bir ucretsiz Render Web Service uzerinde (720 saat/ay < 750 saat/ay kotasi):
//   /            -> LABY Ana Portal (index.html)
//   /cinelaby/   -> CineLaby
//   /tvlaby/     -> TVLaby
//   /gamelaby/   -> GameLaby
//   /musiclaby/  -> MusicLaby
//   /worldlaby/  -> WorldLaby
//
// MIMARI:
//   - Her alt site ilk istek geldiginde (lazy) bellege alinir -> acilis < 1 sn,
//     Render saglik kontrolu (/api/saglik) aninda 200 doner.
//   - Alt sitelerin on yuzunden gelen kok /api/*, /resimler/*, /afis/*, /kare/*,
//     /oyuncular/* istekleri Referer basligi veya laby_aktif_site cereziyle
//     otomatik olarak ilgili alt sunucuya yonlendirilir (tek satir on yuz kirilmaz!).

const fs = require('fs');
const path = require('path');
const express = require('express');

process.env.LABY_BIRLESIK = '1';
require('dotenv').config({ path: path.join(__dirname, '.env') });

const KOK = __dirname;
const PORT = process.env.PORT || 3000;
const SITELER = ['cinelaby', 'tvlaby', 'gamelaby', 'musiclaby', 'worldlaby'];

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// ── Lazy Alt-Uygulama Yukleyici ──────────────────────────────────────────
const yukluApp = new Map();
const yuklemeSozu = new Map();

function altUygulamaYukle(ad) {
  if (yukluApp.has(ad)) return Promise.resolve(yukluApp.get(ad));
  if (yuklemeSozu.has(ad)) return yuklemeSozu.get(ad);

  const soz = Promise.resolve().then(async function () {
    const bas = Date.now();
    const yol = path.join(KOK, ad, 'sunucu', 'sunucu.js');
    const mod = require(yol);
    const subApp = mod.app || mod;
    if (typeof mod.hazirla === 'function') {
      await mod.hazirla();
    }
    yukluApp.set(ad, subApp);
    const rss = Math.round(process.memoryUsage().rss / 1024 / 1024);
    console.log(`[laby-hub] ${ad} yuklendi (${Date.now() - bas}ms, RSS: ${rss} MB)`);
    return subApp;
  }).catch(function (err) {
    yuklemeSozu.delete(ad);
    console.error(`[laby-hub] ${ad} yuklenemedi:`, err && err.message);
    throw err;
  });

  yuklemeSozu.set(ad, soz);
  return soz;
}

// ── Yardimcilar: Cerez ve Referer'dan Aktif Site Tespiti ─────────────────
function cerezOku(req, ad) {
  const raw = req.headers && req.headers.cookie;
  if (!raw) return '';
  const m = raw.match(new RegExp('(?:^|;\\s*)' + ad + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}

function sitedenRefererBul(req) {
  const ref = String((req.headers && req.headers.referer) || '');
  const m = ref.match(/\/(cinelaby|tvlaby|gamelaby|musiclaby|worldlaby)(?:\/|\?|$)/i);
  if (m) return m[1].toLowerCase();
  const c = cerezOku(req, 'laby_aktif_site').toLowerCase();
  if (SITELER.includes(c)) return c;
  return '';
}

// ── Birlesik Saglik Ucu (Aninda 200 — Render Health Check) ───────────────
app.get('/api/saglik', function (req, res) {
  res.json({
    durum: 'hazir',
    mod: 'laby-birlesik',
    siteler: SITELER,
    yuklu: Array.from(yukluApp.keys()),
    ramMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
  });
});

// ── Ortak LABY Portal Kimlik / SSO / Pro / Toplam XP Uclari (/api/laby/*) ──
app.use('/api/laby', function (req, res, next) {
  // Referer'dan gelen site varsa onu, yoksa tvlaby ortak motorunu kullan
  const hedef = sitedenRefererBul(req) || 'tvlaby';
  const orjUrl = req.url;
  req.url = '/api/laby' + orjUrl;
  altUygulamaYukle(hedef).then(function (subApp) {
    subApp(req, res, next);
  }).catch(next);
});

// ── 5 Alt Siteyi /<site>/ Altina Bagla ───────────────────────────────────
for (const site of SITELER) {
  app.use('/' + site, function (req, res, next) {
    // YALNIZCA sondaki '/' eksikse (/worldlaby -> /worldlaby/) yonlendir!
    const temizUrl = req.originalUrl.split('?')[0];
    if (temizUrl === '/' + site) {
      const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      return res.redirect(301, '/' + site + '/' + qs);
    }
    // Kullanicinin son girdigi siteyi cereze yaz (kok /api/* cagrilari icin yedek yonlendirme)
    if (req.method === 'GET' && (req.path === '/' || /\.html$/i.test(req.path))) {
      res.setHeader('Set-Cookie', `laby_aktif_site=${site}; Path=/; SameSite=Lax; Max-Age=86400`);
    }
    altUygulamaYukle(site).then(function (subApp) {
      subApp(req, res, next);
    }).catch(next);
  });
}

// ── Seffaf Kok Yolu Yonlendirici (/api/*, /resimler/*, /afis/*, /kare/*, /oyuncular/*) ──
// Alt sitelerin mevcut on yuz kodlari `fetch('/api/...')` veya `/resimler/...` cagirdiginda
// Referer / cerez uzerinden otomatik olarak dogru alt siteye yonlendirir.
const KOK_DEVIR_ONEKLER = [
  '/api',
  '/resimler',
  '/afis',
  '/kare',
  '/oyuncular',
  '/sanatci-foto',
  '/yazilar',
  '/.well-known',
];

for (const onek of KOK_DEVIR_ONEKLER) {
  app.use(onek, function (req, res, next) {
    const hedef = sitedenRefererBul(req);
    if (!hedef) return next();
    const tamYol = onek + req.url;
    req.url = tamYol;
    altUygulamaYukle(hedef).then(function (subApp) {
      subApp(req, res, next);
    }).catch(next);
  });
}

// ── LABY Ana Portal Statik Dosyalari (/) ─────────────────────────────────
const PORTAL_DOSYALAR = new Set([
  '/',
  '/index.html',
  '/gizlilik.html',
  '/kosullar.html',
  '/logo.svg',
  '/apple-touch-icon.png',
]);

app.get(Array.from(PORTAL_DOSYALAR), function (req, res) {
  const dosya = req.path === '/' ? 'index.html' : req.path.slice(1);
  res.setHeader('Cache-Control', /\.html$/i.test(dosya) ? 'no-cache' : 'public, max-age=86400');
  if (dosya === 'index.html') {
    const html = fs.readFileSync(path.join(KOK, 'index.html'), 'utf8')
      .replace('</head>', '<script>window.__LABY_BIRLESIK=1;</script></head>');
    return res.type('html').send(html);
  }
  res.sendFile(path.join(KOK, dosya));
});

// Bilinmeyen yollar -> 404
app.use(function (req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ hata: 'bulunamadi' });
  }
  res.status(404).type('text/plain').send('Sayfa bulunamadi');
});

// Genel hata yakalayici
app.use(function (err, req, res, next) {
  console.error('[laby-hub hata]', req.method, req.originalUrl, err && err.message);
  if (res.headersSent) return;
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ hata: 'sunucu_hatasi' });
  }
  res.status(500).type('text/plain').send('Sunucu hatasi');
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', function () {
    console.log(`LABY Birlesik Sunucu hazir: http://localhost:${PORT}`);
    console.log('  Portal    : /');
    console.log('  CineLaby  : /cinelaby/');
    console.log('  TVLaby    : /tvlaby/');
    console.log('  GameLaby  : /gamelaby/');
    console.log('  MusicLaby : /musiclaby/');
    console.log('  WorldLaby : /worldlaby/');
  });
}

module.exports = { app, altUygulamaYukle };

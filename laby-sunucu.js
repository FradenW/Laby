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
// IZOLASYON MIMARISI:
//   - Her alt sitenin HTML sayfalarina <head> icine senkron izolasyon kancasi eklenir:
//       1) fetch(), XHR, <img src="/..."> ve MutationObserver ile tum site-ici
//          /api/*, /resimler/*, /afis/*, /kare/*, /oyuncular/*, /sanatci-foto/*,
//          /yazilar/* istekleri OTOMATIK olarak /<site>/... altina yazilir.
//          Boylece CineLaby ve GameLaby verileri ASLA birbirine karismaz!
//       2) localStorage anahtarlari (ortak LABY SSO/Pro anahtarlari haric)
//          otomatik olarak __laby_<site>__ onekiyle site bazinda izole edilir.
//   - Yedek olarak kok /api/*, /resimler/* vb. istekler Referer/cerez ile de yonlenir.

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

// ── Alt-Site Izolasyon Kancasi (HTML <head> basina enjekte edilir) ───────
function izolasyonScriptiUret(site) {
  return `<script data-laby-izole="${site}">(function(){` +
    `var S=${JSON.stringify(site)},P='/'+S;` +
    `function ck(){try{document.cookie='laby_aktif_site='+S+'; Path=/; SameSite=Lax; Max-Age=86400';}catch(_){}}` +
    `ck();window.addEventListener('pageshow',ck);window.addEventListener('focus',ck);` +
    `document.addEventListener('visibilitychange',function(){if(!document.hidden)ck();});` +
    // Site-ici kok yollari /<site>/... altina cevir (ortak /api/saglik ve /api/laby/hesap|giris|kayit|cinsiyet kokte kalir)
    `var KOK_RE=/^\\/(?:api\\/|resimler\\/|afis\\/|kare\\/|oyuncular\\/|sanatci-foto\\/|yazilar\\/|\\.well-known\\/)/;` +
    `var ORTAK_API_RE=/^\\/api\\/(?:saglik(?:\\?|$)|laby\\/(?:hesap|giris|kayit|cinsiyet)(?:\\?|$))/;` +
    `function rw(u){` +
      `if(typeof u!=='string')return u;` +
      `if(u.indexOf(P+'/')===0)return u;` +
      `if(u.charAt(0)==='/'&&u.charAt(1)!=='/'){` +
        `if(ORTAK_API_RE.test(u))return u;` +
        `if(KOK_RE.test(u))return P+u;` +
        `return u;` +
      `}` +
      `try{` +
        `if(u.indexOf(location.origin+'/')===0){` +
          `var rel=u.slice(location.origin.length);` +
          `if(rel.indexOf(P+'/')===0||ORTAK_API_RE.test(rel))return u;` +
          `if(KOK_RE.test(rel))return location.origin+P+rel;` +
        `}` +
      `}catch(_){}` +
      `return u;` +
    `}` +
    // fetch() kancasi
    `if(window.fetch){var _f=window.fetch;window.fetch=function(i,o){` +
      `try{` +
        `if(typeof i==='string'){i=rw(i);}` +
        `else if(i&&typeof i.url==='string'){var nu=rw(i.url);if(nu!==i.url)i=new Request(nu,i);}` +
      `}catch(_){}` +
      `return _f.call(this,i,o);` +
    `};}` +
    // XMLHttpRequest kancasi
    `if(window.XMLHttpRequest){var _xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){` +
      `if(typeof u==='string')arguments[1]=rw(u);` +
      `return _xo.apply(this,arguments);` +
    `};}` +
    // <img src="/..."> ve setAttribute('src', ...) kancasi
    `try{` +
      `var _sa=Element.prototype.setAttribute;` +
      `Element.prototype.setAttribute=function(n,v){` +
        `if((n==='src'||n==='data-src')&&typeof v==='string')v=rw(v);` +
        `return _sa.call(this,n,v);` +
      `};` +
      `var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');` +
      `if(d&&d.set){Object.defineProperty(HTMLImageElement.prototype,'src',{` +
        `get:d.get,set:function(v){d.set.call(this,typeof v==='string'?rw(v):v);},configurable:true` +
      `});}` +
    `}catch(_){}` +
    // innerHTML ile eklenen <img src="/..."> elemanlarini hafif sekilde duzelt (sifir kaydirma takilmasi)
    `function imgFix(el){` +
      `if(!el||el.nodeType!==1)return;` +
      `var tn=el.tagName;` +
      `if(tn==='IMG'||tn==='SOURCE'){` +
        `var a=el.getAttribute('src');if(a&&a.charAt(0)==='/'){var na=rw(a);if(na!==a)el.setAttribute('src',na);}` +
        `return;` +
      `}` +
      `if(el.firstElementChild&&el.getElementsByTagName){` +
        `var imgs=el.getElementsByTagName('img');` +
        `for(var k=0;k<imgs.length;k++){var x=imgs[k].getAttribute('src');if(x&&x.charAt(0)==='/'){var nx=rw(x);if(nx!==x)imgs[k].setAttribute('src',nx);}}` +
      `}` +
    `}` +
    `try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var ns=ms[i].addedNodes;for(var j=0;j<ns.length;j++){if(ns[j].nodeType===1)imgFix(ns[j]);}}}).observe(document.documentElement,{childList:true,subtree:true});}catch(_){}` +
    // localStorage site-bazli izolasyon (ortak LABY SSO / Pro / cinsiyet haric)
    `try{` +
      `var ORTAK={laby_ortak_jeton:1,laby_ortak_taban:1,laby_ortak_hesap_onbellek:1,laby_cinsiyet:1,cinelaby_pro:1,cinelaby_yonetici:1,cinelaby_onizleme:1,cinelaby_pro_kapali:1};` +
      `var KP='__laby_'+S+'__';` +
      `var sp=Storage.prototype,og=sp.getItem,os=sp.setItem,or=sp.removeItem;` +
      `function mk(k){k=String(k);if(ORTAK[k]||k.indexOf('__laby_')===0)return k;return KP+k;}` +
      `sp.getItem=function(k){return this===localStorage?og.call(this,mk(k)):og.call(this,k);};` +
      `sp.setItem=function(k,v){return this===localStorage?os.call(this,mk(k),v):os.call(this,k,v);};` +
      `sp.removeItem=function(k){return this===localStorage?or.call(this,mk(k)):or.call(this,k);};` +
    `}catch(_){}` +
  `})();</script>`;
}

const IZOLASYON_SCRIPTLER = {};
const AKICI_CSS = '<style>.movie-card,.director-card,.wl-kart,.album-kart{content-visibility:auto;contain-intrinsic-size:180px 280px;}</style>';
for (const s of SITELER) IZOLASYON_SCRIPTLER[s] = izolasyonScriptiUret(s) + AKICI_CSS;

const HTML_ONBELLEK = new Map();

function htmlEnjekteEt(html, site) {
  const kod = IZOLASYON_SCRIPTLER[site];
  if (!kod) return html;
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, function (m) { return m + kod; });
  }
  return kod + html;
}

function htmlOnbellektenOku(tam, site) {
  const st = fs.statSync(tam);
  if (!st.isFile()) return null;
  const key = site + ':' + tam;
  const eski = HTML_ONBELLEK.get(key);
  if (eski && eski.mtime === st.mtimeMs) return eski.html;
  const html = htmlEnjekteEt(fs.readFileSync(tam, 'utf8'), site);
  HTML_ONBELLEK.set(key, { mtime: st.mtimeMs, html });
  return html;
}

// ── Yardimcilar: Cerez ve Referer'dan Aktif Site Tespiti (yedek) ─────────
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

// ── Ortak LABY Portal Kimlik / Pro / Toplam XP Uclari (/api/laby/*) ──────
// Daima ortak DATABASE_URL'deki `laby_ortak` semasina bagli tvlaby motorunu kullanir.
// Alt sitelerin SSO uclari (/<site>/api/laby/sso-*) kendi alt uygulamalarindan gecer.
app.use('/api/laby', function (req, res, next) {
  const orjUrl = req.url;
  req.url = '/api/laby' + orjUrl;
  altUygulamaYukle('gamelaby').then(function (subApp) {
    subApp(req, res, next);
  }).catch(next);
});

// ── 5 Alt Siteyi /<site>/ Altina Bagla ───────────────────────────────────
for (const site of SITELER) {
  const siteKok = path.join(KOK, site);

  app.use('/' + site, function (req, res, next) {
    // YALNIZCA sondaki '/' eksikse (/worldlaby -> /worldlaby/) yonlendir!
    const temizUrl = req.originalUrl.split('?')[0];
    if (temizUrl === '/' + site) {
      const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      return res.redirect(301, '/' + site + '/' + qs);
    }

    // HTML sayfalarina <head> basina senkron site-izolasyon kancasini ekle
    if (req.method === 'GET' && (req.path === '/' || /\.html$/i.test(req.path))) {
      res.setHeader('Set-Cookie', `laby_aktif_site=${site}; Path=/; SameSite=Lax; Max-Age=86400`);
      const goreli = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
      const tam = path.resolve(siteKok, goreli);
      if (tam.startsWith(siteKok + path.sep) && fs.existsSync(tam)) {
        const html = htmlOnbellektenOku(tam, site);
        if (html !== null) {
          altUygulamaYukle(site).catch(function () {});
          res.setHeader('Cache-Control', 'no-cache');
          return res.type('html').send(html);
        }
      }
    }

    altUygulamaYukle(site).then(function (subApp) {
      subApp(req, res, next);
    }).catch(next);
  });
}

// ── Seffaf Kok Yolu Yonlendirici (yedek: eski onbellekli istemciler icin) ─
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

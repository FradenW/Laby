// sunucu/kare.js — Film karelerini R2'den AKTARAN vekil (proxy) uc.
//
// NEDEN VAR (11 Ekim 2026):
//   Kareler git deposundan cikip Cloudflare R2'ye tasindi (depo 3.6 GB ->
//   ~1 MB, deploy anliklasiyor). Ancak r2.dev genel URL'i TURKIYE'de
//   ERISILEMIYOR (ERR_CONNECTION_RESET — ag seviyesinde blok). Dogrudan
//   r2.dev kullanilsaydi ziyaretcilerin bir kismi kareleri HIC goremezdi.
//
//   Render sunucusu R2'ye ERISEBILIYOR (istemci imzasi ile). Bu yuzden
//   kareler sunucu uzerinden aktarilir:
//       tarayici -> gamelaby.onrender.com/kare/<film>/k1.jpg -> (imzali istek)
//                                                              -> R2 -> geri
//
//   Boylece ziyaretci acisindan kareler SITEMIZDEN gelir; r2.dev blogu
//   devre disi kalir. Kareler yine R2'de durur (depo kucuk kalir).
//
// MALIYET: Render ucretsiz planinda 100 GB/ay cikis var. Kareler ~660 KB/
//   film sayfasi -> ayda ~150.000 sayfa goruntulemesine kadar yeter.
//
// ONBELLEK: Kareler DEGISMEZ (bir kez uretilir). 1 gun istemci onbellegi
//   verilir + ETag ile tazeleme; tekrar ziyaretlerde R2'ye hic gidilmez.

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const KOK = path.join(__dirname, '..');

// .env oku (sunucu.js dotenv'i zaten yuklemis olabilir; yine de guvenli)
function envAl(ad) {
  if (process.env[ad]) return process.env[ad];
  try {
    const s = fs.readFileSync(path.join(KOK, '.env'), 'utf8');
    const m = s.match(new RegExp('^\\s*' + ad + '\\s*=\\s*(.*?)\\s*$', 'm'));
    return m ? m[1].replace(/^["']|["']$/g, '') : null;
  } catch (e) { return null; }
}

const HESAP = envAl('R2_ACCOUNT_ID');
const ERISIM = envAl('R2_ACCESS_KEY');
const GIZLI = envAl('R2_SECRET_KEY');
const KOVA = envAl('R2_BUCKET_GAMELABY') || 'cinelaby-kare';

// R2 yapilandirilmamissa vekil devre disi kalir (eski yerel kareler servis edilir).
const HAZIR = !!(HESAP && ERISIM && GIZLI);

// ── AWS SigV4 imzasi (S3 uyumlu) ─────────────────────────────────────────
function hmac(anahtar, veri) { return crypto.createHmac('sha256', anahtar).update(veri).digest(); }
function sha256Hex(veri) { return crypto.createHash('sha256').update(veri).digest('hex'); }

function r2Cek(anahtar) {
    return new Promise((cozum) => {
        const host = HESAP + '.r2.cloudflarestorage.com';
        const yol = '/' + KOVA + '/' + anahtar.split('/').map(encodeURIComponent).join('/');
        const govdeHash = sha256Hex('');
        const amzTarih = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
        const gun = amzTarih.slice(0, 8);
        const sh = 'host;x-amz-content-sha256;x-amz-date';
        const ch = 'host:' + host + '\n' +
                   'x-amz-content-sha256:' + govdeHash + '\n' +
                   'x-amz-date:' + amzTarih + '\n';
        // ⚠️ BOS SATIR SART (bkz. _r2_yukle.js) — eksikse imza tutmaz (403).
        const ki = 'GET\n' + yol + '\n' + '\n' + ch + '\n' + sh + '\n' + govdeHash;
        const kapsam = gun + '/auto/s3/aws4_request';
        const imz = ['AWS4-HMAC-SHA256', amzTarih, kapsam, sha256Hex(ki)].join('\n');
        const imza = crypto.createHmac('sha256',
            hmac(hmac(hmac(hmac('AWS4' + GIZLI, gun), 'auto'), 's3'), 'aws4_request'))
            .update(imz).digest('hex');
        const yetki = 'AWS4-HMAC-SHA256 Credential=' + ERISIM + '/' + kapsam +
            ', SignedHeaders=' + sh + ', Signature=' + imza;

        const istek = https.request({
            host: host, method: 'GET', path: yol, timeout: 15000,
            headers: { 'x-amz-content-sha256': govdeHash, 'x-amz-date': amzTarih, Authorization: yetki },
        }, (r) => {
            if (r.statusCode !== 200) { r.resume(); return cozum({ durum: r.statusCode }); }
            const parcalar = [];
            r.on('data', (d) => parcalar.push(d));
            r.on('end', () => cozum({
                durum: 200,
                govde: Buffer.concat(parcalar),
                tip: r.headers['content-type'] || 'application/octet-stream',
            }));
        });
        istek.on('error', (e) => cozum({ durum: 0, hata: e.message }));
        istek.on('timeout', () => { istek.destroy(); cozum({ durum: 0, hata: 'zaman asimi' }); });
        istek.end();
    });
}

// ── Uc: GET /kare/<film-id>/<dosya> ──────────────────────────────────────
// Yol guvenligi: yalnizca <film-id>/<dosya> bicimi kabul edilir; `..` yok.
const GECERLI = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/i;

function kareUcu(req, res) {
    if (!HAZIR) return res.status(503).type('text/plain').send('kare deposu yapilandirilmadi');

    // '/kare/' sonrasini al
    let alt;
    try { alt = decodeURIComponent(req.path.replace(/^\/kare\//, '')); }
    catch (e) { return res.status(400).type('text/plain').send('gecersiz yol'); }

    if (!GECERLI.test(alt) || alt.indexOf('..') >= 0) {
        return res.status(400).type('text/plain').send('gecersiz yol');
    }

    // ETag: anahtar + sabit surum. Kareler degismez -> istemci 1 gun onbellekler.
    const etag = '"r2-' + alt + '"';
    if (req.headers['if-none-match'] === etag) return res.status(304).end();

    r2Cek(alt).then((s) => {
        if (s.durum !== 200) {
            // 404 -> kare yok (bolum JS'te gizlenir). Digerleri -> 502.
            return res.status(s.durum === 404 ? 404 : 502)
                .type('text/plain').send(s.durum === 404 ? 'kare yok' : 'depo hatasi');
        }
        res.setHeader('Content-Type', s.tip);
        res.setHeader('Cache-Control', 'public, max-age=86400');   // 1 gun
        res.setHeader('ETag', etag);
        res.send(s.govde);   // express.static ile ayni: Buffer dogrudan gonderilir
    }).catch(() => res.status(500).type('text/plain').send('beklenmeyen hata'));
}

module.exports = { kareUcu: kareUcu, HAZIR: HAZIR };

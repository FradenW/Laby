// sunucu/afis.js — Film AFİŞLERİNİ R2'den aktaran vekil uç (18 Ekim 2026).
//
// NEDEN: Afişler git deposundaydı ve 919 MB tutuyordu. Afta dili düzeltmesi
// (4471 afiş yenilendi) tek push'ta 524 MB ekledi; depo 2.2 GB oldu ve
// `git push` art arda SSH zaman aşımına uğradı. Karelerde aynı sorun
// yaşanmış ve R2'ye taşınmıştı (bkz. sunucu/kare.js).
//
// ÇÖZÜM: `resimler/*.jpg` ve `resimler/w200/*.jpg` dosyaları R2'ye yüklenir,
// git'ten çıkarılır. Sayfalar `/afis/<dosya>.jpg` (ve `/afis/w200/<dosya>.jpg`)
// ister; bu uç imzalı istekle R2'den çekip döndürür.
//
// ⚠️ R2 yapılandırılmamışsa (R2_* .env'de yok) 503 döner; sayfalar yerel
// dosyaya düşer (geliştirme/yerel sunucu için). Depoda afiş yoksa üretimde
// 404 görünür — yükleme yapılmadan deploy edilmemeli.
'use strict';
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function envAl(ad) {
    // ⚠️ ÖNCE process.env (20 Ekim 2026 — ÜRETİM HATASI):
    // Render'da sırlar PANELDEN gelir, `.env` dosyası repoda YOKTUR
    // (.gitignore: *.env). Yalnız dosyayı okuyan bu sürüm üretimde HAZIR
    // false kalıyordu ve `/afis/` her istekte 503 dönüyordu; afişler
    // git'ten çıktığı için site afişsiz kalmıştı. kare.js baştan beri
    // process.env'e önce bakıyor — aynı sıra buraya da getirildi.
    if (process.env[ad]) return process.env[ad];
    try {
        const s = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
        const m = s.match(new RegExp('^\\s*' + ad + '\\s*=\\s*(.*?)\\s*$', 'm'));
        return m ? m[1].replace(/^["']|["']$/g, '') : null;
    } catch (e) { return null; }
}

const HESAP = envAl('R2_ACCOUNT_ID');
const ERISIM = envAl('R2_ACCESS_KEY');
const GIZLI = envAl('R2_SECRET_KEY');
const KOVA = envAl('R2_BUCKET_CINELABY') || 'cinelaby-kare';
const HAZIR = !!(HESAP && ERISIM && GIZLI);

function hmac(anahtar, veri) { return crypto.createHmac('sha256', anahtar).update(veri).digest(); }
function sha256Hex(veri) { return crypto.createHash('sha256').update(veri).digest('hex'); }

// R2 anahtarı: "afis/<dosya>" veya "afis/w200/<dosya>"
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
                tip: r.headers['content-type'] || 'image/jpeg',
            }));
        });
        istek.on('error', (e) => cozum({ durum: 0, hata: e.message }));
        istek.on('timeout', () => { istek.destroy(); cozum({ durum: 0, hata: 'zaman asimi' }); });
        istek.end();
    });
}

// Yol güvenliği: yalnızca [w200/]<slug>.jpg
const GECERLI = /^(w200\/)?[a-z0-9][a-z0-9._-]*\.jpe?g$/i;
// Hem /afis/ hem /resimler/ önekini kabul et: sayfalar tarihsel olarak
// `resimler/<id>.jpg` ister; afişler git'ten çıkınca sunucu bu yolu
// R2'ye devrediyor (bkz. sunucu.js "afiş yedeği").
const ON_EK = /^\/(?:afis|resimler)\//;

function afisUcu(req, res) {
    if (!HAZIR) return res.status(503).type('text/plain').send('afis deposu yapilandirilmadi');

    let alt;
    try { alt = decodeURIComponent(req.path).replace(ON_EK, ''); }
    catch (e) { return res.status(400).type('text/plain').send('gecersiz yol'); }

    if (!GECERLI.test(alt) || alt.indexOf('..') >= 0) {
        return res.status(400).type('text/plain').send('gecersiz yol');
    }

    // Afişler değişebilir (dil düzeltmesi) → kısa önbellek + ETag.
    // Önek ETag'e girmez: aynı dosya /afis/X.jpg ve /resimler/X.jpg
    // üzerinden istenirse aynı doğrulayıcıyı kullanmalı.
    const etag = '"r2-afis-' + alt + '"';
    if (req.headers['if-none-match'] === etag) return res.status(304).end();

    r2Cek('afis/' + alt).then((s) => {
        if (s.durum !== 200) {
            return res.status(s.durum === 404 ? 404 : 502)
                .type('text/plain').send(s.durum === 404 ? 'afis yok' : 'depo hatasi');
        }
        res.setHeader('Content-Type', s.tip);
        res.setHeader('Cache-Control', 'public, max-age=3600');   // 1 saat
        res.setHeader('ETag', etag);
        res.send(s.govde);
    }).catch(() => res.status(500).type('text/plain').send('beklenmeyen hata'));
}

module.exports = { afisUcu: afisUcu, HAZIR: HAZIR };

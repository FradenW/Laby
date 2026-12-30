// sw.js — CineLaby Servis Iscisi (Siyah Ekran Korumali + Cold-Start Uyanma Ekrani + SWR)
const SURUM = 'cinelaby-v104';
const KABUK = SURUM + '-kabuk';
const GORSEL = SURUM + '-gorsel';
var TABAN = new URL('./', self.location.href).pathname.replace(/\/$/, '');
function yol(u) { return TABAN + u; }

// Yalnizca hafif cekirdek dosyalar kurulumda onbellege alinir (uyanan sunucuyu 45 paralel istekle bogmaz)
const CEKIRDEK_DOSYALAR = [
  "/",
  "/index.html",
  "/index.css",
  "/mobil.css",
  "/kullanici.css",
  "/kullanici.js",
  "/kartlar.js",
  "/pro-onizleme.js",
  "/pro-tema.js",
  "/pro-uygula.js",
  "/offline.html",
  "/logo.svg",
  "/rozet.js",
  "/avatar.js",
  "/sinema-efekt.css",
  "/pro-uygula.css",
  "/ikonlar.css",
  "/ikonlar.js",
  "/gunluk-kesit.css",
  "/gunluk-quiz.css",
  "/platformlar.css",
  "/manifest.json"
];

function uyanmaHtml() {
  return '<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>CineLaby Yükleniyor…</title>' +
    '<style>' +
      '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0c1116;color:#edf2f7;font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:24px;text-align:center}' +
      '.k{max-width:380px;width:100%;padding:28px 24px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12)}' +
      '.sp{width:40px;height:40px;margin:0 auto 16px;border-radius:50%;border:3px solid rgba(255,255,255,0.12);border-top-color:#d9a441;animation:d 0.85s linear infinite}' +
      '@keyframes d{to{transform:rotate(360deg)}}' +
      'h1{margin:0 0 8px;font-size:1.18rem;color:#fff}p{margin:0 0 16px;font-size:0.88rem;color:#9aa7b6;line-height:1.5}' +
      'button{padding:9px 18px;border-radius:999px;border:none;background:#d9a441;color:#081014;font-weight:800;font-size:0.84rem;cursor:pointer}' +
    '</style></head><body><div class="k">' +
      '<div class="sp"></div>' +
      '<h1>CineLaby sunucusu uyanıyor…</h1>' +
      '<p id="durum">Uzun süre girilmediğinde sunucunun uyanması 10–25 saniye sürebilir. Hazır olunca sayfa kendiliğinden açılacak.</p>' +
      '<button type="button" onclick="location.reload()">Şimdi Yenile</button>' +
    '</div><script>' +
      'var s=0;function dene(){s++;fetch("/api/saglik",{cache:"no-store"}).then(function(r){if(r.ok){location.reload();}else{setTimeout(dene,2000);}}).catch(function(){setTimeout(dene,2000);});}' +
      'setTimeout(dene,1200);' +
    '<\/script></body></html>';
}

function zamanAsimliFetch(req, ms) {
  return new Promise(function (resolve, reject) {
    var bitti = false;
    var t = setTimeout(function () {
      if (!bitti) { bitti = true; reject(new Error('timeout')); }
    }, ms);
    fetch(req).then(function (r) {
      if (!bitti) { bitti = true; clearTimeout(t); resolve(r); }
    }).catch(function (err) {
      if (!bitti) { bitti = true; clearTimeout(t); reject(err); }
    });
  });
}

// ── Kurulum: cekirdek dosyalari nazikce onbellege al ─────────────────────
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(KABUK).then(function (c) {
      return Promise.all(CEKIRDEK_DOSYALAR.map(function (u) {
        var tu = yol(u);
        return zamanAsimliFetch(new Request(tu, { cache: 'reload' }), 8000).then(function (r) {
          if (r && r.status === 200) return c.put(tu, r);
        }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

// ── Etkinlesme: YALNIZCA yeni kabukta index.html varsa eski kabuklari sil ─
// Boylece uyanan sunucuda bos onbellek aktif olsa bile eski calisan onbellek SILINMEZ!
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.open(KABUK).then(function (yeniKabuk) {
      return Promise.all([yeniKabuk.match(yol('/')), yeniKabuk.match(yol('/index.html'))]).then(function (esles) {
        var yeniHazir = !!(esles[0] || esles[1]);
        return caches.keys().then(function (adlar) {
          return Promise.all(adlar.map(function (a) {
            if (a === KABUK || a === GORSEL) return;
            if (a.indexOf('cinelaby-') !== 0) return;
            if (!yeniHazir && a.indexOf('-kabuk') >= 0) return; // eski calisan kabugu koru!
            return caches.delete(a);
          }));
        });
      });
    }).then(function () { return self.clients.claim(); })
  );
});

// Onbellekte (once yeni, yoksa tum onbelleklerde) ara; varsa ANINDA don + arka planda tazele.
function onbellekteBul(cacheAdi, hedef) {
  return caches.open(cacheAdi).then(function (c) {
    return c.match(hedef).then(function (bul) {
      if (bul) return { c: c, onb: bul };
      return caches.match(hedef).then(function (eskiBul) {
        return { c: c, onb: eskiBul || null };
      });
    });
  });
}

function hizliSun(e, cacheAdi, req, anahtar, htmlMi, yedekFn) {
  var hedef = anahtar || req;
  e.respondWith(
    onbellekteBul(cacheAdi, hedef).then(function (sonuc) {
      var c = sonuc.c;
      var onb = sonuc.onb;

      var agIstegi = (!onb ? zamanAsimliFetch(req, htmlMi ? 3000 : 5000) : fetch(req)).then(function (yanit) {
        if (yanit && yanit.status === 200) {
          c.put(hedef, yanit.clone());
          return yanit;
        }
        if (yanit && yanit.status >= 500) {
          if (onb) return onb;
          if (htmlMi) return new Response(uyanmaHtml(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        }
        return yanit;
      }).catch(function () {
        if (onb) return onb;
        if (htmlMi) return new Response(uyanmaHtml(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        return yedekFn ? yedekFn() : new Response('', { status: 504 });
      });

      if (onb) {
        e.waitUntil(agIstegi);
        return onb;
      }
      return agIstegi;
    })
  );
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;

  // 1) API: SADECE AG
  if (url.pathname.indexOf('/api/') === 0 || url.pathname.indexOf(TABAN + '/api/') === 0) {
    e.respondWith(
      fetch(req).catch(function () {
        return new Response(JSON.stringify({ hata: 'cevrimdisi' }), {
          status: 503, headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // 2) Afisler / Kapaklar: onbellekten ANINDA + arka planda tazele
  var AFIS_MI = /^\/(resimler|afis)\/(w200\/)?[^/]+\.jpe?g$/i.test(url.pathname);
  if (AFIS_MI) {
    hizliSun(e, GORSEL, req, req, false, function () {
      return new Response('', { status: 404 });
    });
    return;
  }

  // 3) Diger gorseller / fontlar / ikonlar: onbellek once
  if (/\.(jpe?g|png|webp|avif|gif|ico|svg|woff2?)$/i.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(function (onb) {
        if (onb) return onb;
        return fetch(req).then(function (yanit) {
          if (yanit && yanit.status === 200) {
            var kopya = yanit.clone();
            caches.open(GORSEL).then(function (c) { c.put(req, kopya); });
          }
          return yanit;
        }).catch(function () { return new Response('', { status: 404 }); });
      })
    );
    return;
  }

  // 4) HTML sayfalari: onbellekten ANINDA (yoksa 4.5sn icinde uyanma ekrani!)
  var htmlMi = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') >= 0 ||
    /\.html($|\?)/.test(url.pathname) || url.pathname === '/';
  if (htmlMi) {
    var htmlAnahtar = (url.pathname === '/' || url.pathname === TABAN || url.pathname === TABAN + '/') ? yol('/index.html') : url.pathname;
    hizliSun(e, KABUK, req, htmlAnahtar, true, function () {
      return caches.match(yol('/offline.html'));
    });
    return;
  }

  // 5) CSS / JS / veri dosyalari: onbellekten ANINDA + arka planda tazele
  hizliSun(e, KABUK, req, url.pathname, false);
});

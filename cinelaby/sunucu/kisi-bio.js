// sunucu/kisi-bio.js — CineLaby yonetmen ve oyuncu canli Turkce biyografi servisi
//
// Kaynak onceligi:
//   1. TMDB Person API (foto, dogum/olum tarihi, dogum yeri, meslek + varsa Turkce biyografi)
//   2. Turkce Vikipedi REST API (dogal insan yazimi Turkce biyografi — ozellikle TMDB TR bossa)
//   3. TMDB en-US veya Ingilizce Vikipedi -> vizyon.ozetiTurkcelestir() ile akici Turkceye ceviri
//
// Bellek onbellegi: ayni sanatci 24 saat icinde tekrar sorulursa <1ms doner.

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const vizyon = require('./vizyon');

const KOK = path.join(__dirname, '..');
const TTL_MS = 24 * 60 * 60 * 1000;
const onbellek = new Map();

function envAl(ad) {
  if (process.env[ad]) return process.env[ad];
  try {
    const s = fs.readFileSync(path.join(KOK, '.env'), 'utf8');
    const m = s.match(new RegExp('^\\s*' + ad + '\\s*=\\s*(.*?)\\s*$', 'm'));
    return m ? m[1].replace(/^["']|["']$/g, '').trim() : null;
  } catch (_) { return null; }
}

function alJson(url) {
  return new Promise((resolve) => {
    let req;
    try {
      req = https.get(url, { headers: { 'User-Agent': 'CineLabyServer/1.0 (https://cinemaze.onrender.com)' } }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
          r.resume();
          const hedef = r.headers.location.startsWith('http')
            ? r.headers.location
            : new URL(r.headers.location, url).toString();
          alJson(hedef).then(resolve);
          return;
        }
        if (r.statusCode !== 200) { r.resume(); resolve(null); return; }
        let b = '';
        r.on('data', (c) => { b += c; });
        r.on('end', () => {
          try { resolve(JSON.parse(b)); } catch (_) { resolve(null); }
        });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(10000, () => { req.destroy(); resolve(null); });
    } catch (_) { resolve(null); }
  });
}

const AYLAR_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

function tarihBicimTr(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  const gun = parseInt(m[3], 10);
  const ay = AYLAR_TR[parseInt(m[2], 10) - 1] || '';
  return gun + ' ' + ay + ' ' + m[1];
}

function yasHesapla(dogumIso, olumIso) {
  const d1 = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dogumIso || ''));
  if (!d1) return null;
  const bas = new Date(+d1[1], +d1[2] - 1, +d1[3]);
  let bit = new Date();
  if (olumIso) {
    const d2 = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(olumIso));
    if (d2) bit = new Date(+d2[1], +d2[2] - 1, +d2[3]);
  }
  let yas = bit.getFullYear() - bas.getFullYear();
  const ayFark = bit.getMonth() - bas.getMonth();
  if (ayFark < 0 || (ayFark === 0 && bit.getDate() < bas.getDate())) yas--;
  return yas >= 0 && yas < 130 ? yas : null;
}

const MESLEK_TR = {
  Directing: 'Yönetmen',
  Acting: 'Oyuncu',
  Writing: 'Senarist',
  Production: 'Yapımcı',
  Camera: 'Görüntü Yönetmeni',
  Sound: 'Müzik / Ses',
  Editing: 'Kurgu',
  Art: 'Sanat Yönetmeni',
};

function sinemaKisisiMi(metin) {
  return /yönetmen|oyuncu|aktör|aktris|sinema|film|senarist|yapımcı|tiyatro|director|actor|actress|filmmaker|screenwriter|producer|cinema/i.test(String(metin || ''));
}

async function trWikiOzet(isim) {
  const direkt = await alJson('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(isim.replace(/\s+/g, '_')));
  if (direkt && direkt.type === 'standard' && direkt.extract && sinemaKisisiMi((direkt.description || '') + ' ' + direkt.extract)) {
    return {
      ozet: direkt.extract.trim(),
      foto: (direkt.thumbnail && direkt.thumbnail.source) || null,
      url: (direkt.content_urls && direkt.content_urls.desktop && direkt.content_urls.desktop.page) || null,
    };
  }
  // Anlam ayrimi veya farkli baslik icin opensearch (orn. "Chris Evans (oyuncu)")
  const ara = await alJson('https://tr.wikipedia.org/w/api.php?action=opensearch&search=' + encodeURIComponent(isim) + '&limit=5&format=json');
  const basliklar = (Array.isArray(ara) && Array.isArray(ara[1])) ? ara[1] : [];
  for (const b of basliklar) {
    if (!b) continue;
    const j = await alJson('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(b.replace(/\s+/g, '_')));
    if (j && j.type === 'standard' && j.extract && sinemaKisisiMi((j.description || '') + ' ' + j.extract)) {
      return {
        ozet: j.extract.trim(),
        foto: (j.thumbnail && j.thumbnail.source) || null,
        url: (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page) || null,
      };
    }
  }
  return null;
}

async function enWikiOzet(isim) {
  const direkt = await alJson('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(isim.replace(/\s+/g, '_')));
  if (direkt && direkt.type === 'standard' && direkt.extract && sinemaKisisiMi((direkt.description || '') + ' ' + direkt.extract)) {
    return {
      ozet: direkt.extract.trim(),
      foto: (direkt.thumbnail && direkt.thumbnail.source) || null,
    };
  }
  return null;
}

async function tmdbKisiBilgi(isim) {
  const apiKey = envAl('TMDB_API_KEY');
  if (!apiKey) return null;
  const ara = await alJson('https://api.themoviedb.org/3/search/person?api_key=' + apiKey + '&query=' + encodeURIComponent(isim) + '&language=tr-TR');
  const sonuclar = (ara && Array.isArray(ara.results)) ? ara.results : [];
  if (!sonuclar.length) return null;

  // Tam isim eslesmesini ve yuksek populerligi one al
  const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR').trim();
  const hedef = norm(isim);
  const secilen = sonuclar.find((p) => norm(p.name) === hedef) || sonuclar[0];
  if (!secilen || !secilen.id) return null;

  const [trDetay, enDetay] = await Promise.all([
    alJson('https://api.themoviedb.org/3/person/' + secilen.id + '?api_key=' + apiKey + '&language=tr-TR'),
    alJson('https://api.themoviedb.org/3/person/' + secilen.id + '?api_key=' + apiKey + '&language=en-US'),
  ]);
  const d = trDetay || enDetay;
  if (!d) return null;

  return {
    ad: d.name || isim,
    meslek: MESLEK_TR[d.known_for_department] || 'Sinema Sanatçısı',
    dogum: d.birthday || null,
    olum: d.deathday || null,
    dogumYeri: d.place_of_birth || null,
    foto: d.profile_path ? ('https://image.tmdb.org/t/p/w342' + d.profile_path) : null,
    trBio: (trDetay && trDetay.biography && trDetay.biography.trim()) || '',
    enBio: (enDetay && enDetay.biography && enDetay.biography.trim()) || '',
  };
}

async function bioHazirla(isim) {
  const anahtar = isim.toLocaleLowerCase('tr-TR').trim();
  const kayit = onbellek.get(anahtar);
  if (kayit && (Date.now() - kayit.t) < TTL_MS) return kayit.v;

  const [tmdb, trW] = await Promise.all([
    tmdbKisiBilgi(isim),
    trWikiOzet(isim),
  ]);

  let biyografi = '';
  let kaynak = '';

  // 1) TMDB Turkce biyografi yeterince uzunsa (veya TR Wiki daha kisa/yoksa)
  const tmdbTr = tmdb && tmdb.trBio ? tmdb.trBio : '';
  const wikiTr = trW && trW.ozet ? trW.ozet : '';

  if (tmdbTr.length >= 160 && tmdbTr.length >= wikiTr.length) {
    biyografi = tmdbTr;
    kaynak = 'TMDB';
  } else if (wikiTr.length >= 60) {
    biyografi = wikiTr;
    kaynak = 'Vikipedi';
  } else if (tmdbTr.length >= 40) {
    biyografi = tmdbTr;
    kaynak = 'TMDB';
  } else if (tmdb && tmdb.enBio && tmdb.enBio.length >= 40) {
    // Ingilizce TMDB biyografisinin ilk 2-3 paragrafini akici Turkceye cevir
    const parcalar = tmdb.enBio.split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
    const kisaltilmis = parcalar.join('\n\n').slice(0, 1400);
    biyografi = await vizyon.ozetiTurkcelestir(kisaltilmis);
    kaynak = 'TMDB';
  } else {
    const enW = await enWikiOzet(isim);
    if (enW && enW.ozet) {
      biyografi = await vizyon.ozetiTurkcelestir(enW.ozet);
      kaynak = 'Vikipedi';
    }
  }

  const sonuc = {
    ad: (tmdb && tmdb.ad) || isim,
    meslek: (tmdb && tmdb.meslek) || 'Sinema Sanatçısı',
    foto: (tmdb && tmdb.foto) || (trW && trW.foto) || null,
    dogumTarihi: tmdb && tmdb.dogum ? tarihBicimTr(tmdb.dogum) : null,
    olumTarihi: tmdb && tmdb.olum ? tarihBicimTr(tmdb.olum) : null,
    yas: tmdb && tmdb.dogum ? yasHesapla(tmdb.dogum, tmdb.olum) : null,
    dogumYeri: (tmdb && tmdb.dogumYeri) || null,
    biyografi: biyografi ? biyografi.trim() : '',
    kaynak: kaynak || null,
    wikiUrl: (trW && trW.url) || null,
  };

  if (onbellek.size > 800) onbellek.clear();
  onbellek.set(anahtar, { t: Date.now(), v: sonuc });
  return sonuc;
}

async function getir(req, res) {
  const isim = String(req.query.isim || '').trim();
  if (!isim || isim.length > 120) {
    return res.status(400).json({ hata: 'gecersiz_isim' });
  }
  const veri = await bioHazirla(isim);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.json(veri);
}

module.exports = { getir, bioHazirla };

'use strict';
// worldlaby/sunucu/veri-olustur.js
// Tum kitalar, tum dunya ulkeleri (~250), Turkiye'nin 81 ili + 973 ilcesi,
// 200+ dunya sehri ve 160+ unlu gezilecek yer icin GERCEK HD (1280px+)
// Wikimedia/Wikipedia fotograflari, koordinatlari ve Turkce ozetleriyle
// worldlaby/sunucu/dunya-veri.json.gz veritabanini uretir.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { EYALETLER_RAW, DUNYA_ILCELERI_RAW } = require('./eyalet-ve-ilce-ek');

const UA = 'WorldLaby/1.0 (https://worldlaby.onrender.com; contact@laby.app)';

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function hdThumbUrl(url, minW = 1280) {
  if (!url) return '';
  // Wikimedia thumb URL'lerini 1280px HD'ye yukselt
  if (url.includes('/thumb/') && /\/\d+px-/.test(url)) {
    return url.replace(/\/(\d+)px-/, (_, w) => `/${Math.max(Number(w), minW)}px-`);
  }
  return url;
}

async function wikiBatch(lang, titles, thumbSize = 1280) {
  // MediaWiki API: 50 basligi TEK istekte HD gorsel + ozet + koordinat ile ceker
  const result = new Map();
  const clean = Array.from(new Set(titles.filter(Boolean)));
  for (let i = 0; i < clean.length; i += 40) {
    const chunk = clean.slice(i, i + 40);
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: 'pageimages|extracts|coordinates',
      piprop: 'thumbnail|original',
      pithumbsize: String(thumbSize),
      exintro: '1',
      explaintext: '1',
      exsentences: '3',
      titles: chunk.join('|'),
    });
    try {
      const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const q = j.query || {};
      const normMap = new Map();
      for (const n of (q.normalized || [])) normMap.set(n.from, n.to);
      const redirMap = new Map();
      for (const rd of (q.redirects || [])) redirMap.set(rd.from, rd.to);

      const pageByTitle = new Map();
      for (const p of (q.pages || [])) {
        if (p.missing) continue;
        let foto = '';
        if (p.thumbnail && p.thumbnail.source) foto = hdThumbUrl(p.thumbnail.source, thumbSize);
        else if (p.original && p.original.source && !/\.svg$/i.test(p.original.source)) foto = p.original.source;
        // Bayrak/harita SVG'lerini filtrele, gercek fotograf kalsin
        if (/\.svg(\.png)?$/i.test(foto) || /Flag_of_|Coat_of_arms|Locator_map|orthographic_projection/i.test(foto)) {
          foto = '';
        }
        const coord = (p.coordinates && p.coordinates[0]) || null;
        pageByTitle.set(p.title, {
          foto,
          ozet: (p.extract || '').replace(/\s+/g, ' ').trim(),
          lat: coord ? coord.lat : null,
          lng: coord ? coord.lon : null,
        });
      }

      for (const raw of chunk) {
        let cur = normMap.get(raw) || raw;
        cur = redirMap.get(cur) || cur;
        const hit = pageByTitle.get(cur);
        if (hit) result.set(raw, hit);
      }
    } catch (e) {
      console.warn(`[wikiBatch ${lang}] chunk hatasi:`, e.message);
    }
  }
  return result;
}

// ── 1. KITALAR ────────────────────────────────────────────────────────────
const KITALAR_RAW = [
  { id: 'avrupa', ad: 'Avrupa', en: 'Europe', wiki: 'Colosseum', nufus: 746000000, alan: 10180000, lat: 50.1, lng: 14.4, aciklama: 'Tarihi başkentler, Rönesans mirası, Akdeniz kıyıları ve Alplerin kıtası.' },
  { id: 'asya', ad: 'Asya', en: 'Asia', wiki: 'Mount Fuji', nufus: 4750000000, alan: 44579000, lat: 34.0, lng: 100.6, aciklama: 'Dünyanın en büyük ve en kalabalık kıtası; kadim uygarlıklar, gökdelenler ve Himalayalar.' },
  { id: 'afrika', ad: 'Afrika', en: 'Africa', wiki: 'Great Pyramid of Giza', nufus: 1460000000, alan: 30370000, lat: 1.5, lng: 17.3, aciklama: 'Sahra Çölü, piramitler, Serengeti safarileri ve eşsiz doğal çeşitlilik.' },
  { id: 'kuzey-amerika', ad: 'Kuzey Amerika', en: 'North America', wiki: 'Grand Canyon', nufus: 604000000, alan: 24709000, lat: 45.0, lng: -100.0, aciklama: 'Dev metropoller, ulusal parklar, Karayip adaları ve Büyük Kanyon.' },
  { id: 'guney-amerika', ad: 'Güney Amerika', en: 'South America', wiki: 'Machu Picchu', nufus: 439000000, alan: 17840000, lat: -14.2, lng: -58.0, aciklama: 'And Dağları, Amazon yağmur ormanları, İnka mirası ve canlı şehir kültürü.' },
  { id: 'okyanusya', ad: 'Okyanusya', en: 'Oceania', wiki: 'Sydney Opera House', nufus: 45000000, alan: 8526000, lat: -25.3, lng: 133.8, aciklama: 'Büyük Set Resifi, Yeni Zelanda fiyortları ve Pasifik tropik adaları.' },
  { id: 'antarktika', ad: 'Antarktika', en: 'Antarctica', wiki: 'Antarctica', nufus: 4000, alan: 14200000, lat: -82.8, lng: 135.0, aciklama: 'Dünyanın en soğuk, en rüzgarlı ve el değmemiş buz kıtası.' },
];

const KITA_MAP = {
  Europe: 'avrupa',
  Asia: 'asya',
  Africa: 'afrika',
  'North America': 'kuzey-amerika',
  'South America': 'guney-amerika',
  Oceania: 'okyanusya',
  Antarctica: 'antarktika',
};

// ── 2. DUNYANIN ONDE GELEN 180+ SEHRI ─────────────────────────────────────
// [ad_tr, wiki_en, ulke_cca2, kita_id, lat, lng, nufus]
const DUNYA_SEHIRLERI = [
  // Avrupa
  ['Paris', 'Paris', 'FR', 'avrupa', 48.8566, 2.3522, 2161000],
  ['Londra', 'London', 'GB', 'avrupa', 51.5074, -0.1278, 8982000],
  ['Roma', 'Rome', 'IT', 'avrupa', 41.9028, 12.4964, 2873000],
  ['Barselona', 'Barcelona', 'ES', 'avrupa', 41.3874, 2.1686, 1620000],
  ['Madrid', 'Madrid', 'ES', 'avrupa', 40.4168, -3.7038, 3223000],
  ['Sevilla', 'Seville', 'ES', 'avrupa', 37.3891, -5.9845, 688000],
  ['Granada', 'Granada', 'ES', 'avrupa', 37.1773, -3.5986, 232000],
  ['Amsterdam', 'Amsterdam', 'NL', 'avrupa', 52.3676, 4.9041, 872000],
  ['Venedik', 'Venice', 'IT', 'avrupa', 45.4408, 12.3155, 261000],
  ['Floransa', 'Florence', 'IT', 'avrupa', 43.7696, 11.2558, 382000],
  ['Milano', 'Milan', 'IT', 'avrupa', 45.4642, 9.19, 1396000],
  ['Napoli', 'Naples', 'IT', 'avrupa', 40.8518, 14.2681, 962000],
  ['Prag', 'Prague', 'CZ', 'avrupa', 50.0755, 14.4378, 1335000],
  ['Viyana', 'Vienna', 'AT', 'avrupa', 48.2082, 16.3738, 1920000],
  ['Salzburg', 'Salzburg', 'AT', 'avrupa', 47.8095, 13.055, 155000],
  ['Hallstatt', 'Hallstatt', 'AT', 'avrupa', 47.5622, 13.6493, 800],
  ['Budapeşte', 'Budapest', 'HU', 'avrupa', 47.4979, 19.0402, 1752000],
  ['Berlin', 'Berlin', 'DE', 'avrupa', 52.52, 13.405, 3669000],
  ['Münih', 'Munich', 'DE', 'avrupa', 48.1351, 11.582, 1488000],
  ['Hamburg', 'Hamburg', 'DE', 'avrupa', 53.5511, 9.9937, 1852000],
  ['Köln', 'Cologne', 'DE', 'avrupa', 50.9375, 6.9603, 1086000],
  ['Atina', 'Athens', 'GR', 'avrupa', 37.9838, 23.7275, 664000],
  ['Santorini', 'Santorini', 'GR', 'avrupa', 36.3932, 25.4615, 15500],
  ['Mikonos', 'Mykonos', 'GR', 'avrupa', 37.4467, 25.3289, 10700],
  ['Selanik', 'Thessaloniki', 'GR', 'avrupa', 40.6401, 22.9444, 325000],
  ['Lizbon', 'Lisbon', 'PT', 'avrupa', 38.7223, -9.1393, 544000],
  ['Porto', 'Porto', 'PT', 'avrupa', 41.1579, -8.6291, 231000],
  ['Zürih', 'Zurich', 'CH', 'avrupa', 47.3769, 8.5417, 421000],
  ['Cenevre', 'Geneva', 'CH', 'avrupa', 46.2044, 6.1432, 203000],
  ['Zermatt', 'Zermatt', 'CH', 'avrupa', 46.0207, 7.7491, 5800],
  ['Brüksel', 'Brussels', 'BE', 'avrupa', 50.8503, 4.3517, 1218000],
  ['Brugge', 'Bruges', 'BE', 'avrupa', 51.2093, 3.2247, 118000],
  ['Stockholm', 'Stockholm', 'SE', 'avrupa', 59.3293, 18.0686, 975000],
  ['Kopenhag', 'Copenhagen', 'DK', 'avrupa', 55.6761, 12.5683, 638000],
  ['Oslo', 'Oslo', 'NO', 'avrupa', 59.9139, 10.7522, 697000],
  ['Bergen', 'Bergen', 'NO', 'avrupa', 60.3913, 5.3221, 285000],
  ['Tromsø', 'Tromsø', 'NO', 'avrupa', 69.6492, 18.9553, 77000],
  ['Helsinki', 'Helsinki', 'FI', 'avrupa', 60.1699, 24.9384, 656000],
  ['Reykjavik', 'Reykjavík', 'IS', 'avrupa', 64.1466, -21.9426, 135000],
  ['Dublin', 'Dublin', 'IE', 'avrupa', 53.3498, -6.2603, 592000],
  ['Edinburgh', 'Edinburgh', 'GB', 'avrupa', 55.9533, -3.1883, 524000],
  ['Nice', 'Nice', 'FR', 'avrupa', 43.7102, 7.262, 342000],
  ['Lyon', 'Lyon', 'FR', 'avrupa', 45.764, 4.8357, 522000],
  ['Varşova', 'Warsaw', 'PL', 'avrupa', 52.2297, 21.0122, 1793000],
  ['Krakow', 'Kraków', 'PL', 'avrupa', 50.0647, 19.945, 779000],
  ['Dubrovnik', 'Dubrovnik', 'HR', 'avrupa', 42.6507, 18.0944, 41000],
  ['Split', 'Split, Croatia', 'HR', 'avrupa', 43.5081, 16.4402, 160000],
  ['Zagreb', 'Zagreb', 'HR', 'avrupa', 45.815, 15.9819, 767000],
  ['Ljubljana', 'Ljubljana', 'SI', 'avrupa', 46.0569, 14.5058, 295000],
  ['Belgrad', 'Belgrade', 'RS', 'avrupa', 44.7866, 20.4489, 1378000],
  ['Saraybosna', 'Sarajevo', 'BA', 'avrupa', 43.8563, 18.4131, 275000],
  ['Mostar', 'Mostar', 'BA', 'avrupa', 43.3438, 17.8078, 105000],
  ['Kotor', 'Kotor', 'ME', 'avrupa', 42.4247, 18.7712, 22000],
  ['Bükreş', 'Bucharest', 'RO', 'avrupa', 44.4268, 26.1025, 1832000],
  ['Sofya', 'Sofia', 'BG', 'avrupa', 42.6977, 23.3219, 1280000],
  ['Üsküp', 'Skopje', 'MK', 'avrupa', 41.9981, 21.4254, 526000],
  ['Tiran', 'Tirana', 'AL', 'avrupa', 41.3275, 19.8187, 418000],
  ['Tallinn', 'Tallinn', 'EE', 'avrupa', 59.437, 24.7536, 438000],
  ['Riga', 'Riga', 'LV', 'avrupa', 56.9496, 24.1052, 614000],
  ['Vilnius', 'Vilnius', 'LT', 'avrupa', 54.6872, 25.2797, 588000],
  ['Moskova', 'Moscow', 'RU', 'avrupa', 55.7558, 37.6173, 12655000],
  ['Sankt-Peterburg', 'Saint Petersburg', 'RU', 'avrupa', 59.9343, 30.3351, 5384000],
  ['Kiev', 'Kyiv', 'UA', 'avrupa', 50.4501, 30.5234, 2962000],
  ['Valletta', 'Valletta', 'MT', 'avrupa', 35.8989, 14.5146, 6400],
  ['Monako', 'Monaco', 'MC', 'avrupa', 43.7384, 7.4246, 39000],

  // Asya
  ['Tokyo', 'Tokyo', 'JP', 'asya', 35.6762, 139.6503, 13960000],
  ['Kyoto', 'Kyoto', 'JP', 'asya', 35.0116, 135.7681, 1465000],
  ['Osaka', 'Osaka', 'JP', 'asya', 34.6937, 135.5023, 2752000],
  ['Seul', 'Seoul', 'KR', 'asya', 37.5665, 126.978, 9776000],
  ['Busan', 'Busan', 'KR', 'asya', 35.1796, 129.0756, 3400000],
  ['Singapur', 'Singapore', 'SG', 'asya', 1.3521, 103.8198, 5686000],
  ['Bangkok', 'Bangkok', 'TH', 'asya', 13.7563, 100.5018, 10539000],
  ['Phuket', 'Phuket', 'TH', 'asya', 7.8804, 98.3923, 416000],
  ['Chiang Mai', 'Chiang Mai', 'TH', 'asya', 18.7883, 98.9853, 127000],
  ['Bali', 'Bali', 'ID', 'asya', -8.4095, 115.1889, 4317000],
  ['Cakarta', 'Jakarta', 'ID', 'asya', -6.2088, 106.8456, 10562000],
  ['Kuala Lumpur', 'Kuala Lumpur', 'MY', 'asya', 3.139, 101.6869, 1808000],
  ['Hanoi', 'Hanoi', 'VN', 'asya', 21.0285, 105.8542, 8246000],
  ['Ho Chi Minh', 'Ho Chi Minh City', 'VN', 'asya', 10.8231, 106.6297, 9077000],
  ['Hong Kong', 'Hong Kong', 'HK', 'asya', 22.3193, 114.1694, 7413000],
  ['Pekin', 'Beijing', 'CN', 'asya', 39.9042, 116.4074, 21540000],
  ['Şanghay', 'Shanghai', 'CN', 'asya', 31.2304, 121.4737, 24870000],
  ['Taipei', 'Taipei', 'TW', 'asya', 25.033, 121.5654, 2602000],
  ['Dubai', 'Dubai', 'AE', 'asya', 25.2048, 55.2708, 3490000],
  ['Abu Dabi', 'Abu Dhabi', 'AE', 'asya', 24.4539, 54.3773, 1483000],
  ['Doha', 'Doha', 'QA', 'asya', 25.2854, 51.531, 2382000],
  ['Riyad', 'Riyadh', 'SA', 'asya', 24.7136, 46.6753, 7676000],
  ['Maskat', 'Muscat', 'OM', 'asya', 23.588, 58.3829, 1421000],
  ['Amman', 'Amman', 'JO', 'asya', 31.9454, 35.9284, 4007000],
  ['Beyrut', 'Beirut', 'LB', 'asya', 33.8938, 35.5018, 2424000],
  ['Kudüs', 'Jerusalem', 'IL', 'asya', 31.7683, 35.2137, 951000],
  ['Tiflis', 'Tbilisi', 'GE', 'asya', 41.7151, 44.8271, 1171000],
  ['Batum', 'Batumi', 'GE', 'asya', 41.6168, 41.6367, 172000],
  ['Bakü', 'Baku', 'AZ', 'asya', 40.4093, 49.8671, 2303000],
  ['Almatı', 'Almaty', 'KZ', 'asya', 43.222, 76.8512, 2000000],
  ['Taşkent', 'Tashkent', 'UZ', 'asya', 41.2995, 69.2401, 2571000],
  ['Semerkant', 'Samarkand', 'UZ', 'asya', 39.6542, 66.9597, 551000],
  ['Yeni Delhi', 'New Delhi', 'IN', 'asya', 28.6139, 77.209, 16787000],
  ['Mumbai', 'Mumbai', 'IN', 'asya', 19.076, 72.8777, 12442000],
  ['Jaipur', 'Jaipur', 'IN', 'asya', 26.9124, 75.7873, 3073000],
  ['Agra', 'Agra', 'IN', 'asya', 27.1767, 78.0081, 1585000],
  ['Katmandu', 'Kathmandu', 'NP', 'asya', 27.7172, 85.324, 1442000],
  ['Malé', 'Malé', 'MV', 'asya', 4.1755, 73.5093, 211000],
  ['Manila', 'Manila', 'PH', 'asya', 14.5995, 120.9842, 1846000],
  ['Kolombo', 'Colombo', 'LK', 'asya', 6.9271, 79.8612, 752000],
  ['Siem Reap', 'Siem Reap', 'KH', 'asya', 13.3633, 103.8564, 245000],
  ['İsfahan', 'Isfahan', 'IR', 'asya', 32.6546, 51.668, 1961000],
  ['Lefkoşa', 'Nicosia', 'CY', 'asya', 35.1856, 33.3823, 330000],

  // Kuzey Amerika
  ['New York', 'New York City', 'US', 'kuzey-amerika', 40.7128, -74.006, 8468000],
  ['Los Angeles', 'Los Angeles', 'US', 'kuzey-amerika', 34.0522, -118.2437, 3898000],
  ['San Francisco', 'San Francisco', 'US', 'kuzey-amerika', 37.7749, -122.4194, 873000],
  ['Chicago', 'Chicago', 'US', 'kuzey-amerika', 41.8781, -87.6298, 2746000],
  ['Miami', 'Miami', 'US', 'kuzey-amerika', 25.7617, -80.1918, 442000],
  ['Las Vegas', 'Las Vegas', 'US', 'kuzey-amerika', 36.1699, -115.1398, 641000],
  ['Washington D.C.', 'Washington, D.C.', 'US', 'kuzey-amerika', 38.9072, -77.0369, 689000],
  ['Boston', 'Boston', 'US', 'kuzey-amerika', 42.3601, -71.0589, 675000],
  ['Seattle', 'Seattle', 'US', 'kuzey-amerika', 47.6062, -122.3321, 737000],
  ['New Orleans', 'New Orleans', 'US', 'kuzey-amerika', 29.9511, -90.0715, 383000],
  ['Honolulu', 'Honolulu', 'US', 'kuzey-amerika', 21.3069, -157.8583, 350000],
  ['Toronto', 'Toronto', 'CA', 'kuzey-amerika', 43.6532, -79.3832, 2794000],
  ['Vancouver', 'Vancouver', 'CA', 'kuzey-amerika', 49.2827, -123.1207, 662000],
  ['Montreal', 'Montreal', 'CA', 'kuzey-amerika', 45.5017, -73.5673, 1762000],
  ['Banff', 'Banff, Alberta', 'CA', 'kuzey-amerika', 51.1784, -115.5708, 8300],
  ['Meksiko', 'Mexico City', 'MX', 'kuzey-amerika', 19.4326, -99.1332, 9209000],
  ['Cancún', 'Cancún', 'MX', 'kuzey-amerika', 21.1619, -86.8515, 888000],
  ['Havana', 'Havana', 'CU', 'kuzey-amerika', 23.1136, -82.3666, 2132000],
  ['Panama Şehri', 'Panama City', 'PA', 'kuzey-amerika', 8.9824, -79.5199, 1938000],
  ['San José', 'San José, Costa Rica', 'CR', 'kuzey-amerika', 9.9281, -84.0907, 342000],

  // Güney Amerika
  ['Rio de Janeiro', 'Rio de Janeiro', 'BR', 'guney-amerika', -22.9068, -43.1729, 6748000],
  ['São Paulo', 'São Paulo', 'BR', 'guney-amerika', -23.5505, -46.6333, 12325000],
  ['Buenos Aires', 'Buenos Aires', 'AR', 'guney-amerika', -34.6037, -58.3816, 3075000],
  ['Ushuaia', 'Ushuaia', 'AR', 'guney-amerika', -54.8019, -68.303, 82000],
  ['Lima', 'Lima', 'PE', 'guney-amerika', -12.0464, -77.0428, 9674000],
  ['Cusco', 'Cusco', 'PE', 'guney-amerika', -13.5319, -71.9675, 428000],
  ['Bogotá', 'Bogotá', 'CO', 'guney-amerika', 4.711, -74.0721, 7743000],
  ['Cartagena', 'Cartagena, Colombia', 'CO', 'guney-amerika', 10.391, -75.4794, 1028000],
  ['Santiago', 'Santiago', 'CL', 'guney-amerika', -33.4489, -70.6693, 6257000],
  ['Quito', 'Quito', 'EC', 'guney-amerika', -0.1807, -78.4678, 2011000],
  ['La Paz', 'La Paz', 'BO', 'guney-amerika', -16.4897, -68.1193, 816000],
  ['Montevideo', 'Montevideo', 'UY', 'guney-amerika', -34.9011, -56.1645, 1381000],

  // Afrika
  ['Kahire', 'Cairo', 'EG', 'afrika', 30.0444, 31.2357, 9540000],
  ['Luksor', 'Luxor', 'EG', 'afrika', 25.6872, 32.6396, 422000],
  ['Şarm El-Şeyh', 'Sharm El Sheikh', 'EG', 'afrika', 27.9158, 34.33, 73000],
  ['Marakeş', 'Marrakesh', 'MA', 'afrika', 31.6295, -7.9811, 928000],
  ['Kazablanka', 'Casablanca', 'MA', 'afrika', 33.5731, -7.5898, 3359000],
  ['Şafşavan', 'Chefchaouen', 'MA', 'afrika', 35.1688, -5.2636, 42000],
  ['Cape Town', 'Cape Town', 'ZA', 'afrika', -33.9249, 18.4241, 4618000],
  ['Johannesburg', 'Johannesburg', 'ZA', 'afrika', -26.2041, 28.0473, 5635000],
  ['Nairobi', 'Nairobi', 'KE', 'afrika', -1.2921, 36.8219, 4397000],
  ['Zanzibar', 'Stone Town', 'TZ', 'afrika', -6.1659, 39.2026, 223000],
  ['Tunus', 'Tunis', 'TN', 'afrika', 36.8065, 10.1815, 638000],
  ['Cezayir', 'Algiers', 'DZ', 'afrika', 36.7538, 3.0588, 2988000],
  ['Addis Ababa', 'Addis Ababa', 'ET', 'afrika', 9.032, 38.7469, 3352000],
  ['Lagos', 'Lagos', 'NG', 'afrika', 6.5244, 3.3792, 15388000],

  // Okyanusya
  ['Sidney', 'Sydney', 'AU', 'okyanusya', -33.8688, 151.2093, 5312000],
  ['Melbourne', 'Melbourne', 'AU', 'okyanusya', -37.8136, 144.9631, 5078000],
  ['Brisbane', 'Brisbane', 'AU', 'okyanusya', -27.4705, 153.026, 2560000],
  ['Auckland', 'Auckland', 'NZ', 'okyanusya', -36.8485, 174.7633, 1657000],
  ['Queenstown', 'Queenstown, New Zealand', 'NZ', 'okyanusya', -45.0312, 168.6626, 16000],
  ['Bora Bora', 'Bora Bora', 'PF', 'okyanusya', -16.5004, -151.7415, 10600],
  ['Suva', 'Suva', 'FJ', 'okyanusya', -18.1416, 178.4419, 93000],
];

// ── 3. GEZILECEK UNLU YERLER (LANDMARKS — TURKIYE + DUNYA) ────────────────
// [ad_tr, wiki_en, sehir_slug, ulke_cca2, kita_id, kategori, lat, lng]
const UNLU_YERLER = [
  // Türkiye (40+ efsane yer)
  ['Ayasofya', 'Hagia Sophia', 'tr-istanbul', 'TR', 'avrupa', 'Tarihi Yapı', 41.0086, 28.9802],
  ['Topkapı Sarayı', 'Topkapı Palace', 'tr-istanbul', 'TR', 'avrupa', 'Saray & Müze', 41.0115, 28.9834],
  ['Galata Kulesi', 'Galata Tower', 'tr-istanbul', 'TR', 'avrupa', 'Simge Yapı', 41.0256, 28.9742],
  ['Sultanahmet Camii', 'Blue Mosque, Istanbul', 'tr-istanbul', 'TR', 'avrupa', 'Tarihi Yapı', 41.0054, 28.9768],
  ['Yerebatan Sarnıcı', 'Basilica Cistern', 'tr-istanbul', 'TR', 'avrupa', 'Tarihi Yapı', 41.0084, 28.9779],
  ['Dolmabahçe Sarayı', 'Dolmabahçe Palace', 'tr-istanbul', 'TR', 'avrupa', 'Saray & Müze', 41.0392, 29.0005],
  ['Kapalıçarşı', 'Grand Bazaar, Istanbul', 'tr-istanbul', 'TR', 'avrupa', 'Çarşı & Kültür', 41.0107, 28.9681],
  ['Kız Kulesi', 'Maiden\'s Tower', 'tr-istanbul', 'TR', 'asya', 'Simge Yapı', 41.0211, 29.0041],
  ['Anıtkabir', 'Anıtkabir', 'tr-ankara', 'TR', 'asya', 'Anıt & Müze', 39.9251, 32.8369],
  ['Efes Antik Kenti', 'Ephesus', 'tr-izmir', 'TR', 'asya', 'Antik Kent', 37.939, 27.341],
  ['İzmir Saat Kulesi', 'İzmir Clock Tower', 'tr-izmir', 'TR', 'asya', 'Simge Yapı', 38.4189, 27.1287],
  ['Göreme ve Peri Bacaları', 'Göreme', 'tr-nevsehir', 'TR', 'asya', 'Doğa & UNESCO', 38.6431, 34.8289],
  ['Pamukkale Travertenleri', 'Pamukkale', 'tr-denizli', 'TR', 'asya', 'Doğa & UNESCO', 37.9204, 29.1211],
  ['Göbeklitepe', 'Göbekli Tepe', 'tr-sanliurfa', 'TR', 'asya', 'Antik Kent', 37.2232, 38.9224],
  ['Balıklıgöl', 'Pool of Abraham', 'tr-sanliurfa', 'TR', 'asya', 'Tarihi Alan', 37.1476, 38.7854],
  ['Nemrut Dağı', 'Mount Nemrut', 'tr-adiyaman', 'TR', 'asya', 'Antik & UNESCO', 37.9808, 38.7408],
  ['Sümela Manastırı', 'Sumela Monastery', 'tr-trabzon', 'TR', 'asya', 'Tarihi Yapı', 40.6904, 39.6584],
  ['Uzungöl', 'Uzungöl', 'tr-trabzon', 'TR', 'asya', 'Doğa Harikası', 40.6194, 40.2947],
  ['Ölüdeniz', 'Ölüdeniz', 'tr-mugla', 'TR', 'asya', 'Plaj & Doğa', 36.5494, 29.1156],
  ['Bodrum Kalesi', 'Bodrum Castle', 'tr-mugla', 'TR', 'asya', 'Kale & Müze', 37.0318, 27.4294],
  ['Kaleiçi & Hadrian Kapısı', 'Hadrian\'s Gate', 'tr-antalya', 'TR', 'asya', 'Tarihi Alan', 36.8852, 30.7085],
  ['Aspendos Tiyatrosu', 'Aspendos', 'tr-antalya', 'TR', 'asya', 'Antik Kent', 36.9389, 31.1722],
  ['Kaputaş Plajı', 'Kaputaş Beach', 'tr-antalya', 'TR', 'asya', 'Plaj & Doğa', 36.2292, 29.4488],
  ['Truva Antik Kenti', 'Troy', 'tr-canakkale', 'TR', 'asya', 'Antik Kent', 39.9575, 26.2389],
  ['Şehitler Abidesi', 'Çanakkale Martyrs\' Memorial', 'tr-canakkale', 'TR', 'avrupa', 'Anıt', 40.0497, 26.2181],
  ['Mevlana Müzesi', 'Mevlana Museum', 'tr-konya', 'TR', 'asya', 'Müze & Kültür', 37.8707, 32.505],
  ['Safranbolu Evleri', 'Safranbolu', 'tr-karabuk', 'TR', 'asya', 'UNESCO Mirası', 41.246, 32.694],
  ['İshak Paşa Sarayı', 'Ishak Pasha Palace', 'tr-agri', 'TR', 'asya', 'Saray & Tarih', 39.5204, 44.1292],
  ['Ani Harabeleri', 'Ani', 'tr-kars', 'TR', 'asya', 'Antik & UNESCO', 40.5075, 43.5728],
  ['Akdamar Adası', 'Akdamar Island', 'tr-van', 'TR', 'asya', 'Doğa & Tarih', 38.3406, 43.0369],
  ['Selimiye Camii', 'Selimiye Mosque, Edirne', 'tr-edirne', 'TR', 'avrupa', 'UNESCO Mirası', 41.6781, 26.5594],
  ['Uludağ', 'Uludağ', 'tr-bursa', 'TR', 'asya', 'Doğa & Kayak', 40.0706, 29.2219],
  ['Cumalıkızık', 'Cumalıkızık', 'tr-bursa', 'TR', 'asya', 'UNESCO Mirası', 40.1753, 29.1725],
  ['Salda Gölü', 'Lake Salda', 'tr-burdur', 'TR', 'asya', 'Doğa Harikası', 37.55, 29.6833],
  ['Zeugma Mozaik Müzesi', 'Zeugma Mosaic Museum', 'tr-gaziantep', 'TR', 'asya', 'Müze', 37.0757, 37.3858],
  ['Mardin Eski Şehir', 'Mardin', 'tr-mardin', 'TR', 'asya', 'Tarihi Şehir', 37.3129, 40.735],
  ['Ayder Yaylası', 'Ayder', 'tr-rize', 'TR', 'asya', 'Yayla & Doğa', 40.9531, 41.1047],
  ['Abant Gölü', 'Lake Abant', 'tr-bolu', 'TR', 'asya', 'Doğa Harikası', 40.6061, 31.2781],
  ['Amasya Kral Kaya Mezarları', 'Tombs of the Kings of Pontus', 'tr-amasya', 'TR', 'asya', 'Antik Alan', 40.6542, 35.8331],
  ['Hattuşa', 'Hattusa', 'tr-corum', 'TR', 'asya', 'Antik & UNESCO', 40.0197, 34.6153],
  ['Divriği Ulu Camii', 'Great Mosque and Hospital of Divriği', 'tr-sivas', 'TR', 'asya', 'UNESCO Mirası', 39.3739, 38.1236],

  // Avrupa Ünlü Yerler
  ['Eyfel Kulesi', 'Eiffel Tower', 'paris', 'FR', 'avrupa', 'Simge Yapı', 48.8584, 2.2945],
  ['Louvre Müzesi', 'Louvre', 'paris', 'FR', 'avrupa', 'Müze', 48.8606, 2.3376],
  ['Mont-Saint-Michel', 'Mont-Saint-Michel', 'paris', 'FR', 'avrupa', 'UNESCO Mirası', 48.6361, -1.5115],
  ['Kolezyum', 'Colosseum', 'roma', 'IT', 'avrupa', 'Antik & UNESCO', 41.8902, 12.4922],
  ['Trevi Çeşmesi', 'Trevi Fountain', 'roma', 'IT', 'avrupa', 'Simge Yapı', 41.9009, 12.4833],
  ['Pisa Kulesi', 'Leaning Tower of Pisa', 'floransa', 'IT', 'avrupa', 'Simge Yapı', 43.723, 10.3966],
  ['San Marco Meydanı', 'Piazza San Marco', 'venedik', 'IT', 'avrupa', 'Meydan & Tarih', 45.4342, 12.3385],
  ['Amalfi Kıyısı', 'Amalfi Coast', 'napoli', 'IT', 'avrupa', 'Doğa & UNESCO', 40.6333, 14.6029],
  ['Sagrada Família', 'Sagrada Família', 'barselona', 'ES', 'avrupa', 'Mimari & UNESCO', 41.4036, 2.1744],
  ['Elhamra Sarayı', 'Alhambra', 'granada', 'ES', 'avrupa', 'Saray & UNESCO', 37.1761, -3.5881],
  ['Big Ben', 'Big Ben', 'londra', 'GB', 'avrupa', 'Simge Yapı', 51.5007, -0.1246],
  ['Tower Bridge', 'Tower Bridge', 'londra', 'GB', 'avrupa', 'Köprü & Simge', 51.5055, -0.0754],
  ['Stonehenge', 'Stonehenge', 'londra', 'GB', 'avrupa', 'Antik & UNESCO', 51.1789, -1.8262],
  ['Atina Akropolisi', 'Acropolis of Athens', 'atina', 'GR', 'avrupa', 'Antik & UNESCO', 37.9715, 23.7257],
  ['Meteora Manastırları', 'Meteora', 'selanik', 'GR', 'avrupa', 'Doğa & UNESCO', 39.7217, 21.6306],
  ['Neuschwanstein Şatosu', 'Neuschwanstein Castle', 'munih', 'DE', 'avrupa', 'Şato', 47.5576, 10.7498],
  ['Brandenburg Kapısı', 'Brandenburg Gate', 'berlin', 'DE', 'avrupa', 'Simge Yapı', 52.5163, 13.3777],
  ['Karl Köprüsü', 'Charles Bridge', 'prag', 'CZ', 'avrupa', 'Tarihi Köprü', 50.0865, 14.4114],
  ['Schönbrunn Sarayı', 'Schönbrunn Palace', 'viyana', 'AT', 'avrupa', 'Saray & UNESCO', 48.1845, 16.3119],
  ['Macaristan Parlamento Binası', 'Hungarian Parliament Building', 'budapeste', 'HU', 'avrupa', 'Simge Yapı', 47.5071, 19.0457],
  ['Matterhorn Dağı', 'Matterhorn', 'zermatt', 'CH', 'avrupa', 'Doğa Harikası', 45.9763, 7.6586],
  ['Belém Kulesi', 'Belém Tower', 'lizbon', 'PT', 'avrupa', 'UNESCO Mirası', 38.6916, -9.216],
  ['Plitvice Gölleri', 'Plitvice Lakes National Park', 'zagreb', 'HR', 'avrupa', 'Doğa & UNESCO', 44.8654, 15.582],
  ['Mostar Köprüsü', 'Stari Most', 'mostar', 'BA', 'avrupa', 'Tarihi Köprü', 43.3373, 17.815],
  ['Geiranger Fiyordu', 'Geirangerfjord', 'bergen', 'NO', 'avrupa', 'Fiyort & UNESCO', 62.1008, 7.0941],
  ['Blue Lagoon', 'Blue Lagoon (geothermal spa)', 'reykjavik', 'IS', 'avrupa', 'Doğa Harikası', 63.8804, -22.4495],
  ['Kızıl Meydan', 'Red Square', 'moskova', 'RU', 'avrupa', 'Meydan & UNESCO', 55.7539, 37.6208],
  ['Bran Şatosu', 'Bran Castle', 'bukres', 'RO', 'avrupa', 'Şato', 45.515, 25.3672],

  // Asya Ünlü Yerler
  ['Fuji Dağı', 'Mount Fuji', 'tokyo', 'JP', 'asya', 'Doğa & UNESCO', 35.3606, 138.7274],
  ['Fushimi Inari Tapınağı', 'Fushimi Inari-taisha', 'kyoto', 'JP', 'asya', 'Tapınak', 34.9671, 135.7727],
  ['Shibuya Kavşağı', 'Shibuya Crossing', 'tokyo', 'JP', 'asya', 'Şehir Simgesi', 35.6595, 139.7004],
  ['Çin Seddi', 'Great Wall of China', 'pekin', 'CN', 'asya', 'Dünya Harikası', 40.4319, 116.5704],
  ['Yasak Şehir', 'Forbidden City', 'pekin', 'CN', 'asya', 'Saray & UNESCO', 39.9163, 116.3972],
  ['Tac Mahal', 'Taj Mahal', 'agra', 'IN', 'asya', 'Dünya Harikası', 27.1751, 78.0421],
  ['Hawa Mahal', 'Hawa Mahal', 'jaipur', 'IN', 'asya', 'Saray', 26.9239, 75.8267],
  ['Petra Antik Kenti', 'Petra', 'amman', 'JO', 'asya', 'Dünya Harikası', 30.3285, 35.4444],
  ['Wadi Rum Çölü', 'Wadi Rum', 'amman', 'JO', 'asya', 'Doğa & UNESCO', 29.5765, 35.4194],
  ['Burj Khalifa', 'Burj Khalifa', 'dubai', 'AE', 'asya', 'Gökdelen', 25.1972, 55.2744],
  ['Şeyh Zayid Camii', 'Sheikh Zayed Grand Mosque', 'abu-dabi', 'AE', 'asya', 'Mimari', 24.4128, 54.475],
  ['Angkor Wat', 'Angkor Wat', 'siem-reap', 'KH', 'asya', 'Tapınak & UNESCO', 13.4125, 103.867],
  ['Marina Bay Sands', 'Marina Bay Sands', 'singapur', 'SG', 'asya', 'Simge Yapı', 1.2834, 103.8607],
  ['Petronas İkiz Kuleleri', 'Petronas Towers', 'kuala-lumpur', 'MY', 'asya', 'Gökdelen', 3.1579, 101.7116],
  ['Ha Long Körfezi', 'Hạ Long Bay', 'hanoi', 'VN', 'asya', 'Doğa & UNESCO', 20.9101, 107.1839],
  ['Gyeongbokgung Sarayı', 'Gyeongbokgung', 'seul', 'KR', 'asya', 'Saray', 37.5796, 126.977],
  ['Everest Dağı', 'Mount Everest', 'katmandu', 'NP', 'asya', 'Doğa Harikası', 27.9881, 86.925],
  ['Registan Meydanı', 'Registan', 'semerkant', 'UZ', 'asya', 'UNESCO Mirası', 39.6548, 66.9757],
  ['Ateş Kuleleri', 'Flame Towers', 'baku', 'AZ', 'asya', 'Simge Yapı', 40.3596, 49.8266],

  // Kuzey Amerika Ünlü Yerler
  ['Özgürlük Heykeli', 'Statue of Liberty', 'new-york', 'US', 'kuzey-amerika', 'Simge Yapı', 40.6892, -74.0445],
  ['Times Square', 'Times Square', 'new-york', 'US', 'kuzey-amerika', 'Meydan', 40.758, -73.9855],
  ['Central Park', 'Central Park', 'new-york', 'US', 'kuzey-amerika', 'Park', 40.7829, -73.9654],
  ['Golden Gate Köprüsü', 'Golden Gate Bridge', 'san-francisco', 'US', 'kuzey-amerika', 'Köprü & Simge', 37.8199, -122.4783],
  ['Büyük Kanyon', 'Grand Canyon', 'las-vegas', 'US', 'kuzey-amerika', 'Doğa & UNESCO', 36.1069, -112.1129],
  ['Yellowstone Ulusal Parkı', 'Yellowstone National Park', 'seattle', 'US', 'kuzey-amerika', 'Doğa & UNESCO', 44.428, -110.5885],
  ['Niagara Şelalesi', 'Niagara Falls', 'toronto', 'CA', 'kuzey-amerika', 'Doğa Harikası', 43.0896, -79.0849],
  ['Moraine Gölü', 'Moraine Lake', 'banff', 'CA', 'kuzey-amerika', 'Doğa Harikası', 51.3217, -116.186],
  ['Chichen Itza', 'Chichen Itza', 'cancun', 'MX', 'kuzey-amerika', 'Dünya Harikası', 20.6843, -88.5678],

  // Güney Amerika Ünlü Yerler
  ['Machu Picchu', 'Machu Picchu', 'cusco', 'PE', 'guney-amerika', 'Dünya Harikası', -13.1631, -72.545],
  ['Kurtarıcı İsa Heykeli', 'Christ the Redeemer (statue)', 'rio-de-janeiro', 'BR', 'guney-amerika', 'Dünya Harikası', -22.9519, -43.2105],
  ['Iguazu Şelalesi', 'Iguazu Falls', 'buenos-aires', 'AR', 'guney-amerika', 'Doğa & UNESCO', -25.6953, -54.4367],
  ['Salar de Uyuni', 'Salar de Uyuni', 'la-paz', 'BO', 'guney-amerika', 'Doğa Harikası', -20.1338, -67.4891],
  ['Torres del Paine', 'Torres del Paine National Park', 'santiago', 'CL', 'guney-amerika', 'Doğa Harikası', -50.9423, -73.4068],
  ['Galapagos Adaları', 'Galápagos Islands', 'quito', 'EC', 'guney-amerika', 'Doğa & UNESCO', -0.9538, -90.9656],

  // Afrika Ünlü Yerler
  ['Giza Piramitleri', 'Giza pyramid complex', 'kahire', 'EG', 'afrika', 'Dünya Harikası', 29.9792, 31.1342],
  ['Karnak Tapınağı', 'Karnak', 'luksor', 'EG', 'afrika', 'Antik Tapınak', 25.7188, 32.6573],
  ['Masa Dağı', 'Table Mountain', 'cape-town', 'ZA', 'afrika', 'Doğa Harikası', -33.9628, 18.4098],
  ['Serengeti Ulusal Parkı', 'Serengeti National Park', 'zanzibar', 'TZ', 'afrika', 'Safari & UNESCO', -2.3333, 34.8333],
  ['Victoria Şelalesi', 'Victoria Falls', 'johannesburg', 'ZA', 'afrika', 'Doğa & UNESCO', -17.9243, 25.8572],
  ['Jemaa el-Fnaa Meydanı', 'Jemaa el-Fnaa', 'marakes', 'MA', 'afrika', 'Meydan & Kültür', 31.6259, -7.9891],

  // Okyanusya Ünlü Yerler
  ['Sidney Opera Evi', 'Sydney Opera House', 'sidney', 'AU', 'okyanusya', 'UNESCO Mirası', -33.8568, 151.2153],
  ['Büyük Set Resifi', 'Great Barrier Reef', 'brisbane', 'AU', 'okyanusya', 'Doğa & UNESCO', -18.2871, 147.6992],
  ['Uluru (Ayers Rock)', 'Uluru', 'melbourne', 'AU', 'okyanusya', 'Doğa & UNESCO', -25.3444, 131.0369],
  ['Milford Sound', 'Milford Sound', 'queenstown', 'NZ', 'okyanusya', 'Fiyort & UNESCO', -44.6414, 167.8974],
];

// Turkiye'nin en populer turistik ilceleri (HD foto on-yuklemesi icin)
const POPULER_TR_ILCELER = new Set([
  'Kadıköy', 'Beşiktaş', 'Fatih', 'Beyoğlu', 'Üsküdar', 'Bakırköy', 'Sarıyer', 'Adalar', 'Şile',
  'Çankaya', 'Altındağ', 'Beypazarı', 'Konak', 'Çeşme', 'Urla', 'Foça', 'Selçuk', 'Seferihisar', 'Karşıyaka', 'Alaçatı',
  'Bodrum', 'Fethiye', 'Marmaris', 'Datça', 'Milas', 'Köyceğiz', 'Ortaca',
  'Alanya', 'Kaş', 'Kemer', 'Manavgat', 'Muratpaşa', 'Kumluca', 'Demre', 'Finike', 'Serik',
  'Ürgüp', 'Avanos', 'Hacıbektaş', 'Kuşadası', 'Didim', 'Ayvalık', 'Edremit', 'Cunda', 'Bozcaada', 'Gökçeada', 'Gelibolu', 'Assos',
  'Safranbolu', 'Amasra', 'Mudanya', 'İznik', 'Osmangazi', 'Nilüfer', 'Sapanca', 'Karasu', 'İğneada',
  'Çaykara', 'Maçka', 'Akçaabat', 'Çamlıhemşin', 'Ardeşen', 'Hopa', 'Borçka', 'Şavşat',
  'Midyat', 'Artuklu', 'Hasankeyf', 'Halfeti', 'Harran', 'Doğubayazıt', 'Ahlat', 'Tatvan', 'Edremit',
  'Eğirdir', 'Yalvaç', 'Tarsus', 'Silifke', 'Anamur', 'Erdemli', 'İskenderun', 'Antakya', 'Defne', 'Samandağ',
  'Şahinbey', 'Şehitkamil', 'Pamukkale', 'Merkezefendi', 'Odunpazarı', 'Tepebaşı', 'Atakum', 'Ünye', 'Fatsa', 'Perşembe',
  'Gerze', 'Erfelek', 'İnebolu', 'Cide', 'Küre', 'Ereğli', 'Akçakoca', 'Göynük', 'Mudurnu', 'Gerede', 'Mengen',
  'Sivrihisar', 'Aizanoi', 'Bergama', 'Dikili', 'Karaburun', 'Şarköy', 'Kıyıköy', 'Enez',
]);

async function main() {
  console.log('1) Dunya ulkeleri (mledoze + World Bank nufus) cekiliyor...');
  const [mcRes, wbRes] = await Promise.all([
    fetch('https://raw.githubusercontent.com/mledoze/countries/master/countries.json', { headers: { 'User-Agent': UA } }),
    fetch('https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&per_page=350&mrv=1', { headers: { 'User-Agent': UA } }).catch(() => null),
  ]);
  if (!mcRes.ok) throw new Error('mledoze countries HTTP ' + mcRes.status);
  const mcRaw = await mcRes.json();
  const popMap = new Map();
  try {
    if (wbRes && wbRes.ok) {
      const wbJson = await wbRes.json();
      const rows = Array.isArray(wbJson) && Array.isArray(wbJson[1]) ? wbJson[1] : [];
      for (const row of rows) {
        if (row && row.country && row.country.id && row.value) {
          popMap.set(String(row.country.id).toUpperCase(), Math.round(Number(row.value)));
        }
      }
    }
  } catch (_) {}

  const rcList = (Array.isArray(mcRaw) ? mcRaw : []).map((c) => {
    const code = String(c.cca2 || '').toUpperCase();
    let kitaEn = c.region || 'Europe';
    if (kitaEn === 'Americas') {
      kitaEn = /South America/i.test(c.subregion || '') ? 'South America' : 'North America';
    }
    if (kitaEn === 'Antarctic') kitaEn = 'Antarctica';
    return Object.assign({}, c, {
      continents: [kitaEn],
      population: popMap.get(code) || 0,
      flags: {
        svg: `https://flagcdn.com/${code.toLowerCase()}.svg`,
        png: `https://flagcdn.com/w640/${code.toLowerCase()}.png`,
      },
    });
  });
  console.log(`   ${rcList.length} ulke alindi (nufus verisi: ${popMap.size}).`);

  console.log('2) TurkiyeAPI 81 il + 973 ilce cekiliyor...');
  const trRes = await fetch('https://turkiyeapi.dev/api/v1/provinces', { headers: { 'User-Agent': UA } });
  if (!trRes.ok) throw new Error('TurkiyeAPI HTTP ' + trRes.status);
  const trJson = await trRes.json();
  const trProvinces = trJson.data || [];
  let trDistrictTotal = 0;
  for (const p of trProvinces) trDistrictTotal += (p.districts || []).length;
  console.log(`   ${trProvinces.length} il, ${trDistrictTotal} ilce alindi.`);

  // ── Wikipedia HD foto + ozet cekimi (toplu, hizli!) ──
  console.log('3) HD Wikipedia fotograflari cekiliyor...');

  // Kitalar
  const kitaWiki = await wikiBatch('en', KITALAR_RAW.map((k) => k.wiki), 1400);

  // Ulkeler: once baskentleri ve ulke adlarini en.wikipedia'dan cek
  const ulkeWikiTitles = [];
  for (const c of rcList) {
    if (c.name && c.name.common) ulkeWikiTitles.push(c.name.common);
    if (Array.isArray(c.capital) && c.capital[0]) ulkeWikiTitles.push(c.capital[0]);
  }
  const ulkeWikiEn = await wikiBatch('en', ulkeWikiTitles, 1280);

  // Turkce ulke adlari icin tr.wikipedia ozetleri (populer ulkeler)
  const trUlkeAdlari = rcList.map((c) => (c.translations && c.translations.tur && c.translations.tur.common) || c.name.common);
  const ulkeWikiTr = await wikiBatch('tr', trUlkeAdlari, 1280);

  // Dunya sehirleri (en.wikipedia HD foto + tr.wikipedia ozet)
  const sehirWikiEn = await wikiBatch('en', DUNYA_SEHIRLERI.map((s) => s[1]), 1280);
  const sehirWikiTr = await wikiBatch('tr', DUNYA_SEHIRLERI.map((s) => s[0]), 1280);

  // Unlu yerler (en.wikipedia HD foto + tr.wikipedia ozet)
  const yerWikiEn = await wikiBatch('en', UNLU_YERLER.map((y) => y[1]), 1280);
  const yerWikiTr = await wikiBatch('tr', UNLU_YERLER.map((y) => y[0]), 1280);

  // Turkiye 81 il (tr.wikipedia HD foto + ozet, eksikse en.wikipedia)
  const trIlTitles = trProvinces.map((p) => p.name);
  const trIlWikiTr = await wikiBatch('tr', trIlTitles, 1280);
  const trIlWikiEn = await wikiBatch('en', trIlTitles, 1280);

  // Turkiye populer ilceler (tr.wikipedia HD foto + ozet)
  const trPopIlceTitles = [];
  for (const p of trProvinces) {
    for (const d of (p.districts || [])) {
      if (POPULER_TR_ILCELER.has(d.name)) trPopIlceTitles.push(d.name);
    }
  }
  const trIlceWikiTr = await wikiBatch('tr', trPopIlceTitles, 1280);

  // Dunya eyaletleri & dunya ilceleri HD fotolari
  const eyaletWikiEn = await wikiBatch('en', EYALETLER_RAW.map((e) => e[1]), 1280);
  const eyaletWikiTr = await wikiBatch('tr', EYALETLER_RAW.map((e) => e[0]), 1280);
  const dunyaIlceWikiEn = await wikiBatch('en', DUNYA_ILCELERI_RAW.map((d) => d[1]), 1280);
  const dunyaIlceWikiTr = await wikiBatch('tr', DUNYA_ILCELERI_RAW.map((d) => d[0]), 1280);

  console.log(`   HD gorsel haritalari hazir! (ulke:${ulkeWikiEn.size}, eyalet:${eyaletWikiEn.size}, sehir:${sehirWikiEn.size}, dIlce:${dunyaIlceWikiEn.size}, yer:${yerWikiEn.size}, trIl:${trIlWikiTr.size}, trIlce:${trIlceWikiTr.size})`);

  // ── Veriyi birlestir ──
  const kitalar = KITALAR_RAW.map((k) => {
    const w = kitaWiki.get(k.wiki) || {};
    return {
      id: k.id,
      ad: k.ad,
      en: k.en,
      nufus: k.nufus,
      alan: k.alan,
      lat: k.lat,
      lng: k.lng,
      aciklama: k.aciklama,
      foto: w.foto || '',
    };
  });

  const ulkeByCode = new Map();
  const ulkeler = rcList
    .filter((c) => c && c.cca2 && c.name && c.name.common)
    .map((c) => {
      const adTr = (c.translations && c.translations.tur && c.translations.tur.common) || c.name.common;
      const enAd = c.name.common;
      const baskent = Array.isArray(c.capital) && c.capital[0] ? c.capital[0] : '';
      const kitaEn = (Array.isArray(c.continents) && c.continents[0]) || c.region || 'Europe';
      const kitaId = KITA_MAP[kitaEn] || KITA_MAP[c.region] || 'avrupa';

      const wTr = ulkeWikiTr.get(adTr) || {};
      const wEn = ulkeWikiEn.get(enAd) || {};
      const wCap = baskent ? (ulkeWikiEn.get(baskent) || {}) : {};
      // Ulke fotografi: once baskent HD fotosu (genelde harita degil sehir manzarasi!), sonra ulke fotosu
      const foto = wCap.foto || wTr.foto || wEn.foto || (c.flags && (c.flags.png || c.flags.svg)) || '';

      const paraBirimi = c.currencies
        ? Object.values(c.currencies).map((x) => `${x.name}${x.symbol ? ` (${x.symbol})` : ''}`).slice(0, 2).join(', ')
        : '';
      const diller = c.languages ? Object.values(c.languages).slice(0, 3).join(', ') : '';

      const obj = {
        id: 'ulke-' + c.cca2.toLowerCase(),
        kod: c.cca2.toUpperCase(),
        ad: adTr,
        en: enAd,
        kita: kitaId,
        altBolge: c.subregion || '',
        baskent,
        nufus: c.population || 0,
        alan: Math.round(c.area || 0),
        lat: Array.isArray(c.latlng) ? c.latlng[0] : 0,
        lng: Array.isArray(c.latlng) ? c.latlng[1] : 0,
        bayrak: (c.flags && (c.flags.svg || c.flags.png)) || '',
        paraBirimi,
        diller,
        foto,
        ozet: (wTr.ozet || wEn.ozet || '').slice(0, 420),
      };
      ulkeByCode.set(obj.kod, obj);
      return obj;
    })
    .sort((a, b) => (b.nufus || 0) - (a.nufus || 0));

  // Turkiye 81 il -> sehirler dizisine 'tr-<slug>' olarak ekle
  const sehirler = [];
  const ilceler = [];

  for (const p of trProvinces) {
    const ilId = 'tr-' + slugify(p.name);
    const wTr = trIlWikiTr.get(p.name) || {};
    const wEn = trIlWikiEn.get(p.name) || {};
    const ilFoto = wTr.foto || wEn.foto || '';
    const bolge = (p.region && p.region.tr) || '';
    const ilObj = {
      id: ilId,
      ad: p.name,
      en: p.name,
      ulkeKod: 'TR',
      ulkeAd: 'Türkiye',
      kita: p.id === 34 || p.id === 22 || p.id === 39 || p.id === 59 ? 'avrupa' : 'asya',
      plaka: p.id,
      bolge,
      turkiyeIli: true,
      nufus: p.population || 0,
      alan: p.area || 0,
      lat: (p.coordinates && p.coordinates.latitude) || wTr.lat || 39.0,
      lng: (p.coordinates && p.coordinates.longitude) || wTr.lng || 35.0,
      ilceSayisi: (p.districts || []).length,
      foto: ilFoto,
      ozet: (wTr.ozet || wEn.ozet || `${p.name}, Türkiye'nin ${bolge} Bölgesi'nde yer alan ${p.id} plakalı ilidir.`).slice(0, 420),
    };
    sehirler.push(ilObj);

    for (const d of (p.districts || [])) {
      const ilceId = `ilce-tr-${p.id}-${slugify(d.name)}`;
      const wD = trIlceWikiTr.get(d.name) || {};
      ilceler.push({
        id: ilceId,
        ad: d.name,
        ilId,
        ilAd: p.name,
        plaka: p.id,
        ulkeKod: 'TR',
        ulkeAd: 'Türkiye',
        kita: ilObj.kita,
        nufus: d.population || 0,
        alan: d.area || 0,
        lat: wD.lat || ilObj.lat,
        lng: wD.lng || ilObj.lng,
        populer: POPULER_TR_ILCELER.has(d.name),
        foto: wD.foto || ilFoto,
        ozet: (wD.ozet || `${d.name}, Türkiye'nin ${p.name} iline bağlı ilçesidir.`).slice(0, 340),
      });
    }
  }

  // Dunya sehirleri
  for (const s of DUNYA_SEHIRLERI) {
    const [adTr, wikiEn, kod, kitaId, lat, lng, nufus] = s;
    const ulke = ulkeByCode.get(kod);
    const wEn = sehirWikiEn.get(wikiEn) || {};
    const wTr = sehirWikiTr.get(adTr) || {};
    const id = slugify(adTr);
    sehirler.push({
      id,
      ad: adTr,
      en: wikiEn,
      ulkeKod: kod,
      ulkeAd: ulke ? ulke.ad : kod,
      kita: kitaId,
      turkiyeIli: false,
      nufus,
      lat: wEn.lat || lat,
      lng: wEn.lng || lng,
      foto: wEn.foto || wTr.foto || (ulke && ulke.foto) || '',
      ozet: (wTr.ozet || wEn.ozet || `${adTr}, ${ulke ? ulke.ad : ''} ülkesinin öne çıkan şehirlerinden biridir.`).slice(0, 420),
    });
  }

  // Eyaletler / Bolgeler
  const eyaletler = EYALETLER_RAW.map((e) => {
    const [adTr, wikiEn, kod, kitaId, lat, lng, nufus] = e;
    const ulke = ulkeByCode.get(kod);
    const wEn = eyaletWikiEn.get(wikiEn) || {};
    const wTr = eyaletWikiTr.get(adTr) || {};
    return {
      id: 'eyalet-' + slugify(adTr),
      ad: adTr,
      en: wikiEn,
      ulkeKod: kod,
      ulkeAd: ulke ? ulke.ad : kod,
      kita: kitaId,
      nufus,
      lat: wEn.lat || lat,
      lng: wEn.lng || lng,
      foto: wEn.foto || wTr.foto || (ulke && ulke.foto) || '',
      ozet: (wTr.ozet || wEn.ozet || `${adTr}, ${ulke ? ulke.ad : ''} ülkesinin öne çıkan eyalet/bölgesidir.`).slice(0, 420),
    };
  });

  // Dunya ilceleri / semtleri (kuresel!)
  const sehirMapTemp = new Map(sehirler.map((s) => [s.id, s]));
  for (const d of DUNYA_ILCELERI_RAW) {
    const [adTr, wikiEn, sehirId, sehirAd, kod, kitaId, lat, lng, nufus] = d;
    const ulke = ulkeByCode.get(kod);
    const seh = sehirMapTemp.get(sehirId);
    const wEn = dunyaIlceWikiEn.get(wikiEn) || {};
    const wTr = dunyaIlceWikiTr.get(adTr) || {};
    ilceler.unshift({
      id: 'ilce-' + slugify(kod + '-' + adTr),
      ad: adTr,
      en: wikiEn,
      ilId: sehirId,
      ilAd: sehirAd,
      ulkeKod: kod,
      ulkeAd: ulke ? ulke.ad : kod,
      kita: kitaId,
      nufus,
      lat: wEn.lat || lat,
      lng: wEn.lng || lng,
      populer: true,
      kuresel: true,
      foto: wEn.foto || wTr.foto || (seh && seh.foto) || (ulke && ulke.foto) || '',
      ozet: (wTr.ozet || wEn.ozet || `${adTr}, ${sehirAd} (${ulke ? ulke.ad : ''}) şehrinin en ünlü ilçe ve bölgelerinden biridir.`).slice(0, 360),
    });
  }

  // Unlu yerler (gezilecek yerler)
  const sehirById = new Map(sehirler.map((x) => [x.id, x]));
  const yerler = UNLU_YERLER.map((y) => {
    const [adTr, wikiEn, sehirId, kod, kitaId, kategori, lat, lng] = y;
    const wEn = yerWikiEn.get(wikiEn) || {};
    const wTr = yerWikiTr.get(adTr) || {};
    const sehir = sehirById.get(sehirId);
    const ulke = ulkeByCode.get(kod);
    return {
      id: 'yer-' + slugify(adTr),
      ad: adTr,
      en: wikiEn,
      sehirId,
      sehirAd: sehir ? sehir.ad : '',
      ulkeKod: kod,
      ulkeAd: ulke ? ulke.ad : kod,
      kita: kitaId,
      kategori,
      lat: wEn.lat || lat,
      lng: wEn.lng || lng,
      foto: wEn.foto || wTr.foto || (sehir && sehir.foto) || '',
      ozet: (wTr.ozet || wEn.ozet || `${adTr}, ${sehir ? sehir.ad + ', ' : ''}${ulke ? ulke.ad : ''} konumunda yer alan ünlü bir gezi noktasıdır.`).slice(0, 420),
    };
  });

  // Eksik fotosu olan ulkelere o ulkedeki sehir/yer HD fotosunu ata
  for (const u of ulkeler) {
    if (!u.foto || /flagcdn|upload\.wikimedia\.org.*Flag/i.test(u.foto)) {
      const s = sehirler.find((x) => x.ulkeKod === u.kod && x.foto);
      const y = yerler.find((x) => x.ulkeKod === u.kod && x.foto);
      if (y && y.foto) u.foto = y.foto;
      else if (s && s.foto) u.foto = s.foto;
    }
  }

  const paket = {
    olusturma: new Date().toISOString(),
    kitalar,
    ulkeler,
    eyaletler,
    sehirler,
    ilceler,
    yerler,
  };

  const outPath = path.join(__dirname, 'dunya-veri.json.gz');
  const gz = zlib.gzipSync(JSON.stringify(paket), { level: 9 });
  fs.writeFileSync(outPath, gz);

  const fUlke = ulkeler.filter((x) => x.foto && !/flagcdn/i.test(x.foto)).length;
  const fEyalet = eyaletler.filter((x) => x.foto).length;
  const fSehir = sehirler.filter((x) => x.foto).length;
  const fYer = yerler.filter((x) => x.foto).length;

  console.log('\n=== WORLDLABY VERITABANI HAZIR ===');
  console.log(`Dosya    : ${outPath} (${Math.round(gz.length / 1024)} KB)`);
  console.log(`Kitalar  : ${kitalar.length}`);
  console.log(`Ulkeler  : ${ulkeler.length} (HD fotograf: ${fUlke})`);
  console.log(`Eyaletler: ${eyaletler.length} (HD fotograf: ${fEyalet})`);
  console.log(`Sehirler : ${sehirler.length} (81 TR ili + ${sehirler.length - 81} dunya sehri, HD foto: ${fSehir})`);
  console.log(`Ilceler  : ${ilceler.length} (Kuresel + Tum Turkiye 973 ilce!)`);
  console.log(`Yerler   : ${yerler.length} (HD foto: ${fYer})`);
}

main().catch((e) => {
  console.error('HATA:', e);
  process.exit(1);
});

'use strict';
// worldlaby/sunucu/eyalet-ve-ilce-ek.js
// Dunyanin onde gelen eyaletleri/bolgeleri ve dunya sehirlerinin unlu ilceleri/semtleri.

// [ad_tr, wiki_en, ulke_cca2, kita_id, lat, lng, nufus]
const EYALETLER_RAW = [
  // ABD (50 Eyaletin onde gelen 35+ eyaleti + tam kapsama yakin ana eyaletler)
  ['Kaliforniya', 'California', 'US', 'kuzey-amerika', 36.7783, -119.4179, 39029000],
  ['New York Eyaleti', 'New York (state)', 'US', 'kuzey-amerika', 42.9538, -75.5268, 19677000],
  ['Teksas', 'Texas', 'US', 'kuzey-amerika', 31.9686, -99.9018, 30029000],
  ['Florida', 'Florida', 'US', 'kuzey-amerika', 27.6648, -81.5158, 22244000],
  ['Illinois', 'Illinois', 'US', 'kuzey-amerika', 40.6331, -89.3985, 12582000],
  ['Nevada', 'Nevada', 'US', 'kuzey-amerika', 38.8026, -116.4194, 3177000],
  ['Arizona', 'Arizona', 'US', 'kuzey-amerika', 34.0489, -111.0937, 7359000],
  ['Hawaii', 'Hawaii', 'US', 'kuzey-amerika', 19.8968, -155.5828, 1440000],
  ['Alaska', 'Alaska', 'US', 'kuzey-amerika', 64.2008, -149.4937, 733000],
  ['Washington Eyaleti', 'Washington (state)', 'US', 'kuzey-amerika', 47.7511, -120.7401, 7785000],
  ['Massachusetts', 'Massachusetts', 'US', 'kuzey-amerika', 42.4072, -71.3824, 6981000],
  ['Louisiana', 'Louisiana', 'US', 'kuzey-amerika', 30.9843, -91.9623, 4590000],
  ['Kolorado', 'Colorado', 'US', 'kuzey-amerika', 39.5501, -105.7821, 5839000],
  ['Utah', 'Utah', 'US', 'kuzey-amerika', 39.321, -111.0937, 3380000],
  ['Oregon', 'Oregon', 'US', 'kuzey-amerika', 43.8041, -120.5542, 4240000],
  ['Pensilvanya', 'Pennsylvania', 'US', 'kuzey-amerika', 41.2033, -77.1945, 12972000],
  ['Georgia Eyaleti', 'Georgia (U.S. state)', 'US', 'kuzey-amerika', 32.1656, -82.9001, 10912000],
  ['Montana', 'Montana', 'US', 'kuzey-amerika', 46.8797, -110.3626, 1122000],
  ['Wyoming', 'Wyoming', 'US', 'kuzey-amerika', 43.076, -107.2903, 581000],
  ['Tennessee', 'Tennessee', 'US', 'kuzey-amerika', 35.5175, -86.5804, 7051000],
  ['Virjinya', 'Virginia', 'US', 'kuzey-amerika', 37.4316, -78.6569, 8683000],
  ['Michigan', 'Michigan', 'US', 'kuzey-amerika', 44.3148, -85.6024, 10034000],
  ['Ohio', 'Ohio', 'US', 'kuzey-amerika', 40.4173, -82.9071, 11756000],
  ['New Jersey', 'New Jersey', 'US', 'kuzey-amerika', 40.0583, -74.4057, 9261000],

  // Kanada Eyaletleri
  ['Ontario', 'Ontario', 'CA', 'kuzey-amerika', 51.2538, -85.3232, 15109000],
  ['Britanya Kolumbiyası', 'British Columbia', 'CA', 'kuzey-amerika', 53.7267, -127.6476, 5319000],
  ['Québec', 'Quebec', 'CA', 'kuzey-amerika', 52.9399, -73.5491, 8695000],
  ['Alberta', 'Alberta', 'CA', 'kuzey-amerika', 53.9333, -116.5765, 4543000],

  // Almanya Eyaletleri
  ['Bavyera', 'Bavaria', 'DE', 'avrupa', 48.7904, 11.4979, 13369000],
  ['Baden-Württemberg', 'Baden-Württemberg', 'DE', 'avrupa', 48.6616, 9.3501, 11280000],
  ['Kuzey Ren-Vestfalya', 'North Rhine-Westphalia', 'DE', 'avrupa', 51.4332, 7.6616, 18139000],
  ['Hessen', 'Hesse', 'DE', 'avrupa', 50.6521, 9.1624, 6391000],
  ['Saksonya', 'Saxony', 'DE', 'avrupa', 51.1045, 13.2017, 4086000],

  // İtalya Bölgeleri
  ['Toskana', 'Tuscany', 'IT', 'avrupa', 43.7711, 11.2486, 3668000],
  ['Lombardiya', 'Lombardy', 'IT', 'avrupa', 45.4791, 9.8452, 9965000],
  ['Veneto', 'Veneto', 'IT', 'avrupa', 45.4415, 12.3155, 4847000],
  ['Lazio', 'Lazio', 'IT', 'avrupa', 41.8928, 12.5113, 5714000],
  ['Campania', 'Campania', 'IT', 'avrupa', 40.8333, 14.25, 5592000],
  ['Sicilya', 'Sicily', 'IT', 'avrupa', 37.5999, 14.0154, 4802000],
  ['Sardinya', 'Sardinia', 'IT', 'avrupa', 40.1209, 9.0129, 1578000],

  // İspanya Özerk Bölgeleri
  ['Katalonya', 'Catalonia', 'ES', 'avrupa', 41.5912, 1.5209, 7792000],
  ['Endülüs', 'Andalusia', 'ES', 'avrupa', 37.5443, -4.7278, 8500000],
  ['Madrid Bölgesi', 'Community of Madrid', 'ES', 'avrupa', 40.4168, -3.7038, 6750000],
  ['Bask Ülkesi', 'Basque Country (autonomous community)', 'ES', 'avrupa', 42.9896, -2.6189, 2213000],
  ['Kanarya Adaları', 'Canary Islands', 'ES', 'avrupa', 28.2916, -16.6291, 2177000],
  ['Balear Adaları', 'Balearic Islands', 'ES', 'avrupa', 39.6953, 3.0176, 1176000],

  // Fransa Bölgeleri
  ['Île-de-France', 'Île-de-France', 'FR', 'avrupa', 48.8499, 2.637, 12271000],
  ['Provence-Alpes-Côte d\'Azur', 'Provence-Alpes-Côte d\'Azur', 'FR', 'avrupa', 43.9352, 6.0679, 5098000],
  ['Normandiya', 'Normandy', 'FR', 'avrupa', 49.1829, -0.3707, 3325000],
  ['Bretanya', 'Brittany', 'FR', 'avrupa', 48.202, -2.9326, 3373000],
  ['Auvergne-Rhône-Alpes', 'Auvergne-Rhône-Alpes', 'FR', 'avrupa', 45.4473, 4.3859, 8078000],

  // Birleşik Krallık Ülkeleri/Bölgeleri
  ['İngiltere', 'England', 'GB', 'avrupa', 52.3555, -1.1743, 56550000],
  ['İskoçya', 'Scotland', 'GB', 'avrupa', 56.4907, -4.2026, 5454000],
  ['Galler', 'Wales', 'GB', 'avrupa', 52.1307, -3.7837, 3107000],
  ['Kuzey İrlanda', 'Northern Ireland', 'GB', 'avrupa', 54.7877, -6.4923, 1903000],

  // Türkiye 7 Coğrafi Bölgesi
  ['Marmara Bölgesi', 'Marmara region', 'TR', 'avrupa', 40.75, 29.0, 26500000],
  ['Ege Bölgesi', 'Aegean region', 'TR', 'asya', 38.42, 28.0, 10800000],
  ['Akdeniz Bölgesi', 'Mediterranean region, Turkey', 'TR', 'asya', 37.0, 32.0, 11000000],
  ['İç Anadolu Bölgesi', 'Central Anatolia region', 'TR', 'asya', 39.2, 33.5, 13400000],
  ['Karadeniz Bölgesi', 'Black Sea region', 'TR', 'asya', 41.0, 36.5, 7700000],
  ['Doğu Anadolu Bölgesi', 'Eastern Anatolia region', 'TR', 'asya', 39.2, 41.5, 6000000],
  ['Güneydoğu Anadolu Bölgesi', 'Southeastern Anatolia region', 'TR', 'asya', 37.4, 39.5, 9200000],

  // İsviçre, Avusturya, Yunanistan
  ['Valais Kantonu', 'Valais', 'CH', 'avrupa', 46.233, 7.36, 353000],
  ['Bern Kantonu', 'Canton of Bern', 'CH', 'avrupa', 46.948, 7.4474, 1047000],
  ['Tirol', 'Tyrol (state)', 'AT', 'avrupa', 47.2537, 11.6015, 764000],
  ['Girit', 'Crete', 'GR', 'avrupa', 35.2401, 24.8093, 624000],

  // Japonya, Çin, Hindistan, BAE
  ['Hokkaido', 'Hokkaido', 'JP', 'asya', 43.2203, 142.8635, 5224000],
  ['Okinawa', 'Okinawa Prefecture', 'JP', 'asya', 26.2124, 127.6809, 1467000],
  ['Kansai Bölgesi', 'Kansai region', 'JP', 'asya', 34.6937, 135.5023, 20650000],
  ['Rajasthan', 'Rajasthan', 'IN', 'asya', 27.0238, 74.2179, 81032000],
  ['Kerala', 'Kerala', 'IN', 'asya', 10.8505, 76.2711, 35699000],
  ['Goa', 'Goa', 'IN', 'asya', 15.2993, 74.124, 1586000],
  ['Yunnan', 'Yunnan', 'CN', 'asya', 25.0406, 102.7123, 47209000],
  ['Sichuan', 'Sichuan', 'CN', 'asya', 30.6517, 104.0759, 83674000],
  ['Dubai Emirliği', 'Emirate of Dubai', 'AE', 'asya', 25.2048, 55.2708, 3549000],

  // Avustralya Eyaletleri
  ['Yeni Güney Galler', 'New South Wales', 'AU', 'okyanusya', -31.2532, 146.9211, 8238000],
  ['Victoria Eyaleti', 'Victoria (state)', 'AU', 'okyanusya', -36.9848, 143.3906, 6704000],
  ['Queensland', 'Queensland', 'AU', 'okyanusya', -20.9176, 142.7028, 5378000],
  ['Tazmanya', 'Tasmania', 'AU', 'okyanusya', -41.4545, 145.9707, 571000],

  // Brezilya, Arjantin, Meksika, Güney Afrika
  ['Rio de Janeiro Eyaleti', 'Rio de Janeiro (state)', 'BR', 'guney-amerika', -22.25, -42.66, 16054000],
  ['Bahia', 'Bahia', 'BR', 'guney-amerika', -12.5797, -41.7007, 14141000],
  ['Amazonas', 'Amazonas (Brazilian state)', 'BR', 'guney-amerika', -3.4168, -65.8561, 3941000],
  ['Patagonya', 'Patagonia', 'AR', 'guney-amerika', -41.8102, -68.9063, 2100000],
  ['Yucatán', 'Yucatán', 'MX', 'kuzey-amerika', 20.7099, -89.0943, 2320000],
  ['Batı Kap (Western Cape)', 'Western Cape', 'ZA', 'afrika', -33.2278, 21.8569, 7113000],
];

// Dunya sehirlerinin unlu ilceleri / bolgeleri (Turkiye disindaki kuresel ilceler!)
// [ad_tr, wiki_en, sehir_id, sehir_ad, ulke_cca2, kita_id, lat, lng, nufus]
const DUNYA_ILCELERI_RAW = [
  // New York
  ['Manhattan', 'Manhattan', 'new-york', 'New York', 'US', 'kuzey-amerika', 40.7831, -73.9712, 1694000],
  ['Brooklyn', 'Brooklyn', 'new-york', 'New York', 'US', 'kuzey-amerika', 40.6782, -73.9442, 2736000],
  ['Queens', 'Queens', 'new-york', 'New York', 'US', 'kuzey-amerika', 40.7282, -73.7949, 2405000],
  ['Bronx', 'The Bronx', 'new-york', 'New York', 'US', 'kuzey-amerika', 40.8448, -73.8648, 1472000],
  ['SoHo', 'SoHo, Manhattan', 'new-york', 'New York', 'US', 'kuzey-amerika', 40.7233, -74.003, 12000],
  // Los Angeles & San Francisco
  ['Hollywood', 'Hollywood', 'los-angeles', 'Los Angeles', 'US', 'kuzey-amerika', 34.0928, -118.3287, 153000],
  ['Beverly Hills', 'Beverly Hills, California', 'los-angeles', 'Los Angeles', 'US', 'kuzey-amerika', 34.0736, -118.4004, 32700],
  ['Santa Monica', 'Santa Monica, California', 'los-angeles', 'Los Angeles', 'US', 'kuzey-amerika', 34.0195, -118.4912, 93000],
  ['Fisherman\'s Wharf', 'Fisherman\'s Wharf, San Francisco', 'san-francisco', 'San Francisco', 'US', 'kuzey-amerika', 37.808, -122.4177, 15000],
  // Tokyo & Kyoto
  ['Shibuya', 'Shibuya', 'tokyo', 'Tokyo', 'JP', 'asya', 35.6595, 139.7004, 243000],
  ['Shinjuku', 'Shinjuku', 'tokyo', 'Tokyo', 'JP', 'asya', 35.6938, 139.7034, 349000],
  ['Ginza', 'Ginza', 'tokyo', 'Tokyo', 'JP', 'asya', 35.6721, 139.7636, 3500],
  ['Asakusa', 'Asakusa', 'tokyo', 'Tokyo', 'JP', 'asya', 35.7148, 139.7967, 18000],
  ['Akihabara', 'Akihabara', 'tokyo', 'Tokyo', 'JP', 'asya', 35.7023, 139.7745, 9000],
  ['Harajuku', 'Harajuku', 'tokyo', 'Tokyo', 'JP', 'asya', 35.6702, 139.7027, 12000],
  ['Gion', 'Gion', 'kyoto', 'Kyoto', 'JP', 'asya', 35.0037, 135.7786, 15000],
  ['Arashiyama', 'Arashiyama', 'kyoto', 'Kyoto', 'JP', 'asya', 35.0094, 135.6668, 22000],
  // Paris
  ['Montmartre', 'Montmartre', 'paris', 'Paris', 'FR', 'avrupa', 48.8867, 2.3431, 185000],
  ['Le Marais', 'Le Marais', 'paris', 'Paris', 'FR', 'avrupa', 48.8575, 2.3584, 34000],
  ['Quartier Latin', 'Latin Quarter, Paris', 'paris', 'Paris', 'FR', 'avrupa', 48.849, 2.3468, 58000],
  ['Champs-Élysées', 'Champs-Élysées', 'paris', 'Paris', 'FR', 'avrupa', 48.8698, 2.3076, 37000],
  // Londra
  ['Westminster', 'City of Westminster', 'londra', 'Londra', 'GB', 'avrupa', 51.4975, -0.1357, 211000],
  ['Camden Town', 'Camden Town', 'londra', 'Londra', 'GB', 'avrupa', 51.539, -0.1426, 210000],
  ['Kensington', 'Kensington', 'londra', 'Londra', 'GB', 'avrupa', 51.4991, -0.1938, 143000],
  ['Greenwich', 'Greenwich', 'londra', 'Londra', 'GB', 'avrupa', 51.4826, 0.0077, 289000],
  ['Soho Londra', 'Soho', 'londra', 'Londra', 'GB', 'avrupa', 51.5136, -0.1365, 3000],
  ['Notting Hill', 'Notting Hill', 'londra', 'Londra', 'GB', 'avrupa', 51.5096, -0.2043, 36000],
  // Roma, Milano, Venedik
  ['Trastevere', 'Trastevere', 'roma', 'Roma', 'IT', 'avrupa', 41.8897, 12.4694, 13000],
  ['Monti', 'Monti (rione of Rome)', 'roma', 'Roma', 'IT', 'avrupa', 41.8955, 12.4905, 14000],
  ['Brera', 'Brera (district of Milan)', 'milano', 'Milano', 'IT', 'avrupa', 45.4722, 9.1878, 18000],
  ['Navigli', 'Navigli', 'milano', 'Milano', 'IT', 'avrupa', 45.4519, 9.1778, 25000],
  ['Murano', 'Murano', 'venedik', 'Venedik', 'IT', 'avrupa', 45.4585, 12.3568, 4500],
  ['Burano', 'Burano', 'venedik', 'Venedik', 'IT', 'avrupa', 45.4854, 12.4167, 2300],
  // Barselona & Madrid
  ['Eixample', 'Eixample', 'barselona', 'Barselona', 'ES', 'avrupa', 41.3917, 2.1649, 269000],
  ['Barri Gòtic', 'Gothic Quarter, Barcelona', 'barselona', 'Barselona', 'ES', 'avrupa', 41.3833, 2.1769, 22000],
  ['Gràcia', 'Gràcia', 'barselona', 'Barselona', 'ES', 'avrupa', 41.4036, 2.1561, 123000],
  ['Malasaña', 'Malasaña', 'madrid', 'Madrid', 'ES', 'avrupa', 40.4269, -3.7042, 33000],
  // Berlin, Amsterdam, Prag, Viyana, Budapeşte
  ['Kreuzberg', 'Kreuzberg', 'berlin', 'Berlin', 'DE', 'avrupa', 52.4991, 13.4034, 153000],
  ['Mitte', 'Mitte (locality)', 'berlin', 'Berlin', 'DE', 'avrupa', 52.52, 13.405, 102000],
  ['Charlottenburg', 'Charlottenburg', 'berlin', 'Berlin', 'DE', 'avrupa', 52.5166, 13.3041, 129000],
  ['Jordaan', 'Jordaan', 'amsterdam', 'Amsterdam', 'NL', 'avrupa', 52.3745, 4.8813, 19000],
  ['De Pijp', 'De Pijp', 'amsterdam', 'Amsterdam', 'NL', 'avrupa', 52.3536, 4.8936, 34000],
  ['Malá Strana', 'Malá Strana', 'prag', 'Prag', 'CZ', 'avrupa', 50.088, 14.4038, 4600],
  ['Staré Město', 'Old Town (Prague)', 'prag', 'Prag', 'CZ', 'avrupa', 50.0875, 14.4213, 8400],
  ['Innere Stadt', 'Innere Stadt', 'viyana', 'Viyana', 'AT', 'avrupa', 48.2082, 16.3738, 16000],
  ['Buda Kalesi Bölgesi', 'Várkerület', 'budapeste', 'Budapeşte', 'HU', 'avrupa', 47.4969, 19.0399, 24000],
  // Atina, Lizbon, Stockholm, Seul, Hong Kong, Dubai, Rio, Buenos Aires, Sidney
  ['Plaka', 'Plaka', 'atina', 'Atina', 'GR', 'avrupa', 37.9722, 23.7306, 12000],
  ['Monastiraki', 'Monastiraki', 'atina', 'Atina', 'GR', 'avrupa', 37.9763, 23.7258, 9000],
  ['Alfama', 'Alfama', 'lizbon', 'Lizbon', 'PT', 'avrupa', 38.7117, -9.1303, 12000],
  ['Belém', 'Belém (Lisbon)', 'lizbon', 'Lizbon', 'PT', 'avrupa', 38.6968, -9.2063, 16500],
  ['Gamla Stan', 'Gamla stan', 'stockholm', 'Stockholm', 'SE', 'avrupa', 59.3251, 18.0711, 3000],
  ['Gangnam', 'Gangnam District', 'seul', 'Seul', 'KR', 'asya', 37.5172, 127.0473, 540000],
  ['Myeongdong', 'Myeong-dong', 'seul', 'Seul', 'KR', 'asya', 37.5636, 126.9826, 3500],
  ['Itaewon', 'Itaewon', 'seul', 'Seul', 'KR', 'asya', 37.5345, 126.9946, 22000],
  ['Hongdae', 'Hongdae, Seoul', 'seul', 'Seul', 'KR', 'asya', 37.5563, 126.9237, 28000],
  ['Kowloon', 'Kowloon', 'hong-kong', 'Hong Kong', 'HK', 'asya', 22.3193, 114.1694, 2232000],
  ['Dubai Marina', 'Dubai Marina', 'dubai', 'Dubai', 'AE', 'asya', 25.0805, 55.1403, 55000],
  ['Downtown Dubai', 'Downtown Dubai', 'dubai', 'Dubai', 'AE', 'asya', 25.1972, 55.2744, 28000],
  ['Ubud', 'Ubud', 'bali', 'Bali', 'ID', 'asya', -8.5069, 115.2625, 74000],
  ['Copacabana', 'Copacabana, Rio de Janeiro', 'rio-de-janeiro', 'Rio de Janeiro', 'BR', 'guney-amerika', -22.9711, -43.1822, 146000],
  ['Ipanema', 'Ipanema', 'rio-de-janeiro', 'Rio de Janeiro', 'BR', 'guney-amerika', -22.9838, -43.2096, 42000],
  ['Palermo', 'Palermo, Buenos Aires', 'buenos-aires', 'Buenos Aires', 'AR', 'guney-amerika', -34.5889, -58.4305, 225000],
  ['La Boca', 'La Boca', 'buenos-aires', 'Buenos Aires', 'AR', 'guney-amerika', -34.6345, -58.3632, 46000],
  ['Zamalek', 'Zamalek', 'kahire', 'Kahire', 'EG', 'afrika', 30.0609, 31.2197, 17000],
  ['Bondi Beach', 'Bondi Beach', 'sidney', 'Sidney', 'AU', 'okyanusya', -33.8915, 151.2767, 11600],
];

module.exports = { EYALETLER_RAW, DUNYA_ILCELERI_RAW };

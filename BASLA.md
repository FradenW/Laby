# LABY — nasıl açılır

## Hızlı yol

`BASLA.bat` dosyasına **çift tıkla**. Sunucu açılır ve tarayıcı GameLaby'de açılır.
Pencereyi kapatma — sunucu orada çalışıyor.

## Linkler

| Ne | Adres |
|---|---|
| **LABY portalı** (iki sitenin girişi) | `C:\Users\PC\Desktop\LABY\index.html` — çift tıkla |
| **GameLaby** (sunucu açıkken) | http://localhost:3000 |
| **CineLaby** (canlı) | https://cinemaze.onrender.com |

Portalı dosyadan (`file://`) açsan bile GameLaby kartı sunucuya gider, yani
kayıt / giriş / liste / puan çalışır.

## Sunucuyu elle başlatmak

```bat
cd C:\Users\PC\Desktop\LABY\gamelaby
set JWT_SECRET=yerel-anahtar-uzun-bir-metin
npm run basla
```

`JWT_SECRET` tanımlı değilse sunucu **bilerek açılmaz** (güvenlik). Canlıda
Render bu değeri kendisi üretir; yerelde sen verirsin.

## Veri / oyun ekleme

```bat
cd C:\Users\PC\Desktop\LABY\gamelaby
node _veri_uret.js       REM Steam'den veriyi çekip veriler*.js dosyalarını üretir
node _veri_dogrula.js    REM üretilen dosyaları doğrular
```

Yeni oyun eklemek için `_oyun_kaynak.js` veya `_oyun_ek2.js` dosyasına kayıt
ekle, sonra `_veri_uret.js` çalıştır. **Steam kimliğini tahmin etme** — emin
değilsen `ara: 'Oyun Adı'` yaz, arama çözsün.

## Sitenin sağlığını ölçmek

```bat
node _site_test.js 3000       REM sayfalar + API + varlık referansları
node _tarayici_test.js 3000   REM gerçek Chrome: konsol hataları, kart sayısı
```

## Pro'yu görmek (yerel önizleme)

Pro'nun görsel özellikleri (tema, ızgara, rozet, efektler) canlıda yalnızca
Google Play satın alımıyla açılır. **Yerel adreslerde** (`file://`,
`localhost`, `*-onrender.com`) bu kapı kendiliğinden açılır; sitede
`pro.html` açıldığında üstte bir **"Yerel önizleme"** düğmesi görünür —
oradan açıp kapatabilirsin.

Gerçek adreste (ör. `gamelaby.com`) bu dosya hiçbir şey yapmaz, Pro yalnızca
sunucudan (`/api/ben`) gelir. Yani canlıya çıkarken kaldırılacak bir şey yok.

Konsoldan açmak/kapatmak istersen:

```js
localStorage.setItem('gamelaby_pro', '1')      // aç
localStorage.setItem('gamelaby_onizleme', '0') // kapat (bir daha açılmaz)
location.reload()
```

## Yapı

```
LABY\
├─ index.html          → portal
├─ BASLA.bat           → sunucuyu başlat
├─ logo.svg
└─ gamelaby\           → oyun sitesi (Express + statik)
   ├─ sunucu\          → API
   ├─ veriler*.js      → oyun verisi (OTOMATİK ÜRETİLİR, elle düzenleme)
   ├─ pro-tema.js      → renk paletleri (TEK KAYNAK: tema, aurora, perde)
   ├─ pro-onizleme.js  → yerel Pro kapısı (canlıda kendiliğinden ölür)
   ├─ _oyun_kaynak.js  → elle yazılan analizler (kaynak)
   └─ oyun-efekt.*     → oyun temalı efekt katmanı
```

## Henüz yapılmadı

- **Canlıya alma** (GitHub repo + Neon veritabanı + Render servisi) — hesap
  girişi gerektiriyor.
- **40 → 100 oyun** — kaynak dosyalara kayıt ekleyip yeniden üretmek yeterli.
- Oyun içi kare/galeri ve ödül verisi.
- Portalda "yakında" şeridi (Kitap / Müzik / Spor / Dizi) var ama bu
  dehlizlerin hiçbiri henüz açılmadı.

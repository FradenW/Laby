# LABY 5 Hesaplı Günlük Instagram Otomasyonu — Kurulum Rehberi

Bu sistem her gün akşam üstü (**Türkiye saati 19:30**) otomatik olarak çalışır ve 5 hesap için **1080×1350** tasarım görseli + özgün Türkçe açıklama + hashtag üretip yayınlar:

| Hesap | Tema | İçerik |
|---|---|---|
| **LABY (Ana Hesap)** | 4 Evren · Tek Arşiv | Bugünün Film + Oyun + Dizi + Albüm 4'lü seçkisi |
| **CineLaby** | Sinema · Altın/Siyah | 12.100+ film arşivinden günün filmi |
| **GameLaby** | Oyun · Siber Mavi | 10.100+ oyun arşivinden günün oyunu |
| **TVLaby** | Dizi · Kırmızı/Bordo | 7.100+ dizi arşivinden günün dizisi |
| **MusicLaby** | Müzik · Plak/Zümrüt | 15.200+ albüm arşivinden günün albümü |

---

## Adım 1: 5 Instagram Hesabını Aç ve Profesyonel Yap

Her hesabı açtıktan sonra **Ayarlar → Hesap Türü ve Araçlar → Profesyonel Hesaba Geçiş Yap → İşletme (Business)** seçin ve her birini bir Facebook Sayfasına bağlayın (Meta API için zorunlu ve tamamen ücretsizdir).

### Hazır Biyografi Önerileri
- **Laby (`@laby.arsiv` / `@labyportal`):**
  > 4 Evren · Tek Arşiv ✨  
  > 🎬 Film · 🎮 Oyun · 📺 Dizi · 🎧 Müzik  
  > 44.500+ içerik, kişisel listeler & Laby Pro AI  
  > 🔗 laby-portal.onrender.com
- **CineLaby (`@cinelaby`):**
  > 🎬 12.100+ Film · Dehliz Analizleri & Kişisel Listeler  
  > Her akşam 19:30'da günün filmi ✨  
  > 🔗 cinemaze.onrender.com
- **GameLaby (`@gamelaby`):**
  > 🎮 10.100+ Oyun · Stüdyolar, Listeler & Yapay Zeka Rehberi  
  > Her akşam 19:30'da günün oyunu ⚡  
  > 🔗 gamelaby.onrender.com
- **TVLaby (`@tvlaby`):**
  > 📺 7.100+ Dizi · Yeni Bölümler, Devam Edenler & Listeler  
  > Her akşam 19:30'da günün dizisi 🍿  
  > 🔗 tvlaby.onrender.com
- **MusicLaby (`@musiclaby`):**
  > 🎧 15.200+ Albüm · 10.000+ Grup · Ekipman & Hikayeler  
  > Her akşam 19:30'da günün albümü 💿  
  > 🔗 musiclaby.onrender.com

---

## Adım 2: Ücretsiz Resmi Instagram Graph API Token'larını Al

1. [developers.facebook.com](https://developers.facebook.com) adresine girip **Create App → Business** seçin ve **Instagram Graph API** ürününü ekleyin.
2. **Graph API Explorer** (veya Meta Business Suite → System Users) üzerinden her hesap için şu izinlerle uzun ömürlü token oluşturun:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`
3. Her Facebook sayfası için `GET /me/accounts?fields=instagram_business_account` çağrısıyla 5 hesabın **`IG_USER_ID`** numarasını alın.
4. *(Repo gizliyse önerilir)* [api.imgbb.com](https://api.imgbb.com) adresinden ücretsiz bir **`IMGBB_API_KEY`** alın (Instagram API görseli çekebilmek için herkese açık HTTPS linki ister).

---

## Adım 3: GitHub Secrets'a Ekle (Bilgisayar Kapalıyken Bile Her Akşam 19:30'da Paylaşır)

GitHub'da **FradenW/Laby → Settings → Secrets and variables → Actions → New repository secret** kısmına şu anahtarları ekleyin:

- `GEMINI_API_KEY` *(opsiyonel — özgün Türkçe açıklamalar için)*
- `IMGBB_API_KEY` *(repo gizliyse gerekli)*
- `IG_LABY_ID` ve `IG_LABY_TOKEN`
- `IG_CINELABY_ID` ve `IG_CINELABY_TOKEN`
- `IG_GAMELABY_ID` ve `IG_GAMELABY_TOKEN`
- `IG_TVLABY_ID` ve `IG_TVLABY_TOKEN`
- `IG_MUSICLABY_ID` ve `IG_MUSICLABY_TOKEN`

> **Not:** Hesapları tek tek de açabilirsiniz — ID/Token girilmemiş hesaplar hata vermez, sessizce atlanır; girilenler otomatik yayınlanır.

---

## Adım 4: Bilgisayarda Anında Kullanım (API Kurmadan Bile!)

Herhangi bir anda yeni 5 gönderi paketi üretmek için:
```powershell
node instagram/gunluk.js
```
Üretilen 5 adet **1080×1350 JPEG** görsel ve 5 adet hazır açıklama (`.txt`) anında `instagram/cikti/YYYY-AA-GG/` klasörüne kaydedilir — dilerseniz doğrudan **Meta Business Suite**'e sürükleyip 1 haftayı tek seferde planlayabilirsiniz.

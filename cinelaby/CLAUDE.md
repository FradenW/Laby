# CİNEMAZE — Proje Notları

Statik Türkçe film arşivi sitesi. Saf HTML/CSS/JS, build yok, Node.js scriptleri araç.
Deploy: Render. Depo: `git@github.com:FradenW/Cinemaze.git`, dal `main`.

## Güvenlik protokolleri
- Çalışan fonksiyonları silme / baştan yazma. Sadece istenen özelliği EKLE.
- `.env`, config dosyaları ve çekirdek JSON veri dosyalarına dokunma
  (`veriler.js` hariç — bu dosya serbest).
- Tek dosyada >20 satır değişiklik gerekiyorsa ÖNCE planı açıkla, sonra uygula.

## Token Optimizasyon Protokolü (YANIT DAVRANIŞI)
1. **Kısalık önce**: Aşırı kısa yaz. Anlatı dolgusu, uzun giriş, sohbet girizgahı YOK.
2. **Doğrudan kod**: Yalnızca gerekli değişikliği / diff'i / net cevabı ver.
   Değişmeyen dosyaları tekrar basma, tam dosya dökme.
3. **İstenmeyen denetim yok**: Yalnızca açıkça istenen işi yap. Kod tabanı
   incelemesi, ekstra refactor önerisi — istenmedikçe YOK.
4. **Minimal komut**: Kabuk işlemlerini birleştir; gereksiz tanılama komutu çalıştırma.

## Veri modeli
- `veriler.js` — `FILM_KUTUPHANESI` dizisi. Film alanları: id, ad, yil, imdb, youtubeId,
  ozet, yonetmen_adi, oyuncular, temalar, afis, izle[], tmdbId.
- `veriler-analiz.js` — `FILM_ANALIZLERI`, id → HTML analiz paragrafı.
- `resimler/kare/<film-id>/k1..k4.jpg` + `kaynak.json` — film kareleri.
- Kareler TMDB **backdrop**'larından üretilir (`_tmdb_kare_indir.js`).

## Araç kuralı
Araçlar kök dizinde `_` ile başlar, `.gitignore`'da hariç tutulur.

## Dış servis limitleri (KARIŞTIRMA)
- **TMDB**: istek hızı sınırı ~50/sn. **Günlük 500 sınırı YOK.**
- **Gemini** (`_kare_oto.js`): model başına GÜNDE 500 istek. Kare üretimini
  sınırlayan limit BUDUR, TMDB değil.

-- sunucu/sema.sql — Cinemaze veritabani semasi
--
-- SADECE kullanici ve liste verisi tutulur. Filmler BURADA DEGIL:
-- 206 film veriler.js dosyasinda sabit durur ve degismez; veritabanina
-- kopyalamak anlamsiz tekrar olurdu. liste_filmler.film_id yalnizca
-- veriler.js'teki id'ye REFERANS tutar (yabanci anahtar degil).
--
-- Uygulama: npm run sema      (sunucu/sema-uygula.js)

-- ── kullanicilar ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS kullanicilar (
  id          SERIAL PRIMARY KEY,
  kadi        TEXT NOT NULL,              -- gorunen ad ("Ahmet")
  kadi_normal TEXT NOT NULL UNIQUE,       -- tr-kucuk harf ("ahmet") — arama/tekil kontrol
  sifre_hash  TEXT NOT NULL,              -- scrypt$N$r$p$tuz$anahtar
  olusturma   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- kadi_normal UNIQUE kisiti tekilligi saglar; ayri index gerekmez.
-- "Ahmet" ve "ahmet" ayni kullanici sayilir (istenen davranis).

-- ── listeler ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listeler (
  id           SERIAL PRIMARY KEY,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  ad           TEXT NOT NULL,
  aciklama     TEXT,
  gizli        BOOLEAN NOT NULL DEFAULT false,
  olusturma    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Kullanicinin kendi listelerini cekmek icin (hesap.html)
CREATE INDEX IF NOT EXISTS listeler_kullanici_idx ON listeler (kullanici_id);
-- Kesfet sayfasi: yalnizca acik listeler, en yeni once
CREATE INDEX IF NOT EXISTS listeler_kesfet_idx ON listeler (gizli, olusturma DESC);

-- ── liste_filmler ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS liste_filmler (
  liste_id INTEGER NOT NULL REFERENCES listeler(id) ON DELETE CASCADE,
  film_id  TEXT    NOT NULL,              -- veriler.js id'si ("the-lighthouse")
  sira     INTEGER NOT NULL,              -- kullanicinin belirledigi sira (1,2,3...)
  eklenme  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (liste_id, film_id)         -- ayni film ayni listeye iki kez giremez
);

-- Liste goruntuleme ve siralama icin
CREATE INDEX IF NOT EXISTS liste_filmler_sira_idx ON liste_filmler (liste_id, sira);

-- ── puanlar ──────────────────────────────────────────────────────────────
-- Kullanicinin bir filme verdigi "dehliz derinligi" puani (1-10).
--
-- NEDEN (film_id, kullanici_id) BIRLESIK ANAHTAR: bir kullanici bir filme
-- YALNIZCA BIR puan verebilir. Yildiz yerine "dehliz derinligi" secildi
-- cunku sitede herkes yildiz kullaniyor; puan "ne kadar derine indin"
-- sorusunu sorar. Ayni kullanici yeniden puan verirse UPSERT ile guncellenir.
CREATE TABLE IF NOT EXISTS puanlar (
  film_id      TEXT    NOT NULL,          -- veriler.js id'si, dis anahtar DEGIL
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  puan         SMALLINT NOT NULL,
  guncelleme   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (film_id, kullanici_id),
  CONSTRAINT puan_aralik CHECK (puan >= 1 AND puan <= 10)
);

-- Film bazinda ortalama/dagilim icin
CREATE INDEX IF NOT EXISTS puanlar_film_idx ON puanlar (film_id);

-- Kullanici bazinda: profildeki "Puanladiklarim" listesi icin (4 Ekim 2026).
-- guncelleme DESC: en son puanlanan film en ustte gorunsun (ORDER BY ile ayni).
CREATE INDEX IF NOT EXISTS puanlar_kullanici_idx ON puanlar (kullanici_id, guncelleme DESC);

-- ── yorumlar ─────────────────────────────────────────────────────────────
-- Bir kullanici bir filme BIR yorum yazar (puanlamadan bagimsiz: yalnizca
-- yorum yazip puan vermemek de mumkun).
--
-- `silen` YUMUSAK SILME: kullanici yorumunu silerse satir kalir ama
-- gizlenir. NEDEN: yorum silindiginde altindaki tartismayi da goturmek
-- gerekmesin, ayrica kotuye kullanimda kanit kalsin.
CREATE TABLE IF NOT EXISTS yorumlar (
  id           SERIAL PRIMARY KEY,
  film_id      TEXT    NOT NULL,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  metin        TEXT    NOT NULL,
  silen        BOOLEAN NOT NULL DEFAULT false,
  olusturma    TIMESTAMPTZ NOT NULL DEFAULT now(),
  guncelleme   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (film_id, kullanici_id)          -- kullanici basina film basina 1 yorum
);

-- Film sayfasinda yorumlari en yeni once cekmek icin
CREATE INDEX IF NOT EXISTS yorumlar_film_idx ON yorumlar (film_id, olusturma DESC);

-- Kullanici bazinda: profildeki "Yorumlarim" listesi icin (4 Ekim 2026).
-- `silen` indekse dahil: sorgu her zaman "silen = false" ile filtreliyor,
-- boylece indeks hem filtreyi hem siralamayi kapsar.
CREATE INDEX IF NOT EXISTS yorumlar_kullanici_idx ON yorumlar (kullanici_id, silen, olusturma DESC);

-- ── liste_begeniler ──────────────────────────────────────────────────────
-- Kullanicinin bir LISTEYI begenmesi.
--
-- KULLANICI ISTEGI (23 Eylul 2026): "listelere bir de begeni butonu
-- ekleyelim... en begenilen kullanici listeleri en basta olsun."
--
-- NEDEN (liste_id, kullanici_id) BIRLESIK ANAHTAR: puanlar tablosundaki
-- ayni desen. Bir kullanici bir listeyi YALNIZCA BIR kez begenir; tekrar
-- basmak begeniyi GERI ALIR (satir silinir). Sayim tutmak icin ayri bir
-- sayac kolonu YOK — sayim COUNT(*) ile yapilir.
--
-- NEDEN AYRI SAYAC KOLONU TUTMUYORUZ: sayac, iki yerde tutulan bir veriyi
-- senkron tutma yuku getirir. Bir silme islemi unutulursa sayac kayar ve
-- kimse fark etmez. COUNT(*) bu olcekte (yuzlerce satir) bedava.
CREATE TABLE IF NOT EXISTS liste_begeniler (
  liste_id     INTEGER NOT NULL REFERENCES listeler(id) ON DELETE CASCADE,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  olusturma    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (liste_id, kullanici_id)
);

-- Kesfet sayfasi: begeni sayisina gore siralama icin.
-- liste_id basta: "bu listenin begenileri" sorgusu index'i dogrudan kullanir.
CREATE INDEX IF NOT EXISTS liste_begeniler_liste_idx ON liste_begeniler (liste_id);

-- Kullanici bazinda: profildeki "Begendigim Listeler" icin (4 Ekim 2026).
-- olusturma DESC: en son begenilen liste en ustte.
CREATE INDEX IF NOT EXISTS liste_begeniler_kullanici_idx ON liste_begeniler (kullanici_id, olusturma DESC);

-- ── geri_bildirim ────────────────────────────────────────────────────────
-- Ana sayfadaki "Yorum Kutusu": ziyaretcinin oneri/sikayet/ovgu mesaji.
--
-- Herkes (giris YAPMADAN) yazabilir. Bu yuzden kullanici_id ZORUNLU DEGIL:
-- giris yapan biriyse doldurulur (self-referans), giris yapmamis ziyaretcide
-- NULL kalir. Gercek ziyaretci verisi oldugu icin:
--   - IP adresi SAKLANIR (kotuye kullanimi ayirt etmek icin; kullanici
--     istegi: "sadece ben gorecegim"). Ham IP degil, geri dondurulemez
--     olmasi icin HASH'lenerek saklanir.
--   - `okundu` = yoneticinin gorup gormedigi (gelen kutusu mantigi).
--
-- OKUMA YALNIZCA YONETICIYE ACIK (sunucu/uclar/geri-bildirim.js).
-- GONDERME herkese acik ama hiz sinirli (dakikada 3).
CREATE TABLE IF NOT EXISTS geri_bildirim (
  id          SERIAL PRIMARY KEY,
  kullanici_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
  ad          TEXT,                       -- opsiyonel: ziyaretcinin verdigi ad
  email       TEXT,                       -- opsiyonel: donus icin
  mesaj       TEXT NOT NULL,
  sayfa       TEXT,                       -- hangi sayfadan gonderildi
  ip_hash     TEXT,                       -- ham IP DEGIL, sha256 hash
  okundu      BOOLEAN NOT NULL DEFAULT false,
  olusturma   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Yonetici gelen kutusu: en yeni once, okunmamis olanlar ayrica isaretlenir.
CREATE INDEX IF NOT EXISTS geri_bildirim_olusturma_idx ON geri_bildirim (olusturma DESC);
CREATE INDEX IF NOT EXISTS geri_bildirim_okundu_idx ON geri_bildirim (okundu, olusturma DESC);

-- ── Pro uyelik (12 Ekim 2026) ────────────────────────────────────────────
-- Kullanicinin CineLaby Pro uyeligi. AYRI TABLO DEGIL, kullanicilar'a
-- KOLON eklendi: Pro bir "kullanicinin durumu", bagimsiz bir varlik degil.
--
-- `pro`       : uyelik acik mi. Sorgular bunu okur (tek bayrak, hizli).
-- `pro_baslangic` / `pro_bitis` : donem sinirlari. `pro_bitis` NULL ise
--   suresiz (demo/elle verilen uyelik). Odeme entegrasyonu gelince
--   iyzico/PayTR webhook'u bu iki alani yazar.
--
-- ⚠️ `IF NOT EXISTS`: sema betigi IDEMPOTENT olmali — her `npm run sema`
-- kolon varsa sessizce gecmeli (yoksa ikinci calistirmada hata verir).
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS pro BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS pro_baslangic TIMESTAMPTZ;
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS pro_bitis TIMESTAMPTZ;

-- Aktif Pro uyeleri hizli bulmak icin (robot kota/kimlik sorgulari).
CREATE INDEX IF NOT EXISTS kullanicilar_pro_idx ON kullanicilar (pro) WHERE pro;

-- ── Rozet secimi (12 Ekim 2026) ──────────────────────────────────────────
-- Kullanicinin herkese acik gorunecek rozeti (taç, elmas, yildiz...).
-- Ayri tablo DEGIL: bu, kullanicinin bir ozelligidir (pro gibi).
-- Gecerli degerler: yok, tac, elmas, yildiz, sinema, spot, film, parilti.
-- Dogrulama SUNUCUDA (uclar/kimlik.js `rozet` ucu) — istemci keyfi deger
-- yazamaz. `yok` = rozetsiz (varsayilan).
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS rozet TEXT NOT NULL DEFAULT 'yok';

-- ── Odemeler — KALDIRILDI (25 Ekim 2026) ────────────────────────────────
-- Web odemesi (iyzico/PayTR) tamamen kaldirildi; satin alma yalnizca Google
-- Play uzerinden. Bu tablo artik YARATILMIYOR. Canli veritabaninda onceki
-- denemelerden kalmissa bos olmali; istenirse elle silinir:
--   DROP TABLE IF EXISTS odemeler;
-- (Kodda bu tabloya basan tek bir sorgu kalmadi.)

-- ── Google Play satin almalari (25 Ekim 2026) ────────────────────────────
-- ⚠️ KARAR DEGISTI: satin alma artik YALNIZCA Android uygulamasinda
-- (Google Play faturalandirma). Web sitesinde odeme YOK — sunucu/odeme.js
-- kaldirildi. Pro'nun tek kaynagi asagidaki Play dogrulamasidir.
--
-- AKIS: uygulama `purchaseToken` alir → POST /api/play/dogrula → sunucu
--   Play Developer API'ye KENDI servis hesabiyla sorar → `purchaseState=0`
--   (purchased) ise Pro yazilir ve satin alma `acknowledge` edilir.
--
-- `purchase_token` UNIQUE: ayni satin alma iki hesaba baglanamaz. Bu kisit
-- olmadan bir kisi jetonu arkadasina verip ikinize de Pro actirabilirdi.
--
-- `kontrol` : son dogrulama zamani. Play abonelikleri YENILENIR; istemci
--   ara ara bu ucu tekrar cagirir, sunucu tarihi ileri tasir. Iptal/bitiste
--   `pro_bitis` gecmis olur ve `/api/ben` Pro'yu kapali gosterir (ek kod yok).
CREATE TABLE IF NOT EXISTS play_satinalmalar (
  id             SERIAL PRIMARY KEY,
  kullanici_id   INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  purchase_token TEXT NOT NULL UNIQUE,
  urun           TEXT NOT NULL,                  -- play içindeki ürün kimliği
  durum          TEXT NOT NULL DEFAULT 'bekliyor', -- bekliyor|aktif|iptal|beklemede
  bitis          TIMESTAMPTZ,                    -- abonelik bitişi (Play'den)
  ham_veri       TEXT,                           -- Play yanıtı (mutabakat için)
  olusturma      TIMESTAMPTZ NOT NULL DEFAULT now(),
  kontrol        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS play_satinalmalar_kullanici_idx
  ON play_satinalmalar (kullanici_id, kontrol DESC);

-- ── Yonetici bayragi (25 Ekim 2026) ──────────────────────────────────────
-- ONCEKI DURUM: yonetici, `uclar/geri-bildirim.js` icindeki SABIT bir
-- kullanici adi ('Fraden') ile belirleniyordu. Sakin bir tasarim ama
-- kirilgan:
--   a) Kullanici adi degistirilemiyor (degistirilse yonetici erisimi gider),
--   b) o adi kapmak isteyen biri varsa (baslangicta) yonetici olur,
--   c) birden fazla yonetici tanimlanamiyor.
-- Artik yetki VERIDE: bu sutun. `kadi` yalnizca ILK kURULUS icin tohum
-- olarak kullanilir (bkz. geri-bildirim.js → yoneticiMi), sonra DB gecerlidir.
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS yonetici BOOLEAN NOT NULL DEFAULT false;

-- ── Izlenen filmler + evrimlesen karakter avatari ────────────────────────
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT 'otomatik';

CREATE TABLE IF NOT EXISTS izlenenler (
  film_id      TEXT    NOT NULL,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  olusturma    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (film_id, kullanici_id)
);
CREATE INDEX IF NOT EXISTS izlenenler_kullanici_idx ON izlenenler (kullanici_id, olusturma DESC);
CREATE INDEX IF NOT EXISTS izlenenler_film_idx ON izlenenler (film_id);

-- ── Gunluk Quiz + XP & Seviye Sistemi ────────────────────────────────────
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS xp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS quiz_seri INTEGER NOT NULL DEFAULT 0;
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS quiz_son_gun TEXT;

CREATE TABLE IF NOT EXISTS quiz_cevaplar (
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  gun          TEXT    NOT NULL,
  soru_index   SMALLINT NOT NULL,
  secilen      SMALLINT NOT NULL,
  dogru        BOOLEAN NOT NULL,
  xp_kazanilan INTEGER NOT NULL DEFAULT 0,
  olusturma    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kullanici_id, gun, soru_index)
);
CREATE INDEX IF NOT EXISTS quiz_cevaplar_kul_idx ON quiz_cevaplar (kullanici_id, gun DESC);

-- ── Pro Ozel Poster Secimleri (Letterboxd tarzi) ─────────────────────────
CREATE TABLE IF NOT EXISTS ozel_posterler (
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  film_id      TEXT    NOT NULL,
  poster_url   TEXT    NOT NULL,
  guncelleme   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kullanici_id, film_id)
);
CREATE INDEX IF NOT EXISTS ozel_posterler_kul_idx ON ozel_posterler (kullanici_id);

-- ── Kullanici cinsiyet tercihi (erkek | kadin | notr) ────────────────────
ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS cinsiyet TEXT NOT NULL DEFAULT 'notr';

-- ── Canli kesfedilen gezilecek yerler (kalici detay, gezdim, liste, puan, yorum icin) ──
CREATE TABLE IF NOT EXISTS canli_yerler (
  id        TEXT PRIMARY KEY,
  ad        TEXT NOT NULL,
  en        TEXT,
  sehir_id  TEXT,
  sehir_ad  TEXT,
  ulke_kod  TEXT,
  ulke_ad   TEXT,
  kita      TEXT,
  foto      TEXT,
  ozet      TEXT,
  olusturma TIMESTAMPTZ NOT NULL DEFAULT now()
);

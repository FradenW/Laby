// veriler-kesit.js — GameLaby: Yorumsuz (No-Commentary), yüz kamerasız,
// filigransız saf oyun oynanışı (boss dövüşü / aksiyon) ve oyun içi ara sahneler.
// Türkçe oyun içi altyazılı/dublajlı kesitler (tr: 1) önceliklidir.
// Tüm videolar YouTube'un resmi gömülü oynatıcısı üzerinden telif uyumlu akar.

var GUNUN_KESITLERI = [
    // ── Saf Yorumsuz Oynanış (Gameplay), Boss Dövüşleri & Ara Sahneler ──
    { id: "the-last-of-us-part-i", yt: "d-95u_Md55c", basla: 0, bitis: 30, sahne: "PS5 Pro 4K60 — Saf Oynanış", aciklama: "Yorumsuz 4K60 The Last of Us Part I çatışma ve gizlilik oynanışı.", s: 0, tr: 0, kaynak: "Oynanış · 4K" },
    { id: "sekiro-shadows-die-twice", yt: "DlFUBoNua4A", basla: 0, bitis: 55, sahne: "Sword Saint Isshin — Kusursuz Parry", aciklama: "Hasarsız kılıç ritmiyle efsanevi final boss oynanışı.", s: 0, tr: 0, kaynak: "Boss Oynanış" },
    { id: "red-dead-redemption-2", yt: "pcgWGT2GUR8", basla: 0, bitis: 28, sahne: "Vahşi Batı — Saf Oynanış", aciklama: "Yorumsuz Red Dead Redemption 2 çatışma ve at üstü oynanış.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "ghost-of-tsushima", yt: "95iiGmBp3MQ", basla: 0, bitis: 15, sahne: "Samuray Karşılaşması (Standoff)", aciklama: "Tek hamlede biten kusursuz Ghost of Tsushima düello oynanışı.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "god-of-war", yt: "k6efu-W7hEs", basla: 0, bitis: 46, sahne: "Kratos — Hasarsız Boss Mücadelesi", aciklama: "Kratos'un ağır balta ve kılıç kombolarıyla saf boss oynanışı.", s: 0, tr: 0, kaynak: "Boss Oynanış" },
    { id: "elden-ring", yt: "N9FaKnWNRPA", basla: 0, bitis: 21, sahne: "Ara Topraklar — Boss Çatışması", aciklama: "Yorumsuz Elden Ring yüksek tempolu boss dövüşü oynanışı.", s: 0, tr: 0, kaynak: "Boss Oynanış" },
    { id: "the-last-of-us-part-i", yt: "mpTvtiTnMhc", basla: 0, bitis: 58, sahne: "Saf Aksiyon — 4K60 Oynanış", aciklama: "PS5 Pro'da kesintisiz, yorumsuz The Last of Us aksiyon sahnesi.", s: 0, tr: 0, kaynak: "Oynanış · 4K" },
    { id: "red-dead-redemption-2", yt: "aGPcBYE9iKM", basla: 0, bitis: 58, sahne: "Sinematik Vahşi Batı Oynanışı", aciklama: "PS5 yorumsuz sinematik Red Dead Redemption 2 oynanış kesidi.", s: 0, tr: 0, kaynak: "Oynanış · PS5" },
    { id: "sekiro-shadows-die-twice", yt: "quR9JdHzwdw", basla: 0, bitis: 35, sahne: "Kusursuz Kılıç Parry Serisi", aciklama: "Sekiro'nun en tatmin edici art arda kılıç savunma oynanışı.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "god-of-war", yt: "DJDZ1V5rP18", basla: 0, bitis: 58, sahne: "Níðhöggr Boss Dövüşü — 4K", aciklama: "God of War evreninden sinematik boss dövüşü ve ara sahne.", s: 0, tr: 0, kaynak: "Boss · 4K" },
    { id: "ghost-of-tsushima", yt: "IBdiLs2CviM", basla: 0, bitis: 46, sahne: "Tsushima — Samuray Düellosu", aciklama: "Kesintisiz katana çarpışması ve yorumsuz savaş oynanışı.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "dark-souls-iii", yt: "L9LxGZQPsHw", basla: 0, bitis: 16, sahne: "Dark Souls III — Boss Karşılaşması", aciklama: "Yorumsuz Dark Souls III zorlu boss dövüşü anı.", s: 0, tr: 0, kaynak: "Boss Oynanış" },
    { id: "doom-eternal", yt: "30ZwX4HeW_s", basla: 0, bitis: 41, sahne: "DOOM — Saf Hız ve Aksiyon", aciklama: "Yorumsuz yüksek tempolu FPS çatışma oynanışı.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "the-witcher-3-wild-hunt", yt: "mqcsjQveR5U", basla: 0, bitis: 37, sahne: "Geralt — Oyun İçi Ara Sahne", aciklama: "The Witcher 3'ün unutulmaz karakter diyaloglarından ara sahne.", s: 0, tr: 0, kaynak: "Ara Sahne" },
    { id: "red-dead-redemption-2", yt: "-N7535lXv9A", basla: 0, bitis: 24, sahne: "Dutch Van Der Linde — 4K Ara Sahne", aciklama: "Çetenin gerilim dolu anlarından 4K oyun içi ara sahne.", s: 0, tr: 0, kaynak: "Ara Sahne · 4K" },
    { id: "the-last-of-us-part-i", yt: "iMQxEKPXgNs", basla: 0, bitis: 21, sahne: "Sessiz Gizlilikten Yakın Dövüşe", aciklama: "Kesintisiz gizlilik ve aksiyon geçişi oynanış kesidi.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "elden-ring", yt: "1j_TPfxh5Og", basla: 0, bitis: 23, sahne: "Elden Ring — Boss Mücadelesi", aciklama: "Yorumsuz saf Elden Ring boss çatışması.", s: 0, tr: 0, kaynak: "Boss Oynanış" },
    { id: "dark-souls-iii", yt: "UpUnZLiCuwE", basla: 0, bitis: 21, sahne: "Lothric — Saf Savaş Oynanışı", aciklama: "Yorumsuz Dark Souls III yakın dövüş kesidi.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "cyberpunk-2077", yt: "Nd6fHusiyrk", basla: 0, bitis: 14, sahne: "Johnny Silverhand ve Songbird", aciklama: "Night City'den oyun içi sinematik ara sahne.", s: 0, tr: 0, kaynak: "Ara Sahne" },
    { id: "skyrim", yt: "r33fEX3jCGA", basla: 0, bitis: 14, sahne: "Ejderha Ateşi — Skyrim Oynanış", aciklama: "Gökyüzünden inen ejderha karşılaşması saf oynanış anı.", s: 0, tr: 0, kaynak: "Oynanış" },
    { id: "grand-theft-auto-v", yt: "vNb3vfph6xM", basla: 0, bitis: 19, sahne: "Los Santos — Oyun İçi Ara Sahne", aciklama: "GTA V'in kült oyun içi ara sahnelerinden biri.", s: 0, tr: 0, kaynak: "Ara Sahne" },
    { id: "sekiro-shadows-die-twice", yt: "EGBeQXIllH0", basla: 0, bitis: 58, sahne: "Sıfır Hata Boss Dövüşü", aciklama: "Yorumsuz, kusursuz zamanlamalı Sekiro boss oynanışı.", s: 0, tr: 0, kaynak: "Boss Oynanış" }
];

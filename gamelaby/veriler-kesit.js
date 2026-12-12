// veriler-kesit.js — GameLaby: Türkçe altyazılı öncelikli, filigransız
// ikonik oyun kesitleri (her gün 10 kesitlik Reels akışında tr: 1 önceliklidir).
// Tüm videolar YouTube'un resmi gömülü oynatıcısı üzerinden telif uyumlu akar.

var GUNUN_KESITLERI = [
    { id: "the-witcher-3-wild-hunt", yt: "i8ag_MXawVU", basla: 0, bitis: 58, sahne: "Priscilla'nın Şarkısı — Wolven Storm", aciklama: "Novigrad hanında herkesi susturan oyunun en duygusal sahnesi.", s: 0, tr: 1 },
    { id: "elden-ring", yt: "D_iqjI2p7F4", basla: 0, bitis: 55, sahne: "Malenia — Blade of Miquella", aciklama: "Milyonlarca oyuncuya ter döktüren efsanevi boss açılış sahnesi.", s: 0, tr: 0 },
    { id: "death-stranding", yt: "vCtJJf-MGpM", basla: 0, bitis: 58, sahne: "Don't Be So Serious — Açılış", aciklama: "Uçsuz bucaksız vadilerde müziğin girdiği sinematik giriş.", s: 0, tr: 1 },
    { id: "portal-2", yt: "9rmHN06CNAU", basla: 0, bitis: 41, sahne: "Cave Johnson — Limon Tiradı", aciklama: "Aperture Science kurucusunun efsanevi komik konuşması.", s: 0, tr: 1 },
    { id: "half-life-2", yt: "hAigabT1Hug", basla: 0, bitis: 58, sahne: "G-Man — Heart-to-Heart Monoloğu", aciklama: "Bilim kurgu oyun tarihinin en gizemli karakterinden tüyler ürperten konuşma.", s: 0, tr: 1 },
    { id: "god-of-war", yt: "EyoNAyRARkA", basla: 0, bitis: 58, sahne: "Kratos Kaos Kılıçlarını Geri Alıyor", aciklama: "Kratos'un geçmişiyle yüzleşip efsanevi silahına döndüğü an.", s: 1, sn: "Ana hikâye dönüm noktası", tr: 1 },
    { id: "red-dead-redemption-2", yt: "GFGj95pDDl0", basla: 0, bitis: 58, sahne: "Arthur Morgan — Son Yolculuk", aciklama: "Oyun tarihinin en duygusal ve unutulmaz final bölümü anlarından biri.", s: 1, sn: "Final bölümü spoiler'ı", tr: 1 },
    { id: "ghost-of-tsushima", yt: "kWnEAc9cNH4", basla: 0, bitis: 58, sahne: "Hayalet Duruşunun Doğuşu", aciklama: "Jin Sakai'nin düşmanlarına korku saldığı unutulmaz Yarikawa sahnesi.", s: 1, sn: "Hikâye dönüm noktası", tr: 1 },
    { id: "the-walking-dead", yt: "LvhoSdsAEJQ", basla: 0, bitis: 58, sahne: "Lee ve Clementine — Unutulmaz Veda", aciklama: "Oyun tarihinin en duygusal anlarından biri.", s: 1, sn: "Hikâye spoiler'ı", tr: 1 },
    { id: "red-dead-redemption-2", yt: "DiYABHKsaWc", basla: 0, bitis: 58, sahne: "Braithwaite Malikanesi Yürüyüşü", aciklama: "Van der Linde çetesinin yan yana malikaneye yürüdüğü sinematik an.", s: 0, tr: 0 },
    { id: "cyberpunk-2077", yt: "qIcTM8WXFjk", basla: 0, bitis: 58, sahne: "Wake Up Samurai — Johnny Silverhand", aciklama: "Keanu Reeves'in Johnny Silverhand olarak Night City'ye çağrısı.", s: 0, tr: 0 },
    { id: "the-last-of-us-part-i", yt: "9pYXpSiUUwI", basla: 0, bitis: 58, sahne: "Zürafa Sahnesi — Salt Lake City", aciklama: "Yıkılmış dünyanın ortasında Joel ve Ellie'nin sessizce gülümsediği an.", s: 0, tr: 0 },
    { id: "dark-souls-iii", yt: "vv_qryPwmig", basla: 0, bitis: 55, sahne: "Abyss Watchers — Boss Açılışı", aciklama: "Farron muhafızlarının tüyler ürperten giriş sahnesi.", s: 0, tr: 0 },
    { id: "bioshock", yt: "yiNgUEpVadk", basla: 0, bitis: 58, sahne: "Rapture'a İlk İniş", aciklama: "Okyanusun derinliklerindeki Art Deco şehrini ilk kez gördüğümüz an.", s: 0, tr: 0 },
    { id: "sekiro-shadows-die-twice", yt: "WEwFpaL6X3w", basla: 0, bitis: 58, sahne: "Sword Saint Isshin — Giriş", aciklama: "Tereddüt yenilgidir — FromSoftware tarihinin en saf kılıç düellosu.", s: 1, sn: "Final boss spoiler'ı", tr: 0 },
    { id: "bioshock", yt: "jtoPBHhYLMw", basla: 0, bitis: 58, sahne: "Would You Kindly? — Büyük Yüzleşme", aciklama: "Oyun tarihinin en sarsıcı ters köşesinin ortaya çıktığı an.", s: 1, sn: "Büyük hikâye ters köşesi", tr: 0 },
    { id: "skyrim", yt: "_WZCvQ5J3pk", basla: 0, bitis: 58, sahne: "Hey You, You're Finally Awake", aciklama: "Tüm oyuncuların ezbere bildiği efsanevi Skyrim açılış sahnesi.", s: 0, tr: 0 },
    { id: "doom-eternal", yt: "TuHs6UyjW18", basla: 0, bitis: 58, sahne: "Mars'ın Yüzeyinde Delik Açmak", aciklama: "BFG 10000 ile Mars'a ateş edilen saf aksiyon ve mizah dolu an.", s: 0, tr: 0 },
    { id: "resident-evil-2", yt: "xaayi-6vteM", basla: 0, bitis: 58, sahne: "Mr. X İlk Karşılaşma", aciklama: "Helikopter enkazını tek eliyle kaldırıp yürüyen o gerilim anı.", s: 0, tr: 0 },
    { id: "resident-evil-4-2023", yt: "bFc27V7BM7o", basla: 0, bitis: 58, sahne: "Leon — Bingo! Sahnesi", aciklama: "Kaotik köy baskınının ardından gelen ikonik replik.", s: 0, tr: 0 },
    { id: "hades", yt: "91t0ha9x0AE", basla: 0, bitis: 58, sahne: "Zagreus — Yeraltından Kaçış", aciklama: "Supergiant Games'in el çizimi animasyon şöleni sunan tanıtımı.", s: 0, tr: 0 },
    { id: "yakuza-0", yt: "eIed6j42Wx4", basla: 0, bitis: 58, sahne: "Goro Majima — Efsanevi Giriş", aciklama: "Kabare kulübünde müşteriye ders veren Majima'nın kült tanıtımı.", s: 0, tr: 0 }
];

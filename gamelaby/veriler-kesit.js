// veriler-kesit.js — GameLaby: Resmi yayincilar ve temiz 4K/HD kanallardan
// filigransiz, max 60 saniyelik (start/end) ikonik oyun kesitleri.
// Tum videolar YouTube'un resmi gomulu oynaticisi uzerinden telif uyumlu akar.

var GUNUN_KESITLERI = [
    { id: "red-dead-redemption-2", yt: "DiYABHKsaWc", basla: 20, bitis: 76, sahne: "Braithwaite Malikanesi Yürüyüşü", aciklama: "Van der Linde çetesinin yan yana malikaneye yürüdüğü sinematik an.", s: 0, tr: 0 },
    { id: "the-witcher-3-wild-hunt", yt: "sferp_9KHZM", basla: 25, bitis: 82, sahne: "Priscilla'nın Şarkısı — Wolven Storm", aciklama: "Novigrad hanında herkesi susturan oyunun en duygusal sahnesi.", s: 0, tr: 0 },
    { id: "cyberpunk-2077", yt: "qIcTM8WXFjk", basla: 195, bitis: 252, sahne: "Wake Up Samurai — Johnny Silverhand", aciklama: "Keanu Reeves'in Johnny Silverhand olarak Night City'ye çağrısı.", s: 0, tr: 0 },
    { id: "elden-ring", yt: "D_iqjI2p7F4", basla: 0, bitis: 55, sahne: "Malenia — Blade of Miquella", aciklama: "Milyonlarca oyuncuya ter döktüren efsanevi boss açılış sahnesi.", s: 0, tr: 0 },
    { id: "god-of-war", yt: "HR9TzSFZ_-E", basla: 345, bitis: 402, sahne: "Kratos Kaos Kılıçlarını Geri Alıyor", aciklama: "Kratos'un geçmişiyle yüzleşip efsanevi silahına döndüğü an.", s: 1, sn: "Ana hikâye dönüm noktası", tr: 0 },
    { id: "the-last-of-us-part-i", yt: "9pYXpSiUUwI", basla: 120, bitis: 176, sahne: "Zürafa Sahnesi — Salt Lake City", aciklama: "Yıkılmış dünyanın ortasında Joel ve Ellie'nin sessizce gülümsediği an.", s: 0, tr: 0 },
    { id: "red-dead-redemption-2", yt: "sr3Py72dLQg", basla: 45, bitis: 102, sahne: "Arthur Morgan — Son Yolculuk", aciklama: "Oyun tarihinin en duygusal ve unutulmaz final bölümü anlarından biri.", s: 1, sn: "Final bölümü spoiler'ı", tr: 0 },
    { id: "dark-souls-iii", yt: "vv_qryPwmig", basla: 0, bitis: 55, sahne: "Abyss Watchers — Boss Açılışı", aciklama: "Farron muhafızlarının tüyler ürperten giriş sahnesi.", s: 0, tr: 0 },
    { id: "bioshock", yt: "yiNgUEpVadk", basla: 45, bitis: 102, sahne: "Rapture'a İlk İniş", aciklama: "Okyanusun derinliklerindeki Art Deco şehrini ilk kez gördüğümüz an.", s: 0, tr: 0 },
    { id: "sekiro-shadows-die-twice", yt: "WEwFpaL6X3w", basla: 10, bitis: 65, sahne: "Sword Saint Isshin — Giriş", aciklama: "Tereddüt yenilgidir — FromSoftware tarihinin en saf kılıç düellosu.", s: 1, sn: "Final boss spoiler'ı", tr: 0 },
    { id: "bioshock", yt: "jtoPBHhYLMw", basla: 115, bitis: 172, sahne: "Would You Kindly? — Büyük Yüzleşme", aciklama: "Oyun tarihinin en sarsıcı ters köşesinin ortaya çıktığı an.", s: 1, sn: "Büyük hikâye ters köşesi", tr: 0 },
    { id: "portal-2", yt: "NvpLXysbWsU", basla: 155, bitis: 210, sahne: "Cave Johnson — Limon Tiradı", aciklama: "Aperture Science kurucusunun efsanevi komik konuşması.", s: 0, tr: 0 },
    { id: "half-life-2", yt: "7HBwxbWVb-M", basla: 4, bitis: 60, sahne: "G-Man — Uyan Bay Freeman", aciklama: "Bilim kurgu oyun tarihinin en gizemli açılış monoloğu.", s: 0, tr: 0 },
    { id: "skyrim", yt: "_WZCvQ5J3pk", basla: 8, bitis: 65, sahne: "Hey You, You're Finally Awake", aciklama: "Tüm oyuncuların ezbere bildiği efsanevi Skyrim açılış sahnesi.", s: 0, tr: 0 },
    { id: "ghost-of-tsushima", yt: "OP_fqYz-a4M", basla: 60, bitis: 118, sahne: "Hayalet Duruşunun Doğuşu", aciklama: "Jin Sakai'nin düşmanlarına korku saldığı unutulmaz Yarikawa sahnesi.", s: 1, sn: "Hikâye dönüm noktası", tr: 0 },
    { id: "doom-eternal", yt: "TuHs6UyjW18", basla: 30, bitis: 88, sahne: "Mars'ın Yüzeyinde Delik Açmak", aciklama: "BFG 10000 ile Mars'a ateş edilen saf aksiyon ve mizah dolu an.", s: 0, tr: 0 },
    { id: "resident-evil-2", yt: "xaayi-6vteM", basla: 5, bitis: 62, sahne: "Mr. X İlk Karşılaşma", aciklama: "Helikopter enkazını tek eliyle kaldırıp yürüyen o gerilim anı.", s: 0, tr: 0 },
    { id: "resident-evil-4-2023", yt: "bFc27V7BM7o", basla: 35, bitis: 92, sahne: "Leon — Bingo! Sahnesi", aciklama: "Kaotik köy baskınının ardından gelen ikonik replik.", s: 0, tr: 0 },
    { id: "death-stranding", yt: "D7CRk7OMC4Q", basla: 40, bitis: 98, sahne: "Don't Be So Serious — Açılış", aciklama: "Uçsuz bucaksız vadilerde müziğin girdiği sinematik giriş.", s: 0, tr: 0 },
    { id: "hades", yt: "91t0ha9x0AE", basla: 15, bitis: 72, sahne: "Zagreus — Yeraltından Kaçış", aciklama: "Supergiant Games'in el çizimi animasyon şöleni sunan tanıtımı.", s: 0, tr: 0 },
    { id: "the-walking-dead", yt: "nMu_f9EqJXM", basla: 120, bitis: 176, sahne: "Lee ve Clementine — Final Vedası", aciklama: "Oyun tarihinin en duygusal vedalarından biri.", s: 1, sn: "1. sezon final spoiler'ı", tr: 0 },
    { id: "yakuza-0", yt: "eIed6j42Wx4", basla: 200, bitis: 258, sahne: "Goro Majima — Efsanevi Giriş", aciklama: "Kabare kulübünde müşteriye ders veren Majima'nın kült tanıtımı.", s: 0, tr: 0 }
];

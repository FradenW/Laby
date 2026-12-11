// veriler-kesit.js — GameLaby: Arsivdeki oyunlardan ikonik sahne kesitleri.
// Tum YouTube kimlikleri gomulebilirlik (embed) acisindan dogrulanmistir.
// s: 1 -> sahne spoiler icerir (izlemeden once spoiler kapisi cikar).
// tr: 1 -> videoda Turkce altyazi/ses gomulu; 0 -> YouTube TR altyazi acik acilir.

var GUNUN_KESITLERI = [
    { id: "red-dead-redemption-2", yt: "I8OWQDHEA0M", sahne: "Braithwaite Malikanesi Yürüyüşü", aciklama: "Van der Linde çetesinin yan yana malikaneye yürüdüğü, oyun tarihinin en sinematik anlarından biri.", s: 0, tr: 0 },
    { id: "god-of-war", yt: "EyoNAyRARkA", sahne: "Kratos Kaos Kılıçlarını Geri Alıyor", aciklama: "Kratos'un geçmişinden kaçmayı bırakıp döşemelerin altından efsanevi kılıçlarını çıkardığı an.", s: 1, sn: "Ana hikâye dönüm noktası", tr: 1 },
    { id: "the-witcher-3-wild-hunt", yt: "vTXcdyXqFtE", sahne: "Priscilla'nın Şarkısı — Wolven Storm", aciklama: "Novigrad hanında tüm müdavimleri susturan, oyunun en duygusal müzikal sahnesi.", s: 0, tr: 1 },
    { id: "cyberpunk-2077", yt: "qIcTM8WXFjk", sahne: "Wake Up Samurai — Johnny Silverhand", aciklama: "Keanu Reeves'in Johnny Silverhand olarak Night City'yi yakmaya çağırdığı ikonik an.", s: 0, tr: 0 },
    { id: "red-dead-redemption-2", yt: "GFGj95pDDl0", sahne: "Arthur Morgan — Son Yolculuk", aciklama: "Arthur'un geçmişiyle yüzleşerek kampa döndüğü, oyuncuları gözyaşlarına boğan unutulmaz at sürüşü.", s: 1, sn: "Final bölümü spoiler'ı", tr: 1 },
    { id: "elden-ring", yt: "epQZqzJRAfE", sahne: "Malenia — Blade of Miquella", aciklama: "\"I am Malenia, Blade of Miquella\" sözleriyle milyonlarca oyuncuya ter döktüren efsanevi boss sahnesi.", s: 0, tr: 0 },
    { id: "detroit-become-human", yt: "8_lugfVW5tw", sahne: "28 Bıçak Darbesi — Connor Sorgusu", aciklama: "Connor'ın android sorgusunda masaya vurup gerilimi patlattığı kült sahne.", s: 0, tr: 1 },
    { id: "bioshock", yt: "yiNgUEpVadk", sahne: "Rapture'a İlk İniş — Deniz Feneri", aciklama: "Andrew Ryan'ın sesi eşliğinde okyanusun derinliklerindeki Art Deco şehrini ilk kez gördüğümüz an.", s: 0, tr: 0 },
    { id: "portal-2", yt: "9rmHN06CNAU", sahne: "Cave Johnson — Limon Tiradı", aciklama: "\"Hayat sana limon verirse limonata yapma!\" — Oyun tarihinin en komik monoloğu.", s: 0, tr: 1 },
    { id: "the-last-of-us-part-i", yt: "9pYXpSiUUwI", sahne: "Zürafa Sahnesi — Salt Lake City", aciklama: "Yıkılmış dünyanın ortasında Joel ve Ellie'nin her şeyi unutup sessizce gülümsediği büyülü an.", s: 0, tr: 0 },
    { id: "grand-theft-auto-v", yt: "8-2EsT2scAQ", sahne: "Lamar'ın Efsanevi Repliği", aciklama: "Oyun dünyasının en çok paylaşılan ve kültleşmiş sokak diyaloğu.", s: 0, tr: 1 },
    { id: "bioshock", yt: "jtoPBHhYLMw", sahne: "Would You Kindly? — Büyük Yüzleşme", aciklama: "Oyun tarihinin en sarsıcı ters köşesinin ortaya çıktığı Andrew Ryan ofis sahnesi.", s: 1, sn: "Büyük hikâye ters köşesi", tr: 0 },
    { id: "half-life-2", yt: "P5pTzrQ4Iuc", sahne: "G-Man Açılış Monoloğu — Uyan Bay Freeman", aciklama: "\"Wake up and smell the ashes\" — Bilim kurgu oyun tarihinin en gizemli açılış sahnesi.", s: 0, tr: 1 },
    { id: "sekiro-shadows-die-twice", yt: "tcUjSYxi2gc", sahne: "Sword Saint Isshin — Final Düellosu", aciklama: "\"Tereddüt yenilgidir!\" — FromSoftware tarihinin en saf kılıç ustalığı testi.", s: 1, sn: "Final boss sahnesi", tr: 0 },
    { id: "skyrim", yt: "_WZCvQ5J3pk", sahne: "Hey You, You're Finally Awake", aciklama: "At arabasında gözlerimizi açtığımız, tüm internetin ezbere bildiği efsanevi Skyrim başlangıcı.", s: 0, tr: 0 },
    { id: "dark-souls-iii", yt: "rEelCAer3Q0", sahne: "Abyss Watchers — Boss Açılışı", aciklama: "Kendi aralarında sonsuz bir savaş veren Farron muhafızlarının tüyler ürperten giriş sahnesi.", s: 0, tr: 0 },
    { id: "doom-eternal", yt: "1MZbLOYtM2Y", sahne: "Mars'ın Yüzeyinde Delik Açmak", aciklama: "BFG 10000 ile Mars'a ateş edilen, saf aksiyon ve mizah dolu efsanevi Doom Slayer sahnesi.", s: 0, tr: 0 },
    { id: "ghost-of-tsushima", yt: "9iMzVryFzF8", sahne: "Jin Sakai — Hayalet Duruşunun Doğuşu", aciklama: "Onur kurallarını geride bırakan Jin'in düşmanlarına korku saldığı unutulmaz sahne.", s: 1, sn: "Hikâye dönüm noktası", tr: 0 },
    { id: "death-stranding", yt: "sSwG4gBMVg4", sahne: "Low Roar — Don't Be So Serious", aciklama: "Uçsuz bucaksız vadilerde müziğin girdiği, tüyleri diken diken eden sinematik giriş.", s: 0, tr: 0 },
    { id: "resident-evil-2", yt: "9I66d6Bt86A", sahne: "Mr. X'in İlk Ortaya Çıkışı", aciklama: "Helikopter enkazını tek eliyle kaldırıp ağır adımlarla üzerimize yürüyen o gerilim anı.", s: 0, tr: 0 },
    { id: "resident-evil-4-2023", yt: "bFc27V7BM7o", sahne: "Köy Meydanı Çan Sahnesi — Bingo!", aciklama: "Leon'un kaotik köy baskınından sağ çıkıp ikonik \"Bingo?\" repliğini attığı an.", s: 0, tr: 0 },
    { id: "alien-isolation", yt: "ATlWtenB0XU", sahne: "Xenomorph'la İlk Karşılaşma", aciklama: "Sevastopol istasyonunda karanlık koridordan aşağı süzülen Xenomorph'un saf korku anı.", s: 0, tr: 0 },
    { id: "devil-may-cry-5", yt: "kX-ACLNgLLo", sahne: "Dante ve Vergil — Efsanevi Yüzleşme", aciklama: "İki kardeşin kılıçlarını çarpıştırdığı stil ve adrenalin dolu an.", s: 1, sn: "Final bölümü spoiler'ı", tr: 0 },
    { id: "hades", yt: "91t0ha9x0AE", sahne: "Zagreus — Yeraltından Kaçış", aciklama: "Supergiant Games'in el çizimi animasyon şöleni sunan ikonik Hades tanıtım sahnesi.", s: 0, tr: 0 },
    { id: "the-walking-dead", yt: "nMu_f9EqJXM", sahne: "Lee ve Clementine — Final Vedası", aciklama: "Oyun tarihinin en duygusal vedalarından biri: Lee'nin Clementine'a son öğütleri.", s: 1, sn: "1. sezon final spoiler'ı", tr: 0 },
    { id: "yakuza-0", yt: "0fkggnow9W0", sahne: "Goro Majima — Efsanevi Giriş Sahnesi", aciklama: "Kabare kulübünde müşteriye unutamayacağı bir ders veren Majima'nın ikonik tanıtımı.", s: 0, tr: 0 },
    { id: "hollow-knight", yt: "xP1UKDwHDzw", sahne: "City of Tears — Yağmur Altında", aciklama: "Sürekli yağan yağmuru izleyen Quirrel ile bankta oturulan, bağımsız oyunların en huzurlu anı.", s: 0, tr: 0 },
    { id: "half-life-alyx", yt: "GuiwsUWp3Kg", sahne: "Jeff — Nefesini Tuttuğun Bölüm", aciklama: "Yalnızca sese tepki veren kör yaratık Jeff ile VR tarihinin en gerilimli anı.", s: 0, tr: 0 }
];

// veriler-kesit.js — GameLaby: Arsivdeki oyunlardan dikey (9:16), max 1 dk ikonik Reels kesitleri.
// Tum YouTube Shorts kimlikleri dikey format + gomulebilirlik acisindan dogrulanmistir.
// s: 1 -> sahne spoiler icerir (onaylanana kadar video, baslik ve aciklama gizlenir).

var GUNUN_KESITLERI = [
    { id: "red-dead-redemption-2", yt: "NgZnpLXXpvM", sahne: "Braithwaite Malikanesi Baskını", aciklama: "Van der Linde çetesinin sinema tadındaki efsanevi yürüyüşü.", s: 0, tr: 1 },
    { id: "god-of-war", yt: "HKB-1uW8Ipk", sahne: "Kratos ve Atreus — Spartalı Dersi", aciklama: "Baba ve oğul arasındaki unutulmaz yüzleşme.", s: 0, tr: 1 },
    { id: "grand-theft-auto-v", yt: "jVaLFxeczC4", sahne: "Franklin ve Lamar — Kült Diyalog", aciklama: "Oyun dünyasının en çok paylaşılan efsane sokak sahnesi.", s: 0, tr: 1 },
    { id: "elden-ring", yt: "cfzCxlukEls", sahne: "I Am Malenia, Blade of Miquella", aciklama: "Milyonlarca oyuncuya ter döktüren efsanevi boss açılışı.", s: 0, tr: 0 },
    { id: "the-witcher-3-wild-hunt", yt: "4Kft8KfQWfM", sahne: "Geralt ve Yennefer", aciklama: "Rivyalı Geralt'ın ince mizahıyla akıllara kazınan sahne.", s: 0, tr: 1 },
    { id: "cyberpunk-2077", yt: "LNZjlqUCfzk", sahne: "Johnny Silverhand Geri Döndü", aciklama: "Night City'de Johnny Silverhand'in ikonik çıkışı.", s: 0, tr: 1 },
    { id: "red-dead-redemption-2", yt: "PF0L6rrmkHE", sahne: "Arthur Morgan — Unutulmaz An", aciklama: "Oyun tarihinin en duygusal karakter yolculuğundan bir kesit.", s: 1, sn: "Hikâye spoiler'ı", tr: 1 },
    { id: "detroit-become-human", yt: "vXekAguBBEM", sahne: "28 Bıçak Darbesi — Connor", aciklama: "Android sorgusunda gerilimin zirveye çıktığı kült sahne.", s: 0, tr: 0 },
    { id: "half-life-2", yt: "QGXB4vXCmBE", sahne: "G-Man — Uyan Bay Freeman", aciklama: "Bilim kurgu oyun tarihinin en gizemli açılış monoloğu.", s: 0, tr: 1 },
    { id: "skyrim", yt: "OaZFNMNIcEg", sahne: "Hey You, You're Finally Awake", aciklama: "Tüm oyuncuların ezbere bildiği efsanevi Skyrim açılışı.", s: 0, tr: 0 },
    { id: "sekiro-shadows-die-twice", yt: "-yWJBEhNSs4", sahne: "Tereddüt Yenilgidir!", aciklama: "FromSoftware tarihinin en saf kılıç düellosu.", s: 1, sn: "Final boss spoiler'ı", tr: 0 },
    { id: "portal-2", yt: "dHaPARomGEI", sahne: "Cave Johnson — Limon Tiradı", aciklama: "Aperture Science kurucusunun efsanevi komik konuşması.", s: 0, tr: 0 },
    { id: "bioshock", yt: "cPfSsb6Q4P8", sahne: "Would You Kindly?", aciklama: "Oyun tarihinin en sarsıcı ters köşe anı.", s: 1, sn: "Büyük hikâye ters köşesi", tr: 0 },
    { id: "ghost-of-tsushima", yt: "_lg3M2SVgJk", sahne: "Hayalet Duruşunun Doğuşu", aciklama: "Samuray onurundan Hayalet efsanesine geçiş anı.", s: 1, sn: "Hikâye dönüm noktası", tr: 0 },
    { id: "doom-eternal", yt: "uWYqWzHGoBg", sahne: "Mars'ın Yüzeyinde Delik Açmak", aciklama: "BFG 10000 ile saf aksiyon ve adrenalin anı.", s: 0, tr: 0 },
    { id: "resident-evil-4-2023", yt: "YaR8eCXSsWA", sahne: "Leon — Bingo!", aciklama: "Kaotik köy baskınının ardından gelen ikonik replik.", s: 0, tr: 0 },
    { id: "resident-evil-2", yt: "vpziD6MHvXk", sahne: "Mr. X İlk Karşılaşma", aciklama: "Ağır adımlarla üzerimize yürüyen o gerilim anı.", s: 0, tr: 0 },
    { id: "devil-may-cry-5", yt: "Y99R98uKC54", sahne: "Vergil — Bury The Light", aciklama: "Stil ve hız dolu efsanevi Vergil anı.", s: 1, sn: "Final bölümü spoiler'ı", tr: 0 },
    { id: "dark-souls-iii", yt: "5UadRWyQVJg", sahne: "Abyss Watchers Girişi", aciklama: "Farron muhafızlarının tüyler ürperten boss açılışı.", s: 0, tr: 0 },
    { id: "baldurs-gate-3", yt: "NrmqjlMw70I", sahne: "Baldur's Gate 3 — Unutulmaz An", aciklama: "Seçimlerin her şeyi değiştirdiği RYO başyapıtından kısa kesit.", s: 0, tr: 0 },
    { id: "the-walking-dead", yt: "mC67n_YMgfY", sahne: "Lee ve Clementine", aciklama: "Oyun tarihinin en duygusal hikâyelerinden unutulmaz kesit.", s: 1, sn: "Hikâye final spoiler'ı", tr: 1 },
    { id: "yakuza-0", yt: "Qov7lDEOcgo", sahne: "Goro Majima Giriş Sahnesi", aciklama: "Yakuza evreninin en sevilen karakterinden kült tanıtım.", s: 0, tr: 0 }
];

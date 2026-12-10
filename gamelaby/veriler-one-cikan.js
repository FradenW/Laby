// veriler-one-cikan.js - GameLaby (OTOMATIK URETILDI)
//
// BU DOSYA ELLE DUZENLENMEZ. Kaynagi _oyun_kaynak.js + _veri_uret.js'tir;
// yeniden uretmek icin: node _veri_uret.js
// One cikan gelistiriciler (ana sayfa seridi).
// Uretim: 2026-11-11 04:32 | 110 oyun

const ONE_CIKAN_OYUNCULAR = [
    {"ad":"Valve","url":"profil.html?isim=Valve","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Valve%20logo.svg?width=400","filmSayisi":10},
    {"ad":"Bethesda Game Studios","url":"profil.html?isim=Bethesda%20Game%20Studios","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Bethesda%20Game%20Studios%20logo.svg?width=400","filmSayisi":4},
    {"ad":"CAPCOM Co., Ltd.","url":"profil.html?isim=CAPCOM%20Co.%2C%20Ltd.","resim":null,"filmSayisi":4},
    {"ad":"FromSoftware","url":"profil.html?isim=FromSoftware","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Fromsoftware%20logo.svg?width=400","filmSayisi":4},
    {"ad":"Paradox Development Studio","url":"profil.html?isim=Paradox%20Development%20Studio","resim":"resimler/studyo/paradox-development-studio.svg","filmSayisi":4},
    {"ad":"Firaxis Games","url":"profil.html?isim=Firaxis%20Games","resim":"resimler/studyo/firaxis-games.svg","filmSayisi":3},
    {"ad":"Arkane Studios","url":"profil.html?isim=Arkane%20Studios","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Arkane%20Studios%20Logo%202020.svg?width=400","filmSayisi":2},
    {"ad":"BioWare","url":"profil.html?isim=BioWare","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/BioWare%202018.svg?width=400","filmSayisi":2},
    {"ad":"CD PROJEKT RED","url":"profil.html?isim=CD%20PROJEKT%20RED","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Cdprojectred-logo.svg?width=400","filmSayisi":2},
    {"ad":"Frictional Games","url":"profil.html?isim=Frictional%20Games","resim":"resimler/studyo/frictional-games.svg","filmSayisi":2},
    {"ad":"Irrational Games","url":"profil.html?isim=Irrational%20Games","resim":"resimler/studyo/irrational-games.svg","filmSayisi":2},
    {"ad":"id Software","url":"profil.html?isim=id%20Software","resim":"resimler/studyo/id-software.svg","filmSayisi":2},
    {"ad":"Larian Studios","url":"profil.html?isim=Larian%20Studios","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/LarianStudiosLogo.png?width=400","filmSayisi":2},
    {"ad":"Lucas Pope","url":"profil.html?isim=Lucas%20Pope","resim":"resimler/studyo/lucas-pope.svg","filmSayisi":2},
    {"ad":"Nixxes Software","url":"profil.html?isim=Nixxes%20Software","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Nixxes%20Software%20logo.webp?width=400","filmSayisi":2},
    {"ad":"Obsidian Entertainment","url":"profil.html?isim=Obsidian%20Entertainment","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Obsidian%20Entertainment%20black.svg?width=400","filmSayisi":2},
    {"ad":"Playdead","url":"profil.html?isim=Playdead","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Playdead%20logo.gif?width=400","filmSayisi":2},
    {"ad":"Square Enix","url":"profil.html?isim=Square%20Enix","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Square%20Enix%20logo.svg?width=400","filmSayisi":2},
    {"ad":"11 bit studios","url":"profil.html?isim=11%20bit%20studios","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/11%20Bit%20Studios.png?width=400","filmSayisi":1},
    {"ad":"2K Australia","url":"profil.html?isim=2K%20Australia","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/2K%20Australia%20Logo.svg?width=400","filmSayisi":1},
    {"ad":"2K Boston","url":"profil.html?isim=2K%20Boston","resim":"resimler/studyo/2k-boston.svg","filmSayisi":1},
    {"ad":"4A Games","url":"profil.html?isim=4A%20Games","resim":"resimler/studyo/4a-games.svg","filmSayisi":1},
    {"ad":"ATLUS","url":"profil.html?isim=ATLUS","resim":"https://commons.wikimedia.org/wiki/Special:FilePath/Atlus%20logo%20(2014).svg?width=400","filmSayisi":1},
    {"ad":"Beamdog","url":"profil.html?isim=Beamdog","resim":"resimler/studyo/beamdog.svg","filmSayisi":1}
];

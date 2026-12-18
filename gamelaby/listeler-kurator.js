// listeler-kurator.js — GameLaby Popüler Listeler (dinamik kural tabanlı)
//
// Tüm listeler kütüphanedeki (veriler-liste.js / veriler.js) oyunlara kural
// tabanlı uygulanır: yeni bir oyun eklendiğinde uygun tüm serilere ve tür
// listelerine ANINDA kendiliğinden dahil olur.

(function (kok) {
    'use strict';

    function filmlerAl() {
        if (typeof FILM_KUTUPHANESI === 'undefined') return [];
        return FILM_KUTUPHANESI;
    }

    // "86" -> 86 ; "8.6" -> 86 (hem 0-100 hem olası 0-10 ölçeğini destekler)
    function puanCevir(deger) {
        var n = parseFloat(deger);
        if (!Number.isFinite(n)) return null;
        return n <= 10 ? n * 10 : n;
    }

    // Marka simgeleri (™®©), kıvrık kesme işaretleri (’`) ve ayraçları temizler;
    // böylece "Assassin’s Creed® Unity" ve "Assassin's Creed™ II" birebir eşleşir.
    function norm(s) {
        return String(s || '')
            .toLowerCase()
            .replace(/[™®©]/g, '')
            .replace(/[’'`´]/g, "'")
            .replace(/[:\-—–_\/]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function adEsles(f, re) {
        return re.test(norm(f.ad)) || re.test(String(f.id || '').replace(/-/g, ' '));
    }

    function turVar(f, tur) {
        var t = f.turler || [];
        for (var i = 0; i < t.length; i++) {
            if (t[i] === tur) return true;
        }
        return false;
    }

    function temaVar(f, tema) {
        var t = f.temalar || [];
        var aranan = tema.toLowerCase();
        for (var i = 0; i < t.length; i++) {
            if (String(t[i] || '').toLowerCase() === aranan) return true;
        }
        return false;
    }

    function studyoEsles(f, re) {
        return re.test(norm(f.yonetmen_adi)) || re.test(norm(f.oyuncular));
    }

    // Ağırlıklı kalite skoru (Bayesian): 1.000 oylu niş %99 oyunların
    // RDR2, Elden Ring, Witcher 3, Baldur's Gate 3 gibi devlerin önüne
    // geçmesini engeller.
    function agirlikliPuan(f) {
        var p = puanCevir(f.imdb);
        if (p === null) return -1;
        // Metacritic puanlı temel klasikler (imdb_oy null) yüksek güvenilirlik alır
        var v = (f.imdb_oy && f.imdb_oy > 0) ? f.imdb_oy : 220000;
        var m = 25000;
        var c = 76;
        return (v / (v + m)) * p + (m / (v + m)) * c;
    }

    function puanSirala(a, b) {
        var wb = agirlikliPuan(b);
        var wa = agirlikliPuan(a);
        if (wb !== wa) return wb - wa;
        return (b.imdb_oy || 0) - (a.imdb_oy || 0) || (b.yil || 0) - (a.yil || 0);
    }

    function yilSiralaArtan(a, b) {
        var ya = a.yil || 9999;
        var yb = b.yil || 9999;
        if (ya !== yb) return ya - yb;
        return puanSirala(a, b);
    }

    function yilSiralaAzalan(a, b) {
        var ya = a.yil || 0;
        var yb = b.yil || 0;
        if (ya !== yb) return yb - ya;
        return puanSirala(a, b);
    }

    var TANIMLAR = [
        // ══ ÖNE ÇIKAN ZİRVE & SERİLER (Ana Sayfa Vitrini) ══════════════════
        {
            id: 'imdb-zirve',
            ad: 'Oyun Zirvesi (90+)',
            aciklama: 'Kütüphanedeki en yüksek puanlı başyapıt oyunlar.',
            ikon: 'yildiz',
            renk: '#f5c518',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return p !== null && p >= 90;
            },
            sirala: puanSirala,
            enCok: 500,
        },
        {
            id: 'gta-serisi',
            ad: 'Grand Theft Auto (GTA) Serisi',
            aciklama: 'Liberty City’den Los Santos’a tüm GTA klasikleri.',
            ikon: 'kupa',
            renk: '#ff9f1c',
            sec: function (f) { return adEsles(f, /\bgrand theft auto\b|\bgta\b/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'assassins-creed',
            ad: "Assassin's Creed Serisi",
            aciklama: 'Suikastçı Kardeşliği’nin çağlar boyu süren tüm oyunları.',
            ikon: 'pusula',
            renk: '#d94848',
            sec: function (f) { return adEsles(f, /assassin'?s?\s*creed/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'star-wars',
            ad: 'Star Wars Evreni',
            aciklama: 'Uzak, çok uzak bir galakside geçen tüm Star Wars oyunları.',
            ikon: 'girdap',
            renk: '#ffe81f',
            sec: function (f) { return adEsles(f, /\bstar wars\b|knights of the old republic|\bkotor\b|jedi fallen order|jedi survivor/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'marvel',
            ad: 'Marvel Evreni',
            aciklama: 'Spider-Man’den Guardians of the Galaxy’ye tüm Marvel yapımları.',
            ikon: 'maske',
            renk: '#e23636',
            sec: function (f) {
                var n = norm(f.ad);
                if (/blade runner|logan's run/.test(n)) return false;
                return /\bmarvel\b|spider man|guardians of the galaxy|midnight suns|\bavengers\b|deadpool|wolverine|iron man|x men|fantastic four|lego marvel/.test(n);
            },
            sirala: yilSiralaAzalan,
            enCok: 200,
        },
        {
            id: 'souls-evreni',
            ad: 'FromSoftware & Souls Evreni',
            aciklama: 'Dark Souls, Elden Ring, Sekiro ve en zorlu Souls oyunları.',
            ikon: 'alev',
            renk: '#e87a35',
            sec: function (f) {
                return temaVar(f, '#Souls') ||
                    studyoEsles(f, /fromsoftware/) ||
                    adEsles(f, /dark souls|elden ring|sekiro|armored core|lies of p|nioh|black myth wukong|lords of the fallen|mortal shell|blasphemous|hollow knight|remnant|salt and sanctuary|another crab/);
            },
            sirala: puanSirala,
            enCok: 250,
        },

        // ══ EFSANE OYUN SERİLERİ & EVRENLER ════════════════════════════════
        {
            id: 'dc',
            ad: 'DC & Batman Evreni',
            aciklama: 'Gotham gecelerinden Justice League’e DC evreni oyunları.',
            ikon: 'maske',
            renk: '#0476f2',
            sec: function (f) { return adEsles(f, /\bbatman\b|injustice|gotham knights|suicide squad|lego dc|justice league|superman|watchmen/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'resident-evil',
            ad: 'Resident Evil Serisi',
            aciklama: 'Raccoon City’den karanlık köylere hayatta kalma korku efsanesi.',
            ikon: 'uyari',
            renk: '#c92a2a',
            sec: function (f) { return adEsles(f, /resident evil|biohazard/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'call-of-duty',
            ad: 'Call of Duty Serisi',
            aciklama: 'Modern Warfare, Black Ops ve klasik cephe görevleri.',
            ikon: 'alev',
            renk: '#52b788',
            sec: function (f) { return adEsles(f, /call of duty/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'battlefield',
            ad: 'Battlefield Serisi',
            aciklama: 'Devasa haritalarda araçlı ve yıkılabilir cephe savaşları.',
            ikon: 'uyari',
            renk: '#3b82f6',
            sec: function (f) { return adEsles(f, /\bbattlefield\b/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'playstation-efsaneleri',
            ad: 'PlayStation PC Efsaneleri',
            aciklama: 'God of War, The Last of Us, Uncharted, Ghost of Tsushima ve daha fazlası.',
            ikon: 'kupa',
            renk: '#2563eb',
            sec: function (f) {
                return studyoEsles(f, /playstation publishing|santa monica studio|naughty dog|insomniac games|sucker punch|guerrilla games|housemarque|bend studio/) ||
                    adEsles(f, /god of war|the last of us|uncharted|ghost of tsushima|horizon zero dawn|horizon forbidden west|days gone|returnal|ratchet and clank|helldivers|sackboy|until dawn/);
            },
            sirala: puanSirala,
            enCok: 200,
        },
        {
            id: 'rockstar-klasikleri',
            ad: 'Rockstar Games Efsaneleri',
            aciklama: 'GTA, Red Dead Redemption, Max Payne, L.A. Noire ve Bully.',
            ikon: 'yildiz',
            renk: '#f59e0b',
            sec: function (f) {
                return studyoEsles(f, /rockstar/) || adEsles(f, /grand theft auto|red dead|max payne|l\.?a\.? noire|\bbully\b/);
            },
            sirala: yilSiralaAzalan,
            enCok: 200,
        },
        {
            id: 'valve-klasikleri',
            ad: 'Valve Klasikleri',
            aciklama: 'Half-Life, Portal, Counter-Strike, Left 4 Dead, Team Fortress ve Dota.',
            ikon: 'parilti',
            renk: '#ef4444',
            sec: function (f) {
                return studyoEsles(f, /^valve$|\bvalve\b/) || adEsles(f, /half life|portal|left 4 dead|counter strike|team fortress|dota 2|black mesa/);
            },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'witcher-cdpr',
            ad: 'The Witcher & Cyberpunk Evreni',
            aciklama: 'CD PROJEKT RED’in fantastik ve siberpunk başyapıtları.',
            ikon: 'alev',
            renk: '#dc2626',
            sec: function (f) {
                return studyoEsles(f, /cd projekt/) || adEsles(f, /the witcher|cyberpunk 2077|gwent|thronebreaker/);
            },
            sirala: yilSiralaArtan,
            enCok: 100,
        },
        {
            id: 'fallout-elder-scrolls',
            ad: 'Bethesda: Fallout & Elder Scrolls',
            aciklama: 'Skyrim, Oblivion, Morrowind, Fallout, DOOM, Dishonored ve Starfield.',
            ikon: 'pusula',
            renk: '#eab308',
            sec: function (f) {
                return studyoEsles(f, /bethesda/) || adEsles(f, /\bfallout\b|elder scrolls|skyrim|oblivion|morrowind|starfield|dishonored|\bdoom\b|wolfenstein|\bquake\b/);
            },
            sirala: puanSirala,
            enCok: 200,
        },
        {
            id: 'final-fantasy',
            ad: 'Final Fantasy Serisi',
            aciklama: 'Japon RPG tarihinin en köklü ve görkemli destanı.',
            ikon: 'parilti',
            renk: '#38bdf8',
            sec: function (f) { return adEsles(f, /final fantasy/); },
            sirala: yilSiralaArtan,
            enCok: 200,
        },
        {
            id: 'yakuza-persona',
            ad: 'Yakuza, Persona & Japon RPG Zirvesi',
            aciklama: 'Like a Dragon, Persona, Shin Megami Tensei, NieR ve Dragon Quest.',
            ikon: 'yildiz',
            renk: '#ec4899',
            sec: function (f) {
                return adEsles(f, /\byakuza\b|like a dragon|\bjudgment\b|\bpersona\b|shin megami tensei|metaphor refantazio|dragon quest|\bnier\b|octopath|tales of|chrono trigger|monster hunter|devil may cry/);
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'far-cry',
            ad: 'Far Cry Serisi',
            aciklama: 'Tropikal adalardan Himalayalara açık dünya nişancı kaosu.',
            ikon: 'pusula',
            renk: '#f97316',
            sec: function (f) { return adEsles(f, /far cry/); },
            sirala: yilSiralaArtan,
            enCok: 100,
        },
        {
            id: 'tomb-raider',
            ad: 'Tomb Raider Serisi',
            aciklama: 'Lara Croft’un antik tapınaklar ve gizemlerle dolu maceraları.',
            ikon: 'pusula',
            renk: '#14b8a6',
            sec: function (f) { return adEsles(f, /tomb raider|lara croft/); },
            sirala: yilSiralaArtan,
            enCok: 100,
        },
        {
            id: 'warhammer-evreni',
            ad: 'Warhammer Evreni',
            aciklama: 'Space Marine, Total War: Warhammer, Vermintide, Darktide ve Rogue Trader.',
            ikon: 'uyari',
            renk: '#b91c1c',
            sec: function (f) { return adEsles(f, /warhammer|vermintide|darktide|space marine|rogue trader|boltgun|dawn of war/); },
            sirala: puanSirala,
            enCok: 200,
        },
        {
            id: 'harry-potter',
            ad: 'Hogwarts & Büyücülük Dünyası',
            aciklama: 'Hogwarts Legacy ve büyücülük evreninde geçen oyunlar.',
            ikon: 'yildiz',
            renk: '#c9a227',
            sec: function (f) { return adEsles(f, /harry potter|hogwarts|fantastic beasts|quidditch/); },
            sirala: yilSiralaAzalan,
            enCok: 100,
        },
        {
            id: 'orta-dunya',
            ad: 'Orta Dünya & Yüzüklerin Efendisi',
            aciklama: 'Shadow of Mordor, Shadow of War ve Tolkien evreni oyunları.',
            ikon: 'pusula',
            renk: '#d4af37',
            sec: function (f) { return adEsles(f, /lord of the rings|middle earth|\bhobbit\b|shadow of mordor|shadow of war|return to moria/); },
            sirala: yilSiralaArtan,
            enCok: 100,
        },
        {
            id: 'lego-oyunlari',
            ad: 'LEGO Oyunları',
            aciklama: 'Star Wars, Marvel, Batman ve Harry Potter LEGO maceraları.',
            ikon: 'parilti',
            renk: '#facc15',
            sec: function (f) { return adEsles(f, /\blego\b/); },
            sirala: puanSirala,
            enCok: 200,
        },
        {
            id: 'total-war-strateji',
            ad: 'Büyük Strateji & İmparatorluklar',
            aciklama: 'Total War, Civilization, Age of Empires, Paradox ve şehir kurma devleri.',
            ikon: 'kupa',
            renk: '#8b5cf6',
            sec: function (f) {
                return studyoEsles(f, /paradox|firaxis|creative assembly/) ||
                    adEsles(f, /total war|civilization|age of empires|age of mythology|crusader kings|europa universalis|hearts of iron|stellaris|\bvictoria\b|\banno\b|command and conquer|company of heroes|stronghold|manor lords|frostpunk|cities skylines|factorio|rimworld/);
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'metal-gear-gizlilik',
            ad: 'Suç, Mafya & Gizlilik Ustaları',
            aciklama: 'Hitman, Metal Gear, Splinter Cell, Mafia, Dishonored ve Deus Ex.',
            ikon: 'kilit',
            renk: '#64748b',
            sec: function (f) {
                return temaVar(f, '#Suç') || turVar(f, 'Gizlilik') ||
                    adEsles(f, /\bmafia\b|\bhitman\b|splinter cell|metal gear|sleeping dogs|watch dogs|\bpayday\b|\bthief\b|dishonored|deus ex|grand theft auto/);
            },
            sirala: puanSirala,
            enCok: 250,
        },

        // ══ DÖNEM & ÖZEL KÜRASYON LİSTELERİ ════════════════════════════════
        {
            id: 'yeni-usta-isleri',
            ad: 'Modern Başyapıtlar (2020+)',
            aciklama: '2020 sonrası çıkan, en çok beğenilen yeni nesil oyunlar.',
            ikon: 'kamera',
            renk: '#79b8ff',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return f.yil >= 2020 && p !== null && p >= 86;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'klasikler',
            ad: 'Efsane Klasikler (2010 Öncesi)',
            aciklama: 'Oyun tarihini şekillendiren zamansız retro ve 2000’ler klasikleri.',
            ikon: 'film',
            renk: '#c9d1d9',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return f.yil >= 1980 && f.yil <= 2010 && (p === null || p >= 78);
            },
            sirala: yilSiralaArtan,
            enCok: 300,
        },
        {
            id: 'bagimsiz-basyapitlar',
            ad: 'Bağımsız Başyapıtlar',
            aciklama: 'Küçük ekiplerin yarattığı büyük fikirli bağımsız şaheserler.',
            ikon: 'parilti',
            renk: '#34d399',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'Bağımsız') && p !== null && p >= 90;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'zihin-bukucu',
            ad: 'Zihin Bükücü & Hikâye Odaklı',
            aciklama: 'Gerçeği, zamanı ve algıyı sorgulatan derin anlatılı oyunlar.',
            ikon: 'girdap',
            renk: '#a371f7',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return adEsles(f, /outer wilds|disco elysium|bioshock|\bsoma\b|alan wake|\bcontrol\b|\bportal\b|inscryption|obra dinn|stanley parable|superliminal|talos principle|\btunic\b|undertale|\bomori\b|silent hill 2|nier automata|death stranding|detroit become human|edith finch|slay the princess|signalis|\bbraid\b|\bfez\b|the witness|steins gate|quantum break|hellblade|\binside\b|danganronpa|phoenix wright|chants of sennaar|animal well/) ||
                    (temaVar(f, '#Hikâye Odaklı') && (temaVar(f, '#Gizem') || temaVar(f, '#Seçim')) && p !== null && p >= 85);
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'rahatsiz-edici',
            ad: 'Psikolojik Korku & Karanlık Atmosfer',
            aciklama: 'Gerilimi iliklerinize kadar hissettiren en sert korku deneyimleri.',
            ikon: 'uyari',
            renk: '#991b1b',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return adEsles(f, /silent hill|amnesia|outlast|\bsoma\b|dead space|darkwood|signalis|mouthwashing|\bvisage\b|observer|little nightmares|fear and hunger|pathologic|doki doki|alien isolation|still wakes the deep|layers of fear|tormented souls|phasmophobia|buckshot roulette|dredge/) ||
                    (turVar(f, 'Korku') && temaVar(f, '#Atmosfer') && p !== null && p >= 80);
            },
            sirala: puanSirala,
            enCok: 250,
        },

        // ══ TÜR & OYNANIŞ ZİRVELERİ ═════════════════════════════════════════
        {
            id: 'korku-zirve',
            ad: 'En İyi Korku Oyunları',
            aciklama: 'Klasiklerden modern kabuslara en yüksek puanlı korku oyunları.',
            ikon: 'alev',
            renk: '#e05a5a',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'Korku') && p !== null && p >= 78;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'bilim-kurgu-zirve',
            ad: 'En İyi Bilim Kurgu Oyunları',
            aciklama: 'Uzay destanlarından siberpunk distopyalara bilim kurgunun zirvesi.',
            ikon: 'girdap',
            renk: '#58a6ff',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'Bilim Kurgu') && p !== null && p >= 82;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'acik-dunya-zirve',
            ad: 'En İyi Açık Dünya Oyunları',
            aciklama: 'Özgürce keşfedilecek en zengin ve geniş oyun dünyaları.',
            ikon: 'pusula',
            renk: '#10b981',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'Açık Dünya') && p !== null && p >= 82;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'rol-yapma-zirve',
            ad: 'En İyi Rol Yapma (RPG) Oyunları',
            aciklama: 'Seçimler, karakter gelişimi ve unutulmaz hikâyelerle RPG zirvesi.',
            ikon: 'kupa',
            renk: '#a855f7',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'Rol Yapma') && p !== null && p >= 85;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'fps-zirve',
            ad: 'En İyi FPS & Nişancı Oyunları',
            aciklama: 'Yüksek tempolu çatışmalar ve efsanevi birinci şahıs nişancılar.',
            ikon: 'alev',
            renk: '#f43f5e',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return turVar(f, 'FPS') && p !== null && p >= 82;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'coop-oyunlar',
            ad: 'Arkadaşlarla Oynanacak Co-op Oyunlar',
            aciklama: 'Birlikte görev yapıp eğlenmek için en iyi eşli (Co-op) yapımlar.',
            ikon: 'parilti',
            renk: '#06b6d4',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return temaVar(f, '#Co-op') && p !== null && p >= 82;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'roguelike-zirve',
            ad: 'En İyi Roguelike Oyunlar',
            aciklama: 'Her koşuda yenilenen, bağımlılık yapan roguelike klasikleri.',
            ikon: 'girdap',
            renk: '#fb923c',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return temaVar(f, '#Roguelike') && p !== null && p >= 84;
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'hayatta-kalma-zirve',
            ad: 'Hayatta Kalma & Zombi Kıyameti',
            aciklama: 'Kaynak yönetimi, üs kurma ve kıyamet sonrası hayatta kalma.',
            ikon: 'uyari',
            renk: '#84cc16',
            sec: function (f) {
                var p = puanCevir(f.imdb);
                return (turVar(f, 'Hayatta Kalma') || temaVar(f, '#Zombi')) && p !== null && p >= 80;
            },
            sirala: puanSirala,
            enCok: 300,
        },
        {
            id: 'dovus-zirve',
            ad: 'En İyi Dövüş & Aksiyon Oyunları',
            aciklama: 'Street Fighter, Tekken, Mortal Kombat, Devil May Cry ve Sifu.',
            ikon: 'alev',
            renk: '#ef4444',
            sec: function (f) {
                return temaVar(f, '#Dövüş') ||
                    adEsles(f, /street fighter|tekken|mortal kombat|guilty gear|dragon ball|injustice|soulcalibur|king of fighters|\bsifu\b|devil may cry|bayonetta|streets of rage|shredder's revenge|skullgirls|brawlhalla/);
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'yaris-hiz-zirve',
            ad: 'Yarış, Hız & Sürüş Simülasyonları',
            aciklama: 'Forza, Need for Speed, Assetto Corsa, F1, DiRT ve Euro Truck.',
            ikon: 'saat',
            renk: '#ec4899',
            sec: function (f) {
                return turVar(f, 'Yarış') ||
                    adEsles(f, /forza|need for speed|assetto corsa|\bf1 \d|dirt rally|burnout|wreckfest|euro truck|american truck|snowrunner|beamng|rocket league|my summer car/);
            },
            sirala: puanSirala,
            enCok: 250,
        },
        {
            id: 'psp-efsaneleri',
            ad: 'PSP Efsaneleri',
            aciklama: 'God of War: Chains of Olympus, GTA Stories, Crisis Core, Patapon ve Daxter.',
            ikon: 'yildiz',
            renk: '#38bdf8',
            sec: function (f) {
                return temaVar(f, '#PSP');
            },
            sirala: puanSirala,
            enCok: 120,
        },
        {
            id: 'god-of-war-serisi',
            ad: 'God of War Serisi (Tam Kronoloji)',
            aciklama: '2005 PS2 efsanesinden PSP maceralarına, Yunan mitolojisinden İskandinav destanına.',
            ikon: 'alev',
            renk: '#dc2626',
            sec: function (f) {
                return adEsles(f, /\bgod of war\b/);
            },
            sirala: yilSiralaArtan,
            enCok: 30,
        },
        {
            id: 'spider-man-serisi',
            ad: 'Spider-Man & Süper Kahraman Klasikleri',
            aciklama: 'Shattered Dimensions, Web of Shadows, Deadpool, Marvel Ultimate Alliance ve Wolverine.',
            ikon: 'alev',
            renk: '#ef4444',
            sec: function (f) {
                return temaVar(f, '#Süper Kahraman') ||
                    adEsles(f, /spider man|deadpool|marvel|wolverine|x men|batman|arkham|incredible hulk|punisher/);
            },
            sirala: puanSirala,
            enCok: 100,
        },
        {
            id: 'eski-pc-klasikleri',
            ad: 'Eski PC & İnternet Kafe Efsaneleri',
            aciklama: 'NFS Most Wanted, Warcraft III, Metin2, Knight Online, PES 6/2013, Mafia ve GTA klasikleri.',
            ikon: 'saat',
            renk: '#f59e0b',
            sec: function (f) {
                return (f.yil && f.yil <= 2012 && (temaVar(f, '#Klasik') || temaVar(f, '#Retro'))) ||
                    adEsles(f, /metin2|knight online|silkroad|wolfteam|point blank|pro evolution soccer|championship manager|need for speed underground|need for speed most wanted|need for speed carbon|warcraft iii|diablo ii|battle for middle earth|total overdose|freedom fighters/);
            },
            sirala: puanSirala,
            enCok: 200,
        },
        {
            id: 'nintendo-basyapitlari',
            ad: 'Nintendo Başyapıtları (Zelda & Mario)',
            aciklama: 'The Legend of Zelda, Super Mario, Metroid, Pokémon ve Super Smash Bros. efsaneleri.',
            ikon: 'yildiz',
            renk: '#e11d48',
            sec: function (f) {
                return studyoEsles(f, /nintendo|game freak|hal laboratory|intelligent systems|monolith soft|retro studios/) ||
                    adEsles(f, /legend of zelda|super mario|mario kart|super smash bros|metroid|pok[eé]mon|donkey kong|kirby|pikmin|fire emblem|xenoblade/);
            },
            sirala: puanSirala,
            enCok: 150,
        },
        {
            id: 'android-mobil-efsaneleri',
            ad: 'Android & Mobil Oyun Efsaneleri',
            aciklama: 'Clash of Clans, Brawl Stars, PUBG Mobile, Subway Surfers, Shadow Fight 2 ve daha fazlası.',
            ikon: 'yildiz',
            renk: '#3ddc84',
            sec: function (f) {
                return temaVar(f, '#Mobil');
            },
            sirala: puanSirala,
            enCok: 200,
        },
    ];

    function filmleriSec(tanim) {
        var hepsi = filmlerAl().filter(tanim.sec);
        hepsi.sort(tanim.sirala);
        return hepsi.slice(0, tanim.enCok);
    }

    function hepsi(kapakSayisi) {
        var kapak = kapakSayisi || 3;
        return TANIMLAR.map(function (t) {
            var oyunlar = filmleriSec(t);
            return {
                id: t.id,
                ad: t.ad,
                aciklama: t.aciklama,
                ikon: t.ikon,
                renk: t.renk,
                sayi: oyunlar.length,
                kapaklar: oyunlar.slice(0, kapak).map(function (f) {
                    return { id: f.id, ad: f.ad, afis: f.afis };
                }),
            };
        });
    }

    function oyunlar(id) {
        var tanim = null;
        for (var i = 0; i < TANIMLAR.length; i++) {
            if (TANIMLAR[i].id === id) { tanim = TANIMLAR[i]; break; }
        }
        if (!tanim) return null;
        return {
            id: tanim.id, ad: tanim.ad, aciklama: tanim.aciklama,
            ikon: tanim.ikon, renk: tanim.renk,
            oyunlar: filmleriSec(tanim),
        };
    }

    var API = {
        hepsi: hepsi,
        oyunlar: oyunlar,
        tanimlar: TANIMLAR,
    };

    kok.ListelerKurator = API;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = API;
    }
})(typeof window !== 'undefined' ? window : globalThis);

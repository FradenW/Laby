// veriler-bilgi.js — GameLaby: Oyun dunyasindan ve arsivdeki oyunlardan
// gercek, sasirtici, az bilinen bilgiler, rekorlar ve gelistirme hikayeleri.
//
// YAPI:
//   FILM_BILGILERI = { "<id>": [ { b: "bilgi", s: 0|1, etiket?: "..." }, ... ] }
//   - id arsivdeki bir oyunun id'siyse kartta kapak + oyun sayfasi linki cikar.
//   - Genel oyun dunyasi kayitlarinda `etiket` rozeti gorunur.
//   - s: 1 ise bilgi once spoiler kapisi arkasinda gizlenir.

var FILM_BILGILERI = {
    // ── Rekorlar & Oyun Dunyasi Efsaneleri ───────────────────────────
    "_gta6-rekor": [
        { b: "Grand Theft Auto VI'nın ilk fragmanı Aralık 2023'te yayınlandıktan sonraki ilk 24 saatte 90 milyondan fazla izlenerek müzik dışı bir YouTube videosu için tüm zamanların Guinness Dünya Rekoru'nu kırdı; yalnızca iki gün içinde 100 milyon barajını geçti.", s: 0, etiket: "GTA VI · Dünya Rekoru" },
        { b: "GTA VI fragmanının sızması üzerine Rockstar Games videoyu planlanandan 15 saat erken yayınladı; buna rağmen fragman ilk 24 saatte 8,9 milyon beğeni alarak video oyun fragmanları arasındaki en yüksek beğeni rekorunu da ele geçirdi.", s: 0, etiket: "GTA VI · Oyun Dünyası" }
    ],
    "_outlast-korku": [
        { b: "Outlast'ın geliştiricisi Red Barrels, Outlast 2 öncesinde oyuncuların korku tepkileriyle dalga geçmek için 'Underscares' adında gerçek yetişkin bezi üreten bir Kickstarter kampanyası başlattı ve kampanya hedefin üzerine çıkarak gerçekten üretildi.", s: 0, etiket: "Outlast · Korku Tarihi" },
        { b: "Korku oyunlarının nabız üzerindeki etkisini ölçen bilimsel testlerde Outlast, oyuncuların kalp atış hızını dakikada 130'un üzerine çıkaran yapımlar arasında zirvede yer aldı; bu yüzden oyunun açılış ekranında sağlık ve kalp rahatsızlığı uyarısı bulunur.", s: 0, etiket: "Outlast · Psikoloji" }
    ],
    "_wow-salgin": [
        { b: "2005 yılında World of Warcraft'ta ortaya çıkan 'Corrupted Blood' adlı bir yazılım hatası, oyun içi şehirlerde gerçek bir pandemi gibi yayıldı; epidemiyologlar oyuncuların karantina ihlallerini ve panik davranışlarını gerçek salgın modellerini incelemek için bilimsel makalelere konu etti.", s: 0, etiket: "Oyun Tarihi · Bilim" }
    ],
    "_tetris-soguk-savas": [
        { b: "Tetris 1984'te Sovyetler Birliği Bilimler Akademisi'nde çalışan Aleksey Pajitnov tarafından yazıldı. Oyunun küresel telif hakları Soğuk Savaş döneminde Moskova'da yürütülen gizli pazarlıklarla çözüldü ve Pajitnov 1996'ya kadar kendi oyunundan tek kuruş telif kazanamadı.", s: 0, etiket: "Tetris · Oyun Tarihi" }
    ],
    "_playstation-dogusu": [
        { b: "PlayStation aslında bir Nintendo konsolu eklentisi olarak doğuyordu. Sony ve Nintendo, SNES için CD-ROM aparatı üzerinde anlaştı; ancak Nintendo 1991 CES fuarında Sony'yi son anda devre dışı bırakıp Philips ile anlaştığını duyurunca, öfkelenen Sony kendi konsolunu yapma kararı aldı.", s: 0, etiket: "PlayStation · Sektör Tarihi" }
    ],
    "_nintendo-1889": [
        { b: "Nintendo 1889 yılında, Osmanlı İmparatorluğu ve Eyfel Kulesi'nin açılışıyla aynı yıl Japonya'da el yapımı Hanafuda oyun kartları üreten küçük bir atölye olarak kuruldu. Şirket video oyunlarına geçmeden önce taksi şirketi ve aşk oteli bile işletti.", s: 0, etiket: "Nintendo · Oyun Tarihi" }
    ],
    "_et-col-mezari": [
        { b: "Atari'nin 1982'de yalnızca beş haftada geliştirdiği E.T. oyunu o kadar kötü tepki aldı ki satılamayan yüz binlerce kartuş New Mexico'daki bir çöplüğe gömüldü. Yıllarca şehir efsanesi sanılan bu olay, 2014'te yapılan kazıda kartuşların topraktan çıkmasıyla kesin olarak kanıtlandı.", s: 0, etiket: "Atari · Efsane" }
    ],
    "_mario64-kozmik-isin": [
        { b: "2013'te bir Super Mario 64 speedrun yayıncısı, oyunun kodunda imkânsız görünen bir yukarı ışınlanma yaşadı. Yıllar süren incelemeler sonunda bu hatanın yalnızca donanım belleğindeki tek bir bitin uzaydan gelen bir kozmik ışınla tersine dönmesiyle açıklanabileceği gösterildi.", s: 0, etiket: "Speedrun · Bilim" }
    ],
    "_pt-silent-hills": [
        { b: "Hideo Kojima ve Guillermo del Toro'nun iptal edilen korku projesi Silent Hills'in oynanabilir demosu P.T., PlayStation mağazasından tamamen silinince içinde P.T. kurulu olan ikinci el PS4 konsolları açık artırmalarda binlerce dolara satıldı.", s: 0, etiket: "Korku Oyunları · Efsane" }
    ],
    "_pacman-pizza": [
        { b: "Pac-Man'in yaratıcısı Toru Iwatani, karakterin ikonik şeklini öğle yemeğinde bir dilimi alınmış yuvarlak bir pizzaya bakarken tasarladı. Ayrıca oyunun 256. bölümünde 8-bit sayaç taştığı için ekranın yarısı bozuk kodlara dönüşen ünlü 'kill screen' hatası oluşur.", s: 0, etiket: "Pac-Man · Tasarım" }
    ],
    "_minecraft-satis": [
        { b: "Markus 'Notch' Persson Minecraft'ın ilk prototipini 2009'da yalnızca altı günde yazdı. Beş yıl sonra Microsoft, Mojang stüdyosunu tam 2,5 milyar dolara satın aldı ve Minecraft 300 milyonu aşan satışla tüm zamanların en çok satan oyunu oldu.", s: 0, etiket: "Minecraft · Rekor" }
    ],
    "_gta-sirket-maliyeti": [
        { b: "Grand Theft Auto serisinin hakları 1990'larda neredeyse rafa kalkıyordu: İlk GTA prototipinde polis yapay zekâsı bir hata yüzünden aşırı agresifleşip oyuncuyu acımasızca kovalayınca test oyuncuları bunu o kadar çok sevdi ki tüm oyun bu kaos etrafında yeniden kuruldu.", s: 0, etiket: "GTA Tarihi · Geliştirme" }
    ],

    // ── Arşivdeki Oyunlardan İlginç Bilgiler ─────────────────────────
    "grand-theft-auto-v": [
        { b: "Grand Theft Auto V, çıkışının ilk 24 saatinde 800 milyon dolar, üç gün içinde ise 1 milyar dolar hasılat elde ederek yalnızca oyun değil tüm eğlence tarihinin en hızlı milyar dolar barajını aşan ürünü oldu.", s: 0 },
        { b: "GTA V'te Trevor'ı canlandıran Steven Ogg, Michael'ın bahçesinde çite takılıp düştüğü ünlü sahnede gerçekten sendeledi; düşüşü bozmadan doğaçlama küfrederek devam ettiği için yönetmen o çekimi oyunda bıraktı.", s: 0 }
    ],
    "red-dead-redemption-2": [
        { b: "Red Dead Redemption 2'nin senaryosu yaklaşık 2.000 sayfa ana hikâye metninden oluşur; yan görevler ve NPC diyaloglarıyla birlikte 500.000'den fazla replik, 1.200 oyuncuyla beş yıldan uzun sürede kaydedildi.", s: 0 },
        { b: "RDR2'de soğuk havalarda atların vücut fizyolojisinden karın erime hızına, kampa getirilen etin çürümesinden karakterin sakal uzama döngüsüne kadar gerçek zamanlı simülasyon sistemleri çalışır.", s: 0 },
        { b: "Arthur Morgan'ın hastalığı hikâyenin ortasında başlar ve oyuncunun finaldeki onur seviyesine göre dört farklı son sahnesi şekillenir.", s: 1 }
    ],
    "the-witcher-3-wild-hunt": [
        { b: "The Witcher 3'ün ana senaryosu yaklaşık 450.000 kelimeden oluşur — bu uzunluk dört büyük romanın toplamına eşittir. Oyundaki her konuşmada karakterlerin yüz mimiklerini doğal kılmak için 2.400'den fazla özel yüz animasyonu üretildi.", s: 0 },
        { b: "CD Projekt Red, oyundaki efsanevi kart oyunu Gwent'i başlangıçta küçük bir yan etkinlik olarak tasarladı; ancak ekip geliştirme sürecinde iki gün boyunca kâğıt kartlarla oynayıp bağımlısı olunca Gwent kendi başına ayrı bir oyun hâline geldi.", s: 0 }
    ],
    "cyberpunk-2077": [
        { b: "Keanu Reeves, Johnny Silverhand rolüne o kadar ısındı ki başlangıçta planlanandan neredeyse iki kat fazla diyalog kaydı istedi; bunun üzerine senaristler oyunun ana hikâyesinde Johnny'nin payını ciddi biçimde büyüttü.", s: 0 },
        { b: "Cyberpunk 2077, 1988 yılında Mike Pondsmith tarafından yaratılan masaüstü rol yapma oyunu Cyberpunk 2020'nin evreninde geçer ve Pondsmith oyunun geliştirme sürecinde bizzat danışmanlık yaptı; ayrıca oyundaki bir radyo DJ'ini kendisi seslendirdi.", s: 0 }
    ],
    "elden-ring": [
        { b: "Elden Ring'in mitolojisini ve geçmiş tarihini Game of Thrones'un yazarı George R. R. Martin yazdı; ancak Hidetaka Miyazaki, Martin'in yarattığı görkemli yarı-tanrıları oyunda çürümüş ve trajik boss'lara dönüştürdüğünü görünce Martin'in çok şaşırdığını anlattı.", s: 0 },
        { b: "Oyunun en zorlu boss'larından Malenia'ya karşı yalnızca kafasına bir tencere takıp zırhsız savaşan 'Let Me Solo Her' adlı oyuncu, binlerce oyuncuya yardım ederek oyun kültürünün efsanesine dönüştü; Bandai Namco ona gerçek bir kılıç hediye etti.", s: 0 }
    ],
    "dark-souls-iii": [
        { b: "Dark Souls serisinin yönetmeni Hidetaka Miyazaki, çok oyunculu yardım mekaniğini karlı bir gecede yokuşta mahsur kaldığı gerçek bir anıdan esinlendi: tanımadığı sürücüler sırayla birbirlerinin arabalarını itip hiç konuşmadan yollarına devam etmişti.", s: 0 }
    ],
    "sekiro-shadows-die-twice": [
        { b: "Sekiro başlangıçta klasik gizlilik serisi Tenchu'nun yeni oyunu olarak tasarlanmaya başlandı; ancak savaş mekanikleri kılıç çarpıştırma ve ritim odaklı yepyeni bir sisteme evrilince tamamen özgün bir markaya dönüştü.", s: 0 }
    ],
    "half-life": [
        { b: "Valve, Half-Life'ın çıkışına bir yıl kala oyunun yeterince iyi olmadığına karar verip neredeyse tüm bölümleri çöpe attı ve oyunu baştan kurdu. Bu cesur erteleme FPS türünde ara sahnesiz hikâye anlatımını başlatan devrime dönüştü.", s: 0 },
        { b: "Half-Life'ın ikonik açılışındaki tren yolculuğu, oyunun hem hikâyesini hem harita ölçeğini tek bir ara sahne kesintisi olmadan göstermek için tasarlandı; bu yaklaşım yıllar boyunca yüzlerce oyuna ilham verdi.", s: 0 }
    ],
    "half-life-2": [
        { b: "2003 yılında bir Alman hacker Valve'ın sunucularına sızarak Half-Life 2'nin erken kaynak kodunu internete sızdırdı. Bu olay stüdyoda büyük kriz yarattı ve oyunun çıkışı bir yıl ertelenerek pek çok sahne baştan yenilendi.", s: 0 },
        { b: "Half-Life 2'deki yerçekimi silahı (Gravity Gun), başlangıçta yalnızca fizik motorunu test etmek için geliştiricilerin kullandığı bir hata ayıklama aracıydı; ekip bununla nesne fırlatırken o kadar eğlendi ki oyunun ana silahına dönüştü.", s: 0 }
    ],
    "portal": [
        { b: "Portal'ın temel fikri DigiPen öğrencilerinin bitirme projesi olan 'Narbacular Drop' oyunundan çıktı. Gabe Newell sunumu izledikten yalnızca 15 dakika sonra tüm öğrenci ekibini Valve'a işe aldı.", s: 0 },
        { b: "Oyunun ünlü 'The cake is a lie' (Pasta bir yalan) repliği internette o kadar büyük bir fenomene dönüştü ki geliştiriciler Portal 2'de bu espriye neredeyse hiç yer vermemeye özellikle dikkat etti.", s: 0 }
    ],
    "portal-2": [
        { b: "Portal 2'de Wheatley karakterini seslendiren Stephen Merchant, kayıtlar sırasında o kadar çok komik doğaçlama yaptı ki Valve senaristleri onun doğaçlamalarını oyunda tutabilmek için hikâye akışını genişletti.", s: 0 },
        { b: "Cave Johnson'ın limon tiradı ve Aperture Science'ın geçmişi, oyuncuların test odaları arasında sıkılmaması için eklenen mizahi katmanlardan doğdu ve oyun tarihinin en unutulmaz monologlarından biri oldu.", s: 0 }
    ],
    "counter-strike": [
        { b: "Dünyanın en büyük e-spor oyunlarından Counter-Strike, 1999'da iki üniversite öğrencisi Minh Le ve Jess Cliffe'in Half-Life için yaptığı ücretsiz bir mod olarak başladı. Valve potansiyeli görüp iki geliştiriciyi işe aldı ve modu satın aldı.", s: 0 }
    ],
    "counter-strike-2": [
        { b: "Counter-Strike tarihinin en ünlü haritası Dust 2, tasarımcısı Dave Johnston tarafından yalnızca birkaç hafta içinde yapıldı; Johnston haritaya başlangıçta 'Dust 3' adını koymuş, sonra sadeleştirerek Dust 2 yapmıştır.", s: 0 }
    ],
    "left-4-dead-2": [
        { b: "Left 4 Dead 2'deki 'AI Director' yapay zekâsı oyuncuların nabzını, cephane durumunu ve stres seviyesini sürekli ölçerek her oynayışta zombi dalgalarını, hava durumunu ve hatta bazı duvarların yerini dinamik olarak değiştirir.", s: 0 }
    ],
    "team-fortress-2": [
        { b: "Team Fortress 2 tam dokuz yıl boyunca geliştirildi ve bu süreçte gerçekçi bir askerî nişancı oyunundan 1960'lar casus filmleri estetiğindeki çizgi film tarzına geçerek oyun tarihinin en uzun geliştirme dönüşümlerinden birini yaşadı.", s: 0 }
    ],
    "dota-2": [
        { b: "Dota 2'nin 2021 yılındaki The International turnuvası, 40 milyon doları aşan ödül havuzuyla tek bir e-spor turnuvasında dağıtılan tüm zamanların en büyük para ödülü rekorunu kırdı.", s: 0 }
    ],
    "skyrim": [
        { b: "Skyrim'in çıkış tarihi 11.11.11 olarak seçildi. Bethesda o gün doğacak bir bebeğe 'Dovahkiin' adını veren aileye ömür boyu tüm Bethesda oyunlarını ücretsiz vereceğini duyurdu ve bir aile gerçekten bu ismi koyarak ödülü kazandı.", s: 0 },
        { b: "Oyunun ejderha dili (Dovahzul), yalnızca rastgele seslerden oluşmaz; dilbilimsel kuralları, alfabesi ve yüzlerce kelimelik sözlüğü olan sıfırdan tasarlanmış kurgusal bir dildir.", s: 0 }
    ],
    "fallout-new-vegas": [
        { b: "Obsidian Entertainment, Fallout: New Vegas'ı yalnızca 18 ay gibi inanılmaz kısa bir sürede geliştirdi. Stüdyonun bonus sözleşmesi Metacritic'te 85 puan şartına bağlıydı; oyun 84 puanda kalarak bonusu tek bir puanla kaçırdı.", s: 0 }
    ],
    "god-of-war": [
        { b: "2018 yapımı God of War'un tamamı baştan sona tek bir kamera kesintisi olmadan çekilmiş gibi tasarlandı; menüler ve harita geçişleri dışında kamera oyuncuyu bir kez bile bırakmaz.", s: 0 },
        { b: "Kratos'un sesi Christopher Judge, Atreus'a hitap ettiği ikonik 'Boy!' repliğini aslında senaryodaki geçici bir ifade sandı; kayıt sırasında o kadar güçlü söyledi ki yönetmen Cory Barlog bunu karakterin imzası hâline getirdi.", s: 0 }
    ],
    "the-last-of-us-part-i": [
        { b: "The Last of Us'taki mantar enfeksiyonu tamamen hayal ürünü değildir; doğada karıncaların sinir sistemini ele geçiren gerçek Cordyceps mantarının BBC belgeselindeki görüntüleri oyunun fikrini ateşledi.", s: 0 },
        { b: "Oyunun en unutulmaz anlarından zürafa sahnesi, hem geliştirici ekibin hem oyuncuların karanlık yolculuk boyunca bir nefes alabilmesi için son aşamalarda eklendi ve oyunun duygusal zirvesine dönüştü.", s: 0 },
        { b: "Joel, hastanede Ellie'yi kurtarmak uğruna insanlık için aşı geliştirme ihtimalini yok eder ve Ellie'ye bu konuda yalan söyler.", s: 1 }
    ],
    "baldurs-gate-3": [
        { b: "Baldur's Gate 3'te 174 saatten fazla ara sahne ve 2 milyondan fazla kelime diyalog bulunur — bu, Yüzüklerin Efendisi üçlemesinin metin uzunluğunun neredeyse üç katıdır.", s: 0 },
        { b: "Oyun 2023 yılında The Game Awards, Golden Joystick, D.I.C.E., GDC ve BAFTA olmak üzere beş büyük Yılın Oyunu ödülünün tamamını aynı yıl kazanan tarihteki ilk oyun oldu.", s: 0 }
    ],
    "doom-1993": [
        { b: "1993'te çıkan ilk DOOM o kadar popüler oldu ki 1995'te dünya genelinde Windows 95'ten daha fazla bilgisayarda yüklü olduğu tahmin edildi; Bill Gates bile Windows 95 tanıtımında DOOM içine montajlanan bir video çekti.", s: 0 },
        { b: "DOOM'un açık kaynaklı kodu sayesinde programcılar oyunu yıllar içinde hesap makinelerinden hamilelik test ekranlarına, akıllı buzdolaplarından bakterilere kadar akıl almaz cihazlarda çalıştırmayı başardı.", s: 0 }
    ],
    "doom-eternal": [
        { b: "DOOM Eternal'ın bestecisi Mick Gordon, oyunun agresif metal müzikleri için Avrupa'nın dört bir yanından gerçek heavy metal vokalistlerinden oluşan özel bir 'metal korosu' kurarak canlı kayıt aldı.", s: 0 }
    ],
    "bioshock": [
        { b: "BioShock'un su altı şehri Rapture, 1940'ların Art Deco mimarisiyle tasarlandı; oyun başlangıçta bir uzay istasyonunda geçecek bir System Shock devamı olarak planlanmıştı.", s: 0 },
        { b: "Atlas'ın oyun boyunca sıkça kullandığı 'Would you kindly' (Lütfen yapar mısın) ifadesi, aslında ana karakterin zihnine yerleştirilmiş bir hipnoz komutudur ve oyunun en büyük ters köşesini oluşturur.", s: 1 }
    ],
    "bioshock-infinite": [
        { b: "BioShock Infinite'in geliştirme süreci boyunca kesilen fikir ve sahnelerin toplamının, başlı başına beş-altı tam oyun dolduracak kadar büyük olduğu yaratıcısı Ken Levine tarafından açıklandı.", s: 0 },
        { b: "Booker DeWitt ve oyunun ana düşmanı Zachary Comstock, aslında paralel evrenlerde farklı seçimler yapmış aynı kişidir.", s: 1 }
    ],
    "stardew-valley": [
        { b: "Stardew Valley'in tamamı — kodlama, piksel sanat, müzikler, ses efektleri ve hikâye — Eric Barone (ConcernedApe) tarafından dört buçuk yıl boyunca tek başına, günde 10 saatten fazla çalışılarak geliştirildi.", s: 0 },
        { b: "Eric Barone oyunu geliştirirken geçimini sağlamak için bir sinema salonunda yer gösterici olarak çalıştı; bugün Stardew Valley 30 milyondan fazla kopya satarak bağımsız oyun tarihinin en büyük başarılarından biri oldu.", s: 0 }
    ],
    "hollow-knight": [
        { b: "Hollow Knight yalnızca üç kişilik Avustralyalı bağımsız ekip Team Cherry tarafından, mütevazı bir Kickstarter bütçesiyle geliştirildi; ekip son aylarda eldeki bütçe bitince günde birkaç dolarla geçinerek oyunu tamamladı.", s: 0 }
    ],
    "undertale": [
        { b: "Undertale'ın yaratıcısı Toby Fox, oyunun neredeyse tamamını tek başına yaptı ve unutulmaz Megalovania temasını aslında yıllar önce bir EarthBound hayran modu için bestelemişti.", s: 0 },
        { b: "Oyun, kayıt dosyanı silsen bile daha önce yaptığın acımasız seçimleri hatırlar ve karakterler ikinci oynayışında bu geçmişe doğrudan tepki verir.", s: 1 }
    ],
    "outer-wilds": [
        { b: "Outer Wilds'taki tüm güneş sistemi, oyuncu bakmasa bile gerçek zamanlı fizik kurallarıyla dönmeye, kum aktarmaya ve parçalanmaya devam eder; oyun ilk olarak bir yüksek lisans tez projesi olarak ortaya çıktı.", s: 0 },
        { b: "22 dakikalık zaman döngüsünün sonunda güneş süpernovaya dönüşür; tüm oyunun gizemi evrenin doğal sonunu kabul edip yeni bir evrenin doğuşuna tanıklık etmektir.", s: 1 }
    ],
    "disco-elysium": [
        { b: "Disco Elysium'da bir milyondan fazla kelime diyalog bulunur ve geleneksel savaş mekaniği yerine tüm çatışmalar karakterin zihnindeki 24 farklı iç sesle yapılan zar atışları üzerinden yürür.", s: 0 }
    ],
    "hades": [
        { b: "Hades'te 21.000'den fazla seslendirilmiş diyalog satırı bulunur; oyuncular yüzlerce kez ölüp başa dönseler bile karakterlerin neredeyse hiç aynı cümleyi tekrar etmemesi bu devasa havuz sayesindedir.", s: 0 }
    ],
    "balatro": [
        { b: "2024'ün sürpriz fenomeni Balatro, kimliğini gizli tutan 'LocalThunk' adlı tek bir geliştirici tarafından başlangıçta sadece arkadaşlarına göstermek için yapıldı; ilk ayında bir milyondan fazla satıp Yılın Oyunu adaylığı aldı.", s: 0 }
    ],
    "celeste": [
        { b: "Celeste'nin ilk sürümü, 2015 yılında bir oyun maratonunda yalnızca dört günde PICO-8 sanal konsolu için yapıldı; bu mini prototip tam oyunun içinde gizli bir oynanabilir sürpriz olarak hâlâ yer alır.", s: 0 }
    ],
    "cuphead": [
        { b: "Cuphead'in tüm animasyonları 1930'ların çizgi filmleri gibi kâğıt üzerine elle çizilip mürekkeplendi; geliştirici kardeşler Chad ve Jared Moldenhauer projeyi bitirebilmek için evlerini ipotek ettirdi.", s: 0 }
    ],
    "terraria": [
        { b: "Terraria geliştiricileri yıllar boyunca birkaç kez 'bu son güncelleme' açıklaması yapmalarına rağmen topluluğun ilgisi nedeniyle oyunu 10 yılı aşkın süre ücretsiz dev güncellemelerle büyütmeye devam etti.", s: 0 }
    ],
    "alien-isolation": [
        { b: "Alien: Isolation'daki Xenomorph yaratığı tek değil iki farklı yapay zekâ tarafından yönetilir: biri oyuncunun yerini bilir ve diğerine yalnızca genel ipuçları fısıldar; bu sayede yaratık hem adil hem de öngörülemez biçimde avlanır.", s: 0 }
    ],
    "amnesia-the-dark-descent": [
        { b: "Amnesia: The Dark Descent, oyuncuya hiçbir silah vermeyip yalnızca saklanma ve akıl sağlığını koruma mekaniği sunarak 2010'larda Outlast'tan Alien: Isolation'a kadar modern korku oyunlarının DNA'sını değiştirdi.", s: 0 }
    ],
    "soma": [
        { b: "SOMA'da bilinç transferi bir 'kes-yapıştır' değil 'kopyala-yapıştır' işlemidir; oyunun finalinde zihninin bir kopyası cennete giderken asıl sen okyanusun dibinde karanlıkta tek başına kalırsın.", s: 1 }
    ],
    "resident-evil-2": [
        { b: "1998'deki orijinal Resident Evil 2'nin yüzde 70'i tamamlandıktan sonra Capcom oyunu tatmin edici bulmayıp çöpe attı; tarihe 'Resident Evil 1.5' olarak geçen bu iptal, tüm zamanların en sevilen korku klasiklerinden birini doğurdu.", s: 0 }
    ],
    "resident-evil-4-2023": [
        { b: "Orijinal Resident Evil 4'ün erken prototiplerinden biri o kadar hızlı ve aksiyon odaklı oldu ki korku serisine uymadığına karar verildi; Capcom o prototipi ayrı bir seriye dönüştürdü ve böylece Devil May Cry doğdu.", s: 0 }
    ],
    "devil-may-cry-5": [
        { b: "Devil May Cry'ın doğuşu, Resident Evil 4 prototipinde geliştiricilerin bir düşmanı havada kılıç darbeleriyle asılı tutabildiklerini fark ettikleri bir oyun hatasına dayanır — o hata tüm hack-and-slash türünü yarattı.", s: 0 }
    ],
    "nier-automata": [
        { b: "NieR: Automata'nın gerçek sonuna (Ending E) ulaşmak için oyunculara tüm kayıt dosyalarını tamamen silerek dünyanın başka bir yerindeki tanımadıkları bir oyuncuya yardım etme seçeneği sunulur.", s: 1 }
    ],
    "ghost-of-tsushima": [
        { b: "Ghost of Tsushima, mini harita ve ok işaretleri yerine oyuncuyu rüzgârın yönü, altın kuşlar ve tilkilerle yönlendirerek açık dünya arayüz tasarımında çığır açtı; Tsushima Adası iki geliştiriciyi fahri turizm elçisi ilan etti.", s: 0 }
    ],
    "death-stranding": [
        { b: "Hideo Kojima, Death Stranding'i izolasyon çağında insanları görünmez bağlarla birleştirme fikriyle 2019 sonunda yayınladı; birkaç ay sonra başlayan küresel pandemi nedeniyle oyun neredeyse kehanet gibi anılmaya başlandı.", s: 0 }
    ],
    "detroit-become-human": [
        { b: "Detroit: Become Human'ın senaryosu 2.000 sayfadan fazladır ve dallanan karar ağacı o kadar geniştir ki oyunda yüzlerce farklı sahne varyasyonu ve 40'tan fazla farklı son kombinasyonu yer alır.", s: 0 }
    ],
    "it-takes-two": [
        { b: "It Takes Two, yalnızca iki kişiyle oynanabilen bir co-op oyun olmasına rağmen 'Friend's Pass' özelliğiyle tek bir kopya alan oyuncunun arkadaşını tamamen ücretsiz davet etmesine izin vererek 2021'de Yılın Oyunu seçildi.", s: 0 }
    ],
    "among-us": [
        { b: "Among Us 2018'de çıktığında aylarca yalnızca birkaç düzine eşzamanlı oyuncuya sahipti; geliştirici ekip devam oyununa geçmek üzereyken 2020'de yayıncıların oyunu keşfetmesiyle bir anda yüz milyonlarca oyuncuya ulaştı.", s: 0 }
    ],
    "subnautica": [
        { b: "Subnautica, geliştiricilerin şiddet içermeyen bir hayatta kalma oyunu yapma kararıyla silahları neredeyse tamamen kaldırdı; buna rağmen derin okyanus korkusuyla pek çok korku oyunundan daha gerilimli bulundu.", s: 0 }
    ],
    "papers-please": [
        { b: "Lucas Pope, Papers, Please fikrini sık sık Japonya'ya seyahat ederken gümrük ve pasaport kontrol memurlarının stresli işini gözlemleyerek geliştirdi ve oyunun neredeyse tamamını tek başına üretti.", s: 0 }
    ],
    "return-of-the-obra-dinn": [
        { b: "Return of the Obra Dinn'in 1-bit siyah-beyaz görsel tarzı, 1980'lerin ilk Macintosh bilgisayarlarına saygı duruşu niteliğindedir; 60 mürettebatın kaderini çözmek tamamen oyuncunun kendi mantık yürütmesine bırakılır.", s: 0 }
    ],
    "batman-arkham-asylum": [
        { b: "Batman: Arkham Asylum'un akıcı Freeflow dövüş sistemi, başlangıçta bir ritim oyunu prototipi olarak tasarlandı; bu sistem daha sonra Spider-Man'den Shadow of Mordor'a kadar onlarca aksiyon oyununun standardı oldu.", s: 0 }
    ],
    "half-life-alyx": [
        { b: "Half-Life: Alyx'te bir geliştirici, yalnızca bir şişenin içindeki sıvının elde sallandığında gerçekçi biçimde çalkalanmasını sağlamak için haftalarca özel bir sıvı shader'ı yazdı ve bu detay oyuncular arasında efsaneleşti.", s: 0 }
    ],
    "metro-2033": [
        { b: "Metro 2033'ü geliştiren Ukraynalı 4A Games ekibi, oyunun kasvetli atmosferini yaratırken gerçek elektrik kesintileri, dondurucu ofis koşulları ve kısıtlı bütçeyle kendi oyun motorunu sıfırdan yazdı.", s: 0 }
    ],
    "mass-effect": [
        { b: "Mass Effect üçlemesi, ilk oyunda yaptığın yüzlerce küçük ve büyük kararın kayıt dosyası üzerinden ikinci ve üçüncü oyuna aktarıldığı oyun tarihinin en iddialı çok oyunlu hikâye mimarilerinden birini kurdu.", s: 0 }
    ],
    "persona-5-royal": [
        { b: "Persona 5, yalnızca menü geçişleri ve savaş arayüzündeki şık çizgi roman animasyonlarıyla bile tasarım derslerinde örnek gösterilen bir arayüz başyapıtı kabul edilir.", s: 0 }
    ],
    "yakuza-0": [
        { b: "Yakuza 0, 1988 Japonya'sının ekonomik balon dönemini o kadar ayrıntılı yansıtır ki sokaklarda taksi çağırmak için para destesi sallayan insanlar dönemin gerçek Tokyo görüntülerinden birebir esinlenmiştir.", s: 0 }
    ],
    "factorio": [
        { b: "Factorio, geliştiricilerin titiz optimizasyonu sayesinde tek bir fabrikanın içinde yüz binlerce hareketli nesneyi ve taşıma bandını saniyede 60 kare hızında takılmadan simüle edebilmesiyle mühendislik harikası olarak anılır.", s: 0 }
    ],
    "vampire-survivors": [
        { b: "Vampire Survivors'ın yaratıcısı Luca Galante, oyunu işsiz kaldığı dönemde yalnızca birkaç haftada düşük bütçeli hazır görsellerle yaptı; sade ama aşırı bağımlılık yapan formülü BAFTA En İyi Oyun ödülünü kazandı.", s: 0 }
    ],
    "pubg-battlegrounds": [
        { b: "PUBG'nin yaratıcısı Brendan Greene, 2000 yapımı Japon filmi Battle Royale'den ilham alarak önce Arma 2 ve Arma 3 için modlar yazdı; bu modlar 100 oyunculu Battle Royale türünü küresel bir fenomene dönüştürdü.", s: 0 }
    ],
    "the-walking-dead": [
        { b: "Telltale'in The Walking Dead oyunu, oyuncuya saniyeler içinde zorlu ahlaki kararlar verdiren diyalog sistemiyle hikâye odaklı macera türünü yeniden canlandırdı ve 2012'de Yılın Oyunu seçildi.", s: 0 },
        { b: "İlk sezonun finalinde Lee ısırılır ve küçük Clementine, kendini korumayı öğrenip Lee'nin son anında yürek burkan bir karar vermek zorunda kalır.", s: 1 }
    ],
    "inside": [
        { b: "INSIDE tek bir kelime diyalog, metin veya arayüz öğesi kullanmadan yalnızca ışık, ses ve çevre hikâyeciliğiyle baştan sona distopik bir evren anlatır.", s: 0 }
    ],
    "superhot": [
        { b: "SUPERHOT'un 'zaman yalnızca sen hareket ettiğinde akar' fikri, 2013 yılında 7 Günlük FPS yarışması için hazırlanan ücretsiz bir tarayıcı prototipinden doğdu.", s: 0 }
    ],
    "dishonored": [
        { b: "Dishonored'ın sanat yönetmeni Viktor Antonov, aynı zamanda Half-Life 2'deki ikonik City 17 şehrini tasarlayan isimdir; iki oyunun distopik mimari dili bu yüzden ortak bir imza taşır.", s: 0 }
    ],
    "frostpunk": [
        { b: "Frostpunk'ın yaratıcısı 11 bit studios, oyuncuyu 'hayatta kalmak için ne kadar ileri gidersin?' sorusuyla baş başa bıraktı; oyun sonunda şehir kurtulsa bile çıkardığın sert yasalar nedeniyle vicdan muhasebesi yaptırır.", s: 0 }
    ],
    "euro-truck-simulator-2": [
        { b: "Euro Truck Simulator 2, 2012'de çıkmasına rağmen 12 yılı aşkın süredir düzenli harita genişlemeleriyle Steam'in her gün en çok oynanan simülasyon oyunlarından biri olmayı sürdürüyor.", s: 0 }
    ]
};

var FilmBilgileri = {
    al: function (id) { return FILM_BILGILERI[id] || []; },
    hepsi: function () {
        var idler = [];
        var havuz = [];
        for (var id in FILM_BILGILERI) {
            if (!Object.prototype.hasOwnProperty.call(FILM_BILGILERI, id)) continue;
            var kayitlar = FILM_BILGILERI[id] || [];
            if (!kayitlar.length) continue;
            idler.push(id);
            havuz.push(kayitlar);
        }
        var liste = [];
        var enUzun = 0;
        for (var i = 0; i < havuz.length; i++) {
            if (havuz[i].length > enUzun) enUzun = havuz[i].length;
        }
        for (var tur = 0; tur < enUzun; tur++) {
            for (var f = 0; f < havuz.length; f++) {
                if (tur < havuz[f].length) {
                    var kayit = havuz[f][tur];
                    liste.push({
                        id: idler[f],
                        b: kayit.b,
                        s: kayit.s ? 1 : 0,
                        etiket: kayit.etiket || ''
                    });
                }
            }
        }
        return liste;
    },
    sayi: function () { return FilmBilgileri.hepsi().length; },
    filmSayisi: function () { return Object.keys(FILM_BILGILERI).length; }
};

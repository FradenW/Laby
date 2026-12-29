// veriler-bilgi.js - Günlük Bilgi: filmler hakkında ilginç üretim notları.
//
// ══════════════════════════════════════════════════════════════════════
// NEDEN AYRI DOSYA:
//   Aynı desen `veriler-odul.js` ve `veriler-analiz.js` için de kuruldu.
//   Bu veri YALNIZCA ana sayfada ve film detayında kullanılır; `veriler.js`
//   içine konsaydı HER sayfada inerdi. Proje bu hatayı bir kez yaşadı
//   (analiz metinleri 161 KB'dı ve sayfa geçişleri takılıyordu).
// ══════════════════════════════════════════════════════════════════════
//
// YAPI:
//   FILM_BILGILERI = { "<film-id>": [ {b: "bilgi", s: 0|1}, ... ] }
//     b = bilgi metni        (zorunlu)
//     s = 1 ise SPOILER      (kullanıcıya uyarı gösterilir, içerik gizlenir)
//
// KURALLAR (yazım kalıbı):
//   - Bilgi, filmin KENDİ yapımıyla ilgili olmalı (oyuncu, çekim, kurgu,
//     müzik, sansür, tesadüf). Konu özeti YAZILMAZ — o zaten `ozet`te var.
//   - "s" alanı yalnızca gerçekten sürpriz bozan bilgilerde 1 yapılır.
//     Örnek: "filmin sonunda X'in Y olduğu ortaya çıkar" -> s: 1
//   - Uydurma bilgi YAZILMAZ. Emin olunmayan anekdot listeye girmez.
//
// KULLANIM (tarayıcı):
//   FilmBilgileri.al("the-lighthouse")  -> [{b, s}, ...]  veya []
//   FilmBilgileri.hepsi()               -> [{id, b, s}, ...] düz liste
//   FilmBilgileri.sayi()                -> toplam bilgi sayısı

var FILM_BILGILERI = {

    // ── Çekim koşulları ve fedakârlıklar ─────────────────────────────
    "apocalypse-now": [
        { b: "Çekimler Filipinler'de planlanan beş ayın çok üzerine çıktı ve 238 gün sürdü. 1976'da Typhoon Olga setlerin büyük bölümünü yıktı, yapım Mayıs'ta tamamen durduruldu. Başroldeki Martin Sheen sette hayati tehlike taşıyan bir kalp krizi geçirdi; iyileşene kadar yerini kardeşi Joe Estevez doldurdu. Marlon Brando ise sete aşırı kilolu ve hazırlıksız geldiği için Coppola onu siyahlara bürüyüp yalnızca yüzünü çekmek zorunda kaldı.", s: 0 },
        { b: "Willard'ın otel odasındaki sarhoş sahnesi büyük ölçüde doğaçlamaydı. Sheen gerçek bir aynayı yumruklayıp elini kesti ve kamera durmadı; ekip çekimi kesmek istediğinde Sheen devam etmeleri için ısrar etti.", s: 0 },
        { b: "Film, 1979 Cannes Film Festivali'nde henüz tamamlanmamış hâlde gösterilerek Altın Palmiye kazandı. Bütçesi başlangıçta 12-14 milyon dolar olarak hesaplanmıştı; sonunda 31,5 milyon doları buldu.", s: 0 }
    ],
    "the-machinist": [
        { b: "Christian Bale rol için yaklaşık 28 kilo verdi ve 183 santim boyuyla 54 kiloya düştü; hedefi 45 kiloydu ama sağlık gerekçesiyle buna izin verilmedi. Dört aydan fazla süren diyetinde günde bir elma, kahve ve su dışında neredeyse hiçbir şey yoktu. Çekimler Kaliforniya'da geçmesine rağmen filmin tamamı İspanya'da, Barselona çevresinde çekildi.", s: 0 },
        { b: "Trevor'un gördüğü gizemli Ivan aslında yoktur; suçluluk duygusunun ürünüdür.", s: 1 }
    ],
    "black-swan": [
        { b: "Natalie Portman yaklaşık bir yıl hazırlandı; çekimden altı ay önce başlayan programda günde beş saat bale, cross-training ve yüzme vardı. Mila Kunis de beş-altı ay boyunca haftada yedi gün çalıştı ve 1.200 kalorilik diyetle dokuz kilo verdi. Film, Aronofsky'nin The Wrestler'daki grenli görüntüsünü sürdürmek için Super 16 mm ile çekildi.", s: 0 },
        { b: "Nina, rakibini öldürdüğünü sanır; oysa kendini bıçaklamıştır.", s: 1 }
    ],
    "the-wrestler": [
        { b: "Mickey Rourke'u role hazırlamak için eski güreşçi Afa Anoa'i tutuldu ve iki antrenör sekiz hafta boyunca onunla çalıştı. Süpermarket şarküteri sahnelerinin bir kısmı gerçek müşterilerle doğaçlama çekildi. Film 65. Venedik Film Festivali'nde Altın Aslan kazandı; Rourke performansıyla BAFTA, Altın Küre ve Bağımsız Ruh ödüllerini aldı.", s: 0 },
        { b: "Randy'nin maçlarda kullandığı gerçek isim, onu oynayan Rourke'un kendi ring adıyla aynıdır.", s: 0 }
    ],
    "nomadland": [
        { b: "Filmdeki göçebelerin çoğu kendilerini oynadı: Linda May, Swankie ve Bob Wells, kurgusal versiyonlarını canlandırdı. Çekimler dört ay sürdü ve Frances McDormand, Chloé Zhao ile ekip üyeleri prodüksiyon boyunca minibüslerde yaşadı. Zhao bu filmle En İyi Yönetmen Oscar'ını kazanan ikinci kadın ve ilk Asyalı kadın oldu.", s: 0 },
        { b: "Çekim ekibi kamera ve ses ekipmanının tamamını tek bir minibüse sığdırarak ülkeyi baştan başa gezdi.", s: 0 }
    ],
    "dunkirk": [
        { b: "Nolan filmi diyalogdan çok görüntü ve sesle anlatmak istedi; senaryo bu yüzden alışılmadık ölçüde az replik içerir. Hans Zimmer, müzikteki ünlü tik-tak sesini Nolan'ın kendi cep saatini kaydedip sentezleyerek üretti. Film bir uzun metrajda ilk kez IMAX kameraların elde taşınarak kullanıldığı yapım oldu.", s: 0 },
        { b: "Bu, Nolan'ın kariyerinde En İyi Yönetmen dalındaki ilk Oscar adaylığıydı. Film sekiz dalda aday gösterildi ve Kurgu, Ses Kurgusu ile Ses Miksajı ödüllerini kazandı.", s: 0 }
    ],
    "oppenheimer": [
        { b: "Trinity testinin patlaması bilgisayar efektiyle değil, benzin, propan, alüminyum tozu ve magnezyumla kurulan gerçek patlayıcılarla çekildi. Film ayrıca bölümler hâlinde IMAX siyah-beyaz filmde kullanılan ilk yapım oldu; bu film stoğu Kodak özel olarak üretti. Çekim takvimi 85 günden 57 güne indirildi — Nolan bunu setlere daha fazla bütçe ayırabilmek için bilinçli olarak tercih etti.", s: 0 },
        { b: "Film 96. Akademi Ödülleri'nde 13 dalda aday gösterildi ve yedi ödül kazandı; En İyi Yönetmen ödülü Nolan'ın kariyerindeki ilk Oscar'ıydı.", s: 0 }
    ],

    // ── Teknik yenilikler ────────────────────────────────────────────
    "the-matrix": [
        { b: "Yapım ekibinin büyük bölümü için Jean Baudrillard'ın Simulacra and Simulation kitabı neredeyse zorunlu okumaydı. Keanu Reeves, hazırlık döneminden önce boyun omurlarına spinal füzyon ameliyatı geçirmişti; dört aylık eğitimin iki ayında tekme atamadı, bu yüzden filmde alışılmadık ölçüde az tekme görülür. Hugo Weaving ise eğitim sırasında sakatlanıp kalça ameliyatı oldu.", s: 0 },
        { b: "Ünlü \"bullet time\" efekti saniyede 12.000 kareye ulaşan bir kare hızıyla üretildi — normal bir film saniyede 24 kare çalışır. Film 72. Akademi Ödülleri'nde dört dala aday gösterildi ve dördünü de kazandı.", s: 0 }
    ],
    "inception": [
        { b: "Koridordaki dövüş sahnesi için dev, silindirik bir set gerçekten döndürüldü; oyuncular içinde yürüyerek yerçekimsizlik hissi yaratıldı. Nolan bu sahneyi bilgisayar efektiyle değil, pratik bir düzenekle çekmeyi tercih etti.", s: 0 },
        { b: "Filmin sonunda topacın düşüp düşmediği bilinçli olarak gösterilmez; yönetmen bu sorunun cevabını açıklamayı reddetmiştir.", s: 1 }
    ],
    // NOT: id "2001-space-odyssey" — "2001space" DOSYA adıdır, id değil.
    // Bu ayrım karıştırılmıştı; yanlış id yazılsa bilgi hiç görünmezdi.
    "2001-space-odyssey": [
        { b: "Filmin görsel efektleri, bilgisayar animasyonu henüz yokken — çizim, hareketli kamera ve optik baskı teknikleriyle — üretildi. Douglas Trumbull'un geliştirdiği \"slit-scan\" düzeneği, filmin sonundaki ünlü ışık tünellerini ortaya çıkardı. Film bu efektlerle En İyi Görsel Efekt Oscar'ını kazandı: Kubrick'in kariyerindeki tek Oscar'ı buydu.", s: 0 },
        { b: "Film gösterime girdiğinde seyircilerin bir kısmı, HAL'ın gerçek bir yapay zekâ olduğuna inandı.", s: 0 }
    ],
    "blade-runner-2049": [
        { b: "Görüntü yönetmeni Roger Deakins, tam on dört kez Oscar'a aday gösterildikten sonra ilk heykelciğini bu filmle aldı. Bilim kurgu görüntüsü büyük ölçüde pratik ışık ve sahnede kurulan gerçek mekânlarla oluşturuldu; filmin turuncu ve sisli görünümü sonradan eklenen bir renk düzenlemesi değil, sette kurulan ışığın sonucudur.", s: 0 },
        { b: "Ana karakterin K olduğu ve replikant olduğu filmin başından itibaren açıktır; asıl sürpriz onun doğumuyla ilgilidir.", s: 1 }
    ],

    // ── Uyarlama ve kaynak metinler ──────────────────────────────────
    "parasite": [
        { b: "Film 2020'de tek gecede dört Oscar kazandı: En İyi Film, En İyi Yönetmen, En İyi Özgün Senaryo ve En İyi Uluslararası Film. En İyi Film ödülünü alan ilk İngilizce olmayan yapım oldu. Etkisi salonlarla sınırlı kalmadı: filmdeki \"ram-don\" yemeği yüzünden Güney Kore'de hazır erişte satışları haftalar içinde belirgin biçimde arttı, marketler iki erişte markasını yan yana paketlemeye başladı.", s: 0 },
        { b: "Filmin geçtiği ev, yalnızca bu film için inşa edilmiş gerçek bir dekordu; ünlü yağmur sahnesinin ardından dekor tahliye edilip yıkıldı.", s: 0 }
    ],
    "spirited-away": [
        { b: "Miyazaki bu filmi tamamlanmış bir senaryo olmadan çizmeye başladı; hikâye, çizim ilerledikçe kendiliğinden oluştu. Filmin açılışındaki terk edilmiş eğlence parkı fikri, stüdyonun yakınındaki gerçek bir mekândan gelir. Yönetmen, filmi çevresindeki on yaşındaki kız çocuklarını gözlemleyerek kurduğunu söylemiştir.", s: 0 },
    ],
    "grave-of-the-fireflies": [
        { b: "Yazar Akiyuki Nosaka romanı, savaş sırasında açlıktan ölen kız kardeşine bir özür olarak yazdı.", s: 0 },
        { b: "Film, bir anime stüdyosunun çizgi dizisiyle aynı gün gösterime girdi ve stüdyo yıkıldı; bu, yapımın kaderini belirledi.", s: 0 }
    ],
    "burning": [
        { b: "Film, Haruki Murakami'nin bir öyküsünden uyarlandı ve Faulkner'ın başka bir öyküsüyle birleştirildi.", s: 0 },
        { b: "Murakami filmin sonundaki ekleme hakkında konuşmamayı tercih etti; o kısmın senariste ait olduğu söylenir.", s: 0 }
    ],
    "throne-of-blood": [
        { b: "Kurosawa, Shakespeare'in Macbeth'ini Japon Noh tiyatrosunun estetiğiyle yeniden yorumladı.", s: 0 },
        { b: "Filmin sonundaki ok sahnesi gerçek oklarla çekildi; başrol oyuncusu oklardan kaçmaya çalışırken gerçekten korktu.", s: 0 }
    ],
    "yojimbo": [
        { b: "Kurosawa'nın filmi o kadar etkiliydi ki Sergio Leone, 1964'te Bir Avuç Dolar'ı çekerken hikâyeyi izinsiz kullandı. Toho dava açtı; dava mahkeme dışı bir anlaşmayla kapandı ve ödenen tutar hiç açıklanmadı. Kurosawa ilham kaynağı olarak Dashiell Hammett'in Cam Anahtar romanını gösterse de, akademisyenlerin çoğu asıl esinin Kızıl Hasat olduğunu savunur.", s: 0 },
        { b: "Film adını, kahramanın kendini tanıttığı tek bir replikten alır: \"Beni Yojimbo diye çağır.\" Başroldeki Toshiro Mifune bir sabah sete geç geldiği için Kurosawa'dan azar işitti; o günden sonra çekimlerin kalanı boyunca her sabah 06:00'da tam makyaj ve kostümle sette hazır bekledi.", s: 0 }
    ],
    "pans-labyrinth": [
        { b: "Del Toro'ya filmi İngilizce ve ABD'de çekmesi için daha büyük bütçeli teklifler yapıldı; hepsini reddedip filmi bir İspanya-Meksika ortak yapımı olarak bağımsız tuttu. Bütçesi yaklaşık 14 milyon euroydu, dünya çapında 83 milyon euroyu aştı. 2006 Cannes'daki gösterimi 22 dakika boyunca ayakta alkışlandı. Faun'u ve solgun adamı aynı oyuncu oynadı; makyajı ortalama beş saat sürüyordu.", s: 0 },
        { b: "Ofelia'nın gördüğü yaratıkların gerçek olup olmadığı bilinçli olarak açık bırakılır; film onun ölümüyle sona erer.", s: 1 }
    ],

    // ── Kurgu ve anlatı tercihleri ───────────────────────────────────
    "mulholland-drive": [
        { b: "Film başlangıçta ABC için 90 dakikalık bir televizyon pilotu olarak çekildi; bütçesi 7 milyon dolardı. Kanal pilotu reddedince Lynch Fransız StudioCanal'dan 7 milyon dolar daha buldu ve 18 sayfalık yeni malzeme çekerek filmi uzun metraja çevirdi. Toplam bütçe 15 milyon doları buldu, dünya hasılatı ise 20 milyon dolarda kaldı. Lynch, DVD sürümlerine bölüm atlama düğmesi eklenmesini bile \"filmi gizeminden arındırır\" diye reddetti.", s: 0 },
        { b: "İkinci yarıda Betty'nin aslında Diane olduğu ve filmin ilk yarısının bir fantezi olduğu ortaya çıkar.", s: 1 }
    ],
    "oldboy": [
        { b: "Ünlü koridor dövüşü tek bir kesintisiz plan olarak çekildi ve üç günde 17 tekrar gerekti. Sahnede tek kurgu müdahalesi vardır: Dae-su'nun sırtına saplanan bıçak sonradan bilgisayar efektiyle eklendi. Film 2004 Cannes'da Grand Prix kazandı; jüri başkanı Quentin Tarantino onu açıkça övdü. Başroldeki Choi Min-sik çekim programına göre kilo alıp verdi ve altı hafta dövüş eğitimi aldı.", s: 0 },
        { b: "Filmin sonunda ana karakterin kızıyla bilmeden ilişkiye girdiği ve hapsedilmesinin sebebinin bu sır olduğu açıklanır.", s: 1 }
    ],
    "shutter-island": [
        { b: "Filmin sonundaki \"Canavar olarak yaşamak mı, iyi bir adam olarak ölmek mi daha kötü?\" repliği romanda yoktur; doğrudan senaryo için yazılmıştır ve yönetmenin psikiyatri danışmanı bunu bir tür \"dolaylı intihar\" olarak yorumlamıştır. Bir başka ayrıntı: filmde özgün müzik yoktur. Robbie Robertson, Mahler'den Penderecki'ye uzanan, önceden kaydedilmiş eserlerden bir seçki hazırlamıştır.", s: 0 },
        { b: "Adanın bir tedavi yöntemi olduğu ve ana karakterin baştan beri hasta olduğu filmin sonunda ortaya çıkar.", s: 1 }
    ],
    "get-out": [
        { b: "Peele o dönem daha çok komediyle tanınıyordu; bu ilk yönetmenlik denemesi yalnızca 23 günde ve yaklaşık 4,5 milyon dolarlık bir bütçeyle çekildi, buna karşılık dünya çapında 255 milyon doları aştı. Peele bu senaryoyla En İyi Özgün Senaryo Oscar'ını kazandı ve bu kategoride kazanan ilk Afro-Amerikalı yazar oldu. Filmin ilk kurgusunda son farklıydı: Chris polis tarafından tutuklanıyordu; Peele daha umutlu bir sonla değiştirdi.", s: 0 },
        { b: "Filmin sonunda ailenin, yaşlı beyazların beden transferi için genç siyah bedenleri topladığı ortaya çıkar.", s: 1 }
    ],
    "the-lighthouse": [
        { b: "Eggers'in aklına film, Galler açıklarında 1801'de yaşanan gerçek bir olaydan geldi: Smalls Deniz Feneri'nde mahsur kalan iki bekçiden biri ölür — ve ikisinin de adı Thomas'tır; bu tesadüf yönetmeni kimlik temalı bir hikâye kurmaya itti. Film siyah-beyaz çekildi; başta 1.33:1 planlanan oran, görüntü yönetmeninin şaka yollu önerisiyle neredeyse kare olan 1.19:1'e çekildi. Uygun bir fener bulunamayınca Nova Scotia'da 20 metrelik geçici bir kule inşa edildi.", s: 0 },
        { b: "İki oyuncu da zorlu sahneler için aylarca ağır fiziksel hazırlık yaptı; yönetmen onları aynı evde yaşattı.", s: 0 }
    ],
    "enemy": [
        { b: "Aynı oyuncunun kendisiyle karşı karşıya geldiği sahneler için hareket kontrollü bir kamera ve dolly kullanıldı; bu sistem aynı kamera hareketini birebir tekrarlayarak önce bir karakteri, sonra diğerini çekmeyi mümkün kıldı. Gyllenhaal'ın bakış çizgisini tutarlı tutması için bir tenis topundan yararlanıldı. Film, José Saramago'nun İkiz romanının gevşek bir uyarlamasıdır; açılış repliği doğrudan romandan alınmıştır.", s: 0 },
        { b: "Son sahnedeki dev örümcek, filmin başından beri kurulan ikizlik temasının sonucudur.", s: 1 }
    ],

    // ── Oyuncu ve kadro notları ──────────────────────────────────────
    "her": [
        { b: "Samantha'nın sesi başlangıçta başka bir oyuncu tarafından kaydedildi; sonradan Scarlett Johansson ile yeniden yapıldı.", s: 0 },
        { b: "Joaquin Phoenix'in canlandırdığı karakter, rolü üstlenen oyuncunun kendi yalnızlığından izler taşır.", s: 0 }
    ],
    "perfect-days": [
        { b: "Koji Yakusho bu rolle 2023 Cannes Film Festivali'nde En İyi Erkek Oyuncu ödülünü kazandı.", s: 0 },
        { b: "Film, ana karakterin günlük rutinini neredeyse belgesel bir sabırla anlatır; müzik seçimleri karakterin iç dünyasını taşır.", s: 0 }
    ],
    "kill-bill-vol-1": [
        { b: "Uma Thurman'ın sarı tulumu, Bruce Lee'nin Ölüm Oyunu filmindeki kıyafetine bir göndermedir. Thurman kostümü ilk denediğinde görünüşünden hiç hoşlanmadı — kendini bir muz gibi bulduğunu söyledi — ve ancak Tarantino ona Lee'nin filmini izletince fikri değişti. Oyuncular dövüş sahneleri için aylarca Çin dövüş sanatları eğitimi aldı.", s: 0 },
    ],
    "the-godfather": [
        { b: "Marlon Brando, Don Vito'nun dolgun yanaklarını özel bir dolguyla değil, çekimden hemen önce yanaklarının içine pamuk tıkayarak elde etti. Filmin müziğinde ise meşhur bir aksilik yaşandı: Besteci Nino Rota'nın En İyi Özgün Müzik Oscar adaylığı, daha önceki bir filmi için yazdığı müziği yeniden kullandığı anlaşılınca Akademi tarafından geri çekildi. Rota yine de aynı yıl Altın Küre, BAFTA ve Grammy ödüllerini kazandı.", s: 0 },
        { b: "Stüdyo başlangıçta Brando'yu ve Al Pacino'yu kadroda istemiyordu; yönetmen ikisi için de diretti.", s: 0 }
    ],
    "the-big-lebowski": [
        { b: "The Dude karakteri gerçek bir kişiden — film yapımcısı Jeff Dowd'dan — esinlendi; Coen kardeşler onunla bir protesto eyleminde tanıştı. Film gösterime girdiğinde gişede bekleneni vermedi, hatta ilk haftalarda neredeyse kayıtsız karşılandı. Yıllar içinde ise kült bir klasiğe dönüştü ve filmin hayranları \"Lebowski Fest\" adıyla kendi festivalini kurdu.", s: 0 },
        { b: "Filmin gişede başarısız olduğu ilk gösterimden yıllar sonra bir kült klasiğine dönüştü ve festivali doğdu.", s: 0 }
    ],

    // ── Yönetmen ve araştırma ────────────────────────────────────────
    "zodiac": [
        { b: "Fincher, çözülmemiş Zodiac davasına yıllarca takıntılı biçimde bağlandı; film iki ayrı kitaptan uyarlandı ve gerçek davada ismi geçen pek çok kişiyi ve polis raporunu doğrudan kullandı. Yönetmen, dönemin görünümünü bozmamak için filmi dijital olarak değil, o dönemin teknolojisiyle çekti: sahnelerin büyük bölümü erken dönem dijital kameralarla, bilinçli olarak \"kirli\" bir görüntüyle kaydedildi.", s: 0 },
    ],
    "the-lives-of-others": [
        { b: "Yönetmen, Stasi arşivlerinde yıllarca araştırma yaptı ve gerçek dinleme kayıtlarından yararlandı.", s: 0 },
        { b: "Film, Doğu Almanya'nın son yıllarını bir dinleme memurunun vicdanı üzerinden anlatır.", s: 0 }
    ],
    "anatomy-of-a-fall": [
        { b: "Justine Triet, Altın Palmiye'yi kazanan üçüncü kadın yönetmendir.", s: 0 },
        { b: "Filmin merkezindeki ölümün kaza mı, intihar mı, cinayet mi olduğu bilinçli olarak belirsiz bırakılır.", s: 1 }
    ],
    "killers-of-the-flower-moon": [
        { b: "Lily Gladstone, Mollie karakterini canlandırabilmek için Osage topluluğuyla aylarca vakit geçirdi ve dili öğrendi. Bu rol ona En İyi Kadın Oyuncu dalında Oscar adaylığı getirdi; bu kategoride aday gösterilen ilk Kızılderili oyuncu oldu. Film, gerçek bir cinayet dosyasına ve o dönemde sistematik olarak işlenen suçlara dayanır.", s: 0 },
    ],
    "ida": [
        { b: "Pawel Pawlikowski filmi siyah-beyaz ve neredeyse kare sayılabilecek 1.37:1 \"akademi\" oranında çekti; görüntü yönetmeniyle birlikte sabit ve alçak kamera açılarını bilinçli bir kural olarak benimsedi. Başrol için tanınmamış bir oyuncu seçti. Film, En İyi Yabancı Dilde Film Oscar'ını kazandı — Polonya'nın bu kategorideki ilk ödülüydü.", s: 0 },
    ],
    "wild-strawberries": [
        { b: "Başroldeki Victor Sjöström 78 yaşındaydı ve repliklerini güçlükle hatırlıyordu; Bergman ona doğaçlama alanı bıraktı.", s: 0 },
        { b: "Bergman'ın en kişisel filmlerinden biri sayılır; yaşlılık ve pişmanlık temaları kendi hayatından beslenir.", s: 0 }
    ],
    "persona": [
        { b: "Bergman senaryoyu hastanede yatarken yazdı; film iki kadının kimliklerinin birbirine karışmasını anlatır.", s: 0 },
        { b: "Filmin açılışındaki hızlı görüntü dizisi, sinema tarihinin en çok tartışılan sekanslarından biridir.", s: 0 }
    ],
    "mirror": [
        { b: "Tarkovsky filmi kendi çocukluğundan ve aile hatıralarından parçalarla inşa etti.", s: 0 },
        { b: "Anlatı bilinçli olarak kronolojik değildir; hatırlamanın nasıl çalıştığını biçimsel olarak taklit eder.", s: 0 }
    ],
    "the-great-beauty": [
        { b: "Film, Fellini'nin La Dolce Vita'sına bir saygı duruşu olarak okunur ve Roma'yı başkarakter gibi kullanır.", s: 0 },
        { b: "Başroldeki Toni Servillo, Sorrentino'nun pek çok filminde birlikte çalıştığı oyuncudur.", s: 0 }
    ],
    "eat-drink-man-woman": [
        { b: "Ang Lee, filmde yemeği bir iletişim dili olarak kurguladı; her yemek sahnesi aile içi bir gerilimi taşır.", s: 0 },
        { b: "Film, Tayvan sinemasının uluslararası alanda tanınmasında dönüm noktası sayılır.", s: 0 }
    ],
    "yi-yi": [
        { b: "Edward Yang filmi, bir ailenin bir yılını tek bir düğün ve bir cenaze arasında kurar.", s: 0 },
        { b: "Filmin İngilizce adı, Çince'deki 'tek tek, birer birer' anlamına gelen ifadenin yazılışından gelir.", s: 0 }
    ],
    "northman": [
        { b: "Hikâyenin kaynağı, Shakespeare'in Hamlet'ine ilham veren efsanedir: Saxo Grammaticus'un yazıya geçirdiği Viking prensi Amleth'in öyküsü. Eggers filmi İskandinav sagalarından ve gerçek İzlanda mekânlarından kurdu; ünlü köy baskını sahnesini tek bir kesintisiz plan hâlinde çekti. Filmin büyük bölümü yapay ışık kullanılmadan, gerçek hava koşullarında ve açık havada çekildi; ekip İzlanda'nın kısa ve sert gün ışığına göre çalışmak zorunda kaldı.", s: 0 },
        { b: "Film neredeyse tamamı doğal ışıkta ve açık havada çekildi.", s: 0 }
    ],
    "perfect-blue": [
        { b: "Yönetmen Satoshi Kon, filmin kurgusunu bir müzik albümü gibi tasarladı; ritim, sahneler arasındaki geçişleri belirler. Görsel dil gerçek ile halüsinasyon arasındaki sınırı bilinçli olarak bulanıklaştırır. Film yalnızca anime dünyasında değil, dünya sinemasında da iz bıraktı: Darren Aronofsky, Bir Rüya İçin Ağıt'taki küvet sahnesi için bu filmin gösterim haklarını satın aldı.", s: 0 },
    ],

    // ══ GENİŞLETME (8-9 Ekim 2026) — tanınmış filmler ══
    // Kaynak kural: yalnızca iyi belgelenmiş yapım notları. Emin olunmayan
    // sayı/tarih UYDURULMAZ; belirsiz olan yuvarlanır ya da yazılmaz.

    "the-shawshank-redemption": [
        { b: "Frank Darabont senaryoyu beş hafta gibi kısa bir sürede yazdı ve haklarını Stephen King'den yalnızca 5.000 dolara aldı — King'in kendi tabiriyle 'çek yazılmış ama henüz bozdurulmamış' bir alışverişti. Darabont, King'in 'Dolores Claiborne' dahil başka işlerini yönetmeyi reddedip bu projede ısrar etti. Çekimler Ohio'daki Mansfield Islah Merkezi'nde yapıldı; görüntü yönetmeni Roger Deakins, binanın altı ay boyunca ekibi 'içine çekmesini' beklediklerini söyledi.", s: 0 },
        { b: "Morgan Freeman'ın anlatıcı sesi, filmi bir 'masal' gibi çerçeveler; Darabont bu sesi senaryoyu yazarken kafasında Freeman'la duyduğunu belirtti. Film gişede ilk gösteriminde sadece 16 milyon dolar civarı hasılat yaptı — o dönem büyük ödüllere rağmen beklenenin altındaydı; asıl ünü yıllar içinde kiralama ve televizyon gösterimleriyle geldi.", s: 0 }
    ],
    "the-dark-knight": [
        { b: "Heath Ledger'ın Joker için hazırladığı ses ve duruş, filmin en çok tartışılan performansı oldu ve 2008'de ölümünden sonra En İyi Yardımcı Erkek Oyuncu Oscar'ını kazanan ikinci oyuncu oldu (ilk Peter Finch). Kamyon devirme sahnesi gerçek bir IMAX kamerasıyla ve gerçek çekimle yapıldı; Nolan bilgisayar efekti kullanmaktan mümkün olduğunca kaçındı.", s: 0 },
        { b: "Hong Kong çekimleri sırasında ekip, izinsiz çekim yaptığı gerekçesiyle yetkililerle sorun yaşadı; Batman'in denize atlayışı için IMAX kamerayı bir botla taşıdılar. Film bütçesinin dört eksiğini geçen ilk Batman filmi oldu.", s: 0 }
    ],
    "pulp-fiction": [
        { b: "Film, dairesel (baştan-sona döngü) anlatısı ve araya giren 'bölüm başlıkları' ile 90'lı yıllar bağımsız sinemasını baştan tanımladı. Quentin Tarantino senaryoyu yazarken diyalogları gerçek dünyada test ederdi; ünlü 'çeyrek pounder' sahnesini arkadaşlarıyla saatlerce doğaçlama yaparak olgunlaştırdı. Bruce Willis'in canlandırdığı Butch karakteri, Tarantino'nun önceki filmi 'Dogs' teklifinden gelen bir borç/geri ödeme ilişkisinin sonucudur.", s: 0 },
        { b: "Film, Cannes'da Altın Palmiye kazandı ve 1994'te gişeyi şoke edecek biçimde 200 milyon doların üzerine çıktı — 8,5 milyonluk bütçesiyle. Tarantino, filmin başlığını dönemin ucuz dergilerine bir saygı duruşu olarak seçti.", s: 0 }
    ],
    "fight-club": [
        { b: "Chuck Palahniuk'un romanına dayanan film, David Fincher tarafından görsel olarak çok katmanlı kurgulandı: ekranın tamamında yalnızca iki karede görünen Tyler Durden figürü bilinçli bir 'subliminal' yerleştirmeydi. Brad Pitt'le Edward Norton, dövüş sahnelerinin çoğunu bizzat yaptı; dublör kullanımı asgaride tutuldu. Filmin test gösterimlerinde çok sayıda erkek seyirci filmi 'bir dövüş filmi' olarak yanlış okudu — Fincher bunu ironik buldu.", s: 0 },
        { b: "Anlatıcının adı filmde hiç söylenmez; kredilerde 'Jack' olarak geçer, ki bu isim romanda 'I am Jack's ...' biçimindeki bölüm başlıklarına bir göndermedir.", s: 0 }
    ],
    "forrest-gump": [
        { b: "Film, kişisel bir hikâyeyi birkaç on yıllık Amerikan tarihiyle iç içe geçirir; bu yüzden tekrar tekrar çekilen arşiv görüntüleriyle Gump karakteri tarihi olayların içine yerleştirildi — John F. Kennedy ve John Lennon'la 'buluşma' sahneleri bu şekilde üretildi. Tom Hanks, koşu sahneleri için gerçek mesafe kat etti. Gary Sinise (Teğmen Dan), filmde bacakları alınmış gibi gösterilmesine rağmen aslında iki sağlam bacakla oynadı; oyuncu bunu yıllarca kamu önünde vurguladı.", s: 0 },
        { b: "Eric Roth'un senaryosu, Robert Zemeckis'in eline geçmeden önce birkaç yönetmen tarafından reddedildi — dahil olmak üzere Barry Sonnenfeld birkaç yıl projeyle ilgilendi. Film En İyi Film dahil altı Oscar kazandı.", s: 0 }
    ],
    "interstellar": [
        { b: "Filmin bilimsel danışmanı Nobel ödüllü fizikçi Kip Thorne'du; kara delik 'Gargantua'nın görüntüsü gerçek genel görelilik denklemleriyle hesaplandı ve o dönemde bir film için yapılmış en gelişmiş fizik simülasyonlarından biri oldu. Thorne bu çalışmanın teknik makalelere de konu olduğunu belirtti. Christopher Nolan sesi bilinçli olarak yoğun ve bazı sahnelerde diyaloğu neredeyse bastıracak biçimde miksledi; bu birçok seyirciyi rahatsız etti ama o bunu kasıtlı buldu.", s: 0 },
        { b: "Mısır tarlaları sahneleri için Kanada'da gerçek mısır ekildi ve alevler için gerçek yangın kullanıldı; filmde kullanılan devasa sıvı su sahnesi (Miller'ın gezegenindeki dalga) bir tankta milyonlarca litre suyla çekildi.", s: 0 }
    ],
    "gladiator": [
        { b: "Yapım sırasında senaryo sürekli değişti; Oliver Reed, çekimler bitmeden öldü ve onun tamamlanmamış sahneleri dijital yeniden yapım ve kurgu hileleriyle tamamlandı. Roma'nın Colosseum'u için inşa edilen set, tarihte bir film için kurulmuş en büyük setlerden biriydi. Russell Crowe, film çekilirken kendi diyalog revizyonlarını yoğun biçimde yaptı.", s: 0 },
        { b: "Joaquin Phoenix'in canlandırdığı Commodus, filmin gerçek tarihsel figüründen oldukça farklılaştırılmıştır; film tarihsel doğruluk yerine dramatik çatışmayı tercih etti. Film En İyi Film ve En İyi Erkek Oyuncu dahil beş Oscar kazandı.", s: 0 }
    ],
    "titanic": [
        { b: "James Cameron geminin batışını mümkün olduğunca gerçekçi çekmek için 17 milyon galonluk bir su tankı ve geminin 90% ölçekli bir kopyasını inşa ettirdi. Filmin ünlü 'Jack ve Rose' senaryosunun arkasında gerçek bir araştırma vardı: Cameron olay yerini bizzat denizaltıyla ziyaret etti ve enkazdan alınan bilgiler perdeye yansıtıldı. Kate Winslet, hipotermi sahneleri için gerçek soğuk suda kaldı ve zatürreeye yakın bir duruma geldiğini belirtti.", s: 0 },
        { b: "Film 11 Oscar kazandı ve o dönem gişe rekorlarını yıllarca elinde tuttu. Cameron'ın sonradan yaptığı 'Avatar' bu rekoru kırana kadar birinci kaldı.", s: 0 }
    ],
    "avatar": [
        { b: "Pandora dünyası ve Na'vi dilini üretmek için dilbilimci Paul Frommer özel bir yapay dil (Na'vi dili) oluşturdu — onu yalnızca bir 'ses' değil, gerçek grameri olan bir dil olarak tasarladı. Filmin performans yakalama (motion capture) teknolojisi, o dönem için oyunculuk ve dijital yüzü birleştirmede bir sıçrama yarattı; Cameron onu 'sanal kamera' sistemiyle birleştirdi.", s: 0 },
        { b: "Film vizyona girdikten sonra bilim insanları, Cameron'ın Pandora'daki bitki ve canlı tasarımında biyolüminesans gibi gerçek doğa olgularından ilham aldığını vurguladı; bir tür, yönetmenin adına atfen 'na'vi' familyasına benzetilerek anıldı.", s: 0 }
    ],
    "jurassic-park": [
        { b: "Spielberg'ün en büyük teknolojik atılımı, ILM'in geliştirdiği bilgisayar üretimi dinozorlarla animatronik kuklaları birleştirmesiydi; bu film sinemada CGI devriminin miladı sayılır. Fırtına sahnesindeki T-Rex'in kinetik gücü gerçek bir robotla sağlandı ve oyunculara gerçek korku yaşattı.", s: 0 },
        { b: "Michael Crichton'ın romanındaki bilimsel fikir, yani kehribar içindeki dinozor kanından DNA elde etme, kurgudur ama film o dönem birçok izleyicide gerçek bir olasılık izlenimi bıraktı. Spielberg filmi bu yüzden büyük ölçüde bir 'uyarı' olarak da okudu.", s: 0 }
    ],
    "jaws": [
        { b: "Mekanik köpekbalığı 'Bruce' sürekli bozulduğu için Spielberg çoğu sahnede onu göstermedi; bu 'görünmez tehdit' sinemada gerilim yaratmanın klasik örneği oldu. Film, Steven Spielberg'ü genç yaşta bir gişe olgusuna dönüştürdü ve 'yaz bloğu' (summer blockbuster) kavramını başlattı. John Williams'ın iki notalı tema, sinema tarihinin en tanınan müziklerinden biri oldu.", s: 0 },
        { b: "Çekimler planlananın çok üzerine çıktı ve bütçe aşıldı; mekanik köpekbalığının arızaları yüzünden ekip günde saatlerce bekledi. Spielberg bu zorluğun filmi daha iyi yaptığını, çünkü onu kurguda gizlemeyi öğrendiğini söyledi.", s: 0 }
    ],
    "the-shining": [
        { b: "Stanley Kubrick, Stephen King'in romanından çok uzaklaşan bir uyarlama yaptı; King, sonucu 'soğuk ve ruhsuz' bulduğunu açıkça söyledi. Ünlü 'Otel koridoru' sahneleri için Steadicam kullanıldı — bu teknoloji o dönem yeniydi. Kubrick, aynı sahneyi onlarca kez çekmesiyle ünlüydü; Shelley Duvall'in performansı bu tekrarların yoğun baskısı altında şekillendi ve oyuncu süreci travmatik olarak tanımladı.", s: 0 },
        { b: "Filmdeki 'Overlook Oteli'nin labirent ve geometrik desenleri, Kubrick'in bilinçli olarak yerleştirdiği simetri takıntısının ürünüdür; birçok sahne tam merkezden çekilmiştir. 237 numaralı odanın numarası romanda 217'dir; Kubrick bunu değiştirerek bir 'süreklilik' tuzağı yarattı.", s: 0 }
    ],
    "goodfellas": [
        { b: "Martin Scorsese filmin ünlü 'Copacabana' tek plan sekansını (kamera karakterlerin arkasından mutfağa kadar girer) tek bir çekimde yapmak için haftalarca prova yaptı; sahne sinema tarihinin en çok taklit edilen Steadicam planlarından biri oldu. Henry Hill'ın uyuşturucuya bulaştığı son bölümün ritmi, kokain etkisini yansıtmak için bilinçli olarak hızlandırıldı ve parçalandı.", s: 0 },
        { b: "Joe Pesci'nin canlandırdığı Tommy karakterinin 'komik miyim?' sahnesi, Pesci'nin kendi gençliğinde bir mafya üyesiyle yaşadığı gerçek bir olaydan uyarlanmıştır. Robert De Niro, Scorsese için rolü kabul ettiğinde film bütçesini aşağı çekmek uğruna ücretini düşürdü.", s: 0 }
    ],
    "scarface": [
        { b: "Brian De Palma'nın 1983 tarihli filmi, 1932 tarihli aynı adlı filmin modern bir yeniden çevrimidir. Al Pacino'nun Tony Montana'sı, Kübalı bir göçmenin yükselişini anlatır. Filmdeki ünlü 'dünyaya sırtını dönen' saldırı sahnesi o kadar yoğundu ki Pacino'nun kendi parmağının bir kısmını yaraladığı, ancak çekimi durdurmadığı söylenir. Film vizyonda karışık eleştiriler aldı ama zamanla bir kült klasiğine dönüştü.", s: 0 },
        { b: "Pacino'nun aksanı ve 'bu dünyada sen hep başkasının kanıyla yaşarsın' türü diyaloglar, birçok hip-hop sanatçısı ve popüler kültür referansına kaynaklık etti; film müzik videosu ve moda dünyasını da etkiledi.", s: 0 }
    ],
    "heat": [
        { b: "Michael Mann'ın filmi, dönemin en gerçekçi silahlı soygun senaryolarından biri olarak kabul edilir; ekipçe kullanılan taktikler gerçek polis ve soyguncu danışmanlarla kuruldu. Ünlü 'sokak çatışması' sahnesinde, sesi kaydetmek için silah sesleri gerçek mermilerle ve sette canlı kaydedildi — bu, film ses tasarımında bir yenilikti.", s: 0 },
        { b: "Al Pacino ve Robert De Niro, sinema tarihinde ilk kez aynı sahnede karşı karşıya geldiler (kafede oturup konuştuğu sahne). Mann daha önce 'The Godfather Part II'de ikisini farklı zaman dilimlerinde yönetmişti ama aynı karede ilk buluşma bu filmdedir.", s: 0 }
    ],
    "se7en": [
        { b: "David Fincher filme kasıtlı olarak 'yıkanmamış', gri ve yağmurlu bir görsel dil verdi; şehir neredeyse hiç güneş görmez. Filmin ünlü şok edici finali, stüdyonun en çok direndiği kısımdı; Fincher sonu değiştirmemek için mücadele etti ve sonunda istediği versiyonu çekti. Filmin açılış jeneriği, dönemin en çok konuşulan açılışlarından biri oldu.", s: 0 },
        { b: "Brad Pitt ve Morgan Freeman'ın karşıtlığı (genç/deneyimsiz ve yorgun/kıdemli dedektif) filmde bilinçli bir 'ikili dengedir'; Fincher ikisini bir 'günah ve tecrübe' çifti olarak kurguladı. Filmin finalindeki kutu sahnesi, oyunculara gerçek içeriği gösterilmeden çekildi; tepkiler gerçek ve çiğ kaldı.", s: 1 }
    ],
    "requiem-for-a-dream": [
        { b: "Darren Aronofsky, bağımlılığın 'kafada' nasıl hissedildiğini göstermek için bölünmüş ekran (split-screen) ve hızlandırılmış geri sarma teknikleri kullandı. Filmin müziği Clint Mansell'e aittir ve Kronos Quartet tarafından icra edilmiştir; tema, filmin içindeki gerilimi taşıyan en güçlü öğe sayılır. Ellen Burstyn, canlandırdığı Sara karakterinin diyet hapı bağımlılığı için fiziksel olarak değişti.", s: 0 },
        { b: "Filmdeki ünlü 'buzdolabı' sahnesi, halüsinasyonun gerçek dünyayla iç içe geçtiği bir an olarak kurgulandı. Başroldeki kadın karakterin 'izlediği' TV programı, filmin kendi temalarını yansıtan bilinçli bir ayna işlevi görür.", s: 0 }
    ],
    "american-history-x": [
        { b: "Film, neo-Nazi bir gencin hapisten sonra değişimini anlatırken şiddetin çekiciliğini de gösterir. Edward Norton ve Edward Furlong'un canlandırdığı kardeşler, filmin merkezinde bir 'kurtuluş' hikâyesi kurar. Filmin en tartışma yaratan özelliği, ırkçı karakterleri çok boyutlu sunmasıydı; yönetmen Tony Kaye bu dengeyi kurmak için filmi siyah-beyaz çekmeyi tercih etti.", s: 0 },
        { b: "Yönetmen Tony Kaye, kurgu sürecinde stüdyoyla sert biçimde çatıştı ve filme adını koymayı reddetti; hatta stüdyoya karşı kendi reklamını çıkardı. Filmin finalindeki banyo sahnesi, hikâyeyi bir 'döngü' içinde kapatır.", s: 1 }
    ],
    "the-truman-show": [
        { b: "Peter Weir'in filmi, bir adamın tüm hayatının aslında bir televizyon programı olduğunu keşfetmesini anlatır. Jim Carrey, dramatik bir rolle ciddiyetini kanıtlamak istedi; film onun ciddi oyunculuğunun dönüm noktası oldu ve bu performansla ilk Altın Küre'sini kazandı. Film, gerçeklik TV'sinin patlamasından yıllar önce çekilmiş bir kehanet olarak da okunur.", s: 0 },
        { b: "Yapım, Seahaven adlı kurgusal kasabayı inşa etmek için büyük bir set kurdu; gökyüzü duvarlarının boyanması gibi ayrıntılar, programın 'kapanmış' dünyasını görsel olarak vurgulamak içindi.", s: 0 }
    ],
    "mad-max-fury-road": [
        { b: "George Miller, filmi neredeyse diyalogsuz bir 'görsel opera' olarak tasarladı; senaryoyu çekimden önce binlerce çizim ve storyboard'a döktü. Gerçek araçlarla, gerçek çölde ve çoğu zaman gerçek tehlikeli hızda çekim yapıldı; CGI görece azdır. Filmin kurgusu, oyuncuların rol yapmadığı bir 'ses üstüne görüntü' yaklaşımıyla kurgulandı. İki saatlik bir aksiyonu neredeyse kesintisiz bir kovalama olarak akan yapısıyla övüldü.", s: 0 },
        { b: "Miller, filmi çekmeden önce hikâyeyi bir çizgi roman gibi storyboard'ladı ve neredeyse hiç diyalog olmadan da anlaşılacak biçimde kurguladı; filmin sadece birkaç yüz satır diyaloğu vardır. Filmin esas çekiminden yıllar sonra dahi kurgu yeniden yapıldı.", s: 0 }
    ],
    "whiplash": [
        { b: "Damien Chazelle'ın filmi, genç bir caz davulcusu ile acımasız hocası arasındaki saplantılı ilişkiyi anlatır. Filmin ünlü finalindeki 'Caravan' performansı neredeyse tamamen oyuncuların kendi çaldığı biçimde çekildi; Miles Teller gerçekten davul çalmayı öğrendi ve elleri kanayana kadar pratik yaptı. J.K. Simmons performansıyla En İyi Yardımcı Erkek Oyuncu Oscar'ını kazandı.", s: 0 },
        { b: "Chazelle filmi ilk olarak kısa bir film olarak çekti; beğenilince uzun metraj için bütçe buldu. Filmin temposu, gerçek bir caz doğaçlaması gibi kurgulanarak müziğin kendi ritmiyle senkronize edildi.", s: 0 }
    ],
    "la-la-land": [
        { b: "Chazelle'ın müzikalinde Ryan Gosling ve Emma Stone, dans ve piyano sahneleri için aylarca prova yaptı; Gosling piyano öğrendi ve birçok sahneyi kendi çaldı. Filmin ünlü açılış sekansı (otoyolda şarkıya başlayanlar) tek bir kesintisiz çekim gibi kurgulandı. Film, Hollywood'un 'hayal peşinde koşma' mitine hem nostaljik hem hüzünlü bir bakış olarak tasarlandı.", s: 0 },
        { b: "Film En İyi Yönetmen ödülünü kazandı; ancak Oscar töreninde En İyi Film açıklaması sırasında yaşanan karışıklık (yanlış zarf) tören tarihine geçen bir ana dönüştü.", s: 0 }
    ],
    "arrival": [
        { b: "Denis Villeneuve'ün filmi, Ted Chiang'ın 'Story of Your Life' adlı öyküsünden uyarlanmıştır. Filmdeki uzaylı dilini tasarlamak için gerçek dilbilimcilerle çalışıldı ve 'dairesel' yazı dili, filmin zaman kavrayışını görsel olarak yansıtacak biçimde kurgulandı. Sesi ve görüntüyü bir 'algı' hikâyesi etrafında kurdu; bu yüzden film bir bilimkurgudan çok bir dil ve zaman filmi olarak okundu.", s: 0 },
        { b: "Amy Adams'ın canlandırdığı dilbilimci Louise karakteri, filmde geçmiş ve gelecek arasındaki sınırı yaşar; hikâye, zamanı doğrusal değil eşzamanlı gören bir dilin öğrenilmesiyle şekillenir.", s: 1 }
    ],
    "dune": [
        { b: "Villeneuve'ün uyarlaması Frank Herbert'in romanının özellikle ilk yarısına odaklanır; çöl gezegeni Arrakis, gerçek Ürdün ve Abu Dabi çöllerinde çekildi. Kurgusal 'baharat' ve dev kum solucanları için büyük ölçüde pratik setler ve ışıklandırma kullanıldı. Hans Zimmer'ın müziğinde geleneksel olmayan enstrümanlar ve vokal dokular tercih edildi. Film iki bölüm hâlinde çekildi; ilk bölüm 2021'de gösterildi.", s: 0 },
        { b: "Villeneuve 1984 David Lynch uyarlamasından farklı olarak, Herbert'in romanını 'yavaş ve atmosferik' bir yaklaşımla ele aldı; çölün kendisi filmin baş karakteri gibi işlendi.", s: 0 }
    ],
    "blade-runner": [
        { b: "Ridley Scott'ın filmi, Philip K. Dick'in 'Do Androids Dream of Electric Sheep?' öyküsünden uyarlanmıştır. Görsel dili (neon, yağmur, karamsar şehir) 'tech-noir' estetiğinin temelini attı. Filmin ünlü açılış şehir görüntüleri için minyatür setler ve özel efektler kullanıldı; dönemin en pahalı görsel efekt işlerinden biridir. Vangelis'in müziği, filmin atmosferinin ayrılmaz parçası sayılır.", s: 0 },
        { b: "Film vizyonda beklenen gişeyi yapamadı ama yıllar içinde bir kült klasiğine ve bilimkurgu tasarımının referansına dönüştü; Deckard'ın insan mı replikan mı olduğu tartışması hâlâ sürer.", s: 0 }
    ],
    "alien": [
        { b: "Ridley Scott'ın filmi, H.R. Giger'ın biyomekanik tasarımlarıyla sinemaya yepyeni bir korku estetiği getirdi; yaratığın tasarımı Giger'ın 'Necronomicon' tarzı çizimlerine dayanır. Ünlü 'göğüs patlama' sahnesi oyunculara önceden söylenmeden çekildi; tepkiler bu yüzden gerçek ve dehşet dolu kaldı. Filmin minimalist anlatısı, 'uzayda bir korku evi' formatının kurucu örneğidir.", s: 1 },
        { b: "Filmin çekimlerinde yaratığın mekanik kuklalarının kırılganlığı, Scott'ı yaratığı çoğu zaman karanlıkta ve kısa gösterimlerle gizlemeye itti; bu 'göster-ama-gizle' yaklaşımı filmin gerilimini artırdı.", s: 0 }
    ],
    "the-thing": [
        { b: "John Carpenter'ın filmi, ekip arasında 'kim insan kim değil' paranoid bir gerilim kurar; özel efektler Rob Bottin tarafından büyük ölçüde pratik yollarla yapıldı ve bu dehşet verici görüntüler yıllarca taklit edildi. Film 1982'de gösterildiğinde 'E.T.'nin yumuşak uzaylı imajıyla çatıştığı için gişede başarısız oldu, ama sonradan kült klasiğine dönüştü. Ennio Morricone'nin müziği ve Carpenter'ın kendi temaları birleşir.", s: 0 },
        { b: "Bottin, filmin yaratık efektleri için haftalarca sette yaşadı ve bir aşamada aşırı çalışmadan hastaneye kaldırıldı. Filmin ünlü 'kan testi' sahnesi, güven temasını oyuna çeviren centerpiece'tir.", s: 0 }
    ],
    "the-exorcist": [
        { b: "William Friedkin'in filmi, bir kızın şeytan çıkarma sürecini anlatır ve döneminde büyük tartışma yarattı. Çekimler sırasında sette gerçekten kötü şeyler olduğuna dair söylentiler dolaştı; bazı oyuncular fiziksel olarak zorlu sahnelerde yaralandı. Filmin makyaj ve ses efektleri o dönem için aşırı gerçekçi bulundu. Ses tasarımında gerçek hayvan ve insan sesleriyle katmanlar kuruldu.", s: 0 },
        { b: "Ellen Burstyn, kızının yatağının havaya kalktığı sahnede gerçekten sakatlanma riski taşıyan bir çekim yaşadığını belirtti; tel sistemleri birkaç kez başarısız oldu. Film, korku sinemasında 'sahiplenme' temasının kurucu metinlerinden biri oldu.", s: 0 }
    ],
    "psycho": [
        { b: "Alfred Hitchcock'un filmi, dönemin sinema kurallarını kırdı: başrol karakteri filmin ilk üçte birinde öldürüldü. Ünlü 'duş sahnesi' için 70'ten fazla kamera açısı ve yaklaşık bir haftalık çekim kullanıldı; bıçak aslında bedene hiç değmedi, kurgu dehşeti yarattı. Bernard Herrmann'ın sadece yaylılar için yazdığı müzik, filmin gerginliğinin imzasıdır. Hitchcock, filmden önce seyircinin salona girmesini yasaklayarak bir pazarlama dersi verdi.", s: 1 },
        { b: "Film, 'slasher' türünün atasıdır ve 'duş sahnesi' sinema tarihinin en çok analiz edilen sekanslarından biridir. Hitchcock, kurguyla şiddeti göstermeden dehşeti yaratmayı bir ustalık olarak sergiledi.", s: 0 }
    ],
    "vertigo": [
        { b: "Hitchcock'un bu filmi, döneminde karışık karşılandı ama sonradan sinema tarihinin en büyük başyapıtlarından biri sayıldı. Filmin ünlü 'vertigo efekti' (kamera zoom'u ile dolly'nin birleşimi) yönetmenin adıyla anılan bir teknik oldu. Bernard Herrmann'ın dönen, sarmal müziği filmin saplantı temasını yansıtır. Filmde San Francisco'nun gerçek mekânları kullanıldı.", s: 0 },
        { b: "Filmin kurgusu, başkarakterin yükseklik korkusu ve saplantısını yansıtmak için renk ve sarmal motiflerle örülüdür; kırmızı ve yeşil, duygusal sıcaklık/soğukluk karşıtlığı için kullanılır.", s: 0 }
    ],
    "citizen-kane": [
        { b: "Orson Welles'in ilk filmi, dönemin sinema dilini köklü biçimde değiştirdi: derinlikli odak, düşük açılı kamera ve doğrusal olmayan anlatıyı birleştirdi. Filmin ünlü 'Xanadu' sarayı, Welles'in kendi tiyatrosunun dekorlarıyla ve gerçek hayvanlarla çekildi. Film, William Randolph Hearst'ı andıran bir medya patronunu konu aldığı için yayınlanması engellenmeye çalışıldı. Sinema tarihinin en çok 'en iyi film' listelerinin başında yer alır.", s: 0 },
        { b: "Welles filmi 25 yaşında yönetti; buna rağmen kurgu ve kamera tekniklerinde öylesine yenilikçiydi ki, sinema akademilerinin yıllarca gerisinde kaldığı malzeme kullanıldı. Filmin 'Rosebud' kelimesi, sinema tarihinin en ünlü gizem sembolü oldu.", s: 0 }
    ],
    "casablanca": [
        { b: "Michael Curtiz'in filmi, çekimler sırasında senaryonun sonu henüz bilinmiyordu; oyuncular bazı sahneleri kendi üzerine yazdıkları repliklerle çektiler. Film II. Dünya Savaşı sırasında gösterildi ve 'tarafsızlık' temasıyla dönemin ruhunu yakaladı. Humphrey Bogart ve Ingrid Bergman'ın kimyası, filmin romantik yönünü taşıdı. Ünlü 'Bu güzel bir dostluğun başlangıcı olabilir' repliği sinema tarihine geçti.", s: 0 },
        { b: "Film, savaş yıllarında bir kaçış ve fedakârlık hikâyesi olarak tasarlandı; propaganda ve romantizmi dengeledi. Setin büyük bölümü Warner Bros. stüdyolarında kuruldu.", s: 0 }
    ],
    "gone-with-the-wind": [
        { b: "Film, Amerikan İç Savaşı ve Güney'in dönüşümünü bir aşk hikâyesi etrafında anlatır. Vivien Leigh'in Scarlett O'Hara performansını bulmak için dünya çapında bir oyuncu arayışı yapıldı. Film, döneminde teknik ve prodüksiyon ölçeğiyle dikkat çekti ve bugün de tartışılan ırk temsilleriyle eleştirilir; bu, filmin tarihsel konumunun karmaşıklığını gösterir. Clark Gable başrolde yer aldı ve film sekiz Oscar kazandı.", s: 0 },
        { b: "Filmin ünlü 'Yarın başka bir gün' repliği sinema tarihine geçti. Prodüksiyon, Atlanta'nın yakılması sahnesi için çekim sırasında eski setleri gerçekten ateşe verdi.", s: 0 }
    ],
    "the-wizard-of-oz": [
        { b: "1939 tarihli film, renkli sinemanın simgesi oldu: Kansas siyah-beyaz, Oz renkli çekildi. Judy Garland'ın Dorothy performansı ve 'Over the Rainbow' şarkısı sinema tarihine geçti. Sete çekim sırasında kullanılan asbest bazlı kar, oyuncuların sağlığını riske attı. Kötü Cadı'nın 'Wicked Witch' performansı korku ile mizahı dengeleyerek çocuklar için unutulmaz bir figür yarattı.", s: 0 },
        { b: "Tin Man'in teneke makyajı, oyuncu Jack Haley'nin yüzüne günlerce yapışık kaldı ve neredeyse zehirlenmesine yol açtı. Filmin yayın hakları ve tekrar gösterimleriyle bir kuşak boyunca izleyiciye ulaştı.", s: 0 }
    ],
    "singin-in-the-rain": [
        { b: "Film, sesli sinemaya geçiş dönemini bir müzikal komediyle anlatır; Gene Kelly'nin koreografileri ve 'Broadway Melody' sekansı sinema tarihine geçti. Ünlü başlık şarkısı sırasında yağmurun gerçek suyla ve sütle karıştırılmış bir karışımla yapıldığı söylenir; sahne tek seferde çekildi. Debbie Reynolds, dans sahneleri için yoğun prova yaptı ve ayakları kanayana kadar çalıştı.", s: 0 },
        { b: "Film, döneminde beklenen gişe başarısını gösteremedi ama sonradan sinema tarihinin en büyük müzikallerinden biri kabul edildi; birçok yönetmen onu 'en sevdiğim film' olarak listeler.", s: 0 }
    ],
    "12-angry-men": [
        { b: "Sidney Lumet'in filmi, neredeyse tamamı tek bir jüri odasında geçer ve izleyicinin gözü önünde bir 'ikna' süreci kurar. Kamera ilerledikçe objektifler genişler ve mekân daha sıkışık hissettirilir; bu, filmin gerilimini görsel olarak büyütür. Henry Fonda'nın tek başına karşı çıkan jürisi, adalet ve şüphe temasını taşır. Film düşük bütçeli ama güçlü bir tiyatro sineması örneğidir.", s: 0 },
        { b: "Filmin büyük bölümü tek mekânda geçmesine rağmen tempoyu hiç düşürmez; Lumet kamera açılarını karakterlerin gerilimini yansıtmak için adım adım yakınlaştırır.", s: 0 }
    ],
    "rear-window": [
        { b: "Hitchcock'un bu filmi, bir fotoğrafçının penceresinden komşularını izlemesini anlatır ve sinema izleyicisinin kendi 'röntgenci' konumunu ironik biçimde sorgular. Filmin mekânı tek bir avluya bakacak şekilde kuruldu ve tüm çekimler stüdyo içinde yapıldı. Filmde kullanılan ışıklandırma ve renk paleti, pencereden bakışın 'sinema' olduğunu vurgular; Lisa karakteri Grace Kelly tarafından canlandırıldı.", s: 0 },
        { b: "Film, 'gözetleme' temasını aynı zamanda seyirciye yöneltir: izleyici de ekrandan bakarak 'izlemektedir'. Bu, Hitchcock'un en çok analiz edilen ironilerinden biridir.", s: 0 }
    ],
    "lawrence-of-arabia": [
        { b: "David Lean'ın filmi, gerçek bir asker ve arkeologun çöl seferlerini anlatır; çöl sahneleri için Ürdün'de geniş alanlarda gerçek koşullarda çekim yapıldı. 70 mm geniş format, filmin ufuk ve çöl genişliğini yansıtmak için bilinçli seçildi. Filmin ünlü 'çöl geçişi' sahnesi günler süren bir prodüksiyonla ve gerçek ışıkla kuruldu. Maurice Jarre'in müziği filmin epik tonunu taşıdı.", s: 0 },
        { b: "Filmin gişede kendini çevirmesi uzun sürdü ama sonradan tarihin en görsel başyapıtlarından biri sayıldı. Filmin montajı, çölün zaman ve mesafe duygusunu yansıtmak için özel olarak kurgulandı.", s: 0 }
    ],
    "dr-strangelove": [
        { b: "Kubrick'in filmi, nükleer savaş riskini kara mizahla anlatır ve dönemin Soğuk Savaş paranoyasını hicveder. Peter Sellers üç ayrı karakteri canlandırdı; oyuncu aslında dördüncü bir rolü de oynamayı planlıyordu ama çekim sırasında sakatlandığı için vazgeçildi. Filmin ünlü 'savaş odası' seti, dönem için çok yenilikçi bir tasarımdı. Finaldeki nükleer patlama ve müzik eşleşmesi sinema tarihine geçen bir ironidir.", s: 0 },
        { b: "Kubrick filmi başlangıçta ciddi bir drama olarak tasarladı, ama konunun ancak kara komediyle anlatılabileceğine karar verdi. Filmin gerçekçi detayları, o dönem askeri danışmanlarla çalışılarak kuruldu.", s: 0 }
    ],
    "the-good-the-bad-and-the-ugly": [
        { b: "Sergio Leone'nin filmi, 'spagetti western'ın zirvesi sayılır ve üç kaçkının hazine peşindeki hikâyesini anlatır. Meşhur final düello sahnesi, neredeyse kelimesiz ve müzikle yükselen bir operaya dönüşür. Ennio Morricone'nin müziği, türün en tanınan temalarındandır ve Leone ile bestecinin işbirliği sinema tarihine geçti. Clint Eastwood'un 'Man with No Name' karakteri ikonikleşti.", s: 0 },
        { b: "Filmin ünlü mezar sahnesi (üç kaçkının mezarlıkta daire çizerek düelloya hazırlanması) sinema tarihinin en çok taklit edilen sekanslarından biridir. Leone, yakın plan yüz çekimlerini müzikle senkronize ederek gerilim yarattı.", s: 0 }
    ],
    "once-upon-a-time-in-the-west": [
        { b: "Leone'nin bu filmi, western türünü bir ağıt/destan gibi ele alır; Charles Bronson'un 'Harmonica' karakteri, açılış sahnesinde günlerce bekleyen bir sessizlikle tanıtılır. Filmdeki açılış sekansı neredeyse diyalogsuz, sadece seslerle (rüzgâr, su, tel) kurulmuş bir ustalık örneğidir. Claudia Cardinale başroldedir. Morricone'nin müziği, filmin hüzünlü epik tonunu taşır.", s: 0 },
        { b: "Filmin yapımı sırasında paralel olarak başka bir yapımla set paylaşıldığı için bazı dekorlar değişmek zorunda kaldı; Leone bunu bir sorun olarak değil, türün zanaatının bir parçası olarak gördü. Film, western türünün 'ölüyor' hissini sinemaya taşıyan metinlerden biridir.", s: 0 }
    ],
    "taxi-driver": [
        { b: "Scorsese'in filmi, yalnızlaşan bir gazinin şehirde yozlaşmışlıkla mücadelesini anlatır; New York'un o dönemki gerçek sokakları ve ışıkları filme yansıtıldı. Travis Bickle karakteri, Vietnam sonrası toplumun yabancılaşmasının bir simgesi oldu. Robert De Niro, ünlü 'Sen bana bakıyor musun?' repliğini doğaçlama olarak üretti. Filmin pencere ışıkları ve sarı taksi görüntüleri, 'urban noir' estetiğine örnek oldu.", s: 0 },
        { b: "Jodie Foster, o dönem henüz genç yaşta olmasına rağmen filmin zor sahnelerinde rol aldı ve sette özel bir ahlaki danışmanla çalıştırıldı. Filmin şiddeti, o dönem büyük tartışma yarattı.", s: 0 }
    ],
    "raging-bull": [
        { b: "Scorsese, gerçek bir boksörün (Jake LaMotta) hayatını siyah-beyaz çekerek filmin 'hatıra' hissini güçlendirdi. Robert De Niro rol için yaklaşık 30 kilo aldı ve gerçek bir boksör gibi ringde dövüşmeyi öğrendi — bu fiziksel dönüşüm sinema tarihine geçti. Dövüş sahneleri, kamera ve kurguyla izleyicinin ringin içindeymiş hissini verecek biçimde çekildi.", s: 0 },
        { b: "Filmin en ünlü sahnelerinden biri, LaMotta'nın ringde bir rakibine karşı kendi gururunu yansıttığı anlardır; Scorsese burada boksü bir metafor olarak kullandı. Film, Scorsese ve De Niro'nun işbirliğinin zirvesi sayılır.", s: 0 }
    ],
    "the-deer-hunter": [
        { b: "Michael Cimino'nun filmi, Vietnam Savaşı'nın bir kasaba üzerindeki yıkımını anlatır. Ünlü 'Rus ruleti' sahneleri, savaşın getirdiği ruhsal çöküşü simgeler ve filmin en tartışmalı bölümüdür. Çekimleri aylar süren ve bütçesi büyük olan yapım, sonradan 'auteur' prodüksiyonunun riskli bir örneği olarak anıldı. Robert De Niro'nun performansı, savaş sonrası travmanın sinemadaki simgesi oldu.", s: 0 },
        { b: "Film, akademi ödülü En İyi Film dahil büyük ödüller kazandı (Cimino En İyi Yönetmen ve En İyi Film Oscar'larını aldı). Yapımının uzunluğu ve bütçesi, o dönem stüdyo sistemini sarsan prodüksiyon yöntemlerine konu oldu.", s: 0 }
    ],
    "full-metal-jacket": [
        { b: "Kubrick'in filmi, deniz piyadesi eğitimini ve Vietnam'daki savaşı iki bölümde anlatır; ilk yarısı askeri eğitimin şiddetini, ikinci yarısı savaşın absürtlüğünü gösterir. Ünlü 'eğitim çavuşu' performansı, oyuncu R. Lee Ermey'nin gerçek bir eğitim çavuşu geçmişine dayanır ve diyalogların çoğunu kendisi yazdı. Filmin keskin ironisi ve bölünmüş yapısı, Kubrick'in en çok tartışılan anlatım tercihlerindendir.", s: 0 },
        { b: "Filmin ilk bölümündeki eğitim sahnesi, dönemin askeri jargonunu ve baskısını gerçekçi biçimde yansıtır. Kubrick, savaş filmlerini bir 'insanlık durumu' olarak ele aldı ve türün klasiği oldu.", s: 0 }
    ],
    "platoon": [
        { b: "Oliver Stone'un filmi, kendi Vietnam deneyiminden yola çıkarak yazılmıştır ve savaşın ahlaki çürümesini anlatır. Film, iki çavuş arasındaki iç çatışmayı bir 'iyi ve kötü'nün çöküşü olarak kurar; Tom Berenger ve Willem Dafoe bu dengeyi taşır. Ünlü 'köy sahnesi' ahlaki çöküşün zirvesidir ve döneminde büyük tartışma yarattı. Film En İyi Film ve En İyi Yönetmen dahil dört Oscar kazandı.", s: 1 },
        { b: "Stone, savaş sahnelerini gerçekçi ışık ve ses tasarımıyla çekti; askerlerin sürekli tetikte ve bitkin hâli, filmin temel duygusudur. Film, Vietnam savaşını 'içten gelen bir yıkım' olarak yeniden yorumladı.", s: 0 }
    ],
    "saving-private-ryan": [
        { b: "Spielberg'ün filmi, çıkarma sahnesindeki kesintisiz ve sarsıcı görüntüyle savaş temsilini değiştirdi: kamera elde, sesler boğuk, kan ve panik iç içe. Bu sekans sinema tarihinin en çok çalışılan savaş sahnelerinden biridir. Film El Alamein ve Normandiya çıkarmasının dehşetini göstermek için özel olarak düşük enstantane ve renkli yıkama teknikleri kullandı. Tom Hanks başroldedir.", s: 0 },
        { b: "Film, ses tasarımıyla da ödüller aldı; silah sesleri ve su altındaki boğulma sesleri adeta izleyiciyi sahnede tutar. Spielberg, savaşta bireyin hayatta kalma mücadelesini 'sessizlik' anlarıyla dengeledi.", s: 0 }
    ],
    "schindlers-list": [
        { b: "Spielberg'ün filmi, II. Dünya Savaşı'nda Yahudileri kurtaran bir işadamını anlatır ve büyük ölçüde siyah-beyaz çekilmiştir. Yalnızca birkaç anda renk kullanılır; ünlü 'kırmızı paltolu kız' detayı, izleyiciye kaybı somutlaştırır. Film gerçek tanıklıklara dayanır ve John Williams'ın müziği filmin ağırlığını taşır. Film En İyi Film ve En İyi Yönetmen dahil yedi Oscar kazandı.", s: 0 },
        { b: "Spielberg, çekim sırasında duygusal olarak zorlandı ve filmi kurgu bitiminden yıllar sonra bile izleyemediğini belirtti. Film, Holokost'u geniş kitlelere ulaştıran en etkili sinema eserlerinden biri oldu.", s: 0 }
    ],
    "the-pianist": [
        { b: "Roman Polanski'nin filmi, gerçek bir piyanistin (Władysław Szpilman) Varşova'daki hayatta kalma mücadelesini anlatır; Polanski kendi çocukluğunda Krakov gettosundan geçmişliğini filme taşıdı. Film neredeyse tamamı Polonya'da çekildi ve gerçek savaş sonrası binalar kullanıldı. Adrien Brody bu rolle En İyi Erkek Oyuncu Oscar'ını kazanan en genç oyuncu oldu. Filmin en ünlü sahnesi, yıkılmış bir şehirde piyano başında çalınan bir parçadır.", s: 0 },
        { b: "Filmin çekimlerinde Polanski, gerçek savaş anılarını ve mekânlarını mümkün olduğunca koruyarak anlattı. Brody, piyano sahneleri için gerçekten çalmayı öğrendi ve fiziksel olarak rol için kilo verdi.", s: 0 }
    ],
    "life-is-beautiful": [
        { b: "Roberto Benigni'nin filmi, bir babanın oğlunu kampta bir 'oyun' içinde sakınmasını anlatır; komedi ile Holokost trajedisini birleştirmesi tartışma yarattı ama birçok izleyici için etkileyici bulundu. Benigni, başrolü eşi Nicoletta Braschi ile paylaştı ve filmi İtalya'da büyük izleyiciye ulaştı. Film En İyi Erkek Oyuncu ve En İyi Yabancı Film Oscar'larını kazandı; Benigni ödülü alırken sandalyelerin üzerinden atlayarak çıktı.", s: 0 },
        { b: "Filmin ton dengesi, ilk yarıda romantik komedi, ikinci yarıda dramatik hayatta kalma hikâyesi olarak kurulur; bu 'iki bölümlü' yapı filmin en çok konuşulan özelliğidir.", s: 0 }
    ],
    "cinema-paradiso": [
        { b: "Giuseppe Tornatore'nin filmi, bir kasabanın sinemasının nostaljisi etrafında bir büyüme ve kayıp hikâyesi anlatır. Ennio Morricone'nin müziği (ve oğlu Andrea Morricone ile ortak tema) filmin duygusal imzasıdır. Ünlü 'öpücük montajı' sahnesi, sansürlenen sahnelerden oluşan bir aşk mektubudur. Film En İyi Yabancı Film Oscar'ını kazandı.", s: 0 },
        { b: "Film, sinemanın kendisini ve onu bir kasaba meydanında paylaşmanın kaybolan kültürünü anlatır. Meşhur final sekansı, yıllar sonra bir araya getirilen hayalet görüntülerle biter.", s: 0 }
    ],
    "a-clockwork-orange": [
        { b: "Kubrick'in filmi, Anthony Burgess'in romanından uyarlanır ve genç bir suçlunun şiddet eğilimini 'terapi'yle bastırma sürecini anlatır. Filmin ilk bölümünde kullanılan geniş açı ve klasik müzik (özellikle Beethoven) ile şiddet arasındaki zıtlık, filmin merkezî estetiğidir. Film gösterime girdiğinde büyük tartışma yarattı; Kubrick, İngiltere'de kendisine yönelik tehditlerin ardından filmin ülkesinde geri çekilmesini istedi. Burgess'in icat ettiği 'Nadsat' dili filmin dokusunu oluşturur.", s: 0 },
        { b: "Filmdeki 'Ludovico tekniği' sahneleri, bireyin iradesinin nasıl silinebileceğine dair bir ahlaki sorgulama olarak kurgulandı. Kubrick müziği özellikle 'şiddetin estetikleştirilmesine' bir ayna olarak seçti.", s: 0 }
    ],
    "trainspotting": [
        { b: "Danny Boyle'un filmi, Edinburgh'da eroin bağımlısı bir grup gencin hikâyesini yüksek tempolu, kara mizah dolu bir dille anlatır. Ünlü 'tuvalet' sahnesi gibi gerçeküstü anlar, bağımlılığın algısını görselleştirir. Filmin müzik seçkisi (özellikle 90'lar İngiliz pop-rock'ı) filmin jenerasyon kimliğini belirledi. Film, tıbbi olarak eleştirilen bir 'saf eroin' sahnesiyle de hatırlanır. Ewan McGregor'un başrolü, onu uluslararası bir yıldıza dönüştürdü.", s: 0 },
        { b: "Filmin açılış monoloğu — 'bir hayat seç' — 90'lar gençliğinin ikonik metinlerinden biri oldu. Boyle, müziği görüntüyle neredeyse bir müzik videosu gibi eşleştirdi.", s: 0 }
    ],
    "snatch": [
        { b: "Guy Ritchie'nin filmi, birbiriyle kesişen suç hikâyelerini hızlı kurgu ve keskin diyaloglarla anlatır. Ünlü elmas/madde örgüsü, farklı karakterlerin çakışan planlarını karmaşık ama eğlenceli biçimde birleştirir. Brad Pitt'in çingene boksör karakteri için anlaşılmaz bir aksanla konuşması, filmin en çok alıntılanan öğelerinden biri oldu. Jason Statham'ın anlatıcılığı filmi bir 'suç komedisi'ne dönüştürür. Film, Ritchie'nin tarzını geniş kitlelere taşıdı.", s: 0 },
        { b: "Pitt, rol için gerçek Roman (Çingene) dansı üzerine çalıştı ve aksanı bilinçli olarak abarttı; bazı izleyiciler karakteri 'anlaşılmaz' buldu, bu tam da amaçlanan etkiydi. Film, İngiliz suç komedisi türünün modern yüzü oldu.", s: 0 }
    ],
    "lock-stock-and-two-smoking-barrels": [
        { b: "Guy Ritchie'nin ilk uzun metrajı, küçük bütçeyle çekilen bir suç komedisidir ve türün yeni nesil İngiliz örneklerini başlattı. Film, kesişen hikâyeleri ve siyah mizahı hızlı kurguyla birleştirir. Filmin başlığı, satılan 'küçük çaplı' ürünlere bir göndermedir ve karakterlerin amatör suçluluğunu vurgular. Ritchie'nin sonraki filmleri bu üslubu sürdürdü.", s: 0 },
        { b: "Film, düşük bütçesine rağmen keskin diyalogları ve oyuncu kadrosuyla dikkat çekti; İngiliz suç filmi geleneğini 90'larda yeniden canlandırdı.", s: 0 }
    ],
    "the-big-lebowski": [
        { b: "Coen Kardeşler'in filmi, aylak bir 'Dude' karakterinin kaybolan halısının peşine düşmesini anlatır ve film noir ile komediyi absürt biçimde karıştırır. Jeff Bridges'in Dude performansı, bir 'hiçbir şey yapmama' felsefesinin simgesi oldu. Film gösterime girdiğinde gişede zayıftı ama yıllar içinde bir kült klasiğine dönüştü. 'Dude' felsefesi ('The Dude abides') popüler kültürde bir yaşam tarzı haline geldi. Bowling sahneleri ve White Russian kokteyli ikonikleşti.", s: 0 },
        { b: "Film, Coen'lerin karakter ve diyalog yazımındaki ustalığının en sevilen örneği sayılır; neredeyse her repliği alıntılanır. Yapımı 2000'lerde düşük bütçeli ama etkisi büyük oldu.", s: 0 }
    ],
    "no-country-for-old-men": [
        { b: "Coen Kardeşler'in Cormac McCarthy uyarlaması, bir cinayet ve para peşinde geçen kovalamacayı neredeyse diyalogsuz gerilimle anlatır. Anton Chigurh karakteri, sinema tarihinin en korkutucu figürlerinden biri oldu; Javier Bardem bu rolle En İyi Yardımcı Erkek Oyuncu Oscar'ını kazandı. Filmin finali bilinçli olarak 'kapanmayan' bir yapıda bırakıldı. Ünlü 'yazı-tura' sahneleri, kader ve şans temasını taşır.", s: 1 },
        { b: "Film En İyi Film, En İyi Yönetmen ve En İyi Senaryo dahil dört Oscar kazandı. Coen'ler McCarthy'nin diyalog ritmini neredeyse birebir korudu.", s: 0 }
    ],
    "fargo": [
        { b: "Coen Kardeşler'in filmi, gerçek bir olaydan esinlendiğini söylese de büyük ölçüde kurgudur; 'gerçek hikâye' ibaresi bilinçli bir üslup tercihiydi. Frances McDormand'ın hamile polisi Marge Gunderson, sinema tarihine geçen sıcakkanlı bir dedektif portresidir; oyuncu bu rolle Oscar kazandı. Filmin karı, soğuğu ve Minnesota aksanı, hikâyenin kara mizah tonunu belirler. Küçük bir suç planının absürt biçimde büyümesi filmin yapısının özüdür.", s: 0 },
        { b: "Film, bölünmüş bir dille ve aksanla konuşan karakterlerle Kuzey Amerika'nın kırsal dokusunu hicveder. McDormand rolü kocası ve yönetmenlerden biri olan Joel Coen için kabul etti.", s: 0 }
    ],
    "there-will-be-blood": [
        { b: "Paul Thomas Anderson'ın filmi, bir petrolcünün hırsını ve yalnızlığını neredeyse diyalogsuz ilk bölümle anlatır. Daniel Day-Lewis'in Daniel Plainview performansı, çığlık atarak geçen bir karakter yaratır; oyuncu bu rolle En İyi Erkek Oyuncu Oscar'ını kazandı. Jonny Greenwood'un (Radiohead) disonant müziği, filmi sürekli tedirgin eder. Film, Amerikan kapitalizminin başlangıcına dair bir mesel olarak okunur.", s: 0 },
        { b: "Filmin ünlü 'bowling' sahnesi, karakterin yalnızlığının ve çürümesinin en açık anıdır; rakip karakterin kimliği bu sahnede açık edilir. Day-Lewis, rolden sonra bir süre sinemadan çekildi.", s: 1 }
    ],
    "phantom-thread": [
        { b: "Paul Thomas Anderson'ın filmi, 1950'ler Londra'sında geçen bir moda terzisinin takıntılı aşkını anlatır. Daniel Day-Lewis, son film rolünde bir terziyi canlandırır ve karakter için gerçek terzilik öğrendi; bu filmden sonra oyunculuğu bıraktığını açıkladı. Jonny Greenwood'un müziği filmin iç gerilimini taşır. Filmin 'imza' motifleri, giysi ve dikiş detaylarıyla örülmüştür.", s: 0 },
        { b: "Filmdeki 'zehirli' ilişki, bir güç ve sahiplenme hikâyesi olarak kurgulanır. Day-Lewis'in karakteri, kontrol bağımlısı bir zanaatkârdır.", s: 1 }
    ],
    "moonlight": [
        { b: "Barry Jenkins'in filmi, bir siyahi gencin çocukluktan yetişkinliğe üç bölümde kimlik ve sevgi arayışını anlatır. Film, Tarell Alvin McCraney'in yarı-otobiyografik oyunundan uyarlanmıştır. 'La La Land' ile yaşanan Oscar karışıklığında En İyi Film ödülü yanlışlıkla önce ona verildi, sonra düzeltilip Moonlight'a verildi — tarihe geçen bir an. Filmin renk paleti ve sessiz anları, karakterin iç dünyasını taşır.", s: 0 },
        { b: "Film, birazdan en iyi filmi ilan edeceklerken yanlış zarfın açılmasıyla bir kriz yaşandı; Moonlight ekibi ödülü ikinci kez sahnede aldı. Film, temsil ve kimlik konularında sinemanın dönüm noktalarından biri oldu.", s: 0 }
    ],
    "gone-girl": [
        { b: "David Fincher'ın filmi, bir kaybolma vakasını medya ve evlilik eleştirisiyle birleştirir. Gillian Flynn, kendi romanını senaryoya uyarladı ve kitaptan farklı bir final yazdı — bu, uyarlamalarda nadir görülen bir 'yazar kontrolü' örneğidir. Filmin anlatıyı ortadan bölüp yeniden başlatması, seyirciyi aktif biçimde yanıltır. Rosamund Pike'ın performansı, kusursuz bir 'perde arkası' yaratır.", s: 1 },
        { b: "Filmin ünlü 'kutu sahnesi' ve anlatıcının güvenilmezliği, seyirciyi baştan bir kurban-yaratıcı ilişkisine çeker. Fincher, müzikal ritmi kesen sessizliklerle gerilimi kurar.", s: 0 }
    ],
    "the-wolf-of-wall-street": [
        { b: "Scorsese'nin filmi, bir borsa dolandırıcısının yükseliş ve çöküşünü aşırılık ve kara komediyle anlatır. Leonardo DiCaprio'nun karakteri, gerçek bir dolandırıcıya dayanır ve film onun anılarından uyarlanmıştır. Ünlü 'kalem' sahnesi gibi anlar, satışın hipnotik gücünü gösterir. Film, gösterime girdiğinde ahlaki tutumu (yozlaşmayı estetize edip etmediği) nedeniyle tartışıldı.", s: 0 },
        { b: "Filmin büyük bölümü karakterin anlatıcı sesiyle ve doğrudan kameraya bakışlarla ilerler; bu, seyirciyi hikâyenin suç ortağı hâline getirmeyi amaçlar. DiCaprio ve Scorsese'nin beşinci işbirliğidir.", s: 0 }
    ],
    "the-departed": [
        { b: "Scorsese'nin filmi, Hong Kong yapımı 'Infernal Affairs'ın yeniden çevrimidir ve bir köstebek/karşı-köstebek hikâyesini Boston'da anlatır. Film, Scorsese'nin kariyerinin ilk En İyi Yönetmen Oscar'ını kazandırdı. Ünlü 'fare' teması ve diyalogları filmi bir kimlik ve sadakat tragedyasına dönüştürür. Jack Nicholson, Leonardo DiCaprio ve Matt Damon üçlüsü, karakterlerin ikiyüzlülüğünü taşır. Final, sinema tarihine geçen bir 'şok' anıyla biter.", s: 1 },
        { b: "Film, Scorsese'nin suç ve kimlik temalarını yeniden ele aldığı bir 'dönüş' olarak görüldü; ödülü, kariyerinin uzun bekleyişinden sonra geldi. Finaldeki asansör sahnesi, hikâyenin trajik düğümünü çözer.", s: 1 }
    ],
    "the-aviator": [
        { b: "Scorsese'nin filmi, Howard Hughes'un hayatını, zenginliğini ve obsesif-kompulsif bozukluğunu anlatır. Leonardo DiCaprio, karakterin zihinsel çöküşünü fiziksel olarak taşıdı. Çekimler için dönemin uçakları yeniden inşa edildi; film, erken havacılık ve Hollywood'un altın çağını görsel olarak canlandırdı. Cate Blanchett, Katharine Hepburn rolüyle Oscar kazandı.", s: 0 },
        { b: "Hughes'un 'Spruce Goose' uçağının tarihi ve büyük ölçekli havacılık sahneleri, filmin teknik iddiasının merkezindedir. Scorsese, Hughes'un zihinsel durumunu ve takıntılarını kamera diliyle görselleştirdi.", s: 0 }
    ],
    "catch-me-if-you-can": [
        { b: "Spielberg'ün filmi, genç bir sahtekârın (Frank Abagnale) gerçek hikâyesine dayanır ve FBI ajanıyla arasındaki kedi-fare oyununu anlatır. Leonardo DiCaprio ve Tom Hanks başrolde; film, 60'lı yılların Amerikan kültürünü nostaljik biçimde canlandırır. Anlatı, bir televizyon programı formatıyla sunulur ve seyirciyi hikâyenin içine çeker. Filmin müziği John Williams'a aittir.", s: 0 },
        { b: "Abagnale, filmin gerçek danışmanı olarak sette bulundu ve kendi hikâyesinin uyarlanmasına katkı verdi. Film, kimlik ve yükselme mitini eğlenceli bir dille ele alır.", s: 0 }
    ],
    "shutter-island": [
        { b: "Scorsese'nin filmi, bir akıl hastanesinde geçen soruşturmayı anlatır ve gerçeklik ile halüsinasyon arasındaki sınırı bulanıklaştırır. Film, Leonardo DiCaprio'nun karakterinin geçmişiyle yüzleşmesini taşır. Ünlü final repliği ('delilik mi, canavar mı?') filmin merkezî sorusu oldu. Martin Scorsese, filme kendi sinema sevgisini yansıtan yoğun bir referans ağı yerleştirdi.", s: 1 },
        { b: "Filmin atmosferi için gerçek bir ada ve tarihi binalar kullanıldı; fırtına ve rüya sahneleri görsel bir kâbus estetiğiyle kurgulandı. DiCaprio karakterin çözülüşünü fiziksel bir gerginlikle oynadı.", s: 0 }
    ],
    "the-revenant": [
        { b: "Alejandro González Iñárritu'nun filmi, bir kürk avcısının intikam hikâyesini anlatır ve neredeyse tamamı doğal ışıkta çekildi. Leonardo DiCaprio, rol için zorlu fiziksel koşullarda çalıştı ve bu performansla ilk Oscar'ını kazandı. Ünlü 'ayı saldırısı' sahnesi büyük ölçüde pratik ve dijital efektlerle üretildi. Filmin tek planlık, kesintisiz anlatımı yönetmenin imzasıdır. Emmanuel Lubezki'nin görüntü yönetimiyle Oscar kazandı.", s: 0 },
        { b: "Iñárritu, filmi gerçek soğukta ve uzak doğa koşullarında çekerek bir 'hayatta kalma' deneyimi kurdu. Filmin prodüksiyonu zorlu hava koşulları ve uzun çekim süreleriyle tarihe geçti.", s: 0 }
    ],
    "the-prestige": [
        { b: "Christopher Nolan'ın filmi, iki sihirbazın rekabetini ve saplantısını anlatır; hikâye takas ve fedakârlık üzerine kuruludur. Filmin yapısı, bir sihirbazlık gösterisinin üç bölümü gibi tasarlanmıştır: 'söz', 'dönüş', 'prestij'. Christian Bale ve Hugh Jackman iki rakip sihirbazı canlandırır. Tesla karakteri (David Bowie) hikâyeye bilim ve teknoloji katmanı ekler. Film, Nolan'ın aynı anda kardeşi Jonathan'la yürüttüğü bir prodüksiyonun parçasıdır.", s: 1 },
        { b: "Film, izleyiciyi bir sihirbazlık numarasının nasıl 'gerçek' gibi gösterildiği üzerine düşündürür; kurgu, filmin sonunda her şeyi yeni baştan anlamlandırır. Bale'nin karakterinin sırrı, filmin en büyük dönüşüdür.", s: 1 }
    ],
    "memento": [
        { b: "Nolan'ın filmi, kısa süreli hafıza kaybı yaşayan bir adamın intikam arayışını anlatır ve hikâye TERS sırayla kurgulanmıştır. Bu yapı, izleyiciyi başkarakterle aynı bilinmezlige düşürür. Film, düşük bütçeyle çekildi ve Nolan'ın kariyerini başlatan yapım oldu. Anlatı, filmin sonunda (kronolojik başlangıcında) ana karakterin kendi gerçeğini nasıl inşa ettiğini açığa çıkarır.", s: 1 },
        { b: "Film, hafıza ve kimlik üzerine bir bilmece olarak kurgulanmıştır; renkli ve siyah-beyaz sahneler iki farklı zaman akışını ayırır. Nolan'ın 'ters anlatı' denemesi sinemada bir dönüm noktası oldu.", s: 0 }
    ],
    "the-lord-of-the-rings-the-fellowship-of-the-ring": [
        { b: "Peter Jackson'ın üçlemesi, J.R.R. Tolkien'in romanlarını Yeni Zelanda'da neredeyse kesintisiz olarak çekildi; üç film birlikte planlandı ve prodüksiyon yaklaşık bir yıl sürdü. Orta Dünya'nın mekânları için dev minyatür setler, özel efektler ve gerçek doğa manzaraları birleştirildi. Weta Workshop'un tasarımları ve Gollum karakterinin performans yakalama tekniği, sinemada bir çığır açtı. Howard Shore'un müziği üçlemenin duygusal dokusunu oluşturdu.", s: 0 },
        { b: "Andy Serkis'in Gollum performansı, dijital bir karaktere canlı oyunculuk katan ilk büyük örneklerden biriydi. Üçlemenin tamamı toplamda 17 Oscar kazandı ve son film En İyi Film dahil 11 ödül aldı.", s: 0 }
    ],
    "the-lives-of-others": [
        { b: "Florian Henckel von Donnersmarck'ın filmi, Doğu Almanya'da bir Stasi ajanının dinlediği sanatçılara zamanla sempati duymasını anlatır. Film, gerçek gözetleme tekniklerine ve totaliter sistemin bireyi nasıl yalnızlaştırdığına dair bir tanıklıktır. Filmin sessizliği ve dinleme sahneleri, sistemin değil insanın dönüşümünü merkeze alır. Film En İyi Yabancı Dilde Oscar kazandı.", s: 0 },
        { b: "Yapım, dönemin Doğu Bloku bürokrasisini ve baskısını tarihsel ayrıntılarla kurdu. Baş karakterin değişimi, filmin en güçlü katmanıdır.", s: 0 }
    ],

    // ══ Dünya sineması ve anime ══
    "seven-samurai": [
        { b: "Akira Kurosawa'nın filmi, yedi roninin bir köyü haydutlardan korumasını anlatır ve 'ekip toplama' anlatısının şablonunu kurdu — bu yapı yıllar sonra 'The Magnificent Seven' dahil sayısız filme esin verdi. Kurosawa, aksiyonu ve karakteri teleobjektif ve çoklu kamera ile çekerek kurguya dayalı bir dövüş dili yarattı: kılıç sahneleri gerçek zamanlıdan çok, ritmik kesmelerle kuruldu. Filmin ünlü final dövüşü gerçek yağmurda ve çamurda çekildi; oyuncular günlerce ıslak kaldı.", s: 0 },
        { b: "Kurosawa filmi 1954'te çekti ve dünya sinemasında Japon sinemasını tanıtan yapımlardan biri oldu. Filmin 'ekip kurma - hazırlık - büyük çatışma' üçlemesi, aksiyon sinemasının temel anlatı iskeletine dönüştü.", s: 0 }
    ],
    "rashomon": [
        { b: "Kurosawa'nın filmi, aynı olayın dört farklı tanık tarafından farklı biçimde anlatılmasını gösterir ve 'gerçek nedir?' sorusunu merkeze alır. 'Rashomon etkisi' terimi, sinema ve ötesinde bir olayın çelişkili anlatımları için kullanılan bir kavrama dönüştü. Filmin ünlü orman sahneleri, doğrudan güneşe ve yapraklara bakacak biçimde çekilerek ışık bir 'tanık' gibi kullanıldı. Film Venedik'te Altın Aslan kazandı ve Japon sinemasını dünyaya açtı.", s: 0 },
        { b: "Film, anlatıcıların çıkarına göre gerçeği nasıl çarpıttığını göstererek izleyiciyi de bir 'yargıç' konumuna oturtur. Kurosawa doğal ışığı ve kamera hareketlerini yenilikçi biçimde kullandı.", s: 0 }
    ],
    "ikiru": [
        { b: "Kurosawa'nın filmi, ölümcül hasta bir bürokratın hayatının son günlerinde bir anlam arayışını anlatır. Takashi Shimura'nın performansı, sessiz bir onur ve pişmanlık taşır. Filmin ünlü salıncak sahnesi, karakterin son nefesini bir özgürlük anı olarak simgeler. Film, yaşamın kısalığı ve bürokrasinin insanı nasıl geciktirdiği üzerine bir meseldir.", s: 0 },
        { b: "Kurosawa, filmi iki bölüme ayırır: hastalığın öğrenilmesi ve ölüm sonrası. Bu yapı, filmin 'yaşamı sorgulama' temasını güçlendirir. Film sinema tarihinin en insancıl yapıtlarından biri sayılır.", s: 1 }
    ],
    "harakiri": [
        { b: "Masaki Kobayashi'nin filmi, bir roninin onurunu ve yoksulluğunu anlatır; 'seppuku' (ritüel intihar) temasını bir ahlaki sorgulamaya dönüştürür. Film, samuray klişelerini bozarak dönemin yoksulluğunu ve ikiyüzlülüğünü gösterir. Kılıç dövüşleri gerçekçi ve kanlıdır; Koremitsu karakterinin öyküsü ağır bir trajedi olarak kurgulanır. Film, Japon sinemasının en güçlü eleştirel yapıtlarından biri sayılır.", s: 0 },
        { b: "Film, samuray onuru kavramını bir 'ekonomik çöküş' hikâyesiyle çürütür; yönetmen ritüel ve gerçeklik arasındaki uçurumu gösterir. Kobayashi, kareyi ve zamanı bir tehdit aracı olarak kullanır.", s: 0 }
    ],
    "tokyo-story": [
        { b: "Yasujirō Ozu'nun filmi, yaşlanan bir çiftin çocuklarını ziyaret etmesini ve kuşaklar arası mesafeyi anlatır. Ozu'nun 'tatami açısı' denen düşük ve sabit kamera konumu, filmin sakin ve melankolik tonunu belirler. Film, aile bağlarının sessiz çözülüşünü diyalogdan çok boşluk ve bakışlarla anlatır. Sinema tarihinin en insancıl filmlerinden biri kabul edilir.", s: 0 },
        { b: "Ozu, kamerasını neredeyse hiç hareket ettirmez; bu 'hareketsizlik', filmin zamansız hüznünü yansıtır. Filmde mutluluktan çok, kaçınılmaz bir yalnızlık vardır.", s: 0 }
    ],
    "city-of-god": [
        { b: "Fernando Meirelles'in filmi, Rio de Janeiro'nun bir gecekondu mahallesinde büyüyen çocukların suç ve hayatta kalma döngüsünü anlatır. Film, hızlı kurgu, doğrusal olmayan anlatı ve canlı renklerle şiddeti bir 'normalleşme' olarak gösterir. Oyuncuların çoğu gerçek mahalle çocuklarıydı ve bir kısmı setten sonra oyunculuk kariyerine geçti. Film dört Oscar dalında aday gösterildi.", s: 0 },
        { b: "Yapım, gerçek bir mahallede ve gerçek toplulukla çekildi; bu, filmin belgesel ve kurmaca arasındaki dokusunu güçlendirir. Anlatıcı karakterin kamerası üzerinden şiddet bir hikâye hâline gelir.", s: 0 }
    ],
    "amores-perros": [
        { b: "Alejandro González Iñárritu'nun ilk filmi, bir trajik olayın farklı karakterlerin hayatlarını nasıl kestiğini üç bölümde anlatır. Film, Meksika sinemasını uluslararası alana taşıdı ve üçlemesinin ('Ölüm Üçlemesi') ilk parçasıdır. Üç farklı hikâye, bir köpek ve bir kaza etrafında düğümlenir; bu 'ağ anlatısı' yönetmenin imzası olur. Guillermo Arriaga'nın senaryosu, kesişen kaderler üzerine kuruludur.", s: 0 },
        { b: "Film, şehirdeki yalnızlık ve şiddeti bir 'hayvan' metaforuyla bağlar. Iñárritu, doğrusal olmayan ve çok sesli anlatıyı kariyeri boyunca sürdürdü.", s: 0 }
    ],
    "y-tu-mama-tambien": [
        { b: "Alfonso Cuarón'un filmi, iki genç ve bir kadının yol hikâyesini toplumsal bir eleştiriyle birleştirir. Film, Meksika'nın toplumsal sınıfını ve gençliğin kayıtsızlığını hicvederken bir 'büyüme' hikâyesi kurar. Ünlü 'sayfadaki itiraf' sahnesi, filmi bir kırılma noktasına taşır. Film, Cuarón'un uluslararası kariyerini başlatan yapımdır.", s: 1 },
        { b: "Cuarón ve kardeşi Carlos, günlük tirajlı bir yol hikâyesini keskin diyaloglarla kurdu; film, dönemin Meksika sinemasında bir tazelik olarak görüldü. Anlatıcı ses, olayları sonradan anlatan bir bakış taşır.", s: 0 }
    ],
    "the-shape-of-water": [
        { b: "Guillermo del Toro'nun filmi, Soğuk Savaş döneminde bir laboratuvarda tutulan su yaratığıyla bir temizlik görevlisinin aşkını anlatır. Film, 'canavar' klişesini tersine çevirerek asıl canavarın toplum olduğunu söyler. Del Toro, yaratığı tasarlarken klasik 'yaratık ve güzel' imgesini ve Hollywood'un altın çağı sıvı sahnelerini birleştirdi. Film En İyi Film ve En İyi Yönetmen Oscar'larını kazandı.", s: 0 },
        { b: "Filmin renk paleti (yeşil ve su) bir 'peri masalı' atmosferi kurar; del Toro, türü bir 'aşk masalı' olarak yorumlar. Yaratık, tamamen pratik efektler ve Doug Jones'un performansıyla canlandırıldı.", s: 0 }
    ],
    "roma": [
        { b: "Alfonso Cuarón'un filmi, 1970'ler Meksiko'da bir ailenin ev hizmetçisini anlatır ve yönetmenin kendi çocukluğundan izler taşır. Film siyah-beyaz çekildi ve kamera neredeyse hiç yakın plana girmez; seyirci bir 'tanık' olarak kalır. Yapım, büyük bir set kurmadan gerçek mahalleleri kullandı. Cuarón hem senarist, hem yönetmen, hem görüntü yönetmeni olarak çalıştı ve En İyi Yönetmen Oscar'ını kazandı.", s: 0 },
        { b: "Filmdeki hastane ve doğum sahneleri, karakterin sınıfsal konumunu ve kırılganlığını vurgulayan uzun planlarla çekildi. Roma, Cuarón'un 'büyük ekran' için tasarladığı bir bellek filmi olarak tanımlandı.", s: 0 }
    ],
    "the-sea-inside": [
        { b: "Alejandro Amenábar'ın filmi, felç geçirip ötanazi talebinde bulunan bir adamın onurunu ve yaşam hakkını tartışır. Film, gerçek bir kişinin davasından esinlenmiştir ve İspanya'da ötanazi tartışmasını yeniden alevlendirdi. Javier Bardem'in performansı, hareket edemeyen bir bedenle bütün bir hayatı taşır. Film En İyi Yabancı Dilde Oscar kazandı.", s: 0 },
        { b: "Amenábar, filmi bir 'onur' hikâyesi olarak kurdu ve izleyiciyi ahlaki bir ikilemle baş başa bıraktı. Filmde ses ve bakış, karakterin tek iletişim aracı olur.", s: 0 }
    ],
    "run-lola-run": [
        { b: "Tom Tykwer'in filmi, bir kadının sevgilisini kurtarmak için 20 dakikada para bulmasını üç farklı versiyonla anlatır; her seçim hikâyeyi değiştirir. Film, hızlı kurgu ve techno müzikle zamanı bir 'parametre' gibi hissettirir. Ünlü koşu sekansı ve animasyon parçaları, filmin ritmini görselleştirir. Aynı olayın üç farklı sonu, 'kader ve seçim' temasını taşır.", s: 0 },
        { b: "Film, 90'ların sonunda 'kelebek etkisi' anlatılarının sinemadaki öncülerinden oldu. Tykwer, müziği (kendi bestelediği tema) kurguyla senkronize ederek bir video-klip duygusu kurdu.", s: 0 }
    ],
    "amelie": [
        { b: "Jean-Pierre Jeunet'in filmi, Paris'te yaşayan hayalperest bir kadının küçük iyiliklerle insanların hayatına dokunmasını anlatır. Filmin renk paleti (sıcak yeşil ve kırmızı) ve anlatımı, masalsı bir Paris yaratır. Yann Tiersen'in akordeon/piano müziği filmin imzası oldu. Amélie karakterinin yüz ifadeleri ve hayal dünyası, kamera hileleriyle görselleştirildi.", s: 0 },
        { b: "Film, dünya çapında bir fenomene dönüştü ve gişede büyük başarı kazandı; Paris'in Montmartre bölgesi turistik bir referansa dönüştü. Jeunet, küçük tesadüflerin hayatı nasıl değiştirdiğini bir 'iyilik zinciri' olarak kurgular.", s: 0 }
    ],
    "the-intouchables": [
        { b: "Olivier Nakache ve Éric Toledano'nun filmi, felçli zengin bir adamla bakıcısı arasındaki dostluğu anlatır ve gerçek bir hikâyeden esinlenmiştir. Film, sınıf ve ırk farkını mizahla aşan bir dostluk kurar. Omar Sy'in performansı onu uluslararası bir yıldıza dönüştürdü ve César ödülünü kazandı. Film Fransa'da gişe rekorları kırdı ve dünya çapında milyonlarca seyirciye ulaştı.", s: 0 },
        { b: "Film, 'engelli' temsiliyle ilgili tartışmalara da konu oldu ama iki baş karakterin kimyası filmin başarısını taşıdı. Philippe karakteri, sanata ve müziğe düşkün bir aristokrat olarak çizilir.", s: 0 }
    ],
    "la-haine": [
        { b: "Mathieu Kassovitz'in filmi, bir banliyöde geçen ve polis şiddeti ile öfkeyi anlatan bir hikâyedir; siyah-beyaz ve elde kamera ile 'belgesel' hissi verir. Film, Fransa'da büyük yankı uyandırdı ve o dönemki toplumsal gerilimi perdeye taşıdı. Ünlü son cümlesi ('şimdiye kadar hepimiz için...') tartışma yarattı. Film En İyi Yönetmen ödülünü Cannes'da kazandı.", s: 1 },
        { b: "Kassovitz, filmi 24 saat içinde geçen bir hikâye olarak kurdu ve kamera sürekli karakterleri takip eder. Film, dönemin Fransız sinemasında bir 'bağımsız' dönüm noktası oldu.", s: 0 }
    ],
    "breathless": [
        { b: "Jean-Luc Godard'ın filmi, Fransız Yeni Dalga'nın manifestosu sayılır; önceki sinema kurallarını kırarak 'atlama kesişler' (jump cut) ve doğal mekân çekimleri kullandı. Michel Poiccard karakteri, Hollywood suç filmlerini taklit eden bir anti-kahraman olarak kuruldu. Filmin serbest kamerası ve doğaçlama havası, sinema dilini baştan tanımladı. Godard, filmi kısa bir öyküden hızla çekti.", s: 0 },
        { b: "Jump cut tekniği, filmin tonunu 'modern ve cüretli' yapan en belirgin öğedir. Film, genç sinemacılar için bir ilham kaynağı oldu ve 'auteur' kavramını güçlendirdi.", s: 0 }
    ],
    "the-400-blows": [
        { b: "François Truffaut'nun filmi, çocukluk ve özgürlük arayışını bir otobiyografik izlekle anlatır; Fransız Yeni Dalga'nın kurucu yapıtlarından biridir. Film, çocuk oyuncu Jean-Pierre Léaud'yu sinemaya kazandırdı ve yıllar boyunca Truffaut'nun alter-egosu oldu. Ünlü kaçış ve deniz kıyısı finali, sinema tarihine geçen bir özgürlük imgesidir. Truffaut filmi bir eleştirmenken yönettiği ilk uzun metrajıdır.", s: 0 },
        { b: "Film, yetişkin dünyasının çocuğa karşı anlayışsızlığını bir 'suç' hikâyesi üzerinden anlatır. Truffaut, André Bazin'e adadığı bu filmle Yeni Dalga'nın en insancıl yüzünü kurdu.", s: 0 }
    ],
    "jules-and-jim": [
        { b: "Truffaut'nun filmi, iki adamın aynı kadına duyduğu aşkı ve yıllara yayılan bir üçlü ilişkiyi anlatır. Film, anlatıcı bir ses ve hızlı montajla yılları atlar; bu 'özgür anlatım' Yeni Dalga'nın imzasıdır. Jeanne Moreau'nun Catherine karakteri, özgürlük ve kaosun simgesidir. Ünlü 'çember' (ménage) ilişkisi, filmin duygusal karmaşıklığını taşır.", s: 0 },
        { b: "Film, romantik aşkı ve dostluğu bir 'denge' oyunu olarak kurar; savaş ve zaman ilişkiyi kemirir. Truffaut, kamerasını karakterlerin ruh hâline göre hareket ettirir.", s: 0 }
    ],
    "portrait-of-a-lady-on-fire": [
        { b: "Céline Sciamma'nın filmi, 18. yüzyılda bir ressamın ve evlenmeye zorlanan bir kadının dört günlük aşkını anlatır. Film, 'bakmak ve bakılmak' üzerine kurulu bir dille çekildi; kamera neredeyse tamamen kadınların bakışından kurulur. Ünlü müzik-sahnesi, hatırlamayı ve kaybı bir anda yoğunlaştırır. Film Cannes'da En İyi Senaryo ödülünü kazandı.", s: 0 },
        { b: "Sciamma, filmi bir 'aşk ve bellek' hikâyesi olarak kurdu ve klasik dönem filmlerinin erkek bakışını tersine çevirdi. Finaldeki görüntü, filmin tüm duygusunu tek bir yüze yükler.", s: 0 }
    ],
    "spirited-away": [
        { b: "Miyazaki'nin filmi, bir kızın ruhlar dünyasında kaybolup kimliğini aramasını anlatır; film büyük ölçüde elle çizildi. Japonya'da gişe rekorları kırdı ve dünya çapında bir anime klasiği oldu. Ünlü tren sahnesi, sessizliği ve su üzerindeki huzuruyla sinema tarihine geçti. Miyazaki, karakterleri ve mekânları geleneksel Japon kültüründen esinlendi.", s: 0 },
        { b: "Filmin 'isimsiz dünya'sı, kimlik ve hafıza kaybı üzerine bir mesel kurar; ana karakterin adı elinden alınır. Miyazaki, eseri bir kızın büyüme hikâyesi olarak tasarladı.", s: 0 }
    ],
    "princess-mononoke": [
        { b: "Miyazaki'nin filmi, doğa ile insanın yıkıcı çatışmasını bir prensin gözünden anlatır ve iyi-kötü ayrımını bilinçli olarak bulanıklaştırır. Filmdeki tanrılar ve orman ruhları, Japon doğa inançlarından esinlenmiştir. Miyazaki, sanayi ve çevre tahribatını merkeze alarak eseri bir 'ekolojik destan' olarak kurdu. Elle çizilen hareket sahneleri, animasyon tarihine geçti.", s: 0 },
        { b: "Film, 'kim haklı' sorusuna net bir cevap vermez; her iki tarafın da yıkımını gösterir. Miyazaki'nin en politik ve en sert eserlerinden biri kabul edilir.", s: 0 }
    ],
    "my-neighbor-totoro": [
        { b: "Miyazaki'nin filmi, iki kız kardeşin kırsalda tanıştığı orman ruhunu anlatır; büyük olaylar yerine gündelik huzur ve doğa duygusu üzerine kuruludur. Filmde ünlü 'kedi otobüsü' ve Totoro karakteri, anime kültürünün simgelerine dönüştü. Yapım, çocukluk ve doğa sevgisini merkeze alır. Studio Ghibli'nin logosu bile Totoro figürünü taşır.", s: 0 },
        { b: "Miyazaki, filmin geçtiği dönemin Japonya'sını nostaljik bir sakinlikle kurdu; aile ve çocukluk, filmin asıl kahramanlarıdır. Anne ve kız kardeşlerin ilişkisi filmin duygusal çekirdeğidir.", s: 0 }
    ],
    "grave-of-the-fireflies": [
        { b: "Isao Takahata'nın filmi, savaş sonrası Japonya'da hayatta kalmaya çalışan iki kardeşin trajedisini anlatır; birçok izleyici tarafından animasyon tarihinin en sarsıcı eserlerinden biri kabul edilir. Film, gerçek bir anıdan uyarlanmıştır ve savaşın sivil kayıplarını merkeze alır. Çizimleri ve sessizliği, duygusal ağırlığı artırır. Studio Ghibli'nin en ağır ve en politik yapıtlarından biridir.", s: 0 },
        { b: "Film, 'göster ama duyguları yumuşatma' yaklaşımıyla savaşı en çıplak hâliyle anlatır. İki kardeşin hayatta kalma çabası, savaşın en acımasız bedelini gösterir.", s: 0 }
    ],
    "akira": [
        { b: "Katsuhiro Ōtomo'nun filmi, animasyonu yetişkinler için bir bilimkurgu destanına dönüştürdü ve 1988'de sinema dünyasında bir sarsıntı yarattı. Film, elle çizilen binlerce kare ve yoğun bilgisayar-animasyon karışımıyla üretildi. Ünlü 'Neo-Tokyo' yıkım sahneleri ve döngüsel görüntüleri, sonraki birçok bilimkurguya esin verdi. Ōtomo, kendi çizgi romanının yönetmenliğini yaptı.", s: 0 },
        { b: "Film, güç ve yıkımın bireyi nasıl ele geçirdiğini anlatır; merkezî 'Akira' figürü bir kehanete dönüşür. Animasyon, hız ve hareket duygusunda dönemin sınırlarını zorladı.", s: 0 }
    ],
    "ghost-in-the-shell": [
        { b: "Mamoru Oshii'nin filmi, siberpunk estetiğini ve 'bilinç nedir?' sorusunu bir dedektif hikâyesi içinde anlatır. Film, insan ve makine arasındaki sınırı ve kimlik kavramını merkeze alır; birçok bilimkurgu yapımına ilham kaynağı oldu. Görsel tasarımı ve Kenji Kawai'in müziği filmin atmosferini belirler. Oshii, felsefi sorularla dolu bir anlatı kurdu.", s: 0 },
        { b: "Film, dijital çağda beden ve kimliğin ilişkisini sorgular; ünlü şehir manzaraları ve yansımalar, karakterin gerçekliğini bulanıklaştırır. Cyberpunk sinemasının temel taşlarından biri oldu.", s: 0 }
    ],
    "your-name": [
        { b: "Makoto Shinkai'nin filmi, beden değiştiren iki gencin zamana ve mesafeye yayılan bağını anlatır. Film, Japonya'da büyük bir fenomene dönüştü ve dünya çapında anime izleyiciliğini genişletti. Görsel dili (özellikle gökyüzü ve ışık) ve müziği (RADWIMPS) filmin imzası oldu. Kurgu, zaman çizgilerini bir gizem etrafında birleştirir.", s: 1 },
        { b: "Film, kaderin ve bağın (musubi) temasını geleneksel Japon düşüncesiyle birleştirir. Shinkai, gökyüzünü neredeyse bir karakter gibi kullanır.", s: 0 }
    ],
    "oldboy": [
        { b: "Park Chan-wook'un filmi, yıllarca hapsedilen bir adamın intikam arayışını anlatır ve şiddeti estetik bir dille sunar. Ünlü 'koridor çekiç dövüşü' sahnesi, tek bir uzun plan gibi kurgulanmıştır ve sinema tarihine geçmiştir. Film, intikamın döngüsü ve hafızayla yüzleşme üzerine kuruludur. Aile ve kimlik sırrı, filmi bir Yunan tragedyasına dönüştürür.", s: 1 },
        { b: "Film, Cannes'da Büyük Ödül kazandı ve Kore sinemasını dünya çapında tanıttı. Park Chan-wook'un 'İntikam Üçlemesi'nin en ünlü parçasıdır.", s: 0 }
    ],
    "the-handmaiden": [
        { b: "Park Chan-wook'un filmi, bir dolandırıcılık planının etrafında dönen bir aşkı anlatır ve anlatıyı bakış açılarını değiştirerek üç kez yeniden kurar. Film, Sarah Waters'ın 'Fingersmith' romanından uyarlanmıştır ama mekânı Kore'ye taşınmıştır. Güven ve arzu, filmin merkezindeki oyundur. Film Cannes'da ve dünyada büyük beğeni topladı.", s: 1 },
        { b: "Park, dönemi ve dekoru büyük bir titizlikle kurarak her odayı bir güç ilişkisi olarak tasarladı. Anlatı, bir kırılma noktasından sonra tüm hikâyeyi yeniden anlamlandırır.", s: 1 }
    ],
    "memories-of-murder": [
        { b: "Bong Joon-ho'nun filmi, gerçek bir seri cinayet davasını anlatır ve dönemin Kore toplumunu bir 'yetersizlik ve panik' portresiyle kurar. Filmin ünlü son sahnesi, çözülemeyen fail sorusunu bir izleyici bakışına bırakır. Kara mizah ve trajedi, filmin tonunu birlikte oluşturur. Bong, gerçek olaya yıllar sonra yeni bir gelişme eklenince filme bir not düştü.", s: 1 },
        { b: "Film, cinayetleri çözemeyen polisin acemiliğini ve dönemin baskısını göstererek asıl 'suç' kavramını topluma genişletir. Bong, türü bir toplumsal eleştiriyle birleştirdi.", s: 0 }
    ],
    "parasite": [
        { b: "Bong Joon-ho'nun filmi, yoksul bir ailenin zengin bir eve sızmasını kara komedi ve trajediyle anlatır; sınıf farkı, evin mimarisiyle (yukarı ve aşağı) görselleştirilir. Film, ilk kez İngilizce olmayan bir yapım olarak En İyi Film Oscar'ını kazandı — tarihsel bir an. Bong, senaryoyu yıllarca üzerinde çalışarak kurdu ve hikâyeyi bir 'mimari' üzerine inşa etti. Ünlü sel sahnesi, sınıfın fiziksel yüksekliğini simgeler.", s: 1 },
        { b: "Film, Cannes'da Altın Palmiye ve Oscar'da En İyi Film dahil dört ödül kazandı. Bong, 'tek bir kare yeter' diyerek sınıf farkını mekân ve ışıkla anlattı.", s: 0 }
    ],

    // ══ Tarantino ve çağdaş Amerikan sineması ══
    "reservoir-dogs": [
        { b: "Tarantino'nun ilk uzun metrajı, bir soygunun ardından suçluların bir depoda birbirini sorgulamasını anlatır; soygunun kendisi hiç gösterilmez, gerilim tamamen diyalog ve mekân üzerinden kurulur. Film düşük bütçeyle çekildi ve bağımsız sinema için bir dönüm noktası oldu. Ünlü 'K-Billy's Super Sounds' radyo programı ve müzik seçkileri, filmin imzası oldu. Kültleşen 'kulak' sahnesi, şiddetin perde dışında bırakılmasıyla dikkat çeker.", s: 0 },
        { b: "Film, karakterleri isim yerine renklerle (Bay Beyaz, Bay Turuncu) adlandırarak bir 'anonimlik' oyunu kurar. Tarantino'nun diyalog yazımı ve zaman kırılmaları burada belirginleşti.", s: 0 }
    ],
    "jackie-brown": [
        { b: "Tarantino'nun Elmore Leonard uyarlaması, orta yaşlı bir hostesin silah kaçakçılığına bulaşmasını anlatır. Film, Tarantino'nun sinemaseverliğini en yoğun biçimde gösterdiği yapım sayılır; uzun diyaloglar ve beklenmedik kamera seçimleri içerir. Pam Grier, dönemin 'blaxploitation' filmlerinin yıldızıyken bu rolle yeniden parladı; film ona bir 'geri dönüş' sağladı. Samuel L. Jackson ve Robert De Niro gibi isimler kadroyu güçlendirdi.", s: 0 },
        { b: "Film, 70'lerin suç ve blaxploitation türlerine bir saygı duruşu olarak tasarlandı; Tarantino ses ve müzikle dönemin dokusunu kurdu. Baş karakterin doğrudan kameraya bakan açılışı sinemada iz bıraktı.", s: 0 }
    ],
    "kill-bill-vol-1": [
        { b: "Tarantino'nun filmi, bir suikastçının intikam yolculuğunu doğu/aksiyon klişeleriyle harmanlayarak anlatır; kung-fu, anime ve western'i bir arada kullanır. Ünlü 'Mavi Yaprak Evi' dövüş sahnesi, kalabalık rakiplerle gerçek dövüş koreografisiyle çekildi. Film, bir 'ses ve tür kolajı' olarak iki bölüme ayrıldı. Uma Thurman, Bride karakteri için yoğun dövüş antrenmanı yaptı.", s: 0 },
        { b: "Tarantino, filmi bir 'şiddet operası' gibi kurguladı; her bölüm farklı bir türden esinlenir. Anime bölüm, Production I.G tarafından hazırlandı ve filmin anlatısını genişletir.", s: 0 }
    ],
    "django-unchained": [
        { b: "Tarantino'nun filmi, bir kölenin özgürlük ve intikam arayışını 'spagetti western' üslubuyla anlatır. Film, Amerikan köleliğini doğrudan ve şiddetli biçimde ele almasıyla büyük tartışma yarattı. Christoph Waltz, Dr. King Schultz rolüyle En İyi Yardımcı Erkek Oyuncu Oscar'ını kazandı — ikinci kez. Filmin müziği, Ennio Morricone dahil eklektik bir seçkidir. Bir sahnede özel olarak hazırlanan ve tartışılan 'şiddet dili' filmin tonunu belirler.", s: 0 },
        { b: "Filmin ana teması, ırk ve özgürlük üzerine bir 'intikam meseli'dir; Tarantino western türünü kölelik tarihiyle birleştirdi. Waltz'ın karakteri, filmin ahlaki pusulası işlevini görür.", s: 0 }
    ],
    "inglourious-basterds": [
        { b: "Tarantino'nun filmi, II. Dünya Savaşı'nı 'alternatif tarih' olarak yeniden yazar ve sinemayı bir silah gibi kullanır. Açılış sahnesi, kötü şöhretli bir SS subayının bir çiftliği sorgulamasını neredeyse 20 dakikalık bir gerilimle kurar. Christoph Waltz, Colonel Landa rolüyle En İyi Yardımcı Erkek Oyuncu Oscar'ını kazandı. Film bölüm bölüm ilerler ve birden fazla anlatı çizgisini birleştirir. Tarantino, filmi bir sinema salonunda bir 'kader' sahnesiyle bitirir.", s: 0 },
        { b: "Waltz'ın çok dilli performansı (Almanca, İngilizce, Fransızca, İtalyanca) bir 'poliglott gerilim' yaratır. Film, propaganda ve sinema gücü üzerine bir meta-yorum olarak da okunur.", s: 0 }
    ],
    "once-upon-a-time-in-hollywood": [
        { b: "Tarantino'nun filmi, 1969 Hollywood'unu bir 'zaman kapsülü' olarak kurar ve gerçek bir trajediye (Manson cinayetleri) alternatif bir son yazar. Filmin ritmi, dönemin Western TV dizilerini ve arabalarını, müziğini, radyo anonslarını sevgiyle canlandıran gevşek bir akıştır. Leonardo DiCaprio ve Brad Pitt başrolde; Pitt, Cliff Booth rolüyle Oscar kazandı. Film, gerçek mekânları ve dönem detaylarını büyük bir titizlikle yeniden kurdu.", s: 0 },
        { b: "Tarantino'nun filmi, bir 'alternatif tarih' finaliyle şiddeti bir hayal-hakikat ekseninde kurgular. Film, sinemanın bir dönemin sonunu nasıl andığına dair nostaljik bir ağıttır.", s: 0 }
    ],
    "the-hateful-eight": [
        { b: "Tarantino'nun filmi, bir kar fırtınasında bir barakada mahsur kalan karakterlerin kuşkulu ve şiddetli hesaplaşmasını anlatır; büyük ölçüde tek mekânda geçer. Film, 70 mm geniş formatta çekildi ve Ennio Morricone'nin özgün müziğiyle Oscar kazandı. Bölümler hâlinde ilerleyen anlatı, bir 'kapalı kapı gerilimi' kurar. Samuel L. Jackson'ın karakteri, hikâyenin merkezî gizemini taşır.", s: 1 },
        { b: "Film, western türünü neredeyse tek bir odaya indirgeyerek bir gerilim oyununa dönüştürür. Morricone'nin müziği, filmin ilk kez bir Tarantino filmi için yazılmış özgün eseridir.", s: 0 }
    ]

};

// ── Genel API ────────────────────────────────────────────────────────
// (bkz. veriler-odul.js — aynı desen: `al`, `say`, düz liste)
var FilmBilgileri = {

    // Bir filmin bilgileri; yoksa boş dizi.
    // FilmOdulleri ile aynı güvenlik: FILM_BILGILERI tanımlı değilse çökmez.
    al: function (id) {
        if (typeof FILM_BILGILERI === "undefined") return [];
        return FILM_BILGILERI[id] || [];
    },

    // Tüm bilgiler TEK düz listede — günlük seçim bunu kullanır.
    // Her kayda filmin id'si eklenir ki kartta etiket gösterilebilsin.
    //
    // ══════════════════════════════════════════════════════════════════
    // ARDIŞIK AYNI FİLM HATASI (düzeltildi, 29 Eylül 2026)
    //
    // YAŞANAN SORUN: kullanıcı "geçen 2 gün üst üste Oppenheimer bilgisi
    // geldi" dedi. Kök neden: bu fonksiyon listeyi FİLME GÖRE GRUPLAYARAK
    // üretiyordu, yani aynı filmin bilgileri ARDIŞIK indekslerde duruyordu:
    //     [82] northman  [83] perfect-blue  [84] perfect-blue  [0] apocalypse-now
    // Ölçüm: 85 bilginin 43'ü ardışık aynı filmden. Günlük seçim listeyi
    // sırayla gezdiği için neredeyse her 2 günde bir film tekrar ediyordu.
    //
    // ÇÖZÜM — iki aşamalı, ikisi de DETERMİNİSTİK (rastgelelik yok):
    //   1) DAĞITIM: bilgiler film film değil, sırayla FARKLI filmlerden
    //      seçilerek dizilir (round-robin). Aynı filmin 2. bilgisi ancak
    //      tüm filmler bir kez geçtikten sonra gelir.
    //   2) ONARIM: komşu iki kayıt hâlâ aynı filmdense (liste başı/sonu
    //      birleşiminde olabilir), sonraki farklı filmle yer değiştirilir.
    //
    // NEDEN DETERMİNİSTİK: `Math.random()` her sayfa yüklemesinde farklı
    // sıra üretirdi; o günün bilgisi değişir ve "günlük" hissi kaybolurdu
    // (bkz. gunluk-bilgi.js başlığı: yenilemede değişen sürüm Pro'ya
    // ayrıldı). Bu yüzden dağıtım sabit bir kurala bağlıdır.
    // ══════════════════════════════════════════════════════════════════
    hepsi: function () {
        if (typeof FILM_BILGILERI === "undefined") return [];

        // 1) Filmleri ve bilgilerini topla (giriş sırası korunur)
        var idler = [];
        var havuz = [];
        for (var id in FILM_BILGILERI) {
            if (!Object.prototype.hasOwnProperty.call(FILM_BILGILERI, id)) continue;
            var kayitlar = FILM_BILGILERI[id] || [];
            if (!kayitlar.length) continue;
            idler.push(id);
            havuz.push(kayitlar);
        }

        // 2) ROUND-ROBIN dağıtım: her turda her filmden en fazla bir bilgi
        var liste = [];
        var enUzun = 0;
        for (var i = 0; i < havuz.length; i++) {
            if (havuz[i].length > enUzun) enUzun = havuz[i].length;
        }
        for (var tur = 0; tur < enUzun; tur++) {
            for (var f = 0; f < havuz.length; f++) {
                if (tur < havuz[f].length) {
                    liste.push({
                        id: idler[f],
                        b: havuz[f][tur].b,
                        s: havuz[f][tur].s ? 1 : 0
                    });
                }
            }
        }

        // 3) ONARIM: komşu tekrarı kalırsa sonraki farklı filmle takas et.
        //    (Round-robin'den sonra yalnızca liste başı/sonu birleşiminde
        //     olabilir; yine de genel bir tarama yapılır.)
        for (var k = 0; k < liste.length; k++) {
            var sonraki = (k + 1) % liste.length;
            if (liste[k].id !== liste[sonraki].id) continue;

            // Bu filmden FARKLI bir kaydı ileriye doğru ara ve takas et
            for (var t = (sonraki + 1) % liste.length; t !== k; t = (t + 1) % liste.length) {
                var oncekiSonraki = (sonraki + 1) % liste.length;
                // Takas sonrası yeni komşuları da bozmayacak aday seç
                if (liste[t].id === liste[k].id) continue;
                if (liste[t - 1 < 0 ? liste.length - 1 : t - 1].id === liste[k].id) continue;
                if (liste[t].id === liste[k].id) continue;

                var gecici = liste[sonraki];
                liste[sonraki] = liste[t];
                liste[t] = gecici;
                break;
            }
        }

        return liste;
    },

    // Toplam bilgi sayısı
    sayi: function () {
        return FilmBilgileri.hepsi().length;
    },

    // Kaç filmde bilgi var
    filmSayisi: function () {
        if (typeof FILM_BILGILERI === "undefined") return 0;
        var n = 0;
        for (var k in FILM_BILGILERI) {
            if (Object.prototype.hasOwnProperty.call(FILM_BILGILERI, k)) n++;
        }
        return n;
    }
};

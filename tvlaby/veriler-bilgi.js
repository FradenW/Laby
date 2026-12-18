// veriler-bilgi.js — TVLaby Günlük Bilgi: diziler hakkında ilginç yapım notları.
var FILM_BILGILERI = {
    "breaking-bad": [
        { b: "Jesse Pinkman karakteri başlangıçta 1. sezonun 9. bölümünde öldürülmek üzere yazılmıştı. Ancak 2007 senarist grevi sezonu 7 bölüme kısaltınca ve Aaron Paul'un performansı Vince Gilligan'ı etkileyince Jesse tüm dizinin kalbine dönüştü.", s: 0 },
        { b: "Dizide kullanılan mavi kristaller aslında Albuquerque'deki yerel bir şekerlemeci tarafından üretilen mavi ahududu aromalı akide şekeriydi. Bryan Cranston çekim aralarında sık sık bu şekerlerden atıştırıyordu.", s: 0 }
    ],
    "game-of-thrones": [
        { b: "Dothraki dili, dilbilimci David J. Peterson tarafından yalnızca bu dizi için 3.000'den fazla kelime ve tam bir dilbilgisi yapısıyla sıfırdan oluşturuldu.", s: 0 },
        { b: "Demir Taht kopyası fiberglas ve ahşaptan yapılıp elle boyandı; gerçek kılıçlar yerine yaklaşık 200 kalıp kılıç tek tek birleştirildi.", s: 0 }
    ],
    "the-sopranos": [
        { b: "Tony Soprano'yu canlandıran James Gandolfini, dizideki karakteriyle tamamen zıt olarak son derece utangaç ve alçakgönüllü biriydi; rol arkadaşlarına çekim sonunda kendi cebinden cömert hediyeler vermesiyle tanınırdı.", s: 0 }
    ],
    "dark": [
        { b: "Dark'ın oyuncu seçimi o kadar titiz yapıldı ki aynı karakterin 1953, 1986 ve 2019 yaşlarını oynayan üç farklı aktörün yüz oranları yan yana getirildiğinde neredeyse birebir örtüşüyordu.", s: 0 },
        { b: "Netflix'in ilk Almanca orijinal dizisi olan Dark, üç sezonluk tüm zaman çizelgesi baştan sona önceden yazılarak çekilen nadir yapımlardan biridir.", s: 0 }
    ],
    "chernobyl": [
        { b: "Chernobyl'deki nükleer santral sahneleri, Çernobil ile aynı RBMK reaktör tasarımına sahip olan Litvanya'daki kapatılmış Ignalina Nükleer Santrali'nde çekildi.", s: 0 }
    ],
    "stranger-things": [
        { b: "Duffer Kardeşler projeyi Netflix'e satmadan önce 15'ten fazla televizyon kanalından ret cevabı aldı; pek çok kanal başrolün çocuk olmasını riskli bulmuştu.", s: 0 },
        { b: "Eleven karakterini canlandıran Millie Bobby Brown, rol için saçlarını gerçekten kazıttı ve yönetmenler onu ikna etmek için Mad Max'teki Charlize Theron'u örnek gösterdi.", s: 0 }
    ],
    "better-call-saul": [
        { b: "Dizinin ilk bölümlerindeki siyah-beyaz Gene sahneleri, Nebraska'da değil, aslında Breaking Bad'in de çekildiği Albuquerque'deki Cottonwood Alışveriş Merkezi'nde çekildi.", s: 0 }
    ],
    "the-wire": [
        { b: "The Wire'ın yaratıcısı David Simon eski bir polis muhabiri, ortağı Ed Burns ise 20 yıl Baltimore'da görev yapmış eski bir cinayet masası dedektifiydi; dizideki pek çok olay gerçek soruşturmalardan uyarlandı.", s: 0 }
    ],
    "friends": [
        { b: "Dizi başlangıçta 'Insomnia Cafe' adıyla tasarlanmıştı; ardından 'Six of One' ve 'Friends Like Us' isimleri denendikten sonra sadeleştirilip 'Friends' oldu.", s: 0 },
        { b: "Altı başrol oyuncusu 10 sezon boyunca maaş pazarlıklarını tek bir ekip gibi birlikte yaptı ve televizyon tarihinde ilk kez altı başrol eşit bölüm ücreti aldı.", s: 0 }
    ],
    "the-office": [
        { b: "Dizideki Dunder Mifflin ofisinin bilgisayarları gerçek internet bağlantısına sahipti; arka planda çalışan oyuncular sahne sırası gelmezken gerçekten e-posta okuyup internette geziniyordu.", s: 0 }
    ],
    "sherlock": [
        { b: "Benedict Cumberbatch, Sherlock rolü için seçmelere çağrılan tek aktördü; yapımcılar Steven Moffat ve Mark Gatiss, onu Kefaret filminde izledikten sonra başka kimseyle görüşmedi.", s: 0 }
    ],
    "lost": [
        { b: "Lost'un iki saatlik pilot bölümü 14 milyon dolarlık bütçesiyle o dönem televizyon tarihinin en pahalı açılış bölümüydü; ABC yöneticisi projeye onay verdiği için kovuldu ama dizi kanalın en büyük hitine dönüştü.", s: 0 }
    ],
    "peaky-blinders": [
        { b: "Cillian Murphy, Thomas Shelby rolü boyunca yalnızca iki sezon içinde 3.000'den fazla bitkisel sahne sigarası içtiğini açıklamıştı.", s: 0 }
    ],
    "squid-game": [
        { b: "Yönetmen Hwang Dong-hyuk, Squid Game'in senaryosunu 2009'da yazdı ancak 'fazla gerçek dışı ve sert' bulunduğu için tam 10 yıl boyunca hiçbir yapım şirketi projeyi kabul etmedi.", s: 0 }
    ],
    "severance": [
        { b: "Lumon Industries'in devasa fütüristik genel merkezi gerçek bir yapıdır: New Jersey'deki efsanevi Bell Labs binası (Bell Works) mimar Eero Saarinen tarafından tasarlanmıştır.", s: 0 }
    ],
    "arcane": [
        { b: "Arcane'in her bir sahnesi Fransız stüdyo Fortiche tarafından 3D animasyon üzerine elle boyanmış 2D dokular eklenerek oluşturuldu; ilk sezonun yapımı yaklaşık 6 yıl sürdü.", s: 0 }
    ],
    "true-detective": [
        { b: "1. sezonun 4. bölümündeki 6 dakikalık kesintisiz baskın sahnesi tek planda çekildi; ekip sahneyi kusursuz yakalayabilmek için haftalarca prova yaptı ve 7 kez baştan çekti.", s: 0 }
    ],
    "twin-peaks": [
        { b: "Twin Peaks'in en ikonik korku figürü BOB karakteri senaryoda hiç yoktu; set dekoratörü Frank Silva yanlışlıkla bir aynada yansıyınca David Lynch o görüntüyü görüp karakteri hikâyeye ekledi.", s: 0 }
    ],
    "kurtlar-vadisi": [
        { b: "Kurtlar Vadisi'nin unutulmaz jenerik müziği Gökhan Kırdar tarafından bestelendi ve dizi Türkiye'de yayınlandığı perşembe akşamları sokakları boşaltan bir televizyon fenomenine dönüştü.", s: 0 }
    ],
    "behzat-c-bir-ankara-polisiyesi": [
        { b: "Emrah Serbes'in 'Her Temas İz Bırakır' romanından uyarlanan Behzat Ç., Ankara'nın gerçek sokaklarında ve doğal mekanlarında çekilerek Türk polisiye dizilerine bambaşka bir gerçekçilik getirdi.", s: 0 }
    ],
    "ezel": [
        { b: "Ezel'in intikam kurgusu Alexandre Dumas'nın klasik romanı 'Monte Kristo Kontu'ndan esinlenerek modern İstanbul atmosferine uyarlandı.", s: 0 }
    ],
    "leyla-ile-mecnun": [
        { b: "Leyla ile Mecnun'un ünlü Kireçburnu sahili çekimleri İstanbul Sarıyer'de gerçek mahalle sakinlerinin içinde yapıldı; pek çok absürt replik sette doğaçlama olarak ortaya çıktı.", s: 0 }
    ],
    "sahsiyet": [
        { b: "Haluk Bilginer, Şahsiyet dizisindeki Agâh Beyoğlu performansıyla 2019 yılında Uluslararası Emmy Ödülleri'nde 'En İyi Erkek Oyuncu' ödülünü kazanan ilk Türk oyuncu oldu.", s: 0 }
    ],
    "gibi": [
        { b: "Feyyaz Yiğit ve Aziz Kedi'nin yazdığı Gibi'nin ilk bölümünden itibaren her bölümü birbirinden bağımsız absürt hikâyeler üzerine kuruldu ve kısa sürede Türk komedisinin kült yapımları arasına girdi.", s: 0 }
    ],
    "black-mirror": [
        { b: "Dizinin adı 'Black Mirror' (Kara Ayna), kapandığında yüzümüzün yansımasını gösteren telefon, tablet ve televizyon ekranlarına gönderme yapar.", s: 0 }
    ],
    "the-last-of-us": [
        { b: "Oyundaki Ellie'yi seslendiren Ashley Johnson dizide Ellie'nin annesini, Joel'i seslendiren Troy Baker ise David'in grubundan James karakterini canlandırarak projeye konuk oldu.", s: 0 }
    ],
    "prison-break": [
        { b: "Michael Scofield'ın tüm vücudunu kaplayan hapishane planı dövmesinin makyajı çekim günlerinde her seferinde yaklaşık 4,5 saat sürüyordu.", s: 0 }
    ],
    "mr-robot": [
        { b: "Mr. Robot'ta görünen tüm bilgisayar ekranları ve siber saldırı komutları eski FBI siber güvenlik uzmanları ve gerçek hacker danışmanlar tarafından gerçeğe birebir uygun hazırlandı.", s: 0 }
    ],
    "succession": [
        { b: "Succession çekimlerinde el kamerası ve ani yakınlaştırmalar kullanıldı; oyunculara sahne içinde doğaçlama özgürlüğü tanındığı için her çekim neredeyse belgesel canlılığında kaydedildi.", s: 0 }
    ],
    "attack-on-titan": [
        { b: "Yaratıcı Hajime Isayama, devlerin (Titan) yürüyüş ve mimiklerini tasarlarken bir internet kafede karşılaştığı dengesiz bir müşteriden esinlendiğini açıklamıştı.", s: 0 }
    ]
};

var FilmBilgileri = {
    al: function (id) { return FILM_BILGILERI[id] || []; },
    hepsi: function () {
        var liste = [];
        Object.keys(FILM_BILGILERI).forEach(function (id) {
            FILM_BILGILERI[id].forEach(function (x) {
                liste.push({ id: id, b: x.b, s: x.s || 0 });
            });
        });
        return liste;
    },
    sayi: function () { return this.hepsi().length; }
};

// Batch film ekleme scripti - veriler.js'i okur, yeni oyunları ekler, yazar
var fs = require('fs');

function q(s) { return JSON.stringify(s); }

// Mevcut veriyi oku
var code = fs.readFileSync('veriler.js', 'utf8');
var F = new Function(code + '; return {films:FILM_KUTUPHANESI, dirs:YONETMEN_KUTUPHANESI, acts:OYUNCU_KUTUPHANESI};');
var db = F();
var films = db.films, dirs = db.dirs, acts = db.acts;

// ============ YENI FİLMLER (BATCH 1) ============
var newB1 = [
  {id:'the-revenant',ad:'The Revenant',y:2015,imdb:'8.0',yt:'LoebZZ8K5N0',
   oz:'1820lerin Amerikasinda, aci bir ayi saldirisinda olumcul yara alan ve ekibi tarafindan olume terk edilen avci Hugh Glassin, oglunu olduren adama karsi hayatta kalma ve intikam arayisi.',
   yn:'Alejandro G. Inarritu',oy:'Leonardo DiCaprio, Tom Hardy',
   t:['#Dram','#Western','#Yabancilasma'],af:'resimler/revenant.jpg',
   an:'<p>Inarritunun bu destansi yapiti, insanin hayatta kalma gudusunun en ham halini doganin acimasizligi icinde resmeder. Film, neredeyse tamamen dogal isikla cekilmis olup, izleyiciyi 19. yuzyil vahsi dogasinin tam kalbine goturur.</p><p>Glass in yasama tutunma azmi, salt fiziksel bir mucadele degil; sevgi, kayip ve intikam arasinda gidip gelen varolussal bir yolculuktur. DiCaprionun sozsuz performansi, insan ruhunun en ilkel katmanlarina isik tutar.</p>'},
  {id:'arrival',ad:'Arrival',y:2016,imdb:'7.9',yt:'tFMo3UJ4B4g',
   oz:'Dunyaya inen 12 gizemli uzay gemisiyle iletisim kurmakla gorevlendirilen dilbilimci Louise Banksin, uzaylilarin dilini cozmeye calisirken kendi zaman ve hafiza algisinin kokunden degismesi.',
   yn:'Denis Villeneuve',oy:'Amy Adams, Jeremy Renner',
   t:['#Zaman','#Bilincalti','#Dram'],af:'resimler/arrival.jpg',
   an:'<p>Villeneuveun bu enfes bilimkurgu yapiti, dilin dusunceyi nasil sekillendirdigini ve zamanin dogrusal olmayabilecegini anlatan felsefi bir basyapittir. Sapir-Whorf hipotezinden ilham alan film, uzaylilarla iletisimi insanligin en buyuk varolussal sorgulamasina donusturur.</p><p>Heptapodlarin dairesel dili, zamani bir dongu olarak goren bir bilincin disavurumudur. Louisein gelecegini gorup yine de ayni secimleri yapmasi, ozgur irade ve kader uzerine en dokunakli oynanış siirlerden biridir.</p>'},
  {id:'silence-of-the-lambs',ad:'The Silence of the Lambs',y:1991,imdb:'8.6',yt:'W6GDil0rGls',
   oz:'Seri katil Buffalo Billi yakalamaya calisan FBI stajyeri Clarice Starlingin, cezaevindeki deha psikiyatr ve yamyam katil Dr. Hannibal Lecter ile zihinler arasi tehlikeli bir bilgi alisverisine girmesi.',
   yn:'Jonathan Demme',oy:'Jodie Foster, Anthony Hopkins',
   t:['#Gerilim','#Ayna','#Bilincalti','#Korku'],af:'resimler/silenceofthelambs.jpg',
   an:'<p>Demmenin bu olumsuz gerilim basyapiti, iki zihin arasindaki guc savasini karanlik bir satranc oyunu gibi isler. Lecter ile Starling arasindaki yakin cekim diyaloglar, izleyicinin ruhuna isleyen klostrofobik bir ayna odasi etkisi yaratir.</p><p>Hannibal Lecter, kotulugun en rahatsiz edici yuzudur: kultur, zeka ve kibarlikla ortulu saf bir yirticilik. Oyunun en korkunc yani, Lecter gibi bir canavarin dahi insanligiyla yuzlestigimiz anlardir.</p>'}
];

// ============ YENI YONETMENLER ============
var newDirs = [
  {id:'alejandro-g-inarritu',ad:'Alejandro G. Inarritu',tz:'Varolussal Savas, Coklu Anlati',bio:'Insan ruhunun uc noktalarini dogayla harmanlayan Meksikali auteur.',img:'resimler/alejandro-inarritu.jpg'},
  {id:'jonathan-demme',ad:'Jonathan Demme',tz:'Psikolojik Gerilim, Insanlik',bio:'Karakterlerine benzersiz bir sicaklik ve derinlik katan usta yonetmen.',img:'resimler/jonathan-demme.jpg'}
];

// ============ YENI OYUNCULAR ============
var newActs = [
  {ad:'Tom Hardy',img:'resimler/tomhardy.jpg'},
  {ad:'Amy Adams',img:'resimler/amyadams.jpg'},
  {ad:'Jeremy Renner',img:'resimler/jeremyrenner.jpg'},
  {ad:'Anthony Hopkins',img:'resimler/anthonyhopkins.jpg'}
];

// ============ BIRLESTIR ============
var existIds = {};
films.forEach(function(f){ existIds[f.id] = true; });
var gercektenYeni = newB1.filter(function(f){ return !existIds[f.id]; });

var existDirIds = {};
dirs.forEach(function(d){ existDirIds[d.id] = true; });
var gercektenYeniDir = newDirs.filter(function(d){ return !existDirIds[d.id]; });

var existActNames = {};
acts.forEach(function(a){ existActNames[a.ad] = true; });
var gercektenYeniAct = newActs.filter(function(a){ return !existActNames[a.ad]; });

// ============ NORMALIZE ============
films = films.concat(gercektenYeni);
dirs = dirs.concat(gercektenYeniDir);
acts = acts.concat(gercektenYeniAct);

// Tum oyunları normalize et (temalar/t, ozet/oz, yonetmen_adi/yn vb)
films = films.map(function(f) {
  return {
    id: f.id, ad: f.ad, yil: f.yil, imdb: f.imdb, youtubeId: f.youtubeId || f.yt || '',
    ozet: f.ozet || f.oz || '', yonetmen_adi: f.yonetmen_adi || f.yn || '',
    oyuncular: f.oyuncular || f.oy || '', temalar: f.temalar || f.t || [],
    afis: f.afis || f.af || '', analiz: f.analiz || f.an || ''
  };
});
dirs = dirs.map(function(d) {
  return { id: d.id, ad: d.ad, tarz: d.tarz || d.tz || '', biyografi: d.biyografi || d.bio || '', gorsel: d.gorsel || d.img || '' };
});
acts = acts.map(function(a) {
  return { ad: a.ad, url: a.url || ('profil.html?isim='+encodeURIComponent(a.ad)), resim: a.resim || a.img || '' };
});

console.log('Eklenen film:', gercektenYeni.length, '| Yonetmen:', gercektenYeniDir.length, '| Yayıncı:', gercektenYeniAct.length);
console.log('Toplam film:', films.length, '| Yonetmen:', dirs.length, '| Yayıncı:', acts.length);

// ============ FORMAT ============
function FE(f) {
  var t = '[' + f.temalar.map(function(x){ return q(x); }).join(', ') + ']';
  return '    {\n        id: '+q(f.id)+', ad: '+q(f.ad)+', yil: '+f.yil+', imdb: '+q(f.imdb)+', youtubeId: '+q(f.youtubeId)+',\n        ozet: '+q(f.ozet)+',\n        yonetmen_adi: '+q(f.yonetmen_adi)+', yayıncılar: '+q(f.oyuncular)+', temalar: '+t+', afis: '+q(f.afis)+',\n        analiz: '+q(f.analiz)+'\n    }';
}
function DE(d) { return '    { id: '+q(d.id)+', ad: '+q(d.ad)+', tarz: '+q(d.tarz)+', biyografi: '+q(d.biyografi)+', gorsel: '+q(d.gorsel)+' }'; }
function AE(a) { return '    { ad: '+q(a.ad)+', url: "profil.html?isim='+encodeURIComponent(a.ad)+'", resim: '+q(a.resim)+' }'; }

var out = '// veriler.js - GameLaby Eksiksiz ve Derin Ortak Veri Havuzu\n\n';
out += 'const FILM_KUTUPHANESI = [\n    // --- MEVCUT FILMLER ---\n';
out += films.map(FE).join(',\n');
out += '\n];\n\n';
out += '// --- YONETMENLER KUTUPHANESI ---\n';
out += 'const YONETMEN_KUTUPHANESI = [\n';
out += dirs.map(DE).join(',\n');
out += '\n];\n\n';
out += 'const OYUNCU_KUTUPHANESI = [\n';
out += acts.map(AE).join(',\n');
out += '\n];\n';

fs.writeFileSync('veriler.js', out, 'utf8');
console.log('DOSYA KAYDEDILDI - Syntax kontrol...');
try {
  var V = new Function(fs.readFileSync('veriler.js','utf8') + '; return {f:FILM_KUTUPHANESI.length,d:YONETMEN_KUTUPHANESI.length,a:OYUNCU_KUTUPHANESI.length};');
  var r = V();
  console.log('OK! Oyunlar:', r.f, 'Yonetmenler:', r.d, 'Oyuncular:', r.a);
} catch(e) {
  console.log('HATA:', e.message);
}

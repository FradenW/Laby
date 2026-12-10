var fs=require('fs');function q(s){return JSON.stringify(s)}
var F=new Function(fs.readFileSync('veriler.js','utf8')+';return {f:FILM_KUTUPHANESI,d:YONETMEN_KUTUPHANESI,a:OYUNCU_KUTUPHANESI}')
var b=F(),Fs=b.f,Ds=b.d,As=b.a
var ei={},ed={},ea={};Fs.forEach(function(f){ei[f.id]=true});Ds.forEach(function(d){ed[d.id]=true});As.forEach(function(a){ea[a.ad]=true})
var data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
var N=data.films||[],ND=data.directors||[],NA=data.actors||[]
N=N.filter(function(f){return !ei[f.id]});ND=ND.filter(function(d){return !ed[d.id]});NA=NA.filter(function(a){return !ea[a.ad]})
Fs=Fs.concat(N);Ds=Ds.concat(ND);As=As.concat(NA)
Fs=Fs.map(function(f){return{id:f.id,ad:f.ad,yil:f.yil||f.y||0,imdb:f.imdb||'',youtubeId:f.youtubeId||f.yt||'',ozet:f.ozet||f.oz||'',yonetmen_adi:f.yonetmen_adi||f.yn||'',oyuncular:f.oyuncular||f.oy||'',temalar:f.temalar||f.t||[],afis:f.afis||f.af||'',analiz:f.analiz||f.an||''}})
Ds=Ds.map(function(d){return{id:d.id,ad:d.ad,tarz:d.tarz||d.tz||'',biyografi:d.biyografi||d.bio||'',gorsel:d.gorsel||d.img||''}})
As=As.map(function(a){return{ad:a.ad,url:'profil.html?isim='+encodeURIComponent(a.ad),resim:a.resim||a.img||''}})
function FE(f){var t='['+f.temalar.map(function(x){return q(x)}).join(', ')+']';return'    {\n        id: '+q(f.id)+', ad: '+q(f.ad)+', yil: '+f.yil+', imdb: '+q(f.imdb)+', youtubeId: '+q(f.youtubeId)+',\n        ozet: '+q(f.ozet)+',\n        yonetmen_adi: '+q(f.yonetmen_adi)+', yayıncılar: '+q(f.oyuncular)+', temalar: '+t+', afis: '+q(f.afis)+',\n        analiz: '+q(f.analiz)+'\n    }'}
function DE(d){return'    { id: '+q(d.id)+', ad: '+q(d.ad)+', tarz: '+q(d.tarz)+', biyografi: '+q(d.biyografi)+', gorsel: '+q(d.gorsel)+' }'}
function AE(a){return'    { ad: '+q(a.ad)+', url: '+q(a.url)+', resim: '+q(a.resim)+' }'}
var out='// veriler.js - GameLaby Eksiksiz ve Derin Ortak Veri Havuzu\n\nconst FILM_KUTUPHANESI = [\n    // --- MEVCUT FILMLER ---\n'+Fs.map(FE).join(',\n')+'\n];\n\n// --- YONETMENLER KUTUPHANESI ---\nconst YONETMEN_KUTUPHANESI = [\n'+Ds.map(DE).join(',\n')+'\n];\n\nconst OYUNCU_KUTUPHANESI = [\n'+As.map(AE).join(',\n')+'\n];\n'
fs.writeFileSync('veriler.js',out,'utf8')
var V=new Function(fs.readFileSync('veriler.js','utf8')+';return {f:FILM_KUTUPHANESI.length,d:YONETMEN_KUTUPHANESI.length,a:OYUNCU_KUTUPHANESI.length}')
var r=V();console.log('OK f:'+r.f+' d:'+r.d+' a:'+r.a)

// ikonlar.js — Sitedeki TUM ikonlar icin tek kaynak (SVG, harici bagimlilik yok).
//
// NEDEN VAR: sayfalarda 61 emoji ikon vardi (🎬 🧠 📚 ⚠ 👤 ...). Emoji her
// cihazda farkli cizilir (Windows/Android/iOS kendi setini kullanir), satir
// yuksekligini ve hizasini bozar, renk verilemez.
//
// TASARIM DILI — DOLU (FILLED) IKONLAR:
// Ilk deneme ince cizgi (stroke) ikonlardi ve "acemi isi" gorundu. Referans
// alinan dil Letterboxd gibi DOLU, kalin ve geometrik ikonlar. Bu yuzden:
//   - fill="currentColor", stroke YOK
//   - sekiller kaba ve net; ince detay yok
//   - goz icin "delik" acmak gerektiginde fill-rule="evenodd" kullanilir
//     (uyari ucgendeki unlem, film seridindeki delikler boyle)
//
// KULLANIM:
//   HTML:  <span data-ikon="film"></span>       (sayfa acilinca dolar)
//   JS:    CMIkon.svg('film')                   -> <svg> elemani
//          CMIkon.html('film')                  -> '<svg ...>...</svg>'
//   Boyut: varsayilan 1em (bulundugu metnin puntosuna uyar).
//          data-ikon-boyut="20" ile sabitlenebilir.

(function () {
    'use strict';

    // ── Ikon yollari ─────────────────────────────────────────────────────
    // Her ikon bir yol DIZISIDIR; her dizi elemani AYRI bir <path> olur.
    //
    // KRITIK KURAL — delik acmak isteyen sekiller AYNI dizeye yazilmali.
    // SVG'de fill-rule yalnizca TEK bir <path> elemaninin alt yollari
    // arasinda calisir. Ayri <path> elemanlari sirayla UST USTE BOYANIR;
    // ayni renkte olduklari icin "delik" degil, gorunmez bir leke olurlar.
    //
    //   YANLIS: film: [govde, 'delik1 delik2']        -> delikler gorunmez
    //   DOGRU : film: ['govde delik1 delik2']         -> delikler acilir
    //
    // Delik GEREKTIRMEYEN sekiller (yan yana duran parcalar) ayri dizede
    // kalabilir; orada evenodd zararsizdir.
    var YOLLAR = {

        // ── Film / sinema ────────────────────────────────────────────────
        // Klaket: egik ust serit (4 disli) + govde
        klaket: [
            'M2 8 6.1 7.18 6.1 10.78 2 11.6Z',
            'M6.9 7.02 11.1 6.18 11.1 9.78 6.9 10.62Z',
            'M11.9 6.02 16.1 5.18 16.1 8.78 11.9 9.62Z',
            'M16.9 5.02 21 4.2 21 7.8 16.9 8.62Z',
            'M3.2 12.6h17.6A1.2 1.2 0 0 1 22 13.8v6.4a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 20.2v-6.4a1.2 1.2 0 0 1 1.2-1.2z',
        ],
        // Film seridi: govde + 6 delik — HEPSI TEK path (delik kurali).
        film: [
            'M3.5 3h17A1.5 1.5 0 0 1 22 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 19.5v-15A1.5 1.5 0 0 1 3.5 3z' +
            'M5 6h2.6v3H5zM5 10.5h2.6v3H5zM5 15h2.6v3H5z' +
            'M16.4 6H19v3h-2.6zM16.4 10.5H19v3h-2.6zM16.4 15H19v3h-2.6z',
        ],
        // Kamera: govde + lens deligi TEK path; vizor ayri (govdeye girmiyor).
        kamera: [
            'M3.5 6h11A1.5 1.5 0 0 1 16 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 2 16.5v-9A1.5 1.5 0 0 1 3.5 6z' +
            'M9 10.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z',
            'M17.2 10.2 21 7.4a.6.6 0 0 1 .96.49v8.22a.6.6 0 0 1-.96.49l-3.8-2.8z',
        ],
        // Tiyatro maski (dram): yuz + 2 goz + agiz — HEPSI TEK path.
        // Gozler ve agiz yuzun ICINDE -> evenodd onlari oyar (maske deligi).
        maske: [
            'M12 2.6c4.4 0 8 1.4 8 1.4v5.6c0 5.2-3.5 9.4-8 11.8-4.5-2.4-8-6.6-8-11.8V4s3.6-1.4 8-1.4z' +
            'M9 10.4a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z' +
            'M15 10.4a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z' +
            'M8.6 15.4c1.9 1.5 4.9 1.5 6.8 0l-1-1.4c-1.3 1-3.5 1-4.8 0z',
        ],
        // Televizyon / ekran
        tv: [
            'M3.6 4h16.8A1.6 1.6 0 0 1 22 5.6v9.8a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 15.4V5.6A1.6 1.6 0 0 1 3.6 4z',
            'M8.2 18.4h7.6a.6.6 0 0 1 .6.6v1.4a.6.6 0 0 1-.6.6H8.2a.6.6 0 0 1-.6-.6V19a.6.6 0 0 1 .6-.6z',
        ],

        // ── Bolum basliklari ────────────────────────────────────────────
        // Girdap / dehliz: ic ice halkalar + merkez (derinlik hissi)
        girdap: [
            'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.6a6.4 6.4 0 1 1 0 12.8 6.4 6.4 0 0 1 0-12.8z',
            'M12 6.6a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8zm0 3a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z',
            'M12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
        ],
        // Konusma balonu (yorumlar): govde + kuyruk + 2 metin cizgisi.
        // Cizgiler govdenin ICINDE -> evenodd onlari oyar, balon "yazili"
        // gorunur. Hepsi TEK path olmali (delik kurali).
        konusma: [
            'M4.5 3h15A2.5 2.5 0 0 1 22 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11.2l-5.6 4.7a.5.5 0 0 1-.82-.38V16H4.5A2.5 2.5 0 0 1 2 13.5v-8A2.5 2.5 0 0 1 4.5 3z' +
            'M6.6 7h10.8v2H6.6zM6.6 11h7.4v2H6.6z',
        ],
        // Takvim (gunun dehlizleri): govde + baslik cizgisi TEK path (cizgi
        // delik olur); iki aski ayri ve govdenin USTUNE tasar (gorunur kalir).
        takvim: [
            'M4.6 4.6h14.8A1.6 1.6 0 0 1 21 6.2v13.2a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 19.4V6.2a1.6 1.6 0 0 1 1.6-1.6z' +
            'M6 10h12v2.2H6z',
            'M8 2h2v4H8zM14 2h2v4h-2z',
        ],
        // Kitaplik (arsiv)
        kitaplik: [
            'M3.4 3h3.4A.6.6 0 0 1 7.4 3.6v16.8a.6.6 0 0 1-.6.6H3.4a.6.6 0 0 1-.6-.6V3.6A.6.6 0 0 1 3.4 3z',
            'M9.8 3h3.4a.6.6 0 0 1 .6.6v16.8a.6.6 0 0 1-.6.6H9.8a.6.6 0 0 1-.6-.6V3.6A.6.6 0 0 1 9.8 3z',
            'M16.9 3.5l2.9.78a.6.6 0 0 1 .42.73L16.7 20.4a.6.6 0 0 1-.73.42l-2.9-.78a.6.6 0 0 1-.42-.73L16.2 3.92a.6.6 0 0 1 .73-.42z',
        ],
        // Kupa (yillar)
        kupa: [
            'M7 2.6h10a.6.6 0 0 1 .6.6V9a5.6 5.6 0 0 1-11.2 0V3.2A.6.6 0 0 1 7 2.6z',
            'M6.6 4.6H4.1A1.1 1.1 0 0 0 3 5.7v.6a3.8 3.8 0 0 0 3.8 3.8h.2a5.9 5.9 0 0 1-.4-2.1z',
            'M17.4 4.6h2.5A1.1 1.1 0 0 1 21 5.7v.6a3.8 3.8 0 0 1-3.8 3.8h-.2a5.9 5.9 0 0 0 .4-2.1z',
            'M11 14h2v3.2h-2z',
            'M7.4 17.6h9.2a1.1 1.1 0 0 1 1.1 1.1v1.5a.6.6 0 0 1-.6.6H6.9a.6.6 0 0 1-.6-.6v-1.5a1.1 1.1 0 0 1 1.1-1.1z',
        ],
        // Parilti (metafor) — 4 uclu yildiz
        parilti: [
            'M12 2.2c.9 4.6 2.4 6.1 7 7-4.6.9-6.1 2.4-7 7-.9-4.6-2.4-6.1-7-7 4.6-.9 6.1-2.4 7-7z',
            'M18.4 14.6c.44 2.3 1.2 3.06 3.5 3.5-2.3.44-3.06 1.2-3.5 3.5-.44-2.3-1.2-3.06-3.5-3.5 2.3-.44 3.06-1.2 3.5-3.5z',
        ],
        // Katman (kesif / genre) — ustte dolu baklava, altta V bant.
        // ONEMLI: iki sekil de AYRI ve KESISMIYOR. Ilk denemede bant
        // baklavanin alt ucuna giriyordu; evenodd o bolgede delik aciyordu.
        // Baklava en alt noktasi y=12, bant en ust noktasi y=13.2.
        katman: [
            'M12 2 22.2 7.5 12 13 1.8 7.5z',
            'M2 14.5 12 19.4 22 14.5v2.4L12 21.8 2 16.9z',
        ],
        // Pusula (kesfet)
        pusula: [
            'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8z',
            'M15.9 8.1l-2.3 5.5-5.5 2.3 2.3-5.5z',
        ],

        // ── Durum / uyari ───────────────────────────────────────────────
        // Uyari ucgeni + unlem — TEK path. Unlem ucgenin ICINDE oldugu icin
        // ayri yazilirsa ustune boyanir ve gorunmez olurdu; ayni path'te
        // evenodd onu oyar (dolu ucgen, ici bos "!").
        uyari: [
            'M12 2.4 23 21.4H1z' +
            'M11 9h2v6h-2z' +
            'M11 16.8h2V19h-2z',
        ],
        onay: [
            'M9.6 17.6 4.4 12.4l1.9-1.9 3.3 3.3 8.1-8.1 1.9 1.9z',
        ],
        capraz: [
            'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
        ],
        // Bilgi: dolu daire + oyulmus "i". Govde ile harfler TEK path.
        // (Ilk surumde daire+cizgiler tek path'teydi ama "i" govdenin
        // merkezine oturmuyordu; konumlar duzeltildi.)
        bilgi: [
            'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z' +
            'M11 6.6h2v2.2h-2z' +
            'M11 10.6h2V18h-2z',
        ],
        // Kilit: govde + kanca. Kanca govdenin USTUNDE durur (y=10'da
        // bitiyor, govde y=10'da basliyor) — cakisma yok, ayri dize guvenli.
        kilit: [
            'M6.6 10h10.8a1.6 1.6 0 0 1 1.6 1.6v7.8a1.6 1.6 0 0 1-1.6 1.6H6.6A1.6 1.6 0 0 1 5 19.4v-7.8A1.6 1.6 0 0 1 6.6 10z' +
            'M11.4 13.6h1.2v3.4h-1.2z',
            'M8.4 10V7.4a3.6 3.6 0 0 1 7.2 0V10h-2.2V7.4a1.4 1.4 0 0 0-2.8 0V10z',
        ],

        // ── Kullanici ───────────────────────────────────────────────────
        kullanici: [
            'M12 11.4a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4z',
            'M12 13.2c4.1 0 7.4 2.4 7.4 5.4v1.4a.6.6 0 0 1-.6.6H5.2a.6.6 0 0 1-.6-.6v-1.4c0-3 3.3-5.4 7.4-5.4z',
        ],
        kullanicilar: [
            'M9.4 11.2a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 0 0 0 7.8z',
            'M9.4 12.8c3.8 0 6.9 2.2 6.9 5v1.4a.6.6 0 0 1-.6.6H3.1a.6.6 0 0 1-.6-.6v-1.4c0-2.8 3.1-5 6.9-5z',
            'M17.2 4.2a3.4 3.4 0 0 1 0 6.6 5.6 5.6 0 0 0 0-6.6z',
            'M18 12.9c2.1.6 3.6 2.1 3.6 3.9v1.4a.6.6 0 0 1-.6.6h-3.1v-1.4c0-1.7-.7-3.2-1.9-4.3.6-.1 1.3-.2 2-.2z',
        ],
        // Cikis: kapi + ok
        cikis: [
            'M13.4 3h4.2A1.4 1.4 0 0 1 19 4.4v15.2a1.4 1.4 0 0 1-1.4 1.4h-4.2v-2.2h3.4V5.2h-3.4z',
            'M10.6 7.2 15 12l-4.4 4.8-1.6-1.5 2.2-2.4H3v-2h8.2L9 8.7z',
        ],

        // ── Eylemler ────────────────────────────────────────────────────
        arama: [
            'M10.6 2.6a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2.4a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2z',
            'M15.9 15.9 22 22l-1.7 1.7-6.1-6.1z',
        ],
        arti: [
            'M10.9 3.4h2.2v7.5h7.5v2.2h-7.5v7.5h-2.2v-7.5H3.4v-2.2h7.5z',
        ],
        geri: [
            'M15.4 3.6 7 12l8.4 8.4 1.7-1.7L10.4 12l6.7-6.7z',
        ],
        ileri: [
            'M8.6 3.6 17 12l-8.4 8.4-1.7-1.7L13.6 12 6.9 5.3z',
        ],
        yukari: [
            'M12 7l8.4 8.4-1.7 1.7L12 10.4l-6.7 6.7-1.7-1.7z',
        ],
        asagi: [
            'M12 17 3.6 8.6l1.7-1.7L12 13.6l6.7-6.7 1.7 1.7z',
        ],
        // Duzenle (kalem)
        duzenle: [
            'M3 17.2 16.4 3.8a1.7 1.7 0 0 1 2.4 0l1.4 1.4a1.7 1.7 0 0 1 0 2.4L6.8 21H3z',
            'M14.6 5.6l3.8 3.8-1.6 1.6-3.8-3.8z',
        ],
        // Sil (cop kutusu)
        cop: [
            'M9 2.4h6a1 1 0 0 1 1 1V5h4.4v2.2H3.6V5H8V3.4a1 1 0 0 1 1-1z',
            'M5.4 8.6h13.2l-.9 12a1.4 1.4 0 0 1-1.4 1.3H7.7a1.4 1.4 0 0 1-1.4-1.3z',
        ],
        // Liste (listeye ekle)
        liste: [
            'M8.6 4.4h11.8a.9.9 0 0 1 0 2.2H8.6a.9.9 0 0 1 0-2.2z',
            'M8.6 10.9h11.8a.9.9 0 0 1 0 2.2H8.6a.9.9 0 0 1 0-2.2z',
            'M8.6 17.4h11.8a.9.9 0 0 1 0 2.2H8.6a.9.9 0 0 1 0-2.2z',
            'M3.5 4.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM3.5 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM3.5 16.8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
        ],
        // Kalp (favori)
        kalp: [
            'M12 20.7 3.9 13.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.1 6.6z',
        ],
        // Alev — liste begenisi icin.
        //
        // NEDEN KALP DEGIL: kullanici "begeni butonu ekleyelim, onu da
        // FARKLI bir ikonla yapabilirsin" dedi. Kalp her sitede var;
        // alev, sitenin "dehliz / ates / tutku" diliyle daha uyumlu.
        //
        // GEOMETRI: dis alev silueti + ic alev. TEK path'te yazilmali —
        // ayri yazilirsa ic alev disarinin ustune boyanir ve gorunmez olur
        // (bkz. ikonlar.js basligindaki evenodd kurali). Ic alev icin
        // TERSTEN cizilmis ikinci bir yol ayni dizeye eklenir; evenodd
        // onu oyar ve "ic alev" boslugu olusur.
        alev: [
            'M12 1.8c2.2 3.4 1.1 5.6.2 6.9-.8 1.2-1.4 2.1-.6 3.2.7-1.3 1.9-2.3 3-3.4 ' +
            '2.3 2.2 4 4.6 4 8.1A6.6 6.6 0 0 1 12 23.2 6.6 6.6 0 0 1 5.4 16.6c0-3.9 2.8-5.4 ' +
            '4.1-7.6 1.2-2.1 1.9-3.6 2.5-7.2z ' +
            'M12 12.4c-1.5 1.6-2.6 3-2.6 4.9a2.6 2.6 0 0 0 5.2 0c0-1.9-1.1-3.3-2.6-4.9z',
        ],
        yildiz: [
            'M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.4 9.6l6.7-.9z',
        ],
        saat: [
            'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.2 4.6v5l4 2.3-1.2 2.1-5.2-3V6.6z',
        ],
        yer: [
            'M12 2.2a7.4 7.4 0 0 1 7.4 7.4c0 5.3-6.2 11.2-7 11.9a.6.6 0 0 1-.8 0c-.8-.7-7-6.6-7-11.9A7.4 7.4 0 0 1 12 2.2zm0 4.6a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
        ],
        // Pano: dolu kare + oyulmus 3 metin satiri — TEK path (delik kurali).
        pano: [
            'M4.6 3h14.8A1.6 1.6 0 0 1 21 4.6v14.8a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 19.4V4.6A1.6 1.6 0 0 1 4.6 3z' +
            'M7.4 7.6h9.2v2H7.4zM7.4 11.6h9.2v2H7.4zM7.4 15.6h5.6v2H7.4z',
        ],
    };

    // ── SVG olusturma ────────────────────────────────────────────────────
    var NS = 'http://www.w3.org/2000/svg';

    function yolVerisi(ad) {
        return YOLLAR[ad] || null;
    }

    function boyutAyari(boyut) {
        if (!boyut) return { w: '1em', h: '1em' };
        var temiz = String(boyut).replace(/[^0-9.]/g, '');
        return { w: temiz, h: temiz };
    }

    function svg(ad, boyut) {
        var d = yolVerisi(ad);
        if (!d) return null;
        var parcalar = Array.isArray(d) ? d : [d];
        var b = boyutAyari(boyut);

        var el = document.createElementNS(NS, 'svg');
        el.setAttribute('width', b.w);
        el.setAttribute('height', b.h);
        el.setAttribute('viewBox', '0 0 24 24');
        // DOLU ikon: fill currentColor, stroke YOK. Ic ice sekillerde
        // "evenodd" delik acar (uyari ucgenindeki unlem boyle).
        el.setAttribute('fill', 'currentColor');
        el.setAttribute('fill-rule', 'evenodd');
        el.setAttribute('clip-rule', 'evenodd');
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('focusable', 'false');
        el.classList.add('cm-ikon');

        parcalar.forEach(function (p) {
            var yol = document.createElementNS(NS, 'path');
            yol.setAttribute('d', p);
            el.appendChild(yol);
        });
        return el;
    }

    function html(ad, boyut) {
        var d = yolVerisi(ad);
        if (!d) return '';
        var parcalar = Array.isArray(d) ? d : [d];
        var b = boyutAyari(boyut);
        var ic = parcalar.map(function (p) { return '<path d="' + p + '"/>'; }).join('');
        return '<svg class="cm-ikon" viewBox="0 0 24 24" width="' + b.w +
            '" height="' + b.h + '" fill="currentColor" fill-rule="evenodd"' +
            ' clip-rule="evenodd" aria-hidden="true" focusable="false">' + ic + '</svg>';
    }

    // data-ikon niteligini tasiyan ogeleri SVG'ye cevirir.
    // NEDEN data-ikon: ayni SVG'yi 60+ yere elle gömmek yerine tek nitelik.
    function doldur(kok) {
        var kapsam = kok || document;
        var ogeler = kapsam.querySelectorAll('[data-ikon]');
        for (var i = 0; i < ogeler.length; i++) {
            var e = ogeler[i];
            if (e.getAttribute('data-ikon-doldu') === '1') continue;
            var el = svg(e.getAttribute('data-ikon'), e.getAttribute('data-ikon-boyut'));
            if (!el) continue;
            e.appendChild(el);
            e.setAttribute('data-ikon-doldu', '1');
        }
    }

    window.CMIkon = {
        svg: svg,
        html: html,
        doldur: doldur,
        yollar: YOLLAR,
    };

    // Sayfada ve SONRADAN eklenen icerikte otomatik doldur.
    // MutationObserver sart: kartlar ve bolumler JS ile uretiliyor.
    //
    // SIRALAMA TUZAGI (turler.html'de yasandi): bu dosya <head>'den ya da
    // govde basindan senkron yuklenirse document.body HENUZ YOKTUR ve
    // observe(null) hata firlatir. Bu yuzden iki asamali calisir:
    //   - doldur(document): her zaman calisir (document hep var)
    //   - gozlemci: yalnizca body hazir oldugunda kurulur
    // Boylece hem defer hem senkron yukleme guvenli.
    var gozlemciKuruldu = false;

    function gozlemciKur() {
        if (gozlemciKuruldu) return;
        if (!('MutationObserver' in window) || !document.body) return;
        gozlemciKuruldu = true;
        var zaman = null;
        var izleyici = new MutationObserver(function () {
            if (zaman) clearTimeout(zaman);
            zaman = setTimeout(function () { doldur(document); }, 80);
        });
        izleyici.observe(document.body, { childList: true, subtree: true });
    }

    function basla() {
        doldur(document);
        gozlemciKur();
    }

    if (document.readyState === 'loading') {
        // DOM hazir olmadan body yok; once dene (head'de calismis olabilir),
        // sonra DOMContentLoaded'da tekrar dene.
        basla();
        document.addEventListener('DOMContentLoaded', basla);
    } else {
        basla();
    }
})();

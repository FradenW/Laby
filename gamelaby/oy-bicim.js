// oy-bicim.js — Metacritic oy sayısını KISALTARAK biçimlendirir (17 Ekim 2026).
//
// Kullanıcı isteği: "Metacritic puanının hemen yanına '… oy' bilgisi de geçelim
// her film için." Büyük sayılar (Shawshank 2.9 milyon oy) rozeti taşırır ve
// okunmaz olduğu için KISALTMA şart (kullanıcı seçimi: "1,2M / 850B").
//
// KURAL:
//     n < 1.000        -> tam sayı            "850"
//     n < 1.000.000    -> bin, 1 ondalık      "1,3B"   (1250) · "850B" (850000)
//     n >= 1.000.000   -> milyon, 1 ondalık   "2,1M"
//   · Ondalık ayıracı TÜRKÇE virgül; ",0" atılır (2.000.000 -> "2M").
//   · Geçersiz/sıfır değerde `null` döner — çağıran taraf hiç yazmaz
//     (kırık "· oy" görünmesin).
//
// KULLANIM (sayfalar `defer` ile yükler):
//     var s = window.OyBicim.oy(2100000);   // "2,1M"
//     var s = window.OyBicim.etiket(film);  // "Metacritic 9,3 · 2,9M oy" | "Metacritic 9,3"
(function () {
    'use strict';

    function oy(n) {
        n = Number(n);
        if (!isFinite(n) || n <= 0) return null;
        if (n < 1000) return String(Math.round(n));

        var birim, bolen;
        if (n >= 1000000) { birim = 'M'; bolen = 1000000; }
        else { birim = 'B'; bolen = 1000; }

        var v = Math.round((n / bolen) * 10) / 10;       // 1 ondalık
        var s = String(v).replace('.', ',');             // Türkçe ondalık
        s = s.replace(/,0$/, '');                        // "2,0" -> "2"
        return s + birim;
    }

    // Film nesnesinden tam rozet metnini üretir. `imdb` (puan) yoksa boş.
    //   imdb + imdb_oy -> "Metacritic 9,3 · 2,9M oy"
    //   yalnız imdb    -> "Metacritic 9,3"
    function etiket(film) {
        if (!film || !film.imdb) return '';
        var o = oy(film.imdb_oy);
        return 'Metacritic ' + film.imdb + (o ? ' · ' + o + ' oy' : '');
    }

    window.OyBicim = { oy: oy, etiket: etiket };
})();

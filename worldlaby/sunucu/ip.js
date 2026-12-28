// sunucu/ip.js — Istemci IP'sini GUVENLI sekilde cozer.
//
// ══════════════════════════════════════════════════════════════════════════
// NEDEN BU DOSYA VAR (25 Ekim 2026 — GERCEK SALDIRI TESTIYLE BULUNDU)
// ══════════════════════════════════════════════════════════════════════════
//
// Onceden her uc kendi `ipAl()` fonksiyonunu yaziyordu ve hepsi sunu
// yapiyordu:
//
//     xff.split(',')[0]        // <-- ILK eleman
//
// Bu YANLIS. `X-Forwarded-For` bir ZINCIRDIR; her proxy sona kendi
// gordugu adresi EKLER. Yani istemcinin kendisi bu basligi istedigi gibi
// doldurabilir ve yazdigi deger listenin BASINDA kalir:
//
//     X-Forwarded-For: 1.2.3.4        <- istemcinin UYDURDUGU deger
//     (Cloudflare ekler)  , 89.7.6.5  <- gercek IP, SONDA
//
// OLCULEN SONUC (canli site, 24 Ekim 2026):
//   30 giris denemesi, her birinde farkli uydurma XFF -> 401 401 401 ...
//   Hic 429 YOK. Yani hiz siniri tamamen bypass edildi.
//   6 kayit istegi -> 6 hesap acildi (hiz siniri hic devreye girmedi).
//
// Ayni acik `/api/robot` ucunda da vardi; o uc UCRETLI bir yapay zeka
// API'sini cagiriyor. 8 uydurma IP -> 8 basarili istek: kota yakilabilirdi.
//
// ══════════════════════════════════════════════════════════════════════════
// DOGRU ONCELIK SIRASI
// ══════════════════════════════════════════════════════════════════════════
//
//   1) CF-Connecting-IP   <- Cloudflare'in KENDI yazdigi, tek adres.
//                            Istemci bu basligi gonderirse Cloudflare onu
//                            EZER (bu projede site Cloudflare arkasinda:
//                            yanitlarda `Server: cloudflare` + `CF-RAY` var).
//   2) X-Forwarded-For'in SON elemani <- proxy zincirinin en yakin halkasi.
//   3) req.socket.remoteAddress        <- proxy yoksa (yerel gelistirme).
//
// ⚠️ TEK BASINA XFF'E GUVENME. Yerelde (Cloudflare yokken) XFF'i istemci
//    serbestce yazar; son eleman kurali bunu kismen kapatsa da asil guvence
//    CF-Connecting-IP'dir. Proxy yoksa/zincir bozuksa soket adresi kullanilir.
//
// ⚠️ BU DOSYA test-api.js'teki IP IZOLASYONUNU BOZMAZ: testler XFF'e yazar,
//    Cloudflare olmadigi icin son eleman onlarin degeridir — yani testler
//    kendi kimliklerini izole etmeye devam eder (bkz. sunucu/test-api.js).

'use strict';

// Guvenilir proxy sayisi. Bu projede istek Render'a Cloudflare uzerinden
// geliyor. XFF zincirini "sondan N. eleman" diye okumak, sahte basa eklenen
// degerleri dogal olarak yok sayar.
const GUVENILIR_PROXY = 1;

function istemciIp(req) {
  if (!req || !req.headers) return 'bilinmeyen';

  // 1) Cloudflare'in yazdigi tek adres (istemci tarafindan ezilemez).
  const cf = req.headers['cf-connecting-ip'];
  if (typeof cf === 'string' && cf.trim()) return cf.trim();

  // 2) XFF zincirinin SONU (en yakin proxy'nin gordugu adres).
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    const parcalar = xff.split(',').map((s) => s.trim()).filter(Boolean);
    if (parcalar.length) {
      const i = parcalar.length - GUVENILIR_PROXY;
      return parcalar[i >= 0 ? i : 0];
    }
  }

  // 3) Soket (proxy yok — yerel gelistirme).
  return (req.socket && req.socket.remoteAddress) || (req.ip || 'bilinmeyen');
}

module.exports = { istemciIp: istemciIp };

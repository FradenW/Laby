// hesap-filtre-ve-reels.js — Hesap kategori filtreleme, Kaydedilen Reels'ler ve Profil favorileme
(function () {
  'use strict';
  var SITE = "MusicLaby";
  var ANA_ETIKET = "Albümler";
  var KISI1_ETIKET = "Gruplar";
  var KISI2_ETIKET = "Müzisyenler";
  var FAV_KEY = 'laby_favori_kisiler_' + SITE.toLowerCase();
  var REEL_KEY = 'laby_kaydedilen_reels';

  function kacis(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function favOku() { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') || []; } catch (_) { return []; } }
  function favYaz(d) { try { localStorage.setItem(FAV_KEY, JSON.stringify(d)); } catch (_) {} }
  function reelOku() { try { return JSON.parse(localStorage.getItem(REEL_KEY) || '[]') || []; } catch (_) { return []; } }
  function reelYaz(d) { try { localStorage.setItem(REEL_KEY, JSON.stringify(d)); } catch (_) {} }

  var yol = (location.pathname.split('/').pop() || '').toLowerCase();

  // 1) Profil / Sanatci sayfasinda Favorilere Ekle butonu
  if (yol === 'profil.html' || yol === 'sanatci.html') {
    function profilFavKur() {
      var h1 = document.querySelector('h1');
      if (!h1 || document.getElementById('laby-fav-kisi-btn')) return;
      var ad = (h1.textContent || '').trim();
      if (!ad || ad.indexOf('Yükleniyor') >= 0) { setTimeout(profilFavKur, 300); return; }
      var qp = new URLSearchParams(location.search);
      var rol = (qp.get('rol') || '').toLowerCase();
      var tip = 'kisi1';
      if (yol === 'sanatci.html') {
        tip = document.querySelector('.sn-uye-liste') ? 'kisi1' : 'kisi2';
      } else if (rol.indexOf('oyuncu') >= 0) {
        tip = 'kisi2';
      } else {
        tip = 'kisi1';
      }
      var id = (qp.get('id') || qp.get('isim') || ad).toLowerCase();

      var btn = document.createElement('button');
      btn.id = 'laby-fav-kisi-btn';
      btn.type = 'button';
      function guncelle() {
        var varMi = favOku().some(function (x) { return x && x.id === id; });
        btn.textContent = varMi ? '★ Favorilerimde (' + (tip === 'kisi1' ? KISI1_ETIKET : KISI2_ETIKET) + ')' : '☆ Favorilere Ekle';
        btn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:8px 0 14px;padding:8px 14px;border-radius:999px;border:1px solid rgba(var(--aksan-rgb,217,164,65),0.5);background:' + (varMi ? 'rgba(var(--aksan-rgb,217,164,65),0.24)' : 'rgba(255,255,255,0.06)') + ';color:var(--aksan,#d9a441);font-weight:800;font-size:0.82rem;cursor:pointer;font-family:inherit;';
      }
      guncelle();
      btn.addEventListener('click', function () {
        var arr = favOku();
        var i = arr.findIndex(function (x) { return x && x.id === id; });
        if (i >= 0) arr.splice(i, 1);
        else arr.unshift({ id: id, ad: ad, tip: tip, url: location.pathname + location.search, tarih: new Date().toISOString().slice(0, 10) });
        favYaz(arr);
        guncelle();
      });
      h1.insertAdjacentElement('afterend', btn);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', profilFavKur);
    else setTimeout(profilFavKur, 150);
  }

  // 2) Hesap sayfasinda Kaydedilen Reels sekmesi + Kategori filtreleme
  if (yol === 'hesap.html') {
    function hesapKur() {
      var sekmeler = document.getElementById('sekmeler');
      if (!sekmeler || document.getElementById('sekme-reels')) return;

      // Kaydedilen Reels sekmesi
      var rBtn = document.createElement('button');
      rBtn.className = 'sekme';
      rBtn.type = 'button';
      rBtn.id = 'sekme-reels';
      rBtn.setAttribute('data-sekme', 'reels');
      rBtn.textContent = "Kaydedilen Reels'ler";
      sekmeler.appendChild(rBtn);

      var rPanel = document.createElement('div');
      rPanel.id = 'panel-reels';
      rPanel.style.display = 'none';
      var anaKap = sekmeler.parentNode;
      if (anaKap) anaKap.appendChild(rPanel);

      function reelsCiz() {
        var arr = reelOku();
        if (!arr.length) {
          rPanel.innerHTML = '<div style="padding:24px;text-align:center;color:#8b949e;border:1px dashed rgba(255,255,255,0.14);border-radius:12px;">Henüz kaydettiğin bir Reels yok. Ana sayfadaki Günün Kesidi / Reels oynatıcısından <strong>☆ Kaydet</strong> butonuna basarak ekleyebilirsin.</div>';
          return;
        }
        rPanel.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">' +
          arr.map(function (r, idx) {
            return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;">' +
              '<img src="https://i.ytimg.com/vi/' + kacis(r.yt) + '/hqdefault.jpg" alt="" style="width:100%;height:135px;object-fit:cover;background:#0d1117;">' +
              '<div style="padding:10px 12px;flex:1;display:flex;flex-direction:column;gap:4px;">' +
                '<span style="font-size:0.7rem;color:var(--aksan,#d9a441);font-weight:800;">' + kacis(r.site || SITE) + ' · ' + kacis(r.tarih || '') + '</span>' +
                '<strong style="font-size:0.88rem;color:#fff;">' + kacis(r.ad || r.id) + '</strong>' +
                '<span style="font-size:0.78rem;color:#9ca3af;">' + kacis(r.sahne || '') + '</span>' +
                '<div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">' +
                  '<a href="' + kacis(r.url || '#') + '" style="flex:1;text-align:center;padding:6px 10px;border-radius:8px;background:var(--aksan,#d9a441);color:#091016;text-decoration:none;font-weight:800;font-size:0.76rem;">İçeriğe Git</a>' +
                  '<button type="button" data-reel-sil="' + idx + '" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:none;color:#f87171;cursor:pointer;font-size:0.76rem;font-weight:700;">Kaldır</button>' +
                '</div>' +
              '</div></div>';
          }).join('') + '</div>';
      }

      sekmeler.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest && ev.target.closest('.sekme');
        if (!b) return;
        if (b.id === 'sekme-reels') {
          document.querySelectorAll('#sekmeler .sekme').forEach(function (x) { x.classList.remove('aktif'); });
          b.classList.add('aktif');
          document.querySelectorAll('[id^="panel-"]').forEach(function (p) { p.style.display = 'none'; });
          rPanel.style.display = 'block';
          reelsCiz();
        } else {
          rPanel.style.display = 'none';
        }
      });

      rPanel.addEventListener('click', function (ev) {
        var sil = ev.target && ev.target.closest && ev.target.closest('[data-reel-sil]');
        if (!sil) return;
        var arr = reelOku();
        arr.splice(parseInt(sil.getAttribute('data-reel-sil'), 10), 1);
        reelYaz(arr);
        reelsCiz();
      });

      // Listelerim / Puanladiklarim / Izlediklerim kategori filtre cubugu
      ['listelerim', 'izlediklerim', 'puanladiklarim'].forEach(function (ad) {
        var panel = document.getElementById('panel-' + ad);
        if (!panel || panel.querySelector('.laby-kat-filtre')) return;
        var bar = document.createElement('div');
        bar.className = 'laby-kat-filtre';
        bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;';
        var favKutu = document.createElement('div');
        favKutu.className = 'laby-fav-kisi-kutu';
        favKutu.style.cssText = 'display:none;margin-bottom:14px;';

        var secenekler = (ad === 'izlediklerim' || ad === 'puanladiklarim')
          ? [
              { k: 'tumu', t: 'Tümü' },
              { k: 'album', t: ANA_ETIKET },
              { k: 'sarki', t: 'Şarkılar' },
              { k: 'grup', t: KISI1_ETIKET },
              { k: 'sarkici', t: KISI2_ETIKET },
            ]
          : [
              { k: 'tumu', t: 'Tümü' },
              { k: 'ana', t: ANA_ETIKET },
              { k: 'kisi1', t: KISI1_ETIKET },
              { k: 'kisi2', t: KISI2_ETIKET },
            ];

        secenekler.forEach(function (sec, idx) {
          var pb = document.createElement('button');
          pb.type = 'button';
          pb.textContent = sec.t;
          pb.setAttribute('data-kf', sec.k);
          pb.style.cssText = 'padding:6px 13px;border-radius:999px;border:1px solid rgba(var(--aksan-rgb,217,164,65),0.38);background:' + (idx === 0 ? 'var(--aksan,#d9a441)' : 'rgba(255,255,255,0.05)') + ';color:' + (idx === 0 ? '#091016' : '#e6edf3') + ';font-weight:800;font-size:0.78rem;cursor:pointer;font-family:inherit;';
          pb.addEventListener('click', function () {
            bar.querySelectorAll('button').forEach(function (x) {
              var akt = x === pb;
              x.style.background = akt ? 'var(--aksan,#d9a441)' : 'rgba(255,255,255,0.05)';
              x.style.color = akt ? '#091016' : '#e6edf3';
            });
            var f = sec.k;
            var mevcutIcerik = Array.prototype.filter.call(panel.children, function (el) {
              return !el.classList.contains('laby-kat-filtre') && !el.classList.contains('laby-fav-kisi-kutu');
            });
            if (ad === 'izlediklerim' || ad === 'puanladiklarim') {
              favKutu.style.display = 'none';
              mevcutIcerik.forEach(function (el) { el.style.display = ''; });
              var satirlar = panel.querySelectorAll('.film-satir[data-tip]');
              var gorunen = 0;
              satirlar.forEach(function (sr) {
                var uy = f === 'tumu' || sr.getAttribute('data-tip') === f;
                sr.style.display = uy ? '' : 'none';
                if (uy) gorunen++;
              });
              if (satirlar.length > 0 && gorunen === 0) {
                favKutu.style.display = 'block';
                favKutu.innerHTML = '<div style="padding:18px;text-align:center;color:#8b949e;border:1px dashed rgba(255,255,255,0.14);border-radius:10px;font-size:0.84rem;">Bu kategoride henüz kayıt yok.</div>';
              }
            } else if (f === 'kisi1' || f === 'kisi2') {
              mevcutIcerik.forEach(function (el) { el.style.display = 'none'; });
              var favlar = favOku().filter(function (x) { return x && x.tip === f; });
              favKutu.style.display = 'block';
              favKutu.innerHTML = favlar.length
                ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">' +
                    favlar.map(function (fv) {
                      return '<a href="' + kacis(fv.url) + '" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(var(--aksan-rgb,217,164,65),0.28);color:#fff;text-decoration:none;font-weight:700;font-size:0.84rem;"><span>★ ' + kacis(fv.ad) + '</span><span style="color:var(--aksan,#d9a441);font-size:0.75rem;">Aç →</span></a>';
                    }).join('') + '</div>'
                : '<div style="padding:18px;text-align:center;color:#8b949e;border:1px dashed rgba(255,255,255,0.14);border-radius:10px;font-size:0.84rem;">Henüz favori ' + kacis(sec.t) + ' eklemedin. Profil sayfalarındaki <strong>☆ Favorilere Ekle</strong> butonunu kullanabilirsin.</div>';
            } else {
              favKutu.style.display = 'none';
              mevcutIcerik.forEach(function (el) { el.style.display = ''; });
            }
          });
          bar.appendChild(pb);
        });
        panel.prepend(favKutu);
        panel.prepend(bar);
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hesapKur);
    else hesapKur();
  }
})();

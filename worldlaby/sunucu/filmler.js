'use strict';
// worldlaby/sunucu/filmler.js
// Ortak LABY uclari (listeler, puanlar, izlenenler, robot) icin dunya.js adaptoru.
const dunya = require('./dunya');

function hepsi() {
  return dunya.hepsi();
}

function bul(id) {
  return dunya.bul(id);
}

function varMi(id) {
  return !!dunya.bul(id);
}

function sade(s) {
  return dunya.sade(s);
}

function ara(q, limit) {
  return dunya.ara(q, limit).map((o) => ({ film: o, puan: 50 }));
}

module.exports = { hepsi, bul, varMi, sade, ara };

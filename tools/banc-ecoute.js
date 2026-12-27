#!/usr/bin/env node
/* Banc de transcription simulée du relais, sur toute la liste locale.
   Lecture seule de data/celebrites.json. Aucun réseau.
   Usage : node tools/banc-ecoute.js
   N'écrit rien dans le dépôt. */
"use strict";

var path = require("path");
var Noms = require("../js/noms.js");
var Voix = require("../js/voix.js");
var Sons = require("../js/sons.js");
var Ecoute = require("../js/ecoute.js");
var Enregistre = require("../js/enregistre.js");
var liste = require("../data/celebrites.json");

var i, r;
for (i = 0; i < liste.length; i++) {
  r = liste[i];
  if (!r || !r.nom) continue;
  Noms.rememberName(r.nom);
  if (Array.isArray(r.alias)) {
    for (var a = 0; a < r.alias.length; a++) Noms.rememberName(r.alias[a]);
  }
}

var index = Sons.preparer(liste, { Noms: Noms, Voix: Voix });
var given = {};
var prenoms = Ecoute.givenNames();
for (i = 0; i < prenoms.length; i++) given[String(prenoms[i]).toLowerCase()] = 1;

function lettreDe(nom) {
  return Noms.firstNameLetter(nom) || "";
}

function accepte(phrase, lettre, counts) {
  var trouve = Sons.chercher(index, phrase, { lettre: lettre, counts: counts || {}, Noms: Noms, Voix: Voix, limite: 5 });
  var juge = Sons.jugerSouple(trouve);
  return juge.action === "accepter" ? juge.nom : "";
}

function tenuAvant(mot) {
  if (!mot || Noms.knownLabel(mot) || Noms.commandOf(mot)) return false;
  return !!given[String(mot).toLowerCase()];
}

function tenuApres(mot) {
  if (!mot || (Noms.mononymeConnu && Noms.mononymeConnu(mot)) || Noms.commandOf(mot)) return false;
  return !!(Noms.debutDeNomConnu && Noms.debutDeNomConnu(mot));
}

var stats = {
  noms: 0,
  multi: 0,
  entierOk: 0,
  coupeAvant: 0,
  coupeApres: 0,
  familleOk: 0,
  familleLettreAvant: 0,
  familleLettreApres: 0
};

for (i = 0; i < liste.length; i++) {
  r = liste[i];
  if (!r || !r.nom) continue;
  stats.noms++;
  var lettre = lettreDe(r.nom);
  if (accepte(r.nom, lettre) === r.nom) stats.entierOk++;
  var parts = String(r.nom).replace(/\s+/g, " ").trim().split(" ");
  if (parts.length < 2) continue;
  stats.multi++;
  var premier = parts[0];
  var reste = parts.slice(1).join(" ");
  if (tenuAvant(premier)) {
    var recolleAvant = Enregistre.planTourEcoute({ pending: premier, essais: 0, evenement: "texte", texte: reste });
    if (accepte(recolleAvant.texte, lettre) === r.nom) stats.coupeAvant++;
  }
  if (tenuApres(premier)) {
    var tenu = Enregistre.planTourEcoute({ pending: "", essais: 0, evenement: "partiel", texte: premier, dejaTenu: false });
    var recolle = Enregistre.planTourEcoute({ pending: tenu.pending, essais: 0, evenement: "texte", texte: reste });
    if (accepte(recolle.texte, lettre) === r.nom) stats.coupeApres++;
  }
  var famille = parts[parts.length - 1];
  if (!Noms.firstNameMatches(famille, lettre)) stats.familleLettreAvant++;
  var lettreOk = true;
  if (lettre && !Noms.firstNameMatches(famille, lettre) && famille.indexOf(" ") === -1) lettreOk = true;
  if (lettreOk && accepte(famille, lettre) ) stats.familleOk++;
  if (accepte(famille, lettre)) stats.familleLettreApres++;
}

function taux(n, d) {
  if (!d) return 0;
  return Math.round((n / d) * 1000) / 10;
}

var rapport = {
  noms: stats.noms,
  nomsMulti: stats.multi,
  entier: { ok: stats.entierOk, taux: taux(stats.entierOk, stats.noms) },
  coupe: {
    avant: { ok: stats.coupeAvant, taux: taux(stats.coupeAvant, stats.multi) },
    apres: { ok: stats.coupeApres, taux: taux(stats.coupeApres, stats.multi) }
  },
  famille: {
    ok: stats.familleOk,
    taux: taux(stats.familleOk, stats.multi),
    refusesLettreSiControleSurLeMotDit: stats.familleLettreAvant
  }
};

console.log(JSON.stringify(rapport, null, 2));

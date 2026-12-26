#!/usr/bin/env node
/* Construit data/categories.json à partir du champ desc de data/celebrites.json.
   Aucun réseau. Usage : node tools/generer-categories.js
*/
var fs = require("fs");
var path = require("path");
var Categorie = require("../js/categorie.js");

var ROOT = path.join(__dirname, "..");
var SOURCE = path.join(ROOT, "data", "celebrites.json");
var SORTIE = path.join(ROOT, "data", "categories.json");
var SEUIL_QUEBEC = 100;

function fold(value) {
  return Categorie.fold(value);
}

function lettre(ids) {
  var out = "";
  if (ids.indexOf("acteurs") !== -1) out += "a";
  if (ids.indexOf("musique") !== -1) out += "m";
  if (ids.indexOf("sportifs") !== -1) out += "s";
  return out;
}

function douteux(nom, desc, ids) {
  var folded = fold(desc);
  var raisons = [];
  var interprete = folded.indexOf("interprete") !== -1 || folded.indexOf("chanteur") !== -1 ||
    folded.indexOf("chanteuse") !== -1 || folded.indexOf("rappeur") !== -1 || folded.indexOf("rappeuse") !== -1;
  if (ids.indexOf("musique") !== -1 && !interprete &&
      (folded.indexOf("compositeur") !== -1 || folded.indexOf("compositrice") !== -1)) {
    raisons.push("compositeur sans rôle de chanteur");
  }
  if ((folded.indexOf("humoriste") !== -1) && ids.indexOf("acteurs") === -1) {
    raisons.push("humoriste hors acteurs");
  }
  var joueur = folded.indexOf("joueur") !== -1 || folded.indexOf("joueuse") !== -1 ||
    folded.indexOf("footballeur") !== -1 || folded.indexOf("footballeuse") !== -1;
  if (folded.indexOf("entraineur") !== -1 && !joueur) {
    raisons.push("entraîneur sans rôle de joueur");
  }
  if ((" " + folded + " ").indexOf(" echecs ") !== -1 || (" " + folded + " ").indexOf(" chess ") !== -1) {
    raisons.push("échecs, hors sportifs");
  }
  if (nom === "Lewis Hamilton") raisons.push("description locale : joueur de football, donnée douteuse");
  if (nom === "David Lynch" && ids.indexOf("musique") !== -1) raisons.push("cinéaste aussi décrit comme musicien");
  if ((nom === "Idris Elba" || nom === "Johnny Depp" || nom === "Jack Black") && ids.indexOf("musique") !== -1) {
    raisons.push("surtout connu comme acteur, aussi musicien");
  }
  if (folded.indexOf("mannequin") !== -1 && ids.indexOf("acteurs") !== -1) {
    raisons.push("mannequin aussi acteur");
  }
  return raisons;
}

function main() {
  var liste = JSON.parse(fs.readFileSync(SOURCE, "utf8"));
  var noms = {};
  var comptes = { acteurs: 0, musique: 0, sportifs: 0, quebecois: 0, multi: 0, classes: 0 };
  var douteuxListe = [];
  var i, entree, nom, desc, ids, raisons, folded;
  if (!Array.isArray(liste)) {
    console.error("celebrites.json n'est pas une liste");
    process.exit(1);
  }
  for (i = 0; i < liste.length; i++) {
    entree = liste[i] || {};
    nom = String(entree.nom || "").replace(/\s+/g, " ").trim();
    desc = String(entree.desc || "");
    if (!nom) continue;
    folded = fold(desc);
    if (folded.indexOf("quebecois") !== -1 || folded.indexOf("quebecoise") !== -1 ||
        folded.indexOf(" du quebec") !== -1 || folded.indexOf("quebec") !== -1) {
      comptes.quebecois += 1;
    }
    ids = Categorie.classerDescription(desc);
    raisons = douteux(nom, desc, ids);
    if (raisons.length) douteuxListe.push({ nom: nom, desc: desc, categories: ids, raisons: raisons });
    if (!ids.length) continue;
    noms[nom] = lettre(ids);
    comptes.classes += 1;
    if (ids.indexOf("acteurs") !== -1) comptes.acteurs += 1;
    if (ids.indexOf("musique") !== -1) comptes.musique += 1;
    if (ids.indexOf("sportifs") !== -1) comptes.sportifs += 1;
    if (ids.length > 1) comptes.multi += 1;
  }
  var table = {
    format: 1,
    source: "data/celebrites.json",
    champ: "desc",
    codes: { a: "acteurs", m: "musique", s: "sportifs" },
    noms: noms
  };
  fs.writeFileSync(SORTIE, JSON.stringify(table) + "\n");
  var quebecInclus = comptes.quebecois >= SEUIL_QUEBEC;
  console.log("noms classés · " + comptes.classes);
  console.log("acteurs · " + comptes.acteurs);
  console.log("musique · " + comptes.musique);
  console.log("sportifs · " + comptes.sportifs);
  console.log("multi · " + comptes.multi);
  console.log("québécois (desc) · " + comptes.quebecois + (quebecInclus ? " · inclus" : " · laissé de côté"));
  console.log("douteux · " + douteuxListe.length);
  for (i = 0; i < douteuxListe.length; i++) {
    console.log("  · " + douteuxListe[i].nom + " · " + douteuxListe[i].desc + " · " + douteuxListe[i].raisons.join(", "));
  }
  console.log("fichier · " + fs.statSync(SORTIE).size + " octets");
}

main();

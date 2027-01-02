#!/usr/bin/env node
/* Extrait des personnes depuis Wikidata (SPARQL) vers un fichier NDJSON,
   et génère en option le SQL d'insertion D1 et la liste locale « top ».
   Node seul, aucune dépendance externe (fetch intégré).

   Usage :
     node tools/importer-wikidata.js --sortie /workspace/donnees-noms/hockey.ndjson \
       --sql /workspace/donnees-noms/hockey.sql \
       --top data/hockey-top.json --top-limite 800
     node tools/importer-wikidata.js --sortie /tmp/test.ndjson --limite 25
*/
"use strict";

var fs = require("fs");
var path = require("path");

var WDQS_URL = "https://query.wikidata.org/sparql";
var USER_AGENT = "KeKun-importer/1.0 (https://kekun.ca)";
var AGE_MIN = 14;
/* Liste « top » (proposée par Claudia) : seulement des adultes confirmés (18 ans ou plus),
   avec une année de naissance connue et plausible. Les autres restent dans la base D1,
   seulement pour valider un nom que le joueur dit lui-même. */
var AGE_MIN_TOP = 18;
var ANNEE_NAISSANCE_MIN = 1800;
/* Personnes surtout connues pour autre chose que le hockey : retirées de la liste top. */
var EXCLUSIONS_TOP = {
  Q167828: "Lev Yachine (Lev Yashin), gardien de football",
  Q128604: "Lester B. Pearson, premier ministre du Canada",
  Q298920: "Charles M. Schulz, auteur de bandes dessinées"
};
var LOT_SQL_NOMS = 100;
var LOT_SQL_ALIAS = 200;

function normaliserNom(value) {
  var text = String(value == null ? "" : value)
    .replace(/\u0153/g, "oe").replace(/\u0152/g, "OE")
    .replace(/\u00e6/g, "ae").replace(/\u00c6/g, "AE")
    .replace(/\u00df/g, "ss")
    .replace(/\u0142/g, "l").replace(/\u0141/g, "L")
    .replace(/\u00f8/g, "o").replace(/\u00d8/g, "O")
    .replace(/\u0111/g, "d").replace(/\u0110/g, "D");
  if (typeof text.normalize === "function") {
    text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function nettoyerTexte(value) {
  return String(value == null ? "" : value)
    .replace(/\u0000/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extraireQid(uri) {
  var match = /Q\d+$/.exec(String(uri || ""));
  return match ? match[0] : "";
}

function analyserDateNaissance(brute) {
  var s = String(brute || "").trim();
  var m = /^([+-]?\d{4,})-(\d{2})-(\d{2})/.exec(s);
  if (!m) {
    var y = /^([+-]?\d{4,})/.exec(s);
    if (!y) return null;
    var an = parseInt(y[1], 10);
    return isFinite(an) ? { annee: an, mois: 12, jour: 31 } : null;
  }
  var annee = parseInt(m[1], 10);
  var mois = parseInt(m[2], 10) || 12;
  var jour = parseInt(m[3], 10) || 31;
  if (!isFinite(annee)) return null;
  return { annee: annee, mois: mois, jour: jour };
}

function estTropJeune(dateObj, aujourdhui) {
  if (!dateObj || typeof dateObj.annee !== "number") return false;
  var ref = aujourdhui instanceof Date ? aujourdhui : new Date();
  var anneeLimite = ref.getUTCFullYear() - AGE_MIN;
  var moisLimite = ref.getUTCMonth() + 1;
  var jourLimite = ref.getUTCDate();
  if (dateObj.annee > anneeLimite) return true;
  if (dateObj.annee < anneeLimite) return false;
  if (dateObj.mois > moisLimite) return true;
  if (dateObj.mois < moisLimite) return false;
  return dateObj.jour > jourLimite;
}

function pause(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function sqlTexte(value) {
  return "'" + String(value == null ? "" : value).replace(/\u0000/g, "").replace(/'/g, "''") + "'";
}

function construireRequete(occupation, dernierUri, taillePage) {
  var filtreCurseur = dernierUri
    ? '        FILTER(STR(?item) > "' + dernierUri.replace(/"/g, "") + '")\n'
    : "";
  return [
    "SELECT ?item ?sitelinks ?birth ?labelFr ?labelEn ?country ?countryFr ?countryEn ?altFr ?altEn WHERE {",
    "  {",
    "    SELECT DISTINCT ?item WHERE {",
    "      ?item wdt:P31 wd:Q5 .",
    "      ?item wdt:P106 wd:" + occupation + " .",
    filtreCurseur + "    }",
    "    ORDER BY ?item",
    "    LIMIT " + taillePage,
    "  }",
    "  OPTIONAL { ?item wikibase:sitelinks ?sitelinks . }",
    "  OPTIONAL { ?item wdt:P569 ?birth . }",
    '  OPTIONAL { ?item rdfs:label ?labelFr . FILTER(LANG(?labelFr) = "fr") }',
    '  OPTIONAL { ?item rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }',
    "  OPTIONAL {",
    "    ?item wdt:P27 ?country .",
    '    OPTIONAL { ?country rdfs:label ?countryFr . FILTER(LANG(?countryFr) = "fr") }',
    '    OPTIONAL { ?country rdfs:label ?countryEn . FILTER(LANG(?countryEn) = "en") }',
    "  }",
    '  OPTIONAL { ?item skos:altLabel ?altFr . FILTER(LANG(?altFr) = "fr") }',
    '  OPTIONAL { ?item skos:altLabel ?altEn . FILTER(LANG(?altEn) = "en") }',
    "}"
  ].join("\n");
}

async function executerSparql(query, tentativesMax) {
  var max = tentativesMax || 5;
  var essai;
  for (essai = 1; essai <= max; essai++) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 75000);
    try {
      var res = await fetch(WDQS_URL + "?format=json", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/sparql-results+json",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
        },
        body: "query=" + encodeURIComponent(query),
        signal: ctrl ? ctrl.signal : undefined
      });
      clearTimeout(timer);
      if (res.status === 429 || (res.status >= 500 && res.status <= 599)) {
        var retryAfter = parseInt(res.headers.get("retry-after") || "", 10);
        var attente = isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.min(60000, 5000 * Math.pow(2, essai - 1));
        console.error("[wikidata] HTTP " + res.status + " (essai " + essai + "/" + max + "), reprise dans " + Math.round(attente / 1000) + " s...");
        if (essai === max) {
          var extrait = await res.text().catch(function () { return ""; });
          throw new Error("HTTP " + res.status + " " + extrait.slice(0, 180));
        }
        await pause(attente);
        continue;
      }
      if (!res.ok) {
        var corps = await res.text().catch(function () { return ""; });
        throw new Error("HTTP " + res.status + " " + corps.slice(0, 200));
      }
      var data = await res.json();
      return (data && data.results && data.results.bindings) || [];
    } catch (err) {
      clearTimeout(timer);
      if (essai === max) throw err;
      var delai = Math.min(60000, 4000 * Math.pow(2, essai - 1));
      console.error("[wikidata] Erreur (" + (err && err.message ? err.message : err) + "), essai " + essai + "/" + max + ", reprise dans " + Math.round(delai / 1000) + " s...");
      await pause(delai);
    }
  }
  return [];
}

function regrouperLignes(bindings) {
  var parUri = new Map();
  var i, row, uri, qid, rec, sl, birth, cUri, cQid, cNom, alt;
  for (i = 0; i < bindings.length; i++) {
    row = bindings[i];
    uri = row.item && row.item.value ? row.item.value : "";
    qid = extraireQid(uri);
    if (!qid) continue;
    rec = parUri.get(uri);
    if (!rec) {
      rec = {
        uri: uri,
        qid: qid,
        fr: "",
        en: "",
        aliasSet: new Set(),
        dates: [],
        sitelinks: 0,
        paysMap: new Map()
      };
      parUri.set(uri, rec);
    }
    if (row.labelFr && row.labelFr.value && !rec.fr) rec.fr = nettoyerTexte(row.labelFr.value);
    if (row.labelEn && row.labelEn.value && !rec.en) rec.en = nettoyerTexte(row.labelEn.value);
    if (row.sitelinks && row.sitelinks.value) {
      sl = parseInt(row.sitelinks.value, 10);
      if (isFinite(sl) && sl > rec.sitelinks) rec.sitelinks = sl;
    }
    if (row.birth && row.birth.value) {
      birth = analyserDateNaissance(row.birth.value);
      if (birth) rec.dates.push(birth);
    }
    if (row.country && row.country.value) {
      cUri = row.country.value;
      cQid = extraireQid(cUri);
      cNom = nettoyerTexte((row.countryFr && row.countryFr.value) || (row.countryEn && row.countryEn.value) || "");
      if (cQid) {
        if (!rec.paysMap.has(cQid) || (cNom && !rec.paysMap.get(cQid))) {
          rec.paysMap.set(cQid, cNom);
        }
      }
    }
    if (row.altFr && row.altFr.value) {
      alt = nettoyerTexte(row.altFr.value);
      if (alt) rec.aliasSet.add(alt);
    }
    if (row.altEn && row.altEn.value) {
      alt = nettoyerTexte(row.altEn.value);
      if (alt) rec.aliasSet.add(alt);
    }
  }
  return Array.from(parUri.values()).sort(function (a, b) {
    return a.uri < b.uri ? -1 : (a.uri > b.uri ? 1 : 0);
  });
}

function finaliserEnregistrement(rec, aujourdhui) {
  var i, tropJeune = false, annee = null;
  for (i = 0; i < rec.dates.length; i++) {
    if (estTropJeune(rec.dates[i], aujourdhui)) tropJeune = true;
    if (annee === null || rec.dates[i].annee > annee) annee = rec.dates[i].annee;
  }
  if (tropJeune) return { excluAge: true, entree: null };
  var alias = Array.from(rec.aliasSet).filter(function (a) {
    return a && a !== rec.fr && a !== rec.en;
  }).sort();
  var pays = [];
  rec.paysMap.forEach(function (nom, qid) {
    pays.push(nom ? { qid: qid, nom: nom } : { qid: qid });
  });
  return {
    excluAge: false,
    entree: {
      qid: rec.qid,
      fr: rec.fr,
      en: rec.en,
      alias: alias,
      naissance: annee,
      sitelinks: rec.sitelinks,
      pays: pays
    }
  };
}

function genererSql(entrees, theme, cheminSql) {
  fs.mkdirSync(path.dirname(cheminSql), { recursive: true });
  var out = fs.createWriteStream(cheminSql, { encoding: "utf8" });
  out.write("-- Import D1 généré par tools/importer-wikidata.js (thème : " + theme + ")\n");
  out.write("-- Appliquer amis-worker/migration-noms.sql avant ce fichier.\n\n");

  var lotNoms = [];
  var lotAlias = [];
  var nbNoms = 0;
  var nbAlias = 0;

  function viderNoms() {
    if (!lotNoms.length) return;
    out.write(
      "INSERT OR REPLACE INTO noms (qid, nom, nom_norm, theme, popularite, pays, alias) VALUES\n" +
      lotNoms.join(",\n") + ";\n"
    );
    lotNoms = [];
  }

  function viderAlias() {
    if (!lotAlias.length) return;
    out.write(
      "INSERT OR IGNORE INTO noms_alias (nom_norm, qid) VALUES\n" +
      lotAlias.join(",\n") + ";\n"
    );
    lotAlias = [];
  }

  var i, e, nom, norm, paysStr, aliasJson, formes, j, fn;
  for (i = 0; i < entrees.length; i++) {
    e = entrees[i];
    nom = e.fr || e.en || "";
    norm = normaliserNom(nom);
    if (!nom || !norm) continue;
    paysStr = (e.pays || []).map(function (p) { return p.nom || p.qid || ""; }).filter(Boolean).join(", ");
    aliasJson = JSON.stringify(e.alias || []);
    lotNoms.push(
      "(" +
      sqlTexte(e.qid) + ", " +
      sqlTexte(nom) + ", " +
      sqlTexte(norm) + ", " +
      sqlTexte(theme) + ", " +
      (Number.isFinite(e.sitelinks) ? Math.floor(e.sitelinks) : 0) + ", " +
      sqlTexte(paysStr) + ", " +
      sqlTexte(aliasJson) +
      ")"
    );
    nbNoms++;
    if (lotNoms.length >= LOT_SQL_NOMS) viderNoms();

    formes = new Set();
    if (e.en && normaliserNom(e.en) && normaliserNom(e.en) !== norm) formes.add(normaliserNom(e.en));
    if (e.fr && normaliserNom(e.fr) && normaliserNom(e.fr) !== norm) formes.add(normaliserNom(e.fr));
    for (j = 0; j < (e.alias || []).length; j++) {
      fn = normaliserNom(e.alias[j]);
      if (fn && fn !== norm) formes.add(fn);
    }
    formes.forEach(function (f) {
      lotAlias.push("(" + sqlTexte(f) + ", " + sqlTexte(e.qid) + ")");
      nbAlias++;
      if (lotAlias.length >= LOT_SQL_ALIAS) viderAlias();
    });
  }
  viderNoms();
  viderAlias();
  out.end();
  return new Promise(function (resolve, reject) {
    out.on("finish", function () { resolve({ nbNoms: nbNoms, nbAlias: nbAlias }); });
    out.on("error", reject);
  });
}

/* Adulte confirmé : année de naissance connue, plausible, et au moins 18 ans même si
   l'anniversaire n'est pas encore passé cette année (année en cours - année <= 18 exclu). */
function estAdulteConfirme(e, aujourdhui) {
  var ref = aujourdhui instanceof Date ? aujourdhui : new Date();
  var n = e ? e.naissance : null;
  if (typeof n !== "number" || !isFinite(n) || Math.floor(n) !== n) return false;
  if (n < ANNEE_NAISSANCE_MIN || n > ref.getUTCFullYear()) return false;
  return ref.getUTCFullYear() - n > AGE_MIN_TOP;
}

function excluDuTop(e) {
  return !!(e && e.qid && Object.prototype.hasOwnProperty.call(EXCLUSIONS_TOP, e.qid));
}

function genererTop(entrees, cheminTop, limiteTop, aujourdhui) {
  var max = limiteTop || 800;
  var candidats = [];
  var vus = new Set();
  var i, e, nom, norm;
  for (i = 0; i < entrees.length; i++) {
    e = entrees[i];
    nom = e.fr || e.en || "";
    norm = normaliserNom(nom);
    if (!nom || !norm || vus.has(norm)) continue;
    if (!estAdulteConfirme(e, aujourdhui) || excluDuTop(e)) continue;
    /* Garder des noms complets (au moins 2 mots) et sans chiffres */
    if (norm.indexOf(" ") === -1 || /\d/.test(nom)) continue;
    vus.add(norm);
    candidats.push(e);
  }
  candidats.sort(function (a, b) {
    if (b.sitelinks !== a.sitelinks) return b.sitelinks - a.sitelinks;
    var na = a.fr || a.en || "";
    var nb = b.fr || b.en || "";
    return na < nb ? -1 : (na > nb ? 1 : 0);
  });
  var selection = candidats.slice(0, max).map(function (e) {
    var nom = e.fr || e.en || "";
    var pays = (e.pays && e.pays[0] && e.pays[0].nom) ? e.pays[0].nom : "";
    var desc = pays ? "joueur de hockey sur glace · " + pays : "joueur de hockey sur glace";
    var obj = { nom: nom, desc: desc };
    var alias = [];
    if (e.en && e.en !== nom) alias.push(e.en);
    var j;
    for (j = 0; j < (e.alias || []).length && alias.length < 4; j++) {
      if (e.alias[j] !== nom && alias.indexOf(e.alias[j]) === -1) alias.push(e.alias[j]);
    }
    if (alias.length) obj.alias = alias;
    obj.p = e.sitelinks || 0;
    return obj;
  });
  fs.mkdirSync(path.dirname(cheminTop), { recursive: true });
  var lignes = ["["].concat(selection.map(function (obj, idx) {
    return JSON.stringify(obj) + (idx < selection.length - 1 ? "," : "");
  })).concat(["]", ""]);
  fs.writeFileSync(cheminTop, lignes.join("\n"), "utf8");
  return { count: selection.length, bytes: fs.statSync(cheminTop).size };
}

function parseArgs(argv) {
  var opts = {
    sortie: "/workspace/donnees-noms/hockey.ndjson",
    limite: 0,
    sql: "",
    top: "",
    topLimite: 800,
    theme: "hockey",
    occupation: "Q11774891",
    taillePage: 1000,
    pauseMs: 1200,
    depuisNdjson: "",
    filtreHockey: false
  };
  var i;
  for (i = 2; i < argv.length; i++) {
    var a = argv[i];
    var v = argv[i + 1];
    if (a === "--sortie" && v) { opts.sortie = v; i++; }
    else if (a === "--limite" && v) { opts.limite = Math.max(0, parseInt(v, 10) || 0); i++; }
    else if (a === "--sql" && v) { opts.sql = v; i++; }
    else if (a === "--top" && v) { opts.top = v; i++; }
    else if (a === "--top-limite" && v) { opts.topLimite = Math.max(1, parseInt(v, 10) || 800); i++; }
    else if (a === "--theme" && v) { opts.theme = v; i++; }
    else if (a === "--occupation" && v) { opts.occupation = v; i++; }
    else if (a === "--taille-page" && v) { opts.taillePage = Math.max(50, parseInt(v, 10) || 1000); i++; }
    else if (a === "--pause" && v) { opts.pauseMs = Math.max(0, parseInt(v, 10) || 1200); i++; }
    else if (a === "--depuis-ndjson" && v) { opts.depuisNdjson = v; i++; }
    else if (a === "--filtre-hockey") { opts.filtreHockey = true; }
  }
  return opts;
}


/* Filtre hockey : garder seulement les personnes dont le sport (P641) est le
   hockey sur glace (Q41466), ou qui ont une équipe (P54) de hockey sur glace,
   ou une équipe qui joue dans une ligue de hockey sur glace (P118).
   Wikidata donne aussi P641 = hockey sur glace à des gens connus pour un autre
   sport (Sepp Blatter, Petr Čech : hockey ET football, aucune équipe de hockey).
   Donc, si la personne a un autre sport que le hockey, il faut en plus une
   équipe (ou une ligue) de hockey sur glace.
   Interrogé par lots de qid, avec pause entre les lots. */
var SPORT_HOCKEY = "Q41466";

function construireRequeteHockey(qids, sport) {
  return [
    "SELECT ?item ?sport ?sportEquipe ?sportLigue WHERE {",
    "  VALUES ?item { " + qids.map(function (q) { return "wd:" + q; }).join(" ") + " }",
    "  OPTIONAL { ?item wdt:P641 ?sport . }",
    "  OPTIONAL {",
    "    ?item wdt:P54 ?equipe .",
    "    OPTIONAL { ?equipe wdt:P641 ?sportEquipe . }",
    "    OPTIONAL { ?equipe wdt:P118 ?ligue . ?ligue wdt:P641 ?sportLigue . }",
    "  }",
    "}"
  ].join("\n");
}

/* Regroupe les lignes d'une personne : sports (P641), sports de ses équipes
   et de leurs ligues. */
function regrouperSports(bindings, parQid) {
  parQid = parQid || {};
  for (var i = 0; i < bindings.length; i++) {
    var b = bindings[i];
    if (!b.item) continue;
    var qid = extraireQid(b.item.value);
    var info = parQid[qid] || (parQid[qid] = { sports: {}, equipes: {} });
    if (b.sport) info.sports[extraireQid(b.sport.value)] = 1;
    if (b.sportEquipe) info.equipes[extraireQid(b.sportEquipe.value)] = 1;
    if (b.sportLigue) info.equipes[extraireQid(b.sportLigue.value)] = 1;
  }
  return parQid;
}

function garderHockey(info, sport) {
  if (!info) return false;
  sport = sport || SPORT_HOCKEY;
  if (info.equipes[sport]) return true;
  if (!info.sports[sport]) return false;
  var autres = Object.keys(info.sports).filter(function (s) { return s !== sport; });
  return autres.length === 0;
}

async function filtrerHockey(entrees, options) {
  options = options || {};
  var tailleLot = options.tailleLot || 400;
  var pauseMs = typeof options.pauseMs === "number" ? options.pauseMs : 1200;
  var sport = options.sport || SPORT_HOCKEY;
  var gardes = {};
  var debut = Date.now();
  var lot = 0;
  for (var i = 0; i < entrees.length; i += tailleLot) {
    var qids = entrees.slice(i, i + tailleLot).map(function (e) { return e.qid; }).filter(function (q) { return /^Q\d+$/.test(q || ""); });
    if (!qids.length) continue;
    lot++;
    var bindings = await executerSparql(construireRequeteHockey(qids, sport), 5);
    var parQid = regrouperSports(bindings, {});
    Object.keys(parQid).forEach(function (qid) {
      if (garderHockey(parQid[qid], sport)) gardes[qid] = 1;
    });
    if (lot === 1 || lot % 10 === 0) {
      console.log("[hockey] Lot " + lot + " : " + Math.min(i + tailleLot, entrees.length) + "/" + entrees.length + " vérifiés, " + Math.round((Date.now() - debut) / 1000) + " s");
    }
    if (pauseMs > 0 && i + tailleLot < entrees.length) await pause(pauseMs);
  }
  var gardees = entrees.filter(function (e) { return !!gardes[e.qid]; });
  return { gardees: gardees, retirees: entrees.length - gardees.length };
}

async function main() {
  var opts = parseArgs(process.argv);
  var aujourdhui = new Date();
  var entrees = [];
  var exclusAge = 0;

  if (opts.depuisNdjson) {
    var contenu = fs.readFileSync(opts.depuisNdjson, "utf8").split("\n").filter(Boolean);
    entrees = contenu.map(function (l) { return JSON.parse(l); });
    console.log("[import] Chargé " + entrees.length + " entrées depuis " + opts.depuisNdjson);
  } else {
    fs.mkdirSync(path.dirname(opts.sortie), { recursive: true });
    var flux = fs.createWriteStream(opts.sortie, { encoding: "utf8" });
    var dernierUri = "";
    var page = 0;
    var tailleCourante = opts.limite > 0 ? Math.min(opts.taillePage, opts.limite) : opts.taillePage;
    var debut = Date.now();

    while (true) {
      page++;
      var reste = opts.limite > 0 ? (opts.limite - entrees.length) : tailleCourante;
      if (opts.limite > 0 && reste <= 0) break;
      var taille = opts.limite > 0 ? Math.min(tailleCourante, reste + 20) : tailleCourante;
      var q = construireRequete(opts.occupation, dernierUri, taille);
      var bindings;
      try {
        bindings = await executerSparql(q, 5);
      } catch (err) {
        if (tailleCourante > 250) {
          tailleCourante = Math.max(250, Math.floor(tailleCourante / 2));
          console.error("[import] Réduction de la taille de page à " + tailleCourante + " après erreur : " + err.message);
          await pause(3000);
          continue;
        }
        flux.end();
        throw err;
      }
      var groupes = regrouperLignes(bindings);
      if (!groupes.length) break;
      dernierUri = groupes[groupes.length - 1].uri;

      var i, res;
      for (i = 0; i < groupes.length; i++) {
        res = finaliserEnregistrement(groupes[i], aujourdhui);
        if (res.excluAge) {
          exclusAge++;
          continue;
        }
        entrees.push(res.entree);
        flux.write(JSON.stringify(res.entree) + "\n");
        if (opts.limite > 0 && entrees.length >= opts.limite) break;
      }

      if (page === 1 || page % 5 === 0 || (opts.limite > 0 && entrees.length >= opts.limite) || groupes.length < taille) {
        var sec = Math.round((Date.now() - debut) / 1000);
        console.log("[import] Page " + page + " : " + entrees.length + " extraits, " + exclusAge + " exclus (<" + AGE_MIN + " ans), " + sec + " s");
      }
      if (opts.limite > 0 && entrees.length >= opts.limite) break;
      if (groupes.length < taille) break;
      if (opts.pauseMs > 0) await pause(opts.pauseMs);
    }

    await new Promise(function (resolve, reject) {
      flux.end();
      flux.on("finish", resolve);
      flux.on("error", reject);
    });
    console.log("[import] Terminé : " + entrees.length + " personnes extraites, " + exclusAge + " exclues pour l'âge -> " + opts.sortie);
  }

  if (opts.filtreHockey) {
    var filtre = await filtrerHockey(entrees, { pauseMs: opts.pauseMs });
    console.log("[hockey] Filtre sport/équipe hockey sur glace : " + filtre.gardees.length + " gardées, " + filtre.retirees + " retirées");
    entrees = filtre.gardees;
    fs.mkdirSync(path.dirname(opts.sortie), { recursive: true });
    fs.writeFileSync(opts.sortie, entrees.map(function (e) { return JSON.stringify(e); }).join("\n") + "\n", "utf8");
    console.log("[hockey] NDJSON filtré -> " + opts.sortie);
  }

  if (opts.sql) {
    var statsSql = await genererSql(entrees, opts.theme, opts.sql);
    console.log("[sql] " + statsSql.nbNoms + " noms, " + statsSql.nbAlias + " alias -> " + opts.sql);
  }
  if (opts.top) {
    var statsTop = genererTop(entrees, opts.top, opts.topLimite);
    console.log("[top] " + statsTop.count + " noms (" + statsTop.bytes + " octets) -> " + opts.top);
  }
}

if (require.main === module) {
  main().catch(function (err) {
    console.error("[import] ÉCHEC :", err && err.stack ? err.stack : err);
    process.exit(1);
  });
}

module.exports = {
  normaliserNom: normaliserNom,
  analyserDateNaissance: analyserDateNaissance,
  estTropJeune: estTropJeune,
  regrouperLignes: regrouperLignes,
  finaliserEnregistrement: finaliserEnregistrement,
  genererSql: genererSql,
  genererTop: genererTop,
  estAdulteConfirme: estAdulteConfirme,
  excluDuTop: excluDuTop,
  EXCLUSIONS_TOP: EXCLUSIONS_TOP,
  construireRequeteHockey: construireRequeteHockey,
  garderHockey: garderHockey,
  regrouperSports: regrouperSports,
  filtrerHockey: filtrerHockey
};

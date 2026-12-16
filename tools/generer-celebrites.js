#!/usr/bin/env node
/* Construit data/celebrites.json à partir de Wikidata (CC0).
   Les identifiants et le nombre de sitelinks viennent d'une requête
   sur l'index public QLever de Wikidata. Les libellés, descriptions
   et alias viennent de l'API Wikidata elle-même.
   Usage : node tools/generer-celebrites.js
*/
var fs = require("fs");
var path = require("path");
var https = require("https");

var ROOT = path.join(__dirname, "..");
var SORTIE = path.join(ROOT, "data", "celebrites.json");
var AGENT = "RoadtriphelperGenerateur/1.0 (https://github.com/Marack69/Roadtriphelper; liste CC0)";
var QLEVER = "https://qlever.dev/api/wikidata";

var GRAINES = ["Q102124", "Q101797", "Q76717", "Q738747"];

var PREFIXES = [
  "PREFIX wdt: <http://www.wikidata.org/prop/direct/>",
  "PREFIX wd: <http://www.wikidata.org/entity/>",
  "PREFIX wikibase: <http://wikiba.se/ontology#>",
  "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>"
].join("\n");

function demander(url, accept) {
  return new Promise(function (resolve, reject) {
    var req = https.get(url, {
      headers: {
        "User-Agent": AGENT,
        Accept: accept || "application/json"
      }
    }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        demander(res.headers.location, accept).then(resolve, reject);
        return;
      }
      var morceaux = [];
      res.on("data", function (b) { morceaux.push(b); });
      res.on("end", function () {
        var texte = Buffer.concat(morceaux).toString("utf8");
        if (res.statusCode !== 200) {
          reject(new Error("HTTP " + res.statusCode + " " + texte.slice(0, 180)));
          return;
        }
        try { resolve(JSON.parse(texte)); }
        catch (error) { reject(error); }
      });
    });
    req.on("error", reject);
    req.setTimeout(90000, function () { req.destroy(new Error("timeout")); });
  });
}

function sparql(query) {
  var url = QLEVER + "?query=" + encodeURIComponent(PREFIXES + "\n" + query);
  return demander(url, "application/qlever-results+json").then(function (data) {
    if (!data || data.status !== "OK") {
      throw new Error((data && data.exception) || "réponse QLever");
    }
    return data.res || [];
  });
}

function qid(cellule) {
  var texte = String(cellule || "");
  var match = texte.match(/Q\d+/);
  return match ? match[0] : "";
}

function entier(cellule) {
  var match = String(cellule || "").match(/-?\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function pause(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function ajouter(sac, lignes, sorte) {
  var i, id, n;
  for (i = 0; i < lignes.length; i++) {
    id = qid(lignes[i][0]);
    n = entier(lignes[i][1]);
    if (!id) continue;
    if (!sac[id] || n > sac[id].p) sac[id] = { p: n, sorte: sac[id] && sac[id].sorte === "personnage" ? "personnage" : sorte };
    if (sorte === "personnage") sac[id].sorte = "personnage";
  }
}

function requetes() {
  var sac = {};
  var etapes = [
    ["personne", "SELECT ?item ?links WHERE { ?item wdt:P31 wd:Q5 . ?item wikibase:sitelinks ?links . FILTER(?links >= 80) } ORDER BY DESC(?links) LIMIT 3200"],
    ["personnage", "SELECT ?item ?links WHERE { ?item wdt:P31 wd:Q15632617 . ?item wikibase:sitelinks ?links . FILTER(?links >= 18) } ORDER BY DESC(?links) LIMIT 450"],
    ["personnage", "SELECT ?item ?links WHERE { ?item wdt:P31 wd:Q95074 . ?item wikibase:sitelinks ?links . FILTER(?links >= 35) } ORDER BY DESC(?links) LIMIT 350"],
    ["personne", "SELECT ?item ?links WHERE { ?item wdt:P31 wd:Q5 . { ?item wdt:P27 wd:Q16 } UNION { ?item wdt:P27 wd:Q142 } ?item wikibase:sitelinks ?links . FILTER(?links >= 18 && ?links < 80) } ORDER BY DESC(?links) LIMIT 700"]
  ];
  var i = 0;
  function suite() {
    if (i >= etapes.length) return Promise.resolve(sac);
    var etape = etapes[i++];
    process.stdout.write(etape[1].slice(0, 48) + "…\n");
    return sparql(etape[1]).then(function (lignes) {
      ajouter(sac, lignes, etape[0]);
      return pause(200).then(suite);
    });
  }
  GRAINES.forEach(function (id) {
    if (!sac[id]) sac[id] = { p: 1, sorte: id === "Q738747" ? "personnage" : "personne" };
  });
  return suite().then(function () {
    GRAINES.forEach(function (id) {
      if (!sac[id]) sac[id] = { p: 1, sorte: id === "Q738747" ? "personnage" : "personne" };
      if (id === "Q738747") sac[id].sorte = "personnage";
    });
    return sac;
  });
}

function nomsConnus() {
  var src = fs.readFileSync(path.join(ROOT, "js", "noms.js"), "utf8");
  var bloc = src.match(/var KNOWN_NAMES = \[([\s\S]*?)\];/);
  var out = [];
  var re = /"([^"]+)"/g;
  var match;
  if (!bloc) return out;
  while ((match = re.exec(bloc[1]))) out.push(match[1]);
  return out;
}

function echapper(nom) {
  return String(nom || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function chercherNoms(noms, sac) {
  var reste = noms.filter(function (nom) { return nom && nom.length > 1; });
  var i = 0;
  function lot() {
    if (i >= reste.length) return Promise.resolve(sac);
    var part = reste.slice(i, i + 40);
    i += 40;
    var values = [];
    var k;
    for (k = 0; k < part.length; k++) {
      values.push('"' + echapper(part[k]) + '"@fr');
      values.push('"' + echapper(part[k]) + '"@en');
    }
    var query = "SELECT ?item ?links WHERE { VALUES ?label { " + values.join(" ") + " } ?item rdfs:label ?label . ?item wikibase:sitelinks ?links . FILTER(?links >= 3) }";
    return sparql(query).then(function (lignes) {
      ajouter(sac, lignes, "personne");
      return pause(200).then(lot);
    }, function () { return pause(200).then(lot); });
  }
  return lot();
}

function valeur(map, langue) {
  if (!map) return "";
  if (map[langue] && map[langue].value) return map[langue].value;
  return "";
}

function courte(texte, defaut) {
  var t = String(texte || "").replace(/\s+/g, " ").trim();
  if (!t) return defaut;
  t = t.replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (t.length > 42) {
    var cut = t.slice(0, 41);
    cut = cut.replace(/\s+\S*$/, "");
    t = (cut || t.slice(0, 42)).trim();
  }
  return t || defaut;
}

function aliasUtile(texte, nom) {
  var alias = String(texte || "").replace(/\s+/g, " ").trim();
  if (alias.length < 6 || alias.length > 48) return false;
  if (alias.indexOf("(") !== -1 || alias.indexOf("http") !== -1) return false;
  if (alias.toLowerCase() === String(nom || "").toLowerCase()) return false;
  var am = alias.toLowerCase().split(" ");
  var nm = String(nom || "").toLowerCase().split(/\s+/);
  var i, j, mot, autre;
  for (i = 0; i < am.length; i++) {
    mot = am[i];
    if (mot.length < 3) continue;
    for (j = 0; j < nm.length; j++) {
      autre = nm[j];
      if (mot === autre) return true;
      if (mot.length >= 5 && autre.length >= 5 && (mot.indexOf(autre) === 0 || autre.indexOf(mot) === 0)) return true;
    }
  }
  return false;
}

function aliasUtiles(aliases, nom) {
  var out = [];
  var vu = {};
  var langues = ["fr", "en"];
  var i, j, liste, texte;
  vu[String(nom || "").toLowerCase()] = 1;
  for (i = 0; i < langues.length; i++) {
    liste = aliases && aliases[langues[i]] ? aliases[langues[i]] : [];
    for (j = 0; j < liste.length && out.length < 2; j++) {
      texte = String(liste[j].value || "").replace(/\s+/g, " ").trim();
      if (!aliasUtile(texte, nom) || vu[texte.toLowerCase()]) continue;
      vu[texte.toLowerCase()] = 1;
      out.push(texte);
    }
  }
  return out;
}

function entites(ids) {
  var url = "https://www.wikidata.org/w/api.php?action=wbgetentities&ids=" +
    ids.join("|") +
    "&props=labels|descriptions|aliases&languages=fr%7Cen&format=json";
  return demander(url, "application/json");
}

function chargerFiches(sac) {
  var ids = Object.keys(sac);
  var fiches = {};
  var i = 0;
  function lot() {
    if (i >= ids.length) return Promise.resolve(fiches);
    var part = ids.slice(i, i + 40);
    i += 40;
    if (i % 400 === 40) process.stdout.write("fiches " + i + "/" + ids.length + "\n");
    return entites(part).then(function (data) {
      var entities = data && data.entities ? data.entities : {};
      var k, ent, id;
      for (k = 0; k < part.length; k++) {
        id = part[k];
        ent = entities[id];
        if (!ent || ent.missing) continue;
        fiches[id] = ent;
      }
      return pause(120).then(lot);
    }, function (error) {
      process.stderr.write("lot " + part[0] + " " + error.message + "\n");
      return pause(800).then(lot);
    });
  }
  return lot();
}

function assembler(sac, fiches) {
  var liste = [];
  var vu = {};
  var id, ent, nom, desc, alias, cle, defaut, p;
  for (id in sac) {
    if (!Object.prototype.hasOwnProperty.call(sac, id)) continue;
    ent = fiches[id];
    if (!ent) continue;
    nom = valeur(ent.labels, "fr") || valeur(ent.labels, "en");
    nom = String(nom || "").replace(/\s+/g, " ").trim();
    if (!nom || nom.length < 2 || nom.length > 48) continue;
    if (/^Q\d+$/.test(nom)) continue;
    cle = nom.toLowerCase();
    if (vu[cle]) {
      if (sac[id].p <= vu[cle]) continue;
    }
    defaut = sac[id].sorte === "personnage" ? "personnage" : "personne";
    desc = courte(valeur(ent.descriptions, "fr") || valeur(ent.descriptions, "en"), defaut);
    alias = aliasUtiles(ent.aliases, nom);
    p = sac[id].p || 0;
    var row = { nom: nom, desc: desc, p: p };
    if (alias.length) row.alias = alias;
    if (vu[cle]) {
      var ancien = -1;
      var n;
      for (n = 0; n < liste.length; n++) if (liste[n].nom.toLowerCase() === cle) ancien = n;
      if (ancien >= 0) liste[ancien] = row;
    } else {
      liste.push(row);
    }
    vu[cle] = p;
  }
  liste.sort(function (a, b) {
    return a.nom.localeCompare(b.nom, "fr");
  });
  return liste;
}

function ecrire(liste) {
  var lignes = liste.map(function (row) {
    var obj = { nom: row.nom, desc: row.desc };
    if (row.alias && row.alias.length) obj.alias = row.alias;
    obj.p = row.p;
    return JSON.stringify(obj);
  });
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, "[\n" + lignes.join(",\n") + "\n]\n");
  var zlib = require("zlib");
  var gz = zlib.gzipSync(fs.readFileSync(SORTIE));
  process.stdout.write(liste.length + " noms · " + gz.length + " octets gzip\n");
  if (gz.length > 300 * 1024) {
    throw new Error("fichier trop gros : " + gz.length);
  }
}

requetes().then(function (sac) {
  return chercherNoms(nomsConnus(), sac).then(function () { return sac; });
}).then(function (sac) {
  process.stdout.write(Object.keys(sac).length + " identifiants\n");
  return chargerFiches(sac).then(function (fiches) {
    var liste = assembler(sac, fiches);
    ecrire(liste);
  });
}).catch(function (error) {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});

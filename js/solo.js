/* Solo contre Claudia : niveaux, choix local, échec, fin et phrases. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Solo = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "solo";
  var NOM_CLAUDIA = "Claudia";
  var TOURS_CHACUN = 10;
  var PASSES_FIN = 2;
  var BONUS_ECHEC = 5;
  var PAUSE_MS = 1000;
  /* Seuils sur le champ p de data/celebrites.json (notoriété).
     Liste : 4182 noms, p de 3 à 348, médiane 88, 75e percentile 110.
     Facile : p ≥ 120 — 810 noms très connus (au-dessus du 75e percentile).
     Moyen : 70 ≤ p ≤ 119 — 2306 noms connus, sous le haut du palmarès.
     Difficile : p ≤ 69 — 1066 noms moins connus (sous le 25e percentile, 69).
     Si la bande du niveau n'a plus de nom pour la lettre, Claudia élargit
     à toute la liste plutôt que d'échouer faute de couverture. */
  var SEUIL_FACILE = 120;
  var SEUIL_MOYEN_MIN = 70;
  var SEUIL_MOYEN_MAX = 119;
  var SEUIL_DIFFICILE = 69;
  var ECHEC_FACILE = 0.25;
  var ECHEC_MOYEN = 0.125;
  var ECHEC_DIFFICILE = 0.05;

  var NIVEAUX = [
    {
      id: "facile",
      label: "Facile",
      labelEn: "Easy",
      spoken: "facile",
      spokenEn: "easy",
      aliases: ["facile", "easy", "debutant", "débutant"]
    },
    {
      id: "moyen",
      label: "Moyen",
      labelEn: "Medium",
      spoken: "moyen",
      spokenEn: "medium",
      aliases: ["moyen", "medium", "normal"]
    },
    {
      id: "difficile",
      label: "Difficile",
      labelEn: "Hard",
      spoken: "difficile",
      spokenEn: "hard",
      aliases: ["difficile", "hard", "expert"]
    }
  ];

  function fold(value) {
    var text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function actif(typeId) {
    return typeId === TYPE_ID;
  }

  function aleaDefaut() {
    return Math.random();
  }

  function tirer(alea) {
    var n = typeof alea === "function" ? alea() : aleaDefaut();
    if (typeof n !== "number" || !isFinite(n)) n = aleaDefaut();
    if (n < 0) n = 0;
    if (n >= 1) n = 0.999999;
    return n;
  }

  function listeNiveaux() {
    return NIVEAUX.slice();
  }

  function niveauParId(id) {
    var i;
    for (i = 0; i < NIVEAUX.length; i++) {
      if (NIVEAUX[i].id === id) return NIVEAUX[i];
    }
    return null;
  }

  function niveauValide(id) {
    return !!niveauParId(id);
  }

  function libelleNiveau(id, lang) {
    var n = niveauParId(id);
    if (!n) return "";
    return langOf(lang) === "en" ? n.labelEn : n.label;
  }

  function matchNiveau(phrase) {
    var folded = fold(phrase);
    var i, n, a, alias;
    if (!folded) return null;
    for (i = 0; i < NIVEAUX.length; i++) {
      n = NIVEAUX[i];
      if (folded === n.id || folded === fold(n.label) || folded === fold(n.labelEn) ||
          folded === fold(n.spoken) || folded === fold(n.spokenEn)) {
        return n;
      }
      for (a = 0; a < n.aliases.length; a++) {
        alias = fold(n.aliases[a]);
        if (alias && (folded === alias || folded.indexOf(alias) !== -1)) return n;
      }
    }
    return null;
  }

  function questionNiveau(lang) {
    if (langOf(lang) === "en") return "Which level? Easy, medium, or hard.";
    return "Quel niveau? Facile, moyen ou difficile.";
  }

  function questionCategorie(lang) {
    if (langOf(lang) === "en") return "A category? Actors, singers, athletes, or none.";
    return "Une catégorie? Acteurs, chanteurs, sportifs, ou aucune.";
  }

  function matchSansCategorie(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    return folded === "aucune" || folded === "aucun" || folded === "sans categorie" ||
      folded === "pas de categorie" || folded === "none" || folded === "no category" ||
      folded === "no" || folded === "non" || folded.indexOf("sans categorie") !== -1 ||
      folded.indexOf("no category") !== -1;
  }

  function estSolo(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "solo" || folded === "contre claudia" || folded === "against claudia") return true;
    if (folded.indexOf("contre claudia") !== -1) return true;
    if (folded.indexOf("against claudia") !== -1) return true;
    if (folded.indexOf("solo contre") !== -1) return true;
    if (folded === "play claudia" || folded.indexOf("play against claudia") !== -1) return true;
    return false;
  }

  function tauxEchec(niveauId) {
    if (niveauId === "facile") return ECHEC_FACILE;
    if (niveauId === "moyen") return ECHEC_MOYEN;
    if (niveauId === "difficile") return ECHEC_DIFFICILE;
    return ECHEC_MOYEN;
  }

  function dansNiveau(p, niveauId) {
    var n = typeof p === "number" && isFinite(p) ? p : 0;
    if (niveauId === "facile") return n >= SEUIL_FACILE;
    if (niveauId === "moyen") return n >= SEUIL_MOYEN_MIN && n <= SEUIL_MOYEN_MAX;
    if (niveauId === "difficile") return n > 0 && n <= SEUIL_DIFFICILE;
    return true;
  }

  function lettrePrenom(nom, Noms) {
    if (Noms && Noms.firstNameLetter) return Noms.firstNameLetter(nom);
    var tok = String(nom || "").replace(/\s+/g, " ").trim().split(" ")[0] || "";
    var letters = tok;
    if (typeof letters.normalize === "function") {
      letters = letters.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    letters = letters.toUpperCase().replace(/[^A-Z]/g, "");
    return letters.charAt(0) || null;
  }

  function nomDejaDit(counts, nom, Noms) {
    if (Noms && Noms.alreadySaid) return Noms.alreadySaid(counts, nom);
    if (!counts || !nom) return false;
    var key = fold(nom);
    return !!(counts[key] || counts[nom]);
  }

  function dansCategorie(table, nom, categorieId, Categorie) {
    if (!categorieId) return true;
    if (Categorie && Categorie.dansTable) return Categorie.dansTable(table, nom, categorieId);
    return false;
  }

  function candidats(options) {
    options = options || {};
    var liste = options.liste || [];
    var lettre = options.lettre ? String(options.lettre).slice(0, 1).toUpperCase() : "";
    var niveauId = options.niveauId || "";
    var categorieId = options.categorieId || "";
    var counts = options.counts || {};
    var table = options.table || null;
    var Noms = options.Noms || (typeof globalThis !== "undefined" ? globalThis.Noms : null);
    var Categorie = options.Categorie || (typeof globalThis !== "undefined" ? globalThis.Categorie : null);
    var filtreNiveau = options.filtreNiveau !== false;
    var out = [];
    var i, item, nom, p, L;
    for (i = 0; i < liste.length; i++) {
      item = liste[i];
      if (!item) continue;
      nom = String(item.nom || item.name || "").replace(/\s+/g, " ").trim();
      if (!nom) continue;
      p = typeof item.p === "number" ? item.p : (typeof item.poids === "number" ? item.poids : 0);
      L = lettrePrenom(nom, Noms);
      if (!L) continue;
      if (lettre && L !== lettre) continue;
      if (nomDejaDit(counts, nom, Noms)) continue;
      if (!dansCategorie(table, nom, categorieId, Categorie)) continue;
      if (filtreNiveau && niveauId && !dansNiveau(p, niveauId)) continue;
      out.push({ nom: nom, p: p, desc: String(item.desc || item.description || "") });
    }
    return out;
  }

  /* Facile : tirage pondéré par la popularité (p ou sitelinks), au carré,
     pour que les noms très connus sortent plus souvent que les moins connus. */
  function choisirPondere(pool, alea) {
    if (!pool || !pool.length) return null;
    var poids = [];
    var total = 0;
    var i, p;
    for (i = 0; i < pool.length; i++) {
      p = typeof pool[i].p === "number" && pool[i].p > 0 ? pool[i].p : 1;
      poids.push(p * p);
      total += p * p;
    }
    var cible = tirer(alea) * total;
    for (i = 0; i < pool.length; i++) {
      cible -= poids[i];
      if (cible < 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  var LETTRES_SANS_ECHEC_FACILE = { C: 1, D: 1, E: 1, P: 1 };

  function choisirParmi(pool, alea) {
    if (!pool || !pool.length) return null;
    var idx = Math.floor(tirer(alea) * pool.length);
    if (idx < 0) idx = 0;
    if (idx >= pool.length) idx = pool.length - 1;
    return pool[idx];
  }

  function repondre(options) {
    options = options || {};
    var niveauId = niveauValide(options.niveauId) ? options.niveauId : "moyen";
    var pool = candidats({
      liste: options.liste,
      lettre: options.lettre,
      niveauId: niveauId,
      categorieId: options.categorieId,
      counts: options.counts,
      table: options.table,
      Noms: options.Noms,
      Categorie: options.Categorie,
      filtreNiveau: true
    });
    var elargi = false;
    if (!pool.length) {
      pool = candidats({
        liste: options.liste,
        lettre: options.lettre,
        niveauId: niveauId,
        categorieId: options.categorieId,
        counts: options.counts,
        table: options.table,
        Noms: options.Noms,
        Categorie: options.Categorie,
        filtreNiveau: false
      });
      elargi = pool.length > 0;
    }
    if (!pool.length) {
      return { ok: false, raison: "aucun", nom: "", desc: "", p: 0, elargi: false };
    }
    var lettreDite = options.lettre ? String(options.lettre).slice(0, 1).toUpperCase() : "";
    var echecPermis = !(niveauId === "facile" && LETTRES_SANS_ECHEC_FACILE[lettreDite]);
    if (echecPermis && tirer(options.alea) < tauxEchec(niveauId)) {
      return { ok: false, raison: "echec", nom: "", desc: "", p: 0, elargi: elargi };
    }
    var choisi = niveauId === "facile" ? choisirPondere(pool, options.alea) : choisirParmi(pool, options.alea);
    return {
      ok: true,
      raison: "trouve",
      nom: choisi.nom,
      desc: choisi.desc,
      p: choisi.p,
      elargi: elargi
    };
  }

  function partieFinie(etat) {
    etat = etat || {};
    var passes = typeof etat.passes === "number" ? etat.passes : 0;
    var toursJoueur = typeof etat.toursJoueur === "number" ? etat.toursJoueur : 0;
    var toursClaudia = typeof etat.toursClaudia === "number" ? etat.toursClaudia : 0;
    if (passes >= PASSES_FIN) return true;
    return toursJoueur >= TOURS_CHACUN && toursClaudia >= TOURS_CHACUN;
  }

  function noterPasse(passes) {
    var n = typeof passes === "number" && passes > 0 ? Math.floor(passes) : 0;
    return n + 1;
  }

  function phraseEchec(lang, alea) {
    var fr = [
      "Zut, j'ai un trou. Tu marques cinq points.",
      "Là, tu m'as eue. Cinq points pour toi.",
      "Je sèche, et je le dis en souriant. Plus cinq."
    ];
    var en = [
      "Oops, blank. You get five points.",
      "You got me there. Five points for you.",
      "I'm stuck, and I'll admit it with a smile. Plus five."
    ];
    var list = langOf(lang) === "en" ? en : fr;
    return list[Math.floor(tirer(alea) * list.length)];
  }

  function phraseNom(nom, lettre, prenom, lang) {
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    var who = String(prenom || "").replace(/\s+/g, " ").trim();
    var dit = String(nom || "").replace(/\s+/g, " ").trim();
    return dit ? dit + "." : "";
  }

  function texteFin(niveauId, categorieId, lang, Categorie) {
    var bits = [];
    var niv = libelleNiveau(niveauId, lang);
    bits.push(langOf(lang) === "en" ? "Solo vs Claudia" : "Solo contre Claudia");
    if (niv) bits.push(niv);
    if (categorieId && Categorie && Categorie.libelle) {
      bits.push(Categorie.libelle(categorieId, lang));
    }
    return bits.join(" · ");
  }

  function modeHistorique(niveauId, lang) {
    var base = langOf(lang) === "en" ? "Solo vs Claudia" : "Solo contre Claudia";
    var niv = libelleNiveau(niveauId, lang);
    return niv ? base + " · " + niv : base;
  }

  function textePartage(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var joueur = typeof options.pointsJoueur === "number" ? options.pointsJoueur : 0;
    var claudia = typeof options.pointsClaudia === "number" ? options.pointsClaudia : 0;
    var niv = libelleNiveau(options.niveauId, lang) || (lang === "en" ? "medium" : "moyen");
    var scoreJ = String(Math.round(joueur * 10000) / 10000);
    var scoreC = String(Math.round(claudia * 10000) / 10000);
    if (lang === "en") {
      if (joueur > claudia) return "I beat Claudia " + scoreJ + " to " + scoreC + " on " + niv.toLowerCase();
      if (claudia > joueur) return "Claudia beat me " + scoreC + " to " + scoreJ + " on " + niv.toLowerCase();
      return "Tied with Claudia " + scoreJ + " to " + scoreC + " on " + niv.toLowerCase();
    }
    if (joueur > claudia) return "J'ai battu Claudia " + scoreJ + " à " + scoreC + " en " + niv.toLowerCase();
    if (claudia > joueur) return "Claudia m'a battu " + scoreC + " à " + scoreJ + " en " + niv.toLowerCase();
    return "Égalité avec Claudia " + scoreJ + " à " + scoreC + " en " + niv.toLowerCase();
  }

  function scoresSolo(joueurs) {
    var joueur = 0;
    var claudia = 0;
    var i, row, nom;
    if (!joueurs) return { joueur: 0, claudia: 0 };
    for (i = 0; i < joueurs.length; i++) {
      row = joueurs[i];
      if (!row) continue;
      nom = fold(row.name);
      if (nom === "claudia") claudia = typeof row.points === "number" ? row.points : 0;
      else joueur = typeof row.points === "number" ? row.points : 0;
    }
    return { joueur: joueur, claudia: claudia };
  }

  function annonceTour(prenom, lettre, niveauId, categorieId, lang) {
    var who = String(prenom || "").replace(/\s+/g, " ").trim();
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    var niv = libelleNiveau(niveauId, lang);
    if (langOf(lang) === "en") {
      if (!L) return "Solo against Claudia, " + (niv || "medium") + ". Your turn, " + who + ".";
      return "Your turn, " + who + ", a name starting with " + L + ".";
    }
    if (!L) return "Solo contre Claudia, " + (niv || "moyen").toLowerCase() + ". À toi, " + who + ".";
    return "À toi, " + who + ", un nom qui commence par " + L + ".";
  }

  return {
    TYPE_ID: TYPE_ID,
    NOM_CLAUDIA: NOM_CLAUDIA,
    TOURS_CHACUN: TOURS_CHACUN,
    PASSES_FIN: PASSES_FIN,
    BONUS_ECHEC: BONUS_ECHEC,
    PAUSE_MS: PAUSE_MS,
    SEUIL_FACILE: SEUIL_FACILE,
    SEUIL_MOYEN_MIN: SEUIL_MOYEN_MIN,
    SEUIL_MOYEN_MAX: SEUIL_MOYEN_MAX,
    SEUIL_DIFFICILE: SEUIL_DIFFICILE,
    ECHEC_FACILE: ECHEC_FACILE,
    ECHEC_MOYEN: ECHEC_MOYEN,
    ECHEC_DIFFICILE: ECHEC_DIFFICILE,
    actif: actif,
    fold: fold,
    listeNiveaux: listeNiveaux,
    niveauParId: niveauParId,
    niveauValide: niveauValide,
    libelleNiveau: libelleNiveau,
    matchNiveau: matchNiveau,
    questionNiveau: questionNiveau,
    questionCategorie: questionCategorie,
    matchSansCategorie: matchSansCategorie,
    estSolo: estSolo,
    tauxEchec: tauxEchec,
    dansNiveau: dansNiveau,
    candidats: candidats,
    repondre: repondre,
    partieFinie: partieFinie,
    noterPasse: noterPasse,
    phraseEchec: phraseEchec,
    phraseNom: phraseNom,
    texteFin: texteFin,
    modeHistorique: modeHistorique,
    textePartage: textePartage,
    scoresSolo: scoresSolo,
    annonceTour: annonceTour
  };
});

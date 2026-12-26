/* Mode coopératif : objectif d'équipe, erreurs, aide et phrases. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Coop = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "coop";
  /* Référence : 3 joueurs → 150 points ou 20 noms, avant 3 erreurs.
     Formule, n = nombre de joueurs (au moins 1) :
       objectif points = arrondi(150 × n / 3) = 50 × n
       objectif noms   = arrondi(20 × n / 3)
     Exemples : 1 joueur → 50 pts / 7 noms ; 2 → 100 / 13 ; 3 → 150 / 20 ;
     4 → 200 / 27 ; 6 → 300 / 40. */
  var POINTS_REF = 150;
  var NOMS_REF = 20;
  var JOUEURS_REF = 3;
  var ERREURS_MAX = 3;
  var BONUS_EQUIPE = 10;
  var OBJECTIFS = ["points", "noms"];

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

  function nJoueurs(joueurs) {
    var n = typeof joueurs === "number" ? joueurs : (joueurs && joueurs.length) || 0;
    if (!isFinite(n) || n < 1) n = 1;
    return Math.floor(n);
  }

  function objectifPour(joueurs, genre) {
    var n = nJoueurs(joueurs);
    var g = genre === "noms" ? "noms" : "points";
    if (g === "noms") return Math.max(1, Math.round(NOMS_REF * n / JOUEURS_REF));
    return Math.max(1, Math.round(POINTS_REF * n / JOUEURS_REF));
  }

  function objectifValide(id) {
    return id === "points" || id === "noms";
  }

  function matchObjectif(phrase) {
    var folded = fold(phrase);
    if (!folded) return "";
    if (folded === "points" || folded === "point" || folded.indexOf("point") !== -1) return "points";
    if (folded === "noms" || folded === "nom" || folded === "names" || folded === "name" ||
        folded.indexOf("nom") !== -1 || folded.indexOf("name") !== -1) return "noms";
    return "";
  }

  function questionObjectif(lang) {
    if (langOf(lang) === "en") return "Team goal? Points, or names.";
    return "Objectif d'équipe? Points, ou noms.";
  }

  function estLancement(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "coop" || folded === "cooperatif" || folded === "cooperative") return true;
    if (folded.indexOf("cooperatif") !== -1 || folded.indexOf("cooperative") !== -1) return true;
    if (folded.indexOf("coop") !== -1) return true;
    return false;
  }

  function estAide(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "aide" || folded === "aidez moi" || folded === "aide moi" ||
        folded === "help" || folded === "help me" || folded === "un indice" ||
        folded === "indice") return true;
    return false;
  }

  function totalEquipe(scores, joueurs) {
    var total = 0;
    var i, id, pts;
    scores = scores || {};
    if (joueurs && joueurs.length) {
      for (i = 0; i < joueurs.length; i++) {
        id = joueurs[i] && joueurs[i].id;
        pts = typeof scores[id] === "number" && isFinite(scores[id]) ? scores[id] : 0;
        total += pts;
      }
      return total;
    }
    for (id in scores) {
      if (!Object.prototype.hasOwnProperty.call(scores, id)) continue;
      pts = typeof scores[id] === "number" && isFinite(scores[id]) ? scores[id] : 0;
      total += pts;
    }
    return total;
  }

  function tousOntTrouve(trouves, joueurs) {
    var i, id;
    if (!joueurs || !joueurs.length) return false;
    trouves = trouves || {};
    for (i = 0; i < joueurs.length; i++) {
      id = joueurs[i] && joueurs[i].id;
      if (!trouves[id]) return false;
    }
    return true;
  }

  function bonusSiTous(trouves, joueurs, dejaDonne) {
    if (dejaDonne) return 0;
    return tousOntTrouve(trouves, joueurs) ? BONUS_EQUIPE : 0;
  }

  function noterErreur(erreurs) {
    var n = typeof erreurs === "number" && erreurs > 0 ? Math.floor(erreurs) : 0;
    n += 1;
    return { erreurs: n, defaite: n >= ERREURS_MAX };
  }

  function progres(options) {
    options = options || {};
    var genre = options.objectif === "noms" ? "noms" : "points";
    var cible = typeof options.cible === "number" ? options.cible : objectifPour(options.joueurs, genre);
    var noms = typeof options.noms === "number" ? Math.max(0, Math.floor(options.noms)) : 0;
    var points = typeof options.points === "number" && isFinite(options.points) ? options.points : 0;
    if (genre === "noms") return { actuel: noms, cible: cible, genre: genre };
    return { actuel: points, cible: cible, genre: genre };
  }

  function objectifAtteint(options) {
    var p = progres(options);
    return p.actuel >= p.cible;
  }

  function partieFinie(options) {
    options = options || {};
    if (objectifAtteint(options)) return { fini: true, victoire: true };
    var err = typeof options.erreurs === "number" ? options.erreurs : 0;
    if (err >= ERREURS_MAX) return { fini: true, victoire: false };
    return { fini: false, victoire: false };
  }

  function phraseAide(lettre, categorie, lang) {
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    var cat = String(categorie || "").replace(/\s+/g, " ").trim();
    if (langOf(lang) === "en") {
      if (L && cat) return "The letter is " + L + ". Category: " + cat + ".";
      if (L) return "The letter is " + L + ".";
      if (cat) return "Category: " + cat + ". Any first name.";
      return "Any first name. The next letter will come from that name.";
    }
    if (L && cat) return "La lettre est " + L + ". Catégorie : " + cat + ".";
    if (L) return "La lettre est " + L + ".";
    if (cat) return "Catégorie : " + cat + ". N'importe quel prénom.";
    return "N'importe quel prénom. La lettre suivante viendra de ce nom.";
  }

  function texteProgress(options, lang) {
    var p = progres(options);
    var err = typeof options.erreurs === "number" ? Math.max(0, Math.floor(options.erreurs)) : 0;
    var code = langOf(lang);
    if (code === "en") {
      if (p.genre === "noms") {
        return p.actuel + " / " + p.cible + " names · " + err + (err === 1 ? " error" : " errors");
      }
      return p.actuel + " / " + p.cible + " points · " + err + (err === 1 ? " error" : " errors");
    }
    if (p.genre === "noms") {
      return p.actuel + " / " + p.cible + " noms · " + err + (err === 1 ? " erreur" : " erreurs");
    }
    return p.actuel + " / " + p.cible + " points · " + err + (err === 1 ? " erreur" : " erreurs");
  }

  function textePartage(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var points = typeof options.points === "number" && isFinite(options.points) ? options.points : 0;
    var noms = typeof options.noms === "number" && isFinite(options.noms) ? Math.max(0, Math.floor(options.noms)) : 0;
    var victoire = options.victoire === true;
    var rounded = Math.round(points * 10000) / 10000;
    if (lang === "en") {
      if (options.objectif === "noms") {
        return victoire
          ? "We got " + noms + (noms === 1 ? " name" : " names") + " together"
          : "We got " + noms + (noms === 1 ? " name" : " names") + " together";
      }
      return "We scored " + rounded + " points together";
    }
    if (options.objectif === "noms") {
      return "On a trouvé " + noms + (noms === 1 ? " nom" : " noms") + " ensemble";
    }
    return "On a fait " + rounded + " points ensemble";
  }

  function texteFin(victoire, lang) {
    if (langOf(lang) === "en") return victoire ? "Team win" : "Team loss";
    return victoire ? "Victoire d'équipe" : "Défaite d'équipe";
  }

  function hint(objectif, cible, lang) {
    var g = objectif === "noms" ? "noms" : "points";
    var n = typeof cible === "number" ? cible : 0;
    if (langOf(lang) === "en") {
      if (g === "noms") {
        return "One team. Chain " + n + " names before 3 errors. A refused name or a pass is an error. Say help for the letter.";
      }
      return "One team. Reach " + n + " points before 3 errors. A refused name or a pass is an error. Say help for the letter.";
    }
    if (g === "noms") {
      return "Toute la voiture, une équipe. Enchaîner " + n + " noms avant 3 erreurs. Un nom refusé ou « je passe » compte. Dire « aide » rappelle la lettre.";
    }
    return "Toute la voiture, une équipe. Atteindre " + n + " points avant 3 erreurs. Un nom refusé ou « je passe » compte. Dire « aide » rappelle la lettre.";
  }

  function modeHistorique(lang) {
    return langOf(lang) === "en" ? "Cooperative" : "Coopératif";
  }

  function annonceDebut(objectif, cible, lang) {
    var g = objectif === "noms" ? "noms" : "points";
    var n = typeof cible === "number" ? cible : 0;
    if (langOf(lang) === "en") {
      if (g === "noms") return "Cooperative mode. Chain " + n + " names before three errors.";
      return "Cooperative mode. Reach " + n + " points before three errors.";
    }
    if (g === "noms") return "Mode coopératif. Enchaînez " + n + " noms avant trois erreurs.";
    return "Mode coopératif. Atteignez " + n + " points avant trois erreurs.";
  }

  /* Sens inversé : un nom dont le prénom et le nom commencent par la même
     lettre inverse l'ordre des tours. À 2 joueurs l'ordre ne change pas,
     mais l'annonce reste, pour que la règle soit claire. */
  function doitInverser(optionOn, doubled) {
    return optionOn === true && doubled === true;
  }

  function inverserSens(sens) {
    return sens === -1 ? 1 : -1;
  }

  function encoreEnJeu(player, elimination) {
    if (!player) return false;
    if (elimination && player.elimine === true) return false;
    return true;
  }

  function prochainIndex(joueurs, depuis, sens, elimination) {
    var n = joueurs && joueurs.length ? joueurs.length : 0;
    var step = sens === -1 ? -1 : 1;
    var i, idx;
    if (!n) return 0;
    depuis = typeof depuis === "number" ? depuis : -1;
    for (i = 1; i <= n; i++) {
      idx = (depuis + step * i) % n;
      if (idx < 0) idx += n;
      if (encoreEnJeu(joueurs[idx], elimination)) return idx;
    }
    return depuis >= 0 && depuis < n ? depuis : 0;
  }

  function phraseSens(lang) {
    return langOf(lang) === "en" ? "We're changing direction!" : "On change de sens !";
  }

  function etiquetteSens(sens, lang) {
    if (sens === -1) return langOf(lang) === "en" ? "Reverse order" : "Sens inversé";
    return langOf(lang) === "en" ? "Normal order" : "Sens normal";
  }

  return {
    TYPE_ID: TYPE_ID,
    POINTS_REF: POINTS_REF,
    NOMS_REF: NOMS_REF,
    JOUEURS_REF: JOUEURS_REF,
    ERREURS_MAX: ERREURS_MAX,
    BONUS_EQUIPE: BONUS_EQUIPE,
    OBJECTIFS: OBJECTIFS.slice(),
    actif: actif,
    fold: fold,
    nJoueurs: nJoueurs,
    objectifPour: objectifPour,
    objectifValide: objectifValide,
    matchObjectif: matchObjectif,
    questionObjectif: questionObjectif,
    estLancement: estLancement,
    estAide: estAide,
    totalEquipe: totalEquipe,
    tousOntTrouve: tousOntTrouve,
    bonusSiTous: bonusSiTous,
    noterErreur: noterErreur,
    progres: progres,
    objectifAtteint: objectifAtteint,
    partieFinie: partieFinie,
    phraseAide: phraseAide,
    texteProgress: texteProgress,
    textePartage: textePartage,
    texteFin: texteFin,
    hint: hint,
    modeHistorique: modeHistorique,
    annonceDebut: annonceDebut,
    doitInverser: doitInverser,
    inverserSens: inverserSens,
    prochainIndex: prochainIndex,
    phraseSens: phraseSens,
    etiquetteSens: etiquetteSens
  };
});

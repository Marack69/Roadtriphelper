/* Élimination et survie : tours, erreurs, classement et phrases. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Elimination = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "elimination";
  var DUREE = 15;
  var ERREURS_SUITE = 2;
  var MIN_JOUEURS = 2;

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

  function estElimination(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "elimination" || folded === "mode elimination") return true;
    if (folded.indexOf("elimination") !== -1) return true;
    return false;
  }

  function estSurvie(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "survie" || folded === "survival" || folded === "mode survie" || folded === "mode survival") return true;
    if (folded.indexOf("survie") !== -1 || folded.indexOf("survival") !== -1) return true;
    return false;
  }

  function estLancement(phrase) {
    return estElimination(phrase) || estSurvie(phrase);
  }

  function survie(joueurs) {
    var n = typeof joueurs === "number" ? joueurs : (joueurs && joueurs.length) || 0;
    return n < MIN_JOUEURS;
  }

  function encoreEnJeu(player) {
    return !!(player && player.elimine !== true);
  }

  function restants(joueurs) {
    var out = [];
    var i;
    if (!joueurs) return out;
    for (i = 0; i < joueurs.length; i++) {
      if (encoreEnJeu(joueurs[i])) out.push(joueurs[i]);
    }
    return out;
  }

  function prochainIndex(joueurs, depuis) {
    var n = joueurs && joueurs.length ? joueurs.length : 0;
    var i, idx;
    if (!n) return 0;
    depuis = typeof depuis === "number" ? depuis : -1;
    for (i = 1; i <= n; i++) {
      idx = (depuis + i) % n;
      if (encoreEnJeu(joueurs[idx])) return idx;
    }
    return depuis >= 0 && depuis < n ? depuis : 0;
  }

  function partieFinie(joueurs) {
    var n = restants(joueurs).length;
    if (survie(joueurs)) return n < 1;
    return n <= 1;
  }

  function noterErreur(erreursSuite) {
    var n = typeof erreursSuite === "number" && erreursSuite > 0 ? Math.floor(erreursSuite) : 0;
    n += 1;
    return { erreursSuite: n, eliminer: n >= ERREURS_SUITE };
  }

  function resetErreurs() {
    return 0;
  }

  function doitEliminer(motif, erreursSuite) {
    if (motif === "temps" || motif === "passe") return true;
    if (motif === "erreur") return noterErreur(erreursSuite).eliminer;
    return false;
  }

  function rangs(joueurs, scores, ordreElimination) {
    var rows = [];
    var encore = [];
    var partis = [];
    var i, player, id, pts, ordre, idx;
    scores = scores || {};
    ordreElimination = ordreElimination || [];
    if (!joueurs) return rows;
    for (i = 0; i < joueurs.length; i++) {
      player = joueurs[i];
      if (!player) continue;
      id = player.id;
      pts = typeof scores[id] === "number" ? scores[id] : (typeof player.points === "number" ? player.points : 0);
      if (encoreEnJeu(player)) encore.push({ name: player.name, points: pts, id: id, elimine: false });
      else {
        idx = ordreElimination.indexOf(id);
        ordre = idx === -1 ? 0 : idx;
        partis.push({ name: player.name, points: pts, id: id, elimine: true, ordre: ordre });
      }
    }
    encore.sort(function (a, b) {
      if (b.points !== a.points) return b.points - a.points;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
    partis.sort(function (a, b) {
      if (b.ordre !== a.ordre) return b.ordre - a.ordre;
      if (b.points !== a.points) return b.points - a.points;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
    rows = encore.concat(partis);
    var place = 1;
    for (i = 0; i < rows.length; i++) {
      if (i > 0) {
        var avant = rows[i - 1];
        var ici = rows[i];
        var meme = avant.elimine === ici.elimine && (ici.elimine ? avant.ordre === ici.ordre : avant.points === ici.points);
        if (!meme) place = i + 1;
      }
      rows[i].place = place;
    }
    return rows;
  }

  function dernierSurvivant(joueurs) {
    var encore = restants(joueurs);
    if (encore.length === 1) return encore[0];
    return encore[0] || null;
  }

  function nomPublic(name, index, lang, sansPrenoms) {
    var propre = String(name || "").replace(/\s+/g, " ").trim();
    if (sansPrenoms) return (langOf(lang) === "en" ? "Player " : "Joueur ") + ((index || 0) + 1);
    return propre;
  }

  function textePartage(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var noms = typeof options.noms === "number" && isFinite(options.noms) ? Math.max(0, Math.floor(options.noms)) : 0;
    var nom = nomPublic(options.survivant, options.index || 0, lang, !!options.sansPrenoms);
    if (options.survie === true || (options.joueurs && survie(options.joueurs))) {
      if (lang === "en") {
        return noms + (noms === 1 ? " name before getting stuck" : " names before getting stuck");
      }
      return noms + (noms === 1 ? " nom avant de bloquer" : " noms avant de bloquer");
    }
    if (lang === "en") return "Last survivor: " + (nom || "Player 1");
    return "Dernier survivant : " + (nom || "Joueur 1");
  }

  function phraseElimination(nom, lang) {
    var who = String(nom || "").replace(/\s+/g, " ").trim();
    if (langOf(lang) === "en") return (who || "Player") + " is out.";
    return (who || "Joueur") + " est hors jeu.";
  }

  function phraseSuivant(nom, lettre, lang) {
    var who = String(nom || "").replace(/\s+/g, " ").trim();
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    if (langOf(lang) === "en") {
      if (!L) return "Your turn, " + who + ".";
      return "Your turn, " + who + ", a name starting with " + L + ".";
    }
    if (!L) return "À toi, " + who + ".";
    return "À toi, " + who + ", un nom qui commence par " + L + ".";
  }

  function annonceElimination(elimine, suivant, lettre, lang) {
    var bits = [phraseElimination(elimine, lang)];
    if (suivant) bits.push(phraseSuivant(suivant, lettre, lang));
    return bits.join(" ");
  }

  function texteFin(joueurs, lang) {
    if (survie(joueurs)) return langOf(lang) === "en" ? "Survival" : "Survie";
    return langOf(lang) === "en" ? "Elimination" : "Élimination";
  }

  function modeHistorique(joueurs, lang) {
    return texteFin(joueurs, lang);
  }

  function hint(joueurs, lang) {
    if (survie(joueurs)) {
      if (langOf(lang) === "en") {
        return "Usual points. Fifteen seconds to answer. Time's up, a pass, or two misses in a row ends the run.";
      }
      return "Points habituels. Quinze secondes pour répondre. Temps écoulé, une passe ou deux erreurs de suite : la survie s'arrête.";
    }
    if (langOf(lang) === "en") {
      return "Usual points. Fifteen seconds to answer. Time's up, a pass, or two misses in a row: you're out. Last player standing wins.";
    }
    return "Points habituels. Quinze secondes pour répondre. Temps écoulé, une passe ou deux erreurs de suite : hors jeu. Le dernier encore en jeu gagne.";
  }

  function etiquetteHorsJeu(lang) {
    return langOf(lang) === "en" ? "out" : "hors jeu";
  }

  return {
    TYPE_ID: TYPE_ID,
    DUREE: DUREE,
    ERREURS_SUITE: ERREURS_SUITE,
    MIN_JOUEURS: MIN_JOUEURS,
    actif: actif,
    fold: fold,
    estElimination: estElimination,
    estSurvie: estSurvie,
    estLancement: estLancement,
    survie: survie,
    encoreEnJeu: encoreEnJeu,
    restants: restants,
    prochainIndex: prochainIndex,
    partieFinie: partieFinie,
    noterErreur: noterErreur,
    resetErreurs: resetErreurs,
    doitEliminer: doitEliminer,
    rangs: rangs,
    dernierSurvivant: dernierSurvivant,
    textePartage: textePartage,
    phraseElimination: phraseElimination,
    phraseSuivant: phraseSuivant,
    annonceElimination: annonceElimination,
    texteFin: texteFin,
    modeHistorique: modeHistorique,
    hint: hint,
    etiquetteHorsJeu: etiquetteHorsJeu
  };
});

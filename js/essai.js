/* Manche d'essai guidée. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Essai = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLE = "rth-essai-vu";
  var TOURS = 3;

  function dejaVu(valeur) {
    return String(valeur || "") === "1";
  }

  function marquerVu() {
    return "1";
  }

  function habitue(etat) {
    etat = etat || {};
    if (etat.profils && etat.profils.length) return true;
    if (etat.parties && etat.parties.length) return true;
    if (etat.joueurs && etat.joueurs.length) return true;
    if (etat.partieSauvee) return true;
    return false;
  }

  function doitProposer(etat) {
    etat = etat || {};
    if (dejaVu(etat.vu)) return false;
    if (habitue(etat)) return false;
    return true;
  }

  function estPasser(phrase) {
    var folded = String(phrase || "").toLowerCase();
    if (typeof folded.normalize === "function") {
      folded = folded.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    folded = folded.replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    return folded === "passer" || folded === "passe" || folded === "skip" || folded === "pass";
  }

  function texteIntro(lang) {
    if (lang === "en") {
      return "Let's try a short Classic round, three turns. For example, Celine Dion: the next first name starts with D. Say a name, or say skip.";
    }
    return "On essaie une manche classique, trois tours. Par exemple, Céline Dion : le prochain prénom commence par D. Dis un nom, ou dis passer.";
  }

  function texteModes(lang) {
    if (lang === "en") {
      return "The modes are on the home screen: Classic, time attack, and the others.";
    }
    return "Les modes sont à l'accueil : Classique, contre-la-montre, et les autres.";
  }

  function etatVide() {
    return { tours: 0, lettre: "", noms: [], fini: false, passe: false };
  }

  function juger(etat, phrase, nomsApi) {
    var next = {
      tours: etat && etat.tours ? etat.tours : 0,
      lettre: etat && etat.lettre ? etat.lettre : "",
      noms: etat && etat.noms ? etat.noms.slice() : [],
      fini: !!(etat && etat.fini),
      passe: !!(etat && etat.passe)
    };
    var nom, info;
    if (next.fini) return { etat: next, action: "fini", raison: "deja" };
    if (estPasser(phrase)) {
      next.fini = true;
      next.passe = true;
      return { etat: next, action: "passer", raison: "passer" };
    }
    if (nomsApi && nomsApi.knownLabel && nomsApi.knownLabel(phrase)) nom = String(phrase || "").replace(/\s+/g, " ").trim();
    else nom = nomsApi && nomsApi.extractSpokenName ? (nomsApi.extractSpokenName(phrase) || phrase) : phrase;
    nom = String(nom || "").replace(/\s+/g, " ").trim();
    if (!nom || !nomsApi || !nomsApi.chainInfo || !nomsApi.chainInfo(nom)) {
      return { etat: next, action: "refuser", raison: "pas un nom" };
    }
    if (nomsApi.precedeDeHey && nomsApi.precedeDeHey(phrase)) {
      return { etat: next, action: "refuser", raison: "hey" };
    }
    if (!nomsApi.knownLabel || !nomsApi.knownLabel(nom)) {
      return { etat: next, action: "refuser", raison: "inconnu" };
    }
    if (next.lettre && nomsApi.firstNameMatches && !nomsApi.firstNameMatches(nom, next.lettre)) {
      return { etat: next, action: "refuser", raison: "lettre", nom: nom };
    }
    info = nomsApi.chainInfo(nom);
    next.noms.push(nomsApi.knownLabel(nom) || nom);
    next.tours += 1;
    next.lettre = info && info.letter ? info.letter : "";
    if (next.tours >= TOURS) next.fini = true;
    return { etat: next, action: "accepter", raison: "ok", nom: next.noms[next.noms.length - 1], lettre: next.lettre };
  }

  return {
    CLE: CLE,
    TOURS: TOURS,
    dejaVu: dejaVu,
    marquerVu: marquerVu,
    habitue: habitue,
    doitProposer: doitProposer,
    estPasser: estPasser,
    texteIntro: texteIntro,
    texteModes: texteModes,
    etatVide: etatVide,
    juger: juger
  };
});

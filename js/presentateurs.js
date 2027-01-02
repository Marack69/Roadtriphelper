/* Présentateurs de KeKun : choix gardé sur l'appareil. Aucun DOM, aucun réseau.
   Pixel lit ce module pour l'écran de choix. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kekun = root.Kekun || {};
  root.Kekun.presentateurs = api;
  root.Presentateurs = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var CLE = "kekun.presentateur";
  var DEFAUT = "claudia";

  var PRESENTATEURS = [
    { id: "claudia", nom: "Claudia", genre: "f" },
    { id: "max", nom: "Max", genre: "m" }
  ];

  /* Accords utilisés dans les phrases qui parlent du présentateur. */
  var ACCORDS = [
    ["prête", "prêt"],
    ["contente", "content"],
    ["heureuse", "heureux"],
    ["prêt(e)", "prêt"]
  ];

  function fiche(id) {
    var i;
    for (i = 0; i < PRESENTATEURS.length; i++) if (PRESENTATEURS[i].id === id) return PRESENTATEURS[i];
    return null;
  }

  function lire() {
    try {
      var v = root.localStorage && root.localStorage.getItem(CLE);
      if (v && fiche(v)) return v;
    } catch (error) { /* stockage indisponible */ }
    return DEFAUT;
  }

  /* Identifiant du présentateur courant : 'claudia' par défaut. */
  function courant() {
    return lire();
  }

  function courantFiche() {
    return fiche(lire()) || fiche(DEFAUT);
  }

  /* Définit le présentateur. Renvoie l'identifiant retenu (défaut si inconnu). */
  function definir(id) {
    var choisi = fiche(String(id == null ? "" : id)) ? String(id) : DEFAUT;
    try {
      if (root.localStorage) root.localStorage.setItem(CLE, choisi);
    } catch (error) { /* stockage indisponible */ }
    return choisi;
  }

  function liste() {
    return PRESENTATEURS.map(function (p) { return { id: p.id, nom: p.nom, genre: p.genre }; });
  }

  /* Adapte une phrase au présentateur : nom et accord du genre.
     « Claudia est prête » devient « Max est prêt ». Le texte d'origine reste inchangé ailleurs. */
  function accorder(texte, id) {
    var p = fiche(id || lire()) || fiche(DEFAUT);
    var t = String(texte == null ? "" : texte);
    if (p.id === "claudia") return t;
    /* L'accord passe par le point d'entrée unique de phrases.js quand il est là. */
    var Ph = root.Phrases;
    if (Ph && typeof Ph.dire === "function") return Ph.dire("accord-presentateur", { texte: t, presentateur: p.id });
    t = t.replace(/\bClaudia\b/g, p.nom);
    if (p.genre === "m") {
      var i;
      for (i = 0; i < ACCORDS.length; i++) {
        t = t.replace(new RegExp("\\b" + ACCORDS[i][0].replace(/[()]/g, "\\$&") + "\\b", "g"), ACCORDS[i][1]);
      }
    }
    return t;
  }

  return {
    CLE: CLE,
    DEFAUT: DEFAUT,
    courant: courant,
    courantFiche: courantFiche,
    definir: definir,
    liste: liste,
    accorder: accorder
  };
});

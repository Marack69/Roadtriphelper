/* Claudia : quelle expression, et quand elle a le droit de parler. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Claudia = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var EXPRESSIONS = {
    neutre: "etat-neutre",
    ecoute: "etat-ecoute",
    reflechit: "etat-reflechit",
    content: "etat-content",
    decu: "etat-decu",
    parle: "etat-parle"
  };

  function expressionClass(etat) {
    return EXPRESSIONS[etat] || EXPRESSIONS.neutre;
  }

  function shouldSayBonNom(count) {
    return count > 0 && count % 3 === 0;
  }

  function localLine(event, detail) {
    detail = detail || {};
    if (event === "debut") return "C'est parti.";
    if (event === "bon_nom") return detail.nom ? detail.nom + "." : "Oui.";
    if (event === "refus") return "Pas celui-là.";
    if (event === "au_suivant") return detail.joueur ? detail.joueur + "." : "";
    if (event === "fin") return "Fin de la partie.";
    return "";
  }

  function mapCommand(commande) {
    var table = {
      nouvelle_partie: "nouvelle",
      fin_partie: "fin",
      ajouter_joueur: "ajoute",
      explique: "explique",
      passer: "passe",
      repeter: "repete"
    };
    return table[commande] || "";
  }

  return {
    expressionClass: expressionClass,
    shouldSayBonNom: shouldSayBonNom,
    localLine: localLine,
    mapCommand: mapCommand
  };
});

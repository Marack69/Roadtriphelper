/* Musique de fond : quand la lancer, quand la couper. Sans lecture audio. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Musique = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var FICHIER = "assets/musique/fond-claudia-synthwave.ogg";
  var CLE = "rth-musique";
  /* 1 = le niveau du fichier, sans amplification. Le pic est déjà bas. */
  var VOLUME = 1;

  function souvenir(valeur) {
    return valeur !== "0";
  }

  function memoriser(actif) {
    return actif ? "1" : "0";
  }

  function niveau() {
    if (typeof VOLUME !== "number" || !(VOLUME > 0) || VOLUME > 1) return 1;
    return VOLUME;
  }

  function plan(etat) {
    etat = etat || {};
    var evenement = String(etat.evenement || "");
    var actif = etat.actif !== false;
    var enCours = !!etat.enCours;
    if (evenement === "chargement") return { action: "rien" };
    if (evenement === "commencer") {
      return actif ? { action: "jouer", boucle: true } : { action: "rien" };
    }
    if (evenement === "accueil") return { action: "arreter" };
    if (evenement === "interrupteur") {
      if (!actif) return { action: "arreter" };
      if (enCours) return { action: "jouer", boucle: true };
      return { action: "rien" };
    }
    return { action: "rien" };
  }

  return {
    FICHIER: FICHIER,
    CLE: CLE,
    VOLUME: VOLUME,
    souvenir: souvenir,
    memoriser: memoriser,
    niveau: niveau,
    plan: plan
  };
});

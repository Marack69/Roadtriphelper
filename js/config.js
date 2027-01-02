/* Adresse du relais Grok. Aucune clé dans le dépôt. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Config = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  return {
    RELAIS_URL: "https://jeu-des-noms-relais.marack.workers.dev",
    RAPPORT_URL: "https://ntfy.sh/rth-c55f69109864b479",
    NTFY: false,
    LIAISON_X_ACTIVE: false,
    LIAISON_FACEBOOK_ACTIVE: false,
    DELAIS: {
      graceUnMot: 420,
      gracePlusieurs: 160,
      apresVoix: 250,
      silenceCourt: 160,
      silenceVite: 90,
      grokMs: 8000,
      wikidataMs: 1600,
      baseNomsMs: 1500,
      paroleMin: 2500,
      paroleAttente: 2500,
      paroleBase: 2500,
      paroleDuree: 120,
      paroleParLettre: 120,
      paroleMax: 12000,
      arriveeParole: 1800,
      attenteBase: 8000,
      attentePas: 500,
      attentePlafond: 25000,
      relance1: 7000,
      relance2: 15000,
      relancePasse: 25000,
      animationMs: 420,
      recherchePill: 250
    }
  };
});

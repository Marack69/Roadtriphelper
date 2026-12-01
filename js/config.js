/* Adresse du relais Grok. Aucune clé dans le dépôt. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Config = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  return {
    RELAIS_URL: "https://jeu-des-noms-relais.marack.workers.dev"
  };
});

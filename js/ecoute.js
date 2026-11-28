/* Décide si l'écoute reprend après une coupure.
   Aucun DOM. Les essais simulent les codes d'erreur du navigateur. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.Ecoute = api;
  }
})(function () {
  "use strict";

  var TRANSIENT_MAX = 4;

  function planListenResume(state) {
    state = state || {};
    var code = state.code || "";
    var attempt = typeof state.attempt === "number" ? state.attempt : 0;
    if (state.speaking) {
      return { action: "hold", delay: 0, attempt: attempt, message: "" };
    }
    if (state.gotFinal) {
      return { action: "done", delay: 0, attempt: 0, message: "" };
    }
    if (code === "not-allowed" || code === "service-not-allowed") {
      return {
        action: "gesture",
        delay: 0,
        attempt: 0,
        message: "Le micro est bloqué. Touche l'écran pour réécouter, ou tape."
      };
    }
    if (code === "no-speech" || code === "ended" || code === "") {
      return { action: "again", delay: 280, attempt: 0, message: "" };
    }
    if (code === "network" || code === "aborted" || code === "audio-capture") {
      var next = attempt + 1;
      if (next > TRANSIENT_MAX) {
        var message = code === "network"
          ? "La reconnaissance a perdu le réseau. Touche l'écran pour réessayer, ou tape."
          : "Le micro ne répond pas. Touche l'écran pour réessayer, ou tape le nom.";
        return { action: "stop", delay: 0, attempt: next, message: message };
      }
      return {
        action: "again",
        delay: Math.min(3200, 350 * Math.pow(2, next - 1)),
        attempt: next,
        message: ""
      };
    }
    var unknown = attempt + 1;
    if (unknown > 2) {
      return {
        action: "stop",
        delay: 0,
        attempt: unknown,
        message: "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape."
      };
    }
    return { action: "again", delay: 600, attempt: unknown, message: "" };
  }

  return { planListenResume: planListenResume };
});

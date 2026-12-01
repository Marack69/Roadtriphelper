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
      if (typeof state.elapsed === "number" && state.elapsed >= 0 && state.elapsed < 500) {
        return { action: "again", delay: 280, attempt: attempt, message: "" };
      }
      return { action: "again", delay: 140, attempt: 0, message: "" };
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

  function readTranscript(results) {
    var finalText = "";
    var interim = "";
    if (!results) return { finalText: finalText, interim: interim };
    var n = typeof results.length === "number" ? results.length : 0;
    var i, row, alt, text;
    for (i = 0; i < n; i++) {
      row = results[i];
      if ((!row || typeof row !== "object") && typeof results.item === "function") row = results.item(i);
      if (!row) continue;
      alt = row[0];
      if ((!alt || typeof alt !== "object") && typeof row.item === "function") alt = row.item(0);
      text = alt && alt.transcript ? String(alt.transcript) : "";
      if (!text && row.transcript) text = String(row.transcript);
      if (row.isFinal) finalText += text;
      else interim += text;
    }
    return { finalText: finalText, interim: interim };
  }

  function takeInterim(interim) {
    return String(interim || "").replace(/\s+/g, " ").trim();
  }

  var INTERIM_STABLE_MS = 420;

  function interimReady(previous, next, elapsedMs) {
    var before = takeInterim(previous);
    var text = takeInterim(next);
    if (!text || text.length < 2) return false;
    if (text !== before) return false;
    return typeof elapsedMs === "number" && elapsedMs >= INTERIM_STABLE_MS;
  }

  return {
    planListenResume: planListenResume,
    readTranscript: readTranscript,
    takeInterim: takeInterim,
    INTERIM_STABLE_MS: INTERIM_STABLE_MS,
    interimReady: interimReady
  };
});

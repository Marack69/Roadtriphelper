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
  var PERMISSION_GAP = 30000;

  function embeddedBrowser(ua) {
    return /FB_IAB|FBAN|FBAV|Messenger|Instagram|\bLine\b|;\s*wv\)|WebView/i.test(String(ua || ""));
  }

  function isAndroid(ua) {
    return /Android/i.test(String(ua || ""));
  }

  function chromeIntent(href) {
    var bare = String(href || "").replace(/^https?:\/\//i, "");
    return "intent://" + bare + "#Intent;scheme=https;package=com.android.chrome;end";
  }

  function mayStartListen(state) {
    state = state || {};
    if (state.denied) return { ok: false, reason: "denied" };
    if (state.embedded && !state.gesture) return { ok: false, reason: "gesture" };
    if (state.embedded && state.lastAsk && typeof state.now === "number" && state.now - state.lastAsk < PERMISSION_GAP) {
      return { ok: false, reason: "debounce" };
    }
    return { ok: true, reason: "" };
  }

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
    if (state.denied || state.embedded) {
      return {
        action: "gesture",
        delay: 0,
        attempt: 0,
        deny: !!state.denied,
        message: "Ouvre dans Chrome pour utiliser la voix."
      };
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
      var court = typeof state.silenceCourt === "number" ? state.silenceCourt : 160;
      var vite = typeof state.silenceVite === "number" ? state.silenceVite : 90;
      if (typeof state.elapsed === "number" && state.elapsed >= 0 && state.elapsed < 500) {
        return { action: "again", delay: court, attempt: attempt, message: "" };
      }
      return { action: "again", delay: vite, attempt: 0, message: "" };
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

  function foldKey(text) {
    return takeInterim(text).toLowerCase()
      .replace(/[àâä]/g, "a").replace(/[éèêë]/g, "e").replace(/[ïî]/g, "i")
      .replace(/[ôö]/g, "o").replace(/[ùûü]/g, "u").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function wordCount(text) {
    var folded = foldKey(text);
    if (!folded) return 0;
    return folded.split(" ").length;
  }

  function graceFor(text, delais) {
    var one = delais && typeof delais.graceUnMot === "number" ? delais.graceUnMot : 420;
    var many = delais && typeof delais.gracePlusieurs === "number" ? delais.gracePlusieurs : 160;
    if (wordCount(text) <= 1) return one;
    return many;
  }

  function mergeUtterance(previous, next) {
    var prev = takeInterim(previous);
    var add = takeInterim(next);
    if (!add) return prev;
    if (!prev) return add;
    var pf = foldKey(prev);
    var af = foldKey(add);
    if (!af) return prev;
    if (af === pf) return prev.length >= add.length ? prev : add;
    if (af.indexOf(pf) === 0) return add;
    if (pf.indexOf(af) === 0) return prev;
    if (af.indexOf(pf) !== -1 && add.length > prev.length) return add;
    if (pf.indexOf(af) !== -1) return prev;
    return (prev + " " + add).replace(/\s+/g, " ").trim();
  }

  function noteFragment(state, text, now) {
    var prev = state && state.text ? state.text : "";
    var at = state && typeof state.at === "number" ? state.at : now;
    var merged = mergeUtterance(prev, text);
    var changed = foldKey(merged) !== foldKey(prev);
    return { text: merged, at: changed ? now : at };
  }

  function answerComplete(purpose, text, ask) {
    ask = ask || {};
    text = takeInterim(text);
    if (!text) return false;
    if (purpose === "nombre") return !!(ask.count && ask.count(text));
    if (purpose === "ajout" || purpose === "confirm") return !!(ask.yesNo && ask.yesNo(text));
    if (purpose === "joueur") return !!(ask.name && ask.name(text));
    return false;
  }

  function fragmentReady(state, now) {
    if (!state || !takeInterim(state.text)) return false;
    if (typeof now !== "number" || typeof state.at !== "number") return false;
    return now - state.at >= graceFor(state.text);
  }

  return {
    planListenResume: planListenResume,
    embeddedBrowser: embeddedBrowser,
    isAndroid: isAndroid,
    chromeIntent: chromeIntent,
    mayStartListen: mayStartListen,
    PERMISSION_GAP: PERMISSION_GAP,
    readTranscript: readTranscript,
    takeInterim: takeInterim,
    INTERIM_STABLE_MS: INTERIM_STABLE_MS,
    interimReady: interimReady,
    graceFor: graceFor,
    mergeUtterance: mergeUtterance,
    noteFragment: noteFragment,
    fragmentReady: fragmentReady,
    answerComplete: answerComplete
  };
});

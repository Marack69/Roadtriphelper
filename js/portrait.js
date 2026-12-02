/* Décide quel extrait du portrait vivant jouer. Sans DOM. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Portrait = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLIPS = ["idle", "arrivee", "depart", "bon", "refus", "taquin"];

  function planTurn(state) {
    state = state || {};
    if (!state.multi) return { clip: null, then: "idle", here: true, speak: true };
    if (state.mine) {
      if (!state.here) return { clip: "arrivee", then: "idle", here: true, speak: true };
      return { clip: null, then: "idle", here: true, speak: true };
    }
    if (state.here) return { clip: "depart", then: null, here: false, speak: false };
    return { clip: null, then: null, here: false, speak: false };
  }

  function planEvent(name, here) {
    if (name === "start") return { clip: "arrivee", then: "idle", here: true };
    if (name === "end") return { clip: "depart", then: null, here: false };
    if (!here && name !== "depart") return { clip: null, then: null, here: false };
    if (name === "bon" || name === "refus" || name === "taquin" || name === "idle") {
      return { clip: name, then: name === "idle" ? "idle" : "idle", here: true };
    }
    return { clip: null, then: null, here: !!here };
  }

  function hasChime(clip) {
    return clip === "arrivee" || clip === "depart";
  }

  function portraitPlacement(width, height) {
    var w = typeof width === "number" ? width : 0;
    var h = typeof height === "number" ? height : 0;
    var stack = w <= 700 || (h > w && w <= 900);
    return {
      flow: stack ? "stack" : "beside",
      position: "static",
      coversPhrase: false
    };
  }

  return {
    CLIPS: CLIPS,
    planTurn: planTurn,
    planEvent: planEvent,
    hasChime: hasChime,
    portraitPlacement: portraitPlacement
  };
});

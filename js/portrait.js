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

  /* Tenues des présentateurs. Mettre PORTRAITS_DISPONIBLES[présentateur].hockey à false si la tenue manque :
     la tenue de base sera utilisée sans requête vers le fichier manquant. */
  var TENUES = {
    claudia: { base: "assets/claudia/", hockey: "assets/claudia/hockey/" },
    max: { base: "assets/presentateur-max/", hockey: "assets/presentateur-max/hockey/" }
  };
  var PORTRAITS_DISPONIBLES = {
    claudia: { hockey: true },
    max: { hockey: true }
  };

  /* À remplir pour chaque clip livré. Noms possibles :
     "arrivee", "depart", "idle", "bon", "refus", "taquin".
     Exemple : ajouter "idle" dans max > hockey pour
     assets/presentateur-max/hockey/idle.mp4. */
  var CLIPS_DISPONIBLES = {
    claudia: {
      base: ["arrivee", "depart", "idle", "bon", "refus", "taquin"],
      hockey: ["arrivee", "depart", "idle", "bon", "refus", "taquin"]
    },
    max: {
      base: ["arrivee", "depart", "idle", "bon", "refus", "taquin"],
      hockey: ["arrivee", "depart", "idle", "bon", "refus", "taquin"]
    }
  };

  function tenue(id, theme, sansTheme) {
    id = id === "max" ? "max" : "claudia";
    var choix = theme === "hockey" && !sansTheme && PORTRAITS_DISPONIBLES[id].hockey ? "hockey" : "base";
    var dossier = TENUES[id][choix];
    return {
      tenue: choix,
      dossier: dossier,
      portrait: dossier + "portrait.jpg",
      clips: CLIPS_DISPONIBLES[id][choix]
    };
  }

  return {
    CLIPS: CLIPS,
    CLIPS_DISPONIBLES: CLIPS_DISPONIBLES,
    PORTRAITS_DISPONIBLES: PORTRAITS_DISPONIBLES,
    tenue: tenue,
    planTurn: planTurn,
    planEvent: planEvent,
    hasChime: hasChime,
    portraitPlacement: portraitPlacement
  };
});

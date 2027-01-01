/* Classique et Chaîne : la règle commune vit dans commun.js. Le lancement reste dans app.js. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};
  Kekun.modes.classique = {
    actif: function (typeId) {
      return !typeId || typeId === "chaine";
    }
  };
})(typeof window !== "undefined" ? window : this);

/* Pont des écrans : window.Kekun.ecrans, branché par app.js. */
(function (root) {
  "use strict";
  root.Kekun = root.Kekun || {};
  root.Kekun.ecrans = root.Kekun.ecrans || {};
  root.Kekun.ecrans.brancher = function (api) {
    root.Kekun.jeu = api;
  };
})(typeof window !== "undefined" ? window : this);

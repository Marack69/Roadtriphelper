/* Fiche « Comment jouer ». La parole de la fiche reste dans app.js. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  function montrerFiche(id, ensuite) {
    var $ = jeu().$;
    var panel = $("panel-comment");
    var texte = window.Modes && window.Modes.fiche ? window.Modes.fiche(id, jeu().langModes()) : "";
    jeu().setFicheModeId(id || "");
    if ($("comment-titre")) $("comment-titre").textContent = window.Modes ? window.Modes.nom(id, jeu().langModes()) : "";
    if ($("comment-texte")) $("comment-texte").textContent = texte;
    if (panel) panel.hidden = false;
    document.body.classList.add("fiche-ouverte");
    jeu().setPanelCommentSuite(typeof ensuite === "function" ? ensuite : null);
    jeu().parlerFiche(texte);
  }

  function cacherFiche() {
    var panel = jeu().$("panel-comment");
    if (panel) panel.hidden = true;
    document.body.classList.remove("fiche-ouverte");
    jeu().setFicheModeId("");
    jeu().setPanelCommentSuite(null);
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (error) {}
    }
  }

  Kekun.ecrans.aide = {
    montrerFiche: montrerFiche,
    cacherFiche: cacherFiche
  };
})(typeof window !== "undefined" ? window : this);

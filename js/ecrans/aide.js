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

  function montrerExplication() {
    var $ = jeu().$;
    var panel = $("panel-comment");
    var en = jeu().langModes && jeu().langModes() === "en";
    var texte = window.Phrases ? window.Phrases.t("rules") : "";
    jeu().setFicheModeId("");
    jeu().setPanelCommentSuite(null);
    if ($("comment-kicker")) $("comment-kicker").textContent = en ? "How to play" : "Comment jouer";
    if ($("comment-titre")) $("comment-titre").textContent = en ? "Explain the game" : "Explique-moi le jeu";
    if ($("comment-texte")) $("comment-texte").textContent = texte;
    if ($("btn-comment-passer")) $("btn-comment-passer").textContent = en ? "Got it" : "J'ai compris";
    if (panel) panel.hidden = false;
    document.body.classList.add("fiche-ouverte");
  }

  Kekun.ecrans.aide = {
    montrerFiche: montrerFiche,
    cacherFiche: cacherFiche,
    montrerExplication: montrerExplication
  };
})(typeof window !== "undefined" ? window : this);

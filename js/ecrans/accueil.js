/* Accueil et choix de mode. Affichage seulement. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  function langModes() {
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function peindreCarteMode(id) {
    var $ = jeu().$;
    var item = window.Modes && window.Modes.parId ? window.Modes.parId(id) : null;
    if (!item) return;
    var carte = $(item.bouton);
    if (!carte) return;
    var nom = carte.querySelector(".mode-carte-nom");
    var ligne = carte.querySelector(".mode-carte-ligne");
    if (nom) nom.textContent = window.Modes.nom(id, langModes());
    if (ligne) ligne.textContent = window.Modes.ligne(id, langModes());
  }

  function peindreEtatOption(idCase, idEtat) {
    var $ = jeu().$;
    var box = $(idCase);
    var etat = $(idEtat);
    var on = !!(box && box.checked);
    if (!etat) return;
    etat.textContent = window.Phrases ? window.Phrases.t(on ? "optionYes" : "optionNo") : (on ? "Oui" : "Non");
    etat.classList.toggle("is-on", on);
  }

  function peindreMenuModes() {
    var $ = jeu().$;
    var setup = jeu().setup();
    var game = jeu().game;
    var menu = $("menu-modes");
    var titre = $("menu-modes-titre");
    var actif = !!(setup || (game && game.started));
    var finie = !!(game && game.finished && !game.started);
    var ids, i, aides;
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("modesTitle") : "Modes";
    if (window.Modes && window.Modes.ids) {
      ids = window.Modes.ids();
      for (i = 0; i < ids.length; i++) peindreCarteMode(ids[i]);
    }
    aides = document.querySelectorAll(".mode-carte-aide");
    for (i = 0; i < aides.length; i++) {
      aides[i].textContent = window.Phrases ? window.Phrases.t("howToPlay") : "Comment jouer";
    }
    if ($("comment-kicker")) $("comment-kicker").textContent = window.Phrases ? window.Phrases.t("howToPlay") : "Comment jouer";
    if ($("btn-comment-ecouter")) $("btn-comment-ecouter").textContent = window.Phrases ? window.Phrases.t("listenCard") : "Écouter";
    if ($("btn-comment-passer")) $("btn-comment-passer").textContent = window.Phrases ? window.Phrases.t("skipCard") : "Passer";
    if (menu) menu.hidden = actif || finie || jeu().roomRole() === "guest" || jeu().pendingJoin();
    document.body.classList.toggle("accueil-modes", !!(menu && !menu.hidden));
    peindreEtatOption("sens-inverse", "sens-inverse-etat");
    peindreEtatOption("vote-passagers-opt", "vote-passagers-etat");
  }

  function peindreBoutonPartie() {
    var $ = jeu().$;
    var setup = jeu().setup();
    var game = jeu().game;
    var button = $("btn-new-game");
    if (!button) return;
    peindreMenuModes();
    var actif = !!(setup || (game && game.started));
    var finie = !!(game && game.finished && !game.started);
    button.hidden = actif || finie;
    if ($("btn-contre")) $("btn-contre").hidden = actif || finie;
    if ($("btn-categorie")) $("btn-categorie").hidden = actif || finie;
    if ($("btn-menu-defi-ami")) $("btn-menu-defi-ami").hidden = actif || finie;
    if ($("btn-defi-jour")) {
      $("btn-defi-jour").hidden = actif || finie;
    }
    if ($("btn-solo-claudia")) {
      $("btn-solo-claudia").hidden = actif || finie;
    }
    if ($("btn-elimination")) {
      $("btn-elimination").hidden = actif || finie;
    }
    if ($("btn-coop")) {
      $("btn-coop").hidden = actif || finie;
    }
    if ($("btn-equipes")) {
      $("btn-equipes").hidden = actif || finie;
    }
    if ($("btn-vrai-faux")) {
      $("btn-vrai-faux").hidden = actif || finie;
    }
    var fin = $("btn-terminer");
    if (fin) fin.hidden = !actif;
    var finir = $("btn-finir");
    if (finir) {
      finir.hidden = !(game && game.started);
      if (jeu().amisRole() === "invite") {
        finir.textContent = window.Phrases ? window.Phrases.t("boutonQuitterPartie") : "Quitter la partie";
      } else {
        finir.textContent = window.Phrases ? window.Phrases.t("boutonFin") : "Terminer";
      }
    }
  }

  function texteBulleAccueil() {
    return jeu().langUi() === "en" ? "Say a name, or a mode." : "Dis un nom, ou un mode.";
  }

  Kekun.ecrans.accueil = {
    langModes: langModes,
    peindreCarteMode: peindreCarteMode,
    peindreEtatOption: peindreEtatOption,
    peindreMenuModes: peindreMenuModes,
    peindreBoutonPartie: peindreBoutonPartie,
    texteBulleAccueil: texteBulleAccueil
  };
})(typeof window !== "undefined" ? window : this);

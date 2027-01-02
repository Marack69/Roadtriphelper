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
    if (titre) titre.textContent = langModes() === "en" ? "Other modes" : "Autres modes";
    peindreModeDuMois();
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
    if ($("btn-comment-passer")) $("btn-comment-passer").textContent = langModes() === "en" ? "Got it" : "J'ai compris";
    if (menu) menu.hidden = actif || finie || jeu().roomRole() === "guest" || jeu().pendingJoin();
    if (menu && menu.hidden) fermerAutresModes();
    document.body.classList.toggle("accueil-modes", !!(menu && !menu.hidden));
    peindreEtatOption("sens-inverse", "sens-inverse-etat");
    peindreEtatOption("vote-passagers-opt", "vote-passagers-etat");
    peindrePresentationClaudia();
    marquerModeSelectionne(modeSelectionne);
    cacherTranscriptVide();
  }

  var modeSelectionne = "";

  function peindreModeDuMois() {
    var en = langModes() === "en";
    var mois = window.Themes && window.Themes.lireMoisCourant
      ? window.Themes.lireMoisCourant()
      : { categorie: "hockey", mode: "classique", libelleFr: "Les joueurs de hockey valent double!", libelleEn: "Hockey players are worth double!", nomFr: "Hockey", nomEn: "Hockey" };
    var idMode = window.Themes && window.Themes.modeIdJeu ? window.Themes.modeIdJeu(mois.mode) : "chaine";
    var nomMode = window.Modes && window.Modes.nom ? window.Modes.nom(idMode, en ? "en" : "fr") : (en ? "Classic" : "Classique");
    var kicker = document.getElementById("mois-kicker");
    var badge = document.getElementById("mois-categorie-badge");
    var nomEl = document.getElementById("mois-mode-nom");
    var ligneEl = document.getElementById("mois-categorie-ligne");
    var btnJouer = document.getElementById("btn-mode-mois");
    var btnAutres = document.getElementById("btn-autres-modes");
    var btnFermer = document.getElementById("btn-autres-modes-fermer");
    var optTitre = document.getElementById("menu-options-titre");
    if (kicker) kicker.textContent = en ? "Mode of the month" : "Mode du mois";
    if (badge) badge.textContent = en ? (mois.nomEn || "Hockey") : (mois.nomFr || "Hockey");
    if (nomEl) nomEl.textContent = nomMode || (en ? "Classic" : "Classique");
    if (ligneEl) ligneEl.textContent = en ? mois.libelleEn : mois.libelleFr;
    if (btnJouer) btnJouer.textContent = en ? "Play" : "Jouer";
    if (btnAutres) btnAutres.textContent = en ? "Other modes…" : "Autres modes…";
    if (btnFermer) btnFermer.textContent = en ? "Close" : "Fermer";
    if (optTitre) optTitre.textContent = en ? "Options" : "Options";
  }

  function ouvrirAutresModes() {
    var panel = document.getElementById("panel-autres-modes");
    var btn = document.getElementById("btn-autres-modes");
    if (!panel) return;
    panel.hidden = false;
    if (btn) btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("autres-modes-ouvert");
    var fermer = document.getElementById("btn-autres-modes-fermer");
    if (fermer && typeof fermer.focus === "function") fermer.focus();
  }

  function fermerAutresModes() {
    var panel = document.getElementById("panel-autres-modes");
    var btn = document.getElementById("btn-autres-modes");
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("autres-modes-ouvert");
  }

  function peindrePresentationClaudia() {
    var el = document.getElementById("claudia-presentation");
    if (!el) return;
    el.textContent = langModes() === "en" ? "This is Claudia, the host of KeKun." : "Voici Claudia, l'animatrice de KeKun.";
  }

  function marquerModeSelectionne(id) {
    modeSelectionne = id || "";
    var cartes = document.querySelectorAll("#menu-modes .mode-carte[data-mode]");
    for (var i = 0; i < cartes.length; i++) {
      var carte = cartes[i];
      if (carte.classList.contains("mode-carte-option")) continue;
      var on = !!modeSelectionne && carte.getAttribute("data-mode") === modeSelectionne;
      carte.classList.toggle("is-selectionne", on);
      carte.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function cacherTranscriptVide() {
    var box = document.getElementById("enroll-transcript");
    if (!box) return;
    var texte = (box.textContent || "").replace(/\s+/g, " ").trim();
    var titre = document.getElementById("enroll-title");
    var prompt = titre ? (titre.textContent || "").replace(/\s+/g, " ").trim() : "";
    var vide = !texte || texte === "…" || texte === prompt || texte === prompt.replace(/\?$/, "");
    if (vide && !box.hidden) box.hidden = true;
  }

  function brancherAccueil() {
    var menu = document.getElementById("menu-modes");
    if (menu && !menu.getAttribute("data-edith")) {
      menu.setAttribute("data-edith", "1");
      menu.addEventListener("click", function (event) {
        var carte = event.target && event.target.closest ? event.target.closest(".mode-carte[data-mode]") : null;
        if (!carte || carte.classList.contains("mode-carte-option")) return;
        if (event.target.closest && event.target.closest(".mode-carte-aide")) return;
        marquerModeSelectionne(carte.getAttribute("data-mode"));
        fermerAutresModes();
      });
    }
    var btnAutres = document.getElementById("btn-autres-modes");
    if (btnAutres && !btnAutres.getAttribute("data-autres")) {
      btnAutres.setAttribute("data-autres", "1");
      btnAutres.addEventListener("click", ouvrirAutresModes);
    }
    var btnFermer = document.getElementById("btn-autres-modes-fermer");
    if (btnFermer && !btnFermer.getAttribute("data-autres")) {
      btnFermer.setAttribute("data-autres", "1");
      btnFermer.addEventListener("click", fermerAutresModes);
    }
    var panelAutres = document.getElementById("panel-autres-modes");
    if (panelAutres && !panelAutres.getAttribute("data-autres")) {
      panelAutres.setAttribute("data-autres", "1");
      panelAutres.addEventListener("click", function (event) {
        if (event.target === panelAutres) fermerAutresModes();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !panelAutres.hidden) fermerAutresModes();
      });
    }
    var transcript = document.getElementById("enroll-transcript");
    if (transcript && window.MutationObserver) {
      var obs = new MutationObserver(cacherTranscriptVide);
      obs.observe(transcript, { childList: true, characterData: true, subtree: true });
      var titre = document.getElementById("enroll-title");
      if (titre) obs.observe(titre, { childList: true, characterData: true, subtree: true });
    }
    cacherTranscriptVide();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brancherAccueil);
  else brancherAccueil();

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
    texteBulleAccueil: texteBulleAccueil,
    marquerModeSelectionne: marquerModeSelectionne,
    peindreModeDuMois: peindreModeDuMois,
    ouvrirAutresModes: ouvrirAutresModes,
    fermerAutresModes: fermerAutresModes
  };
})(typeof window !== "undefined" ? window : this);

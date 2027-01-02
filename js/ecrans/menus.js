/* Menus et libellés d'interface. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  function closeGameMenu() {
    var menu = jeu().$("game-menu");
    var btn = jeu().$("btn-menu");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function openConditions() {
    var panel = jeu().$("panel-conditions");
    if (!panel) return;
    panel.hidden = false;
    if (jeu().$("btn-conditions-fermer")) jeu().$("btn-conditions-fermer").focus();
  }

  function closeConditions() {
    var panel = jeu().$("panel-conditions");
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (jeu().$("btn-menu")) jeu().$("btn-menu").focus();
  }

  function applyChrome() {
    var $ = jeu().$;
    if (!window.Phrases) return;
    var map = {
      "site-name": "appTitle",
      "btn-reessayer": "retry",
      "btn-explain": "explain",
      "btn-explain-play": "repeatHelp",
      "btn-replay": "replay",
      "btn-invite": "invite",
      "btn-parties": "myGames",
      "btn-amis": "friends",
      "guest-send": "join",
      "guest-titre": "join",
      "guest-bienvenue": "welcomeTitle",
      "btn-about": "about",
      "btn-back-game": "backToGame",
      "btn-conditions": "terms",
      "conditions-titre": "terms",
      "conditions-passager": "termsPassenger",
      "conditions-voix": "termsVoice",
      "conditions-droits": "termsRights",
      "btn-conditions-fermer": "termsClose",
      "site-lede": "lede",
      "menu-players": "players",
      "menu-history": "history",
      "menu-commandes": "voiceCommands",
      "btn-reprendre": "reprendre",
      "btn-finir": "boutonFin",
      "pause-titre": "paused",
      "pause-consigne": "pauseHint",
      "found-kicker": "lastFound",
      "btn-test-connexion": "testConnexion",
      "btn-copy-journal": "copyReport",
      "btn-voir-journal": "seeDetails"
    };
    var id;
    for (id in map) if ($(id)) $(id).textContent = window.Phrases.t(map[id]);
    var nameLabel = document.querySelector("label[for='guest-name']");
    if (nameLabel) nameLabel.textContent = window.Phrases.t("yourName");
    var celeb = document.querySelector("label[for='celebrity']");
    if (celeb) celeb.textContent = window.Phrases.t("orFullName");
    var phone = document.querySelector("label[for='phone-name']");
    if (phone) phone.textContent = window.Phrases.t("orFullName");
    var talk = document.querySelector("label[for='claudia-parle']");
    if (talk) talk.lastChild.nodeValue = " " + window.Phrases.t("claudiaTalks");
    var sound = document.querySelector("label[for='claudia-son']");
    if (sound) sound.lastChild.nodeValue = " " + window.Phrases.t("claudiaSound");
    var fond = document.querySelector("label[for='musique-fond']");
    if (fond) fond.lastChild.nodeValue = " " + window.Phrases.t("backgroundMusic");
    if ($("sens-inverse-note")) $("sens-inverse-note").textContent = window.Phrases.t("optionsInMenu");
    jeu().peindreMenuModes();
    if ($("recherche-label")) $("recherche-label").textContent = window.Phrases.t("soundSearch");
    if ($("recherche-note")) $("recherche-note").textContent = window.Phrases.t("soundHint");
    document.documentElement.lang = window.Phrases.lang() === "en" ? "en-CA" : "fr-CA";
    jeu().peindreCommandes();
    var title = window.Phrases.t("appTitle");
    var og = document.querySelector('meta[property="og:title"]');
    var apple = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (og) og.setAttribute("content", title);
    if (apple) apple.setAttribute("content", title);
    var fr = $("btn-lang-fr");
    var en = $("btn-lang-en");
    var english = window.Phrases.lang() === "en";
    if (fr) {
      fr.classList.toggle("lang-on", !english);
      fr.setAttribute("aria-pressed", !english ? "true" : "false");
    }
    if (en) {
      en.classList.toggle("lang-on", english);
      en.setAttribute("aria-pressed", english ? "true" : "false");
    }
    jeu().updateTitle();
    jeu().peindreBoutonPartie();
  }

  function anglais() {
    return !!(window.Phrases && window.Phrases.lang() === "en");
  }

  function montrerAvisInvite(texte) {
    var avis = jeu().$("invite-avis");
    if (!avis) return;
    avis.hidden = !texte;
    avis.textContent = texte || "";
  }

  function brancherCorrectifsMenu() {
    var $ = jeu().$;
    ["btn-explain", "btn-explain-play"].forEach(function (id) {
      if (!$(id)) return;
      $(id).addEventListener("click", function () {
        closeGameMenu();
        if (Kekun.ecrans.aide && Kekun.ecrans.aide.montrerExplication) Kekun.ecrans.aide.montrerExplication();
      });
    });
    if ($("btn-fin-oui")) $("btn-fin-oui").addEventListener("click", function () {
      closeGameMenu();
    });
    if ($("btn-invite")) $("btn-invite").addEventListener("click", function () {
      montrerAvisInvite("");
      var essais = 0;
      var timer = setInterval(function () {
        essais += 1;
        var lien = $("room-link");
        var url = lien && (lien.href || lien.textContent || "");
        if (url && url.indexOf("http") === 0) {
          clearInterval(timer);
          function copieSecours() {
            var zone = document.createElement("textarea");
            zone.value = url;
            zone.setAttribute("readonly", "");
            zone.style.position = "fixed";
            zone.style.left = "-9999px";
            document.body.appendChild(zone);
            zone.select();
            var ok = false;
            try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
            document.body.removeChild(zone);
            montrerAvisInvite(ok ? (anglais() ? "Link copied" : "Lien copié") : (anglais() ? "Invitation link: " + url : "Lien d'invitation : " + url));
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
              montrerAvisInvite(anglais() ? "Link copied" : "Lien copié");
            }, copieSecours);
          } else {
            copieSecours();
          }
          return;
        }
        if (essais > 40) clearInterval(timer);
      }, 150);
    });
    function revenirAccueil() {
      var propos = $("panel-propos");
      if (!propos || propos.hidden) return;
      if ($("btn-back-game")) $("btn-back-game").click();
      else {
        propos.hidden = true;
        if ($("panel-jeu")) $("panel-jeu").hidden = false;
      }
      try { sessionStorage.removeItem("banc-tesla-onglet"); } catch (error) {}
    }
    window.addEventListener("load", function () { setTimeout(revenirAccueil, 0); });
    window.addEventListener("pageshow", function () { setTimeout(revenirAccueil, 0); });
  }

  if (document.readyState === "complete") brancherCorrectifsMenu();
  else window.addEventListener("load", brancherCorrectifsMenu);

  Kekun.ecrans.menus = {
    closeGameMenu: closeGameMenu,
    openConditions: openConditions,
    closeConditions: closeConditions,
    applyChrome: applyChrome
  };
})(typeof window !== "undefined" ? window : this);

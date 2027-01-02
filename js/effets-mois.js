/* Effets de la catégorie du mois : rondelle et lumière de but, petite corne de but.
   Ne bloque ni le jeu ni la voix. Respecte prefers-reduced-motion et le réglage du son de Claudia. */
(function (root) {
  "use strict";
  if (typeof window === "undefined" || root !== window) return;

  var DUREE_MS = 900;
  var minuteur = 0;
  var contexte = null;

  function mouvementReduit() {
    try {
      return !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function sonPermis() {
    try {
      if (root.Stockage && typeof root.Stockage.claudiaSon === "function") return !!root.Stockage.claudiaSon();
      return root.localStorage.getItem("rth-claudia-son") !== "0";
    } catch (error) {
      return true;
    }
  }

  /* Corne de but brève (deux tons), moins d'une seconde, volume modéré. */
  function corne() {
    if (!sonPermis()) return false;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!contexte) contexte = new AC();
      if (contexte.state === "suspended" && contexte.resume) contexte.resume();
      var t = contexte.currentTime;
      var maitre = contexte.createGain();
      maitre.gain.setValueAtTime(0.0001, t);
      maitre.gain.exponentialRampToValueAtTime(0.08, t + 0.04);
      maitre.gain.setValueAtTime(0.08, t + 0.55);
      maitre.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      maitre.connect(contexte.destination);
      var tons = [233.08, 293.66, 349.23];
      var i, osc;
      for (i = 0; i < tons.length; i++) {
        osc = contexte.createOscillator();
        osc.type = i === 2 ? "triangle" : "sawtooth";
        osc.frequency.setValueAtTime(tons[i], t);
        osc.connect(maitre);
        osc.start(t);
        osc.stop(t + 0.88);
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function celebrer(options) {
    options = options || {};
    var doc = root.document;
    if (!doc || !doc.body) return false;
    var ancien = doc.getElementById("effet-mois");
    if (ancien && ancien.parentNode) ancien.parentNode.removeChild(ancien);
    if (minuteur) root.clearTimeout(minuteur);
    var reduit = mouvementReduit();
    var boite = doc.createElement("div");
    boite.id = "effet-mois";
    boite.className = "effet-mois" + (reduit ? " effet-mois-reduit" : "");
    boite.setAttribute("aria-hidden", "true");
    var lumiere = doc.createElement("span");
    lumiere.className = "effet-mois-lumiere";
    boite.appendChild(lumiere);
    if (!reduit) {
      var rondelle = doc.createElement("span");
      rondelle.className = "effet-mois-rondelle";
      boite.appendChild(rondelle);
    }
    doc.body.appendChild(boite);
    minuteur = root.setTimeout(function () {
      minuteur = 0;
      if (boite.parentNode) boite.parentNode.removeChild(boite);
    }, reduit ? 700 : DUREE_MS + 100);
    if (options.son !== false) corne();
    return true;
  }

  /* « J'ai entendu : … » : le texte de départ de la page passe par phrases.js, FR et EN. */
  function prefixes() {
    var P = root.Phrases;
    if (!P || typeof P.t !== "function") return null;
    return { fr: (P.dire ? P.dire("entendu", { texte: "", langue: "fr" }) : P.t("heard", { texte: "" }, "fr")), en: (P.dire ? P.dire("entendu", { texte: "", langue: "en" }) : P.t("heard", { texte: "" }, "en")) };
  }

  function traduireEntendu() {
    var ligne = root.document.getElementById("heard-line");
    var p = prefixes();
    if (!ligne || !p) return false;
    var texte = String(ligne.textContent || "").replace(/\s+/g, " ").trim();
    var lang = root.Phrases.lang && root.Phrases.lang() === "en" ? "en" : "fr";
    var suite = null;
    if (texte.indexOf(p.fr) === 0) suite = texte.slice(p.fr.length).trim();
    else if (texte.indexOf(p.en) === 0) suite = texte.slice(p.en.length).trim();
    /* Texte de départ neutre (« … ») ou vide : on pose le préfixe dans la langue courante. */
    if (suite === null && (texte === "" || texte === "…" || texte === "...")) suite = "";
    if (suite === null) return false;
    ligne.textContent = (root.Phrases.dire ? root.Phrases.dire("entendu", { texte: suite || "…", langue: lang }) : root.Phrases.t("heard", { texte: suite || "…" }, lang));
    return true;
  }

  function demarrer() {
    traduireEntendu();
    var ids = ["btn-lang-fr", "btn-lang-en"];
    var i, b;
    for (i = 0; i < ids.length; i++) {
      b = root.document.getElementById(ids[i]);
      if (b) b.addEventListener("click", function () { root.setTimeout(traduireEntendu, 0); });
    }
  }

  /* Après le choix de langue au démarrage (app.js), pour afficher la bonne langue. */
  function demarrerApres() { root.setTimeout(demarrer, 0); }
  if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", demarrerApres);
  else demarrerApres();

  root.Kekun = root.Kekun || {};
  root.Kekun.effetsMois = { celebrer: celebrer, corne: corne, sonPermis: sonPermis, traduireEntendu: traduireEntendu };
})(typeof window !== "undefined" ? window : this);

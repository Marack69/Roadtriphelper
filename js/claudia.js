/* Claudia : quelle expression, et quand elle a le droit de parler. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Claudia = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var EXPRESSIONS = {
    neutre: "etat-neutre",
    ecoute: "etat-ecoute",
    reflechit: "etat-reflechit",
    content: "etat-content",
    decu: "etat-decu",
    taquin: "etat-taquin",
    surprise: "etat-surprise",
    parle: "etat-parle"
  };

  function expressionClass(etat) {
    return EXPRESSIONS[etat] || EXPRESSIONS.neutre;
  }

  function shouldSayBonNom(count) {
    return count > 0 && count % 3 === 0;
  }

  function foldPhrase(text) {
    var value = String(text || "")
      .replace(/\u0153/g, "oe")
      .replace(/\u00e6/g, "ae");
    if (typeof value.normalize === "function") {
      value = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  var CUE_BITS = ["la lettre", "on commence", "au tour", "a toi", "c est parti", "je cherche", "fin de la partie"];

  function noteSaid(list, text, now) {
    var next = [];
    var i;
    list = list || [];
    for (i = 0; i < list.length; i++) {
      if (now - list[i].at <= 10000) next.push(list[i]);
    }
    var folded = foldPhrase(text);
    if (folded) next.push({ text: folded, at: now });
    return next;
  }

  function wordShare(heard, said) {
    var hw = heard.split(" ").filter(Boolean);
    var sw = {};
    var parts = said.split(" ");
    var i, n = 0;
    for (i = 0; i < parts.length; i++) sw[parts[i]] = 1;
    if (!hw.length) return 0;
    for (i = 0; i < hw.length; i++) if (sw[hw[i]]) n++;
    return n / hw.length;
  }

  function isEcho(list, heard, now) {
    var h = foldPhrase(heard);
    var i;
    if (!h) return false;
    for (i = 0; i < CUE_BITS.length; i++) {
      if (h.indexOf(CUE_BITS[i]) !== -1) return true;
    }
    var chunks = String(heard || "").split(/[.!?]/);
    var filled = 0;
    for (i = 0; i < chunks.length; i++) if (chunks[i].replace(/\s+/g, "")) filled++;
    if (filled > 1) return true;
    list = list || [];
    now = typeof now === "number" ? now : 0;
    for (i = 0; i < list.length; i++) {
      if (now - list[i].at > 10000) continue;
      if (!list[i].text) continue;
      if (h.indexOf(list[i].text) !== -1) return true;
      if (h.split(" ").length >= 4 && wordShare(h, list[i].text) >= 0.6) return true;
    }
    return false;
  }

  function planAfterSpeech(state) {
    state = state || {};
    var elapsed = typeof state.elapsed === "number" ? state.elapsed : 0;
    var budget = typeof state.budget === "number" ? state.budget : 900;
    if (!state.ended && elapsed < budget) return { action: "wait", delay: 0 };
    return { action: "listen", delay: state.ended ? 250 : 0 };
  }

  function speechBudget(text) {
    return Math.min(20000, Math.max(900, 400 + String(text || "").length * 70));
  }

  function localLine(event, detail) {
    detail = detail || {};
    if (event === "debut") {
      if (detail.joueur && detail.lettre) return detail.joueur + ", la lettre " + detail.lettre + ".";
      return detail.joueur ? detail.joueur + "." : "";
    }
    if (event === "bon_nom") return detail.nom ? detail.nom + "." : "Oui.";
    if (event === "refus") return "Pas celui-là.";
    if (event === "au_suivant") return detail.joueur ? detail.joueur + "." : "";
    if (event === "fin") return "Fin de la partie.";
    return "";
  }

  function mapCommand(commande) {
    var table = {
      nouvelle_partie: "nouvelle",
      fin_partie: "fin",
      ajouter_joueur: "ajoute",
      explique: "explique",
      passer: "passe",
      repeter: "repete"
    };
    return table[commande] || "";
  }

  return {
    expressionClass: expressionClass,
    shouldSayBonNom: shouldSayBonNom,
    localLine: localLine,
    noteSaid: noteSaid,
    isEcho: isEcho,
    planAfterSpeech: planAfterSpeech,
    speechBudget: speechBudget,
    mapCommand: mapCommand
  };
});

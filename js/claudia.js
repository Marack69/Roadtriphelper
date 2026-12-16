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

  function libellePartie(state) {
    state = state || {};
    if (state.started) return "terminer";
    return "commencer";
  }

  function suiteNouvelle(started) {
    return started ? "terminer" : "ignorer";
  }

  function phraseDeFin(phrase) {
    var f = foldPhrase(phrase);
    return f.indexOf("nouvelle partie") !== -1 || f.indexOf("new game") !== -1 || f.indexOf("terminer la partie") !== -1 || f.indexOf("fin de la partie") !== -1 || f.indexOf("finir la partie") !== -1;
  }

  function decisionNouvelle(phrase, enPartie) {
    if (phraseDeFin(phrase) && enPartie) return "terminer";
    return "ignorer";
  }

  function planBoutons(etat) {
    etat = etat || {};
    var actif = !!(etat.inscription || etat.enPartie);
    return { commencer: !actif, fin: actif };
  }

  function suiteConfirmationFin(choix, ms) {
    if (choix === "oui") return { action: "terminer" };
    if (choix === "non") return { action: "annuler" };
    if (typeof ms === "number" && ms >= 6000) return { action: "annuler" };
    return { action: "confirmer" };
  }

  function direBonNom(doubled) {
    return !!doubled;
  }

  function planDouble(state) {
    state = state || {};
    if (state.reduit) return { animer: false, son: false, duree: 0, bloque: false };
    return { animer: true, son: state.son !== false, duree: 2000, bloque: false };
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

  var CUE_BITS = ["la lettre", "un nom en", "on commence", "au tour", "a toi", "c est parti", "je cherche", "fin de la partie", "qui ca", "plus de details"];

  function echoApresParole(list, texte, now, issue) {
    if (issue !== "jouee") return { list: list || [], noter: false };
    return { list: noteSaid(list, texte, now), noter: true };
  }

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

  function estEchoFin(heard, said, dt) {
    var h = foldPhrase(heard);
    var s = foldPhrase(said);
    if (!h || !s || h.length < 2) return false;
    if (h === s) return true;
    if (typeof dt === "number" && dt < 700 && s.length > h.length && h.length >= 4 && s.slice(s.length - h.length) === h) return true;
    return false;
  }

  function isEcho(list, heard, now) {
    var h = foldPhrase(heard);
    var i;
    if (!h || h.length < 2) return false;
    list = list || [];
    now = typeof now === "number" ? now : 0;
    for (i = 0; i < list.length; i++) {
      if (now - list[i].at > 10000) continue;
      if (!list[i].text) continue;
      if (estEchoFin(h, list[i].text, now - list[i].at)) return true;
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

  function dureeParole(text, options) {
    options = options || {};
    var base = typeof options.base === "number" ? options.base : 1200;
    var par = typeof options.par === "number" ? options.par : 90;
    var plafond = typeof options.plafond === "number" ? options.plafond : 8000;
    var n = String(text || "").length;
    var duree = base + n * par;
    if (duree > plafond) return plafond;
    if (duree < base) return base;
    return duree;
  }

  function speechGuard(text, delais) {
    var d = delais || {};
    var wait = typeof d.paroleAttente === "number" ? d.paroleAttente : 2500;
    var base = typeof d.paroleBase === "number" ? d.paroleBase : (typeof d.paroleMin === "number" ? d.paroleMin : 2500);
    var per = typeof d.paroleDuree === "number" ? d.paroleDuree : (typeof d.paroleParLettre === "number" ? d.paroleParLettre : 120);
    var max = typeof d.paroleMax === "number" ? d.paroleMax : 12000;
    var hard = Math.min(max, base + String(text || "").length * per);
    return { wait: wait, hard: hard };
  }

  function speechBudget(text, delais) {
    return speechGuard(text, delais).hard;
  }

  function finEstimee(state) {
    state = state || {};
    return { annuler: !state.suite, calme: 250, repli: true };
  }

  function calmeApresAnnulation(maintenant, annuleA, delai) {
    var d = typeof delai === "number" ? delai : 250;
    var depuis = typeof annuleA === "number" ? annuleA : 0;
    if (!depuis) return 0;
    var reste = depuis + d - (typeof maintenant === "number" ? maintenant : 0);
    return reste > 0 ? reste : 0;
  }

  function paroleSuivante(state) {
    state = state || {};
    var attente = calmeApresAnnulation(state.maintenant, state.annuleA, state.calme);
    return { parler: true, attente: attente, annulee: false };
  }

  function speechCut(state) {
    state = state || {};
    var wait = typeof state.wait === "number" ? state.wait : 2500;
    var hard = typeof state.hard === "number" ? state.hard : 12000;
    if (!state.began) {
      if ((state.sinceSpeak || 0) >= wait) return { cut: true, cancel: false, why: "attente" };
      return { cut: false, cancel: false, why: "" };
    }
    if ((state.sinceStart || 0) >= hard) return { cut: true, cancel: true, why: "plafond" };
    return { cut: false, cancel: false, why: "" };
  }

  var LIGNES = {
    tour: [
      "{prenom}, un nom en {lettre} !",
      "{prenom}, trouve en {lettre} !",
      "{prenom}, la lettre {lettre} !",
      "À toi {prenom}, en {lettre} !",
      "{prenom}, cherche en {lettre} !"
    ],
    relance: [
      "Allez {prenom}, un nom en {lettre} !",
      "{prenom}, je t'écoute !",
      "Un nom en {lettre}, {prenom} !",
      "{prenom}, lance-toi !",
      "Allez, la lettre {lettre} !"
    ],
    taquin: [
      "{prenom}, toujours rien ?",
      "Réveille-toi, {prenom} !",
      "Un effort, {prenom} !",
      "{prenom}, un indice ?",
      "On attend, {prenom} !"
    ],
    passe: [
      "{prenom}, on passe ?",
      "Je passe ton tour !",
      "Tour suivant, {prenom} !",
      "On saute, {prenom} !",
      "Pas grave, on passe !"
    ],
    bon: [
      "Oui, super nom !",
      "Bravo, j'adore !",
      "Excellent, continue !",
      "Beau nom, bravo !",
      "Oui, bien joué !"
    ],
    refus: [
      "Pas celui-là !",
      "Hmm, réessaie !",
      "Non, un autre !",
      "Presque, encore !",
      "Raté, recommence !"
    ]
  };

  function fillLine(template, vars) {
    vars = vars || {};
    var prenom = vars.prenom || vars.name || "";
    var lettre = vars.lettre || vars.letter || "";
    return String(template || "")
      .replace(/\{prenom\}/g, prenom)
      .replace(/\{name\}/g, prenom)
      .replace(/\{lettre\}/g, lettre)
      .replace(/\{letter\}/g, lettre)
      .replace(/\s+/g, " ")
      .trim();
  }

  function bank(kind) {
    var P = typeof globalThis !== "undefined" ? globalThis.Phrases : null;
    if (P && P.lines) {
      var list = P.lines(kind);
      if (list && list.length) return list;
    }
    return LIGNES[kind] || LIGNES.tour;
  }

  function wordCountLine(text) {
    var bits = String(text || "").split(/\s+/);
    var n = 0;
    var i;
    for (i = 0; i < bits.length; i++) if (bits[i]) n++;
    return n;
  }

  function demandeLettre(modele) {
    return /\{lettre\}|\{letter\}/.test(String(modele || ""));
  }

  function nextLine(kind, cursor, vars) {
    var list = bank(kind);
    cursor = cursor || {};
    vars = vars || {};
    var lettre = vars.lettre || vars.letter || "";
    var start = typeof cursor[kind] === "number" ? cursor[kind] : 0;
    var i, line, modele, idx;
    var repli = "";
    for (i = 0; i < list.length; i++) {
      idx = (start + i) % list.length;
      modele = list[idx];
      if (!lettre && demandeLettre(modele)) continue;
      line = fillLine(modele, vars);
      if (!repli) repli = line;
      if (wordCountLine(line) <= 8 && line !== cursor.last) {
        cursor[kind] = (idx + 1) % list.length;
        cursor.last = line;
        return line;
      }
    }
    if (!repli) repli = fillLine(list[0], vars);
    cursor.last = repli;
    return repli;
  }

  function nudgeDue(elapsed, stage, delais) {
    var d = delais || { relance1: 7000, relance2: 15000, relancePasse: 25000 };
    if (stage < 1 && elapsed >= d.relance1) return { stage: 1, kind: "relance" };
    if (stage < 2 && elapsed >= d.relance2) return { stage: 2, kind: "taquin" };
    if (stage < 3 && elapsed >= d.relancePasse) return { stage: 3, kind: "passe" };
    return null;
  }

  function nudgeAllowed(state) {
    state = state || {};
    if (state.searching || state.speaking || state.heard || state.sonRecent) return false;
    return true;
  }

  function quiDecision(data) {
    var choix = data && data.choix ? data.choix : [];
    if (!data || data.erreur) return { action: "repli" };
    if (choix.length === 1 && typeof choix[0].confiance === "number" && choix[0].confiance >= 0.85) {
      return { action: "accepter", nom: choix[0].nom, confiance: choix[0].confiance };
    }
    return { action: "refus" };
  }

  function refusLettre(lettre) {
    var L = String(lettre || "").replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 1).toUpperCase();
    var en = typeof globalThis !== "undefined" && globalThis.Phrases && globalThis.Phrases.lang && globalThis.Phrases.lang() === "en";
    if (!L) return en ? "Not that one, try again." : "Pas celui-là, essaie encore.";
    return en ? "Not that one, a name with " + L + "!" : "Pas celui-là, un nom en " + L + " !";
  }

  function quiApres() {
    return { action: "refus", phrase: refusLettre("") };
  }

  function localLine(event, detail) {
    detail = detail || {};
    var P = typeof globalThis !== "undefined" ? globalThis.Phrases : null;
    var en = P && P.lang && P.lang() === "en";
    if (event === "debut") {
      if (detail.joueur && detail.lettre) {
        if (en) return P.t("localLineDebut", { prenom: detail.joueur, lettre: detail.lettre });
        return detail.joueur + ", la lettre " + detail.lettre + ".";
      }
      return detail.joueur ? detail.joueur + "." : "";
    }
    if (event === "bon_nom") {
      if (en) return detail.nom ? P.t("localLineBon", { nom: detail.nom }) : P.t("localLineYes");
      return detail.nom ? detail.nom + "." : "Oui.";
    }
    if (event === "refus") return en ? P.t("localLineRefus") : "Pas celui-là.";
    if (event === "au_suivant") return detail.joueur ? detail.joueur + "." : "";
    if (event === "fin") return en ? P.t("localLineFin") : "Fin de la partie.";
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
    libellePartie: libellePartie,
    suiteNouvelle: suiteNouvelle,
    decisionNouvelle: decisionNouvelle,
    phraseDeFin: phraseDeFin,
    planBoutons: planBoutons,
    suiteConfirmationFin: suiteConfirmationFin,
    estEchoFin: estEchoFin,
    direBonNom: direBonNom,
    planDouble: planDouble,
    localLine: localLine,
    noteSaid: noteSaid,
    echoApresParole: echoApresParole,
    isEcho: isEcho,
    planAfterSpeech: planAfterSpeech,
    speechBudget: speechBudget,
    speechGuard: speechGuard,
    dureeParole: dureeParole,
    finEstimee: finEstimee,
    calmeApresAnnulation: calmeApresAnnulation,
    paroleSuivante: paroleSuivante,
    speechCut: speechCut,
    mapCommand: mapCommand,
    nextLine: nextLine,
    nudgeDue: nudgeDue,
    nudgeAllowed: nudgeAllowed,
    quiDecision: quiDecision,
    quiApres: quiApres,
    refusLettre: refusLettre,
    LIGNES: LIGNES
  };
});

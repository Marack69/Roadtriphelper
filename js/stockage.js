/* Stockage local du jeu : mêmes clés, même format. Aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kekun = root.Kekun || {};
  root.Kekun.stockage = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLES = {
    journal: "banc-tesla-journal-v1",
    jeu: "banc-tesla-jeu-v1",
    onglet: "banc-tesla-onglet",
    personnes: "banc-tesla-personnes-v1",
    defiAmi: "rth-defi-ami",
    traces: "rth-traces-v1",
    joueurs: "rth-derniers-joueurs",
    amiCode: "rth-ami-code",
    recherche: "rth-recherche-mode",
    hote: "rth-host",
    invite: "rth-guest",
    ecoute: "rth-ecoute-mode",
    microFlux: "rth-micro-flux",
    tracesCompletes: "rth-traces-completes",
    sessionTraces: "rth-session-traces",
    explication: "rth-explication",
    sensInverse: "rth-sens-inverse",
    bip: "rth-bip",
    claudiaParle: "rth-claudia-parle",
    claudiaSon: "rth-claudia-son",
    langue: "rth-langue",
    courtier: "rth-courtier"
  };

  var personMemory = {};

  function magasinLocal() {
    try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (error) { return null; }
  }

  function magasinSession() {
    try { return typeof sessionStorage !== "undefined" ? sessionStorage : null; } catch (error) { return null; }
  }

  function lireLocal(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }

  function ecrireLocal(key, value) {
    try { localStorage.setItem(key, value); } catch (error) {}
  }

  function retirerLocal(key) {
    try { localStorage.removeItem(key); } catch (error) {}
  }

  function lireSessionBrut(key) {
    try { return sessionStorage.getItem(key); } catch (error) { return null; }
  }

  function ecrireSessionBrut(key, value) {
    try { sessionStorage.setItem(key, value); } catch (error) {}
  }

  function retirerSession(key) {
    try { sessionStorage.removeItem(key); } catch (error) {}
  }

  function lireSession(key) {
    try {
      var raw = sessionStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function ecrireSession(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  }

  function cachePersonnes() {
    var cap = 160;
    function read() {
      try {
        var raw = localStorage.getItem(CLES.personnes);
        if (!raw) return personMemory;
        var data = JSON.parse(raw);
        if (!data || typeof data !== "object") return personMemory;
        return data;
      } catch (error) {
        return personMemory;
      }
    }
    function write(data) {
      personMemory = data;
      try {
        localStorage.setItem(CLES.personnes, JSON.stringify(data));
      } catch (error) {}
    }
    return {
      get: function (key) {
        var data = read();
        return data[key] || null;
      },
      set: function (key, value) {
        var data = read();
        data[key] = value;
        var keys = [];
        var name;
        for (name in data) {
          if (Object.prototype.hasOwnProperty.call(data, name)) keys.push(name);
        }
        if (keys.length > cap) {
          keys.sort(function (a, b) { return (data[a].until || 0) - (data[b].until || 0); });
          var drop = keys.length - cap;
          var i;
          for (i = 0; i < drop; i++) delete data[keys[i]];
        }
        write(data);
      }
    };
  }

  function lireJoueurs() {
    var noms = [];
    var i;
    try {
      var brut = JSON.parse(localStorage.getItem(CLES.joueurs) || "[]");
      if (Array.isArray(brut)) {
        for (i = 0; i < brut.length; i++) {
          if (typeof brut[i] === "string" && brut[i].replace(/\s+/g, " ").trim()) noms.push(brut[i].replace(/\s+/g, " ").trim().slice(0, 40));
        }
      }
    } catch (error) {}
    return noms;
  }

  function ecrireJoueurs(noms) {
    try { localStorage.setItem(CLES.joueurs, JSON.stringify(noms)); } catch (error) {}
  }

  function lireTracesCompletes() {
    try {
      return localStorage.getItem(CLES.tracesCompletes);
    } catch (error) {
      return null;
    }
  }

  function ecrireTracesCompletes(actif) {
    try { localStorage.setItem(CLES.tracesCompletes, actif ? "1" : "0"); } catch (error) {}
  }

  function lireSessionTraces() {
    return sessionStorage.getItem(CLES.sessionTraces) || "";
  }

  function ecrireSessionTraces(valeur) {
    sessionStorage.setItem(CLES.sessionTraces, valeur);
  }

  function garderTraces(payload) {
    try { sessionStorage.setItem(CLES.traces, payload); } catch (error) {}
    try { localStorage.setItem(CLES.traces, payload); } catch (error) {}
  }

  function oublierTraces() {
    try { sessionStorage.removeItem(CLES.traces); } catch (error) {}
    try { localStorage.removeItem(CLES.traces); } catch (error) {}
  }

  function lireDefiAmi() {
    var brut = "";
    try { brut = sessionStorage.getItem(CLES.defiAmi); } catch (error) { brut = ""; }
    return brut;
  }

  function ecrireDefiAmi(valeur) {
    try { sessionStorage.setItem(CLES.defiAmi, JSON.stringify(valeur)); } catch (error) {}
  }

  function oublierDefiAmi() {
    try { sessionStorage.removeItem(CLES.defiAmi); } catch (error) {}
  }

  function lireEcoute() {
    try {
      var valeur = localStorage.getItem(CLES.ecoute);
      if (valeur === "navigateur" || valeur === "grok" || valeur === "auto") return valeur;
    } catch (error) {}
    return "auto";
  }

  function ecrireEcoute(choix) {
    try { localStorage.setItem(CLES.ecoute, choix); } catch (error) {}
  }

  function lireMicroFlux() {
    try {
      var valeur = localStorage.getItem(CLES.microFlux);
      if (valeur === "rouvrir") return "rouvrir";
    } catch (error) {}
    return "garder";
  }

  function ecrireMicroFlux(choix) {
    try { localStorage.setItem(CLES.microFlux, choix); } catch (error) {}
  }

  function rechercheEssentiel() {
    try {
      if (localStorage.getItem(CLES.recherche) === "essentiel") return true;
    } catch (error) {}
    return false;
  }

  function ecrireRecherche(choix) {
    try { localStorage.setItem(CLES.recherche, choix); } catch (error) {}
  }

  function bipCoupe() {
    try {
      if (localStorage.getItem(CLES.bip) === "0") return true;
    } catch (error) {}
    return false;
  }

  function ecrireBip(actif) {
    try { localStorage.setItem(CLES.bip, actif ? "1" : "0"); } catch (error) {}
  }

  function lireAmiCode() {
    try { return localStorage.getItem(CLES.amiCode) || ""; } catch (error) { return ""; }
  }

  function ecrireAmiCode(code) {
    try { localStorage.setItem(CLES.amiCode, code); } catch (error) {}
  }

  function oublierAmiCode() {
    try { localStorage.removeItem(CLES.amiCode); } catch (error) {}
  }

  function ecrireExplication() {
    try { sessionStorage.setItem(CLES.explication, "1"); } catch (error) {}
  }

  function explicationDite() {
    try { return sessionStorage.getItem(CLES.explication) === "1"; } catch (error) { return false; }
  }

  function ecrireSensInverse(actif) {
    try { localStorage.setItem(CLES.sensInverse, actif ? "1" : "0"); } catch (error) {}
  }

  function lireSensInverse() {
    try { return localStorage.getItem(CLES.sensInverse) || ""; } catch (error) { return ""; }
  }

  function lireLangue() {
    try { return localStorage.getItem(CLES.langue) || ""; } catch (error) { return ""; }
  }

  function ecrireLangue(code) {
    try { localStorage.setItem(CLES.langue, code); } catch (error) { /* privé */ }
  }

  function claudiaParle() {
    try {
      return localStorage.getItem(CLES.claudiaParle) !== "0";
    } catch (error) { return true; }
  }

  function ecrireClaudiaParle(actif) {
    try { localStorage.setItem(CLES.claudiaParle, actif ? "1" : "0"); } catch (error) { /* privé */ }
  }

  function claudiaSon() {
    try { return localStorage.getItem(CLES.claudiaSon) !== "0"; } catch (error) { return true; }
  }

  function ecrireClaudiaSon(actif) {
    try { localStorage.setItem(CLES.claudiaSon, actif ? "1" : "0"); } catch (error) { /* privé */ }
  }

  function lireCourtier() {
    try { return localStorage.getItem(CLES.courtier) || ""; } catch (error) { return ""; }
  }

  function ecrireCourtier(id) {
    try { localStorage.setItem(CLES.courtier, id); } catch (error) { /* privé */ }
  }

  function ecrireHote(code) {
    try { sessionStorage.setItem(CLES.hote, JSON.stringify({ code: code })); } catch (error) { /* privé */ }
  }

  function ecrireInvite(code, id, name) {
    try {
      sessionStorage.setItem(CLES.invite, JSON.stringify({ code: code, id: id, name: name }));
    } catch (error) { /* privé */ }
  }

  function lireHoteBrut() {
    try { return sessionStorage.getItem(CLES.hote) || ""; } catch (error) { return ""; }
  }

  function lireInviteBrut() {
    try { return sessionStorage.getItem(CLES.invite) || ""; } catch (error) { return ""; }
  }

  function oublierSalon() {
    try { sessionStorage.removeItem(CLES.hote); } catch (error) {}
    try { sessionStorage.removeItem(CLES.invite); } catch (error) {}
  }

  function lireCle(key) {
    try { return localStorage.getItem(key) || ""; } catch (error) { return ""; }
  }

  function ecrireCle(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* privé */ }
  }

  function souvenirVote(Vote) {
    try { return Vote && Vote.souvenir(localStorage.getItem(Vote.CLE)); } catch (error) { return false; }
  }

  function lireVote(Vote) {
    try { return Vote && Vote.CLE ? (localStorage.getItem(Vote.CLE) || "") : ""; } catch (error) { return ""; }
  }

  function ecrireVote(Vote, actif) {
    try { localStorage.setItem(Vote.CLE, Vote.memoriser(actif)); } catch (error) {}
  }

  function souvenirMusique(Musique) {
    try {
      return Musique.souvenir(localStorage.getItem(Musique.CLE));
    } catch (error) { return true; }
  }

  function ecrireMusique(Musique, actif) {
    try { localStorage.setItem(Musique.CLE, Musique.memoriser(actif)); } catch (error) { /* privé */ }
  }

  return {
    CLES: CLES,
    magasinLocal: magasinLocal,
    magasinSession: magasinSession,
    lireLocal: lireLocal,
    ecrireLocal: ecrireLocal,
    retirerLocal: retirerLocal,
    lireSessionBrut: lireSessionBrut,
    ecrireSessionBrut: ecrireSessionBrut,
    retirerSession: retirerSession,
    lireSession: lireSession,
    ecrireSession: ecrireSession,
    cachePersonnes: cachePersonnes,
    lireJoueurs: lireJoueurs,
    ecrireJoueurs: ecrireJoueurs,
    lireTracesCompletes: lireTracesCompletes,
    ecrireTracesCompletes: ecrireTracesCompletes,
    lireSessionTraces: lireSessionTraces,
    ecrireSessionTraces: ecrireSessionTraces,
    garderTraces: garderTraces,
    oublierTraces: oublierTraces,
    lireDefiAmi: lireDefiAmi,
    ecrireDefiAmi: ecrireDefiAmi,
    oublierDefiAmi: oublierDefiAmi,
    lireEcoute: lireEcoute,
    ecrireEcoute: ecrireEcoute,
    lireMicroFlux: lireMicroFlux,
    ecrireMicroFlux: ecrireMicroFlux,
    rechercheEssentiel: rechercheEssentiel,
    ecrireRecherche: ecrireRecherche,
    bipCoupe: bipCoupe,
    ecrireBip: ecrireBip,
    lireAmiCode: lireAmiCode,
    ecrireAmiCode: ecrireAmiCode,
    oublierAmiCode: oublierAmiCode,
    ecrireExplication: ecrireExplication,
    explicationDite: explicationDite,
    ecrireSensInverse: ecrireSensInverse,
    lireSensInverse: lireSensInverse,
    lireLangue: lireLangue,
    ecrireLangue: ecrireLangue,
    claudiaParle: claudiaParle,
    ecrireClaudiaParle: ecrireClaudiaParle,
    claudiaSon: claudiaSon,
    ecrireClaudiaSon: ecrireClaudiaSon,
    lireCourtier: lireCourtier,
    ecrireCourtier: ecrireCourtier,
    ecrireHote: ecrireHote,
    ecrireInvite: ecrireInvite,
    lireHoteBrut: lireHoteBrut,
    lireInviteBrut: lireInviteBrut,
    oublierSalon: oublierSalon,
    lireCle: lireCle,
    ecrireCle: ecrireCle,
    souvenirVote: souvenirVote,
    lireVote: lireVote,
    ecrireVote: ecrireVote,
    souvenirMusique: souvenirMusique,
    ecrireMusique: ecrireMusique
  };
});

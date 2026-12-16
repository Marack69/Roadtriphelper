/* Rejeu d'une prise aux appareils qui ne sont pas dans la même pièce.
   Aucun octet audio ici : seulement la décision, le message et le niveau sonore. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Rejeu = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MIN_OCTETS = 200;
  var MAX_OCTETS = 400 * 1024;
  var SILENCE_APRES_MS = 400;
  var MAX_FILE = 6;
  var BUTS_LOCAUX = { nombre: 1, joueur: 1, type: 1, accueil: 1 };

  function aDistance(etat) {
    etat = etat || {};
    if (etat.role === "guest") return true;
    if (etat.role !== "host") return false;
    var joueurs = etat.joueurs || [];
    var i, joueur;
    for (i = 0; i < joueurs.length; i++) {
      joueur = joueurs[i];
      if (joueur && joueur.seat === "phone" && joueur.connected !== false) return true;
    }
    return false;
  }

  function forcerEnregistrement(etat) {
    etat = etat || {};
    if (!aDistance(etat)) return false;
    if (etat.mode === "grok") return false;
    if (BUTS_LOCAUX[etat.but || ""]) return false;
    return true;
  }

  function doitPartager(etat) {
    etat = etat || {};
    if (!aDistance(etat)) return false;
    var n = typeof etat.octets === "number" ? etat.octets : 0;
    return n >= MIN_OCTETS && n <= MAX_OCTETS;
  }

  function planReception(etat) {
    etat = etat || {};
    if (etat.role !== "host" && etat.role !== "guest") return { action: "ignorer", raison: "solo" };
    var id = String(etat.id || "");
    if (!/^[a-z0-9]{16}$/.test(id)) return { action: "ignorer", raison: "id" };
    var partie = String(etat.partie || "").toUpperCase();
    var code = String(etat.code || "").toUpperCase();
    if (!partie || partie !== code) return { action: "ignorer", raison: "partie" };
    if (!etat.from || etat.from === etat.moi) return { action: "ignorer", raison: "soi" };
    if (etat.connu) return { action: "ignorer", raison: "deja" };
    return { action: "retenir" };
  }

  function planLecture(etat) {
    etat = etat || {};
    if (!etat.enFile) return { action: "rien" };
    if (etat.lecture) return { action: "rien" };
    if (etat.pause) return { action: "attendre", raison: "pause" };
    if (etat.ecoute) return { action: "attendre", raison: "micro" };
    if (etat.claudia) return { action: "attendre", raison: "claudia" };
    return { action: "jouer" };
  }

  function niveauFond(etat) {
    etat = etat || {};
    var fond = typeof etat.fond === "number" ? etat.fond : 1;
    if (!(fond > 0)) fond = 0;
    if (fond > 1) fond = 1;
    if (etat.voix) return 0;
    return fond;
  }

  function niveauVoix() {
    return 1;
  }

  function typeAudio(type) {
    var propre = String(type || "audio/webm").split(";")[0].trim().toLowerCase();
    if (propre.indexOf("audio/") !== 0) return "";
    return propre;
  }

  function formaterDepot(etat) {
    etat = etat || {};
    var partie = String(etat.partie || "").toUpperCase();
    var type = typeAudio(etat.type);
    var octets = typeof etat.octets === "number" ? etat.octets : 0;
    if (!/^[A-Z0-9]{4,8}$/.test(partie)) return { ok: false, raison: "partie" };
    if (!type) return { ok: false, raison: "type" };
    if (octets < MIN_OCTETS) return { ok: false, raison: "court" };
    if (octets > MAX_OCTETS) return { ok: false, raison: "gros" };
    return {
      ok: true,
      url: "/voix?partie=" + encodeURIComponent(partie),
      method: "POST",
      headers: { "Content-Type": type, "Accept": "application/json" }
    };
  }

  function formaterLecture(etat) {
    etat = etat || {};
    var partie = String(etat.partie || "").toUpperCase();
    var id = String(etat.id || "");
    if (!/^[A-Z0-9]{4,8}$/.test(partie) || !/^[a-z0-9]{16}$/.test(id)) return { ok: false, raison: "adresse" };
    return {
      ok: true,
      url: "/voix/" + id + "?partie=" + encodeURIComponent(partie),
      method: "GET"
    };
  }

  function formaterOubli(partie) {
    partie = String(partie || "").toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(partie)) return { ok: false, raison: "partie" };
    return {
      ok: true,
      url: "/voix?partie=" + encodeURIComponent(partie),
      method: "DELETE"
    };
  }

  function messageVoix(etat) {
    etat = etat || {};
    return {
      type: "voix",
      from: String(etat.from || ""),
      id: String(etat.id || ""),
      partie: String(etat.partie || "").toUpperCase(),
      tour: typeof etat.tour === "number" ? etat.tour : 0
    };
  }

  function nomLocuteur(joueurs, from, tour) {
    joueurs = joueurs || [];
    var i, joueur;
    if (from === "host") {
      if (typeof tour === "number" && joueurs[tour] && joueurs[tour].seat !== "phone" && joueurs[tour].name) {
        return joueurs[tour].name;
      }
      for (i = 0; i < joueurs.length; i++) {
        joueur = joueurs[i];
        if (joueur && joueur.seat !== "phone" && joueur.name) return joueur.name;
      }
      return "";
    }
    for (i = 0; i < joueurs.length; i++) {
      joueur = joueurs[i];
      if (joueur && joueur.clientId === from && joueur.name) return joueur.name;
    }
    return "";
  }

  function ligneLecture(nom, langue) {
    var clean = String(nom || "").replace(/\s+/g, " ").trim();
    if (langue === "en") return clean ? "Voice of " + clean : "Remote voice";
    return clean ? "Voix de " + clean : "Voix à distance";
  }

  return {
    MIN_OCTETS: MIN_OCTETS,
    MAX_OCTETS: MAX_OCTETS,
    SILENCE_APRES_MS: SILENCE_APRES_MS,
    MAX_FILE: MAX_FILE,
    aDistance: aDistance,
    forcerEnregistrement: forcerEnregistrement,
    doitPartager: doitPartager,
    planReception: planReception,
    planLecture: planLecture,
    niveauFond: niveauFond,
    niveauVoix: niveauVoix,
    formaterDepot: formaterDepot,
    formaterLecture: formaterLecture,
    formaterOubli: formaterOubli,
    messageVoix: messageVoix,
    nomLocuteur: nomLocuteur,
    ligneLecture: ligneLecture
  };
});

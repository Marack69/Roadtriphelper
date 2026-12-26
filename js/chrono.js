/* Contre-la-montre : durée, points, pause et fin. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Chrono = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "contre";
  var DUREE_DEFAUT = 15;
  var DUREES = [10, 15, 20];
  var GRACE_MS = 2000;
  var BONUS_MS = 5000;
  var BONUS_POINTS = 2;
  var TOURS_CHACUN = 3;
  var ALERTE_MS = 5000;

  function fold(value) {
    var text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function actif(typeId) {
    return typeId === TYPE_ID;
  }

  function dureeValide(value) {
    var n = typeof value === "number" ? value : parseInt(String(value || ""), 10);
    var i;
    if (!isFinite(n)) return DUREE_DEFAUT;
    n = Math.floor(n);
    for (i = 0; i < DUREES.length; i++) {
      if (DUREES[i] === n) return n;
    }
    return DUREE_DEFAUT;
  }

  function parseDuree(phrase) {
    var folded = fold(phrase);
    var words, i, n;
    if (!folded) return null;
    if (folded === "dix" || folded === "ten" || folded === "10" ||
        folded.indexOf("dix seconde") !== -1 || folded.indexOf("ten second") !== -1 ||
        folded === "10 s" || folded === "10s") return 10;
    if (folded === "quinze" || folded === "fifteen" || folded === "15" ||
        folded.indexOf("quinze seconde") !== -1 || folded.indexOf("fifteen second") !== -1 ||
        folded === "15 s" || folded === "15s") return 15;
    if (folded === "vingt" || folded === "twenty" || folded === "20" ||
        folded.indexOf("vingt seconde") !== -1 || folded.indexOf("twenty second") !== -1 ||
        folded === "20 s" || folded === "20s") return 20;
    words = folded.split(" ");
    for (i = 0; i < words.length; i++) {
      if (words[i] === "dix" || words[i] === "ten") return 10;
      if (words[i] === "quinze" || words[i] === "fifteen") return 15;
      if (words[i] === "vingt" || words[i] === "twenty") return 20;
      if (/^\d{1,2}$/.test(words[i])) {
        n = parseInt(words[i], 10);
        if (n === 10 || n === 15 || n === 20) return n;
      }
    }
    return null;
  }

  function estClassique(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    return folded === "classique" || folded === "classic" || folded === "chaine" ||
      folded === "la chaine" || folded.indexOf("chaine des noms") !== -1 ||
      folded.indexOf("chain of famous") !== -1 || folded === "noms celebres";
  }

  function estContre(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    return folded.indexOf("contre la montre") !== -1 || folded.indexOf("contrelamontre") !== -1 ||
      folded.indexOf("time attack") !== -1 || folded.indexOf("timeattack") !== -1 ||
      folded === "chrono" || folded === "contre";
  }

  function bonusRapide(elapsedMs) {
    return typeof elapsedMs === "number" && isFinite(elapsedMs) && elapsedMs >= 0 && elapsedMs < BONUS_MS;
  }

  function pointsTour(base, elapsedMs, issue) {
    var total = typeof base === "number" && isFinite(base) ? base : 0;
    if (issue === "temps" || issue === "passe") return 0;
    if (bonusRapide(elapsedMs)) total += BONUS_POINTS;
    return total;
  }

  function toursMax(joueurs, toursChacun) {
    var n = typeof joueurs === "number" && joueurs > 0 ? Math.floor(joueurs) : 0;
    var tours = typeof toursChacun === "number" && toursChacun > 0 ? Math.floor(toursChacun) : TOURS_CHACUN;
    return n * tours;
  }

  function partieFinie(typeId, toursFaits, joueurs, toursChacun) {
    if (!actif(typeId)) return false;
    var faits = typeof toursFaits === "number" && toursFaits > 0 ? Math.floor(toursFaits) : 0;
    return faits >= toursMax(joueurs, toursChacun);
  }

  function creer(options) {
    options = options || {};
    var duree = dureeValide(options.duree);
    return {
      actif: options.actif !== false,
      dureeMs: duree * 1000,
      graceMs: typeof options.graceMs === "number" ? options.graceMs : GRACE_MS,
      resteMs: duree * 1000,
      etat: "arrete",
      ancre: 0,
      geleMs: null,
      cinqDit: false
    };
  }

  function copie(chrono) {
    chrono = chrono || creer();
    return {
      actif: !!chrono.actif,
      dureeMs: chrono.dureeMs,
      graceMs: chrono.graceMs,
      resteMs: chrono.resteMs,
      etat: chrono.etat,
      ancre: chrono.ancre,
      geleMs: chrono.geleMs,
      cinqDit: !!chrono.cinqDit
    };
  }

  function consommer(chrono, now) {
    var next = copie(chrono);
    var dt;
    if (next.etat !== "marche") return next;
    dt = Math.max(0, (typeof now === "number" ? now : 0) - next.ancre);
    next.resteMs -= dt;
    next.ancre = typeof now === "number" ? now : next.ancre;
    return next;
  }

  function demarrer(chrono, now) {
    var next = copie(chrono);
    if (!next.actif) {
      next.etat = "arrete";
      return next;
    }
    next.resteMs = next.dureeMs;
    next.etat = "marche";
    next.ancre = typeof now === "number" ? now : 0;
    next.geleMs = null;
    next.cinqDit = false;
    return next;
  }

  function pause(chrono, now) {
    var next = consommer(chrono, now);
    if (next.etat === "marche") next.etat = "pause";
    else if (next.etat === "grace") next.etat = "pause-grace";
    return next;
  }

  function reprendre(chrono, now) {
    var next = copie(chrono);
    if (!next.actif) return next;
    if (next.etat === "pause-grace") {
      next.etat = "grace";
      next.ancre = typeof now === "number" ? now : 0;
      return next;
    }
    if (next.etat !== "pause") return next;
    next.etat = next.resteMs <= 0 ? "grace" : "marche";
    next.ancre = typeof now === "number" ? now : 0;
    return next;
  }

  function geler(chrono, now) {
    var next = consommer(chrono, now);
    if (!next.actif) return next;
    next.geleMs = Math.max(0, next.dureeMs - Math.max(0, next.resteMs));
    next.etat = "gele";
    return next;
  }

  function relancerEcoute(chrono, now) {
    var next = copie(chrono);
    if (!next.actif) return next;
    if (next.etat !== "gele") return next;
    next.resteMs = Math.max(0, next.dureeMs - (typeof next.geleMs === "number" ? next.geleMs : 0));
    next.geleMs = null;
    next.etat = next.resteMs <= 0 ? "grace" : "marche";
    next.ancre = typeof now === "number" ? now : 0;
    return next;
  }

  function reglerDuree(chrono, duree) {
    var next = copie(chrono);
    var sec = dureeValide(duree);
    next.dureeMs = sec * 1000;
    if (next.etat === "arrete" || next.etat === "fini") next.resteMs = next.dureeMs;
    return next;
  }

  function ecouleMs(chrono) {
    if (!chrono) return 0;
    if (typeof chrono.geleMs === "number") return chrono.geleMs;
    return Math.max(0, (chrono.dureeMs || 0) - Math.max(0, chrono.resteMs || 0));
  }

  function tick(chrono, now) {
    var next = consommer(chrono, now);
    var evenements = [];
    if (!next.actif || next.etat === "arrete" || next.etat === "pause" || next.etat === "pause-grace" || next.etat === "gele" || next.etat === "fini") {
      return { chrono: next, evenements: evenements, resteMs: Math.max(0, next.resteMs) };
    }
    if (next.etat === "marche" && next.resteMs <= ALERTE_MS && next.resteMs > 0 && !next.cinqDit) {
      next.cinqDit = true;
      evenements.push("cinq");
    }
    if (next.etat === "marche" && next.resteMs <= 0) {
      next.resteMs = 0;
      next.etat = "grace";
      next.ancre = typeof now === "number" ? now : next.ancre;
      evenements.push("zero");
    } else if (next.etat === "grace") {
      var graceEcoulee = Math.max(0, (typeof now === "number" ? now : 0) - next.ancre);
      if (graceEcoulee >= next.graceMs) {
        next.etat = "fini";
        evenements.push("temps");
      }
    }
    return { chrono: next, evenements: evenements, resteMs: Math.max(0, next.resteMs) };
  }

  function affichage(chrono, now) {
    var vu = tick(chrono, now);
    var sec = Math.ceil(vu.resteMs / 1000);
    if (vu.chrono.etat === "grace" || vu.chrono.etat === "fini") sec = 0;
    return {
      secondes: sec,
      resteMs: vu.resteMs,
      etat: vu.chrono.etat,
      urgent: sec <= 5 && vu.chrono.etat !== "arrete"
    };
  }

  function classiqueSansChrono(typeId) {
    return !actif(typeId);
  }

  return {
    TYPE_ID: TYPE_ID,
    DUREE_DEFAUT: DUREE_DEFAUT,
    DUREES: DUREES.slice(),
    GRACE_MS: GRACE_MS,
    BONUS_MS: BONUS_MS,
    BONUS_POINTS: BONUS_POINTS,
    TOURS_CHACUN: TOURS_CHACUN,
    actif: actif,
    dureeValide: dureeValide,
    parseDuree: parseDuree,
    estClassique: estClassique,
    estContre: estContre,
    bonusRapide: bonusRapide,
    pointsTour: pointsTour,
    toursMax: toursMax,
    partieFinie: partieFinie,
    creer: creer,
    demarrer: demarrer,
    pause: pause,
    reprendre: reprendre,
    geler: geler,
    relancerEcoute: relancerEcoute,
    reglerDuree: reglerDuree,
    ecouleMs: ecouleMs,
    tick: tick,
    affichage: affichage,
    classiqueSansChrono: classiqueSansChrono
  };
});

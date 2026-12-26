/* Défi du jour : date de l'Est, lettre, points, fin et série. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Defi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "defi";
  var FUSEAU = "America/Toronto";
  var ORIGINE = "2026-12-26";
  var NOMS_CIBLE = 10;
  var ERREURS_MAX = 3;
  var PENALITE = 2;
  var SEUIL_LETTRE = 80;
  /* Lettres dont le prénom est assez fréquent dans data/celebrites.json. */
  var LETTRES_COUVERTES = [
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "P", "R", "S", "T", "W"
  ];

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

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function jourValide(jour) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(jour || ""));
  }

  function jourEst(instant) {
    var date = instant instanceof Date ? instant : new Date(instant == null ? Date.now() : instant);
    var parts, i, y = "", m = "", d = "";
    if (!isFinite(date.getTime())) date = new Date();
    try {
      parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: FUSEAU,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(date);
      for (i = 0; i < parts.length; i++) {
        if (parts[i].type === "year") y = parts[i].value;
        if (parts[i].type === "month") m = parts[i].value;
        if (parts[i].type === "day") d = parts[i].value;
      }
      if (y && m && d) return y + "-" + pad2(Number(m)) + "-" + pad2(Number(d));
    } catch (error) { /* Intl absent : repli UTC, le jeu continue */ }
    return date.getUTCFullYear() + "-" + pad2(date.getUTCMonth() + 1) + "-" + pad2(date.getUTCDate());
  }

  function utcJour(jour) {
    var bits = String(jour || "").split("-");
    if (bits.length !== 3) return NaN;
    return Date.UTC(Number(bits[0]), Number(bits[1]) - 1, Number(bits[2]));
  }

  function joursEntre(depuis, jusqua) {
    var a = utcJour(depuis);
    var b = utcJour(jusqua);
    if (!isFinite(a) || !isFinite(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  function numeroDuJour(jour) {
    var n = joursEntre(ORIGINE, jourValide(jour) ? jour : ORIGINE) + 1;
    return n > 0 ? n : 1;
  }

  function empreinte(texte) {
    var h = 2166136261;
    var i, s = String(texte || "");
    for (i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function lettresDepuisListe(liste) {
    var comptes = {};
    var out = [];
    var i, nom, tok, letters, L, keys;
    if (!liste || !liste.length) return LETTRES_COUVERTES.slice();
    for (i = 0; i < liste.length; i++) {
      nom = liste[i] && (liste[i].nom || liste[i].name) ? String(liste[i].nom || liste[i].name) : "";
      tok = nom.replace(/\s+/g, " ").trim().split(" ")[0] || "";
      letters = tok;
      if (typeof letters.normalize === "function") {
        letters = letters.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      }
      letters = letters.toUpperCase().replace(/[^A-Z]/g, "");
      L = letters.charAt(0);
      if (!L) continue;
      comptes[L] = (comptes[L] || 0) + 1;
    }
    keys = Object.keys(comptes).sort();
    for (i = 0; i < keys.length; i++) {
      if (comptes[keys[i]] >= SEUIL_LETTRE) out.push(keys[i]);
    }
    return out.length ? out : LETTRES_COUVERTES.slice();
  }

  function lettreDuJour(jour, lettres) {
    var pool = lettres && lettres.length ? lettres : LETTRES_COUVERTES;
    var idx = empreinte("defi-lettre:" + String(jour || ORIGINE)) % pool.length;
    return pool[idx];
  }

  function duJour(instant, lettres) {
    var jour = jourEst(instant);
    return {
      jour: jour,
      numero: numeroDuJour(jour),
      lettre: lettreDuJour(jour, lettres),
      noms: NOMS_CIBLE,
      categorie: null
    };
  }

  function estDefi(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    return folded.indexOf("defi du jour") !== -1 || folded.indexOf("daily challenge") !== -1;
  }

  function entier(value) {
    var n = typeof value === "number" ? value : parseInt(String(value || "0"), 10);
    if (!isFinite(n)) return 0;
    return Math.floor(n);
  }

  function points(nomsPoints, erreurs, passes) {
    var base = typeof nomsPoints === "number" && isFinite(nomsPoints) ? nomsPoints : 0;
    return base - PENALITE * Math.max(0, entier(erreurs)) - PENALITE * Math.max(0, entier(passes));
  }

  function sommeNoms(history) {
    var total = 0;
    var i, item;
    if (!history) return 0;
    for (i = 0; i < history.length; i++) {
      item = history[i];
      if (!item) continue;
      if (typeof item.points === "number" && isFinite(item.points)) total += item.points;
    }
    return total;
  }

  function partieFinie(nomsTrouves, erreurs) {
    return entier(nomsTrouves) >= NOMS_CIBLE || entier(erreurs) >= ERREURS_MAX;
  }

  function etatVide() {
    return {
      format: 1,
      serie: 0,
      dernierJour: "",
      dernierNumero: 0,
      essais: {}
    };
  }

  function copierEssai(src) {
    src = src || {};
    return {
      numero: entier(src.numero),
      points: typeof src.points === "number" && isFinite(src.points) ? src.points : 0,
      noms: Math.max(0, entier(src.noms)),
      erreurs: Math.max(0, entier(src.erreurs)),
      passes: Math.max(0, entier(src.passes)),
      termine: src.termine === true,
      lettre: typeof src.lettre === "string" ? src.lettre.slice(0, 1).toUpperCase() : "",
      categorie: src.categorie == null || src.categorie === "" ? null : String(src.categorie).slice(0, 40)
    };
  }

  function normaliserEtat(data) {
    var out = etatVide();
    var key, essai, jours, i;
    if (!data || typeof data !== "object") return out;
    out.serie = Math.max(0, entier(data.serie));
    out.dernierJour = jourValide(data.dernierJour) ? String(data.dernierJour) : "";
    out.dernierNumero = Math.max(0, entier(data.dernierNumero));
    if (data.essais && typeof data.essais === "object") {
      jours = Object.keys(data.essais);
      jours.sort();
      for (i = 0; i < jours.length && i < 400; i++) {
        key = jours[i];
        if (!jourValide(key)) continue;
        essai = copierEssai(data.essais[key]);
        if (!essai.termine) continue;
        out.essais[key] = essai;
      }
    }
    return out;
  }

  function essaiDuJour(etat, jour) {
    etat = normaliserEtat(etat);
    jour = jourValide(jour) ? jour : "";
    if (!jour || !etat.essais[jour]) return null;
    return copierEssai(etat.essais[jour]);
  }

  function dejaCompte(etat, jour) {
    return !!essaiDuJour(etat, jour);
  }

  function serieAffichee(etat, jour) {
    etat = normaliserEtat(etat);
    jour = jourValide(jour) ? jour : jourEst();
    if (!etat.dernierJour || !etat.serie) return 0;
    if (etat.dernierJour === jour) return etat.serie;
    if (joursEntre(etat.dernierJour, jour) === 1) return etat.serie;
    return 0;
  }

  function enregistrerEssai(etat, resultat) {
    var next = normaliserEtat(etat);
    var jour = resultat && jourValide(resultat.jour) ? String(resultat.jour) : "";
    var essai, serie;
    if (!jour) return { etat: next, compte: false, serie: serieAffichee(next, jourEst()) };
    if (next.essais[jour] && next.essais[jour].termine) {
      return { etat: next, compte: false, serie: serieAffichee(next, jour) };
    }
    essai = copierEssai(resultat);
    essai.termine = true;
    if (!essai.numero) essai.numero = numeroDuJour(jour);
    next.essais[jour] = essai;
    if (!next.dernierJour) serie = 1;
    else if (next.dernierJour === jour) serie = next.serie || 1;
    else if (joursEntre(next.dernierJour, jour) === 1) serie = (next.serie || 0) + 1;
    else serie = 1;
    next.serie = serie;
    next.dernierJour = jour;
    next.dernierNumero = essai.numero;
    return { etat: next, compte: true, serie: serie };
  }

  function annonce(defi, lang) {
    defi = defi || duJour();
    if (lang === "en") {
      return "Daily challenge number " + defi.numero + ": ten names, starting with the letter " + defi.lettre + ".";
    }
    return "Défi du jour numéro " + defi.numero + " : dix noms, en commençant par la lettre " + defi.lettre + ".";
  }

  return {
    TYPE_ID: TYPE_ID,
    FUSEAU: FUSEAU,
    ORIGINE: ORIGINE,
    NOMS_CIBLE: NOMS_CIBLE,
    ERREURS_MAX: ERREURS_MAX,
    PENALITE: PENALITE,
    SEUIL_LETTRE: SEUIL_LETTRE,
    LETTRES_COUVERTES: LETTRES_COUVERTES.slice(),
    actif: actif,
    jourEst: jourEst,
    numeroDuJour: numeroDuJour,
    lettresDepuisListe: lettresDepuisListe,
    lettreDuJour: lettreDuJour,
    duJour: duJour,
    estDefi: estDefi,
    points: points,
    sommeNoms: sommeNoms,
    partieFinie: partieFinie,
    etatVide: etatVide,
    normaliserEtat: normaliserEtat,
    essaiDuJour: essaiDuJour,
    dejaCompte: dejaCompte,
    serieAffichee: serieAffichee,
    enregistrerEssai: enregistrerEssai,
    annonce: annonce,
    joursEntre: joursEntre
  };
});

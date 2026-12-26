/* Profils locaux et historique. Uniquement dans le stockage fourni. Aucun réseau. */
(function (root, factory) {
  var defiApi = null;
  if (typeof module === "object" && module.exports) {
    try { defiApi = require("./defi.js"); } catch (error) { defiApi = null; }
  } else if (root) {
    defiApi = root.Defi;
  }
  var api = factory(defiApi);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Profil = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (Defi) {
  "use strict";

  var KEY = "rth-profils-v1";
  var FORMAT = 2;
  var MAX_PARTIES = 20;

  function propreNom(name) {
    return String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
  }

  function cleNom(name) {
    return propreNom(name).toLowerCase();
  }

  function anneeValide(value, anneeCourante) {
    var n = typeof value === "number" ? value : parseInt(String(value || ""), 10);
    var now = typeof anneeCourante === "number" && isFinite(anneeCourante)
      ? Math.floor(anneeCourante)
      : new Date().getFullYear();
    if (!isFinite(n)) return null;
    n = Math.floor(n);
    if (n < 1900 || n > now) return null;
    return n;
  }

  function extraireAnnee(texte, anneeCourante) {
    var raw = String(texte || "");
    var match = raw.match(/\b(19\d{2}|20\d{2})\b/);
    if (!match) return null;
    return anneeValide(match[1], anneeCourante);
  }

  function profilVide(prenom) {
    return {
      prenom: propreNom(prenom),
      anneeNaissance: null,
      consentementParent: false,
      parties: 0,
      victoires: 0,
      victoiresClaudia: 0,
      meilleurScore: 0,
      historique: []
    };
  }

  function copierProfil(src) {
    var hist = [];
    var i, item;
    src = src || {};
    if (Array.isArray(src.historique)) {
      for (i = 0; i < src.historique.length && hist.length < MAX_PARTIES; i++) {
        item = src.historique[i];
        if (!item || typeof item !== "object") continue;
        hist.push({
          date: String(item.date || ""),
          mode: String(item.mode || ""),
          categorie: item.categorie == null || item.categorie === "" ? "" : String(item.categorie).slice(0, 40),
          joueurs: Array.isArray(item.joueurs) ? item.joueurs.map(function (n) { return propreNom(n); }).filter(Boolean) : [],
          points: typeof item.points === "number" && isFinite(item.points) ? item.points : 0
        });
      }
    }
    return {
      prenom: propreNom(src.prenom),
      anneeNaissance: anneeValide(src.anneeNaissance),
      consentementParent: src.consentementParent === true,
      parties: typeof src.parties === "number" && src.parties > 0 ? Math.floor(src.parties) : 0,
      victoires: typeof src.victoires === "number" && src.victoires > 0 ? Math.floor(src.victoires) : 0,
      victoiresClaudia: typeof src.victoiresClaudia === "number" && src.victoiresClaudia > 0 ? Math.floor(src.victoiresClaudia) : 0,
      meilleurScore: typeof src.meilleurScore === "number" && isFinite(src.meilleurScore) ? src.meilleurScore : 0,
      historique: hist
    };
  }

  function defiVide() {
    if (typeof Defi !== "undefined" && Defi.etatVide) return Defi.etatVide();
    if (typeof globalThis !== "undefined" && globalThis.Defi && globalThis.Defi.etatVide) {
      return globalThis.Defi.etatVide();
    }
    return { format: 1, serie: 0, dernierJour: "", dernierNumero: 0, essais: {} };
  }

  function normaliserDefi(data) {
    var api = typeof Defi !== "undefined" ? Defi : (typeof globalThis !== "undefined" ? globalThis.Defi : null);
    if (api && api.normaliserEtat) return api.normaliserEtat(data);
    return defiVide();
  }

  function etatVide() {
    return { format: FORMAT, profils: {}, defi: defiVide() };
  }

  function normaliserEtat(data) {
    var out = etatVide();
    var key, profil;
    if (!data || typeof data !== "object") return out;
    if (data.profils && typeof data.profils === "object") {
      for (key in data.profils) {
        if (!Object.prototype.hasOwnProperty.call(data.profils, key)) continue;
        profil = copierProfil(data.profils[key]);
        if (!profil.prenom) continue;
        out.profils[cleNom(profil.prenom)] = profil;
      }
    }
    out.defi = normaliserDefi(data.defi);
    out.format = FORMAT;
    return out;
  }

  function peutEnLigne(profil, anneeCourante) {
    var now = typeof anneeCourante === "number" && isFinite(anneeCourante)
      ? Math.floor(anneeCourante)
      : new Date().getFullYear();
    var annee = profil && anneeValide(profil.anneeNaissance, now);
    if (annee == null) return false;
    return (now - annee) >= 14;
  }

  function gagnants(joueurs) {
    var max = null;
    var noms = [];
    var i, row, pts, avecPlace = false;
    if (!joueurs) return noms;
    for (i = 0; i < joueurs.length; i++) {
      if (joueurs[i] && typeof joueurs[i].place === "number") avecPlace = true;
    }
    if (avecPlace) {
      for (i = 0; i < joueurs.length; i++) {
        row = joueurs[i];
        if (row && row.place === 1) noms.push(propreNom(row.name));
      }
      return noms;
    }
    for (i = 0; i < joueurs.length; i++) {
      row = joueurs[i];
      if (!row) continue;
      pts = typeof row.points === "number" ? row.points : 0;
      if (max == null || pts > max) {
        max = pts;
        noms = [propreNom(row.name)];
      } else if (pts === max) {
        noms.push(propreNom(row.name));
      }
    }
    return noms;
  }

  function creerMagasin(storage) {
    var memoire = etatVide();

    function lireBrut() {
      if (!storage || typeof storage.getItem !== "function") return null;
      try {
        return storage.getItem(KEY);
      } catch (error) {
        return null;
      }
    }

    function ecrireBrut(texte) {
      if (!storage || typeof storage.setItem !== "function") return false;
      try {
        storage.setItem(KEY, texte);
        return true;
      } catch (error) {
        return false;
      }
    }

    function charger() {
      var raw = lireBrut();
      if (raw == null || raw === "") return memoire;
      try {
        memoire = normaliserEtat(JSON.parse(raw));
      } catch (error) {
        memoire = etatVide();
      }
      return memoire;
    }

    function sauver() {
      memoire.format = FORMAT;
      ecrireBrut(JSON.stringify(memoire));
      return memoire;
    }

    function lireDefi() {
      charger();
      return normaliserDefi(memoire.defi);
    }

    function enregistrerDefi(resultat) {
      var api = typeof Defi !== "undefined" ? Defi : (typeof globalThis !== "undefined" ? globalThis.Defi : null);
      var suite;
      charger();
      if (!api || !api.enregistrerEssai) {
        return { compte: false, serie: 0, etat: lireDefi() };
      }
      try {
        suite = api.enregistrerEssai(memoire.defi, resultat);
        memoire.defi = normaliserDefi(suite && suite.etat);
        sauver();
        return {
          compte: !!(suite && suite.compte),
          serie: suite && typeof suite.serie === "number" ? suite.serie : 0,
          etat: lireDefi()
        };
      } catch (error) {
        return { compte: false, serie: 0, etat: lireDefi() };
      }
    }

    function lireProfil(prenom) {
      charger();
      var key = cleNom(prenom);
      if (!key || !memoire.profils[key]) return null;
      return copierProfil(memoire.profils[key]);
    }

    function lister() {
      charger();
      var out = [];
      var key;
      for (key in memoire.profils) {
        if (Object.prototype.hasOwnProperty.call(memoire.profils, key)) {
          out.push(copierProfil(memoire.profils[key]));
        }
      }
      out.sort(function (a, b) {
        if (a.prenom < b.prenom) return -1;
        if (a.prenom > b.prenom) return 1;
        return 0;
      });
      return out;
    }

    function assurer(prenom) {
      var nom = propreNom(prenom);
      var key = cleNom(nom);
      var cree = false;
      if (!key) return { profil: null, cree: false };
      if (!memoire.profils[key]) {
        memoire.profils[key] = profilVide(nom);
        cree = true;
      }
      return { profil: memoire.profils[key], cree: cree };
    }

    function creer(prenom, annee, anneeCourante) {
      charger();
      var got = assurer(prenom);
      if (!got.profil) return null;
      if (annee != null && annee !== "") {
        got.profil.anneeNaissance = anneeValide(annee, anneeCourante);
      }
      if (got.profil.consentementParent !== true) got.profil.consentementParent = false;
      sauver();
      return copierProfil(got.profil);
    }

    function definirAnnee(prenom, annee, anneeCourante) {
      charger();
      var got = assurer(prenom);
      if (!got.profil) return null;
      got.profil.anneeNaissance = annee == null || annee === "" ? null : anneeValide(annee, anneeCourante);
      sauver();
      return copierProfil(got.profil);
    }

    function enregistrerPartie(partie) {
      partie = partie || {};
      var joueurs = Array.isArray(partie.joueurs) ? partie.joueurs : [];
      var date = String(partie.date || "");
      var mode = String(partie.mode || "");
      var categorie = partie.categorie == null || partie.categorie === "" ? "" : String(partie.categorie).slice(0, 40);
      var noms = [];
      var i, row, got, pts, tops, nom;
      var nouveaux = [];
      var solo = partie.solo === true;
      var humains = [];
      charger();
      for (i = 0; i < joueurs.length; i++) {
        row = joueurs[i];
        nom = propreNom(row && row.name);
        if (!nom) continue;
        if (solo && cleNom(nom) === "claudia") continue;
        humains.push(row);
        noms.push(nom);
      }
      if (solo) {
        for (i = 0; i < joueurs.length; i++) {
          row = joueurs[i];
          nom = propreNom(row && row.name);
          if (nom && cleNom(nom) === "claudia") noms.push(nom);
        }
      } else {
        humains = joueurs;
      }
      tops = gagnants(solo ? humains.concat(joueurs.filter(function (item) {
        return item && cleNom(item.name) === "claudia";
      })) : joueurs);
      for (i = 0; i < humains.length; i++) {
        row = humains[i];
        if (!row) continue;
        got = assurer(row.name);
        if (!got.profil) continue;
        if (got.cree) nouveaux.push(got.profil.prenom);
        pts = typeof row.points === "number" && isFinite(row.points) ? row.points : 0;
        got.profil.parties += 1;
        if (pts > got.profil.meilleurScore) got.profil.meilleurScore = pts;
        var gagne = false;
        var ti;
        if (tops.length === 1 || partie.equipes === true) {
          for (ti = 0; ti < tops.length; ti++) {
            if (cleNom(tops[ti]) === cleNom(got.profil.prenom)) gagne = true;
          }
        }
        if (gagne) {
          got.profil.victoires += 1;
          if (solo) got.profil.victoiresClaudia = (got.profil.victoiresClaudia || 0) + 1;
        }
        got.profil.historique.unshift({
          date: date,
          mode: mode,
          categorie: categorie,
          joueurs: noms.slice(),
          points: pts
        });
        if (got.profil.historique.length > MAX_PARTIES) {
          got.profil.historique = got.profil.historique.slice(0, MAX_PARTIES);
        }
      }
      sauver();
      return { nouveaux: nouveaux, profils: lister() };
    }

    function effacer() {
      memoire = etatVide();
      if (storage && typeof storage.removeItem === "function") {
        try { storage.removeItem(KEY); } catch (error) { /* plein ou interdit */ }
      } else {
        ecrireBrut(JSON.stringify(memoire));
      }
      return true;
    }

    return {
      KEY: KEY,
      lireProfil: lireProfil,
      lister: lister,
      creer: creer,
      definirAnnee: definirAnnee,
      enregistrerPartie: enregistrerPartie,
      lireDefi: lireDefi,
      enregistrerDefi: enregistrerDefi,
      effacer: effacer,
      charger: function () { return normaliserEtat(charger()); }
    };
  }

  function openLocal(storage) {
    var store = storage;
    if (!store) {
      try { store = typeof localStorage !== "undefined" ? localStorage : null; } catch (error) { store = null; }
    }
    return creerMagasin(store);
  }

  return {
    KEY: KEY,
    FORMAT: FORMAT,
    MAX_PARTIES: MAX_PARTIES,
    peutEnLigne: peutEnLigne,
    extraireAnnee: extraireAnnee,
    anneeValide: anneeValide,
    creerMagasin: creerMagasin,
    openLocal: openLocal,
    profilVide: profilVide
  };
});

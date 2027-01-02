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

  var MAX_NOMS_PARTIE = 100;
  var MAX_NOMS_PROFIL = 200;
  var MAX_MODES = 40;

  function objet(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function compte(value) {
    return typeof value === "number" && isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }

  function score(value) {
    return typeof value === "number" && isFinite(value) ? value : 0;
  }

  function propreCelebrite(value) {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  }

  function cleCelebrite(value) {
    var text = propreCelebrite(value);
    if (typeof text.normalize === "function") text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return text.toLowerCase();
  }

  function listeCelebrites(list) {
    var out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length && out.length < MAX_NOMS_PARTIE; i++) {
      var nom = propreCelebrite(list[i]);
      if (nom) out.push(nom);
    }
    return out;
  }

  function modeBase(mode) {
    return String(mode || "").split(" · ")[0].replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function soloHistorique(mode, contreClaudia) {
    if (typeof contreClaudia === "boolean") return contreClaudia;
    var base = modeBase(mode).toLowerCase();
    return base === "solo contre claudia" || base === "solo vs claudia" || base === "solo";
  }

  function ajouterMode(stats, ligne) {
    var mode = modeBase(ligne.mode);
    var key = mode.toLowerCase();
    var contreClaudia = soloHistorique(ligne.mode, ligne.contreClaudia);
    var cible = null;
    var i;
    for (i = 0; i < stats.length; i++) {
      if (stats[i].mode.toLowerCase() === key && stats[i].contreClaudia === contreClaudia) {
        cible = stats[i];
        break;
      }
    }
    if (!cible) {
      if (stats.length >= MAX_MODES) {
        mode = "";
        key = "";
        for (i = 0; i < stats.length; i++) {
          if (stats[i].mode === "" && stats[i].contreClaudia === contreClaudia) cible = stats[i];
        }
      }
      if (!cible) {
        cible = { mode: mode, contreClaudia: contreClaudia, parties: 0, victoires: 0, victoiresClaudia: 0, resultatsInconnus: 0, meilleurScore: score(ligne.meilleurScore !== undefined ? ligne.meilleurScore : ligne.points) };
        stats.push(cible);
      }
    }
    var gagne = ligne.gagne === true;
    cible.parties += ligne.cumul ? compte(ligne.parties) : 1;
    cible.victoires += ligne.cumul ? compte(ligne.victoires) : (gagne ? 1 : 0);
    cible.victoiresClaudia += ligne.cumul ? compte(ligne.victoiresClaudia) : (gagne && contreClaudia ? 1 : 0);
    cible.resultatsInconnus += ligne.cumul ? compte(ligne.resultatsInconnus) : (typeof ligne.gagne === "boolean" ? 0 : 1);
    var meilleur = score(ligne.meilleurScore !== undefined ? ligne.meilleurScore : ligne.points);
    if (meilleur > cible.meilleurScore) cible.meilleurScore = meilleur;
  }

  function ajouterCelebrites(cumul, list) {
    var index = Object.create(null);
    var i, nom, key, nombre;
    for (i = 0; i < cumul.length; i++) index[cleCelebrite(cumul[i].nom)] = cumul[i];
    for (i = 0; i < list.length; i++) {
      nom = propreCelebrite(typeof list[i] === "string" ? list[i] : (objet(list[i]) ? list[i].nom : ""));
      if (!nom) continue;
      nombre = typeof list[i] === "string" ? 1 : compte(list[i].nombre);
      if (!nombre) continue;
      key = cleCelebrite(nom);
      if (index[key]) index[key].nombre += nombre;
      else {
        index[key] = { nom: nom, nombre: nombre };
        cumul.push(index[key]);
      }
    }
    if (cumul.length > MAX_NOMS_PROFIL) {
      var ordre = cumul.map(function (item, position) { return { item: item, position: position }; });
      ordre.sort(function (a, b) { return b.item.nombre - a.item.nombre || a.position - b.position; });
      cumul.length = 0;
      for (i = 0; i < MAX_NOMS_PROFIL; i++) cumul.push(ordre[i].item);
    }
  }

  function statsDesDernieres(hist) {
    var out = { statsModes: [], nomsNommes: [] };
    var i;
    for (i = hist.length - 1; i >= 0; i--) {
      ajouterMode(out.statsModes, hist[i]);
      ajouterCelebrites(out.nomsNommes, listeCelebrites(hist[i].noms));
    }
    return out;
  }

  function jeuTermine(partie) {
    var jeu = null;
    try {
      if (typeof globalThis !== "undefined") {
        if (globalThis.Kekun && globalThis.Kekun.jeu) jeu = globalThis.Kekun.jeu.game;
        if (!jeu || jeu.finished !== true) {
          var stockage = globalThis.Kekun && globalThis.Kekun.stockage;
          if (stockage && stockage.lireSession && stockage.CLES) jeu = stockage.lireSession(stockage.CLES.jeu);
        }
      }
    } catch (error) { return null; }
    if (!objet(jeu) || jeu.finished !== true || !Array.isArray(jeu.players) || !Array.isArray(jeu.history)) return null;
    var joueurs = Array.isArray(partie.joueurs) ? partie.joueurs : [];
    if (!joueurs.length) return null;
    /* Ne pas reprendre les noms d'une autre partie gardée dans l'onglet. */
    for (var i = 0; i < joueurs.length; i++) {
      var row = joueurs[i];
      if (!row || !propreNom(row.name)) continue;
      var trouve = false;
      for (var j = 0; j < jeu.players.length; j++) {
        var joueur = jeu.players[j];
        if (joueur && cleNom(joueur.name) === cleNom(row.name)) {
          var points = jeu.scores && jeu.scores[joueur.id] ? jeu.scores[joueur.id] : 0;
          if (score(points) === score(row.points)) trouve = true;
        }
      }
      if (!trouve) return null;
    }
    return jeu;
  }

  function nomsDuJeu(jeu, prenom) {
    var out = [];
    if (!jeu || jeu.typeId === "vrai-faux" || !Array.isArray(jeu.history)) return out;
    for (var i = 0; i < jeu.history.length; i++) {
      var item = jeu.history[i];
      if (!objet(item) || item.kind === "faux") continue;
      var auteur = item.playerName;
      if (item.playerId != null && Array.isArray(jeu.players)) {
        for (var j = 0; j < jeu.players.length; j++) {
          if (jeu.players[j] && jeu.players[j].id === item.playerId) {
            auteur = jeu.players[j].name;
            break;
          }
        }
      }
      if (cleNom(auteur) === cleNom(prenom) && propreCelebrite(item.name)) out.push(propreCelebrite(item.name));
    }
    return listeCelebrites(out);
  }

  function jourLocalDe(date) {
    try {
      var maintenant = new Date();
      if (date !== maintenant.toISOString().slice(0, 10)) return "";
      var api = (typeof Defi !== "undefined" && Defi) || (typeof globalThis !== "undefined" ? globalThis.Defi : null);
      return api && api.jourEst ? api.jourEst(maintenant) : "";
    } catch (error) { return ""; }
  }

  function copierProfil(src) {
    var hist = [];
    var i, item;
    src = src || {};
    if (Array.isArray(src.historique)) {
      for (i = 0; i < src.historique.length && hist.length < MAX_PARTIES; i++) {
        item = src.historique[i];
        if (!item || typeof item !== "object") continue;
        var copie = {
          date: String(item.date || ""),
          mode: String(item.mode || ""),
          categorie: item.categorie == null || item.categorie === "" ? "" : String(item.categorie).slice(0, 40),
          joueurs: Array.isArray(item.joueurs) ? item.joueurs.map(function (n) { return propreNom(n); }).filter(Boolean) : [],
          points: typeof item.points === "number" && isFinite(item.points) ? item.points : 0
        };
        if (typeof item.gagne === "boolean") copie.gagne = item.gagne;
        if (typeof item.contreClaudia === "boolean") copie.contreClaudia = item.contreClaudia;
        if (Array.isArray(item.noms)) copie.noms = listeCelebrites(item.noms);
        if (typeof item.jourLocal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.jourLocal)) copie.jourLocal = item.jourLocal;
        hist.push(copie);
      }
    }
    var resultat = {
      prenom: propreNom(src.prenom),
      anneeNaissance: anneeValide(src.anneeNaissance),
      consentementParent: src.consentementParent === true,
      parties: typeof src.parties === "number" && src.parties > 0 ? Math.floor(src.parties) : 0,
      victoires: typeof src.victoires === "number" && src.victoires > 0 ? Math.floor(src.victoires) : 0,
      victoiresClaudia: typeof src.victoiresClaudia === "number" && src.victoiresClaudia > 0 ? Math.floor(src.victoiresClaudia) : 0,
      meilleurScore: typeof src.meilleurScore === "number" && isFinite(src.meilleurScore) ? src.meilleurScore : 0,
      historique: hist
    };
    if (Array.isArray(src.statsModes)) {
      resultat.statsModes = [];
      for (i = 0; i < src.statsModes.length && i < MAX_MODES + 2; i++) {
        item = src.statsModes[i];
        if (!objet(item) || !compte(item.parties)) continue;
        ajouterMode(resultat.statsModes, {
          cumul: true,
          mode: item.mode,
          contreClaudia: typeof item.contreClaudia === "boolean" ? item.contreClaudia : undefined,
          parties: item.parties,
          victoires: item.victoires,
          victoiresClaudia: item.victoiresClaudia,
          resultatsInconnus: item.resultatsInconnus,
          meilleurScore: score(item.meilleurScore)
        });
      }
    }
    if (Array.isArray(src.nomsNommes)) {
      resultat.nomsNommes = [];
      ajouterCelebrites(resultat.nomsNommes, src.nomsNommes.slice(0, MAX_NOMS_PROFIL));
    }
    return resultat;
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

  function creerMagasin(storage, depuisNavigateur) {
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
      var jeu = depuisNavigateur === true ? jeuTermine(partie) : null;
      var jourLocal = jourLocalDe(date);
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
        var precedent;
        if (!Array.isArray(got.profil.statsModes) || !Array.isArray(got.profil.nomsNommes)) {
          precedent = statsDesDernieres(got.profil.historique);
          if (!Array.isArray(got.profil.statsModes)) got.profil.statsModes = precedent.statsModes;
          if (!Array.isArray(got.profil.nomsNommes)) got.profil.nomsNommes = precedent.nomsNommes;
        }
        var entree = {
          date: date,
          mode: mode,
          categorie: categorie,
          joueurs: noms.slice(),
          points: pts,
          gagne: gagne,
          contreClaudia: solo,
          noms: Array.isArray(row.noms) ? listeCelebrites(row.noms) : nomsDuJeu(jeu, got.profil.prenom)
        };
        if (jourLocal) entree.jourLocal = jourLocal;
        ajouterMode(got.profil.statsModes, entree);
        ajouterCelebrites(got.profil.nomsNommes, entree.noms);
        got.profil.historique.unshift(entree);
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
      try {
        if (storage && typeof storage.removeItem === "function") storage.removeItem("kekun-fiche-avatars-v1");
        else if (storage && typeof storage.setItem === "function") storage.setItem("kekun-fiche-avatars-v1", "");
      } catch (error) { /* plein ou interdit */ }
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
      return creerMagasin(store, true);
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

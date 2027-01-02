/* Amis en ligne et classement du défi du jour.
   Seul fichier client autorisé à joindre jeu-des-noms-amis.marack.workers.dev.
   L'année de naissance reste dans l'appareil. Les fonctions en ligne sont désactivées par défaut. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Amis = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var URL_BASE = "https://jeu-des-noms-amis.marack.workers.dev";
  var KEY = "rth-amis-v1";
  var ALPHABET_CODE = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  var LIMITE_CODE = 6;
  var LIMITE_SURNOM = 20;
  var TIMEOUT_MS = 6000;
  var FUSEAU = "America/Toronto";

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function anneeCourante(valeur) {
    if (typeof valeur === "number" && isFinite(valeur)) return Math.floor(valeur);
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric" }).formatToParts(new Date());
      var i;
      for (i = 0; i < parts.length; i++) {
        if (parts[i].type === "year") return Number(parts[i].value);
      }
    } catch (error) { /* repli local */ }
    return new Date().getFullYear();
  }

  function anneeValide(value, maintenant) {
    var n = typeof value === "number" ? value : parseInt(String(value || ""), 10);
    var now = anneeCourante(maintenant);
    if (!isFinite(n)) return null;
    n = Math.floor(n);
    if (n < 1900 || n > now) return null;
    return n;
  }

  /* Loi 25 : moins de 14 ans = consentement parental.
     Avec seulement l'année, une personne née en (année en cours − 14)
     peut encore avoir 13 ans. Choix prudent : 14 ans certains seulement
     si année en cours − année de naissance ≥ 15. */
  function ageCertainAuMoins14(annee, maintenant) {
    var now = anneeCourante(maintenant);
    var y = anneeValide(annee, now);
    if (y == null) return false;
    return (now - y) >= 15;
  }

  function moinsDe14Possible(annee, maintenant) {
    var y = anneeValide(annee, maintenant);
    if (y == null) return true;
    return !ageCertainAuMoins14(y, maintenant);
  }

  function etatVide() {
    return {
      format: 1,
      anneeNaissance: null,
      accepte: false,
      consentementParent: false,
      enLigne: false,
      id: "",
      secret: "",
      code: "",
      surnom: "",
      dernierEnvoi: "",
      montrerEnLigne: false
    };
  }

  function copierEtat(src) {
    var out = etatVide();
    src = src || {};
    out.anneeNaissance = anneeValide(src.anneeNaissance);
    out.accepte = src.accepte === true;
    out.consentementParent = src.consentementParent === true;
    out.enLigne = src.enLigne === true;
    out.id = typeof src.id === "string" ? src.id.slice(0, 80) : "";
    out.secret = typeof src.secret === "string" ? src.secret.slice(0, 128) : "";
    out.code = codeAmiValide(src.code) ? String(src.code).toUpperCase() : "";
    out.surnom = nettoyerSurnom(src.surnom);
    out.dernierEnvoi = /^\d{4}-\d{2}-\d{2}$/.test(String(src.dernierEnvoi || "")) ? String(src.dernierEnvoi) : "";
    out.montrerEnLigne = src.montrerEnLigne === true;
    return out;
  }

  function normaliserCodeAmi(code) {
    var text = String(code || "").toUpperCase().replace(/[\s-]+/g, "");
    if (ALPHABET_CODE.indexOf("O") === -1) text = text.replace(/O/g, "0");
    if (ALPHABET_CODE.indexOf("I") === -1) text = text.replace(/I/g, "1");
    return text;
  }

  function codeAmiValide(code) {
    var text = normaliserCodeAmi(code);
    var i;
    if (text.length !== LIMITE_CODE) return false;
    for (i = 0; i < text.length; i++) {
      if (ALPHABET_CODE.indexOf(text.charAt(i)) === -1) return false;
    }
    return true;
  }

  function codeDepuisTexte(texte) {
    var brut = String(texte || "");
    var lien = brut.match(/[?&]ami=([A-Za-z0-9]+)/);
    if (lien && codeAmiValide(lien[1])) return normaliserCodeAmi(lien[1]);
    if (codeAmiValide(brut)) return normaliserCodeAmi(brut);
    return extraireCode(brut);
  }

  function extraireCode(texte) {
    var raw = String(texte || "").toUpperCase();
    var folded = raw;
    var map = {
      ZERO: "0", OH: "O", O: "O",
      UN: "1", I: "I", L: "L",
      DEUX: "2", THREE: "3", TROIS: "3", FOUR: "4", QUATRE: "4",
      FIVE: "5", CINQ: "5", SIX: "6", SEVEN: "7", SEPT: "7",
      EIGHT: "8", HUIT: "8", NINE: "9", NEUF: "9"
    };
    var mots, i, lettre, buf = "";
    if (typeof folded.normalize === "function") {
      folded = folded.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    folded = folded.replace(/[^A-Z0-9]+/g, " ").trim();
    if (codeAmiValide(folded.replace(/\s+/g, ""))) return folded.replace(/\s+/g, "");
    mots = folded.split(" ");
    for (i = 0; i < mots.length; i++) {
      lettre = map[mots[i]] || mots[i];
      if (lettre.length === 1) buf += lettre;
      else if (codeAmiValide(lettre)) return lettre;
    }
    buf = buf.replace(/O/g, "0").replace(/[IL]/g, "1");
    if (codeAmiValide(buf)) return buf;
    folded = folded.replace(/\s+/g, "");
    if (codeAmiValide(folded)) return folded;
    return "";
  }

  function nettoyerSurnom(value) {
    var text = String(value == null ? "" : value);
    if (typeof text.normalize === "function") text = text.normalize("NFC");
    text = text.replace(/[\u0000-\u001f\u007f]/g, "");
    text = text.replace(/<[^>]*>/g, "");
    text = text.replace(/[<>&"'`\\]/g, "");
    text = text.replace(/\s+/g, " ").trim();
    if (text.length > LIMITE_SURNOM) text = text.slice(0, LIMITE_SURNOM).replace(/\s+$/g, "");
    return text;
  }

  function fonctionsAutorisees(etat, maintenant) {
    etat = copierEtat(etat);
    if (!etat.enLigne) return false;
    if (etat.anneeNaissance == null) return false;
    if (ageCertainAuMoins14(etat.anneeNaissance, maintenant)) return etat.accepte === true;
    return etat.consentementParent === true;
  }

  function ecranSuivant(etat, maintenant) {
    etat = copierEtat(etat);
    if (etat.anneeNaissance == null) return "annee";
    if (moinsDe14Possible(etat.anneeNaissance, maintenant) && !etat.consentementParent) return "parent";
    if (ageCertainAuMoins14(etat.anneeNaissance, maintenant) && !etat.accepte) return "accepte";
    if (!etat.enLigne) return "active";
    return "amis";
  }

  function jourEst(instant) {
    var date = instant instanceof Date ? instant : new Date(instant == null ? Date.now() : instant);
    var parts, i, y = "", m = "", d = "";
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
    } catch (error) { /* repli */ }
    return date.getUTCFullYear() + "-" + pad2(date.getUTCMonth() + 1) + "-" + pad2(date.getUTCDate());
  }

  function rangFrancais(n) {
    var rangs = ["premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième"];
    if (n === 1) return "premier";
    if (n >= 2 && n <= 10) return rangs[n - 1];
    return n + "e";
  }

  function phraseRang(classement, lang) {
    var rows = Array.isArray(classement) ? classement : [];
    var i, moi = -1, devant = "";
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && rows[i].moi) {
        moi = i;
        break;
      }
    }
    if (moi < 0) {
      return lang === "en" ? "You are not ranked yet today." : "Tu n'es pas encore classé aujourd'hui.";
    }
    if (moi === 0) {
      return lang === "en" ? "You are first." : "Tu es premier.";
    }
    devant = rows[moi - 1] && rows[moi - 1].surnom ? rows[moi - 1].surnom : (lang === "en" ? "a friend" : "un ami");
    if (lang === "en") return "You are " + (moi + 1) + " behind " + devant + ".";
    if (moi === 1) return "Tu es deuxième derrière " + devant + ".";
    return "Tu es " + rangFrancais(moi + 1) + " derrière " + devant + ".";
  }

  function creerMagasin(storage) {
    var memoire = etatVide();

    function lireBrut() {
      if (!storage || typeof storage.getItem !== "function") return null;
      try { return storage.getItem(KEY); } catch (error) { return null; }
    }

    function ecrireBrut(texte) {
      if (!storage || typeof storage.setItem !== "function") return false;
      try { storage.setItem(KEY, texte); return true; } catch (error) { return false; }
    }

    function charger() {
      var raw = lireBrut();
      if (raw == null || raw === "") return memoire;
      try { memoire = copierEtat(JSON.parse(raw)); } catch (error) { memoire = etatVide(); }
      return memoire;
    }

    function sauver() {
      ecrireBrut(JSON.stringify(memoire));
      return copierEtat(memoire);
    }

    return {
      KEY: KEY,
      lire: function () { return copierEtat(charger()); },
      definirAnnee: function (annee, maintenant) {
        charger();
        memoire.anneeNaissance = anneeValide(annee, maintenant);
        memoire.accepte = false;
        memoire.consentementParent = false;
        memoire.enLigne = false;
        return sauver();
      },
      accepter: function (oui) {
        charger();
        memoire.accepte = oui === true;
        if (!memoire.accepte) memoire.enLigne = false;
        return sauver();
      },
      consentirParent: function (oui) {
        charger();
        memoire.consentementParent = oui === true;
        if (!memoire.consentementParent) memoire.enLigne = false;
        return sauver();
      },
      activer: function (maintenant) {
        charger();
        if (!fonctionsAutorisees({
          anneeNaissance: memoire.anneeNaissance,
          accepte: memoire.accepte,
          consentementParent: memoire.consentementParent,
          enLigne: true
        }, maintenant)) {
          memoire.enLigne = false;
          return sauver();
        }
        memoire.enLigne = true;
        return sauver();
      },
      montrerEnLigne: function (oui) {
        charger();
        memoire.montrerEnLigne = oui === true;
        return sauver();
      },
      desactiver: function () {
        charger();
        memoire.enLigne = false;
        return sauver();
      },
      garderProfil: function (profil) {
        charger();
        profil = profil || {};
        memoire.id = String(profil.id || "").slice(0, 80);
        memoire.secret = String(profil.secret || "").slice(0, 128);
        memoire.code = codeAmiValide(profil.code) ? String(profil.code).toUpperCase() : "";
        memoire.surnom = nettoyerSurnom(profil.surnom);
        return sauver();
      },
      noterEnvoi: function (jour) {
        charger();
        memoire.dernierEnvoi = jourEst(jour ? jour + "T12:00:00" : Date.now());
        if (jour && /^\d{4}-\d{2}-\d{2}$/.test(jour)) memoire.dernierEnvoi = jour;
        return sauver();
      },
      oublierProfil: function () {
        charger();
        memoire.id = "";
        memoire.secret = "";
        memoire.code = "";
        memoire.surnom = "";
        memoire.dernierEnvoi = "";
        memoire.enLigne = false;
        return sauver();
      },
      toutEffacer: function () {
        memoire = etatVide();
        if (storage && typeof storage.removeItem === "function") {
          try { storage.removeItem(KEY); } catch (error) { /* ignore */ }
        } else {
          ecrireBrut(JSON.stringify(memoire));
        }
        return copierEtat(memoire);
      }
    };
  }

  function openLocal(storage) {
    var store = storage;
    if (!store) {
      try { store = typeof localStorage !== "undefined" ? localStorage : null; } catch (error) { store = null; }
    }
    return creerMagasin(store);
  }

  function fetchDisponible(fetchFn) {
    if (typeof fetchFn === "function") return fetchFn;
    if (typeof fetch === "function") return fetch;
    return null;
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject({ status: 0, erreur: "timeout" });
      }, ms);
      promise.then(function (value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }, function (error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  function appeler(options) {
    options = options || {};
    var fetchFn = fetchDisponible(options.fetch);
    var etat = options.etat || {};
    var headers = { Accept: "application/json" };
    var url = (options.base || URL_BASE) + options.chemin;
    if (!fetchFn) return Promise.reject({ status: 0, erreur: "reseau" });
    if (options.corps) headers["Content-Type"] = "application/json";
    if (etat.id && etat.secret) headers.Authorization = "Bearer " + etat.id + "." + etat.secret;
    return withTimeout(fetchFn(url, {
      method: options.methode || "GET",
      headers: headers,
      body: options.corps ? JSON.stringify(options.corps) : undefined
    }).then(function (res) {
      return res.text().then(function (texte) {
        var data = {};
        if (texte) {
          try { data = JSON.parse(texte); } catch (error) { data = {}; }
        }
        if (!res.ok) {
          if (res.status === 503 && data && data.code === "d1_quota") signalerQuotaD1();
          throw { status: res.status, erreur: data.erreur || "erreur", data: data };
        }
        return data;
      });
    }), options.timeout || TIMEOUT_MS);
  }

  /* Limite quotidienne D1 atteinte côté serveur : un seul bandeau bilingue pour la page. */
  var quotaD1Signale = false;
  function texteQuotaD1(langue) {
    return langue === "en"
      ? "Online accounts, friends and scores are temporarily unavailable. The game continues; try again after 7 PM ET."
      : "Les comptes, les amis et les scores en ligne sont temporairement indisponibles. Le jeu continue ; réessaie après 19 h (HNE).";
  }
  function signalerQuotaD1() {
    if (quotaD1Signale) return;
    quotaD1Signale = true;
    try {
      if (typeof document === "undefined" || !document.body) return;
      var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
      var bandeau = document.getElementById("bandeau-quota-d1");
      if (!bandeau) {
        bandeau = document.createElement("p");
        bandeau.id = "bandeau-quota-d1";
        bandeau.className = "banner banner-quota-d1";
        bandeau.setAttribute("role", "status");
        var apres = document.getElementById("relais-panne");
        if (apres && apres.parentNode) apres.parentNode.insertBefore(bandeau, apres.nextSibling);
        else document.body.insertBefore(bandeau, document.body.firstChild);
      }
      bandeau.textContent = texteQuotaD1(langue);
      bandeau.hidden = false;
    } catch (error) { /* le jeu continue */ }
  }

  function sante(options) {
    return appeler({ fetch: options && options.fetch, base: options && options.base, chemin: "/v1/sante", methode: "GET" });
  }

  function creerProfil(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      chemin: "/v1/profil",
      methode: "POST",
      corps: {}
    });
  }

  function confirmerAge(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/profil/age",
      methode: "POST",
      corps: { ageOk: true }
    });
  }

  function lireProfil(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/profil",
      methode: "GET"
    });
  }

  function lireRecuperation(texte) {
    var raw = String(texte || "").trim();
    var point = raw.indexOf(".");
    var id, secret;
    if (point < 8) return null;
    id = raw.slice(0, point);
    secret = raw.slice(point + 1);
    if (!/^[A-Za-z0-9._:-]+$/.test(id) || id.length > 80) return null;
    if (!/^[A-Fa-f0-9]+$/.test(secret) || secret.length < 16 || secret.length > 128) return null;
    return { id: id, secret: secret };
  }

  function changerSurnom(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/profil/surnom",
      methode: "POST",
      corps: { surnom: nettoyerSurnom(options.surnom) }
    });
  }

  function demanderAmi(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/demandes",
      methode: "POST",
      corps: { code: normaliserCodeAmi(options.code) }
    });
  }

  function listerDemandes(options) {
    options = options || {};
    return appeler({ fetch: options.fetch, base: options.base, etat: options.etat, chemin: "/v1/demandes" });
  }

  function accepterDemande(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/demandes/accepter",
      methode: "POST",
      corps: { id: options.id }
    });
  }

  function refuserDemande(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/demandes/refuser",
      methode: "POST",
      corps: { id: options.id }
    });
  }

  function listerAmis(options) {
    options = options || {};
    return appeler({ fetch: options.fetch, base: options.base, etat: options.etat, chemin: "/v1/amis" });
  }

  function retirerAmi(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/amis/retirer",
      methode: "POST",
      corps: { id: options.id }
    });
  }

  function envoyerResultat(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/defi",
      methode: "POST",
      corps: {
        points: options.points,
        noms: options.noms,
        erreurs: options.erreurs
      }
    });
  }

  function classement(options) {
    options = options || {};
    var periode = options.periode === "semaine" ? "semaine" : "jour";
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/classement/" + periode
    });
  }

  function supprimerProfil(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/profil",
      methode: "DELETE"
    });
  }

  function fournisseurLiaison(value) {
    var nom = String(value || "").toLowerCase();
    if (nom === "x" || nom === "facebook") return nom;
    return "";
  }

  function lireLiaisons(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/auth",
      methode: "GET"
    });
  }

  function preparerLiaison(options) {
    options = options || {};
    var fournisseur = fournisseurLiaison(options.fournisseur);
    if (!fournisseur) return Promise.reject({ status: 400, erreur: "fournisseur inconnu" });
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/auth/" + fournisseur + "/debut",
      methode: "POST",
      corps: {}
    });
  }

  function delierCompte(options) {
    options = options || {};
    var fournisseur = fournisseurLiaison(options.fournisseur);
    if (!fournisseur) return Promise.reject({ status: 400, erreur: "fournisseur inconnu" });
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/auth/" + fournisseur,
      methode: "DELETE"
    });
  }

  function lireRetourLiaison(search) {
    var params;
    var liaison, fournisseur;
    try {
      params = new URLSearchParams(String(search || "").replace(/^\?/, ""));
    } catch (error) {
      return null;
    }
    liaison = params.get("liaison") || "";
    fournisseur = fournisseurLiaison(params.get("fournisseur"));
    if (!liaison) return null;
    if (liaison !== "ok" && liaison !== "refus" && liaison !== "erreur" && liaison !== "deja-lie" && liaison !== "non-configuree") {
      return null;
    }
    return { liaison: liaison, fournisseur: fournisseur };
  }

  function liaisonsAutorisees(etat, maintenant) {
    return fonctionsAutorisees(etat, maintenant);
  }

  var PRESENCE_EXPIRE_MS = 120000;
  var BATTEMENT_MS = 45000;
  var POLL_MS = 2000;
  var MODES_EN_LIGNE = ["chaine", "contre", "categorie", "coop", "equipes", "elimination"];
  var MODES_HORS_LIGNE = ["defi", "solo", "vrai-faux", "defi-ami"];

  function modeCompatible(mode) {
    return MODES_EN_LIGNE.indexOf(String(mode || "")) !== -1;
  }

  function statutAmi(ami, maintenant) {
    var vu, expire;
    ami = ami || {};
    if (ami.statut === "en-partie" || ami.statut === "en-ligne" || ami.statut === "hors-ligne") {
      if (ami.statut === "en-partie" && ami.ouverte && ami.salle) return "en-partie";
      if (ami.statut === "en-ligne") return "en-ligne";
      return ami.statut === "en-partie" ? "en-ligne" : "hors-ligne";
    }
    if (ami.visible === false) return "hors-ligne";
    vu = typeof ami.vu_ms === "number" ? ami.vu_ms : 0;
    expire = (typeof maintenant === "number" ? maintenant : Date.now()) - PRESENCE_EXPIRE_MS;
    if (!vu || vu < expire) return "hors-ligne";
    if (ami.ouverte && ami.salle) return "en-partie";
    return "en-ligne";
  }

  function libelleStatut(statut, lang) {
    if (statut === "en-partie") return lang === "en" ? "In a game" : "En partie";
    if (statut === "en-ligne") return lang === "en" ? "Online" : "En ligne";
    return lang === "en" ? "Offline" : "Hors ligne";
  }

  function peutRejoindre(ami) {
    return statutAmi(ami) === "en-partie" && !!(ami && ami.salle);
  }

  function joueurDansListe(liste, id) {
    var i, row;
    liste = Array.isArray(liste) ? liste : [];
    for (i = 0; i < liste.length; i++) {
      row = liste[i];
      if (row && (row.id === id || row.profilId === id || row.clientId === id)) return row;
    }
    return null;
  }

  function moiPresentDansSalle(snap, moiId) {
    var joueur, players, p;
    if (!snap || !moiId) return false;
    joueur = joueurDansListe(snap.joueurs, moiId);
    if (joueur) return joueur.connecte !== false;
    players = snap.etat && Array.isArray(snap.etat.players) ? snap.etat.players : [];
    p = joueurDansListe(players, moiId);
    return !!(p && p.connected !== false);
  }

  function fusionnerJoueursPartie(players, joueurs, options) {
    options = options || {};
    var out = [];
    var scores = options.scores && typeof options.scores === "object" ? options.scores : {};
    var nextId = typeof options.nextId === "number" ? options.nextId : 1;
    var inclureHote = options.inclureHote === true;
    var i, j, trouve, src, copie;
    players = Array.isArray(players) ? players : [];
    joueurs = Array.isArray(joueurs) ? joueurs : [];
    for (i = 0; i < players.length; i++) {
      src = players[i] || {};
      copie = {};
      for (j in src) {
        if (Object.prototype.hasOwnProperty.call(src, j)) copie[j] = src[j];
      }
      out.push(copie);
      if (typeof copie.id === "number" && copie.id >= nextId) nextId = copie.id + 1;
    }
    for (i = 0; i < joueurs.length; i++) {
      if (!joueurs[i] || !joueurs[i].id) continue;
      if (!inclureHote && joueurs[i].role === "hote") continue;
      trouve = false;
      for (j = 0; j < out.length; j++) {
        if (out[j].profilId === joueurs[i].id || out[j].clientId === joueurs[i].id) {
          out[j].connected = joueurs[i].connecte !== false;
          out[j].name = joueurs[i].surnom || out[j].name;
          out[j].profilId = joueurs[i].id;
          if (joueurs[i].role !== "hote") {
            out[j].seat = out[j].seat || "ami";
            out[j].clientId = out[j].clientId || joueurs[i].id;
          }
          trouve = true;
        }
      }
      if (!trouve && joueurs[i].role === "hote" && out.length && !out[0].profilId) {
        out[0].profilId = joueurs[i].id;
        out[0].name = joueurs[i].surnom || out[0].name;
        out[0].connected = joueurs[i].connecte !== false;
        trouve = true;
      }
      if (!trouve && out.length < 8) {
        out.push({
          id: nextId,
          name: joueurs[i].surnom || (joueurs[i].role === "hote" ? "Hôte" : "Ami"),
          seat: joueurs[i].role === "hote" ? "car" : "ami",
          clientId: joueurs[i].role === "hote" ? "" : joueurs[i].id,
          profilId: joueurs[i].id,
          connected: joueurs[i].connecte !== false
        });
        scores[nextId] = scores[nextId] || 0;
        nextId += 1;
      }
    }
    return { players: out, scores: scores, nextId: nextId };
  }

  function snapSalleUtile(data) {
    if (!data || typeof data !== "object") return false;
    if (data.erreur && !data.joueurs && !data.salle) return false;
    return !!(data.joueurs || data.salle || data.etat || typeof data.seq === "number");
  }

  function battrePresence(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/presence",
      methode: "POST",
      corps: {
        visible: options.visible === true,
        salle: options.salle || "",
        ouverte: options.ouverte === true,
        mode: options.mode || ""
      }
    });
  }

  function lirePresence(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/presence",
      methode: "GET"
    });
  }

  function creerSalle(options) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/salle",
      methode: "POST",
      corps: { mode: options.mode, ouverte: options.ouverte !== false }
    });
  }

  function lireSalle(options) {
    options = options || {};
    var chemin = "/v1/salle/" + encodeURIComponent(String(options.salle || ""));
    if (typeof options.depuis === "number") chemin += "/depuis?depuis=" + options.depuis;
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: chemin,
      methode: "GET"
    });
  }

  function actionSalle(options, suffixe, corps) {
    options = options || {};
    return appeler({
      fetch: options.fetch,
      base: options.base,
      etat: options.etat,
      chemin: "/v1/salle/" + encodeURIComponent(String(options.salle || "")) + suffixe,
      methode: "POST",
      corps: corps || {}
    });
  }

  function rejoindreSalle(options) {
    return actionSalle(options, "/rejoindre", {});
  }

  function connecterSalle(options) {
    return actionSalle(options, "/connecter", {});
  }

  function deconnecterSalle(options) {
    return actionSalle(options, "/deconnecter", {});
  }

  function envoyerNomSalle(options) {
    options = options || {};
    return actionSalle(options, "/nom", {
      nom: options.nom,
      points: options.points,
      accepteLocal: options.accepteLocal !== false
    });
  }

  function publierEtatSalle(options) {
    options = options || {};
    return actionSalle(options, "/etat", { etat: options.etatJeu || options.partie || {} });
  }

  function arbitrerSalle(options) {
    options = options || {};
    return actionSalle(options, "/arbitrage", {
      accepte: options.accepte === true,
      nom: options.nom,
      etat: options.etatJeu
    });
  }

  function retirerJoueurSalle(options) {
    options = options || {};
    return actionSalle(options, "/retirer", { id: options.id });
  }

  function ouvrirSalleAmis(options) {
    options = options || {};
    return actionSalle(options, "/ouvrir", { ouverte: options.ouverte !== false });
  }

  function fermerSalle(options) {
    return actionSalle(options, "/fermer", {});
  }

  function ticketSalle(options) {
    return actionSalle(options, "/ticket", {});
  }

  function urlWs(base, salle, ticket) {
    var racine = String(base || URL_BASE).replace(/^http/, "ws");
    return racine + "/v1/salle/" + encodeURIComponent(salle) + "/ws?ticket=" + encodeURIComponent(ticket);
  }

  function ouvrirLienSalle(options) {
    options = options || {};
    var etat = options.etat;
    var salle = options.salle;
    var onEtat = typeof options.onEtat === "function" ? options.onEtat : function () {};
    var onMode = typeof options.onMode === "function" ? options.onMode : function () {};
    var ferme = false;
    var ws = null;
    var pollTimer = 0;
    var seq = 0;
    var mode = "attente";

    function appliquer(data) {
      if (!snapSalleUtile(data)) return;
      if (typeof data.seq === "number") seq = data.seq;
      onEtat(data);
    }

    function lireMaintenant() {
      if (ferme) return;
      lireSalle({ fetch: options.fetch, base: options.base, etat: etat, salle: salle }).then(appliquer, function () {});
    }

    function pollOnce() {
      if (ferme) return;
      lireSalle({ fetch: options.fetch, base: options.base, etat: etat, salle: salle, depuis: seq }).then(appliquer, function () {});
    }

    function demarrerPoll() {
      if (ferme || pollTimer) return;
      mode = "poll";
      onMode(mode);
      pollOnce();
      pollTimer = setInterval(pollOnce, options.pollMs || POLL_MS);
    }

    function brancherWs(ticket) {
      var WS = options.WebSocket || (typeof WebSocket === "function" ? WebSocket : null);
      if (!WS) {
        demarrerPoll();
        return;
      }
      try {
        ws = new WS(urlWs(options.base, salle, ticket));
      } catch (error) {
        demarrerPoll();
        return;
      }
      ws.onopen = function () {
        mode = "ws";
        onMode(mode);
        try {
          ws.send(JSON.stringify({ type: "auth", id: etat && etat.id, surnom: etat && etat.surnom }));
        } catch (error) { /* ignore */ }
        lireMaintenant();
      };
      ws.onmessage = function (ev) {
        var data;
        try { data = JSON.parse(ev.data); } catch (error) { return; }
        if (data && data.salle) appliquer(data.salle);
        else appliquer(data);
      };
      ws.onerror = function () {
        try { ws.close(); } catch (error) { /* ignore */ }
      };
      ws.onclose = function () {
        ws = null;
        if (!ferme) demarrerPoll();
      };
    }

    lireMaintenant();

    ticketSalle({ fetch: options.fetch, base: options.base, etat: etat, salle: salle }).then(function (rep) {
      if (ferme) return;
      if (!rep || !rep.ticket) {
        demarrerPoll();
        return;
      }
      brancherWs(rep.ticket);
    }, function () {
      demarrerPoll();
    });

    return {
      mode: function () { return mode; },
      envoyer: function (payload) {
        if (ws && mode === "ws") {
          try { ws.send(JSON.stringify(payload || {})); return Promise.resolve(); } catch (error) { /* repli */ }
        }
        return Promise.resolve();
      },
      fermer: function () {
        ferme = true;
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = 0;
        if (ws) {
          try { ws.close(); } catch (error) { /* ignore */ }
          ws = null;
        }
      }
    };
  }


  var DELAI_VERIFIER_NOM = 1500;

  function verifierNom(nom, options) {
    options = options || {};
    var propre = String(nom == null ? "" : nom).replace(/\s+/g, " ").trim();
    if (!propre) return Promise.resolve({ ok: false, trouve: false, offline: false });
    var enLigne = typeof options.onLine === "boolean"
      ? options.onLine
      : (typeof navigator === "undefined" || navigator.onLine !== false);
    if (!enLigne) return Promise.resolve({ ok: false, trouve: false, offline: true });
    var fn = options.fetch || (typeof fetch === "function" ? fetch : null);
    if (!fn) return Promise.resolve({ ok: false, trouve: false, offline: true });
    var baseUrl = String(options.base || URL_BASE).replace(/\/$/, "");
    var delai = typeof options.timeoutMs === "number" && options.timeoutMs > 0
      ? options.timeoutMs
      : DELAI_VERIFIER_NOM;
    /* POST avec le nom dans le corps : le nom n'apparaît jamais dans l'URL (Loi 25). */
    var url = baseUrl + "/noms/verifier";
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var fini = false;
    var timer = 0;
    return new Promise(function (resolve) {
      function terminer(rep) {
        if (fini) return;
        fini = true;
        if (timer) clearTimeout(timer);
        resolve(rep);
      }
      timer = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        terminer({ ok: false, trouve: false, timeout: true });
      }, delai);
      var req;
      try {
        req = fn(url, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ n: propre }),
          signal: ctrl ? ctrl.signal : undefined
        });
      } catch (err) {
        terminer({ ok: false, trouve: false, erreur: err && err.message ? err.message : "fetch" });
        return;
      }
      Promise.resolve(req).then(function (res) {
        if (!res || !res.ok) {
          terminer({ ok: false, trouve: false, status: res ? res.status : 0 });
          return;
        }
        return res.json().then(function (data) {
          if (data && data.trouve === true && data.nom) {
            terminer({
              ok: true,
              trouve: true,
              qid: data.qid || "",
              nom: String(data.nom),
              themes: Array.isArray(data.themes) ? data.themes : [],
              popularite: typeof data.popularite === "number" ? data.popularite : 0,
              pays: data.pays || ""
            });
            return;
          }
          terminer({ ok: true, trouve: false });
        }, function () {
          terminer({ ok: false, trouve: false, erreur: "json" });
        });
      }, function (err) {
        terminer({ ok: false, trouve: false, erreur: err && err.message ? err.message : "reseau" });
      });
    });
  }

  function fonctionsEnLigneIndispo(error) {
    return !error || error.status === 0 || error.status === 503;
  }

  function codeRecuperation(etat) {
    etat = copierEtat(etat);
    if (!etat.id || !etat.secret) return "";
    return etat.id + "." + etat.secret;
  }

  return {
    URL_BASE: URL_BASE,
    signalerQuotaD1: signalerQuotaD1,
    KEY: KEY,
    ALPHABET_CODE: ALPHABET_CODE,
    LIMITE_CODE: LIMITE_CODE,
    LIMITE_SURNOM: LIMITE_SURNOM,
    anneeValide: anneeValide,
    anneeCourante: anneeCourante,
    ageCertainAuMoins14: ageCertainAuMoins14,
    moinsDe14Possible: moinsDe14Possible,
    etatVide: etatVide,
    copierEtat: copierEtat,
    normaliserCodeAmi: normaliserCodeAmi,
    codeAmiValide: codeAmiValide,
    extraireCode: extraireCode,
    codeDepuisTexte: codeDepuisTexte,
    nettoyerSurnom: nettoyerSurnom,
    fonctionsAutorisees: fonctionsAutorisees,
    ecranSuivant: ecranSuivant,
    jourEst: jourEst,
    phraseRang: phraseRang,
    creerMagasin: creerMagasin,
    openLocal: openLocal,
    sante: sante,
    DELAI_VERIFIER_NOM: DELAI_VERIFIER_NOM,
    verifierNom: verifierNom,
    creerProfil: creerProfil,
    confirmerAge: confirmerAge,
    lireProfil: lireProfil,
    lireRecuperation: lireRecuperation,
    changerSurnom: changerSurnom,
    demanderAmi: demanderAmi,
    listerDemandes: listerDemandes,
    accepterDemande: accepterDemande,
    refuserDemande: refuserDemande,
    listerAmis: listerAmis,
    retirerAmi: retirerAmi,
    envoyerResultat: envoyerResultat,
    classement: classement,
    supprimerProfil: supprimerProfil,
    codeRecuperation: codeRecuperation,
    fournisseurLiaison: fournisseurLiaison,
    lireLiaisons: lireLiaisons,
    preparerLiaison: preparerLiaison,
    delierCompte: delierCompte,
    lireRetourLiaison: lireRetourLiaison,
    liaisonsAutorisees: liaisonsAutorisees,
    PRESENCE_EXPIRE_MS: PRESENCE_EXPIRE_MS,
    BATTEMENT_MS: BATTEMENT_MS,
    POLL_MS: POLL_MS,
    MODES_EN_LIGNE: MODES_EN_LIGNE,
    MODES_HORS_LIGNE: MODES_HORS_LIGNE,
    modeCompatible: modeCompatible,
    statutAmi: statutAmi,
    libelleStatut: libelleStatut,
    peutRejoindre: peutRejoindre,
    joueurDansListe: joueurDansListe,
    moiPresentDansSalle: moiPresentDansSalle,
    fusionnerJoueursPartie: fusionnerJoueursPartie,
    snapSalleUtile: snapSalleUtile,
    battrePresence: battrePresence,
    lirePresence: lirePresence,
    creerSalle: creerSalle,
    lireSalle: lireSalle,
    rejoindreSalle: rejoindreSalle,
    connecterSalle: connecterSalle,
    deconnecterSalle: deconnecterSalle,
    envoyerNomSalle: envoyerNomSalle,
    publierEtatSalle: publierEtatSalle,
    arbitrerSalle: arbitrerSalle,
    retirerJoueurSalle: retirerJoueurSalle,
    ouvrirSalleAmis: ouvrirSalleAmis,
    fermerSalle: fermerSalle,
    ticketSalle: ticketSalle,
    ouvrirLienSalle: ouvrirLienSalle,
    fonctionsEnLigneIndispo: fonctionsEnLigneIndispo
  };
});

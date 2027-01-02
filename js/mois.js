/* Catégorie du mois : calendrier mensuel et bonus de la catégorie. Aucun DOM.
   Le mois suit l'heure de Toronto. Un mois sans entrée n'a pas de catégorie. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kekun = root.Kekun || {};
  root.Kekun.mois = api;
  root.Mois = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var FUSEAU = "America/Toronto";

  /* Une entrée par mois préparé. mode : id du mode mis de l'avant (chaine = Classique). */
  var CALENDRIER = [
    { annee: 2027, mois: 1, categorie: "hockey", libelle: { fr: "Hockey", en: "Hockey" }, mode: "chaine", liste: "data/hockey-top.json" }
  ];

  /* Listes locales par catégorie (même format que celebrites.json). */
  var listes = {};
  /* Réponses de la base de noms : nom normalisé -> thèmes. */
  var themesBase = {};
  var chargement = null;

  function dateValide(d) {
    if (d == null) return new Date();
    var x = d instanceof Date ? d : new Date(d);
    return isNaN(x.getTime()) ? new Date() : x;
  }

  function moisToronto(d) {
    var date = dateValide(d);
    var annee = date.getFullYear();
    var mois = date.getMonth() + 1;
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric", month: "numeric" }).formatToParts(date);
      var i;
      for (i = 0; i < parts.length; i++) {
        if (parts[i].type === "year") annee = parseInt(parts[i].value, 10);
        if (parts[i].type === "month") mois = parseInt(parts[i].value, 10);
      }
    } catch (error) { /* sans Intl : heure locale */ }
    return { annee: annee, mois: mois };
  }

  function entree(d) {
    var m = moisToronto(d);
    var i;
    for (i = 0; i < CALENDRIER.length; i++) {
      if (CALENDRIER[i].annee === m.annee && CALENDRIER[i].mois === m.mois) return CALENDRIER[i];
    }
    return null;
  }

  /* Pour Pixel : { categorie, libelle: { fr, en }, mode } ou null. */
  function courant(d) {
    var e = entree(d);
    if (!e) return null;
    return {
      categorie: e.categorie,
      libelle: { fr: e.libelle.fr, en: e.libelle.en },
      mode: e.mode
    };
  }

  function normaliser(nom) {
    var N = root.Noms;
    if (N && typeof N.normalizeName === "function") return N.normalizeName(nom);
    var t = String(nom == null ? "" : nom);
    if (typeof t.normalize === "function") t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function definirListe(categorie, liste) {
    var index = {};
    var i, j, item, cle;
    if (!Array.isArray(liste)) liste = [];
    for (i = 0; i < liste.length; i++) {
      item = liste[i];
      if (!item || !item.nom) continue;
      cle = normaliser(item.nom);
      if (cle) index[cle] = 1;
      if (Array.isArray(item.alias)) {
        for (j = 0; j < item.alias.length; j++) {
          cle = normaliser(item.alias[j]);
          if (cle) index[cle] = 1;
        }
      }
    }
    listes[categorie] = index;
    return Object.keys(index).length;
  }

  function chargerListe() {
    if (chargement) return chargement;
    var e = null;
    var i;
    for (i = 0; i < CALENDRIER.length; i++) if (CALENDRIER[i].liste) { e = CALENDRIER[i]; break; }
    if (!e || typeof root.fetch !== "function" || typeof module === "object" && module.exports && typeof window === "undefined") {
      chargement = Promise.resolve(false);
      return chargement;
    }
    var url = root.Version && root.Version.asset ? root.Version.asset(e.liste) : e.liste;
    var categorie = e.categorie;
    chargement = root.fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      return res && res.ok ? res.json() : [];
    }).then(function (data) {
      definirListe(categorie, data);
      return true;
    }, function () { return false; });
    return chargement;
  }

  function noterBase(nom, themes, nomOfficiel) {
    if (!Array.isArray(themes)) return;
    var copie = themes.slice();
    var cle = normaliser(nom);
    if (cle) themesBase[cle] = copie;
    cle = normaliser(nomOfficiel);
    if (cle) themesBase[cle] = copie;
  }

  function dansListe(categorie, nom) {
    var index = listes[categorie];
    var cle = normaliser(nom);
    return !!(index && cle && index[cle]);
  }

  function baseTheme(categorie, nom) {
    var cle = normaliser(nom);
    var t = cle ? themesBase[cle] : null;
    return !!(t && t.indexOf(categorie) !== -1);
  }

  /* Un nom accepté appartient-il à la catégorie du mois ?
     Hockey : présent dans hockey-top.json (nom ou alias), trouvé par la base de noms
     avec le thème hockey (person.themes ou réponse gardée de Amis.verifierNom). */
  function appartient(nom, person, d) {
    var e = entree(d);
    if (!e) return false;
    var cat = e.categorie;
    var noms = [nom];
    if (person && person.name) noms.push(person.name);
    var i;
    for (i = 0; i < noms.length; i++) {
      if (!noms[i]) continue;
      if (dansListe(cat, noms[i])) return true;
      if (baseTheme(cat, noms[i])) return true;
    }
    if (person && Array.isArray(person.themes) && person.themes.indexOf(cat) !== -1) return true;
    return false;
  }

  /* Facteur de la catégorie du mois : 2 si le nom en fait partie, sinon 1. */
  function facteur(nom, person, d) {
    return appartient(nom, person, d) ? 2 : 1;
  }

  function brancherBase() {
    var A = root.Amis;
    if (!A || typeof A.verifierNom !== "function" || A.verifierNom._mois) return;
    var original = A.verifierNom;
    var enveloppe = function (nom, options) {
      return original.call(A, nom, options).then(function (rep) {
        if (rep && rep.trouve) noterBase(nom, rep.themes || [], rep.nom);
        return rep;
      });
    };
    enveloppe._mois = true;
    A.verifierNom = enveloppe;
  }

  if (typeof window !== "undefined" && root === window) {
    brancherBase();
    chargerListe();
  }

  return {
    FUSEAU: FUSEAU,
    CALENDRIER: CALENDRIER,
    moisToronto: moisToronto,
    courant: courant,
    normaliser: normaliser,
    definirListe: definirListe,
    chargerListe: chargerListe,
    noterBase: noterBase,
    appartient: appartient,
    facteur: facteur,
    brancherBase: brancherBase
  };
});

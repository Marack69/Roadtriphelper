/* Catégorie imposée : table locale, mots-clés, points et phrases. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Categorie = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "categorie";
  /* Nom peu courant : champ p (sitelinks Wikidata) au plus 40.
     Dans data/celebrites.json, p va de 3 à 348, médiane 88, 10e percentile 38. */
  var SEUIL_PEU_COURANT = 40;
  var BONUS_PEU_COURANT = 3;
  var IDS = ["acteurs", "musique", "sportifs"];

  var CATALOGUE = [
    {
      id: "acteurs",
      label: "Acteurs et actrices",
      labelEn: "Actors and actresses",
      spoken: "acteurs",
      spokenEn: "actors",
      nomFr: "acteur",
      nomEn: "actor",
      unFr: "un acteur",
      unEn: "an actor",
      refusFr: "Ce n'est pas un acteur.",
      refusEn: "That's not an actor.",
      aliases: ["acteur", "acteurs", "actrice", "actrices", "actor", "actors", "actress", "actresses"]
    },
    {
      id: "musique",
      label: "Chanteurs et chanteuses",
      labelEn: "Singers",
      spoken: "chanteurs",
      spokenEn: "singers",
      nomFr: "chanteur",
      nomEn: "singer",
      unFr: "un chanteur",
      unEn: "a singer",
      refusFr: "Ce n'est pas un chanteur.",
      refusEn: "That's not a singer.",
      aliases: ["chanteur", "chanteurs", "chanteuse", "chanteuses", "singer", "singers", "musique", "music"]
    },
    {
      id: "sportifs",
      label: "Sportifs",
      labelEn: "Athletes",
      spoken: "sportifs",
      spokenEn: "athletes",
      nomFr: "sportif",
      nomEn: "athlete",
      unFr: "un sportif",
      unEn: "an athlete",
      refusFr: "Ce n'est pas un sportif.",
      refusEn: "That's not an athlete.",
      aliases: ["sportif", "sportifs", "sportive", "sportives", "athlete", "athletes", "sport", "sports"]
    }
  ];

  var MOTS = {
    acteurs: [
      "acteur", "actrice", "actor", "actress", "comedien", "comedienne"
    ],
    musique: [
      "chanteur", "chanteuse", "singer", "rappeur", "rappeuse", "rapper",
      "musicien", "musicienne", "musician", "guitariste", "pianiste",
      "bassiste", "batteur", "violoniste", "compositeur", "compositrice",
      "composer", "auteur compositeur", "auteure compositrice",
      "auteur compositeur interprete", "songwriter"
    ],
    sportifs: [
      "footballeur", "footballeuse", "footballer", "hockey", "tennis",
      "tennisman", "basketball", "basket ball", "basket", "soccer",
      "baseball", "base ball", "cycliste", "cyclist", "nageur", "nageuse",
      "swimmer", "boxeur", "boxer", "athlete", "sportif", "sportive",
      "pilote automobile", "formule 1", "formule un", "racing driver",
      "joueur de football", "joueuse de football", "joueur de hockey",
      "joueuse de hockey", "joueur de tennis", "joueuse de tennis",
      "joueur de soccer", "joueur de basketball", "joueur de basket",
      "joueur de basket ball", "joueur americain de basketball",
      "joueur americain de football", "joueur canadien de soccer",
      "joueur canadien de hockey", "plongeur", "gymnaste", "gymnast",
      "skieur", "skieuse", "skier", "golfeur", "golfer", "rugby", "cricket",
      "lutteur", "wrestler"
    ]
  };

  var HORS_SPORT = ["echecs", "chess", "cartes", "poker", "bridge"];
  /* Classements trop larges : un dramaturge, un politicien ou un écrivain
     n'est pas un acteur du seul fait d'avoir joué ; un compositeur n'est
     pas un chanteur. Le premier rôle de la description tranche. */
  var POLITIQUE = ["homme d etat", "femme d etat", "politicien", "politicienne", "president", "presidente"];
  var ECRIT_DABORD = ["dramaturge", "poete", "poete comique", "ecrivain", "ecrivaine", "romancier", "romanciere", "theoricien", "philosophe"];
  var CHANTE = ["chanteur", "chanteuse", "singer", "rappeur", "rappeuse", "rapper", "interprete"];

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

  function liste() {
    return CATALOGUE.slice();
  }

  function parId(id) {
    var i;
    for (i = 0; i < CATALOGUE.length; i++) {
      if (CATALOGUE[i].id === id) return CATALOGUE[i];
    }
    return null;
  }

  function valide(id) {
    return !!parId(id);
  }

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function libelle(id, lang) {
    var cat = parId(id);
    if (!cat) return "";
    return langOf(lang) === "en" ? cat.labelEn : cat.label;
  }

  function matchCategorie(phrase) {
    var folded = fold(phrase);
    var i, cat, a, alias;
    if (!folded) return null;
    for (i = 0; i < CATALOGUE.length; i++) {
      cat = CATALOGUE[i];
      if (folded === cat.id || folded === fold(cat.label) || folded === fold(cat.labelEn) ||
          folded === fold(cat.spoken) || folded === fold(cat.spokenEn)) {
        return cat;
      }
      for (a = 0; a < cat.aliases.length; a++) {
        alias = fold(cat.aliases[a]);
        if (alias && (folded === alias || folded.indexOf(alias) !== -1)) return cat;
      }
    }
    return null;
  }

  function contientMot(folded, mot) {
    var needle = fold(mot);
    if (!folded || !needle) return false;
    return (" " + folded + " ").indexOf(" " + needle + " ") !== -1;
  }

  function premierRole(desc) {
    var brut = String(desc || "").split(/[,;]/)[0];
    return fold(brut);
  }

  function contientUn(folded, liste) {
    var i;
    for (i = 0; i < liste.length; i++) {
      if (contientMot(folded, liste[i])) return true;
    }
    return false;
  }

  function commenceParUn(folded, liste) {
    var i, mot;
    for (i = 0; i < liste.length; i++) {
      mot = fold(liste[i]);
      if (folded === mot || folded.indexOf(mot + " ") === 0) return true;
    }
    return false;
  }

  function acteurRecevable(desc) {
    var folded = fold(desc);
    var tete = premierRole(desc);
    if (!folded) return false;
    if (contientUn(folded, POLITIQUE)) return false;
    if (commenceParUn(tete, ECRIT_DABORD)) return false;
    if (commenceParUn(tete, ["footballeur", "footballeuse", "joueur", "joueuse"])) return false;
    if (/\b(personnage|album|film|chanson|single)\b/.test(folded) &&
        !contientUn(folded, ["acteur", "actrice", "comedien", "comedienne"])) {
      return false;
    }
    return true;
  }

  function chanteurRecevable(desc) {
    var folded = fold(desc);
    var tete = premierRole(desc);
    if (!folded) return false;
    if (contientUn(folded, CHANTE)) return true;
    if (folded.indexOf("auteur compositeur interprete") !== -1) return true;
    if (folded.indexOf("auteur compositeur") !== -1 || folded.indexOf("auteure compositrice") !== -1) return true;
    if (commenceParUn(tete, ["ecrivain", "ecrivaine", "philosophe", "poete", "dramaturge",
        "theologien", "cineaste", "realisateur", "astronome"])) {
      return false;
    }
    if (folded.indexOf("grandfather of composer") !== -1) return false;
    if (contientMot(folded, "compositeur") || contientMot(folded, "compositrice") ||
        contientMot(folded, "composer")) {
      return false;
    }
    if (contientMot(folded, "musicien") || contientMot(folded, "musicienne") ||
        contientMot(folded, "musician") || contientMot(folded, "guitariste") ||
        contientMot(folded, "pianiste") || contientMot(folded, "bassiste") ||
        contientMot(folded, "batteur") || contientMot(folded, "violoniste") ||
        contientMot(folded, "sitariste")) {
      return true;
    }
    return false;
  }

  function classerDescription(desc) {
    var folded = fold(desc);
    var out = [];
    var id, i, mots, hit, h;
    if (!folded) return out;
    for (i = 0; i < IDS.length; i++) {
      id = IDS[i];
      mots = MOTS[id];
      hit = false;
      for (h = 0; h < mots.length; h++) {
        if (contientMot(folded, mots[h])) {
          hit = true;
          break;
        }
      }
      if (id === "sportifs" && hit) {
        for (h = 0; h < HORS_SPORT.length; h++) {
          if (contientMot(folded, HORS_SPORT[h]) && folded.indexOf("hockey") === -1 &&
              folded.indexOf("tennis") === -1 && folded.indexOf("football") === -1) {
            hit = false;
            break;
          }
        }
      }
      if (id === "acteurs" && hit && !acteurRecevable(desc)) hit = false;
      if (id === "musique" && hit && !chanteurRecevable(desc)) hit = false;
      if (hit) out.push(id);
    }
    return out;
  }

  function clairementHors(desc, categorieId) {
    var folded = fold(desc);
    var cats = classerDescription(desc);
    if (!folded) return false;
    if (cats.indexOf(categorieId) !== -1) return false;
    if (cats.length) return true;
    return /\b(physicien|philosophe|ecrivain|ecrivaine|roi|reine|pape|president|homme d etat|femme d etat|peintre|poete|chimiste|mathematicien)\b/.test(folded);
  }

  function codesDe(table, nom) {
    var noms, cle, keys, i;
    if (!table || !nom) return "";
    noms = table.noms && typeof table.noms === "object" ? table.noms : table;
    if (noms[nom]) return String(noms[nom]);
    cle = fold(nom);
    if (noms[cle]) return String(noms[cle]);
    keys = Object.keys(noms);
    for (i = 0; i < keys.length; i++) {
      if (fold(keys[i]) === cle) return String(noms[keys[i]]);
    }
    return "";
  }

  function lettreDe(id) {
    if (id === "acteurs") return "a";
    if (id === "musique") return "m";
    if (id === "sportifs") return "s";
    return "";
  }

  function dansTable(table, nom, categorieId) {
    var codes = codesDe(table, nom);
    var lettre = lettreDe(categorieId);
    if (!codes || !lettre) return false;
    return codes.indexOf(lettre) !== -1;
  }

  function nomDansTable(table, nom) {
    return !!codesDe(table, nom);
  }

  function juger(options) {
    options = options || {};
    var categorieId = options.categorieId || "";
    var nom = String(options.nom || "").replace(/\s+/g, " ").trim();
    var desc = String(options.description || "");
    var table = options.table || null;
    var local = options.local === true;
    var cats, lang, cat;
    lang = langOf(options.lang);
    cat = parId(categorieId);
    if (!cat || !nom) {
      return { action: "accepter", raison: "hors-mode", lettreInchangee: false };
    }
    if (table && (local || nomDansTable(table, nom) || codesDe(table, nom))) {
      if (dansTable(table, nom, categorieId)) {
        return { action: "accepter", raison: "table", lettreInchangee: false };
      }
      if (local || nomDansTable(table, nom) || options.connuLocal === true) {
        return {
          action: "refuser",
          raison: "hors-categorie",
          lettreInchangee: true,
          phrase: lang === "en" ? cat.refusEn : cat.refusFr
        };
      }
    }
    if (local || options.connuLocal === true) {
      if (dansTable(table, nom, categorieId)) {
        return { action: "accepter", raison: "table", lettreInchangee: false };
      }
      return {
        action: "refuser",
        raison: "hors-categorie",
        lettreInchangee: true,
        phrase: lang === "en" ? cat.refusEn : cat.refusFr
      };
    }
    cats = classerDescription(desc);
    if (cats.indexOf(categorieId) !== -1) {
      return { action: "accepter", raison: "description", lettreInchangee: false };
    }
    if (clairementHors(desc, categorieId)) {
      return {
        action: "refuser",
        raison: "hors-categorie",
        lettreInchangee: true,
        phrase: lang === "en" ? cat.refusEn : cat.refusFr
      };
    }
    return {
      action: "confirmer",
      raison: "incertain",
      lettreInchangee: true,
      phrase: questionConfirmation(categorieId, lang)
    };
  }

  function peuCourant(p) {
    return typeof p === "number" && isFinite(p) && p > 0 && p <= SEUIL_PEU_COURANT;
  }

  function bonusPeuCourant(p) {
    return peuCourant(p) ? BONUS_PEU_COURANT : 0;
  }

  function pointsTour(base, p) {
    var total = typeof base === "number" && isFinite(base) ? base : 0;
    return total + bonusPeuCourant(p);
  }

  function questionCategorie(lang) {
    if (langOf(lang) === "en") return "Which category? Actors, singers, or athletes.";
    return "Quelle catégorie? Acteurs, chanteurs ou sportifs.";
  }

  function questionConfirmation(categorieId, lang) {
    var cat = parId(categorieId);
    if (!cat) return langOf(lang) === "en" ? "Does that fit the category? Yes or no." : "Ça entre dans la catégorie? Oui ou non.";
    if (langOf(lang) === "en") return "Is that " + cat.unEn + "? Say yes or no.";
    return "C'est bien " + cat.unFr + " ? Dis oui ou non.";
  }

  function annonceTour(categorieId, prenom, lettre, lang) {
    var cat = parId(categorieId);
    var nom = String(prenom || "").replace(/\s+/g, " ").trim();
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    if (!cat) return "";
    if (langOf(lang) === "en") {
      if (!L) return "Category: " + cat.spokenEn + ". Your turn, " + nom + ", " + cat.unEn + ".";
      return "Category: " + cat.spokenEn + ". Your turn, " + nom + ", " + cat.unEn + " whose name starts with " + L + ".";
    }
    if (!L) return "Catégorie : " + cat.spoken + ". À toi, " + nom + ", " + cat.unFr + ".";
    return "Catégorie : " + cat.spoken + ". À toi, " + nom + ", " + cat.unFr + " qui commence par " + L + ".";
  }

  function texteFin(categorieId, lang) {
    var label = libelle(categorieId, lang);
    if (!label) return "";
    return langOf(lang) === "en" ? "Category: " + label : "Catégorie : " + label;
  }

  function modeHistorique(categorieId, lang) {
    var base = langOf(lang) === "en" ? "Imposed category" : "Catégorie imposée";
    var label = libelle(categorieId, lang);
    return label ? base + " · " + label : base;
  }

  function idsDepuisCodes(codes) {
    var out = [];
    var text = String(codes || "");
    if (text.indexOf("a") !== -1) out.push("acteurs");
    if (text.indexOf("m") !== -1) out.push("musique");
    if (text.indexOf("s") !== -1) out.push("sportifs");
    return out;
  }

  return {
    TYPE_ID: TYPE_ID,
    SEUIL_PEU_COURANT: SEUIL_PEU_COURANT,
    BONUS_PEU_COURANT: BONUS_PEU_COURANT,
    IDS: IDS.slice(),
    MOTS: MOTS,
    actif: actif,
    liste: liste,
    parId: parId,
    valide: valide,
    libelle: libelle,
    matchCategorie: matchCategorie,
    classerDescription: classerDescription,
    acteurRecevable: acteurRecevable,
    chanteurRecevable: chanteurRecevable,
    clairementHors: clairementHors,
    codesDe: codesDe,
    dansTable: dansTable,
    nomDansTable: nomDansTable,
    juger: juger,
    peuCourant: peuCourant,
    bonusPeuCourant: bonusPeuCourant,
    pointsTour: pointsTour,
    questionCategorie: questionCategorie,
    questionConfirmation: questionConfirmation,
    annonceTour: annonceTour,
    texteFin: texteFin,
    modeHistorique: modeHistorique,
    idsDepuisCodes: idsDepuisCodes,
    fold: fold
  };
});

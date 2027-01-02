/* Règle du jeu des noms. Aucun DOM, aucun réseau.
   La lettre imposée au prénom suivant est la première lettre du nom
   de famille. Les particules et les suffixes ne comptent pas.
   Un nom d'un seul mot (Madonna) donne sa dernière lettre. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.Noms = api;
  }
})(function () {
  "use strict";

  var PARTICLES = {
    DE: 1, DU: 1, DES: 1, LA: 1, LE: 1, VAN: 1, VON: 1, DI: 1, DA: 1
  };
  var SUFFIXES = { JR: 1, SR: 1, II: 1, III: 1 };

  function fold(value) {
    var text = String(value)
      .replace(/\u0153/g, "oe")
      .replace(/\u0152/g, "OE")
      .replace(/\u00e6/g, "ae")
      .replace(/\u00c6/g, "AE");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text;
  }

  function lettersOnly(value) {
    var folded = fold(value);
    var out = "";
    for (var i = 0; i < folded.length; i++) {
      var c = folded.charAt(i).toUpperCase();
      if (c >= "A" && c <= "Z") out += c;
    }
    return out;
  }

  function isKeepChar(ch) {
    if (ch === "'" || ch === "-") return true;
    if (ch >= "0" && ch <= "9") return true;
    return ch.toLowerCase() !== ch.toUpperCase();
  }

  function cleanToken(raw) {
    var start = 0;
    var end = raw.length;
    while (start < end && !isKeepChar(raw.charAt(start))) start++;
    while (end > start && !isKeepChar(raw.charAt(end - 1))) end--;
    return raw.slice(start, end);
  }

  function tokenize(fullName) {
    if (fullName === null || fullName === undefined) return [];
    var cleaned = String(fullName)
      .replace(/[\u2019\u2018\u02BC]/g, "'")
      .replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, "-")
      .replace(/[\u00a0\u202f\u2007\u2009\u200a]/g, " ")
      .trim();
    if (!cleaned) return [];
    var raw = cleaned.split(/\s+/);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var token = cleanToken(raw[i]);
      if (token) out.push(token);
    }
    return out;
  }

  function isParticle(token) {
    return PARTICLES[lettersOnly(token)] === 1;
  }

  function isSuffix(token) {
    return SUFFIXES[lettersOnly(token)] === 1;
  }

  function chainInfo(fullName) {
    var tokens = tokenize(fullName);
    if (!tokens.length) return null;
    while (tokens.length > 1 && isSuffix(tokens[tokens.length - 1])) {
      tokens.pop();
    }
    if (!tokens.length) return null;

    if (tokens.length === 1) {
      var mono = lettersOnly(tokens[0]);
      if (!mono) return null;
      return {
        letter: mono.charAt(mono.length - 1),
        kind: "mononyme",
        source: tokens[0]
      };
    }

    var surname = null;
    for (var i = tokens.length - 1; i >= 0; i--) {
      if (!isParticle(tokens[i])) {
        surname = tokens[i];
        break;
      }
    }
    if (!surname) return null;
    var part = surname.split("-")[0];
    var letters = lettersOnly(part);
    if (!letters) return null;
    return {
      letter: letters.charAt(0),
      kind: "famille",
      source: part
    };
  }

  function chainLetter(fullName) {
    var info = chainInfo(fullName);
    return info ? info.letter : null;
  }

  function firstNameLetter(fullName) {
    var tokens = tokenize(fullName);
    if (!tokens.length) return null;
    var letters = lettersOnly(tokens[0]);
    if (!letters) return null;
    return letters.charAt(0);
  }

  function firstNameMatches(fullName, required) {
    var letter = firstNameLetter(fullName);
    if (!letter) return false;
    if (required === null || required === undefined || required === "") return true;
    var need = lettersOnly(String(required));
    if (!need) return false;
    return letter === need.charAt(0);
  }

  function normalizeName(fullName) {
    var tokens = tokenize(fullName);
    var parts = [];
    for (var i = 0; i < tokens.length; i++) {
      var letters = lettersOnly(tokens[i]);
      if (letters) parts.push(letters.toLowerCase());
    }
    return parts.join(" ");
  }

  function pointsForOccurrence(mode, occurrence) {
    if (typeof occurrence !== "number" || occurrence < 1) return 0;
    if (mode === "libre") return 1;
    if (mode === "strict") return occurrence === 1 ? 1 : 0;
    if (mode === "degressif") return Math.pow(0.5, occurrence - 1);
    return null;
  }

  function formatFr(value) {
    if (typeof value !== "number" || !isFinite(value)) return "—";
    var negative = value < 0;
    var rounded = Math.round(Math.abs(value) * 10000) / 10000;
    var text = rounded.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
    text = text.replace(".", ",");
    return negative ? "-" + text : text;
  }

  function formatPoints(value, lang) {
    var en = (lang || uiLang()) === "en";
    if (en) {
      var rounded = Math.round(Math.abs(value) * 10000) / 10000;
      var text = String(rounded);
      var word = Math.abs(value) === 1 ? "point" : "points";
      return (value < 0 ? "-" : "") + text + " " + word;
    }
    var fr = formatFr(value);
    return fr + (value >= 2 ? " points" : " point");
  }

  var PLAYER_MIN = 1;
  var PLAYER_MAX = 8;
  /* Ajouter un type ici. Un seul type est retenu tout de suite.
     Plusieurs types sont proposés, puis le choix est retenu tout de suite. */
  var PARTY_TYPES = [
    {
      id: "chaine",
      label: "Chaîne des noms célèbres",
      labelEn: "Chain of famous names",
      spoken: "la chaîne des noms célèbres",
      spokenEn: "the chain of famous names",
      aliases: ["classique", "classic", "chaine", "chain"],
      scoreMode: "strict",
      chrono: false,
      rules: "Le prénom suivant commence par l’initiale du nom de famille : Stallone donne S. Un nom d’un seul mot, comme Madonna, donne sa dernière lettre. Les accents ne comptent pas. Un nom vaut la somme Scrabble de ses lettres. Si le prénom et le nom commencent par la même lettre, comme Tina Turner, les points sont doublés. Si un nom peut désigner plusieurs personnes, Claudia demande de qui il s’agit. Un nom ne compte qu'une fois par partie."
    },
    {
      id: "contre",
      label: "Contre-la-montre",
      labelEn: "Time attack",
      spoken: "contre-la-montre",
      spokenEn: "time attack",
      aliases: ["contre la montre", "contre-la-montre", "time attack", "timeattack"],
      scoreMode: "strict",
      chrono: true,
      toursChacun: 3,
      rules: "Même chaîne, avec un temps limité pour répondre. Quinze secondes par défaut, ou dix, ou vingt. Les points Scrabble, plus deux si la réponse arrive en moins de cinq secondes. Temps écoulé : zéro point, le tour passe, la lettre ne change pas. Trois tours chacun."
    },
    {
      id: "defi",
      label: "Défi du jour",
      labelEn: "Daily challenge",
      spoken: "le défi du jour",
      spokenEn: "the daily challenge",
      aliases: ["defi du jour", "défi du jour", "daily challenge", "dailychallenge"],
      scoreMode: "strict",
      chrono: false,
      defi: true,
      rules: "Chaque jour, le même défi pour tout le monde : dix noms, à partir de la lettre du jour. Points habituels, moins deux par nom refusé ou par passe. Fin après dix noms ou trois erreurs."
    },
    {
      id: "categorie",
      label: "Catégorie imposée",
      labelEn: "Imposed category",
      spoken: "la catégorie imposée",
      spokenEn: "the imposed category",
      aliases: ["categorie imposee", "catégorie imposée", "categorie", "imposed category", "category"],
      scoreMode: "strict",
      chrono: false,
      categorie: true,
      rules: "Même chaîne, avec une catégorie choisie avant la partie. Un nom hors catégorie est refusé, la lettre ne change pas. Points habituels, plus trois si le nom est peu courant."
    },
    {
      id: "solo",
      label: "Solo contre Claudia",
      labelEn: "Solo vs Claudia",
      spoken: "solo contre Claudia",
      spokenEn: "solo against Claudia",
      aliases: ["contre claudia", "solo", "against claudia", "solo contre claudia", "solo vs claudia"],
      scoreMode: "strict",
      chrono: false,
      solo: true,
      rules: "Un joueur contre Claudia. Même chaîne. Claudia répond avec un nom de la liste locale. Trois niveaux. Fin après deux passes du joueur, ou dix tours chacun."
    },
    {
      id: "elimination",
      label: "Élimination",
      labelEn: "Elimination",
      spoken: "l'élimination",
      spokenEn: "elimination",
      aliases: ["elimination", "élimination", "survie", "survival"],
      scoreMode: "strict",
      chrono: false,
      elimination: true,
      rules: "Quinze secondes pour répondre. Temps écoulé, une passe ou deux erreurs de suite : hors jeu. Le dernier encore en jeu gagne. À un joueur, variante survie : combien de noms avant de bloquer."
    },
    {
      id: "coop",
      label: "Coopératif",
      labelEn: "Cooperative",
      spoken: "le mode coopératif",
      spokenEn: "cooperative mode",
      aliases: ["cooperatif", "coopératif", "cooperative", "coop", "mode cooperatif"],
      scoreMode: "strict",
      chrono: false,
      coop: true,
      rules: "Toute la voiture forme une équipe. Objectif choisi au départ : un total de points, ou N noms, avant 3 erreurs. Un nom refusé ou « je passe » compte comme erreur. « Aide » rappelle la lettre, sans erreur."
    },
    {
      id: "equipes",
      label: "Équipes",
      labelEn: "Teams",
      spoken: "le mode équipes",
      spokenEn: "team mode",
      aliases: ["equipes", "équipes", "equipe", "équipe", "teams", "team mode", "mode equipes", "mode équipes"],
      scoreMode: "strict",
      chrono: false,
      equipes: true,
      rules: "Deux équipes, avant et arrière par défaut. Les tours alternent. Totaux d'équipe, points individuels en petit. Minimum deux joueurs, aucune équipe vide."
    },
    {
      id: "vrai-faux",
      label: "Vrai ou faux nom",
      labelEn: "True or false name",
      spoken: "vrai ou faux nom",
      spokenEn: "true or false name",
      aliases: ["vrai ou faux", "vrai ou faux nom", "true or false", "true or false name", "psych"],
      scoreMode: "strict",
      chrono: false,
      vraiFaux: true,
      rules: "Un nom est montré et lu. Dis s'il est vrai ou inventé. Un point pour la bonne réponse. Un nom dit pour piéger est jugé sans tolérance."
    }
  ];
  var SPOKEN_NUMBERS = {
    un: 1, une: 1, deux: 2, deu: 2, deuz: 2, de: 2,
    trois: 3, quatre: 4, cinq: 5, six: 6,
    sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, zero: 0,
    one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8
  };
  var NUMBER_WORDS = [
    "", "un", "deux", "trois", "quatre", "cinq", "six",
    "sept", "huit", "neuf", "dix", "onze", "douze"
  ];
  var FILLERS = {
    euh: 1, heu: 1, euuh: 1, euhh: 1, euhhh: 1, hum: 1, hmm: 1, hm: 1,
    ah: 1, oh: 1, bah: 1, ben: 1, bin: 1, tse: 1, genre: 1, alors: 1,
    donc: 1, pis: 1, ok: 1, okay: 1
  };
  var PREAMBLES = [
    ["cest"],
    ["c", "est"],
    ["je", "dis"],
    ["je", "joue"],
    ["je", "mappelle"],
    ["je", "m", "appelle"],
    ["je", "suis"],
    ["moi", "cest"],
    ["mon", "nom", "est"],
    ["mon", "nom", "cest"],
    ["le", "nom", "est"],
    ["son", "nom", "est"],
    ["fait", "que"]
  ];
  var ANSWER_NO = {
    non: 1, nope: 1, nan: 1, no: 1, pas: 1, mauvais: 1, faux: 1,
    recommence: 1, refais: 1, corrige: 1, negatif: 1, incorrect: 1, jamais: 1
  };
  var ANSWER_YES = {
    oui: 1, ouais: 1, ouai: 1, ouaip: 1, ouep: 1, oue: 1, ui: 1, wi: 1,
    yes: 1, yep: 1, yup: 1, correct: 1, exact: 1, exactement: 1,
    ok: 1, okay: 1, daccord: 1, dac: 1, affirmatif: 1,
    parfait: 1, absolument: 1, certainement: 1
  };
  var POLARITY_WEAK = {
    je: 1, pense: 1, que: 1, crois: 1, tu: 1, dis: 1, vraiment: 1,
    alors: 1, ben: 1, bah: 1, euh: 1, heu: 1
  };

  function tokenKey(token) {
    return lettersOnly(token).toLowerCase();
  }

  function preambleCut(keys) {
    var best = 0;
    var p, pre, k, match;
    for (p = 0; p < PREAMBLES.length; p++) {
      pre = PREAMBLES[p];
      if (keys.length <= pre.length) continue;
      match = true;
      for (k = 0; k < pre.length; k++) {
        if (keys[k] !== pre[k]) {
          match = false;
          break;
        }
      }
      if (match && pre.length > best) best = pre.length;
    }
    return best;
  }

  function parseSpokenCount(phrase) {
    if (phrase === null || phrase === undefined) return null;
    var cleaned = fold(String(phrase)).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    if (!cleaned) return null;
    var words = cleaned.split(" ");
    var found = [];
    var i, n;
    for (i = 0; i < words.length; i++) {
      if (Object.prototype.hasOwnProperty.call(SPOKEN_NUMBERS, words[i])) {
        found.push(SPOKEN_NUMBERS[words[i]]);
      } else if (/^\d{1,2}$/.test(words[i])) {
        n = parseInt(words[i], 10);
        found.push(n);
      }
    }
    if (!found.length) return null;
    n = found[found.length - 1];
    if (n < PLAYER_MIN || n > PLAYER_MAX) return null;
    return n;
  }

  function numberWord(value) {
    if (value >= 1 && value <= 12) return NUMBER_WORDS[value];
    return String(value);
  }

  function nomDit(texte) {
    return String(texte || "").replace(/\s+/g, " ").replace(/[.!?…]+$/g, "").trim();
  }

  function extractSpokenName(phrase) {
    var tokens = tokenize(phrase);
    if (!tokens.length) return "";
    var i = 0;
    var guard = 0;
    var keys, cut, j;
    while (i < tokens.length && guard < 12) {
      guard++;
      if (FILLERS[tokenKey(tokens[i])]) {
        i++;
        continue;
      }
      keys = [];
      for (j = i; j < tokens.length; j++) keys.push(tokenKey(tokens[j]));
      cut = preambleCut(keys);
      if (cut) {
        i += cut;
        continue;
      }
      break;
    }
    var end = tokens.length;
    while (end > i + 1 && FILLERS[tokenKey(tokens[end - 1])]) end--;
    if (i >= end) return "";
    return tokens.slice(i, end).join(" ");
  }

  function partyTypes() {
    return PARTY_TYPES.slice();
  }

  function partyType(id) {
    var i;
    for (i = 0; i < PARTY_TYPES.length; i++) {
      if (PARTY_TYPES[i].id === id) return PARTY_TYPES[i];
    }
    return null;
  }

  function useTypes(types) {
    return types && types.length ? types : PARTY_TYPES;
  }

  function blankSetup() {
    return {
      phase: "ask-count",
      count: 0,
      index: 0,
      names: [],
      pendingName: "",
      nameAsk: 0,
      typeId: "",
      pendingTypeId: "",
      chronoSec: 15,
      defi: false,
      solo: false,
      elimination: false,
      coop: false,
      equipes: false,
      vraiFaux: false,
      contre: false,
      categorie: false,
      chaine: false,
      objectifCoop: "",
      nomsEquipes: ["", ""],
      affectationEquipes: [],
      categorieId: "",
      niveauId: "",
      soloCatFaite: false,
      prompt: uiLang() === "en" && globalThis.Phrases ? globalThis.Phrases.t("howMany") : "Combien de joueurs?"
    };
  }

  function copySetup(state) {
    var base = state || blankSetup();
    return {
      phase: base.phase,
      count: base.count,
      index: base.index,
      names: base.names.slice(),
      pendingName: base.pendingName,
      nameAsk: base.nameAsk || 0,
      typeId: base.typeId,
      pendingTypeId: base.pendingTypeId,
      chronoSec: base.chronoSec || 15,
      defi: base.defi === true,
      solo: base.solo === true,
      elimination: base.elimination === true,
      coop: base.coop === true,
      equipes: base.equipes === true,
      vraiFaux: base.vraiFaux === true,
      contre: base.contre === true,
      categorie: base.categorie === true,
      chaine: base.chaine === true,
      objectifCoop: base.objectifCoop || "",
      nomsEquipes: Array.isArray(base.nomsEquipes) ? base.nomsEquipes.slice(0, 2) : ["", ""],
      affectationEquipes: Array.isArray(base.affectationEquipes) ? base.affectationEquipes.slice() : [],
      categorieId: base.categorieId || "",
      niveauId: base.niveauId || "",
      soloCatFaite: base.soloCatFaite === true,
      prompt: base.prompt
    };
  }

  function namePrompt(index) {
    if (uiLang() === "en" && globalThis.Phrases) {
      return globalThis.Phrases.t("playerName", { n: index + 1 });
    }
    return "Joueur " + (index + 1) + ", quel est ton nom?";
  }

  function typeSpoken(type) {
    if (!type) return "";
    if (uiLang() === "en") return type.spokenEn || type.spoken || type.labelEn || type.label || "";
    return type.spoken || type.label || "";
  }

  function typeLabel(type) {
    if (!type) return "";
    if (uiLang() === "en") return type.labelEn || type.label || "";
    return type.label || "";
  }

  function typeQuestion(types) {
    var list = useTypes(types);
    var bits = [];
    var i;
    for (i = 0; i < list.length; i++) bits.push(typeSpoken(list[i]));
    if (uiLang() === "en" && globalThis.Phrases) {
      if (bits.length === 1) return globalThis.Phrases.t("typeQuestion", { type: bits[0] });
      return globalThis.Phrases.t("typeQuestion", { type: bits.join(", or ") });
    }
    if (bits.length === 1) return "Quel type de partie? " + bits[0] + ".";
    return "Quel type de partie? " + bits.join(", ou ") + ".";
  }

  function dureeQuestion() {
    if (uiLang() === "en" && globalThis.Phrases) return globalThis.Phrases.t("chronoAsk");
    return "Combien de secondes? Dix, quinze ou vingt.";
  }

  function categorieQuestion() {
    if (globalThis.Categorie && globalThis.Categorie.questionCategorie) {
      return globalThis.Categorie.questionCategorie(uiLang());
    }
    if (uiLang() === "en") return "Which category? Actors, singers, or athletes.";
    return "Quelle catégorie? Acteurs, chanteurs ou sportifs.";
  }

  function niveauQuestion() {
    if (globalThis.Solo && globalThis.Solo.questionNiveau) {
      return globalThis.Solo.questionNiveau(uiLang());
    }
    if (uiLang() === "en") return "Which level? Easy, medium, or hard.";
    return "Quel niveau? Facile, moyen ou difficile.";
  }

  function categorieSoloQuestion() {
    if (globalThis.Solo && globalThis.Solo.questionCategorie) {
      return globalThis.Solo.questionCategorie(uiLang());
    }
    if (uiLang() === "en") return "A category? Actors, singers, athletes, or none.";
    return "Une catégorie? Acteurs, chanteurs, sportifs, ou aucune.";
  }

  function matchPartyType(phrase, types) {
    var list = useTypes(types);
    if (phrase === null || phrase === undefined) return null;
    var folded = fold(String(phrase)).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    if (!folded) return null;
    var i, t, hay, spoken, label, id, alias, a;
    var hits = [];
    for (i = 0; i < list.length; i++) {
      t = list[i];
      spoken = fold(t.spoken || "").toLowerCase().trim();
      label = fold(t.label || "").toLowerCase().trim();
      id = fold(t.id || "").toLowerCase().trim();
      if (folded === spoken || folded === label || folded === id) return t;
      if (t.spokenEn && folded === fold(t.spokenEn).toLowerCase().trim()) return t;
      if (t.labelEn && folded === fold(t.labelEn).toLowerCase().trim()) return t;
      hay = spoken + " " + label + " " + id + " " + fold(t.spokenEn || "").toLowerCase() + " " + fold(t.labelEn || "").toLowerCase();
      if (t.aliases) {
        for (a = 0; a < t.aliases.length; a++) {
          alias = fold(t.aliases[a] || "").toLowerCase().trim();
          if (alias && (folded === alias || folded.indexOf(alias) !== -1)) hay += " " + alias;
          if (alias && folded === alias) return t;
        }
      }
      if (folded.length >= 5 && hay.indexOf(folded) !== -1) hits.push(t);
      else if (t.aliases) {
        for (a = 0; a < t.aliases.length; a++) {
          alias = fold(t.aliases[a] || "").toLowerCase().trim();
          if (alias && alias.length >= 5 && folded.indexOf(alias) !== -1) {
            hits.push(t);
            break;
          }
        }
      }
    }
    if (hits.length === 1) return hits[0];
    return null;
  }

  function enterNames(state) {
    state.phase = "ask-name";
    state.index = 0;
    state.names = [];
    state.pendingName = "";
    state.prompt = namePrompt(0);
    return state;
  }

  function acceptType(state, type, duree) {
    state.typeId = type.id;
    state.pendingTypeId = type.id;
    if (type && type.chrono) {
      if (duree === 10 || duree === 15 || duree === 20) {
        state.chronoSec = duree;
        state.phase = "done";
        state.prompt = "";
        return state;
      }
      state.chronoSec = state.chronoSec || 15;
      state.phase = "ask-duree";
      state.prompt = dureeQuestion();
      return state;
    }
    if (type && type.categorie) {
      if (state.categorieId && globalThis.Categorie && globalThis.Categorie.valide(state.categorieId)) {
        state.phase = "done";
        state.prompt = "";
        return state;
      }
      state.phase = "ask-categorie";
      state.prompt = categorieQuestion();
      return state;
    }
    if (type && type.equipes) {
      state.equipes = true;
      if (!state.names || state.names.length < 2) {
        state.phase = "ask-count";
        state.prompt = globalThis.Equipes && globalThis.Equipes.questionMinimum
          ? globalThis.Equipes.questionMinimum(uiLang())
          : (uiLang() === "en" ? "Team mode needs at least two players." : "Le mode équipes demande au moins deux joueurs.");
        return state;
      }
      if (globalThis.Equipes) {
        if (!state.nomsEquipes || !state.nomsEquipes[0] || !state.nomsEquipes[1]) {
          state.nomsEquipes = globalThis.Equipes.nomsDefaut(uiLang());
        }
        if (!state.affectationEquipes || state.affectationEquipes.length !== state.names.length) {
          state.affectationEquipes = globalThis.Equipes.repartirAlternance(state.names);
        }
      } else {
        state.affectationEquipes = [];
        for (var ei = 0; ei < state.names.length; ei++) state.affectationEquipes.push(ei % 2);
      }
      state.phase = "ask-equipes";
      state.prompt = globalThis.Equipes && globalThis.Equipes.questionConfig
        ? globalThis.Equipes.questionConfig(uiLang())
        : (uiLang() === "en"
          ? "Teams: tap a player to switch sides. Say ready when both teams have someone."
          : "Équipes : touche un joueur pour changer de côté. Dis c'est bon quand chaque équipe a quelqu'un.");
      return state;
    }
    if (type && type.coop) {
      state.coop = true;
      if (state.objectifCoop && globalThis.Coop && globalThis.Coop.objectifValide(state.objectifCoop)) {
        state.phase = "done";
        state.prompt = "";
        return state;
      }
      state.phase = "ask-objectif-coop";
      state.prompt = globalThis.Coop && globalThis.Coop.questionObjectif
        ? globalThis.Coop.questionObjectif(uiLang())
        : (uiLang() === "en" ? "Team goal? Points, or names." : "Objectif d'équipe? Points, ou noms.");
      return state;
    }
    if (type && type.solo) {
      state.solo = true;
      if (state.names.length > 1) state.names = [state.names[0]];
      state.count = 1;
      if (state.niveauId && globalThis.Solo && globalThis.Solo.niveauValide(state.niveauId)) {
        if (state.soloCatFaite) {
          state.phase = "done";
          state.prompt = "";
          return state;
        }
        state.phase = "ask-categorie-solo";
        state.prompt = categorieSoloQuestion();
        return state;
      }
      state.phase = "ask-niveau";
      state.prompt = niveauQuestion();
      return state;
    }
    state.categorieId = "";
    state.niveauId = "";
    state.solo = false;
    state.soloCatFaite = false;
    state.phase = "done";
    state.prompt = "";
    return state;
  }

  function enterType(state, types) {
    var list = useTypes(types);
    if (list.length === 1) return acceptType(state, list[0]);
    state.phase = "ask-type";
    state.pendingTypeId = "";
    state.prompt = typeQuestion(list);
    return state;
  }

  function cleNomInscrit(fullName) {
    var tokens = tokenize(fullName);
    var head = tokens.length ? lettersOnly(tokens[0]).toLowerCase() : "";
    if ((head === "joueur" || head === "player") && tokens.length >= 2 && /^[1-8]$/.test(tokens[1])) {
      return head + " " + tokens[1];
    }
    return normalizeName(fullName);
  }

  function acceptName(state, types) {
    var key = cleNomInscrit(state.pendingName);
    var i;
    state.nameAsk = 0;
    for (i = 0; i < state.names.length; i++) {
      if (cleNomInscrit(state.names[i]) === key) {
        state.phase = "ask-name";
        state.pendingName = "";
        state.prompt = "Ce nom est déjà pris. " + namePrompt(state.index);
        return state;
      }
    }
    state.names.push(state.pendingName);
    state.pendingName = "";
    state.index += 1;
    if (state.index < state.count) {
      state.phase = "ask-name";
      state.prompt = namePrompt(state.index);
    } else if (state.defi) {
      return acceptType(state, partyType("defi") || { id: "defi", chrono: false });
    } else if (state.solo) {
      return acceptType(state, partyType("solo") || { id: "solo", chrono: false, solo: true });
    } else if (state.elimination) {
      return acceptType(state, partyType("elimination") || { id: "elimination", chrono: false, elimination: true });
    } else if (state.coop) {
      return acceptType(state, partyType("coop") || { id: "coop", chrono: false, coop: true });
    } else if (state.equipes) {
      return acceptType(state, partyType("equipes") || { id: "equipes", chrono: false, equipes: true });
    } else if (state.vraiFaux) {
      return acceptType(state, partyType("vrai-faux") || { id: "vrai-faux", chrono: false, vraiFaux: true });
    } else if (state.contre) {
      return acceptType(state, partyType("contre") || { id: "contre", chrono: true });
    } else if (state.categorie) {
      return acceptType(state, partyType("categorie") || { id: "categorie", chrono: false, categorie: true });
    } else if (state.chaine) {
      return acceptType(state, partyType("chaine") || { id: "chaine", chrono: false });
    } else {
      enterType(state, types);
    }
    return state;
  }

  function applySetup(state, raw, types) {
    var next = copySetup(state);
    var text = raw === null || raw === undefined ? "" : String(raw);
    var phase = next.phase;
    var corrected, name, matched;

    if (phase === "ask-count") {
      corrected = parseSpokenCount(text);
      if (!corrected) {
        next.prompt = uiLang() === "en" && globalThis.Phrases ? globalThis.Phrases.t("howManyAgain") : "Je n'ai pas compris. Combien de joueurs?";
        return next;
      }
      next.count = corrected;
      return enterNames(next);
    }

    if (phase === "ask-name") {
      var resolu = resoudreNomJoueur(text, next.index);
      if (resolu.action !== "nom") {
        if ((next.nameAsk || 0) >= 1) {
          next.pendingName = resolu.nom || etiquetteJoueur(next.index + 1);
          next.nameAsk = 0;
          return acceptName(next, types);
        }
        next.nameAsk = 1;
        next.pendingName = "";
        next.prompt = uiLang() === "en" && globalThis.Phrases
          ? globalThis.Phrases.t("nameAgain", { n: next.index + 1 })
          : "Je n'ai pas saisi le nom. " + namePrompt(next.index);
        return next;
      }
      name = resolu.nom;
      if (!name || !cleNomInscrit(name)) {
        next.prompt = uiLang() === "en" && globalThis.Phrases
          ? globalThis.Phrases.t("nameAgain", { n: next.index + 1 })
          : "Je n'ai pas saisi le nom. " + namePrompt(next.index);
        return next;
      }
      next.nameAsk = 0;
      next.pendingName = name.slice(0, 40);
      return acceptName(next, types);
    }

    if (phase === "ask-type") {
      matched = matchPartyType(text, types);
      if (!matched) {
        next.prompt = (uiLang() === "en" ? "I didn't catch the game. " : "Je n'ai pas reconnu le type. ") + typeQuestion(types);
        return next;
      }
      if (matched && matched.categorie && globalThis.Categorie && globalThis.Categorie.matchCategorie) {
        var dite = globalThis.Categorie.matchCategorie(text);
        if (dite) next.categorieId = dite.id;
      }
      if (matched && matched.solo && globalThis.Solo && globalThis.Solo.matchNiveau) {
        var nivDit = globalThis.Solo.matchNiveau(text);
        if (nivDit) next.niveauId = nivDit.id;
      }
      return acceptType(next, matched, globalThis.Chrono && globalThis.Chrono.parseDuree ? globalThis.Chrono.parseDuree(text) : null);
    }

    if (phase === "ask-niveau") {
      var niveau = globalThis.Solo && globalThis.Solo.matchNiveau ? globalThis.Solo.matchNiveau(text) : null;
      if (!niveau) {
        next.prompt = (uiLang() === "en" ? "I didn't catch the level. " : "Je n'ai pas reconnu le niveau. ") + niveauQuestion();
        return next;
      }
      next.niveauId = niveau.id;
      next.phase = "ask-categorie-solo";
      next.prompt = categorieSoloQuestion();
      return next;
    }

    if (phase === "ask-categorie-solo") {
      if (globalThis.Solo && globalThis.Solo.matchSansCategorie && globalThis.Solo.matchSansCategorie(text)) {
        next.categorieId = "";
        next.soloCatFaite = true;
        next.phase = "done";
        next.prompt = "";
        return next;
      }
      var catSolo = globalThis.Categorie && globalThis.Categorie.matchCategorie
        ? globalThis.Categorie.matchCategorie(text)
        : null;
      if (!catSolo) {
        next.prompt = (uiLang() === "en" ? "I didn't catch the category. " : "Je n'ai pas reconnu la catégorie. ") + categorieSoloQuestion();
        return next;
      }
      next.categorieId = catSolo.id;
      next.soloCatFaite = true;
      next.phase = "done";
      next.prompt = "";
      return next;
    }

    if (phase === "ask-categorie") {
      var choisie = globalThis.Categorie && globalThis.Categorie.matchCategorie
        ? globalThis.Categorie.matchCategorie(text)
        : null;
      if (!choisie) {
        next.prompt = (uiLang() === "en" ? "I didn't catch the category. " : "Je n'ai pas reconnu la catégorie. ") + categorieQuestion();
        return next;
      }
      next.categorieId = choisie.id;
      next.phase = "done";
      next.prompt = "";
      return next;
    }

    if (phase === "ask-equipes") {
      if (globalThis.Equipes && globalThis.Equipes.estConfirmation && globalThis.Equipes.estConfirmation(text)) {
        if (!globalThis.Equipes.affectationValide(next.affectationEquipes, next.names)) {
          next.prompt = globalThis.Equipes.equipeVide(next.affectationEquipes)
            ? globalThis.Equipes.questionVide(uiLang())
            : globalThis.Equipes.questionMinimum(uiLang());
          return next;
        }
        next.phase = "done";
        next.prompt = "";
        return next;
      }
      next.prompt = (uiLang() === "en" ? "Say ready to start. " : "Dis c'est bon pour commencer. ") +
        (globalThis.Equipes && globalThis.Equipes.questionConfig
          ? globalThis.Equipes.questionConfig(uiLang())
          : "Équipes : touche un joueur pour changer de côté.");
      return next;
    }

    if (phase === "ask-objectif-coop") {
      var obj = globalThis.Coop && globalThis.Coop.matchObjectif ? globalThis.Coop.matchObjectif(text) : "";
      if (!obj) {
        next.prompt = (uiLang() === "en" ? "I didn't catch the goal. " : "Je n'ai pas reconnu l'objectif. ") +
          (globalThis.Coop && globalThis.Coop.questionObjectif ? globalThis.Coop.questionObjectif(uiLang()) : "Objectif d'équipe? Points, ou noms.");
        return next;
      }
      next.objectifCoop = obj;
      next.phase = "done";
      next.prompt = "";
      return next;
    }

    if (phase === "ask-duree") {
      var duree = globalThis.Chrono && globalThis.Chrono.parseDuree ? globalThis.Chrono.parseDuree(text) : null;
      if (!duree) {
        var foldedDuree = fold(String(text || "")).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
        if (foldedDuree === "ok" || foldedDuree === "oui" || foldedDuree === "defaut" || foldedDuree === "default" || foldedDuree === "cest parti" || foldedDuree === "vas y") {
          duree = next.chronoSec || 15;
        }
      }
      if (!duree) {
        next.prompt = (uiLang() === "en" ? "I didn't catch that. " : "Je n'ai pas compris. ") + dureeQuestion();
        return next;
      }
      next.chronoSec = duree;
      next.phase = "done";
      next.prompt = "";
      return next;
    }

    return next;
  }

  function setupSequence(count, types) {
    if (typeof count !== "number" || count < PLAYER_MIN || count > PLAYER_MAX) return null;
    var steps = ["ask-count"];
    var i;
    for (i = 0; i < count; i++) steps.push("ask-name");
    if (useTypes(types).length !== 1) steps.push("ask-type");
    steps.push("done");
    return steps;
  }

  function playerTurnOrder(names) {
    var out = [];
    var i;
    if (!names || !names.length) return out;
    for (i = 0; i < names.length; i++) out.push(names[i]);
    return out;
  }

  function isNewGamePhrase(phrase) {
    if (phrase === null || phrase === undefined) return false;
    var folded = fold(String(phrase)).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    return folded.indexOf("nouvelle partie") !== -1 || folded.indexOf("new game") !== -1;
  }

  function isExplainPhrase(phrase) {
    if (phrase === null || phrase === undefined) return false;
    var folded = fold(String(phrase)).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    return folded.indexOf("explique") !== -1 && folded.indexOf("jeu") !== -1;
  }

  function givenName(fullName) {
    var tokens = tokenize(fullName);
    if (!tokens.length) return "";
    var head = lettersOnly(tokens[0]).toLowerCase();
    if ((head === "joueur" || head === "player") && tokens.length >= 2 && /^[1-8]$/.test(tokens[1])) {
      return tokens[0] + " " + tokens[1];
    }
    return tokens[0];
  }

  /* « Joueur 1 » / « Joueur 2 » et les transcriptions probables.
     Une phrase qui n'est pas un prénom n'est pas gardée telle quelle.
     « Hey … » reste entier : ce n'est pas une hésitation à retirer. */
  var MOTS_NUMERO_JOUEUR = {
    un: 1, une: 1, one: 1,
    deux: 2, two: 2,
    trois: 3, three: 3,
    quatre: 4, four: 4,
    cinq: 5, five: 5,
    six: 6,
    sept: 7, seven: 7,
    huit: 8, eight: 8
  };
  var ALIAS_JOUEUR = {
    doirun: 1,
    doirune: 1,
    loire: 1,
    "voir deux": 2,
    "voir 2": 2,
    voirdeux: 2,
    voirdue: 2,
    "trois deux": 2,
    "trois 2": 2,
    troisdeux: 2
  };
  var PAS_UN_PRENOM = {
    je: 1, tu: 1, il: 1, elle: 1, on: 1, nous: 1, vous: 1,
    vois: 1, voir: 1, voient: 1, rien: 1, pas: 1, ne: 1,
    quoi: 1, comment: 1, pourquoi: 1, merci: 1,
    the: 1, and: 1, not: 1, there: 1, are: 1, we: 1, right: 1,
    see: 1, nothing: 1, est: 1, suis: 1, sont: 1,
    un: 1, une: 1, deux: 1, trois: 1, quatre: 1, cinq: 1,
    six: 1, sept: 1, huit: 1, neuf: 1, dix: 1,
    one: 1, two: 1, three: 1, four: 1, five: 1
  };

  function etiquetteJoueur(n) {
    if (uiLang() === "en") return "Player " + n;
    return "Joueur " + n;
  }

  function numeroJoueurDit(folded) {
    var compact = String(folded || "").replace(/ /g, "");
    var mots, rang;
    if (!folded) return 0;
    if (ALIAS_JOUEUR[folded]) return ALIAS_JOUEUR[folded];
    if (ALIAS_JOUEUR[compact]) return ALIAS_JOUEUR[compact];
    mots = folded.split(" ").filter(Boolean);
    if (mots.length === 2 && (mots[0] === "joueur" || mots[0] === "player" || mots[0] === "joue")) {
      if (MOTS_NUMERO_JOUEUR[mots[1]]) return MOTS_NUMERO_JOUEUR[mots[1]];
      if (/^[1-8]$/.test(mots[1])) return parseInt(mots[1], 10);
    }
    if (mots.length === 1 && /^(joueur|player)[1-8]$/.test(compact)) {
      rang = parseInt(compact.replace(/^[a-z]+/, ""), 10);
      if (rang >= 1 && rang <= 8) return rang;
    }
    return 0;
  }

  function phrasePasUnPrenom(folded) {
    var mots = String(folded || "").split(" ").filter(Boolean);
    var i;
    if (!mots.length) return true;
    for (i = 0; i < mots.length; i++) {
      if (PAS_UN_PRENOM[mots[i]] || /^\d+$/.test(mots[i])) return true;
    }
    return false;
  }

  function resoudreNomJoueur(phrase, index) {
    var brut = nomDit(phrase);
    var extrait = extractSpokenName(brut);
    var folded = commandFold(extrait || brut);
    var numero = numeroJoueurDit(folded);
    var secours = etiquetteJoueur((typeof index === "number" ? index : 0) + 1);
    if (numero) return { action: "nom", nom: etiquetteJoueur(numero) };
    if (!extrait || phrasePasUnPrenom(folded)) return { action: "reposer", nom: secours };
    return { action: "nom", nom: extrait.slice(0, 40) };
  }

  function uiLang() {
    var P = typeof globalThis !== "undefined" ? globalThis.Phrases : null;
    if (P && P.lang && P.lang() === "en") return "en";
    return "fr";
  }

  function delaiTour(nomsDits, options) {
    options = options || {};
    var base = typeof options.base === "number" ? options.base : 8000;
    var pas = typeof options.pas === "number" ? options.pas : 500;
    var plafond = typeof options.plafond === "number" ? options.plafond : 25000;
    var n = typeof nomsDits === "number" && nomsDits > 0 ? nomsDits : 0;
    var delai = base + n * pas;
    if (delai > plafond) return plafond;
    return delai;
  }

  function turnCue(playerName, letter) {
    var first = givenName(playerName);
    if (!first) return "";
    if (uiLang() === "en" && globalThis.Phrases) {
      if (!letter) return globalThis.Phrases.t("turnFree", { prenom: first });
      return globalThis.Phrases.fill(globalThis.Phrases.lines("tour")[0], { prenom: first, lettre: letter });
    }
    if (!letter) return first + ", à toi !";
    return first + ", en " + letter + " !";
  }

  function spokenPolarity(phrase) {
    var tokens = tokenize(phrase);
    if (!tokens.length) return "";
    var keys = [];
    var i;
    for (i = 0; i < tokens.length; i++) keys.push(tokenKey(tokens[i]));
    i = 0;
    while (i < keys.length && (FILLERS[keys[i]] || POLARITY_WEAK[keys[i]]) && keys[i] !== "ok" && keys[i] !== "okay") i++;
    if (i >= keys.length) return "";
    if (ANSWER_NO[keys[i]]) return "non";
    if (ANSWER_YES[keys[i]]) return "oui";
    var joined = keys.slice(i).join(" ");
    if (joined === "cest bon" || joined === "cest ca" || joined === "cest correct" || joined === "c est bon" || joined === "tout a fait") {
      return "oui";
    }
    if (joined.indexOf("cest pas") === 0 || joined.indexOf("c est pas") === 0 || joined.indexOf("pas bon") === 0) return "non";
    for (i = 0; i < keys.length; i++) {
      if (ANSWER_NO[keys[i]]) return "non";
      if (ANSWER_YES[keys[i]]) return "oui";
    }
    return "";
  }

  var KNOWN_NAMES = [
    "Céline Dion", "Ginette Reno", "Robert Charlebois", "Jean Leloup", "Pierre Lapointe",
    "Cœur de pirate", "Marie-Mai", "Garou", "Roch Voisine", "Isabelle Boulay", "Lara Fabian",
    "Diane Dufresne", "Gilles Vigneault", "Félix Leclerc", "Michel Pagliaro", "Jean-Pierre Ferland",
    "Luc Plamondon", "Kevin Parent", "Daniel Bélanger", "Ariane Moffatt", "Charlotte Cardin",
    "Louis-José Houde", "Martin Matte", "Mariana Mazza", "Yvon Deschamps", "Leonard Cohen",
    "Xavier Dolan", "Denis Villeneuve", "Patrick Huard", "Guy Lafleur", "Maurice Richard",
    "Carey Price", "Sidney Crosby", "Wayne Gretzky", "Jean Béliveau", "Patrick Roy", "Mario Lemieux",
    "Madonna", "Michael Jackson", "Elvis Presley", "Beyoncé", "Rihanna", "Taylor Swift", "Adele",
    "Drake", "The Weeknd", "Barack Obama", "Justin Trudeau", "Emmanuel Macron", "Charles de Gaulle",
    "Napoléon Bonaparte", "Albert Einstein", "Marie Curie", "William Shakespeare", "Wolfgang Amadeus Mozart",
    "Ludwig van Beethoven", "Pablo Picasso", "Leonardo da Vinci", "Frida Kahlo", "Oprah Winfrey",
    "Tom Hanks", "Leonardo DiCaprio", "Brad Pitt", "Angelina Jolie", "Meryl Streep",
    "Robert Downey", "Robert Downey Jr.", "Scarlett Johansson", "Lionel Messi", "Cristiano Ronaldo",
    "Serena Williams", "Usain Bolt", "Simone Biles", "Pelé", "Nelson Mandela", "Marie Antoinette",
    "Claude Monet", "Victor Hugo", "Molière", "Edith Piaf", "Jacques Brel", "Céline", "Stromae",
    "René Lévesque", "Pierre Elliott Trudeau", "Wilfrid Laurier", "Louis Riel",
    "Harry Potter", "Hermione Granger", "Tintin", "Astérix", "Obélix", "Homer Simpson",
    "Mickey Mouse", "Donald Duck", "Luke Skywalker", "Darth Vader", "Spider-Man", "Batman",
    "Superman", "Wonder Woman", "Sherlock Holmes", "James Bond", "Indiana Jones",
    "Frodo", "Gandalf", "Pikachu", "Mario", "Sonic", "Elsa", "Simba", "Shrek",
    "Klô Pelgag", "Karl Tremblay", "Pierre Lapointe", "Coeur de pirate",
    "Patrick Huard", "Guy A. Lepage", "Véronique Cloutier", "Julie Snyder",
    "Alexandre Despatie", "Caroline Ouellette", "Marie-Philip Poulin", "Connor McDavid",
    "Auston Matthews", "Tom Brady", "Michael Jordan", "Kobe Bryant", "LeBron James",
    "Roger Federer", "Rafael Nadal", "Novak Djokovic", "Lewis Hamilton",
    "Queen Elizabeth", "Charles III", "Angela Merkel", "Volodymyr Zelensky",
    "Greta Thunberg", "Malala Yousafzai", "Martin Luther King", "Greta Garbo",
    "Charlie Chaplin", "Marilyn Monroe", "Audrey Hepburn", "Humphrey Bogart",
    "Alfred Hitchcock", "Steven Spielberg", "Quentin Tarantino", "Hayao Miyazaki",
    "Freddie Mercury", "David Bowie", "John Lennon", "Paul McCartney", "Bob Dylan",
    "Aretha Franklin", "Whitney Houston", "Prince", "Shakira", "Billie Eilish",
    "Dua Lipa", "Angèle", "Damso", "Stromae",
    "Victor Hugo", "Molière", "Gabrielle Roy", "Michel Tremblay", "Dany Laferrière",
    "Kim Thúy", "Margaret Atwood", "Agatha Christie", "J. K. Rowling", "Stephen King",
    "Albert Camus", "Simone de Beauvoir", "Pierre Bourdieu", "Hubert Reeves",
    "Chris Hadfield", "Julie Payette", "David Saint-Jacques", "Roberta Bondar",
    "Terry Fox", "Rick Hansen", "Clara Hughes", "Hayley Wickenheiser",
    "Wayne Gretzky", "Gordie Howe", "Bobby Orr", "Maurice Richard",
    "Donald Trump", "Joe Biden", "Kamala Harris", "Justin Trudeau",
    "François Legault", "Pauline Marois", "Jack Layton", "Jagmeet Singh",
    "Zinedine Zidane", "Kylian Mbappé", "Nadia Comăneci"
  ];
  var KNOWN = {};
  var EXTRA = {};
  (function () {
    var i, key;
    for (i = 0; i < KNOWN_NAMES.length; i++) {
      key = normalizeName(KNOWN_NAMES[i]);
      if (key && !KNOWN[key]) KNOWN[key] = KNOWN_NAMES[i];
    }
  })();

  function knownLabel(fullName) {
    var key = normalizeName(fullName);
    if (!key) return "";
    if (typeof EXTRA[key] === "string") return EXTRA[key];
    var label = KNOWN[key];
    return typeof label === "string" ? label : "";
  }

  function debutDeNomConnu(mot) {
    var cle = normalizeName(mot);
    var nom, parts;
    if (!cle || cle.indexOf(" ") !== -1) return false;
    for (nom in KNOWN) {
      if (!Object.prototype.hasOwnProperty.call(KNOWN, nom)) continue;
      parts = String(nom).split(" ");
      if (parts.length > 1 && parts[0] === cle) return true;
    }
    for (nom in EXTRA) {
      if (!Object.prototype.hasOwnProperty.call(EXTRA, nom)) continue;
      parts = String(EXTRA[nom] || nom).split(" ");
      if (parts.length > 1 && normalizeName(parts[0]) === cle) return true;
    }
    return false;
  }

  function mononymeConnu(mot) {
    var label = knownLabel(mot);
    if (!label) return false;
    return normalizeName(label).indexOf(" ") === -1;
  }

  function rememberName(fullName) {
    var label = String(fullName || "").replace(/\s+/g, " ").trim().slice(0, 80);
    var key = normalizeName(label);
    if (!key) return "";
    EXTRA[key] = label;
    return label;
  }

  function sameInitials(fullName) {
    var info = chainInfo(fullName);
    var first = firstNameLetter(fullName);
    if (!info || !first || info.kind === "mononyme") return false;
    return info.letter === first;
  }

  var SCRABBLE = {
    A: 1, E: 1, I: 1, L: 1, N: 1, O: 1, R: 1, S: 1, T: 1, U: 1,
    D: 2, G: 2, M: 2,
    B: 3, C: 3, P: 3,
    F: 4, H: 4, V: 4,
    J: 8, Q: 8,
    K: 10, W: 10, X: 10, Y: 10, Z: 10
  };

  function scrabbleValue(letter) {
    var key = lettersOnly(letter).charAt(0);
    if (!key || !SCRABBLE[key]) return 0;
    return SCRABBLE[key];
  }

  function scrabbleScore(fullName) {
    var letters = lettersOnly(fullName);
    var total = 0;
    var parts = [];
    var i, value;
    for (i = 0; i < letters.length; i++) {
      value = SCRABBLE[letters.charAt(i)] || 0;
      total += value;
      parts.push(letters.charAt(i) + value);
    }
    return { total: total, detail: parts.join(" + ") };
  }

  function awardedPoints(fullName) {
    var base = scrabbleScore(fullName);
    var doubled = sameInitials(fullName);
    return {
      total: doubled ? base.total * 2 : base.total,
      base: base.total,
      detail: base.detail,
      doubled: doubled,
      factor: doubled ? 2 : 1
    };
  }

  function claimCelebration(seen, key) {
    if (!seen || !key) return false;
    if (seen[key]) return false;
    seen[key] = 1;
    return true;
  }

  function notorietyPoints(fullName) {
    return awardedPoints(fullName).total;
  }

  function preserveSpoken(spoken, official) {
    var said = String(spoken || "").replace(/\s+/g, " ").trim();
    var other = String(official || "").replace(/\s+/g, " ").trim();
    if (!other) return said;
    if (tokenize(said).length >= 2 && tokenize(other).length < tokenize(said).length) return said;
    return other;
  }

  function commandFold(phrase) {
    return fold(String(phrase || "")).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function tailAfter(original, marker) {
    var lower = String(original || "").toLowerCase();
    var at = lower.indexOf(marker);
    if (at < 0) return "";
    return String(original).slice(at + marker.length).replace(/\s+/g, " ").trim();
  }

  function precedeDeHey(phrase) {
    var tokens = tokenize(nomDit(phrase));
    var i = 0;
    while (i < tokens.length && FILLERS[tokenKey(tokens[i])]) i++;
    return tokenKey(tokens[i] || "") === "hey";
  }

  function repliPhrase(phrase) {
    return commandFold(nomDit(phrase))
      .replace(/\bc est\b/g, "cest")
      .replace(/\bvas y\b/g, "vasy")
      .replace(/\blet s\b/g, "lets")
      .replace(/\s+/g, " ")
      .trim();
  }

  var PAS_UN_NOM_PHRASE = {
    voila: 1, vasy: 1, "vas y": 1, "vasy cest parti": 1, "vas y cest parti": 1,
    "cest parti": 1, "c est parti": 1, allez: 1, "allez y": 1, "lets go": 1,
    "here we go": 1, go: 1, ok: 1, okay: 1, oui: 1, non: 1, bravo: 1, merci: 1,
    bonjour: 1, salut: 1, hello: 1, hi: 1, wow: 1, cool: 1, super: 1, yes: 1,
    yeah: 1, no: 1, what: 1, huh: 1, pardon: 1, desole: 1, sorry: 1, daccord: 1
  };
  var MOT_PHRASE = {
    we: 1, do: 1, not: 1, dont: 1, writer: 1, it: 1, is: 1, this: 1, that: 1,
    what: 1, why: 1, how: 1, you: 1, your: 1, my: 1, our: 1, they: 1, are: 1,
    was: 1, were: 1, to: 1, of: 1, for: 1, and: 1, but: 1, with: 1, from: 1,
    je: 1, tu: 1, il: 1, elle: 1, on: 1, nous: 1, vous: 1, ne: 1, pas: 1,
    que: 1, qui: 1, quoi: 1, dont: 1, pour: 1, avec: 1, dans: 1, mais: 1,
    donc: 1, comme: 1, est: 1, suis: 1, sont: 1, ai: 1, as: 1, avez: 1, ont: 1,
    i: 1, me: 1, he: 1, she: 1, can: 1, cant: 1, cannot: 1
  };

  function pasUnNom(phrase) {
    var brut = repliPhrase(phrase);
    var dit = extractSpokenName(phrase) || nomDit(phrase);
    var extrait = repliPhrase(dit);
    if (knownLabel(dit) || knownLabel(phrase)) return false;
    if (PAS_UN_NOM_PHRASE[brut] || (extrait && PAS_UN_NOM_PHRASE[extrait])) return true;
    var mots = (brut || extrait).split(" ").filter(Boolean);
    var hors = 0;
    var i;
    for (i = 0; i < mots.length; i++) if (MOT_PHRASE[mots[i]]) hors++;
    return hors >= 2;
  }

  /* Phrase jugée « pas un nom », mais le premier mot a la bonne lettre
     et le dernier peut être un nom de famille mal transcrit. */
  function nomRecuperable(phrase, lettre) {
    if (!pasUnNom(phrase)) return false;
    if (precedeDeHey(phrase)) return false;
    var brut = repliPhrase(phrase);
    var dit = extractSpokenName(phrase) || nomDit(phrase);
    var extrait = repliPhrase(dit);
    if (PAS_UN_NOM_PHRASE[brut] || (extrait && PAS_UN_NOM_PHRASE[extrait])) return false;
    if (!dit) return false;
    if (!firstNameMatches(dit, lettre || "")) return false;
    var tokens = tokenize(dit);
    if (tokens.length < 2) return false;
    var dernier = tokenKey(tokens[tokens.length - 1]);
    if (!dernier || dernier.length < 3) return false;
    if (MOT_PHRASE[dernier] || PAS_UN_NOM_PHRASE[dernier] || FILLERS[dernier]) return false;
    return true;
  }

  function nomsEnListe(names, en) {
    var list = [];
    var i;
    for (i = 0; i < (names || []).length; i++) {
      if (names[i]) list.push(String(names[i]));
    }
    return joindreNoms(list, !!en);
  }

  function questionMemesJoueurs(names, en) {
    var liste = nomsEnListe(names, en);
    if (!liste) return "";
    return en ? "Play again with " + liste + "?" : "On rejoue avec " + liste + " ?";
  }

  function estFinDePartie(phrase) {
    var folded = commandFold(phrase);
    var sans, verbe;
    if (!folded) return false;
    if (folded.indexOf("stop the game") !== -1 || folded.indexOf("end the game") !== -1 ||
        folded.indexOf("finish the game") !== -1 || folded.indexOf("quit the game") !== -1) {
      return true;
    }
    if (folded.indexOf("fin de la partie") !== -1 || folded === "fin de partie" || folded === "game over" || folded === "quit") {
      return true;
    }
    sans = folded.replace(/\b(la|le|les|the|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
    sans = sans.replace(/\bc est\b/g, "cest");
    verbe = {
      arreter: 1, arrete: 1, arretez: 1, arretons: 1,
      finir: 1, finis: 1, finissons: 1,
      terminer: 1, termine: 1,
      quitter: 1, stopper: 1
    };
    if (verbe[sans]) return true;
    if (sans === "on arrete" || sans === "cest fini" || sans === "stop game" || sans === "end game" ||
        sans === "finish game" || sans === "quit game") {
      return true;
    }
    if (/^(on )?(arreter|arrete|arretez|arretons) (partie|jeu|game)$/.test(sans)) return true;
    if (/^(finir|finis|finissons|terminer|termine|quitter) (partie|jeu|game)$/.test(sans)) return true;
    if (sans.indexOf("fin de partie") !== -1) return true;
    return false;
  }

  function commandOf(phrase) {
    var folded = commandFold(phrase);
    if (!folded) return null;
    if (estFinDePartie(phrase)) return { id: "fin", rest: "" };
    if (folded.indexOf("nouvelle partie") !== -1 || folded.indexOf("new game") !== -1) return { id: "nouvelle", rest: "" };
    if ((folded.indexOf("explique") !== -1 && folded.indexOf("jeu") !== -1) ||
        (folded.indexOf("explain") !== -1 && folded.indexOf("game") !== -1)) return { id: "explique", rest: "" };
    if (folded === "repete" || folded === "repete la question" || folded === "repetez" ||
        folded === "repeat" || folded === "say again") return { id: "repete", rest: "" };
    if ((folded === "pose" || folded === "pauze" || folded === "paus" || folded === "pos") && !knownLabel(folded)) {
      return { id: "pause", rest: "" };
    }
    if (folded === "pause" || folded === "stop" || folded === "attends" || folded === "wait" ||
        folded === "hold on" || folded === "mets en pause" || folded === "mettre en pause" ||
        folded === "on fait une pause" || folded === "pause the game") return { id: "pause", rest: "" };
    if (folded === "reprends" || folded === "reprendre" || folded === "reprise" || folded === "reprenons" ||
        folded === "on reprend" || folded === "continue" || folded === "on continue" || folded === "continuons" ||
        folded === "resume" || folded === "c est reparti" || folded === "cest reparti" ||
        folded === "repars" || folded === "on repart") return { id: "reprise", rest: "" };
    if (folded === "passe" || folded === "je passe" || folded === "passer" || folded === "on passe" ||
        folded === "pass" || folded === "skip" || folded === "skip turn" ||
        folded === "paise" || folded === "pace" || folded === "pase") return { id: "passe", rest: "" };
    if (folded.indexOf("defi du jour") !== -1 || folded.indexOf("daily challenge") !== -1) {
      return { id: "defi", rest: "" };
    }
    if (folded === "solo" || folded.indexOf("contre claudia") !== -1 || folded.indexOf("against claudia") !== -1 ||
        folded.indexOf("solo contre") !== -1) {
      return { id: "solo", rest: "" };
    }
    if (folded === "elimination" || folded.indexOf("elimination") !== -1 ||
        folded === "survie" || folded === "survival" ||
        folded.indexOf("survie") !== -1 || folded.indexOf("survival") !== -1) {
      return { id: "elimination", rest: "" };
    }
    if (folded === "coop" || folded === "cooperatif" || folded === "cooperative" ||
        folded.indexOf("cooperatif") !== -1 || folded.indexOf("cooperative") !== -1) {
      return { id: "coop", rest: "" };
    }
    if (folded === "equipes" || folded === "equipe" || folded === "teams" ||
        folded.indexOf("mode equipes") !== -1 || folded.indexOf("team mode") !== -1 ||
        folded.indexOf("en equipes") !== -1) {
      return { id: "equipes", rest: "" };
    }
    if (folded === "aide" || folded === "aide moi" || folded === "aidez moi" ||
        folded === "help" || folded === "help me" || folded === "indice" || folded === "un indice") {
      return { id: "aide", rest: "" };
    }
    if (folded === "pointage" || folded === "le pointage" || folded === "les points" || folded === "le score" ||
        folded === "score" || folded === "the score") {
      return { id: "pointage", rest: "" };
    }
    if (folded === "mes statistiques" || folded === "mes stats" || folded === "my stats" ||
        folded === "my statistics" || folded.indexOf("mes statistiques") !== -1 ||
        folded.indexOf("my stats") !== -1) {
      return { id: "stats", rest: "" };
    }
    if (folded.indexOf("add a player") !== -1 || folded.indexOf("add player") !== -1) {
      return { id: "ajoute", rest: tailAfter(phrase, "player") };
    }
    if (folded.indexOf("ajoute") !== -1 && folded.indexOf("joueur") !== -1 && folded.length < 60) {
      return { id: "ajoute", rest: tailAfter(phrase, "joueur") };
    }
    if ((folded.indexOf("retire") !== -1 || folded.indexOf("enleve") !== -1) &&
        folded.indexOf("joueur") !== -1 && folded.length < 60) {
      return { id: "retire", rest: tailAfter(phrase, "joueur") };
    }
    return null;
  }

  function choiceNumber(phrase, count) {
    var folded = commandFold(phrase);
    var words = {
      un: 0, une: 0, premier: 0, premiere: 0, "1": 0, "le un": 0, "le 1": 0,
      deux: 1, deuxieme: 1, "2": 1, "le deux": 1,
      trois: 2, troisieme: 2, "3": 2, "le trois": 2,
      quatre: 3, quatrieme: 3, "4": 3,
      cinq: 4, cinquieme: 4, "5": 4
    };
    if (!folded) return null;
    if (folded === "non") return -2;
    if (folded.indexOf("aucun") !== -1 || folded === "pas ceux") return -1;
    if (Object.prototype.hasOwnProperty.call(words, folded) && words[folded] < count) return words[folded];
    return null;
  }

  function scoredTurn(raw, accepted, rejected) {
    if (rejected || !accepted) return { name: "", points: 0, letter: "" };
    var info = chainInfo(accepted);
    return {
      name: accepted,
      points: notorietyPoints(accepted),
      letter: info ? info.letter : ""
    };
  }

  /* Alias des listes locales : clé d'identité d'un alias → clé canonique
     de la personne. Un alias partagé par deux personnes reste ambigu et
     n'est pas relié. */
  var ALIAS_IDENTITE = {};
  var ALIAS_AMBIGUS = {};

  function cleIdentiteBrute(fullName) {
    var tokens = tokenize(fullName);
    var parts = [];
    var i, bits, j, letters;
    for (i = 0; i < tokens.length; i++) {
      bits = String(tokens[i]).split("-");
      for (j = 0; j < bits.length; j++) {
        letters = lettersOnly(bits[j]);
        if (letters) parts.push(letters.toLowerCase());
      }
    }
    parts.sort();
    return parts.join(" ");
  }

  function identityKey(fullName) {
    var brut = cleIdentiteBrute(fullName);
    if (brut && Object.prototype.hasOwnProperty.call(ALIAS_IDENTITE, brut)) return ALIAS_IDENTITE[brut];
    return brut;
  }

  function enregistrerAlias(nom, alias) {
    var canon = cleIdentiteBrute(nom);
    if (!canon || !alias || !alias.length) return 0;
    if (Object.prototype.hasOwnProperty.call(ALIAS_IDENTITE, canon)) canon = ALIAS_IDENTITE[canon];
    var ajoutes = 0;
    var i, cle;
    for (i = 0; i < alias.length; i++) {
      cle = cleIdentiteBrute(alias[i]);
      if (!cle || cle === canon) continue;
      if (ALIAS_AMBIGUS[cle]) continue;
      if (Object.prototype.hasOwnProperty.call(ALIAS_IDENTITE, cle)) {
        if (ALIAS_IDENTITE[cle] !== canon) {
          delete ALIAS_IDENTITE[cle];
          ALIAS_AMBIGUS[cle] = 1;
        }
        continue;
      }
      ALIAS_IDENTITE[cle] = canon;
      ajoutes++;
    }
    return ajoutes;
  }

  function enregistrerAliasListe(liste) {
    var i, j, n = 0, e, officiels = {}, propres, autres;
    if (!liste || !liste.length) return 0;
    for (i = 0; i < liste.length; i++) {
      e = liste[i];
      if (e && e.nom) officiels[cleIdentiteBrute(e.nom)] = 1;
    }
    for (i = 0; i < liste.length; i++) {
      e = liste[i];
      if (!e || !e.nom || !Array.isArray(e.alias)) continue;
      propres = cleIdentiteBrute(e.nom);
      autres = [];
      for (j = 0; j < e.alias.length; j++) {
        var cle = cleIdentiteBrute(e.alias[j]);
        /* Un alias qui est le nom officiel d'une autre personne
           (Charlotte Brontë / « Emily Brontë ») ne relie pas les deux. */
        if (cle && cle !== propres && officiels[cle]) continue;
        autres.push(e.alias[j]);
      }
      n += enregistrerAlias(e.nom, autres);
    }
    return n;
  }

  function alreadySaid(counts, fullName) {
    var key = identityKey(fullName);
    if (!key || !counts) return false;
    return !!counts[key];
  }

  function billboardSlides(history) {
    var out = [];
    var i;
    if (!history) return out;
    for (i = history.length - 1; i >= 0; i--) {
      if (history[i] && history[i].name) out.push(history[i]);
    }
    return out;
  }

  function billboardLine(item) {
    if (!item || !item.name) return "";
    return (item.playerName || "Quelqu'un") + " a trouvé " + item.name;
  }

  function safePhoto(url) {
    var text = String(url || "").trim();
    if (!/^https:\/\/(upload\.wikimedia\.org|commons\.wikimedia\.org)\//.test(text)) return "";
    return text;
  }

  function initialsOf(name) {
    var parts = String(name || "").trim().split(/\s+/);
    var letters = "";
    var i;
    for (i = 0; i < parts.length && letters.length < 2; i++) {
      if (parts[i].charAt(0)) letters += parts[i].charAt(0).toUpperCase();
    }
    return letters;
  }

  function clipLine(text, max) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    var limit = typeof max === "number" ? max : 90;
    if (clean.length <= limit) return clean;
    var cut = clean.slice(0, limit - 1);
    cut = cut.replace(/\s+\S*$/, "");
    return (cut || clean.slice(0, limit - 1)) + "…";
  }

  function lastFound(history) {
    var empty = { empty: true, name: "", text: "", image: "", initials: "" };
    var item;
    if (!history || !history.length) return empty;
    item = history[history.length - 1];
    if (!item || !item.name) return empty;
    return {
      empty: false,
      name: String(item.name),
      text: clipLine(item.description || "", 90),
      image: safePhoto(item.image),
      initials: initialsOf(item.name)
    };
  }

  function playSurface() {
    return {
      listenInPanel: false,
      bigPhoto: false,
      billboardAnchor: "bas",
      billboardSlots: 2,
      choiceButtons: false
    };
  }

  function billboardWindow(history, index) {
    var slides = billboardSlides(history);
    var slots = playSurface().billboardSlots;
    var out = [];
    var i, n, at;
    if (!slides.length) return out;
    n = slides.length;
    at = ((index || 0) % n + n) % n;
    for (i = 0; i < slots && i < n; i++) out.push(slides[(at + i) % n]);
    return out;
  }

  function rankPlayers(rows) {
    var copy = [];
    var i;
    if (!rows) return copy;
    for (i = 0; i < rows.length; i++) {
      if (!rows[i]) continue;
      copy.push({
        name: String(rows[i].name || ""),
        points: typeof rows[i].points === "number" ? rows[i].points : 0
      });
    }
    copy.sort(function (a, b) {
      if (b.points !== a.points) return b.points - a.points;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
    var place = 1;
    for (i = 0; i < copy.length; i++) {
      if (i > 0 && copy[i].points < copy[i - 1].points) place = i + 1;
      copy[i].place = place;
    }
    return copy;
  }

  function joindreNoms(names, en) {
    var last, head;
    if (!names || !names.length) return "";
    if (names.length === 1) return names[0];
    if (names.length === 2) return en ? names[0] + " and " + names[1] : names[0] + " et " + names[1];
    last = names[names.length - 1];
    head = names.slice(0, names.length - 1).join(", ");
    return en ? head + ", and " + last : head + " et " + last;
  }

  function annonceClassement(rows) {
    var ranked = rankPlayers(rows);
    var en = uiLang() === "en";
    var intro = en ? "Game over." : "Fin de la partie.";
    var top, leaders, i, noms, corps;
    if (!ranked.length) return intro + " " + (en ? "No players." : "Aucun joueur.");
    top = ranked[0].points;
    leaders = [];
    for (i = 0; i < ranked.length; i++) {
      if (ranked[i].points === top) leaders.push(ranked[i].name);
    }
    noms = joindreNoms(leaders, en);
    if (top <= 0) {
      corps = leaders.length > 1
        ? (en ? noms + " tie. Nobody scored." : noms + " sont ex aequo. Personne n'a marqué de point.")
        : (en ? "Nobody scored." : "Personne n'a marqué de point.");
    } else if (leaders.length > 1) {
      corps = en
        ? noms + " tie with " + formatPoints(top, "en") + "."
        : noms + " sont ex aequo avec " + formatPoints(top, "fr") + ".";
    } else {
      corps = en
        ? noms + " wins with " + formatPoints(top, "en") + "."
        : noms + " gagne avec " + formatPoints(top, "fr") + ".";
    }
    return intro + " " + corps;
  }

  function rankingSpeech(rows) {
    var ranked = rankPlayers(rows);
    if (!ranked.length) return uiLang() === "en" && globalThis.Phrases ? globalThis.Phrases.t("noPlayers") : "Aucun joueur.";
    var places = uiLang() === "en"
      ? ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"]
      : ["Premier", "Deuxième", "Troisième", "Quatrième", "Cinquième", "Sixième", "Septième", "Huitième"];
    var bits = [];
    var i, place;
    for (i = 0; i < ranked.length; i++) {
      var rangDit = typeof ranked[i].place === "number" ? ranked[i].place : (i + 1);
      place = rangDit >= 1 && rangDit <= places.length ? places[rangDit - 1] : String(rangDit);
      bits.push(place + ", " + ranked[i].name + ", " + formatPoints(ranked[i].points) + ".");
    }
    return bits.join(" ");
  }

  function voiceHint(ua, hasRecognition) {
    var text = String(ua || "");
    if (/Tesla/i.test(text)) return "";
    var integre = /Messenger|Instagram|FBAN|FBAV|FB_IAB|FB4A|;\s*wv\)|WebView/i.test(text);
    if (integre) {
      return uiLang() === "en" && globalThis.Phrases ? globalThis.Phrases.t("chrome") : "Pour jouer avec ta voix, ouvre ce jeu dans Chrome";
    }
    if (!hasRecognition) {
      return "Ce navigateur n'a pas la reconnaissance vocale. Ouvre la page dans Chrome, ou joue avec les boutons et le clavier.";
    }
    return "";
  }

  return {
    tokenize: tokenize,
    chainInfo: chainInfo,
    chainLetter: chainLetter,
    firstNameLetter: firstNameLetter,
    firstNameMatches: firstNameMatches,
    normalizeName: normalizeName,
    pointsForOccurrence: pointsForOccurrence,
    formatPoints: formatPoints,
    formatFr: formatFr,
    parseSpokenCount: parseSpokenCount,
    numberWord: numberWord,
    nomDit: nomDit,
    extractSpokenName: extractSpokenName,
    precedeDeHey: precedeDeHey,
    pasUnNom: pasUnNom,
    nomRecuperable: nomRecuperable,
    nomsEnListe: nomsEnListe,
    questionMemesJoueurs: questionMemesJoueurs,
    estFinDePartie: estFinDePartie,
    isNewGamePhrase: isNewGamePhrase,
    isExplainPhrase: isExplainPhrase,
    commandOf: commandOf,
    choiceNumber: choiceNumber,
    scoredTurn: scoredTurn,
    sameInitials: sameInitials,
    preserveSpoken: preserveSpoken,
    rememberName: rememberName,
    givenName: givenName,
    resoudreNomJoueur: resoudreNomJoueur,
    turnCue: turnCue,
    delaiTour: delaiTour,
    spokenPolarity: spokenPolarity,
    playerMax: function () { return PLAYER_MAX; },
    partyTypes: partyTypes,
    partyType: partyType,
    typeLabel: typeLabel,
    typeSpoken: typeSpoken,
    typeQuestion: typeQuestion,
    dureeQuestion: dureeQuestion,
    categorieQuestion: categorieQuestion,
    niveauQuestion: niveauQuestion,
    categorieSoloQuestion: categorieSoloQuestion,
    blankSetup: blankSetup,
    applySetup: applySetup,
    setupSequence: setupSequence,
    playerTurnOrder: playerTurnOrder,
    knownLabel: knownLabel,
    debutDeNomConnu: debutDeNomConnu,
    mononymeConnu: mononymeConnu,
    notorietyPoints: notorietyPoints,
    SCRABBLE: SCRABBLE,
    scrabbleValue: scrabbleValue,
    scrabbleScore: scrabbleScore,
    awardedPoints: awardedPoints,
    claimCelebration: claimCelebration,
    identityKey: identityKey,
    enregistrerAlias: enregistrerAlias,
    enregistrerAliasListe: enregistrerAliasListe,
    billboardSlides: billboardSlides,
    billboardLine: billboardLine,
    safePhoto: safePhoto,
    lastFound: lastFound,
    billboardWindow: billboardWindow,
    playSurface: playSurface,
    alreadySaid: alreadySaid,
    rankPlayers: rankPlayers,
    rankingSpeech: rankingSpeech,
    annonceClassement: annonceClassement,
    voiceHint: voiceHint
  };
});

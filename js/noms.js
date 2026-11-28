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

  function formatPoints(value) {
    var text = formatFr(value);
    return text + (value >= 2 ? " points" : " point");
  }

  var PLAYER_MIN = 1;
  var PLAYER_MAX = 8;
  /* Ajouter un type ici. Un seul type est annoncé puis confirmé.
     Plusieurs types sont proposés, puis confirmés. */
  var PARTY_TYPES = [
    {
      id: "chaine",
      label: "Chaîne des noms célèbres",
      spoken: "la chaîne des noms célèbres",
      scoreMode: "strict",
      rules: "Le prénom suivant commence par la lettre du nom. Madonna, dernière lettre. Les accents ne comptent pas. Un nom connu vaut deux points, les autres un. Pas de doublon."
    }
  ];
  var SPOKEN_NUMBERS = {
    un: 1, une: 1, deux: 2, deu: 2, deuz: 2, de: 2,
    trois: 3, quatre: 4, cinq: 5, six: 6,
    sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, zero: 0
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
      typeId: "",
      pendingTypeId: "",
      prompt: "Combien de joueurs?"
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
      typeId: base.typeId,
      pendingTypeId: base.pendingTypeId,
      prompt: base.prompt
    };
  }

  function countPhrase(count) {
    var said = numberWord(count);
    said = said.charAt(0).toUpperCase() + said.slice(1);
    return said + (count > 1 ? " joueurs" : " joueur");
  }

  function namePrompt(index) {
    return "Joueur " + (index + 1) + ", quel est ton nom?";
  }

  function typeQuestion(types) {
    var list = useTypes(types);
    var bits = [];
    var i;
    for (i = 0; i < list.length; i++) bits.push(list[i].spoken);
    if (bits.length === 1) return "Quel type de partie? " + bits[0] + ".";
    return "Quel type de partie? " + bits.join(", ou ") + ".";
  }

  function typeAnnounce(type, types) {
    var list = useTypes(types);
    if (list.length === 1) return "Le type de partie est " + type.spoken + ". C'est bon?";
    return type.label + ". C'est bon?";
  }

  function matchPartyType(phrase, types) {
    var list = useTypes(types);
    if (phrase === null || phrase === undefined) return null;
    var folded = fold(String(phrase)).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    if (!folded) return null;
    var i, t, hay, spoken, label, id;
    var hits = [];
    for (i = 0; i < list.length; i++) {
      t = list[i];
      spoken = fold(t.spoken || "").toLowerCase().trim();
      label = fold(t.label || "").toLowerCase().trim();
      id = fold(t.id || "").toLowerCase().trim();
      if (folded === spoken || folded === label || folded === id) return t;
      hay = spoken + " " + label + " " + id;
      if (folded.length >= 5 && hay.indexOf(folded) !== -1) hits.push(t);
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

  function enterType(state, types) {
    var list = useTypes(types);
    if (list.length === 1) {
      state.phase = "confirm-type";
      state.pendingTypeId = list[0].id;
      state.prompt = typeAnnounce(list[0], list);
      return state;
    }
    state.phase = "ask-type";
    state.pendingTypeId = "";
    state.prompt = typeQuestion(list);
    return state;
  }

  function acceptName(state, types) {
    var key = normalizeName(state.pendingName);
    var i;
    for (i = 0; i < state.names.length; i++) {
      if (normalizeName(state.names[i]) === key) {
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
    } else {
      enterType(state, types);
    }
    return state;
  }

  function applySetup(state, raw, types) {
    var next = copySetup(state);
    var text = raw === null || raw === undefined ? "" : String(raw);
    var phase = next.phase;
    var polarity, corrected, name, renamed, renamedFirst, matched, again, list;

    if (phase === "ask-count") {
      corrected = parseSpokenCount(text);
      if (!corrected) {
        next.prompt = "Je n'ai pas compris. Combien de joueurs?";
        return next;
      }
      next.count = corrected;
      next.phase = "confirm-count";
      next.prompt = countPhrase(corrected) + ". C'est bon?";
      return next;
    }

    if (phase === "confirm-count") {
      polarity = spokenPolarity(text);
      corrected = parseSpokenCount(text);
      if (polarity === "non") {
        if (corrected && tokenize(text).length > 1) {
          next.count = corrected;
          next.prompt = countPhrase(corrected) + ". C'est bon?";
          return next;
        }
        next.phase = "ask-count";
        next.count = 0;
        next.prompt = "Combien de joueurs?";
        return next;
      }
      if (polarity === "oui") return enterNames(next);
      if (corrected) {
        next.count = corrected;
        next.prompt = countPhrase(corrected) + ". C'est bon?";
        return next;
      }
      next.prompt = "Dis oui, ou non pour recommencer. " + countPhrase(next.count) + ". C'est bon?";
      return next;
    }

    if (phase === "ask-name") {
      name = extractSpokenName(text);
      if (!name || !normalizeName(name)) {
        next.prompt = "Je n'ai pas saisi le nom. " + namePrompt(next.index);
        return next;
      }
      next.pendingName = name.slice(0, 40);
      next.phase = "confirm-name";
      next.prompt = "Bienvenue " + next.pendingName + ". C'est bon?";
      return next;
    }

    if (phase === "confirm-name") {
      polarity = spokenPolarity(text);
      renamed = extractSpokenName(text);
      if (polarity === "non") {
        renamedFirst = renamed ? normalizeName(tokenize(renamed)[0] || "") : "";
        if (renamed && renamedFirst && renamedFirst !== "non" && tokenize(text).length > 1) {
          next.pendingName = renamed.slice(0, 40);
          next.prompt = "Bienvenue " + next.pendingName + ". C'est bon?";
          return next;
        }
        next.phase = "ask-name";
        next.pendingName = "";
        next.prompt = namePrompt(next.index);
        return next;
      }
      if (polarity === "oui") return acceptName(next, types);
      if (renamed && normalizeName(renamed)) {
        next.pendingName = renamed.slice(0, 40);
        next.prompt = "Bienvenue " + next.pendingName + ". C'est bon?";
        return next;
      }
      next.prompt = "Dis oui, ou non pour recommencer.";
      return next;
    }

    if (phase === "ask-type") {
      matched = matchPartyType(text, types);
      if (!matched) {
        next.prompt = "Je n'ai pas reconnu le type. " + typeQuestion(types);
        return next;
      }
      next.pendingTypeId = matched.id;
      next.phase = "confirm-type";
      next.prompt = typeAnnounce(matched, types);
      return next;
    }

    if (phase === "confirm-type") {
      polarity = spokenPolarity(text);
      list = useTypes(types);
      if (polarity === "oui") {
        next.typeId = next.pendingTypeId;
        next.phase = "done";
        next.prompt = "";
        return next;
      }
      if (polarity === "non") {
        if (list.length === 1) {
          next.pendingTypeId = list[0].id;
          next.prompt = "C'est le seul type pour l'instant. " + typeAnnounce(list[0], list);
          return next;
        }
        next.phase = "ask-type";
        next.pendingTypeId = "";
        next.prompt = typeQuestion(list);
        return next;
      }
      again = matchPartyType(text, types);
      if (again) {
        next.pendingTypeId = again.id;
        next.prompt = typeAnnounce(again, types);
        return next;
      }
      next.prompt = "Dis oui pour commencer, ou non pour recommencer.";
      return next;
    }

    return next;
  }

  function setupSequence(count, types) {
    if (typeof count !== "number" || count < PLAYER_MIN || count > PLAYER_MAX) return null;
    var steps = ["ask-count", "confirm-count"];
    var i;
    for (i = 0; i < count; i++) steps.push("ask-name", "confirm-name");
    if (useTypes(types).length === 1) steps.push("confirm-type");
    else steps.push("ask-type", "confirm-type");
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
    "René Lévesque", "Pierre Elliott Trudeau", "Wilfrid Laurier", "Louis Riel"
  ];
  var KNOWN = {};
  (function () {
    var i, key;
    for (i = 0; i < KNOWN_NAMES.length; i++) {
      key = normalizeName(KNOWN_NAMES[i]);
      if (key) KNOWN[key] = 1;
    }
  })();

  function notorietyPoints(fullName) {
    var key = normalizeName(fullName);
    if (!key) return 0;
    return KNOWN[key] ? 2 : 1;
  }

  function alreadySaid(counts, fullName) {
    var key = normalizeName(fullName);
    if (!key || !counts) return false;
    return !!counts[key];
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
    return copy;
  }

  function rankingSpeech(rows) {
    var ranked = rankPlayers(rows);
    if (!ranked.length) return "Aucun joueur.";
    var places = ["Premier", "Deuxième", "Troisième", "Quatrième", "Cinquième", "Sixième", "Septième", "Huitième"];
    var bits = [];
    var i, place;
    for (i = 0; i < ranked.length; i++) {
      place = i < places.length ? places[i] : String(i + 1);
      bits.push(place + ", " + ranked[i].name + ", " + formatPoints(ranked[i].points) + ".");
    }
    return bits.join(" ");
  }

  function voiceHint(ua, hasRecognition) {
    var text = String(ua || "");
    var messenger = /Messenger|FBAN|FBAV|FB_IAB|FB4A/i.test(text);
    var webview = /;\s*wv\)|WebView/i.test(text);
    if (!hasRecognition && messenger) {
      return "La voix ne fonctionne pas dans Messenger. Ouvre cette page dans Chrome. Les boutons et le clavier marchent ici.";
    }
    if (!hasRecognition && webview) {
      return "La voix ne fonctionne pas dans ce navigateur intégré. Ouvre cette page dans Chrome. Les boutons et le clavier marchent ici.";
    }
    if (!hasRecognition) {
      return "Ce navigateur n'a pas la reconnaissance vocale. Ouvre la page dans Chrome, ou joue avec les boutons et le clavier.";
    }
    if (messenger || webview) {
      return "Si la voix ne t'entend pas, ouvre la page dans Chrome. Les boutons et le clavier marchent ici.";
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
    extractSpokenName: extractSpokenName,
    spokenPolarity: spokenPolarity,
    playerMax: function () { return PLAYER_MAX; },
    partyTypes: partyTypes,
    partyType: partyType,
    blankSetup: blankSetup,
    applySetup: applySetup,
    setupSequence: setupSequence,
    playerTurnOrder: playerTurnOrder,
    notorietyPoints: notorietyPoints,
    alreadySaid: alreadySaid,
    rankPlayers: rankPlayers,
    rankingSpeech: rankingSpeech,
    voiceHint: voiceHint
  };
});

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

  var SPOKEN_NUMBERS = {
    un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6,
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
    non: 1, nope: 1, nan: 1, mauvais: 1, faux: 1,
    recommence: 1, refais: 1, corrige: 1
  };
  var ANSWER_YES = {
    oui: 1, ouais: 1, ouai: 1, yes: 1, correct: 1, exact: 1,
    ok: 1, okay: 1, daccord: 1, affirmatif: 1, ouais: 1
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
    if (n < 1 || n > 12) return null;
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

  function spokenPolarity(phrase) {
    var tokens = tokenize(phrase);
    if (!tokens.length) return "";
    var keys = [];
    var i;
    for (i = 0; i < tokens.length; i++) keys.push(tokenKey(tokens[i]));
    i = 0;
    while (i < keys.length && FILLERS[keys[i]] && keys[i] !== "ok" && keys[i] !== "okay") i++;
    if (i >= keys.length) return "";
    if (ANSWER_NO[keys[i]]) return "non";
    if (ANSWER_YES[keys[i]]) return "oui";
    var joined = keys.slice(i).join(" ");
    if (joined === "cest bon" || joined === "cest ca" || joined === "cest correct" || joined === "c est bon") {
      return "oui";
    }
    if (joined.indexOf("cest pas") === 0 || joined.indexOf("c est pas") === 0) return "non";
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
    spokenPolarity: spokenPolarity
  };
});

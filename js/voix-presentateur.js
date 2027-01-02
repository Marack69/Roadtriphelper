/* Voix de synthèse du présentateur : la voix suit le présentateur affiché (Claudia par défaut),
   dans chaque langue. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kekun = root.Kekun || {};
  root.Kekun.voixPresentateur = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /* Voix préférées par présentateur et par langue, dans l'ordre.
     Noms courants : Chrome/Android (Google …), Safari/iOS (Amélie, Samantha…), Windows (Microsoft …).
     Comparaison sans accents ni majuscules, par morceau du nom. */
  var VOIX_PREFEREES = {
    claudia: {
      genre: "f",
      fr: [
        "Amelie", "Google francais du Canada", "Chantal", "Caroline", "Audrey", "Marie",
        "Denise", "Hortense", "Google francais", "Microsoft Sylvie", "Microsoft Hortense", "Microsoft Denise", "Microsoft Caroline"
      ],
      en: [
        "Samantha", "Google US English", "Google UK English Female", "Karen", "Moira", "Tessa", "Serena",
        "Microsoft Aria", "Microsoft Jenny", "Microsoft Zira", "Microsoft Hazel", "Microsoft Sonia", "Ava", "Allison", "Susan"
      ]
    },
    max: {
      genre: "m",
      fr: [
        "Nicolas", "Thomas", "Google francais du Canada", "Microsoft Claude", "Microsoft Paul", "Microsoft Henri",
        "Felix", "Daniel", "Google francais"
      ],
      en: [
        "Alex", "Daniel", "Google UK English Male", "Microsoft Guy", "Microsoft David", "Microsoft Mark",
        "Microsoft Ryan", "Fred", "Oliver", "Aaron", "Tom"
      ]
    }
  };

  /* Indices de genre dans les noms de voix, pour le repli. */
  var NOMS_FEMININS = [
    "amelie", "chantal", "caroline", "audrey", "marie", "denise", "hortense", "sylvie", "julie", "aurelie", "celine", "virginie",
    "samantha", "karen", "moira", "tessa", "serena", "aria", "jenny", "zira", "hazel", "sonia", "ava", "allison", "susan",
    "victoria", "fiona", "kate", "female", "femme", "woman", "google us english", "google uk english female"
  ];
  var NOMS_MASCULINS = [
    "nicolas", "thomas", "claude", "paul", "henri", "felix", "daniel", "alex", "david", "mark", "guy", "ryan", "fred",
    "oliver", "aaron", "tom", "james", "male", "homme", "man", "google uk english male"
  ];

  function plier(s) {
    var t = String(s == null ? "" : s);
    if (typeof t.normalize === "function") t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t.toLowerCase().replace(/_/g, "-");
  }

  function langueDe(voice) {
    return plier(voice && voice.lang);
  }

  /* Mot entier seulement : « Samantha » ne doit pas compter comme « man ». */
  function contientMot(nom, mot) {
    var i = nom.indexOf(mot);
    while (i !== -1) {
      var avant = i === 0 ? " " : nom.charAt(i - 1);
      var apres = i + mot.length >= nom.length ? " " : nom.charAt(i + mot.length);
      if (!/[a-z]/.test(avant) && !/[a-z]/.test(apres)) return true;
      i = nom.indexOf(mot, i + 1);
    }
    return false;
  }

  function genreDe(voice) {
    var nom = plier(voice && voice.name);
    var i;
    for (i = 0; i < NOMS_FEMININS.length; i++) if (contientMot(nom, NOMS_FEMININS[i])) return "f";
    for (i = 0; i < NOMS_MASCULINS.length; i++) if (contientMot(nom, NOMS_MASCULINS[i])) return "m";
    return "";
  }

  /* Présentateur affiché : le module des présentateurs s'il existe, sinon Claudia. */
  function presentateurCourant() {
    var P = root.Kekun && root.Kekun.presentateurs;
    if (P && typeof P.courant === "function") {
      try {
        var p = P.courant();
        var id = p && (typeof p === "string" ? p : p.id);
        if (id && VOIX_PREFEREES[id]) return id;
      } catch (error) { /* repli Claudia */ }
    }
    return "claudia";
  }

  function rangLangue(lang, langue) {
    if (langue === "en") {
      if (lang === "en-ca") return 3;
      if (lang.indexOf("en") === 0) return 2;
      return 0;
    }
    if (lang === "fr-ca") return 3;
    if (lang.indexOf("fr") === 0) return 2;
    return 0;
  }

  /* Choisit la voix : préférée du présentateur, sinon même langue et bon genre,
     sinon même langue. Jamais une voix d'une autre langue. Null si aucune. */
  function choisir(voix, langue, presentateur) {
    var liste = Array.isArray(voix) ? voix : [];
    var lang = langue === "en" ? "en" : "fr";
    var id = presentateur && VOIX_PREFEREES[presentateur] ? presentateur : presentateurCourant();
    var fiche = VOIX_PREFEREES[id] || VOIX_PREFEREES.claudia;
    var prefs = fiche[lang] || [];
    var meilleur = null;
    var meilleurScore = -1;
    var i, j, v, rang, score, nom, genre;
    for (i = 0; i < liste.length; i++) {
      v = liste[i];
      if (!v) continue;
      rang = rangLangue(langueDe(v), lang);
      if (!rang) continue;
      nom = plier(v.name);
      score = rang * 100;
      for (j = 0; j < prefs.length; j++) {
        if (nom.indexOf(plier(prefs[j])) !== -1) {
          /* « Google français du Canada » est neutre : bonus plus faible que les noms genrés. */
          if (!(genreDe(v) && genreDe(v) !== fiche.genre)) score += 500 - j * 10;
          break;
        }
      }
      genre = genreDe(v);
      /* Le bon genre passe avant la variante régionale, jamais avant la langue. */
      if (genre === fiche.genre) score += 1000;
      else if (genre && genre !== fiche.genre) score -= 1000;
      if (v.localService) score += 8;
      if (v.default) score += 2;
      if (score > meilleurScore) {
        meilleurScore = score;
        meilleur = v;
      }
    }
    return meilleur;
  }

  return {
    VOIX_PREFEREES: VOIX_PREFEREES,
    choisir: choisir,
    genreDe: genreDe,
    presentateurCourant: presentateurCourant
  };
});

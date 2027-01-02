/* Menu des modes et fiches « Comment jouer ». Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Modes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var ENTREES = [
    {
      id: "chaine",
      bouton: "btn-new-game",
      jouable: true,
      nomFr: "Classique",
      nomEn: "Classic",
      ligneFr: "La chaîne des noms, sans chrono.",
      ligneEn: "The name chain, with no timer.",
      ficheFr: "On dit le nom complet d'une personne connue. Le prénom suivant commence par la lettre du nom de famille. Un nom déjà dit est refusé. Les points suivent le Scrabble, et ils doublent si le prénom et le nom commencent pareil.",
      ficheEn: "Say the full name of a well-known person. The next first name starts with the last name's letter. A name already said is refused. Points follow Scrabble, and they double if the first and last names start with the same letter."
    },
    {
      id: "contre",
      bouton: "btn-contre",
      jouable: true,
      nomFr: "Contre-la-montre",
      nomEn: "Time attack",
      ligneFr: "Même chaîne, avec un chrono.",
      ligneEn: "Same chain, with a timer.",
      ficheFr: "Même chaîne, avec un temps limité pour répondre. Tu as quinze secondes, ou dix ou vingt. Une réponse en moins de cinq secondes donne deux points de plus. Si le temps est écoulé, le tour passe et la lettre reste.",
      ficheEn: "Same chain, with a time limit to answer. You have fifteen seconds, or ten or twenty. An answer in under five seconds scores two extra points. If time runs out, the turn passes and the letter stays."
    },
    {
      id: "defi",
      bouton: "btn-defi-jour",
      jouable: true,
      nomFr: "Défi du jour",
      nomEn: "Daily challenge",
      ligneFr: "Dix noms, la même lettre pour tous.",
      ligneEn: "Ten names, the same letter for everyone.",
      ficheFr: "Chaque jour, le même défi pour tout le monde. Dix noms, à partir de la lettre du jour. Chaque refus ou passe enlève deux points. Ça s'arrête après dix noms ou trois erreurs.",
      ficheEn: "Each day, the same challenge for everyone. Ten names, starting from the letter of the day. Each refusal or pass takes two points. It stops after ten names or three errors."
    },
    {
      id: "categorie",
      bouton: "btn-categorie",
      jouable: true,
      nomFr: "Catégorie",
      nomEn: "Category",
      ligneFr: "Acteurs, chanteurs ou sportifs seulement.",
      ligneEn: "Actors, singers, or athletes only.",
      ficheFr: "Même chaîne, avec une catégorie choisie avant la partie : acteurs, chanteurs ou sportifs. Un nom hors catégorie est refusé, et la lettre ne change pas. Un nom peu courant donne trois points de plus.",
      ficheEn: "Same chain, with a category chosen before the game: actors, singers, or athletes. A name outside the category is refused, and the letter stays. A less common name scores three extra points."
    },
    {
      id: "solo",
      bouton: "btn-solo-claudia",
      jouable: true,
      nomFr: "Contre Claudia",
      nomEn: "Against Claudia",
      ligneFr: "Un joueur contre Claudia.",
      ligneEn: "One player against Claudia.",
      ficheFr: "Tu joues seul contre Claudia, sur la même chaîne. Elle répond avec un nom de la liste locale. Tu choisis facile, moyen ou difficile. La manche s'arrête après deux passes, ou dix tours chacun.",
      ficheEn: "You play alone against Claudia, on the same chain. She answers with a name from the local list. You choose easy, medium, or hard. The round stops after two passes, or ten turns each."
    },
    {
      id: "elimination",
      bouton: "btn-elimination",
      jouable: true,
      nomFr: "Élimination",
      nomEn: "Elimination",
      ligneFr: "Le dernier encore en jeu gagne.",
      ligneEn: "The last player still in wins.",
      ficheFr: "Quinze secondes pour répondre. Temps écoulé, une passe ou deux erreurs de suite : hors jeu. Le dernier encore en jeu gagne. À un joueur, c'est la survie : combien de noms avant de bloquer.",
      ficheEn: "Fifteen seconds to answer. Time out, a pass, or two errors in a row: out of the game. The last player still in wins. With one player, it is survival: how many names before you stall."
    },
    {
      id: "coop",
      bouton: "btn-coop",
      jouable: true,
      nomFr: "Coopératif",
      nomEn: "Cooperative",
      ligneFr: "Toute la voiture, une seule équipe.",
      ligneEn: "The whole car, one team.",
      ficheFr: "Toute la voiture forme une équipe. Au départ, on vise un total de points ou un nombre de noms, avant trois erreurs. Un refus ou une passe compte comme erreur. Dis « aide » pour entendre la lettre, sans erreur.",
      ficheEn: "The whole car is one team. At the start, aim for a point total or a number of names, before three errors. A refusal or a pass counts as an error. Say \"help\" to hear the letter, with no error."
    },
    {
      id: "equipes",
      bouton: "btn-equipes",
      jouable: true,
      nomFr: "Équipes",
      nomEn: "Teams",
      ligneFr: "Deux équipes, les tours alternent.",
      ligneEn: "Two teams, turns alternate.",
      ficheFr: "Deux équipes, avant et arrière par défaut. Les tours alternent d'une équipe à l'autre. Il faut au moins deux joueurs, et aucune équipe vide. Le total de chaque équipe s'affiche en grand.",
      ficheEn: "Two teams, front and back by default. Turns alternate from one team to the other. You need at least two players, and no empty team. Each team's total is shown large."
    },
    {
      id: "vrai-faux",
      bouton: "btn-vrai-faux",
      jouable: true,
      nomFr: "Vrai ou faux nom",
      nomEn: "True or false name",
      ligneFr: "Un nom : vrai connu, ou inventé?",
      ligneEn: "A name: well-known, or made up?",
      ficheFr: "Le jeu montre un nom et le lit à voix haute. Tu dis si c'est une personne connue de la liste, ou un nom inventé. Une bonne réponse donne un point, puis le nom est révélé. Tu peux aussi dire un nom pour piéger les autres.",
      ficheEn: "The game shows a name and reads it aloud. You say whether it is a well-known person from the list, or a made-up name. A correct answer scores one point, then the name is revealed. You can also say a name to trap the others."
    },
    {
      id: "defi-ami",
      bouton: "btn-menu-defi-ami",
      jouable: false,
      nomFr: "Défi d'un ami",
      nomEn: "Friend challenge",
      ligneFr: "Un lien et un QR, sans serveur.",
      ligneEn: "A link and a QR code, with no server.",
      ficheFr: "En fin de partie, Défier un ami crée un lien et un code QR, sans serveur. L'ami ouvre le lien et essaie de battre le score. Le surnom n'entre dans le lien que si la case est cochée.",
      ficheEn: "At the end of a game, Challenge a friend creates a link and a QR code, with no server. The friend opens the link and tries to beat the score. The nickname goes in the link only if the box is checked."
    },
    {
      id: "sens",
      bouton: "btn-menu-sens",
      jouable: false,
      option: "sens-inverse",
      nomFr: "Sens inversé",
      nomEn: "Reverse order",
      ligneFr: "Option : un nom double change le sens.",
      ligneEn: "Option: a double-letter name reverses turns.",
      ficheFr: "Option désactivée par défaut. Si elle est cochée, un nom comme Tina Turner inverse l'ordre des tours. Claudia dit qu'on change de sens. À deux joueurs, le suivant ne change pas, mais l'annonce reste.",
      ficheEn: "Option off by default. If it is checked, a name like Tina Turner reverses the turn order. Claudia says the order is changing. With two players, the next player stays the same, but the announcement remains."
    },
    {
      id: "vote",
      bouton: "btn-menu-vote",
      jouable: false,
      option: "vote-passagers-opt",
      nomFr: "Vote",
      nomEn: "Vote",
      ligneFr: "Option : les cellulaires votent à la fin.",
      ligneEn: "Option: phones vote at the end.",
      ficheFr: "Option désactivée par défaut. En fin de partie, les cellulaires du salon votent pour le meilleur nom. La majorité tranche. Sans cellulaire, la fin de partie ne change pas.",
      ficheEn: "Option off by default. At the end of a game, phones in the room vote for the best name. The majority decides. With no phone, the end of the game stays the same."
    }
  ];

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function liste() {
    return ENTREES.slice();
  }

  function parId(id) {
    var i;
    for (i = 0; i < ENTREES.length; i++) {
      if (ENTREES[i].id === id) return ENTREES[i];
    }
    return null;
  }

  function nom(id, lang) {
    var item = parId(id);
    if (!item) return "";
    return langOf(lang) === "en" ? item.nomEn : item.nomFr;
  }

  function ligne(id, lang) {
    var item = parId(id);
    if (!item) return "";
    return langOf(lang) === "en" ? item.ligneEn : item.ligneFr;
  }

  function fiche(id, lang) {
    var item = parId(id);
    if (!item) return "";
    return langOf(lang) === "en" ? item.ficheEn : item.ficheFr;
  }

  function phrasesFiche(texte) {
    var brut = String(texte || "").replace(/\s+/g, " ").trim();
    if (!brut) return [];
    return brut.split(/[.!?]+\s+/).filter(function (part) { return part; });
  }

  function ficheValide(texte) {
    var n = phrasesFiche(texte).length;
    return n >= 2 && n <= 4;
  }

  function ids() {
    var out = [];
    var i;
    for (i = 0; i < ENTREES.length; i++) out.push(ENTREES[i].id);
    return out;
  }

  function plierVoix(value) {
    var text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  var ALIAS_VOIX = [
    { id: "solo", alias: ["solo contre claudia", "contre claudia", "solo against claudia", "against claudia", "solo"] },
    { id: "contre", alias: ["contre la montre", "contrelamontre", "contre montre", "time attack", "timeattack", "chrono"] },
    { id: "vrai-faux", alias: ["vrai ou faux nom", "true or false name", "vrai ou faux", "true or false", "vrai faux"] },
    { id: "defi-ami", alias: ["defi d un ami", "defi dun ami", "friend challenge", "defi ami"] },
    { id: "defi", alias: ["le defi du jour", "defi du jour", "daily challenge", "the daily challenge"] },
    { id: "categorie", alias: ["categorie imposee", "imposed category", "categorie", "category"] },
    { id: "elimination", alias: ["mode elimination", "elimination", "survie", "survival"] },
    { id: "coop", alias: ["mode cooperatif", "cooperative mode", "cooperatif", "cooperative", "coop"] },
    { id: "equipes", alias: ["mode equipes", "team mode", "en equipes", "equipes", "equipe", "teams"] },
    { id: "chaine", alias: ["chaine des noms celebres", "chain of famous names", "noms celebres", "classique", "classic", "chaine", "chain"] }
  ];

  function nettoyerMode(folded) {
    var avant = "";
    var texte = String(folded || "");
    while (texte && texte !== avant) {
      avant = texte;
      texte = texte.replace(/^(dis|dit|le mode|la mode|mode|partie|jouer|joue a|joue|on joue|lance|lancer|je veux|on fait|play|le|la|les|the|a|un|une)\s+/, "");
    }
    return texte;
  }

  function depuisVoix(phrase) {
    var folded = nettoyerMode(plierVoix(phrase));
    var compact, i, j, alias, aliasCompact;
    if (!folded) return "";
    compact = folded.replace(/ /g, "");
    for (i = 0; i < ALIAS_VOIX.length; i++) {
      for (j = 0; j < ALIAS_VOIX[i].alias.length; j++) {
        alias = ALIAS_VOIX[i].alias[j];
        aliasCompact = alias.replace(/ /g, "");
        if (folded === alias || compact === aliasCompact) return ALIAS_VOIX[i].id;
      }
    }
    if (folded === "contre" || compact === "contre") return "contre";
    return "";
  }

  var ALIAS_ACCUEIL = [
    { action: "mode-mois", alias: ["mode du mois", "le mode du mois", "jouer le mode du mois", "mode of the month", "the mode of the month", "monthly mode", "play mode of the month"] },
    { action: "autres-modes", alias: ["autres modes", "autre mode", "les autres modes", "tous les modes", "voir les modes", "ouvrir les modes", "other modes", "more modes", "all modes"] }
  ];

  function actionAccueilVoix(phrase) {
    var folded = plierVoix(phrase);
    var compact, i, j, alias;
    if (!folded) return "";
    compact = folded.replace(/ /g, "");
    for (i = 0; i < ALIAS_ACCUEIL.length; i++) {
      for (j = 0; j < ALIAS_ACCUEIL[i].alias.length; j++) {
        alias = ALIAS_ACCUEIL[i].alias[j];
        if (folded === alias || compact === alias.replace(/ /g, "")) return ALIAS_ACCUEIL[i].action;
      }
    }
    return "";
  }

  function suiteAccueil(phrase, options) {
    var brut = String(phrase || "").replace(/\s+/g, " ").trim();
    var actionSpeciale, id;
    options = options || {};
    if (!brut) return { action: "classique", id: "chaine", raison: "silence", boucle: false };
    if (typeof options.estConnu === "function" && options.estConnu(brut)) {
      return { action: "classique", id: "chaine", raison: "nom", texte: brut, boucle: false };
    }
    actionSpeciale = actionAccueilVoix(brut);
    if (actionSpeciale) return { action: actionSpeciale, raison: actionSpeciale, boucle: false };
    id = depuisVoix(brut);
    if (id) return { action: "mode", id: id, raison: "mode", boucle: false };
    return { action: "classique", id: "chaine", raison: "nom", texte: brut, boucle: false };
  }

  return {
    liste: liste,
    parId: parId,
    nom: nom,
    ligne: ligne,
    fiche: fiche,
    phrasesFiche: phrasesFiche,
    ficheValide: ficheValide,
    ids: ids,
    depuisVoix: depuisVoix,
    actionAccueilVoix: actionAccueilVoix,
    suiteAccueil: suiteAccueil
  };
});

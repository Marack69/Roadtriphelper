/* Compréhension de la voix et découpage des rapports.
   Aucun DOM, aucun réseau. Les essais fournissent les phrases. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Voix = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var REMPLISSAGE = {
    euh: 1, euuh: 1, heu: 1, ben: 1, bin: 1, hein: 1, ok: 1, okay: 1,
    claudia: 1, stp: 1, allo: 1, genre: 1, tse: 1, bon: 1, alors: 1,
    donc: 1, la: 1, hum: 1, hmm: 1, ouais: 1
  };

  var CATALOGUE = [
    { id: "pause", etiquette: "pause", phrases: ["pause", "mets en pause", "mettre en pause", "on fait une pause", "stop", "attends", "wait", "hold on", "pause the game"] },
    { id: "reprise", etiquette: "reprends", phrases: ["reprends", "reprendre", "reprise", "reprenons", "on reprend", "continue", "on continue", "continuons", "resume", "c est reparti", "repars", "on repart"] },
    { id: "passe", etiquette: "passe", phrases: ["passe", "je passe", "on passe", "passer", "passez", "paise", "pace", "pase", "jpasse", "suivant", "prochain", "au suivant", "le suivant", "skip", "pass", "skip turn"] },
    { id: "fin", etiquette: "on arrête", phrases: ["fin de la partie", "fin de partie", "finir la partie", "finir partie", "terminer la partie", "terminer partie", "on arrete", "arrete", "arreter", "arreter partie", "arrete partie", "arrete le jeu", "arretez", "arretons", "finir", "finis", "finissons", "finissons partie", "terminer", "termine", "quitter", "stopper", "cest fini", "game over", "end the game", "stop the game", "finish the game"] },
    { id: "nouvelle", etiquette: "nouvelle partie", phrases: ["nouvelle partie", "new game"] },
    { id: "repete", etiquette: "répète", phrases: ["repete", "repete la question", "repetez", "redis", "c est quoi le dernier", "quel est le dernier", "repasse", "repeat", "say again"] },
    { id: "pointage", etiquette: "le pointage", phrases: ["pointage", "le pointage", "les points", "le score", "score", "the score"] },
    { id: "explique", etiquette: "explique le jeu", phrases: ["explique le jeu", "explique moi le jeu", "explain the game"] },
    { id: "stats", etiquette: "mes statistiques", phrases: ["mes statistiques", "mes stats", "my stats", "my statistics"] },
    { id: "defi", etiquette: "défi du jour", phrases: ["defi du jour", "le defi du jour", "daily challenge", "the daily challenge"] },
    { id: "solo", etiquette: "solo contre Claudia", phrases: ["contre claudia", "solo", "against claudia", "solo contre claudia", "solo against claudia"] },
    { id: "elimination", etiquette: "élimination", phrases: ["elimination", "mode elimination", "survie", "survival", "mode survie"] }
  ];

  function plier(value) {
    var text = String(value || "")
      .replace(/[\u2019\u2018\u02BC]/g, "'")
      .replace(/\u0153/g, "oe")
      .replace(/\u00e6/g, "ae");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9']+/g, " ").replace(/\s+/g, " ").trim();
  }

  function retirerRemplissage(phrase) {
    var text = plier(phrase)
      .replace(/\b([a-z]+)[' ]/g, function (all, mot) {
        if (mot === "j" || mot === "l" || mot === "d" || mot === "n" || mot === "c" || mot === "qu" || mot === "s" || mot === "m" || mot === "t") {
          return mot;
        }
        return all;
      });
    text = text.replace(/'/g, "");
    text = text.replace(/\bs il te plait\b/g, " ").replace(/\bsil te plait\b/g, " ").replace(/\bsilteplait\b/g, " ");
    var motsBruts = text.split(" ").filter(Boolean);
    var garderClaudia = motsBruts.length > 1;
    var mots = motsBruts.filter(function (mot) {
      if (mot === "claudia" && garderClaudia) return true;
      return !REMPLISSAGE[mot];
    });
    return mots.join(" ").replace(/\s+/g, " ").trim();
  }

  function phonetique(phrase) {
    var mots = retirerRemplissage(phrase).split(" ");
    var i, mot;
    for (i = 0; i < mots.length; i++) {
      mot = mots[i];
      mot = mot.replace(/eau/g, "o").replace(/au/g, "o").replace(/oi/g, "wa");
      mot = mot.replace(/ph/g, "f").replace(/qu/g, "k").replace(/ch/g, "sh").replace(/gn/g, "n");
      mot = mot.replace(/ou/g, "u").replace(/ai/g, "e").replace(/ei/g, "e");
      mot = mot.replace(/c([ei])/g, "s$1").replace(/h/g, "");
      mot = mot.replace(/(.)\1+/g, "$1");
      if (mot.length > 3 && mot.charAt(mot.length - 1) === "e") mot = mot.slice(0, -1);
      mots[i] = mot;
    }
    return mots.join(" ").trim();
  }

  function distance(a, b) {
    var s = String(a || "");
    var t = String(b || "");
    var n = s.length;
    var m = t.length;
    var prev = [];
    var cur = [];
    var i, j, cout;
    if (!n) return m;
    if (!m) return n;
    for (j = 0; j <= m; j++) prev[j] = j;
    for (i = 1; i <= n; i++) {
      cur[0] = i;
      for (j = 1; j <= m; j++) {
        cout = s.charAt(i - 1) === t.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cout);
      }
      prev = cur;
      cur = [];
    }
    return prev[m];
  }

  function similarite(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var lit = 1 - distance(a, b) / Math.max(a.length, b.length);
    var pa = phonetique(a);
    var pb = phonetique(b);
    var pho = 1 - distance(pa, pb) / Math.max(pa.length, pb.length, 1);
    return Math.max(lit, pho);
  }

  function contient(texte, phrase) {
    if (!texte || !phrase) return false;
    return (" " + texte + " ").indexOf(" " + phrase + " ") !== -1;
  }

  var ALIAS_PAUSE = { pose: 1, pauze: 1, paus: 1, pos: 1 };
  var REPRISES = [
    "on recommence", "recommence", "recommencer", "on reprend", "reprends", "reprendre",
    "reprise", "reprenons", "continue", "on continue", "continuons", "cest reparti",
    "c est reparti", "repars", "on repart", "go", "allez", "vas y", "on y va",
    "resume", "lets go"
  ];

  function aliasPause(texte) {
    var mot = retirerRemplissage(texte);
    if (!mot || mot.indexOf(" ") !== -1) return false;
    return !!ALIAS_PAUSE[mot];
  }

  function scoreSouple(texte, phrase) {
    if (!texte || !phrase) return 0;
    if (texte === phrase) return 1;
    if (phrase.length <= 2) return 0;
    if (contient(texte, phrase) && phrase.length >= 4) return 0.96;
    if (phrase.length <= 3) return 0;
    return similarite(texte, phrase);
  }

  function meilleur(texte, phrases, souple) {
    var best = 0;
    var i, score;
    for (i = 0; i < phrases.length; i++) {
      score = souple ? scoreSouple(texte, phrases[i]) : noterPhrase(texte, phrases[i]);
      if (score > best) best = score;
    }
    return best;
  }

  function jugerReprise(phrase) {
    var normalise = retirerRemplissage(phrase);
    var mots = normalise ? normalise.split(" ").filter(Boolean) : [];
    var passe = [];
    var i;
    if (!normalise || mots.length > 4) return { reprise: false, score: 0 };
    for (i = 0; i < CATALOGUE.length; i++) {
      if (CATALOGUE[i].id === "passe") passe = CATALOGUE[i].phrases;
    }
    var score = meilleur(normalise, REPRISES, true);
    var autre = meilleur(normalise, passe, false);
    var ok = score >= 0.84 && score - autre >= 0.12;
    return { reprise: ok, score: Math.round(score * 1000) / 1000 };
  }

  function apercuCommandes() {
    var out = [];
    var i;
    for (i = 0; i < CATALOGUE.length; i++) {
      out.push({
        id: CATALOGUE[i].id,
        etiquette: CATALOGUE[i].etiquette,
        exemple: CATALOGUE[i].phrases[0] || ""
      });
    }
    return out;
  }

  function noterPhrase(texte, phrase) {
    if (!texte || !phrase) return 0;
    if (texte === phrase) return 1;
    if (contient(texte, phrase)) return 0.96;
    if (texte.indexOf(" ") === -1 && phrase.indexOf(" ") === -1) return 0;
    if (phrase.length <= 5) return 0;
    return similarite(texte, phrase);
  }

  function candidatsCommande(texte) {
    var out = [];
    var i, k, score, best;
    for (i = 0; i < CATALOGUE.length; i++) {
      best = 0;
      for (k = 0; k < CATALOGUE[i].phrases.length; k++) {
        score = noterPhrase(texte, CATALOGUE[i].phrases[k]);
        if (score > best) best = score;
      }
      out.push({
        id: CATALOGUE[i].id,
        etiquette: CATALOGUE[i].etiquette,
        score: Math.round(best * 1000) / 1000
      });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function noterNom(texte, noms) {
    var best = { nom: "", score: 0 };
    var i, score, nom;
    if (!noms) return best;
    for (i = 0; i < noms.length; i++) {
      nom = retirerRemplissage(noms[i]);
      if (!nom) continue;
      if (texte !== nom && texte.length > nom.length + 1) continue;
      score = similarite(texte, nom);
      if (score > best.score) best = { nom: String(noms[i]), score: Math.round(score * 1000) / 1000 };
    }
    return best;
  }

  function variantes(phrase, options) {
    options = options || {};
    var base = retirerRemplissage(phrase);
    var out = [];
    var vu = {};
    function ajouter(texte, score, raison) {
      var propre = String(texte || "").replace(/\s+/g, " ").trim();
      if (!propre || vu[propre]) return;
      vu[propre] = 1;
      var premiere = propre.charAt(0).toUpperCase();
      if (options.lettre && premiere !== String(options.lettre).toUpperCase()) score = Math.round(score * 0.4 * 1000) / 1000;
      out.push({ texte: propre, score: score, raison: raison });
    }
    ajouter(base, 1, "entendu");
    var colle = base.replace(/ /g, "");
    if (colle !== base) ajouter(colle, 0.72, "espaces collés");
    var mots = base.split(" ");
    if (mots.length === 2 && mots[1] && "aeiouy".indexOf(mots[1].charAt(0)) !== -1) {
      var reste = mots[1].slice(1);
      var fusion = mots[0] + reste;
      if (reste && mots[0].charAt(mots[0].length - 1) === reste.charAt(0)) fusion = mots[0].slice(0, -1) + reste;
      ajouter(fusion, 0.78, "élision");
    }
    if (base.indexOf("maria ") === 0) ajouter("mariah " + base.slice(6), 0.84, "maria/mariah");
    if (base === "maria") ajouter("mariah", 0.8, "maria/mariah");
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  var FINALES = [
    ["aud", "ault", "aut", "ot", "eau", "o", "aux"],
    ["ault", "aud", "aut", "ot", "eau", "o"],
    ["ot", "aud", "ault", "eau", "o"],
    ["eau", "aud", "ault", "ot", "o"]
  ];
  var PRENOMS_VOIX = [
    ["philippe", "phillip", "philip"],
    ["eric", "erik"]
  ];

  function graphies(phrase) {
    var base = plier(phrase).replace(/'/g, "");
    var mots = base.split(" ").filter(Boolean);
    var out = [];
    var nom, prenom, groupe, autres, i, j, k, suf, racine, variante, p, n;
    function ajouter(texte) {
      if (!texte || out.length >= 8) return;
      if (out.indexOf(texte) === -1) out.push(texte);
    }
    if (mots.length < 2) {
      if (base) ajouter(base);
      return out;
    }
    prenom = mots[0];
    nom = mots[mots.length - 1];
    autres = [prenom];
    for (i = 0; i < PRENOMS_VOIX.length; i++) {
      groupe = PRENOMS_VOIX[i];
      if (groupe.indexOf(prenom) === -1) continue;
      for (j = 0; j < groupe.length; j++) if (autres.indexOf(groupe[j]) === -1) autres.push(groupe[j]);
    }
    var noms = [nom];
    for (i = 0; i < FINALES.length && noms.length < 6; i++) {
      for (j = 0; j < FINALES[i].length; j++) {
        suf = FINALES[i][j];
        if (nom.length <= suf.length + 2) continue;
        if (nom.slice(nom.length - suf.length) !== suf) continue;
        racine = nom.slice(0, nom.length - suf.length);
        for (k = 0; k < FINALES[i].length; k++) {
          variante = racine + FINALES[i][k];
          if (noms.indexOf(variante) === -1) noms.push(variante);
        }
        break;
      }
    }
    for (j = 0; j < noms.length; j++) ajouter(prenom + " " + noms[j]);
    for (i = 0; i < autres.length; i++) {
      for (j = 0; j < noms.length; j++) ajouter(autres[i] + " " + noms[j]);
    }
    return out;
  }

  function cleSerree(texte) {
    return String(texte || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  }

  function planRecherche(state) {
    state = state || {};
    var origine = state.origine || state.cleaned || "";
    var cleaned = state.cleaned || "";
    var longer = String(state.longer || "");
    var variante = state.variante || "";
    if (!state.personOk && !state.elargiFait && longer &&
        cleSerree(longer) !== cleSerree(origine) &&
        cleSerree(longer) !== cleSerree(cleaned) &&
        longer.length > String(origine).length) {
      return { action: "elargir", suivant: longer, raison: "texte plus long" };
    }
    if (!state.personOk && !state.varianteFaite && variante &&
        String(variante).toLowerCase() !== String(cleaned).toLowerCase()) {
      return { action: "variante", suivant: variante, raison: "variante" };
    }
    if (!state.personOk && state.source === "miss") return { action: "qui", raison: "introuvable" };
    if (!state.personOk) return { action: "ajouter", raison: "introuvable" };
    return { action: "accepter", raison: "trouvé" };
  }

  function budget(memoire, cle, maintenant, plafond) {
    memoire = memoire || {};
    var limite = typeof plafond === "number" ? plafond : 6;
    var now = typeof maintenant === "number" ? maintenant : 0;
    var sac = memoire[cle];
    if (!sac || now - sac.depuis > 1000) sac = { depuis: now, n: 0 };
    sac.n += 1;
    memoire[cle] = sac;
    return { bloque: sac.n >= limite, detectee: sac.n === limite, n: sac.n, memoire: memoire };
  }

  function rafale(memoire, cle, maintenant) {
    memoire = memoire || {};
    var now = typeof maintenant === "number" ? maintenant : 0;
    var sac = memoire[cle];
    if (!sac || now - sac.depuis > 1000) sac = { depuis: now, n: 0 };
    sac.n += 1;
    memoire[cle] = sac;
    return { bloque: sac.n > 20, detectee: sac.n === 21, memoire: memoire };
  }

  function alternativesGrok(nom, liste) {
    var out = [];
    var vu = {};
    var base = String(nom || "").replace(/\s+/g, " ").trim().toLowerCase();
    var i, texte, cle;
    liste = liste || [];
    for (i = 0; i < liste.length && out.length < 4; i++) {
      texte = String(liste[i] && liste[i].transcript ? liste[i].transcript : liste[i] || "").replace(/\s+/g, " ").trim();
      if (!texte) continue;
      if (texte.length > 60) texte = texte.slice(0, 60).replace(/\s+$/, "");
      cle = texte.toLowerCase();
      if (!texte || cle === base || vu[cle]) continue;
      vu[cle] = 1;
      out.push(texte);
    }
    return out;
  }

  var MOTS_COMMANDE = null;
  var MOTS_VIDES_COMMANDE = {
    la: 1, le: 1, les: 1, de: 1, du: 1, des: 1, the: 1, a: 1, an: 1, of: 1,
    on: 1, un: 1, une: 1, je: 1, me: 1, moi: 1, en: 1, au: 1, et: 1, to: 1
  };

  function motsDeCommande() {
    var set = {};
    var i, k, j, mots, mot;
    for (i = 0; i < CATALOGUE.length; i++) {
      for (k = 0; k < CATALOGUE[i].phrases.length; k++) {
        mots = CATALOGUE[i].phrases[k].split(" ");
        for (j = 0; j < mots.length; j++) {
          mot = mots[j];
          if (!mot || mot.length < 3 || MOTS_VIDES_COMMANDE[mot]) continue;
          set[mot] = 1;
        }
      }
    }
    return set;
  }

  function estMotCommande(mot) {
    if (!MOTS_COMMANDE) MOTS_COMMANDE = motsDeCommande();
    return !!MOTS_COMMANDE[mot];
  }

  /* Un nom entendu : un à trois mots, sans mot de commande. */
  function ressembleAUnNom(phrase) {
    var folded = plier(phrase).replace(/'/g, "");
    var mots = folded ? folded.split(" ").filter(Boolean) : [];
    var i;
    if (mots.length < 1 || mots.length > 3) return false;
    for (i = 0; i < mots.length; i++) {
      if (estMotCommande(mots[i])) return false;
    }
    return true;
  }

  function decisionGrok(data) {
    data = data || {};
    var confiance = typeof data.confiance === "number" ? data.confiance : 0;
    var description = String(data.description || "").replace(/\s+/g, " ").trim();
    var nom = String(data.nom_officiel || "").replace(/\s+/g, " ").trim();
    if (data.connu === true && confiance >= 0.7 && description && nom) {
      return { action: "accepter", nom: nom, description: description, confiance: confiance, source: "grok" };
    }
    if (data.connu === "incertain" || (data.connu === true && confiance < 0.7)) {
      return { action: "refuser", raison: "peu sûr" };
    }
    return { action: "refuser", raison: "inconnu" };
  }

  function commandeFin(texte) {
    var folded = String(texte || "");
    var sans, verbe;
    if (!folded) return false;
    if (folded.indexOf("stop the game") !== -1 || folded.indexOf("end the game") !== -1 ||
        folded.indexOf("finish the game") !== -1 || folded.indexOf("quit the game") !== -1) {
      return true;
    }
    if (folded.indexOf("fin de partie") !== -1 || folded === "game over" || folded === "quit") return true;
    if (folded === "je veux arreter" || folded === "je veux arrêter" || folded === "on arrete de jouer" || folded === "on arrête de jouer") return true;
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
    if (/^(finir|finis|fini|finissons|terminer|termine|quitter) (partie|jeu|game)$/.test(sans)) return true;
    return false;
  }

  function jugerValidation(etat) {
    etat = etat || {};
    var N = etat.noms || (typeof globalThis !== "undefined" ? globalThis.Noms : null);
    var brut = String(etat.brut || "").replace(/\s+/g, " ").trim();
    var lettre = etat.lettre || "";
    function extraitDe() {
      if (!N || !N.extractSpokenName) return brut;
      return N.extractSpokenName(brut) || (N.nomDit ? N.nomDit(brut) : brut);
    }
    function local() {
      var extrait = extraitDe();
      if (N && N.pasUnNom && N.pasUnNom(brut)) return { action: "refuser", raison: "pas un nom", nom: extrait };
      if (lettre && N && N.firstNameLetter && N.firstNameLetter(extrait) && !N.firstNameMatches(extrait, lettre)) {
        if (String(extrait || "").replace(/\s+/g, " ").trim().indexOf(" ") === -1) {
          return { action: "refuser", raison: "inconnu", nom: extrait };
        }
        return { action: "refuser", raison: "lettre", nom: extrait };
      }
      if (N && N.alreadySaid && etat.counts && N.alreadySaid(etat.counts, extrait)) {
        return { action: "refuser", raison: "deja", nom: extrait };
      }
      return { action: "refuser", raison: "inconnu", nom: extrait };
    }
    function repliInconnu() {
      var extrait = extraitDe();
      var connu = N && N.knownLabel && N.knownLabel(extrait);
      var horsLettre = lettre && N && N.firstNameLetter && N.firstNameLetter(extrait) && !N.firstNameMatches(extrait, lettre);
      if (N && N.precedeDeHey && N.precedeDeHey(brut)) return local();
      if (N && N.pasUnNom && N.pasUnNom(brut)) return local();
      if (connu && horsLettre) return { action: "refuser", raison: "lettre", nom: extrait };
      if (connu) return local();
      if (N && N.alreadySaid && etat.counts && N.alreadySaid(etat.counts, extrait)) {
        return { action: "refuser", raison: "deja", nom: extrait };
      }
      if (ressembleAUnNom(extrait || brut)) {
        return { action: "refuser", raison: "inconnu", nom: extrait, forme: "nom" };
      }
      return local();
    }
    if (N && N.precedeDeHey && N.precedeDeHey(brut) && !etat.decision && !etat.reponse && !etat.erreur) {
      var heyLocal = local();
      if (heyLocal.raison === "lettre") return heyLocal;
      return { action: "continuer", nom: heyLocal.nom, raison: "hey" };
    }
    if (etat.erreur) return local();
    var decision = etat.decision || null;
    if (!decision && etat.reponse) decision = decisionGrok(etat.reponse);
    if (!decision) {
      var avant = local();
      if (avant.raison === "lettre" || avant.raison === "pas un nom") {
        return { action: "valider", nom: brut, extrait: avant.nom, raison: avant.raison };
      }
      return { action: "continuer", nom: avant.nom, raison: "chercher" };
    }
    if (decision.action === "accepter" && decision.nom) {
      var officiel = decision.nom;
      var lettreOk = !lettre || !N || !N.firstNameMatches || N.firstNameMatches(officiel, lettre);
      var dit = !!(N && N.alreadySaid && etat.counts && N.alreadySaid(etat.counts, officiel));
      if (lettreOk && !dit) {
        return { action: "accepter", nom: officiel, description: decision.description || "", raison: "grok" };
      }
      if (lettreOk && dit) return { action: "refuser", raison: "deja", nom: officiel };
      var extrait = extraitDe();
      var connuEntendu = N && N.knownLabel && N.knownLabel(extrait);
      var premierMot = plier(extrait || brut).replace(/'/g, "").split(" ")[0] || "";
      var article = premierMot === "les" || premierMot === "le" || premierMot === "la" || premierMot === "des";
      if (N && N.precedeDeHey && N.precedeDeHey(brut)) return local();
      if (N && N.pasUnNom && N.pasUnNom(brut)) return local();
      if (!connuEntendu && article) return { action: "refuser", raison: "pas un nom", nom: extrait };
      if (connuEntendu) return { action: "refuser", raison: "lettre", nom: extrait };
      return local();
    }
    if (decision.raison === "inconnu") return repliInconnu();
    return local();
  }

  function estAdresse(phrase) {
    var brut = plier(phrase).replace(/'/g, "");
    return brut === "claudia";
  }

  function peutRelais(phrase) {
    var verdict = phrase && typeof phrase === "object" && phrase.raison ? phrase : comprendre(phrase);
    if (!verdict) return false;
    if (estAdresse(verdict.brut || "")) return false;
    if (verdict.raison === "trop court") return false;
    if (!verdict.normalise || String(verdict.normalise).length <= 2) return false;
    return true;
  }

  function suiteRecherche(state) {
    state = state || {};
    var grace = state.final ? 40 : (typeof state.grace === "number" ? state.grace : 160);
    if (grace < 0) grace = 0;
    if (state.final && grace > 60) grace = 60;
    if (!state.final) return { action: "attendre", grace: grace };
    if (state.adresse || state.tropCourt) return { action: "ignorer", grace: 0 };
    if (state.local === "ok") return { action: "local", grace: grace };
    if (state.local === "attente") return { action: "attendre-local", grace: grace };
    return { action: "relais", grace: grace };
  }

  function comprendre(phrase, options) {
    options = options || {};
    var brut = String(phrase || "").replace(/\s+/g, " ").trim();
    var normalise = retirerRemplissage(brut);
    var commandes = candidatsCommande(normalise);
    var premier = commandes[0] || { id: "", score: 0, etiquette: "" };
    var second = commandes[1] || { score: 0 };
    var nom = noterNom(normalise, options.noms || []);
    var verdict = {
      brut: brut,
      normalise: normalise,
      intention: "aucune",
      action: "aucun",
      id: "",
      texte: brut,
      etiquette: "",
      score: 0,
      raison: "rien reconnu",
      candidats: commandes.slice(0, 4)
    };
    if (!normalise) {
      verdict.raison = "trop court";
      return verdict;
    }
    if (commandeFin(normalise) || commandeFin(brut)) {
      verdict.intention = "commande";
      verdict.action = "commande";
      verdict.id = "fin";
      verdict.etiquette = "on arrête";
      verdict.texte = "on arrête";
      verdict.score = 1;
      verdict.raison = "commande exacte";
      return verdict;
    }
    if (normalise === "on arete" || normalise === "on arrete") {
      verdict.intention = "commande";
      verdict.action = "commande";
      verdict.id = "fin";
      verdict.etiquette = "on arrête";
      verdict.texte = "on arrête";
      verdict.score = 1;
      verdict.raison = "commande exacte";
      return verdict;
    }
    var nomConnu = !!(options.estConnu && (options.estConnu(normalise) || options.estConnu(brut)));
    if (nomConnu) {
      verdict.intention = "nom";
      verdict.action = "nom";
      verdict.texte = brut;
      verdict.score = 1;
      verdict.raison = "nom connu";
      return verdict;
    }
    if (aliasPause(normalise) && !(options.estConnu && options.estConnu(normalise))) {
      verdict.intention = "commande";
      verdict.action = "commande";
      verdict.id = "pause";
      verdict.etiquette = "pause";
      verdict.texte = "pause";
      verdict.score = 1;
      verdict.raison = "commande exacte";
      return verdict;
    }
    var finScore = 0;
    var nouvelleScore = 0;
    var iCmd;
    for (iCmd = 0; iCmd < commandes.length; iCmd++) {
      if (commandes[iCmd].id === "fin") finScore = commandes[iCmd].score;
      if (commandes[iCmd].id === "nouvelle") nouvelleScore = commandes[iCmd].score;
    }
    var contientPartie = normalise.indexOf("partie") !== -1 || plier(brut).indexOf("partie") !== -1;
    var nouvelleClaire = nouvelleScore >= 0.78 && nouvelleScore - finScore >= 0.12;
    var finClaire = finScore >= 0.78 && finScore - nouvelleScore >= 0.12;
    if (contientPartie && nouvelleScore < 0.78 && !finClaire && finScore >= 0.68) {
      verdict.intention = "commande";
      verdict.action = "confirmer";
      verdict.id = "fin";
      verdict.etiquette = "terminer la partie";
      verdict.texte = "terminer la partie";
      verdict.score = finScore;
      verdict.raison = "fin proche";
      verdict.question = "Tu veux terminer la partie ?";
      return verdict;
    }
    if (premier.id === "fin" && premier.score < 0.99) {
      premier = { id: "", score: 0, etiquette: "" };
    }
    if (premier.score >= 0.78 && premier.score - second.score >= 0.12 && premier.score >= nom.score) {
      verdict.intention = "commande";
      verdict.action = "commande";
      verdict.id = premier.id;
      verdict.etiquette = premier.etiquette;
      verdict.texte = premier.etiquette;
      verdict.score = premier.score;
      verdict.raison = premier.score >= 0.99 ? "commande exacte" : "commande floue";
      return verdict;
    }
    if (premier.score >= 0.72 && second.score >= 0.72 && premier.score - second.score < 0.12) {
      verdict.intention = "commande";
      verdict.action = "confirmer";
      verdict.id = premier.id;
      verdict.etiquette = premier.etiquette;
      verdict.texte = premier.etiquette;
      verdict.score = premier.score;
      verdict.raison = "commande ambiguë";
      return verdict;
    }
    if (nom.score >= 0.84 && nom.score > premier.score) {
      verdict.intention = "nom";
      verdict.action = "nom";
      verdict.texte = nom.nom;
      verdict.score = nom.score;
      verdict.raison = nom.score >= 0.99 ? "nom connu exact" : "nom connu flou";
      return verdict;
    }
    if (normalise.length <= 2) verdict.raison = "trop court";
    else verdict.raison = "pas une commande";
    verdict.score = premier.score;
    return verdict;
  }

  function choisir(alternatives, options) {
    options = options || {};
    var liste = alternatives || [];
    var classes = [];
    var i, alt, texte, confiance, lu, score, item;
    for (i = 0; i < liste.length && i < 10; i++) {
      alt = liste[i];
      if (alt && typeof alt === "object") {
        texte = alt.transcript || alt.texte || "";
        confiance = typeof alt.confidence === "number" ? alt.confidence : 0;
      } else {
        texte = String(alt || "");
        confiance = 0;
      }
      if (!texte) continue;
      lu = comprendre(texte, options);
      score = confiance * 0.45;
      if (lu.action === "commande") score += 0.5 + lu.score * 0.2;
      else if (lu.action === "nom") score += 0.35 + lu.score * 0.2;
      else score += Math.min(retirerRemplissage(texte).length, 40) / 200;
      if (i === 0) score += 0.02;
      if (options.purpose === "tour" && i > 0 && liste[0]) {
        var premierTexte = liste[0].transcript || liste[0].texte || liste[0] || "";
        var motsPremier = String(premierTexte).replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
        var motsAlt = String(texte).replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
        if (motsPremier > 1 && motsAlt <= 1) score -= 1;
      }
      if (options.purpose === "tour" && retirerRemplissage(texte).indexOf(" ") !== -1) {
        score += 0.25;
      }
      item = {
        texte: lu.action === "aucun" ? texte : lu.texte,
        brut: texte,
        score: Math.round(score * 1000) / 1000,
        confiance: confiance,
        action: lu.action,
        id: lu.id,
        raison: lu.raison
      };
      classes.push(item);
    }
    classes.sort(function (a, b) { return b.score - a.score; });
    var meilleur = classes[0] || { texte: "", score: 0, raison: "aucune alternative", action: "aucun" };
    return {
      texte: meilleur.texte || "",
      score: meilleur.score || 0,
      raison: meilleur.raison || "",
      action: meilleur.action || "aucun",
      classes: classes
    };
  }

  /* Le premier résultat utile gagne pour le tour capturé au lancement.
     Une passe, une autre réponse ou un vrai changement de tour l'annule.
     La recherche par le son du même tour (son: true) ne l'annule pas. */
  function planJetonValider(etat) {
    etat = etat || {};
    var jeton = etat.tour != null ? etat.tour : etat.jeton;
    if (etat.pose) return { action: "ignorer", raison: "deja", jeton: jeton };
    if (typeof etat.tour === "number" && typeof etat.tourCourant === "number" && etat.tour !== etat.tourCourant) {
      return { action: "ignorer", raison: etat.motif || "tour", jeton: etat.tour };
    }
    if (etat.son) return { action: "appliquer", raison: "son", jeton: jeton };
    if (typeof etat.jeton === "number" && typeof etat.courant === "number" && etat.courant !== etat.jeton) {
      return { action: "ignorer", raison: "jeton", jeton: etat.jeton };
    }
    return { action: "appliquer", raison: "premier", jeton: jeton };
  }

  /* Pro : un lancement, la recherche par le son reprend la même promesse.
     Essentiel ne lance rien. Une passe, une autre réponse ou un nouveau tour
     fait ignorer la réponse encore en vol. */
  function simulerValidation(etapes) {
    var tour = 0;
    var motif = "";
    var lanceTour = null;
    var lanceNom = "";
    var appels = 0;
    var accepte = "";
    var ignore = "";
    var mode = "pro";
    var i, ev, nom;
    etapes = etapes || [];
    for (i = 0; i < etapes.length; i++) {
      ev = etapes[i] || {};
      if (ev.type === "mode") mode = ev.mode || "pro";
      if (ev.type === "reponse") { tour += 1; motif = "réponse"; }
      if (ev.type === "passe") { tour += 1; motif = "passe"; }
      if (ev.type === "tour") { tour += 1; motif = "tour"; }
      if (ev.type === "lancer" || ev.type === "reprise") {
        if (mode === "essentiel") continue;
        nom = String(ev.nom || "").toLowerCase();
        if (ev.type === "reprise" && lanceTour === tour && lanceNom === nom) continue;
        lanceTour = tour;
        lanceNom = nom;
        appels += 1;
      }
      if (ev.type === "resultat") {
        if (mode === "essentiel") { ignore = "essentiel"; continue; }
        if (lanceTour !== tour) { ignore = motif || "tour"; continue; }
        if (!accepte && ev.accepter) accepte = ev.officiel || "";
      }
    }
    return { appels: appels, accepte: accepte, ignore: ignore, tour: tour };
  }

  /* Même nom et même tour : on reprend la réponse déjà demandée. */
  function planRepriseValider(etat) {
    etat = etat || {};
    var nom = String(etat.nom || "").replace(/\s+/g, " ").trim().toLowerCase();
    var suivi = String(etat.suiviNom || "").replace(/\s+/g, " ").trim().toLowerCase();
    var memeNom = !!nom && nom === suivi;
    var memeJeton = etat.jeton === etat.courant || etat.jeton === etat.avant;
    if (memeNom && memeJeton && (etat.fini || etat.enCours)) {
      return { action: "reutiliser", raison: etat.fini ? "repondu" : "en cours" };
    }
    return { action: "appeler", raison: "nouveau" };
  }

  /* /valider part avec /comprendre dès que la recherche locale a manqué.
     On n'accepte ensuite que ce que jugerValidation laisse passer. */
  function planLatence(etat) {
    etat = etat || {};
    return {
      comprendre: !etat.comprendreLance && etat.local !== "ok",
      valider: etat.local === "manque" && !etat.validerLance && !etat.hey && !etat.rejete && etat.mode !== "essentiel"
    };
  }

  function simulerLatence(etapes) {
    var local = "attente";
    var comprendre = null;
    var valider = null;
    var i, ev, plan;
    etapes = etapes || [];
    for (i = 0; i < etapes.length; i++) {
      ev = etapes[i] || {};
      if (ev.type === "depart") {
        plan = planLatence({
          local: local,
          comprendreLance: comprendre !== null,
          validerLance: valider !== null,
          hey: !!ev.hey,
          rejete: !!ev.rejete
        });
        if (plan.comprendre && comprendre === null) comprendre = ev.t;
      } else if (ev.type === "local") {
        local = ev.resultat || "manque";
        plan = planLatence({
          local: local,
          comprendreLance: comprendre !== null,
          validerLance: valider !== null,
          hey: !!ev.hey,
          rejete: !!ev.rejete
        });
        if (plan.valider && valider === null) valider = ev.t;
      }
    }
    return { comprendre: comprendre, valider: valider, local: local };
  }

  /* Confirme seulement la fin. « Nouvelle partie » ne part jamais d'ici. */
  function suiteFinProche(verdict, reponse) {
    verdict = verdict || {};
    if (verdict.id === "nouvelle") return { action: "ignorer", id: "fin" };
    if (verdict.action !== "confirmer" || verdict.id !== "fin") {
      return { action: "ignorer", id: verdict.id || "" };
    }
    var pole = plier(reponse).replace(/'/g, "");
    if (pole === "oui" || pole === "ouais" || pole === "ouai" || pole === "yes") {
      return { action: "terminer", id: "fin" };
    }
    if (pole === "non" || pole === "no" || pole === "nan") {
      return { action: "continuer", id: "fin" };
    }
    return {
      action: "confirmer",
      id: "fin",
      question: verdict.question || "Tu veux terminer la partie ?"
    };
  }

  function ligneDecision(verdict) {
    verdict = verdict || {};
    var bits = [
      "comprehension",
      "brut=" + (verdict.brut || ""),
      "norm=" + (verdict.normalise || ""),
      "intention=" + (verdict.intention || "aucune"),
      "verdict=" + (verdict.action || "aucun"),
      "raison=" + (verdict.raison || ""),
      "score=" + (verdict.score || 0)
    ];
    return bits.join(" · ");
  }

  return {
    plier: plier,
    retirerRemplissage: retirerRemplissage,
    phonetique: phonetique,
    distance: distance,
    comprendre: comprendre,
    aliasPause: aliasPause,
    jugerReprise: jugerReprise,
    apercuCommandes: apercuCommandes,
    estAdresse: estAdresse,
    peutRelais: peutRelais,
    suiteRecherche: suiteRecherche,
    choisir: choisir,
    variantes: variantes,
    graphies: graphies,
    cleSerree: cleSerree,
    planRecherche: planRecherche,
    budget: budget,
    alternativesGrok: alternativesGrok,
    decisionGrok: decisionGrok,
    jugerValidation: jugerValidation,
    ressembleAUnNom: ressembleAUnNom,
    planLatence: planLatence,
    planJetonValider: planJetonValider,
    planRepriseValider: planRepriseValider,
    simulerValidation: simulerValidation,
    simulerLatence: simulerLatence,
    suiteFinProche: suiteFinProche,
    rafale: rafale,
    ligneDecision: ligneDecision
  };
});

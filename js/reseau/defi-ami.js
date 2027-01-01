/* Défi d'un ami : lien, accueil, résultat. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.reseau = Kekun.reseau || {};

  function compteSerieDefiAmi() {
    var J = Kekun.jeu;

    if (!J.defiAmiPartie()) return true;
    if (window.DefiAmi && window.DefiAmi.compteSerie) return window.DefiAmi.compteSerie(J.defiAmiPartie());
    return J.defiAmiPartie().m !== "defi";
  }

  function appliquerLettreDefiAmi() {
    var J = Kekun.jeu;
    var defiActif = J.defiActif;
    var game = J.game;

    if (!J.defiAmiPartie() || !J.defiAmiPartie().l) return;
    game.required = J.defiAmiPartie().l;
    if (defiActif()) game.defiLettre = J.defiAmiPartie().l;
  }

  function restaurerDefiAmiPartie() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    var brut, charge;
    brut = Stockage.lireDefiAmi();
    if (!brut || !window.DefiAmi) return;
    try { charge = window.DefiAmi.validerCharge(JSON.parse(brut)); } catch (error) { charge = null; }
    J.setDefiAmiPartie(charge);
  }

  function lirePageDefiAmi() {
    var J = Kekun.jeu;

    if (!window.DefiAmi || !window.DefiAmi.lireHash) return { present: false, ok: false, charge: null };
    try {
      return window.DefiAmi.lireHash(location.hash || "");
    } catch (error) {
      return { present: String(location.hash || "").indexOf("defi=") !== -1, ok: false, charge: null };
    }
  }

  function pageDuJeu() {
    var J = Kekun.jeu;

    try {
      return (location.origin || "") + (location.pathname || "/");
    } catch (error) {
      return window.DefiAmi ? window.DefiAmi.PAGE : "https://marack69.github.io/Roadtriphelper/";
    }
  }

  function optionsDefiAmi(rows) {
    var J = Kekun.jeu;
    var $ = J.$;
    var coopActif = J.coopActif;
    var defiActif = J.defiActif;
    var game = J.game;
    var joueurHumainSolo = J.joueurHumainSolo;
    var soloActif = J.soloActif;
    var totalPointsDefi = J.totalPointsDefi;

    var champ = $("defi-ami-surnom");
    var prenom = game.players && game.players[0] ? game.players[0].name : "";
    var points = 0;
    if (defiActif()) points = totalPointsDefi();
    else if (soloActif()) points = (joueurHumainSolo() && game.scores[joueurHumainSolo().id]) || 0;
    else if (coopActif() && window.Coop) points = window.Coop.totalEquipe(game.scores, game.players);
    return {
      mode: game.typeId || "chaine",
      typeId: game.typeId || "chaine",
      history: game.history,
      lettreDefi: game.defiLettre || "",
      lettre: window.DefiAmi ? window.DefiAmi.lettreDepuisHistorique(game.history, defiActif() ? game.defiLettre : "") : "",
      joueurs: rows || [],
      points: points,
      chrono: game.chronoSec,
      categorie: game.categorieId || "",
      niveau: game.niveauId || "",
      inclureSurnom: !!J.defiAmiInclureSurnom(),
      surnom: champ ? champ.value : "",
      prenom: prenom,
      page: pageDuJeu()
    };
  }

  function urlDefiAmiCourant(rows) {
    var J = Kekun.jeu;

    if (!window.DefiAmi) return "";
    return window.DefiAmi.urlDefi(optionsDefiAmi(rows));
  }

  function peindreChampSurnomDefiAmi() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;

    var champ = $("defi-ami-surnom");
    var check = $("defi-ami-inclure-surnom");
    var prenom;
    if (check) check.checked = !!J.defiAmiInclureSurnom();
    if (!champ) return;
    champ.hidden = !J.defiAmiInclureSurnom();
    if (J.defiAmiInclureSurnom() && !champ.value) {
      prenom = game.players && game.players[0] ? game.players[0].name : "";
      champ.value = window.DefiAmi ? window.DefiAmi.prenomCourt(prenom) : "";
    }
  }

  function peindreDefiAmiFin(rows) {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;

    var box = $("defi-ami-fin");
    var btn = $("btn-defi-ami");
    var label = $("defi-ami-surnom-label");
    var montrer = !!(game.finished && !game.started && window.DefiAmi && window.DefiAmi.pertinent(game.typeId || "chaine"));
    if (box) box.hidden = !montrer;
    if (btn) btn.textContent = window.Phrases ? window.Phrases.t("challengeFriend") : "Défier un ami";
    if (label) label.textContent = window.Phrases ? window.Phrases.t("challengeNickname") : "Inclure mon surnom";
    peindreChampSurnomDefiAmi();
    if (btn) btn.classList.toggle("secondary", J.qrMode() !== "ami");
  }

  function lancerDefiAmi() {
    var J = Kekun.jeu;
    var renderRanking = J.renderRanking;

    J.setQrMode("ami");
    renderRanking();
  }

  function scoreAmiCourant(rows) {
    var J = Kekun.jeu;
    var coopActif = J.coopActif;
    var defiActif = J.defiActif;
    var game = J.game;
    var joueurHumainSolo = J.joueurHumainSolo;
    var soloActif = J.soloActif;
    var totalPointsDefi = J.totalPointsDefi;

    if (defiActif()) return totalPointsDefi();
    if (soloActif()) return (joueurHumainSolo() && game.scores[joueurHumainSolo().id]) || 0;
    if (coopActif() && window.Coop) return window.Coop.totalEquipe(game.scores, game.players);
    return window.DefiAmi ? window.DefiAmi.scoreDepuisPartie({ joueurs: rows || [] }) : 0;
  }

  function peindreResultatDefiAmi(rows) {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var setBubble = J.setBubble;

    var node = $("ranking-defi-ami");
    var score, texte;
    if (!node) return;
    if (!J.defiAmiPartie() || !game.finished || game.started || !window.DefiAmi) {
      node.hidden = true;
      node.textContent = "";
      return;
    }
    score = scoreAmiCourant(rows);
    texte = window.DefiAmi.texteResultat(score, J.defiAmiPartie().s, langUi());
    node.hidden = false;
    node.textContent = texte;
    if (texte) setBubble(texte);
  }

  function cacherAccueilDefiAmi() {
    var J = Kekun.jeu;
    var $ = J.$;

    J.setPageDefiAmi(false);
    document.body.classList.remove("page-defi-ami");
    if ($("panel-defi-ami")) $("panel-defi-ami").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
  }

  function peindreAccueilDefiAmi() {
    var J = Kekun.jeu;
    var $ = J.$;
    var langUi = J.langUi;

    var titre = $("defi-ami-titre");
    var texte = $("defi-ami-texte");
    var relever = $("btn-defi-ami-relever");
    var accueil = $("btn-defi-ami-accueil");
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("challengeTitle") : "Défi d'un ami";
    if (texte && window.DefiAmi) texte.textContent = window.DefiAmi.texteAccueil(J.defiAmiCharge(), langUi());
    if (relever) relever.textContent = window.Phrases ? window.Phrases.t("challengeAccept") : "Relever le défi";
    if (accueil) accueil.textContent = window.Phrases ? window.Phrases.t("goHome") : "Accueil";
  }

  function montrerAccueilDefiAmi(charge) {
    var J = Kekun.jeu;
    var $ = J.$;

    J.setDefiAmiCharge(charge);
    J.setPageDefiAmi(true);
    J.setPageResultat(false);
    J.setPartiesOuvertes(false);
    document.body.classList.add("page-defi-ami");
    document.body.classList.remove("page-resultat", "page-parties", "partie-terminee", "partie-en-cours");
    if ($("panel-defi-ami")) $("panel-defi-ami").hidden = false;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    peindreAccueilDefiAmi();
  }

  function ignorerDefiAmiInvalide() {
    var J = Kekun.jeu;
    var langUi = J.langUi;
    var renderGame = J.renderGame;
    var setSetupMsg = J.setSetupMsg;

    var message = window.DefiAmi ? window.DefiAmi.texteInvalide(langUi()) : "Ce lien de défi n'est pas valide.";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    cacherAccueilDefiAmi();
    setSetupMsg(message);
    renderGame();
  }

  function quitterAccueilDefiAmi() {
    var J = Kekun.jeu;
    var renderGame = J.renderGame;

    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    J.setDefiAmiCharge(null);
    cacherAccueilDefiAmi();
    renderGame();
  }

  function appliquerDefiAmiAuSetup(etat) {
    var J = Kekun.jeu;

    var type;
    if (!etat || !J.defiAmiCharge() || !window.Noms) return false;
    type = window.Noms.partyType(J.defiAmiCharge().m);
    if (!type) return false;
    etat.typeId = J.defiAmiCharge().m;
    etat.pendingTypeId = J.defiAmiCharge().m;
    etat.chronoSec = J.defiAmiCharge().t || etat.chronoSec || 15;
    etat.categorieId = J.defiAmiCharge().c || "";
    etat.niveauId = J.defiAmiCharge().k || "";
    etat.defi = J.defiAmiCharge().m === "defi";
    etat.solo = J.defiAmiCharge().m === "solo";
    etat.elimination = J.defiAmiCharge().m === "elimination";
    etat.coop = J.defiAmiCharge().m === "coop";
    if (etat.coop && !etat.objectifCoop) etat.objectifCoop = "points";
    etat.soloCatFaite = true;
    if (etat.solo && etat.names && etat.names.length > 1) {
      etat.names = [etat.names[0]];
      etat.count = 1;
    }
    etat.phase = "done";
    etat.prompt = "";
    return true;
  }

  function releverDefiAmi() {
    var J = Kekun.jeu;
    var buildNumpad = J.buildNumpad;
    var chargerSons = J.chargerSons;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var renderGame = J.renderGame;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;
    var unlockAudio = J.unlockAudio;

    if (!J.defiAmiCharge()) return;
    unlockAudio();
    planMusique("commencer");
    cacherAccueilDefiAmi();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (J.defiAmiCharge().m === "solo" && anciens.length) anciens = [anciens[0]];
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      if (J.defiAmiCharge().m === "solo") {
        J.setup().solo = true;
        J.setup().count = 1;
      }
    }
    preparerParole(J.setup().prompt);
    setSetupMsg("");
    buildNumpad();
    renderGame();
    speakStep();
  }

  function oublierDefiAmiLance() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    J.setDefiAmiCharge(null);
    J.setDefiAmiPartie(null);
    Stockage.oublierDefiAmi();
  }

  Kekun.reseau.defiAmi = {
    compteSerieDefiAmi: compteSerieDefiAmi,
    appliquerLettreDefiAmi: appliquerLettreDefiAmi,
    restaurerDefiAmiPartie: restaurerDefiAmiPartie,
    lirePageDefiAmi: lirePageDefiAmi,
    pageDuJeu: pageDuJeu,
    optionsDefiAmi: optionsDefiAmi,
    urlDefiAmiCourant: urlDefiAmiCourant,
    peindreChampSurnomDefiAmi: peindreChampSurnomDefiAmi,
    peindreDefiAmiFin: peindreDefiAmiFin,
    lancerDefiAmi: lancerDefiAmi,
    scoreAmiCourant: scoreAmiCourant,
    peindreResultatDefiAmi: peindreResultatDefiAmi,
    cacherAccueilDefiAmi: cacherAccueilDefiAmi,
    peindreAccueilDefiAmi: peindreAccueilDefiAmi,
    montrerAccueilDefiAmi: montrerAccueilDefiAmi,
    ignorerDefiAmiInvalide: ignorerDefiAmiInvalide,
    quitterAccueilDefiAmi: quitterAccueilDefiAmi,
    appliquerDefiAmiAuSetup: appliquerDefiAmiAuSetup,
    releverDefiAmi: releverDefiAmi,
    oublierDefiAmiLance: oublierDefiAmiLance
  };
})(typeof window !== "undefined" ? window : this);

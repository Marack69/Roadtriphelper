/* Vrai ou faux nom : question et affichage. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};

  function listeVraiFaux() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var debug = J.debug;
    var saveGame = J.saveGame;
    var renderScores = J.renderScores;
    var magasin = J.magasin;
    var scoringPlayer = J.scoringPlayer;
    var chronoActif = J.chronoActif;
    var defiActif = J.defiActif;
    var soloActif = J.soloActif;
    var eliminationActif = J.eliminationActif;
    var coopActif = J.coopActif;
    var equipesActif = J.equipesActif;
    var vraiFauxActif = J.vraiFauxActif;
    var joueurClaudia = J.joueurClaudia;
    var partieSoloFinie = J.partieSoloFinie;
    var soloCategorieActif = J.soloCategorieActif;
    var listeVraiFaux = J.listeVraiFaux;
    var optionsVraiFaux = J.optionsVraiFaux;
    var etatVf = J.etatVf;
    var texteSerieDefi = J.texteSerieDefi;
    var texteProgresDefi = J.texteProgresDefi;
    var totalPointsDefi = J.totalPointsDefi;
    var defiDuJour = J.defiDuJour;
    var lireEtatDefi = J.lireEtatDefi;
    var peindreDefi = J.peindreDefi;
    var peindreCoop = J.peindreCoop;
    var peindreChrono = J.peindreChrono;
    var arreterChrono = J.arreterChrono;
    var poidsNom = J.poidsNom;
    var optionsCoop = J.optionsCoop;

    return J.sonsIndex() && J.sonsIndex().items ? J.sonsIndex().items : [];
  }

  function optionsVraiFaux() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var debug = J.debug;
    var saveGame = J.saveGame;
    var renderScores = J.renderScores;
    var magasin = J.magasin;
    var scoringPlayer = J.scoringPlayer;
    var chronoActif = J.chronoActif;
    var defiActif = J.defiActif;
    var soloActif = J.soloActif;
    var eliminationActif = J.eliminationActif;
    var coopActif = J.coopActif;
    var equipesActif = J.equipesActif;
    var vraiFauxActif = J.vraiFauxActif;
    var joueurClaudia = J.joueurClaudia;
    var partieSoloFinie = J.partieSoloFinie;
    var soloCategorieActif = J.soloCategorieActif;
    var listeVraiFaux = J.listeVraiFaux;
    var optionsVraiFaux = J.optionsVraiFaux;
    var etatVf = J.etatVf;
    var texteSerieDefi = J.texteSerieDefi;
    var texteProgresDefi = J.texteProgresDefi;
    var totalPointsDefi = J.totalPointsDefi;
    var defiDuJour = J.defiDuJour;
    var lireEtatDefi = J.lireEtatDefi;
    var peindreDefi = J.peindreDefi;
    var peindreCoop = J.peindreCoop;
    var peindreChrono = J.peindreChrono;
    var arreterChrono = J.arreterChrono;
    var poidsNom = J.poidsNom;
    var optionsCoop = J.optionsCoop;

    return { index: J.sonsIndex(), Sons: window.Sons, Noms: window.Noms, Voix: window.Voix };
  }

  function etatVf() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var debug = J.debug;
    var saveGame = J.saveGame;
    var renderScores = J.renderScores;
    var magasin = J.magasin;
    var scoringPlayer = J.scoringPlayer;
    var chronoActif = J.chronoActif;
    var defiActif = J.defiActif;
    var soloActif = J.soloActif;
    var eliminationActif = J.eliminationActif;
    var coopActif = J.coopActif;
    var equipesActif = J.equipesActif;
    var vraiFauxActif = J.vraiFauxActif;
    var joueurClaudia = J.joueurClaudia;
    var partieSoloFinie = J.partieSoloFinie;
    var soloCategorieActif = J.soloCategorieActif;
    var listeVraiFaux = J.listeVraiFaux;
    var optionsVraiFaux = J.optionsVraiFaux;
    var etatVf = J.etatVf;
    var texteSerieDefi = J.texteSerieDefi;
    var texteProgresDefi = J.texteProgresDefi;
    var totalPointsDefi = J.totalPointsDefi;
    var defiDuJour = J.defiDuJour;
    var lireEtatDefi = J.lireEtatDefi;
    var peindreDefi = J.peindreDefi;
    var peindreCoop = J.peindreCoop;
    var peindreChrono = J.peindreChrono;
    var arreterChrono = J.arreterChrono;
    var poidsNom = J.poidsNom;
    var optionsCoop = J.optionsCoop;

    if (!game.vf) game.vf = window.VraiFaux ? window.VraiFaux.etatVide() : { question: null, phase: "question", toursFaits: 0, revelation: "" };
    return game.vf;
  }

  function preparerQuestionVf() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var debug = J.debug;
    var saveGame = J.saveGame;
    var renderScores = J.renderScores;
    var magasin = J.magasin;
    var scoringPlayer = J.scoringPlayer;
    var chronoActif = J.chronoActif;
    var defiActif = J.defiActif;
    var soloActif = J.soloActif;
    var eliminationActif = J.eliminationActif;
    var coopActif = J.coopActif;
    var equipesActif = J.equipesActif;
    var vraiFauxActif = J.vraiFauxActif;
    var joueurClaudia = J.joueurClaudia;
    var partieSoloFinie = J.partieSoloFinie;
    var soloCategorieActif = J.soloCategorieActif;
    var listeVraiFaux = J.listeVraiFaux;
    var optionsVraiFaux = J.optionsVraiFaux;
    var etatVf = J.etatVf;
    var texteSerieDefi = J.texteSerieDefi;
    var texteProgresDefi = J.texteProgresDefi;
    var totalPointsDefi = J.totalPointsDefi;
    var defiDuJour = J.defiDuJour;
    var lireEtatDefi = J.lireEtatDefi;
    var peindreDefi = J.peindreDefi;
    var peindreCoop = J.peindreCoop;
    var peindreChrono = J.peindreChrono;
    var arreterChrono = J.arreterChrono;
    var poidsNom = J.poidsNom;
    var optionsCoop = J.optionsCoop;

    var vf = etatVf();
    if (!window.VraiFaux) return;
    if (vf.question && vf.phase === "question") return;
    vf.question = window.VraiFaux.tirerQuestion(listeVraiFaux(), optionsVraiFaux());
    vf.phase = "question";
    vf.revelation = "";
    vf.saisiePiege = false;
  }

  function peindreVraiFaux() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var langUi = J.langUi;
    var debug = J.debug;
    var saveGame = J.saveGame;
    var renderScores = J.renderScores;
    var magasin = J.magasin;
    var scoringPlayer = J.scoringPlayer;
    var chronoActif = J.chronoActif;
    var defiActif = J.defiActif;
    var soloActif = J.soloActif;
    var eliminationActif = J.eliminationActif;
    var coopActif = J.coopActif;
    var equipesActif = J.equipesActif;
    var vraiFauxActif = J.vraiFauxActif;
    var joueurClaudia = J.joueurClaudia;
    var partieSoloFinie = J.partieSoloFinie;
    var soloCategorieActif = J.soloCategorieActif;
    var listeVraiFaux = J.listeVraiFaux;
    var optionsVraiFaux = J.optionsVraiFaux;
    var etatVf = J.etatVf;
    var texteSerieDefi = J.texteSerieDefi;
    var texteProgresDefi = J.texteProgresDefi;
    var totalPointsDefi = J.totalPointsDefi;
    var defiDuJour = J.defiDuJour;
    var lireEtatDefi = J.lireEtatDefi;
    var peindreDefi = J.peindreDefi;
    var peindreCoop = J.peindreCoop;
    var peindreChrono = J.peindreChrono;
    var arreterChrono = J.arreterChrono;
    var poidsNom = J.poidsNom;
    var optionsCoop = J.optionsCoop;

    var box = $("vf-box");
    var montrer = !!(vraiFauxActif() && game.started);
    var vf = etatVf();
    var q = vf.question;
    var lang = langUi();
    var n = game.players.length || 1;
    var total = window.VraiFaux ? window.VraiFaux.TOURS_CHACUN * n : 3;
    if (!box) return;
    box.hidden = !montrer;
    if (!montrer) return;
    if ($("vf-caption")) $("vf-caption").textContent = lang === "en" ? "True or false name" : "Vrai ou faux nom";
    if ($("vf-progres")) $("vf-progres").textContent = (vf.toursFaits || 0) + " / " + total;
    if ($("vf-nom")) $("vf-nom").textContent = q && q.nom ? q.nom : "—";
    if ($("vf-revelation")) {
      $("vf-revelation").hidden = vf.phase !== "revele";
      $("vf-revelation").textContent = vf.revelation || "";
    }
    if ($("vf-actions")) $("vf-actions").hidden = vf.phase !== "question";
    if ($("btn-vf-vrai")) {
      $("btn-vf-vrai").textContent = lang === "en" ? "True" : "Vrai";
      $("btn-vf-vrai").setAttribute("aria-label", lang === "en" ? "True, this name is known" : "Vrai, ce nom est connu");
    }
    if ($("btn-vf-faux")) {
      $("btn-vf-faux").textContent = lang === "en" ? "False" : "Faux";
      $("btn-vf-faux").setAttribute("aria-label", lang === "en" ? "False, this name is invented" : "Faux, ce nom est inventé");
    }
    if ($("btn-vf-piege")) {
      $("btn-vf-piege").hidden = vf.phase !== "question" || game.players.length < 2;
      $("btn-vf-piege").textContent = lang === "en" ? "Trap the others" : "Piéger les autres";
    }
    if ($("vf-piege-saisie")) $("vf-piege-saisie").hidden = !vf.saisiePiege || vf.phase !== "question";
    if ($("vf-piege-label")) $("vf-piege-label").textContent = lang === "en" ? "Type a name to trap" : "Tape un nom pour piéger";
    if ($("btn-vf-piege-ok")) $("btn-vf-piege-ok").textContent = lang === "en" ? "Offer this name" : "Proposer ce nom";
    if ($("btn-vf-suite")) {
      $("btn-vf-suite").hidden = vf.phase !== "revele";
      $("btn-vf-suite").textContent = lang === "en" ? "Continue" : "Continuer";
    }
  }

  Kekun.modes.vraiFaux = {
    listeVraiFaux: listeVraiFaux,
    optionsVraiFaux: optionsVraiFaux,
    etatVf: etatVf,
    preparerQuestionVf: preparerQuestionVf,
    peindreVraiFaux: peindreVraiFaux
  };
})(typeof window !== "undefined" ? window : this);

/* Contre-la-montre et chrono d'élimination. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};

  function arreterChrono() {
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

    if (J.chronoTimer()) {
      clearInterval(J.chronoTimer());
      J.setChronoTimer(0);
    }
  }

  function peindreChrono() {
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

    var box = $("chrono-box");
    var reste = $("chrono-reste");
    var caption = $("chrono-caption");
    var boutons, i, btn, vue;
    if (!box) return;
    if (!chronoActif()) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (caption) caption.textContent = window.Phrases ? window.Phrases.t("chronoLabel") : "Temps";
    vue = window.Chrono.affichage(J.chronoEtat() || window.Chrono.creer({ duree: game.chronoSec, actif: true }), Date.now());
    if (reste) reste.textContent = String(vue.secondes);
    box.classList.toggle("is-urgent", !!vue.urgent);
    if ($("chrono-durees")) $("chrono-durees").hidden = !!eliminationActif();
    boutons = $("chrono-durees") ? $("chrono-durees").querySelectorAll("[data-duree]") : [];
    for (i = 0; i < boutons.length; i++) {
      btn = boutons[i];
      btn.classList.toggle("is-on", Number(btn.getAttribute("data-duree")) === window.Chrono.dureeValide(game.chronoSec));
    }
  }

  function noterTourFait() {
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

    if (!chronoActif() && !(window.Chrono && window.Chrono.actif(game.typeId)) && !eliminationActif()) return false;
    game.toursFaits = (game.toursFaits || 0) + 1;
    return window.Chrono.partieFinie(game.typeId, game.toursFaits, game.players.length, window.Chrono.TOURS_CHACUN);
  }

  function demarrerChronoTour() {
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

    if (!chronoActif()) {
      arreterChrono();
      J.setChronoEtat(window.Chrono ? window.Chrono.creer({ actif: false }) : null);
      J.setChronoGeleMs(null);
      peindreChrono();
      return;
    }
    J.setChronoGeleMs(null);
    J.setChronoEtat(window.Chrono.demarrer(window.Chrono.creer({ duree: game.chronoSec, actif: true }), Date.now()));
    arreterChrono();
    J.setChronoTimer(setInterval(J.ticChrono, 200));
    peindreChrono();
  }

  function gelerChronoParole() {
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

    if (!chronoActif() || !J.chronoEtat()) return;
    J.setChronoEtat(window.Chrono.geler(J.chronoEtat(), Date.now()));
    J.setChronoGeleMs(window.Chrono.ecouleMs(J.chronoEtat()));
    arreterChrono();
    peindreChrono();
  }

  function pauseChrono() {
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

    if (!chronoActif() || !J.chronoEtat()) return;
    J.setChronoEtat(window.Chrono.pause(J.chronoEtat(), Date.now()));
    peindreChrono();
  }

  function reglerDureeChrono(sec) {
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

    if (!window.Chrono || !window.Chrono.actif(game.typeId)) return;
    game.chronoSec = window.Chrono.dureeValide(sec);
    if (J.chronoEtat()) J.setChronoEtat(window.Chrono.reglerDuree(J.chronoEtat(), game.chronoSec));
    saveGame();
    peindreChrono();
  }

  Kekun.modes.chrono = {
    arreterChrono: arreterChrono,
    peindreChrono: peindreChrono,
    noterTourFait: noterTourFait,
    demarrerChronoTour: demarrerChronoTour,
    gelerChronoParole: gelerChronoParole,
    pauseChrono: pauseChrono,
    reglerDureeChrono: reglerDureeChrono
  };
})(typeof window !== "undefined" ? window : this);

/* Tours, scores de mode et prédicats partagés. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};

  function avancerTour(motif) {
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

    J.setTourJeton(J.tourJeton() + 1);
    J.setTourMotif(motif || "tour");
  }

  function chronoActif() {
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

    if (!game.started) return false;
    if (window.Chrono && window.Chrono.actif(game.typeId)) return true;
    return eliminationActif();
  }

  function defiActif() {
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

    return !!(window.Defi && window.Defi.actif(game.typeId));
  }

  function categorieActif() {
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

    return !!(window.Categorie && window.Categorie.actif(game.typeId) && game.categorieId);
  }

  function soloActif() {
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

    return !!(window.Solo && window.Solo.actif(game.typeId));
  }

  function eliminationActif() {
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

    return !!(window.Elimination && window.Elimination.actif(game.typeId));
  }

  function coopActif() {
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

    return !!(window.Coop && window.Coop.actif(game.typeId));
  }

  function equipesActif() {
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

    return !!(window.Equipes && window.Equipes.actif(game.typeId));
  }

  function vraiFauxActif() {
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

    return !!(window.VraiFaux && window.VraiFaux.actif(game.typeId));
  }

  function joueurEnJeu(player) {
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

    if (!eliminationActif()) return !!player;
    return !!(window.Elimination && window.Elimination.encoreEnJeu(player));
  }

  function prochainTourIndex(depuis) {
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

    if (!game.players.length) return 0;
    if (equipesActif() && window.Equipes) {
      return window.Equipes.prochainIndex(game.players, depuis, game.sens === -1 ? -1 : 1, game.derniersEquipe);
    }
    if (window.Coop && window.Coop.prochainIndex) {
      return window.Coop.prochainIndex(game.players, depuis, game.sens === -1 ? -1 : 1, eliminationActif());
    }
    if (eliminationActif() && window.Elimination) {
      return window.Elimination.prochainIndex(game.players, depuis);
    }
    var step = game.sens === -1 ? -1 : 1;
    var n = game.players.length;
    var idx = (depuis + step) % n;
    if (idx < 0) idx += n;
    return idx;
  }

  function noterTourEquipe() {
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

    if (!equipesActif() || !window.Equipes) return;
    game.derniersEquipe = window.Equipes.noterDernier(game.derniersEquipe, game.players[game.turn]);
  }

  function passerAuSuivant() {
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

    noterTourEquipe();
    game.turn = prochainTourIndex(game.turn);
  }

  function suivantEnJeu() {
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

    if (!game.players.length) return null;
    return game.players[prochainTourIndex(game.turn)] || null;
  }

  function joueurClaudia(player) {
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

    return !!(player && (player.cpu === true || (window.Solo && player.name === window.Solo.NOM_CLAUDIA)));
  }

  function tourDeClaudia() {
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

    return soloActif() && game.started && joueurClaudia(game.players[game.turn]);
  }

  function joueurHumainSolo() {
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

    var i;
    for (i = 0; i < game.players.length; i++) {
      if (!joueurClaudia(game.players[i])) return game.players[i];
    }
    return game.players[0] || null;
  }

  function libelleMode(party) {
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

    if (window.Noms && window.Noms.typeLabel && party) return window.Noms.typeLabel(party);
    return party && party.label ? party.label : "";
  }

  Kekun.modes.commun = {
    avancerTour: avancerTour,
    chronoActif: chronoActif,
    defiActif: defiActif,
    categorieActif: categorieActif,
    soloActif: soloActif,
    eliminationActif: eliminationActif,
    coopActif: coopActif,
    equipesActif: equipesActif,
    vraiFauxActif: vraiFauxActif,
    joueurEnJeu: joueurEnJeu,
    prochainTourIndex: prochainTourIndex,
    noterTourEquipe: noterTourEquipe,
    passerAuSuivant: passerAuSuivant,
    suivantEnJeu: suivantEnJeu,
    joueurClaudia: joueurClaudia,
    tourDeClaudia: tourDeClaudia,
    joueurHumainSolo: joueurHumainSolo,
    libelleMode: libelleMode
  };
})(typeof window !== "undefined" ? window : this);

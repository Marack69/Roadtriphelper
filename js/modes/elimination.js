/* Élimination : erreurs et sortie. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};

  function noterErreurElimination() {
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

    if (!eliminationActif() || !game.started || !window.Elimination) return false;
    var player = game.players[game.turn];
    if (!player || player.elimine) return false;
    var note = window.Elimination.noterErreur(player.erreursSuite);
    player.erreursSuite = note.erreursSuite;
    if (note.eliminer) {
      game.elimDoitSortir = true;
      return true;
    }
    return false;
  }

  Kekun.modes.elimination = {
    noterErreurElimination: noterErreurElimination
  };
})(typeof window !== "undefined" ? window : this);

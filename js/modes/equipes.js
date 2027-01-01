/* Équipes : affichage du tour. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.modes = Kekun.modes || {};

  function peindreEquipes() {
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

    var box = $("equipes-box");
    var caption = $("equipes-caption");
    var tour = $("equipes-tour");
    var montrer = !!(equipesActif() && game.started);
    var player, eq, nom;
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    player = game.players[game.turn];
    eq = player && player.equipe === 1 ? 1 : 0;
    nom = (game.nomsEquipes && game.nomsEquipes[eq]) || (window.Equipes ? window.Equipes.nomsDefaut(langUi())[eq] : "");
    if (caption) caption.textContent = langUi() === "en" ? "Teams" : "Équipes";
    if (tour) tour.textContent = nom + (player ? " · " + player.name : "");
  }

  Kekun.modes.equipes = {
    peindreEquipes: peindreEquipes
  };
})(typeof window !== "undefined" ? window : this);

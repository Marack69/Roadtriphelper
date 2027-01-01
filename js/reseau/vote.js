/* Vote des passagers. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.reseau = Kekun.reseau || {};

  function votePassagersOn() {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;

    var box = $("vote-passagers-opt");
    if (box) return !!box.checked;
    return Stockage.souvenirVote(window.Vote);
  }

  function voteOuvert() {
    var J = Kekun.jeu;
    var game = J.game;

    return !!(window.Vote && game.vote && game.vote.ouvert && game.finished && !game.started);
  }

  function langVote() {
    var J = Kekun.jeu;

    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function renderVote() {
    var J = Kekun.jeu;
    var $ = J.$;
    var addText = J.addText;
    var clearNode = J.clearNode;
    var game = J.game;

    var box = $("vote-passagers");
    var liste = $("vote-liste");
    var titre = $("vote-titre");
    var kicker = $("vote-kicker");
    var consigne = $("vote-consigne");
    var compte = $("vote-compte");
    var resultat = $("vote-resultat");
    var attente = $("vote-attente");
    var clore = $("btn-vote-clore");
    var i;
    var guest = J.roomRole() === "guest" || J.voteApercu() === "telephone";
    if (!box || !liste) return;
    if (!voteOuvert() || !window.Vote) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (kicker) kicker.textContent = window.Phrases ? window.Phrases.t("voteKicker") : "Vote des passagers";
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("voteTitle") : "Meilleur nom de la partie";
    if (consigne) {
      consigne.textContent = guest
        ? (window.Phrases ? window.Phrases.t("voteHintGuest") : "Touche le nom que tu préfères.")
        : (window.Phrases ? window.Phrases.t("voteHintHost") : "Les cellulaires votent. La majorité tranche.");
    }
    clearNode(liste);
    var bulletin = window.Vote.bulletin(game.vote, game.players);
    var totaux = bulletin.totaux || {};
    for (i = 0; i < bulletin.candidats.length; i++) {
      var nom = bulletin.candidats[i];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn secondary vote-choix" + (guest && J.guestVote() === nom ? " vote-mien" : "");
      btn.setAttribute("data-nom", nom);
      if (!guest) btn.disabled = true;
      addText(btn, "span", "vote-nom", nom);
      if (!guest) addText(btn, "span", "vote-n", String(totaux[nom] || 0));
      liste.appendChild(btn);
    }
    if (compte) compte.textContent = window.Vote.texteCompte(bulletin.recus, bulletin.attendus, langVote());
    if (resultat) {
      resultat.hidden = true;
      resultat.textContent = "";
    }
    if (attente) {
      attente.hidden = !(guest && J.guestVote());
      attente.textContent = window.Phrases ? window.Phrases.t("voteSent") : "Vote envoyé. En attente des autres.";
    }
    if (clore) {
      clore.hidden = guest;
      clore.textContent = window.Phrases ? window.Phrases.t("voteClose") : "Clore le vote";
    }
  }

  function ouvrirVoteFin() {
    var J = Kekun.jeu;
    var game = J.game;

    if (!window.Vote) return;
    game.vote = window.Vote.etatVide();
    J.setGuestVote("");
    if (!window.Vote.doitOuvrir(votePassagersOn(), game.players, game.history, true)) return;
    if (J.roomRole() !== "host" && J.voteApercu() !== "voiture") return;
    game.vote = window.Vote.ouvrir(game.history);
  }

  function cloreVote() {
    var J = Kekun.jeu;
    var claudiaOn = J.claudiaOn;
    var game = J.game;
    var publishRoom = J.publishRoom;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var speak = J.speak;

    if (!window.Vote || !voteOuvert()) return;
    if (J.roomRole() === "guest" || J.voteApercu() === "telephone") return;
    game.vote = window.Vote.clore(game.vote);
    saveGame();
    renderGame();
    publishRoom();
    var dit = window.Vote.texteResultat(game.vote, langVote());
    if (dit) {
      setBubble(dit);
      if (claudiaOn()) speak(dit, function () {}, "vote");
    }
  }

  function recevoirVote(message) {
    var J = Kekun.jeu;
    var game = J.game;
    var publishRoom = J.publishRoom;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;

    if (J.roomRole() !== "host" || !window.Vote) return;
    if (!window.Vote.accepterMessage(game, message, game.vote)) return;
    game.vote = window.Vote.enregistrer(game.vote, message.from, message.nom, game.players);
    if (window.Vote.tousOntVote(game.vote, game.players)) {
      game.vote = window.Vote.clore(game.vote);
    }
    saveGame();
    renderGame();
    publishRoom();
  }

  function envoyerVote(nom) {
    var J = Kekun.jeu;
    var renderGame = J.renderGame;

    if (!voteOuvert() || !window.Vote) return;
    var choisi = nom;
    J.setGuestVote(choisi);
    if (J.voteApercu() === "telephone") {
      renderGame();
      return;
    }
    if (J.roomRole() !== "guest" || !J.roomLink() || !J.guestId()) return;
    J.roomLink().publish(window.Vote.messageVote(J.guestId(), choisi, J.roomCode()));
    renderGame();
  }

  Kekun.reseau.vote = {
    votePassagersOn: votePassagersOn,
    voteOuvert: voteOuvert,
    langVote: langVote,
    renderVote: renderVote,
    ouvrirVoteFin: ouvrirVoteFin,
    cloreVote: cloreVote,
    recevoirVote: recevoirVote,
    envoyerVote: envoyerVote
  };
})(typeof window !== "undefined" ? window : this);

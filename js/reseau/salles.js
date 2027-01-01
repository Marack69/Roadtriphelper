/* Salles d'amis : hôte, invité, présence, (parti). */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.reseau = Kekun.reseau || {};

  function siegeDistant(player) {
    var J = Kekun.jeu;

    return !!(player && (player.seat === "phone" || player.seat === "ami"));
  }

  function inviteAmiPossedeTour() {
    var J = Kekun.jeu;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var current = game.players[game.turn];
    if (J.amisRole() !== "invite" || !current || !etat) return false;
    return current.connected !== false && (current.profilId === etat.id || current.clientId === etat.id);
  }

  function etatPartiePourSalle() {
    var J = Kekun.jeu;
    var game = J.game;

    var people = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      people.push({
        id: game.players[i].id,
        name: game.players[i].name,
        seat: game.players[i].seat || "car",
        clientId: game.players[i].clientId || "",
        profilId: game.players[i].profilId || "",
        connected: game.players[i].connected !== false,
        score: game.scores[game.players[i].id] || 0,
        elimine: !!game.players[i].elimine,
        equipe: game.players[i].equipe === 1 ? 1 : 0
      });
    }
    return {
      players: people,
      scores: game.scores,
      turn: game.turn,
      required: game.required,
      history: (game.history || []).slice(-12),
      counts: game.counts,
      started: !!game.started,
      finished: !!game.finished,
      typeId: game.typeId || "",
      mode: game.mode || "strict"
    };
  }

  function publierSalleAmis() {
    var J = Kekun.jeu;
    var magasinAmisLocal = J.magasinAmisLocal;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (J.amisRole() !== "hote" || !J.salleAmisId() || !window.Amis || !etat) return;
    window.Amis.publierEtatSalle({ etat: etat, salle: J.salleAmisId(), etatJeu: etatPartiePourSalle() }).catch(function () {});
    peindreBarreAmis();
  }

  function appliquerSalleAmis(snap) {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var listenTurn = J.listenTurn;
    var passTurn = J.passTurn;
    var renderGame = J.renderGame;
    var sanitizeHistory = J.sanitizeHistory;
    var selectTab = J.selectTab;
    var speak = J.speak;

    var etatJeu, i, people, scores;
    if (!snap) return;
    if (typeof snap.seq === "number") J.setAmisSeq(snap.seq);
    J.setAmisProposition(snap.proposition || null);
    if (J.amisRole() === "hote") {
      var avantHote = game.players.length;
      if (snap.joueurs) fusionnerJoueursSalle(snap.joueurs);
      if (J.amisProposition() && J.amisProposition().nom) peindreArbitrageAmis();
      else if ($("amis-arbitrage")) $("amis-arbitrage").hidden = true;
      if (snap.joueurs) {
        for (i = 0; i < game.players.length; i++) {
          if (game.players[i].seat === "ami" && game.players[i].connected === false && game.started && game.turn === i) {
            passTurn();
            break;
          }
        }
      }
      peindreBarreAmis();
      if (snap.joueurs && game.players.length !== avantHote) publierSalleAmis();
      return;
    }
    if (J.amisRole() !== "invite") return;
    etatJeu = snap.etat;
    if (etatJeu) {
      people = [];
      scores = etatJeu.scores || {};
      for (i = 0; i < (etatJeu.players || []).length; i++) {
        people.push(etatJeu.players[i]);
        if (etatJeu.players[i] && etatJeu.players[i].id != null && scores[etatJeu.players[i].id] == null) {
          scores[etatJeu.players[i].id] = etatJeu.players[i].score || 0;
        }
      }
      game.players = people;
      game.scores = scores;
      game.turn = etatJeu.turn || 0;
      game.required = etatJeu.required || null;
      game.history = sanitizeHistory(etatJeu.history || []);
      game.counts = etatJeu.counts || {};
      game.started = !!etatJeu.started;
      game.finished = !!etatJeu.finished;
      if (etatJeu.typeId) game.typeId = etatJeu.typeId;
    }
    if (snap.joueurs && window.Amis && window.Amis.fusionnerJoueursPartie) {
      var fusionInvite = window.Amis.fusionnerJoueursPartie(game.players, snap.joueurs, {
        scores: game.scores,
        nextId: game.nextId,
        inclureHote: true
      });
      game.players = fusionInvite.players;
      game.scores = fusionInvite.scores;
      game.nextId = fusionInvite.nextId;
    }
    if (!etatJeu && !(snap.joueurs && snap.joueurs.length)) {
      peindreBarreAmis();
      return;
    }
    if (game.started || game.finished) {
      $("play").hidden = false;
      if ($("setup")) $("setup").hidden = true;
      selectTab("jeu");
    }
    renderGame();
    peindreBarreAmis();
    if (inviteAmiPossedeTour() && game.started && !game.finished) {
      speak(window.Noms.turnCue(game.players[game.turn].name, game.required) || "À toi.", function () {
        if (inviteAmiPossedeTour()) listenTurn();
      }, "ami-tour");
    }
  }

  function fusionnerJoueursSalle(joueurs) {
    var J = Kekun.jeu;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;

    var fusion, moi, j;
    var store = magasinAmisLocal();
    moi = store ? store.lire() : null;
    joueurs = joueurs || [];
    if (window.Amis && window.Amis.fusionnerJoueursPartie) {
      fusion = window.Amis.fusionnerJoueursPartie(game.players, joueurs, {
        scores: game.scores,
        nextId: game.nextId,
        inclureHote: true
      });
      game.players = fusion.players;
      game.scores = fusion.scores;
      game.nextId = fusion.nextId;
    }
    if (moi) {
      for (j = 0; j < game.players.length; j++) {
        if (!game.players[j].profilId && j === 0) game.players[j].profilId = moi.id;
      }
      if (game.players[0] && moi.surnom && game.players[0].profilId === moi.id) {
        game.players[0].name = moi.surnom;
      }
    }
    saveGame();
    renderGame();
  }

  function peindreBarreAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var clearNode = J.clearNode;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;
    var texteAmis = J.texteAmis;

    var barre = $("amis-partie-barre");
    var noms = [];
    var i, player, btn, store, etat, compatible;
    store = magasinAmisLocal();
    etat = store ? store.lire() : null;
    compatible = !!(window.Amis && window.Amis.modeCompatible && window.Amis.modeCompatible(game.typeId || "chaine"));
    if (!barre) return;
    if (J.presenceApercu() === "partie") {
      barre.hidden = false;
    } else {
      barre.hidden = !(game.started && compatible && J.serveurAmisOk() && etat && window.Amis && window.Amis.fonctionsAutorisees(etat));
      if (J.salleAmisId() && J.amisRole()) barre.hidden = false;
      else if (J.amisRole() === "invite") barre.hidden = !game.started;
    }
    document.body.classList.toggle("partie-amis", !barre.hidden);
    if ($("amis-ouvrir-partie")) {
      var labelOuvrir = $("amis-ouvrir-partie").closest ? $("amis-ouvrir-partie").closest("label") : $("amis-ouvrir-partie").parentNode;
      if (labelOuvrir) labelOuvrir.hidden = J.amisRole() === "invite";
      $("amis-ouvrir-partie").disabled = J.amisRole() === "invite" || !compatible;
      $("amis-ouvrir-partie").checked = !!J.salleAmisId() && J.amisRole() === "hote";
    }
    if ($("amis-ouvrir-label")) $("amis-ouvrir-label").textContent = texteAmis("friendsOpenGame", "Ouverte aux amis");
    for (i = 0; i < game.players.length; i++) {
      player = game.players[i];
      if (player.seat === "ami" || (J.amisRole() && (i === 0 || player.profilId || player.clientId))) {
        noms.push((player.name || "") + (player.connected === false ? " (parti)" : ""));
      }
    }
    if ($("amis-connectes")) {
      $("amis-connectes").textContent = noms.length
        ? (texteAmis("friendsConnected", "Connectés") + " : " + noms.join(", "))
        : "";
    }
    if ($("amis-retirer-liste")) {
      clearNode($("amis-retirer-liste"));
      if (J.amisRole() === "hote") {
        for (i = 0; i < game.players.length; i++) {
          player = game.players[i];
          if (player.seat !== "ami") continue;
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn secondary";
          btn.textContent = texteAmis("friendsKick", "Retirer") + " " + player.name;
          btn.setAttribute("data-id", player.profilId || player.clientId || "");
          btn.addEventListener("click", function (event) {
            retirerJoueurDistant(event.currentTarget.getAttribute("data-id"));
          });
          $("amis-retirer-liste").appendChild(btn);
        }
      }
    }
    peindreArbitrageAmis();
  }

  function peindreArbitrageAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var texteAmis = J.texteAmis;

    var box = $("amis-arbitrage");
    if (!box) return;
    if (J.amisRole() !== "hote" || !J.amisProposition() || !J.amisProposition().nom) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if ($("amis-arbitrage-texte")) {
      $("amis-arbitrage-texte").textContent = texteAmis("friendsProposed", "Nom proposé") + " : " + J.amisProposition().nom;
    }
    if ($("btn-amis-nom-ok")) $("btn-amis-nom-ok").textContent = texteAmis("friendsAcceptName", "Accepter");
    if ($("btn-amis-nom-non")) $("btn-amis-nom-non").textContent = texteAmis("friendsRefuseName", "Refuser");
  }

  function brancherSalleAmis(salle, role) {
    var J = Kekun.jeu;
    var magasinAmisLocal = J.magasinAmisLocal;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    J.setSalleAmisId(salle);
    J.setAmisRole(role);
    if (J.salleAmisLien()) {
      try { J.salleAmisLien().fermer(); } catch (error) { /* ignore */ }
    }
    if (!window.Amis || !etat) return;
    J.setSalleAmisLien(window.Amis.ouvrirLienSalle({
      etat: etat,
      salle: salle,
      onEtat: appliquerSalleAmis
    }));
  }

  function battrePresenceMaintenant() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;
    var peindreListeAmis = J.peindreListeAmis;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!window.Amis || !etat || !window.Amis.fonctionsAutorisees(etat) || !etat.id) return;
    window.Amis.battrePresence({
      etat: etat,
      visible: etat.montrerEnLigne === true,
      salle: J.salleAmisId(),
      ouverte: !!(J.salleAmisId() && J.amisRole() === "hote"),
      mode: game.typeId || ""
    }).then(function (reponse) {
      J.setServeurAmisOk(true);
      if (J.amisOuverts() && reponse && Array.isArray(reponse.demandes)) {
        peindreListeAmis($("amis-demandes"), reponse.demandes, "demandes");
        if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = !reponse.demandes.length;
      }
      if (J.amisOuverts() && reponse && Array.isArray(reponse.amis)) {
        peindreListeAmis($("amis-liste"), reponse.amis, "amis");
      }
    }, function () {
      J.setServeurAmisOk(false);
    });
  }

  function demarrerPresence() {
    var J = Kekun.jeu;

    if (J.presenceTimer()) return;
    battrePresenceMaintenant();
    J.setPresenceTimer(setInterval(battrePresenceMaintenant, window.Amis && window.Amis.BATTEMENT_MS ? window.Amis.BATTEMENT_MS : 45000));
  }

  function ouvrirPartieAuxAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var assurerProfilAmis = J.assurerProfilAmis;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;
    var montrerMsgAmis = J.montrerMsgAmis;
    var setGameMsg = J.setGameMsg;
    var texteAmis = J.texteAmis;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!window.Amis || !etat || !window.Amis.fonctionsAutorisees(etat)) {
      montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
      return;
    }
    if (!window.Amis.modeCompatible(game.typeId || "chaine")) return;
    var profilSalle = null;
    assurerProfilAmis().then(function (profil) {
      profilSalle = profil;
      return window.Amis.creerSalle({ etat: profil, mode: game.typeId || "chaine", ouverte: true });
    }).then(function (snap) {
      J.setServeurAmisOk(true);
      J.setAmisRole("hote");
      J.setSalleAmisId(snap.salle);
      if (game.players[0]) {
        game.players[0].profilId = (profilSalle && profilSalle.id) || etat.id;
        game.players[0].seat = game.players[0].seat || "car";
        if ((profilSalle && profilSalle.surnom) || etat.surnom) {
          game.players[0].name = (profilSalle && profilSalle.surnom) || etat.surnom;
        }
      }
      if (snap.joueurs) fusionnerJoueursSalle(snap.joueurs);
      brancherSalleAmis(snap.salle, "hote");
      publierSalleAmis();
      battrePresenceMaintenant();
      peindreBarreAmis();
    }).catch(function () {
      J.setServeurAmisOk(false);
      if ($("amis-ouvrir-partie")) $("amis-ouvrir-partie").checked = false;
      setGameMsg(texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"), "bad");
      peindreBarreAmis();
    });
  }

  function rejoindrePartieAmi(salle) {
    var J = Kekun.jeu;
    var assurerProfilAmis = J.assurerProfilAmis;
    var fermerAmis = J.fermerAmis;
    var langUi = J.langUi;
    var magasinAmisLocal = J.magasinAmisLocal;
    var montrerMsgAmis = J.montrerMsgAmis;
    var texteAmis = J.texteAmis;

    var store = magasinAmisLocal();
    if (!salle) return;
    if (!J.serveurAmisOk() && !J.presenceApercu()) {
      montrerMsgAmis(texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.rejoindreSalle({ etat: profil, salle: salle });
    }).then(function (snap) {
      fermerAmis();
      J.setAmisRole("invite");
      J.setSalleAmisId(salle);
      brancherSalleAmis(salle, "invite");
      appliquerSalleAmis(snap);
    }).catch(function (error) {
      montrerMsgAmis(error && error.status === 403
        ? (langUi() === "en" ? "You cannot join this game." : "Tu ne peux pas rejoindre cette partie.")
        : texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
    });
  }

  function retirerJoueurDistant(id) {
    var J = Kekun.jeu;
    var game = J.game;
    var magasinAmisLocal = J.magasinAmisLocal;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var i;
    if (!id || !J.salleAmisId() || !window.Amis) return;
    window.Amis.retirerJoueurSalle({ etat: etat, salle: J.salleAmisId(), id: id }).then(function (snap) {
      game.players = game.players.filter(function (p) { return p.profilId !== id && p.clientId !== id; });
      if (game.turn >= game.players.length) game.turn = 0;
      saveGame();
      renderGame();
      appliquerSalleAmis(snap);
      publierSalleAmis();
    }).catch(function () {});
  }

  function arbitrerNomAmi(accepte) {
    var J = Kekun.jeu;
    var langUi = J.langUi;
    var magasinAmisLocal = J.magasinAmisLocal;
    var retryTurn = J.retryTurn;
    var takeTurnUtterance = J.takeTurnUtterance;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var nom = J.amisProposition() && J.amisProposition().nom;
    if (!nom) return;
    if (accepte) takeTurnUtterance(nom);
    else retryTurn(langUi() === "en" ? "The host refused that name." : "L'hôte a refusé ce nom.");
    window.Amis.arbitrerSalle({
      etat: etat,
      salle: J.salleAmisId(),
      accepte: !!accepte,
      nom: nom,
      etatJeu: etatPartiePourSalle()
    }).catch(function () {});
    J.setAmisProposition(null);
    peindreArbitrageAmis();
    publierSalleAmis();
  }

  function lireApercuPresence() {
    var J = Kekun.jeu;

    var hote = "";
    var mode = "";
    try { hote = String(location.hostname || ""); } catch (error) { hote = ""; }
    if (hote !== "localhost" && hote !== "127.0.0.1") return "";
    try { mode = new URLSearchParams(location.search).get("apercu-presence") || ""; } catch (error) { mode = ""; }
    if (mode === "amis" || mode === "partie") return mode;
    return "";
  }

  function preparerApercuPresence() {
    var J = Kekun.jeu;
    var magasinAmisLocal = J.magasinAmisLocal;

    var store = magasinAmisLocal();
    J.setPresenceApercu(lireApercuPresence());
    if (!J.presenceApercu() || !store) return;
    store.definirAnnee(1990);
    store.accepter(true);
    store.activer();
    store.garderProfil({
      id: "apercu-profil-presence",
      secret: "aaaaaaaaaaaaaaaaaaaaaaaa",
      code: "AB3DEF",
      surnom: "Renard bleu"
    });
    J.setServeurAmisOk(true);
  }

  function peindreApercuPresence() {
    var J = Kekun.jeu;
    var $ = J.$;
    var bornerChampAjoutAmis = J.bornerChampAjoutAmis;
    var dessinerQrAmis = J.dessinerQrAmis;
    var game = J.game;
    var peindreListeAmis = J.peindreListeAmis;
    var renderGame = J.renderGame;

    if (J.presenceApercu() === "amis") {
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = true;
      dessinerQrAmis($("amis-qr"), "AB3DEF");
      peindreListeAmis($("amis-liste"), [
        { id: "a1", surnom: "Loutre verte", code: "CD4EFG", statut: "en-ligne" },
        { id: "a2", surnom: "Hibou doré", code: "HJ5KMN", statut: "en-partie", salle: "salle-apercu-1", ouverte: true, mode: "chaine" },
        { id: "a3", surnom: "Castor gris", code: "PQ6RST", statut: "hors-ligne" }
      ], "amis");
      bornerChampAjoutAmis();
      if ($("amis-code")) $("amis-code").textContent = "AB3DEF";
      if ($("amis-surnom")) $("amis-surnom").textContent = "Renard bleu";
      if ($("amis-presence-note")) $("amis-presence-note").hidden = true;
      return;
    }
    if (J.presenceApercu() === "partie") {
      J.setAmisRole("hote");
      J.setSalleAmisId("salle-apercu-1");
      game.players = [
        { id: 1, name: "Renard bleu", seat: "car", connected: true, profilId: "hote" },
        { id: 2, name: "Hibou doré", seat: "ami", connected: true, profilId: "invite", clientId: "invite" }
      ];
      game.scores = { 1: 12, 2: 8 };
      game.started = true;
      game.finished = false;
      game.turn = 1;
      game.required = "D";
      game.typeId = "chaine";
      J.setSetup(null);
      if ($("setup")) $("setup").hidden = true;
      if ($("play")) $("play").hidden = false;
      renderGame();
      peindreBarreAmis();
    }
  }

  function quitterPartieInvite() {
    var J = Kekun.jeu;
    var magasinAmisLocal = J.magasinAmisLocal;
    var terminerPartie = J.terminerPartie;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var salle = J.salleAmisId();
    if (J.salleAmisLien()) {
      try { J.salleAmisLien().fermer(); } catch (error) { /* ignore */ }
      J.setSalleAmisLien(null);
    }
    if (salle && window.Amis && etat && window.Amis.deconnecterSalle) {
      window.Amis.deconnecterSalle({ etat: etat, salle: salle }).catch(function () {});
    }
    J.setAmisRole("");
    J.setSalleAmisId("");
    J.setAmisSeq(0);
    J.setAmisProposition(null);
    terminerPartie();
  }

  function finirOuQuitter() {
    var J = Kekun.jeu;
    var endGame = J.endGame;
    var game = J.game;
    var terminerPartie = J.terminerPartie;

    if (J.amisRole() === "invite") {
      quitterPartieInvite();
      return;
    }
    if (game.started && game.players && game.players.length) {
      endGame();
      return;
    }
    terminerPartie();
  }

  Kekun.reseau.salles = {
    siegeDistant: siegeDistant,
    inviteAmiPossedeTour: inviteAmiPossedeTour,
    etatPartiePourSalle: etatPartiePourSalle,
    publierSalleAmis: publierSalleAmis,
    appliquerSalleAmis: appliquerSalleAmis,
    fusionnerJoueursSalle: fusionnerJoueursSalle,
    peindreBarreAmis: peindreBarreAmis,
    peindreArbitrageAmis: peindreArbitrageAmis,
    brancherSalleAmis: brancherSalleAmis,
    battrePresenceMaintenant: battrePresenceMaintenant,
    demarrerPresence: demarrerPresence,
    ouvrirPartieAuxAmis: ouvrirPartieAuxAmis,
    rejoindrePartieAmi: rejoindrePartieAmi,
    retirerJoueurDistant: retirerJoueurDistant,
    arbitrerNomAmi: arbitrerNomAmi,
    lireApercuPresence: lireApercuPresence,
    preparerApercuPresence: preparerApercuPresence,
    peindreApercuPresence: peindreApercuPresence,
    quitterPartieInvite: quitterPartieInvite,
    finirOuQuitter: finirOuQuitter
  };
})(typeof window !== "undefined" ? window : this);

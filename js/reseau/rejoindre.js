/* Rejoindre : salle téléphone, hôte et invité. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.reseau = Kekun.reseau || {};

  function quitterSalon() {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var oublierExtraits = J.oublierExtraits;

    oublierExtraits();
    if (J.idleSweep()) {
      clearInterval(J.idleSweep());
      J.setIdleSweep(0);
    }
    if (J.guestPulse()) {
      clearInterval(J.guestPulse());
      J.setGuestPulse(0);
    }
    if (J.roomLink()) {
      try { J.roomLink().publish({ type: "bye", from: J.roomRole() === "guest" ? J.guestId() : "host", code: J.roomCode() }); } catch (error) {}
      try { J.roomLink().close(); } catch (error) {}
      J.setRoomLink(null);
    }
    J.setRoomRole("solo");
    J.setRoomCode("");
    J.setRoomBroker("");
    J.setPendingJoin(false);
    Stockage.oublierSalon();
    if ($("room-card")) $("room-card").hidden = true;
    if ($("guest-join")) $("guest-join").hidden = true;
    if ($("room-status")) $("room-status").hidden = true;
    renderRoom();
  }

  function publishRoom() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;

    if (J.roomRole() !== "host" || !J.roomLink() || !window.Salon) return;
    var people = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      var player = game.players[i];
      people.push({
        id: player.id,
        name: player.name,
        seat: player.seat || "car",
        clientId: player.clientId || "",
        connected: player.connected !== false,
        score: game.scores[player.id] || 0
      });
    }
    var recent = game.history.slice(-12);
    J.roomLink().publish({
      type: "state",
      from: "host",
      code: J.roomCode(),
      players: people,
      turn: game.turn,
      required: game.required,
      scores: game.scores,
      history: recent,
      counts: game.counts,
      started: game.started,
      finished: game.finished,
      ask: J.pendingQui() ? "qui:" + J.pendingQui().spoken : "",
      langue: window.Phrases ? window.Phrases.lang() : "fr",
      courtier: J.roomBroker(),
      notice: $("game-msg") ? $("game-msg").textContent : "",
      vote: window.Vote ? window.Vote.bulletin(game.vote, game.players) : null
    });
    renderRoom();
  }

  function expliquerCode(element) {
    if (!element || !element.parentNode) return;
    var id = element.id + "-explication";
    var note = document.getElementById(id);
    if (!note) {
      note = document.createElement("p");
      note.id = id;
      note.className = "hint";
      element.parentNode.insertBefore(note, element.nextSibling);
    }
    var en = window.Phrases && window.Phrases.lang() === "en";
    var texte = window.Phrases ? window.Phrases.t("roomCodeExplanation") : "";
    note.textContent = texte || (en
      ? "Give this code to your friends so they can join the game."
      : "Donne ce code à tes amis pour qu'ils rejoignent la partie.");
    note.hidden = !element.textContent;
  }

  function renderRoom() {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;

    var code = $("room-code");
    var link = $("room-link");
    var people = $("room-people");
    var status = $("room-status");
    var card = $("room-card");
    if (card) card.hidden = J.roomRole() !== "host" || !J.roomCode();
    if (code && J.roomRole() === "host") {
      code.textContent = J.roomCode();
      if (J.roomCode()) expliquerCode(code);
      var invite = $("invite-code");
      if (invite && invite.textContent) expliquerCode(invite);
    }
    if (link && J.roomRole() === "host") {
      link.textContent = window.Salon.roomUrl(location.href, J.roomCode(), J.roomBroker());
      link.href = link.textContent;
    }
    if (people && J.roomRole() === "host") {
      var names = [];
      var i;
      for (i = 0; i < game.players.length; i++) {
        var player = game.players[i];
        if (player.seat === "phone") {
          names.push(player.name + (player.connected === false ? " (parti)" : ""));
        }
      }
      people.textContent = names.length ? "Cellulaires : " + names.join(", ") : "En attente d'un cellulaire.";
    }
    if (status) {
      status.hidden = J.roomRole() === "solo";
      if (J.roomRole() === "host") status.textContent = "Partie " + J.roomCode() + " · l'écran de l'auto est l'arbitre.";
      if (J.roomRole() === "guest") status.textContent = guestOwnsTurn() ? "À toi." : "Tu suis la partie " + J.roomCode() + ".";
    }
  }

  function hostReceive(message) {
    var J = Kekun.jeu;
    var claudiaOn = J.claudiaOn;
    var clearNudges = J.clearNudges;
    var game = J.game;
    var holdHostMic = J.holdHostMic;
    var listenTurn = J.listenTurn;
    var onQuiHeard = J.onQuiHeard;
    var recevoirVoix = J.recevoirVoix;
    var recevoirVote = J.recevoirVote;
    var remoteTurn = J.remoteTurn;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var speak = J.speak;
    var speakStep = J.speakStep;
    var takeTurnUtterance = J.takeTurnUtterance;

    if (!message || message.from === "host" || J.roomRole() !== "host") return;
    if (message.type === "voix") {
      recevoirVoix(message);
      return;
    }
    if (message.type === "join") {
      var before = game.players.length;
      var added = window.Salon.upsertPhone(game.players, game.nextId, message.from, message.name);
      game.nextId = added.nextId;
      if (added.joined && game.scores) game.scores[game.players[game.players.length - 1].id] = 0;
      if (added.joined) {
        var last = game.players[game.players.length - 1];
        if (last) last.seen = Date.now();
        var line = window.Salon.welcomeLine(message.name);
        if (line) {
          setBubble(line);
          if (claudiaOn()) speak(line, function () {
            if (J.setup()) speakStep("salon");
            else if (game.started) listenTurn();
          }, "salon");
        }
      }
      if (added.joined || game.players.length !== before) {
        saveGame();
        renderGame();
      }
      publishRoom();
      return;
    }
    if (message.type === "hi") {
      var known = false;
      var i;
      for (i = 0; i < game.players.length; i++) {
        if (game.players[i].clientId === message.from && game.players[i].connected) known = true;
      }
      window.Salon.markHi(game.players, message.from, Date.now());
      if (!known) publishRoom();
      renderRoom();
      return;
    }
    if (message.type === "bye") {
      window.Salon.markBye(game.players, message.from, Date.now());
      clearNudges();
      renderGame();
      publishRoom();
      if (remoteTurn()) holdHostMic(game.players[game.turn]);
      return;
    }
    if (message.type === "vote") {
      recevoirVote(message);
      return;
    }
    if (message.type === "play" || message.type === "context") {
      if (!window.Salon.acceptRemotePlay(game, message.from)) return;
      if (J.pendingQui()) {
        onQuiHeard(message.text || "");
        return;
      }
      takeTurnUtterance(message.text || "");
    }
  }

  function invitePhones() {
    var J = Kekun.jeu;
    var $ = J.$;
    var copyText = J.copyText;

    if (J.roomRole() === "guest") return;
    var code = J.roomCode() || window.Salon.makeCode();
    if ($("invite-code")) {
      $("invite-code").textContent = code;
      expliquerCode($("invite-code"));
      if (typeof $("invite-code").scrollIntoView === "function") {
        try { $("invite-code").scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (error) {
          try { $("invite-code").scrollIntoView(false); } catch (e2) {}
        }
      }
    }
    openHost(code).then(function () {
      var url = window.Salon.roomUrl(location.href, code, J.roomBroker());
      if ($("room-link")) {
        $("room-link").textContent = url;
        $("room-link").href = url;
      }
      if (navigator.share) {
        navigator.share({ title: "KeKun", text: "Rejoins la partie " + code, url: url }).then(function () {}, function () {
          copyText(url);
        });
      } else {
        copyText(url);
      }
    });
  }

  function openHost(code) {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var announceTurn = J.announceTurn;
    var game = J.game;
    var journalVoix = J.journalVoix;
    var montrerEchecConnexion = J.montrerEchecConnexion;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var voteOuvert = J.voteOuvert;

    J.setRoomRole("host");
    J.setRoomCode(code);
    Stockage.ecrireHote(code);
    var card = $("room-card");
    if (card) card.hidden = false;
    renderRoom();
    if (J.roomLink()) {
      try { J.roomLink().close(); } catch (error) { /* déjà fermé */ }
      J.setRoomLink(null);
    }
    return window.Transport.chooseBroker(window.Salon.topicFor(code), {
      prefer: Stockage.lireCourtier(),
      timeout: 6000,
      onEvent: function (ev) {
        journalVoix("mqtt", [ev.broker || "", ev.step || "", ev.url || "", ev.code ? "code=" + ev.code : "", ev.raison || "", typeof ev.readyState === "number" ? "readyState=" + ev.readyState : "", ev.ms ? ev.ms + " ms" : ""].join(" ").replace(/\s+/g, " ").trim());
      }
    }).then(function (result) {
      var link = result.link;
      if (J.roomRole() !== "host" || J.roomCode() !== code) {
        link.close();
        return;
      }
      J.setRoomBroker(result.broker.id);
      Stockage.ecrireCourtier(J.roomBroker());
      journalVoix("mqtt", "retenu " + result.broker.id + " " + result.broker.url);
      J.setRoomLink(link);
      link.subscribe(hostReceive);
      if ($("room-hint")) $("room-hint").textContent = "Un ami ouvre le lien et entre son prénom.";
      if (J.idleSweep()) clearInterval(J.idleSweep());
      J.setIdleSweep(setInterval(function () {
        if (J.roomRole() !== "host") return;
        var current = game.players[game.turn];
        var swept = window.Salon.dropIdle(game.players, game.turn, Date.now(), 30000);
        if (!swept.removed) return;
        var gone = current && swept.players.indexOf(current) === -1;
        game.players = swept.players;
        game.turn = swept.turn;
        if (voteOuvert() && window.Vote && window.Vote.tousOntVote(game.vote, game.players)) {
          game.vote = window.Vote.clore(game.vote);
        }
        saveGame();
        renderGame();
        publishRoom();
        if (gone && game.started && !game.finished) announceTurn();
      }, 5000));
      publishRoom();
      renderRoom();
    }).catch(function (error) {
      J.setRoomRole("solo");
      J.setRoomLink(null);
      J.setRoomBroker("");
      if ($("room-card")) $("room-card").hidden = true;
      if ($("room-hint")) $("room-hint").textContent = "";
      var cause = error && error.message ? error.message : "Courtier injoignable";
      journalVoix("mqtt", "multijoueur indisponible. Le jeu solo et le relais continuent. " + cause);
      montrerEchecConnexion(cause + ". Le jeu continue en solo.");
      renderRoom();
    });
  }

  function guestOwnsTurn() {
    var J = Kekun.jeu;
    var game = J.game;

    var current = game.players[game.turn];
    return !!(current && current.clientId === J.guestId() && current.connected !== false);
  }

  function applyGuestSnapshot(message) {
    var J = Kekun.jeu;
    var $ = J.$;
    var applyLang = J.applyLang;
    var claudiaOn = J.claudiaOn;
    var game = J.game;
    var listenTurn = J.listenTurn;
    var renderGame = J.renderGame;
    var sanitizeHistory = J.sanitizeHistory;
    var selectTab = J.selectTab;
    var setGameMsg = J.setGameMsg;
    var setVoiceState = J.setVoiceState;
    var speak = J.speak;

    if (!message || message.type !== "state") return;
    var etaitFinie = !!game.finished;
    var people = [];
    var scores = {};
    var i;
    for (i = 0; i < message.players.length; i++) {
      var player = message.players[i];
      people.push({
        id: player.id,
        name: player.name,
        seat: player.seat,
        clientId: player.clientId,
        connected: player.connected
      });
      scores[player.id] = player.score || 0;
    }
    game.players = people;
    game.scores = message.scores || scores;
    game.turn = message.turn || 0;
    game.required = message.required || null;
    game.history = sanitizeHistory(message.history || []);
    game.counts = message.counts || {};
    game.started = !!message.started;
    game.finished = !!message.finished;
    game.remoteAsk = message.ask || "";
    if (window.Vote) {
      game.vote = window.Vote.lireEtat(message.vote);
      if (message.vote && message.vote.totaux) game.vote.totaux = message.vote.totaux;
      if (message.vote && typeof message.vote.recus === "number") game.vote.recus = message.vote.recus;
      if (message.vote && typeof message.vote.attendus === "number") game.vote.attendus = message.vote.attendus;
    }
    if (message.langue === "en" || message.langue === "fr") {
      J.setRoomLang(message.langue);
      if (!J.langPinned() && window.Phrases && window.Phrases.lang() !== message.langue) applyLang(message.langue, false);
    }
    if (message.notice) setGameMsg(message.notice, "ok");
    if (game.started || game.finished) {
      $("play").hidden = false;
      if ($("guest-join")) $("guest-join").hidden = true;
      selectTab("jeu");
    }
    renderGame();
    if (!etaitFinie && game.finished && J.roomRole() === "guest") {
      var dit = $("ranking-winner") ? $("ranking-winner").textContent : "";
      if (dit && claudiaOn()) speak(dit, function () {}, "fin");
    }
    if (guestOwnsTurn() && J.guestSpokenTurn() !== game.turn && !game.finished) {
      J.setGuestSpokenTurn(game.turn);
      var guestPlayer = game.players[game.turn];
      var guestCue = guestPlayer ? window.Noms.turnCue(guestPlayer.name, game.required) : "À toi.";
      speak(guestCue || "À toi.", function () {
        if (J.micEmbedded() || J.micDenied()) {
          setVoiceState("");
          renderGame();
          return;
        }
        listenTurn();
      }, "invite");
    }
  }

  function submitGuestJoin(event) {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;

    event.preventDefault();
    var name = $("guest-name").value.replace(/\s+/g, " ").trim();
    if (!name) {
      $("guest-error").hidden = false;
      $("guest-error").textContent = "Écris ton prénom.";
      return;
    }
    $("guest-error").hidden = true;
    window.Salon.writeGuestName(Stockage.magasinLocal(), name);
    joinGuest(J.roomCode(), name);
  }

  function joinGuest(code, name) {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var claudiaOn = J.claudiaOn;
    var game = J.game;
    var journalVoix = J.journalVoix;
    var listenTurn = J.listenTurn;
    var montrerEchecConnexion = J.montrerEchecConnexion;
    var recevoirVoix = J.recevoirVoix;
    var remoteTurn = J.remoteTurn;
    var setBubble = J.setBubble;
    var speak = J.speak;

    J.setRoomRole("guest");
    J.setRoomCode(code);
    if (!J.guestId()) J.setGuestId("p" + Math.random().toString(36).slice(2, 10));
    try {
      Stockage.ecrireInvite(code, J.guestId(), name);
    } catch (error) { /* privé */ }
    $("guest-join").hidden = false;
    $("guest-wait").hidden = false;
    $("guest-wait").textContent = "Connexion à la partie " + code + "…";
    var courtier = window.Salon.readBroker(location.search);
    window.Transport.chooseBroker(window.Salon.topicFor(code), {
      only: courtier,
      timeout: 6000,
      onEvent: function (ev) {
        journalVoix("mqtt", [ev.broker || "", ev.step || "", ev.url || "", ev.code ? "code=" + ev.code : "", typeof ev.readyState === "number" ? "readyState=" + ev.readyState : "", ev.ms ? ev.ms + " ms" : ""].join(" ").replace(/\s+/g, " ").trim());
      }
    }).then(function (result) {
      var link = result.link;
      J.setRoomBroker(result.broker.id);
      journalVoix("mqtt", "retenu " + result.broker.id + " " + result.broker.url);
      J.setRoomLink(link);
      link.subscribe(function (message) {
        if (!message || message.from === J.guestId()) return;
        if (message.type === "voix") {
          recevoirVoix(message);
          return;
        }
        if (message.type === "relance") {
          if (!guestOwnsTurn() || message.turn !== game.turn || !claudiaOn()) return;
          setBubble(message.text || "");
          speak(message.text || "", function () {
            if (guestOwnsTurn() && !remoteTurn()) listenTurn();
          }, "relance-invite");
          return;
        }
        if (message.type === "state") applyGuestSnapshot(message);
      });
      function hello(type) {
        link.publish({ type: type, from: J.guestId(), name: name, code: code });
      }
      hello("join");
      J.setGuestPulse(setInterval(function () { hello("hi"); }, 8000));
      $("guest-wait").textContent = "Tu es dans la partie.";
    if ($("guest-form")) $("guest-form").hidden = true;
      window.addEventListener("pagehide", function () {
        try { link.publish({ type: "bye", from: J.guestId() }); } catch (error) { /* parti */ }
      });
    }).catch(function (error) {
      var cause = error && error.message ? error.message : "Courtier injoignable";
      journalVoix("mqtt", "invitation impossible. Le jeu solo et le relais continuent. " + cause);
      montrerEchecConnexion(cause + ". Réessaie avec le lien de l'hôte.");
    });
  }

  function showGuestJoin(code) {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var selectTab = J.selectTab;
    var setVoiceState = J.setVoiceState;
    var stopListening = J.stopListening;

    J.setPendingJoin(true);
    J.setRoomCode(code);
    J.setHearToken(J.hearToken() + 1);
    J.setResumeToken(J.resumeToken() + 1);
    stopListening();
    setVoiceState("");
    $("guest-join").hidden = false;
    $("guest-code").textContent = code;
    $("setup").hidden = true;
    var saved = window.Salon.readGuestName(Stockage.magasinLocal());
    if (saved && $("guest-name") && !$("guest-name").value) $("guest-name").value = saved;
    selectTab("jeu");
  }

  function bootRoom() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    var code = window.Salon.readCode(location.search);
    var hostRaw = "";
    var guestRaw = "";
    hostRaw = Stockage.lireHoteBrut();
    guestRaw = Stockage.lireInviteBrut();
    var hostSaved = null;
    var guestSaved = null;
    try { hostSaved = hostRaw ? JSON.parse(hostRaw) : null; } catch (error) { hostSaved = null; }
    try { guestSaved = guestRaw ? JSON.parse(guestRaw) : null; } catch (error) { guestSaved = null; }
    if (hostSaved && hostSaved.code && (!code || code === hostSaved.code)) {
      openHost(hostSaved.code);
      return;
    }
    if (code) {
      showGuestJoin(code);
      if (guestSaved && guestSaved.code === code && guestSaved.name) {
        J.setGuestId(guestSaved.id || "");
        joinGuest(code, guestSaved.name);
      }
    }
  }

  Kekun.reseau.rejoindre = {
    quitterSalon: quitterSalon,
    publishRoom: publishRoom,
    renderRoom: renderRoom,
    hostReceive: hostReceive,
    invitePhones: invitePhones,
    openHost: openHost,
    guestOwnsTurn: guestOwnsTurn,
    applyGuestSnapshot: applyGuestSnapshot,
    submitGuestJoin: submitGuestJoin,
    joinGuest: joinGuest,
    showGuestJoin: showGuestJoin,
    bootRoom: bootRoom
  };
})(typeof window !== "undefined" ? window : this);

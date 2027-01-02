/* Écoute d'un tour, jetons et lancements. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecouteTour = Kekun.ecouteTour || {};

  function stopListening(raison) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var suiteMicro = J.suiteMicro;

    if (J.enregistrement() || J.speechRec() || J.speechListening()) {
      debug("écoute · annulée · " + (raison || "nouvelle écoute"));
    }
    J.setEnregGeneration(J.enregGeneration() + 1);
    if (J.enregistrement() && J.enregistrement().stop) {
      try { J.enregistrement().stop(); } catch (error) {}
    }
    J.setEnregistrement(null);
    var rec = J.speechRec();
    J.setSpeechRec(null);
    J.setSpeechListening(false);
    suiteMicro(false);
    if (!rec) return;
    if (rec._stableTimer) clearTimeout(rec._stableTimer);
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.stop();
    } catch (error) {}
  }

  function pauseProbeForSpeech() {
    var J = Kekun.jeu;
    var finishStop = J.finishStop;
    var mic = J.mic;

    if (!(mic.running || mic.pending || mic.stream)) return;
    finishStop("Micro du test mis en pause : la reconnaissance vocale prend le micro.");
    mic.stopRequested = true;
  }

  function listenTurn() {
    var J = Kekun.jeu;
    var RecognitionCtor = J.RecognitionCtor;
    var arreterChrono = J.arreterChrono;
    var chronoActif = J.chronoActif;
    var demarrerChronoTour = J.demarrerChronoTour;
    var eliminationActif = J.eliminationActif;
    var game = J.game;
    var guestOwnsTurn = J.guestOwnsTurn;
    var inviteAmiPossedeTour = J.inviteAmiPossedeTour;
    var listen = J.listen;
    var peindreChrono = J.peindreChrono;
    var prochainTourIndex = J.prochainTourIndex;
    var tourDeClaudia = J.tourDeClaudia;

    if (!game.started) return;
    if (tourDeClaudia()) return;
    var current = game.players[game.turn];
    if (eliminationActif() && current && current.elimine) {
      game.turn = prochainTourIndex(game.turn);
      current = game.players[game.turn];
    }
    if (chronoActif()) {
      if (!J.chronoEtat() || J.chronoEtat().etat === "arrete" || J.chronoEtat().etat === "fini") {
        demarrerChronoTour();
      } else if (J.chronoEtat().etat === "gele") {
        J.setChronoEtat(window.Chrono.relancerEcoute(J.chronoEtat(), Date.now()));
        J.setChronoGeleMs(null);
        if (!J.chronoTimer()) J.setChronoTimer(setInterval(ticChrono, 200));
        peindreChrono();
      } else if (J.chronoEtat().etat === "pause" || J.chronoEtat().etat === "pause-grace") {
        J.setChronoEtat(window.Chrono.reprendre(J.chronoEtat(), Date.now()));
        if (!J.chronoTimer()) J.setChronoTimer(setInterval(ticChrono, 200));
        peindreChrono();
      }
    } else {
      arreterChrono();
      peindreChrono();
    }
    if (!RecognitionCtor()) return;
    if (J.roomRole() === "guest") {
      if (!guestOwnsTurn()) return;
      listen("tour", onTurnHeard);
      return;
    }
    if (J.amisRole() === "invite") {
      if (!inviteAmiPossedeTour()) return;
      listen("tour", onTurnHeard);
      return;
    }
    if (J.roomRole() === "host" && current && current.seat === "phone" && current.connected) return;
    if (J.amisRole() === "hote" && current && current.seat === "ami" && current.connected !== false) return;
    listen("tour", onTurnHeard);
  }

  function onTurnHeard(heard) {
    var J = Kekun.jeu;
    var game = J.game;
    var gelerChronoParole = J.gelerChronoParole;
    var guestOwnsTurn = J.guestOwnsTurn;
    var inviteAmiPossedeTour = J.inviteAmiPossedeTour;

    if (!game.started) return;
    gelerChronoParole();
    J.setFinPhraseJoueur(Date.now());
    if (J.roomRole() === "guest") {
      if (!guestOwnsTurn() || !J.roomLink()) return;
      var asking = J.pendingQui() || (game.remoteAsk && String(game.remoteAsk).indexOf("qui:") === 0);
      J.roomLink().publish({
        type: asking ? "context" : "play",
        from: J.guestId(),
        text: heard
      });
      return;
    }
    if (J.amisRole() === "invite") {
      if (!inviteAmiPossedeTour()) return;
      takeTurnUtterance(heard);
      return;
    }
    if (J.pendingQui()) {
      onQuiHeard(heard);
      return;
    }
    takeTurnUtterance(heard);
  }

  function takeTurnUtterance(raw) {
    var J = Kekun.jeu;
    var addCarPlayer = J.addCarPlayer;
    var debug = J.debug;
    var etatVf = J.etatVf;
    var explainGame = J.explainGame;
    var game = J.game;
    var langUi = J.langUi;
    var noterAnneeEntendue = J.noterAnneeEntendue;
    var reglerDureeChrono = J.reglerDureeChrono;
    var renderGame = J.renderGame;
    var renderSpeaker = J.renderSpeaker;
    var setGameMsg = J.setGameMsg;
    var showTranscript = J.showTranscript;
    var speak = J.speak;
    var tourDeClaudia = J.tourDeClaudia;
    var vraiFauxActif = J.vraiFauxActif;

    if (noterAnneeEntendue(raw)) return;
    if (!game.started) return;
    if (tourDeClaudia()) return;
    if (vraiFauxActif() && window.VraiFaux) {
      var vfTour = etatVf();
      var decisionVf = window.VraiFaux.lireDecision(raw);
      if (vfTour.phase === "revele") {
        suiteVraiFaux();
        return;
      }
      if (vfTour.saisiePiege) {
        proposerPiegeVf(window.Noms.extractSpokenName(raw) || raw);
        return;
      }
      if (decisionVf === "vrai" || decisionVf === "faux") {
        revelerVraiFaux(decisionVf);
        return;
      }
      if (decisionVf === "piege") {
        vfTour.saisiePiege = true;
        renderGame();
        speak(langUi() === "en" ? "Say the trap name." : "Dis le nom du piège.", function () {
          if (game.started) listenTurn();
        }, "vf-piege");
        return;
      }
      speak(langUi() === "en" ? "Say true or false." : "Dis vrai ou faux.", function () {
        if (game.started) listenTurn();
      }, "vf-aide");
      return;
    }
    if (window.Ecoute && window.Ecoute.tropCourt && window.Ecoute.tropCourt(raw, { isFinal: true })) {
      debug("écoute · trop court · " + raw);
      listenTurn();
      return;
    }
    var lu = lireUtterance(raw);
    if (lu && lu.action === "confirmer") {
      demanderConfirmation(lu);
      return;
    }
    if (lu && lu.action === "commande") {
      runCommand({ id: lu.id, rest: "", brut: raw });
      return;
    }
    var cmd = window.Noms.commandOf(raw);
    if (cmd) {
      cmd.brut = raw;
      runCommand(cmd);
      return;
    }
    if (window.Chrono && window.Chrono.actif(game.typeId)) {
      var dureeDite = window.Chrono.parseDuree(raw);
      if (dureeDite) {
        reglerDureeChrono(dureeDite);
        listenTurn();
        return;
      }
    }
    if (J.addingName()) {
      J.setAddingName(false);
      addCarPlayer(window.Noms.extractSpokenName(raw) || raw);
      return;
    }
    if (game.required && J.lettreRefusee && J.lettreRefusee(raw)) {
      J.refuserLettre();
      return;
    }
    if (J.pendingChoices()) {
      onChoiceHeard(raw);
      return;
    }
    if (window.Noms.isExplainPhrase(raw)) {
      explainGame();
      return;
    }
    var cue = window.Locuteur && window.Locuteur.parseSpeakerCue
      ? window.Locuteur.parseSpeakerCue(raw, game.players)
      : null;
    if (cue && cue.index >= 0) {
      J.setSpeakerIndex(cue.index);
      renderSpeaker();
      if (!cue.remainder) {
        var who = game.players[cue.index].name;
        setGameMsg(who + " a la main.", "ok");
        showTranscript(who, false);
        speak(who + " a la main.", function () {
          if (game.started) listenTurn();
        }, "main");
        return;
      }
      askGrok(cue.remainder);
      return;
    }
    askGrok(raw);
  }

  function lireUtterance(raw) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var playerNames = J.playerNames;

    if (!window.Voix) return null;
    var verdict = window.Voix.comprendre(raw, {
      noms: playerNames(),
      estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
    });
    debug(window.Voix.ligneDecision(verdict));
    return verdict;
  }

  function startQui(spoken) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var direRefus = J.direRefus;
    var game = J.game;
    var lettreRefusee = J.lettreRefusee;
    var refuserAvecGrok = J.refuserAvecGrok;
    var refuserLettre = J.refuserLettre;
    var refuserNom = J.refuserNom;

    J.setPendingQui(null);
    var nom = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(spoken) : String(spoken || "");
    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: nom,
      lettre: game.required || "",
      counts: game.counts,
      noms: window.Noms
    }) : null;
    debug("qui · retiré · " + nom);
    if (plan && plan.action === "valider") {
      refuserAvecGrok(nom);
      return;
    }
    if (plan && plan.action === "refuser") {
      direRefus(plan);
      return;
    }
    if (lettreRefusee(nom)) refuserLettre();
    else refuserNom();
  }

  function onQuiHeard(text) {
    var J = Kekun.jeu;
    var commitCelebrity = J.commitCelebrity;
    var debug = J.debug;
    var game = J.game;
    var noterRelaisKo = J.noterRelaisKo;
    var playerNames = J.playerNames;
    var relayLang = J.relayLang;
    var showSearchNow = J.showSearchNow;

    var qui = J.pendingQui();
    var clue = String(text || "").replace(/\s+/g, " ").trim();
    if (!qui || !clue) return;
    J.setPendingQui(null);
    if (!J.relaisClient()) {
      commitCelebrity(qui.spoken, false);
      return;
    }
    J.setPersonToken(J.personToken() + 1);
    var token = J.personToken();
    showSearchNow(qui.spoken);
    J.relaisClient().comprendre({
      texte: qui.spoken,
      indice: clue,
      lettre: game.required,
      mode: "nom",
      joueurs: playerNames(),
      langue: relayLang()
    }).then(function (data) {
      if (!game.started) return;
      hideSearch();
      var decision = window.Claudia.quiDecision(data);
      if (decision.action === "accepter") {
        confirmStrongChoice(data.choix[0], qui.spoken, token);
        return;
      }
      if (decision.action === "repli") {
        commitCelebrity(qui.spoken, false);
        return;
      }
      startQui(qui.spoken, token, qui.attempt + 1);
    }, function (error) {
      if (!game.started) return;
      hideSearch();
      noterRelaisKo("/comprendre");
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: "rejet", nom: "", message: "", stack: "", status: "" };
      debug("relais · échec · " + detail.erreur + " · HTTP " + detail.status + " · nom=" + (detail.nom || "") + " · " + (detail.message || ""));
      var cible = clue;
      if (window.Voix && window.Voix.variantes) {
        var vars = window.Voix.variantes(clue, { lettre: game.required });
        debug("comprehension · variantes · " + vars.map(function (v) { return v.texte + " (" + v.score + " " + v.raison + ")"; }).join(" | "));
        if (vars.length && vars[0].score >= 0.7) cible = vars[0].texte;
      }
      if (window.Noms.tokenize(cible).length < 2 && window.Noms.tokenize(qui.spoken).length >= 2) cible = qui.spoken;
      commitCelebrity(cible, false);
    });
  }

  function remoteTurn() {
    var J = Kekun.jeu;
    var game = J.game;
    var guestOwnsTurn = J.guestOwnsTurn;
    var inviteAmiPossedeTour = J.inviteAmiPossedeTour;

    if (!game.started) return false;
    if (J.amisRole() === "invite") return !inviteAmiPossedeTour();
    if (J.amisRole() === "hote" && game.players[game.turn] && game.players[game.turn].seat === "ami") {
      return game.players[game.turn].connected !== false;
    }
    if (!window.Salon) return false;
    return !window.Salon.deviceListens(J.roomRole(), game.players[game.turn], guestOwnsTurn());
  }

  function holdHostMic(player) {
    var J = Kekun.jeu;
    var paintMic = J.paintMic;
    var setClaudia = J.setClaudia;
    var setVoiceState = J.setVoiceState;

    stopListening();
    setVoiceState("");
    setClaudia("neutre");
    paintMic("attente");
    var labels = document.querySelectorAll(".mic-label");
    var i;
    var text = window.Phrases ? window.Phrases.t("turnOf", { prenom: player && player.name ? player.name : "" }) : "Au tour de " + (player && player.name ? player.name : "");
    for (i = 0; i < labels.length; i++) labels[i].textContent = text;
  }

  function askGrok(raw) {
    var J = Kekun.jeu;
    var appliquerDecisionGrok = J.appliquerDecisionGrok;
    var avancerTour = J.avancerTour;
    var cleSuiviValider = J.cleSuiviValider;
    var commitCelebrity = J.commitCelebrity;
    var debug = J.debug;
    var direRefus = J.direRefus;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var modeValidation = J.modeValidation;
    var noterRelaisKo = J.noterRelaisKo;
    var noterRelaisOk = J.noterRelaisOk;
    var panneRelais = J.panneRelais;
    var personOptions = J.personOptions;
    var playerNames = J.playerNames;
    var proposerNom = J.proposerNom;
    var refuserAvecGrok = J.refuserAvecGrok;
    var relayLang = J.relayLang;
    var setClaudia = J.setClaudia;
    var sonderRelais = J.sonderRelais;

    var text = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(raw) : String(raw || "").replace(/\s+/g, " ").trim();
    var planEntree = null;
    if (!text || rejectEcho(text)) return;
    planEntree = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: text,
      lettre: game.required || "",
      counts: game.counts,
      noms: window.Noms
    }) : null;
    if (planEntree && planEntree.action === "valider") {
      refuserAvecGrok(text);
      return;
    }
    if (planEntree && planEntree.action === "refuser" && (planEntree.raison === "lettre" || planEntree.raison === "pas un nom" || planEntree.raison === "deja")) {
      direRefus(planEntree);
      return;
    }
    var verdict = window.Voix ? window.Voix.comprendre(text, { noms: playerNames() }) : null;
    if (window.Voix && window.Voix.peutRelais && !window.Voix.peutRelais(verdict || text)) {
      if (window.Voix.estAdresse && window.Voix.estAdresse(text)) {
        debug("adresse · " + text);
        J.setFinPhraseJoueur(0);
        if (game.started) listenTurn();
        return;
      }
      commitCelebrity(text, false);
      return;
    }
    if (!J.relaisClient()) {
      commitCelebrity(text, false);
      return;
    }
    J.setPersonToken(J.personToken() + 1);
    avancerTour("réponse");
    var token = J.personToken();
    var tour = J.tourJeton();
    if (!J.finPhraseJoueur()) J.setFinPhraseJoueur(Date.now());
    if (Date.now() < J.relaisFroidJusqua() || (panneRelais && panneRelais.validationLocale(navigator))) {
      debug("relais · sauté · échec récent, repli local sans nouvel appel · " + text);
      if (panneRelais && panneRelais.validationLocale(navigator)) sonderRelais();
      commitCelebrity(text, false);
      return;
    }
    var relaisDepuis = Date.now();
    var repondu = false;
    var nomPose = false;
    var validerLance = false;
    var localEtat = "attente";
    var relaisData = null;
    var relaisErreur = null;
    function poserValider(info, decision, ms) {
      var garde = window.Voix && window.Voix.planJetonValider ? window.Voix.planJetonValider({
        tour: tour,
        tourCourant: J.tourJeton(),
        motif: tour === J.tourJeton() ? "" : J.tourMotif(),
        son: true,
        jeton: token,
        courant: J.personToken(),
        pose: nomPose
      }) : { action: nomPose || tour !== J.tourJeton() ? "ignorer" : "appliquer" };
      if (garde.action !== "appliquer" || !game.started || !info) return false;
      nomPose = true;
      repondu = true;
      if (J.suiviValider()) J.suiviValider().applique = true;
      appliquerDecisionGrok(text, info, scoringPlayer(), token, decision, ms, function () {});
      return true;
    }
    function lancerValiderParallele() {
      var plan = window.Voix && window.Voix.planLatence ? window.Voix.planLatence({
        local: "manque",
        comprendreLance: true,
        validerLance: validerLance,
        hey: !!(planEntree && planEntree.raison === "hey"),
        mode: modeValidation()
      }) : null;
      if (!plan || !plan.valider) return;
      if (J.personToken() !== token) return;
      if (modeValidation() === "essentiel" || Date.now() < J.grokFroidJusqua() || !J.relaisClient() || !J.relaisClient().valider) return;
      validerLance = true;
      var jeton = token;
      var depuisVal = Date.now();
      var autres = window.Voix && window.Voix.alternativesGrok ? window.Voix.alternativesGrok(text, J.dernieresLectures()) : [];
      debug("validation · parallèle · " + text);
      var promesse = J.relaisClient().valider({
        nom: text,
        lettre: game.required || "",
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        alternatives: autres
      }, 3000);
      J.setSuiviValider({
        jeton: jeton,
        tour: tour,
        nom: cleSuiviValider(text),
        promesse: promesse,
        fini: false,
        data: null,
        erreur: null,
        applique: false
      });
      promesse.then(function (data) {
        if (J.suiviValider() && J.suiviValider().promesse === promesse) {
          J.suiviValider().fini = true;
          J.suiviValider().data = data;
        }
        var garde = window.Voix && window.Voix.planJetonValider ? window.Voix.planJetonValider({
          tour: tour,
          tourCourant: J.tourJeton(),
          motif: tour === J.tourJeton() ? "" : J.tourMotif(),
          son: true,
          jeton: jeton,
          courant: J.personToken(),
          pose: nomPose
        }) : { action: "appliquer" };
        if (!game.started || garde.action !== "appliquer") {
          debug("validation · parallèle · " + (garde.raison || "ignoré"));
          return;
        }
        var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
        var juge = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
          brut: text,
          lettre: game.required || "",
          counts: game.counts,
          decision: decision,
          noms: window.Noms
        }) : { action: "refuser", raison: "inconnu" };
        if (juge.action !== "accepter" || !juge.nom) {
          debug("validation · parallèle · rejeté · " + (juge.raison || ""));
          return;
        }
        var infoVal = window.Noms.chainInfo(juge.nom);
        if (!infoVal) return;
        if (game.required && !window.Noms.firstNameMatches(juge.nom, game.required)) return;
        debug("validation · parallèle · " + (Date.now() - depuisVal) + " ms · " + juge.nom);
        noterRelaisOk();
        poserValider(infoVal, decision, Date.now() - depuisVal);
      }, function (error) {
        if (J.suiviValider() && J.suiviValider().promesse === promesse) {
          J.suiviValider().fini = true;
          J.suiviValider().erreur = error || { erreur: "erreur" };
        }
        noterRelaisKo("/valider");
        debug("validation · parallèle · erreur");
      });
    }
    function uneFois(fn) {
      if (repondu || token !== J.personToken() || !game.started) return;
      repondu = true;
      fn();
    }
    function conclure() {
      if (repondu || token !== J.personToken() || !game.started) return;
      if (localEtat === "ok") return;
      if (localEtat === "attente") return;
      if (!relaisData && !relaisErreur) return;
      uneFois(function () {
        if (relaisErreur) {
          commitCelebrity(text, false);
          envoyerRapportImportant();
          return;
        }
        traiterRelais(relaisData);
      });
    }
    function traiterRelais(data) {
      hideSearch();
      if (data && data.type === "commande") {
        var id = window.Claudia.mapCommand(data.commande);
        if (id && id !== "inconnu") {
          runCommand({ id: id, rest: data.parametre || "", brut: text });
          return;
        }
      }
      var decision = window.Claudia.quiDecision(data);
      if (decision.action === "accepter" && window.Personnes && window.Personnes.nomsProches &&
          window.Personnes.nomsProches(text, decision.nom)) {
        confirmStrongChoice(data.choix[0], text, token);
        return;
      }
      if (decision.action === "accepter" || (data && data.choix && data.choix.length)) {
        var candidats = window.Voix && window.Voix.graphies ? window.Voix.graphies(text) : [text];
        var ci;
        if (data && data.choix) {
          for (ci = 0; ci < data.choix.length && ci < 4; ci++) {
            if (data.choix[ci] && data.choix[ci].nom && candidats.indexOf(data.choix[ci].nom.toLowerCase()) === -1) {
              candidats.push(data.choix[ci].nom);
            }
          }
        }
        if (candidats.length > 8) candidats = candidats.slice(0, 8);
        debug("recherche graphies · " + candidats.join(" | "));
        essayerNom(text, candidats, 0, token);
        return;
      }
      if (decision.action === "qui") {
        startQui(text, token, 0);
        return;
      }
      setClaudia("decu");
      refuserAvecGrok(text);
    }
    var cle = window.Noms.normalizeName(window.Noms.extractSpokenName(text) || text);
    var localP = null;
    if (modeValidation() !== "pro" && window.Personnes) {
      localP = J.specul().cle === cle && J.specul().promise
        ? J.specul().promise
        : window.Personnes.lookup(window.Noms.extractSpokenName(text) || text, personOptions(token));
    }
    function suiteLocaleAsk(person) {
      if (token !== J.personToken() || !game.started) return;
      if (person && person.ok && person.source !== "choix") {
        var name = person.name || text;
        var info = window.Noms.chainInfo(name);
        if (info && (!game.required || window.Noms.firstNameMatches(name, game.required))) {
          localEtat = "ok";
          uneFois(function () {
            debug("réponse locale sans attendre le relais · " + name);
            setClaudia("content");
            proposerNom(name, info, person, scoringPlayer());
          });
          return;
        }
      }
      localEtat = "manque";
      lancerValiderParallele();
      conclure();
    }
    if (modeValidation() === "pro") {
      localEtat = "manque";
      lancerValiderParallele();
      conclure();
    } else if (localP) {
      localP.then(suiteLocaleAsk, function () { suiteLocaleAsk(null); });
    } else {
      suiteLocaleAsk(null);
    }
    debug("relais · comprendre · " + text);
    J.relaisClient().comprendre({
      texte: text,
      lettre: game.required,
      mode: "nom",
      joueurs: playerNames(),
      langue: relayLang()
    }, 3000).then(function (data) {
      J.setRelaisEchecs(0);
      noterRelaisOk();
      relaisData = data;
      if (localEtat === "ok" || repondu) return;
      if (localEtat === "attente") return;
      conclure();
    }, function (error) {
      if (token !== J.personToken() || !game.started) return;
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: error && error.erreur ? error.erreur : "rejet", status: "", nom: "", message: "", stack: "" };
      debug("relais · échec · " + detail.erreur + " · HTTP " + detail.status + " · nom=" + (detail.nom || "") + " · " + (Date.now() - relaisDepuis) + " ms · repli local");
      if (detail.erreur === "timeout" || detail.erreur.indexOf("Failed to fetch") !== -1 || detail.erreur === "json" || detail.status === 504) {
        noterEchecRelais(detail.erreur);
      }
      noterRelaisKo("/comprendre");
      relaisErreur = detail;
      if (repondu || localEtat === "ok") return;
      if (localEtat === "attente") return;
      conclure();
    });
  }

  function confirmStrongChoice(choice, spoken, token) {
    var J = Kekun.jeu;

    return window.Kekun.validation.accepter.confirmStrongChoice(choice, spoken, token);
  }

  function showGrokChoices(choix, spoken, token) {
    var J = Kekun.jeu;
    var setClaudia = J.setClaudia;

    var mapped = [];
    var i;
    for (i = 0; i < choix.length && i < 3; i++) {
      mapped.push({
        name: choix[i].nom,
        description: choix[i].description || "",
        image: "",
        qid: "",
        sitelinks: 0
      });
    }
    setClaudia("neutre");
    showChoices(mapped, spoken, window.Noms.chainInfo(spoken), scoringPlayer(), token);
  }

  function essayerNom(entendu, candidats, index, token) {
    var J = Kekun.jeu;
    var commitCelebrity = J.commitCelebrity;
    var debug = J.debug;
    var game = J.game;
    var personOptions = J.personOptions;
    var proposerNom = J.proposerNom;
    var setClaudia = J.setClaudia;

    if (token !== J.personToken() || !game.started) return;
    if (!candidats || index >= candidats.length || !window.Personnes) {
      commitCelebrity(entendu, false);
      return;
    }
    window.Personnes.lookup(candidats[index], personOptions(token)).then(function (person) {
      if (token !== J.personToken() || !game.started) return;
      var nomTrouve = person && person.ok && person.name ? person.name : "";
      if (nomTrouve && window.Personnes.nomsProches(entendu, nomTrouve)) {
        var info = window.Noms.chainInfo(nomTrouve);
        if (info && (!game.required || window.Noms.firstNameMatches(nomTrouve, game.required))) {
          debug("nom proche · " + entendu + " → " + nomTrouve);
          setClaudia("content");
          proposerNom(nomTrouve, info, person, scoringPlayer());
          return;
        }
      }
      essayerNom(entendu, candidats, index + 1, token);
    }, function () {
      essayerNom(entendu, candidats, index + 1, token);
    });
  }

  function speculerNom(texte) {
    var J = Kekun.jeu;
    var game = J.game;
    var modeValidation = J.modeValidation;
    var personOptions = J.personOptions;

    if (!window.Personnes || !window.Noms || !game.started) return;
    if (modeValidation() === "pro") return;
    var cleaned = window.Noms.extractSpokenName(texte) || texte;
    cleaned = String(cleaned || "").replace(/\s+/g, " ").trim();
    if (cleaned.length < 4) return;
    var cle = window.Noms.normalizeName(cleaned);
    if (!cle || J.specul().cle === cle) return;
    var token = J.specul().token + 1;
    var promesse = window.Personnes.lookup(cleaned, personOptions(J.personToken()));
    J.setSpecul({ cle: cle, token: token, promise: promesse, texte: cleaned });
    promesse.then(function () {}, function () {});
  }

  function rejectEcho(text) {
    var J = Kekun.jeu;
    var RecognitionCtor = J.RecognitionCtor;
    var debug = J.debug;
    var game = J.game;

    if (!window.Claudia || !window.Claudia.isEcho(J.saidLog(), text, Date.now())) return false;
    debug("écho ignoré · " + text);
    J.setAnswerState(null);
    J.setAnswerHeld(false);
    if (J.answerTimer()) clearTimeout(J.answerTimer());
    J.setAnswerTimer(0);
    if (game.started && RecognitionCtor()) listenTurn();
    return true;
  }

  function noterEchecRelais(detail) {
    var J = Kekun.jeu;
    var debug = J.debug;

    J.setRelaisEchecs(J.relaisEchecs() + 1);
    if (J.relaisEchecs() >= 2) {
      J.setRelaisFroidJusqua(Date.now() + 15000);
      debug("relais · pause 15 s · " + J.relaisEchecs() + " échecs" + (detail ? " · " + detail : ""));
    }
  }

  function runCommand(cmd) {
    var J = Kekun.jeu;
    var addCarPlayer = J.addCarPlayer;
    var announceTurn = J.announceTurn;
    var debug = J.debug;
    var explainGame = J.explainGame;
    var finirOuQuitter = J.finirOuQuitter;
    var game = J.game;
    var listen = J.listen;
    var ouvrirParties = J.ouvrirParties;
    var reglerDureeChrono = J.reglerDureeChrono;
    var removeCarPlayer = J.removeCarPlayer;
    var sayScores = J.sayScores;
    var speak = J.speak;
    var speakStep = J.speakStep;

    if (!cmd || !cmd.id) return false;
    debug("commande · " + cmd.id);
    if (cmd.id === "nouvelle" || cmd.id === "fin") {
      var enCours = !!(game.started || J.setup());
      var decision = cmd.id === "fin"
        ? (enCours ? "terminer" : "ignorer")
        : (window.Claudia && window.Claudia.decisionNouvelle
          ? window.Claudia.decisionNouvelle(cmd.brut || "", enCours)
          : "ignorer");
      if (decision === "terminer") {
        finirOuQuitter();
        return true;
      }
      debug("commande · " + cmd.id + " ignorée · " + (cmd.brut || ""));
      if (game.started) listenTurn();
      else if (J.setup()) listen(listenPurpose(J.setup().phase), onSetupHeard);
      return true;
    }
    if (cmd.id === "explique") {
      explainGame();
      return true;
    }
    if (cmd.id === "repete") {
      if (J.setup()) speakStep("repete");
      else if (game.started) announceTurn(true);
      return true;
    }
    if (cmd.id === "pause") {
      mettreEnPause();
      return true;
    }
    if (cmd.id === "reprise") {
      reprendreJeu();
      return true;
    }
    if (cmd.id === "passe") {
      passTurn();
      return true;
    }
    if (window.Chrono && window.Chrono.actif(game.typeId) && cmd.id === "duree") {
      reglerDureeChrono(cmd.rest);
      if (game.started) listenTurn();
      return true;
    }
    if (cmd.id === "pointage") {
      sayScores();
      return true;
    }
    if (cmd.id === "stats") {
      ouvrirParties();
      return true;
    }
    if (cmd.id === "defi") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerDefi();
      return true;
    }
    if (cmd.id === "solo") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerSolo();
      return true;
    }
    if (cmd.id === "elimination") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerElimination();
      return true;
    }
    if (cmd.id === "coop") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerCoop();
      return true;
    }
    if (cmd.id === "equipes") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerEquipes();
      return true;
    }
    if (cmd.id === "aide") {
      if (!game.started) return true;
      direAide();
      return true;
    }
    if (cmd.id === "ajoute") {
      if (!game.started) return true;
      if (cmd.rest) addCarPlayer(cmd.rest);
      else {
        J.setAddingName(true);
        speak("Son nom?", function () {
          if (game.started) listenTurn();
        }, "ajout");
      }
      return true;
    }
    if (cmd.id === "retire") {
      removeCarPlayer(cmd.rest);
      return true;
    }
    return false;
  }

  function demanderConfirmation(verdict) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var game = J.game;
    var listen = J.listen;
    var montrerConfirmationFin = J.montrerConfirmationFin;
    var speak = J.speak;

    J.setPendingConfirm(verdict);
    var question = verdict && verdict.question
      ? verdict.question
      : ("Tu veux dire " + (verdict.etiquette || verdict.texte) + " ?");
    if (verdict && verdict.raison === "fin proche") montrerConfirmationFin(verdict.question);
    debug("comprehension · confirmation · " + question);
    speak(question, function () {
      if (J.pendingConfirm() && game.started) listen("reglage", onConfirmHeard);
    }, "confirmation");
  }

  function onConfirmHeard(heard) {
    var J = Kekun.jeu;
    var cacherConfirmationFin = J.cacherConfirmationFin;
    var debug = J.debug;
    var finirOuQuitter = J.finirOuQuitter;
    var game = J.game;
    var listen = J.listen;

    var verdict = J.pendingConfirm();
    if (!verdict) return;
    var pole = window.Noms.spokenPolarity(heard);
    debug(window.Voix ? window.Voix.ligneDecision(window.Voix.comprendre(heard)) : ("comprehension · confirmation entendue · " + heard));
    if (verdict.raison === "fin proche") {
      var suiteFin = window.Voix && window.Voix.suiteFinProche
        ? window.Voix.suiteFinProche(verdict, pole || heard)
        : { action: pole === "oui" ? "terminer" : (pole === "non" ? "continuer" : "confirmer"), id: "fin" };
      if (suiteFin.id === "nouvelle") suiteFin = { action: "ignorer", id: "fin" };
      if (suiteFin.action === "terminer") {
        J.setPendingConfirm(null);
        cacherConfirmationFin();
        finirOuQuitter();
        return;
      }
      if (suiteFin.action === "continuer" || suiteFin.action === "ignorer") {
        J.setPendingConfirm(null);
        cacherConfirmationFin();
        debug("comprehension · fin refusée");
        if (game.started) listenTurn();
        return;
      }
      listen("reglage", onConfirmHeard);
      return;
    }
    if (pole === "oui") {
      J.setPendingConfirm(null);
      runCommand({ id: verdict.id, rest: "" });
      return;
    }
    if (pole === "non") {
      J.setPendingConfirm(null);
      debug("comprehension · confirmation refusée");
      if (game.started) listenTurn();
      return;
    }
    listen("reglage", onConfirmHeard);
  }

  function passTurn() {
    var J = Kekun.jeu;
    var announceTurn = J.announceTurn;
    var avancerTour = J.avancerTour;
    var coopActif = J.coopActif;
    var eliminationActif = J.eliminationActif;
    var game = J.game;
    var gelerChronoParole = J.gelerChronoParole;
    var joueurClaudia = J.joueurClaudia;
    var noterErreurCoop = J.noterErreurCoop;
    var noterPasseDefi = J.noterPasseDefi;
    var noterTourFait = J.noterTourFait;
    var noterTourSolo = J.noterTourSolo;
    var passerAuSuivant = J.passerAuSuivant;
    var prochainTourIndex = J.prochainTourIndex;
    var publishRoom = J.publishRoom;
    var saveGame = J.saveGame;
    var soloActif = J.soloActif;

    if (!game.started || !game.players.length) return;
    gelerChronoParole();
    avancerTour("passe");
    J.setPersonToken(J.personToken() + 1);
    noterPasseDefi();
    var passeur = scoringPlayer();
    if (eliminationActif()) {
      sortirJoueur("passe");
      return;
    }
    if (coopActif()) {
      noterErreurCoop();
      game.turn = prochainTourIndex(game.turn);
      J.setSpeakerIndex(null);
      saveGame();
      publishRoom();
      if (game.coopDoitFinir) {
        game.coopDoitFinir = false;
        endGame();
        return;
      }
      announceTurn();
      return;
    }
    passerAuSuivant();
    var finiMontre = noterTourFait();
    var finiSolo = false;
    if (soloActif() && !joueurClaudia(passeur)) {
      game.soloPasses = window.Solo.noterPasse(game.soloPasses || 0);
      finiSolo = noterTourSolo(passeur);
    }
    saveGame();
    publishRoom();
    if (finiMontre || finiSolo) {
      endGame();
      return;
    }
    announceTurn();
  }

  function mettreEnPause() {
    var J = Kekun.jeu;
    var listen = J.listen;
    var pauseListening = J.pauseListening;
    var speak = J.speak;

    if (J.userPaused()) return;
    var phrase = window.Phrases ? window.Phrases.t("pauseOk") : "D'accord, on fait une pause.";
    var suite = window.Phrases ? window.Phrases.t("pauseSuite") : "Dis reprise pour continuer.";
    speak(phrase, function () {
      speak(suite, function () {
        pauseListening();
        if (J.userPaused()) listen("pause", onPauseHeard);
      }, "pause-suite");
    }, "pause");
  }

  function onPauseHeard(heard) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var listen = J.listen;
    var playerNames = J.playerNames;

    if (!J.userPaused()) return;
    var dit = String(heard || "").replace(/\s+/g, " ").trim();
    var juge = window.Voix && window.Voix.jugerReprise ? window.Voix.jugerReprise(dit) : { reprise: false, score: 0 };
    var lu = window.Voix ? window.Voix.comprendre(dit, {
      noms: playerNames(),
      estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
    }) : null;
    var cmd = window.Noms.commandOf(dit);
    var id = lu && lu.action === "commande" ? lu.id : (cmd && cmd.id);
    if (juge.reprise || id === "reprise") {
      debug("pause · reprise par · " + dit.slice(0, 80));
      reprendreJeu();
      return;
    }
    debug("pause · ignoré · " + dit.slice(0, 80) + " · score " + juge.score);
    if (J.userPaused()) listen("pause", onPauseHeard);
  }

  function reprendreJeu() {
    var J = Kekun.jeu;
    var armNudges = J.armNudges;
    var debug = J.debug;
    var game = J.game;
    var setVoiceState = J.setVoiceState;
    var speak = J.speak;
    var speakStep = J.speakStep;

    if (!J.userPaused()) return;
    J.setUserPaused(false);
    setVoiceState("");
    debug("écoute reprise");
    var phrase = window.Phrases ? window.Phrases.t("resumeOk") : "On reprend.";
    speak(phrase, function () {
      if (game.started) {
        listenTurn();
        armNudges();
      } else if (J.setup()) speakStep("reprise");
    }, "reprise");
  }

  function scoringPlayer() {
    var J = Kekun.jeu;
    var game = J.game;
    var joueurEnJeu = J.joueurEnJeu;

    if (J.speakerIndex() !== null && game.players[J.speakerIndex()] && joueurEnJeu(game.players[J.speakerIndex()])) {
      return game.players[J.speakerIndex()];
    }
    return game.players[game.turn];
  }

  function chooseSpeaker(index) {
    var J = Kekun.jeu;
    var eliminationActif = J.eliminationActif;
    var game = J.game;
    var renderSpeaker = J.renderSpeaker;
    var setGameMsg = J.setGameMsg;

    if (!game.started || !game.players[index]) return;
    if (eliminationActif() && game.players[index].elimine) return;
    J.setSpeakerIndex(index);
    renderSpeaker();
    var name = game.players[index].name;
    setGameMsg(name + " a la main.", "ok");
  }

  function hideSearch() {
    var J = Kekun.jeu;
    var $ = J.$;

    if (J.searchTimer()) clearTimeout(J.searchTimer());
    if (J.searchSpeakTimer()) clearTimeout(J.searchSpeakTimer());
    J.setSearchTimer(0);
    J.setSearchSpeakTimer(0);
    var pill = $("search-pill");
    if (pill) {
      pill.hidden = true;
      pill.textContent = "";
    }
  }

  function armSearch(name) {
    var J = Kekun.jeu;
    var $ = J.$;
    var pauseChrono = J.pauseChrono;
    var setVoiceState = J.setVoiceState;

    stopListening();
    pauseChrono();
    setVoiceState("cherche");
    hideSearch();
    J.setSearchTimer(setTimeout(function () {
      var pill = $("search-pill");
      if (!pill) return;
      pill.hidden = false;
      pill.textContent = "Je cherche " + name + "…";
    }, 400));
    J.setSearchSpeakTimer(0);
  }

  function hideChoices() {
    var J = Kekun.jeu;
    var $ = J.$;

    J.setPendingChoices(null);
    var box = $("name-choices");
    if (!box) return;
    box.hidden = true;
    while (box.firstChild) box.removeChild(box.firstChild);
  }

  function showChoices(choices, spoken, info, player, token) {
    var J = Kekun.jeu;
    var $ = J.$;
    var game = J.game;
    var listen = J.listen;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;

    var box = $("name-choices");
    var i;
    if (window.Noms.playSurface && !window.Noms.playSurface().choiceButtons) {
      startQui(spoken, token, 0);
      return;
    }
    if (!box) return;
    hideChoices();
    J.setPendingChoices({ choices: choices, spoken: spoken, info: info, player: player, token: token });
    box.hidden = false;
    for (i = 0; i < choices.length; i++) {
      (function (index) {
        var choice = choices[index];
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn choice-btn";
        var label = document.createElement("span");
        label.textContent = (choices.length > 1 ? (index + 1) + ". " : "") + choice.name;
        btn.appendChild(label);
        btn.addEventListener("click", function () { choosePerson(index); });
        box.appendChild(btn);
      })(i);
    }
    var none = document.createElement("button");
    none.type = "button";
    none.className = "btn secondary choice-btn";
    none.textContent = "Aucun de ceux-là";
    none.addEventListener("click", function () { choosePerson(-1); });
    box.appendChild(none);
    var speech = [];
    if (choices.length === 1) speech.push(choices[0].name + "?");
    else {
      var nums = ["Un", "Deux", "Trois", "Quatre", "Cinq"];
      for (i = 0; i < choices.length; i++) speech.push(nums[i] + ", " + choices[i].name);
    }
    setGameMsg(choices.length === 1 ? choices[0].name + " ?" : "Lequel?", "");
    speak(speech.join(". ") + ".", function () {
      if (J.pendingChoices() && J.pendingChoices().token === token && game.started) listen("choix", onChoiceHeard);
    }, "choix");
  }

  function choosePerson(index) {
    var J = Kekun.jeu;
    var game = J.game;
    var proposerNom = J.proposerNom;
    var refuserNom = J.refuserNom;
    var validerParGrok = J.validerParGrok;

    var pending = J.pendingChoices();
    J.setPendingChoices(null);
    hideChoices();
    if (!pending || pending.token !== J.personToken() || !game.started) return;
    if (index < 0 || !pending.choices[index]) {
      refuserNom();
      return;
    }
    var choice = pending.choices[index];
    var info = window.Noms.chainInfo(choice.name);
    if (!info) {
      validerParGrok(choice.name, null, pending.player, pending.token);
      return;
    }
    var person = {
      ok: true,
      source: "wikidata",
      name: choice.name,
      image: choice.image || "",
      description: choice.description || "",
      qid: choice.qid || "",
      sitelinks: choice.sitelinks || 0,
      query: choice.name
    };
    proposerNom(choice.name, info, person, pending.player);
  }

  function onChoiceHeard(heard) {
    var J = Kekun.jeu;
    var game = J.game;
    var listen = J.listen;
    var setClaudia = J.setClaudia;

    if (!J.pendingChoices()) return;
    var cmd = window.Noms.commandOf(heard);
    if (cmd) {
      hideChoices();
      runCommand(cmd);
      return;
    }
    var index = window.Noms.choiceNumber(heard, J.pendingChoices().choices.length);
    if (index === -2) {
      hideChoices();
      setClaudia("ecoute");
      if (game.started) listenTurn();
      return;
    }
    if (index === null) {
      var folded = window.Noms.normalizeName(heard);
      var i;
      for (i = 0; i < J.pendingChoices().choices.length; i++) {
        if (window.Noms.normalizeName(J.pendingChoices().choices[i].name) === folded) index = i;
      }
    }
    if (index === null) {
      listen("choix", onChoiceHeard);
      return;
    }
    choosePerson(index);
  }

  function replayQuestion() {
    var J = Kekun.jeu;
    var clearWho = J.clearWho;
    var game = J.game;
    var hush = J.hush;
    var renderGame = J.renderGame;
    var speak = J.speak;
    var turnPrompt = J.turnPrompt;

    if (!game.started) return;
    clearWho();
    hush();
    renderGame();
    speak(turnPrompt(), function () {
      if (game.started) listenTurn();
    }, "repete-tour");
  }

  function listenPurpose(phase) {
    var J = Kekun.jeu;

    if (phase === "ask-same") return "memes";
    if (phase.indexOf("confirm") !== -1) return "confirm";
    if (phase.indexOf("name") !== -1) return "joueur";
    if (phase.indexOf("type") !== -1) return "type";
    if (phase.indexOf("duree") !== -1) return "type";
    if (phase.indexOf("categorie") !== -1) return "type";
    if (phase.indexOf("niveau") !== -1) return "type";
    if (phase.indexOf("equipes") !== -1) return "type";
    return "nombre";
  }

  function hasPhoneSeat() {
    var J = Kekun.jeu;
    var game = J.game;

    var i;
    for (i = 0; i < game.players.length; i++) if (game.players[i].seat === "phone") return true;
    return false;
  }

  function mineHasTurn() {
    var J = Kekun.jeu;
    var game = J.game;
    var guestOwnsTurn = J.guestOwnsTurn;
    var inviteAmiPossedeTour = J.inviteAmiPossedeTour;
    var siegeDistant = J.siegeDistant;

    if (J.roomRole() === "guest") return guestOwnsTurn();
    if (J.amisRole() === "invite") return inviteAmiPossedeTour();
    var player = game.players[game.turn];
    return !(player && siegeDistant(player) && player.seat === "phone") && !(player && player.seat === "ami");
  }

  function afterArrivalOrDelay(done) {
    var J = Kekun.jeu;
    var $ = J.$;

    var fired = false;
    var cap = window.Config && window.Config.DELAIS && typeof window.Config.DELAIS.arriveeParole === "number"
      ? window.Config.DELAIS.arriveeParole : 1800;
    function once() {
      if (fired) return;
      fired = true;
      var video = $("portrait-video");
      if (video) video.muted = true;
      if (done) done();
    }
    setTimeout(once, cap);
    return once;
  }

  function answerSetup(raw) {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var appliquerDefiAmiAuSetup = J.appliquerDefiAmiAuSetup;
    var hush = J.hush;
    var refuserMemesJoueurs = J.refuserMemesJoueurs;
    var setBubble = J.setBubble;
    var speakStep = J.speakStep;

    if (!J.setup()) return;
    if (J.setup().phase === "ask-same") {
      var jugeMemes = window.Ecoute && window.Ecoute.jugerEntendu
        ? window.Ecoute.jugerEntendu("memes", raw)
        : { action: "ignorer" };
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "memes") {
        accepterMemesJoueurs();
        return;
      }
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "nouveaux") {
        refuserMemesJoueurs();
        return;
      }
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "nombre") {
        refuserMemesJoueurs();
        answerSetup(jugeMemes.texte);
        return;
      }
      speakStep("silence");
      return;
    }
    var noted = J.setup().phase === "ask-count" ? window.Noms.parseSpokenCount(raw) : null;
    hush();
    J.setSetup(window.Noms.applySetup(J.setup(), raw));
    if (noted) setBubble(noted + (noted > 1 ? " joueurs." : " joueur."));
    if (J.setup() && J.setup().phase === "ask-type" && appliquerDefiAmiAuSetup(J.setup())) {
      finishSetup();
      return;
    }
    if (J.setup().phase === "done") finishSetup();
    else speakStep();
  }

  function onSetupHeard(heard) {
    var J = Kekun.jeu;
    var noterAnneeEntendue = J.noterAnneeEntendue;
    var suiteSilenceInscription = J.suiteSilenceInscription;

    if (noterAnneeEntendue(heard)) return;
    if (!J.setup()) return;
    if (!String(heard || "").replace(/\s+/g, " ").trim()) {
      suiteSilenceInscription(listenPurpose(J.setup().phase), onSetupHeard, "");
      return;
    }
    if (J.setup().elimination && typeof J.cancelSetup === "function" &&
        /^(annuler|annule|annulez|j'annule|j’annule|je veux annuler|cancel)$/i.test(
          String(heard).trim().replace(/[.!?]+$/, "").trim())) {
      J.cancelSetup();
      return;
    }
    J.inscription().relances = 0;
    J.inscription().ecouteMs = 0;
    var cmd = window.Noms.commandOf(heard);
    if (window.Defi && window.Defi.estDefi(heard)) {
      lancerDefiDepuisSetup();
      return;
    }
    if (window.Solo && window.Solo.estSolo(heard)) {
      lancerSoloDepuisSetup();
      return;
    }
    if (window.Elimination && window.Elimination.estLancement(heard)) {
      lancerEliminationDepuisSetup();
      return;
    }
    if (window.Equipes && window.Equipes.estLancement(heard)) {
      lancerEquipesDepuisSetup();
      return;
    }
    if (window.VraiFaux && /vrai ou faux|true or false/.test(String(heard || "").toLowerCase())) {
      lancerVraiFauxDepuisSetup();
      return;
    }
    if (cmd && cmd.id !== "ajoute" && cmd.id !== "retire" && cmd.id !== "passe") {
      cmd.brut = heard;
      runCommand(cmd);
      return;
    }
    answerSetup(heard);
  }

  function finishSetup() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;
    var game = J.game;
    var langUi = J.langUi;
    var publishRoom = J.publishRoom;
    var sauverJoueurs = J.sauverJoueurs;
    var showTranscript = J.showTranscript;

    var done = J.setup();
    if (!done) return;
    var type = window.Noms.partyType(done.typeId);
    var kept = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      if (game.players[i].seat === "phone") kept.push(game.players[i]);
    }
    J.setSetup(null);
    game.players = [];
    game.typeId = done && done.typeId ? done.typeId : "";
    game.categorieId = done && done.categorieId ? done.categorieId : "";
    game.niveauId = done && done.niveauId ? done.niveauId : "";
    game.objectifCoop = done && done.objectifCoop === "noms" ? "noms" : (done && done.objectifCoop === "points" ? "points" : "");
    game.nomsEquipes = window.Equipes
      ? [
        window.Equipes.nettoyerNom(done && done.nomsEquipes && done.nomsEquipes[0], langUi(), 0),
        window.Equipes.nettoyerNom(done && done.nomsEquipes && done.nomsEquipes[1], langUi(), 1)
      ]
      : ["Équipe avant", "Équipe arrière"];
    game.derniersEquipe = window.Equipes ? window.Equipes.etatTourVide() : { derniers: [null, null] };
    game.chronoSec = done && done.chronoSec ? done.chronoSec : 15;
    if (J.defiAmiCharge() && J.defiAmiCharge().m === "contre" && J.defiAmiCharge().t) game.chronoSec = J.defiAmiCharge().t;
    game.mode = type && type.scoreMode ? type.scoreMode : "strict";
    if (done) {
      var nomsSetup = done.names.slice();
      if (window.Solo && window.Solo.actif(game.typeId) && nomsSetup.length > 1) nomsSetup = [nomsSetup[0]];
      for (i = 0; i < nomsSetup.length; i++) {
        game.players.push({
          id: game.nextId++,
          name: nomsSetup[i],
          seat: "car",
          connected: true,
          equipe: done && done.affectationEquipes && done.affectationEquipes[i] === 1 ? 1 : 0
        });
      }
      if (window.Solo && window.Solo.actif(game.typeId)) {
        game.players.push({
          id: game.nextId++,
          name: window.Solo.NOM_CLAUDIA,
          seat: "car",
          connected: true,
          cpu: true
        });
      }
    }
    for (i = 0; i < kept.length; i++) game.players.push(kept[i]);
    showTranscript("", false);
    sauverJoueurs(game.players);
    if (J.defiAmiCharge()) {
      J.setDefiAmiPartie(J.defiAmiCharge());
      Stockage.ecrireDefiAmi(J.defiAmiPartie());
    }
    startGame();
    publishRoom();
  }

  function atHome() {
    var J = Kekun.jeu;
    var game = J.game;

    if (J.roomRole() === "guest" || J.pendingJoin()) return false;
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.panneauOuvert === "function" &&
        window.Kekun.ecrans.compte.panneauOuvert()) {
      return false;
    }
    return J.currentTab() === "jeu" && !game.started && !game.finished && !J.setup();
  }

  function lancerDepuisVoix(id) {
    var J = Kekun.jeu;
    var ouvrirMode = J.ouvrirMode;

    var lancer = null;
    if (id === "chaine") lancer = commencer;
    else if (id === "contre") lancer = lancerContre;
    else if (id === "categorie") lancer = lancerCategorie;
    else if (id === "defi") lancer = lancerDefi;
    else if (id === "solo") lancer = lancerSolo;
    else if (id === "elimination") lancer = lancerElimination;
    else if (id === "coop") lancer = lancerCoop;
    else if (id === "equipes") lancer = lancerEquipes;
    else if (id === "vrai-faux") lancer = lancerVraiFaux;
    else if (id !== "defi-ami") return;
    stopListening();
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.accueil &&
        typeof window.Kekun.ecrans.accueil.fermerAutresModes === "function") {
      window.Kekun.ecrans.accueil.fermerAutresModes();
    }
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.noterOrigine === "function") {
      window.Kekun.ecrans.compte.noterOrigine("voix");
    }
    ouvrirMode(id, lancer);
  }

  function texteBulleAccueil() {
    var J = Kekun.jeu;

    return window.Kekun.ecrans.accueil.texteBulleAccueil();
  }

  function annulerMinuteurAccueil() {
    var J = Kekun.jeu;

    if (J.accueilMinuteur()) clearTimeout(J.accueilMinuteur());
    J.setAccueilMinuteur(0);
  }

  function lancerClassiqueDepuisAccueil(raison) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var setBubble = J.setBubble;

    annulerMinuteurAccueil();
    if (!atHome()) return;
    debug("accueil · classique · " + (raison || "silence"));
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.noterOrigine === "function") {
      window.Kekun.ecrans.compte.noterOrigine(raison === "minuterie" ? "minuterie" : "voix");
    }
    stopListening();
    beginNewGame();
    if (J.setup() && J.setup().prompt) setBubble(J.setup().prompt);
  }

  function armerMinuteurAccueil() {
    var J = Kekun.jeu;

    var limite = window.Ecoute && window.Ecoute.ACCUEIL_SILENCE_MS ? window.Ecoute.ACCUEIL_SILENCE_MS : 8000;
    annulerMinuteurAccueil();
    if (!atHome()) return;
    J.setAccueilEcouteDepuis(Date.now());
    J.setAccueilMinuteur(setTimeout(function () {
      var plan;
      J.setAccueilMinuteur(0);
      if (!atHome()) return;
      plan = window.Ecoute && window.Ecoute.planSilenceAccueil
        ? window.Ecoute.planSilenceAccueil({ muetMs: Date.now() - J.accueilEcouteDepuis() })
        : { action: "classique" };
      if (plan.action === "classique") lancerClassiqueDepuisAccueil("minuterie");
    }, limite));
  }

  function onAccueilHeard(heard) {
    var J = Kekun.jeu;
    var debug = J.debug;

    var suite;
    if (!atHome()) return;
    annulerMinuteurAccueil();
    suite = window.Modes && window.Modes.suiteAccueil
      ? window.Modes.suiteAccueil(heard, {
        estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
      })
      : { action: "classique", id: "chaine", raison: "repli", boucle: false };
    if (suite.action === "mode-mois") {
      var mois = window.Themes && window.Themes.lireMoisCourant ? window.Themes.lireMoisCourant() : { mode: "classique" };
      var idMois = window.Themes && window.Themes.modeIdJeu ? window.Themes.modeIdJeu(mois.mode) : "chaine";
      debug("accueil · mode-mois · " + idMois + " · " + String(heard || "").slice(0, 80));
      lancerDepuisVoix(idMois);
      return;
    }
    if (suite.action === "autres-modes") {
      debug("accueil · autres-modes · " + String(heard || "").slice(0, 80));
      if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.accueil &&
          typeof window.Kekun.ecrans.accueil.ouvrirAutresModes === "function") {
        window.Kekun.ecrans.accueil.ouvrirAutresModes();
      }
      ecouterAccueil();
      return;
    }
    if (suite.action === "mode" && suite.id) {
      debug("accueil · mode · " + suite.id + " · " + String(heard || "").slice(0, 80));
      lancerDepuisVoix(suite.id);
      return;
    }
    debug("accueil · classique · " + (suite.raison || "") + " · " + String(heard || "").slice(0, 80));
    lancerClassiqueDepuisAccueil(suite.raison || "nom");
  }

  function ecouterAccueil() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var listen = J.listen;
    var setBubble = J.setBubble;

    if (!atHome()) return;
    setBubble(texteBulleAccueil());
    armerMinuteurAccueil();
    chargerSons();
    listen("accueil", onAccueilHeard);
  }

  function jouerTourClaudia() {
    var J = Kekun.jeu;
    var acceptPlayed = J.acceptPlayed;
    var aleaSolo = J.aleaSolo;
    var announceTurn = J.announceTurn;
    var chargerCategories = J.chargerCategories;
    var chargerSons = J.chargerSons;
    var clearNudges = J.clearNudges;
    var game = J.game;
    var joueurHumainSolo = J.joueurHumainSolo;
    var langUi = J.langUi;
    var listeLocaleSolo = J.listeLocaleSolo;
    var noterTourSolo = J.noterTourSolo;
    var prochainTourIndex = J.prochainTourIndex;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var setClaudia = J.setClaudia;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;
    var tourDeClaudia = J.tourDeClaudia;

    if (!tourDeClaudia() || !window.Solo) return;
    stopListening();
    clearNudges();
    setClaudia("reflechit");
    setBubble(langUi() === "en" ? "My turn…" : "À moi…");
    if (J.soloTimer()) clearTimeout(J.soloTimer());
    J.setSoloTimer(setTimeout(function () {
      J.setSoloTimer(0);
      if (!game.started || !tourDeClaudia()) return;
      var pret = chargerSons();
      var cats = game.categorieId ? chargerCategories() : Promise.resolve(J.categoriesTable());
      Promise.all([pret, cats]).then(function () {
        if (!game.started || !tourDeClaudia()) return;
        var verdict = window.Solo.repondre({
          liste: listeLocaleSolo(),
          lettre: game.required,
          niveauId: game.niveauId || "moyen",
          categorieId: game.categorieId || "",
          counts: game.counts,
          table: J.categoriesTable(),
          Noms: window.Noms,
          Categorie: window.Categorie,
          alea: aleaSolo
        });
        var claudia = game.players[game.turn];
        var humain = joueurHumainSolo();
        if (!verdict.ok) {
          var phrase = window.Solo.phraseEchec(langUi(), aleaSolo);
          if (humain) game.scores[humain.id] = (game.scores[humain.id] || 0) + window.Solo.BONUS_ECHEC;
          game.turn = prochainTourIndex(game.turn);
          var finiEchec = noterTourSolo(claudia);
          setGameMsg(phrase, "ok");
          setBubble(phrase);
          saveGame();
          renderGame();
          speak(phrase, function () {
            if (finiEchec) endGame();
            else if (game.started) announceTurn();
          }, "solo-echec");
          return;
        }
        var info = window.Noms.chainInfo(verdict.nom);
        if (!info) {
          announceTurn();
          return;
        }
        acceptPlayed(verdict.nom, info, {
          name: verdict.nom,
          description: verdict.desc || "",
          sitelinks: verdict.p || 0,
          source: "local"
        }, claudia);
      });
    }, window.Solo.PAUSE_MS));
  }

  function revelerVraiFaux(decision) {
    var J = Kekun.jeu;
    var etatVf = J.etatVf;
    var game = J.game;
    var langUi = J.langUi;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;
    var vraiFauxActif = J.vraiFauxActif;

    var vf = etatVf();
    var q = vf.question;
    var player = scoringPlayer();
    var ok, phrase;
    if (!game.started || !vraiFauxActif() || !q || vf.phase !== "question") return;
    if (decision !== "vrai" && decision !== "faux") return;
    ok = window.VraiFaux.bonneReponse(q, decision);
    if (ok && player) game.scores[player.id] = (game.scores[player.id] || 0) + 1;
    vf.phase = "revele";
    vf.revelation = window.VraiFaux.revelation(q, langUi());
    vf.saisiePiege = false;
    phrase = (ok
      ? (langUi() === "en" ? "Correct. " : "Bonne réponse. ")
      : (langUi() === "en" ? "Wrong. " : "Mauvaise réponse. ")) + vf.revelation;
    game.history.push({
      playerId: player ? player.id : 0,
      playerName: player ? player.name : "",
      name: q.nom,
      letter: "",
      kind: q.vrai ? "vrai" : "faux",
      source: q.nom,
      points: ok ? 1 : 0
    });
    vf.toursFaits = (vf.toursFaits || 0) + 1;
    game.toursFaits = vf.toursFaits;
    saveGame();
    renderGame();
    setBubble(phrase);
    setGameMsg(phrase, ok ? "ok" : "bad");
    speak(phrase, function () {}, "vf-revele");
  }

  function proposerPiegeVf(nom) {
    var J = Kekun.jeu;
    var announceTurn = J.announceTurn;
    var etatVf = J.etatVf;
    var game = J.game;
    var langUi = J.langUi;
    var optionsVraiFaux = J.optionsVraiFaux;
    var prochainTourIndex = J.prochainTourIndex;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setGameMsg = J.setGameMsg;
    var vraiFauxActif = J.vraiFauxActif;

    var vf = etatVf();
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    var question;
    if (!game.started || !vraiFauxActif() || vf.phase !== "question") return;
    if (!propre) {
      setGameMsg(langUi() === "en" ? "Say or type a name." : "Dis ou tape un nom.", "bad");
      return;
    }
    question = window.VraiFaux.questionDepuisPiege(propre, optionsVraiFaux());
    vf.question = question;
    vf.saisiePiege = false;
    vf.phase = "question";
    game.turn = prochainTourIndex(game.turn);
    J.setSpeakerIndex(null);
    saveGame();
    renderGame();
    announceTurn();
  }

  function suiteVraiFaux() {
    var J = Kekun.jeu;
    var announceTurn = J.announceTurn;
    var etatVf = J.etatVf;
    var game = J.game;
    var preparerQuestionVf = J.preparerQuestionVf;
    var prochainTourIndex = J.prochainTourIndex;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var vraiFauxActif = J.vraiFauxActif;

    var vf = etatVf();
    if (!game.started || !vraiFauxActif()) return;
    if (window.VraiFaux.partieFinie(vf.toursFaits, game.players.length)) {
      endGame();
      return;
    }
    vf.question = null;
    vf.phase = "question";
    game.turn = prochainTourIndex(game.turn);
    J.setSpeakerIndex(null);
    preparerQuestionVf();
    saveGame();
    renderGame();
    announceTurn();
  }

  function sortirJoueur(motif, prefixe) {
    var J = Kekun.jeu;
    var announceTurn = J.announceTurn;
    var eliminationActif = J.eliminationActif;
    var game = J.game;
    var langUi = J.langUi;
    var publishRoom = J.publishRoom;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;

    if (!eliminationActif() || !game.started || !window.Elimination) return;
    var player = game.players[game.turn];
    if (!player) return;
    player.elimine = true;
    player.erreursSuite = 0;
    game.ordreElimination = game.ordreElimination || [];
    if (game.ordreElimination.indexOf(player.id) === -1) game.ordreElimination.push(player.id);
    J.setSpeakerIndex(null);
    var fini = window.Elimination.partieFinie(game.players);
    var suivant = fini ? null : game.players[window.Elimination.prochainIndex(game.players, game.turn)];
    if (!fini && suivant) game.turn = game.players.indexOf(suivant);
    var phrase = window.Elimination.annonceElimination(
      player.name,
      suivant ? suivant.name : "",
      game.required,
      langUi()
    );
    if (prefixe) phrase = prefixe + " " + phrase;
    setGameMsg(phrase, fini ? "ok" : "bad");
    setBubble(phrase);
    saveGame();
    renderGame();
    publishRoom();
    if (fini) {
      speak(phrase, function () { endGame(); }, "elim-fin");
      return;
    }
    speak(phrase, function () {
      if (game.started) announceTurn();
    }, "elim-tour");
  }

  function tempsEcoule() {
    var J = Kekun.jeu;
    var announceTurn = J.announceTurn;
    var arreterChrono = J.arreterChrono;
    var avancerTour = J.avancerTour;
    var chronoActif = J.chronoActif;
    var eliminationActif = J.eliminationActif;
    var game = J.game;
    var noterTourFait = J.noterTourFait;
    var passerAuSuivant = J.passerAuSuivant;
    var publishRoom = J.publishRoom;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;

    if (!chronoActif()) return;
    arreterChrono();
    J.setChronoEtat(window.Chrono.geler(J.chronoEtat() || window.Chrono.creer({ duree: game.chronoSec }), Date.now()));
    signalFinChrono();
    var phrase = window.Phrases ? window.Phrases.t("chronoUp") : "Temps écoulé.";
    setGameMsg(phrase, "bad");
    setBubble(phrase);
    avancerTour("temps");
    if (eliminationActif()) {
      sortirJoueur("temps", phrase);
      return;
    }
    passerAuSuivant();
    J.setSpeakerIndex(null);
    var fini = noterTourFait();
    saveGame();
    renderGame();
    publishRoom();
    if (fini) {
      speak(phrase, function () { endGame(); }, "chrono-fin");
      return;
    }
    speak(phrase, function () {
      if (game.started) announceTurn();
    }, "chrono-fin");
  }

  function ticChrono() {
    var J = Kekun.jeu;
    var RecognitionCtor = J.RecognitionCtor;
    var chronoActif = J.chronoActif;
    var game = J.game;
    var peindreChrono = J.peindreChrono;
    var searchingNow = J.searchingNow;
    var speak = J.speak;

    var vu, i;
    if (!chronoActif() || !J.chronoEtat()) return;
    if (J.userPaused() || searchingNow() || J.pendingQui() || J.speakingNow()) {
      if (J.chronoEtat().etat === "marche" || J.chronoEtat().etat === "grace") {
        J.setChronoEtat(window.Chrono.pause(J.chronoEtat(), Date.now()));
      }
      peindreChrono();
      return;
    }
    if (J.chronoEtat().etat === "pause" || J.chronoEtat().etat === "pause-grace") {
      J.setChronoEtat(window.Chrono.reprendre(J.chronoEtat(), Date.now()));
    }
    vu = window.Chrono.tick(J.chronoEtat(), Date.now());
    J.setChronoEtat(vu.chrono);
    peindreChrono();
    for (i = 0; i < vu.evenements.length; i++) {
      if (vu.evenements[i] === "cinq") {
        var alerte = window.Phrases ? window.Phrases.t("chronoLeft") : "Il te reste cinq secondes.";
        J.setChronoEtat(window.Chrono.pause(J.chronoEtat(), Date.now()));
        speak(alerte, function () {
          if (!game.started || !chronoActif()) return;
          J.setChronoEtat(window.Chrono.reprendre(J.chronoEtat(), Date.now()));
          if (RecognitionCtor()) listenTurn();
        }, "chrono-cinq");
        return;
      }
      if (vu.evenements[i] === "temps") {
        tempsEcoule();
        return;
      }
    }
  }

  function signalFinChrono() {
    var J = Kekun.jeu;

    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx, osc, gain, maintenant;
    if (!AC) return;
    ctx = J.audioCtxUnlock();
    if (!ctx) {
      try { ctx = new AC(); J.setAudioCtxUnlock(ctx); } catch (error) { return; }
    }
    if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    maintenant = ctx.currentTime;
    osc = ctx.createOscillator();
    gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 523;
    gain.gain.setValueAtTime(0.0001, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.04, maintenant + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, maintenant + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(maintenant);
    osc.stop(maintenant + 0.32);
  }

  function startGame() {
    var J = Kekun.jeu;
    var $ = J.$;
    var announceTurn = J.announceTurn;
    var appliquerLettreDefiAmi = J.appliquerLettreDefiAmi;
    var arreterChrono = J.arreterChrono;
    var cacherConfirmCategorie = J.cacherConfirmCategorie;
    var chargerCategories = J.chargerCategories;
    var chargerSons = J.chargerSons;
    var clearWho = J.clearWho;
    var coopActif = J.coopActif;
    var defiActif = J.defiActif;
    var defiDuJour = J.defiDuJour;
    var eliminationActif = J.eliminationActif;
    var equipesActif = J.equipesActif;
    var game = J.game;
    var hidePerson = J.hidePerson;
    var langUi = J.langUi;
    var lireEtatDefi = J.lireEtatDefi;
    var noterRelaisKo = J.noterRelaisKo;
    var panneRelais = J.panneRelais;
    var peindreBarreAmis = J.peindreBarreAmis;
    var playPortraitClip = J.playPortraitClip;
    var preparerQuestionVf = J.preparerQuestionVf;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var sensInverseOn = J.sensInverseOn;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var setSetupMsg = J.setSetupMsg;
    var showTranscript = J.showTranscript;
    var soloActif = J.soloActif;
    var speak = J.speak;
    var vraiFauxActif = J.vraiFauxActif;

    if (game.players.length < 1) return;
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.exigerPourPartie === "function" &&
        !window.Kekun.ecrans.compte.exigerPourPartie({
          solo: !!(window.Solo && window.Solo.actif(game.typeId)),
          suite: startGame
        })) {
      return;
    }
    J.setDernierTour(null);
    if (!game.mode) game.mode = "strict";
    game.finished = false;
    game.started = true;
    if (panneRelais) {
      panneRelais.nouvellePartie();
      if (typeof navigator !== "undefined" && navigator.onLine === false) noterRelaisKo("/valider");
      else if (panneRelais.etat().local) noterRelaisKo("/valider");
    }
    game.turn = 0;
    game.required = null;
    game.last = null;
    game.counts = {};
    game.history = [];
    game.scores = {};
    game.celebrated = {};
    game.toursFaits = 0;
    game.defiErreurs = 0;
    game.defiPasses = 0;
    game.defiDoitFinir = false;
    game.defiCompte = false;
    game.soloPasses = 0;
    game.soloToursJoueur = 0;
    game.soloToursClaudia = 0;
    game.ordreElimination = [];
    game.elimDoitSortir = false;
    game.coopErreurs = 0;
    game.coopTrouves = {};
    game.coopBonusDonne = false;
    game.coopVictoire = false;
    game.coopDoitFinir = false;
    game.derniersEquipe = window.Equipes ? window.Equipes.etatTourVide() : { derniers: [null, null] };
    game.sens = 1;
    game.sensInverse = sensInverseOn();
    game.vote = window.Vote ? window.Vote.etatVide() : null;
    game.vf = window.VraiFaux ? window.VraiFaux.etatVide() : null;
    J.setGuestVote("");
    if (equipesActif() && window.Equipes) {
      game.turn = window.Equipes.premierIndex(game.players, 1);
    }
    if (J.soloTimer()) {
      clearTimeout(J.soloTimer());
      J.setSoloTimer(0);
    }
    if (defiActif()) {
      var defiStart = defiDuJour();
      var etatDefi = lireEtatDefi();
      game.defiNumero = defiStart ? defiStart.numero : 1;
      game.defiJour = defiStart ? defiStart.jour : "";
      game.defiLettre = defiStart ? defiStart.lettre : "A";
      game.defiCategorie = defiStart ? defiStart.categorie : null;
      game.required = game.defiLettre;
      if (J.defiAmiPartie() && J.defiAmiPartie().l) {
        game.defiLettre = J.defiAmiPartie().l;
        game.required = J.defiAmiPartie().l;
      }
      game.defiRejeu = !!(window.Defi && window.Defi.dejaCompte(etatDefi, game.defiJour));
      game.defiSerie = window.Defi && window.Defi.serieAffichee ? window.Defi.serieAffichee(etatDefi, game.defiJour) : 0;
    } else {
      game.defiNumero = 0;
      game.defiJour = "";
      game.defiLettre = "";
      game.defiCategorie = null;
      game.defiRejeu = false;
      game.defiSerie = 0;
    }
    if (!(window.Categorie && window.Categorie.actif(game.typeId)) && !soloActif()) game.categorieId = "";
    if (!soloActif()) game.niveauId = "";
    if (window.Categorie && window.Categorie.actif(game.typeId)) chargerCategories();
    if (soloActif()) {
      chargerSons();
      if (game.categorieId) chargerCategories();
    }
    cacherConfirmCategorie();
    if (!game.chronoSec) game.chronoSec = 15;
    if (eliminationActif()) game.chronoSec = window.Elimination ? window.Elimination.DUREE : 15;
    if (!coopActif()) game.objectifCoop = game.objectifCoop || "";
    if (vraiFauxActif()) chargerSons();
    appliquerLettreDefiAmi();
    for (var ei = 0; ei < game.players.length; ei++) {
      game.players[ei].elimine = false;
      game.players[ei].erreursSuite = 0;
    }
    arreterChrono();
    J.setChronoEtat(null);
    J.setChronoGeleMs(null);
    for (var i = 0; i < game.players.length; i++) game.scores[game.players[i].id] = 0;
    setSetupMsg("");
    setGameMsg("", "");
    saveGame();
    renderGame();
    peindreBarreAmis();
    if ($("celebrity")) $("celebrity").value = "";
    showTranscript("", false);
    J.setPersonToken(J.personToken() + 1);
    J.setSpeakerIndex(null);
    clearWho();
    hidePerson();
    J.setPortraitHere(false);
    playPortraitClip("arrivee", true, afterArrivalOrDelay(function () {
      J.setPortraitHere(true);
      if (!game.started) return;
      if (defiActif()) {
        var dit = window.Defi.annonce({
          numero: game.defiNumero,
          lettre: game.defiLettre || game.required
        }, window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr");
        if (game.defiRejeu) {
          dit += " " + (window.Phrases ? window.Phrases.t("dailyReplay") : "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.");
        }
        setBubble(dit);
        speak(dit, function () {
          if (game.started) announceTurn();
        }, "defi-annonce");
        return;
      }
      if (coopActif() && window.Coop) {
        var ditCoop = window.Coop.annonceDebut(game.objectifCoop, window.Coop.objectifPour(game.players, game.objectifCoop), langUi());
        setBubble(ditCoop);
        speak(ditCoop, function () {
          if (game.started) announceTurn();
        }, "coop-annonce");
        return;
      }
      if (equipesActif() && window.Equipes) {
        var ditEq = langUi() === "en" ? "Team mode. Turns alternate." : "Mode équipes. Les tours alternent.";
        setBubble(ditEq);
        speak(ditEq, function () {
          if (game.started) announceTurn();
        }, "equipes-annonce");
        return;
      }
      if (vraiFauxActif()) {
        chargerSons().then(function () {
          if (!game.started) return;
          preparerQuestionVf();
          announceTurn();
        });
        return;
      }
      announceTurn();
    }));
  }

  function endGame() {
    var J = Kekun.jeu;
    var arreterChrono = J.arreterChrono;
    var cacherConfirmationFin = J.cacherConfirmationFin;
    var claudiaOn = J.claudiaOn;
    var clearWho = J.clearWho;
    var compteSerieDefiAmi = J.compteSerieDefiAmi;
    var coopActif = J.coopActif;
    var debug = J.debug;
    var defiActif = J.defiActif;
    var eliminationActif = J.eliminationActif;
    var enregistrerDefiFin = J.enregistrerDefiFin;
    var enregistrerProfilsFin = J.enregistrerProfilsFin;
    var equipesActif = J.equipesActif;
    var game = J.game;
    var hidePerson = J.hidePerson;
    var hush = J.hush;
    var langUi = J.langUi;
    var montrerPanneRelais = J.montrerPanneRelais;
    var oublierExtraits = J.oublierExtraits;
    var ouvrirVoteFin = J.ouvrirVoteFin;
    var panneRelais = J.panneRelais;
    var playPortraitClip = J.playPortraitClip;
    var posterJournal = J.posterJournal;
    var posterRapport = J.posterRapport;
    var publishRoom = J.publishRoom;
    var renderGame = J.renderGame;
    var saveGame = J.saveGame;
    var setBubble = J.setBubble;
    var setClaudia = J.setClaudia;
    var setGameMsg = J.setGameMsg;
    var showPortraitAway = J.showPortraitAway;
    var showTranscript = J.showTranscript;
    var soloActif = J.soloActif;
    var speak = J.speak;
    var totalPointsDefi = J.totalPointsDefi;

    if (!game.started || !game.players.length) return;
    J.setDernierTour(null);
    cacherConfirmationFin();
    hush();
    arreterChrono();
    J.setChronoEtat(null);
    game.started = false;
    game.finished = true;
    var rows = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    var speech = window.Noms.annonceClassement ? window.Noms.annonceClassement(rows) : window.Noms.rankingSpeech(rows);
    if (defiActif() && window.Partage && window.Partage.texteDefi) {
      speech = window.Partage.texteDefi({
        lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        numero: game.defiNumero,
        points: totalPointsDefi(),
        noms: game.history ? game.history.length : 0,
        erreurs: game.defiErreurs || 0
      });
    }
    if (soloActif() && window.Solo) {
      var scoresFin = window.Solo.scoresSolo(rows);
      speech = window.Solo.textePartage({
        lang: langUi(),
        pointsJoueur: scoresFin.joueur,
        pointsClaudia: scoresFin.claudia,
        niveauId: game.niveauId
      });
    }
    if (eliminationActif() && window.Elimination) {
      speech = window.Elimination.textePartage({
        lang: langUi(),
        joueurs: game.players,
        noms: game.history ? game.history.length : 0,
        survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
        survie: window.Elimination.survie(game.players),
        sansPrenoms: false
      });
    }
    if (coopActif() && window.Coop) {
      speech = window.Coop.textePartage({
        lang: langUi(),
        points: window.Coop.totalEquipe(game.scores, game.players),
        noms: game.history ? game.history.length : 0,
        objectif: game.objectifCoop,
        victoire: !!game.coopVictoire
      });
    }
    if (equipesActif() && window.Equipes) {
      var totSpeech = window.Equipes.totaux(game.scores, game.players);
      speech = window.Equipes.textePartage({
        lang: langUi(),
        nomsEquipes: game.nomsEquipes,
        total0: totSpeech[0],
        total1: totSpeech[1]
      });
    }
    debug("partie · classement · " + speech);
    setGameMsg(speech, "ok");
    showTranscript("", false);
    J.setPersonToken(J.personToken() + 1);
    clearWho();
    hidePerson();
    saveGame();
    enregistrerProfilsFin();
    if (defiActif() && compteSerieDefiAmi()) enregistrerDefiFin();
    ouvrirVoteFin();
    saveGame();
    renderGame();
    publishRoom();
    setClaudia("content");
    setBubble(speech);
    playPortraitClip("depart", false, function () { showPortraitAway(); });
    if (claudiaOn()) speak(speech, function () {}, "fin");
    if (window.Config && window.Config.NTFY && J.tracesCompletes()) {
      J.setTracesNouvelles(true);
      J.setDernierEnvoiTraces(Date.now());
      posterRapport([]);
    }
    posterJournal(true, false);
    oublierExtraits();
    if (panneRelais) panneRelais.finPartie();
    montrerPanneRelais(false);
  }

  function lancerContre() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · contre-la-montre");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        contre: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().contre = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerCategorie() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · catégorie imposée");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        categorie: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().categorie = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerDefi() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · défi du jour");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        defi: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().defi = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerSolo() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · solo contre Claudia");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        solo: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().solo = true;
      J.setup().count = 1;
      J.setup().phase = "ask-name";
      J.setup().prompt = window.Noms.applySetup(window.Noms.blankSetup(), "1").prompt;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerSoloDepuisSetup() {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var speakStep = J.speakStep;

    if (!J.setup()) {
      lancerSolo();
      return;
    }
    J.setup().solo = true;
    if (J.setup().phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (J.setup().names && J.setup().names.length) {
      J.setup().names = [J.setup().names[0]];
      J.setup().count = 1;
      J.setup().typeId = "solo";
      J.setup().phase = "ask-niveau";
      J.setup().prompt = window.Noms.niveauQuestion ? window.Noms.niveauQuestion() : "Quel niveau? Facile, moyen ou difficile.";
      speakStep();
      return;
    }
    J.setup().count = 1;
    J.setup().phase = "ask-name";
    J.setup().prompt = window.Noms.applySetup(window.Noms.blankSetup(), "1").prompt;
    speakStep();
  }

  function direAide() {
    var J = Kekun.jeu;
    var categorieActif = J.categorieActif;
    var coopActif = J.coopActif;
    var game = J.game;
    var langUi = J.langUi;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var soloCategorieActif = J.soloCategorieActif;
    var speak = J.speak;

    if (!game.started || !window.Coop) return;
    if (!coopActif()) {
      listenTurn();
      return;
    }
    var cat = "";
    if ((categorieActif() || soloCategorieActif()) && game.categorieId && window.Categorie) {
      cat = window.Categorie.libelle(game.categorieId, langUi());
    }
    var phrase = window.Coop.phraseAide(game.required, cat, langUi());
    setBubble(phrase);
    setGameMsg(phrase, "ok");
    speak(phrase, function () {
      if (game.started) listenTurn();
    }, "aide");
  }

  function lancerEquipes() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · équipes");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        equipes: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().equipes = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerVraiFaux() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · vrai ou faux nom");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        vraiFaux: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().vraiFaux = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerVraiFauxDepuisSetup() {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var speakStep = J.speakStep;

    if (!J.setup()) {
      lancerVraiFaux();
      return;
    }
    J.setup().vraiFaux = true;
    if (J.setup().phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (J.setup().names && J.setup().count && J.setup().names.length >= J.setup().count) {
      J.setup().typeId = "vrai-faux";
      J.setup().phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function lancerEquipesDepuisSetup() {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var langUi = J.langUi;
    var speakStep = J.speakStep;

    if (!J.setup()) {
      lancerEquipes();
      return;
    }
    J.setup().equipes = true;
    if (J.setup().phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (J.setup().names && J.setup().count && J.setup().names.length >= J.setup().count) {
      if (J.setup().names.length < 2) {
        J.setup().prompt = window.Equipes ? window.Equipes.questionMinimum(langUi()) : "Le mode équipes demande au moins deux joueurs.";
        speakStep();
        return;
      }
      J.setup().typeId = "equipes";
      J.setup().nomsEquipes = window.Equipes ? window.Equipes.nomsDefaut(langUi()) : ["Équipe avant", "Équipe arrière"];
      J.setup().affectationEquipes = window.Equipes ? window.Equipes.repartirAlternance(J.setup().names) : [];
      J.setup().phase = "ask-equipes";
      J.setup().prompt = window.Equipes ? window.Equipes.questionConfig(langUi()) : "Équipes : touche un joueur.";
      speakStep();
      return;
    }
    speakStep();
  }

  function lancerCoop() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · coopératif");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        coop: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().coop = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerElimination() {
    var J = Kekun.jeu;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var oublierDefiAmiLance = J.oublierDefiAmiLance;
    var planMusique = J.planMusique;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    debug("démarrage · élimination");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({
        phase: "ask-same",
        names: anciens,
        elimination: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      });
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().elimination = true;
    }
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerEliminationDepuisSetup() {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var speakStep = J.speakStep;

    if (!J.setup()) {
      lancerElimination();
      return;
    }
    J.setup().elimination = true;
    if (J.setup().phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (J.setup().names && J.setup().count && J.setup().names.length >= J.setup().count) {
      J.setup().typeId = "elimination";
      J.setup().phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function lancerDefiDepuisSetup() {
    var J = Kekun.jeu;
    var accepterMemesJoueurs = J.accepterMemesJoueurs;
    var speakStep = J.speakStep;

    if (!J.setup()) {
      lancerDefi();
      return;
    }
    J.setup().defi = true;
    if (J.setup().phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (J.setup().names && J.setup().count && J.setup().names.length >= J.setup().count) {
      J.setup().typeId = "defi";
      J.setup().phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function commencer() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;
    var debug = J.debug;
    var planMusique = J.planMusique;
    var posterJournal = J.posterJournal;
    var speak = J.speak;

    debug("démarrage · bouton Commencer");
    debug("accueil · bouton commencer");
    posterJournal(false, false);
    unlockAudio();
    planMusique("commencer");
    var plan = window.Ecoute && window.Ecoute.planAccueil ? window.Ecoute.planAccueil({ deja: J.explicationDite() }) : { parler: !J.explicationDite(), demarrer: true };
    if (!plan.parler) {
      beginNewGame();
      return;
    }
    J.setExplicationDite(true);
    Stockage.ecrireExplication();
    var courte = window.Phrases ? window.Phrases.t("cestParti") : "C'est parti !";
    speak(courte, function () {
      beginNewGame();
    }, "depart");
  }

  function beginNewGame() {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var game = J.game;
    var hush = J.hush;
    var lireJoueursSauves = J.lireJoueursSauves;
    var preparerParole = J.preparerParole;
    var setSetupMsg = J.setSetupMsg;
    var speakStep = J.speakStep;

    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.exigerPourPartie === "function" &&
        !window.Kekun.ecrans.compte.exigerPourPartie({ suite: beginNewGame })) {
      return;
    }
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    unlockAudio();
    hush();
    chargerSons();
    J.setInscription({ voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 });
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      J.setSetup({ phase: "ask-same", names: anciens, chaine: true, prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en") });
      debug("démarrage · mêmes joueurs proposés · " + anciens.join(", "));
    } else {
      J.setSetup(window.Noms.blankSetup());
      J.setup().chaine = true;
    }
    J.setDefiAmiCharge(null);
    J.setDefiAmiPartie(null);
    Stockage.oublierDefiAmi();
    preparerParole(J.setup().prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    if ($("enroll-input")) $("enroll-input").value = "";
    speakStep();
  }

  function setHearStatus(text) {
    var J = Kekun.jeu;
    var showTranscript = J.showTranscript;

    showTranscript(text, false);
  }

  function logHeard(purpose, text) {
    var J = Kekun.jeu;
    var log = J.log;

    var bit = String(text || "").replace(/\s+/g, " ").trim();
    if (bit.length > 90) bit = bit.slice(0, 87) + "…";
    log("ENTENDU " + purpose + " · " + bit);
  }

  function showVoiceFallback() {
    var J = Kekun.jeu;
    var renderGame = J.renderGame;
    var renderVoiceBanner = J.renderVoiceBanner;

    renderVoiceBanner();
    renderGame();
  }

  function unlockAudio() {
    var J = Kekun.jeu;
    var debug = J.debug;
    var pickVoice = J.pickVoice;

    if (J.audioUnlocked()) return;
    J.setAudioUnlocked(true);
    debug("audio débloqué");
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!J.audioCtxUnlock()) J.setAudioCtxUnlock(new AC());
        if (J.audioCtxUnlock().state === "suspended" && J.audioCtxUnlock().resume) J.audioCtxUnlock().resume();
        var osc = J.audioCtxUnlock().createOscillator();
        var gain = J.audioCtxUnlock().createGain();
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(J.audioCtxUnlock().destination);
        osc.start(0);
        osc.stop(J.audioCtxUnlock().currentTime + 0.02);
      }
    } catch (error) {}
    try {
      if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
    } catch (error) {}
    pickVoice();
  }

  function montrerMicro(code) {
    var J = Kekun.jeu;
    var $ = J.$;
    var paintMic = J.paintMic;
    var speechErrorText = J.speechErrorText;

    var lang = window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
    var texte = window.Ecoute && window.Ecoute.texteMicro ? window.Ecoute.texteMicro(code, lang) : speechErrorText(code);
    var node = $("voice-state");
    if (node) {
      node.hidden = !texte;
      node.className = "voice-state";
      node.textContent = texte || "";
    }
    var btn = $("btn-reessayer");
    if (btn) btn.hidden = !texte;
    if (texte) paintMic("neutre");
  }

  function cacherMicro() {
    var J = Kekun.jeu;
    var $ = J.$;

    var btn = $("btn-reessayer");
    if (btn) btn.hidden = true;
  }

  Kekun.ecouteTour.tour = {
    stopListening: stopListening,
    pauseProbeForSpeech: pauseProbeForSpeech,
    listenTurn: listenTurn,
    onTurnHeard: onTurnHeard,
    takeTurnUtterance: takeTurnUtterance,
    lireUtterance: lireUtterance,
    startQui: startQui,
    onQuiHeard: onQuiHeard,
    remoteTurn: remoteTurn,
    holdHostMic: holdHostMic,
    askGrok: askGrok,
    confirmStrongChoice: confirmStrongChoice,
    showGrokChoices: showGrokChoices,
    essayerNom: essayerNom,
    speculerNom: speculerNom,
    rejectEcho: rejectEcho,
    noterEchecRelais: noterEchecRelais,
    runCommand: runCommand,
    demanderConfirmation: demanderConfirmation,
    onConfirmHeard: onConfirmHeard,
    passTurn: passTurn,
    mettreEnPause: mettreEnPause,
    onPauseHeard: onPauseHeard,
    reprendreJeu: reprendreJeu,
    scoringPlayer: scoringPlayer,
    chooseSpeaker: chooseSpeaker,
    hideSearch: hideSearch,
    armSearch: armSearch,
    hideChoices: hideChoices,
    showChoices: showChoices,
    choosePerson: choosePerson,
    onChoiceHeard: onChoiceHeard,
    replayQuestion: replayQuestion,
    listenPurpose: listenPurpose,
    hasPhoneSeat: hasPhoneSeat,
    mineHasTurn: mineHasTurn,
    afterArrivalOrDelay: afterArrivalOrDelay,
    answerSetup: answerSetup,
    onSetupHeard: onSetupHeard,
    finishSetup: finishSetup,
    atHome: atHome,
    lancerDepuisVoix: lancerDepuisVoix,
    texteBulleAccueil: texteBulleAccueil,
    annulerMinuteurAccueil: annulerMinuteurAccueil,
    lancerClassiqueDepuisAccueil: lancerClassiqueDepuisAccueil,
    armerMinuteurAccueil: armerMinuteurAccueil,
    onAccueilHeard: onAccueilHeard,
    ecouterAccueil: ecouterAccueil,
    jouerTourClaudia: jouerTourClaudia,
    revelerVraiFaux: revelerVraiFaux,
    proposerPiegeVf: proposerPiegeVf,
    suiteVraiFaux: suiteVraiFaux,
    sortirJoueur: sortirJoueur,
    tempsEcoule: tempsEcoule,
    ticChrono: ticChrono,
    signalFinChrono: signalFinChrono,
    startGame: startGame,
    endGame: endGame,
    lancerContre: lancerContre,
    lancerCategorie: lancerCategorie,
    lancerDefi: lancerDefi,
    lancerSolo: lancerSolo,
    lancerSoloDepuisSetup: lancerSoloDepuisSetup,
    direAide: direAide,
    lancerEquipes: lancerEquipes,
    lancerVraiFaux: lancerVraiFaux,
    lancerVraiFauxDepuisSetup: lancerVraiFauxDepuisSetup,
    lancerEquipesDepuisSetup: lancerEquipesDepuisSetup,
    lancerCoop: lancerCoop,
    lancerElimination: lancerElimination,
    lancerEliminationDepuisSetup: lancerEliminationDepuisSetup,
    lancerDefiDepuisSetup: lancerDefiDepuisSetup,
    commencer: commencer,
    beginNewGame: beginNewGame,
    setHearStatus: setHearStatus,
    logHeard: logHeard,
    showVoiceFallback: showVoiceFallback,
    unlockAudio: unlockAudio,
    montrerMicro: montrerMicro,
    cacherMicro: cacherMicro
  };
})(typeof window !== "undefined" ? window : this);

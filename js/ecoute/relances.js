/* Relances, silence et minuteurs. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecouteTour = Kekun.ecouteTour || {};

  function retryTurn(sentence) {
    var J = Kekun.jeu;
    var endGame = J.endGame;
    var game = J.game;
    var listenTurn = J.listenTurn;
    var pauseChrono = J.pauseChrono;
    var playPortraitClip = J.playPortraitClip;
    var setClaudia = J.setClaudia;
    var sortirJoueur = J.sortirJoueur;
    var speak = J.speak;

    if (J.portraitHere()) playPortraitClip("refus", true, null);
    setClaudia("decu");
    var hero = document.querySelector(".claudia-hero");
    if (hero) {
      hero.classList.remove("is-shake");
      void hero.offsetWidth;
      hero.classList.add("is-shake");
    }
    pauseChrono();
    speak(sentence, function () {
      if (game.defiDoitFinir) {
        game.defiDoitFinir = false;
        endGame();
        return;
      }
      if (game.elimDoitSortir) {
        game.elimDoitSortir = false;
        sortirJoueur("erreur");
        return;
      }
      if (game.coopDoitFinir) {
        game.coopDoitFinir = false;
        endGame();
        return;
      }
      if (game.started) listenTurn();
    }, "refus");
  }

  function clearNudges() {
    var J = Kekun.jeu;

    var i;
    for (i = 0; i < J.nudgeTimers().length; i++) clearTimeout(J.nudgeTimers()[i]);
    J.setNudgeTimers([]);
  }

  function searchingNow() {
    var J = Kekun.jeu;
    var $ = J.$;

    var pill = $("search-pill");
    return !!((pill && !pill.hidden) || J.pendingQui());
  }

  /* Silence : la première fin de délai relance le joueur ; si aucun nom
     n'arrive avant la fin du délai suivant (même tour, même nombre de noms),
     c'est une passe, avec le coût de « Je passe » dans le mode en cours.
     Les modes au chrono (contre-la-montre, élimination) gardent leur chrono. */
  function armNudges() {
    var J = Kekun.jeu;
    var claudiaOn = J.claudiaOn;
    var debug = J.debug;
    var game = J.game;
    var guestOwnsTurn = J.guestOwnsTurn;
    var speechOutputBusy = J.speechOutputBusy;

    clearNudges();
    if (!game.started || !claudiaOn() || !window.Claudia || !window.Salon) return;
    if (!window.Salon.nudgeHere(J.roomRole(), guestOwnsTurn())) return;
    if (J.roomRole() === "guest") return;
    var d = window.Config && window.Config.DELAIS ? window.Config.DELAIS : {};
    var delai = window.Noms.delaiTour(game.history ? game.history.length : 0, {
      base: d.attenteBase,
      pas: d.attentePas,
      plafond: d.attentePlafond
    });
    var turnAt = game.turn;
    debug("relance · armée · dans " + delai + " ms");
    function programmer(attente, essai) {
      J.nudgeTimers().push(setTimeout(function () {
        if (!game.started || game.turn !== turnAt) {
          debug("relance · annulée · tour changé");
          return;
        }
        if (J.userPaused()) {
          debug("relance · annulée · pause");
          return;
        }
        var maintenant = Date.now();
        var enParole = !!(J.enregistrement() && J.enregistrement().parle);
        var planRel = window.Ecoute && window.Ecoute.planRelance ? window.Ecoute.planRelance({
          priseOuverte: enParole,
          parle: enParole,
          recording: enParole,
          attente: !!(J.enregistrement() && !J.enregistrement().parle),
          vides: J.videsSuite(),
          transcription: J.transcriptionEnCours(),
          hesitation: maintenant < J.hesitationJusqua(),
          hesitationResteMs: J.hesitationJusqua() - maintenant,
          sonDepuisMs: J.dernierSonJoueur() ? maintenant - J.dernierSonJoueur() : 99999,
          recherche: searchingNow(),
          parole: J.speakingNow() || speechOutputBusy(),
          essai: essai
        }) : null;
        if (planRel && planRel.action === "reporter") {
          debug("relance · reportée · " + planRel.raison);
          if (planRel.forcer && essai >= 8) {
            debug("relance · forcée");
            fireNudge("relance");
          } else {
            programmer(planRel.delai || 1200, essai + 1);
          }
          return;
        }
        var chronoEnCours = !!(J.chronoActif && J.chronoActif());
        if (!chronoEnCours && (Kekun.ecouteTour || {}).relanceFaite === (String(game.turn) + "|" + (game.history ? game.history.length : 0) + "|" + (game.players ? game.players.length : 0))) {
          debug("silence · fin du délai · passe");
          if (Kekun.ecouteTour) Kekun.ecouteTour.relanceFaite = null;
          fireNudge("passe");
          return;
        }
        debug("relance · partie");
        fireNudge("relance");
      }, attente));
    }
    programmer(delai, 0);
  }

  function noterVide(origine) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var game = J.game;
    var speechOutputBusy = J.speechOutputBusy;

    J.setVidesSuite(J.videsSuite() + 1);
    debug("écoute · vide · " + J.videsSuite() + " · " + (origine || ""));
    if (J.videsSuite() < 2 || !game.started || J.userPaused()) return false;
    var plan = window.Ecoute && window.Ecoute.planRelance ? window.Ecoute.planRelance({
      parle: !!(J.enregistrement() && J.enregistrement().parle),
      recording: !!(J.enregistrement() && J.enregistrement().parle),
      attente: true,
      vides: J.videsSuite(),
      transcription: J.transcriptionEnCours(),
      recherche: searchingNow(),
      parole: J.speakingNow() || speechOutputBusy(),
      sonDepuisMs: J.dernierSonJoueur() ? Date.now() - J.dernierSonJoueur() : 99999
    }) : { action: "relancer" };
    if (plan.action !== "relancer") return false;
    J.setVidesSuite(0);
    clearNudges();
    debug("relance · silences");
    fireNudge("relance");
    return true;
  }

  function fireNudge(kind) {
    var J = Kekun.jeu;
    var RecognitionCtor = J.RecognitionCtor;
    var claudiaOn = J.claudiaOn;
    var debug = J.debug;
    var game = J.game;
    var holdHostMic = J.holdHostMic;
    var listenTurn = J.listenTurn;
    var nudgeCursor = J.nudgeCursor;
    var passTurn = J.passTurn;
    var playPortraitClip = J.playPortraitClip;
    var setBubble = J.setBubble;
    var setClaudia = J.setClaudia;
    var speak = J.speak;

    debug("relance · voix · " + kind);
    if (kind === "relance" && game && game.started && Kekun.ecouteTour) Kekun.ecouteTour.relanceFaite = (String(game.turn) + "|" + (game.history ? game.history.length : 0) + "|" + (game.players ? game.players.length : 0));
    if (kind === "passe") if (Kekun.ecouteTour) Kekun.ecouteTour.relanceFaite = null;
    var tenuRelance = Kekun.ecouteTour.nomTenu;
    if (kind === "relance" && tenuRelance && tenuRelance.texte && window.Enregistre && window.Enregistre.planNomTenu) {
      var prefixeRelance = !!(window.Noms && window.Noms.debutDeNomConnu && window.Noms.debutDeNomConnu(tenuRelance.texte));
      var planTenu = window.Enregistre.planNomTenu({
        texte: tenuRelance.texte,
        prefixe: prefixeRelance,
        relanceDeja: !!tenuRelance.relance
      });
      if (planTenu.action === "garder") {
        tenuRelance.relance = true;
        debug("relance · prénom encore tenu · " + tenuRelance.texte);
      } else if (planTenu.action === "valider") {
        var nomAValider = planTenu.texte;
        tenuRelance.texte = "";
        tenuRelance.relance = false;
        debug("relance · nom tenu validé · " + nomAValider);
        if (J.lettreRefusee && J.lettreRefusee(nomAValider)) {
          J.refuserLettre();
          return;
        }
        J.takeTurnUtterance(nomAValider);
        return;
      }
    }
    var player = game.players[game.turn];
    if (!player || !claudiaOn()) return;
    if (player.seat === "phone" && player.connected === false) return;
    var line = window.Claudia.nextLine(kind, nudgeCursor, {
      prenom: window.Noms.givenName(player.name),
      lettre: game.required || ""
    });
    if (kind === "taquin" && !J.taquinClipPlayed() && J.portraitHere()) {
      J.setTaquinClipPlayed(true);
      playPortraitClip("taquin", true, null);
    }
    setClaudia(kind === "relance" ? "parle" : "taquin");
    setBubble(line);
    if (J.roomRole() === "host" && J.roomLink()) {
      J.roomLink().publish({ type: "relance", kind: kind, text: line, turn: game.turn, from: "host" });
    }
    var remote = !window.Salon.deviceListens(J.roomRole(), player, false);
    speak(line, function () {
      if (!game.started || game.turn === undefined) return;
      if (kind === "passe") {
        passTurn();
        return;
      }
      if (remote) holdHostMic(player);
      else if (RecognitionCtor()) listenTurn();
    }, "relance");
  }

  function suiteSilenceInscription(purpose, onFinal, lang) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var listen = J.listen;
    var listenPurpose = J.listenPurpose;
    var marquerFenetreInscription = J.marquerFenetreInscription;
    var montrerMessageBloquant = J.montrerMessageBloquant;
    var onSetupHeard = J.onSetupHeard;
    var setBubble = J.setBubble;
    var speak = J.speak;
    var speakStep = J.speakStep;

    marquerFenetreInscription();
    if (J.creditsCoupes() || J.inscription().silence) return;
    var plan = window.Ecoute && window.Ecoute.planInscription ? window.Ecoute.planInscription({
      voixFinie: J.inscription().voixFinie > 0,
      ecouteMs: J.inscription().ecouteMs,
      relances: J.inscription().relances,
      phase: J.setup() && J.setup().phase,
      niveau: J.inscription().niveau || 0
    }) : { action: "relancer" };
    if (plan.action === "silence") {
      J.inscription().silence = true;
      debug("inscription · silence · " + J.inscription().relances);
      montrerMessageBloquant(plan.message || window.Ecoute.MESSAGE_SOURD);
      return;
    }
    if (plan.action === "relancer") {
      J.inscription().relances += 1;
      J.inscription().ecouteMs = 0;
      debug("inscription · relance · " + J.inscription().relances);
      if (plan.message) {
        setBubble(plan.message);
        speak(plan.message, function () { speakStep("silence"); }, "inscription");
      } else speakStep("silence");
      return;
    }
    setTimeout(function () {
      if (!J.setup() || J.creditsCoupes() || J.inscription().silence) return;
      listen(purpose || listenPurpose(J.setup().phase), onFinal || onSetupHeard, 1, lang || "", 0, false, false);
    }, 200);
  }

  function retourPriseFaible(purpose) {
    var J = Kekun.jeu;
    var listen = J.listen;
    var onSetupHeard = J.onSetupHeard;
    var setBubble = J.setBubble;
    var speak = J.speak;

    var phrase = purpose === "joueur"
      ? "Je t'ai à peine entendu, redis ton nom."
      : purpose === "memes"
        ? "Je t'ai à peine entendu, redis oui ou non."
        : "Je t'ai à peine entendu, redis le nombre.";
    setBubble(phrase);
    speak(phrase, function () {
      if (!J.setup() || J.inscription().silence || J.creditsCoupes()) return;
      listen(purpose, onSetupHeard);
    }, "inscription");
  }

  function armAnswer() {
    var J = Kekun.jeu;

    if (J.answerTimer()) clearTimeout(J.answerTimer());
    if (!J.answerState() || !J.answerState().text) return;
    var delais = window.Config && window.Config.DELAIS;
    var grace = window.Ecoute.graceApres
      ? window.Ecoute.graceApres(J.answerState().text, delais, false, { arrive: true })
      : window.Ecoute.graceFor(J.answerState().text, delais);
    var wait = J.answerState().at + grace - Date.now();
    if (wait < 0) wait = 0;
    J.setAnswerTimer(setTimeout(commitAnswer, wait));
  }

  function sinkAlive() {
    var J = Kekun.jeu;

    return !!(J.listenSink() && J.listenSink().token === J.hearToken());
  }

  function refuserEntendu() {
    var J = Kekun.jeu;
    var $ = J.$;
    var listen = J.listen;
    var stopListening = J.stopListening;

    var purpose = J.listenSink() ? J.listenSink().purpose : "";
    var suite = J.listenSink() ? J.listenSink().onFinal : null;
    J.setAnswerState(null);
    J.setAnswerHeld(false);
    if (J.answerTimer()) clearTimeout(J.answerTimer());
    J.setAnswerTimer(0);
    if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") {
      stopListening();
      if (suite) suite("");
      return;
    }
    var phrase = window.Ecoute.PHRASE_RECOMMENCE || "Je n'ai pas compris, redis-le";
    var avis = $("voice-state");
    if (avis) {
      avis.hidden = false;
      avis.className = "voice-state";
      avis.textContent = phrase;
    }
    var ligne = $("heard-line");
    if (ligne) ligne.textContent = phrase;
    stopListening();
    if (!suite) return;
    setTimeout(function () {
      if (!sinkAlive()) return;
      listen(purpose, suite, 0, "", 0, false, false);
    }, 400);
  }

  function shortAnswerAsk() {
    var J = Kekun.jeu;
    var nameHints = J.nameHints;

    return {
      count: function (text) { return window.Noms.parseSpokenCount(text); },
      yesNo: function (text) {
        var pole = window.Noms.spokenPolarity(text);
        return pole === "oui" || pole === "non";
      },
      name: function (text) {
        var judged = window.Ecoute.judgeName(text, { names: nameHints(), isFinal: true, stable: true });
        return judged.action === "accept" || judged.action === "correct";
      }
    };
  }

  function commitAnswer() {
    var J = Kekun.jeu;
    var debug = J.debug;
    var logHeard = J.logHeard;
    var showTranscript = J.showTranscript;

    J.setAnswerTimer(0);
    if (J.answerHeld() || !sinkAlive() || !J.answerState() || !window.Ecoute.fragmentReady(J.answerState(), Date.now())) return;
    var text = J.answerState().text;
    J.setDernieresLectures(J.answerState().alts || []);
    var delay = Date.now() - J.answerState().at;
    var sink = J.listenSink();
    J.setAnswerHeld(true);
    if (J.speechRec()) {
      J.speechRec()._gotFinal = true;
      J.speechRec()._settled = true;
    }
    debug("accepté · " + text + " · " + delay + " ms");
    debug("écoute ouverte pendant la recherche");
    showTranscript(text, false);
    logHeard(sink.purpose, text);
    sink.onFinal(String(text).trim());
  }

  function pauseListening() {
    var J = Kekun.jeu;
    var debug = J.debug;
    var pauseChrono = J.pauseChrono;
    var pauseProbeForSpeech = J.pauseProbeForSpeech;
    var setVoiceState = J.setVoiceState;
    var stopListening = J.stopListening;

    J.setUserPaused(true);
    J.setHearToken(J.hearToken() + 1);
    J.setResumeToken(J.resumeToken() + 1);
    J.setListenFromGesture(false);
    if (J.answerTimer()) clearTimeout(J.answerTimer());
    J.setAnswerTimer(0);
    J.setAnswerState(null);
    J.setAnswerHeld(false);
    J.setListenSink(null);
    clearNudges();
    stopListening();
    pauseProbeForSpeech();
    pauseChrono();
    setVoiceState("pause");
    debug("écoute en pause");
  }

  Kekun.ecouteTour.relances = {
    retryTurn: retryTurn,
    clearNudges: clearNudges,
    searchingNow: searchingNow,
    armNudges: armNudges,
    noterVide: noterVide,
    fireNudge: fireNudge,
    suiteSilenceInscription: suiteSilenceInscription,
    retourPriseFaible: retourPriseFaible,
    armAnswer: armAnswer,
    sinkAlive: sinkAlive,
    refuserEntendu: refuserEntendu,
    shortAnswerAsk: shortAnswerAsk,
    commitAnswer: commitAnswer,
    pauseListening: pauseListening
  };
})(typeof window !== "undefined" ? window : this);

/* Reconnaissance vocale du navigateur. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecouteTour = Kekun.ecouteTour || {};

  function RecognitionCtor() {
    var J = Kekun.jeu;

    if (typeof window.SpeechRecognition === "function") return window.SpeechRecognition;
    if (typeof window.webkitSpeechRecognition === "function") return window.webkitSpeechRecognition;
    return null;
  }

  function detectSpeechApis() {
    var J = Kekun.jeu;
    var caps = J.caps;

    if (typeof window.SpeechRecognition === "function") caps.speechRecognitionKind = "SpeechRecognition";
    else if (typeof window.webkitSpeechRecognition === "function") caps.speechRecognitionKind = "webkitSpeechRecognition";
    else caps.speechRecognitionKind = "absent";
    caps.speechSynthesis = typeof window.speechSynthesis !== "undefined" &&
      typeof window.SpeechSynthesisUtterance === "function";
  }

  function speechErrorText(code) {
    var J = Kekun.jeu;

    if (code === "not-allowed" || code === "service-not-allowed") {
      return "Micro de reconnaissance bloqué. Autorise-le, puis réessaie.";
    }
    if (code === "network") {
      return "La reconnaissance n'a plus le réseau. Touche l'écran pour réessayer.";
    }
    if (code === "audio-capture") {
      return "Aucun micro pour la reconnaissance. Réessaie.";
    }
    if (code === "language-not-supported") {
      return "Le français canadien n'est pas offert par la reconnaissance. Réessaie.";
    }
    return "Reconnaissance interrompue (" + code + "). Réessaie.";
  }

  function hearFragment(text, isFinal, alternatives) {
    var J = Kekun.jeu;
    var armAnswer = J.armAnswer;
    var clearNudges = J.clearNudges;
    var commitAnswer = J.commitAnswer;
    var debug = J.debug;
    var echoOfPrompt = J.echoOfPrompt;
    var fireNudge = J.fireNudge;
    var game = J.game;
    var nameHints = J.nameHints;
    var refuserEntendu = J.refuserEntendu;
    var shortAnswerAsk = J.shortAnswerAsk;
    var showTranscript = J.showTranscript;
    var sinkAlive = J.sinkAlive;
    var speculerNom = J.speculerNom;

    if (!text || !sinkAlive()) return;
    J.setDernierSonJoueur(Date.now());
    if (echoOfPrompt(text) || (window.Claudia && window.Claudia.isEcho(J.saidLog(), text, Date.now()))) {
      debug("comprehension · rejeté · raison=écho de Claudia · " + text);
      return;
    }
    var purpose = J.listenSink() ? J.listenSink().purpose : "";
    if ((purpose === "tour" || purpose === "joueur") && window.Ecoute.tropCourt && window.Ecoute.tropCourt(text, { isFinal: !!isFinal })) {
      debug("écoute · trop court · " + text);
      showTranscript(text, true);
      if (isFinal && J.speechRec()) J.speechRec()._interim = "";
      return;
    }
    if ((purpose === "nombre" || purpose === "joueur" || purpose === "memes") && window.Ecoute.jugerEntendu) {
      var juge = window.Ecoute.jugerEntendu(purpose, text);
      if (juge.action === "ignorer") {
        var motsEntendus = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
        var tropLong = motsEntendus > 4 || (purpose === "joueur" && motsEntendus > 3);
        if (isFinal || tropLong) {
          debug("comprehension · rejeté · " + juge.raison + " · " + text);
          refuserEntendu();
          return;
        }
        showTranscript(text, true);
        return;
      }
    }
    if (purpose === "joueur" && window.Ecoute.judgeName) {
      var judged = window.Ecoute.judgeName(text, {
        names: nameHints(),
        isFinal: !!isFinal,
        alternatives: alternatives && alternatives.length ? alternatives : [text]
      });
      if (judged.action === "wait") {
        showTranscript(text, true);
        return;
      }
      if (judged.action === "again") {
        showTranscript(text, true);
        if (isFinal && sinkAlive()) {
          if (J.speechRec()) {
            J.speechRec()._settled = true;
            J.speechRec()._gotFinal = true;
          }
          J.setAnswerState(null);
          J.listenSink().onFinal("");
        }
        return;
      }
      text = judged.text;
      if (judged.ready) isFinal = true;
    }
    var before = J.answerState() && J.answerState().text ? J.answerState().text : "";
    var now = Date.now();
    J.setAnswerState(window.Ecoute.noteFragment(J.answerState(), text, now, { isFinal: !!isFinal }));
    if (alternatives && alternatives.length) J.answerState().alts = alternatives;
    var grew = window.Noms.normalizeName(J.answerState().text) !== window.Noms.normalizeName(before);
    var graceMontree = window.Ecoute.graceApres
      ? window.Ecoute.graceApres(J.answerState().text, window.Config && window.Config.DELAIS, !!isFinal, { arrive: !isFinal })
      : window.Ecoute.graceFor(J.answerState().text, window.Config && window.Config.DELAIS);
    debug("fragment · " + J.answerState().text + " · grâce " + graceMontree + " ms");
    clearNudges();
    showTranscript(J.answerState().text, !isFinal);
    if (purpose === "tour") speculerNom(J.answerState().text);
    if (isFinal && purpose === "tour") {
      var ditTour = J.answerState() && J.answerState().text ? J.answerState().text : text;
      var tenuTour = Kekun.ecouteTour.nomTenu;
      if (tenuTour && tenuTour.texte && window.Ecoute && window.Ecoute.joindreSuite) {
        ditTour = window.Ecoute.joindreSuite(tenuTour.texte, ditTour);
        J.answerState().text = ditTour;
      }
      var prefixeTour = !!(window.Noms && window.Noms.debutDeNomConnu && window.Noms.debutDeNomConnu(ditTour));
      var commandeTour = !!(window.Noms && window.Noms.commandOf && window.Noms.commandOf(ditTour));
      if (window.Enregistre && window.Enregistre.nomPartiel && window.Enregistre.nomPartiel(ditTour, { prenomListe: prefixeTour, commande: commandeTour }) && !(tenuTour && tenuTour.texte)) {
        Kekun.ecouteTour.nomTenu = { texte: ditTour, relance: false, cle: "tour|" + String(game.turn) + "|" + String(game.required || ""), partiel: true };
        showTranscript(ditTour, true);
        debug("écoute · prénom tenu · " + ditTour);
        return;
      }
      if (Kekun.ecouteTour.nomTenu) Kekun.ecouteTour.nomTenu.texte = "";
      setTimeout(function () {
        if (!J.answerState() || !sinkAlive()) return;
        J.answerState().at = Date.now() - 100000;
        commitAnswer();
      }, graceMontree);
      return;
    }
    if (purpose === "joueur") {
      if (isFinal) {
        J.answerState().at = Date.now() - 100000;
        commitAnswer();
      } else if (grew) {
        J.setAnswerHeld(false);
        armAnswer();
      }
      return;
    }
    if ((purpose === "qui" || purpose === "ajout") && window.Ecoute.planIndice) {
      var indice = window.Ecoute.planIndice({ purpose: purpose, text: J.answerState().text, isFinal: !!isFinal });
      debug("comprehension · " + purpose + " · " + indice.raison + " · " + J.answerState().text);
      if (indice.action === "attendre") {
        showTranscript(J.answerState().text, true);
        if (purpose === "qui" && indice.delai) {
          J.answerState().at = Date.now();
          if (J.answerTimer()) clearTimeout(J.answerTimer());
          J.setAnswerTimer(setTimeout(function () {
            if (!J.answerState() || !sinkAlive()) return;
            var encore = window.Ecoute.planIndice({ purpose: "qui", text: J.answerState().text, isFinal: true });
            debug("comprehension · qui · " + encore.raison);
            if (encore.action !== "accepter") {
              var suite = window.Ecoute.suiteMinuteur ? window.Ecoute.suiteMinuteur(encore) : { action: "relancer" };
              debug("écoute · minuteur sans décision · " + suite.action);
              J.setAnswerState(null);
              J.setAnswerTimer(0);
              if (suite.action === "relancer" && game.started) fireNudge("relance");
              else if (sinkAlive() && J.listenSink()) listen(purpose, J.listenSink().onFinal);
              return;
            }
            commitAnswer();
          }, indice.delai));
        }
        return;
      }
      if (indice.action === "accepter" && purpose === "qui") {
        J.answerState().at = Date.now() - 100000;
        commitAnswer();
        return;
      }
    }
    if (J.listenSink() && window.Ecoute.answerComplete(J.listenSink().purpose, J.answerState().text, shortAnswerAsk())) {
      debug("réponse courte · " + J.answerState().text);
      J.answerState().at = Date.now() - 100000;
      commitAnswer();
      return;
    }
    if (!grew) return;
    if (J.answerHeld()) debug("nom allongé pendant la recherche · " + J.answerState().text);
    J.setAnswerHeld(false);
    armAnswer();
  }

  function altsBruts(event) {
    var J = Kekun.jeu;

    var out = [];
    var results = event && event.results;
    var row, n, i, alt;
    if (!results || !results.length) return out;
    row = results[results.length - 1];
    n = row && typeof row.length === "number" ? row.length : 0;
    for (i = 0; i < n && out.length < 10; i++) {
      alt = row[i];
      if ((!alt || typeof alt !== "object") && row.item) alt = row.item(i);
      if (!alt || !alt.transcript) continue;
      out.push({
        transcript: String(alt.transcript),
        confidence: typeof alt.confidence === "number" ? alt.confidence : 0,
        final: !!row.isFinal
      });
    }
    return out;
  }

  function journaliserResultat(event, purpose, lang) {
    var J = Kekun.jeu;
    var debug = J.debug;

    var alts = altsBruts(event);
    var i, bit;
    var final = false;
    if (event && event.results && event.results.length) {
      var row = event.results[event.results.length - 1];
      final = !!(row && row.isFinal);
    }
    if (!alts.length) {
      debug("voix · result · vide · final=" + (final ? "oui" : "non") + " · but=" + purpose + " · langue=" + lang);
      return;
    }
    for (i = 0; i < alts.length; i++) {
      bit = alts[i];
      debug("voix · result · final=" + (final ? "oui" : "non") + " · alt=" + (i + 1) + " · confiance=" + bit.confidence + " · " + bit.transcript + " · but=" + purpose + " · langue=" + lang + " · claudia=" + (J.speakingNow() ? "parle" : "silence"));
    }
  }

  function listen(purpose, onFinal, attempt, lang, waited, settled, gesture) {
    var J = Kekun.jeu;
    var cacherMicro = J.cacherMicro;
    var claudiaOccupe = J.claudiaOccupe;
    var debug = J.debug;
    var ecouterParEnregistrement = J.ecouterParEnregistrement;
    var essayerLecture = J.essayerLecture;
    var game = J.game;
    var holdHostMic = J.holdHostMic;
    var journalVoix = J.journalVoix;
    var lancerClassiqueDepuisAccueil = J.lancerClassiqueDepuisAccueil;
    var log = J.log;
    var memoriserBascule = J.memoriserBascule;
    var mic = J.mic;
    var modeEffectif = J.modeEffectif;
    var montrerMicro = J.montrerMicro;
    var nameHints = J.nameHints;
    var noterRafale = J.noterRafale;
    var paintMic = J.paintMic;
    var pauseProbeForSpeech = J.pauseProbeForSpeech;
    var reglageEcoute = J.reglageEcoute;
    var remoteTurn = J.remoteTurn;
    var setHearStatus = J.setHearStatus;
    var setVoiceState = J.setVoiceState;
    var showTranscript = J.showTranscript;
    var showVoiceFallback = J.showVoiceFallback;
    var sinkAlive = J.sinkAlive;
    var speechOutputBusy = J.speechOutputBusy;
    var stamp = J.stamp;
    var stopListening = J.stopListening;

    J.setEcouteVerrou(J.ecouteVerrou() + 1);
    var verrou = J.ecouteVerrou();
    if (gesture === undefined) gesture = !!J.listenFromGesture();
    if (J.userPaused() && !gesture && purpose !== "pause") return false;
    if (gesture) J.setUserPaused(false);
    var token = J.hearToken();
    attempt = attempt || 0;
    lang = lang || (window.Phrases ? window.Phrases.speechCode() : "fr-CA");
    waited = waited || 0;
    J.setListenFromGesture(false);
    var gate = window.Ecoute.mayStartListen({
      embedded: J.micEmbedded(),
      gesture: gesture,
      denied: J.micDenied(),
      lastAsk: J.micLastAsk(),
      now: Date.now()
    });
    if (!gate.ok) {
      setVoiceState("");
      paintMic("neutre");
      if (gate.reason === "denied" || J.micEmbedded()) showVoiceFallback();
      return false;
    }
    if (purpose !== "accueil" && remoteTurn()) {
      holdHostMic(game.players[game.turn]);
      return false;
    }
    if (J.speakingNow() || (speechOutputBusy() && waited < 25)) {
      if (!waited) debug("voix · retenue · Claudia parle · but=" + purpose);
      setTimeout(function () {
        if (token !== J.hearToken()) return;
        listen(purpose, onFinal, attempt, lang, waited + 1, settled, gesture);
      }, 80);
      return false;
    }
    if (purpose !== "pause" && !J.speechListening() && !J.enregistrement() && (J.lectureVoix() || J.fileVoix().length)) {
      if (!J.lectureVoix() && !claudiaOccupe() && !J.userPaused()) essayerLecture();
      if (!waited) debug("voix · retenue · extrait à distance · but=" + purpose);
      setTimeout(function () {
        if (token !== J.hearToken()) return;
        listen(purpose, onFinal, attempt, lang, waited + 1, settled, gesture);
      }, 80);
      return false;
    }
    if (!settled) {
      var gap = J.speechTail() ? 0 : 50;
      if (mic.running || mic.pending || mic.stream) {
        pauseProbeForSpeech();
        gap = Math.max(gap, 160);
        debug("micro du test libéré avant l'écoute");
      }
      if (J.repliParole()) {
        gap = Math.max(gap, 600);
        J.setRepliParole(false);
      }
      if (gap === 0) {
        listen(purpose, onFinal, attempt, lang, waited, true, gesture);
        return false;
      }
      setTimeout(function () {
        if (token !== J.hearToken()) return;
        if (J.speechEndedAt()) {
          debug("écart parole→écoute " + (Date.now() - J.speechEndedAt()) + " ms");
          J.setSpeechEndedAt(0);
        }
        listen(purpose, onFinal, attempt, lang, waited, true, gesture);
      }, gap);
      return false;
    }
    if (J.speechListening()) {
      if (J.speakingNow() || speechOutputBusy()) {
        debug("voix · ouverture ignorée · déjà ouverte · but=" + purpose);
        return false;
      }
      debug("voix · réouverture · déjà ouverte · but=" + purpose);
      stopListening();
    }
    if (noterRafale("écoute " + purpose)) {
      debug("voix · ouverture arrêtée · boucle · but=" + purpose);
      return false;
    }
    stopListening();
    J.setListenPaused(null);
    if (window.Enregistre) {
      var modeChoisi = modeEffectif();
      var forceDistance = !!(window.Rejeu && window.Rejeu.forcerEnregistrement({
        role: J.roomRole(),
        joueurs: game.players,
        mode: modeChoisi,
        but: purpose
      }));
      if (forceDistance) modeChoisi = "grok";
      debug("écoute · mode · " + modeChoisi + " · " + window.Enregistre.raisonMode({
        reglage: reglageEcoute(),
        tesla: window.Enregistre.tesla(navigator.userAgent || ""),
        reseauSuite: J.reseauSuite()
      }) + (forceDistance ? " · distance" : ""));
      if (modeChoisi === "grok") return ecouterParEnregistrement(purpose, onFinal, token, lang, verrou);
    }
    function alive() { return token === J.hearToken() && verrou === J.ecouteVerrou(); }
    function follow(plan, nextLang) {
      if (!alive() || !plan) return;
      if (plan.action === "hold" || plan.action === "done") return;
      if (plan.action === "again") {
        if (plan.message) setHearStatus(plan.message);
        var stamp = J.resumeToken();
        var holds = 0;
        debug("écoute relance " + plan.attempt + " · " + plan.delay + " ms");
        function retryLater() {
          if (!alive() || stamp !== J.resumeToken()) return;
          if (holds < 15 && speechOutputBusy()) {
            holds += 1;
            debug("écoute relance reportée · " + purpose);
            setTimeout(retryLater, 80);
            return;
          }
          listen(purpose, onFinal, plan.attempt, nextLang || lang, 0, false, false, true);
        }
        setTimeout(retryLater, Math.max(200, plan.delay || 0));
        return;
      }
      J.setListenPaused({ purpose: purpose, onFinal: onFinal, lang: nextLang || lang });
      if (plan.action === "gesture") {
        if (purpose === "accueil") {
          J.setHomeNeedsGesture(true);
          setVoiceState("geste");
        } else {
          setVoiceState("");
          setHearStatus(plan.message);
        }
        return;
      }
      J.setHomeNeedsGesture(false);
      setVoiceState("");
      setHearStatus(plan.message || "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape.");
    }
    var Ctor = RecognitionCtor();
    if (!Ctor) {
      debug("écoute impossible · SpeechRecognition absent · " + purpose);
      setVoiceState("");
      setHearStatus("Ce navigateur n'a pas la reconnaissance vocale. Le micro du test, lui, est local.");
      return false;
    }
    pauseProbeForSpeech();
    var rec;
    try {
      rec = new Ctor();
    } catch (error) {
      log("RECONNAISSANCE constructeur " + (error.message || error));
      debug("écoute constructeur " + (error.message || error));
      setVoiceState("");
      setHearStatus("La reconnaissance n'a pas démarré. Tape ta réponse.");
      return false;
    }
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 10;
    rec._gotFinal = false;
    rec._settled = false;
    rec._interim = "";
    rec._alts = [];
    rec._startedAt = Date.now();
    J.setSpeechRec(rec);
    if (!arguments[7]) {
      J.setAnswerState(null);
      J.setAnswerHeld(false);
      if (J.answerTimer()) clearTimeout(J.answerTimer());
      J.setAnswerTimer(0);
      showTranscript("", true);
    }
    if (J.micEmbedded()) J.setMicLastAsk(Date.now());
    J.setListenSink({ token: token, onFinal: onFinal, purpose: purpose });
    debug("voix · ouverture · but=" + purpose + " · langue=" + lang + " · claudia=" + (J.speakingNow() ? "parle" : "silence") + " · micro=" + (J.micDenied() ? "bloqué" : "demandé") + " · niveau=" + (mic.stream ? "flux présent" : "indisponible"));
    var audioParti = 0;
    function marquer(nom) {
      rec["on" + nom] = function () {
        if (!alive()) return;
        if (nom === "audiostart") audioParti = Date.now();
        if (nom === "soundstart" || nom === "speechstart") J.setDernierSonJoueur(Date.now());
        var delaiSon = nom === "soundstart" && audioParti ? " · délai " + (Date.now() - audioParti) + " ms" : "";
        debug("voix · " + nom + delaiSon + " · but=" + purpose + " · langue=" + lang + " · claudia=" + (J.speakingNow() || speechOutputBusy() ? "parle" : "silence"));
      };
    }
    marquer("audiostart");
    marquer("soundstart");
    marquer("speechstart");
    marquer("speechend");
    marquer("soundend");
    marquer("audioend");
    rec.onnomatch = function () {
      if (!alive()) return;
      debug("voix · nomatch · but=" + purpose + " · langue=" + lang);
    };
    rec.onstart = function () {
      if (!alive()) return;
      J.setSpeechListening(true);
      J.setReprisesAuto(0);
      J.setMicroCoupe(false);
      cacherMicro();
      setVoiceState("ecoute");
      debug("voix · start · but=" + purpose + " · langue=" + lang + " · claudia=" + (J.speakingNow() ? "parle" : "silence"));
    };
    rec.onresult = function (event) {
      if (!alive() || rec._settled) return;
      journaliserResultat(event, purpose, lang);
      var heard = window.Ecoute.absorbSpeech(null, {
        type: "result",
        resultIndex: typeof event.resultIndex === "number" ? event.resultIndex : 0,
        results: event.results,
        names: nameHints()
      });
      var bit = heard.text;
      if (purpose !== "accueil" && window.Voix && heard.alternatives && heard.alternatives.length) {
        var choix = window.Voix.choisir(altsBruts(event), { noms: nameHints() });
        if (choix && choix.texte && choix.action !== "aucun") bit = choix.texte;
        if (choix) debug("comprehension · alternatives · " + choix.raison + " · score=" + choix.score + " · " + (choix.texte || ""));
      }
      if (!bit) return;
      rec._interim = bit;
      rec._alts = heard.alternatives || [];
      if (heard.isFinal) J.setReseauSuite(0);
      hearFragment(bit, heard.isFinal, heard.alternatives);
    };
    rec.onerror = function (event) {
      if (!alive() || rec._settled) return;
      var code = event && event.error ? event.error : "inconnu";
      var message = event && event.message ? event.message : "";
      journalVoix("voix", "error · " + code + (message ? " · " + message : "") + " · but=" + purpose + " · enLigne=" + (navigator.onLine ? "oui" : "non"));
      if (code === "network") {
        J.setReseauSuite(J.reseauSuite() + 1);
        if (J.reseauSuite() >= 2 && reglageEcoute() === "auto") memoriserBascule("network " + J.reseauSuite());
      } else if (code !== "aborted" && code !== "no-speech") {
        J.setReseauSuite(0);
      }
      rec._settled = true;
      if (code === "aborted" && J.speechRec() !== rec) return;
      if (code === "language-not-supported" && lang === "en-CA") {
        follow({ action: "again", delay: 200, attempt: 0, message: "" }, "en-US");
        return;
      }
      if (code === "language-not-supported" && lang !== "fr-FR" && lang !== "en-US") {
        follow({ action: "again", delay: 200, attempt: 0, message: "" }, "fr-FR");
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
        if (code === "not-allowed" || code === "service-not-allowed") J.setMicDenied(true);
        debug("micro · refusé · " + code);
        montrerMicro(code);
        return;
      }
      if (code === "aborted" && document.visibilityState === "hidden") {
        J.setMicroCoupe(true);
        debug("micro · refusé · aborted");
        montrerMicro("aborted");
        return;
      }
      var plan = window.Ecoute.planListenResume({
        code: code,
        attempt: attempt,
        elapsed: Date.now() - rec._startedAt,
        speaking: J.speakingNow() || speechOutputBusy(),
        gotFinal: false,
        embedded: J.micEmbedded(),
        denied: J.micDenied(),
        accueil: purpose === "accueil"
      });
      if (purpose === "accueil" && plan.action === "classique") {
        lancerClassiqueDepuisAccueil(plan.raison || "silence");
        return;
      }
      if (plan.action !== "again") log("RECONNAISSANCE erreur " + code);
      follow(plan, lang);
    };
    rec.onend = function () {
      if (J.speechRec() !== rec) return;
      J.setSpeechListening(false);
      J.setSpeechRec(null);
      essayerLecture();
      if (!alive() || rec._settled || rec._gotFinal) return;
      rec._settled = true;
      var kept = window.Ecoute.takeInterim(rec._interim);
      if (kept && window.Ecoute.tropCourt && window.Ecoute.tropCourt(kept, { isFinal: true })) {
        debug("écoute · trop court · " + kept);
        kept = "";
      }
      if (kept && J.listenSink() && J.listenSink().purpose === "joueur") {
        var judged = window.Ecoute.judgeName(kept, {
          names: nameHints(),
          isFinal: true,
          stable: true,
          alternatives: rec._alts
        });
        if (judged.action === "accept" || judged.action === "correct") {
          hearFragment(judged.text, true, rec._alts);
          return;
        }
        if (judged.action === "again" && sinkAlive()) {
          J.setAnswerState(null);
          J.listenSink().onFinal("");
          return;
        }
      }
      if (!sinkAlive()) return;
      var duree = Date.now() - rec._startedAt;
      var planFin = window.Ecoute.planListenResume({
        code: "ended",
        restart: purpose === "accueil" ? false : (!J.micEmbedded() && !J.micDenied()),
        attempt: attempt,
        elapsed: duree,
        speaking: J.speakingNow() || speechOutputBusy(),
        gotFinal: false,
        embedded: J.micEmbedded(),
        denied: J.micDenied(),
        accueil: purpose === "accueil"
      });
      if (purpose === "accueil" && planFin.action === "classique") {
        lancerClassiqueDepuisAccueil(planFin.raison || "silence");
        return;
      }
      var pourquoi = planFin.action === "again"
        ? (duree >= 2500 && duree <= 7000 && !rec._interim
          ? "silence navigateur, session fermée sans résultat, relance"
          : "relance en gardant le fragment")
        : planFin.action;
      debug("voix · end · " + duree + " ms · " + pourquoi + " · but=" + purpose + " · claudia=" + (J.speakingNow() ? "parle" : "silence"));
      follow(planFin, lang);
    };
    try {
      if (!alive()) return false;
      rec.start();
      J.setSpeechListening(true);
      return true;
    } catch (error) {
      J.setSpeechRec(null);
      J.setSpeechListening(false);
      log("RECONNAISSANCE start " + (error.message || error));
      debug("écoute start " + (error.message || error));
      follow(window.Ecoute.planListenResume({
        code: "audio-capture",
        attempt: attempt,
        elapsed: Date.now() - rec._startedAt,
        speaking: J.speakingNow() || speechOutputBusy(),
        gotFinal: false,
        embedded: J.micEmbedded(),
        denied: J.micDenied()
      }), lang);
      return false;
    }
  }

  Kekun.ecouteTour.chrome = {
    RecognitionCtor: RecognitionCtor,
    detectSpeechApis: detectSpeechApis,
    speechErrorText: speechErrorText,
    hearFragment: hearFragment,
    altsBruts: altsBruts,
    journaliserResultat: journaliserResultat,
    listen: listen
  };
})(typeof window !== "undefined" ? window : this);

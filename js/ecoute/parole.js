/* Ce que Claudia dit pendant un tour. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecouteTour = Kekun.ecouteTour || {};

  function speak(text, done, qui) {
    var J = Kekun.jeu;
    var debug = J.debug;

    J.setPageActiveA(Date.now());
    debug("parole · appel · " + (qui || "direct"));
    if (J.finPhraseJoueur()) {
      debug("fin de phrase joueur → début de voix de Claudia · " + (Date.now() - J.finPhraseJoueur()) + " ms");
      J.setFinPhraseJoueur(0);
    }
    var propre = String(text || "").replace(/\s+/g, " ").trim();
    var maintenant = Date.now();
    var coupe = J.paroleCoupee();
    if (window.Ecoute && window.Ecoute.paroleDoublon && window.Ecoute.paroleDoublon(J.paroleVerrou(), propre, maintenant - J.paroleVerrouAt(), { coupe: coupe })) {
      debug("parole · doublon ignoré · " + propre);
      return;
    }
    J.setParoleCoupee(false);
    J.setParoleVerrou(propre);
    J.setParoleVerrouAt(maintenant);
    J.fileParole().push({ text: text, done: done });
    if (!J.paroleEnCours()) direMaintenant();
  }

  function direMaintenant() {
    var J = Kekun.jeu;

    if (!J.fileParole().length) {
      J.setParoleEnCours(false);
      return;
    }
    J.setParoleEnCours(true);
    if (J.lectureVoix()) {
      if (!J.paroleAttenteVoix()) {
        J.setParoleAttenteVoix(setTimeout(function () {
          J.setParoleAttenteVoix(0);
          direMaintenant();
        }, 80));
      }
      return;
    }
    if (J.paroleAttenteVoix()) {
      clearTimeout(J.paroleAttenteVoix());
      J.setParoleAttenteVoix(0);
    }
    var item = J.fileParole().shift();
    prononcer(item.text, function () {
      var avant = J.speakToken();
      if (item.done) item.done();
      if (J.speakToken() !== avant) return;
      J.setParoleEnCours(false);
      direMaintenant();
    });
  }

  function marquerEcho(text) {
    var J = Kekun.jeu;

    J.setLastSpoken(String(text || ""));
    J.setEchoUntil(Date.now() + 10000);
    if (window.Claudia && window.Claudia.echoApresParole) {
      J.setSaidLog(window.Claudia.echoApresParole(J.saidLog(), text, Date.now(), "jouee").list);
    }
  }

  function montrerRepli(text) {
    var J = Kekun.jeu;
    var $ = J.$;

    var dit = $("voice-state");
    if (dit) {
      dit.hidden = false;
      dit.className = "voice-state";
      dit.textContent = text;
    }
    showTranscript(text, false);
  }

  function vouloirRelais() {
    var J = Kekun.jeu;

    if (J.voixRelais()) return true;
    return !!(window.Enregistre && window.Enregistre.tesla(navigator.userAgent || ""));
  }

  function preparerParole(texte) {
    var J = Kekun.jeu;
    var $ = J.$;

    if (!texte || !window.Enregistre || !window.Enregistre.formaterParler || !window.Config) return;
    var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
    var demande = window.Enregistre.formaterParler({ texte: texte, langue: langue });
    if (!demande.corps.texte || J.cacheAudio().table[demande.cle]) return;
    var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + demande.url;
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "POST",
        headers: demande.headers,
        body: JSON.stringify(demande.corps)
      });
    } catch (error) { return; }
    Promise.resolve(requete).then(function (res) {
      if (!res || !res.ok) return null;
      return res.blob();
    }).then(function (blob) {
      if (!blob || !blob.size) return;
      J.setCacheAudio(window.Enregistre.cacheParole(J.cacheAudio(), demande.cle, blob, 16));
    }, function () {});
  }

  function bipMicro() {
    var J = Kekun.jeu;

    if (!J.bipActif()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!J.audioCtxUnlock()) J.setAudioCtxUnlock(new AC());
      var ctx = J.audioCtxUnlock();
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var t = ctx.currentTime;
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (error) {}
  }

  function parlerParRelais(text, token, goListen) {
    var J = Kekun.jeu;
    var $ = J.$;
    var debug = J.debug;
    var noterCredits = J.noterCredits;

    J.setLectureRelais(true);
    debug("parole · relais · début");
    var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
    var demande = window.Enregistre.formaterParler({ texte: text, langue: langue });
    var rate = false;
    function echec(message) {
      if (rate || token !== J.speakToken()) return;
      rate = true;
      J.setLectureRelais(false);
      debug("parole · relais · erreur · " + message);
      if (noterCredits(message)) return;
      debug("parole repli · texte à l'écran");
      J.setRepliParole(true);
      montrerRepli(text);
      goListen("repli");
    }
    function jouer(blob) {
      if (token !== J.speakToken()) return;
      var url = URL.createObjectURL(blob);
      var audio = new Audio(url);
      J.setAudioRelais(audio);
      var anticipe = false;
      audio.onplaying = function () {
        if (token !== J.speakToken()) return;
        marquerEcho(text);
      };
      audio.ontimeupdate = function () {
        if (anticipe || token !== J.speakToken() || !audio.duration || !isFinite(audio.duration)) return;
        var reste = Math.round((audio.duration - audio.currentTime) * 1000);
        if (reste > 180 || reste < 40) return;
        var planVoix = window.Enregistre && window.Enregistre.planEcouteApresVoix
          ? window.Enregistre.planEcouteApresVoix({ mode: J.modeEffectif ? J.modeEffectif() : "" })
          : { anticiper: true };
        if (!planVoix.anticiper) return;
        anticipe = true;
        rate = true;
        J.setSpeechTail(true);
        debug("écart parole→écoute " + reste + " ms avant la fin");
        J.setLectureRelais(false);
        goListen("anticipé");
      };
      audio.onended = function () {
        if (token !== J.speakToken()) return;
        debug("parole · relais · fin");
        try { URL.revokeObjectURL(url); } catch (error) {}
        J.setAudioRelais(null);
        if (anticipe) {
          J.setLectureRelais(false);
          return;
        }
        rate = true;
        var planFin = window.Enregistre && window.Enregistre.planEcouteApresVoix
          ? window.Enregistre.planEcouteApresVoix({ mode: J.modeEffectif ? J.modeEffectif() : "" })
          : { delai: 200 };
        var delaiEcoute = typeof planFin.delai === "number" ? planFin.delai : 200;
        debug("écart parole→écoute " + delaiEcoute + " ms après la fin");
        setTimeout(function () {
          J.setLectureRelais(false);
          goListen("relais");
        }, delaiEcoute);
      };
      audio.onerror = function () {
        try { URL.revokeObjectURL(url); } catch (error) {}
        echec("lecture");
      };
      var promesse = audio.play();
      if (promesse && promesse.then) {
        promesse.then(function () {}, function (error) {
          echec(window.Enregistre.erreurMessage(error));
        });
      }
    }
    if (J.cacheAudio().table[demande.cle]) {
      jouer(J.cacheAudio().table[demande.cle]);
      return;
    }
    var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + demande.url;
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "POST",
        headers: demande.headers,
        body: JSON.stringify(demande.corps)
      });
    } catch (error) {
      echec(window.Enregistre.erreurMessage(error));
      return;
    }
    Promise.resolve(requete).then(function (res) {
      if (!res.ok) {
        return res.json().then(function (corps) {
          var message = (corps && (corps.erreur || corps.error)) || ("HTTP " + res.status);
          throw new Error(typeof message === "string" ? message : ("HTTP " + res.status));
        }, function () {
          throw new Error("HTTP " + res.status);
        });
      }
      return res.blob();
    }).then(function (blob) {
      if (token !== J.speakToken()) return;
      if (!blob || !blob.size) throw new Error("audio vide");
      J.setCacheAudio(window.Enregistre.cacheParole(J.cacheAudio(), demande.cle, blob, 8));
      jouer(blob);
    }).catch(function (error) {
      if (token !== J.speakToken()) return;
      echec(window.Enregistre.erreurMessage(error));
    });
  }

  function prononcer(text, done) {
    var J = Kekun.jeu;
    var $ = J.$;
    var debug = J.debug;
    var stopListening = J.stopListening;

    J.setSpeakToken(J.speakToken() + 1);
    var token = J.speakToken();
    var started = Date.now();
    var called = false;
    var basculeRelais = false;
    J.setResumeToken(J.resumeToken() + 1);
    J.setSpeakingNow(true);
    J.setSpeechTail(false);
    J.setEchoUntil(0);
    J.setLastSpoken("");
    J.setAnswerState(null);
    J.setAnswerHeld(false);
    if (J.answerTimer()) clearTimeout(J.answerTimer());
    J.setAnswerTimer(0);
    stopListening("parole");
    clearInterval(J.speakPump());
    function goListen(why) {
      if (token !== J.speakToken() || called) return;
      called = true;
      clearInterval(J.speakPump());
      J.setSpeakingNow(false);
      J.setSpeechEndedAt(Date.now());
      debug("voix · parole fin · " + (J.speechEndedAt() - started) + " ms · " + why);
      if (done) done();
      else setVoiceState("");
    }
    if (!text) {
      debug("parole absente · ");
      goListen("absente");
      return;
    }
    if (vouloirRelais() && window.Enregistre && window.Enregistre.formaterParler) {
      setVoiceState("parle");
      debug("voix · parole début · " + text);
      basculeRelais = true;
      parlerParRelais(text, token, goListen);
      return;
    }
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") {
      debug("parole absente · " + text);
      if (window.Enregistre && window.Enregistre.formaterParler) {
        J.setVoixRelais(true);
        basculeRelais = true;
        parlerParRelais(text, token, goListen);
        return;
      }
      goListen("absente");
      return;
    }
    setVoiceState("parle");
    debug("voix · parole début · " + text);
    var portraitVideo = $("portrait-video");
    if (portraitVideo) portraitVideo.muted = true;
    var utter;
    try {
      utter = new SpeechSynthesisUtterance(text);
    } catch (error) {
      goListen("erreur");
      return;
    }
    utter.lang = window.Phrases ? window.Phrases.speechCode() : (J.speechVoice() && J.speechVoice().lang ? J.speechVoice().lang : "fr-CA");
    utter.rate = 1.05;
    if (J.speechVoice()) utter.voice = J.speechVoice();
    var guard = window.Claudia
      ? window.Claudia.speechGuard(text, window.Config && window.Config.DELAIS)
      : { wait: 2500, hard: Math.min(12000, 2500 + String(text).length * 120) };
    var began = false;
    var voiceStartedAt = 0;
    utter.onstart = function () {
      if (token !== J.speakToken() || called) return;
      began = true;
      voiceStartedAt = Date.now();
      marquerEcho(text);
      debug("parole commencée");
      var estimee = window.Claudia && window.Claudia.dureeParole
        ? window.Claudia.dureeParole(text)
        : Math.min(8000, 1200 + String(text).length * 90);
      setTimeout(function () {
        if (token !== J.speakToken() || called || basculeRelais) return;
        debug("parole · onend manquant · durée estimée " + estimee + " ms");
        var planFin = window.Claudia && window.Claudia.finEstimee
          ? window.Claudia.finEstimee({ suite: J.fileParole().length > 0 })
          : { annuler: J.fileParole().length === 0 };
        if (planFin.annuler) {
          essaiParole = 1;
          try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (error) {}
          J.setAnnulationSynth(Date.now());
        } else {
          debug("parole · suite en file · sans couper");
        }
        goListen("onend manquant");
      }, estimee);
      setTimeout(function () {
        if (token !== J.speakToken() || called) return;
        var cut = window.Claudia.speechCut({
          began: true,
          sinceStart: Date.now() - voiceStartedAt,
          hard: guard.hard
        });
        if (!cut.cut) return;
        debug("parole plafond");
        if (cut.cancel) {
          try { window.speechSynthesis.cancel(); } catch (error) {}
        }
        J.setSpeechTail(false);
        goListen("plafond");
      }, guard.hard);
    };
    utter.onend = function () {
      if (token !== J.speakToken() || called) return;
      J.setSpeechTail(false);
      var plan = window.Claudia ? window.Claudia.planAfterSpeech({ ended: true, elapsed: Date.now() - started, budget: guard.hard }) : { delay: 250 };
      debug("parole finie, écoute dans " + plan.delay + " ms");
      setTimeout(function () { goListen("fin"); }, plan.delay);
    };
    utter.onerror = function (event) {
      var raison = event && event.error ? event.error : "";
      if (raison === "interrupted" || raison === "canceled" || raison === "cancelled") {
        debug("voix · parole interrompue · " + raison);
        if (essaiParole < 1 && J.annulationSynth() && Date.now() - J.annulationSynth() < 800 && token === J.speakToken()) {
          essaiParole += 1;
          lancerParole();
        }
        return;
      }
      debug("parole erreur" + (raison ? " · " + raison : ""));
      J.setSpeechTail(false);
      if (!began && window.Enregistre && window.Enregistre.formaterParler) {
        J.setVoixRelais(true);
        basculeRelais = true;
        parlerParRelais(text, token, goListen);
        return;
      }
      debug("parole repli · texte à l'écran");
      J.setRepliParole(true);
      montrerRepli(text);
      goListen("repli");
    };
    setTimeout(function () {
      if (token !== J.speakToken() || called || began || basculeRelais) return;
      var cut = window.Claudia.speechCut({ began: false, sinceSpeak: Date.now() - started, wait: guard.wait });
      if (!cut.cut) return;
      debug("parole jamais commencée");
      goListen(cut.why || "attente");
    }, guard.wait);
    J.setSpeakPump(setInterval(function () {
      if (token !== J.speakToken()) {
        clearInterval(J.speakPump());
        return;
      }
      try {
        if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch (error) {}
    }, 4000));
    var essaiParole = 0;
    function lancerParole() {
      var attente = 20;
      if (window.Claudia && window.Claudia.paroleSuivante) {
        attente += window.Claudia.paroleSuivante({
          maintenant: Date.now(),
          annuleA: J.annulationSynth(),
          calme: 250
        }).attente;
      }
      setTimeout(function () {
        if (token !== J.speakToken()) return;
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        } catch (error) { goListen("erreur"); }
      }, attente);
    }
    lancerParole();
  }

  function speechOutputBusy() {
    var J = Kekun.jeu;

    if (J.speakingNow() || J.lectureRelais() || J.lectureVoix()) return true;
    var synth = window.speechSynthesis;
    return !!(synth && (synth.speaking || synth.pending));
  }

  function hush() {
    var J = Kekun.jeu;
    var annulerMinuteurAccueil = J.annulerMinuteurAccueil;
    var clearNudges = J.clearNudges;
    var couperLecture = J.couperLecture;
    var hideChoices = J.hideChoices;
    var hideSearch = J.hideSearch;
    var stopListening = J.stopListening;

    J.setSpeakToken(J.speakToken() + 1);
    J.setHearToken(J.hearToken() + 1);
    clearInterval(J.speakPump());
    clearTimeout(J.homeTimer());
    J.setHomeTimer(0);
    J.setHomeKeepListening(false);
    annulerMinuteurAccueil();
    J.setResumeToken(J.resumeToken() + 1);
    J.setSpeakingNow(false);
    J.setAnswerState(null);
    J.setAnswerHeld(false);
    if (J.answerTimer()) clearTimeout(J.answerTimer());
    J.setAnswerTimer(0);
    J.setListenSink(null);
    J.setFileParole([]);
    J.setParoleEnCours(false);
    J.setPendingChoices(null);
    J.setPendingConfirm(null);
    J.setPendingQui(null);
    clearNudges();
    J.setAddingName(false);
    hideSearch();
    hideChoices();
    stopListening("hush");
    couperLecture();
    J.setParoleCoupee(true);
    setVoiceState("");
    J.setLectureRelais(false);
    if (J.audioRelais()) {
      try { J.audioRelais().pause(); } catch (error) {}
      J.setAudioRelais(null);
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (error) {}
    }
  }

  function plainSpoken(text) {
    var J = Kekun.jeu;

    return String(text || "").toLowerCase()
      .replace(/[àâä]/g, "a").replace(/[éèêë]/g, "e").replace(/[ïî]/g, "i")
      .replace(/[ôö]/g, "o").replace(/[ùûü]/g, "u").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function echoOfPrompt(text) {
    var J = Kekun.jeu;

    if (!J.lastSpoken()) return false;
    var dt = J.speechEndedAt() ? Date.now() - speechEndedAt : 0;
    if (J.speechEndedAt() && dt > 10000) return false;
    if (!J.speechEndedAt() && Date.now() > J.echoUntil()) return false;
    if (window.Claudia && window.Claudia.estEchoFin) return window.Claudia.estEchoFin(text, J.lastSpoken(), J.speechEndedAt() ? dt : 0);
    return false;
  }

  function setVoiceState(kind) {
    var J = Kekun.jeu;
    var $ = J.$;

    if (J.userPaused()) kind = "pause";
    montrerBandeauPause(kind === "pause");
    var node = $("voice-state");
    if (!node) return;
    if (kind === "parle") {
      node.hidden = true;
      node.className = "voice-state speak";
      node.textContent = "";
      paintMic("parle");
      peindreBandeau("parle");
    } else if (kind === "ecoute") {
      node.hidden = true;
      node.className = "voice-state listen";
      node.textContent = "";
      paintMic("ecoute");
      peindreBandeau("ecoute");
    } else if (kind === "j-ecoute") {
      node.hidden = false;
      node.className = "voice-state listen";
      node.textContent = "J'écoute";
      paintMic("ecoute");
      peindreBandeau("ecoute");
    } else if (kind === "cherche") {
      node.hidden = true;
      node.className = "voice-state";
      node.textContent = "";
      paintMic("cherche");
    } else if (kind === "transcrit") {
      node.hidden = true;
      node.className = "voice-state";
      node.textContent = "";
      paintMic("reflechit");
      peindreBandeau("");
    } else if (kind === "geste") {
      node.hidden = false;
      node.className = "voice-state";
      node.textContent = "Touche l'écran, puis dis « Nouvelle partie ».";
      peindreBandeau("");
    } else if (kind === "distance") {
      node.hidden = false;
      node.className = "voice-state listen";
      node.textContent = J.lectureEtiquette() || "Voix à distance";
      paintMic("neutre");
      peindreBandeau("");
    } else if (kind === "pause" || J.userPaused()) {
      node.hidden = false;
      node.className = "voice-state pause";
      node.textContent = window.Phrases ? window.Phrases.t("paused") : "En pause";
      paintMic("pause");
      peindreBandeau("");
      montrerBandeauPause(true);
    } else {
      node.hidden = true;
      node.textContent = "";
      node.className = "voice-state";
      var hero = document.querySelector(".claudia-hero");
      var current = hero ? hero.getAttribute("data-etat") : "";
      paintMic(current === "reflechit" ? "reflechit" : "neutre");
      if (current !== "parle") peindreBandeau("");
      montrerBandeauPause(false);
    }
  }

  function texteEtatVocal(text) {
    var J = Kekun.jeu;

    var t = String(text || "").replace(/\s+/g, " ").trim();
    return t === "J'écoute" || t === "J'écoute…" || t === "Je transcris" || t === "Je transcris…";
  }

  function showTranscript(text, interim) {
    var J = Kekun.jeu;
    var $ = J.$;

    var etat = texteEtatVocal(text);
    var shown = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(text) : (text || "");
    if (interim && shown && !etat && window.Ecoute) shown = window.Ecoute.previewHeard(shown);
    var node = J.setup() ? $("enroll-transcript") : $("live-transcript");
    if (node) {
      node.textContent = shown;
      node.className = "transcript" + (interim ? " interim" : "");
      if (node.id === "enroll-transcript") node.hidden = !shown;
    }
    var heard = $("heard-line");
    if (!heard || etat || shown === "J'écoute" || shown === "Je transcris") return;
    if (!shown) {
      heard.textContent = window.Phrases ? window.Phrases.t("heard", { texte: "…" }) : "J'ai entendu : …";
      return;
    }
    heard.textContent = window.Phrases ? window.Phrases.t("heard", { texte: shown }) : "J'ai entendu : " + shown;
  }

  function paintMic(etat) {
    var J = Kekun.jeu;
    var $ = J.$;

    if (J.userPaused()) etat = "pause";
    var text = window.Phrases ? window.Phrases.t("talk") : "Je parle";
    var labels, i, btn, phone;
    if (etat === "pause") text = window.Phrases ? window.Phrases.t("talk") : "Je parle";
    else if (etat === "ecoute") text = "À TOI DE PARLER";
    else if (etat === "cherche") text = "Je recherche…";
    else if (etat === "reflechit") text = window.Phrases ? window.Phrases.t("thinking") : "Je cherche";
    else if (etat === "parle") {
      var presParle = window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.accueil && window.Kekun.ecrans.accueil.lirePresentateur
        ? window.Kekun.ecrans.accueil.lirePresentateur()
        : { id: "claudia", nom: "Claudia" };
      text = presParle.id === "max" ? "MAX PARLE…" : "CLAUDIA PARLE…";
    }
    labels = document.querySelectorAll(".mic-label");
    for (i = 0; i < labels.length; i++) labels[i].textContent = text;
    btn = $("btn-mic-game");
    phone = $("btn-mic-phone");
    if (btn) {
      btn.setAttribute("data-etat", etat || "neutre");
      btn.setAttribute("aria-pressed", etat === "ecoute" ? "true" : "false");
    }
    if (phone) phone.setAttribute("data-etat", etat || "neutre");
  }

  var generationPortrait = 0;

  function infoPresentateur() {
    return Kekun.ecrans.accueil.lirePresentateur();
  }

  function urlPortrait(chemin) {
    return window.Version ? window.Version.asset(chemin) : chemin;
  }

  function viderVideoPortrait(video) {
    video.onended = null;
    video.onerror = null;
    try { video.pause(); } catch (error) {}
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      try { video.load(); } catch (error) {}
    }
  }

  function montrerPortraitPresentateurFixe(info) {
    var $ = Kekun.jeu.$;
    var video = $("portrait-video");
    var photo = $("portrait-photo");
    var accueil = Kekun.ecrans.accueil;
    if (video) {
      viderVideoPortrait(video);
      video.hidden = true;
      video.removeAttribute("poster");
    }
    if (!photo) return;
    var chemin = info.portrait;
    if (accueil.portraitManquant(chemin)) chemin = info.base;
    photo.alt = info.nom;
    function charger() {
      var src = urlPortrait(chemin);
      photo.onload = function () {
        if (photo.getAttribute("src") === src && (!video || video.hidden)) photo.hidden = false;
      };
      photo.onerror = function () {
        if (photo.getAttribute("src") !== src) return;
        accueil.noterPortraitManquant(chemin);
        photo.hidden = true;
        if (chemin !== info.base) {
          chemin = info.base;
          if (!accueil.portraitManquant(chemin)) { charger(); return; }
        }
        photo.removeAttribute("src");
      };
      if (accueil.portraitManquant(chemin)) {
        photo.hidden = true;
        photo.removeAttribute("src");
      } else if (photo.getAttribute("src") !== src) {
        photo.hidden = true;
        photo.src = src;
      } else if (photo.complete && photo.naturalWidth > 0) {
        photo.hidden = false;
      }
    }
    charger();
  }

  function playPortraitClip(clip, thenIdle, done) {
    var J = Kekun.jeu;
    var $ = J.$;

    var video = $("portrait-video");
    var frame = $("portrait");
    if (!video) { if (done) done(); return; }
    if (frame) frame.classList.remove("is-away");
    var empty = frame ? frame.querySelector(".portrait-empty") : null;
    if (empty) empty.hidden = true;
    var info = infoPresentateur();
    var generation = ++generationPortrait;
    var disponible = info.clips.indexOf(clip) !== -1;
    if (!disponible) {
      montrerPortraitPresentateurFixe(info);
      if (done) done();
      return;
    }
    if (mouvementReduit()) {
      montrerPortraitFixe();
      if (done) done();
      return;
    }
    if ($("portrait-photo")) $("portrait-photo").hidden = true;
    video.hidden = false;
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      if (done) done();
    }
    video.loop = clip === "idle";
    video.muted = J.speakingNow() || !(J.portraitSound() && window.Portrait && window.Portrait.hasChime(clip));
    video.onended = function () {
      if (generation !== generationPortrait) return;
      video.onended = null;
      if (thenIdle && clip !== "idle") playPortraitClip("idle", false, null);
      finish();
    };
    video.onerror = function () {
      if (generation !== generationPortrait) return;
      montrerPortraitPresentateurFixe(info);
      finish();
    };
    video.poster = urlPortrait(info.portrait);
    var clipPath = info.dossier + clip + ".mp4";
    video.src = urlPortrait(clipPath);
    function start(forceMute) {
      if (generation !== generationPortrait) { finish(); return; }
      if (forceMute) video.muted = true;
      var pendingPlay;
      try { pendingPlay = video.play(); } catch (error) {
        if (!forceMute) { start(true); return; }
        finish();
        return;
      }
      if (pendingPlay && pendingPlay.then) {
        pendingPlay.then(function () {}, function () {
          if (!forceMute) start(true);
          else finish();
        });
      }
    }
    start(false);
  }

  function mouvementReduit() {
    var J = Kekun.jeu;

    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function montrerPortraitFixe() {
    var J = Kekun.jeu;
    var $ = J.$;

    var video = $("portrait-video");
    var frame = $("portrait");
    if (frame) frame.classList.remove("is-away");
    if (!video) return;
    generationPortrait += 1;
    montrerPortraitPresentateurFixe(infoPresentateur());
  }

  function showPortraitAway() {
    var J = Kekun.jeu;
    var $ = J.$;

    J.setPortraitHere(false);
    var frame = $("portrait");
    var video = $("portrait-video");
    if (frame) frame.classList.add("is-away");
    if (video) { try { video.pause(); } catch (error) {} }
  }

  function announceTurn(force) {
    var J = Kekun.jeu;
    var afterArrivalOrDelay = J.afterArrivalOrDelay;
    var armNudges = J.armNudges;
    var arreterChrono = J.arreterChrono;
    var chronoActif = J.chronoActif;
    var clearWho = J.clearWho;
    var debug = J.debug;
    var demarrerChronoTour = J.demarrerChronoTour;
    var eliminationActif = J.eliminationActif;
    var etatVf = J.etatVf;
    var game = J.game;
    var hasPhoneSeat = J.hasPhoneSeat;
    var holdHostMic = J.holdHostMic;
    var jouerTourClaudia = J.jouerTourClaudia;
    var langUi = J.langUi;
    var listenTurn = J.listenTurn;
    var mineHasTurn = J.mineHasTurn;
    var peindreChrono = J.peindreChrono;
    var preparerQuestionVf = J.preparerQuestionVf;
    var prochainTourIndex = J.prochainTourIndex;
    var publierSalleAmis = J.publierSalleAmis;
    var publishRoom = J.publishRoom;
    var remoteTurn = J.remoteTurn;
    var renderGame = J.renderGame;
    var tourDeClaudia = J.tourDeClaudia;
    var vraiFauxActif = J.vraiFauxActif;

    if (!game.started) return;
    if (vraiFauxActif() && window.VraiFaux) {
      var vfAnnonce = etatVf();
      var joueurVf = game.players[game.turn];
      var promptVf;
      if (!vfAnnonce.question) preparerQuestionVf();
      promptVf = window.VraiFaux.annonce(vfAnnonce.question, joueurVf ? joueurVf.name : "", langUi());
      setBubble(promptVf);
      setClaudia("parle");
      renderGame();
      speak(promptVf, function () {
        if (!game.started) return;
        setClaudia("ecoute");
        listenTurn();
      }, "vf-tour");
      return;
    }
    if (tourDeClaudia()) {
      jouerTourClaudia();
      return;
    }
    arreterChrono();
    J.setChronoEtat(window.Chrono ? window.Chrono.creer({ duree: game.chronoSec, actif: !!(window.Chrono.actif(game.typeId) || eliminationActif()) }) : null);
    J.setChronoGeleMs(null);
    peindreChrono();
    if (window.Salon && J.roomRole() !== "guest") {
      var next = window.Salon.advancePastDisconnected(game.players, game.turn);
      if (next !== game.turn) {
        game.turn = next;
        renderGame();
        publishRoom();
      }
    }
    if (J.amisRole() === "hote" && game.players[game.turn] && game.players[game.turn].seat === "ami" && game.players[game.turn].connected === false) {
      var saute = game.turn;
      var nAmi = game.players.length;
      var k;
      for (k = 1; k <= nAmi; k++) {
        var cand = game.players[(saute + k) % nAmi];
        if (!(cand && cand.seat === "ami" && cand.connected === false)) {
          game.turn = (saute + k) % nAmi;
          break;
        }
      }
      renderGame();
      publierSalleAmis();
    }
    if (eliminationActif() && game.players[game.turn] && game.players[game.turn].elimine) {
      game.turn = prochainTourIndex(game.turn - 1);
      renderGame();
      publishRoom();
    }
    clearWho();
    J.setVidesSuite(0);
    J.setTaquinClipPlayed(false);
    var prompt = turnPrompt();
    var plan = window.Portrait ? window.Portrait.planTurn({
      multi: hasPhoneSeat(),
      mine: mineHasTurn(),
      here: J.portraitHere()
    }) : { clip: null, here: true, speak: true };
    J.setPortraitHere(plan.here);
    function afterArrival() {
      if (!game.started) return;
      if (!plan.speak) {
        armNudges();
        if (remoteTurn()) holdHostMic(game.players[game.turn]);
        return;
      }
      var marqueTour = {
        n: game.history ? game.history.length : 0,
        turn: game.turn,
        letter: game.required || "",
        at: Date.now()
      };
      if (window.Ecoute && window.Ecoute.tourRedondant && window.Ecoute.tourRedondant({
        force: force === true,
        precedent: J.dernierTour(),
        n: marqueTour.n,
        turn: marqueTour.turn,
        letter: marqueTour.letter,
        at: marqueTour.at
      })) {
        debug("parole · tour ignoré · déjà annoncé");
        armNudges();
        if (remoteTurn()) holdHostMic(game.players[game.turn]);
        else listenTurn();
        return;
      }
      J.setDernierTour(marqueTour);
      preparerParole(prompt);
      setBubble(prompt);
      setClaudia("parle");
      speak(prompt, function () {
      if (!game.started) return;
      armNudges();
      if (remoteTurn()) {
        holdHostMic(game.players[game.turn]);
        return;
      }
      if (J.micEmbedded() || J.micDenied()) {
        setVoiceState("");
        paintMic("neutre");
        renderGame();
        if (chronoActif()) demarrerChronoTour();
        return;
      }
      setClaudia("ecoute");
      listenTurn();
    }, "tour");
    }
    if (plan.clip === "arrivee") playPortraitClip("arrivee", true, afterArrivalOrDelay(afterArrival));
    else if (plan.clip === "depart") playPortraitClip("depart", false, function () { showPortraitAway(); afterArrival(); });
    else if (!plan.here) { showPortraitAway(); afterArrival(); }
    else afterArrival();
  }

  function turnPrompt() {
    var J = Kekun.jeu;
    var categorieActif = J.categorieActif;
    var equipesActif = J.equipesActif;
    var game = J.game;
    var langUi = J.langUi;
    var soloActif = J.soloActif;

    var player = game.players[game.turn];
    if (!player) return "";
    if (categorieActif() && window.Categorie && window.Categorie.annonceTour) {
      return window.Categorie.annonceTour(game.categorieId, player.name, game.required, langUi());
    }
    if (soloActif() && window.Solo && window.Solo.annonceTour) {
      return window.Solo.annonceTour(player.name, game.required, game.niveauId, game.categorieId, langUi());
    }
    if (equipesActif() && window.Equipes) {
      var eqTour = player.equipe === 1 ? 1 : 0;
      var nomEq = (game.nomsEquipes && game.nomsEquipes[eqTour]) || window.Equipes.nomsDefaut(langUi())[eqTour];
      return window.Equipes.annonceTour(nomEq, player.name, game.required, langUi());
    }
    return window.Noms.turnCue(player.name, game.required);
  }

  function explainGame() {
    var J = Kekun.jeu;
    var debug = J.debug;
    var game = J.game;
    var listenTurn = J.listenTurn;

    if (Date.now() < J.explicationJusqua()) {
      debug("accueil · explication déjà dite");
      return;
    }
    J.setExplicationJusqua(Date.now() + 25000);
    var text = window.Phrases ? window.Phrases.t("rules") : "";
    if (!text) return;
    hush();
    speak(text, function () {
      if (J.setup()) speakStep("explique");
      else if (game.started) listenTurn();
    }, "explique");
  }

  function speakStep(chemin) {
    var J = Kekun.jeu;
    var $ = J.$;
    var debug = J.debug;
    var listen = J.listen;
    var listenPurpose = J.listenPurpose;
    var onSetupHeard = J.onSetupHeard;
    var renderGame = J.renderGame;

    if (!J.setup() || J.setup().phase === "done" || J.inscription().silence || J.creditsCoupes()) return;
    var repose = chemin === "silence" || chemin === "repete" || chemin === "replay" || chemin === "explique" || chemin === "pointage" || chemin === "reprise" || chemin === "salon";
    var vivante = !!(J.speechListening() && J.listenSink() && (J.listenSink().purpose === "nombre" || J.listenSink().purpose === "joueur" || J.listenSink().purpose === "memes"));
    var ms = J.inscription().ecouteDepuis ? Date.now() - J.inscription().ecouteDepuis : 0;
    var planQ = window.Enregistre && window.Enregistre.planInvitation ? window.Enregistre.planInvitation({
      ecouteVivante: vivante,
      ecouteMs: vivante ? ms : 8000,
      repose: repose,
      chemin: chemin || "inscription"
    }) : { action: "poser", journal: "" };
    if (planQ.action === "garder") {
      var titreInscription = $("enroll-title");
      var dejaAffiche = !!(titreInscription && J.setup().prompt && titreInscription.textContent === J.setup().prompt);
      if (dejaAffiche) {
        debug("inscription · question gardée · " + (chemin || "inscription") + " · " + ms + " ms");
        return;
      }
      debug("inscription · question mise à jour pendant l'écoute · " + (J.setup().prompt || ""));
    }
    if (planQ.journal) debug(planQ.journal);
    var phase = J.setup().phase;
    J.inscription().voixFinie = 0;
    J.inscription().ecouteDepuis = 0;
    renderGame();
    speak(J.setup().prompt, function () {
      if (!J.setup() || J.setup().phase !== phase || J.inscription().silence || J.creditsCoupes()) return;
      J.inscription().voixFinie = Date.now();
      J.inscription().ecouteMs = 0;
      if (J.micEmbedded() || J.micDenied()) return;
      listen(listenPurpose(phase), onSetupHeard);
    }, "inscription");
  }

  function speakAside(text) {
    var J = Kekun.jeu;
    var RecognitionCtor = J.RecognitionCtor;
    var game = J.game;
    var listenTurn = J.listenTurn;

    speak(text, function () {
      if (game.started && RecognitionCtor()) listenTurn();
    }, "aparte");
  }

  function claudiaOn() {
    var J = Kekun.jeu;
    var $ = J.$;

    var box = $("claudia-parle");
    if (box) return !!box.checked;
    return J.claudiaPref() !== false;
  }

  function setClaudia(etat) {
    var J = Kekun.jeu;
    var $ = J.$;

    var node = $("claudia");
    if (!node || !window.Claudia) return;
    node.className = "claudia " + window.Claudia.expressionClass(etat);
    var hero = document.querySelector(".claudia-hero");
    if (hero) hero.setAttribute("data-etat", etat);
    paintMic(etat);
  }

  function setBubble(text) {
    var J = Kekun.jeu;
    var $ = J.$;

    var node = $("claudia-bubble");
    if (node && text) node.textContent = text;
  }

  function maybePhrase(event, detail) {
    var J = Kekun.jeu;
    var noterRelaisKo = J.noterRelaisKo;
    var noterRelaisOk = J.noterRelaisOk;

    if (!claudiaOn() || !window.Claudia) return;
    if (event === "bon_nom") {
      J.setBonNomCount(J.bonNomCount() + 1);
      if (!window.Claudia.shouldSayBonNom(J.bonNomCount())) return;
    }
    var local = window.Claudia.localLine(event, detail);
    function say(text) {
      if (!text) return;
      setBubble(text);
      speakAside(text);
    }
    if (!window.Relais || !J.relaisClient() || (window.Phrases && !window.Phrases.usePhraseRelay())) {
      say(local);
      return;
    }
    J.relaisClient().phrase({
      evenement: event,
      joueur: detail && detail.joueur ? detail.joueur : "",
      lettre: detail && detail.lettre ? detail.lettre : "",
      nom: detail && detail.nom ? detail.nom : "",
      langue: window.Phrases ? window.Phrases.lang() : "fr"
    }).then(function (data) {
      noterRelaisOk();
      say(data && data.texte ? data.texte : local);
    }, function () {
      noterRelaisKo("/phrase");
      say(local);
    });
  }

  function montrerBandeauPause(oui) {
    var J = Kekun.jeu;
    var $ = J.$;

    var bandeau = $("pause-bandeau");
    if (bandeau) bandeau.hidden = !oui;
  }

  function peindreBandeau(mode) {
    var J = Kekun.jeu;

    if (mode === "ecoute") {
      if (!J.bipDeja()) {
        J.setBipDeja(true);
        bipMicro();
      }
    } else {
      J.setBipDeja(false);
    }
  }

  Kekun.ecouteTour.parole = {
    speak: speak,
    direMaintenant: direMaintenant,
    marquerEcho: marquerEcho,
    montrerRepli: montrerRepli,
    vouloirRelais: vouloirRelais,
    preparerParole: preparerParole,
    bipMicro: bipMicro,
    parlerParRelais: parlerParRelais,
    prononcer: prononcer,
    speechOutputBusy: speechOutputBusy,
    hush: hush,
    plainSpoken: plainSpoken,
    echoOfPrompt: echoOfPrompt,
    setVoiceState: setVoiceState,
    texteEtatVocal: texteEtatVocal,
    showTranscript: showTranscript,
    paintMic: paintMic,
    playPortraitClip: playPortraitClip,
    mouvementReduit: mouvementReduit,
    montrerPortraitFixe: montrerPortraitFixe,
    showPortraitAway: showPortraitAway,
    announceTurn: announceTurn,
    turnPrompt: turnPrompt,
    explainGame: explainGame,
    speakStep: speakStep,
    speakAside: speakAside,
    claudiaOn: claudiaOn,
    setClaudia: setClaudia,
    setBubble: setBubble,
    maybePhrase: maybePhrase,
    montrerBandeauPause: montrerBandeauPause,
    peindreBandeau: peindreBandeau
  };
})(typeof window !== "undefined" ? window : this);

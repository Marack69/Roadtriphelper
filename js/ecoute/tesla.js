/* Chemin Tesla : enregistrement et relais. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecouteTour = Kekun.ecouteTour || {};

  function ecouterParEnregistrement(purpose, onFinal, token, lang, verrou) {
    var J = Kekun.jeu;
    var $ = J.$;
    var armNudges = J.armNudges;
    var debug = J.debug;
    var essayerLecture = J.essayerLecture;
    var game = J.game;
    var hearFragment = J.hearFragment;
    var listen = J.listen;
    var noterCredits = J.noterCredits;
    var noterVide = J.noterVide;
    var partagerExtrait = J.partagerExtrait;
    var retourPriseFaible = J.retourPriseFaible;
    var setHearStatus = J.setHearStatus;
    var setVoiceState = J.setVoiceState;
    var showTranscript = J.showTranscript;
    var speechOutputBusy = J.speechOutputBusy;
    var suiteSilenceInscription = J.suiteSilenceInscription;

    var gen = J.enregGeneration();
    var cleTour = String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "");
    var tenu = Kekun.ecouteTour.nomTenu;
    if (!tenu || tenu.cle !== cleTour) {
      tenu = { texte: "", relance: false, cle: cleTour, essais: 0 };
      Kekun.ecouteTour.nomTenu = tenu;
    }
    var garde = { pending: tenu.texte || "", fini: false, essais: tenu.essais || 0 };
    var ticket = 0;
    var prochain = 0;
    var fileSuite = [];
    var tourne = false;
    var transcriptions = 0;
    function vivant() {
      return token === J.hearToken() && verrou === J.ecouteVerrou() && gen === J.enregGeneration();
    }
    function pensee() {
      return !!(window.Ecoute && window.Ecoute.suitLaPensee && window.Ecoute.suitLaPensee(purpose));
    }
    function marquerSon() {
      J.setDernierSonJoueur(Date.now());
      J.setPageActiveA(Date.now());
    }
    function noterHesitation() {
      var delai = 8000;
      var d = window.Config && window.Config.DELAIS ? window.Config.DELAIS : {};
      if (game.started && window.Noms && window.Noms.delaiTour) {
        delai = window.Noms.delaiTour(game.history ? game.history.length : 0, {
          base: d.attenteBase,
          pas: d.attentePas,
          plafond: d.attentePlafond
        });
      }
      J.setHesitationJusqua(Date.now() + delai);
      marquerSon();
      if (game.started) armNudges();
    }
    function sauverTenu() {
      tenu.texte = garde.pending || "";
      tenu.essais = garde.essais || 0;
      tenu.cle = cleTour;
      Kekun.ecouteTour.nomTenu = tenu;
    }
    function textePartiel(texte) {
      var propre = String(texte || "").replace(/\s+/g, " ").trim();
      if (!propre || purpose !== "tour") return false;
      if (window.Noms && window.Noms.commandOf && window.Noms.commandOf(propre)) return false;
      return !!(window.Enregistre && window.Enregistre.nomPartiel && window.Enregistre.nomPartiel(propre, {
        prenomListe: !!(window.Noms && window.Noms.debutDeNomConnu && window.Noms.debutDeNomConnu(propre)),
        commande: false
      }));
    }
    function validerTexte(texte) {
      var propre = String(texte || "").replace(/\s+/g, " ").trim();
      if (!propre || garde.fini) return;
      var depuisParole = J.speechEndedAt && J.speechEndedAt() ? Date.now() - J.speechEndedAt() : 99999;
      var echoDit = (J.echoOfPrompt && J.echoOfPrompt(propre)) ||
        (window.Claudia && window.Claudia.isEcho && window.Claudia.isEcho(J.saidLog(), propre, Date.now()));
      var echoDebut = window.Enregistre && window.Enregistre.echoDebutPrise && window.Enregistre.echoDebutPrise({
        texte: propre,
        dit: J.lastSpoken ? J.lastSpoken() : "",
        depuisFinParoleMs: depuisParole
      });
      if (echoDit || echoDebut) {
        debug("enreg · écho ignoré · " + propre);
        relancerEcoute(200);
        return;
      }
      garde.fini = true;
      garde.pending = "";
      tenu.texte = "";
      tenu.relance = false;
      tenu.essais = 0;
      J.setHesitationJusqua(0);
      J.setVidesSuite(0);
      if (!J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
      setVoiceState("");
      hearFragment(propre, true, [propre]);
    }
    function passerFile() {
      var i, item;
      if (tourne) return;
      for (i = 0; i < fileSuite.length; i++) {
        if (fileSuite[i].n !== prochain) continue;
        item = fileSuite.splice(i, 1)[0];
        prochain += 1;
        tourne = true;
        try { item.travail(); } catch (error) {
          debug("écoute · suite · " + (error && error.message ? error.message : "erreur"));
        }
        tourne = false;
        passerFile();
        return;
      }
    }
    function quandPret(n, travail) {
      fileSuite.push({ n: n, travail: travail });
      passerFile();
    }
    function finTranscription() {
      transcriptions = Math.max(0, transcriptions - 1);
      J.setTranscriptionEnCours(transcriptions > 0);
    }
    function relancerEcoute(delai) {
      setTimeout(function () {
        if (!vivant() || J.creditsCoupes() || J.enregistrement()) return;
        if (!ouvrirSession()) listen(purpose, onFinal, 1, lang, 0, false, false);
      }, delai);
    }
    function montrerErreur(texte) {
      var avis = $("voice-state");
      setVoiceState("");
      if (avis) {
        avis.hidden = false;
        avis.className = "voice-state";
        avis.textContent = texte;
      }
      var ligne = $("heard-line");
      if (ligne) ligne.textContent = texte;
    }
    function couperSuite(suiteSession) {
      if (!suiteSession || !suiteSession.stop) return;
      suiteSession.ignore = true;
      try { suiteSession.stop(); } catch (error) {}
    }
    function traiterReponse(rep, debutHttp, suiteSession) {
      if (!vivant() || garde.fini) {
        couperSuite(suiteSession);
        return;
      }
      var decision = window.Enregistre.suiteApresReponse(rep.status, rep.corps);
      var ms = Date.now() - debutHttp;
      var plan = null;
      var brut = decision.action === "entendre" ? decision.texte : "";
      if ((decision.action === "entendre" || decision.action === "vide") && window.Ecoute && window.Ecoute.planSuitePrise) {
        plan = window.Ecoute.planSuitePrise({
          texte: brut,
          suiteCommencee: !!(suiteSession && suiteSession.parle)
        });
      }
      if (plan && plan.action !== "accepter") {
        debug(decision.journal + " · " + ms + " ms · " + plan.raison);
        J.setCreditsEchecs(0);
        if (plan.raison === "vide" && pensee() && noterVide("transcription")) {
          couperSuite(suiteSession);
          return;
        }
        if (plan.action === "tenir") {
          garde.pending = window.Ecoute.joindreSuite(garde.pending, plan.texte);
          debug("écoute · suite · " + garde.pending);
        } else if (garde.pending) {
          couperSuite(suiteSession);
          validerTexte(garde.pending);
          return;
        }
        noterHesitation();
        setVoiceState("j-ecoute");
        showTranscript(garde.pending || "J'écoute", true);
        if (!suiteSession && !J.enregistrement()) relancerEcoute(200);
        return;
      }
      if ((plan && plan.action === "accepter") || (!plan && decision.action === "entendre")) {
        var entendu = window.Ecoute && window.Ecoute.joindreSuite
          ? window.Ecoute.joindreSuite(garde.pending, plan ? plan.texte : decision.texte)
          : decision.texte;
        if (textePartiel(entendu) && !tenu.partiel) {
          debug(decision.journal + " · " + ms + " ms · morceau tenu · " + entendu);
          garde.pending = entendu;
          tenu.partiel = true;
          sauverTenu();
          noterHesitation();
          setVoiceState("j-ecoute");
          showTranscript(garde.pending, true);
          couperSuite(suiteSession);
          listen(purpose, onFinal, 1, lang, 0, false, false);
          return;
        }
        debug(decision.journal + " · " + ms + " ms");
        noterRelaisOk();
        J.setCreditsEchecs(0);
        couperSuite(suiteSession);
        validerTexte(entendu);
        return;
      }
      var resume = window.Ecoute && window.Ecoute.resumeCorps ? window.Ecoute.resumeCorps(rep.corps) : "";
      debug(decision.journal + " · " + ms + " ms · HTTP " + rep.status + (resume ? " · " + resume : ""));
      if (rep.status !== 200 || (rep.corps && (rep.corps.erreur || rep.corps.error))) noterRelaisKo("/ecouter");
      else noterRelaisOk();
      if (noterCredits(decision.journal)) return;
      if (suiteSession && suiteSession.parle) {
        noterHesitation();
        return;
      }
      couperSuite(suiteSession);
      montrerErreur(decision.dit);
      setTimeout(function () {
        if (!vivant() || J.creditsCoupes()) return;
        listen(purpose, onFinal, 1, lang, 0, false, false);
      }, 600);
    }
    function ouvrirSession() {
      if (!vivant()) return null;
      if (!window.Enregistre.peutEnregistrer({ claudia: J.speakingNow() || speechOutputBusy(), cachee: !!document.hidden })) {
        return null;
      }
      J.setSpeechListening(true);
      suiteMicro(true);
      var session = window.Enregistre.demarrer({
        reglage: reglageMicro(),
        inscription: purpose === "nombre" || purpose === "joueur" || purpose === "memes",
        attenteMs: (purpose === "nombre" || purpose === "joueur" || purpose === "memes") && window.Enregistre.ATTENTE_INSCRIPTION_MS ? window.Enregistre.ATTENTE_INSCRIPTION_MS : undefined,
        silenceMs: window.Enregistre.silencePour ? window.Enregistre.silencePour(purpose) : undefined,
        journal: function (ligne) { debug(ligne); },
        peut: function () {
          return vivant() && window.Enregistre.peutEnregistrer({
            claudia: J.speakingNow() || speechOutputBusy(),
            cachee: !!document.hidden
          });
        },
        onDebut: function () {
          session.parle = true;
          marquerSon();
          debug("enreg · début");
        },
        onNiveau: function (niveau) {
          if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") {
            if (!J.inscription().niveau || niveau > J.inscription().niveau) J.inscription().niveau = niveau;
          }
        }
      });
      session.parle = false;
      session.ticket = ticket++;
      J.setEnregistrement(session);
      session.promesse.then(function (prise) {
        if (J.enregistrement() === session) J.setEnregistrement(null);
        if (session.ignore) {
          quandPret(session.ticket, function () {
            if (!J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
            essayerLecture();
          });
          return;
        }
        if (!vivant()) {
          quandPret(session.ticket, function () {
            debug("écoute · annulée · jeton périmé" + (prise && prise.pourquoi ? " · " + prise.pourquoi : ""));
            if (!J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
          });
          return;
        }
        if (!prise || !prise.blob || !prise.blob.size) {
          quandPret(session.ticket, function () {
          if (garde.fini) return;
          if (!J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
          suiteMicro(!!J.enregistrement());
          essayerLecture();
          if (prise && (prise.pourquoi === "trop court" || prise.pourquoi === "silencieux")) {
            debug("enreg · ignoré · " + prise.pourquoi + " · " + (prise.ms || 0) + " ms · niveau " + (prise.niveauMax || 0));
          } else {
            debug("enreg · fin · " + (prise && prise.ms ? prise.ms : 0) + " ms · 0 Ko · niveau " + (prise && prise.niveauMax ? prise.niveauMax : 0));
          }
          if (garde.pending && !textePartiel(garde.pending)) {
            validerTexte(garde.pending);
            return;
          }
          if (garde.pending) sauverTenu();
          if ((purpose === "nombre" || purpose === "joueur" || purpose === "memes") && prise && (prise.pourquoi === "trop court" || prise.pourquoi === "silencieux")) {
            retourPriseFaible(purpose);
            return;
          }
          var vraiSilence = !prise || prise.pourquoi === "attente";
          if (pensee() && prise && prise.pourquoi === "attente" && noterVide("attente")) return;
          if (vraiSilence && (purpose === "nombre" || purpose === "joueur" || purpose === "memes")) {
            suiteSilenceInscription(purpose, onFinal, lang);
            return;
          }
          if (!vraiSilence && pensee()) noterHesitation();
          relancerEcoute(200);
          });
          return;
        }
        var ko = prise.blob.size / 1024;
        var koTexte = ko >= 10 ? String(Math.round(ko)) : String(Math.round(ko * 10) / 10);
        debug("enreg · fin · " + prise.ms + " ms · " + koTexte + " Ko · niveau " + (prise.niveauMax || 0));
        partagerExtrait(prise.blob);
        var suiteSession = pensee() ? ouvrirSession() : null;
        if (!suiteSession && !J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
        suiteMicro(!!J.enregistrement());
        essayerLecture();
        setVoiceState("transcrit");
        showTranscript("Je transcris", true);
        var envoi = window.Enregistre.formaterEnvoi({
          langue: lang,
          type: prise.blob.type,
          octets: prise.blob.size
        });
        var debutHttp = Date.now();
        var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + envoi.url;
        var controle = typeof AbortController === "function" ? new AbortController() : null;
        var coupeHttp = setTimeout(function () {
          if (controle) controle.abort();
        }, 8000);
        transcriptions += 1;
        J.setTranscriptionEnCours(true);
        var requete;
        try {
          requete = window.fetch.call(window, url, {
            method: "POST",
            headers: {
              "Content-Type": envoi.headers["Content-Type"],
              "Accept": "application/json"
            },
            body: prise.blob,
            signal: controle ? controle.signal : undefined
          });
        } catch (error) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            if (garde.fini || !vivant()) return;
            debug("enreg · erreur · " + window.Enregistre.erreurMessage(error));
            noterRelaisKo("/ecouter");
            if (suiteSession && suiteSession.parle) {
              noterHesitation();
              return;
            }
            couperSuite(suiteSession);
            setVoiceState("");
            setHearStatus(window.Enregistre.erreurMessage(error));
          });
          return;
        }
        Promise.resolve(requete).then(function (res) {
          return res.json().then(function (corps) {
            return { status: res.status, corps: corps };
          }, function () {
            return { status: res.status, corps: {} };
          });
        }).then(function (rep) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            traiterReponse(rep, debutHttp, suiteSession);
          });
        }, function (error) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            if (!vivant() || garde.fini) return;
            var message = window.Enregistre.erreurMessage(error);
            if (error && error.name === "AbortError") message = "délai 8 s";
            debug("enreg · erreur · " + message);
            noterRelaisKo("/ecouter");
            if (noterCredits(message)) return;
            if (suiteSession && suiteSession.parle) {
              noterHesitation();
              return;
            }
            couperSuite(suiteSession);
            setVoiceState("");
            setHearStatus(message);
            setTimeout(function () {
              if (!vivant() || J.creditsCoupes()) return;
              listen(purpose, onFinal, 1, lang, 0, false, false);
            }, 600);
          });
        });
      }, function (error) {
        if (J.enregistrement() === session) J.setEnregistrement(null);
        quandPret(session.ticket, function () {
          if (session.ignore || garde.fini) return;
          if (!J.enregistrement() && gen === J.enregGeneration()) J.setSpeechListening(false);
          suiteMicro(false);
          essayerLecture();
          if (!vivant()) {
            debug("écoute · annulée · jeton périmé");
            return;
          }
          var message = window.Enregistre.erreurMessage(error);
          debug("enreg · erreur · " + message);
          setVoiceState("");
          setHearStatus(message);
        });
      });
      return session;
    }
    if (!window.Enregistre.peutEnregistrer({ claudia: J.speakingNow() || speechOutputBusy(), cachee: !!document.hidden })) {
      debug("enreg · retenue · " + (document.hidden ? "page cachée" : "Claudia parle"));
      setTimeout(function () {
        if (!vivant()) return;
        listen(purpose, onFinal, 0, lang, 0, false, false);
      }, 400);
      return false;
    }
    J.setListenSink({ token: token, onFinal: onFinal, purpose: purpose });
    if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") J.inscription().ecouteDepuis = Date.now();
    setVoiceState("j-ecoute");
    showTranscript("J'écoute", true);
    if (!ouvrirSession()) {
      setTimeout(function () {
        if (!vivant()) return;
        listen(purpose, onFinal, 0, lang, 0, false, false);
      }, 400);
    }
    return true;
  }

  function suiteMicro(ecoute) {
    var J = Kekun.jeu;
    var atHome = J.atHome;
    var debug = J.debug;

    if (J.microIdle()) {
      clearTimeout(J.microIdle());
      J.setMicroIdle(0);
    }
    if (ecoute || !window.Enregistre || !window.Enregistre.planMicro) return;
    var plan = window.Enregistre.planMicro({
      reglage: reglageMicro(),
      flux: true,
      ecoute: false,
      sansEcouteMs: 0,
      accueil: atHome()
    });
    if (plan.action === "fermer" && window.Enregistre.relacher()) {
      debug("enreg · micro · fermé · " + plan.raison);
      return;
    }
    J.setMicroIdle(setTimeout(function () {
      J.setMicroIdle(0);
      if (J.speechListening() || !window.Enregistre) return;
      var suite = window.Enregistre.planMicro({
        reglage: reglageMicro(),
        flux: true,
        ecoute: false,
        sansEcouteMs: 30000,
        accueil: atHome()
      });
      if (suite.action === "fermer" && window.Enregistre.relacher()) {
        debug("enreg · micro · fermé · " + suite.raison);
      }
    }, 30000));
  }

  function modeEffectif() {
    var J = Kekun.jeu;

    if (!window.Enregistre) return "navigateur";
    var mode = window.Enregistre.choisirMode({
      reglage: reglageEcoute(),
      reseauSuite: J.reseauSuite(),
      tesla: window.Enregistre.tesla(navigator.userAgent || "")
    });
    if (mode === "grok" && reglageEcoute() === "auto" && window.Enregistre.tesla(navigator.userAgent || "")) {
      memoriserBascule("tesla");
    }
    return mode;
  }

  function reglageEcoute() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    return Stockage.lireEcoute();
  }

  function memoriserBascule(pourquoi) {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;
    var debug = J.debug;
    var peindreModeEcoute = J.peindreModeEcoute;

    if (reglageEcoute() === "grok") return;
    Stockage.ecrireEcoute("grok");
    peindreModeEcoute();
    debug("enreg · bascule · " + pourquoi);
  }

  function reglageMicro() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    return Stockage.lireMicroFlux();
  }

  function noterRelaisOk() {
    var J = Kekun.jeu;
    var panneRelais = J.panneRelais;

    if (!panneRelais) return;
    panneRelais.noterSucces();
    montrerPanneRelais(false);
  }

  function noterRelaisKo(path) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var game = J.game;
    var panneRelais = J.panneRelais;

    if (!panneRelais) return;
    if (window.PanneRelais && window.PanneRelais.estJournal(path)) return;
    var plan = panneRelais.noterEchec({ path: path || "/valider" });
    if (plan.annoncer) {
      montrerPanneRelais(true);
      direSynthesePanne(plan.message);
    } else if (plan.local && game && game.started) {
      montrerPanneRelais(true);
    }
    debug("relais · panne · " + (path || "") + " · validation locale");
  }

  function sonderRelais() {
    var J = Kekun.jeu;

    if (!J.relaisClient() || !J.relaisClient().lireNoms) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    J.relaisClient().lireNoms().then(function () {
      noterRelaisOk();
    }, function () {});
  }

  function textePanneRelais() {
    var J = Kekun.jeu;
    var panneRelais = J.panneRelais;

    if (window.Phrases && window.Phrases.t) return window.Phrases.t("relaisPanne");
    if (panneRelais) return panneRelais.message();
    return "Connexion perdue : je vérifie les noms avec la liste de l'auto.";
  }

  function montrerPanneRelais(visible) {
    var J = Kekun.jeu;
    var $ = J.$;

    var node = $("relais-panne");
    if (!node) return;
    if (!visible) {
      node.hidden = true;
      node.textContent = "";
      document.body.classList.remove("relais-panne");
      return;
    }
    node.hidden = false;
    node.textContent = textePanneRelais();
    document.body.classList.add("relais-panne");
  }

  function direSynthesePanne(texte) {
    var J = Kekun.jeu;
    var speak = J.speak;

    if (!texte) return;
    try {
      if (window.speechSynthesis && typeof SpeechSynthesisUtterance === "function") {
        var utter = new SpeechSynthesisUtterance(texte);
        utter.lang = window.Phrases ? window.Phrases.speechCode() : "fr-CA";
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch (error) {}
    speak(texte, function () {}, "panne-relais");
  }

  function relayLang() {
    var J = Kekun.jeu;

    if (J.roomRole() === "guest" && (J.roomLang() === "en" || J.roomLang() === "fr")) return J.roomLang();
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  Kekun.ecouteTour.tesla = {
    ecouterParEnregistrement: ecouterParEnregistrement,
    suiteMicro: suiteMicro,
    modeEffectif: modeEffectif,
    reglageEcoute: reglageEcoute,
    memoriserBascule: memoriserBascule,
    reglageMicro: reglageMicro,
    noterRelaisOk: noterRelaisOk,
    noterRelaisKo: noterRelaisKo,
    sonderRelais: sonderRelais,
    textePanneRelais: textePanneRelais,
    montrerPanneRelais: montrerPanneRelais,
    direSynthesePanne: direSynthesePanne,
    relayLang: relayLang
  };
})(typeof window !== "undefined" ? window : this);

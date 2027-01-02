/* Recherche dans la base, sons et décision de Claudia. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.validation = Kekun.validation || {};

  function outilsSon() {
    var J = Kekun.jeu;

    return { Noms: window.Noms, Voix: window.Voix };
  }

  function modeValidation() {
    var J = Kekun.jeu;
    var modeRecherche = J.modeRecherche;

    if (J.panneRelais && J.panneRelais.validationLocale(typeof navigator !== "undefined" ? navigator : null)) {
      return "essentiel";
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "essentiel";
    return modeRecherche();
  }

  function wikiSur(demande, person) {
    var J = Kekun.jeu;

    if (!person || !person.ok || person.source === "choix" || !person.name || !window.Personnes || !window.Noms) return false;
    if (J.game.required && !window.Noms.firstNameMatches(person.name, J.game.required)) return false;
    if (window.Noms.alreadySaid(J.game.counts, person.name)) return false;
    var norm = function (n) { return window.Noms.normalizeName(n); };
    return window.Personnes.namesMatch(demande, person.name, norm) || window.Personnes.nomsProches(demande, person.name);
  }

  function accepterSon(nom, description) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var proposerNom = J.proposerNom;
    var refuserNom = J.refuserNom;
    var scoringPlayer = J.scoringPlayer;
    var setClaudia = J.setClaudia;

    var info = window.Noms.chainInfo(nom);
    if (!info) {
      refuserNom();
      return;
    }
    var person = {
      ok: true,
      source: "son",
      name: nom,
      description: description || "",
      image: "",
      sitelinks: 0,
      query: nom
    };
    debug("son · accepté · " + nom);
    setClaudia("content");
    if (proposerNom(nom, info, person, scoringPlayer()) && window.Personnes) {
      window.Personnes.illustrate(nom, personOptions(J.personToken()));
    }
  }

  function trancherNom(raw, suite) {
    var J = Kekun.jeu;
    var avancerTour = J.avancerTour;
    var chargerSons = J.chargerSons;
    var debug = J.debug;
    var direRefus = J.direRefus;
    var noterRelaisKo = J.noterRelaisKo;
    var noterRelaisOk = J.noterRelaisOk;
    var proposerNom = J.proposerNom;
    var scoringPlayer = J.scoringPlayer;
    var setClaudia = J.setClaudia;
    var setVoiceState = J.setVoiceState;
    var sonderRelais = J.sonderRelais;
    var stopListening = J.stopListening;

    if (!window.Sons || !window.Noms) { suite({ grok: true }); return; }
    if (window.Noms.precedeDeHey && window.Noms.precedeDeHey(raw)) { suite({ grok: true }); return; }
    if (window.Sons.estVide(raw, { Noms: window.Noms, Voix: window.Voix, lettre: J.game.required || "" })) {
      direRefus({ action: "refuser", raison: "pas un nom" });
      return;
    }
    var token = J.personToken();
    var tour = J.tourJeton();
    var mode = modeValidation();
    var clos = false;
    function vivant() {
      return token === J.personToken() && tour === J.tourJeton() && J.game.started;
    }
    function gagner(fn) {
      if (clos || !vivant()) return;
      clos = true;
      fn();
    }
    chargerSons().then(function (index) {
      if (!vivant()) return;
      var demande = window.Noms.extractSpokenName(raw) || raw;
      var wiki = null;
      window.Sons.resoudre({
        index: index,
        phrase: raw,
        lettre: J.game.required || "",
        counts: J.game.counts,
        mode: mode,
        alternatives: J.dernieresLectures ? J.dernieresLectures() : [],
        Noms: window.Noms,
        Voix: window.Voix,
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        delai: 3000,
        valider: function (corps) {
          var suivi = J.suiviValider();
          var reprise = window.Voix && window.Voix.planRepriseValider ? window.Voix.planRepriseValider({
            nom: cleSuiviValider(corps && corps.nom ? corps.nom : raw),
            suiviNom: suivi && suivi.nom,
            jeton: suivi && suivi.tour,
            avant: tour,
            courant: J.tourJeton(),
            fini: !!(suivi && suivi.fini),
            enCours: !!(suivi && suivi.promesse && !suivi.fini)
          }) : { action: "appeler" };
          if (reprise.action === "reutiliser" && suivi && suivi.promesse) {
            debug("son · valider repris");
            return suivi.promesse;
          }
          if (modeValidation() === "essentiel" || Date.now() < J.grokFroidJusqua() || !J.relaisClient() || !J.relaisClient().valider) {
            if (modeValidation() === "essentiel") sonderRelais();
            return Promise.reject({ erreur: "froid" });
          }
          setVoiceState("cherche");
          stopListening();
          var depuis = Date.now();
          debug("son · candidats · " + (corps.alternatives || []).join(" | "));
          var delaiBaseNoms = window.Config && window.Config.DELAIS && typeof window.Config.DELAIS.baseNomsMs === "number"
            ? window.Config.DELAIS.baseNomsMs : 1500;
          var lettreBaseOk = !J.game.required || !window.Noms.firstNameMatches || window.Noms.firstNameMatches(demande, J.game.required);
          var verifBase = (window.Amis && typeof window.Amis.verifierNom === "function" && lettreBaseOk)
            ? window.Amis.verifierNom(demande, { timeoutMs: delaiBaseNoms })
            : Promise.resolve({ ok: false, trouve: false });
          return verifBase.then(function (repBase) {
            if (repBase && repBase.trouve && repBase.nom &&
                (!J.game.required || !window.Noms.firstNameMatches || window.Noms.firstNameMatches(repBase.nom, J.game.required)) &&
                !window.Noms.alreadySaid(J.game.counts, repBase.nom)) {
              var descBase = (repBase.themes && repBase.themes.length ? repBase.themes[0] : "") + (repBase.pays ? " · " + repBase.pays : "");
              debug("base-noms · trouvé · " + (Date.now() - depuis) + " ms · " + repBase.nom);
              return { ok: true, connu: true, confiance: 1, nom_officiel: repBase.nom, description: descBase };
            }
            return J.relaisClient().valider(corps, 3000);
          }).then(function (data) {
            J.setGrokEchecs(0);
            noterRelaisOk();
            debug("son · pro · " + (Date.now() - depuis) + " ms · " + (data && data.nom_officiel ? data.nom_officiel : "inconnu"));
            return data;
          }, function (error) {
            J.setGrokEchecs(J.grokEchecs() + 1);
            if (J.grokEchecs() >= 2) J.setGrokFroidJusqua(Date.now() + 60000);
            noterRelaisKo("/valider");
            debug("son · pro · " + (Date.now() - depuis) + " ms · erreur");
            return Promise.reject(error);
          });
        }
      }).then(function (decision) {
        if (!vivant()) return;
        if (J.suiviValider() && J.suiviValider().applique) return;
        debug("son · " + mode + " · " + (decision.action || "") + " · " + (decision.nom || decision.raison || ""));
        if (decision.repli === "essentiel" && mode === "pro") {
          noterRelaisKo("/valider");
          window.Sons.resoudre({
            index: index,
            phrase: raw,
            lettre: J.game.required || "",
            counts: J.game.counts,
            mode: "essentiel",
            alternatives: J.dernieresLectures ? J.dernieresLectures() : [],
            Noms: window.Noms,
            Voix: window.Voix,
            langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr"
          }).then(function (local) {
            if (!vivant()) return;
            if (local.action === "accepter" && local.nom) {
              gagner(function () { accepterSon(local.nom, local.description); });
              return;
            }
            suite({ grok: false });
          }, function () { suite({ grok: false }); });
          return;
        }
        if (decision.action === "aucun" || decision.raison === "vide" || decision.raison === "son faible") {
          gagner(function () { direRefus({ action: "refuser", raison: "pas un nom" }); });
          return;
        }
        if (decision.action === "accepter" && decision.nom) {
          gagner(function () { accepterSon(decision.nom, decision.description); });
          return;
        }
        if (clos) return;
        if (window.Noms.pasUnNom && window.Noms.pasUnNom(raw)) {
          gagner(function () { direRefus({ action: "refuser", raison: "pas un nom" }); });
          return;
        }
        if (mode === "pro" && decision.action === "refuser") {
          gagner(function () {
            avancerTour("refus");
            if (decision.raison === "lettre") direRefus({ action: "refuser", raison: "lettre", nom: decision.nom });
            else if (decision.raison === "deja") direRefus({ action: "refuser", raison: "deja", nom: decision.nom });
            else direRefus({ action: "refuser", raison: "inconnu", forme: "nom", nom: decision.nom || demande });
          });
          return;
        }
        var suiteLocale = function () { gagner(function () { suite({ grok: false }); }); };
        if (!wiki) { suiteLocale(); return; }
        wiki.then(function (person) {
          if (!vivant() || clos) return;
          if (wikiSur(demande, person)) {
            gagner(function () {
              var info = window.Noms.chainInfo(person.name);
              if (!info) { suite({ grok: false }); return; }
              setClaudia("content");
              proposerNom(person.name, info, person, scoringPlayer());
            });
            return;
          }
          suiteLocale();
        }, suiteLocale);
      }, function () {
        if (!clos && vivant() && !(J.suiviValider() && J.suiviValider().applique)) suite({ grok: false });
      });
    }, function () { suite({ grok: mode !== "essentiel" }); });
  }

  function cleSuiviValider(nom) {
    var J = Kekun.jeu;

    var extrait = window.Noms && window.Noms.extractSpokenName ? (window.Noms.extractSpokenName(nom) || nom) : nom;
    if (window.Noms && window.Noms.normalizeName) return window.Noms.normalizeName(extrait || nom);
    return String(extrait || nom || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function reutiliserValider(raw, info, player, repli, jetonAvant) {
    var J = Kekun.jeu;
    var debug = J.debug;

    var suivi = J.suiviValider();
    if (!suivi || !window.Voix || !window.Voix.planRepriseValider) return false;
    var plan = window.Voix.planRepriseValider({
      nom: cleSuiviValider(raw),
      suiviNom: suivi.nom,
      jeton: suivi.jeton,
      avant: jetonAvant,
      courant: J.personToken(),
      fini: !!suivi.fini,
      enCours: !suivi.fini && !!suivi.promesse
    });
    if (plan.action !== "reutiliser") return false;
    var jetonAppliquer = J.personToken();
    function appliquerData(data) {
      if (jetonAppliquer !== J.personToken() || !J.game.started) return;
      if (!data) {
        if (repli) repli();
        return;
      }
      var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
      ecrireCacheGrok(raw, { decision: decision }, decision.action === "accepter");
      debug("validation · reprise · " + raw);
      appliquerDecisionGrok(raw, info, player, jetonAppliquer, decision, 0, repli);
    }
    if (suivi.fini) {
      if (suivi.erreur) {
        if (repli) repli();
      } else appliquerData(suivi.data);
    } else {
      suivi.promesse.then(appliquerData, function () { if (repli) repli(); });
    }
    return true;
  }

  function refuserAvecGrok(raw) {
    var J = Kekun.jeu;
    var repliValidation = J.repliValidation;
    var scoringPlayer = J.scoringPlayer;

    var jetonAvant = J.personToken();
    trancherNom(raw, function (opts) {
      if (opts && opts.grok) {
        var extrait = window.Noms.extractSpokenName(raw) || raw;
        var info = window.Noms.chainInfo(extrait);
        if (reutiliserValider(raw, info, scoringPlayer(), function () { repliValidation(raw); }, jetonAvant)) return;
        J.setPersonToken(J.personToken() + 1);
        validerParGrok(raw, info, scoringPlayer(), J.personToken(), function () { repliValidation(raw); });
        return;
      }
      repliValidation(raw);
    });
  }

  function cleCacheGrok(nom) {
    var J = Kekun.jeu;

    return "grok:" + window.Noms.normalizeName(nom);
  }

  function lireCacheGrok(nom) {
    var J = Kekun.jeu;

    if (!J.personCache || !J.personCache.get) return null;
    var hit = J.personCache.get(cleCacheGrok(nom));
    if (!hit || typeof hit !== "object") return null;
    if (typeof hit.until === "number" && hit.until < Date.now()) return null;
    return hit;
  }

  function ecrireCacheGrok(nom, record, positif) {
    var J = Kekun.jeu;

    if (!J.personCache || !J.personCache.set) return;
    record.until = Date.now() + (positif ? 30 * 24 * 60 * 60 * 1000 : 6 * 60 * 60 * 1000);
    J.personCache.set(cleCacheGrok(nom), record);
  }

  function validerParGrok(nom, info, player, token, repli) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var noterRelaisKo = J.noterRelaisKo;
    var noterRelaisOk = J.noterRelaisOk;
    var retryTurn = J.retryTurn;
    var setVoiceState = J.setVoiceState;
    var sonderRelais = J.sonderRelais;
    var stopListening = J.stopListening;

    if (token !== J.personToken() || !J.game.started) return;
    var cache = lireCacheGrok(nom);
    if (cache && cache.decision) {
      appliquerDecisionGrok(nom, info, player, token, cache.decision, 0, repli);
      return;
    }
    if (modeValidation() === "essentiel" || Date.now() < J.grokFroidJusqua() || !J.relaisClient() || !J.relaisClient().valider) {
      debug("validation · grok · " + nom + " · 0 ms · erreur");
      setVoiceState("");
      if (modeValidation() === "essentiel") sonderRelais();
      if (repli) repli();
      else retryTurn(window.Phrases ? window.Phrases.t("verif") : "Je ne peux pas vérifier pour l'instant, essaie un autre nom.");
      return;
    }
    setVoiceState("cherche");
    stopListening();
    var depuis = Date.now();
    var autres = window.Voix && window.Voix.alternativesGrok ? window.Voix.alternativesGrok(nom, J.dernieresLectures()) : [];
    J.relaisClient().valider({
      nom: nom,
      lettre: J.game.required || "",
      langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
      alternatives: autres
    }, 3000).then(function (data) {
      if (token !== J.personToken() || !J.game.started) return;
      J.setGrokEchecs(0);
      noterRelaisOk();
      var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
      var ms = Date.now() - depuis;
      var cout = data && data.usage && typeof data.usage.cout_usd === "number" ? " · " + data.usage.cout_usd + " usd" : "";
      debug("validation · grok · " + nom + " · " + ms + " ms · " + (decision.action === "accepter" ? "connu" : "inconnu") + cout);
      ecrireCacheGrok(nom, { decision: decision }, decision.action === "accepter");
      appliquerDecisionGrok(nom, info, player, token, decision, ms, repli);
    }, function (error) {
      if (token !== J.personToken() || !J.game.started) return;
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: "erreur", status: 0 };
      J.setGrokEchecs(J.grokEchecs() + 1);
      if (J.grokEchecs() >= 2) J.setGrokFroidJusqua(Date.now() + 60000);
      noterRelaisKo("/valider");
      debug("validation · grok · " + nom + " · " + (Date.now() - depuis) + " ms · erreur");
      setVoiceState("");
      if (repli) repli();
      else retryTurn(window.Phrases ? window.Phrases.t("verif") : "Je ne peux pas vérifier pour l'instant, essaie un autre nom.");
    });
  }

  function appliquerDecisionGrok(nom, info, player, token, decision, ms, repli) {
    var J = Kekun.jeu;
    var direRefus = J.direRefus;
    var proposerNom = J.proposerNom;
    var refuserNom = J.refuserNom;
    var setClaudia = J.setClaudia;

    if (token !== J.personToken() || !J.game.started) return;
    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: nom,
      lettre: J.game.required || "",
      counts: J.game.counts,
      decision: decision,
      noms: window.Noms
    }) : null;
    if (plan && plan.action === "accepter") {
      var person = {
        ok: true,
        source: "grok",
        name: plan.nom,
        description: plan.description || (decision && decision.description) || "",
        image: "",
        sitelinks: 0,
        query: nom
      };
      var playedInfo = window.Noms.chainInfo(plan.nom) || info;
      if (!playedInfo) {
        if (repli) repli();
        else refuserNom();
        return;
      }
      setClaudia("content");
      proposerNom(plan.nom, playedInfo, person, player);
      return;
    }
    if (plan && plan.action === "refuser") {
      direRefus(plan);
      return;
    }
    if (decision && decision.action === "accepter") {
      var secours = {
        ok: true,
        source: "grok",
        name: decision.nom,
        description: decision.description,
        image: "",
        sitelinks: 0,
        query: nom
      };
      var secoursInfo = window.Noms.chainInfo(decision.nom) || info;
      if (!secoursInfo) {
        refuserNom();
        return;
      }
      setClaudia("content");
      proposerNom(decision.nom, secoursInfo, secours, player);
      return;
    }
    refuserNom();
  }

  function personOptions(token) {
    var J = Kekun.jeu;
    var renderBillboard = J.renderBillboard;
    var renderFound = J.renderFound;
    var renderHistory = J.renderHistory;
    var saveGame = J.saveGame;

    return {
      normalize: function (n) { return window.Noms.normalizeName(n); },
      localKnown: function (n) { return !!window.Noms.knownLabel(n); },
      localLabel: function (n) { return window.Noms.knownLabel(n); },
      cache: J.personCache,
      timeout: window.Config && window.Config.DELAIS ? window.Config.DELAIS.wikidataMs : 1600,
      lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
      onPhoto: function (person) {
        if (token !== J.personToken() || !J.game.started || !person || !person.image) return;
        if (!J.game.history.length) return;
        var last = J.game.history[J.game.history.length - 1];
        var shown = window.Noms.normalizeName(last.name);
        var asked = window.Noms.normalizeName(person.query || "");
        var official = window.Noms.normalizeName(person.name || "");
        if (shown !== asked && shown !== official) return;
        last.image = person.image;
        if (typeof person.description === "string" && person.description) last.description = person.description;
        if (typeof person.sitelinks === "number") last.sitelinks = person.sitelinks;
        renderFound();
        renderBillboard();
        renderHistory();
        saveGame();
      }
    };
  }

  Kekun.validation.base = {
    outilsSon: outilsSon,
    modeValidation: modeValidation,
    wikiSur: wikiSur,
    accepterSon: accepterSon,
    trancherNom: trancherNom,
    cleSuiviValider: cleSuiviValider,
    reutiliserValider: reutiliserValider,
    refuserAvecGrok: refuserAvecGrok,
    cleCacheGrok: cleCacheGrok,
    lireCacheGrok: lireCacheGrok,
    ecrireCacheGrok: ecrireCacheGrok,
    validerParGrok: validerParGrok,
    appliquerDecisionGrok: appliquerDecisionGrok,
    personOptions: personOptions
  };
})(typeof window !== "undefined" ? window : this);

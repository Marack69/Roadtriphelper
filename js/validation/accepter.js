/* Acceptation d'un nom proposé. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.validation = Kekun.validation || {};

  function commitCelebrity(raw, fromKeyboard, suivi) {
    var J = Kekun.jeu;
    var $ = J.$;
    var armSearch = J.armSearch;
    var debug = J.debug;
    var direRefus = J.direRefus;
    var hideChoices = J.hideChoices;
    var hidePerson = J.hidePerson;
    var hideSearch = J.hideSearch;
    var lettreRefusee = J.lettreRefusee;
    var noterErreurCoop = J.noterErreurCoop;
    var noterErreurDefi = J.noterErreurDefi;
    var noterErreurElimination = J.noterErreurElimination;
    var personOptions = J.personOptions;
    var proposerNom = J.proposerNom;
    var refuserLettre = J.refuserLettre;
    var refuserNom = J.refuserNom;
    var rejectEcho = J.rejectEcho;
    var repliValidation = J.repliValidation;
    var retryTurn = J.retryTurn;
    var scoringPlayer = J.scoringPlayer;
    var setGameMsg = J.setGameMsg;
    var showTranscript = J.showTranscript;
    var trancherNom = J.trancherNom;
    var validerParGrok = J.validerParGrok;

    if (!J.game.started || !J.game.players.length) return;
    if (window.Voix && window.Voix.budget) {
      var coup = window.Voix.budget(J.appelsRecherche(), "commitCelebrity", Date.now(), 6);
      J.setAppelsRecherche(coup.memoire);
      if (coup.bloque) {
        if (coup.detectee) debug("boucle détectée · commitCelebrity");
        hideSearch();
        retryTurn("Répète, s'il te plaît.");
        return;
      }
    }
    if (rejectEcho(raw)) return;
    if (!raw) {
      setGameMsg("Écris un nom complet. Par exemple : Céline Dion.", "bad");
      retryTurn("Un nom complet.");
      return;
    }
    var cleaned = window.Noms.extractSpokenName(raw) || raw;
    suivi = suivi || {};
    var origine = suivi.origine || cleaned;
    var elargiFait = !!suivi.elargiFait;
    if (!suivi.sonFait) {
      trancherNom(raw, function (opts) {
        commitCelebrity(raw, fromKeyboard, {
          origine: origine,
          elargiFait: elargiFait,
          sonFait: true,
          sansGrok: !(opts && opts.grok)
        });
      });
      return;
    }
    var info = window.Noms.chainInfo(cleaned);
    var initial = window.Noms.firstNameLetter(cleaned);
    if (!info || !initial) {
      setGameMsg("Je ne trouve pas de lettre dans ce nom. Essaie Marc Messier.", "bad");
      if ($("celebrity")) $("celebrity").value = raw;
      retryTurn("Pas de lettre.");
      return;
    }
    var planNom = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: raw,
      lettre: J.game.required || "",
      counts: J.game.counts,
      noms: window.Noms
    }) : null;
    if (planNom && planNom.action === "valider") {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      if (!suivi.sansGrok) {
        var extraitGrok = window.Noms.extractSpokenName(raw) || raw;
        J.setPersonToken(J.personToken() + 1);
        validerParGrok(raw, window.Noms.chainInfo(extraitGrok), scoringPlayer(), J.personToken(), function () { repliValidation(raw); });
      } else {
        repliValidation(raw);
      }
      return;
    }
    if (planNom && planNom.action === "refuser" && (planNom.raison === "lettre" || planNom.raison === "pas un nom")) {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      direRefus(planNom);
      return;
    }
    if (lettreRefusee(cleaned)) {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      refuserLettre();
      return;
    }
    var key = window.Noms.normalizeName(cleaned);
    if (window.Noms.alreadySaid(J.game.counts, cleaned)) {
      setGameMsg("« " + cleaned + " » a déjà été dit.", "bad");
      if ($("celebrity")) $("celebrity").value = "";
      showTranscript(cleaned, false);
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      retryTurn(window.Phrases ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" }) : "Déjà dit, " + (scoringPlayer() ? scoringPlayer().name : "toi") + ".");
      return;
    }
    J.setPersonToken(J.personToken() + 1);
    var token = J.personToken();
    var player = scoringPlayer();
    var chercheDepuis = Date.now();
    var opts = personOptions(token);
    function finishPerson(person) {
      if (token !== J.personToken() || !J.game.started) return;
      debug("comprehension · recherche · " + cleaned + " · " + (Date.now() - chercheDepuis) + " ms · " + (person && person.ok ? "trouvé" : "introuvable") + " · " + (person && person.source ? person.source : ""));
      hideSearch();
      var longer = J.answerState() && J.answerState().text ? J.answerState().text : "";
      var variante = "";
      if (!opts.varianteFaite && window.Voix && window.Voix.variantes) {
        var vars = window.Voix.variantes(cleaned, { lettre: J.game.required });
        var vi;
        for (vi = 0; vi < vars.length; vi++) {
          if (vars[vi].score >= 0.7 && window.Noms.normalizeName(vars[vi].texte) !== key) {
            variante = vars[vi].texte;
            break;
          }
        }
      }
      var plan = window.Voix && window.Voix.planRecherche ? window.Voix.planRecherche({
        origine: origine,
        cleaned: cleaned,
        longer: longer,
        elargiFait: elargiFait,
        varianteFaite: !!opts.varianteFaite,
        personOk: !!(person && person.ok),
        source: person && person.source ? person.source : "",
        variante: variante
      }) : { action: person && person.ok ? "accepter" : "ajouter" };
      if (plan.action === "elargir") {
        debug("recherche élargie · " + plan.suivant);
        commitCelebrity(plan.suivant, false, { origine: origine, elargiFait: true });
        return;
      }
      hideSearch();
      if (person && person.source === "choix" && person.choices && person.choices.length) {
        refuserNom();
        return;
      }
      if (plan.action === "variante" && window.Personnes) {
        opts.varianteFaite = true;
        debug("comprehension · variantes · " + cleaned + " | " + plan.suivant + " (0.72)");
        cleaned = plan.suivant;
        key = window.Noms.normalizeName(cleaned);
        info = window.Noms.chainInfo(cleaned) || info;
        window.Personnes.lookup(cleaned, opts).then(finishPerson, function () {
          finishPerson({ ok: false, source: "offline" });
        });
        return;
      }
      if (!person || !person.ok) {
        hidePerson();
        var pose = origine || cleaned;
        var poseInfo = window.Noms.chainInfo(pose) || info;
        if (person && (person.source === "miss" || person.source === "offline")) {
          if (suivi.sansGrok) {
            refuserNom();
            return;
          }
          validerParGrok(pose, poseInfo, player, token);
          return;
        }
        refuserNom();
        return;
      }
      var played = window.Noms.preserveSpoken(cleaned, cleaned);
      var playedInfo = info;
      if (person.name && window.Noms.normalizeName(person.name) === key) {
        var renamed = window.Noms.chainInfo(person.name);
        if (renamed) {
          played = window.Noms.preserveSpoken(cleaned, person.name);
          playedInfo = window.Noms.chainInfo(played) || renamed;
        }
      }
      if (proposerNom(played, playedInfo, person, player) && !person.image && window.Personnes) {
        window.Personnes.illustrate(cleaned, opts);
      }
    }
    if (!window.Personnes) {
      finishPerson(window.Noms.notorietyPoints(cleaned) === 2
        ? { ok: true, source: "local", name: window.Noms.knownLabel(cleaned) || cleaned, image: "" }
        : { ok: false, source: "offline" });
      return;
    }
    var peeked = window.Personnes.peek(cleaned, opts);
    if (peeked) {
      finishPerson(peeked);
      return;
    }
    hidePerson();
    hideChoices();
    armSearch(cleaned);
    debug("recherche sans couper l'écoute · " + cleaned);
    var delaiNoms = window.Config && window.Config.DELAIS && typeof window.Config.DELAIS.baseNomsMs === "number"
      ? window.Config.DELAIS.baseNomsMs : 1500;
    function chercherPersonnes() {
      if (token !== J.personToken() || !J.game.started) return;
      window.Personnes.lookup(cleaned, opts).then(finishPerson, function () {
        finishPerson({ ok: false, source: "offline" });
      });
    }
    if (window.Amis && typeof window.Amis.verifierNom === "function") {
      window.Amis.verifierNom(cleaned, { timeoutMs: delaiNoms }).then(function (rep) {
        if (token !== J.personToken() || !J.game.started) return;
        if (rep && rep.trouve && rep.nom &&
            (!J.game.required || window.Noms.firstNameMatches(rep.nom, J.game.required)) &&
            !window.Noms.alreadySaid(J.game.counts, rep.nom)) {
          var desc = (rep.themes && rep.themes.length ? rep.themes[0] : "") + (rep.pays ? " · " + rep.pays : "");
          finishPerson({
            ok: true,
            source: "base-noms",
            name: rep.nom,
            description: desc,
            image: "",
            sitelinks: rep.popularite || 0,
            qid: rep.qid || "",
            themes: rep.themes || []
          });
          return;
        }
        chercherPersonnes();
      }, chercherPersonnes);
    } else {
      chercherPersonnes();
    }
  }

  function acceptPlayed(played, info, person, player) {
    var J = Kekun.jeu;
    var $ = J.$;
    var animerDouble = J.animerDouble;
    var announceTurn = J.announceTurn;
    var avancerTour = J.avancerTour;
    var categorieActif = J.categorieActif;
    var coopActif = J.coopActif;
    var debug = J.debug;
    var eliminationActif = J.eliminationActif;
    var endGame = J.endGame;
    var equipesActif = J.equipesActif;
    var hidePerson = J.hidePerson;
    var joueurClaudia = J.joueurClaudia;
    var joueurHumainSolo = J.joueurHumainSolo;
    var langUi = J.langUi;
    var lettreRefusee = J.lettreRefusee;
    var magasinAmisLocal = J.magasinAmisLocal;
    var noterErreurCoop = J.noterErreurCoop;
    var noterErreurDefi = J.noterErreurDefi;
    var noterErreurElimination = J.noterErreurElimination;
    var noterNomDefi = J.noterNomDefi;
    var noterTourFait = J.noterTourFait;
    var noterTourSolo = J.noterTourSolo;
    var optionsCoop = J.optionsCoop;
    var passerAuSuivant = J.passerAuSuivant;
    var poidsNom = J.poidsNom;
    var publierSalleAmis = J.publierSalleAmis;
    var publishRoom = J.publishRoom;
    var refuserLettre = J.refuserLettre;
    var renderGame = J.renderGame;
    var retryTurn = J.retryTurn;
    var saveGame = J.saveGame;
    var scoringPlayer = J.scoringPlayer;
    var setBubble = J.setBubble;
    var setClaudia = J.setClaudia;
    var setGameMsg = J.setGameMsg;
    var showTranscript = J.showTranscript;
    var soloActif = J.soloActif;
    var speak = J.speak;

    var playedKey = window.Noms.normalizeName(played);
    if (!playedKey || window.Noms.alreadySaid(J.game.counts, played)) {
      setGameMsg("« " + played + " » a déjà été dit.", "bad");
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      retryTurn(window.Phrases ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" }) : "Déjà dit, " + (scoringPlayer() ? scoringPlayer().name : "toi") + ".");
      return false;
    }
    if (lettreRefusee(played)) {
      refuserLettre();
      return false;
    }
    avancerTour("tour");
    var award = window.Noms.awardedPoints(played);
    /* Catégorie du mois : un nom de la catégorie compte double, après le double des mêmes initiales (jusqu'à x4). */
    var moisApi = window.Kekun && window.Kekun.mois;
    var bonusMois = !!(moisApi && typeof moisApi.facteur === "function" && moisApi.facteur(played, person) === 2);
    if (bonusMois) {
      award = {
        total: award.total * 2,
        base: award.base,
        detail: award.detail,
        doubled: award.doubled,
        factor: (award.factor || 1) * 2
      };
    }
    var elapsed = J.chronoGeleMs();
    if (elapsed == null && J.chronoEtat() && window.Chrono) elapsed = window.Chrono.ecouleMs(J.chronoEtat());
    var points = window.Chrono && window.Chrono.actif(J.game.typeId)
      ? window.Chrono.pointsTour(award.total, elapsed, "ok")
      : award.total;
    if (eliminationActif()) points = award.total;
    var bonusCategorie = 0;
    if (categorieActif() && window.Categorie) {
      bonusCategorie = window.Categorie.bonusPeuCourant(poidsNom(played));
      points += bonusCategorie;
    }
    var bonus = window.Chrono && window.Chrono.actif(J.game.typeId) && window.Chrono.bonusRapide(elapsed);
    var messageBonusCoop = "";
    if (award.doubled) window.Noms.claimCelebration(J.game.celebrated, window.Noms.identityKey(played));
    if (bonusMois && window.Kekun.effetsMois && typeof window.Kekun.effetsMois.celebrer === "function") {
      try { window.Kekun.effetsMois.celebrer(); } catch (erreurMois) { debug("catégorie du mois · effet · " + (erreurMois && erreurMois.message)); }
    }
    J.game.counts[window.Noms.identityKey(played)] = 1;
    J.game.scores[player.id] = (J.game.scores[player.id] || 0) + points;
    J.game.history.push({
      playerId: player.id,
      playerName: player.name,
      name: played,
      letter: info.letter,
      kind: info.kind,
      source: info.source,
      points: points,
      doubled: !!award.doubled,
      occurrence: 1,
      image: person && person.image ? person.image : "",
      description: person && person.description ? String(person.description) : "",
      sitelinks: person && typeof person.sitelinks === "number" ? person.sitelinks : 0
    });
    J.game.required = info.letter;
    J.game.last = { letter: info.letter, kind: info.kind, source: info.source };
    if (player) player.erreursSuite = 0;
    if (coopActif() && player) {
      J.game.coopTrouves = J.game.coopTrouves || {};
      J.game.coopTrouves[player.id] = true;
      var bonusEq = window.Coop.bonusSiTous(J.game.coopTrouves, J.game.players, J.game.coopBonusDonne);
      if (bonusEq) {
        J.game.scores[player.id] = (J.game.scores[player.id] || 0) + bonusEq;
        J.game.coopBonusDonne = true;
        points += bonusEq;
        messageBonusCoop = langUi() === "en" ? " Everyone found a name, plus ten." : " Chacun a trouvé un nom, plus dix.";
      }
    }
    var changeSens = window.Coop && window.Coop.doitInverser(J.game.sensInverse, award.doubled);
    if (changeSens) J.game.sens = window.Coop.inverserSens(J.game.sens);
    passerAuSuivant();
    J.setSpeakerIndex(null);
    var finiMontre = noterTourFait();
    var finiDefi = noterNomDefi();
    var finiSolo = noterTourSolo(player);
    var finiCoop = false;
    if (coopActif() && window.Coop) {
      var etatCoop = window.Coop.partieFinie(optionsCoop());
      if (etatCoop.fini && etatCoop.victoire) {
        finiCoop = true;
        J.game.coopVictoire = true;
      }
    }
    var message = coopActif()
      ? ("L'équipe marque " + window.Noms.formatPoints(points) + ".")
      : (equipesActif() && window.Equipes
        ? ((J.game.nomsEquipes && J.game.nomsEquipes[player.equipe === 1 ? 1 : 0]) || player.name) + " marque " + window.Noms.formatPoints(points) + "."
        : (player.name + " marque " + window.Noms.formatPoints(points) + "."));
    if (messageBonusCoop) message += messageBonusCoop;
    if (bonus) message += " " + (window.Phrases ? window.Phrases.t("chronoBonus") : "Bonus rapidité, plus deux.");
    if (bonusCategorie) {
      message += langUi() === "en" ? " Uncommon name, plus three." : " Nom peu courant, plus trois.";
    }
    setGameMsg(message, "ok");
    if ($("celebrity")) $("celebrity").value = "";
    showTranscript(played, false);
    hidePerson();
    saveGame();
    renderGame();
    J.setBillboardIndex(0);
    publishRoom();
    if (J.amisRole() === "invite" && J.salleAmisId() && window.Amis) {
      var storeNom = magasinAmisLocal();
      window.Amis.envoyerNomSalle({
        etat: storeNom ? storeNom.lire() : null,
        salle: J.salleAmisId(),
        nom: played,
        points: points,
        accepteLocal: true
      }).catch(function () {});
    } else if (J.amisRole() === "hote") {
      publierSalleAmis();
    }
    setClaudia("content");
    if (finiMontre || finiDefi || finiSolo || finiCoop) {
      speak(message, function () { endGame(); }, finiDefi ? "fin-defi" : (finiSolo ? "fin-solo" : (finiCoop ? "fin-coop" : "fin-montre")));
      return true;
    }
    if (changeSens) {
      var phraseSens = window.Coop ? window.Coop.phraseSens(langUi()) : "On change de sens !";
      debug("sens · inversé · " + phraseSens);
      setBubble(phraseSens);
      setGameMsg(message + " " + phraseSens, "ok");
      speak(phraseSens, function () {
        announceTurn();
      }, "sens");
      return true;
    }
    if (award.doubled && window.Claudia && window.Claudia.direBonNom && window.Claudia.direBonNom(true)) {
      var phrase = window.Phrases ? window.Phrases.t("doubles") : "Lettres doubles, points doubles !";
      debug("félicitation · doublé · " + phrase);
      setBubble(phrase);
      setGameMsg(message + " " + phrase, "ok");
      speak(phrase, function () {
        announceTurn();
      }, "double");
      try { animerDouble(played); } catch (error) {
        debug("doublé · animation fin · " + played);
      }
    } else if (soloActif() && joueurClaudia(player)) {
      var lettreSuiv = info.letter;
      var humainSuiv = joueurHumainSolo();
      var dit = window.Solo.phraseNom(played, lettreSuiv, humainSuiv ? humainSuiv.name : "", langUi());
      setBubble(dit);
      speak(dit, function () {
        if (J.game.started) announceTurn();
      }, "solo-nom");
    } else {
      announceTurn();
    }
    return true;
  }

  function confirmStrongChoice(choice, spoken, token) {
    var J = Kekun.jeu;
    var personOptions = J.personOptions;
    var proposerNom = J.proposerNom;
    var scoringPlayer = J.scoringPlayer;
    var setClaudia = J.setClaudia;
    var startQui = J.startQui;

    var opts = personOptions(token);
    window.Personnes.lookup(choice.nom, opts).then(function (person) {
      if (token !== J.personToken() || !J.game.started) return;
      var name = window.Noms.preserveSpoken(spoken, person && person.ok && person.name ? person.name : choice.nom);
      var info = window.Noms.chainInfo(name);
      if (!person || !person.ok || !info || (J.game.required && !window.Noms.firstNameMatches(name, J.game.required))) {
        startQui(spoken, token, 0);
        return;
      }
      person.name = name;
      setClaudia("content");
      proposerNom(name, info, person, scoringPlayer());
    }, function () {
      if (token !== J.personToken() || !J.game.started) return;
      startQui(spoken, token, 0);
    });
  }

  Kekun.validation.accepter = {
    commitCelebrity: commitCelebrity,
    acceptPlayed: acceptPlayed,
    confirmStrongChoice: confirmStrongChoice
  };
})(typeof window !== "undefined" ? window : this);

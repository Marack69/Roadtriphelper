/* Lettre de départ, doublons et refus dits par Claudia. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.validation = Kekun.validation || {};

  function refuserLettre() {
    var J = Kekun.jeu;
    var debug = J.debug;
    var noterErreurCoop = J.noterErreurCoop;
    var noterErreurDefi = J.noterErreurDefi;
    var noterErreurElimination = J.noterErreurElimination;
    var retryTurn = J.retryTurn;
    var setGameMsg = J.setGameMsg;

    var phrase = window.Claudia && window.Claudia.refusLettre
      ? window.Claudia.refusLettre(J.game.required || "")
      : "Pas celui-là, un nom en " + (J.game.required || "") + " !";
    debug("lettre · refus · " + (J.game.required || ""));
    setGameMsg(phrase, "bad");
    noterErreurDefi();
    noterErreurElimination();
    noterErreurCoop();
    retryTurn(phrase);
  }

  function lettreRefusee(nom) {
    var J = Kekun.jeu;

    var propre = window.Noms && window.Noms.extractSpokenName
      ? (window.Noms.extractSpokenName(nom) || (window.Noms.nomDit ? window.Noms.nomDit(nom) : ""))
      : String(nom || "");
    if (!J.game.required || !propre) return false;
    if (!window.Noms.firstNameLetter(propre)) return false;
    return !window.Noms.firstNameMatches(propre, J.game.required);
  }

  function direRefus(plan) {
    var J = Kekun.jeu;
    var debug = J.debug;
    var noterErreurCoop = J.noterErreurCoop;
    var noterErreurDefi = J.noterErreurDefi;
    var noterErreurElimination = J.noterErreurElimination;
    var retryTurn = J.retryTurn;
    var scoringPlayer = J.scoringPlayer;
    var setGameMsg = J.setGameMsg;

    var phrase;
    if (plan && plan.raison === "pas un nom") {
      if (J.game.required) {
        phrase = window.Phrases
          ? window.Phrases.t("pasDeNom", { lettre: J.game.required })
          : "Je n'ai pas compris de nom, un nom en " + J.game.required + " !";
      } else {
        phrase = window.Phrases
          ? window.Phrases.t("pasDeNomLibre")
          : "Je n'ai pas compris de nom, un nom !";
      }
      debug("nom · pas compris · " + (J.game.required || ""));
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    if (plan && plan.raison === "lettre") {
      refuserLettre();
      return;
    }
    if (plan && plan.raison === "deja") {
      phrase = window.Phrases
        ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" })
        : "Déjà dit.";
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    if (plan && plan.raison === "inconnu" && plan.forme === "nom") {
      phrase = window.Phrases
        ? window.Phrases.t("nomInconnu")
        : "Je ne connais pas ce nom, essaie un autre.";
      debug("nom · inconnu · " + (plan.nom || ""));
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    refuserNom();
  }

  function repliValidation(raw) {
    var J = Kekun.jeu;

    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: raw,
      lettre: J.game.required || "",
      counts: J.game.counts,
      erreur: "timeout",
      noms: window.Noms
    }) : { action: "refuser", raison: "inconnu" };
    direRefus(plan);
  }

  function phraseInconnu() {
    var J = Kekun.jeu;

    var liste = window.Phrases && window.Phrases.lines ? window.Phrases.lines("inconnu") : null;
    if (liste && liste.length) return liste[0];
    return "Je ne connais pas, essaie un autre.";
  }

  function refuserNom() {
    var J = Kekun.jeu;
    var envoyerRapportImportant = J.envoyerRapportImportant;
    var noterErreurCoop = J.noterErreurCoop;
    var noterErreurDefi = J.noterErreurDefi;
    var noterErreurElimination = J.noterErreurElimination;
    var retryTurn = J.retryTurn;
    var setClaudia = J.setClaudia;
    var setGameMsg = J.setGameMsg;
    var setVoiceState = J.setVoiceState;

    setVoiceState("");
    setClaudia("decu");
    setGameMsg(phraseInconnu(), "bad");
    envoyerRapportImportant();
    noterErreurDefi();
    noterErreurElimination();
    noterErreurCoop();
    retryTurn(phraseInconnu());
  }

  Kekun.validation.lettre = {
    refuserLettre: refuserLettre,
    lettreRefusee: lettreRefusee,
    direRefus: direRefus,
    repliValidation: repliValidation,
    phraseInconnu: phraseInconnu,
    refuserNom: refuserNom
  };
})(typeof window !== "undefined" ? window : this);

/* Confirmation de catégorie avant d'accepter un nom. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.validation = Kekun.validation || {};

  function cacherConfirmCategorie() {
    var J = Kekun.jeu;
    var $ = J.$;

    J.setPendingCategorie(null);
    if ($("categorie-confirm")) $("categorie-confirm").hidden = true;
  }

  function montrerConfirmCategorie(pending) {
    var J = Kekun.jeu;
    var $ = J.$;
    var listen = J.listen;
    var setBubble = J.setBubble;
    var setGameMsg = J.setGameMsg;
    var speak = J.speak;

    J.setPendingCategorie(pending);
    var box = $("categorie-confirm");
    var question = $("categorie-confirm-question");
    if (question) question.textContent = pending && pending.question ? pending.question : "";
    if (box) box.hidden = false;
    setGameMsg(pending && pending.question ? pending.question : "", "");
    setBubble(pending && pending.question ? pending.question : "");
    speak(pending && pending.question ? pending.question : "", function () {
      if (J.pendingCategorie() && J.game.started) listen("reglage", onCategorieConfirmHeard);
    }, "categorie-confirm");
  }

  function onCategorieConfirmHeard(heard) {
    var J = Kekun.jeu;
    var acceptPlayed = J.acceptPlayed;
    var langUi = J.langUi;
    var listen = J.listen;

    var pending = J.pendingCategorie();
    var pole;
    if (!pending) return;
    pole = window.Noms && window.Noms.spokenPolarity ? window.Noms.spokenPolarity(heard) : "";
    if (pole === "oui") {
      cacherConfirmCategorie();
      acceptPlayed(pending.played, pending.info, pending.person, pending.player);
      return;
    }
    if (pole === "non") {
      cacherConfirmCategorie();
      refuserCategorie(pending.phraseRefus || (window.Categorie ? window.Categorie.juger({
        categorieId: J.game.categorieId,
        nom: pending.played,
        local: true,
        lang: langUi()
      }).phrase : "Ce n'est pas dans la catégorie."));
      return;
    }
    listen("reglage", onCategorieConfirmHeard);
  }

  function refuserCategorie(phrase) {
    var J = Kekun.jeu;
    var noterErreurCoop = J.noterErreurCoop;
    var retryTurn = J.retryTurn;
    var setClaudia = J.setClaudia;
    var setGameMsg = J.setGameMsg;
    var setVoiceState = J.setVoiceState;

    var texte = phrase || "Ce n'est pas dans la catégorie.";
    setVoiceState("");
    setClaudia("decu");
    setGameMsg(texte, "bad");
    noterErreurCoop();
    retryTurn(texte);
  }

  function proposerNom(played, info, person, player) {
    var J = Kekun.jeu;
    var acceptPlayed = J.acceptPlayed;
    var categorieActif = J.categorieActif;
    var chargerCategories = J.chargerCategories;
    var connuLocal = J.connuLocal;
    var langUi = J.langUi;
    var lettreRefusee = J.lettreRefusee;
    var soloCategorieActif = J.soloCategorieActif;

    var suite;
    if (!categorieActif() && !soloCategorieActif()) return acceptPlayed(played, info, person, player);
    suite = function () {
      var local = !!(person && (person.source === "son" || person.source === "local")) || connuLocal(played);
      var verdict = window.Categorie.juger({
        categorieId: J.game.categorieId,
        nom: played,
        description: person && person.description ? person.description : "",
        table: J.categoriesTable(),
        local: local,
        connuLocal: local,
        lang: langUi()
      });
      if (window.Noms.alreadySaid(J.game.counts, played) || lettreRefusee(played)) {
        return acceptPlayed(played, info, person, player);
      }
      if (verdict.action === "refuser") {
        refuserCategorie(verdict.phrase);
        return false;
      }
      if (verdict.action === "confirmer") {
        montrerConfirmCategorie({
          played: played,
          info: info,
          person: person,
          player: player,
          question: verdict.phrase,
          phraseRefus: window.Categorie.parId(J.game.categorieId)
            ? (langUi() === "en" ? window.Categorie.parId(J.game.categorieId).refusEn : window.Categorie.parId(J.game.categorieId).refusFr)
            : ""
        });
        return false;
      }
      return acceptPlayed(played, info, person, player);
    };
    if (!J.categoriesTable()) {
      chargerCategories().then(suite);
      return false;
    }
    return suite();
  }

  Kekun.validation.categorie = {
    cacherConfirmCategorie: cacherConfirmCategorie,
    montrerConfirmCategorie: montrerConfirmCategorie,
    onCategorieConfirmHeard: onCategorieConfirmHeard,
    refuserCategorie: refuserCategorie,
    proposerNom: proposerNom
  };
})(typeof window !== "undefined" ? window : this);

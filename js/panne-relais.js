/* Panne ou lenteur du relais : message unique, validation locale, retour au relais.
   Aucun DOM. Les essais fournissent fetch et l'horloge. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PanneRelais = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DELAI_VALIDER_MS = 3000;
  var MESSAGE_FR = "Connexion perdue : je vérifie les noms avec la liste de l'auto.";
  var MESSAGE_EN = "Connection lost: I'm checking names with the car's list.";

  function message(langue) {
    return langue === "en" ? MESSAGE_EN : MESSAGE_FR;
  }

  function horsLigne(nav) {
    return !!(nav && nav.onLine === false);
  }

  function cheminDe(path) {
    var texte = String(path || "");
    var coupe = texte.split("?")[0];
    if (coupe.charAt(0) !== "/") {
      var slash = coupe.indexOf("/");
      if (slash !== -1) coupe = coupe.slice(slash);
    }
    return coupe;
  }

  function estJournal(path) {
    return cheminDe(path) === "/journal";
  }

  function creer(options) {
    options = options || {};
    var dit = false;
    var local = false;
    var enPartie = false;
    var langue = options.langue === "en" ? "en" : "fr";

    function etat() {
      return {
        local: local,
        dit: dit,
        enPartie: enPartie,
        langue: langue
      };
    }

    function nouvellePartie() {
      dit = false;
      enPartie = true;
      return etat();
    }

    function finPartie() {
      enPartie = false;
      return etat();
    }

    function setLangue(code) {
      langue = code === "en" ? "en" : "fr";
    }

    function validationLocale(nav) {
      return local || horsLigne(nav);
    }

    function noterSucces() {
      local = false;
      return { local: false, annoncer: false, message: "" };
    }

    function noterEchec(info) {
      info = info || {};
      if (estJournal(info.path)) {
        return { local: local, annoncer: false, message: "", journal: true };
      }
      local = true;
      var parler = enPartie && !dit;
      if (parler) dit = true;
      return {
        local: true,
        annoncer: parler,
        message: parler ? message(langue) : "",
        journal: false
      };
    }

    function noterHorsLigne(nav) {
      if (!horsLigne(nav)) return { local: local, annoncer: false, message: "" };
      return noterEchec({ path: "/valider", horsLigne: true });
    }

    return {
      etat: etat,
      nouvellePartie: nouvellePartie,
      finPartie: finPartie,
      setLangue: setLangue,
      validationLocale: validationLocale,
      noterSucces: noterSucces,
      noterEchec: noterEchec,
      noterHorsLigne: noterHorsLigne,
      message: function () { return message(langue); }
    };
  }

  function avecDelai(promesse, ms) {
    return new Promise(function (resolve, reject) {
      var fini = false;
      var timer = setTimeout(function () {
        if (fini) return;
        fini = true;
        reject({ status: 0, erreur: "timeout" });
      }, ms);
      Promise.resolve(promesse).then(function (valeur) {
        if (fini) return;
        fini = true;
        clearTimeout(timer);
        resolve(valeur);
      }, function (erreur) {
        if (fini) return;
        fini = true;
        clearTimeout(timer);
        reject(erreur);
      });
    });
  }

  function jsonInvalide(data) {
    if (!data || typeof data !== "object") return true;
    if (data.erreur) return true;
    if (typeof data.connu !== "boolean" && !data.nom_officiel) return true;
    return false;
  }

  /* Un tour de validation simulé : panne, lenteur, réponse invalide, puis rétabli. */
  function tourValidation(session, options) {
    options = options || {};
    session = session || creer();
    var Sons = options.Sons;
    var Relais = options.Relais;
    var Noms = options.Noms;
    var Voix = options.Voix;
    var index = options.index;
    var phrase = options.phrase || "";
    var lettre = options.lettre || "";
    var fetchFn = options.fetch;
    var nav = options.navigator || { onLine: true };
    var delai = typeof options.delai === "number" ? options.delai : DELAI_VALIDER_MS;
    var messages = [];
    var modeDemande = options.mode === "essentiel" ? "essentiel" : "pro";

    function parler(texte) {
      if (texte) messages.push(texte);
    }

    if (session.validationLocale(nav) && horsLigne(nav)) {
      var planHors = session.noterHorsLigne(nav);
      if (planHors.annoncer) parler(planHors.message);
    }

    var client = Relais && typeof Relais.createClient === "function" ? Relais.createClient({
      base: options.base || "https://exemple.test",
      fetch: fetchFn,
      timeout: delai
    }) : null;

    function localSeulement() {
      return Sons.resoudre({
        index: index,
        phrase: phrase,
        lettre: lettre,
        mode: "essentiel",
        Noms: Noms,
        Voix: Voix
      }).then(function (decision) {
        decision.messages = messages.slice();
        decision.bascule = "essentiel";
        decision.partieContinue = true;
        return decision;
      });
    }

    if (modeDemande === "essentiel" || session.validationLocale(nav) || !client) {
      if (!horsLigne(nav) && session.etat().local && client && typeof client.lireNoms === "function") {
        client.lireNoms().then(function () {
          session.noterSucces();
        }, function () {});
      }
      return localSeulement();
    }

    return Sons.resoudre({
      index: index,
      phrase: phrase,
      lettre: lettre,
      mode: "pro",
      Noms: Noms,
      Voix: Voix,
      delai: delai,
      valider: function (corps) {
        return avecDelai(client.valider(corps, delai), delai).then(function (data) {
          if (jsonInvalide(data)) {
            return Promise.reject({ status: 200, erreur: "invalide" });
          }
          session.noterSucces();
          return data;
        });
      }
    }).then(function (decision) {
      if (decision && decision.repli === "essentiel") {
        var plan = session.noterEchec({ path: "/valider" });
        if (plan.annoncer) parler(plan.message);
        return localSeulement().then(function (local) {
          local.messages = messages.slice();
          local.repli = "essentiel";
          return local;
        });
      }
      decision.messages = messages.slice();
      decision.bascule = "";
      decision.partieContinue = true;
      return decision;
    }, function () {
      var plan = session.noterEchec({ path: "/valider" });
      if (plan.annoncer) parler(plan.message);
      return localSeulement();
    });
  }

  return {
    DELAI_VALIDER_MS: DELAI_VALIDER_MS,
    MESSAGE_FR: MESSAGE_FR,
    MESSAGE_EN: MESSAGE_EN,
    message: message,
    horsLigne: horsLigne,
    estJournal: estJournal,
    creer: creer,
    tourValidation: tourValidation
  };
});

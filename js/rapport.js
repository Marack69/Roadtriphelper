/* Envoi du rapport de connexion. Aucune donnée de joueur. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Rapport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TITRE = "Rapport jeu des noms";
  var JOURNAL_MAX = 60;
  var PERSONNEL = /fragment ·|accepté ·|parle ·|écho ignoré|recherche |nom ajouté|nom envoyé|relais comprendre ·|commande ·|position|latitude|longitude/i;

  function heureHNE(date) {
    var when = date || new Date();
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
      }).formatToParts(when);
      var bag = {};
      var i;
      for (i = 0; i < parts.length; i++) bag[parts[i].type] = parts[i].value;
      return bag.year + "-" + bag.month + "-" + bag.day + " " + bag.hour + ":" + bag.minute + ":" + bag.second + " HNE";
    } catch (error) {
      return when.toISOString();
    }
  }

  function filtrerJournal(lines) {
    var kept = [];
    var i;
    var line;
    if (!lines) return kept;
    for (i = 0; i < lines.length; i++) {
      line = String(lines[i] || "");
      if (PERSONNEL.test(line)) continue;
      kept.push(line);
    }
    if (kept.length > JOURNAL_MAX) kept = kept.slice(kept.length - JOURNAL_MAX);
    return kept;
  }

  function composer(info) {
    info = info || {};
    var lines = [
      "version=" + (info.version || ""),
      "heureHNE=" + heureHNE(info.date),
      "agent=" + (info.agent || ""),
      "ecran=" + (info.ecran || ""),
      "enLigne=" + (info.enLigne ? "oui" : "non"),
      "WebSocket=" + (info.websocket ? "oui" : "non"),
      "SpeechRecognition=" + (info.speechRecognition ? "oui" : "non"),
      "speechSynthesis=" + (info.speechSynthesis ? "oui" : "non")
    ];
    var steps = info.etapes || [];
    var i;
    var step;
    var bits;
    for (i = 0; i < steps.length; i++) {
      step = steps[i] || {};
      bits = (step.ok ? "✓" : "✗") + "  " + (step.label || "");
      bits += "  " + (typeof step.ms === "number" ? step.ms : 0) + " ms";
      if (step.code || step.code === 0) bits += "  code=" + step.code;
      if (step.erreur) bits += "  " + step.erreur;
      lines.push(bits);
    }
    lines.push("--- journal ---");
    var journal = filtrerJournal(info.journal);
    for (i = 0; i < journal.length; i++) lines.push(journal[i]);
    return lines.join("\n");
  }

  function planAutoEnvoi(state) {
    state = state || {};
    if (state.deja || state.testLance) return { envoyer: false, delai: 0 };
    return { envoyer: true, delai: 8000 };
  }

  function envoyer(url, body, options) {
    options = options || {};
    var fetchFn = options.fetch;
    var timeout = typeof options.timeout === "number" ? options.timeout : 5000;
    if (!url || !fetchFn) return Promise.resolve({ ok: false, erreur: "fetch absent" });
    return new Promise(function (resolve) {
      var finished = false;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        resolve({ ok: false, erreur: "timeout" });
      }, timeout);
      var promise;
      try {
        promise = fetchFn(url, {
          method: "POST",
          headers: { Title: TITRE, "Content-Type": "text/plain;charset=UTF-8" },
          body: body
        });
      } catch (error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({ ok: false, erreur: error && error.message ? error.message : "échec" });
        return;
      }
      Promise.resolve(promise).then(function (res) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        var ok = !!(res && res.ok);
        resolve({ ok: ok, status: res && res.status, erreur: ok ? "" : "HTTP " + (res && res.status ? res.status : 0) });
      }, function (error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({ ok: false, erreur: error && error.message ? error.message : "échec" });
      });
    });
  }

  return {
    TITRE: TITRE,
    heureHNE: heureHNE,
    filtrerJournal: filtrerJournal,
    composer: composer,
    planAutoEnvoi: planAutoEnvoi,
    envoyer: envoyer
  };
});

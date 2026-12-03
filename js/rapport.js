/* Envoi du rapport de connexion. Aucune donnée de joueur. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Rapport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TITRE = "Rapport jeu des noms";
  var JOURNAL_MAX = 60;
  var JOURNAL_ENVOI = 120;
  var MESSAGES_MAX = 3;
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

  function pad3(n) {
    var text = String(n);
    while (text.length < 3) text = "0" + text;
    return text;
  }

  function heureMs(date) {
    var when = date || new Date();
    var base = heureHNE(when).replace(/ HNE$/, "");
    var ms = typeof when.getMilliseconds === "function" ? when.getMilliseconds() : 0;
    return base + "." + pad3(ms) + " HNE";
  }

  function filtrerJournal(lines, options) {
    var kept = [];
    var i;
    var line;
    if (!lines) return kept;
    options = options || {};
    for (i = 0; i < lines.length; i++) {
      line = String(lines[i] || "");
      if (!options.complet && PERSONNEL.test(line)) continue;
      kept.push(line);
    }
    var plafond = options.complet ? JOURNAL_ENVOI : JOURNAL_MAX;
    if (kept.length > plafond) kept = kept.slice(kept.length - plafond);
    return kept;
  }

  function decouper(texte, max) {
    var limit = typeof max === "number" && max > 80 ? max : 3800;
    var body = String(texte || "");
    var room = limit - 24;
    var morceaux = [];
    var i;
    var out = [];
    if (room < 40) room = 40;
    if (body.length <= limit) return ["1/1\n" + body];
    for (i = 0; i < body.length; i += room) morceaux.push(body.slice(i, i + room));
    if (morceaux.length > MESSAGES_MAX) morceaux = morceaux.slice(morceaux.length - MESSAGES_MAX);
    var total = morceaux.length;
    for (i = total - 1; i >= 0; i--) out.push((total - i) + "/" + total + "\n" + morceaux[i]);
    return out;
  }

  function planEnvoi(state) {
    state = state || {};
    var now = state.maintenant || 0;
    if (state.backoffJusqua && now < state.backoffJusqua) {
      return { envoyer: false, delai: state.backoffJusqua - now, raison: "429" };
    }
    if (state.important) return { envoyer: true, delai: 0, raison: "important" };
    var plan = planTraces(state);
    plan.raison = plan.envoyer ? "periode" : "attente";
    return plan;
  }

  function planTraces(state) {
    state = state || {};
    if (!state.nouvelles) return { envoyer: false, delai: 60000 };
    var ecoule = (state.maintenant || 0) - (state.dernier || 0);
    if (ecoule >= 60000) return { envoyer: true, delai: 0 };
    return { envoyer: false, delai: Math.max(0, 60000 - ecoule) };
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
    if (info.session) lines.push("session=" + info.session);
    if (info.tracesCompletes) lines.push("traces=completes");
    lines.push("--- journal ---");
    var journal = filtrerJournal(info.journal, { complet: !!info.tracesCompletes });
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
          headers: { Title: options.title || TITRE, "Content-Type": "text/plain;charset=UTF-8" },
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
    heureMs: heureMs,
    filtrerJournal: filtrerJournal,
    decouper: decouper,
    planTraces: planTraces,
    planEnvoi: planEnvoi,
    JOURNAL_ENVOI: JOURNAL_ENVOI,
    composer: composer,
    planAutoEnvoi: planAutoEnvoi,
    envoyer: envoyer
  };
});

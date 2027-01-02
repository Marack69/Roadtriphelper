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

  var GPS = /position|latitude|longitude|\bgps\b/i;


  /* Journal distant : rien depuis localhost, un navigateur piloté (webdriver) ou
     HeadlessChrome, sauf ?journal=1 pour le débogage. Les journaux locaux restent. */
  var CLE_JOURNAL_BACKOFF = "kekun-journal-recul";
  var JOURNAL_RECUL_MAX_MS = 60 * 60000;

  function journalDistantPermis(infos) {
    infos = infos || {};
    var recherche = String(infos.recherche || "");
    if (/[?&]journal=1(?:&|$)/.test(recherche)) return true;
    var hote = String(infos.hote || "").toLowerCase();
    if (hote === "localhost" || hote === "127.0.0.1" || hote === "[::1]" || hote === "::1" || /\.localhost$/.test(hote)) return false;
    if (infos.webdriver === true) return false;
    if (/HeadlessChrome/i.test(String(infos.agent || ""))) return false;
    return true;
  }

  /* Recul exponentiel après une erreur 5xx ou réseau : 1, 2, 4… min, ±20 % de gigue, 60 min au plus. */
  function delaiReculJournal(echecs, alea) {
    var n = Math.max(1, Math.floor(Number(echecs) || 1));
    var base = Math.min(JOURNAL_RECUL_MAX_MS, 60000 * Math.pow(2, Math.min(n - 1, 10)));
    var r = typeof alea === "number" ? alea : Math.random();
    var delai = Math.round(base * (0.8 + 0.4 * Math.min(1, Math.max(0, r))));
    return Math.min(JOURNAL_RECUL_MAX_MS, delai);
  }

  function lireReculJournal(stockage) {
    try {
      var brut = stockage && stockage.getItem(CLE_JOURNAL_BACKOFF);
      var o = brut ? JSON.parse(brut) : null;
      if (o && typeof o === "object") return { jusqua: Number(o.jusqua) || 0, echecs: Number(o.echecs) || 0 };
    } catch (error) { /* stockage indisponible */ }
    return { jusqua: 0, echecs: 0 };
  }

  function ecrireReculJournal(stockage, etat) {
    try {
      if (stockage) stockage.setItem(CLE_JOURNAL_BACKOFF, JSON.stringify({ jusqua: etat.jusqua || 0, echecs: etat.echecs || 0 }));
    } catch (error) { /* stockage indisponible */ }
  }

  /* Après une réponse : erreur 5xx ou réseau -> recul plus long ; succès -> compteur remis à zéro. */
  function noterResultatJournal(stockage, resultat, maintenant, alea) {
    resultat = resultat || {};
    if (resultat.beacon) return lireReculJournal(stockage);
    var status = typeof resultat.status === "number" ? resultat.status : 0;
    var etat = lireReculJournal(stockage);
    if (status >= 200 && status < 300) {
      if (etat.echecs || etat.jusqua) ecrireReculJournal(stockage, { jusqua: 0, echecs: 0 });
      return { jusqua: 0, echecs: 0 };
    }
    if (status === 0 || status >= 500) {
      var echecs = etat.echecs + 1;
      var suivant = { jusqua: (maintenant || Date.now()) + delaiReculJournal(echecs, alea), echecs: echecs };
      ecrireReculJournal(stockage, suivant);
      return suivant;
    }
    return etat;
  }

  function journalEnRecul(stockage, maintenant) {
    return lireReculJournal(stockage).jusqua > (maintenant || Date.now());
  }

  function planJournal(state) {
    state = state || {};
    var now = state.maintenant || 0;
    if (state.backoffJusqua && now < state.backoffJusqua) {
      return { envoyer: false, delai: state.backoffJusqua - now, raison: "429" };
    }
    if (state.depart && state.nouvelles) return { envoyer: true, delai: 0, raison: "depart" };
    if (state.fin && state.nouvelles) return { envoyer: true, delai: 0, raison: "fin" };
    if (!state.nouvelles) return { envoyer: false, delai: 20000, raison: "attente" };
    var dernier = state.dernier || 0;
    if (!dernier) return { envoyer: false, delai: 20000, raison: "attente" };
    var ecoule = now - dernier;
    if (ecoule >= 20000) return { envoyer: true, delai: 0, raison: "periode" };
    return { envoyer: false, delai: Math.max(0, 20000 - ecoule), raison: "attente" };
  }

  function preparerLot(lignes, deja, options) {
    options = options || {};
    var maxLignes = typeof options.maxLignes === "number" ? options.maxLignes : 200;
    var maxOctets = typeof options.maxOctets === "number" ? options.maxOctets : 58000;
    var source = lignes || [];
    var debut = typeof deja === "number" && deja > 0 ? deja : 0;
    if (debut > source.length) debut = source.length;
    var choisis = [];
    var octets = 2;
    var i, ligne, ajout;
    for (i = debut; i < source.length && choisis.length < maxLignes; i++) {
      ligne = String(source[i] || "");
      if (GPS.test(ligne)) continue;
      ajout = JSON.stringify(ligne).length + (choisis.length ? 1 : 0);
      if (choisis.length && octets + ajout > maxOctets) break;
      if (!choisis.length && ajout > maxOctets) {
        ligne = ligne.slice(0, 400);
        ajout = JSON.stringify(ligne).length;
      }
      choisis.push(ligne);
      octets += ajout;
    }
    return { lignes: choisis, prochain: i, octets: octets };
  }

  function suiteJournal(resultat) {
    resultat = resultat || {};
    if (resultat.beacon) return { avance: false, backoff: 0, raison: "beacon" };
    var status = typeof resultat.status === "number" ? resultat.status : 0;
    if (status >= 200 && status < 300) return { avance: true, backoff: 0, raison: "ok" };
    if (status === 429 || status >= 500 || status === 0) return { avance: false, backoff: 60000, raison: "429" };
    return { avance: false, backoff: 60000, raison: "erreur" };
  }

  function envoyerJournal(url, corps, options) {
    options = options || {};
    var texte = "";
    try { texte = JSON.stringify(corps || {}); } catch (error) {
      return Promise.resolve({ ok: false, status: 0, erreur: "json" });
    }
    if (options.beacon && options.beaconFn) {
      try {
        if (options.beaconFn(url, texte)) return Promise.resolve({ ok: true, status: 0, beacon: true });
      } catch (error) { /* repli fetch */ }
    }
    var fetchFn = options.fetch;
    if (!url || !fetchFn) return Promise.resolve({ ok: false, status: 0, erreur: "fetch absent" });
    return new Promise(function (resolve) {
      var fini = false;
      function finir(valeur) {
        if (fini) return;
        fini = true;
        resolve(valeur);
      }
      var promesse;
      try {
        promesse = fetchFn(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: texte,
          keepalive: true
        });
      } catch (error) {
        finir({ ok: false, status: 0, erreur: error && error.message ? error.message : "échec" });
        return;
      }
      Promise.resolve(promesse).then(function (res) {
        var status = res && typeof res.status === "number" ? res.status : 0;
        finir({ ok: status >= 200 && status < 300, status: status, beacon: false });
      }, function () {
        finir({ ok: false, status: 0, erreur: "échec" });
      });
    });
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
    planJournal: planJournal,
    preparerLot: preparerLot,
    suiteJournal: suiteJournal,
    envoyerJournal: envoyerJournal,
    CLE_JOURNAL_BACKOFF: CLE_JOURNAL_BACKOFF,
    journalDistantPermis: journalDistantPermis,
    delaiReculJournal: delaiReculJournal,
    lireReculJournal: lireReculJournal,
    noterResultatJournal: noterResultatJournal,
    journalEnRecul: journalEnRecul,
    JOURNAL_ENVOI: JOURNAL_ENVOI,
    composer: composer,
    planAutoEnvoi: planAutoEnvoi,
    envoyer: envoyer
  };
});

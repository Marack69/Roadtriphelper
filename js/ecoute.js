/* Décide si l'écoute reprend après une coupure.
   Aucun DOM. Les essais simulent les codes d'erreur du navigateur. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.Ecoute = api;
  }
})(function () {
  "use strict";

  var TRANSIENT_MAX = 4;
  var PERMISSION_GAP = 30000;

  function nomIntegre(ua) {
    var text = String(ua || "");
    if (/Tesla/i.test(text)) return "";
    if (/Instagram/i.test(text)) return "Instagram";
    if (/Messenger/i.test(text)) return "Messenger";
    if (/FB_IAB|FBAN|FBAV|FB4A/i.test(text)) return "Facebook";
    if (/;\s*wv\)|WebView/i.test(text)) return "WebView";
    return "";
  }

  function embeddedBrowser(ua) {
    return nomIntegre(ua) !== "";
  }

  function isAndroid(ua) {
    return /Android/i.test(String(ua || ""));
  }

  function chromeIntent(href) {
    var bare = String(href || "").replace(/^https?:\/\//i, "");
    return "intent://" + bare + "#Intent;scheme=https;package=com.android.chrome;end";
  }

  function planAccueil(state) {
    state = state || {};
    return { parler: !state.deja, demarrer: true };
  }

  function repriseAuto(state) {
    state = state || {};
    if (state.paused) return false;
    if (state.cause !== "aborted") return false;
    if (!state.visible) return false;
    var essais = typeof state.essais === "number" ? state.essais : 0;
    return essais < 2;
  }

  function texteMicro(code, lang) {
    var en = lang === "en";
    if (code === "not-allowed" || code === "service-not-allowed") {
      return en
        ? "The mic is blocked. Tap the lock by the address, allow the mic, then tap Retry."
        : "Le micro est bloqué. Touche le cadenas à côté de l'adresse, autorise le micro, puis touche « Réessayer »";
    }
    if (code === "audio-capture") return en ? "No microphone found." : "Aucun micro trouvé";
    if (code === "aborted") return en ? "The mic stopped. Tap the button to continue." : "Le micro s'est arrêté. Touche le bouton pour reprendre";
    return "";
  }

  function mayStartListen(state) {
    state = state || {};
    if (state.denied) return { ok: false, reason: "denied" };
    if (state.embedded && !state.gesture) return { ok: false, reason: "gesture" };
    if (state.embedded && state.lastAsk && typeof state.now === "number" && state.now - state.lastAsk < PERMISSION_GAP) {
      return { ok: false, reason: "debounce" };
    }
    return { ok: true, reason: "" };
  }

  var ACCUEIL_RELANCES_MAX = 2;
  var ACCUEIL_SILENCE_MS = 8000;

  function planSilenceAccueil(state) {
    state = state || {};
    var attempt = typeof state.attempt === "number" ? state.attempt : 0;
    var plafond = typeof state.plafond === "number" ? state.plafond : ACCUEIL_RELANCES_MAX;
    var limite = typeof state.limiteMs === "number" ? state.limiteMs : ACCUEIL_SILENCE_MS;
    var next;
    if (state.entendu || state.clic) {
      return { action: "annuler", delay: 0, attempt: attempt, message: "", raison: state.clic ? "clic" : "entendu" };
    }
    if (typeof state.muetMs === "number" && state.muetMs >= limite) {
      return { action: "classique", delay: 0, attempt: attempt, message: "", raison: "minuterie" };
    }
    next = attempt + 1;
    if (next > plafond) {
      return { action: "classique", delay: 0, attempt: next, message: "", raison: "relances" };
    }
    return {
      action: "again",
      delay: typeof state.elapsed === "number" && state.elapsed >= 0 && state.elapsed < 500 ? 160 : 90,
      attempt: next,
      message: "",
      raison: "relance"
    };
  }

  function planListenResume(state) {
    state = state || {};
    var code = state.code || "";
    var attempt = typeof state.attempt === "number" ? state.attempt : 0;
    if (state.speaking) {
      return { action: "hold", delay: 0, attempt: attempt, message: "" };
    }
    if (state.gotFinal) {
      return { action: "done", delay: 0, attempt: 0, message: "" };
    }
    if (state.denied || state.embedded) {
      return {
        action: "gesture",
        delay: 0,
        attempt: 0,
        deny: !!state.denied,
        message: "Ouvre dans Chrome pour utiliser la voix."
      };
    }
    if (code === "not-allowed" || code === "service-not-allowed") {
      return {
        action: "gesture",
        delay: 0,
        attempt: 0,
        message: "Le micro est bloqué. Touche l'écran pour réécouter, ou tape."
      };
    }
    if (state.restart) {
      var reprise = attempt + 1;
      if (reprise > 6) {
        return {
          action: "stop",
          delay: 0,
          attempt: reprise,
          message: "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape."
        };
      }
      return {
        action: "again",
        delay: Math.min(2000, 400 * reprise),
        attempt: reprise,
        message: ""
      };
    }
    if (code === "no-speech" || code === "ended" || code === "") {
      var court = typeof state.silenceCourt === "number" ? state.silenceCourt : 160;
      var vite = typeof state.silenceVite === "number" ? state.silenceVite : 90;
      if (state.accueil) return planSilenceAccueil(state);
      if (typeof state.elapsed === "number" && state.elapsed >= 0 && state.elapsed < 500) {
        return { action: "again", delay: court, attempt: attempt, message: "" };
      }
      return { action: "again", delay: vite, attempt: 0, message: "" };
    }
    if (code === "network" || code === "aborted" || code === "audio-capture") {
      var next = attempt + 1;
      if (next > TRANSIENT_MAX) {
        var message = code === "network"
          ? "La reconnaissance n'a plus le réseau. Touche l'écran pour réessayer."
          : "Le micro ne répond pas. Touche l'écran pour réessayer.";
        return { action: "stop", delay: 0, attempt: next, message: message };
      }
      return {
        action: "again",
        delay: Math.min(3200, 350 * Math.pow(2, next - 1)),
        attempt: next,
        message: code === "network"
          ? "La reconnaissance n'a plus le réseau. Touche l'écran pour réessayer."
          : ""
      };
    }
    var unknown = attempt + 1;
    if (unknown > 2) {
      return {
        action: "stop",
        delay: 0,
        attempt: unknown,
        message: "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape."
      };
    }
    return { action: "again", delay: 600, attempt: unknown, message: "" };
  }

  var GIVEN_NAMES = [
    "Adam", "Alex", "Alice", "Al", "Anne", "Antoine", "Camille", "Charlotte",
    "Chloé", "Claire", "David", "Ed", "Emma", "Eric", "Eva", "Florence",
    "Gabriel", "Hugo", "Jean", "Jo", "Julie", "Kim", "Léa", "Léo", "Liam",
    "Louis", "Luc", "Marc", "Marie", "Max", "Mia", "Mila", "Nathan", "Nicolas",
    "Noah", "Olivia", "Paul", "Pierre", "Raphaël", "Renée", "Sam", "Sarah",
    "Sophie", "Thomas", "Xavier", "Yan", "Zoé"
  ];
  var PREVIEW_WORDS = 8;

  function givenNames() {
    return GIVEN_NAMES.slice();
  }

  function rowAt(results, i) {
    var row = results[i];
    if ((!row || typeof row !== "object") && typeof results.item === "function") row = results.item(i);
    return row;
  }

  function altAt(row, i) {
    var alt = row[i];
    if ((!alt || typeof alt !== "object") && typeof row.item === "function") alt = row.item(i);
    return alt;
  }

  function listAlts(row) {
    var out = [];
    var n = row && typeof row.length === "number" ? row.length : 0;
    var i, alt, text;
    if (!n) n = 1;
    for (i = 0; i < n && out.length < 10; i++) {
      alt = altAt(row, i);
      text = alt && alt.transcript ? String(alt.transcript) : "";
      if (!text && i === 0 && row.transcript) text = String(row.transcript);
      if (!text) continue;
      out.push({
        transcript: text,
        confidence: alt && typeof alt.confidence === "number" ? alt.confidence : 0
      });
    }
    return out;
  }

  function namesOf(list, purpose) {
    var out = purpose === "tour" ? [] : GIVEN_NAMES.slice();
    var i;
    if (!list) return out;
    for (i = 0; i < list.length; i++) if (list[i]) out.push(String(list[i]));
    return out;
  }

  function canonicalName(folded, names) {
    var i, name;
    for (i = 0; i < names.length; i++) {
      name = names[i];
      if (foldKey(name) === folded) return name;
    }
    return "";
  }

  function uniquePrefix(folded, names) {
    if (!folded || folded.length < 2) return "";
    var hits = [];
    var seen = {};
    var i, name, key;
    for (i = 0; i < names.length; i++) {
      name = names[i];
      key = foldKey(name);
      if (!key || key === folded || key.indexOf(folded) !== 0) continue;
      if (seen[key]) continue;
      seen[key] = 1;
      hits.push(name);
    }
    if (hits.length === 1) return hits[0];
    return "";
  }

  function pickAlternative(alts, names, options) {
    options = options || {};
    var best = "";
    var bestScore = -1;
    var i, alt, folded, score, known, prefix;
    var tour = options.purpose === "tour";
    var premierPlusieurs = tour && alts && alts[0] && wordCount(alts[0].transcript) > 1;
    if (!alts || !alts.length) return "";
    for (i = 0; i < alts.length; i++) {
      alt = alts[i];
      folded = foldKey(alt.transcript);
      if (!folded) continue;
      if (premierPlusieurs && wordCount(alt.transcript) <= 1) continue;
      known = canonicalName(folded, names);
      prefix = uniquePrefix(folded, names);
      score = known ? 100 : (prefix ? 50 : 1);
      score += alt.confidence || 0;
      score += Math.min(folded.length, 40) / 1000;
      if (score > bestScore) {
        bestScore = score;
        best = known || alt.transcript;
      }
    }
    if (!best && alts[0]) best = alts[0].transcript;
    return best;
  }

  function collapseHeard(text) {
    var words = takeInterim(text).split(" ").filter(function (word) { return word; });
    var folded = [];
    var i, k, j, n, same, guard;
    for (i = 0; i < words.length; i++) folded.push(foldKey(words[i]));
    guard = 0;
    while (words.length > 1 && guard < 24) {
      guard++;
      n = words.length;
      same = false;
      for (i = 0; i < n && !same; i++) {
        for (k = 1; i + 2 * k <= n; k++) {
          same = true;
          for (j = 0; j < k; j++) {
            if (folded[i + j] !== folded[i + k + j]) {
              same = false;
              break;
            }
          }
          if (!same) continue;
          words.splice(i, k);
          folded.splice(i, k);
          break;
        }
      }
      if (!same) break;
    }
    return words.join(" ");
  }

  function joinParts(parts) {
    var out = "";
    var i;
    for (i = 0; i < parts.length; i++) out = mergeUtterance(out, parts[i], { isFinal: true });
    return collapseHeard(out);
  }

  function readTranscript(results, options) {
    var empty = { finalText: "", interim: "", text: "", alternatives: [], isFinal: false };
    if (!results) return empty;
    var index = 0;
    var names = null;
    var purpose = "";
    if (typeof options === "number") index = options;
    else if (options && typeof options === "object") {
      if (typeof options.resultIndex === "number") index = options.resultIndex;
      purpose = options.purpose || "";
      if (options.names) names = namesOf(options.names, purpose);
    }
    if (index < 0) index = 0;
    var n = typeof results.length === "number" ? results.length : 0;
    var parts = [];
    var lastInterim = "";
    var alternatives = [];
    var i, row, alts, chosen, bit;
    for (i = 0; i < n; i++) {
      row = rowAt(results, i);
      if (!row) continue;
      alts = listAlts(row);
      chosen = names ? pickAlternative(alts, names, { purpose: purpose }) : (alts[0] ? alts[0].transcript : "");
      bit = takeInterim(chosen);
      if (i < index) {
        if (row.isFinal && bit) parts.push(bit);
        continue;
      }
      if (row.isFinal) {
        if (bit) parts.push(bit);
      } else {
        lastInterim = bit;
        alternatives = alts;
      }
    }
    if (lastInterim) {
      var accumule = parts.length ? joinParts(parts) : "";
      var af = foldKey(lastInterim);
      var pf = foldKey(accumule);
      var prolonge = !pf || !af || af === pf || af.indexOf(pf) === 0 || pf.indexOf(af) === 0;
      if (!accumule || prolonge || lastInterim.length > accumule.length) parts.push(lastInterim);
      else lastInterim = "";
    } else if (n) {
      row = rowAt(results, n - 1);
      if (row) alternatives = listAlts(row);
    }
    var text = joinParts(parts);
    var finalText = "";
    var interim = "";
    if (lastInterim) interim = names ? lastInterim : takeInterim(lastInterim);
    if (!lastInterim) finalText = text;
    else if (parts.length > 1) finalText = joinParts(parts.slice(0, parts.length - 1));
    if (!names && lastInterim && parts.length === 1) interim = text;
    var altOut = [];
    for (i = 0; i < alternatives.length; i++) altOut.push(alternatives[i].transcript);
    return {
      finalText: finalText,
      interim: interim,
      text: text,
      alternatives: altOut,
      isFinal: !lastInterim && !!text
    };
  }

  function previewHeard(text, maxWords) {
    var clean = collapseHeard(text);
    var words = clean ? clean.split(" ") : [];
    var max = typeof maxWords === "number" ? maxWords : PREVIEW_WORDS;
    if (max < 1) max = 1;
    if (words.length > max) words = words.slice(words.length - max);
    return words.join(" ");
  }

  function judgeName(text, options) {
    options = options || {};
    var names = namesOf(options.names, options.purpose);
    var alts = [];
    var i, raw;
    if (options.alternatives && options.alternatives.length) {
      for (i = 0; i < options.alternatives.length && alts.length < 10; i++) {
        raw = options.alternatives[i];
        if (raw && typeof raw === "object") alts.push({ transcript: raw.transcript || "", confidence: raw.confidence || 0 });
        else if (raw) alts.push({ transcript: String(raw), confidence: 0 });
      }
    }
    if (!alts.length && text) alts.push({ transcript: String(text), confidence: 0 });
    var picked = pickAlternative(alts, names, { purpose: options.purpose }) || takeInterim(text);
    var folded = foldKey(picked);
    var exact = canonicalName(folded, names);
    var suggestion = uniquePrefix(folded, names);
    var final = !!options.isFinal || !!options.stable;
    var heard = takeInterim(text);
    if (exact) return { action: "accept", text: exact, heard: heard, ready: final };
    if (suggestion && folded.length <= 3) {
      if (!final) return { action: "wait", text: heard, heard: heard, ready: false };
      return { action: "correct", text: suggestion, heard: heard, ready: true };
    }
    if (folded.length <= 2) {
      return { action: final ? "again" : "wait", text: heard, heard: heard, ready: false };
    }
    return { action: "accept", text: takeInterim(picked), heard: heard, ready: final };
  }

  function absorbSpeech(state, event) {
    if (!event || event.type === "start") {
      return { text: "", open: true, isFinal: false, alternatives: [] };
    }
    var prev = state || { text: "", open: false, isFinal: false, alternatives: [] };
    if (event.type === "end") {
      return { text: "", open: false, isFinal: !!prev.isFinal, alternatives: prev.alternatives || [] };
    }
    var heard = readTranscript(event.results, {
      resultIndex: event.resultIndex,
      names: event.names,
      purpose: event.purpose
    });
    return {
      text: heard.text,
      open: true,
      isFinal: heard.isFinal,
      alternatives: heard.alternatives
    };
  }

  function takeInterim(interim) {
    return String(interim || "").replace(/\s+/g, " ").trim();
  }

  var INTERIM_STABLE_MS = 420;

  function interimReady(previous, next, elapsedMs) {
    var before = takeInterim(previous);
    var text = takeInterim(next);
    if (!text || text.length < 2) return false;
    if (text !== before) return false;
    return typeof elapsedMs === "number" && elapsedMs >= INTERIM_STABLE_MS;
  }

  function foldKey(text) {
    return takeInterim(text).toLowerCase()
      .replace(/[àâä]/g, "a").replace(/[éèêë]/g, "e").replace(/[ïî]/g, "i")
      .replace(/[ôö]/g, "o").replace(/[ùûü]/g, "u").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function wordCount(text) {
    var folded = foldKey(text);
    if (!folded) return 0;
    return folded.split(" ").length;
  }

  function graceFor(text, delais) {
    var one = delais && typeof delais.graceUnMot === "number" ? delais.graceUnMot : 420;
    var many = delais && typeof delais.gracePlusieurs === "number" ? delais.gracePlusieurs : 160;
    if (wordCount(text) <= 1) return one;
    return many;
  }

  function graceInterim(text, delais) {
    var folded = foldKey(text);
    var mots = folded ? folded.split(" ") : [];
    var dernier = mots.length ? mots[mots.length - 1] : "";
    if (mots.length >= 2 && dernier.length <= 3) return 900;
    if (mots.length >= 2) return 600;
    return graceFor(text, delais);
  }

  function graceApres(text, delais, isFinal, options) {
    options = options || {};
    if (!isFinal) {
      var base = graceInterim(text, delais);
      var folded = foldKey(text);
      var mots = folded ? folded.split(" ") : [];
      var dernier = mots.length ? mots[mots.length - 1] : "";
      if (dernier.length < 5 || options.arrive) {
        if (base < 700) base = 700;
      }
      return base;
    }
    var fin = delais && typeof delais.graceFinale === "number" ? delais.graceFinale : 40;
    if (fin < 0) fin = 0;
    if (fin > 60) fin = 60;
    return fin;
  }

  function syllabes(mot) {
    var groupes = String(mot || "").match(/[aeiouy]+/g);
    return groupes ? groupes.length : 0;
  }

  function tropCourt(text, options) {
    options = options || {};
    var folded = foldKey(text);
    if (!folded) return false;
    var letters = folded.replace(/ /g, "");
    if (letters.length < 3) return true;
    if (options.isFinal) return false;
    if (folded.indexOf(" ") !== -1) return false;
    return syllabes(letters) <= 1;
  }

  function mergeUtterance(previous, next, options) {
    options = options || {};
    var prev = takeInterim(previous);
    var add = takeInterim(next);
    if (!add) return prev;
    if (!prev) return collapseHeard(add);
    var pf = foldKey(prev);
    var af = foldKey(add);
    if (!af) return collapseHeard(prev);
    var silence = typeof options.silenceMs === "number" ? options.silenceMs : 0;
    var coller = !!options.isFinal || silence > 1200;
    if (!coller) {
      if (pf.indexOf(af) !== -1 && add.length <= prev.length) return collapseHeard(prev);
      return collapseHeard(add);
    }
    if (af === pf) return collapseHeard(prev.length >= add.length ? prev : add);
    if (af.indexOf(pf) === 0) return collapseHeard(add);
    if (pf.indexOf(af) === 0) return collapseHeard(prev);
    if (af.indexOf(pf) !== -1 && add.length > prev.length) return collapseHeard(add);
    if (pf.indexOf(af) !== -1) return collapseHeard(prev);
    return collapseHeard((prev + " " + add).replace(/\s+/g, " ").trim());
  }

  function noteFragment(state, text, now, options) {
    options = options || {};
    var prev = state && state.text ? state.text : "";
    var at = state && typeof state.at === "number" ? state.at : now;
    var silence = prev && typeof now === "number" ? now - at : 0;
    var add = takeInterim(text);
    if (state && state.final && !options.isFinal && prev && add) {
      var pf = foldKey(prev);
      var af = foldKey(add);
      var prolonge = af === pf || af.indexOf(pf) === 0 || pf.indexOf(af) === 0;
      if (!prolonge && add.length <= prev.length) {
        return { text: prev, at: at, final: true };
      }
    }
    var merged = mergeUtterance(prev, text, {
      silenceMs: silence,
      isFinal: !!options.isFinal || !!(state && state.final)
    });
    var changed = foldKey(merged) !== foldKey(prev);
    return { text: merged, at: changed ? now : at, final: !!options.isFinal || !!(state && state.final) };
  }

  function planIndice(state) {
    state = state || {};
    var text = takeInterim(state.text);
    if (state.purpose === "ajout") {
      if (!state.isFinal) return { action: "attendre", raison: "oui ou non pas encore final" };
      return { action: "accepter", raison: "réponse finale" };
    }
    if (state.purpose === "qui") {
      if (!text) return { action: "relancer", raison: "vide", delai: 0 };
      if (!state.isFinal) return { action: "attendre", raison: "on attend la fin", delai: 1500 };
      return { action: "accepter", raison: "nom dit" };
    }
    return { action: "accepter", raison: "" };
  }

  var MESSAGE_SOURD = "Je ne t'entends pas. Touche l'écran ou le bouton micro pour réessayer.";
  var MESSAGE_CREDITS = "Crédits Grok épuisés : la voix et l'écoute ne marchent pas pour l'instant.";

  var FENETRE_INSCRIPTION_MS = 4500;

  function planInscription(state) {
    state = state || {};
    if (!state.voixFinie) return { action: "attendre", raison: "voix", delai: 0, message: "" };
    var ms = typeof state.ecouteMs === "number" ? state.ecouteMs : 0;
    var relances = typeof state.relances === "number" ? state.relances : 0;
    var fenetre = typeof state.fenetreMs === "number" ? state.fenetreMs : FENETRE_INSCRIPTION_MS;
    if (ms < fenetre) return { action: "attendre", raison: "fenetre", delai: fenetre - ms, message: "" };
    if (relances >= 3) return { action: "silence", raison: "trois relances", delai: 0, message: MESSAGE_SOURD };
    var message = "";
    if (state.phase === "ask-count" && (state.niveau == null || state.niveau === 0)) {
      message = "Tu peux aussi toucher le chiffre.";
    }
    return { action: "relancer", raison: "silence", delai: 0, message: message };
  }

  function paroleDoublon(precedent, texte, ecart, options) {
    if (options && options.coupe) return false;
    var avant = String(precedent || "").replace(/\s+/g, " ").trim();
    var apres = String(texte || "").replace(/\s+/g, " ").trim();
    if (!avant || avant !== apres) return false;
    var dt = typeof ecart === "number" ? ecart : 0;
    return dt >= 0 && dt < 800;
  }

  /* Même tour, même lettre, aucun nom de plus : une seconde annonce
     dans les 2,5 s est le doublon vu après un refus. */
  function tourRedondant(etat) {
    var avant, dt;
    etat = etat || {};
    if (etat.force) return false;
    avant = etat.precedent;
    if (!avant) return false;
    if (avant.n !== etat.n) return false;
    if (avant.turn !== etat.turn) return false;
    if ((avant.letter || "") !== (etat.letter || "")) return false;
    dt = (typeof etat.at === "number" ? etat.at : 0) - (typeof avant.at === "number" ? avant.at : 0);
    return dt >= 0 && dt < 2500;
  }

  function planRejouer(etat) {
    etat = etat || {};
    var demande = String(etat.prompt || "").replace(/\s+/g, " ").trim();
    var enCours = String(etat.verrou || "").replace(/\s+/g, " ").trim();
    var age = typeof etat.ageMs === "number" ? etat.ageMs : 0;
    if (etat.enCours && demande && demande === enCours && age >= 0 && age < 800) {
      return { action: "garder", journal: "inscription · replay ignoré · déjà en cours" };
    }
    return { action: "rejouer", journal: "" };
  }

  function creditsEpuises(message) {
    var texte = String(message || "").toLowerCase();
    return texte.indexOf("run out of credits") !== -1 || texte.indexOf("spending-limit") !== -1 || texte.indexOf("spending limit") !== -1;
  }

  function resumeCorps(corps) {
    var texte = "";
    try { texte = JSON.stringify(corps || {}); } catch (error) { texte = ""; }
    if (texte.length > 180) texte = texte.slice(0, 177) + "...";
    return texte;
  }

  function suiteMinuteur(state) {
    state = state || {};
    if (state.action === "accepter") return { action: "accepter" };
    return { action: "relancer" };
  }

  /* Un blanc, un « hum » ou un bruit court avant la réponse.
     Ce n'est pas le nom : l'écoute continue, et la relance ne coupe pas le tour.
     « Hey » n'en fait pas partie : un nom qui commence ainsi reste entier. */
  var HESITATIONS = {
    euh: 1, euuh: 1, euhh: 1, heu: 1, hum: 1, humm: 1, hmm: 1, hmmm: 1,
    hm: 1, mm: 1, mmm: 1, mh: 1, mhh: 1, ah: 1, oh: 1, bah: 1, ben: 1,
    hein: 1, euhm: 1, um: 1, uh: 1, erm: 1
  };

  function motHesitation(mot) {
    var cle = plierEntendu(mot).replace(/ /g, "");
    return !!cle && !!HESITATIONS[cle];
  }

  function estHesitation(texte) {
    var mots = plierEntendu(texte).split(" ").filter(Boolean);
    var i;
    if (!mots.length) return true;
    for (i = 0; i < mots.length; i++) {
      if (!HESITATIONS[mots[i]]) return false;
    }
    return true;
  }

  function nettoyerHesitation(texte) {
    var mots = String(texte || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    var i = 0;
    var fin;
    while (i < mots.length && motHesitation(mots[i])) i++;
    fin = mots.length;
    while (fin > i && motHesitation(mots[fin - 1])) fin--;
    return mots.slice(i, fin).join(" ");
  }

  function suitLaPensee(but) {
    return but === "tour" || but === "joueur" || but === "nombre";
  }

  /* Accepter tout de suite une vraie réponse.
     Tenir seulement si le joueur a déjà recommencé à parler.
     Continuer sur un blanc, un hum ou un bruit, sans délai ajouté. */
  function planSuitePrise(etat) {
    etat = etat || {};
    var texte = nettoyerHesitation(etat.texte);
    if (!texte) {
      return {
        action: "continuer",
        raison: String(etat.texte || "").replace(/\s+/g, " ").trim() ? "hésitation" : "vide",
        texte: "",
        delai: 0
      };
    }
    if (etat.suiteCommencee) {
      return { action: "tenir", raison: "suite", texte: texte, delai: 0 };
    }
    return { action: "accepter", raison: "réponse", texte: texte, delai: 0 };
  }

  function joindreSuite(premier, suite) {
    var a = nettoyerHesitation(premier);
    var b = nettoyerHesitation(suite);
    var af, bf;
    if (!a) return b;
    if (!b) return a;
    af = plierEntendu(a);
    bf = plierEntendu(b);
    if ((" " + bf + " ").indexOf(" " + af + " ") !== -1) return b;
    if ((" " + af + " ").indexOf(" " + bf + " ") !== -1) return a;
    return (a + " " + b).replace(/\s+/g, " ").trim();
  }

  /* Le micro n'est occupé que si la parole a commencé (parle / recording).
     Une attente silencieuse, micro ouvert mais personne n'a encore parlé,
     ne repousse pas la relance. Après deux vides de suite sur le même tour,
     la relance parle, sauf si le joueur ou Claudia est en train de parler. */
  function planRelance(etat) {
    etat = etat || {};
    var court = typeof etat.delaiCourt === "number" ? etat.delaiCourt : 1200;
    var pensee = typeof etat.delaiPensee === "number" ? etat.delaiPensee : 8000;
    var reste = typeof etat.hesitationResteMs === "number" ? etat.hesitationResteMs : pensee;
    var vides = typeof etat.vides === "number" ? etat.vides : 0;
    var enParole = !!(etat.parle || etat.recording);
    var attenteMuette = etat.attente === true || etat.parle === false || etat.recording === false;
    if (enParole) return { action: "reporter", raison: "prise", delai: court, forcer: false };
    if (etat.transcription) return { action: "reporter", raison: "transcription", delai: court, forcer: false };
    if (etat.recherche) return { action: "reporter", raison: "recherche", delai: court, forcer: true };
    if (etat.parole) return { action: "reporter", raison: "parole", delai: court, forcer: true };
    if (vides >= 2) return { action: "relancer", raison: "silences", delai: 0, forcer: true };
    if (etat.priseOuverte && !attenteMuette) return { action: "reporter", raison: "prise", delai: court, forcer: false };
    if (etat.hesitation && reste > 250) {
      return { action: "reporter", raison: "hésitation", delai: reste, forcer: false };
    }
    if (typeof etat.sonDepuisMs === "number" && etat.sonDepuisMs >= 0 && etat.sonDepuisMs < 4000) {
      return { action: "reporter", raison: "son récent", delai: court, forcer: false };
    }
    return { action: "relancer", raison: "silence", delai: 0, forcer: false };
  }

  function deroulerPensee(etapes) {
    var garde = {
      pending: "",
      accepte: "",
      relances: 0,
      coupee: false,
      ecoute: true,
      prise: false,
      transcription: false,
      hesitation: false,
      vides: 0
    };
    var i, ev, plan, rel, texte;
    etapes = etapes || [];
    for (i = 0; i < etapes.length; i++) {
      ev = etapes[i] || {};
      if (ev.type === "prise") {
        garde.prise = true;
        garde.transcription = false;
        garde.ecoute = true;
      } else if (ev.type === "transcription") {
        garde.transcription = false;
        garde.prise = !!ev.suite;
        plan = planSuitePrise({ texte: ev.texte, suiteCommencee: !!ev.suite });
        if (plan.action === "continuer") {
          if (!garde.pending && plan.raison === "vide") garde.vides += 1;
          else garde.vides = 0;
          if (garde.pending) {
            garde.accepte = garde.pending;
            garde.pending = "";
            garde.hesitation = false;
            garde.prise = false;
            garde.ecoute = false;
          } else {
            garde.hesitation = true;
            garde.ecoute = true;
            garde.prise = true;
          }
        } else if (plan.action === "tenir") {
          garde.vides = 0;
          garde.pending = joindreSuite(garde.pending, plan.texte);
          garde.hesitation = true;
          garde.ecoute = true;
          garde.prise = true;
        } else {
          texte = joindreSuite(garde.pending, plan.texte);
          garde.pending = "";
          garde.hesitation = false;
          garde.prise = false;
          garde.vides = 0;
          garde.accepte = texte;
          garde.ecoute = false;
        }
      } else if (ev.type === "attente") {
        garde.vides += 1;
        garde.prise = false;
      } else if (ev.type === "relance") {
        rel = planRelance({
          priseOuverte: garde.prise,
          transcription: garde.transcription || !!ev.transcription,
          hesitation: garde.hesitation,
          hesitationResteMs: typeof ev.resteMs === "number" ? ev.resteMs : (garde.hesitation ? 7000 : 0),
          sonDepuisMs: typeof ev.sonDepuisMs === "number" ? ev.sonDepuisMs : (garde.hesitation ? 4100 : 9000),
          essai: ev.essai || 0,
          vides: garde.vides,
          parle: ev.parle,
          recording: ev.recording,
          attente: ev.attente,
          parole: ev.parole,
          recherche: ev.recherche
        });
        if (rel.action === "relancer" || (rel.forcer && (ev.essai || 0) >= 8)) {
          garde.relances += 1;
          if (garde.prise || garde.transcription || ev.transcription) garde.coupee = true;
          garde.ecoute = false;
          garde.prise = false;
        }
      }
    }
    return {
      texte: garde.accepte,
      relances: garde.relances,
      coupee: garde.coupee,
      ecoute: garde.ecoute,
      delai: 0
    };
  }

  function plierEntendu(texte) {
    var value = String(texte || "").replace(/\u0153/g, "oe").replace(/\u00e6/g, "ae");
    if (typeof value.normalize === "function") {
      value = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  var NOMBRES_COURTS = {
    un: 1, une: 1, deux: 2, deu: 2, deuz: 2, de: 2,
    trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8
  };
  var MOTS_NOMBRE = {
    joueur: 1, joueurs: 1, player: 1, players: 1,
    on: 1, est: 1, sommes: 1, there: 1, are: 1, we: 1
  };
  var MOTS_PREAMBULE = {
    j: 1, je: 1, jai: 1, ai: 1, a: 1, dit: 1, dis: 1,
    nous: 1, il: 1, y: 1, ya: 1, c: 1, ce: 1, cest: 1,
    euh: 1, heu: 1, bah: 1, ben: 1, alors: 1,
    i: 1, said: 1
  };

  function jugerEntendu(purpose, texte) {
    var mots = plierEntendu(texte).split(" ").filter(Boolean);
    var brut = String(texte || "").replace(/\s+/g, " ").trim();
    var i, mot, nombre, valeur;
    if (purpose === "nombre") {
      if (!mots.length || mots.length > 6) return { action: "ignorer", raison: "pas un nombre", texte: "" };
      nombre = null;
      for (i = 0; i < mots.length; i++) {
        mot = mots[i];
        if (Object.prototype.hasOwnProperty.call(NOMBRES_COURTS, mot)) {
          if (nombre !== null) return { action: "ignorer", raison: "pas un nombre", texte: "" };
          nombre = NOMBRES_COURTS[mot];
        } else if (/^\d{1,2}$/.test(mot)) {
          valeur = parseInt(mot, 10);
          if (valeur < 1 || valeur > 8) return { action: "ignorer", raison: "pas un nombre", texte: "" };
          if (nombre !== null) return { action: "ignorer", raison: "pas un nombre", texte: "" };
          nombre = valeur;
        } else if (!MOTS_NOMBRE[mot] && !MOTS_PREAMBULE[mot]) {
          return { action: "ignorer", raison: "pas un nombre", texte: "" };
        }
      }
      if (nombre === null || nombre < 1 || nombre > 8) return { action: "ignorer", raison: "pas un nombre", texte: "" };
      return { action: "accepter", raison: "nombre", texte: String(nombre) };
    }
    if (purpose === "memes") {
      var plie = plierEntendu(texte);
      if (!plie) return { action: "ignorer", raison: "vide", texte: "" };
      if (/\b(pas|non|nouveaux|nouveau|autres|autre|new)\b/.test(plie)) {
        return { action: "accepter", raison: "nouveaux", texte: brut };
      }
      if (/\b(oui|ouais|memes|meme|same)\b/.test(plie)) return { action: "accepter", raison: "memes", texte: brut };
      var ditNombre = null;
      var bits = plie.split(" ").filter(Boolean);
      for (i = 0; i < bits.length; i++) {
        mot = bits[i];
        if (Object.prototype.hasOwnProperty.call(NOMBRES_COURTS, mot)) ditNombre = NOMBRES_COURTS[mot];
        else if (/^\d{1,2}$/.test(mot)) ditNombre = parseInt(mot, 10);
      }
      if (ditNombre >= 1 && ditNombre <= 6) return { action: "accepter", raison: "nombre", texte: String(ditNombre) };
      return { action: "ignorer", raison: "pas une réponse", texte: "" };
    }
    if (purpose === "joueur") {
      if (mots.length < 1 || mots.length > 3) return { action: "ignorer", raison: "phrase trop longue", texte: "" };
      for (i = 0; i < mots.length; i++) {
        if (mots[i].length > 16) return { action: "ignorer", raison: "phrase trop longue", texte: "" };
      }
      return { action: "accepter", raison: "nom", texte: brut };
    }
    return { action: "accepter", raison: "libre", texte: brut };
  }

  function answerComplete(purpose, text, ask) {
    ask = ask || {};
    text = takeInterim(text);
    if (!text) return false;
    if (purpose === "nombre") return !!(ask.count && ask.count(text));
    if (purpose === "memes") {
      var jugeMemes = jugerEntendu("memes", text);
      return jugeMemes.action === "accepter";
    }
    if (purpose === "ajout" || purpose === "confirm") return !!(ask.yesNo && ask.yesNo(text));
    if (purpose === "joueur") return !!(ask.name && ask.name(text));
    return false;
  }

  function planMicButton(state) {
    state = state || {};
    if (state.listening) {
      return {
        action: "pause",
        label: "pause",
        paused: true,
        keepsGame: true,
        speaks: false,
        cutsVoice: false
      };
    }
    if (state.paused) {
      return {
        action: "resume",
        label: "talk",
        paused: false,
        keepsGame: true,
        speaks: false,
        cutsVoice: false
      };
    }
    return {
      action: "start",
      label: "talk",
      paused: false,
      keepsGame: true,
      speaks: false,
      cutsVoice: false
    };
  }

  function shouldRestartListen(state) {
    return !(state && state.paused);
  }

  function fragmentReady(state, now) {
    if (!state || !takeInterim(state.text)) return false;
    if (typeof now !== "number" || typeof state.at !== "number") return false;
    return now - state.at >= graceFor(state.text);
  }

  return {
    planListenResume: planListenResume,
    planSilenceAccueil: planSilenceAccueil,
    ACCUEIL_RELANCES_MAX: ACCUEIL_RELANCES_MAX,
    ACCUEIL_SILENCE_MS: ACCUEIL_SILENCE_MS,
    nomIntegre: nomIntegre,
    embeddedBrowser: embeddedBrowser,
    planAccueil: planAccueil,
    repriseAuto: repriseAuto,
    texteMicro: texteMicro,
    isAndroid: isAndroid,
    chromeIntent: chromeIntent,
    mayStartListen: mayStartListen,
    PERMISSION_GAP: PERMISSION_GAP,
    readTranscript: readTranscript,
    collapseHeard: collapseHeard,
    previewHeard: previewHeard,
    givenNames: givenNames,
    pickAlternative: pickAlternative,
    judgeName: judgeName,
    absorbSpeech: absorbSpeech,
    PREVIEW_WORDS: PREVIEW_WORDS,
    takeInterim: takeInterim,
    INTERIM_STABLE_MS: INTERIM_STABLE_MS,
    interimReady: interimReady,
    graceFor: graceFor,
    graceApres: graceApres,
    graceInterim: graceInterim,
    mergeUtterance: mergeUtterance,
    noteFragment: noteFragment,
    tropCourt: tropCourt,
    fragmentReady: fragmentReady,
    answerComplete: answerComplete,
    jugerEntendu: jugerEntendu,
    PHRASE_RECOMMENCE: "Je n'ai pas compris, redis-le",
    planIndice: planIndice,
    suiteMinuteur: suiteMinuteur,
    estHesitation: estHesitation,
    nettoyerHesitation: nettoyerHesitation,
    suitLaPensee: suitLaPensee,
    planSuitePrise: planSuitePrise,
    joindreSuite: joindreSuite,
    planRelance: planRelance,
    deroulerPensee: deroulerPensee,
    planInscription: planInscription,
    FENETRE_INSCRIPTION_MS: FENETRE_INSCRIPTION_MS,
    paroleDoublon: paroleDoublon,
    tourRedondant: tourRedondant,
    planRejouer: planRejouer,
    creditsEpuises: creditsEpuises,
    resumeCorps: resumeCorps,
    MESSAGE_SOURD: MESSAGE_SOURD,
    MESSAGE_CREDITS: MESSAGE_CREDITS,
    planMicButton: planMicButton,
    shouldRestartListen: shouldRestartListen
  };
});

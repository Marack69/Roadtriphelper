/* Qui parle : le tour par défaut, ou une commande vers un prénom inscrit.
   Aucun DOM. La correspondance ignore les accents et une petite erreur. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.Locuteur = api;
  }
})(function () {
  "use strict";

  function fold(value) {
    var text = String(value || "")
      .replace(/\u0153/g, "oe")
      .replace(/\u0152/g, "oe")
      .replace(/\u00e6/g, "ae")
      .replace(/\u00c6/g, "ae")
      .replace(/[\u2019\u2018\u02BC]/g, " ");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [];
    var j;
    for (j = 0; j <= b.length; j++) prev.push(j);
    var i;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var val = prev[j] + 1;
        if (cur[j - 1] + 1 < val) val = cur[j - 1] + 1;
        if (prev[j - 1] + cost < val) val = prev[j - 1] + cost;
        cur.push(val);
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function formsOf(name) {
    var raw = String(name || "").trim().split(/\s+/);
    var first = raw[0] || "";
    var bits = first.split(/[-–—]/);
    var forms = [];
    var bitFold = [];
    var i;
    for (i = 0; i < bits.length; i++) {
      var piece = fold(bits[i]).replace(/ /g, "");
      if (!piece) continue;
      bitFold.push(piece);
      if (bitFold.length === 1) forms.push(piece);
    }
    if (bitFold.length > 1) forms.push(bitFold.join(""));
    var all = fold(name);
    if (all) forms.push(all);
    return forms;
  }

  function formDistance(spoken, form) {
    if (!spoken || !form) return 99;
    if (spoken === form) return 0;
    var max = spoken.length >= 5 && form.length >= 5 ? 1 : 0;
    if (!max) return 99;
    var dist = editDistance(spoken, form, max);
    return dist <= max ? dist : 99;
  }

  function matchPlayer(spoken, players) {
    var said = fold(spoken).replace(/ /g, "");
    if (!said || !players || !players.length) return -1;
    var best = -1;
    var bestDist = 99;
    var ties = 0;
    var i, f, dist, forms;
    for (i = 0; i < players.length; i++) {
      forms = formsOf(players[i] && players[i].name);
      dist = 99;
      for (f = 0; f < forms.length; f++) {
        var one = formDistance(said, forms[f].replace(/ /g, ""));
        if (one < dist) dist = one;
      }
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
        ties = 1;
      } else if (dist === bestDist && dist < 99) {
        ties++;
      }
    }
    if (bestDist > 1) return -1;
    if (ties > 1) return -1;
    return best;
  }

  function rawTokens(phrase) {
    var text = String(phrase || "").replace(/[\u2019\u2018\u02BC]/g, "'").trim();
    if (!text) return [];
    return text.split(/\s+/);
  }

  function cueWord(token) {
    var key = fold(token).replace(/ /g, "");
    if (key === "cest") return "cest";
    if (key === "ici") return "ici";
    if (key === "dit") return "dit";
    return "";
  }

  function takePlayer(tokens, start, players) {
    var best = -1;
    var used = 0;
    var n, idx;
    for (n = 1; n <= 3 && start + n <= tokens.length; n++) {
      idx = matchPlayer(tokens.slice(start, start + n).join(" "), players);
      if (idx >= 0) {
        best = idx;
        used = n;
      }
    }
    if (best < 0) return null;
    return { index: best, next: start + used };
  }

  function parseSpeakerCue(phrase, players) {
    var tokens = rawTokens(phrase);
    if (!tokens.length || !players || !players.length) return null;
    var first = cueWord(tokens[0]);
    if (first === "cest" || first === "ici") {
      var found = takePlayer(tokens, 1, players);
      if (!found) return null;
      var rest = tokens.slice(found.next).join(" ");
      return {
        index: found.index,
        remainder: rest,
        kind: rest ? "answer" : "switch"
      };
    }
    var d;
    for (d = 1; d < tokens.length; d++) {
      if (cueWord(tokens[d]) !== "dit") continue;
      var who = takePlayer(tokens, 0, players);
      if (!who || who.next !== d) continue;
      var after = tokens.slice(d + 1).join(" ");
      return {
        index: who.index,
        remainder: after,
        kind: after ? "answer" : "switch"
      };
    }
    return null;
  }

  return {
    matchPlayer: matchPlayer,
    parseSpeakerCue: parseSpeakerCue
  };
});

/* Salon à code : qui est dans la partie, et qui a le droit de jouer. Sans réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Salon = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function makeCode(random) {
    var pick = random || Math.random;
    var out = "";
    var i;
    for (i = 0; i < 5; i++) out += ALPHABET.charAt(Math.floor(pick() * ALPHABET.length) % ALPHABET.length);
    return out;
  }

  function readCode(search) {
    var text = String(search || "");
    var match = /(?:^|[?&])partie=([A-Za-z0-9]{4,8})/.exec(text);
    return match ? match[1].toUpperCase() : "";
  }

  function roomUrl(href, code, brokerId) {
    var base = String(href || "").split("?")[0].split("#")[0];
    var url = base + "?partie=" + code;
    if (brokerId) url += "&courtier=" + encodeURIComponent(String(brokerId));
    return url;
  }

  function readBroker(search) {
    var match = /(?:^|[?&])courtier=([A-Za-z0-9_-]{2,20})/.exec(String(search || ""));
    return match ? match[1].toLowerCase() : "";
  }

  function topicFor(code) {
    return "roadtriphelper/p/" + String(code || "").toUpperCase();
  }

  function upsertPhone(players, nextId, clientId, name) {
    var i;
    var clean = String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!clean) return { players: players, nextId: nextId, joined: false };
    for (i = 0; i < players.length; i++) {
      if (players[i].clientId === clientId) {
        players[i].name = clean;
        players[i].connected = true;
        return { players: players, nextId: nextId, joined: false };
      }
    }
    players.push({
      id: nextId,
      name: clean,
      seat: "phone",
      clientId: clientId,
      connected: true
    });
    return { players: players, nextId: nextId + 1, joined: true };
  }

  function markBye(players, clientId, now) {
    var i;
    for (i = 0; i < players.length; i++) {
      if (players[i].clientId === clientId) {
        players[i].connected = false;
        if (typeof now === "number") players[i].seen = now;
      }
    }
  }

  function markHi(players, clientId, now) {
    var i;
    for (i = 0; i < players.length; i++) {
      if (players[i].clientId === clientId) {
        players[i].connected = true;
        if (typeof now === "number") players[i].seen = now;
      }
    }
  }

  function dropIdle(players, turn, now, limit) {
    var limitMs = typeof limit === "number" ? limit : 30000;
    var kept = [];
    var current = players && players[turn] ? players[turn] : null;
    var i;
    var newTurn = 0;
    var found = false;
    players = players || [];
    for (i = 0; i < players.length; i++) {
      var player = players[i];
      var stale = player && player.seat === "phone" && player.connected === false &&
        typeof player.seen === "number" && (now - player.seen) >= limitMs;
      if (stale) continue;
      if (player === current) {
        newTurn = kept.length;
        found = true;
      }
      kept.push(player);
    }
    if (!found && kept.length) {
      for (i = 0; i < players.length; i++) {
        var idx = (turn + i) % players.length;
        var at = kept.indexOf(players[idx]);
        if (at !== -1) {
          newTurn = at;
          break;
        }
      }
    }
    if (!kept.length) newTurn = 0;
    return { players: kept, turn: newTurn, removed: players.length - kept.length };
  }

  function welcomeLine(name) {
    var clean = String(name || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    var P = typeof globalThis !== "undefined" ? globalThis.Phrases : null;
    if (P && P.lang && P.lang() === "en") return P.t("welcome", { prenom: clean });
    return "Bienvenue, " + clean + ".";
  }

  function readGuestName(storage) {
    if (!storage || typeof storage.getItem !== "function") return "";
    try { return String(storage.getItem("rth-prenom") || ""); } catch (error) { return ""; }
  }

  function writeGuestName(storage, name) {
    var clean = String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!clean || !storage || typeof storage.setItem !== "function") return "";
    try { storage.setItem("rth-prenom", clean); } catch (error) { /* privé */ }
    return clean;
  }

  function deviceListens(role, player, ownsTurn) {
    if (role === "guest") return !!ownsTurn;
    if (player && player.seat === "phone") return false;
    return true;
  }

  function nudgeHere(role, ownsTurn) {
    if (role === "guest") return !!ownsTurn;
    return role === "host" || role === "solo";
  }

  function acceptRemotePlay(game, clientId) {
    var current = game.players[game.turn];
    if (!game.started || game.finished || !current) return false;
    if (current.seat !== "phone" || !current.connected) return false;
    return current.clientId === clientId;
  }

  function advancePastDisconnected(players, turn) {
    var i;
    var index = turn;
    if (!players.length) return 0;
    for (i = 0; i < players.length; i++) {
      var player = players[index % players.length];
      if (player.seat !== "phone" || player.connected) return index % players.length;
      index += 1;
    }
    return turn;
  }

  return {
    makeCode: makeCode,
    readCode: readCode,
    roomUrl: roomUrl,
    readBroker: readBroker,
    topicFor: topicFor,
    upsertPhone: upsertPhone,
    markBye: markBye,
    markHi: markHi,
    dropIdle: dropIdle,
    welcomeLine: welcomeLine,
    readGuestName: readGuestName,
    writeGuestName: writeGuestName,
    deviceListens: deviceListens,
    nudgeHere: nudgeHere,
    acceptRemotePlay: acceptRemotePlay,
    advancePastDisconnected: advancePastDisconnected
  };
});

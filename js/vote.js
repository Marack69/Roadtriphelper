/* Vote des passagers : meilleur nom de la partie, via le salon. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Vote = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLE = "rth-vote-passagers";
  var MAX_CANDIDATS = 6;

  function souvenir(raw) {
    return raw === "1";
  }

  function memoriser(on) {
    return on ? "1" : "0";
  }

  function propreNom(value) {
    return String(value || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function cleNom(value) {
    return propreNom(value).toLowerCase();
  }

  function telephonesConnectes(players) {
    var out = [];
    var i;
    players = players || [];
    for (i = 0; i < players.length; i++) {
      var player = players[i];
      if (player && player.seat === "phone" && player.connected !== false && player.clientId) {
        out.push(player);
      }
    }
    return out;
  }

  function candidats(history, max) {
    var seen = {};
    var out = [];
    var i;
    var limit = typeof max === "number" && max > 0 ? Math.floor(max) : MAX_CANDIDATS;
    history = history || [];
    for (i = 0; i < history.length; i++) {
      var nom = history[i] && typeof history[i].name === "string" ? propreNom(history[i].name) : "";
      var key = cleNom(nom);
      if (!nom || seen[key]) continue;
      seen[key] = 1;
      out.push(nom);
    }
    if (out.length > limit) out = out.slice(out.length - limit);
    return out;
  }

  function etatVide() {
    return {
      ouvert: false,
      candidats: [],
      votes: {},
      gagnant: "",
      egalite: false
    };
  }

  function copierVotes(votes) {
    var out = {};
    var key;
    votes = votes && typeof votes === "object" ? votes : {};
    for (key in votes) {
      if (!Object.prototype.hasOwnProperty.call(votes, key)) continue;
      var nom = propreNom(votes[key]);
      if (key && nom) out[String(key)] = nom;
    }
    return out;
  }

  function lireEtat(raw) {
    var etat = etatVide();
    var i;
    if (!raw || typeof raw !== "object") return etat;
    etat.ouvert = raw.ouvert === true;
    etat.gagnant = propreNom(raw.gagnant);
    etat.egalite = raw.egalite === true;
    etat.votes = copierVotes(raw.votes);
    if (Array.isArray(raw.candidats)) {
      for (i = 0; i < raw.candidats.length && etat.candidats.length < MAX_CANDIDATS; i++) {
        var nom = propreNom(raw.candidats[i]);
        if (nom && etat.candidats.indexOf(nom) === -1) etat.candidats.push(nom);
      }
    }
    if (raw.totaux && typeof raw.totaux === "object") etat.totaux = raw.totaux;
    if (typeof raw.recus === "number") etat.recus = raw.recus;
    if (typeof raw.attendus === "number") etat.attendus = raw.attendus;
    if (!etat.candidats.length) {
      etat.ouvert = false;
    }
    return etat;
  }

  function doitOuvrir(optionOn, players, history, finished) {
    if (!optionOn || !finished) return false;
    if (!telephonesConnectes(players).length) return false;
    return candidats(history).length >= 1;
  }

  function ouvrir(history) {
    var etat = etatVide();
    etat.candidats = candidats(history);
    etat.ouvert = etat.candidats.length >= 1;
    return etat;
  }

  function nomParmi(nom, liste) {
    var key = cleNom(nom);
    var i;
    liste = liste || [];
    if (!key) return "";
    for (i = 0; i < liste.length; i++) {
      if (cleNom(liste[i]) === key) return liste[i];
    }
    return "";
  }

  function telephoneParId(players, clientId) {
    var phones = telephonesConnectes(players);
    var i;
    var id = String(clientId || "");
    if (!id) return null;
    for (i = 0; i < phones.length; i++) {
      if (phones[i].clientId === id) return phones[i];
    }
    return null;
  }

  function enregistrer(etat, clientId, nom, players) {
    var next = lireEtat(etat);
    var choisi = nomParmi(nom, next.candidats);
    if (!next.ouvert || !choisi) return next;
    if (!telephoneParId(players, clientId)) return next;
    next.votes[String(clientId)] = choisi;
    return next;
  }

  function totaux(etat) {
    var next = lireEtat(etat);
    var counts = {};
    var i;
    var key;
    var any = false;
    for (i = 0; i < next.candidats.length; i++) counts[next.candidats[i]] = 0;
    for (key in next.votes) {
      if (!Object.prototype.hasOwnProperty.call(next.votes, key)) continue;
      var choisi = nomParmi(next.votes[key], next.candidats);
      if (choisi) {
        counts[choisi] += 1;
        any = true;
      }
    }
    if (!any && next.totaux && typeof next.totaux === "object") {
      for (i = 0; i < next.candidats.length; i++) {
        var nom = next.candidats[i];
        var n = next.totaux[nom];
        counts[nom] = typeof n === "number" && n > 0 ? Math.floor(n) : 0;
      }
    }
    return counts;
  }

  function majorite(etat) {
    var next = lireEtat(etat);
    var counts = totaux(next);
    var best = 0;
    var gagnants = [];
    var i;
    for (i = 0; i < next.candidats.length; i++) {
      var nom = next.candidats[i];
      var n = counts[nom] || 0;
      if (n > best) {
        best = n;
        gagnants = [nom];
      } else if (n === best && n > 0) {
        gagnants.push(nom);
      }
    }
    if (!best) return { gagnant: "", egalite: false, votes: 0 };
    if (gagnants.length > 1) return { gagnant: "", egalite: true, votes: best };
    return { gagnant: gagnants[0], egalite: false, votes: best };
  }

  function recus(etat, players) {
    var next = lireEtat(etat);
    var phones = telephonesConnectes(players);
    var n = 0;
    var i;
    if (!phones.length) {
      for (var key in next.votes) {
        if (Object.prototype.hasOwnProperty.call(next.votes, key)) n += 1;
      }
      return n;
    }
    for (i = 0; i < phones.length; i++) {
      if (next.votes[phones[i].clientId]) n += 1;
    }
    if (!n && typeof next.recus === "number") return next.recus;
    return n;
  }

  function attendusAffiches(etat, players) {
    var n = attendus(players);
    if (n) return n;
    var next = lireEtat(etat);
    return typeof next.attendus === "number" ? next.attendus : 0;
  }

  function attendus(players) {
    return telephonesConnectes(players).length;
  }

  function tousOntVote(etat, players) {
    var need = attendus(players);
    if (!need) return true;
    return recus(etat, players) >= need;
  }

  function clore(etat) {
    var next = lireEtat(etat);
    var result = majorite(next);
    next.ouvert = false;
    next.gagnant = result.gagnant;
    next.egalite = result.egalite;
    return next;
  }

  function bulletin(etat, players) {
    var next = lireEtat(etat);
    return {
      ouvert: next.ouvert,
      candidats: next.candidats.slice(),
      totaux: totaux(next),
      recus: recus(next, players),
      attendus: attendusAffiches(next, players),
      gagnant: next.gagnant,
      egalite: next.egalite
    };
  }

  function messageVote(from, nom, code) {
    return {
      type: "vote",
      from: String(from || ""),
      nom: propreNom(nom),
      code: String(code || "")
    };
  }

  function accepterMessage(game, message, etat) {
    if (!game || !message || message.type !== "vote") return false;
    if (!game.finished || game.started) return false;
    var next = lireEtat(etat);
    if (!next.ouvert) return false;
    if (!telephoneParId(game.players, message.from)) return false;
    return !!nomParmi(message.nom, next.candidats);
  }

  function texteCompte(recusN, attendusN, lang) {
    var a = typeof recusN === "number" ? recusN : 0;
    var b = typeof attendusN === "number" ? attendusN : 0;
    if (lang === "en") return "Votes received: " + a + " / " + b;
    return "Votes reçus : " + a + " / " + b;
  }

  function texteResultat(etat, lang) {
    var next = lireEtat(etat);
    if (next.ouvert) return "";
    if (next.egalite) return lang === "en" ? "It's a tie." : "Égalité.";
    if (next.gagnant) {
      return lang === "en" ? "Best name: " + next.gagnant : "Meilleur nom : " + next.gagnant;
    }
    return lang === "en" ? "No votes." : "Aucun vote.";
  }

  return {
    CLE: CLE,
    MAX_CANDIDATS: MAX_CANDIDATS,
    souvenir: souvenir,
    memoriser: memoriser,
    telephonesConnectes: telephonesConnectes,
    candidats: candidats,
    etatVide: etatVide,
    lireEtat: lireEtat,
    doitOuvrir: doitOuvrir,
    ouvrir: ouvrir,
    enregistrer: enregistrer,
    totaux: totaux,
    majorite: majorite,
    recus: recus,
    attendus: attendus,
    attendusAffiches: attendusAffiches,
    tousOntVote: tousOntVote,
    clore: clore,
    bulletin: bulletin,
    messageVote: messageVote,
    accepterMessage: accepterMessage,
    texteCompte: texteCompte,
    texteResultat: texteResultat
  };
});

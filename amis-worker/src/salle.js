/* Salle de partie entre amis. Un Durable Object SQLite par salle.
   WebSocket Hibernation (acceptWebSocket). Aucune voix, aucune position :
   seulement le texte des noms proposés, les scores et l'état de la partie. */

import { ORIGINES } from "./constantes.js";

export var MAX_JOUEURS = 8;
export var MODES_SALLE = ["chaine", "contre", "categorie", "coop", "equipes", "elimination"];
export var PRESENCE_EXPIRE_MS = 120000;
export var BATTEMENT_MS = 45000;

export function modeSalleOk(mode) {
  return MODES_SALLE.indexOf(String(mode || "")) !== -1;
}

export function salleIdValide(id) {
  var text = String(id || "");
  return /^[A-Za-z0-9_-]{8,80}$/.test(text);
}

function maintenant(horloge) {
  return typeof horloge === "function" ? horloge() : Date.now();
}

function jsonSql(sql, texte, fallback) {
  if (!texte) return fallback;
  try { return JSON.parse(texte); } catch (error) { return fallback; }
}

function lignes(cursor) {
  if (!cursor) return [];
  if (typeof cursor.toArray === "function") return cursor.toArray();
  if (Array.isArray(cursor)) return cursor;
  return [];
}

function une(cursor) {
  var rows = lignes(cursor);
  return rows.length ? rows[0] : null;
}

export function initSchemaSalle(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS meta (
    cle TEXT PRIMARY KEY,
    valeur TEXT NOT NULL
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS joueurs (
    profil_id TEXT PRIMARY KEY,
    surnom TEXT NOT NULL,
    role TEXT NOT NULL,
    connecte INTEGER NOT NULL,
    vu_ms INTEGER NOT NULL,
    ordre INTEGER NOT NULL
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS evenements (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    payload TEXT NOT NULL,
    cree_ms INTEGER NOT NULL
  )`);
}

function lireMeta(sql, cle) {
  var row = une(sql.exec("SELECT valeur FROM meta WHERE cle = ?", cle));
  return row ? row.valeur : "";
}

function ecrireMeta(sql, cle, valeur) {
  sql.exec("INSERT INTO meta (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur", cle, String(valeur));
}

function lireJoueurs(sql) {
  return lignes(sql.exec("SELECT profil_id, surnom, role, connecte, vu_ms, ordre FROM joueurs ORDER BY ordre ASC"));
}

function joueurDe(sql, profilId) {
  return une(sql.exec("SELECT profil_id, surnom, role, connecte, vu_ms, ordre FROM joueurs WHERE profil_id = ?", profilId));
}

function prochainOrdre(sql) {
  var row = une(sql.exec("SELECT MAX(ordre) AS n FROM joueurs"));
  var n = row && typeof row.n === "number" ? row.n : -1;
  return n + 1;
}

function joueursPublics(sql) {
  return lireJoueurs(sql).map(function (j) {
    return {
      id: j.profil_id,
      surnom: j.surnom,
      role: j.role,
      connecte: j.connecte === 1,
      ordre: j.ordre
    };
  });
}

function trouverJoueurEtat(players, profilId) {
  var i, p;
  for (i = 0; i < players.length; i++) {
    p = players[i];
    if (p && (p.profilId === profilId || p.clientId === profilId)) return i;
  }
  return -1;
}

function prochainIdEtat(players) {
  var i, n = 0;
  for (i = 0; i < players.length; i++) {
    if (players[i] && typeof players[i].id === "number" && players[i].id > n) n = players[i].id;
  }
  return n + 1;
}

/* L'hôte publie etat.players depuis son écran local. Un nouvel arrivant
   est déjà dans joueurs, mais pas encore dans cet etat tant que l'hôte
   n'a pas republié. On aligne l'etat sur joueurs pour que le snapshot
   envoyé à B le contienne tout de suite. */
function synchroniserEtatJoueurs(sql) {
  var etat = jsonSql(null, lireMeta(sql, "etat"), null);
  var joueurs, players, scores, i, j, idx, p, maxId;
  if (!etat || typeof etat !== "object") return etat;
  joueurs = lireJoueurs(sql);
  players = Array.isArray(etat.players) ? etat.players.slice() : [];
  scores = etat.scores && typeof etat.scores === "object" ? etat.scores : {};
  for (i = 0; i < joueurs.length; i++) {
    idx = trouverJoueurEtat(players, joueurs[i].profil_id);
    if (idx < 0 && joueurs[i].role === "hote") {
      for (j = 0; j < players.length; j++) {
        p = players[j];
        if (p && p.seat !== "ami" && !p.profilId && !p.clientId) {
          idx = j;
          break;
        }
      }
    }
    if (idx >= 0) {
      players[idx].profilId = joueurs[i].profil_id;
      players[idx].name = joueurs[i].surnom || players[idx].name;
      players[idx].connected = joueurs[i].connecte === 1;
      if (joueurs[i].role !== "hote") {
        players[idx].seat = players[idx].seat || "ami";
        players[idx].clientId = players[idx].clientId || joueurs[i].profil_id;
      }
      continue;
    }
    if (joueurs[i].role === "hote" && players.length) continue;
    maxId = prochainIdEtat(players);
    players.push({
      id: maxId,
      name: joueurs[i].surnom || (joueurs[i].role === "hote" ? "Hôte" : "Ami"),
      seat: joueurs[i].role === "hote" ? "car" : "ami",
      clientId: joueurs[i].role === "hote" ? "" : joueurs[i].profil_id,
      profilId: joueurs[i].profil_id,
      connected: joueurs[i].connecte === 1,
      score: 0
    });
    if (scores[maxId] == null) scores[maxId] = 0;
  }
  etat.players = players;
  etat.scores = scores;
  ecrireMeta(sql, "etat", JSON.stringify(etat));
  return etat;
}

function identiteServeur(headers) {
  return {
    id: (headers && headers.get("X-Profil-Id")) || "",
    surnom: (headers && headers.get("X-Profil-Surnom")) || ""
  };
}

function actionSansIdentiteClient(action) {
  var out = {};
  var cle;
  action = action && typeof action === "object" ? action : {};
  for (cle in action) {
    if (!Object.prototype.hasOwnProperty.call(action, cle)) continue;
    if (cle === "profil" || cle === "profilId" || cle === "profil_id" || cle === "hote" || cle === "moi") continue;
    out[cle] = action[cle];
  }
  return out;
}

function snapshotPublic(sql) {
  var joueurs = joueursPublics(sql);
  var etat = jsonSql(null, lireMeta(sql, "etat"), null);
  var seqRow = une(sql.exec("SELECT MAX(seq) AS n FROM evenements"));
  return {
    salle: lireMeta(sql, "salle"),
    hote: lireMeta(sql, "hote"),
    mode: lireMeta(sql, "mode"),
    ouverte: lireMeta(sql, "ouverte") === "1",
    fermee: lireMeta(sql, "fermee") === "1",
    joueurs: joueurs,
    etat: etat,
    seq: seqRow && typeof seqRow.n === "number" ? seqRow.n : 0,
    proposition: jsonSql(null, lireMeta(sql, "proposition"), null)
  };
}

function ajouterEvenement(sql, type, payload, horloge) {
  sql.exec(
    "INSERT INTO evenements (type, payload, cree_ms) VALUES (?, ?, ?)",
    type,
    JSON.stringify(payload || {}),
    maintenant(horloge)
  );
}

function marquerPresenceJoueur(sql, profilId, connecte, horloge) {
  sql.exec(
    "UPDATE joueurs SET connecte = ?, vu_ms = ? WHERE profil_id = ?",
    connecte ? 1 : 0,
    maintenant(horloge),
    profilId
  );
}

function passerTourSiDeconnecte(sql, horloge) {
  var etat = jsonSql(null, lireMeta(sql, "etat"), null);
  var joueurs, i, courant, tour, n;
  if (!etat || !etat.started || etat.finished) return etat;
  joueurs = Array.isArray(etat.players) ? etat.players : [];
  if (!joueurs.length) return etat;
  tour = typeof etat.turn === "number" ? etat.turn : 0;
  n = joueurs.length;
  for (i = 0; i < n; i++) {
    courant = joueurs[(tour + i) % n];
    if (!courant) continue;
    if (courant.seat === "ami" && courant.connected === false) continue;
    if (i === 0) return etat;
    etat.turn = (tour + i) % n;
    etat.passeDeconnexion = courant.name || "";
    ecrireMeta(sql, "etat", JSON.stringify(etat));
    ajouterEvenement(sql, "passe", { tour: etat.turn, raison: "deconnexion" }, horloge);
    return etat;
  }
  return etat;
}

export function traiterActionSalle(sql, action, ctx) {
  var type = String((action && action.type) || "");
  var moi = ctx && ctx.profil ? ctx.profil : null;
  var horloge = ctx && ctx.horloge;
  var hoteId = lireMeta(sql, "hote");
  var joueur, n, nom, etat, cible, snap;

  if (!lireMeta(sql, "salle") && type !== "creer") {
    return { status: 404, corps: { erreur: "salle inconnue" } };
  }
  if (lireMeta(sql, "fermee") === "1" && type !== "lire") {
    return { status: 410, corps: { erreur: "salle fermee" } };
  }

  if (type === "creer") {
    if (!moi || !moi.id) return { status: 401, corps: { erreur: "auth" } };
    if (lireMeta(sql, "salle")) return { status: 409, corps: { erreur: "salle existe" } };
    if (!modeSalleOk(action.mode)) return { status: 400, corps: { erreur: "mode incompatible" } };
    ecrireMeta(sql, "salle", String(action.salle || ""));
    ecrireMeta(sql, "hote", moi.id);
    ecrireMeta(sql, "mode", String(action.mode));
    ecrireMeta(sql, "ouverte", action.ouverte === false ? "0" : "1");
    ecrireMeta(sql, "fermee", "0");
    sql.exec(
      "INSERT INTO joueurs (profil_id, surnom, role, connecte, vu_ms, ordre) VALUES (?, ?, ?, 1, ?, 0)",
      moi.id,
      String(moi.surnom || "Hôte").slice(0, 20),
      "hote",
      maintenant(horloge)
    );
    ajouterEvenement(sql, "creer", { hote: moi.id, mode: action.mode }, horloge);
    return { status: 201, corps: snapshotPublic(sql) };
  }

  if (type === "lire") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    joueur = joueurDe(sql, moi.id);
    if (!joueur && moi.id !== hoteId && !ctx.amiHote) {
      return { status: 403, corps: { erreur: "pas ami" } };
    }
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "ouvrir") {
    if (!moi || moi.id !== hoteId) return { status: 403, corps: { erreur: "hote seulement" } };
    ecrireMeta(sql, "ouverte", action.ouverte === false ? "0" : "1");
    ajouterEvenement(sql, "ouvrir", { ouverte: action.ouverte !== false }, horloge);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "rejoindre") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    if (moi.id === hoteId) {
      marquerPresenceJoueur(sql, moi.id, true, horloge);
      synchroniserEtatJoueurs(sql);
      return { status: 200, corps: snapshotPublic(sql) };
    }
    if (!ctx.amiHote) return { status: 403, corps: { erreur: "pas ami" } };
    if (lireMeta(sql, "ouverte") !== "1") return { status: 403, corps: { erreur: "partie fermee" } };
    joueur = joueurDe(sql, moi.id);
    if (joueur) {
      marquerPresenceJoueur(sql, moi.id, true, horloge);
      ajouterEvenement(sql, "retour", { id: moi.id }, horloge);
      synchroniserEtatJoueurs(sql);
      return { status: 200, corps: snapshotPublic(sql) };
    }
    n = lireJoueurs(sql).length;
    if (n >= MAX_JOUEURS) return { status: 409, corps: { erreur: "salle pleine" } };
    sql.exec(
      "INSERT INTO joueurs (profil_id, surnom, role, connecte, vu_ms, ordre) VALUES (?, ?, ?, 1, ?, ?)",
      moi.id,
      String(moi.surnom || "Ami").slice(0, 20),
      "invite",
      maintenant(horloge),
      prochainOrdre(sql)
    );
    ajouterEvenement(sql, "rejoindre", { id: moi.id, surnom: moi.surnom }, horloge);
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "connecter") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    joueur = joueurDe(sql, moi.id);
    if (!joueur) return { status: 403, corps: { erreur: "pas dans la salle" } };
    marquerPresenceJoueur(sql, moi.id, true, horloge);
    ajouterEvenement(sql, "connecter", { id: moi.id }, horloge);
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "deconnecter") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    joueur = joueurDe(sql, moi.id);
    if (!joueur) return { status: 200, corps: snapshotPublic(sql) };
    marquerPresenceJoueur(sql, moi.id, false, horloge);
    ajouterEvenement(sql, "deconnecter", { id: moi.id }, horloge);
    etat = jsonSql(null, lireMeta(sql, "etat"), null);
    if (etat && Array.isArray(etat.players)) {
      etat.players = etat.players.map(function (p) {
        if (p && (p.profilId === moi.id || p.clientId === moi.id)) {
          p.connected = false;
        }
        return p;
      });
      ecrireMeta(sql, "etat", JSON.stringify(etat));
      passerTourSiDeconnecte(sql, horloge);
    }
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "etat") {
    if (!moi || moi.id !== hoteId) return { status: 403, corps: { erreur: "hote seulement" } };
    if (!action.etat || typeof action.etat !== "object") return { status: 400, corps: { erreur: "etat invalide" } };
    ecrireMeta(sql, "etat", JSON.stringify(action.etat));
    if (action.etat.proposition == null) ecrireMeta(sql, "proposition", "");
    ajouterEvenement(sql, "etat", { tour: action.etat.turn, started: !!action.etat.started }, horloge);
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "nom") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    joueur = joueurDe(sql, moi.id);
    if (!joueur) return { status: 403, corps: { erreur: "pas dans la salle" } };
    if (joueur.connecte !== 1) return { status: 409, corps: { erreur: "deconnecte" } };
    nom = String(action.nom || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!nom) return { status: 400, corps: { erreur: "nom vide" } };
    ecrireMeta(sql, "proposition", JSON.stringify({
      id: moi.id,
      surnom: joueur.surnom,
      nom: nom,
      points: typeof action.points === "number" ? action.points : 0,
      accepteLocal: action.accepteLocal !== false
    }));
    ajouterEvenement(sql, "nom", { id: moi.id, nom: nom }, horloge);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "arbitrage") {
    if (!moi || moi.id !== hoteId) return { status: 403, corps: { erreur: "hote seulement" } };
    ecrireMeta(sql, "proposition", "");
    ajouterEvenement(sql, "arbitrage", { accepte: action.accepte === true, nom: action.nom || "" }, horloge);
    if (action.etat && typeof action.etat === "object") {
      ecrireMeta(sql, "etat", JSON.stringify(action.etat));
    }
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "retirer") {
    if (!moi || moi.id !== hoteId) return { status: 403, corps: { erreur: "hote seulement" } };
    cible = String(action.id || "");
    if (!cible || cible === hoteId) return { status: 400, corps: { erreur: "joueur invalide" } };
    joueur = joueurDe(sql, cible);
    if (!joueur) return { status: 404, corps: { erreur: "joueur inconnu" } };
    sql.exec("DELETE FROM joueurs WHERE profil_id = ?", cible);
    ajouterEvenement(sql, "retirer", { id: cible }, horloge);
    etat = jsonSql(null, lireMeta(sql, "etat"), null);
    if (etat && Array.isArray(etat.players)) {
      etat.players = etat.players.filter(function (p) {
        return !(p && (p.profilId === cible || p.clientId === cible));
      });
      if (etat.turn >= etat.players.length) etat.turn = 0;
      ecrireMeta(sql, "etat", JSON.stringify(etat));
    }
    synchroniserEtatJoueurs(sql);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "fermer") {
    if (!moi || moi.id !== hoteId) return { status: 403, corps: { erreur: "hote seulement" } };
    ecrireMeta(sql, "fermee", "1");
    ecrireMeta(sql, "ouverte", "0");
    ajouterEvenement(sql, "fermer", {}, horloge);
    return { status: 200, corps: snapshotPublic(sql) };
  }

  if (type === "depuis") {
    if (!moi) return { status: 401, corps: { erreur: "auth" } };
    joueur = joueurDe(sql, moi.id);
    if (!joueur && moi.id !== hoteId) return { status: 403, corps: { erreur: "pas dans la salle" } };
    n = typeof action.seq === "number" ? action.seq : 0;
    snap = snapshotPublic(sql);
    snap.evenements = lignes(sql.exec(
      "SELECT seq, type, payload, cree_ms FROM evenements WHERE seq > ? ORDER BY seq ASC LIMIT 40",
      n
    )).map(function (row) {
      return { seq: row.seq, type: row.type, payload: jsonSql(null, row.payload, {}), cree_ms: row.cree_ms };
    });
    return { status: 200, corps: snap };
  }

  return { status: 400, corps: { erreur: "action inconnue" } };
}

function entetesCorsSalle(origin, origineOk) {
  var entetes = {
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store"
  };
  if (origineOk) entetes["Access-Control-Allow-Origin"] = origin;
  return entetes;
}

function reponseJson(corps, status, origin, origineOk) {
  var entetes = entetesCorsSalle(origin, origineOk);
  entetes["Content-Type"] = "application/json; charset=utf-8";
  return new Response(JSON.stringify(corps), { status: status || 200, headers: entetes });
}

export class SallePartie {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    var self = this;
    if (ctx && typeof ctx.blockConcurrencyWhile === "function") {
      ctx.blockConcurrencyWhile(async function () {
        initSchemaSalle(self.sql);
      });
    } else {
      initSchemaSalle(this.sql);
    }
  }

  diffuser(texte) {
    var sockets = [];
    var i;
    try {
      sockets = this.ctx.getWebSockets ? this.ctx.getWebSockets() : [];
    } catch (error) {
      sockets = [];
    }
    for (i = 0; i < sockets.length; i++) {
      try { sockets[i].send(texte); } catch (error) { /* parti */ }
    }
  }

  async fetch(request) {
    var url = new URL(request.url);
    var origin = request.headers.get("Origin") || "";
    var origineOk = ORIGINES.indexOf(origin) !== -1 || !origin;
    var action, corps, resultat, pair, client, serveur, profil;

    initSchemaSalle(this.sql);

    if (request.headers.get("Upgrade") === "websocket") {
      if (typeof WebSocketPair === "undefined") {
        return reponseJson({ erreur: "websocket indisponible" }, 501, origin, origineOk);
      }
      pair = new WebSocketPair();
      client = pair[0];
      serveur = pair[1];
      this.ctx.acceptWebSocket(serveur);
      try {
        serveur.serializeAttachment({
          profilId: identiteServeur(request.headers).id,
          surnom: identiteServeur(request.headers).surnom,
          amiHote: request.headers.get("X-Ami-Hote") === "1",
          auth: false
        });
      } catch (error) { /* attache optionnelle */ }
      try {
        serveur.send(JSON.stringify({ type: "salle", salle: snapshotPublic(this.sql) }));
      } catch (error) { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === "GET") {
      profil = identiteServeur(request.headers);
      resultat = traiterActionSalle(this.sql, { type: url.searchParams.get("depuis") != null ? "depuis" : "lire", seq: Number(url.searchParams.get("depuis") || "0") }, {
        profil: profil,
        amiHote: request.headers.get("X-Ami-Hote") === "1"
      });
      return reponseJson(resultat.corps, resultat.status, origin, origineOk);
    }

    try {
      corps = await request.json();
    } catch (error) {
      return reponseJson({ erreur: "json invalide" }, 400, origin, origineOk);
    }
    action = corps && typeof corps === "object" ? corps : {};
    profil = identiteServeur(request.headers);
    resultat = traiterActionSalle(this.sql, actionSansIdentiteClient(action), {
      profil: profil,
      amiHote: request.headers.get("X-Ami-Hote") === "1"
    });
    if (resultat.status < 300) this.diffuser(JSON.stringify({ type: "salle", salle: resultat.corps }));
    return reponseJson(resultat.corps, resultat.status, origin, origineOk);
  }

  async webSocketMessage(ws, message) {
    var data, att, profil, resultat;
    try {
      data = typeof message === "string" ? JSON.parse(message) : JSON.parse(String(message || ""));
    } catch (error) {
      try { ws.send(JSON.stringify({ erreur: "json invalide" })); } catch (e) { /* ignore */ }
      return;
    }
    try {
      att = ws.deserializeAttachment ? ws.deserializeAttachment() : null;
    } catch (error) {
      att = null;
    }
    att = att || {};
    if (data && data.type === "auth") {
      if (!att.profilId) {
        try { ws.send(JSON.stringify({ erreur: "auth" })); } catch (error) { /* ignore */ }
        return;
      }
      att.auth = true;
      try { ws.serializeAttachment(att); } catch (error) { /* ignore */ }
      profil = { id: att.profilId, surnom: att.surnom };
      resultat = traiterActionSalle(this.sql, { type: "connecter" }, { profil: profil, amiHote: !!att.amiHote });
      if (resultat.status === 403 && att.amiHote) {
        resultat = traiterActionSalle(this.sql, { type: "rejoindre" }, { profil: profil, amiHote: true });
      }
      try { ws.send(JSON.stringify({ type: "salle", salle: resultat.status < 300 ? snapshotPublic(this.sql) : resultat.corps, status: resultat.status })); } catch (error) { /* ignore */ }
      if (resultat.status < 300) this.diffuser(JSON.stringify({ type: "salle", salle: snapshotPublic(this.sql) }));
      return;
    }
    if (!att.profilId) {
      try { ws.send(JSON.stringify({ erreur: "auth" })); } catch (error) { /* ignore */ }
      return;
    }
    profil = { id: att.profilId, surnom: att.surnom };
    resultat = traiterActionSalle(this.sql, actionSansIdentiteClient(data), { profil: profil, amiHote: !!att.amiHote });
    try { ws.send(JSON.stringify({ type: "salle", salle: resultat.corps, status: resultat.status })); } catch (error) { /* ignore */ }
    if (resultat.status < 300) this.diffuser(JSON.stringify({ type: "salle", salle: snapshotPublic(this.sql) }));
  }

  async webSocketClose(ws, code, reason, wasClean) {
    var att = null;
    try { att = ws.deserializeAttachment ? ws.deserializeAttachment() : null; } catch (error) { att = null; }
    if (att && att.profilId) {
      traiterActionSalle(this.sql, { type: "deconnecter" }, {
        profil: { id: att.profilId, surnom: att.surnom },
        amiHote: !!att.amiHote
      });
      this.diffuser(JSON.stringify({ type: "salle", salle: snapshotPublic(this.sql) }));
    }
    if (code >= 1000 && code < 5000 && [1004, 1005, 1006, 1015].indexOf(code) === -1) {
      try { ws.close(code, reason); } catch (error) { /* déjà fermé */ }
    } else {
      try { ws.close(); } catch (error) { /* déjà fermé */ }
    }
  }

  async webSocketError(ws) {
    try { ws.close(); } catch (error) { /* ignore */ }
  }
}

/* Simulation Node : même contrat que le stub Durable Object. */
export function creerSalleMemoire(sql, horloge) {
  initSchemaSalle(sql);
  return {
    fetchAction: function (action, ctx) {
      ctx = ctx || {};
      if (horloge) ctx.horloge = horloge;
      return traiterActionSalle(sql, action, ctx);
    },
    snapshot: function () { return snapshotPublic(sql); }
  };
}

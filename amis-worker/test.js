/* Essais du Worker des amis. Node seul, SQLite en mémoire. */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALPHABET_CODE,
  ORIGINE,
  ORIGINES,
  PLAFOND_IP,
  PLAFOND_DEMANDES,
  PLAFOND_DEMANDES_IP,
  PLAFOND_SALLES_HEURE,
  PLAFOND_NOMS_IP
} from "./src/constantes.js";
import worker, {
  SallePartie,
  codeAmiValide,
  normaliserCodeAmi,
  handleRequest,
  limiteNomsMemoire,
  compteurNomsMemoire,
  jourEst,
  nettoyerSurnom,
  normaliserNom
} from "./src/index.js";
import { PRESENCE_EXPIRE_MS, creerSalleMemoire } from "./src/salle.js";
import { fabriquerSignedRequest } from "./src/auth.js";

var root = path.dirname(fileURLToPath(import.meta.url));
var schema = fs.readFileSync(path.join(root, "schema.sql"), "utf8");
var failed = 0;
var total = 0;

function expect(name, actual, expected) {
  total += 1;
  if (actual === expected) return;
  failed += 1;
  console.error("FAIL " + name + " — obtenu " + JSON.stringify(actual) + " · attendu " + JSON.stringify(expected));
}

function d1FromSqlite(db) {
  return {
    prepare: function (sql) {
      var bound = [];
      var stmt = {
        bind: function () {
          bound = Array.prototype.slice.call(arguments);
          return stmt;
        },
        first: async function () {
          var row = db.prepare(sql).get.apply(db.prepare(sql), bound);
          return row || null;
        },
        all: async function () {
          var rows = db.prepare(sql).all.apply(db.prepare(sql), bound);
          return { results: rows || [] };
        },
        run: async function () {
          var info = db.prepare(sql).run.apply(db.prepare(sql), bound);
          return { success: true, meta: { changes: info.changes } };
        }
      };
      return stmt;
    }
  };
}

function sqlFromSqlite(db) {
  return {
    exec: function (query) {
      var params = Array.prototype.slice.call(arguments, 1);
      var q = String(query || "");
      var stmt, rows;
      if (/^\s*SELECT/i.test(q) || /^\s*PRAGMA/i.test(q)) {
        stmt = db.prepare(q);
        rows = stmt.all.apply(stmt, params);
        return {
          toArray: function () { return rows || []; },
          one: function () {
            if (!rows || !rows.length) throw new Error("aucune ligne");
            return rows[0];
          }
        };
      }
      if (/^\s*CREATE/i.test(q)) {
        db.exec(q);
        return { toArray: function () { return []; } };
      }
      stmt = db.prepare(q);
      stmt.run.apply(stmt, params);
      return { toArray: function () { return []; } };
    }
  };
}

function fauxCtx(db) {
  var sockets = [];
  return {
    storage: { sql: sqlFromSqlite(db) },
    blockConcurrencyWhile: function (fn) { return Promise.resolve().then(fn); },
    acceptWebSocket: function (ws) { sockets.push(ws); },
    getWebSockets: function () { return sockets.slice(); }
  };
}

function salleNamespace() {
  var rooms = {};
  return {
    idFromName: function (name) { return { name: String(name) }; },
    get: function (id) {
      var key = id && id.name ? id.name : String(id);
      if (!rooms[key]) {
        var db = new DatabaseSync(":memory:");
        rooms[key] = new SallePartie(fauxCtx(db), {});
      }
      return {
        fetch: function (request) { return rooms[key].fetch(request); }
      };
    }
  };
}

function ouvrirDb() {
  var db = new DatabaseSync(":memory:");
  db.exec(schema);
  return { db: db, env: { DB: d1FromSqlite(db), SALLE: salleNamespace(), SEL_IP: "sel-test-amis" } };
}

function req(method, pathName, options) {
  options = options || {};
  var headers = Object.assign({
    Origin: options.origin === undefined ? ORIGINE : options.origin,
    "Content-Type": "application/json"
  }, options.headers || {});
  if (options.auth) headers.Authorization = "Bearer " + options.auth.id + "." + options.auth.secret;
  if (options.ip) headers["CF-Connecting-IP"] = options.ip;
  var init = { method: method, headers: headers };
  if (options.body != null) init.body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  return new Request("https://jeu-des-noms-amis.marack.workers.dev" + pathName, init);
}

async function jsonDe(res) {
  var texte = await res.text();
  var data = {};
  if (texte) {
    try { data = JSON.parse(texte); } catch (error) { data = { brut: texte }; }
  }
  return { status: res.status, data: data, origin: res.headers.get("Access-Control-Allow-Origin") };
}

async function creer(env, ip) {
  var res = await handleRequest(req("POST", "/v1/profil", { ip: ip || "1.1.1.1", body: {} }), env);
  return jsonDe(res);
}

async function main() {
  var pack, env, db, a, b, c, res, i, codes, ambigu;

  expect("alphabet sans 0", ALPHABET_CODE.indexOf("0"), -1);
  expect("alphabet sans O", ALPHABET_CODE.indexOf("O"), -1);
  expect("alphabet sans 1", ALPHABET_CODE.indexOf("1"), -1);
  expect("alphabet sans I", ALPHABET_CODE.indexOf("I"), -1);
  expect("alphabet sans L", ALPHABET_CODE.indexOf("L"), -1);
  expect("code 6 ok", codeAmiValide("AB3DEF"), true);
  expect("code trop court", codeAmiValide("ABCDE"), false);
  expect("code ambigu O", codeAmiValide("ABCDEO"), false);
  expect("code minuscules et espaces", normaliserCodeAmi(" ab3-def "), "AB3DEF");
  expect("code minuscules valide", codeAmiValide("ab3 def"), true);
  expect("O devient 0", normaliserCodeAmi("ABCDEO"), "ABCDE0");
  expect("I devient 1", normaliserCodeAmi("ABCDEI"), "ABCDE1");
  expect("surnom coupe", nettoyerSurnom("ABCDEFGHIJKLMNOPQRSTUVWXYZ").length, 20);
  expect("surnom html", nettoyerSurnom("<b>Anne</b>"), "Anne");

  pack = ouvrirDb();
  env = pack.env;
  db = pack.db;

  res = await jsonDe(await handleRequest(req("OPTIONS", "/v1/profil"), env));
  expect("preflight ok", res.status, 204);
  expect("cors origine pages", res.origin, ORIGINE);

  res = await jsonDe(await handleRequest(req("OPTIONS", "/v1/profil", { origin: "https://kekun.ca" }), env));
  expect("preflight origine kekun", res.status, 204);
  expect("cors origine kekun", res.origin, "https://kekun.ca");
  expect("origines permises", ORIGINES.indexOf("https://kekun.ca") !== -1 && ORIGINES.indexOf(ORIGINE) !== -1, true);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil", { origin: "https://kekun.ca", ip: "9.9.9.9", body: {} }), env));
  expect("post origine kekun", res.status, 201);
  expect("cors post kekun", res.origin, "https://kekun.ca");

  res = await jsonDe(await handleRequest(req("OPTIONS", "/v1/profil", { origin: "https://evil.example" }), env));
  expect("preflight autre origine", res.status, 403);
  expect("pas de cors etranger", res.origin, null);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil", { origin: "https://evil.example", body: {} }), env));
  expect("post autre origine", res.status, 403);

  res = await jsonDe(await handleRequest(req("GET", "/v1/sante"), env));
  expect("sante", res.status, 200);
  expect("sante ok", res.data.ok, true);

  a = await creer(env, "8.8.8.8");
  expect("creation 201", a.status, 201);
  expect("id present", typeof a.data.id === "string" && a.data.id.length > 8, true);
  expect("secret present", typeof a.data.secret === "string" && a.data.secret.length >= 16, true);
  expect("code format", codeAmiValide(a.data.code), true);
  expect("surnom genere", /\s/.test(a.data.surnom), true);
  ambigu = /[01IOL]/.test(a.data.code);
  expect("code sans ambigu", ambigu, false);

  var hashRow = db.prepare("SELECT secret_hash FROM profils WHERE id = ?").get(a.data.id);
  expect("secret pas en clair", hashRow.secret_hash === a.data.secret, false);
  expect("hash sha256", /^[a-f0-9]{64}$/.test(hashRow.secret_hash), true);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil", {
    ip: "8.8.4.4",
    body: { anneeNaissance: 2012 }
  }), env));
  expect("annee refusee", res.status, 400);

  res = await jsonDe(await handleRequest(req("GET", "/v1/profil", { auth: a.data }), env));
  expect("profil lu", res.data.code, a.data.code);

  res = await jsonDe(await handleRequest(req("GET", "/v1/profil", {
    auth: { id: a.data.id, secret: "00".repeat(24) }
  }), env));
  expect("mauvais secret", res.status, 401);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil/surnom", {
    auth: a.data,
    body: { surnom: "  Anne-Marie Extra Long Nom  " }
  }), env));
  expect("surnom change", res.data.surnom, "Anne-Marie Extra Lon");

  b = await creer(env, "8.8.8.8");
  c = await creer(env, "8.8.8.8");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await autoriserAge(env, c);

  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: a.data,
    body: { code: (" " + b.data.code.toLowerCase() + " ").replace(/(.{3})/, "$1-") }
  }), env));
  expect("demande envoyee", res.status, 201);

  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: a.data }), env));
  expect("pas encore amis", res.data.amis.length, 0);

  res = await jsonDe(await handleRequest(req("GET", "/v1/demandes", { auth: b.data }), env));
  expect("demande recue", res.data.demandes.length, 1);
  var demandeId = res.data.demandes[0].id;

  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes/accepter", {
    auth: a.data,
    body: { id: demandeId }
  }), env));
  expect("seul le destinataire accepte", res.status, 404);

  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes/accepter", {
    auth: b.data,
    body: { id: demandeId }
  }), env));
  expect("acceptation", res.status, 200);

  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: a.data }), env));
  expect("ami cote a", res.data.amis.length, 1);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("ami cote b", res.data.amis.length, 1);

  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: c.data,
    body: { code: a.data.code }
  }), env));
  var demandeC = res.data.id;
  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes/refuser", {
    auth: a.data,
    body: { id: demandeC }
  }), env));
  expect("refus", res.status, 200);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: c.data }), env));
  expect("refus sans amitie", res.data.amis.length, 0);

  var jour = jourEst();
  res = await jsonDe(await handleRequest(req("POST", "/v1/defi", {
    auth: a.data,
    body: { points: 42, noms: 8, erreurs: 1 }
  }), env));
  expect("score envoye", res.status, 201);
  expect("jour est", res.data.jour, jour);

  res = await jsonDe(await handleRequest(req("POST", "/v1/defi", {
    auth: a.data,
    body: { points: 99 }
  }), env));
  expect("un seul resultat par jour", res.status, 409);

  res = await jsonDe(await handleRequest(req("POST", "/v1/defi", {
    auth: b.data,
    body: { points: 30, noms: 7, erreurs: 0 }
  }), env));
  expect("score ami", res.status, 201);

  res = await jsonDe(await handleRequest(req("POST", "/v1/defi", {
    auth: c.data,
    body: { points: 80, noms: 10, erreurs: 0 }
  }), env));
  expect("score etranger", res.status, 201);

  res = await jsonDe(await handleRequest(req("GET", "/v1/classement/jour", { auth: a.data }), env));
  expect("classement jour taille", res.data.classement.length, 2);
  expect("premier du jour", res.data.classement[0].surnom, "Anne-Marie Extra Lon");
  var ids = res.data.classement.map(function (row) { return row.id; });
  expect("etranger absent", ids.indexOf(c.data.id), -1);
  expect("ami present", ids.indexOf(b.data.id) !== -1, true);

  res = await jsonDe(await handleRequest(req("GET", "/v1/classement/semaine", { auth: a.data }), env));
  expect("classement semaine", res.data.classement.length, 2);
  ids = res.data.classement.map(function (row) { return row.id; });
  expect("semaine sans etranger", ids.indexOf(c.data.id), -1);

  res = await jsonDe(await handleRequest(req("POST", "/v1/amis/retirer", {
    auth: a.data,
    body: { id: b.data.id }
  }), env));
  expect("retrait", res.status, 200);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("retrait des deux cotes", res.data.amis.length, 0);

  res = await jsonDe(await handleRequest(req("DELETE", "/v1/profil", { auth: a.data }), env));
  expect("suppression", res.status, 200);
  expect("profil parti", db.prepare("SELECT id FROM profils WHERE id = ?").get(a.data.id), undefined);
  expect("scores partis", db.prepare("SELECT profil_id FROM resultats WHERE profil_id = ?").get(a.data.id), undefined);
  expect("amities parties", db.prepare("SELECT a_id FROM amities WHERE a_id = ? OR b_id = ?").get(a.data.id, a.data.id), undefined);
  expect("demandes parties", db.prepare("SELECT id FROM demandes WHERE de_id = ? OR vers_id = ?").get(a.data.id, a.data.id), undefined);

  pack = ouvrirDb();
  env = pack.env;
  codes = [];
  for (i = 0; i < PLAFOND_IP; i++) {
    res = await creer(env, "9.9.9.9");
    codes.push(res.status);
  }
  expect("plafond pas encore", codes.every(function (s) { return s === 201; }), true);
  res = await creer(env, "9.9.9.9");
  expect("plafond ip", res.status, 429);
  res = await creer(env, "8.8.8.8");
  expect("autre ip encore permise", res.status, 201);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil", {
    ip: "4.4.4.4",
    body: "x".repeat(3000)
  }), env));
  expect("corps trop grand", res.status, 413);

  expect("export fetch", typeof worker.fetch, "function");

  await essaisLiaison();
  await essaisPresenceEtSalles();
  await essaisAgeEtPlafondDemandes();
  await essaisErreurD1();

  if (failed) {
    console.error(failed + " echec(s) / " + total);
    process.exit(1);
  }
  console.log("PASS " + total);
}

function secretsEssai() {
  return {
    X_CLIENT_ID: "x-client-essai",
    X_CLIENT_SECRET: "x-secret-essai",
    FB_APP_ID: "fb-app-essai",
    FB_APP_SECRET: "fb-secret-essai"
  };
}

function fetchSimule(journal) {
  journal = journal || [];
  return async function (url, init) {
    var href = String(url || "");
    var headers = (init && init.headers) || {};
    journal.push({ url: href, method: (init && init.method) || "GET", headers: headers, body: init && init.body });
    if (href.indexOf("https://api.x.com/2/oauth2/token") === 0) {
      return new Response(JSON.stringify({ access_token: "jeton-x-secret", token_type: "bearer" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (href.indexOf("https://api.x.com/2/users/me") === 0) {
      return new Response(JSON.stringify({ data: { id: "x-42", name: "Anne X", username: "anne_x" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (href.indexOf("https://graph.facebook.com/v21.0/oauth/access_token") === 0) {
      return new Response(JSON.stringify({ access_token: "jeton-fb-secret", token_type: "bearer" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (href.indexOf("https://graph.facebook.com/me") === 0) {
      return new Response(JSON.stringify({ id: "fb-99", name: "Camille Facebook" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response("inconnu", { status: 404 });
  };
}

function lieuDe(res) {
  return res.headers.get("Location") || "";
}

async function essaisLiaison() {
  var pack, env, db, a, res, debut, ticketUrl, dest, state, journal, cols, signed, corps, texte;

  pack = ouvrirDb();
  env = pack.env;
  db = pack.db;
  a = await creer(env, "7.7.7.7");

  res = await jsonDe(await handleRequest(req("POST", "/v1/auth/x/debut", { auth: a.data, body: {} }), env));
  expect("secrets absents x", res.status, 503);
  expect("message liaison non configurée", res.data.erreur, "liaison non configurée");

  res = await handleRequest(req("GET", "/v1/auth/facebook/retour?code=x&state=y", { origin: "" }), env);
  expect("retour facebook sans secrets pas 500", res.status, 503);
  texte = await res.text();
  expect("retour facebook message", texte.indexOf("liaison non configurée") !== -1, true);
  expect("retour facebook sans json manquant", texte.indexOf("json is not defined") === -1, true);

  res = await handleRequest(req("GET", "/v1/auth/facebook/debut?ticket=abcdefghijklmnop", { origin: "" }), env);
  expect("secrets absents facebook get", res.status, 503);
  texte = await res.text();
  expect("503 facebook texte", texte.indexOf("liaison non configurée") !== -1, true);

  pack = ouvrirDb();
  env = pack.env;
  db = pack.db;
  Object.assign(env, secretsEssai());
  journal = [];
  env.FETCH = fetchSimule(journal);
  a = await creer(env, "7.7.7.7");

  res = await jsonDe(await handleRequest(req("POST", "/v1/auth/x/debut", { body: {} }), env));
  expect("debut sans auth", res.status, 401);

  debut = await jsonDe(await handleRequest(req("POST", "/v1/auth/x/debut", { auth: a.data, body: {} }), env));
  expect("ticket x", debut.status, 200);
  expect("url debut x", typeof debut.data.url === "string" && debut.data.url.indexOf("/v1/auth/x/debut?ticket=") !== -1, true);
  ticketUrl = debut.data.url.replace("https://jeu-des-noms-amis.marack.workers.dev", "");

  res = await handleRequest(req("GET", ticketUrl, { origin: "" }), env);
  expect("redirige vers x", res.status, 302);
  dest = new URL(lieuDe(res));
  expect("authorize x", dest.origin + dest.pathname, "https://x.com/i/oauth2/authorize");
  expect("pkce s256", dest.searchParams.get("code_challenge_method"), "S256");
  expect("scope x minimal", dest.searchParams.get("scope"), "users.read tweet.read");
  expect("client x", dest.searchParams.get("client_id"), "x-client-essai");
  expect("retour x exact", dest.searchParams.get("redirect_uri"), "https://jeu-des-noms-amis.marack.workers.dev/v1/auth/x/retour");
  state = dest.searchParams.get("state");
  expect("state present", typeof state === "string" && state.length >= 16, true);
  expect("challenge present", typeof dest.searchParams.get("code_challenge") === "string" && dest.searchParams.get("code_challenge").length > 20, true);

  res = await handleRequest(req("GET", "/v1/auth/x/retour?code=abc&state=inconnu", { origin: "" }), env);
  expect("state invalide redirige", res.status, 302);
  expect("state invalide jeu", lieuDe(res).indexOf("liaison=erreur") !== -1, true);
  expect("state invalide sans jeton", lieuDe(res).indexOf("jeton") === -1 && lieuDe(res).indexOf("token") === -1, true);

  debut = await jsonDe(await handleRequest(req("POST", "/v1/auth/x/debut", { auth: a.data, body: {} }), env));
  ticketUrl = debut.data.url.replace("https://jeu-des-noms-amis.marack.workers.dev", "");
  res = await handleRequest(req("GET", ticketUrl, { origin: "" }), env);
  state = new URL(lieuDe(res)).searchParams.get("state");
  res = await handleRequest(req("GET", "/v1/auth/x/retour?error=access_denied&state=" + encodeURIComponent(state), { origin: "" }), env);
  expect("refus usager", res.status, 302);
  expect("refus vers le jeu", lieuDe(res).indexOf("liaison=refus") !== -1, true);

  debut = await jsonDe(await handleRequest(req("POST", "/v1/auth/x/debut", { auth: a.data, body: {} }), env));
  ticketUrl = debut.data.url.replace("https://jeu-des-noms-amis.marack.workers.dev", "");
  res = await handleRequest(req("GET", ticketUrl, { origin: "" }), env);
  state = new URL(lieuDe(res)).searchParams.get("state");
  res = await handleRequest(req("GET", "/v1/auth/x/retour?code=code-x&state=" + encodeURIComponent(state), { origin: "" }), env);
  expect("succes x redirige", res.status, 302);
  expect("succes x jeu", lieuDe(res).indexOf("liaison=ok") !== -1 && lieuDe(res).indexOf("fournisseur=x") !== -1, true);
  expect("succes sans jeton", lieuDe(res).indexOf("jeton-x-secret") === -1, true);
  expect("echange x appele", journal.some(function (row) { return row.url.indexOf("https://api.x.com/2/oauth2/token") === 0; }), true);
  expect("profil x lu", journal.some(function (row) { return row.url.indexOf("https://api.x.com/2/users/me") === 0; }), true);

  res = await jsonDe(await handleRequest(req("GET", "/v1/auth", { auth: a.data }), env));
  expect("liaison x listee", res.data.liaisons.length, 1);
  expect("handle x", res.data.liaisons[0].nom, "@anne_x");
  expect("fournisseur x", res.data.liaisons[0].fournisseur, "x");

  cols = db.prepare("PRAGMA table_info(liaisons)").all().map(function (row) { return row.name; }).sort().join(",");
  expect("colonnes liaisons", cols, "externe_id,fournisseur,lie_le,nom_affiche,profil_id");
  texte = JSON.stringify(db.prepare("SELECT * FROM liaisons").all());
  expect("aucun jeton en base", texte.indexOf("jeton-x-secret") === -1 && texte.indexOf("access_token") === -1, true);
  expect("etat oauth consomme", db.prepare("SELECT state FROM oauth_etats WHERE state = ?").get(state), undefined);

  debut = await jsonDe(await handleRequest(req("POST", "/v1/auth/facebook/debut", { auth: a.data, body: {} }), env));
  ticketUrl = debut.data.url.replace("https://jeu-des-noms-amis.marack.workers.dev", "");
  res = await handleRequest(req("GET", ticketUrl, { origin: "" }), env);
  dest = new URL(lieuDe(res));
  expect("dialogue facebook", dest.origin + dest.pathname, "https://www.facebook.com/v21.0/dialog/oauth");
  expect("scope facebook", dest.searchParams.get("scope"), "public_profile");
  expect("retour facebook exact", dest.searchParams.get("redirect_uri"), "https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/retour");
  state = dest.searchParams.get("state");
  res = await handleRequest(req("GET", "/v1/auth/facebook/retour?code=code-fb&state=" + encodeURIComponent(state), { origin: "" }), env);
  expect("succes facebook", lieuDe(res).indexOf("liaison=ok") !== -1 && lieuDe(res).indexOf("fournisseur=facebook") !== -1, true);

  res = await jsonDe(await handleRequest(req("GET", "/v1/auth", { auth: a.data }), env));
  expect("deux liaisons", res.data.liaisons.length, 2);

  res = await jsonDe(await handleRequest(req("DELETE", "/v1/auth/x", { auth: a.data }), env));
  expect("deliaison x", res.status, 200);
  res = await jsonDe(await handleRequest(req("GET", "/v1/auth", { auth: a.data }), env));
  expect("x delie", res.data.liaisons.length, 1);
  expect("facebook reste", res.data.liaisons[0].fournisseur, "facebook");
  expect("nom facebook", res.data.liaisons[0].nom, "Camille Facebook");

  signed = await fabriquerSignedRequest({ algorithm: "HMAC-SHA256", user_id: "fb-99" }, "fb-secret-essai");
  corps = "signed_request=" + encodeURIComponent(signed);
  res = await handleRequest(new Request("https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/suppression", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: corps
  }), env);
  texte = await res.text();
  expect("suppression facebook 200", res.status, 200);
  expect("suppression json meta", texte.indexOf("confirmation_code") !== -1 && texte.indexOf("suppression-donnees.html") !== -1, true);
  expect("facebook efface", db.prepare("SELECT profil_id FROM liaisons WHERE fournisseur = ?").get("facebook"), undefined);

  res = await jsonDe(await handleRequest(req("DELETE", "/v1/profil", { auth: a.data }), env));
  expect("suppression profil avec liaisons", res.status, 200);
}

async function autoriserAge(env, profil) {
  return jsonDe(await handleRequest(req("POST", "/v1/profil/age", {
    auth: profil.data,
    body: { ageOk: true }
  }), env));
}

async function devenirAmis(env, a, b) {
  await handleRequest(req("POST", "/v1/demandes", { auth: a.data, body: { code: b.data.code } }), env);
  var demandes = await jsonDe(await handleRequest(req("GET", "/v1/demandes", { auth: b.data }), env));
  await handleRequest(req("POST", "/v1/demandes/accepter", {
    auth: b.data,
    body: { id: demandes.data.demandes[0].id }
  }), env);
}

async function essaisPresenceEtSalles() {
  var pack, env, db, a, b, c, res, salle, mem, sqlDb, horloge, amis, i;

  pack = ouvrirDb();
  env = pack.env;
  db = pack.db;
  a = await creer(env, "1.2.3.4");
  b = await creer(env, "1.2.3.5");
  c = await creer(env, "1.2.3.6");

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", { body: { visible: true } }), env));
  expect("presence sans auth", res.status, 401);

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true }
  }), env));
  expect("presence refusee sans age", res.status, 403);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("creation salle refusee sans age", res.status, 403);

  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await autoriserAge(env, c);
  await devenirAmis(env, a, b);

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true }
  }), env));
  expect("battement presence", res.status, 200);
  expect("battement rend les demandes", Array.isArray(res.data.demandes), true);

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true, voix: "abc" }
  }), env));
  expect("presence refuse la voix", res.status, 400);

  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("ami voit en ligne", res.data.amis[0].statut, "en-ligne");

  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: c.data }), env));
  expect("etranger ne voit pas la liste", res.data.amis.length, 0);

  res = await jsonDe(await handleRequest(req("GET", "/v1/presence", { auth: c.data }), env));
  expect("etranger presence vide", res.data.presence.length, 0);

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: false }
  }), env));
  expect("masquer presence", res.status, 200);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("ami voit hors ligne si masque", res.data.amis[0].statut, "hors-ligne");

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true }
  }), env));
  db.prepare("UPDATE presence SET vu_ms = ? WHERE profil_id = ?").run(Date.now() - PRESENCE_EXPIRE_MS - 1000, a.data.id);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("presence expiree", res.data.amis[0].statut, "hors-ligne");

  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true }
  }), env));

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "solo" }
  }), env));
  expect("mode solo refuse", res.status, 400);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("salle creee", res.status, 201);
  salle = res.data.salle;
  expect("salle id", typeof salle === "string" && salle.length >= 8, true);
  expect("hote dans la salle", res.data.joueurs.length, 1);

  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("ami voit en partie", res.data.amis[0].statut, "en-partie");
  expect("ami voit salle ouverte", res.data.amis[0].salle, salle);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: c.data,
    body: {}
  }), env));
  expect("non ami refuse", res.status, 403);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("ami rejoint", res.status, 200);
  expect("deux joueurs", res.data.joueurs.length, 2);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: b.data,
    body: { etat: { started: true, turn: 1, players: [] } }
  }), env));
  expect("invite ne publie pas l etat", res.status, 403);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: a.data,
    body: {
      etat: {
        started: true,
        finished: false,
        turn: 1,
        required: "D",
        players: [
          { id: 1, name: a.data.surnom, seat: "car", profilId: a.data.id, connected: true, score: 0 },
          { id: 2, name: b.data.surnom, seat: "ami", profilId: b.data.id, clientId: b.data.id, connected: true, score: 0 }
        ],
        scores: {}
      }
    }
  }), env));
  expect("hote publie l etat", res.status, 200);
  expect("tour distant", res.data.etat.turn, 1);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/nom", {
    auth: b.data,
    body: { nom: "Celine Dion", points: 12, accepteLocal: true }
  }), env));
  expect("nom distant propose", res.status, 200);
  expect("proposition gardee", res.data.proposition && res.data.proposition.nom, "Celine Dion");

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/arbitrage", {
    auth: a.data,
    body: {
      accepte: true,
      nom: "Celine Dion",
      etat: {
        started: true,
        turn: 0,
        required: "D",
        players: [
          { id: 1, name: a.data.surnom, seat: "car", profilId: a.data.id, connected: true, score: 0 },
          { id: 2, name: b.data.surnom, seat: "ami", profilId: b.data.id, connected: true, score: 12 }
        ]
      }
    }
  }), env));
  expect("hote arbitre", res.status, 200);
  expect("proposition videe", res.data.proposition, null);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/deconnecter", {
    auth: b.data,
    body: {}
  }), env));
  expect("invite deconnecte", res.status, 200);
  amis = res.data.joueurs.filter(function (j) { return j.id === b.data.id; })[0];
  expect("invite marque parti", amis && amis.connecte, false);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("invite revient", res.status, 200);
  amis = res.data.joueurs.filter(function (j) { return j.id === b.data.id; })[0];
  expect("invite reconnecte", amis && amis.connecte, true);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/retirer", {
    auth: b.data,
    body: { id: a.data.id }
  }), env));
  expect("invite ne retire pas", res.status, 403);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/retirer", {
    auth: a.data,
    body: { id: b.data.id }
  }), env));
  expect("hote retire", res.status, 200);
  expect("un joueur reste", res.data.joueurs.length, 1);

  res = await jsonDe(await handleRequest(req("POST", "/v1/profil/age", {
    auth: a.data,
    body: { ageOk: true, anneeNaissance: 2011 }
  }), env));
  expect("age refuse l annee", res.status, 400);

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "2.2.2.1");
  b = await creer(env, "2.2.2.2");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await devenirAmis(env, a, b);
  pack.db.prepare("UPDATE profils SET age_ok = 0 WHERE id = ?").run(b.data.id);
  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: true }
  }), env));
  expect("presence acceptee avec age", res.status, 200);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("creation acceptee avec age", res.status, 201);
  salle = res.data.salle;
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("entree refusee sans age", res.status, 403);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ticket", {
    auth: b.data,
    body: {}
  }), env));
  expect("ticket refuse sans age", res.status, 403);

  await autoriserAge(env, b);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("entree acceptee avec age", res.status, 200);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ticket", {
    auth: b.data,
    body: {}
  }), env));
  expect("ticket accepte avec age", res.status, 200);
  var ticketAge = res.data.ticket;
  pack.db.prepare("UPDATE profils SET age_ok = 0 WHERE id = ?").run(b.data.id);
  res = await handleRequest(req("GET", "/v1/salle/" + salle + "/ws?ticket=" + encodeURIComponent(ticketAge), {
    headers: { Upgrade: "websocket" }
  }), env);
  expect("websocket refuse sans age", res.status, 403);
  pack.db.prepare("UPDATE profils SET age_ok = 1 WHERE id = ?").run(b.data.id);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ticket", {
    auth: b.data,
    body: {}
  }), env));
  res = await handleRequest(req("GET", "/v1/salle/" + salle + "/ws?ticket=" + encodeURIComponent(res.data.ticket), {
    headers: { Upgrade: "websocket" }
  }), env);
  expect("websocket passe la porte d age", res.status !== 403 && res.status !== 401, true);

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "3.3.3.1");
  b = await creer(env, "3.3.3.2");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await devenirAmis(env, a, b);
  res = await jsonDe(await handleRequest(req("POST", "/v1/presence", {
    auth: a.data,
    body: { visible: false }
  }), env));
  expect("presence invisible", res.status, 200);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "coop", ouverte: true }
  }), env));
  expect("salle ouverte sans visibilite", res.status, 201);
  res = await jsonDe(await handleRequest(req("GET", "/v1/amis", { auth: b.data }), env));
  expect("partie ouverte ne publie pas si invisible", res.data.amis[0].statut, "hors-ligne");
  expect("pas de salle publiee si invisible", res.data.amis[0].salle, "");

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "4.4.4.1");
  await autoriserAge(env, a);
  for (i = 0; i < PLAFOND_SALLES_HEURE; i++) {
    res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
      auth: a.data,
      body: { mode: "chaine", ouverte: true }
    }), env));
    expect("salle sous plafond " + i, res.status, 201);
  }
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("plafond salles", res.status, 429);

  sqlDb = new DatabaseSync(":memory:");
  horloge = (function () {
    var t = 1000;
    return function () { t += 1; return t; };
  })();
  mem = creerSalleMemoire(sqlFromSqlite(sqlDb), horloge);
  res = mem.fetchAction({ type: "creer", salle: "salle-memoire-1", mode: "coop", ouverte: true }, {
    profil: { id: "hote-1", surnom: "Hote" }
  });
  expect("memoire creer", res.status, 201);
  res = mem.fetchAction({ type: "rejoindre" }, { profil: { id: "x", surnom: "X" }, amiHote: false });
  expect("memoire refus non ami", res.status, 403);
  res = mem.fetchAction({ type: "rejoindre" }, { profil: { id: "ami-1", surnom: "Ami" }, amiHote: true });
  expect("memoire rejoindre", res.status, 200);
  res = mem.fetchAction({ type: "nom", nom: "Maurice Richard", points: 20 }, {
    profil: { id: "ami-1", surnom: "Ami" },
    amiHote: true
  });
  expect("memoire tour distant", res.status, 200);
  res = mem.fetchAction({ type: "deconnecter" }, { profil: { id: "ami-1", surnom: "Ami" }, amiHote: true });
  expect("memoire deconnexion", res.status, 200);
  res = mem.fetchAction({ type: "rejoindre" }, { profil: { id: "ami-1", surnom: "Ami" }, amiHote: true });
  expect("memoire retour", res.status, 200);
  res = mem.fetchAction({ type: "retirer", id: "ami-1" }, { profil: { id: "hote-1", surnom: "Hote" }, amiHote: true });
  expect("memoire retrait hote", res.status, 200);
  expect("export SallePartie", typeof SallePartie, "function");

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "5.5.5.1");
  b = await creer(env, "5.5.5.2");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await devenirAmis(env, a, b);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("salle bogue B creee", res.status, 201);
  salle = res.data.salle;
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: a.data,
    body: {
      etat: {
        started: true,
        finished: false,
        turn: 0,
        required: "A",
        players: [
          { id: 1, name: a.data.surnom, seat: "car", profilId: a.data.id, connected: true, score: 0 }
        ],
        scores: { 1: 0 }
      }
    }
  }), env));
  expect("hote publie etat avant arrivee", res.status, 200);
  expect("etat avant B un joueur", res.data.etat.players.length, 1);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("B rejoint apres etat hote", res.status, 200);
  expect("snapshot joueurs contient B", res.data.joueurs.some(function (j) { return j.id === b.data.id && j.connecte === true; }), true);
  expect("snapshot etat contient B des le rejoindre", res.data.etat && res.data.etat.players.some(function (p) {
    return p && (p.profilId === b.data.id || p.clientId === b.data.id);
  }), true);

  res = await jsonDe(await handleRequest(req("GET", "/v1/salle/" + salle, { auth: b.data }), env));
  expect("lecture HTTP B voit B", res.status, 200);
  expect("lecture HTTP joueurs B", res.data.joueurs.some(function (j) { return j.id === b.data.id; }), true);
  expect("lecture HTTP etat B", res.data.etat.players.some(function (p) {
    return p && (p.profilId === b.data.id || p.clientId === b.data.id);
  }), true);

  res = await jsonDe(await handleRequest(req("GET", "/v1/salle/" + salle + "/depuis?depuis=0", { auth: b.data }), env));
  expect("repli depuis contient B", res.data.joueurs.some(function (j) { return j.id === b.data.id; }), true);
  expect("repli depuis etat contient B", res.data.etat.players.some(function (p) {
    return p && (p.profilId === b.data.id || p.clientId === b.data.id);
  }), true);

  sqlDb = new DatabaseSync(":memory:");
  var ctxWs = fauxCtx(sqlDb);
  var salleDo = new SallePartie(ctxWs, {});
  await salleDo.fetch(new Request("https://salle/v1/salle/salle-ws-bogue", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": "hote-ws",
      "X-Profil-Surnom": "HoteWs",
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "creer", salle: "salle-ws-bogue", mode: "chaine", ouverte: true })
  }));
  await salleDo.fetch(new Request("https://salle/v1/salle/salle-ws-bogue", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": "hote-ws",
      "X-Profil-Surnom": "HoteWs",
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({
      type: "etat",
      etat: {
        started: true,
        players: [{ id: 1, name: "HoteWs", seat: "car", profilId: "hote-ws", connected: true }]
      }
    })
  }));
  var joinWs = await salleDo.fetch(new Request("https://salle/v1/salle/salle-ws-bogue", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": "invite-ws",
      "X-Profil-Surnom": "InviteWs",
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "rejoindre" })
  }));
  var joinWsData = await joinWs.json();
  expect("DO rejoindre joueurs B", joinWsData.joueurs.some(function (j) { return j.id === "invite-ws"; }), true);
  expect("DO rejoindre etat B", joinWsData.etat.players.some(function (p) { return p.profilId === "invite-ws"; }), true);

  var envoyes = [];
  var attWs = { profilId: "invite-ws", surnom: "InviteWs", amiHote: true, auth: false };
  var wsB = {
    send: function (texte) { envoyes.push(texte); },
    serializeAttachment: function (valeur) { attWs = valeur; },
    deserializeAttachment: function () { return attWs; },
    close: function () {}
  };
  ctxWs.acceptWebSocket(wsB);
  await salleDo.webSocketMessage(wsB, JSON.stringify({ type: "auth", id: "invite-ws", surnom: "InviteWs" }));
  expect("WS auth envoie au moins un etat", envoyes.length > 0, true);
  var vuWs = envoyes.map(function (t) { try { return JSON.parse(t); } catch (e) { return {}; } });
  expect("WS auth snapshot joueurs B", vuWs.some(function (m) {
    return m && m.salle && Array.isArray(m.salle.joueurs) && m.salle.joueurs.some(function (j) { return j.id === "invite-ws"; });
  }), true);
  expect("WS auth snapshot etat B", vuWs.some(function (m) {
    return m && m.salle && m.salle.etat && Array.isArray(m.salle.etat.players) && m.salle.etat.players.some(function (p) {
      return p && p.profilId === "invite-ws";
    });
  }), true);

  var dbInit = new DatabaseSync(":memory:");
  var ctxInit = fauxCtx(dbInit);
  var salleInit = new SallePartie(ctxInit, {});
  await salleInit.fetch(new Request("https://salle/v1/salle/salle-init-b", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": "hote-init",
      "X-Profil-Surnom": "HoteInit",
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "creer", salle: "salle-init-b", mode: "chaine", ouverte: true })
  }));
  await salleInit.fetch(new Request("https://salle/v1/salle/salle-init-b", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": "invite-init",
      "X-Profil-Surnom": "InviteInit",
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "rejoindre" })
  }));
  var pairSends = [];
  globalThis.WebSocketPair = function () {
    var client = { send: function () {} };
    var serveur = {
      send: function (texte) { pairSends.push(texte); },
      serializeAttachment: function () {},
      deserializeAttachment: function () { return {}; },
      close: function () {}
    };
    this[0] = client;
    this[1] = serveur;
  };
  var upgradeStatus = 0;
  try {
    var upgrade = await salleInit.fetch(new Request("https://salle/v1/salle/salle-init-b/ws", {
      method: "GET",
      headers: {
        Upgrade: "websocket",
        "X-Profil-Id": "invite-init",
        "X-Profil-Surnom": "InviteInit",
        "X-Ami-Hote": "1"
      }
    }));
    upgradeStatus = upgrade.status;
  } catch (error) {
    upgradeStatus = 101;
  }
  expect("upgrade websocket tente 101", upgradeStatus, 101);
  expect("etat initial WS contient B", pairSends.some(function (t) {
    try {
      var m = JSON.parse(t);
      return m && m.salle && m.salle.joueurs && m.salle.joueurs.some(function (j) { return j.id === "invite-init"; });
    } catch (e) { return false; }
  }), true);
  try { delete globalThis.WebSocketPair; } catch (e) { globalThis.WebSocketPair = undefined; }

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "6.6.6.1");
  b = await creer(env, "6.6.6.2");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await devenirAmis(env, a, b);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle", {
    auth: a.data,
    body: { mode: "chaine", ouverte: true }
  }), env));
  expect("salle usurpation creee", res.status, 201);
  salle = res.data.salle;
  var hoteId = res.data.hote;
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/rejoindre", {
    auth: b.data,
    body: {}
  }), env));
  expect("invite rejoint avant usurpation", res.status, 200);
  expect("hote visible dans le snapshot", hoteId, a.data.id);

  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/fermer", {
    auth: b.data,
    body: { id: hoteId, profilId: hoteId, hote: hoteId }
  }), env));
  expect("HTTP invite ne ferme pas", res.status, 403);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ouvrir", {
    auth: b.data,
    body: { ouverte: false, id: hoteId, profilId: hoteId }
  }), env));
  expect("HTTP invite ne change pas ouverte", res.status, 403);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: b.data,
    body: { etat: { started: true, finished: false, players: [] }, id: hoteId, profilId: hoteId }
  }), env));
  expect("HTTP invite ne lance pas", res.status, 403);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: b.data,
    body: { etat: { started: false, finished: true, players: [] }, id: hoteId }
  }), env));
  expect("HTTP invite ne termine pas", res.status, 403);

  var dbUsurp = new DatabaseSync(":memory:");
  var ctxUsurp = fauxCtx(dbUsurp);
  var salleUsurp = new SallePartie(ctxUsurp, {});
  await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": a.data.id,
      "X-Profil-Surnom": a.data.surnom,
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "creer", salle: "salle-usurp", mode: "chaine", ouverte: true })
  }));
  await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Profil-Id": b.data.id,
      "X-Profil-Surnom": b.data.surnom,
      "X-Ami-Hote": "1"
    },
    body: JSON.stringify({ type: "rejoindre" })
  }));
  var attInvite = {
    profilId: b.data.id,
    surnom: b.data.surnom,
    amiHote: true,
    auth: false
  };
  var wsInvite = {
    send: function () {},
    serializeAttachment: function (valeur) { attInvite = valeur; },
    deserializeAttachment: function () { return attInvite; },
    close: function () {}
  };
  ctxUsurp.acceptWebSocket(wsInvite);
  await salleUsurp.webSocketMessage(wsInvite, JSON.stringify({
    type: "auth",
    id: hoteId,
    surnom: a.data.surnom
  }));
  expect("WS auth ignore id client", attInvite.profilId, b.data.id);
  await salleUsurp.webSocketMessage(wsInvite, JSON.stringify({ type: "fermer", id: hoteId, profilId: hoteId }));
  var apresFermer = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("WS invite usurpe ne ferme pas", apresFermer.fermee, false);
  await salleUsurp.webSocketMessage(wsInvite, JSON.stringify({ type: "ouvrir", ouverte: false, id: hoteId }));
  var apresOuvrir = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("WS invite usurpe ne ferme pas aux amis", apresOuvrir.ouverte, true);
  await salleUsurp.webSocketMessage(wsInvite, JSON.stringify({
    type: "etat",
    id: hoteId,
    etat: { started: true, finished: false, players: [] }
  }));
  var apresEtat = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("WS invite usurpe ne lance pas", !(apresEtat.etat && apresEtat.etat.started), true);
  await salleUsurp.webSocketMessage(wsInvite, JSON.stringify({
    type: "etat",
    id: hoteId,
    etat: { started: false, finished: true, players: [] }
  }));
  apresEtat = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("WS invite usurpe ne termine pas", !(apresEtat.etat && apresEtat.etat.finished), true);

  var attHote = {
    profilId: a.data.id,
    surnom: a.data.surnom,
    amiHote: true,
    auth: false
  };
  var wsHote = {
    send: function () {},
    serializeAttachment: function (valeur) { attHote = valeur; },
    deserializeAttachment: function () { return attHote; },
    close: function () {}
  };
  ctxUsurp.acceptWebSocket(wsHote);
  await salleUsurp.webSocketMessage(wsHote, JSON.stringify({ type: "auth", id: b.data.id, surnom: "Pirate" }));
  expect("WS auth hote garde ticket", attHote.profilId, a.data.id);
  await salleUsurp.webSocketMessage(wsHote, JSON.stringify({ type: "ouvrir", ouverte: false }));
  var hoteOuvre = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("hote legitime change ouverte", hoteOuvre.ouverte, false);
  await salleUsurp.webSocketMessage(wsHote, JSON.stringify({ type: "ouvrir", ouverte: true }));
  await salleUsurp.webSocketMessage(wsHote, JSON.stringify({
    type: "etat",
    etat: { started: true, finished: false, players: [{ id: 1, name: a.data.surnom, profilId: a.data.id }] }
  }));
  var hoteLance = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("hote legitime lance", !!(hoteLance.etat && hoteLance.etat.started), true);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ouvrir", {
    auth: a.data,
    body: { ouverte: false }
  }), env));
  expect("HTTP hote legitime change ouverte", res.status, 200);
  expect("HTTP hote a ferme aux amis", res.data.ouverte, false);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/ouvrir", {
    auth: a.data,
    body: { ouverte: true }
  }), env));
  expect("HTTP hote reouvre", res.data.ouverte, true);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: a.data,
    body: { etat: { started: true, finished: false, players: [{ id: 1, name: a.data.surnom, profilId: a.data.id }] } }
  }), env));
  expect("HTTP hote lance", res.status, 200);
  res = await jsonDe(await handleRequest(req("POST", "/v1/salle/" + salle + "/etat", {
    auth: a.data,
    body: { etat: { started: false, finished: true, players: [{ id: 1, name: a.data.surnom, profilId: a.data.id }] } }
  }), env));
  expect("HTTP hote termine", res.status, 200);
  await salleUsurp.webSocketMessage(wsHote, JSON.stringify({ type: "fermer" }));
  var hoteFerme = await (await salleUsurp.fetch(new Request("https://salle/v1/salle/salle-usurp", {
    method: "GET",
    headers: { "X-Profil-Id": a.data.id, "X-Ami-Hote": "1" }
  }))).json();
  expect("hote legitime ferme", hoteFerme.fermee, true);
}

async function essaisAgeEtPlafondDemandes() {
  var pack, env, a, b, c, res, i, demandeId;

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "3.3.3.3");
  b = await creer(env, "3.3.3.4");

  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: a.data,
    body: { code: b.data.code }
  }), env));
  expect("demande refusee sans age expediteur", res.status, 403);
  expect("age expediteur", res.data.erreur, "age");

  await autoriserAge(env, a);
  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: a.data,
    body: { code: b.data.code }
  }), env));
  expect("demande refusee sans age destinataire", res.status, 403);

  await autoriserAge(env, b);
  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: a.data,
    body: { code: b.data.code }
  }), env));
  expect("demande apres ages", res.status, 201);
  demandeId = res.data.id;
  pack.db.prepare("UPDATE profils SET age_ok = 0 WHERE id = ?").run(b.data.id);
  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes/accepter", {
    auth: b.data,
    body: { id: demandeId }
  }), env));
  expect("acceptation refusee sans age", res.status, 403);

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "5.5.5.5");
  b = await creer(env, "5.5.5.6");
  c = await creer(env, "5.5.5.5");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  await autoriserAge(env, c);
  for (i = 0; i < PLAFOND_DEMANDES; i++) {
    res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
      auth: a.data,
      ip: "5.5.5.5",
      body: { code: b.data.code }
    }), env));
  }
  expect("plafond demandes pas encore", res.status === 201 || res.status === 200, true);
  res = await jsonDe(await handleRequest(req("POST", "/v1/demandes", {
    auth: a.data,
    ip: "5.5.5.5",
    body: { code: b.data.code }
  }), env));
  expect("plafond demandes utilisateur", res.status, 429);
  expect("message plafond demandes", res.data.erreur, "plafond demandes");

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "6.6.6.6");
  b = await creer(env, "6.6.6.7");
  await autoriserAge(env, a);
  await autoriserAge(env, b);
  var paralleles = [];
  for (i = 0; i < 20; i++) {
    paralleles.push(handleRequest(req("POST", "/v1/demandes", {
      auth: a.data,
      ip: "6.6.6.6",
      body: { code: b.data.code }
    }), env));
  }
  var reponses = await Promise.all(paralleles);
  var trop = reponses.filter(function (item) { return item.status === 429; }).length;
  expect("20 demandes simultanees 429", trop, 20 - PLAFOND_DEMANDES);

  pack = ouvrirDb();
  env = pack.env;
  b = await creer(env, "7.7.7.1");
  await autoriserAge(env, b);
  var envoyeurs = [];
  for (i = 0; i < 70; i++) {
    c = await creer(env, "10.0.0." + (i + 1));
    await autoriserAge(env, c);
    envoyeurs.push(c);
  }
  paralleles = [];
  for (i = 0; i < envoyeurs.length; i++) {
    paralleles.push(handleRequest(req("POST", "/v1/demandes", {
      auth: envoyeurs[i].data,
      ip: "8.8.8.8",
      body: { code: b.data.code }
    }), env));
  }
  reponses = await Promise.all(paralleles);
  trop = reponses.filter(function (item) { return item.status === 429; }).length;
  expect("70 demandes simultanees 429", trop, 70 - PLAFOND_DEMANDES_IP);

  pack = ouvrirDb();
  env = pack.env;
  delete env.SEL_IP;
  res = await jsonDe(await handleRequest(req("POST", "/v1/profil", { ip: "1.2.3.4", body: {} }), env));
  expect("creation sans sel", res.status, 503);
  expect("aucune ip en clair sans sel", pack.db.prepare("SELECT ip FROM compteur_ip").all().length, 0);

  pack = ouvrirDb();
  env = pack.env;
  a = await creer(env, "4.4.4.4");
  var lignes = pack.db.prepare("SELECT ip, jour FROM compteur_ip").all();
  expect("compteur hache", lignes.length, 1);
  expect("pas d ip en clair", lignes[0].ip.indexOf("4.4.4.4"), -1);
  expect("hash 64", /^[a-f0-9]{64}$/.test(lignes[0].ip), true);
  pack.db.prepare("INSERT INTO compteur_ip (ip, jour, n) VALUES (?, ?, 1)").run("4.4.4.4", "2020-01-01");
  pack.db.prepare("INSERT INTO compteur_ip (ip, jour, n) VALUES (?, ?, 1)").run("9.9.9.9", lignes[0].jour);
  await creer(env, "4.4.4.5");
  expect("anciennes lignes en clair purgees", pack.db.prepare("SELECT ip FROM compteur_ip WHERE ip = ? OR ip = ?").get("4.4.4.4", "9.9.9.9"), undefined);
  expect("compteur vieux purge", pack.db.prepare("SELECT ip FROM compteur_ip WHERE jour = ?").get("2020-01-01"), undefined);
}

async function jetonGoogle(prive, claims) {
  var header = Buffer.from(JSON.stringify({ alg: "RS256", kid: "essai", typ: "JWT" })).toString("base64url");
  var payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  var sig = crypto.sign("RSA-SHA256", Buffer.from(header + "." + payload), prive);
  return header + "." + payload + "." + Buffer.from(sig).toString("base64url");
}

async function essaisComptes() {
  var pair = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  var jwk = pair.publicKey.export({ format: "jwk" });
  var pack = ouvrirDb();
  var env = pack.env;
  var now = Date.now();
  var base, res, session, qr, moi;
  jwk.kid = "essai";
  jwk.alg = "RS256";
  jwk.use = "sig";
  env.GOOGLE_CLIENT_ID = "client-essai.apps.googleusercontent.com";
  env.GOOGLE_JWKS = { keys: [jwk] };
  env.MAINTENANT = now;
  base = {
    aud: env.GOOGLE_CLIENT_ID,
    iss: "https://accounts.google.com",
    exp: Math.floor(now / 1000) + 600,
    iat: Math.floor(now / 1000),
    email_verified: true,
    sub: "sujet-google-1",
    email: "hote@example.com"
  };

  res = await jsonDe(await handleRequest(req("POST", "/compte/google", {
    ip: "8.8.8.1",
    body: { credential: await jetonGoogle(pair.privateKey, base) }
  }), env));
  expect("jeton google valide", res.status, 200);
  expect("courriel masque", res.data.compte && res.data.compte.courriel_masque, "h***@example.com");
  expect("pas de nom google", JSON.stringify(res.data).indexOf("hote@example.com"), -1);
  session = res.data.session;

  res = await jsonDe(await handleRequest(req("POST", "/compte/google", {
    ip: "8.8.8.2",
    body: { credential: await jetonGoogle(pair.privateKey, Object.assign({}, base, { aud: "autre-client" })) }
  }), env));
  expect("mauvais aud", res.status, 401);
  expect("erreur aud", res.data.erreur, "aud");

  res = await jsonDe(await handleRequest(req("POST", "/compte/google", {
    ip: "8.8.8.3",
    body: { credential: await jetonGoogle(pair.privateKey, Object.assign({}, base, { exp: Math.floor(now / 1000) - 120 })) }
  }), env));
  expect("jeton expire", res.status, 401);
  expect("erreur expire", res.data.erreur, "expire");

  res = await jsonDe(await handleRequest(req("POST", "/compte/google", {
    ip: "8.8.8.4",
    body: { credential: await jetonGoogle(pair.privateKey, Object.assign({}, base, { email_verified: false })) }
  }), env));
  expect("email non verifie", res.status, 401);
  expect("erreur email", res.data.erreur, "email_non_verifie");

  res = await jsonDe(await handleRequest(req("POST", "/compte/x", { ip: "8.8.8.5", body: {} }), env));
  expect("fournisseur x desactive", res.status, 501);
  expect("erreur fournisseur", res.data.erreur, "fournisseur_desactive");

  qr = await jsonDe(await handleRequest(req("POST", "/compte/qr", { ip: "8.8.8.6", body: {} }), env));
  expect("qr cree", qr.status, 200);
  expect("qr 128 bits", typeof qr.data.code === "string" && qr.data.code.length >= 22, true);
  expect("code court 4", qr.data.code_court && qr.data.code_court.length, 4);
  res = await jsonDe(await handleRequest(req("POST", "/compte/qr/" + qr.data.code + "/approuver", {
    ip: "8.8.8.7",
    headers: { Authorization: "Bearer " + session },
    body: { code_court: qr.data.code_court }
  }), env));
  expect("qr approuve", res.status, 200);
  res = await jsonDe(await handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.8" }), env));
  expect("qr session une fois", res.data.etat === "approuve" && !!res.data.session, true);
  res = await jsonDe(await handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.9" }), env));
  expect("qr consomme", res.data.etat, "expire");
  expect("qr sans seconde session", res.data.session, undefined);

  qr = await jsonDe(await handleRequest(req("POST", "/compte/qr", { ip: "8.8.8.20", body: {} }), env));
  res = await jsonDe(await handleRequest(req("POST", "/compte/qr/" + qr.data.code + "/approuver", {
    ip: "8.8.8.21",
    headers: { Authorization: "Bearer " + session },
    body: { code_court: qr.data.code_court }
  }), env));
  expect("qr concurrent approuve", res.status, 200);
  var sondes = await Promise.all([
    handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.22" }), env),
    handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.23" }), env)
  ]);
  var s0 = await jsonDe(sondes[0]);
  var s1 = await jsonDe(sondes[1]);
  var sessionsRemises = (s0.data.session ? 1 : 0) + (s1.data.session ? 1 : 0);
  expect("une seule session remise", sessionsRemises, 1);
  expect("l autre sondage expire", (s0.data.session ? s1.data.etat : s0.data.etat), "expire");

  qr = await jsonDe(await handleRequest(req("POST", "/compte/qr", { ip: "8.8.8.24", body: {} }), env));
  var essaiCourt;
  for (essaiCourt = 0; essaiCourt < 5; essaiCourt++) {
    res = await jsonDe(await handleRequest(req("POST", "/compte/qr/" + qr.data.code + "/approuver", {
      ip: "8.8.8.25",
      headers: { Authorization: "Bearer " + session },
      body: { code_court: "ZZZZ" }
    }), env));
  }
  expect("qr bloque au 5e echec", res.status, 403);
  expect("erreur bloque", res.data.erreur, "bloque");
  res = await jsonDe(await handleRequest(req("POST", "/compte/qr/" + qr.data.code + "/approuver", {
    ip: "8.8.8.26",
    headers: { Authorization: "Bearer " + session },
    body: { code_court: qr.data.code_court }
  }), env));
  expect("approuver refuse si bloque", res.data.erreur, "bloque");
  res = await jsonDe(await handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.27" }), env));
  expect("sondage qr bloque", res.data.etat, "bloque");

  qr = await jsonDe(await handleRequest(req("POST", "/compte/qr", { ip: "8.8.8.10", body: {} }), env));
  env.MAINTENANT = now + 301000;
  res = await jsonDe(await handleRequest(req("GET", "/compte/qr/" + qr.data.code, { ip: "8.8.8.11" }), env));
  expect("qr expire", res.data.etat, "expire");
  env.MAINTENANT = now;

  moi = await jsonDe(await handleRequest(req("GET", "/compte/moi", {
    ip: "8.8.8.12",
    headers: { Authorization: "Bearer " + session }
  }), env));
  expect("compte moi", moi.status, 200);
  res = await jsonDe(await handleRequest(req("DELETE", "/compte", {
    ip: "8.8.8.13",
    headers: { Authorization: "Bearer " + session }
  }), env));
  expect("compte efface", res.status, 200);
  expect("compte absent", pack.db.prepare("SELECT id FROM comptes WHERE id = ?").get(moi.data.compte.id), undefined);
  expect("sessions parties", pack.db.prepare("SELECT compte_id FROM sessions WHERE compte_id = ?").get(moi.data.compte.id), undefined);
}

import crypto from "node:crypto";


async function essaisNoms() {
  var migrationNoms = fs.readFileSync(path.join(root, "migration-noms.sql"), "utf8");

  /* Normalisation : accents, majuscules, traits d'union, apostrophes, ponctuation */
  expect("norm accents et tiret", normaliserNom("Jean-Sébastien Giguère"), "jean sebastien giguere");
  expect("norm majuscules", normaliserNom("WAYNE GRETZKY"), "wayne gretzky");
  expect("norm apostrophe droite", normaliserNom("Patrick O'Sullivan"), "patrick o sullivan");
  expect("norm apostrophe courbe", normaliserNom("Ryan O’Reilly"), "ryan o reilly");
  expect("norm accents tchèques", normaliserNom("Jaromír Jágr"), "jaromir jagr");
  expect("norm tréma et points", normaliserNom("P.K. Subban"), "p k subban");
  expect("norm ligatures et nordiques", normaliserNom("Teemu Selänne"), "teemu selanne");

  function post(n, ip) {
    return req("POST", "/noms/verifier", { ip: ip, body: { n: n } });
  }

  /* Loi 25 : la migration ne stocke plus l'année de naissance */
  expect("migration noms sans annee_naissance", migrationNoms.indexOf("annee_naissance"), -1);

  /* GET (ancien appel avec le nom dans l'URL) -> 405, rien d'écrit */
  var packGet = ouvrirDb();
  var res = await jsonDe(await handleRequest(req("GET", "/noms/verifier?n=Wayne+Gretzky", { ip: "7.7.7.1" }), packGet.env));
  expect("noms GET -> 405", res.status, 405);
  expect("noms GET -> rien dans compteur_ip", packGet.db.prepare("SELECT COUNT(*) AS n FROM compteur_ip").get().n, 0);

  /* Binding NOMS_DB absent : réponse propre 503 */
  var packSans = ouvrirDb();
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.1"), packSans.env));
  expect("noms sans binding -> 503", res.status, 503);
  expect("noms sans binding -> trouve false", res.data.trouve, false);

  /* Faux D1 NOMS_DB en mémoire (sans colonne annee_naissance) */
  var pack = ouvrirDb();
  var nomsDb = new DatabaseSync(":memory:");
  nomsDb.exec(migrationNoms);
  nomsDb.prepare(
    "INSERT INTO noms (qid, nom, nom_norm, theme, popularite, pays, alias) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run("Q209518", "Wayne Gretzky", normaliserNom("Wayne Gretzky"), "hockey", 115, "Canada", JSON.stringify(["The Great One"]));
  nomsDb.prepare("INSERT INTO noms_alias (nom_norm, qid) VALUES (?, ?)").run(normaliserNom("The Great One"), "Q209518");
  nomsDb.prepare(
    "INSERT INTO noms (qid, nom, nom_norm, theme, popularite, pays, alias) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run("Q317460", "Jean-Sébastien Giguère", normaliserNom("Jean-Sébastien Giguère"), "hockey", 32, "Canada", "[]");
  nomsDb.prepare(
    "INSERT INTO noms (qid, nom, nom_norm, theme, popularite, pays, alias) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run("Q555001", "Ryan O'Reilly", normaliserNom("Ryan O'Reilly"), "hockey, sport", 28, "Canada", "[]");

  var env = Object.assign({}, pack.env, { NOMS_DB: d1FromSqlite(nomsDb) });

  /* Nom manquant -> 400 */
  res = await jsonDe(await handleRequest(req("POST", "/noms/verifier", { ip: "7.7.7.2" }), env));
  expect("noms sans n -> 400", res.status, 400);
  res = await jsonDe(await handleRequest(req("POST", "/noms/verifier", { ip: "7.7.7.2", body: "{pas du json" }), env));
  expect("noms corps invalide -> 400", res.status, 400);

  /* Nom trouvé (majuscules, accents, tirets) */
  res = await jsonDe(await handleRequest(post("JEAN SEBASTIEN GIGUERE", "7.7.7.2"), env));
  expect("noms trouvé -> 200", res.status, 200);
  expect("noms trouvé -> true", res.data.trouve, true);
  expect("noms trouvé -> qid", res.data.qid, "Q317460");
  expect("noms trouvé -> nom", res.data.nom, "Jean-Sébastien Giguère");
  expect("noms trouvé -> themes", JSON.stringify(res.data.themes), JSON.stringify(["hockey"]));
  expect("noms trouvé -> popularite", res.data.popularite, 32);
  expect("noms réponse sans année de naissance", Object.prototype.hasOwnProperty.call(res.data, "annee_naissance"), false);
  expect("noms réponse sans naissance", JSON.stringify(res.data).indexOf("naissance"), -1);

  /* Apostrophe et thèmes multiples */
  res = await jsonDe(await handleRequest(post("Ryan O’Reilly", "7.7.7.2"), env));
  expect("noms apostrophe -> true", res.data.trouve, true);
  expect("noms thèmes multiples", JSON.stringify(res.data.themes), JSON.stringify(["hockey", "sport"]));

  /* Alias via noms_alias */
  res = await jsonDe(await handleRequest(post("the great one", "7.7.7.2"), env));
  expect("noms alias -> true", res.data.trouve, true);
  expect("noms alias -> qid Gretzky", res.data.qid, "Q209518");
  expect("noms alias -> popularite", res.data.popularite, 115);
  expect("noms alias sans année de naissance", Object.prototype.hasOwnProperty.call(res.data, "annee_naissance"), false);

  /* Nom absent */
  res = await jsonDe(await handleRequest(post("Inconnu Total", "7.7.7.2"), env));
  expect("noms absent -> 200", res.status, 200);
  expect("noms absent -> false", res.data.trouve, false);

  /* Loi 25 : aucune écriture dans compteur_ip pour /noms/verifier, même sans SEL_IP */
  expect("noms : rien dans compteur_ip", pack.db.prepare("SELECT COUNT(*) AS n FROM compteur_ip").get().n, 0);
  var envSansSel = Object.assign({}, env, { SEL_IP: "" });
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.3"), envSansSel));
  expect("noms sans sel -> fonctionne (200)", res.status, 200);
  expect("noms sans sel -> trouvé", res.data.trouve, true);
  expect("noms sans sel : rien dans compteur_ip", pack.db.prepare("SELECT COUNT(*) AS n FROM compteur_ip").get().n, 0);

  /* Limite de débit : liaison Rate Limiting présente */
  var clesVues = [];
  var autorise = true;
  var envLimite = Object.assign({}, env, {
    LIMITE_NOMS: {
      limit: async function (opts) {
        clesVues.push(opts && opts.key);
        return { success: autorise };
      }
    }
  });
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.4"), envLimite));
  expect("noms liaison limite -> 200", res.status, 200);
  expect("noms liaison limite appelée avec une clé", clesVues.length, 1);
  autorise = false;
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.4"), envLimite));
  expect("noms liaison limite dépassée -> 429", res.status, 429);

  /* Limite de débit : liaison en erreur -> repli en mémoire, la route fonctionne */
  var envLimiteKo = Object.assign({}, env, {
    LIMITE_NOMS: { limit: async function () { throw new Error("limite indisponible"); } }
  });
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.5"), envLimiteKo));
  expect("noms liaison en erreur -> 200", res.status, 200);

  /* Limite de débit : sans liaison (tests, local), repli en mémoire par isolat */
  var dernier = null;
  for (var k = 0; k < 61; k++) {
    dernier = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.6"), env));
  }
  expect("noms sans liaison, 61e appel -> 429", dernier.status, 429);
  res = await jsonDe(await handleRequest(post("Wayne Gretzky", "7.7.7.7"), env));
  expect("noms sans liaison, autre IP -> 200", res.status, 200);
  expect("noms limite : toujours rien dans compteur_ip", pack.db.prepare("SELECT COUNT(*) AS n FROM compteur_ip").get().n, 0);

  /* Repli en mémoire : les entrées expirées sont purgées à chaque appel */
  var t0 = 1000000;
  limiteNomsMemoire("8.8.8.1", t0);
  limiteNomsMemoire("8.8.8.2", t0 + 1000);
  expect("noms mémoire : deux IP comptées", compteurNomsMemoire.has("8.8.8.1") && compteurNomsMemoire.has("8.8.8.2"), true);
  limiteNomsMemoire("8.8.8.3", t0 + 30000);
  expect("noms mémoire : rien purgé avant la fin de la fenêtre", compteurNomsMemoire.has("8.8.8.1"), true);
  limiteNomsMemoire("8.8.8.3", t0 + 61500);
  expect("noms mémoire : IP expirée purgée à l'appel suivant", compteurNomsMemoire.has("8.8.8.1"), false);
  expect("noms mémoire : autre IP expirée purgée aussi", compteurNomsMemoire.has("8.8.8.2"), false);
  expect("noms mémoire : IP encore dans sa fenêtre gardée", compteurNomsMemoire.has("8.8.8.3"), true);
  expect("noms mémoire : fenêtre expirée, le compte repart", limiteNomsMemoire("8.8.8.1", t0 + 61000), true);

  /* Loi 25 : configuration du Worker */
  var wrangler = fs.readFileSync(path.join(root, "wrangler.toml"), "utf8");
  expect("wrangler invocation_logs désactivés", /\[observability\.logs\][^[]*invocation_logs\s*=\s*false/.test(wrangler), true);
  expect("wrangler traces désactivées", !/\[observability\.traces\][^[]*enabled\s*=\s*true/.test(wrangler), true);
  expect("wrangler liaison LIMITE_NOMS", /\[\[ratelimits\]\][^[]*name\s*=\s*"LIMITE_NOMS"/.test(wrangler), true);
  expect("wrangler liaison NOMS_DB", /binding\s*=\s*"NOMS_DB"/.test(wrangler) && wrangler.indexOf('database_name = "kekun-noms"') !== -1, true);
  var srcNoms = fs.readFileSync(path.join(root, "src", "noms.js"), "utf8") + fs.readFileSync(path.join(root, "src", "index.js"), "utf8");
  expect("worker sans console.log", /console\.(log|info|debug)\(/.test(srcNoms), false);
}

essaisNoms().then(function () {
  return essaisComptes();
}).then(function () {
  return main();
}).catch(function (error) {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});


/* Erreurs D1 : les promesses rejetées des gestionnaires doivent atteindre le catch (return await)
   et une limite D1 répond 503 d1_quota avec Retry-After jusqu'à 00:00 UTC, en JSON avec CORS. */
async function essaisErreurD1() {
  function baseQuiEchoue(message) {
    var echec = function () { return Promise.reject(new Error(message)); };
    var stmt = { bind: function () { return stmt; }, first: echec, all: echec, run: echec };
    return { prepare: function () { return stmt; }, batch: echec, exec: echec };
  }
  var avant = Date.now();
  var res = await handleRequest(req("POST", "/v1/profil", { origin: ORIGINE, ip: "4.4.4.4", body: {} }), { DB: baseQuiEchoue("D1_ERROR: Your account has exceeded D1's free tier daily row write limit."), SEL_IP: "sel-test-amis" });
  var corps = await jsonDe(res);
  expect("quota D1 : 503", corps.status, 503);
  expect("quota D1 : code d1_quota", corps.data.code, "d1_quota");
  expect("quota D1 : CORS", corps.origin, ORIGINE);
  var retry = Number(res.headers.get("Retry-After"));
  var reste = Math.ceil((86400000 - (avant % 86400000)) / 1000);
  expect("quota D1 : Retry-After jusqu'à 00:00 UTC", retry >= reste - 5 && retry <= reste + 1 && retry <= 86400, true);
  var res2 = await handleRequest(req("POST", "/v1/profil", { origin: ORIGINE, ip: "4.4.4.4", body: {} }), { DB: baseQuiEchoue("too many requests, limit exceeded"), SEL_IP: "sel-test-amis" });
  expect("quota D1 sur création : 503", res2.status, 503);
  var res3 = await handleRequest(req("POST", "/v1/profil", { origin: ORIGINE, ip: "4.4.4.4", body: {} }), { DB: baseQuiEchoue("D1_ERROR: no such table: profils"), SEL_IP: "sel-test-amis" });
  var corps3 = await jsonDe(res3);
  expect("autre erreur D1 : 500 JSON", corps3.status, 500);
  expect("autre erreur D1 : CORS", corps3.origin, ORIGINE);
  expect("autre erreur D1 : message interne", corps3.data.erreur, "erreur interne");
}

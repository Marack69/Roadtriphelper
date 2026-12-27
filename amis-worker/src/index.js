/* Worker des amis et du classement du défi du jour.
   Séparé du relais jeu-des-noms-relais. D1 seulement, forfait gratuit. */

import {
  creerTicket,
  debutOauth,
  delierRoute,
  estNavigationAuth,
  fournisseurValide,
  lireLiaisonsRoute,
  retourOauth,
  statutSuppression,
  suppressionFacebook,
  supprimerLiaisonsProfil
} from "./auth.js";

export var ORIGINE = "https://marack69.github.io";
export var FUSEAU = "America/Toronto";
export var ALPHABET_CODE = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export var LIMITE_CORPS = 2048;
export var LIMITE_SURNOM = 20;
export var LIMITE_CODE = 6;
export var PLAFOND_IP = 8;
export var POINTS_MAX = 9999;
export var ANIMAUX = ["Renard", "Loutre", "Hibou", "Castor", "Lynx", "Héron", "Caribou", "Marmotte"];
export var COULEURS = ["bleu", "roux", "doré", "vert", "gris", "blanc", "noir", "ambre"];

export function autoriserOrigine(origin) {
  return origin === ORIGINE;
}

export function jourEst(instant) {
  var date = instant instanceof Date ? instant : new Date(instant == null ? Date.now() : instant);
  var parts, i, y = "", m = "", d = "";
  if (!isFinite(date.getTime())) date = new Date();
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSEAU,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);
    for (i = 0; i < parts.length; i++) {
      if (parts[i].type === "year") y = parts[i].value;
      if (parts[i].type === "month") m = parts[i].value;
      if (parts[i].type === "day") d = parts[i].value;
    }
    if (y && m && d) return y + "-" + pad2(Number(m)) + "-" + pad2(Number(d));
  } catch (error) { /* Intl absent */ }
  return date.getUTCFullYear() + "-" + pad2(date.getUTCMonth() + 1) + "-" + pad2(date.getUTCDate());
}

export function debutSemaine(jour) {
  var bits = String(jour || "").split("-");
  var utc, dow, delta;
  if (bits.length !== 3) return jour;
  utc = Date.UTC(Number(bits[0]), Number(bits[1]) - 1, Number(bits[2]));
  dow = new Date(utc).getUTCDay();
  delta = dow === 0 ? 6 : dow - 1;
  utc -= delta * 86400000;
  return isoJourUtc(utc);
}

export function codeAmiValide(code) {
  var text = String(code || "").toUpperCase();
  var i;
  if (text.length !== LIMITE_CODE) return false;
  for (i = 0; i < text.length; i++) {
    if (ALPHABET_CODE.indexOf(text.charAt(i)) === -1) return false;
  }
  return true;
}

export function nettoyerSurnom(value) {
  var text = String(value == null ? "" : value);
  if (typeof text.normalize === "function") text = text.normalize("NFC");
  text = text.replace(/[\u0000-\u001f\u007f]/g, "");
  text = text.replace(/<[^>]*>/g, "");
  text = text.replace(/[<>&"'`\\]/g, "");
  text = text.replace(/\s+/g, " ").trim();
  if (text.length > LIMITE_SURNOM) text = text.slice(0, LIMITE_SURNOM).replace(/\s+$/g, "");
  return text;
}

export function surnomGenere(alea) {
  var n = typeof alea === "number" ? alea : tirer32();
  var animal = ANIMAUX[n % ANIMAUX.length];
  var couleur = COULEURS[Math.floor(n / ANIMAUX.length) % COULEURS.length];
  return animal + " " + couleur;
}

function pad2(n) {
  return (n < 10 ? "0" : "") + n;
}

function isoJourUtc(utc) {
  var d = new Date(utc);
  return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
}

function tirer32() {
  var buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] >>> 0;
}

function idAleatoire() {
  if (crypto.randomUUID) return crypto.randomUUID();
  var buf = new Uint8Array(16);
  var i, hex = "";
  crypto.getRandomValues(buf);
  for (i = 0; i < buf.length; i++) hex += (buf[i] < 16 ? "0" : "") + buf[i].toString(16);
  return hex;
}

function secretAleatoire() {
  var buf = new Uint8Array(24);
  var i, hex = "";
  crypto.getRandomValues(buf);
  for (i = 0; i < buf.length; i++) hex += (buf[i] < 16 ? "0" : "") + buf[i].toString(16);
  return hex;
}

function codeAleatoire() {
  var buf = new Uint8Array(LIMITE_CODE);
  var i, out = "";
  crypto.getRandomValues(buf);
  for (i = 0; i < LIMITE_CODE; i++) out += ALPHABET_CODE.charAt(buf[i] % ALPHABET_CODE.length);
  return out;
}

async function sha256Hex(texte) {
  var data = new TextEncoder().encode(String(texte || ""));
  var hash = await crypto.subtle.digest("SHA-256", data);
  var bytes = new Uint8Array(hash);
  var i, hex = "";
  for (i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
  return hex;
}

function egalHex(a, b) {
  var aa = String(a || "");
  var bb = String(b || "");
  var i, diff;
  if (aa.length !== bb.length) return false;
  diff = 0;
  for (i = 0; i < aa.length; i++) diff |= aa.charCodeAt(i) ^ bb.charCodeAt(i);
  return diff === 0;
}

function entetesCors(origin) {
  var entetes = {
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store"
  };
  if (autoriserOrigine(origin)) entetes["Access-Control-Allow-Origin"] = origin;
  return entetes;
}

function json(corps, status, origin) {
  var entetes = entetesCors(origin);
  entetes["Content-Type"] = "application/json; charset=utf-8";
  return new Response(JSON.stringify(corps), { status: status || 200, headers: entetes });
}

function preflight(request) {
  var origin = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origin)) return json({ erreur: "origine refusee" }, 403, origin);
  return new Response(null, { status: 204, headers: entetesCors(origin) });
}

function ipDe(request) {
  var ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";
  ip = String(ip).split(",")[0].trim();
  if (!ip) ip = "inconnue";
  if (ip.length > 64) ip = ip.slice(0, 64);
  return ip;
}

function lireAuth(request) {
  var raw = request.headers.get("Authorization") || "";
  var match = /^Bearer\s+([A-Za-z0-9._:-]+)\.([A-Fa-f0-9]+)$/.exec(raw);
  if (!match) return null;
  if (match[1].length < 8 || match[1].length > 80) return null;
  if (match[2].length < 16 || match[2].length > 128) return null;
  return { id: match[1], secret: match[2] };
}

async function lireCorps(request) {
  var texte, data;
  if (request.method === "GET" || request.method === "DELETE" || request.method === "OPTIONS") return {};
  texte = await request.text();
  if (texte.length > LIMITE_CORPS) return { trop: true };
  if (!texte) return {};
  try {
    data = JSON.parse(texte);
  } catch (error) {
    return { invalide: true };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { invalide: true };
  return data;
}

async function profilAuth(env, request) {
  var auth = lireAuth(request);
  var row, hash;
  if (!auth) return null;
  row = await env.DB.prepare("SELECT id, secret_hash, code, surnom FROM profils WHERE id = ?").bind(auth.id).first();
  if (!row) return null;
  hash = await sha256Hex(auth.secret);
  if (!egalHex(hash, row.secret_hash)) return null;
  return row;
}

async function codeLibre(env) {
  var i, code, row;
  for (i = 0; i < 12; i++) {
    code = codeAleatoire();
    row = await env.DB.prepare("SELECT id FROM profils WHERE code = ?").bind(code).first();
    if (!row) return code;
  }
  return null;
}

async function plafondIp(env, ip, jour) {
  var row = await env.DB.prepare("SELECT n FROM compteur_ip WHERE ip = ? AND jour = ?").bind(ip, jour).first();
  var n = row && typeof row.n === "number" ? row.n : 0;
  if (n >= PLAFOND_IP) return false;
  if (row) {
    await env.DB.prepare("UPDATE compteur_ip SET n = n + 1 WHERE ip = ? AND jour = ?").bind(ip, jour).run();
  } else {
    await env.DB.prepare("INSERT INTO compteur_ip (ip, jour, n) VALUES (?, ?, 1)").bind(ip, jour).run();
  }
  return true;
}

async function sontAmis(env, a, b) {
  var row = await env.DB.prepare("SELECT a_id FROM amities WHERE a_id = ? AND b_id = ?").bind(a, b).first();
  return !!row;
}

async function creerAmitie(env, a, b, jour) {
  await env.DB.prepare("INSERT OR IGNORE INTO amities (a_id, b_id, depuis) VALUES (?, ?, ?)").bind(a, b, jour).run();
  await env.DB.prepare("INSERT OR IGNORE INTO amities (a_id, b_id, depuis) VALUES (?, ?, ?)").bind(b, a, jour).run();
}

async function creerProfil(request, env, origin) {
  var jour = jourEst();
  var ip = ipDe(request);
  var ok, id, secret, hash, code, surnom, corps;
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (corps.anneeNaissance != null || corps.annee != null || corps.prenom != null) {
    return json({ erreur: "champ refuse" }, 400, origin);
  }
  ok = await plafondIp(env, ip, jour);
  if (!ok) return json({ erreur: "plafond atteint" }, 429, origin);
  code = await codeLibre(env);
  if (!code) return json({ erreur: "code indisponible" }, 503, origin);
  id = idAleatoire();
  secret = secretAleatoire();
  hash = await sha256Hex(secret);
  surnom = nettoyerSurnom(corps.surnom) || surnomGenere();
  await env.DB.prepare(
    "INSERT INTO profils (id, secret_hash, code, surnom, cree_le) VALUES (?, ?, ?, ?, ?)"
  ).bind(id, hash, code, surnom, jour).run();
  return json({ id: id, secret: secret, code: code, surnom: surnom }, 201, origin);
}

async function lireProfil(request, env, origin) {
  var moi = await profilAuth(env, request);
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  return json({ id: moi.id, code: moi.code, surnom: moi.surnom }, 200, origin);
}

async function changerSurnom(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, surnom;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: jsonInvalide() }, 400, origin);
  surnom = nettoyerSurnom(corps.surnom);
  if (!surnom) return json({ erreur: "surnom vide" }, 400, origin);
  await env.DB.prepare("UPDATE profils SET surnom = ? WHERE id = ?").bind(surnom, moi.id).run();
  return json({ surnom: surnom }, 200, origin);
}

function jsonInvalide() {
  return "json invalide";
}

async function demanderAmi(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, code, cible, existante, inverse, jour;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  code = String(corps.code || "").toUpperCase().replace(/\s+/g, "");
  if (!codeAmiValide(code)) return json({ erreur: "code invalide" }, 400, origin);
  cible = await env.DB.prepare("SELECT id, surnom, code FROM profils WHERE code = ?").bind(code).first();
  if (!cible) return json({ erreur: "code inconnu" }, 404, origin);
  if (cible.id === moi.id) return json({ erreur: "soi-meme" }, 400, origin);
  if (await sontAmis(env, moi.id, cible.id)) return json({ erreur: "deja amis", ami: true }, 409, origin);
  inverse = await env.DB.prepare("SELECT id FROM demandes WHERE de_id = ? AND vers_id = ?").bind(cible.id, moi.id).first();
  jour = jourEst();
  if (inverse) {
    await creerAmitie(env, moi.id, cible.id, jour);
    await env.DB.prepare("DELETE FROM demandes WHERE id = ?").bind(inverse.id).run();
    await env.DB.prepare("DELETE FROM demandes WHERE de_id = ? AND vers_id = ?").bind(moi.id, cible.id).run();
    return json({ accepte: true, ami: { id: cible.id, surnom: cible.surnom, code: cible.code } }, 200, origin);
  }
  existante = await env.DB.prepare("SELECT id FROM demandes WHERE de_id = ? AND vers_id = ?").bind(moi.id, cible.id).first();
  if (existante) return json({ deja: true, id: existante.id }, 200, origin);
  existante = { id: idAleatoire() };
  await env.DB.prepare(
    "INSERT INTO demandes (id, de_id, vers_id, cree_le) VALUES (?, ?, ?, ?)"
  ).bind(existante.id, moi.id, cible.id, jour).run();
  return json({ id: existante.id, vers: { surnom: cible.surnom, code: cible.code } }, 201, origin);
}

async function listerDemandes(request, env, origin) {
  var moi = await profilAuth(env, request);
  var rows, i, out = [];
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  rows = await env.DB.prepare(
    "SELECT d.id AS id, p.surnom AS surnom, p.code AS code FROM demandes d JOIN profils p ON p.id = d.de_id WHERE d.vers_id = ? ORDER BY d.cree_le ASC"
  ).bind(moi.id).all();
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length && i < 50; i++) {
    out.push({ id: rows[i].id, surnom: rows[i].surnom, code: rows[i].code });
  }
  return json({ demandes: out }, 200, origin);
}

async function repondreDemande(request, env, origin, accepter) {
  var moi = await profilAuth(env, request);
  var corps, demande, jour;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (!corps.id || String(corps.id).length > 80) return json({ erreur: "demande invalide" }, 400, origin);
  demande = await env.DB.prepare("SELECT id, de_id, vers_id FROM demandes WHERE id = ?").bind(String(corps.id)).first();
  if (!demande || demande.vers_id !== moi.id) return json({ erreur: "demande inconnue" }, 404, origin);
  jour = jourEst();
  if (accepter) await creerAmitie(env, demande.de_id, demande.vers_id, jour);
  await env.DB.prepare("DELETE FROM demandes WHERE id = ?").bind(demande.id).run();
  await env.DB.prepare("DELETE FROM demandes WHERE de_id = ? AND vers_id = ?").bind(demande.vers_id, demande.de_id).run();
  return json({ ok: true, accepte: !!accepter }, 200, origin);
}

async function listerAmis(request, env, origin) {
  var moi = await profilAuth(env, request);
  var rows, i, out = [];
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  rows = await env.DB.prepare(
    "SELECT p.id AS id, p.surnom AS surnom, p.code AS code FROM amities a JOIN profils p ON p.id = a.b_id WHERE a.a_id = ? ORDER BY p.surnom ASC"
  ).bind(moi.id).all();
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length && i < 80; i++) {
    out.push({ id: rows[i].id, surnom: rows[i].surnom, code: rows[i].code });
  }
  return json({ amis: out }, 200, origin);
}

async function retirerAmi(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, autre;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  autre = String(corps.id || "");
  if (!autre || autre.length > 80) return json({ erreur: "ami invalide" }, 400, origin);
  if (!(await sontAmis(env, moi.id, autre))) return json({ erreur: "pas ami" }, 404, origin);
  await env.DB.prepare("DELETE FROM amities WHERE (a_id = ? AND b_id = ?) OR (a_id = ? AND b_id = ?)").bind(moi.id, autre, autre, moi.id).run();
  return json({ ok: true }, 200, origin);
}

function entierBorne(value, max) {
  var n = typeof value === "number" ? value : parseInt(String(value || "0"), 10);
  if (!isFinite(n)) return 0;
  n = Math.floor(n);
  if (n < 0) n = 0;
  if (n > max) n = max;
  return n;
}

async function envoyerDefi(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, jour, deja, points, noms, erreurs;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (corps.jour != null || corps.date != null) return json({ erreur: "champ refuse" }, 400, origin);
  jour = jourEst();
  deja = await env.DB.prepare("SELECT points FROM resultats WHERE profil_id = ? AND jour = ?").bind(moi.id, jour).first();
  if (deja) return json({ erreur: "deja envoye", points: deja.points }, 409, origin);
  points = entierBorne(corps.points, POINTS_MAX);
  noms = entierBorne(corps.noms, 10);
  erreurs = entierBorne(corps.erreurs, 20);
  await env.DB.prepare(
    "INSERT INTO resultats (profil_id, jour, points, noms, erreurs) VALUES (?, ?, ?, ?, ?)"
  ).bind(moi.id, jour, points, noms, erreurs).run();
  return json({ ok: true, jour: jour, points: points }, 201, origin);
}

async function idsVisibles(env, moiId) {
  var rows = await env.DB.prepare("SELECT b_id FROM amities WHERE a_id = ?").bind(moiId).all();
  var ids = [moiId];
  var i;
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length; i++) ids.push(rows[i].b_id);
  return ids;
}

function placeholders(n) {
  var i, out = [];
  for (i = 0; i < n; i++) out.push("?");
  return out.join(", ");
}

async function classement(request, env, origin, periode) {
  var moi = await profilAuth(env, request);
  var ids, jour, debut, sql, args, rows, i, out = [];
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  ids = await idsVisibles(env, moi.id);
  jour = jourEst();
  if (periode === "semaine") {
    debut = debutSemaine(jour);
    sql = "SELECT p.id AS id, p.surnom AS surnom, SUM(r.points) AS points FROM resultats r JOIN profils p ON p.id = r.profil_id WHERE r.jour >= ? AND r.jour <= ? AND r.profil_id IN (" + placeholders(ids.length) + ") GROUP BY p.id, p.surnom ORDER BY points DESC, p.surnom ASC";
    args = [debut, jour].concat(ids);
  } else {
    sql = "SELECT p.id AS id, p.surnom AS surnom, r.points AS points FROM resultats r JOIN profils p ON p.id = r.profil_id WHERE r.jour = ? AND r.profil_id IN (" + placeholders(ids.length) + ") ORDER BY r.points DESC, p.surnom ASC";
    args = [jour].concat(ids);
  }
  var stmt = env.DB.prepare(sql);
  stmt = stmt.bind.apply(stmt, args);
  rows = await stmt.all();
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length && i < 80; i++) {
    out.push({
      id: rows[i].id,
      surnom: rows[i].surnom,
      points: rows[i].points,
      moi: rows[i].id === moi.id
    });
  }
  return json({ periode: periode === "semaine" ? "semaine" : "jour", jour: jour, classement: out }, 200, origin);
}

async function supprimerProfil(request, env, origin) {
  var moi = await profilAuth(env, request);
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  await env.DB.prepare("DELETE FROM resultats WHERE profil_id = ?").bind(moi.id).run();
  await env.DB.prepare("DELETE FROM amities WHERE a_id = ? OR b_id = ?").bind(moi.id, moi.id).run();
  await env.DB.prepare("DELETE FROM demandes WHERE de_id = ? OR vers_id = ?").bind(moi.id, moi.id).run();
  await supprimerLiaisonsProfil(env, moi.id);
  await env.DB.prepare("DELETE FROM profils WHERE id = ?").bind(moi.id).run();
  return json({ ok: true }, 200, origin);
}

export async function handleRequest(request, env) {
  var url = new URL(request.url);
  var origin = request.headers.get("Origin") || "";
  var path = url.pathname;
  if (request.method === "OPTIONS") return preflight(request);
  if (!estNavigationAuth(path, request.method) && origin && !autoriserOrigine(origin)) {
    return json({ erreur: "origine refusee" }, 403, origin);
  }
  if (!env || !env.DB) return json({ erreur: "base absente" }, 503, origin);
  try {
    if (path === "/v1/sante" && request.method === "GET") return json({ ok: true }, 200, origin);
    if (path === "/v1/profil" && request.method === "POST") return creerProfil(request, env, origin);
    if (path === "/v1/profil" && request.method === "GET") return lireProfil(request, env, origin);
    if ((path === "/v1/profil" && request.method === "PATCH") || (path === "/v1/profil/surnom" && request.method === "POST")) {
      return changerSurnom(request, env, origin);
    }
    if (path === "/v1/profil" && request.method === "DELETE") return supprimerProfil(request, env, origin);
    if (path === "/v1/demandes" && request.method === "POST") return demanderAmi(request, env, origin);
    if (path === "/v1/demandes" && request.method === "GET") return listerDemandes(request, env, origin);
    if (path === "/v1/demandes/accepter" && request.method === "POST") return repondreDemande(request, env, origin, true);
    if (path === "/v1/demandes/refuser" && request.method === "POST") return repondreDemande(request, env, origin, false);
    if (path === "/v1/amis" && request.method === "GET") return listerAmis(request, env, origin);
    if (path === "/v1/amis/retirer" && request.method === "POST") return retirerAmi(request, env, origin);
    if (path === "/v1/defi" && request.method === "POST") return envoyerDefi(request, env, origin);
    if (path === "/v1/classement/jour" && request.method === "GET") return classement(request, env, origin, "jour");
    if (path === "/v1/classement/semaine" && request.method === "GET") return classement(request, env, origin, "semaine");
    if (path === "/v1/auth" && request.method === "GET") return lireLiaisonsRoute(request, env, origin, profilAuth, json);
    if (path === "/v1/auth/facebook/suppression" && request.method === "POST") {
      return suppressionFacebook(request, env, json, jourEst);
    }
    if (path === "/v1/auth/suppression" && request.method === "GET") {
      return statutSuppression(request, env, origin, json);
    }
    var authMatch = /^\/v1\/auth\/([^/]+)(?:\/(debut|retour))?$/.exec(path);
    if (authMatch) {
      var fournisseur = fournisseurValide(authMatch[1]);
      var action = authMatch[2] || "";
      if (!fournisseur) return json({ erreur: "fournisseur inconnu" }, 404, origin);
      if (action === "debut" && request.method === "POST") {
        return creerTicket(request, env, origin, fournisseur, profilAuth, json, jourEst);
      }
      if (action === "debut" && request.method === "GET") return debutOauth(request, env, fournisseur, json, jourEst);
      if (action === "retour" && request.method === "GET") return retourOauth(request, env, fournisseur, jourEst);
      if (!action && request.method === "DELETE") {
        return delierRoute(request, env, origin, fournisseur, profilAuth, json);
      }
    }
    return json({ erreur: "route inconnue" }, 404, origin);
  } catch (error) {
    return json({ erreur: "erreur interne" }, 500, origin);
  }
}

export default {
  fetch: function (request, env) {
    return handleRequest(request, env);
  }
};

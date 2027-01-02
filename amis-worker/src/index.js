/* Worker des amis et du classement du défi du jour.
   Séparé du relais jeu-des-noms-relais. D1 + Durable Objects SQLite, forfait gratuit. */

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
import {
  SallePartie,
  modeSalleOk,
  salleIdValide,
  PRESENCE_EXPIRE_MS
} from "./salle.js";
import {
  ORIGINES,
  FUSEAU,
  ALPHABET_CODE,
  LIMITE_CORPS,
  LIMITE_SURNOM,
  LIMITE_CODE,
  PLAFOND_IP,
  PLAFOND_DEMANDES,
  PLAFOND_DEMANDES_IP,
  PLAFOND_SALLES_HEURE,
  POINTS_MAX,
  ANIMAUX,
  COULEURS
} from "./constantes.js";
import { routeCompte, PLAFOND_QR_SONDE } from "./comptes.js";
import { normaliserNom, routeVerifierNom } from "./noms.js";

export { SallePartie, normaliserNom, limiteNomsMemoire, compteurNomsMemoire };

export function autoriserOrigine(origin) {
  return ORIGINES.indexOf(origin) !== -1;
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

export function normaliserCodeAmi(code) {
  var text = String(code || "").toUpperCase().replace(/[\s-]+/g, "");
  if (ALPHABET_CODE.indexOf("O") === -1) text = text.replace(/O/g, "0");
  if (ALPHABET_CODE.indexOf("I") === -1) text = text.replace(/I/g, "1");
  return text;
}

export function codeAmiValide(code) {
  var text = normaliserCodeAmi(code);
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
  return animal.nom + " " + (animal.genre === "f" ? couleur.f : couleur.m);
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
  row = await env.DB.prepare("SELECT id, secret_hash, code, surnom, age_ok FROM profils WHERE id = ?").bind(auth.id).first();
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

function selIpPresent(env) {
  return !!(env && typeof env.SEL_IP === "string" && env.SEL_IP.length > 0);
}

function refusSel(origin) {
  return json({ erreur: "compteur indisponible" }, 503, origin);
}

async function hacherCompteur(env, jour, cle) {
  return sha256Hex(String(env.SEL_IP) + "\n" + String(jour) + "\n" + String(cle));
}

function jourMoins(jour, jours) {
  var parts = String(jour || "").split("-");
  var utc = Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return isoJourUtc(utc - jours * 86400000);
}

async function purgerCompteurs(env, jour) {
  var limite = jourMoins(jour, 2);
  await env.DB.prepare("DELETE FROM compteur_ip WHERE jour < ?").bind(limite).run();
  await env.DB.prepare("DELETE FROM compteur_ip WHERE length(ip) <> 64").run();
}

async function plafondCle(env, cle, jour, plafond) {
  var row = await env.DB.prepare(
    "INSERT INTO compteur_ip (ip, jour, n) VALUES (?, ?, 1) ON CONFLICT(ip, jour) DO UPDATE SET n = n + 1 RETURNING n"
  ).bind(cle, jour).first();
  var n = row && typeof row.n === "number" ? row.n : 0;
  return n > 0 && n <= plafond;
}

/* Limite de débit de /noms/verifier (Loi 25) : aucune écriture en D1, donc aucune
   empreinte d'IP gardée. On utilise la liaison Rate Limiting de Workers
   (LIMITE_NOMS), dont les compteurs restent en mémoire à la périphérie.
   Sans cette liaison (tests, développement local), repli en mémoire, par isolat.
   La clé (l'IP) ne sert qu'à compter pendant la fenêtre ; elle n'est jamais écrite. */
var LIMITE_NOMS_MEMOIRE = 60;
var FENETRE_NOMS_MEMOIRE_MS = 60000;
var compteurNomsMemoire = new Map();

function limiteNomsMemoire(ip, maintenant) {
  var t = typeof maintenant === "number" ? maintenant : Date.now();
  var cle = String(ip || "inconnue");
  /* Purge des entrées expirées à chaque appel : aucune IP gardée après sa fenêtre. */
  compteurNomsMemoire.forEach(function (v, k) {
    if (t - v.debut >= FENETRE_NOMS_MEMOIRE_MS) compteurNomsMemoire.delete(k);
  });
  var entree = compteurNomsMemoire.get(cle);
  if (!entree) {
    compteurNomsMemoire.set(cle, { debut: t, n: 1 });
    return true;
  }
  entree.n += 1;
  return entree.n <= LIMITE_NOMS_MEMOIRE;
}

async function limiteNoms(env, ip) {
  var liaison = env && env.LIMITE_NOMS;
  if (liaison && typeof liaison.limit === "function") {
    try {
      var res = await liaison.limit({ key: "noms:" + String(ip || "inconnue") });
      return !(res && res.success === false);
    } catch (error) {
      /* liaison en erreur : repli en mémoire, sans rien écrire */
    }
  }
  return limiteNomsMemoire(ip);
}

async function plafondIp(env, ip, jour) {
  var cle;
  if (!selIpPresent(env)) return null;
  await purgerCompteurs(env, jour);
  cle = await hacherCompteur(env, jour, "creation:" + ip);
  return plafondCle(env, cle, jour, PLAFOND_IP);
}

async function plafondCompte(env, ip, jour) {
  var cle;
  if (!selIpPresent(env)) return false;
  await purgerCompteurs(env, jour);
  cle = await hacherCompteur(env, jour, "compte:" + ip);
  return plafondCle(env, cle, jour, PLAFOND_IP);
}

async function plafondQrCreation(env, ip, jour) {
  var cle;
  if (!selIpPresent(env)) return false;
  await purgerCompteurs(env, jour);
  cle = await hacherCompteur(env, jour, "compte-qr-creation:" + ip);
  return plafondCle(env, cle, jour, 30);
}

async function plafondQr(env, ip, jour) {
  var cle;
  if (!selIpPresent(env)) return false;
  await purgerCompteurs(env, jour);
  cle = await hacherCompteur(env, jour, "compte-qr:" + ip);
  return plafondCle(env, cle, jour, PLAFOND_QR_SONDE);
}

async function plafondDemandes(env, profilId, ip, jour) {
  var cleIp, cleProfil, okIp, okProfil;
  if (!selIpPresent(env)) return null;
  await purgerCompteurs(env, jour);
  cleIp = await hacherCompteur(env, jour, "demande-ip:" + ip);
  cleProfil = await hacherCompteur(env, jour, "demande-profil:" + profilId);
  okIp = await plafondCle(env, cleIp, jour, PLAFOND_DEMANDES_IP);
  okProfil = await plafondCle(env, cleProfil, jour, PLAFOND_DEMANDES);
  return okIp && okProfil;
}

function ageAutorise(profil) {
  return !!(profil && profil.age_ok === 1);
}

function refusAge(origin) {
  return json({ erreur: "age" }, 403, origin);
}

async function plafondSalles(env, profilId) {
  var heure = Math.floor(Date.now() / 3600000);
  var row = await env.DB.prepare("SELECT n FROM compteur_salles WHERE profil_id = ? AND heure = ?").bind(profilId, heure).first();
  var n = row && typeof row.n === "number" ? row.n : 0;
  if (n >= PLAFOND_SALLES_HEURE) return false;
  if (row) {
    await env.DB.prepare("UPDATE compteur_salles SET n = n + 1 WHERE profil_id = ? AND heure = ?").bind(profilId, heure).run();
  } else {
    await env.DB.prepare("INSERT INTO compteur_salles (profil_id, heure, n) VALUES (?, ?, 1)").bind(profilId, heure).run();
  }
  return true;
}

async function confirmerAgeRoute(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (corps.anneeNaissance != null || corps.annee != null || corps.prenom != null) {
    return json({ erreur: "champ refuse" }, 400, origin);
  }
  if (corps.ageOk !== true) return json({ erreur: "age" }, 403, origin);
  await env.DB.prepare("UPDATE profils SET age_ok = 1 WHERE id = ?").bind(moi.id).run();
  return json({ ok: true, ageOk: true }, 200, origin);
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
  if (ok == null) return refusSel(origin);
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
  if (!ageAutorise(moi)) return refusAge(origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  jour = jourEst();
  var plafondOk = await plafondDemandes(env, moi.id, ipDe(request), jour);
  if (plafondOk == null) return refusSel(origin);
  if (!plafondOk) return json({ erreur: "plafond demandes" }, 429, origin);
  code = normaliserCodeAmi(corps.code);
  if (!codeAmiValide(code)) return json({ erreur: "code invalide" }, 400, origin);
  cible = await env.DB.prepare("SELECT id, surnom, code, age_ok FROM profils WHERE code = ?").bind(code).first();
  if (!cible) return json({ erreur: "code inconnu" }, 404, origin);
  if (!ageAutorise(cible)) return refusAge(origin);
  if (cible.id === moi.id) return json({ erreur: "soi-meme" }, 400, origin);
  if (await sontAmis(env, moi.id, cible.id)) return json({ erreur: "deja amis", ami: true }, 409, origin);
  inverse = await env.DB.prepare("SELECT id FROM demandes WHERE de_id = ? AND vers_id = ?").bind(cible.id, moi.id).first();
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
  if (!ageAutorise(moi)) return refusAge(origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (!corps.id || String(corps.id).length > 80) return json({ erreur: "demande invalide" }, 400, origin);
  demande = await env.DB.prepare("SELECT id, de_id, vers_id FROM demandes WHERE id = ?").bind(String(corps.id)).first();
  if (!demande || demande.vers_id !== moi.id) return json({ erreur: "demande inconnue" }, 404, origin);
  if (accepter) {
    var expediteur = await env.DB.prepare("SELECT id, age_ok FROM profils WHERE id = ?").bind(demande.de_id).first();
    if (!ageAutorise(expediteur)) return refusAge(origin);
  }
  jour = jourEst();
  if (accepter) await creerAmitie(env, demande.de_id, demande.vers_id, jour);
  await env.DB.prepare("DELETE FROM demandes WHERE id = ?").bind(demande.id).run();
  await env.DB.prepare("DELETE FROM demandes WHERE de_id = ? AND vers_id = ?").bind(demande.vers_id, demande.de_id).run();
  return json({ ok: true, accepte: !!accepter }, 200, origin);
}

function statutPresence(row, maintenant) {
  var vu, expire;
  if (!row || row.visible !== 1) return { statut: "hors-ligne", salle: "", mode: "", ouverte: false };
  vu = typeof row.vu_ms === "number" ? row.vu_ms : 0;
  expire = (typeof maintenant === "number" ? maintenant : Date.now()) - PRESENCE_EXPIRE_MS;
  if (vu < expire) return { statut: "hors-ligne", salle: "", mode: "", ouverte: false };
  if (row.ouverte === 1 && row.salle_id) {
    return { statut: "en-partie", salle: row.salle_id, mode: row.mode || "", ouverte: true };
  }
  return { statut: "en-ligne", salle: row.salle_id || "", mode: row.mode || "", ouverte: false };
}

async function lirePresenceIds(env, ids) {
  var map = {};
  var i, rows, stmt, args;
  if (!ids || !ids.length) return map;
  stmt = env.DB.prepare(
    "SELECT profil_id, vu_ms, visible, salle_id, ouverte, mode FROM presence WHERE profil_id IN (" + placeholders(ids.length) + ")"
  );
  args = ids.slice();
  stmt = stmt.bind.apply(stmt, args);
  rows = await stmt.all();
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length; i++) map[rows[i].profil_id] = rows[i];
  return map;
}

async function listerAmis(request, env, origin) {
  var moi = await profilAuth(env, request);
  var rows, i, out = [], ids = [], presence, maintenant, info;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  rows = await env.DB.prepare(
    "SELECT p.id AS id, p.surnom AS surnom, p.code AS code FROM amities a JOIN profils p ON p.id = a.b_id WHERE a.a_id = ? ORDER BY p.surnom ASC"
  ).bind(moi.id).all();
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length && i < 80; i++) ids.push(rows[i].id);
  presence = await lirePresenceIds(env, ids);
  maintenant = Date.now();
  for (i = 0; i < rows.length && i < 80; i++) {
    info = statutPresence(presence[rows[i].id], maintenant);
    out.push({
      id: rows[i].id,
      surnom: rows[i].surnom,
      code: rows[i].code,
      statut: info.statut,
      salle: info.salle,
      mode: info.mode,
      ouverte: info.ouverte
    });
  }
  return json({ amis: out }, 200, origin);
}

async function battrePresence(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, visible, salle, ouverte, mode, maintenant;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  if (!ageAutorise(moi)) return refusAge(origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (corps.voix != null || corps.position != null || corps.latitude != null || corps.longitude != null) {
    return json({ erreur: "champ refuse" }, 400, origin);
  }
  visible = corps.visible === true ? 1 : 0;
  salle = corps.salle && salleIdValide(corps.salle) ? String(corps.salle) : "";
  ouverte = corps.ouverte === true && salle ? 1 : 0;
  mode = modeSalleOk(corps.mode) ? String(corps.mode) : "";
  maintenant = Date.now();
  await env.DB.prepare(
    "INSERT INTO presence (profil_id, vu_ms, visible, salle_id, ouverte, mode) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(profil_id) DO UPDATE SET vu_ms = excluded.vu_ms, visible = excluded.visible, salle_id = excluded.salle_id, ouverte = excluded.ouverte, mode = excluded.mode"
  ).bind(moi.id, maintenant, visible, salle || null, ouverte, mode || null).run();
  var demandes = await env.DB.prepare(
    "SELECT d.id AS id, p.surnom AS surnom, p.code AS code FROM demandes d JOIN profils p ON p.id = d.de_id WHERE d.vers_id = ? ORDER BY d.cree_le ASC"
  ).bind(moi.id).all();
  var rows = demandes && demandes.results ? demandes.results : [];
  var out = [];
  var i;
  for (i = 0; i < rows.length && i < 50; i++) {
    out.push({ id: rows[i].id, surnom: rows[i].surnom, code: rows[i].code });
  }
  var amisRows = await env.DB.prepare(
    "SELECT p.id AS id, p.surnom AS surnom, p.code AS code FROM amities a JOIN profils p ON p.id = a.b_id WHERE a.a_id = ? ORDER BY p.surnom ASC"
  ).bind(moi.id).all();
  var amisListe = amisRows && amisRows.results ? amisRows.results : [];
  var amisOut = [];
  var ids = [];
  var presence;
  var info;
  for (i = 0; i < amisListe.length && i < 80; i++) ids.push(amisListe[i].id);
  presence = await lirePresenceIds(env, ids);
  for (i = 0; i < amisListe.length && i < 80; i++) {
    info = statutPresence(presence[amisListe[i].id], maintenant);
    amisOut.push({
      id: amisListe[i].id,
      surnom: amisListe[i].surnom,
      code: amisListe[i].code,
      statut: info.statut,
      salle: info.salle,
      mode: info.mode,
      ouverte: info.ouverte
    });
  }
  return json({ ok: true, vu: maintenant, expireMs: PRESENCE_EXPIRE_MS, demandes: out, amis: amisOut }, 200, origin);
}

async function lirePresenceAmis(request, env, origin) {
  var moi = await profilAuth(env, request);
  var ids, presence, maintenant, i, out = [], info, amis;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  amis = await env.DB.prepare("SELECT b_id FROM amities WHERE a_id = ?").bind(moi.id).all();
  amis = amis && amis.results ? amis.results : [];
  ids = [];
  for (i = 0; i < amis.length && i < 80; i++) ids.push(amis[i].b_id);
  presence = await lirePresenceIds(env, ids);
  maintenant = Date.now();
  for (i = 0; i < ids.length; i++) {
    info = statutPresence(presence[ids[i]], maintenant);
    out.push({ id: ids[i], statut: info.statut, salle: info.salle, mode: info.mode, ouverte: info.ouverte });
  }
  return json({ presence: out, expireMs: PRESENCE_EXPIRE_MS }, 200, origin);
}

function stubSalle(env, salleId) {
  if (!env || !env.SALLE || typeof env.SALLE.idFromName !== "function") return null;
  return env.SALLE.get(env.SALLE.idFromName(salleId));
}

async function amiDeHote(env, moiId, hoteId) {
  if (!moiId || !hoteId) return false;
  if (moiId === hoteId) return true;
  return sontAmis(env, moiId, hoteId);
}

async function creerSalle(request, env, origin) {
  var moi = await profilAuth(env, request);
  var corps, salle, stub, headers, fwd, res;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  if (!ageAutorise(moi)) return refusAge(origin);
  if (!env.SALLE) return json({ erreur: "salles indisponibles" }, 503, origin);
  corps = await lireCorps(request);
  if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (!modeSalleOk(corps.mode)) return json({ erreur: "mode incompatible" }, 400, origin);
  if (!(await plafondSalles(env, moi.id))) return json({ erreur: "plafond salles" }, 429, origin);
  salle = idAleatoire();
  stub = stubSalle(env, salle);
  if (!stub) return json({ erreur: "salles indisponibles" }, 503, origin);
  headers = new Headers(request.headers);
  headers.set("X-Profil-Id", moi.id);
  headers.set("X-Profil-Surnom", moi.surnom || "");
  headers.set("X-Ami-Hote", "1");
  headers.set("Content-Type", "application/json");
  fwd = new Request("https://salle/v1/salle/" + salle, {
    method: "POST",
    headers: headers,
    body: JSON.stringify({ type: "creer", salle: salle, mode: corps.mode, ouverte: corps.ouverte !== false })
  });
  res = await stub.fetch(fwd);
  if (res.status < 300) {
    await env.DB.prepare(
      "INSERT INTO presence (profil_id, vu_ms, visible, salle_id, ouverte, mode) VALUES (?, ?, 0, ?, ?, ?) ON CONFLICT(profil_id) DO UPDATE SET vu_ms = excluded.vu_ms, salle_id = excluded.salle_id, ouverte = excluded.ouverte, mode = excluded.mode"
    ).bind(moi.id, Date.now(), salle, corps.ouverte === false ? 0 : 1, corps.mode).run();
  }
  return res;
}

async function lireHoteSalle(env, salleId) {
  var stub = stubSalle(env, salleId);
  var res, data;
  if (!stub) return null;
  res = await stub.fetch(new Request("https://salle/v1/salle/" + salleId, {
    method: "GET",
    headers: { "X-Profil-Id": "interne", "X-Ami-Hote": "1" }
  }));
  try { data = await res.json(); } catch (error) { data = null; }
  return data && data.hote ? data : null;
}

async function relayerSalle(request, env, origin, salleId, actionForcee) {
  var moi = await profilAuth(env, request);
  var stub, snap, ami, headers, fwd, corps, method;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  if (!ageAutorise(moi)) return refusAge(origin);
  if (!salleIdValide(salleId)) return json({ erreur: "salle invalide" }, 400, origin);
  stub = stubSalle(env, salleId);
  if (!stub) return json({ erreur: "salles indisponibles" }, 503, origin);
  snap = await lireHoteSalle(env, salleId);
  if (!snap) return json({ erreur: "salle inconnue" }, 404, origin);
  ami = await amiDeHote(env, moi.id, snap.hote);
  if (!ami) return json({ erreur: "pas ami" }, 403, origin);
  headers = new Headers(request.headers);
  headers.set("X-Profil-Id", moi.id);
  headers.set("X-Profil-Surnom", moi.surnom || "");
  headers.set("X-Ami-Hote", ami ? "1" : "0");
  method = request.method;
  if (method === "GET") {
    fwd = new Request(request.url, { method: "GET", headers: headers });
    return stub.fetch(fwd);
  }
  corps = actionForcee || await lireCorps(request);
  if (corps && corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
  if (corps && corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
  if (corps && (corps.voix != null || corps.position != null)) return json({ erreur: "champ refuse" }, 400, origin);
  headers.set("Content-Type", "application/json");
  fwd = new Request("https://salle/v1/salle/" + salleId, {
    method: "POST",
    headers: headers,
    body: JSON.stringify(corps || {})
  });
  return stub.fetch(fwd);
}

async function ticketSalle(request, env, origin, salleId) {
  var moi = await profilAuth(env, request);
  var snap, ami, ticket, hash;
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  if (!ageAutorise(moi)) return refusAge(origin);
  if (!salleIdValide(salleId)) return json({ erreur: "salle invalide" }, 400, origin);
  snap = await lireHoteSalle(env, salleId);
  if (!snap) return json({ erreur: "salle inconnue" }, 404, origin);
  ami = await amiDeHote(env, moi.id, snap.hote);
  if (!ami) return json({ erreur: "pas ami" }, 403, origin);
  ticket = secretAleatoire();
  hash = await sha256Hex(ticket);
  await env.DB.prepare(
    "INSERT INTO tickets_salle (ticket_hash, profil_id, salle_id, cree_ms) VALUES (?, ?, ?, ?)"
  ).bind(hash, moi.id, salleId, Date.now()).run();
  return json({ ticket: ticket, salle: salleId }, 200, origin);
}

async function websocketSalle(request, env, origin, salleId) {
  var url = new URL(request.url);
  var ticket = url.searchParams.get("ticket") || "";
  var hash, row, moi, stub, ami, headers, fwd;
  if (!salleIdValide(salleId)) return json({ erreur: "salle invalide" }, 400, origin);
  if (!ticket || ticket.length < 16) return json({ erreur: "ticket" }, 401, origin);
  hash = await sha256Hex(ticket);
  row = await env.DB.prepare("SELECT ticket_hash, profil_id, salle_id, cree_ms FROM tickets_salle WHERE ticket_hash = ?").bind(hash).first();
  if (!row || row.salle_id !== salleId) return json({ erreur: "ticket" }, 401, origin);
  if (Date.now() - row.cree_ms > 60000) {
    await env.DB.prepare("DELETE FROM tickets_salle WHERE ticket_hash = ?").bind(hash).run();
    return json({ erreur: "ticket expire" }, 401, origin);
  }
  await env.DB.prepare("DELETE FROM tickets_salle WHERE ticket_hash = ?").bind(hash).run();
  moi = await env.DB.prepare("SELECT id, surnom, age_ok FROM profils WHERE id = ?").bind(row.profil_id).first();
  if (!moi) return json({ erreur: "auth" }, 401, origin);
  if (!ageAutorise(moi)) return refusAge(origin);
  stub = stubSalle(env, salleId);
  if (!stub) return json({ erreur: "salles indisponibles" }, 503, origin);
  var snap = await lireHoteSalle(env, salleId);
  if (!snap) return json({ erreur: "salle inconnue" }, 404, origin);
  ami = await amiDeHote(env, moi.id, snap.hote);
  if (!ami) return json({ erreur: "pas ami" }, 403, origin);
  headers = new Headers(request.headers);
  headers.set("X-Profil-Id", moi.id);
  headers.set("X-Profil-Surnom", moi.surnom || "");
  headers.set("X-Ami-Hote", "1");
  fwd = new Request(request.url, { method: "GET", headers: headers });
  return stub.fetch(fwd);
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
  await env.DB.prepare("DELETE FROM presence WHERE profil_id = ?").bind(moi.id).run();
  await env.DB.prepare("DELETE FROM tickets_salle WHERE profil_id = ?").bind(moi.id).run();
  await env.DB.prepare("DELETE FROM compteur_salles WHERE profil_id = ?").bind(moi.id).run();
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
    var salleWs = /^\/v1\/salle\/([^/]+)\/ws$/.exec(path);
    if (salleWs && request.headers.get("Upgrade") === "websocket") {
      return await websocketSalle(request, env, origin, salleWs[1]);
    }
    if (path === "/v1/sante" && request.method === "GET") return json({ ok: true }, 200, origin);
    if (path === "/noms/verifier" && (request.method === "POST" || request.method === "GET")) {
      return await routeVerifierNom(request, env, origin, {
        json: json,
        ipDe: ipDe,
        limiteNoms: limiteNoms
      });
    }
    if (path === "/compte" || path.indexOf("/compte/") === 0) {
      var reponseCompte = await routeCompte(request, env, origin, path, {
        json: json,
        jourEst: jourEst,
        ipDe: ipDe,
        selIpPresent: selIpPresent,
        refusSel: refusSel,
        plafondCompte: plafondCompte,
        plafondQrCreation: plafondQrCreation,
        plafondQr: plafondQr
      });
      if (reponseCompte) return await reponseCompte;
    }
    if (path === "/v1/profil" && request.method === "POST") return await creerProfil(request, env, origin);
    if (path === "/v1/profil" && request.method === "GET") return await lireProfil(request, env, origin);
    if (path === "/v1/profil/age" && request.method === "POST") return await confirmerAgeRoute(request, env, origin);
    if ((path === "/v1/profil" && request.method === "PATCH") || (path === "/v1/profil/surnom" && request.method === "POST")) {
      return await changerSurnom(request, env, origin);
    }
    if (path === "/v1/profil" && request.method === "DELETE") return await supprimerProfil(request, env, origin);
    if (path === "/v1/demandes" && request.method === "POST") return await demanderAmi(request, env, origin);
    if (path === "/v1/demandes" && request.method === "GET") return await listerDemandes(request, env, origin);
    if (path === "/v1/demandes/accepter" && request.method === "POST") return await repondreDemande(request, env, origin, true);
    if (path === "/v1/demandes/refuser" && request.method === "POST") return await repondreDemande(request, env, origin, false);
    if (path === "/v1/amis" && request.method === "GET") return await listerAmis(request, env, origin);
    if (path === "/v1/amis/retirer" && request.method === "POST") return await retirerAmi(request, env, origin);
    if (path === "/v1/presence" && request.method === "POST") return await battrePresence(request, env, origin);
    if (path === "/v1/presence" && request.method === "GET") return await lirePresenceAmis(request, env, origin);
    if (path === "/v1/salle" && request.method === "POST") return await creerSalle(request, env, origin);
    var salleMatch = /^\/v1\/salle\/([^/]+)(?:\/(rejoindre|nom|etat|retirer|ouvrir|fermer|ticket|connecter|deconnecter|arbitrage|depuis))?$/.exec(path);
    if (salleMatch) {
      var salleId = salleMatch[1];
      var salleAction = salleMatch[2] || "";
      if (!salleAction && request.method === "GET") return await relayerSalle(request, env, origin, salleId);
      if (salleAction === "depuis" && request.method === "GET") return await relayerSalle(request, env, origin, salleId);
      if (salleAction === "ticket" && request.method === "POST") return await ticketSalle(request, env, origin, salleId);
      if (salleAction === "rejoindre" && request.method === "POST") return await relayerSalle(request, env, origin, salleId, { type: "rejoindre" });
      if (salleAction === "connecter" && request.method === "POST") return await relayerSalle(request, env, origin, salleId, { type: "connecter" });
      if (salleAction === "deconnecter" && request.method === "POST") return await relayerSalle(request, env, origin, salleId, { type: "deconnecter" });
      if (salleAction === "nom" && request.method === "POST") {
        var corpsNom = await lireCorps(request);
        if (corpsNom.trop) return json({ erreur: "corps trop grand" }, 413, origin);
        if (corpsNom.invalide) return json({ erreur: "json invalide" }, 400, origin);
        return await relayerSalle(request, env, origin, salleId, {
          type: "nom",
          nom: corpsNom.nom,
          points: corpsNom.points,
          accepteLocal: corpsNom.accepteLocal
        });
      }
      if (salleAction === "etat" && request.method === "POST") {
        var corpsEtat = await lireCorps(request);
        if (corpsEtat.trop) return json({ erreur: "corps trop grand" }, 413, origin);
        if (corpsEtat.invalide) return json({ erreur: "json invalide" }, 400, origin);
        return await relayerSalle(request, env, origin, salleId, { type: "etat", etat: corpsEtat.etat || corpsEtat });
      }
      if (salleAction === "arbitrage" && request.method === "POST") {
        var corpsArb = await lireCorps(request);
        if (corpsArb.trop) return json({ erreur: "corps trop grand" }, 413, origin);
        if (corpsArb.invalide) return json({ erreur: "json invalide" }, 400, origin);
        return await relayerSalle(request, env, origin, salleId, {
          type: "arbitrage",
          accepte: corpsArb.accepte === true,
          nom: corpsArb.nom,
          etat: corpsArb.etat
        });
      }
      if (salleAction === "retirer" && request.method === "POST") {
        var corpsRet = await lireCorps(request);
        if (corpsRet.trop) return json({ erreur: "corps trop grand" }, 413, origin);
        if (corpsRet.invalide) return json({ erreur: "json invalide" }, 400, origin);
        return await relayerSalle(request, env, origin, salleId, { type: "retirer", id: corpsRet.id });
      }
      if (salleAction === "ouvrir" && request.method === "POST") {
        var corpsOuv = await lireCorps(request);
        if (corpsOuv.trop) return json({ erreur: "corps trop grand" }, 413, origin);
        if (corpsOuv.invalide) return json({ erreur: "json invalide" }, 400, origin);
        return await relayerSalle(request, env, origin, salleId, { type: "ouvrir", ouverte: corpsOuv.ouverte !== false });
      }
      if (salleAction === "fermer" && request.method === "POST") return await relayerSalle(request, env, origin, salleId, { type: "fermer" });
    }
    if (path === "/v1/defi" && request.method === "POST") return await envoyerDefi(request, env, origin);
    if (path === "/v1/classement/jour" && request.method === "GET") return await classement(request, env, origin, "jour");
    if (path === "/v1/classement/semaine" && request.method === "GET") return await classement(request, env, origin, "semaine");
    if (path === "/v1/auth" && request.method === "GET") return await lireLiaisonsRoute(request, env, origin, profilAuth, json);
    if (path === "/v1/auth/facebook/suppression" && request.method === "POST") {
      return await suppressionFacebook(request, env, json, jourEst);
    }
    if (path === "/v1/auth/suppression" && request.method === "GET") {
      return await statutSuppression(request, env, origin, json);
    }
    var authMatch = /^\/v1\/auth\/([^/]+)(?:\/(debut|retour))?$/.exec(path);
    if (authMatch) {
      var fournisseur = fournisseurValide(authMatch[1]);
      var action = authMatch[2] || "";
      if (!fournisseur) return json({ erreur: "fournisseur inconnu" }, 404, origin);
      if (action === "debut" && request.method === "POST") {
        return await creerTicket(request, env, origin, fournisseur, profilAuth, json, jourEst);
      }
      if (action === "debut" && request.method === "GET") return await debutOauth(request, env, fournisseur, json, jourEst);
      if (action === "retour" && request.method === "GET") return await retourOauth(request, env, fournisseur, jourEst);
      if (!action && request.method === "DELETE") {
        return await delierRoute(request, env, origin, fournisseur, profilAuth, json);
      }
    }
    return json({ erreur: "route inconnue" }, 404, origin);
  } catch (error) {
    var messageErreur = String((error && error.message) || error || "");
    if (/limit|exceeded/i.test(messageErreur)) {
      var reponseQuota = json({ erreur: "service temporairement indisponible", code: "d1_quota" }, 503, origin);
      reponseQuota.headers.set("Retry-After", String(secondesAvantMinuitUtc(Date.now())));
      return reponseQuota;
    }
    return json({ erreur: "erreur interne" }, 500, origin);
  }
}

/* Secondes avant le prochain 00:00 UTC (remise à zéro des limites quotidiennes D1). */
function secondesAvantMinuitUtc(maintenant) {
  var t = typeof maintenant === "number" ? maintenant : Date.now();
  var jour = 86400000;
  return Math.max(1, Math.ceil((jour - (t % jour)) / 1000));
}

export default {
  fetch: function (request, env) {
    return handleRequest(request, env);
  }
};

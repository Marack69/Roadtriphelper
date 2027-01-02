/* Comptes KeKun. Google vérifie un jeton d'identité. X et Apple sont prévus, désactivés.
   Aucun nom Google, aucune photo, aucun courriel envoyé. */

import { ALPHABET_CODE } from "./constantes.js";

export var GOOGLE_CERTS = "https://www.googleapis.com/oauth2/v3/certs";
export var GOOGLE_CLIENT_ID_DEFAUT = "922092993365-n1tiuf54vbv0cnjbsevugeh8of5rur3m.apps.googleusercontent.com";
export var MARGE_SEC = 60;
export var SESSION_JOURS = 90;
export var QR_DUREE_MS = 300 * 1000;
export var LIMITE_JETON = 8192;
export var PLAFOND_QR_SONDE = 180;

export var fournisseurs = {
  google: { actif: true },
  x: { actif: false },
  apple: { actif: false }
};

var cacheCerts = { expire: 0, cles: null };

function maintenant(env) {
  if (env && typeof env.MAINTENANT === "number") return env.MAINTENANT;
  return Date.now();
}

function octets(n) {
  var buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return buf;
}

function b64url(buf) {
  var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  var i, bin = "";
  for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlDecode(texte) {
  var raw = String(texte || "").replace(/-/g, "+").replace(/_/g, "/");
  var pad = raw.length % 4;
  var bin, i, out;
  if (pad) raw += "====".slice(pad);
  bin = atob(raw);
  out = new Uint8Array(bin.length);
  for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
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

async function sha256Hex(texte) {
  var data = new TextEncoder().encode(String(texte || ""));
  var hash = await crypto.subtle.digest("SHA-256", data);
  var bytes = new Uint8Array(hash);
  var i, hex = "";
  for (i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
  return hex;
}

function idAleatoire() {
  return b64url(octets(16));
}

function sessionAleatoire() {
  return b64url(octets(32));
}

function codeQr() {
  return b64url(octets(16));
}

function codeCourt() {
  var buf = octets(4);
  var i, out = "";
  for (i = 0; i < 4; i++) out += ALPHABET_CODE.charAt(buf[i] % ALPHABET_CODE.length);
  return out;
}

export function masquerCourriel(courriel) {
  var texte = String(courriel || "");
  var at = texte.indexOf("@");
  var local, domaine;
  if (at < 1) return "***";
  local = texte.slice(0, at);
  domaine = texte.slice(at + 1);
  return local.charAt(0) + "***@" + domaine;
}

function clientId(env) {
  if (env && env.GOOGLE_CLIENT_ID) return String(env.GOOGLE_CLIENT_ID);
  return GOOGLE_CLIENT_ID_DEFAUT;
}

function fetchDe(env) {
  if (env && typeof env.FETCH === "function") return env.FETCH;
  return fetch;
}

function maxAge(cacheControl) {
  var match = /(?:^|,)\s*max-age=(\d+)/i.exec(String(cacheControl || ""));
  if (!match) return 3600;
  return Math.max(60, Number(match[1]));
}

async function clesGoogle(env) {
  var now = maintenant(env);
  var res, data;
  if (env && env.GOOGLE_JWKS && env.GOOGLE_JWKS.keys) return env.GOOGLE_JWKS.keys;
  if (cacheCerts.cles && cacheCerts.expire > now) return cacheCerts.cles;
  res = await fetchDe(env)(GOOGLE_CERTS);
  if (!res || !res.ok) throw new Error("certs");
  data = await res.json();
  cacheCerts = {
    cles: data && data.keys ? data.keys : [],
    expire: now + maxAge(res.headers && res.headers.get ? res.headers.get("Cache-Control") : "") * 1000
  };
  return cacheCerts.cles;
}

function trouverCle(cles, kid) {
  var i;
  for (i = 0; i < cles.length; i++) {
    if (cles[i] && cles[i].kid === kid && cles[i].kty === "RSA") return cles[i];
  }
  return null;
}

export async function verifierJetonGoogle(credential, env) {
  var parts = String(credential || "").split(".");
  var header, payload, cle, key, ok, now, aud;
  if (parts.length !== 3) return { ok: false, erreur: "jeton_invalide" };
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  } catch (error) {
    return { ok: false, erreur: "jeton_invalide" };
  }
  if (!header || header.alg !== "RS256" || !header.kid) return { ok: false, erreur: "jeton_invalide" };
  try {
    cle = trouverCle(await clesGoogle(env), header.kid);
    if (!cle) return { ok: false, erreur: "jeton_invalide" };
    key = await crypto.subtle.importKey(
      "jwk",
      { kty: "RSA", n: cle.n, e: cle.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlDecode(parts[2]),
      new TextEncoder().encode(parts[0] + "." + parts[1])
    );
  } catch (error) {
    return { ok: false, erreur: "jeton_invalide" };
  }
  if (!ok) return { ok: false, erreur: "jeton_invalide" };
  aud = payload && payload.aud;
  if (aud !== clientId(env)) return { ok: false, erreur: "aud" };
  if (payload.iss !== "accounts.google.com" && payload.iss !== "https://accounts.google.com") {
    return { ok: false, erreur: "iss" };
  }
  now = Math.floor(maintenant(env) / 1000);
  if (typeof payload.exp !== "number" || typeof payload.iat !== "number") return { ok: false, erreur: "dates" };
  if (payload.exp < now - MARGE_SEC) return { ok: false, erreur: "expire" };
  if (payload.iat > now + MARGE_SEC) return { ok: false, erreur: "iat" };
  if (payload.email_verified !== true) return { ok: false, erreur: "email_non_verifie" };
  if (!payload.sub || !payload.email) return { ok: false, erreur: "jeton_invalide" };
  return { ok: true, sujet: String(payload.sub), courriel: String(payload.email).slice(0, 120) };
}

function iso(ms) {
  return new Date(ms).toISOString();
}

async function creerSession(env, compteId) {
  var jeton = sessionAleatoire();
  var now = maintenant(env);
  var expire = now + SESSION_JOURS * 86400000;
  await env.DB.prepare(
    "INSERT INTO sessions (jeton_hash, compte_id, cree_le, expire_le, derniere_utilisation) VALUES (?, ?, ?, ?, ?)"
  ).bind(await sha256Hex(jeton), compteId, iso(now), iso(expire), iso(now)).run();
  return jeton;
}

function lireBearer(request) {
  var raw = request.headers.get("Authorization") || "";
  var match = /^Bearer\s+(\S+)$/.exec(raw);
  if (!match || match[1].length < 16 || match[1].length > 128) return "";
  return match[1];
}

async function compteDeSession(env, request) {
  var jeton = lireBearer(request);
  var hash, row, now;
  if (!jeton) return null;
  hash = await sha256Hex(jeton);
  row = await env.DB.prepare(
    "SELECT sessions.compte_id AS id, sessions.expire_le AS expire_le, comptes.courriel AS courriel, comptes.profil_ami_id AS profil_ami_id FROM sessions JOIN comptes ON comptes.id = sessions.compte_id WHERE sessions.jeton_hash = ?"
  ).bind(hash).first();
  if (!row) return null;
  now = maintenant(env);
  if (Date.parse(row.expire_le) <= now) {
    await env.DB.prepare("DELETE FROM sessions WHERE jeton_hash = ?").bind(hash).run();
    return null;
  }
  await env.DB.prepare("UPDATE sessions SET derniere_utilisation = ? WHERE jeton_hash = ?").bind(iso(now), hash).run();
  row.jeton_hash = hash;
  return row;
}

function vueCompte(row) {
  return {
    id: row.id,
    courriel_masque: masquerCourriel(row.courriel),
    profil_ami_lie: !!row.profil_ami_id
  };
}

async function lireJson(request, limite) {
  var texte, data;
  texte = await request.text();
  if (texte.length > limite) return { trop: true };
  if (!texte) return {};
  try { data = JSON.parse(texte); } catch (error) { return { invalide: true }; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { invalide: true };
  return data;
}

export async function routeCompte(request, env, origin, path, aides) {
  var json = aides.json;
  var jour = aides.jourEst();
  var ip = aides.ipDe(request);
  var corps, verif, compte, session, row, now, code, court, qr, ami, hashPreuve;

  if (path === "/compte/x" || path === "/compte/apple") {
    return json({ erreur: "fournisseur_desactive" }, 501, origin);
  }

  if (path === "/compte/google" && request.method === "POST") {
    if (!fournisseurs.google.actif) return json({ erreur: "fournisseur_desactive" }, 501, origin);
    corps = await lireJson(request, LIMITE_JETON);
    if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
    if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
    if (!aides.selIpPresent(env)) return aides.refusSel(origin);
    if (!(await aides.plafondCompte(env, ip, jour))) return json({ erreur: "plafond atteint" }, 429, origin);
    verif = await verifierJetonGoogle(corps.credential, env);
    if (!verif.ok) return json({ erreur: verif.erreur }, 401, origin);
    row = await env.DB.prepare(
      "SELECT id, courriel, profil_ami_id FROM comptes WHERE fournisseur = ? AND sujet = ?"
    ).bind("google", verif.sujet).first();
    if (!row) {
      compte = { id: idAleatoire(), courriel: verif.courriel, profil_ami_id: null };
      await env.DB.prepare(
        "INSERT INTO comptes (id, fournisseur, sujet, courriel, cree_le, profil_ami_id) VALUES (?, ?, ?, ?, ?, NULL)"
      ).bind(compte.id, "google", verif.sujet, verif.courriel, jour).run();
    } else {
      compte = row;
      if (row.courriel !== verif.courriel) {
        await env.DB.prepare("UPDATE comptes SET courriel = ? WHERE id = ?").bind(verif.courriel, row.id).run();
        compte.courriel = verif.courriel;
      }
    }
    session = await creerSession(env, compte.id);
    return json({ session: session, compte: vueCompte(compte) }, 200, origin);
  }

  if (path === "/compte/moi" && request.method === "GET") {
    compte = await compteDeSession(env, request);
    if (!compte) return json({ erreur: "session" }, 401, origin);
    return json({ compte: vueCompte(compte) }, 200, origin);
  }

  if (path === "/compte/deconnexion" && request.method === "POST") {
    compte = await compteDeSession(env, request);
    if (!compte) return json({ erreur: "session" }, 401, origin);
    await env.DB.prepare("DELETE FROM sessions WHERE jeton_hash = ?").bind(compte.jeton_hash).run();
    return json({ ok: true }, 200, origin);
  }

  if (path === "/compte" && request.method === "DELETE") {
    compte = await compteDeSession(env, request);
    if (!compte) return json({ erreur: "session" }, 401, origin);
    await env.DB.prepare("DELETE FROM sessions WHERE compte_id = ?").bind(compte.id).run();
    await env.DB.prepare("DELETE FROM connexions_qr WHERE compte_id = ?").bind(compte.id).run();
    await env.DB.prepare("DELETE FROM comptes WHERE id = ?").bind(compte.id).run();
    return json({ ok: true }, 200, origin);
  }

  if (path === "/compte/lier-profil-ami" && request.method === "POST") {
    compte = await compteDeSession(env, request);
    if (!compte) return json({ erreur: "session" }, 401, origin);
    corps = await lireJson(request, 2048);
    if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
    if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
    ami = await env.DB.prepare("SELECT id, secret_hash FROM profils WHERE code = ?").bind(String(corps.code_ami || "").toUpperCase()).first();
    if (!ami) return json({ erreur: "profil" }, 404, origin);
    hashPreuve = await sha256Hex(String(corps.preuve || ""));
    if (!egalHex(hashPreuve, ami.secret_hash)) return json({ erreur: "preuve" }, 403, origin);
    await env.DB.prepare("UPDATE comptes SET profil_ami_id = ? WHERE id = ?").bind(ami.id, compte.id).run();
    return json({ ok: true, profil_ami_lie: true }, 200, origin);
  }

  if (path === "/compte/qr" && request.method === "POST") {
    if (!aides.selIpPresent(env)) return aides.refusSel(origin);
    if (!(await aides.plafondQrCreation(env, ip, jour))) return json({ erreur: "plafond atteint" }, 429, origin);
    now = maintenant(env);
    code = codeQr();
    court = codeCourt();
    await env.DB.prepare(
      "INSERT INTO connexions_qr (code, code_court, etat, cree_ms, expire_ms, compte_id, session_remise, echecs_code) VALUES (?, ?, ?, ?, ?, NULL, 0, 0)"
    ).bind(code, court, "en_attente", now, now + QR_DUREE_MS).run();
    return json({
      code: code,
      code_court: court,
      url: "https://kekun.ca/alpha/connexion/?qr=" + code,
      expire_dans: 300
    }, 200, origin);
  }

  var qrMatch = /^\/compte\/qr\/([A-Za-z0-9_-]+)(?:\/(approuver))?$/.exec(path);
  if (!qrMatch) return null;
  code = qrMatch[1];
  qr = await env.DB.prepare(
    "SELECT code, code_court, etat, expire_ms, compte_id, session_remise, echecs_code FROM connexions_qr WHERE code = ?"
  ).bind(code).first();
  now = maintenant(env);

  if (!qrMatch[2] && request.method === "GET") {
    if (!aides.selIpPresent(env)) return aides.refusSel(origin);
    if (!(await aides.plafondQr(env, ip, jour))) return json({ erreur: "plafond atteint" }, 429, origin);
    if (!qr || qr.expire_ms <= now || qr.session_remise) return json({ etat: "expire" }, 200, origin);
    if (qr.etat === "bloque") return json({ etat: "bloque" }, 200, origin);
    if (qr.etat !== "approuve") return json({ etat: "en_attente" }, 200, origin);
    var reserve = await env.DB.prepare(
      "UPDATE connexions_qr SET session_remise = 1 WHERE code = ? AND etat = 'approuve' AND session_remise = 0"
    ).bind(code).run();
    if (!reserve || !reserve.meta || reserve.meta.changes !== 1) return json({ etat: "expire" }, 200, origin);
    session = await creerSession(env, qr.compte_id);
    await env.DB.prepare("UPDATE connexions_qr SET etat = ? WHERE code = ?").bind("consomme", code).run();
    return json({ etat: "approuve", session: session }, 200, origin);
  }

  if (qrMatch[2] === "approuver" && request.method === "POST") {
    compte = await compteDeSession(env, request);
    if (!compte) return json({ erreur: "session" }, 401, origin);
    corps = await lireJson(request, 2048);
    if (corps.trop) return json({ erreur: "corps trop grand" }, 413, origin);
    if (corps.invalide) return json({ erreur: "json invalide" }, 400, origin);
    if (!qr || qr.expire_ms <= now) return json({ erreur: "expire" }, 410, origin);
    if (qr.etat === "bloque") return json({ erreur: "bloque" }, 403, origin);
    if (qr.etat !== "en_attente") return json({ erreur: "deja_utilise" }, 409, origin);
    if (String(corps.code_court || "").toUpperCase() !== qr.code_court) {
      var echecs = (qr.echecs_code || 0) + 1;
      if (echecs >= 5) {
        await env.DB.prepare("UPDATE connexions_qr SET echecs_code = ?, etat = ? WHERE code = ? AND etat = ?").bind(echecs, "bloque", code, "en_attente").run();
        return json({ erreur: "bloque" }, 403, origin);
      }
      await env.DB.prepare("UPDATE connexions_qr SET echecs_code = ? WHERE code = ? AND etat = ?").bind(echecs, code, "en_attente").run();
      return json({ erreur: "code_court" }, 403, origin);
    }
    await env.DB.prepare(
      "UPDATE connexions_qr SET etat = ?, compte_id = ? WHERE code = ? AND etat = ?"
    ).bind("approuve", compte.id, code, "en_attente").run();
    return json({ ok: true }, 200, origin);
  }

  return json({ erreur: "route inconnue" }, 404, origin);
}

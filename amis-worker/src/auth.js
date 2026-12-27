/* Liaison OAuth 2.0 (X avec PKCE, Facebook Login).
   Aucun jeton d'accès n'est conservé après la lecture du profil.
   Secrets : wrangler secret, jamais dans le code. */

export var JEU_URL = "https://marack69.github.io/Roadtriphelper/";
export var X_AUTHORIZE = "https://x.com/i/oauth2/authorize";
export var X_TOKEN = "https://api.x.com/2/oauth2/token";
export var X_ME = "https://api.x.com/2/users/me";
export var X_SCOPE = "users.read tweet.read";
export var FB_DIALOGUE = "https://www.facebook.com/v21.0/dialog/oauth";
export var FB_TOKEN = "https://graph.facebook.com/v21.0/oauth/access_token";
export var FB_ME = "https://graph.facebook.com/me?fields=id,name";
export var FB_SCOPE = "public_profile";
export var DUREE_ETAT_MS = 10 * 60 * 1000;
export var LIMITE_NOM = 80;

export function fournisseurValide(value) {
  var nom = String(value || "").toLowerCase();
  if (nom === "x" || nom === "facebook") return nom;
  return "";
}

export function secretsPresents(env, fournisseur) {
  env = env || {};
  if (fournisseur === "x") return !!(env.X_CLIENT_ID && env.X_CLIENT_SECRET);
  if (fournisseur === "facebook") return !!(env.FB_APP_ID && env.FB_APP_SECRET);
  return false;
}

export function urlJeu(params) {
  var url = new URL(JEU_URL);
  var key;
  params = params || {};
  for (key in params) {
    if (!Object.prototype.hasOwnProperty.call(params, key)) continue;
    if (params[key] == null || params[key] === "") continue;
    url.searchParams.set(key, String(params[key]));
  }
  return url.toString();
}

export function urlRetourWorker(request, fournisseur) {
  var origine = new URL(request.url).origin;
  return origine + "/v1/auth/" + fournisseur + "/retour";
}

function octetsAleatoires(n) {
  var buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return buf;
}

function hexDe(buf) {
  var i, hex = "";
  for (i = 0; i < buf.length; i++) hex += (buf[i] < 16 ? "0" : "") + buf[i].toString(16);
  return hex;
}

function b64url(buf) {
  var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  var i, bin = "";
  for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlTexte(texte) {
  return b64url(new TextEncoder().encode(String(texte || "")));
}

export function b64urlDecode(texte) {
  var raw = String(texte || "").replace(/-/g, "+").replace(/_/g, "/");
  var pad = raw.length % 4;
  var bin, i, out;
  if (pad) raw += "====".slice(pad);
  bin = atob(raw);
  out = new Uint8Array(bin.length);
  for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function codeVerificateur() {
  return b64url(octetsAleatoires(32));
}

export async function defiPkce(verificateur) {
  var data = new TextEncoder().encode(String(verificateur || ""));
  var hash = await crypto.subtle.digest("SHA-256", data);
  return b64url(hash);
}

export function etatAleatoire() {
  return hexDe(octetsAleatoires(24));
}

export function ticketAleatoire() {
  return hexDe(octetsAleatoires(24));
}

export function nettoyerNomAffiche(value) {
  var text = String(value == null ? "" : value);
  if (typeof text.normalize === "function") text = text.normalize("NFC");
  text = text.replace(/[\u0000-\u001f\u007f]/g, "");
  text = text.replace(/<[^>]*>/g, "");
  text = text.replace(/[<>&"'`\\]/g, "");
  text = text.replace(/\s+/g, " ").trim();
  if (text.length > LIMITE_NOM) text = text.slice(0, LIMITE_NOM).replace(/\s+$/g, "");
  return text;
}

export function nomAfficheX(profil) {
  var handle = profil && profil.username ? String(profil.username).replace(/^@/, "") : "";
  var nom = profil && profil.name ? String(profil.name) : "";
  if (handle) return nettoyerNomAffiche("@" + handle);
  return nettoyerNomAffiche(nom);
}

function fetchDe(env) {
  if (env && typeof env.FETCH === "function") return env.FETCH;
  return fetch;
}

function maintenantMs(env) {
  if (env && typeof env.MAINTENANT === "number") return env.MAINTENANT;
  return Date.now();
}

async function sha256Hex(texte) {
  var data = new TextEncoder().encode(String(texte || ""));
  var hash = await crypto.subtle.digest("SHA-256", data);
  return hexDe(new Uint8Array(hash));
}

function egalOctets(a, b) {
  var i, diff;
  if (!a || !b || a.length !== b.length) return false;
  diff = 0;
  for (i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacSha256(secret, message) {
  var key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(secret || "")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  var sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(message || "")));
  return new Uint8Array(sig);
}

export async function lireSignedRequest(signed, secret) {
  var parts, payload, sig, attendu, data;
  signed = String(signed || "");
  parts = signed.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  try {
    sig = b64urlDecode(parts[0]);
    payload = new TextDecoder().decode(b64urlDecode(parts[1]));
    data = JSON.parse(payload);
  } catch (error) {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  attendu = await hmacSha256(secret, parts[1]);
  if (!egalOctets(sig, attendu)) return null;
  return data;
}

export async function fabriquerSignedRequest(payload, secret) {
  var corps = b64urlTexte(JSON.stringify(payload || {}));
  var sig = await hmacSha256(secret, corps);
  return b64url(sig) + "." + corps;
}

async function purgerEtats(env) {
  var limite = maintenantMs(env) - DUREE_ETAT_MS;
  await env.DB.prepare("DELETE FROM oauth_etats WHERE cree_ms < ?").bind(limite).run();
  await env.DB.prepare("DELETE FROM oauth_tickets WHERE cree_ms < ?").bind(limite).run();
}

export async function listerLiaisons(env, profilId) {
  var rows = await env.DB.prepare(
    "SELECT fournisseur, externe_id, nom_affiche, lie_le FROM liaisons WHERE profil_id = ? ORDER BY fournisseur ASC"
  ).bind(profilId).all();
  var out = [];
  var i;
  rows = rows && rows.results ? rows.results : [];
  for (i = 0; i < rows.length; i++) {
    out.push({
      fournisseur: rows[i].fournisseur,
      nom: rows[i].nom_affiche,
      lieLe: rows[i].lie_le
    });
  }
  return out;
}

export async function supprimerLiaisonsProfil(env, profilId) {
  await env.DB.prepare("DELETE FROM liaisons WHERE profil_id = ?").bind(profilId).run();
  await env.DB.prepare("DELETE FROM oauth_etats WHERE profil_id = ?").bind(profilId).run();
  await env.DB.prepare("DELETE FROM oauth_tickets WHERE profil_id = ?").bind(profilId).run();
}

function jsonErreur(json, origin, message, status) {
  return json({ erreur: message }, status, origin);
}

function rediriger(url) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      "Cache-Control": "no-store"
    }
  });
}

function jourIso(env, jourEst) {
  return jourEst(maintenantMs(env));
}

export async function creerTicket(request, env, origin, fournisseur, profilAuth, json, jourEst) {
  var moi, ticket, hash;
  if (!secretsPresents(env, fournisseur)) return jsonErreur(json, origin, "liaison non configurée", 503);
  moi = await profilAuth(env, request);
  if (!moi) return jsonErreur(json, origin, "auth", 401);
  await purgerEtats(env);
  ticket = ticketAleatoire();
  hash = await sha256Hex(ticket);
  await env.DB.prepare(
    "INSERT INTO oauth_tickets (ticket_hash, fournisseur, profil_id, cree_ms) VALUES (?, ?, ?, ?)"
  ).bind(hash, fournisseur, moi.id, maintenantMs(env)).run();
  return json({
    url: new URL(request.url).origin + "/v1/auth/" + fournisseur + "/debut?ticket=" + ticket
  }, 200, origin);
}

export async function debutOauth(request, env, fournisseur, json, jourEst) {
  var url = new URL(request.url);
  var ticket = url.searchParams.get("ticket") || "";
  var hash, row, state, verificateur, defi, dest, retour;
  if (!secretsPresents(env, fournisseur)) {
    return json({ erreur: "liaison non configurée" }, 503, "");
  }
  if (!ticket || ticket.length < 16 || ticket.length > 80) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  await purgerEtats(env);
  hash = await sha256Hex(ticket);
  row = await env.DB.prepare(
    "SELECT ticket_hash, fournisseur, profil_id, cree_ms FROM oauth_tickets WHERE ticket_hash = ?"
  ).bind(hash).first();
  await env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket_hash = ?").bind(hash).run();
  if (!row || row.fournisseur !== fournisseur) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  if (maintenantMs(env) - Number(row.cree_ms || 0) > DUREE_ETAT_MS) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  state = etatAleatoire();
  verificateur = codeVerificateur();
  defi = await defiPkce(verificateur);
  await env.DB.prepare(
    "INSERT INTO oauth_etats (state, fournisseur, profil_id, code_verifier, cree_ms) VALUES (?, ?, ?, ?, ?)"
  ).bind(state, fournisseur, row.profil_id, verificateur, maintenantMs(env)).run();
  retour = urlRetourWorker(request, fournisseur);
  if (fournisseur === "x") {
    dest = new URL(X_AUTHORIZE);
    dest.searchParams.set("response_type", "code");
    dest.searchParams.set("client_id", env.X_CLIENT_ID);
    dest.searchParams.set("redirect_uri", retour);
    dest.searchParams.set("scope", X_SCOPE);
    dest.searchParams.set("state", state);
    dest.searchParams.set("code_challenge", defi);
    dest.searchParams.set("code_challenge_method", "S256");
  } else {
    dest = new URL(FB_DIALOGUE);
    dest.searchParams.set("client_id", env.FB_APP_ID);
    dest.searchParams.set("redirect_uri", retour);
    dest.searchParams.set("state", state);
    dest.searchParams.set("scope", FB_SCOPE);
    dest.searchParams.set("response_type", "code");
  }
  return rediriger(dest.toString());
}

async function lireJsonFetch(res) {
  var texte = await res.text();
  var data = {};
  if (texte) {
    try { data = JSON.parse(texte); } catch (error) { data = {}; }
  }
  return { ok: res.ok, status: res.status, data: data };
}

async function echangerX(env, code, verificateur, retour) {
  var fetchFn = fetchDe(env);
  var basic = btoa(String(env.X_CLIENT_ID) + ":" + String(env.X_CLIENT_SECRET));
  var corps = new URLSearchParams();
  var tokenRes, meRes, token, profil;
  corps.set("grant_type", "authorization_code");
  corps.set("code", code);
  corps.set("redirect_uri", retour);
  corps.set("code_verifier", verificateur);
  corps.set("client_id", env.X_CLIENT_ID);
  tokenRes = await lireJsonFetch(await fetchFn(X_TOKEN, {
    method: "POST",
    headers: {
      Authorization: "Basic " + basic,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: corps.toString()
  }));
  token = tokenRes.data && tokenRes.data.access_token ? String(tokenRes.data.access_token) : "";
  if (!tokenRes.ok || !token) return null;
  meRes = await lireJsonFetch(await fetchFn(X_ME, {
    method: "GET",
    headers: { Authorization: "Bearer " + token }
  }));
  token = "";
  profil = meRes.data && meRes.data.data ? meRes.data.data : null;
  if (!meRes.ok || !profil || !profil.id) return null;
  return {
    externeId: String(profil.id).slice(0, 80),
    nom: nomAfficheX(profil) || "Compte X"
  };
}

async function echangerFacebook(env, code, retour) {
  var fetchFn = fetchDe(env);
  var tokenUrl = new URL(FB_TOKEN);
  var tokenRes, meRes, token, profil, meUrl;
  tokenUrl.searchParams.set("client_id", env.FB_APP_ID);
  tokenUrl.searchParams.set("redirect_uri", retour);
  tokenUrl.searchParams.set("client_secret", env.FB_APP_SECRET);
  tokenUrl.searchParams.set("code", code);
  tokenRes = await lireJsonFetch(await fetchFn(tokenUrl.toString(), { method: "GET" }));
  token = tokenRes.data && tokenRes.data.access_token ? String(tokenRes.data.access_token) : "";
  if (!tokenRes.ok || !token) return null;
  meUrl = FB_ME + "&access_token=" + encodeURIComponent(token);
  meRes = await lireJsonFetch(await fetchFn(meUrl, { method: "GET" }));
  token = "";
  profil = meRes.data || {};
  if (!meRes.ok || !profil.id) return null;
  return {
    externeId: String(profil.id).slice(0, 80),
    nom: nettoyerNomAffiche(profil.name) || "Compte Facebook"
  };
}

async function lierProfil(env, profilId, fournisseur, externeId, nom, jourEst) {
  var autre, deja;
  autre = await env.DB.prepare(
    "SELECT profil_id FROM liaisons WHERE fournisseur = ? AND externe_id = ?"
  ).bind(fournisseur, externeId).first();
  if (autre && autre.profil_id !== profilId) return "deja-lie";
  deja = await env.DB.prepare(
    "SELECT profil_id FROM liaisons WHERE profil_id = ? AND fournisseur = ?"
  ).bind(profilId, fournisseur).first();
  if (deja) {
    await env.DB.prepare(
      "UPDATE liaisons SET externe_id = ?, nom_affiche = ?, lie_le = ? WHERE profil_id = ? AND fournisseur = ?"
    ).bind(externeId, nom, jourIso(env, jourEst), profilId, fournisseur).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO liaisons (profil_id, fournisseur, externe_id, nom_affiche, lie_le) VALUES (?, ?, ?, ?, ?)"
    ).bind(profilId, fournisseur, externeId, nom, jourIso(env, jourEst)).run();
  }
  return "ok";
}

export async function retourOauth(request, env, fournisseur, jourEst) {
  var url = new URL(request.url);
  var err = url.searchParams.get("error") || "";
  var state = url.searchParams.get("state") || "";
  var code = url.searchParams.get("code") || "";
  var row, profil, resultat, retour;
  if (!secretsPresents(env, fournisseur)) {
    return new Response(JSON.stringify({ erreur: "liaison non configurée" }), {
      status: 503,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }
  if (err === "access_denied" || err === "user_denied") {
    if (state) await env.DB.prepare("DELETE FROM oauth_etats WHERE state = ?").bind(state).run();
    return rediriger(urlJeu({ liaison: "refus", fournisseur: fournisseur }));
  }
  if (!state || !code) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  row = await env.DB.prepare(
    "SELECT state, fournisseur, profil_id, code_verifier, cree_ms FROM oauth_etats WHERE state = ?"
  ).bind(state).first();
  await env.DB.prepare("DELETE FROM oauth_etats WHERE state = ?").bind(state).run();
  if (!row || row.fournisseur !== fournisseur) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  if (maintenantMs(env) - Number(row.cree_ms || 0) > DUREE_ETAT_MS) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  retour = urlRetourWorker(request, fournisseur);
  try {
    profil = fournisseur === "x"
      ? await echangerX(env, code, row.code_verifier, retour)
      : await echangerFacebook(env, code, retour);
  } catch (error) {
    profil = null;
  }
  if (!profil) {
    return rediriger(urlJeu({ liaison: "erreur", fournisseur: fournisseur }));
  }
  resultat = await lierProfil(env, row.profil_id, fournisseur, profil.externeId, profil.nom, jourEst);
  return rediriger(urlJeu({ liaison: resultat, fournisseur: fournisseur }));
}

export async function lireLiaisonsRoute(request, env, origin, profilAuth, json) {
  var moi = await profilAuth(env, request);
  if (!moi) return jsonErreur(json, origin, "auth", 401);
  return json({ liaisons: await listerLiaisons(env, moi.id) }, 200, origin);
}

export async function delierRoute(request, env, origin, fournisseur, profilAuth, json) {
  var moi = await profilAuth(env, request);
  if (!moi) return jsonErreur(json, origin, "auth", 401);
  await env.DB.prepare("DELETE FROM liaisons WHERE profil_id = ? AND fournisseur = ?").bind(moi.id, fournisseur).run();
  return json({ ok: true, fournisseur: fournisseur }, 200, origin);
}

async function lireSignedDepuisRequete(request) {
  var type = String(request.headers.get("Content-Type") || "");
  var texte = await request.text();
  var data, params;
  if (!texte) return "";
  if (type.indexOf("application/json") !== -1) {
    try { data = JSON.parse(texte); } catch (error) { data = null; }
    return data && data.signed_request ? String(data.signed_request) : "";
  }
  params = new URLSearchParams(texte);
  return params.get("signed_request") || "";
}

export async function suppressionFacebook(request, env, json, jourEst) {
  var signed, data, userId, code, origin = "";
  if (!secretsPresents(env, "facebook")) return jsonErreur(json, origin, "liaison non configurée", 503);
  signed = await lireSignedDepuisRequete(request);
  data = await lireSignedRequest(signed, env.FB_APP_SECRET);
  if (!data || !data.user_id) return jsonErreur(json, origin, "demande invalide", 400);
  userId = String(data.user_id).slice(0, 80);
  await env.DB.prepare("DELETE FROM liaisons WHERE fournisseur = ? AND externe_id = ?").bind("facebook", userId).run();
  code = hexDe(octetsAleatoires(8));
  await env.DB.prepare(
    "INSERT INTO suppressions (code, fournisseur, externe_id, statut, cree_le) VALUES (?, ?, ?, ?, ?)"
  ).bind(code, "facebook", userId, "supprime", jourIso(env, jourEst)).run();
  return new Response(JSON.stringify({
    url: JEU_URL + "suppression-donnees.html?code=" + code,
    confirmation_code: code
  }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function statutSuppression(request, env, origin, json) {
  var url = new URL(request.url);
  var code = url.searchParams.get("code") || "";
  var row;
  if (!/^[a-f0-9]{16}$/.test(code)) return jsonErreur(json, origin, "code invalide", 400);
  row = await env.DB.prepare(
    "SELECT code, statut, cree_le FROM suppressions WHERE code = ?"
  ).bind(code).first();
  if (!row) return jsonErreur(json, origin, "inconnu", 404);
  return json({ code: row.code, statut: row.statut, creeLe: row.cree_le }, 200, origin);
}

export function estNavigationAuth(path, method) {
  if (method === "GET" && /^\/v1\/auth\/(x|facebook)\/(debut|retour)$/.test(path)) return true;
  if (path === "/v1/auth/facebook/suppression" && (method === "POST" || method === "GET")) return true;
  if (method === "GET" && path === "/v1/auth/suppression") return true;
  return false;
}

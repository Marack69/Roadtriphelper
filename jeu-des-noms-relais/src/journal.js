/* POST /journal — journal privé d'une partie.
   Même CORS que les autres routes. Au plus 120 requêtes par minute
   et par IP. Les lots vont dans la base D1 liée sous le nom JOURNAL.
   GET /journal/sessions et GET /journal/session/:id exigent
   Authorization: Bearer <LECTURE_JOURNAL>. Sans ce secret : 401.
   Le secret n'est pas dans ce fichier. */
import { autoriserOrigine, entetesCors as entetesCorsJournal, json } from "./ecouter.js";

var MAX_OCTETS = 60000;
var MAX_LIGNES = 200;
var LIMITE_MINUTE = 120;
var compteurs = {};

function comparerSecret(donne, attendu) {
  var a = String(donne || "");
  var b = String(attendu || "");
  var n = Math.max(a.length, b.length);
  var diff = a.length === b.length ? 0 : 1;
  var i;
  for (i = 0; i < n; i++) {
    diff |= (i < a.length ? a.charCodeAt(i) : 0) ^ (i < b.length ? b.charCodeAt(i) : 0);
  }
  return diff === 0 && b.length > 0;
}

function jetonBearer(header) {
  var h = String(header || "");
  if (h.indexOf("Bearer ") !== 0) return "";
  return h.slice(7).trim();
}

function autoriserLecture(header, secret) {
  if (!secret) return false;
  return comparerSecret(jetonBearer(header), String(secret));
}

function limiteIp(memoire, ip, maintenant) {
  memoire = memoire || {};
  var cle = String(ip || "0");
  var now = typeof maintenant === "number" ? maintenant : 0;
  var sac = memoire[cle];
  if (!sac || now - sac.depuis >= 60000) sac = { depuis: now, n: 0 };
  sac.n += 1;
  memoire[cle] = sac;
  return { bloque: sac.n > LIMITE_MINUTE, n: sac.n, memoire: memoire };
}

function validerLot(corps, octets) {
  if (typeof octets === "number" && octets > MAX_OCTETS) return { ok: false, status: 413, erreur: "trop gros" };
  if (!corps || typeof corps !== "object" || Array.isArray(corps)) return { ok: false, status: 400, erreur: "forme" };
  if (typeof corps.session !== "string" || !corps.session || corps.session.length > 80) return { ok: false, status: 400, erreur: "session" };
  if (!/^[A-Za-z0-9_-]+$/.test(corps.session)) return { ok: false, status: 400, erreur: "session" };
  if (typeof corps.seq !== "number" || !isFinite(corps.seq) || corps.seq < 0 || Math.floor(corps.seq) !== corps.seq) {
    return { ok: false, status: 400, erreur: "seq" };
  }
  if (typeof corps.debut !== "number" || !isFinite(corps.debut) || corps.debut < 0) return { ok: false, status: 400, erreur: "debut" };
  if (typeof corps.fin !== "boolean") return { ok: false, status: 400, erreur: "fin" };
  if (!Array.isArray(corps.lignes) || corps.lignes.length > MAX_LIGNES) return { ok: false, status: 400, erreur: "lignes" };
  var i;
  for (i = 0; i < corps.lignes.length; i++) {
    if (typeof corps.lignes[i] !== "string") return { ok: false, status: 400, erreur: "lignes" };
  }
  var champs = ["version", "agent", "ecran", "langue"];
  for (i = 0; i < champs.length; i++) {
    if (corps[champs[i]] != null && typeof corps[champs[i]] !== "string") return { ok: false, status: 400, erreur: champs[i] };
    if (typeof corps[champs[i]] === "string" && corps[champs[i]].length > 400) return { ok: false, status: 400, erreur: champs[i] };
  }
  return { ok: true };
}

function decider(etat) {
  etat = etat || {};
  if (etat.limite) return { status: 429, erreur: "trop de requêtes" };
  if (!etat.forme || !etat.forme.ok) {
    var forme = etat.forme || { status: 400, erreur: "forme" };
    return { status: forme.status || 400, erreur: forme.erreur || "forme" };
  }
  if (etat.doublon) return { status: 200, doublon: true, inserer: false };
  return { status: 200, doublon: false, inserer: true };
}

function adresseIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "0";
}

async function lireCorps(request) {
  var annonce = request.headers.get("Content-Length");
  if (annonce && Number(annonce) > MAX_OCTETS) return { erreur: { ok: false, status: 413, erreur: "trop gros" }, octets: Number(annonce) };
  var texte = "";
  try { texte = await request.text(); } catch (error) {
    return { erreur: { ok: false, status: 400, erreur: "illisible" }, octets: 0 };
  }
  if (texte.length > MAX_OCTETS) return { erreur: { ok: false, status: 413, erreur: "trop gros" }, octets: texte.length };
  var corps;
  try { corps = JSON.parse(texte); } catch (error) {
    return { erreur: { ok: false, status: 400, erreur: "forme" }, octets: texte.length };
  }
  return { corps: corps, octets: texte.length };
}


/* Coupe-circuit D1 : après une erreur de limite/quota, plus aucun accès D1 avant 00:00 UTC (par isolat). */
var journalD1CoupeJusqua = 0;

function secondesAvantMinuitUtc(maintenant) {
  var jour = 86400000;
  return Math.max(1, Math.ceil((jour - (maintenant % jour)) / 1000));
}

function prochainMinuitUtc(maintenant) {
  var jour = 86400000;
  return (Math.floor(maintenant / jour) + 1) * jour;
}

function erreurLimiteD1(error) {
  var message = String((error && error.message) || error || "");
  return /limit|exceeded/i.test(message);
}

function hoteLocal(valeur) {
  if (!valeur) return false;
  try {
    var h = new URL(valeur).hostname.toLowerCase();
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1" || /\.localhost$/.test(h);
  } catch (error) {
    return false;
  }
}

/* Requêtes de test (localhost, navigateur piloté) : ignorées sans toucher D1. */
function requeteAutomatisee(request) {
  if (hoteLocal(request.headers.get("Origin") || "")) return true;
  if (hoteLocal(request.headers.get("Referer") || "")) return true;
  var agent = request.headers.get("User-Agent") || "";
  if (/HeadlessChrome/i.test(agent)) return true;
  if ((request.headers.get("X-Kekun-Test") || "") !== "") return true;
  return false;
}

function reponseQuotaJournal(origine, maintenant) {
  var entetes = entetesCorsJournal(origine);
  entetes["Content-Type"] = "application/json; charset=utf-8";
  entetes["Retry-After"] = String(secondesAvantMinuitUtc(maintenant));
  return new Response(JSON.stringify({ erreur: "journal indisponible", code: "d1_quota" }), { status: 503, headers: entetes });
}

async function gererJournal(request, env) {
  var origine = request.headers.get("Origin") || "";
  if (requeteAutomatisee(request)) return new Response(null, { status: 204, headers: entetesCorsJournal(origine) });
  var maintenantJournal = Date.now();
  if (journalD1CoupeJusqua > maintenantJournal) return reponseQuotaJournal(origine, maintenantJournal);
  if (origine && !autoriserOrigine(origine)) return json({ erreur: "origine refusée" }, 403, origine);
  var quota = limiteIp(compteurs, adresseIp(request), Date.now());
  compteurs = quota.memoire;
  var lu = await lireCorps(request);
  var forme = lu.erreur || validerLot(lu.corps, lu.octets);
  var decision = decider({ limite: quota.bloque, forme: forme, doublon: false });
  if (!decision.inserer && decision.status !== 200) return json({ erreur: decision.erreur }, decision.status, origine);
  if (!env || !env.JOURNAL) return json({ erreur: "journal indisponible" }, 500, origine);
  var corps = lu.corps;
  var deja;
  try {
    deja = await env.JOURNAL.prepare("SELECT id FROM lots WHERE session = ? AND seq = ?").bind(corps.session, corps.seq).first();
  } catch (error) {
    if (erreurLimiteD1(error)) {
      journalD1CoupeJusqua = prochainMinuitUtc(Date.now());
      return reponseQuotaJournal(origine, Date.now());
    }
    return json({ erreur: "journal indisponible" }, 500, origine);
  }
  var suite = decider({ limite: false, forme: { ok: true }, doublon: !!deja });
  if (suite.doublon) return json({ ok: true, doublon: true }, 200, origine);
  try {
    await env.JOURNAL.prepare(
      "INSERT INTO lots (session, seq, recu, version, agent, ecran, langue, fin, lignes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      corps.session,
      corps.seq,
      new Date().toISOString(),
      String(corps.version || "").slice(0, 40),
      String(corps.agent || "").slice(0, 400),
      String(corps.ecran || "").slice(0, 40),
      String(corps.langue || "").slice(0, 8),
      corps.fin ? 1 : 0,
      JSON.stringify(corps.lignes)
    ).run();
  } catch (error) {
    if (erreurLimiteD1(error)) {
      journalD1CoupeJusqua = prochainMinuitUtc(Date.now());
      return reponseQuotaJournal(origine, Date.now());
    }
    return json({ erreur: "journal indisponible" }, 500, origine);
  }
  return json({ ok: true }, 200, origine);
}

function refuserLecture(request, env) {
  var origine = request.headers.get("Origin") || "";
  if (!autoriserLecture(request.headers.get("Authorization") || "", env && env.LECTURE_JOURNAL)) {
    return json({ erreur: "non autorisé" }, 401, origine);
  }
  if (!env || !env.JOURNAL) return json({ erreur: "journal indisponible" }, 500, origine);
  return null;
}

async function lireSessions(request, env) {
  var refus = refuserLecture(request, env);
  if (refus) return refus;
  var origine = request.headers.get("Origin") || "";
  try {
    var rows = await env.JOURNAL.prepare(
      "SELECT session, MAX(recu) AS recu, MAX(fin) AS fin, COUNT(*) AS lots FROM lots GROUP BY session ORDER BY recu DESC LIMIT 100"
    ).all();
    return json({ sessions: rows && rows.results ? rows.results : [] }, 200, origine);
  } catch (error) {
    return json({ erreur: "journal indisponible" }, 500, origine);
  }
}

async function lireSession(request, env, session) {
  var refus = refuserLecture(request, env);
  if (refus) return refus;
  var origine = request.headers.get("Origin") || "";
  if (!session || session.length > 80 || !/^[A-Za-z0-9_-]+$/.test(session)) {
    return json({ erreur: "session" }, 400, origine);
  }
  try {
    var rows = await env.JOURNAL.prepare(
      "SELECT seq, recu, version, agent, ecran, langue, fin, lignes FROM lots WHERE session = ? ORDER BY seq"
    ).bind(session).all();
    return json({ session: session, lots: rows && rows.results ? rows.results : [] }, 200, origine);
  } catch (error) {
    return json({ erreur: "journal indisponible" }, 500, origine);
  }
}

export {
  comparerSecret,
  autoriserLecture,
  limiteIp,
  validerLot,
  decider,
  gererJournal,
  lireSessions,
  lireSession,
  LIMITE_MINUTE,
  MAX_OCTETS,
  MAX_LIGNES
};

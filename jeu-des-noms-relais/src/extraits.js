/* Prises courtes pour les joueurs qui ne sont pas dans la même pièce.
   POST /voix?partie=CODE dépose l'audio. GET /voix/:id?partie=CODE le rend.
   DELETE /voix?partie=CODE efface la partie. Le seau R2 EXTRAITS garde
   les octets, au plus 20 minutes. Rien n'est écrit dans le journal D1. */
import { autoriserOrigine, entetesCors, json } from "./ecouter.js";

var MIN_OCTETS = 200;
var MAX_OCTETS = 400 * 1024;
var DUREE_MS = 20 * 60 * 1000;
var TYPES = {
  "audio/webm": true,
  "audio/ogg": true,
  "audio/mp4": true,
  "audio/mpeg": true,
  "audio/wav": true,
  "audio/x-wav": true
};

function identifiant(random) {
  var alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  var bytes = null;
  if (!random && typeof crypto !== "undefined" && crypto.getRandomValues) {
    bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
  }
  var out = "";
  var i, n;
  var pick = random || Math.random;
  for (i = 0; i < 16; i++) {
    if (bytes) n = bytes[i] % alphabet.length;
    else {
      n = Math.floor(pick() * alphabet.length);
      if (n < 0 || n >= alphabet.length) n = 0;
    }
    out += alphabet.charAt(n);
  }
  return out;
}

function codePartie(url) {
  var code = String(url.searchParams.get("partie") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(code)) return "";
  return code;
}

function idExtrait(url) {
  var match = /^\/voix\/([a-z0-9]{16})$/.exec(url.pathname || "");
  return match ? match[1] : "";
}

function typeAudio(header) {
  var type = String(header || "").split(";")[0].trim().toLowerCase();
  if (!TYPES[type]) return "";
  return type;
}

function cle(partie, id) {
  return partie + "/" + id;
}

function nombre(valeur) {
  var n = Number(valeur);
  return isFinite(n) ? n : 0;
}

async function oublierPartie(seau, partie) {
  var prefix = partie + "/";
  var curseur = "";
  var page, objets, i;
  do {
    page = await seau.list(curseur ? { prefix: prefix, cursor: curseur } : { prefix: prefix });
    objets = page && page.objects ? page.objects : [];
    for (i = 0; i < objets.length; i++) {
      if (objets[i] && objets[i].key) await seau.delete(objets[i].key);
    }
    curseur = page && page.truncated && page.cursor ? page.cursor : "";
  } while (curseur);
}

async function lireObjet(seau, partie, id, maintenant) {
  if (!id) return null;
  var objet = await seau.get(cle(partie, id));
  if (!objet) return null;
  var meta = objet.customMetadata || {};
  var jusqua = nombre(meta.jusqua);
  if (jusqua && maintenant > jusqua) {
    await seau.delete(cle(partie, id));
    return null;
  }
  var octets = await objet.arrayBuffer();
  var type = (objet.httpMetadata && objet.httpMetadata.contentType) || meta.type || "audio/webm";
  return { octets: octets, type: type };
}

function reponseAudio(octets, type, origin) {
  var entetes = entetesCors(origin);
  entetes["Content-Type"] = type || "audio/webm";
  entetes["Cache-Control"] = "no-store";
  return new Response(octets, { status: 200, headers: entetes });
}

async function deposer(request, seau, partie, maintenant, origin, options) {
  var type = typeAudio(request.headers.get("Content-Type"));
  if (!type) return json({ erreur: "type" }, 400, origin);
  var annonce = request.headers.get("Content-Length");
  if (annonce && Number(annonce) > MAX_OCTETS) return json({ erreur: "trop gros" }, 413, origin);
  var octets;
  try { octets = await request.arrayBuffer(); } catch (error) {
    return json({ erreur: "audio illisible" }, 400, origin);
  }
  if (!octets || octets.byteLength < MIN_OCTETS) return json({ erreur: "trop court" }, 400, origin);
  if (octets.byteLength > MAX_OCTETS) return json({ erreur: "trop gros" }, 413, origin);
  var hasard = options && options.random;
  var id = "";
  var essai;
  for (essai = 0; essai < 3; essai++) {
    id = identifiant(hasard);
    var deja = await seau.get(cle(partie, id));
    if (!deja) break;
  }
  var jusqua = maintenant + DUREE_MS;
  await seau.put(cle(partie, id), octets, {
    httpMetadata: { contentType: type },
    customMetadata: { jusqua: String(jusqua), type: type }
  });
  return json({ id: id }, 200, origin);
}

async function gererExtrait(request, seau, maintenant, options) {
  var origin = request.headers.get("Origin") || "";
  if (origin && !autoriserOrigine(origin)) return json({ erreur: "origine refusée" }, 403, origin);
  var url = new URL(request.url);
  var partie = codePartie(url);
  if (!partie) return json({ erreur: "partie" }, 400, origin);
  if (!seau) return json({ erreur: "extraits indisponibles" }, 503, origin);
  var now = typeof maintenant === "number" ? maintenant : 0;
  if (request.method === "DELETE" && url.pathname === "/voix") {
    await oublierPartie(seau, partie);
    return json({ ok: true }, 200, origin);
  }
  if (request.method === "POST" && url.pathname === "/voix") {
    return deposer(request, seau, partie, now, origin, options);
  }
  if (request.method === "GET") {
    var id = idExtrait(url);
    if (!id) return json({ erreur: "id" }, 404, origin);
    var objet = await lireObjet(seau, partie, id, now);
    if (!objet) return json({ erreur: "absent" }, 404, origin);
    return reponseAudio(objet.octets, objet.type, origin);
  }
  return json({ erreur: "méthode" }, 405, origin);
}

export {
  MIN_OCTETS,
  MAX_OCTETS,
  DUREE_MS,
  identifiant,
  codePartie,
  gererExtrait
};

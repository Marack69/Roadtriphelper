/* Route POST /noms/verifier, corps JSON {n} : vérification d'un nom dans la base D1 NOMS_DB.
   Loi 25 : le nom voyage dans le corps, jamais dans l'URL ; rien n'est écrit en lien
   avec l'IP ou le joueur ; la réponse ne contient pas l'année de naissance. */

export function normaliserNom(value) {
  var text = String(value == null ? "" : value)
    .replace(/\u0153/g, "oe").replace(/\u0152/g, "OE")
    .replace(/\u00e6/g, "ae").replace(/\u00c6/g, "AE")
    .replace(/\u00df/g, "ss")
    .replace(/\u0142/g, "l").replace(/\u0141/g, "L")
    .replace(/\u00f8/g, "o").replace(/\u00d8/g, "O")
    .replace(/\u0111/g, "d").replace(/\u0110/g, "D");
  if (typeof text.normalize === "function") {
    text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

export function extraireThemes(theme) {
  var parts = String(theme == null ? "" : theme).split(",");
  var out = [];
  var i, item;
  for (i = 0; i < parts.length; i++) {
    item = parts[i].trim();
    if (item && out.indexOf(item) === -1) out.push(item);
  }
  return out;
}

export async function routeVerifierNom(request, env, origin, outils) {
  var json = outils.json;
  var ipDe = outils.ipDe;
  var limiteNoms = outils.limiteNoms;

  if (request.method !== "POST") {
    return json({ erreur: "methode non permise", trouve: false }, 405, origin);
  }
  if (!env || !env.NOMS_DB) {
    return json({ erreur: "base noms indisponible", trouve: false }, 503, origin);
  }
  var ok = await limiteNoms(env, ipDe(request));
  if (!ok) return json({ erreur: "plafond atteint" }, 429, origin);

  var corps = null;
  try {
    var texte = await request.text();
    if (texte.length > 1000) texte = "";
    corps = texte ? JSON.parse(texte) : null;
  } catch (error) {
    corps = null;
  }
  var brut = corps && typeof corps.n === "string" ? corps.n : "";
  var norm = normaliserNom(brut);
  if (!norm || norm.length > 120) {
    return json({ erreur: "nom requis", trouve: false }, 400, origin);
  }

  var row = await env.NOMS_DB.prepare(
    "SELECT qid, nom, theme, popularite, pays FROM (" +
      "SELECT qid, nom, theme, popularite, pays FROM noms WHERE nom_norm = ? " +
      "UNION " +
      "SELECT n.qid, n.nom, n.theme, n.popularite, n.pays " +
      "FROM noms n JOIN noms_alias a ON a.qid = n.qid WHERE a.nom_norm = ?" +
    ") ORDER BY popularite DESC LIMIT 1"
  ).bind(norm, norm).first();

  if (!row) {
    return json({ trouve: false }, 200, origin);
  }
  return json({
    trouve: true,
    qid: row.qid,
    nom: row.nom,
    themes: extraireThemes(row.theme),
    popularite: typeof row.popularite === "number" ? row.popularite : 0,
    pays: row.pays || ""
  }, 200, origin);
}

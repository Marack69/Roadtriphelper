/* POST /valider — un nom est-il une personne connue ?
   Aligné sur le Worker déjà en ligne : appelGrok fait un POST
   https://api.x.ai/v1/responses (modèle grok-4.3, reasoning effort none,
   sortie JSON dans output[].content[].output_text), délai 8 s, 200 tokens.
   La réponse ajoute usage { entree, sortie, cout_usd }.
   La fonction est locale : ce fichier n'importe pas un module que le Worker
   n'a pas. La clé reste le secret XAI_API_KEY. Elle n'est pas dans ce fichier.
   Ne remplace pas GET /, GET /noms ni POST /comprendre. */
import { autoriserOrigine, entetesCors, json, langueDemandee } from "./ecouter.js";

var MODELE = "grok-4.3";
var DELAI_MS = 8000;
var JETONS = 200;
var SYSTEME_VALIDER = [
  "Tu vérifies si un nom prononcé à voix haute désigne une personne ou un personnage réel et connu.",
  "Réponds uniquement par un objet JSON avec les clés connu, nom_officiel, description et confiance.",
  "connu vaut true seulement si tu es sûr, false si la personne est inconnue, ou \"incertain\" si tu hésites.",
  "Si tu n'es pas sûr, réponds inconnu : connu=false. N'invente jamais une personne ni une description.",
  "Accepte les prononciations et les orthographes approximatives : Philippe/Phillip/Philip, Éric/Eric/Erik.",
  "description est courte et précise, par exemple « joueur de hockey, Canadiens de Montréal », ou une chaîne vide si inconnu.",
  "confiance est un nombre de 0 à 1.",
  "Si le message contient alternatives, ce sont d'autres lectures possibles du micro ; si l'une est une personne connue, réponds avec elle dans nom_officiel."
].join(" ");

function lireAlternatives(corps) {
  var brut = corps && corps.alternatives;
  var out = [];
  var vu = {};
  var i, texte;
  if (!Array.isArray(brut)) return out;
  for (i = 0; i < brut.length && out.length < 4; i++) {
    if (typeof brut[i] !== "string") continue;
    texte = brut[i].replace(/\s+/g, " ").trim();
    if (!texte) continue;
    if (texte.length > 60) texte = texte.slice(0, 60).replace(/\s+$/, "");
    if (!texte || vu[texte]) continue;
    vu[texte] = 1;
    out.push(texte);
  }
  return out;
}

function normaliserConnu(valeur) {
  if (valeur === true || valeur === "true" || valeur === "vrai" || valeur === "oui") return true;
  if (valeur === "incertain") return "incertain";
  return false;
}

function texteSortie(data) {
  var sortie = data && data.output ? data.output : [];
  var morceau = "";
  var i, j, parts, part;
  for (i = 0; i < sortie.length; i++) {
    parts = sortie[i] && sortie[i].content ? sortie[i].content : [];
    for (j = 0; j < parts.length; j++) {
      part = parts[j] || {};
      if (typeof part.output_text === "string") morceau += part.output_text;
      else if (part.type === "output_text" && typeof part.text === "string") morceau += part.text;
    }
  }
  return morceau;
}

function usageGrok(data) {
  var usage = data && data.usage ? data.usage : {};
  var cout = 0;
  if (typeof usage.cost_in_usd === "number") cout = usage.cost_in_usd;
  else if (typeof usage.cost_in_usd_ticks === "number") cout = usage.cost_in_usd_ticks / 10000000000;
  return {
    entree: usage.input_tokens || 0,
    sortie: usage.output_tokens || 0,
    cout_usd: cout
  };
}

async function appelGrok(env, systeme, utilisateur, jetons) {
  var controleur = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(DELAI_MS) : null;
  var res = await fetch("https://api.x.ai/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + env.XAI_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODELE,
      input: [
        { role: "system", content: systeme },
        { role: "user", content: utilisateur }
      ],
      reasoning: { effort: "none" },
      text: { format: { type: "json_object" } },
      max_output_tokens: jetons || JETONS
    }),
    signal: controleur
  });
  if (!res.ok) {
    var echec = new Error("HTTP " + res.status);
    echec.status = res.status;
    throw echec;
  }
  var data = await res.json();
  var brut = texteSortie(data);
  var lu = {};
  try { lu = JSON.parse(brut); } catch (error) { lu = {}; }
  return { json: lu, usage: usageGrok(data) };
}

async function gererValider(request, env) {
  var origine = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origine)) return json({ erreur: "origine refusée" }, 403, origine);
  var langue = langueDemandee(new URL(request.url), "") || "fr";
  var corps = {};
  try { corps = await request.json(); } catch (error) {
    return json({ erreur: "texte illisible" }, 400, origine);
  }
  var nom = String((corps && (corps.nom || corps.texte)) || "").replace(/\s+/g, " ").trim();
  if (!nom) return json({ erreur: "nom manquant" }, 400, origine);
  if (nom.length > 80) return json({ erreur: "nom trop long" }, 400, origine);
  var lettre = String((corps && corps.lettre) || "").trim().slice(0, 4);
  var alternatives = lireAlternatives(corps);
  if (corps && corps.langue) {
    var demandee = String(corps.langue).toLowerCase();
    if (demandee.indexOf("en") === 0) langue = "en";
    else if (demandee.indexOf("fr") === 0) langue = "fr";
  }
  if (!env || !env.XAI_API_KEY) return json({ erreur: "validation indisponible" }, 500, origine);
  var r;
  try {
    r = await appelGrok(env, SYSTEME_VALIDER, JSON.stringify({
      nom: nom,
      lettre: lettre,
      langue: langue,
      alternatives: alternatives
    }), JETONS);
  }
  catch (error) {
    return json({ erreur: error && error.message ? error.message : "validation indisponible" }, (error && error.status) || 502, origine);
  }
  var lu = r.json || {};
  var confiance = Number(lu.confiance);
  if (!isFinite(confiance)) confiance = 0;
  if (confiance < 0) confiance = 0;
  if (confiance > 1) confiance = 1;
  return json({
    connu: normaliserConnu(lu.connu),
    nom_officiel: String(lu.nom_officiel || "").replace(/\s+/g, " ").trim().slice(0, 80),
    description: String(lu.description || "").replace(/\s+/g, " ").trim().slice(0, 140),
    confiance: confiance,
    usage: r.usage
  }, 200, origine);
}

export { MODELE, DELAI_MS, SYSTEME_VALIDER, normaliserConnu, lireAlternatives, gererValider };

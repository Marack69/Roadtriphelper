/* POST /valider — un nom est-il une personne connue ?
   À coller dans le Worker déjà en ligne, à côté de /ecouter et /parler.
   Ne remplace pas GET /, GET /noms ni POST /comprendre.
   Même appel que le relais texte : POST https://api.x.ai/v1/chat/completions,
   Authorization Bearer du secret XAI_API_KEY. La clé n'est pas dans ce fichier.
   Le source de /comprendre n'est pas dans ce dépôt ; le modèle est grok-4. */
import { autoriserOrigine, entetesCors, json, langueDemandee } from "./ecouter.js";

var MODELE = "grok-4";
var DELAI_MS = 6000;
var SYSTEME = [
  "Tu vérifies si un nom prononcé à voix haute désigne une personne ou un personnage réel et connu.",
  "Réponds uniquement par un objet JSON avec les clés connu, nom_officiel, description et confiance.",
  "connu vaut true seulement si tu es sûr, false si la personne est inconnue, ou \"incertain\" si tu hésites.",
  "Si tu n'es pas sûr, réponds inconnu : connu=false. N'invente jamais une personne ni une description.",
  "Accepte les prononciations et les orthographes approximatives : Philippe/Phillip/Philip, Éric/Eric/Erik.",
  "description est courte et précise, par exemple « joueur de hockey, Canadiens de Montréal », ou une chaîne vide si inconnu.",
  "confiance est un nombre de 0 à 1."
].join(" ");

function normaliserConnu(valeur) {
  if (valeur === true || valeur === "true" || valeur === "vrai" || valeur === "oui") return true;
  if (valeur === "incertain") return "incertain";
  return false;
}

function lireJsonModele(data) {
  var choix = data && data.choices && data.choices[0] && data.choices[0].message;
  var brut = choix && choix.content ? choix.content : "";
  if (typeof brut !== "string") brut = "";
  var debut = brut.indexOf("{");
  var fin = brut.lastIndexOf("}");
  if (debut === -1 || fin <= debut) return null;
  try { return JSON.parse(brut.slice(debut, fin + 1)); } catch (error) { return null; }
}

async function gererValider(request, env) {
  var origin = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origin)) return json({ erreur: "origine refusée" }, 403, origin);
  var url = new URL(request.url);
  var langue = langueDemandee(url, "");
  if (!langue) langue = "fr";
  var corps = {};
  try { corps = await request.json(); } catch (error) {
    return json({ erreur: "texte illisible" }, 400, origin);
  }
  var nom = String((corps && (corps.nom || corps.texte)) || "").replace(/\s+/g, " ").trim();
  if (!nom) return json({ erreur: "nom manquant" }, 400, origin);
  if (nom.length > 80) return json({ erreur: "nom trop long" }, 400, origin);
  var lettre = String((corps && corps.lettre) || "").trim().slice(0, 4);
  if (corps && corps.langue) {
    var demandee = String(corps.langue).toLowerCase();
    if (demandee.indexOf("en") === 0) langue = "en";
    else if (demandee.indexOf("fr") === 0) langue = "fr";
  }
  if (!env || !env.XAI_API_KEY) return json({ erreur: "validation indisponible" }, 500, origin);
  var controleur = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(DELAI_MS) : null;
  var res;
  try {
    res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.XAI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODELE,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEME },
          { role: "user", content: JSON.stringify({ nom: nom, lettre: lettre, langue: langue }) }
        ]
      }),
      signal: controleur
    });
  } catch (error) {
    return json({ erreur: "validation expirée" }, 504, origin);
  }
  if (res.status === 402 || res.status === 429) {
    return json({ erreur: "limite xAI", status: res.status }, res.status, origin);
  }
  if (!res.ok) {
    var dataErreur = {};
    try { dataErreur = await res.json(); } catch (error) { dataErreur = {}; }
    var message = (dataErreur.error && dataErreur.error.message) || dataErreur.error || ("HTTP " + res.status);
    if (message && typeof message !== "string") message = message.message || "validation refusée";
    return json({ erreur: String(message) }, 502, origin);
  }
  var data = {};
  try { data = await res.json(); } catch (error) { data = {}; }
  var lu = lireJsonModele(data) || {};
  var confiance = Number(lu.confiance);
  if (!isFinite(confiance)) confiance = 0;
  if (confiance < 0) confiance = 0;
  if (confiance > 1) confiance = 1;
  return json({
    connu: normaliserConnu(lu.connu),
    nom_officiel: String(lu.nom_officiel || "").replace(/\s+/g, " ").trim(),
    description: String(lu.description || "").replace(/\s+/g, " ").trim(),
    confiance: confiance
  }, 200, origin);
}

export { MODELE, DELAI_MS, normaliserConnu, gererValider };

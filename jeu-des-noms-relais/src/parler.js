/* POST /parler — voix xAI.
   À insérer dans le Worker déjà en ligne, à côté de POST /ecouter.
   Ne remplace pas GET /, GET /noms ni POST /comprendre.
   La clé reste le secret XAI_API_KEY. Elle n'est pas dans ce fichier. */
import { autoriserOrigine, entetesCors, json, langueDemandee } from "./ecouter.js";

var VOIX = "eve";
var MAX_TEXTE = 300;

function messageTts(data, status) {
  if (!data) return "HTTP " + status;
  var erreur = data.error || data.message || data.erreur;
  if (!erreur) return "HTTP " + status;
  if (typeof erreur === "string") return erreur;
  return erreur.message || "parole refusée";
}

async function gererParler(request, env) {
  var origin = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origin)) return json({ erreur: "origine refusée" }, 403, origin);
  var langue = langueDemandee(new URL(request.url), "");
  if (!langue) return json({ erreur: "langue refusée" }, 400, origin);
  var corps = {};
  try { corps = await request.json(); } catch (error) {
    return json({ erreur: "texte illisible" }, 400, origin);
  }
  var texte = String((corps && (corps.texte || corps.text)) || "").replace(/\s+/g, " ").trim();
  if (!texte) return json({ erreur: "texte manquant" }, 400, origin);
  if (texte.length > MAX_TEXTE) return json({ erreur: "texte trop long" }, 400, origin);
  if (!env || !env.XAI_API_KEY) return json({ erreur: "parole indisponible" }, 500, origin);
  var res;
  try {
    res = await fetch("https://api.x.ai/v1/tts", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.XAI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: texte,
        voice_id: VOIX,
        language: langue
      })
    });
  } catch (error) {
    return json({ erreur: "parole injoignable" }, 502, origin);
  }
  if (!res.ok) {
    var data = {};
    try { data = await res.json(); } catch (error) { data = {}; }
    return json({ erreur: messageTts(data, res.status) }, 502, origin);
  }
  var bytes = await res.arrayBuffer();
  if (!bytes || !bytes.byteLength) return json({ erreur: "audio vide" }, 502, origin);
  var entetes = entetesCors(origin);
  entetes["Content-Type"] = "audio/mpeg";
  return new Response(bytes, { status: 200, headers: entetes });
}

export { MAX_TEXTE, VOIX, gererParler };

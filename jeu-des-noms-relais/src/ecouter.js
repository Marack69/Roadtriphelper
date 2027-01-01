/* POST /ecouter — transcription xAI.
   À insérer dans le Worker déjà en ligne. Ne remplace pas
   GET /, GET /noms ni POST /comprendre.
   La clé reste le secret XAI_API_KEY. Elle n'est pas dans ce fichier. */

var LIMITE_OCTETS = 1048576;
var MODELE = "grok-voice-transcribe-2.0";

function autoriserOrigine(origin) {
  if (origin === "https://marack69.github.io") return true;
  if (origin === "https://kekun.ca") return true;
  if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return true;
  if (/^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) return true;
  return false;
}

function entetesCors(origin) {
  var entetes = {
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store"
  };
  if (autoriserOrigine(origin)) entetes["Access-Control-Allow-Origin"] = origin;
  return entetes;
}

function json(corps, status, origin) {
  var entetes = entetesCors(origin);
  entetes["Content-Type"] = "application/json; charset=utf-8";
  return new Response(JSON.stringify(corps), { status: status, headers: entetes });
}

function preflight(request) {
  var origin = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origin)) return json({ erreur: "origine refusée" }, 403, origin);
  return new Response(null, { status: 204, headers: entetesCors(origin) });
}

function langueDemandee(url, formulaire) {
  var langue = url.searchParams.get("langue") || "";
  if (!langue && formulaire) langue = formulaire;
  langue = String(langue || "fr").toLowerCase();
  if (langue.indexOf("en") === 0) return "en";
  if (langue.indexOf("fr") === 0) return "fr";
  return "";
}

function messageApi(data, status) {
  if (!data) return "HTTP " + status;
  var erreur = data.error || data.message || data.erreur;
  if (!erreur) return "HTTP " + status;
  if (typeof erreur === "string") return erreur;
  return erreur.message || "transcription refusée";
}

async function lireAudio(request) {
  var type = request.headers.get("Content-Type") || "";
  var annonce = request.headers.get("Content-Length");
  if (annonce && Number(annonce) > LIMITE_OCTETS) {
    return { erreur: "audio trop gros", status: 413 };
  }
  if (type.indexOf("multipart/form-data") === 0) {
    var form;
    try { form = await request.formData(); } catch (error) {
      return { erreur: "audio illisible", status: 400 };
    }
    var fichier = form.get("file") || form.get("audio");
    if (!fichier || typeof fichier.arrayBuffer !== "function") {
      return { erreur: "audio manquant", status: 400 };
    }
    var octets = await fichier.arrayBuffer();
    return {
      octets: octets,
      mime: fichier.type || "audio/webm",
      langue: String(form.get("langue") || "")
    };
  }
  var brut;
  try { brut = await request.arrayBuffer(); } catch (error) {
    return { erreur: "audio illisible", status: 400 };
  }
  var mime = "audio/webm";
  if (type.indexOf("audio/") === 0) mime = type.split(";")[0];
  return { octets: brut, mime: mime, langue: "" };
}

async function gererEcouter(request, env) {
  var origin = request.headers.get("Origin") || "";
  if (!autoriserOrigine(origin)) return json({ erreur: "origine refusée" }, 403, origin);
  var audio = await lireAudio(request);
  if (audio.erreur) return json({ erreur: audio.erreur }, audio.status, origin);
  if (!audio.octets || audio.octets.byteLength < 200) {
    return json({ erreur: "audio trop court" }, 400, origin);
  }
  if (audio.octets.byteLength > LIMITE_OCTETS) {
    return json({ erreur: "audio trop gros" }, 413, origin);
  }
  var langue = langueDemandee(new URL(request.url), audio.langue);
  if (!langue) return json({ erreur: "langue refusée" }, 400, origin);
  if (!env || !env.XAI_API_KEY) return json({ erreur: "transcription indisponible" }, 500, origin);
  var nom = audio.mime.indexOf("wav") !== -1 ? "voix.wav" : (audio.mime.indexOf("mpeg") !== -1 || audio.mime.indexOf("mp3") !== -1 ? "voix.mp3" : "voix.webm");
  var form = new FormData();
  form.append("model", MODELE);
  form.append("language", langue);
  form.append("file", new Blob([audio.octets], { type: audio.mime }), nom);
  var debut = Date.now();
  var res;
  try {
    res = await fetch("https://api.x.ai/v1/stt", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.XAI_API_KEY },
      body: form
    });
  } catch (error) {
    return json({ erreur: "transcription injoignable" }, 502, origin);
  }
  var ms = Date.now() - debut;
  var data = {};
  try { data = await res.json(); } catch (error) { data = {}; }
  if (!res.ok) return json({ erreur: messageApi(data, res.status), ms: ms }, 502, origin);
  return json({ texte: String(data.text || "").trim(), ms: ms }, 200, origin);
}

export {
  LIMITE_OCTETS,
  autoriserOrigine,
  entetesCors,
  json,
  langueDemandee,
  gererEcouter,
  preflight
};

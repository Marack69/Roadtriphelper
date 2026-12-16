/* Point d'entrée du module ajouté.
   Le Worker en ligne a déjà GET /, GET /noms et POST /comprendre.
   Ce fichier ne les réécrit pas : il ne répond qu'à POST /ecouter
   et au prévol OPTIONS. Pour le déployer sans retirer les autres
   routes, ajoute dans le fetch existant, avant la réponse 404 :

     if (request.method === "OPTIONS") return preflight(request);
     if (path === "/ecouter" && request.method === "POST") return gererEcouter(request, env);
     if (path === "/parler" && request.method === "POST") return gererParler(request, env);
     if (path === "/valider" && request.method === "POST") return gererValider(request, env);
     if (path === "/journal" && request.method === "POST") return gererJournal(request, env);
     if (path === "/journal/sessions" && request.method === "GET") return lireSessions(request, env);
     if (path.indexOf("/journal/session/") === 0 && request.method === "GET") return lireSession(request, env, decodeURIComponent(path.slice(17)));
     if (path === "/voix" || path.indexOf("/voix/") === 0) return gererExtrait(request, env && env.EXTRAITS, Date.now());

   La clé XAI_API_KEY est déjà un secret du Worker. */
import { gererEcouter, preflight } from "./ecouter.js";
import { gererParler } from "./parler.js";
import { gererValider } from "./valider.js";
import { gererJournal, lireSessions, lireSession } from "./journal.js";
import { gererExtrait } from "./extraits.js";

export default {
  async fetch(request, env) {
    var url = new URL(request.url);
    if (request.method === "OPTIONS") return preflight(request);
    if (url.pathname === "/ecouter" && request.method === "POST") return gererEcouter(request, env);
    if (url.pathname === "/parler" && request.method === "POST") return gererParler(request, env);
    if (url.pathname === "/valider" && request.method === "POST") return gererValider(request, env);
    if (url.pathname === "/journal" && request.method === "POST") return gererJournal(request, env);
    if (url.pathname === "/journal/sessions" && request.method === "GET") return lireSessions(request, env);
    if (url.pathname.indexOf("/journal/session/") === 0 && request.method === "GET") {
      return lireSession(request, env, decodeURIComponent(url.pathname.slice("/journal/session/".length)));
    }
    if (url.pathname === "/voix" || url.pathname.indexOf("/voix/") === 0) {
      return gererExtrait(request, env && env.EXTRAITS, Date.now());
    }
    return new Response(JSON.stringify({
      erreur: "route laissée au Worker existant",
      route: url.pathname
    }), {
      status: 404,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
};

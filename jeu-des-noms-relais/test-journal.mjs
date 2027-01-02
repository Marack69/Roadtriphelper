/* Essais du journal du relais : requêtes de test ignorées, coupe-circuit D1. Node seul, D1 simulée. */
import { gererJournal } from "./src/journal.js";

var total = 0;
var failed = 0;
function expect(name, actual, expected) {
  total += 1;
  if (actual === expected) return;
  failed += 1;
  console.error("FAIL " + name + " — obtenu " + JSON.stringify(actual) + " · attendu " + JSON.stringify(expected));
}

var acces = 0;
var mode = "ok";
var journal = {
  prepare: function () {
    acces += 1;
    var stmt = {
      bind: function () { return stmt; },
      first: async function () {
        if (mode === "quota") throw new Error("D1_ERROR: Your account has exceeded D1's free tier daily row write limit.");
        return null;
      },
      run: async function () {
        if (mode === "quota-insert") throw new Error("D1_ERROR: exceeded limit");
        return { success: true };
      }
    };
    return stmt;
  }
};
function requete(entetes) {
  return new Request("https://relais.example/journal", {
    method: "POST",
    headers: Object.assign({ "Content-Type": "application/json" }, entetes || {}),
    body: JSON.stringify({ session: "s1", seq: 1, debut: 0, fin: false, lignes: ["voix · ok"], version: "v", agent: "a", ecran: "1x1", langue: "fr" })
  });
}

var env = { JOURNAL: journal };
var r = await gererJournal(requete({ Origin: "http://localhost:8080" }), env);
expect("origine localhost -> 204", r.status, 204);
r = await gererJournal(requete({ Origin: "https://kekun.ca", Referer: "http://127.0.0.1:3000/" }), env);
expect("referer 127.0.0.1 -> 204", r.status, 204);
r = await gererJournal(requete({ Referer: "http://[::1]:3000/" }), env);
expect("referer [::1] -> 204", r.status, 204);
r = await gererJournal(requete({ Origin: "https://kekun.ca", "User-Agent": "Mozilla/5.0 HeadlessChrome/120.0" }), env);
expect("HeadlessChrome -> 204", r.status, 204);
expect("requêtes de test sans accès D1", acces, 0);
r = await gererJournal(requete({ Origin: "https://kekun.ca", "User-Agent": "Mozilla/5.0 Chrome/120.0" }), env);
expect("vraie requête enregistrée", r.status, 200);
expect("vraie requête touche D1", acces > 0, true);
mode = "quota";
r = await gererJournal(requete({ Origin: "https://kekun.ca" }), env);
var corps = await r.json();
expect("limite D1 -> 503", r.status, 503);
expect("code d1_quota", corps.code, "d1_quota");
expect("message journal indisponible", corps.erreur, "journal indisponible");
var retry = Number(r.headers.get("Retry-After"));
expect("Retry-After jusqu'à 00:00 UTC", retry >= 1 && retry <= 86400, true);
var avant = acces;
mode = "ok";
r = await gererJournal(requete({ Origin: "https://kekun.ca" }), env);
expect("coupe-circuit -> 503", r.status, 503);
expect("coupe-circuit sans accès D1", acces, avant);

if (failed) {
  console.error(failed + " echec(s) / " + total);
  process.exit(1);
}
console.log("PASS " + total);

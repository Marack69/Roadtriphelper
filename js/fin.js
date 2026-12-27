/* Bilan de fin de partie. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Fin = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function podium(rows) {
    var list = Array.isArray(rows) ? rows.slice() : [];
    var out = [];
    var i;
    list.sort(function (a, b) {
      return (b && b.points ? b.points : 0) - (a && a.points ? a.points : 0);
    });
    for (i = 0; i < list.length && i < 3; i++) {
      if (!list[i] || !list[i].name) continue;
      out.push({
        rang: i + 1,
        name: String(list[i].name),
        points: typeof list[i].points === "number" ? list[i].points : 0
      });
    }
    return out;
  }

  function estRecord(points, meilleurAvant) {
    var score = typeof points === "number" && isFinite(points) ? points : 0;
    var avant = typeof meilleurAvant === "number" && isFinite(meilleurAvant) ? meilleurAvant : 0;
    return score > avant;
  }

  function texteRecord(nom, points, lang) {
    var score = typeof points === "number" ? points : 0;
    if (lang === "en") return "New record for " + nom + ": " + score + " points.";
    return "Nouveau record pour " + nom + " : " + score + " points.";
  }

  function texteSerie(serie, meilleure, lang) {
    var bits = [];
    var n = typeof serie === "number" && serie > 0 ? Math.floor(serie) : 0;
    var best = typeof meilleure === "number" && meilleure > 0 ? Math.floor(meilleure) : 0;
    if (n) bits.push(lang === "en" ? "Streak: " + n : "Série : " + n);
    if (best) bits.push(lang === "en" ? "Best streak: " + best : "Meilleure série : " + best);
    return bits.join(" · ");
  }

  function planPartage(nav) {
    if (nav && typeof nav.share === "function") return "share";
    return "copier";
  }

  return {
    podium: podium,
    estRecord: estRecord,
    texteRecord: texteRecord,
    texteSerie: texteSerie,
    planPartage: planPartage
  };
});

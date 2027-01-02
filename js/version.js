/* Numéro unique pour forcer le rechargement des fichiers statiques. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Version = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var VERSION = "2027-01-01-14";

  function asset(path) {
    var url = String(path || "");
    if (!url || url.indexOf("data:") === 0 || /^https?:/i.test(url)) return url;
    if (url.indexOf("v=" + VERSION) !== -1) return url;
    return url + (url.indexOf("?") === -1 ? "?" : "&") + "v=" + VERSION;
  }

  function nextVersion(current, today) {
    var day = String(today || "");
    var match = new RegExp("^" + day + "-(\\d+)$").exec(String(current || ""));
    if (match) return day + "-" + (Number(match[1]) + 1);
    return day + "-1";
  }

  function localLinks(html) {
    var out = [];
    var re = /(?:src|href|poster)="([^"]*)"/g;
    var match;
    while ((match = re.exec(String(html || "")))) {
      var url = match[1];
      if (!url) continue;
      if (url.indexOf("data:") === 0 || /^https?:/i.test(url) || url.indexOf("mailto:") === 0) continue;
      out.push(url);
    }
    return out;
  }

  var INTERVALLE_VERIF_MS = 5 * 60 * 1000;

  function lireVersionSource(texte) {
    var match = /VERSION\s*=\s*"(\d{4}-\d{2}-\d{2}-\d+)"/.exec(String(texte || ""));
    return match ? match[1] : "";
  }

  function doitVerifierVersion(dernierMs, maintenantMs, intervalleMs) {
    var dernier = typeof dernierMs === "number" ? dernierMs : 0;
    var maintenant = typeof maintenantMs === "number" ? maintenantMs : 0;
    var intervalle = typeof intervalleMs === "number" ? intervalleMs : INTERVALLE_VERIF_MS;
    if (!dernier) return true;
    return maintenant - dernier >= intervalle;
  }

  var CLE_RECHARGE = "kekun-recharge-version";

  function planVersion(etat) {
    etat = etat || {};
    var chargee = String(etat.chargee || "");
    var enLigne = String(etat.enLigne || "");
    var garde = String(etat.rechargeVersion || "");
    if (!enLigne || !chargee || enLigne === chargee) {
      return { action: "rien", raison: "identique", effacerGarde: !!(chargee && enLigne && enLigne === chargee) };
    }
    if (etat.partieEnCours) return { action: "bandeau", raison: "partie", effacerGarde: false };
    if (garde && garde === enLigne) return { action: "bandeau", raison: "deja-recharge", effacerGarde: false };
    return { action: "recharger", raison: "nouvelle", viser: enLigne, effacerGarde: false };
  }

  function missingVersion(html) {
    var links = localLinks(html);
    var missing = [];
    var i;
    for (i = 0; i < links.length; i++) {
      if (links[i].indexOf("v=" + VERSION) === -1) missing.push(links[i]);
    }
    return missing;
  }

  return {
    VERSION: VERSION,
    asset: asset,
    nextVersion: nextVersion,
    localLinks: localLinks,
    missingVersion: missingVersion,
    INTERVALLE_VERIF_MS: INTERVALLE_VERIF_MS,
    lireVersionSource: lireVersionSource,
    doitVerifierVersion: doitVerifierVersion,
    planVersion: planVersion,
    CLE_RECHARGE: CLE_RECHARGE
  };
});

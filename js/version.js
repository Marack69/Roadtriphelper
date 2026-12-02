/* Numéro unique pour forcer le rechargement des fichiers statiques. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Version = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var VERSION = "2026-12-02-11";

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
    missingVersion: missingVersion
  };
});

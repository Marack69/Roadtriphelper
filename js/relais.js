/* Relais Grok déjà publié. Les essais fournissent fetch. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Relais = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TIMEOUT_MS = 5000;

  function retryable(err) {
    if (!err || err.erreur === "timeout") return false;
    var status = err.status || 0;
    if (status === 1042 || status >= 500) return true;
    var msg = String(err.erreur || "");
    return msg.indexOf("1042") !== -1;
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject({ status: 0, erreur: "timeout" });
      }, ms);
      promise.then(function (value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }, function (error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  function nameFetchError(error) {
    if (!error) return "Error";
    var name = "";
    var message = "";
    try { name = error.name ? String(error.name) : ""; } catch (e) { name = "Error"; }
    try { message = error.message ? String(error.message) : ""; } catch (e) { message = ""; }
    if (name === "TypeError" && message.indexOf("Failed to fetch") !== -1) return "TypeError: Failed to fetch";
    return message ? (name && message.indexOf(name) !== 0 ? name + ": " + message : message) : (name || "Error");
  }

  function decrireErreur(error) {
    if (error && typeof error === "object" && error.erreur && (typeof error.status === "number" || error.status === 0)) {
      return error;
    }
    var nom = "";
    var message = "";
    var stack = "";
    try { nom = error && error.name ? String(error.name) : ""; } catch (e) { nom = ""; }
    try { message = error && error.message ? String(error.message) : ""; } catch (e) { message = ""; }
    try { stack = error && error.stack ? String(error.stack).split("\n").slice(0, 3).join(" | ") : ""; } catch (e) { stack = ""; }
    if (stack.length > 180) stack = stack.slice(0, 180);
    var erreur = nameFetchError(error || { name: nom, message: message });
    if (!erreur || erreur === "Error") erreur = message || nom || "rejet";
    if (stack) erreur += " | " + stack;
    return {
      status: error && typeof error.status === "number" ? error.status : 0,
      erreur: erreur,
      nom: nom,
      message: message,
      stack: stack
    };
  }

  function createClient(options) {
    options = options || {};
    var base = String(options.base || "").replace(/\/$/, "");
    var fetchFn = options.fetch;
    var timeout = typeof options.timeout === "number" ? options.timeout : TIMEOUT_MS;

    function report(path, status, ms, erreur) {
      if (typeof options.onLog === "function") {
        options.onLog({ path: path, status: status, ms: ms, erreur: erreur || "" });
      }
    }

    function once(path, method, body) {
      var url = base + path;
      var init = { method: method, headers: { Accept: "application/json" } };
      if (body) {
        init.headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }
      var started = Date.now();
      var pending;
      try {
        pending = fetchFn(url, init);
      } catch (error) {
        var sync = decrireErreur(error);
        report(path, 0, Date.now() - started, sync.erreur);
        return Promise.reject(sync);
      }
      if (!pending || typeof pending.then !== "function") {
        var vide = decrireErreur(new TypeError("fetch n'a pas renvoyé une promesse"));
        report(path, 0, 0, vide.erreur);
        return Promise.reject(vide);
      }
      return pending.then(function (res) {
        var lecture;
        try {
          lecture = res && typeof res.json === "function" ? res.json() : null;
        } catch (error) {
          var jete = decrireErreur(error);
          jete.status = res && typeof res.status === "number" ? res.status : 0;
          report(path, jete.status, Date.now() - started, jete.erreur);
          return Promise.reject(jete);
        }
        if (!lecture || typeof lecture.then !== "function") {
          var sans = decrireErreur(new TypeError("réponse sans json()"));
          sans.status = res && typeof res.status === "number" ? res.status : 0;
          report(path, sans.status, Date.now() - started, sans.erreur);
          return Promise.reject(sans);
        }
        return lecture.then(function (data) {
          var ms = Date.now() - started;
          if (!res.ok || (data && data.erreur)) {
            var erreur = data && data.erreur ? data.erreur : res.status;
            report(path, res.status, ms, String(erreur));
            return Promise.reject({ status: res.status, erreur: String(erreur), nom: "", message: String(erreur), stack: "" });
          }
          report(path, res.status, ms, "");
          return data || {};
        }, function (error) {
          var jete = decrireErreur(error);
          jete.status = res && typeof res.status === "number" ? res.status : 0;
          if (!jete.erreur || jete.erreur === "Error") jete.erreur = "json";
          report(path, jete.status, Date.now() - started, jete.erreur);
          return Promise.reject(jete);
        });
      }, function (error) {
        var jete = decrireErreur(error);
        report(path, 0, Date.now() - started, jete.erreur);
        return Promise.reject(jete);
      });
    }

    function call(path, method, body, attempt, limit) {
      attempt = attempt || 0;
      return withTimeout(once(path, method, body), limit || timeout).then(function (data) {
        return data;
      }, function (error) {
        if (error && error.erreur === "timeout") report(path, 0, limit || timeout, "timeout");
        if (attempt < 1 && retryable(error)) return call(path, method, body, attempt + 1, limit);
        return Promise.reject(error);
      });
    }

    return {
      comprendre: function (body, limit) { return call("/comprendre", "POST", body, 0, limit); },
      valider: function (body, limit) { return call("/valider", "POST", body, 0, typeof limit === "number" ? limit : 9000); },
      phrase: function (body) { return call("/phrase", "POST", body); },
      lireNoms: function () { return call("/noms", "GET", null, 0, 2000); },
      ajouterNom: function (nom) { return call("/noms", "POST", { nom: nom }); }
    };
  }

  return {
    TIMEOUT_MS: TIMEOUT_MS,
    retryable: retryable,
    nameFetchError: nameFetchError,
    decrireErreur: decrireErreur,
    createClient: createClient
  };
});

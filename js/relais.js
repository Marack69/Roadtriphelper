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
    var name = error.name || "Error";
    var message = error.message ? String(error.message) : "";
    if (name === "TypeError" && message.indexOf("Failed to fetch") !== -1) return "TypeError: Failed to fetch";
    return message ? name + ": " + message : name;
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
      var init = {
        method: method,
        headers: { Accept: "application/json", "Content-Type": "application/json" }
      };
      if (body) init.body = JSON.stringify(body);
      var started = Date.now();
      return fetchFn(url, init).then(function (res) {
        return res.json().then(function (data) {
          var ms = Date.now() - started;
          if (!res.ok || (data && data.erreur)) {
            var erreur = data && data.erreur ? data.erreur : res.status;
            report(path, res.status, ms, String(erreur));
            return Promise.reject({ status: res.status, erreur: erreur });
          }
          report(path, res.status, ms, "");
          return data || {};
        }, function () {
          report(path, res.status, Date.now() - started, "json");
          return Promise.reject({ status: res.status, erreur: "json" });
        });
      }, function (error) {
        var named = nameFetchError(error);
        report(path, 0, Date.now() - started, named);
        return Promise.reject({ status: 0, erreur: named, nom: error && error.name ? error.name : "" });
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
      comprendre: function (body) { return call("/comprendre", "POST", body); },
      phrase: function (body) { return call("/phrase", "POST", body); },
      lireNoms: function () { return call("/noms", "GET", null, 0, 2000); },
      ajouterNom: function (nom) { return call("/noms", "POST", { nom: nom }); }
    };
  }

  return {
    TIMEOUT_MS: TIMEOUT_MS,
    retryable: retryable,
    nameFetchError: nameFetchError,
    createClient: createClient
  };
});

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

  function createClient(options) {
    options = options || {};
    var base = String(options.base || "").replace(/\/$/, "");
    var fetchFn = options.fetch;
    var timeout = typeof options.timeout === "number" ? options.timeout : TIMEOUT_MS;

    function once(path, method, body) {
      var url = base + path;
      var init = {
        method: method,
        headers: { Accept: "application/json", "Content-Type": "application/json" }
      };
      if (body) init.body = JSON.stringify(body);
      return fetchFn(url, init).then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok || (data && data.erreur)) {
            return Promise.reject({
              status: res.status,
              erreur: data && data.erreur ? data.erreur : res.status
            });
          }
          return data || {};
        }, function () {
          return Promise.reject({ status: res.status, erreur: "json" });
        });
      });
    }

    function call(path, method, body, attempt, limit) {
      attempt = attempt || 0;
      return withTimeout(once(path, method, body), limit || timeout).then(function (data) {
        return data;
      }, function (error) {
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
    createClient: createClient
  };
});

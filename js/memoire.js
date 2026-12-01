/* Noms ajoutés par les joueurs. Aujourd'hui le navigateur, plus tard un service partagé. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Memoire = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var KEY = "rth-noms-ajoutes-v1";

  function clean(name) {
    return String(name || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function createMemory() {
    var list = [];
    return {
      read: function () { return list.slice(); },
      remember: function (name) {
        var label = clean(name);
        if (!label) return "";
        var i;
        for (i = 0; i < list.length; i++) {
          if (list[i].toLowerCase() === label.toLowerCase()) return list[i];
        }
        list.push(label);
        return label;
      }
    };
  }

  function openLocal() {
    var memory = createMemory();
    try {
      var raw = localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      var i;
      if (parsed && parsed.length) {
        for (i = 0; i < parsed.length; i++) memory.remember(parsed[i]);
      }
    } catch (error) { /* stockage privé ou plein */ }
    return {
      read: function () { return memory.read(); },
      remember: function (name) {
        var kept = memory.remember(name);
        if (!kept) return "";
        try { localStorage.setItem(KEY, JSON.stringify(memory.read())); } catch (error) { /* privé */ }
        return kept;
      }
    };
  }

  return {
    createMemory: createMemory,
    openLocal: openLocal
  };
});

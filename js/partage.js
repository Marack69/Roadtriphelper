/* Texte et liens de partage en fin de partie. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var qr = null;
  if (typeof module === "object" && module.exports) {
    qr = require("./vendor/qrcode.js");
  } else if (root) {
    qr = root.qrcode;
  }
  var api = factory(qr);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Partage = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (qrcode) {
  "use strict";

  var PAGE = "https://marack69.github.io/Roadtriphelper/";

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function pointsTexte(value) {
    var n = typeof value === "number" && isFinite(value) ? value : 0;
    var rounded = Math.round(Math.abs(n) * 10000) / 10000;
    var text = String(rounded);
    if (n < 0) text = "-" + text;
    return text;
  }

  function ligneJoueurs(joueurs) {
    var bits = [];
    var i, row, name;
    if (!joueurs) return "";
    for (i = 0; i < joueurs.length; i++) {
      row = joueurs[i];
      if (!row) continue;
      name = String(row.name || "").replace(/\s+/g, " ").trim();
      if (!name) continue;
      bits.push(name + " " + pointsTexte(row.points));
    }
    return bits.join(" · ");
  }

  function compteNoms(noms, lang) {
    var n = typeof noms === "number" && isFinite(noms) ? Math.max(0, Math.floor(noms)) : 0;
    if (langOf(lang) === "en") return n + (n === 1 ? " name!" : " names!");
    return n + (n === 1 ? " nom !" : " noms !");
  }

  function texteResultat(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var titre = lang === "en" ? "The Name Game" : "Le jeu des noms";
    var scores = ligneJoueurs(options.joueurs);
    var noms = compteNoms(options.noms, lang);
    if (!scores) return titre + " 🎤 " + noms;
    return titre + " 🎤 " + scores + " — " + noms;
  }

  function encoder(value) {
    return encodeURIComponent(String(value == null ? "" : value));
  }

  function pageJeu(page) {
    var url = String(page || PAGE);
    return url || PAGE;
  }

  function urlX(texte, page) {
    return "https://twitter.com/intent/tweet?text=" + encoder(texte) + "&url=" + encoder(pageJeu(page));
  }

  function urlFacebook(page) {
    return "https://www.facebook.com/sharer/sharer.php?u=" + encoder(pageJeu(page));
  }

  function paquet(options) {
    options = options || {};
    var texte = texteResultat(options);
    var page = pageJeu(options.page);
    var x = urlX(texte, page);
    return {
      texte: texte,
      page: page,
      urlX: x,
      urlFacebook: urlFacebook(page),
      qrTexte: x
    };
  }

  function fabriqueQr() {
    if (typeof qrcode === "function") return qrcode;
    if (typeof globalThis !== "undefined" && typeof globalThis.qrcode === "function") return globalThis.qrcode;
    return null;
  }

  function modulesQr(texte) {
    var make = fabriqueQr();
    var qr, n, row, col, grid, quiet, size, r, c;
    if (!make) return [];
    qr = make(0, "M");
    qr.addData(String(texte || ""));
    qr.make();
    n = qr.getModuleCount();
    quiet = 2;
    size = n + quiet * 2;
    grid = [];
    for (row = 0; row < size; row++) {
      grid[row] = [];
      for (col = 0; col < size; col++) grid[row][col] = false;
    }
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        grid[r + quiet][c + quiet] = !!qr.isDark(r, c);
      }
    }
    return grid;
  }

  function qrNonVide(texte) {
    var grid = modulesQr(texte);
    var r, c, dark = 0;
    if (!grid.length) return false;
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        if (grid[r][c]) dark += 1;
      }
    }
    return dark > 0;
  }

  return {
    PAGE: PAGE,
    texteResultat: texteResultat,
    urlX: urlX,
    urlFacebook: urlFacebook,
    paquet: paquet,
    modulesQr: modulesQr,
    qrNonVide: qrNonVide,
    encoder: encoder
  };
});

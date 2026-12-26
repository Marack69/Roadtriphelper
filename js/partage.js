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
  var LIMITE_TEXTE = 280;
  var LIMITE_HASH = 300;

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

  function nomPublic(name, index, lang, sansPrenoms) {
    var propre = String(name || "").replace(/\s+/g, " ").trim();
    if (sansPrenoms) {
      return (langOf(lang) === "en" ? "Player " : "Joueur ") + (index + 1);
    }
    return propre;
  }

  function joueursPublics(joueurs, lang, sansPrenoms) {
    var out = [];
    var i, row, name;
    if (!joueurs) return out;
    for (i = 0; i < joueurs.length; i++) {
      row = joueurs[i];
      if (!row) continue;
      name = nomPublic(row.name, out.length, lang, !!sansPrenoms);
      if (!name) continue;
      out.push({ name: name, points: typeof row.points === "number" ? row.points : 0 });
    }
    return out;
  }

  function ligneJoueurs(joueurs) {
    var bits = [];
    var i, row;
    if (!joueurs) return "";
    for (i = 0; i < joueurs.length; i++) {
      row = joueurs[i];
      if (!row || !row.name) continue;
      bits.push(row.name + " " + pointsTexte(row.points));
    }
    return bits.join(" · ");
  }

  function compteNoms(noms, lang) {
    var n = typeof noms === "number" && isFinite(noms) ? Math.max(0, Math.floor(noms)) : 0;
    if (langOf(lang) === "en") return n + (n === 1 ? " name!" : " names!");
    return n + (n === 1 ? " nom !" : " noms !");
  }

  function ligneDetails(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var bits = [];
    var doubles = typeof options.doubles === "number" && isFinite(options.doubles)
      ? Math.max(0, Math.floor(options.doubles))
      : 0;
    var meilleur = String(options.meilleur || "").replace(/\s+/g, " ").trim();
    var mode = String(options.mode || "").replace(/\s+/g, " ").trim();
    var categorie = String(options.categorie || "").replace(/\s+/g, " ").trim();
    if (mode) bits.push(mode);
    if (categorie) bits.push(categorie);
    if (doubles > 0) {
      if (lang === "en") bits.push(doubles + (doubles === 1 ? " doubled name" : " doubled names"));
      else bits.push(doubles + (doubles === 1 ? " nom doublé" : " noms doublés"));
    }
    if (meilleur) {
      bits.push((lang === "en" ? "Best: " : "Meilleur : ") + meilleur);
    }
    return bits.join(" · ");
  }

  function pageJeu(page) {
    var url = String(page || PAGE);
    return url || PAGE;
  }

  function longueurAvecUrl(texte, page) {
    var corps = String(texte || "");
    var url = pageJeu(page);
    if (!corps) return url.length;
    return corps.length + 1 + url.length;
  }

  function motNombre(n, singulier, pluriel) {
    return n + " " + (n === 1 ? singulier : pluriel);
  }

  function texteDefi(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var numero = typeof options.numero === "number" && isFinite(options.numero)
      ? Math.max(1, Math.floor(options.numero))
      : 1;
    var points = typeof options.points === "number" && isFinite(options.points) ? options.points : 0;
    var noms = typeof options.noms === "number" && isFinite(options.noms) ? Math.max(0, Math.floor(options.noms)) : 0;
    var erreurs = typeof options.erreurs === "number" && isFinite(options.erreurs) ? Math.max(0, Math.floor(options.erreurs)) : 0;
    var texte;
    if (lang === "en") {
      texte = "Daily challenge #" + numero + ": " + motNombre(points, "point", "points") +
        ", " + motNombre(noms, "name", "names") + ", " + motNombre(erreurs, "error", "errors");
    } else {
      texte = "Défi du jour nº " + numero + " : " + motNombre(points, "point", "points") +
        ", " + motNombre(noms, "nom", "noms") + ", " + motNombre(erreurs, "erreur", "erreurs");
    }
    return texte;
  }

  function texteDeBase(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var titre = lang === "en" ? "The Name Game" : "Le jeu des noms";
    var publics = joueursPublics(options.joueurs, lang, options.sansPrenoms);
    var scores = ligneJoueurs(publics);
    var noms = compteNoms(options.noms, lang);
    if (!scores) return titre + " 🎤 " + noms;
    return titre + " 🎤 " + scores + " — " + noms;
  }

  function texteResultat(options) {
    options = options || {};
    var page = pageJeu(options.page);
    var base, details, complet, coupe;
    if (options.equipes) {
      base = String(options.texteEquipes || "").replace(/\s+/g, " ").trim();
      if (!base) base = langOf(options.lang) === "en" ? "Front team wins" : "L'équipe avant gagne";
      if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
      coupe = base;
      while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
        coupe = coupe.slice(0, -1);
      }
      return coupe.replace(/\s+$/g, "");
    }
    if (options.coop) {
      base = String(options.texteCoop || "").replace(/\s+/g, " ").trim();
      if (!base) base = langOf(options.lang) === "en" ? "We scored points together" : "On a fait des points ensemble";
      if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
      coupe = base;
      while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
        coupe = coupe.slice(0, -1);
      }
      return coupe.replace(/\s+$/g, "");
    }
    if (options.elimination) {
      base = String(options.texteElimination || "").replace(/\s+/g, " ").trim();
      if (!base) base = langOf(options.lang) === "en" ? "Elimination" : "Élimination";
      if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
      coupe = base;
      while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
        coupe = coupe.slice(0, -1);
      }
      return coupe.replace(/\s+$/g, "");
    }
    if (options.solo) {
      base = String(options.texteSolo || "").replace(/\s+/g, " ").trim();
      if (!base) base = lang === "en" ? "Solo vs Claudia" : "Solo contre Claudia";
      if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
      coupe = base;
      while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
        coupe = coupe.slice(0, -1);
      }
      return coupe.replace(/\s+$/g, "");
    }
    if (options.defi) {
      base = texteDefi(options);
      if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
      coupe = base;
      while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
        coupe = coupe.slice(0, -1);
      }
      return coupe.replace(/\s+$/g, "");
    }
    base = texteDeBase(options);
    details = ligneDetails(options);
    complet = details ? base + " · " + details : base;
    if (longueurAvecUrl(complet, page) <= LIMITE_TEXTE) return complet;
    if (longueurAvecUrl(base, page) <= LIMITE_TEXTE) return base;
    coupe = base;
    while (coupe.length && longueurAvecUrl(coupe, page) > LIMITE_TEXTE) {
      coupe = coupe.slice(0, -1);
    }
    return coupe.replace(/\s+$/g, "");
  }

  function encoder(value) {
    return encodeURIComponent(String(value == null ? "" : value));
  }

  function urlX(texte, page) {
    return "https://x.com/intent/tweet?text=" + encoder(texte) + "&url=" + encoder(pageJeu(page));
  }

  function urlFacebook(page) {
    return "https://www.facebook.com/sharer/sharer.php?u=" + encoder(pageJeu(page));
  }

  function statsHistorique(history) {
    var doubles = 0;
    var meilleur = "";
    var meilleurPoints = -1;
    var i, item, pts, nom;
    if (!history) return { doubles: 0, meilleur: "" };
    for (i = 0; i < history.length; i++) {
      item = history[i];
      if (!item) continue;
      if (item.doubled) doubles += 1;
      pts = typeof item.points === "number" ? item.points : 0;
      nom = String(item.name || "").replace(/\s+/g, " ").trim();
      if (nom && pts > meilleurPoints) {
        meilleurPoints = pts;
        meilleur = nom;
      }
    }
    return { doubles: doubles, meilleur: meilleur };
  }

  function chargeResultat(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var publics = joueursPublics(options.joueurs, lang, options.sansPrenoms !== false);
    var i, bits = [];
    for (i = 0; i < publics.length; i++) {
      bits.push(publics[i].name + " " + pointsTexte(publics[i].points));
    }
    var charge = {
      v: 1,
      l: lang,
      n: typeof options.noms === "number" ? Math.max(0, Math.floor(options.noms)) : 0,
      j: bits.join(" · "),
      d: typeof options.doubles === "number" ? Math.max(0, Math.floor(options.doubles)) : 0,
      m: String(options.meilleur || "").replace(/\s+/g, " ").trim().slice(0, 40)
    };
    if (options.sansPrenoms === false) charge.p = 1;
    if (options.categorie) charge.c = String(options.categorie).replace(/\s+/g, " ").trim().slice(0, 40);
    if (options.solo) {
      charge.o = 1;
      charge.t = String(options.texteSolo || "").replace(/\s+/g, " ").trim().slice(0, 80);
      if (options.niveau) charge.k = String(options.niveau).replace(/\s+/g, " ").trim().slice(0, 20);
    }
    if (options.elimination) {
      charge.x = 1;
      charge.t = String(options.texteElimination || "").replace(/\s+/g, " ").trim().slice(0, 80);
    }
    if (options.coop) {
      charge.k = 1;
      charge.t = String(options.texteCoop || "").replace(/\s+/g, " ").trim().slice(0, 80);
    }
    if (options.equipes) {
      charge.q = 1;
      charge.t = String(options.texteEquipes || "").replace(/\s+/g, " ").trim().slice(0, 80);
    }
    if (options.defi) {
      charge.f = 1;
      charge.u = typeof options.numero === "number" ? Math.max(1, Math.floor(options.numero)) : 1;
      charge.e = typeof options.erreurs === "number" ? Math.max(0, Math.floor(options.erreurs)) : 0;
      charge.s = typeof options.points === "number" && isFinite(options.points) ? options.points : 0;
    }
    return charge;
  }

  function texteCharge(charge) {
    charge = charge || {};
    var lang = langOf(charge.l);
    var titre = lang === "en" ? "The Name Game" : "Le jeu des noms";
    var noms = compteNoms(charge.n, lang);
    var scores = String(charge.j || "").replace(/\s+/g, " ").trim();
    var details = ligneDetails({ lang: lang, doubles: charge.d, meilleur: charge.m, categorie: charge.c });
    var texte;
    if (charge.o) {
      var soloTexte = String(charge.t || "").replace(/\s+/g, " ").trim();
      if (soloTexte) return soloTexte;
      return lang === "en" ? "Solo vs Claudia" : "Solo contre Claudia";
    }
    if (charge.x) {
      var elimTexte = String(charge.t || "").replace(/\s+/g, " ").trim();
      if (elimTexte) return elimTexte;
      return lang === "en" ? "Elimination" : "Élimination";
    }
    if (charge.k && !charge.o) {
      var coopTexte = String(charge.t || "").replace(/\s+/g, " ").trim();
      if (coopTexte) return coopTexte;
      return lang === "en" ? "We scored points together" : "On a fait des points ensemble";
    }
    if (charge.q) {
      var equipesTexte = String(charge.t || "").replace(/\s+/g, " ").trim();
      if (equipesTexte) return equipesTexte;
      return lang === "en" ? "Front team wins" : "L'équipe avant gagne";
    }
    if (charge.f) {
      return texteDefi({
        lang: lang,
        numero: charge.u,
        points: charge.s,
        noms: charge.n,
        erreurs: charge.e,
        sansPrenoms: charge.p !== 1
      });
    }
    texte = scores ? titre + " 🎤 " + scores + " — " + noms : titre + " 🎤 " + noms;
    if (details) texte += " · " + details;
    return texte;
  }

  function encoderResultat(options) {
    var brut = JSON.stringify(chargeResultat(options));
    var encoded = encoder(brut);
    if (encoded.length <= LIMITE_HASH) return encoded;
    var reduit = chargeResultat(options);
    reduit.m = "";
    encoded = encoder(JSON.stringify(reduit));
    if (encoded.length <= LIMITE_HASH) return encoded;
    reduit.d = 0;
    encoded = encoder(JSON.stringify(reduit));
    if (encoded.length <= LIMITE_HASH) return encoded;
    return encoded.slice(0, LIMITE_HASH);
  }

  function decoderResultat(brut) {
    var raw = String(brut == null ? "" : brut);
    if (raw.charAt(0) === "#") raw = raw.slice(1);
    if (raw.indexOf("r=") === 0) raw = raw.slice(2);
    raw = raw.slice(0, LIMITE_HASH);
    var decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch (error) {
      decoded = raw;
    }
    decoded = String(decoded || "").slice(0, LIMITE_HASH);
    var charge = null;
    try {
      charge = JSON.parse(decoded);
    } catch (error) {
      charge = null;
    }
    var texte = decoded;
    if (charge && typeof charge === "object" && !Array.isArray(charge)) {
      texte = texteCharge(charge);
    }
    texte = String(texte || "").slice(0, LIMITE_HASH);
    return {
      brut: raw,
      texte: texte,
      charge: charge && typeof charge === "object" ? charge : null
    };
  }

  function lireHash(hash) {
    var value = String(hash || "");
    if (value.charAt(0) === "#") value = value.slice(1);
    if (value.indexOf("r=") !== 0) return null;
    return decoderResultat(value.slice(2));
  }

  function urlResultat(options) {
    options = options || {};
    return pageJeu(options.page) + "#r=" + encoderResultat(options);
  }

  function paquet(options) {
    options = options || {};
    var sans = options.sansPrenoms !== false;
    var page = pageJeu(options.page);
    var texte = texteResultat({
      lang: options.lang,
      joueurs: options.joueurs,
      noms: options.noms,
      doubles: options.doubles,
      meilleur: options.meilleur,
      mode: options.mode,
      categorie: options.categorie,
      sansPrenoms: sans,
      page: page,
      defi: !!options.defi,
      solo: !!options.solo,
      texteSolo: options.texteSolo,
      elimination: !!options.elimination,
      texteElimination: options.texteElimination,
      coop: !!options.coop,
      texteCoop: options.texteCoop,
      equipes: !!options.equipes,
      texteEquipes: options.texteEquipes,
      niveau: options.niveau,
      numero: options.numero,
      points: options.points,
      erreurs: options.erreurs
    });
    var x = urlX(texte, page);
    var resultat = urlResultat({
      lang: options.lang,
      joueurs: options.joueurs,
      noms: options.noms,
      doubles: options.doubles,
      meilleur: options.meilleur,
      mode: options.mode,
      categorie: options.categorie,
      sansPrenoms: sans,
      page: page,
      defi: !!options.defi,
      solo: !!options.solo,
      texteSolo: options.texteSolo,
      elimination: !!options.elimination,
      texteElimination: options.texteElimination,
      coop: !!options.coop,
      texteCoop: options.texteCoop,
      equipes: !!options.equipes,
      texteEquipes: options.texteEquipes,
      niveau: options.niveau,
      numero: options.numero,
      points: options.points,
      erreurs: options.erreurs
    });
    return {
      texte: texte,
      page: page,
      urlX: x,
      urlFacebook: urlFacebook(page),
      urlResultat: resultat,
      qrJeu: page,
      qrResultat: resultat,
      qrTexte: resultat,
      sansPrenoms: sans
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
    LIMITE_TEXTE: LIMITE_TEXTE,
    LIMITE_HASH: LIMITE_HASH,
    texteResultat: texteResultat,
    texteDefi: texteDefi,
    texteDeBase: texteDeBase,
    ligneDetails: ligneDetails,
    longueurAvecUrl: longueurAvecUrl,
    joueursPublics: joueursPublics,
    statsHistorique: statsHistorique,
    urlX: urlX,
    urlFacebook: urlFacebook,
    urlResultat: urlResultat,
    encoderResultat: encoderResultat,
    decoderResultat: decoderResultat,
    lireHash: lireHash,
    paquet: paquet,
    modulesQr: modulesQr,
    qrNonVide: qrNonVide,
    encoder: encoder
  };
});

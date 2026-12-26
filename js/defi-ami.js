/* Défi lancé à un ami par lien. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DefiAmi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var PAGE = "https://marack69.github.io/Roadtriphelper/";
  var VERSION = 1;
  var PREFIXE = "defi=";
  var LIMITE_FRAGMENT = 400;
  var LIMITE_SURNOM = 20;
  var SCORE_MAX = 9999;
  var MODES = ["chaine", "contre", "categorie", "solo", "defi", "elimination", "coop"];
  var DUREES = [10, 15, 20];
  var CATEGORIES = ["acteurs", "musique", "sportifs"];
  var NIVEAUX = ["facile", "moyen", "difficile"];
  var LIBELLES = {
    chaine: { fr: "classique", en: "classic" },
    contre: { fr: "contre-la-montre", en: "time attack" },
    categorie: { fr: "catégorie imposée", en: "imposed category" },
    solo: { fr: "solo contre Claudia", en: "solo vs Claudia" },
    defi: { fr: "défi du jour", en: "daily challenge" },
    elimination: { fr: "élimination", en: "elimination" },
    coop: { fr: "coopératif", en: "cooperative" }
  };
  var LIBELLES_CAT = {
    acteurs: { fr: "acteurs", en: "actors" },
    musique: { fr: "chanteurs", en: "singers" },
    sportifs: { fr: "sportifs", en: "athletes" }
  };

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function dansListe(liste, value) {
    var i;
    for (i = 0; i < liste.length; i++) {
      if (liste[i] === value) return true;
    }
    return false;
  }

  function modeValide(id) {
    return dansListe(MODES, id);
  }

  function lettreValide(value) {
    return typeof value === "string" && /^[A-Z]$/.test(value);
  }

  function scoreValide(value) {
    return typeof value === "number" && isFinite(value) && Math.floor(value) === value && value >= 0 && value <= SCORE_MAX;
  }

  function dureeValide(value) {
    var n = typeof value === "number" ? value : parseInt(String(value || ""), 10);
    return dansListe(DUREES, n) ? n : 0;
  }

  function categorieValide(id) {
    return dansListe(CATEGORIES, id);
  }

  function niveauValide(id) {
    return dansListe(NIVEAUX, id);
  }

  function nettoyerSurnom(value) {
    var text = String(value == null ? "" : value);
    if (typeof text.normalize === "function") text = text.normalize("NFC");
    text = text.replace(/[\u0000-\u001f\u007f]/g, "");
    text = text.replace(/<[^>]*>/g, "");
    text = text.replace(/[<>&"'`\\!@#$%^*=+?]/g, "");
    text = text.replace(/\s+/g, " ").trim();
    if (text.length > LIMITE_SURNOM) text = text.slice(0, LIMITE_SURNOM).replace(/\s+$/g, "");
    return text;
  }

  function prenomCourt(nom) {
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    var premier = propre.split(" ")[0] || "";
    return nettoyerSurnom(premier);
  }

  function lettreDepuisHistorique(history, lettreDefi) {
    var letter, i, item, tokens, head, folded;
    if (lettreValide(lettreDefi)) return lettreDefi;
    if (!history || !history.length) return "";
    item = history[0];
    head = item && item.name ? String(item.name) : "";
    tokens = head.replace(/\s+/g, " ").trim().split(" ");
    folded = tokens[0] || "";
    if (typeof folded.normalize === "function") {
      folded = folded.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    folded = folded.toUpperCase().replace(/[^A-Z]/g, "");
    letter = folded.charAt(0);
    return lettreValide(letter) ? letter : "";
  }

  function scoreDepuisPartie(options) {
    options = options || {};
    var n = 0;
    var i, pts, rows;
    if (typeof options.points === "number" && isFinite(options.points)) {
      n = Math.floor(options.points);
    } else if (options.joueurs && options.joueurs.length) {
      rows = options.joueurs;
      for (i = 0; i < rows.length; i++) {
        pts = rows[i] && typeof rows[i].points === "number" && isFinite(rows[i].points)
          ? Math.floor(rows[i].points)
          : 0;
        if (pts > n) n = pts;
      }
    }
    if (n < 0) n = 0;
    if (n > SCORE_MAX) n = SCORE_MAX;
    return n;
  }

  function chargeDepuisPartie(options) {
    options = options || {};
    var mode = String(options.mode || options.typeId || "");
    var lettre = lettreValide(options.lettre)
      ? options.lettre
      : lettreDepuisHistorique(options.history, options.lettreDefi);
    var charge, surnom;
    if (!lettreValide(lettre)) lettre = "A";
    if (!modeValide(mode) || !lettreValide(lettre)) return null;
    charge = {
      v: VERSION,
      m: mode,
      l: lettre,
      s: scoreDepuisPartie(options)
    };
    if (mode === "contre") {
      charge.t = dureeValide(options.chrono) || 15;
    }
    if (mode === "categorie") {
      if (!categorieValide(options.categorie)) return null;
      charge.c = options.categorie;
    }
    if (mode === "solo") {
      charge.k = niveauValide(options.niveau) ? options.niveau : "moyen";
      if (categorieValide(options.categorie)) charge.c = options.categorie;
    }
    if (options.inclureSurnom) {
      surnom = nettoyerSurnom(options.surnom || prenomCourt(options.prenom));
      if (surnom) charge.n = surnom;
    }
    return charge;
  }

  function utf8Bytes(text) {
    var s = String(text || "");
    var bytes = [];
    var i, c, extra;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        extra = s.charCodeAt(i + 1);
        if (extra >= 0xdc00 && extra <= 0xdfff) {
          c = 0x10000 + ((c & 0x3ff) << 10) + (extra & 0x3ff);
          i += 1;
          bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
        } else {
          bytes.push(0xef, 0xbf, 0xbd);
        }
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function bytesUtf8(bytes) {
    var out = "";
    var i = 0;
    var c, c2, c3, c4;
    while (i < bytes.length) {
      c = bytes[i++];
      if (c < 0x80) out += String.fromCharCode(c);
      else if ((c & 0xe0) === 0xc0 && i < bytes.length) {
        c2 = bytes[i++];
        out += String.fromCharCode(((c & 0x1f) << 6) | (c2 & 0x3f));
      } else if ((c & 0xf0) === 0xe0 && i + 1 < bytes.length) {
        c2 = bytes[i++];
        c3 = bytes[i++];
        out += String.fromCharCode(((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f));
      } else if ((c & 0xf8) === 0xf0 && i + 2 < bytes.length) {
        c2 = bytes[i++];
        c3 = bytes[i++];
        c4 = bytes[i++];
        c = ((c & 0x07) << 18) | ((c2 & 0x3f) << 12) | ((c3 & 0x3f) << 6) | (c4 & 0x3f);
        c -= 0x10000;
        out += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 0x3ff));
      } else {
        return null;
      }
    }
    return out;
  }

  function base64UrlDepuisBytes(bytes) {
    var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var out = "";
    var i, n;
    for (i = 0; i < bytes.length; i += 3) {
      n = (bytes[i] << 16) | ((i + 1 < bytes.length ? bytes[i + 1] : 0) << 8) | (i + 2 < bytes.length ? bytes[i + 2] : 0);
      out += alphabet.charAt((n >> 18) & 63);
      out += alphabet.charAt((n >> 12) & 63);
      if (i + 1 < bytes.length) out += alphabet.charAt((n >> 6) & 63);
      if (i + 2 < bytes.length) out += alphabet.charAt(n & 63);
    }
    return out;
  }

  function bytesDepuisBase64Url(text) {
    var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var raw = String(text || "").replace(/=+$/g, "");
    var bytes = [];
    var i, n, a, b, c, d;
    if (!raw || /[^A-Za-z0-9\-_]$/.test(raw) || /[^A-Za-z0-9\-_]/.test(raw)) return null;
    if (raw.length % 4 === 1) return null;
    for (i = 0; i < raw.length; i += 4) {
      a = alphabet.indexOf(raw.charAt(i));
      b = alphabet.indexOf(raw.charAt(i + 1));
      c = i + 2 < raw.length ? alphabet.indexOf(raw.charAt(i + 2)) : 0;
      d = i + 3 < raw.length ? alphabet.indexOf(raw.charAt(i + 3)) : 0;
      if (a < 0 || b < 0 || (i + 2 < raw.length && c < 0) || (i + 3 < raw.length && d < 0)) return null;
      n = (a << 18) | (b << 12) | (c << 6) | d;
      bytes.push((n >> 16) & 255);
      if (i + 2 < raw.length) bytes.push((n >> 8) & 255);
      if (i + 3 < raw.length) bytes.push(n & 255);
    }
    return bytes;
  }

  function encoderCharge(charge) {
    var json = JSON.stringify(charge || {});
    return base64UrlDepuisBytes(utf8Bytes(json));
  }

  function decoderCharge(brut) {
    var bytes = bytesDepuisBase64Url(brut);
    var texte, charge;
    if (!bytes) return null;
    texte = bytesUtf8(bytes);
    if (texte == null) return null;
    try {
      charge = JSON.parse(texte);
    } catch (error) {
      return null;
    }
    if (!charge || typeof charge !== "object" || Array.isArray(charge)) return null;
    return charge;
  }

  function validerCharge(charge) {
    var out, surnom;
    if (!charge || typeof charge !== "object" || Array.isArray(charge)) return null;
    if (charge.v !== VERSION) return null;
    if (!modeValide(charge.m)) return null;
    if (!lettreValide(charge.l)) return null;
    if (!scoreValide(charge.s)) return null;
    out = { v: VERSION, m: charge.m, l: charge.l, s: charge.s };
    if (charge.m === "contre") {
      if (!dureeValide(charge.t)) return null;
      out.t = charge.t;
    } else if (charge.t != null) {
      return null;
    }
    if (charge.m === "categorie") {
      if (!categorieValide(charge.c)) return null;
      out.c = charge.c;
    } else if (charge.m === "solo") {
      if (charge.k != null && !niveauValide(charge.k)) return null;
      out.k = niveauValide(charge.k) ? charge.k : "moyen";
      if (charge.c != null && charge.c !== "") {
        if (!categorieValide(charge.c)) return null;
        out.c = charge.c;
      }
    } else if (charge.c != null) {
      return null;
    }
    if (charge.m !== "solo" && charge.k != null) return null;
    if (charge.n != null && charge.n !== "") {
      surnom = nettoyerSurnom(charge.n);
      if (!surnom) return null;
      out.n = surnom;
    }
    return out;
  }

  function extraireFragment(hash) {
    var value = String(hash || "");
    if (value.charAt(0) === "#") value = value.slice(1);
    if (value.indexOf(PREFIXE) !== 0) return null;
    return value.slice(PREFIXE.length);
  }

  function lireHash(hash) {
    var brut = extraireFragment(hash);
    var charge, valide;
    if (brut == null) return { present: false, ok: false, charge: null };
    if (!brut || brut.length > LIMITE_FRAGMENT) {
      return { present: true, ok: false, charge: null };
    }
    charge = decoderCharge(brut);
    valide = validerCharge(charge);
    if (!valide) return { present: true, ok: false, charge: null };
    return { present: true, ok: true, charge: valide };
  }

  function pageJeu(page) {
    var url = String(page || PAGE);
    return url || PAGE;
  }

  function urlDefi(options) {
    options = options || {};
    var charge = options.charge || chargeDepuisPartie(options);
    if (!charge) return "";
    charge = validerCharge(charge);
    if (!charge) return "";
    return pageJeu(options.page) + "#" + PREFIXE + encoderCharge(charge);
  }

  function fragmentDefi(options) {
    var url = urlDefi(options);
    var i = url.indexOf("#");
    return i === -1 ? "" : url.slice(i);
  }

  function libelleMode(mode, lang) {
    var row = LIBELLES[mode];
    if (!row) return mode || "";
    return langOf(lang) === "en" ? row.en : row.fr;
  }

  function commenceParVoyelle(nom) {
    var text = String(nom || "").replace(/^\s+/, "");
    var first, folded;
    if (!text) return false;
    first = text.charAt(0);
    folded = first;
    if (typeof folded.normalize === "function") {
      folded = folded.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    folded = folded.toLowerCase();
    if (/^[aeiouy]/.test(folded)) return true;
    /* h muet : on élide aussi (Défi d'Henri). */
    if (folded === "h") return true;
    return false;
  }

  function deDevant(nom) {
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    if (!propre) return "d'un ami";
    return (commenceParVoyelle(propre) ? "d'" : "de ") + propre;
  }

  function texteAccueil(charge, lang) {
    charge = validerCharge(charge) || charge || {};
    var code = langOf(lang);
    var qui = charge.n ? charge.n : (code === "en" ? "a friend" : "un ami");
    var mode = libelleMode(charge.m, code);
    var extra = "";
    if (charge.m === "categorie" && charge.c) {
      extra = " (" + (LIBELLES_CAT[charge.c] ? LIBELLES_CAT[charge.c][code] : charge.c) + ")";
    }
    if (charge.m === "contre" && charge.t) {
      extra = code === "en" ? " (" + charge.t + " s)" : " (" + charge.t + " s)";
    }
    if (code === "en") {
      return "Challenge from " + qui + ": beat " + charge.s + " points in " + mode + extra + ", starting letter " + charge.l;
    }
    return "Défi " + deDevant(qui) + " : battre " + charge.s + " points en " + mode + extra + ", lettre de départ " + charge.l;
  }

  function texteInvalide(lang) {
    return langOf(lang) === "en" ? "This challenge link is not valid." : "Ce lien de défi n'est pas valide.";
  }

  function texteResultat(score, cible, lang) {
    var n = typeof score === "number" && isFinite(score) ? Math.floor(score) : 0;
    var but = typeof cible === "number" && isFinite(cible) ? Math.floor(cible) : 0;
    var code = langOf(lang);
    if (n > but) {
      return code === "en"
        ? "Challenge beaten: " + n + " points, target " + but + "."
        : "Défi battu : " + n + " points, à battre " + but + ".";
    }
    return code === "en"
      ? "Challenge not beaten: " + n + " points, target " + but + "."
      : "Défi non battu : " + n + " points, à battre " + but + ".";
  }

  function battu(score, cible) {
    var n = typeof score === "number" && isFinite(score) ? score : 0;
    var but = typeof cible === "number" && isFinite(cible) ? cible : 0;
    return n > but;
  }

  function compteSerie(charge) {
    return !(charge && charge.m === "defi");
  }

  function pertinent(mode) {
    return modeValide(mode);
  }

  return {
    PAGE: PAGE,
    VERSION: VERSION,
    PREFIXE: PREFIXE,
    LIMITE_FRAGMENT: LIMITE_FRAGMENT,
    LIMITE_SURNOM: LIMITE_SURNOM,
    SCORE_MAX: SCORE_MAX,
    MODES: MODES.slice(),
    DUREES: DUREES.slice(),
    CATEGORIES: CATEGORIES.slice(),
    NIVEAUX: NIVEAUX.slice(),
    modeValide: modeValide,
    lettreValide: lettreValide,
    scoreValide: scoreValide,
    dureeValide: dureeValide,
    categorieValide: categorieValide,
    niveauValide: niveauValide,
    nettoyerSurnom: nettoyerSurnom,
    prenomCourt: prenomCourt,
    lettreDepuisHistorique: lettreDepuisHistorique,
    scoreDepuisPartie: scoreDepuisPartie,
    chargeDepuisPartie: chargeDepuisPartie,
    encoderCharge: encoderCharge,
    decoderCharge: decoderCharge,
    validerCharge: validerCharge,
    extraireFragment: extraireFragment,
    lireHash: lireHash,
    urlDefi: urlDefi,
    fragmentDefi: fragmentDefi,
    libelleMode: libelleMode,
    texteAccueil: texteAccueil,
    commenceParVoyelle: commenceParVoyelle,
    deDevant: deDevant,
    texteInvalide: texteInvalide,
    texteResultat: texteResultat,
    battu: battu,
    compteSerie: compteSerie,
    pertinent: pertinent
  };
});

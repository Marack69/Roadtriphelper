/* Connexion Google par redirection, sans fenêtre popup.
   Lecture du fragment, state, nonce : aucun DOM obligatoire. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.CompteGoogle = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLIENT_ID = "922092993365-n1tiuf54vbv0cnjbsevugeh8of5rur3m.apps.googleusercontent.com";
  var REDIRECT_URI = "https://kekun.ca/alpha/connexion/google";
  var CLE_NONCE = "kekun-google-nonce";
  var CLE_STATE = "kekun-google-state";
  var CLE_QR = "kekun-google-qr";
  var CLE_RETOUR = "kekun-google-retour";

  function aleatoire() {
    var octets = [];
    var i;
    var n;
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      var buf = new Uint8Array(16);
      crypto.getRandomValues(buf);
      for (i = 0; i < buf.length; i++) octets.push(buf[i]);
    } else {
      for (i = 0; i < 16; i++) octets.push(Math.floor(Math.random() * 256));
    }
    var out = "";
    for (i = 0; i < octets.length; i++) {
      n = octets[i];
      out += (n < 16 ? "0" : "") + n.toString(16);
    }
    return out;
  }

  function lireFragment(hash) {
    var texte = String(hash || "");
    var out = { id_token: "", state: "", nonce: "", error: "" };
    var parts;
    var i;
    var paire;
    var cle;
    var val;
    if (texte.charAt(0) === "#") texte = texte.slice(1);
    if (!texte) return out;
    parts = texte.split("&");
    for (i = 0; i < parts.length; i++) {
      paire = parts[i].split("=");
      cle = decodeURIComponent(paire[0] || "").replace(/\+/g, " ");
      val = decodeURIComponent((paire.slice(1).join("=") || "").replace(/\+/g, " "));
      if (cle === "id_token" || cle === "state" || cle === "nonce" || cle === "error") out[cle] = val;
    }
    return out;
  }

  function b64urlVersTexte(brut) {
    var texte = String(brut || "").replace(/-/g, "+").replace(/_/g, "/");
    while (texte.length % 4) texte += "=";
    if (typeof atob === "function") {
      try { return decodeURIComponent(escape(atob(texte))); } catch (error) {
        try { return atob(texte); } catch (error2) { return ""; }
      }
    }
    if (typeof Buffer !== "undefined") {
      try { return Buffer.from(texte, "base64").toString("utf8"); } catch (error3) { return ""; }
    }
    return "";
  }

  function lireChargeUtile(idToken) {
    var parts = String(idToken || "").split(".");
    var json;
    if (parts.length < 2) return null;
    try {
      json = JSON.parse(b64urlVersTexte(parts[1]));
    } catch (error) {
      return null;
    }
    return json && typeof json === "object" ? json : null;
  }

  function lireNonceJeton(idToken) {
    var charge = lireChargeUtile(idToken);
    return charge && typeof charge.nonce === "string" ? charge.nonce : "";
  }

  function verifierRetour(fragment, memoire) {
    fragment = fragment || {};
    memoire = memoire || {};
    if (fragment.error) return { ok: false, raison: "erreur", credential: "" };
    if (!fragment.id_token) return { ok: false, raison: "jeton", credential: "" };
    if (!memoire.state || !fragment.state || fragment.state !== memoire.state) {
      return { ok: false, raison: "state", credential: "" };
    }
    if (!memoire.nonce || lireNonceJeton(fragment.id_token) !== memoire.nonce) {
      return { ok: false, raison: "nonce", credential: "" };
    }
    return { ok: true, raison: "", credential: fragment.id_token };
  }

  function urlAuth(nonce, state) {
    return "https://accounts.google.com/o/oauth2/v2/auth?client_id=" + encodeURIComponent(CLIENT_ID) +
      "&response_type=id_token&scope=openid%20email&redirect_uri=" + encodeURIComponent(REDIRECT_URI) +
      "&nonce=" + encodeURIComponent(nonce) +
      "&state=" + encodeURIComponent(state);
  }

  function nomIntegre(ua) {
    var text = String(ua || "");
    if (/Tesla/i.test(text)) return "";
    if (/Instagram/i.test(text)) return "Instagram";
    if (/Messenger/i.test(text)) return "Messenger";
    if (/FB_IAB|FBAN|FBAV|FB4A/i.test(text)) return "Facebook";
    if (/Twitter|TwitterAndroid|\bX\/|XAndroid/i.test(text)) return "X";
    if (/\bLine\//i.test(text)) return "Line";
    if (/Android/i.test(text) && (/;\s*wv\)/i.test(text) || /WebView/i.test(text))) return "WebView";
    return "";
  }

  function estAndroid(ua) {
    return /Android/i.test(String(ua || ""));
  }

  function estTelephone(ua) {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(String(ua || ""));
  }

  function lienChrome(href) {
    var bare = String(href || "").replace(/^https?:\/\//i, "");
    return "intent://" + bare + "#Intent;scheme=https;package=com.android.chrome;end";
  }

  function preparerDepart(storage, options) {
    options = options || {};
    var nonce = aleatoire();
    var state = aleatoire();
    if (storage && storage.setItem) {
      storage.setItem(CLE_NONCE, nonce);
      storage.setItem(CLE_STATE, state);
      if (options.qr) storage.setItem(CLE_QR, String(options.qr));
      else if (storage.removeItem) storage.removeItem(CLE_QR);
      storage.setItem(CLE_RETOUR, options.retour ? String(options.retour) : "");
    }
    return { nonce: nonce, state: state, url: urlAuth(nonce, state) };
  }

  function lireMemoire(storage) {
    storage = storage || {};
    function lire(cle) {
      try { return storage.getItem ? (storage.getItem(cle) || "") : ""; } catch (error) { return ""; }
    }
    return {
      nonce: lire(CLE_NONCE),
      state: lire(CLE_STATE),
      qr: lire(CLE_QR),
      retour: lire(CLE_RETOUR)
    };
  }

  function oublierMemoire(storage) {
    if (!storage || !storage.removeItem) return;
    try {
      storage.removeItem(CLE_NONCE);
      storage.removeItem(CLE_STATE);
      storage.removeItem(CLE_QR);
      storage.removeItem(CLE_RETOUR);
    } catch (error) { /* ignore */ }
  }

  function cheminRetourSur(chemin) {
    var texte = String(chemin || "");
    if (!texte) return false;
    if (texte.indexOf("//") === 0 || texte.indexOf("/\\") === 0) return false;
    if (texte.charAt(0) === "/") return true;
    if (texte.indexOf("./") === 0) return true;
    return false;
  }

  function urlRetour(memoire) {
    memoire = memoire || {};
    if (memoire.qr) return "./?qr=" + encodeURIComponent(memoire.qr);
    if (cheminRetourSur(memoire.retour)) return String(memoire.retour);
    return "/alpha/";
  }

  return {
    CLIENT_ID: CLIENT_ID,
    REDIRECT_URI: REDIRECT_URI,
    CLE_NONCE: CLE_NONCE,
    CLE_STATE: CLE_STATE,
    CLE_QR: CLE_QR,
    CLE_RETOUR: CLE_RETOUR,
    aleatoire: aleatoire,
    lireFragment: lireFragment,
    lireNonceJeton: lireNonceJeton,
    verifierRetour: verifierRetour,
    urlAuth: urlAuth,
    nomIntegre: nomIntegre,
    estAndroid: estAndroid,
    estTelephone: estTelephone,
    lienChrome: lienChrome,
    preparerDepart: preparerDepart,
    lireMemoire: lireMemoire,
    oublierMemoire: oublierMemoire,
    cheminRetourSur: cheminRetourSur,
    urlRetour: urlRetour
  };
});

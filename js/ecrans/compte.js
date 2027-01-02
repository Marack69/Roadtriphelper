/* Écran de compte KeKun : connexion Google, QR Tesla, invités et passagers liés. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  var URL_DEFAUT = "https://jeu-des-noms-amis.marack.workers.dev";
  var GOOGLE_CLIENT_ID = "922092993365-n1tiuf54vbv0cnjbsevugeh8of5rur3m.apps.googleusercontent.com";
  var CLE_COMPTE = "kekun-compte-v1";
  var CLE_PASSAGERS = "kekun-passagers-v1";
  var MODES_HOTE = [
    "btn-new-game",
    "btn-contre",
    "btn-defi-jour",
    "btn-categorie",
    "btn-elimination",
    "btn-coop",
    "btn-equipes",
    "btn-vrai-faux"
  ];

  var ouvert = false;
  var modeEnAttente = "";
  var vueTesla = false;
  var qrCourant = null;
  var timerSonde = 0;
  var gisCharge = false;
  var gisInit = false;
  var passagerCandidat = null;
  var amisCharges = [];
  var suppressionConfirm = false;

  function $(id) {
    return document.getElementById(id);
  }

  function jeu() {
    return Kekun.jeu || null;
  }

  function urlBase() {
    if (root.Amis && root.Amis.URL_BASE) return String(root.Amis.URL_BASE).replace(/\/$/, "");
    return URL_DEFAUT;
  }

  function lang() {
    if (root.Phrases && typeof root.Phrases.lang === "function") {
      return root.Phrases.lang() === "en" ? "en" : "fr";
    }
    return "fr";
  }

  function estEn() {
    return lang() === "en";
  }

  function t(fr, en) {
    return estEn() ? en : fr;
  }

  function estTesla() {
    try {
      if (new URLSearchParams(location.search).get("tesla") === "1") return true;
    } catch (error) { /* ignore */ }
    return !!(root.Enregistre && typeof root.Enregistre.tesla === "function" && root.Enregistre.tesla(navigator.userAgent || ""));
  }

  function lireCompte() {
    try {
      var raw = localStorage.getItem(CLE_COMPTE);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data.session !== "string" || !data.session) return null;
      return {
        session: data.session,
        compte: data.compte && typeof data.compte === "object" ? {
          id: String(data.compte.id || ""),
          courriel_masque: String(data.compte.courriel_masque || ""),
          profil_ami_lie: !!data.compte.profil_ami_lie
        } : null
      };
    } catch (error) {
      return null;
    }
  }

  function sauverCompte(etat) {
    try {
      if (!etat || !etat.session) {
        localStorage.removeItem(CLE_COMPTE);
      } else {
        localStorage.setItem(CLE_COMPTE, JSON.stringify({
          session: etat.session,
          compte: etat.compte || null
        }));
      }
    } catch (error) { /* ignore */ }
    notifierChangement();
  }

  function estConnecte() {
    var c = lireCompte();
    return !!(c && c.session);
  }

  function lirePassagers() {
    try {
      var raw = sessionStorage.getItem(CLE_PASSAGERS);
      if (!raw) return [];
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function sauverPassagers(list) {
    var propre = Array.isArray(list) ? list : [];
    try {
      sessionStorage.setItem(CLE_PASSAGERS, JSON.stringify(propre));
    } catch (error) { /* ignore */ }
    var J = jeu();
    if (J && J.game) J.game.passagersLies = propre.slice();
  }

  function magasinAmis() {
    if (root.Amis && typeof root.Amis.openLocal === "function") {
      try { return root.Amis.openLocal(); } catch (error) { return null; }
    }
    return null;
  }

  function etatAge() {
    var store = magasinAmis();
    var etat = store ? store.lire() : null;
    if (!etat || etat.anneeNaissance == null) return "annee";
    if (root.Amis && typeof root.Amis.moinsDe14Possible === "function" && root.Amis.moinsDe14Possible(etat.anneeNaissance)) {
      return etat.consentementParent === true ? "ok" : "parent";
    }
    return "ok";
  }

  function profilAmiLocal() {
    var store = magasinAmis();
    var etat = store ? store.lire() : null;
    if (!etat || !etat.code || !etat.secret) return null;
    return etat;
  }

  function afficherMsg(texte, type) {
    var node = $("compte-msg");
    if (!node) return;
    node.textContent = texte || "";
    node.hidden = !texte;
    node.className = "msg" + (type === "bad" ? " bad" : (type === "ok" ? " ok" : ""));
  }

  function arreterSonde() {
    if (timerSonde) {
      clearTimeout(timerSonde);
      timerSonde = 0;
    }
  }

  function dessinerQr(host, texte) {
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    if (!texte || !root.Partage || typeof root.Partage.modulesQr !== "function") return;
    var grid = root.Partage.modulesQr(texte);
    if (!grid.length) return;
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + grid.length + " " + grid.length);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("aria-hidden", "true");
    var fond = document.createElementNS(ns, "rect");
    fond.setAttribute("width", String(grid.length));
    fond.setAttribute("height", String(grid.length));
    fond.setAttribute("fill", "#ffffff");
    svg.appendChild(fond);
    var r, c, cell;
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        if (!grid[r][c]) continue;
        cell = document.createElementNS(ns, "rect");
        cell.setAttribute("x", String(c));
        cell.setAttribute("y", String(r));
        cell.setAttribute("width", "1");
        cell.setAttribute("height", "1");
        cell.setAttribute("fill", "#111111");
        svg.appendChild(cell);
      }
    }
    host.appendChild(svg);
  }

  function appelApi(chemin, options) {
    options = options || {};
    var headers = { "Content-Type": "application/json" };
    var courant = lireCompte();
    if (options.auth && courant && courant.session) {
      headers.Authorization = "Bearer " + courant.session;
    }
    return fetch(urlBase() + chemin, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      });
    });
  }

  function remplirAnnees() {
    var sel = $("compte-annee-choix");
    if (!sel || sel.options.length > 1) return;
    var now = new Date().getFullYear();
    var opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = t("Choisir l'année", "Select year");
    sel.appendChild(opt0);
    for (var y = now; y >= 1910; y--) {
      var opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      sel.appendChild(opt);
    }
  }

  function chargerGoogle() {
    if (vueTesla || estTesla()) return;
    var host = $("compte-google-btn");
    if (!host) return;
    if (root.google && root.google.accounts && root.google.accounts.id) {
      initialiserGoogle();
      return;
    }
    if (gisCharge) return;
    gisCharge = true;
    var script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = function () {
      initialiserGoogle();
    };
    script.onerror = function () {
      gisCharge = false;
      var note = $("compte-google-note");
      if (note) {
        note.hidden = false;
        note.textContent = t(
          "Le bouton Google n'a pas pu charger (hors ligne ou bloqué). Tu peux utiliser le code QR.",
          "Google sign-in could not load (offline or blocked). You can use the QR code."
        );
      }
    };
    document.head.appendChild(script);
  }

  function initialiserGoogle() {
    var host = $("compte-google-btn");
    if (!host || !root.google || !root.google.accounts || !root.google.accounts.id) return;
    if (!gisInit) {
      gisInit = true;
      root.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: surJetonGoogle
      });
    }
    while (host.firstChild) host.removeChild(host.firstChild);
    root.google.accounts.id.renderButton(host, {
      theme: "filled_black",
      size: "large",
      shape: "pill",
      text: "signin_with",
      locale: estEn() ? "en" : "fr",
      width: 280
    });
  }

  function surJetonGoogle(response) {
    if (!response || !response.credential) {
      afficherMsg(t("Connexion Google annulée.", "Google sign-in cancelled."), "bad");
      return;
    }
    afficherMsg(t("Connexion en cours…", "Signing in…"), "");
    appelApi("/compte/google", {
      method: "POST",
      body: { credential: response.credential }
    }).then(function (rep) {
      if (!rep.ok || !rep.data || !rep.data.session) {
        afficherMsg(t("Impossible de valider la connexion Google. Réessaie.", "Could not verify Google sign-in. Please try again."), "bad");
        return;
      }
      sauverCompte({ session: rep.data.session, compte: rep.data.compte || null });
      afficherMsg(t("Compte connecté.", "Account signed in."), "ok");
      peindre();
      reprendreModeSiPret();
    }).catch(function () {
      afficherMsg(t("Serveur injoignable. Vérifie la connexion.", "Server unreachable. Check your connection."), "bad");
    });
  }

  function demarrerQrTesla() {
    arreterSonde();
    qrCourant = null;
    if ($("compte-qr-etat")) {
      $("compte-qr-etat").textContent = t("Préparation du code QR…", "Preparing QR code…");
    }
    if ($("compte-code-court")) $("compte-code-court").textContent = "— — — —";
    appelApi("/compte/qr", { method: "POST" }).then(function (rep) {
      if (!rep.ok || !rep.data || !rep.data.code) {
        if ($("compte-qr-etat")) {
          $("compte-qr-etat").textContent = rep.status === 429
            ? t("Trop de demandes de code QR aujourd'hui. Réessaie plus tard.", "Too many QR requests today. Try again later.")
            : t("Impossible de créer le code QR. Réessaie.", "Could not create QR code. Try again.");
        }
        return;
      }
      qrCourant = rep.data;
      peindreQr();
      planifierSonde();
    }).catch(function () {
      if ($("compte-qr-etat")) {
        $("compte-qr-etat").textContent = t("Serveur injoignable pour le code QR.", "Server unreachable for QR code.");
      }
    });
  }

  function peindreQr() {
    if (!qrCourant) return;
    dessinerQr($("compte-qr-svg"), qrCourant.url || ("https://kekun.ca/alpha/connexion/?qr=" + qrCourant.code));
    var code = String(qrCourant.code_court || "").toUpperCase();
    if ($("compte-code-court")) {
      $("compte-code-court").textContent = code.split("").join(" ");
    }
    if ($("compte-qr-etat")) {
      $("compte-qr-etat").textContent = t(
        "Scanne avec ton téléphone et confirme ce code court. Expiration dans 5 min.",
        "Scan with your phone and confirm this short code. Expires in 5 min."
      );
    }
  }

  function planifierSonde() {
    arreterSonde();
    if (!ouvert || !qrCourant || !qrCourant.code || estConnecte()) return;
    timerSonde = setTimeout(sonderQr, 3000);
  }

  function sonderQr() {
    if (!ouvert || !qrCourant || !qrCourant.code || estConnecte()) return;
    var code = qrCourant.code;
    appelApi("/compte/qr/" + encodeURIComponent(code), { method: "GET" }).then(function (rep) {
      if (!ouvert || !qrCourant || qrCourant.code !== code) return;
      if (!rep.ok || !rep.data) {
        planifierSonde();
        return;
      }
      if (rep.data.etat === "approuve" && rep.data.session) {
        arreterSonde();
        sauverCompte({ session: rep.data.session, compte: null });
        verifierSession(function () {
          afficherMsg(t("Tesla connectée à ton compte KeKun !", "Tesla signed in to your KeKun account!"), "ok");
          peindre();
          reprendreModeSiPret();
        });
        return;
      }
      if (rep.data.etat === "expire") {
        arreterSonde();
        if ($("compte-qr-etat")) {
          $("compte-qr-etat").textContent = t("Code QR expiré. Demande un nouveau code.", "QR code expired. Request a new code.");
        }
        return;
      }
      if (rep.data.etat === "bloque") {
        arreterSonde();
        if ($("compte-qr-etat")) {
          $("compte-qr-etat").textContent = t("Code bloqué après trop d'essais. Demande un nouveau code.", "Code blocked after too many tries. Request a new code.");
        }
        return;
      }
      planifierSonde();
    }).catch(function () {
      planifierSonde();
    });
  }

  function verifierSession(done) {
    var c = lireCompte();
    if (!c || !c.session) {
      if (done) done(false);
      return;
    }
    appelApi("/compte/moi", { method: "GET", auth: true }).then(function (rep) {
      if (rep.status === 401) {
        sauverCompte(null);
        if (done) done(false);
        peindre();
        return;
      }
      if (rep.ok && rep.data && rep.data.compte) {
        sauverCompte({ session: c.session, compte: rep.data.compte });
      }
      if (done) done(true);
      peindre();
    }).catch(function () {
      if (done) done(true);
    });
  }

  function lierProfilAmi() {
    var ami = profilAmiLocal();
    if (!estConnecte() || !ami) {
      afficherMsg(t("Aucun profil d'ami local à lier.", "No local friend profile to link."), "bad");
      return Promise.resolve(false);
    }
    afficherMsg(t("Liaison du profil d'ami…", "Linking friend profile…"), "");
    return appelApi("/compte/lier-profil-ami", {
      method: "POST",
      auth: true,
      body: { code_ami: ami.code, preuve: ami.secret }
    }).then(function (rep) {
      if (!rep.ok) {
        afficherMsg(t("Impossible de lier le profil d'ami.", "Could not link friend profile."), "bad");
        return false;
      }
      var c = lireCompte();
      if (c) {
        c.compte = c.compte || {};
        c.compte.profil_ami_lie = true;
        sauverCompte(c);
      }
      afficherMsg(t("Profil d'ami lié à ton compte KeKun.", "Friend profile linked to your KeKun account."), "ok");
      peindre();
      return true;
    }).catch(function () {
      afficherMsg(t("Serveur injoignable.", "Server unreachable."), "bad");
      return false;
    });
  }

  function deconnecter() {
    var c = lireCompte();
    if (!c) return;
    appelApi("/compte/deconnexion", { method: "POST", auth: true }).catch(function () {}).then(function () {
      sauverCompte(null);
      suppressionConfirm = false;
      afficherMsg(t("Tu es déconnecté.", "You are signed out."), "ok");
      peindre();
    });
  }

  function supprimerCompte() {
    var c = lireCompte();
    if (!c) return;
    appelApi("/compte", { method: "DELETE", auth: true }).then(function (rep) {
      if (!rep.ok && rep.status !== 401) {
        afficherMsg(t("La suppression a échoué. Réessaie.", "Deletion failed. Please try again."), "bad");
        return;
      }
      sauverCompte(null);
      suppressionConfirm = false;
      afficherMsg(t("Compte supprimé. Tes données locales restent sur cet appareil.", "Account deleted. Your local data stays on this device."), "ok");
      peindre();
    }).catch(function () {
      afficherMsg(t("Serveur injoignable.", "Server unreachable."), "bad");
    });
  }

  function chargerAmisHote() {
    var ami = profilAmiLocal();
    if (!ami || !root.Amis || typeof root.Amis.listerAmis !== "function") return;
    root.Amis.listerAmis({ etat: ami }).then(function (data) {
      amisCharges = Array.isArray(data && data.amis) ? data.amis : [];
      peindreListeAmisHote();
    }).catch(function () {
      amisCharges = [];
      peindreListeAmisHote();
    });
  }

  function peindreListeAmisHote() {
    var host = $("compte-passager-amis");
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    if (!amisCharges.length) {
      var vide = document.createElement("p");
      vide.className = "hint";
      vide.textContent = t("Aucun ami en ligne trouvé. Utilise un code d'ami ou le QR.", "No online friends found. Use a friend code or QR.");
      host.appendChild(vide);
      return;
    }
    var i, item, btn;
    for (i = 0; i < amisCharges.length; i++) {
      item = amisCharges[i];
      if (!item) continue;
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn secondary compte-ami-choix";
      btn.textContent = (item.surnom || item.code || "Ami") + (item.code ? " (" + item.code + ")" : "");
      btn.setAttribute("data-code", String(item.code || item.id || ""));
      btn.setAttribute("data-surnom", String(item.surnom || item.code || "Ami"));
      btn.addEventListener("click", function () {
        ouvrirConsentementPassager({
          code: this.getAttribute("data-code"),
          surnom: this.getAttribute("data-surnom"),
          source: "ami"
        });
      });
      host.appendChild(btn);
    }
  }

  function ouvrirConsentementPassager(candidat) {
    passagerCandidat = candidat;
    var box = $("compte-passager-consent");
    if (!box) return;
    box.hidden = false;
    if ($("compte-consent-question")) {
      $("compte-consent-question").textContent = t(
        "Ajouter le score de « " + candidat.surnom + " » à cette partie ? Le passager doit confirmer lui-même.",
        "Add \"" + candidat.surnom + "\"'s score to this game? The passenger must confirm."
      );
    }
    if ($("compte-consent-ok")) $("compte-consent-ok").checked = false;
    if ($("compte-consent-mineur")) $("compte-consent-mineur").checked = false;
    if ($("compte-consent-msg")) {
      $("compte-consent-msg").hidden = true;
      $("compte-consent-msg").textContent = "";
    }
  }

  function confirmerPassager() {
    if (!passagerCandidat) return;
    var msg = $("compte-consent-msg");
    var ok = $("compte-consent-ok") && $("compte-consent-ok").checked;
    var mineurSansParent = $("compte-consent-mineur") && $("compte-consent-mineur").checked;
    if (mineurSansParent) {
      if (msg) {
        msg.hidden = false;
        msg.textContent = t(
          "Moins de 14 ans sans consentement parental : ce passager joue comme invité, avec un score local seulement.",
          "Under 14 without parental consent: this passenger plays as a local guest only."
        );
      }
      return;
    }
    if (!ok) {
      if (msg) {
        msg.hidden = false;
        msg.textContent = t(
          "Le passager doit cocher son accord avant d'ajouter son score.",
          "The passenger must check consent before linking their score."
        );
      }
      return;
    }
    var list = lirePassagers();
    var existe = list.some(function (p) { return p.code === passagerCandidat.code; });
    if (!existe) {
      list.push({
        code: passagerCandidat.code,
        surnom: passagerCandidat.surnom,
        consentement: true
      });
      sauverPassagers(list);
    }
    passagerCandidat = null;
    if ($("compte-passager-consent")) $("compte-passager-consent").hidden = true;
    peindrePassagersLies();
  }

  function peindrePassagersLies() {
    var host = $("compte-passagers-lies");
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    var list = lirePassagers();
    if (!list.length) {
      var vide = document.createElement("li");
      vide.className = "empty";
      vide.textContent = t(
        "Aucun passager lié. Les passagers ajoutés par leur prénom jouent en invités (scores locaux).",
        "No linked passengers. Passengers added by first name play as guests (local scores)."
      );
      host.appendChild(vide);
      return;
    }
    var i, li, span, btn;
    for (i = 0; i < list.length; i++) {
      li = document.createElement("li");
      li.className = "compte-passager-item";
      span = document.createElement("span");
      span.textContent = list[i].surnom + (list[i].code ? " · " + list[i].code : "");
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn secondary";
      btn.textContent = t("Retirer", "Remove");
      btn.setAttribute("data-code", list[i].code);
      btn.addEventListener("click", function () {
        var cible = this.getAttribute("data-code");
        var reste = lirePassagers().filter(function (p) { return p.code !== cible; });
        sauverPassagers(reste);
        peindrePassagersLies();
      });
      li.appendChild(span);
      li.appendChild(btn);
      host.appendChild(li);
    }
  }

  function peindreQrPassager() {
    var host = $("compte-passager-qr-svg");
    if (!host) return;
    var base = "https://kekun.ca/alpha/";
    try {
      if (location.origin && /^https?:/i.test(location.origin)) {
        base = location.origin + location.pathname;
      }
    } catch (error) { /* ignore */ }
    var ami = profilAmiLocal();
    var lien = base + (ami && ami.code ? "?passager=1&hote=" + encodeURIComponent(ami.code) : "?passager=1");
    dessinerQr(host, lien);
  }

  function traduireTextes() {
    if ($("btn-compte")) {
      $("btn-compte").textContent = estConnecte()
        ? t("Mon compte KeKun", "My KeKun account")
        : t("Compte KeKun", "KeKun account");
    }
    if ($("compte-titre")) $("compte-titre").textContent = t("Compte KeKun", "KeKun account");
    if ($("btn-compte-fermer")) $("btn-compte-fermer").textContent = t("Fermer", "Close");
    if ($("compte-avis-texte")) {
      $("compte-avis-texte").textContent = modeEnAttente
        ? t(
          "Nouveau sur /alpha/ : l'hôte doit avoir un compte KeKun gratuit pour lancer une partie à plusieurs. Tes profils locaux, stats et amis sont conservés. Les passagers jouent en invités sans compte, et le Solo contre Claudia reste jouable sans compte.",
          "New on /alpha/: the host needs a free KeKun account to start a group game. Your local profiles, stats and friends are kept. Passengers play as guests without an account, and Solo vs Claudia stays playable without an account."
        )
        : t(
          "Un compte KeKun gratuit est requis pour l'hôte des parties à plusieurs sur /alpha/. Tes profils locaux restent sur cet appareil, les passagers peuvent jouer en invités, et le Solo contre Claudia reste jouable sans compte.",
          "A free KeKun account is required for the host of group games on /alpha/. Your local profiles stay on this device, passengers can play as guests, and Solo vs Claudia stays playable without an account."
        );
    }
    if ($("compte-annee-label")) $("compte-annee-label").textContent = t("Année de naissance", "Birth year");
    if ($("compte-annee-note")) $("compte-annee-note").textContent = t("Seulement l'année. Elle reste dans cet appareil et n'est jamais envoyée.", "Year only. It stays on this device and is never sent.");
    if ($("btn-compte-annee-ok")) $("btn-compte-annee-ok").textContent = t("Continuer", "Continue");
    if ($("compte-parent-titre")) $("compte-parent-titre").textContent = t("Demande à un parent", "Ask a parent");
    if ($("compte-parent-texte")) {
      $("compte-parent-texte").textContent = t(
        "Pour les moins de 14 ans, un compte en ligne demande l'accord d'un parent. Sans cet accord, tu peux jouer en Solo contre Claudia ou comme invité en local.",
        "Under 14, an online account requires parental consent. Without consent, you can play Solo vs Claudia or as a local guest."
      );
    }
    if ($("compte-parent-label")) $("compte-parent-label").textContent = t("Un parent accepte la connexion en ligne", "A parent accepts online sign-in");
    if ($("btn-compte-parent-ok")) $("btn-compte-parent-ok").textContent = t("Continuer", "Continue");
    if ($("compte-google-titre")) $("compte-google-titre").textContent = t("Connexion avec Google", "Sign in with Google");
    if ($("compte-google-info")) {
      $("compte-google-info").textContent = t(
        "Seul ton courriel vérifié est gardé pour le compte. Aucun nom Google, aucune photo, jamais affiché aux autres joueurs.",
        "Only your verified email is stored for the account. No Google name or photo, never shown to other players."
      );
    }
    if ($("btn-compte-mode-qr")) {
      $("btn-compte-mode-qr").textContent = t("Je suis dans la Tesla (code QR)", "I'm in a Tesla (QR code)");
    }
    if ($("compte-qr-titre")) $("compte-qr-titre").textContent = t("Connexion Tesla par code QR", "Tesla QR sign-in");
    if ($("compte-qr-consigne")) {
      $("compte-qr-consigne").textContent = t(
        "Dans la Tesla, personne ne se connecte directement à Google. Scanne ce code QR avec ton téléphone, connecte-toi à Google sur le téléphone, puis entre le code court affiché ici.",
        "In a Tesla, nobody signs into Google directly. Scan this QR code with your phone, sign into Google on your phone, then enter the short code shown here."
      );
    }
    if ($("compte-code-court-label")) $("compte-code-court-label").textContent = t("Code court à vérifier sur ton téléphone", "Short code to confirm on your phone");
    if ($("btn-compte-qr-nouveau")) $("btn-compte-qr-nouveau").textContent = t("Nouveau code QR", "New QR code");
    if ($("btn-compte-mode-google")) $("btn-compte-mode-google").textContent = t("Utiliser Google sur cet appareil", "Use Google on this device");
    if ($("btn-compte-solo")) $("btn-compte-solo").textContent = t("Jouer en Solo contre Claudia (sans compte)", "Play Solo vs Claudia (no account)");
    if ($("compte-connecte-label")) $("compte-connecte-label").textContent = t("Connecté", "Signed in");
    if ($("btn-compte-lier-ami")) $("btn-compte-lier-ami").textContent = t("Lier mon profil d'ami", "Link my friend profile");
    if ($("btn-compte-deconnexion")) $("btn-compte-deconnexion").textContent = t("Se déconnecter", "Sign out");
    if ($("btn-compte-supprimer")) $("btn-compte-supprimer").textContent = t("Supprimer mon compte", "Delete my account");
    if ($("compte-suppr-texte")) {
      $("compte-suppr-texte").textContent = t(
        "Supprimer définitivement ce compte KeKun et ses sessions ? Tes profils locaux et ton profil d'ami restent sur cet appareil.",
        "Permanently delete this KeKun account and its sessions? Your local profiles and friend profile stay on this device."
      );
    }
    if ($("btn-compte-suppr-oui")) $("btn-compte-suppr-oui").textContent = t("Oui, supprimer", "Yes, delete");
    if ($("btn-compte-suppr-non")) $("btn-compte-suppr-non").textContent = t("Annuler", "Cancel");
    if ($("compte-passagers-titre")) $("compte-passagers-titre").textContent = t("Passagers dans la voiture", "Passengers in the car");
    if ($("compte-invites-note")) {
      $("compte-invites-note").textContent = t(
        "Invités sans compte : ajoute-les simplement par leur prénom au début de la partie. Leur score reste sur cet appareil.",
        "Guests without an account: just add them by first name when starting the game. Their score stays on this device."
      );
    }
    if ($("compte-passager-code-label")) $("compte-passager-code-label").textContent = t("Ajouter un passager qui a un compte (code d'ami à 6 caractères)", "Add a passenger with an account (6-character friend code)");
    if ($("btn-compte-passager-code")) $("btn-compte-passager-code").textContent = t("Proposer", "Add");
    if ($("btn-compte-passager-qr")) $("btn-compte-passager-qr").textContent = t("Afficher le QR passager (Tesla)", "Show passenger QR (Tesla)");
    if ($("compte-consent-ok-label")) $("compte-consent-ok-label").textContent = t("Le passager confirme : j'accepte d'ajouter mon score à cette partie", "Passenger confirms: I agree to add my score to this game");
    if ($("compte-consent-mineur-label")) $("compte-consent-mineur-label").textContent = t("Moins de 14 ans sans consentement parental (jouera comme invité local)", "Under 14 without parental consent (will play as local guest)");
    if ($("btn-compte-consent-valider")) $("btn-compte-consent-valider").textContent = t("Confirmer le passager", "Confirm passenger");
    if ($("btn-compte-consent-annuler")) $("btn-compte-consent-annuler").textContent = t("Annuler", "Cancel");
  }

  function peindre() {
    traduireTextes();
    var c = lireCompte();
    var age = etatAge();
    var connecte = !!(c && c.session);
    var zones = ["compte-age", "compte-parent", "compte-connexion", "compte-connecte"];
    zones.forEach(function (id) { if ($(id)) $(id).hidden = true; });
    if ($("compte-avis")) $("compte-avis").hidden = connecte;

    if (connecte) {
      arreterSonde();
      if ($("compte-connecte")) $("compte-connecte").hidden = false;
      if ($("compte-courriel")) {
        $("compte-courriel").textContent = (c.compte && c.compte.courriel_masque) || t("Compte KeKun actif", "Active KeKun account");
      }
      var ami = profilAmiLocal();
      var lie = !!(c.compte && c.compte.profil_ami_lie);
      if ($("compte-lier-ami")) {
        $("compte-lier-ami").hidden = !ami || lie;
      }
      if ($("compte-ami-etat")) {
        $("compte-ami-etat").hidden = !lie;
        $("compte-ami-etat").textContent = lie ? t("Profil d'ami lié à ce compte.", "Friend profile linked to this account.") : "";
      }
      if ($("compte-suppr-confirm")) $("compte-suppr-confirm").hidden = !suppressionConfirm;
      peindrePassagersLies();
      peindreListeAmisHote();
      return;
    }

    if (age === "annee") {
      remplirAnnees();
      if ($("compte-age")) $("compte-age").hidden = false;
      return;
    }
    if (age === "parent") {
      if ($("compte-parent")) $("compte-parent").hidden = false;
      return;
    }

    if ($("compte-connexion")) $("compte-connexion").hidden = false;
    var tesla = vueTesla || estTesla();
    if ($("compte-google-zone")) $("compte-google-zone").hidden = tesla;
    if ($("compte-qr-zone")) $("compte-qr-zone").hidden = !tesla;
    if ($("btn-compte-mode-google")) $("btn-compte-mode-google").hidden = estTesla();
    if (tesla) {
      if (!qrCourant) demarrerQrTesla();
      else peindreQr();
    } else {
      arreterSonde();
      chargerGoogle();
    }
  }

  function ouvrir(options) {
    options = options || {};
    var panel = $("panel-compte");
    if (!panel) return;
    if (options.mode) modeEnAttente = options.mode;
    else if (!options.garderMode) modeEnAttente = "";
    if (options.tesla === true) vueTesla = true;
    else if (options.tesla === false) vueTesla = false;
    else vueTesla = estTesla();
    ouvert = true;
    suppressionConfirm = false;
    afficherMsg("", "");
    if ($("game-menu")) $("game-menu").hidden = true;
    if ($("btn-menu")) $("btn-menu").setAttribute("aria-expanded", "false");
    panel.hidden = false;
    if (document.body) document.body.classList.add("page-compte");
    peindre();
    if (estConnecte()) {
      verifierSession();
      chargerAmisHote();
    }
    if ($("compte-titre")) $("compte-titre").focus({ preventScroll: true });
  }

  function fermer() {
    var panel = $("panel-compte");
    ouvert = false;
    arreterSonde();
    modeEnAttente = "";
    suppressionConfirm = false;
    if (panel) panel.hidden = true;
    if (document.body) document.body.classList.remove("page-compte");
  }

  function reprendreModeSiPret() {
    if (!modeEnAttente || !estConnecte()) return;
    var cible = modeEnAttente;
    fermer();
    var btn = $(cible);
    if (btn) btn.click();
  }

  function notifierChangement() {
    traduireTextes();
    if (Kekun.reseau && Kekun.reseau.amisUi && typeof Kekun.reseau.amisUi.peindreLiaisonCompte === "function") {
      Kekun.reseau.amisUi.peindreLiaisonCompte();
    }
  }

  function brancher() {
    if (!$("panel-compte")) return;
    if ($("btn-compte")) {
      $("btn-compte").addEventListener("click", function () {
        ouvrir({});
      });
    }
    if ($("btn-compte-fermer")) $("btn-compte-fermer").addEventListener("click", fermer);
    $("panel-compte").addEventListener("click", function (event) {
      if (event.target === $("panel-compte")) fermer();
    });
    document.addEventListener("keydown", function (event) {
      if (ouvert && (event.key === "Escape" || event.key === "Esc")) {
        event.preventDefault();
        fermer();
      }
    });

    /* Intercepte le lancement des modes à plusieurs quand l'hôte n'est pas connecté.
       Le mode Solo contre Claudia (btn-solo-claudia) reste toujours libre sans compte. */
    MODES_HOTE.forEach(function (id) {
      var btn = $(id);
      if (!btn) return;
      btn.addEventListener("click", function (event) {
        if (estConnecte()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        ouvrir({ mode: id });
      }, true);
    });

    if ($("btn-compte-solo")) {
      $("btn-compte-solo").addEventListener("click", function () {
        fermer();
        if ($("btn-solo-claudia")) $("btn-solo-claudia").click();
      });
    }

    if ($("btn-compte-annee-ok")) {
      $("btn-compte-annee-ok").addEventListener("click", function () {
        var val = $("compte-annee-choix") ? $("compte-annee-choix").value : "";
        var store = magasinAmis();
        if (!val || !store) {
          afficherMsg(t("Choisis ton année de naissance.", "Please choose your birth year."), "bad");
          return;
        }
        store.definirAnnee(Number(val));
        afficherMsg("", "");
        peindre();
      });
    }

    if ($("btn-compte-parent-ok")) {
      $("btn-compte-parent-ok").addEventListener("click", function () {
        var ok = $("compte-parent-case") && $("compte-parent-case").checked;
        var store = magasinAmis();
        if (!ok || !store) {
          afficherMsg(t("L'accord d'un parent est requis pour se connecter en ligne.", "Parental consent is required to sign in online."), "bad");
          return;
        }
        store.consentirParent(true);
        afficherMsg("", "");
        peindre();
      });
    }

    if ($("btn-compte-mode-qr")) {
      $("btn-compte-mode-qr").addEventListener("click", function () {
        vueTesla = true;
        qrCourant = null;
        peindre();
      });
    }
    if ($("btn-compte-mode-google")) {
      $("btn-compte-mode-google").addEventListener("click", function () {
        if (estTesla()) return;
        vueTesla = false;
        arreterSonde();
        peindre();
      });
    }
    if ($("btn-compte-qr-nouveau")) {
      $("btn-compte-qr-nouveau").addEventListener("click", demarrerQrTesla);
    }

    if ($("btn-compte-lier-ami")) $("btn-compte-lier-ami").addEventListener("click", lierProfilAmi);
    if ($("btn-compte-deconnexion")) $("btn-compte-deconnexion").addEventListener("click", deconnecter);
    if ($("btn-compte-supprimer")) {
      $("btn-compte-supprimer").addEventListener("click", function () {
        suppressionConfirm = true;
        peindre();
      });
    }
    if ($("btn-compte-suppr-non")) {
      $("btn-compte-suppr-non").addEventListener("click", function () {
        suppressionConfirm = false;
        peindre();
      });
    }
    if ($("btn-compte-suppr-oui")) $("btn-compte-suppr-oui").addEventListener("click", supprimerCompte);

    if ($("btn-compte-passager-code")) {
      $("btn-compte-passager-code").addEventListener("click", function () {
        var champ = $("compte-passager-code");
        var brut = champ ? champ.value : "";
        var code = root.Amis && root.Amis.codeDepuisTexte ? root.Amis.codeDepuisTexte(brut) : "";
        if (!code) {
          afficherMsg(t(
            "Code d'ami invalide (6 caractères, jamais O, I, L, 0 ni 1).",
            "Invalid friend code (6 characters, never O, I, L, 0 or 1)."
          ), "bad");
          return;
        }
        afficherMsg("", "");
        if (champ) champ.value = "";
        ouvrirConsentementPassager({ code: code, surnom: code, source: "code" });
      });
    }

    if ($("btn-compte-passager-qr")) {
      $("btn-compte-passager-qr").addEventListener("click", function () {
        var box = $("compte-passager-qr-box");
        if (!box) return;
        box.hidden = !box.hidden;
        if (!box.hidden) peindreQrPassager();
      });
    }

    if ($("btn-compte-consent-valider")) $("btn-compte-consent-valider").addEventListener("click", confirmerPassager);
    if ($("btn-compte-consent-annuler")) {
      $("btn-compte-consent-annuler").addEventListener("click", function () {
        passagerCandidat = null;
        if ($("compte-passager-consent")) $("compte-passager-consent").hidden = true;
      });
    }

    ["btn-lang-fr", "btn-lang-en"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("click", function () {
        setTimeout(function () { traduireTextes(); if (ouvert) peindre(); }, 0);
      });
    });

    traduireTextes();
    var J = jeu();
    if (J && J.game) J.game.passagersLies = lirePassagers();
  }

  Kekun.ecrans.compte = {
    GOOGLE_CLIENT_ID: GOOGLE_CLIENT_ID,
    ouvrir: ouvrir,
    fermer: fermer,
    peindre: peindre,
    estConnecte: estConnecte,
    lireCompte: lireCompte,
    lierProfilAmi: lierProfilAmi,
    passagersLies: lirePassagers,
    estTesla: estTesla,
    brancher: brancher
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brancher);
  else brancher();
})(typeof window !== "undefined" ? window : this);

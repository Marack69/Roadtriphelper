/* Amis : profil, liste, liaisons, écran. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.reseau = Kekun.reseau || {};

  function peindreFinDefi() {
    var J = Kekun.jeu;
    var $ = J.$;
    var defiActif = J.defiActif;
    var game = J.game;
    var setBubble = J.setBubble;
    var texteSerieDefi = J.texteSerieDefi;
    var totalPointsDefi = J.totalPointsDefi;

    var ligne = $("ranking-defi");
    var serieEl = $("ranking-serie");
    var rejeu = $("ranking-rejeu");
    var show = defiActif() && game.finished && !game.started;
    var noms = game.history ? game.history.length : 0;
    var erreurs = game.defiErreurs || 0;
    var points = totalPointsDefi();
    var lang = window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
    if (ligne) ligne.hidden = !show;
    if (serieEl) serieEl.hidden = !show;
    if (rejeu) rejeu.hidden = !show;
    peindreEnvoiAmis(show);
    if (!show) return;
    if (ligne) {
      if (window.Partage && window.Partage.texteDefi) {
        ligne.textContent = window.Partage.texteDefi({
          lang: lang,
          numero: game.defiNumero,
          points: points,
          noms: noms,
          erreurs: erreurs,
          sansPrenoms: true
        });
      } else {
        ligne.textContent = "Défi du jour nº " + game.defiNumero + " : " + points + " points, " + noms + " noms, " + erreurs + " erreur";
      }
    }
    if (serieEl) serieEl.textContent = texteSerieDefi(game.defiSerie);
    if (rejeu) {
      if (game.defiRejeu || !game.defiCompte) {
        rejeu.textContent = window.Phrases ? window.Phrases.t("dailyReplay") : "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.";
      } else {
        rejeu.textContent = window.Phrases ? window.Phrases.t("dailyCounted") : "Résultat du jour gardé.";
      }
    }
    if (ligne && ligne.textContent) setBubble(ligne.textContent + " · " + texteSerieDefi(game.defiSerie));
  }

  function magasinAmisLocal() {
    var J = Kekun.jeu;

    if (J.magasinAmis()) return J.magasinAmis();
    try {
      J.setMagasinAmis(window.Amis && window.Amis.openLocal ? window.Amis.openLocal() : null);
    } catch (error) {
      J.setMagasinAmis(null);
    }
    return J.magasinAmis();
  }

  function texteAmis(key, fallback) {
    var J = Kekun.jeu;

    return window.Phrases ? window.Phrases.t(key) : fallback;
  }

  function montrerMsgAmis(texte) {
    var J = Kekun.jeu;
    var $ = J.$;

    var node = $("amis-msg");
    if (!node) return;
    node.hidden = !texte;
    node.textContent = texte || "";
  }

  function dessinerQrAmis(host, texte) {
    var J = Kekun.jeu;
    var dessinerQr = J.dessinerQr;

    if (!host) return;
    dessinerQr(host, texte);
  }

  function lienCodeAmi(code) {
    var J = Kekun.jeu;
    var pageDuJeu = J.pageDuJeu;

    var propre = window.Amis && window.Amis.codeAmiValide(code) ? window.Amis.normaliserCodeAmi(code) : "";
    var page = pageDuJeu();
    return page + (page.indexOf("?") === -1 ? "?" : "&") + "ami=" + propre;
  }

  function profilAmisPret() {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    return !!(window.Amis && etat && window.Amis.fonctionsAutorisees(etat));
  }

  function remplirCodeAmiEnAttente() {
    var J = Kekun.jeu;
    var $ = J.$;

    if (!J.codeAmiEnAttente() || !profilAmisPret()) return;
    if ($("amis-code-saisie") && !$("amis-code-saisie").value) $("amis-code-saisie").value = J.codeAmiEnAttente();
  }

  function lireLienAmi() {
    var J = Kekun.jeu;
    var Stockage = J.Stockage;

    var params, brut, code;
    try { params = new URLSearchParams(location.search); } catch (error) { return; }
    brut = params.get("ami");
    if (brut == null) return;
    code = window.Amis && window.Amis.codeAmiValide(brut) ? window.Amis.normaliserCodeAmi(brut) : "";
    if (code) {
      J.setCodeAmiEnAttente(code);
      Stockage.ecrireAmiCode(code);
    }
    params.delete("ami");
    try {
      history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash);
    } catch (error) {}
    remplirCodeAmiEnAttente();
  }

  function partagerCodeAmi() {
    var J = Kekun.jeu;
    var langUi = J.langUi;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var code = etat && etat.code ? etat.code : "";
    var lien = lienCodeAmi(code);
    var texte = (langUi() === "en" ? "My friend code: " : "Mon code d'ami : ") + code + " " + lien;
    if (!code) return;
    if (navigator.share) {
      navigator.share({ title: langUi() === "en" ? "Friend code" : "Code d'ami", text: texte, url: lien }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lien).then(function () {
        montrerMsgAmis(langUi() === "en" ? "Link copied" : "Lien copié");
      }).catch(function () {
        montrerMsgAmis(lien);
      });
      return;
    }
    montrerMsgAmis(lien);
  }

  function remplirAnneesAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var langUi = J.langUi;

    var select = $("amis-annee-choix");
    var now = window.Amis && window.Amis.anneeCourante ? window.Amis.anneeCourante() : new Date().getFullYear();
    var y, opt, vide;
    if (!select) return;
    while (select.firstChild) select.removeChild(select.firstChild);
    vide = document.createElement("option");
    vide.value = "";
    vide.textContent = langUi() === "en" ? "Year" : "Année";
    select.appendChild(vide);
    for (y = now; y >= now - 100; y--) {
      opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      select.appendChild(opt);
    }
  }

  function peindreEnvoiAmis(showDefi) {
    var J = Kekun.jeu;
    var $ = J.$;

    var box = $("amis-envoi");
    var btn = $("btn-amis-envoyer");
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var pret = !!(showDefi && etat && window.Amis && window.Amis.fonctionsAutorisees(etat) && etat.id && etat.secret);
    if (box) box.hidden = !pret;
    if (btn) btn.textContent = texteAmis("friendsSend", "Envoyer mon résultat à mes amis");
  }

  function cacherEcransAmis() {
    var J = Kekun.jeu;
    var $ = J.$;

    if ($("amis-creer")) $("amis-creer").hidden = true;
    if ($("amis-annee")) $("amis-annee").hidden = true;
    if ($("amis-accepte")) $("amis-accepte").hidden = true;
    if ($("amis-parent")) $("amis-parent").hidden = true;
    if ($("amis-corps")) $("amis-corps").hidden = true;
    if ($("amis-pied")) $("amis-pied").hidden = true;
    if ($("amis-surnom-edit")) $("amis-surnom-edit").hidden = true;
    if ($("amis-liaisons")) $("amis-liaisons").hidden = true;
  }

  function peindreListeAmis(host, rows, actions) {
    var J = Kekun.jeu;
    var clearNode = J.clearNode;
    var langUi = J.langUi;
    var rejoindrePartieAmi = J.rejoindrePartieAmi;

    var i, row, ligne, nom, btn;
    if (!host) return;
    clearNode(host);
    rows = rows || [];
    if (!rows.length && (actions === "demandes" || actions === "amis")) {
      ligne = document.createElement("li");
      ligne.className = "amis-liste-vide";
      ligne.textContent = actions === "demandes"
        ? (langUi() === "en" ? "No requests yet" : "Aucune demande pour l'instant")
        : (langUi() === "en" ? "No friends yet" : "Aucun ami pour l'instant");
      host.appendChild(ligne);
      return;
    }
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      ligne = document.createElement("li");
      ligne.className = "amis-ligne";
      nom = document.createElement("span");
      nom.textContent = (row.surnom || "") + (row.code ? " · " + row.code : "");
      if (actions === "amis") {
        var statut = window.Amis && window.Amis.statutAmi ? window.Amis.statutAmi(row) : (row.statut || "hors-ligne");
        var badge = document.createElement("span");
        badge.className = "amis-statut " + statut;
        badge.textContent = window.Amis && window.Amis.libelleStatut
          ? window.Amis.libelleStatut(statut, langUi())
          : (statut === "en-partie" ? "En partie" : (statut === "en-ligne" ? "En ligne" : "Hors ligne"));
        nom.appendChild(document.createElement("br"));
        nom.appendChild(badge);
      }
      ligne.appendChild(nom);
      if (actions === "amis" && window.Amis && window.Amis.peutRejoindre && window.Amis.peutRejoindre(row)) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-rejoindre";
        btn.textContent = texteAmis("friendsJoin", "Rejoindre");
        btn.setAttribute("aria-label", (langUi() === "en" ? "Join " : "Rejoindre ") + (row.surnom || ""));
        btn.setAttribute("data-salle", row.salle || "");
        btn.addEventListener("click", function (event) {
          rejoindrePartieAmi(event.currentTarget.getAttribute("data-salle"));
        });
        ligne.appendChild(btn);
      }
      if (actions === "demandes") {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.textContent = langUi() === "en" ? "Accept" : "Accepter";
        btn.setAttribute("aria-label", (langUi() === "en" ? "Accept " : "Accepter ") + (row.surnom || ""));
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          repondreDemandeAmi(event.currentTarget.getAttribute("data-id"), true);
        });
        ligne.appendChild(btn);
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn secondary";
        btn.textContent = langUi() === "en" ? "Decline" : "Refuser";
        btn.setAttribute("aria-label", (langUi() === "en" ? "Decline " : "Refuser ") + (row.surnom || ""));
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          repondreDemandeAmi(event.currentTarget.getAttribute("data-id"), false);
        });
        ligne.appendChild(btn);
      } else if (actions === "amis") {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn secondary";
        btn.textContent = langUi() === "en" ? "Remove" : "Retirer";
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          retirerAmiListe(event.currentTarget.getAttribute("data-id"));
        });
        ligne.appendChild(btn);
      }
      host.appendChild(ligne);
    }
  }

  function erreurQuotaD1(error) {
    if (!error) return false;
    if (error.data && error.data.code === "d1_quota") return true;
    return error.code === "d1_quota";
  }

  function messageErreurAmis(error) {
    var J = Kekun.jeu;
    var langUi = J.langUi;

    if (error && error.status === 503 && error.erreur === "liaison non configurée") {
      return texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée.");
    }
    if (error && error.erreur === "code invalide") {
      return langUi() === "en" ? "That friend code is not valid." : "Ce code d'ami n'est pas valide.";
    }
    if (error && error.erreur === "code inconnu") {
      return langUi() === "en" ? "No profile has that friend code." : "Aucun profil n'a ce code d'ami.";
    }
    if (error && error.erreur === "soi-meme") {
      return langUi() === "en" ? "That is your own friend code." : "C'est ton propre code d'ami.";
    }
    if (error && error.erreur === "deja amis") {
      return langUi() === "en" ? "You are already friends." : "Vous êtes déjà amis.";
    }
    if (error && (error.status === 429 || error.erreur === "plafond demandes")) {
      return langUi() === "en" ? "Too many friend requests. Try again later." : "Trop de demandes d'ami. Réessaie plus tard.";
    }
    if (error && error.erreur === "age") {
      return langUi() === "en" ? "Online friends need the age confirmation." : "Les amis en ligne demandent la confirmation d'âge.";
    }
    if (erreurQuotaD1(error)) {
      return langUi() === "en"
        ? "Online accounts, friends and scores are temporarily unavailable. The game continues; try again after 7 PM ET."
        : "Les comptes, les amis et les scores en ligne sont temporairement indisponibles. Le jeu continue ; réessaie après 19 h (HNE).";
    }
    if (!error || error.status === 0) return texteAmis("friendsUndeployed", "Le serveur des amis n'est pas encore en ligne. Le jeu continue.");
    return texteAmis("friendsOffline", "Le serveur des amis ne répond pas. Le jeu continue.");
  }

  function liaisonDe(fournisseur) {
    var J = Kekun.jeu;

    var i;
    for (i = 0; i < J.liaisonsCache().length; i++) {
      if (J.liaisonsCache()[i] && J.liaisonsCache()[i].fournisseur === fournisseur) return J.liaisonsCache()[i];
    }
    return null;
  }

  function liaisonXActive() {
    var J = Kekun.jeu;

    return !!(window.Config && window.Config.LIAISON_X_ACTIVE === true);
  }

  function liaisonFacebookActive() {
    var J = Kekun.jeu;

    return !!(window.Config && window.Config.LIAISON_FACEBOOK_ACTIVE === true);
  }

  function liaisonXVisible() {
    var J = Kekun.jeu;

    return liaisonXActive() || !!liaisonDe("x");
  }

  function liaisonFacebookVisible() {
    var J = Kekun.jeu;

    return liaisonFacebookActive() || !!liaisonDe("facebook");
  }

  function peindreUneLiaison(fournisseur) {
    var J = Kekun.jeu;
    var $ = J.$;

    var lien = liaisonDe(fournisseur);
    var btn = $("btn-lier-" + fournisseur);
    var box = $("amis-lie-" + fournisseur);
    var nom = $("amis-lie-" + fournisseur + "-nom");
    var delier = $("btn-delier-" + fournisseur);
    if (btn) btn.hidden = !!lien;
    if (box) box.hidden = !lien;
    if (nom) nom.textContent = lien ? (lien.nom || "") : "";
    if (delier) delier.textContent = texteAmis("friendsUnlink", "Délier");
    if (btn) {
      btn.textContent = fournisseur === "facebook"
        ? texteAmis("friendsLinkFacebook", "Lier mon compte Facebook")
        : texteAmis("friendsLinkX", "Lier mon compte X");
    }
  }

  function peindreLiaisons() {
    var J = Kekun.jeu;
    var $ = J.$;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var ok = !!(window.Amis && window.Amis.liaisonsAutorisees && window.Amis.liaisonsAutorisees(etat));
    if (J.liaisonApercu()) ok = true;
    if ($("amis-liaisons")) $("amis-liaisons").hidden = !ok;
    if (!ok) return;
    if ($("amis-liaisons-label")) $("amis-liaisons-label").textContent = texteAmis("friendsLinkTitle", "Comptes liés");
    if ($("lien-confidentialite")) $("lien-confidentialite").textContent = texteAmis("friendsPrivacy", "Confidentialité");
    if ($("lien-suppression")) $("lien-suppression").textContent = texteAmis("friendsDeleteData", "Suppression des données");
    if (J.liaisonApercu() === "lie") {
      J.setLiaisonsCache([
        { fournisseur: "facebook", nom: "Camille Facebook" },
        { fournisseur: "x", nom: "@anne_x" }
      ]);
    } else if (J.liaisonApercu() === "lier") {
      J.setLiaisonsCache([]);
    }
    var xVisible = liaisonXVisible();
    var facebookVisible = liaisonFacebookVisible();
    if ($("amis-liaisons-label")) $("amis-liaisons-label").hidden = !(facebookVisible || xVisible);
    if ($("amis-liaison-facebook")) $("amis-liaison-facebook").hidden = !facebookVisible;
    if ($("amis-liaison-x")) $("amis-liaison-x").hidden = !xVisible;
    if ($("amis-liaisons")) $("amis-liaisons").classList.toggle("liaison-x-active", xVisible && facebookVisible);
    if ($("amis-liaisons-note")) {
      $("amis-liaisons-note").hidden = !(facebookVisible || xVisible);
      $("amis-liaisons-note").textContent = xVisible
        ? texteAmis("friendsLinkNote", "")
        : texteAmis("friendsLinkNoteFacebook", "");
    }
    peindreUneLiaison("facebook");
    peindreUneLiaison("x");
    if (!liaisonFacebookActive() && $("btn-lier-facebook")) $("btn-lier-facebook").hidden = true;
    if (!liaisonXActive() && $("btn-lier-x")) $("btn-lier-x").hidden = true;
  }

  function messageRetourLiaison(retour) {
    var J = Kekun.jeu;

    if (!retour) return "";
    if (retour.liaison === "ok") return texteAmis("friendsLinkOk", "Compte lié.");
    if (retour.liaison === "refus") return texteAmis("friendsLinkRefuse", "La liaison a été annulée.");
    if (retour.liaison === "deja-lie") return texteAmis("friendsLinkTaken", "Ce compte est déjà lié à un autre profil.");
    if (retour.liaison === "non-configuree") return texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée.");
    return texteAmis("friendsLinkError", "La liaison n'a pas fonctionné. Réessaie.");
  }

  function lireApercuLiaison() {
    var J = Kekun.jeu;

    var hote = "";
    var mode = "";
    try { hote = String(location.hostname || ""); } catch (error) { hote = ""; }
    if (hote !== "localhost" && hote !== "127.0.0.1") return "";
    try { mode = new URLSearchParams(location.search).get("apercu-liaison") || ""; } catch (error) { mode = ""; }
    if (mode === "lier" || mode === "lie") return mode;
    return "";
  }

  function preparerApercuLiaison() {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    J.setLiaisonApercu(lireApercuLiaison());
    if (!J.liaisonApercu() || !store) return;
    store.definirAnnee(1990);
    store.accepter(true);
    store.activer();
    store.garderProfil({
      id: "apercu-profil-liaison",
      secret: "aaaaaaaaaaaaaaaaaaaaaaaa",
      code: "AB3DEF",
      surnom: "Renard bleu"
    });
  }

  function lancerLiaison(fournisseur) {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (fournisseur === "x" && !liaisonXActive()) return;
    if (fournisseur === "facebook" && !liaisonFacebookActive()) return;
    if (J.liaisonApercu()) {
      montrerMsgAmis(texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée."));
      return;
    }
    if (!window.Amis || !window.Amis.liaisonsAutorisees(etat)) {
      montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.preparerLiaison({ etat: profil, fournisseur: fournisseur });
    }).then(function (rep) {
      if (!rep || !rep.url) throw { status: 0 };
      location.href = rep.url;
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function delierLiaison(fournisseur) {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (J.liaisonApercu()) {
      J.setLiaisonsCache(J.liaisonsCache().filter(function (row) { return row.fournisseur !== fournisseur; }));
      J.setLiaisonApercu("lier");
      peindreLiaisons();
      montrerMsgAmis(texteAmis("friendsUnlinked", "Compte délié."));
      return;
    }
    if (!window.Amis || !etat) return;
    window.Amis.delierCompte({ etat: etat, fournisseur: fournisseur }).then(function () {
      montrerMsgAmis(texteAmis("friendsUnlinked", "Compte délié."));
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function appliquerRetourLiaison() {
    var J = Kekun.jeu;

    var retour = window.Amis && window.Amis.lireRetourLiaison ? window.Amis.lireRetourLiaison(location.search) : null;
    var propre;
    if (!retour) return;
    try {
      propre = location.pathname + (location.hash || "");
      history.replaceState(null, "", propre);
    } catch (error) { /* ignore */ }
    ouvrirAmis();
    montrerMsgAmis(messageRetourLiaison(retour));
  }

  function assurerProfilAmis() {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!store || !window.Amis) return Promise.reject({ status: 0 });
    if (!window.Amis.fonctionsAutorisees(etat)) return Promise.reject({ status: 0, erreur: "desactive" });
    function confirmerSiAutorise(profil) {
      if (!window.Amis.fonctionsAutorisees(store.lire())) return Promise.resolve(profil);
      return window.Amis.confirmerAge({ etat: profil }).then(function () { return profil; });
    }
    if (etat.id && etat.secret) return confirmerSiAutorise(etat);
    if (J.creationProfilAmis()) return J.creationProfilAmis();
    J.setCreationProfilAmis(window.Amis.creerProfil({}).then(function (profil) {
      return store.garderProfil(profil);
    }).then(confirmerSiAutorise).then(function (profil) {
      J.setCreationProfilAmis(null);
      return profil;
    }, function (error) {
      J.setCreationProfilAmis(null);
      throw error;
    }));
    return J.creationProfilAmis();
  }

  function chargerAmisReseau() {
    var J = Kekun.jeu;
    var $ = J.$;
    var demarrerPresence = J.demarrerPresence;
    var langUi = J.langUi;

    var store = magasinAmisLocal();
    montrerMsgAmis("");
    return window.Amis.sante({}).catch(function () {
      throw { status: 0, erreur: "hors-ligne" };
    }).then(function () {
      J.setServeurAmisOk(true);
      demarrerPresence();
      return assurerProfilAmis();
    }).then(function (etat) {
      return window.Amis.lireProfil({ etat: etat }).then(function (profil) {
        var store = magasinAmisLocal();
        if (store && profil) {
          store.garderProfil({
            id: etat.id,
            secret: etat.secret,
            code: profil.code || etat.code,
            surnom: profil.surnom || etat.surnom
          });
        }
        return store ? store.lire() : etat;
      }).catch(function () { return etat; });
    }).then(function (etat) {
      if ($("amis-code")) $("amis-code").textContent = etat.code || "——————";
      if ($("amis-surnom")) {
      $("amis-surnom").textContent = etat.surnom || "";
      $("amis-surnom").setAttribute("aria-label", (langUi() === "en" ? "Change nickname, " : "Changer le surnom, ") + (etat.surnom || ""));
    }
      dessinerQrAmis($("amis-qr"), lienCodeAmi(etat.code || ""));
      return Promise.all([
        window.Amis.listerDemandes({ etat: etat }),
        window.Amis.listerAmis({ etat: etat }),
        window.Amis.classement({ etat: etat, periode: J.amisPeriode() }),
        window.Amis.lireLiaisons({ etat: etat }).catch(function () { return { liaisons: [] }; })
      ]);
    }).then(function (paquets) {
      var voix;
      peindreListeAmis($("amis-demandes"), paquets[0] && paquets[0].demandes, "demandes");
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = false;
      peindreListeAmis($("amis-liste"), paquets[1] && paquets[1].amis, "amis");
      bornerChampAjoutAmis();
      peindreRangAmis(paquets[2] && paquets[2].classement);
      voix = window.Amis.phraseRang(paquets[2] && paquets[2].classement, langUi());
      if ($("amis-rang-voix")) $("amis-rang-voix").textContent = voix;
      J.setLiaisonsCache(paquets[3] && Array.isArray(paquets[3].liaisons) ? paquets[3].liaisons : []);
      peindreLiaisons();
    }).catch(function (error) {
      J.setServeurAmisOk(false);
      montrerMsgAmis(messageErreurAmis(error) || texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
      if ($("amis-presence-note")) {
        $("amis-presence-note").hidden = false;
        $("amis-presence-note").textContent = texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles");
      }
      peindreLiaisons();
    });
  }

  function peindreRangAmis(rows) {
    var J = Kekun.jeu;
    var $ = J.$;
    var clearNode = J.clearNode;

    var host = $("amis-rang");
    var i, li;
    if (!host) return;
    clearNode(host);
    rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      li = document.createElement("li");
      li.textContent = (rows[i].surnom || "") + " · " + (rows[i].points || 0);
      host.appendChild(li);
    }
  }

  function peindreAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var langUi = J.langUi;
    var peindreApercuPresence = J.peindreApercuPresence;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : (window.Amis ? window.Amis.etatVide() : {});
    var ecran = window.Amis ? window.Amis.ecranSuivant(etat) : "annee";
    if ($("amis-titre")) $("amis-titre").textContent = texteAmis("friendsTitle", "Amis");
    if ($("amis-annee-label")) $("amis-annee-label").textContent = texteAmis("friendsYear", "Année de naissance");
    if ($("amis-annee-note")) $("amis-annee-note").textContent = texteAmis("friendsYearNote", "Seulement l'année. Elle reste dans cet appareil et n'est pas envoyée.");
    if ($("btn-amis-annee-ok")) $("btn-amis-annee-ok").textContent = texteAmis("friendsYearOk", "Continuer");
    if ($("amis-accepte-texte")) $("amis-accepte-texte").textContent = texteAmis("friendsAcceptText", "");
    if ($("amis-accepte-label")) $("amis-accepte-label").textContent = texteAmis("friendsAccept", "J'accepte");
    if ($("btn-amis-accepte-ok")) $("btn-amis-accepte-ok").textContent = texteAmis("friendsActivate", "Activer les amis en ligne");
    if ($("amis-parent-titre")) $("amis-parent-titre").textContent = texteAmis("friendsParentTitle", "Demande à un parent");
    if ($("amis-parent-texte")) $("amis-parent-texte").textContent = texteAmis("friendsParentText", "");
    if ($("amis-parent-label")) $("amis-parent-label").textContent = texteAmis("friendsParentAccept", "Un parent accepte les fonctions en ligne");
    if ($("btn-amis-parent-ok")) $("btn-amis-parent-ok").textContent = texteAmis("friendsYearOk", "Continuer");
    if ($("amis-code-label")) $("amis-code-label").textContent = texteAmis("friendsMyCode", "Mon code d'ami");
    if ($("btn-amis-partager")) $("btn-amis-partager").textContent = langUi() === "en" ? "Copy / Share" : "Copier / Partager";
    if ($("amis-code-saisie-label")) $("amis-code-saisie-label").textContent = texteAmis("friendsAdd", "Ajouter un ami");
    if ($("btn-amis-ajouter")) $("btn-amis-ajouter").textContent = texteAmis("friendsAsk", "Demander");
    if ($("btn-amis-dire")) $("btn-amis-dire").textContent = texteAmis("friendsSayCode", "Dire le code");
    if ($("amis-demandes-label")) $("amis-demandes-label").textContent = texteAmis("friendsRequests", "Demandes reçues");
    if ($("amis-liste-label")) $("amis-liste-label").textContent = texteAmis("friendsList", "Mes amis");
    if ($("btn-amis-jour")) $("btn-amis-jour").textContent = texteAmis("friendsDay", "Classement du jour");
    if ($("btn-amis-semaine")) $("btn-amis-semaine").textContent = texteAmis("friendsWeek", "Classement de la semaine");
    if ($("btn-amis-recup")) $("btn-amis-recup").textContent = texteAmis("friendsRecover", "Code de récupération");
    if ($("amis-recup-hint")) $("amis-recup-hint").textContent = texteAmis("friendsRecoverHint", "");
    if ($("btn-amis-restaurer-ok")) $("btn-amis-restaurer-ok").textContent = texteAmis("friendsRestoreOk", "Restaurer");
    if ($("btn-amis-surnom-ok")) $("btn-amis-surnom-ok").textContent = texteAmis("friendsSaveNick", "Enregistrer");
    if ($("btn-amis-supprimer")) $("btn-amis-supprimer").textContent = texteAmis("friendsDelete", "Supprimer mon profil en ligne");
    if ($("amis-suppr-question")) $("amis-suppr-question").textContent = texteAmis("friendsDeleteAsk", "Supprimer mon profil en ligne ?");
    if ($("btn-amis-fermer")) $("btn-amis-fermer").textContent = texteAmis("backToGame", "Retour au jeu");
    if ($("amis-montrer-label")) $("amis-montrer-label").textContent = texteAmis("friendsShowOnline", "Me montrer en ligne");
    if ($("amis-montrer-en-ligne")) $("amis-montrer-en-ligne").checked = etat.montrerEnLigne === true;
    if ($("btn-amis-vue-amis")) $("btn-amis-vue-amis").textContent = texteAmis("friendsTitle", "Amis");
    if ($("btn-amis-vue-rang")) $("btn-amis-vue-rang").textContent = langUi() === "en" ? "Ranking" : "Classement";
    cacherEcransAmis();
    montrerMsgAmis("");
    if (ecran === "annee" && !J.amisCreationOuverte()) {
      if ($("amis-creer")) $("amis-creer").hidden = false;
      if ($("amis-creer-texte")) $("amis-creer-texte").textContent = langUi() === "en"
        ? "Create your profile to add friends. Your birth year stays on this device."
        : "Crée ton profil pour ajouter des amis. L'année de naissance reste dans cet appareil.";
      if ($("btn-amis-creer")) $("btn-amis-creer").textContent = langUi() === "en" ? "Create my profile" : "Créer mon profil";
      return;
    }
    if (ecran === "annee") {
      remplirAnneesAmis();
      if ($("amis-annee")) $("amis-annee").hidden = false;
      return;
    }
    if (ecran === "parent") {
      if ($("amis-parent")) $("amis-parent").hidden = false;
      if ($("amis-parent-case")) $("amis-parent-case").checked = !!etat.consentementParent;
      return;
    }
    if (ecran === "accepte" || ecran === "active") {
      if ($("amis-accepte")) $("amis-accepte").hidden = false;
      if ($("amis-accepte-case")) $("amis-accepte-case").checked = !!etat.accepte;
      return;
    }
    if ($("amis-corps")) $("amis-corps").hidden = false;
    if ($("amis-pied")) $("amis-pied").hidden = false;
    remplirCodeAmiEnAttente();
    peindreVueAmis();
    peindreLiaisons();
    peindreLiaisonCompte();
    if (J.liaisonApercu()) {
      if ($("amis-code")) $("amis-code").textContent = etat.code || "AB3DEF";
      if ($("amis-surnom")) {
        $("amis-surnom").textContent = etat.surnom || "Renard bleu";
        $("amis-surnom").setAttribute("aria-label", "Changer le surnom, " + ($("amis-surnom").textContent || ""));
      }
      dessinerQrAmis($("amis-qr"), lienCodeAmi(etat.code || "AB3DEF"));
      peindreListeAmis($("amis-liste"), [], "amis");
      peindreListeAmis($("amis-demandes"), [], "demandes");
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = false;
      return;
    }
    if (J.presenceApercu() === "amis") {
      peindreApercuPresence();
      return;
    }
    chargerAmisReseau();
  }

  function peindreVueAmis() {
    var J = Kekun.jeu;
    var $ = J.$;

    if ($("amis-vue-amis")) $("amis-vue-amis").hidden = J.amisVue() !== "amis";
    if ($("amis-vue-rang")) $("amis-vue-rang").hidden = J.amisVue() !== "rang";
    if ($("btn-amis-vue-amis")) {
      $("btn-amis-vue-amis").classList.toggle("secondary", J.amisVue() !== "amis");
      $("btn-amis-vue-amis").setAttribute("aria-pressed", J.amisVue() === "amis" ? "true" : "false");
    }
    if ($("btn-amis-vue-rang")) {
      $("btn-amis-vue-rang").classList.toggle("secondary", J.amisVue() !== "rang");
      $("btn-amis-vue-rang").setAttribute("aria-pressed", J.amisVue() === "rang" ? "true" : "false");
    }
  }

  function bornerChampAjoutAmis() {
    var J = Kekun.jeu;
    var $ = J.$;

    var corps = $("amis-corps");
    var nodes, i, el, fr, cr, cutTop, cutBottom;
    if (!corps) return;
    cr = corps.getBoundingClientRect();
    nodes = corps.querySelectorAll("input, button, .amis-ligne, .amis-code, .amis-qr");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      fr = el.getBoundingClientRect();
      cutTop = Math.max(0, Math.round(cr.top - fr.top));
      cutBottom = Math.max(0, Math.round(fr.bottom - cr.bottom));
      el.style.clipPath = (cutTop || cutBottom) ? ("inset(" + cutTop + "px 0 " + cutBottom + "px 0)") : "";
      el.style.visibility = (cutTop > 1 || cutBottom > 1) ? "hidden" : "";
    }
  }

  function brancherBornesAjoutAmis() {
    var J = Kekun.jeu;
    var $ = J.$;

    var corps = $("amis-corps");
    if (!corps || corps.getAttribute("data-bornes-ajout") === "1") return;
    corps.setAttribute("data-bornes-ajout", "1");
    corps.addEventListener("scroll", bornerChampAjoutAmis);
    window.addEventListener("resize", bornerChampAjoutAmis);
  }

  function ouvrirAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var closeGameMenu = J.closeGameMenu;

    J.setAmisOuverts(true);
    J.setPartiesOuvertes(false);
    J.setPageResultat(false);
    document.body.classList.add("page-amis");
    document.body.classList.remove("page-parties", "page-resultat");
    if ($("panel-amis")) $("panel-amis").hidden = false;
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    if ($("btn-back-game")) $("btn-back-game").hidden = false;
    closeGameMenu();
    peindreAmis();
    brancherBornesAjoutAmis();
    bornerChampAjoutAmis();
    if (window.requestAnimationFrame) window.requestAnimationFrame(bornerChampAjoutAmis);
  }

  function fermerAmis() {
    var J = Kekun.jeu;
    var $ = J.$;
    var renderGame = J.renderGame;

    J.setAmisOuverts(false);
    J.setAmisEcouteCode(false);
    document.body.classList.remove("page-amis");
    if ($("panel-amis")) $("panel-amis").hidden = true;
    if ($("amis-suppr-confirm")) $("amis-suppr-confirm").hidden = true;
    if ($("amis-recup-box")) $("amis-recup-box").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
    if ($("btn-back-game")) $("btn-back-game").hidden = J.currentTab() !== "propos";
    renderGame();
  }

  function ajouterAmiSaisi(codeBrut) {
    var J = Kekun.jeu;
    var $ = J.$;
    var Stockage = J.Stockage;
    var langUi = J.langUi;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var code = window.Amis && window.Amis.codeDepuisTexte ? window.Amis.codeDepuisTexte(codeBrut) : "";
    var amitieImmediate = false;
    if (!code) {
      montrerMsgAmis(langUi() === "en"
        ? "That friend code is not valid. A code never contains O, I, L, 0 or 1."
        : "Ce code d'ami n'est pas valide. Un code ne contient jamais O, I, L, 0 ni 1.");
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.demanderAmi({ etat: profil, code: code });
    }).then(function (reponse) {
      amitieImmediate = !!(reponse && reponse.accepte);
      if ($("amis-code-saisie")) $("amis-code-saisie").value = "";
      J.setCodeAmiEnAttente("");
      Stockage.oublierAmiCode();
      return chargerAmisReseau();
    }).then(function () {
      montrerMsgAmis(amitieImmediate
        ? (langUi() === "en" ? "You are now friends" : "Vous êtes maintenant amis")
        : (langUi() === "en" ? "Request sent" : "Demande envoyée"));
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function repondreDemandeAmi(id, accepter) {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var appel = accepter ? window.Amis.accepterDemande : window.Amis.refuserDemande;
    appel({ etat: etat, id: id }).then(function () {
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function retirerAmiListe(id) {
    var J = Kekun.jeu;

    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    window.Amis.retirerAmi({ etat: etat, id: id }).then(function () {
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  var liaisonCompteLiee = false;

  function peindreLiaisonCompte() {
    var J = Kekun.jeu;
    var $ = J.$;
    var box = $("amis-compte-lien");
    var txt = $("amis-compte-lien-texte");
    var btn = $("btn-amis-lier-compte");
    var compteApi = Kekun.ecrans && Kekun.ecrans.compte;
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var en = J.langUi() === "en";
    if (!box || !compteApi) return;
    if (!liaisonCompteLiee && btn) {
      liaisonCompteLiee = true;
      btn.addEventListener("click", function () {
        compteApi.lierProfilAmi();
      });
    }
    var c = compteApi.lireCompte();
    if (!c || !c.session || !etat || !etat.code || !etat.secret) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var lie = !!(c.compte && c.compte.profil_ami_lie);
    if (txt) {
      txt.textContent = lie
        ? (en ? "Friend profile linked to your KeKun account." : "Profil d'ami lié à ton compte KeKun.")
        : (en ? "Link this friend profile to your KeKun account to keep your code and friends." : "Lie ce profil d'ami à ton compte KeKun pour garder ton code et tes amis.");
    }
    if (btn) {
      btn.hidden = lie;
      btn.textContent = en ? "Link my friend profile" : "Lier mon profil d'ami";
    }
  }

  Kekun.reseau.amisUi = {
    peindreLiaisonCompte: peindreLiaisonCompte,
    peindreFinDefi: peindreFinDefi,
    magasinAmisLocal: magasinAmisLocal,
    texteAmis: texteAmis,
    montrerMsgAmis: montrerMsgAmis,
    dessinerQrAmis: dessinerQrAmis,
    lienCodeAmi: lienCodeAmi,
    profilAmisPret: profilAmisPret,
    remplirCodeAmiEnAttente: remplirCodeAmiEnAttente,
    lireLienAmi: lireLienAmi,
    partagerCodeAmi: partagerCodeAmi,
    remplirAnneesAmis: remplirAnneesAmis,
    peindreEnvoiAmis: peindreEnvoiAmis,
    cacherEcransAmis: cacherEcransAmis,
    peindreListeAmis: peindreListeAmis,
    messageErreurAmis: messageErreurAmis,
    liaisonDe: liaisonDe,
    liaisonXActive: liaisonXActive,
    liaisonFacebookActive: liaisonFacebookActive,
    liaisonXVisible: liaisonXVisible,
    liaisonFacebookVisible: liaisonFacebookVisible,
    peindreUneLiaison: peindreUneLiaison,
    peindreLiaisons: peindreLiaisons,
    messageRetourLiaison: messageRetourLiaison,
    lireApercuLiaison: lireApercuLiaison,
    preparerApercuLiaison: preparerApercuLiaison,
    lancerLiaison: lancerLiaison,
    delierLiaison: delierLiaison,
    appliquerRetourLiaison: appliquerRetourLiaison,
    assurerProfilAmis: assurerProfilAmis,
    chargerAmisReseau: chargerAmisReseau,
    peindreRangAmis: peindreRangAmis,
    peindreAmis: peindreAmis,
    peindreVueAmis: peindreVueAmis,
    bornerChampAjoutAmis: bornerChampAjoutAmis,
    brancherBornesAjoutAmis: brancherBornesAjoutAmis,
    ouvrirAmis: ouvrirAmis,
    fermerAmis: fermerAmis,
    ajouterAmiSaisi: ajouterAmiSaisi,
    repondreDemandeAmi: repondreDemandeAmi,
    retirerAmiListe: retirerAmiListe
  };

  function brancherErreurAccepte() {
    var btn = document.getElementById("btn-amis-accepte-ok");
    if (!btn || btn.getAttribute("data-edith")) return;
    btn.setAttribute("data-edith", "1");
    btn.addEventListener("click", function () {
      setTimeout(function () {
        var box = document.getElementById("amis-accepte-case");
        var msg = document.getElementById("amis-msg");
        if (!box || box.checked || !msg) return;
        msg.hidden = false;
        msg.textContent = (Kekun.jeu && Kekun.jeu.langUi && Kekun.jeu.langUi() === "en")
          ? "Check “I accept” to turn on the online features."
          : "Coche « J'accepte » pour activer les fonctions en ligne.";
        msg.classList.add("bad");
      }, 0);
    });
  }
  if (document.readyState === "complete") brancherErreurAccepte();
  else window.addEventListener("load", brancherErreurAccepte);

})(typeof window !== "undefined" ? window : this);

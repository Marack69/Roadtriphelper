/* Écran « Mes parties ». */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  function remplirAnnees() {
    var select = jeu().$("parties-annee-choix");
    var now = new Date().getFullYear();
    var y, opt, vide;
    if (!select) return;
    while (select.firstChild) select.removeChild(select.firstChild);
    vide = document.createElement("option");
    vide.value = "";
    vide.textContent = window.Phrases && window.Phrases.lang() === "en" ? "Year" : "Année";
    select.appendChild(vide);
    for (y = now; y >= now - 100; y--) {
      opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      select.appendChild(opt);
    }
  }

  function montrerAnnee(prenom) {
    var $ = jeu().$;
    var box = $("parties-annee");
    var label = $("parties-annee-label");
    if (!box) return;
    jeu().setProfilActif(prenom || jeu().profilActif());
    remplirAnnees();
    if (label) label.textContent = window.Phrases ? window.Phrases.t("birthYear") : "Année de naissance (optionnelle)";
    box.hidden = !jeu().profilActif();
  }

  function peindreDefiParties() {
    var node = jeu().$("parties-defi");
    var etat, jour, serie, essai, texte;
    if (!node) return;
    try {
      etat = jeu().lireEtatDefi();
      jour = window.Defi ? window.Defi.jourEst() : "";
      serie = window.Defi && window.Defi.serieAffichee ? window.Defi.serieAffichee(etat, jour) : 0;
      essai = window.Defi && window.Defi.essaiDuJour ? window.Defi.essaiDuJour(etat, jour) : null;
      texte = jeu().texteSerieDefi(serie);
      if (essai && window.Partage && window.Partage.texteDefi) {
        texte += " · " + window.Partage.texteDefi({
          lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
          numero: essai.numero,
          points: essai.points,
          noms: essai.noms,
          erreurs: essai.erreurs
        });
      }
      node.textContent = texte;
      node.hidden = false;
    } catch (error) {
      node.textContent = jeu().texteSerieDefi(0);
      node.hidden = false;
    }
  }

  function peindreParties() {
    var $ = jeu().$;
    var store = jeu().magasin();
    var liste = $("parties-liste");
    var vide = $("parties-vide");
    var detail = $("parties-detail");
    var stats = $("parties-stats");
    var hist = $("parties-historique");
    var profils, i, btn, profil, j, li, ligne;
    var profilActif = jeu().profilActif();
    var nouveauxProfils = jeu().nouveauxProfils();
    var anneesIgnorees = jeu().anneesIgnorees;
    if ($("parties-titre")) $("parties-titre").textContent = window.Phrases ? window.Phrases.t("myGames") : "Mes parties";
    if ($("btn-effacer-donnees")) $("btn-effacer-donnees").textContent = window.Phrases ? window.Phrases.t("eraseData") : "Effacer mes données";
    if ($("parties-effacer-question")) $("parties-effacer-question").textContent = window.Phrases ? window.Phrases.t("eraseAsk") : "Effacer mes données ?";
    if ($("btn-effacer-oui")) $("btn-effacer-oui").textContent = window.Phrases ? window.Phrases.t("eraseYes") : "Oui";
    if ($("btn-effacer-non")) $("btn-effacer-non").textContent = window.Phrases ? window.Phrases.t("eraseNo") : "Non";
    if ($("btn-annee-ok")) $("btn-annee-ok").textContent = window.Phrases ? window.Phrases.t("birthYearSave") : "Enregistrer l'année";
    if ($("btn-annee-plus-tard")) $("btn-annee-plus-tard").textContent = window.Phrases ? window.Phrases.t("birthYearLater") : "Plus tard";
    if ($("btn-parties-fermer")) $("btn-parties-fermer").textContent = window.Phrases ? window.Phrases.t("backToGame") : "Retour au jeu";
    peindreDefiParties();
    if (!liste) return;
    jeu().clearNode(liste);
    profils = [];
    try { profils = store ? store.lister() : []; } catch (error) { profils = []; }
    if (vide) {
      vide.hidden = profils.length > 0;
      vide.textContent = window.Phrases ? window.Phrases.t("myGamesEmpty") : "Aucune partie enregistrée sur cet appareil.";
    }
    if (!profilActif && profils.length) {
      profilActif = profils[0].prenom;
      jeu().setProfilActif(profilActif);
    }
    if (nouveauxProfils.length && !profilActif) {
      profilActif = nouveauxProfils[0];
      jeu().setProfilActif(profilActif);
    }
    for (i = 0; i < profils.length; i++) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn" + (profils[i].prenom === profilActif ? "" : " secondary");
      btn.textContent = profils[i].prenom;
      btn.setAttribute("data-prenom", profils[i].prenom);
      btn.addEventListener("click", function (event) {
        jeu().setProfilActif(event.currentTarget.getAttribute("data-prenom") || "");
        peindreParties();
      });
      liste.appendChild(btn);
    }
    profil = null;
    try { profil = store && profilActif ? store.lireProfil(profilActif) : null; } catch (error) { profil = null; }
    if (detail) detail.hidden = !profil;
    if (profil && stats) {
      stats.textContent = window.Phrases && window.Phrases.statsMesParties
        ? window.Phrases.statsMesParties(profil.parties, profil.victoires, profil.meilleurScore)
        : (profil.parties + (profil.parties === 1 ? " partie" : " parties"));
    }
    var soloStats = $("parties-solo");
    if (soloStats) {
      var nClaudia = profil && typeof profil.victoiresClaudia === "number" ? profil.victoiresClaudia : 0;
      soloStats.hidden = !profil;
      if (profil) {
        soloStats.textContent = jeu().langUi() === "en"
          ? (nClaudia === 1 ? "1 win against Claudia" : nClaudia + " wins against Claudia")
          : (nClaudia === 1 ? "1 victoire contre Claudia" : nClaudia + " victoires contre Claudia");
      }
    }
    if (hist) {
      jeu().clearNode(hist);
      if (profil) {
        for (j = 0; j < profil.historique.length && j < 4; j++) {
          ligne = profil.historique[j];
          li = document.createElement("li");
          li.textContent = (ligne.date || "") + " · " + (ligne.mode || "") +
            (ligne.categorie && String(ligne.mode || "").indexOf(ligne.categorie) === -1 ? " · " + ligne.categorie : "") +
            " · " + (ligne.joueurs || []).join(", ") + " · " + ligne.points;
          hist.appendChild(li);
        }
      }
    }
    if (profil && profil.anneeNaissance == null && !anneesIgnorees[profil.prenom]) montrerAnnee(profil.prenom);
    else if ($("parties-annee")) $("parties-annee").hidden = true;
  }

  function ouvrirParties() {
    var $ = jeu().$;
    jeu().setPartiesOuvertes(true);
    jeu().setAmisOuverts(false);
    jeu().setPageResultat(false);
    document.body.classList.add("page-parties");
    document.body.classList.remove("page-resultat", "page-amis");
    if ($("panel-amis")) $("panel-amis").hidden = true;
    if ($("panel-parties")) $("panel-parties").hidden = false;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    if ($("btn-back-game")) $("btn-back-game").hidden = false;
    jeu().closeGameMenu();
    peindreParties();
  }

  function fermerParties() {
    var $ = jeu().$;
    jeu().setPartiesOuvertes(false);
    document.body.classList.remove("page-parties");
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("parties-effacer-confirm")) $("parties-effacer-confirm").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
    if ($("btn-back-game")) $("btn-back-game").hidden = jeu().currentTab() !== "propos";
    jeu().renderGame();
  }

  Kekun.ecrans.parties = {
    remplirAnnees: remplirAnnees,
    montrerAnnee: montrerAnnee,
    peindreDefiParties: peindreDefiParties,
    peindreParties: peindreParties,
    ouvrirParties: ouvrirParties,
    fermerParties: fermerParties
  };
})(typeof window !== "undefined" ? window : this);

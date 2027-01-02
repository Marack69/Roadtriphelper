/* Écran de fin : pointage, historique, classement. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  var avantFin = null;
  var etatFin = null;
  var partageLie = false;
  var partageOuvert = false;
  var partageQrVisible = false;
  var partageAmi = false;

  function anglais() {
    return jeu().langUi() === "en";
  }

  function cleJoueur(name) {
    return String(name || "").replace(/\s+/g, " ").trim().slice(0, 40).toLowerCase();
  }

  function placerSurnomAmi(dansPartage) {
    var $ = jeu().$;
    var defi = $("defi-ami-fin");
    var zone = $("partage-ami-zone");
    if (!defi || !zone) return;
    var label = defi.querySelector(".defi-ami-surnom") || zone.querySelector(".defi-ami-surnom");
    var champ = $("defi-ami-surnom");
    var cible = dansPartage ? zone : defi;
    if (label && label.parentNode !== cible) cible.appendChild(label);
    if (champ && champ.parentNode !== cible) cible.appendChild(champ);
    zone.hidden = !dansPartage;
  }

  function afficherPartage(ouvert, qr, ami) {
    var $ = jeu().$;
    var box = $("partage-fin");
    var etaitOuvert = partageOuvert;
    partageOuvert = !!ouvert;
    partageQrVisible = !!ouvert && !!qr;
    partageAmi = !!ouvert && !!ami;
    placerSurnomAmi(partageAmi);
    if (box) {
      box.classList.toggle("partage-ouvert", partageOuvert);
      box.classList.toggle("partage-ami", partageAmi);
    }
    if ($("btn-partager")) $("btn-partager").setAttribute("aria-expanded", partageOuvert ? "true" : "false");
    if ($("partage-qr-zone")) $("partage-qr-zone").hidden = !partageQrVisible;
    if ($("btn-partage-qr")) $("btn-partage-qr").setAttribute("aria-expanded", partageQrVisible ? "true" : "false");
    traduirePartage();
    if (partageOuvert && !etaitOuvert && $("btn-partage-fermer")) {
      $("btn-partage-fermer").focus({ preventScroll: true });
    }
  }

  function fermerPartage() {
    var J = jeu();
    var retour = partageAmi ? J.$("btn-defi-ami") : J.$("btn-partager");
    afficherPartage(false, false, false);
    if (retour && J.game.finished && !J.game.started) retour.focus({ preventScroll: true });
  }

  function montrerQrResultat() {
    var J = jeu();
    if (J.setQrMode) J.setQrMode("resultat");
    afficherPartage(true, true, false);
    renderRanking();
  }

  function partagerNatif() {
    var J = jeu();
    var lien = J.$("btn-partage-x");
    if (typeof navigator === "undefined" || typeof navigator.share !== "function" || !lien) {
      montrerQrResultat();
      return;
    }
    try {
      var url = new URL(lien.href);
      var donnees = {
        title: "KeKun",
        text: url.searchParams.get("text") || "",
        url: url.searchParams.get("url") || lien.href
      };
      var promesse = navigator.share(donnees);
      if (promesse && typeof promesse.catch === "function") {
        promesse.catch(function (error) {
          if (error && error.name === "AbortError") return;
          if (J.game.finished && !J.game.started) montrerQrResultat();
        });
      }
    } catch (error) {
      montrerQrResultat();
    }
  }

  function traduirePartage() {
    var $ = jeu().$;
    var en = anglais();
    if ($("partage-titre")) $("partage-titre").textContent = partageAmi
      ? (en ? "Challenge a friend" : "Défier un ami")
      : (en ? "Share" : "Partager");
    if ($("btn-partage-fermer")) $("btn-partage-fermer").textContent = en ? "Close" : "Fermer";
    if ($("btn-partage-natif")) {
      $("btn-partage-natif").hidden = typeof navigator === "undefined" || typeof navigator.share !== "function";
      $("btn-partage-natif").textContent = en ? "Share from phone" : "Partager depuis le téléphone";
    }
    if ($("btn-partage-qr")) $("btn-partage-qr").textContent = en ? "QR code" : "Code QR";
    if ($("btn-partage-facebook")) $("btn-partage-facebook").textContent = "Facebook";
    if ($("btn-partage-x")) $("btn-partage-x").textContent = "X";
    if ($("btn-partage-facebook")) $("btn-partage-facebook").setAttribute("aria-label", en ? "Share on Facebook" : "Partager sur Facebook");
    if ($("btn-partage-x")) $("btn-partage-x").setAttribute("aria-label", en ? "Share on X" : "Partager sur X");
  }

  function lierPartage() {
    var J = jeu();
    var $ = J.$;
    if (partageLie || !$("btn-partager")) return;
    partageLie = true;
    var box = $("partage-fin");
    var zone = document.createElement("div");
    zone.id = "partage-ami-zone";
    zone.className = "partage-ami-zone";
    zone.hidden = true;
    $("partage-fenetre").insertBefore(zone, $("partage-qr-zone"));
    // La fenêtre est placée dans le document pour couvrir tout l'écran.
    document.body.appendChild(box);

    $("btn-partager").addEventListener("click", function () {
      if (J.setQrMode && J.qrMode && J.qrMode() === "ami") {
        J.setQrMode("resultat");
      }
      afficherPartage(true, false, false);
      renderRanking();
    });
    $("btn-partage-fermer").addEventListener("click", fermerPartage);
    box.addEventListener("click", function (event) {
      if (event.target === box) fermerPartage();
    });
    $("btn-partage-natif").addEventListener("click", partagerNatif);
    $("btn-partage-qr").addEventListener("click", function () {
      if (partageQrVisible) afficherPartage(true, false, false);
      else montrerQrResultat();
    });
    if ($("btn-defi-ami")) {
      $("btn-defi-ami").addEventListener("click", function () {
        afficherPartage(true, true, true);
      });
    }
    $("btn-ranking-complet").addEventListener("click", function () {
      if (!etatFin) return;
      etatFin.complet = !etatFin.complet;
      peindreDetails(etatFin.nombre, etatFin.collectif);
    });
    document.addEventListener("keydown", function (event) {
      if (!partageOuvert) return;
      if (event.key === "Escape" || event.key === "Esc") {
        event.preventDefault();
        fermerPartage();
        return;
      }
      if (event.key === "Tab") {
        var fenetre = $("partage-fenetre");
        var elements = Array.prototype.filter.call(
          fenetre.querySelectorAll("button, a[href], input"),
          function (el) { return !el.disabled && el.getClientRects().length > 0; }
        );
        if (!elements.length) return;
        var premier = elements[0];
        var dernier = elements[elements.length - 1];
        if (event.shiftKey && (document.activeElement === premier || !fenetre.contains(document.activeElement))) {
          event.preventDefault();
          dernier.focus();
        } else if (!event.shiftKey && (document.activeElement === dernier || !fenetre.contains(document.activeElement))) {
          event.preventDefault();
          premier.focus();
        }
      }
    });
  }

  function suivrePartie() {
    var J = jeu();
    var game = J.game;
    if (!game || (game.finished && !game.started)) return;
    var $ = J.$;
    if (etatFin) {
      etatFin = null;
      avantFin = null;
      if ($("ranking-podium")) {
        J.clearNode($("ranking-podium"));
        $("ranking-podium").hidden = true;
      }
      if ($("ranking-record")) {
        $("ranking-record").textContent = "";
        $("ranking-record").hidden = true;
      }
    }
    if (partageOuvert) afficherPartage(false, false, false);
    if ($("btn-partager")) $("btn-partager").hidden = true;
    if (!game.started) {
      avantFin = null;
      return;
    }
    if (!avantFin) avantFin = [];
    var store = null;
    try { store = J.magasin ? J.magasin() : null; } catch (error) { store = null; }
    if (!store) return;
    for (var i = 0; i < game.players.length; i++) {
      var player = game.players[i];
      if (!player || player.cpu) continue;
      var cle = cleJoueur(player.name);
      var existe = false;
      for (var j = 0; j < avantFin.length; j++) {
        if (avantFin[j].cle === cle) existe = true;
      }
      if (existe) continue;
      var profil = null;
      try { profil = store.lireProfil(player.name); } catch (error) { profil = null; }
      avantFin.push({
        cle: cle,
        meilleur: profil && typeof profil.meilleurScore === "number" ? profil.meilleurScore : 0
      });
    }
  }

  function messagesRecord(records) {
    var en = anglais();
    return records.map(function (r) {
      if (en) return "New record for " + r.name + ": " + r.points + (r.points === 1 ? " point." : " points.");
      return "Nouveau record pour " + r.name + " : " + r.points + (r.points >= 2 ? " points." : " point.");
    });
  }

  function peindreDetails(nombre, collectif) {
    var $ = jeu().$;
    var bouton = $("btn-ranking-complet");
    var list = $("ranking-list");
    if (!bouton || !list || !etatFin) return;
    etatFin.nombre = nombre;
    etatFin.collectif = collectif;
    var depliable = !collectif && nombre > 3;
    var ouvert = !!etatFin.complet;
    bouton.hidden = !depliable;
    bouton.setAttribute("aria-expanded", depliable && ouvert ? "true" : "false");
    bouton.textContent = anglais()
      ? (ouvert ? "Hide full ranking" : "See full ranking") + " (" + nombre + ")"
      : (ouvert ? "Masquer le classement complet" : "Voir le classement complet") + " (" + nombre + ")";
    list.hidden = collectif ? false : (!depliable || !ouvert);
  }

  function libelleRang(place) {
    if (anglais()) {
      if (place === 1) return "1st";
      if (place === 2) return "2nd";
      if (place === 3) return "3rd";
      return place + "th";
    }
    return place === 1 ? "1er" : place + "e";
  }

  function preparerFin(rows) {
    var J = jeu();
    var $ = J.$;
    var game = J.game;
    var en = anglais();
    lierPartage();
    if (!etatFin) {
      etatFin = { records: [], complet: false, nombre: 0, collectif: false };
      if (avantFin && (!J.roomRole || J.roomRole() !== "guest")) {
        for (var i = 0; i < game.players.length; i++) {
          var player = game.players[i];
          if (!player || player.cpu) continue;
          var cle = cleJoueur(player.name);
          if (J.soloActif() && cle === "claudia") continue;
          var precedent = null;
          for (var j = 0; j < avantFin.length; j++) {
            if (avantFin[j].cle === cle) precedent = avantFin[j];
          }
          var points = game.scores[player.id] || 0;
          if (precedent && typeof points === "number" && isFinite(points) && points > precedent.meilleur) {
            etatFin.records.push({ name: player.name, points: points });
            precedent.meilleur = points;
          }
        }
      }
      avantFin = null;
      if (etatFin.records.length) {
        var courant = etatFin;
        // Claudia annonce d'abord le résultat, puis le record, une seule fois.
        setTimeout(function () {
          if (etatFin !== courant || !game.finished || game.started) return;
          if (J.speak && J.claudiaOn && J.claudiaOn()) {
            J.speak(messagesRecord(courant.records).join(" "), function () {}, "fin");
          }
        }, 0);
      }
    }

    var collectif = !!((J.coopActif() && window.Coop) || (J.equipesActif() && window.Equipes));
    var podium = $("ranking-podium");
    if (podium) {
      J.clearNode(podium);
      var places = collectif ? [] : rows.slice(0, 3);
      podium.hidden = !places.length;
      podium.classList.toggle("podium-trois", places.length === 3);
      for (var k = 0; k < places.length; k++) {
        var row = places[k];
        var rang = row.place || k + 1;
        var li = document.createElement("li");
        li.className = "podium-position-" + k + " podium-rang-" + Math.min(rang, 3);
        J.addText(li, "span", "podium-rang", libelleRang(rang));
        var nom = J.addText(li, "span", "podium-nom", row.name);
        nom.title = row.name;
        J.addText(li, "strong", "podium-points", window.Noms.formatPoints(row.points));
        podium.appendChild(li);
      }
    }

    var record = $("ranking-record");
    if (record) {
      var texte = messagesRecord(etatFin.records).join("\n");
      if (record.textContent !== texte) record.textContent = texte;
      record.hidden = !etatFin.records.length;
    }
    peindreDetails(rows.length, collectif);

    if ($("btn-replay-same")) $("btn-replay-same").textContent = en ? "Replay this mode" : "Rejouer ce mode";
    if ($("btn-other")) $("btn-other").textContent = en ? "Change mode" : "Changer de mode";
    if ($("btn-partager")) {
      $("btn-partager").hidden = false;
      $("btn-partager").textContent = en ? "Share" : "Partager";
    }
  }

  function renderScores() {
    var $ = jeu().$;
    var game = jeu().game;
    suivrePartie();
    var list = $("score-list");
    jeu().clearNode(list);
    if (!game.players.length) {
      jeu().addText(list, "li", "empty", "Ajoute des joueurs pour voir le pointage.");
      return;
    }
    if (jeu().equipesActif() && window.Equipes) {
      var lignesEq = window.Equipes.lignesScore(game.players, game.scores, game.nomsEquipes, jeu().langUi());
      var tourEq = game.players[game.turn] ? (game.players[game.turn].equipe === 1 ? 1 : 0) : 0;
      var ei, liEqB, tete, membresTxt, bitsM, mj;
      for (ei = 0; ei < lignesEq.length; ei++) {
        liEqB = document.createElement("li");
        liEqB.className = "score-equipe-bloc" + (game.started && ei === tourEq ? " is-current" : "");
        tete = document.createElement("div");
        tete.className = "score-equipe-tete";
        jeu().addText(tete, "span", "score-name", lignesEq[ei].nom);
        jeu().addText(tete, "strong", "score-figure", window.Noms.formatPoints(lignesEq[ei].total));
        liEqB.appendChild(tete);
        bitsM = [];
        for (mj = 0; mj < lignesEq[ei].joueurs.length; mj++) {
          bitsM.push(lignesEq[ei].joueurs[mj].name + " " + window.Noms.formatPoints(lignesEq[ei].joueurs[mj].points));
        }
        membresTxt = document.createElement("p");
        membresTxt.className = "score-equipe-membres";
        membresTxt.textContent = bitsM.join(" · ");
        liEqB.appendChild(membresTxt);
        list.appendChild(liEqB);
      }
      if ($("scores-title")) $("scores-title").textContent = jeu().langUi() === "en" ? "Team scores" : "Pointage des équipes";
      return;
    }
    if (jeu().coopActif()) {
      var totalEq = window.Coop ? window.Coop.totalEquipe(game.scores, game.players) : 0;
      var liEq = document.createElement("li");
      liEq.className = "score-equipe";
      jeu().addText(liEq, "span", "score-name", jeu().langUi() === "en" ? "Team" : "Équipe");
      var ptsEq = document.createElement("strong");
      ptsEq.className = "score-points";
      jeu().addText(ptsEq, "span", "score-figure", window.Noms.formatPoints(totalEq));
      liEq.appendChild(ptsEq);
      list.appendChild(liEq);
      if ($("scores-title")) $("scores-title").textContent = jeu().langUi() === "en" ? "Team score" : "Total d'équipe";
      return;
    }
    if ($("scores-title")) $("scores-title").textContent = window.Phrases ? window.Phrases.t("scoreTitle") : "Pointage";
    var best = 0;
    var i;
    for (i = 0; i < game.players.length; i++) {
      var pts = game.scores[game.players[i].id] || 0;
      if (pts > best) best = pts;
    }
    var leaders = 0;
    for (i = 0; i < game.players.length; i++) {
      if (best > 0 && (game.scores[game.players[i].id] || 0) === best) leaders++;
    }
    for (i = 0; i < game.players.length; i++) {
      var player = game.players[i];
      var points = game.scores[player.id] || 0;
      var li = document.createElement("li");
      if (game.started && i === game.turn) li.className = "current";
      if (jeu().eliminationActif() && player.elimine) li.className = (li.className ? li.className + " " : "") + "is-elimine";
      var nomScore = jeu().addText(li, "span", "score-name", player.name);
      if (jeu().eliminationActif() && player.elimine) {
        jeu().addText(nomScore, "span", "score-out", window.Elimination ? window.Elimination.etiquetteHorsJeu(jeu().langUi()) : "hors jeu");
      }
      var pts = document.createElement("strong");
      pts.className = "score-points";
      jeu().addText(pts, "span", "score-figure", window.Noms.formatPoints(points));
      if (leaders === 1 && points === best && best > 0) jeu().addText(pts, "span", "score-lead", "en tête");
      li.appendChild(pts);
      list.appendChild(li);
    }
  }

  function renderHistory() {
    var game = jeu().game;
    var list = jeu().$("history");
    jeu().clearNode(list);
    if (!game.history.length) {
      jeu().addText(list, "li", "empty", "Les noms acceptés s'afficheront ici.");
      return;
    }
    for (var i = game.history.length - 1; i >= 0; i--) {
      var item = game.history[i];
      var li = document.createElement("li");
      if (i === game.history.length - 1) li.className = "history-in";
      var text = document.createElement("div");
      text.className = "history-text";
      jeu().addText(text, "p", "who", item.playerName || "");
      jeu().addText(text, "p", "what", item.name || "");
      var detail = window.Noms.formatPoints(item.points || 0);
      var breakdown = window.Noms.scrabbleScore(item.name || "");
      if (breakdown.detail) detail += " · " + breakdown.detail;
      if (item.doubled) detail += " · ×2";
      if (item.occurrence > 1) detail += " · " + item.occurrence + "e fois";
      if (item.kind === "mononyme") detail += " · dernière lettre de " + (item.source || "") + " → " + (item.letter || "");
      else detail += " · " + (item.source || "") + " → " + (item.letter || "");
      jeu().addText(text, "p", "detail", detail);
      li.appendChild(text);
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
  }

  function peindreVoteClassement() {
    var game = jeu().game;
    var ligne = jeu().$("ranking-vote");
    if (!ligne) return;
    var texte = "";
    if (window.Vote && game.vote && !game.vote.ouvert && (game.vote.gagnant || game.vote.egalite || (game.vote.candidats && game.vote.candidats.length))) {
      texte = window.Vote.texteResultat(game.vote, jeu().langVote());
    }
    ligne.hidden = !texte || jeu().voteOuvert();
    ligne.textContent = texte;
  }

  function renderRanking() {
    var $ = jeu().$;
    var game = jeu().game;
    var box = $("ranking");
    var list = $("ranking-list");
    if (!box || !list) return;
    var show = !!game.finished && !game.started;
    box.hidden = !show;
    jeu().clearNode(list);
    if (!show) {
      suivrePartie();
      return;
    }
    var rows = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    if (jeu().eliminationActif() && window.Elimination) {
      rows = window.Elimination.rangs(game.players, game.scores, game.ordreElimination);
    } else {
      rows = window.Noms.rankPlayers(rows);
    }
    var titre = $("ranking-title");
    var gagnant = $("ranking-winner");
    if (titre) {
      titre.textContent = window.Phrases ? window.Phrases.t("rankingTitle") : "Classement";
      if (window.Chrono && window.Chrono.actif(game.typeId)) {
        titre.textContent += " · " + (jeu().libelleMode(window.Noms.partyType(game.typeId)) || "Contre-la-montre");
      }
      if (jeu().defiActif()) {
        titre.textContent += " · " + (jeu().libelleMode(window.Noms.partyType(game.typeId)) || "Défi du jour");
      }
      if (jeu().categorieActif() || (window.Categorie && window.Categorie.actif(game.typeId) && game.finished)) {
        titre.textContent += " · " + (jeu().libelleMode(window.Noms.partyType(game.typeId)) || "Catégorie imposée");
      }
      if (jeu().soloActif() && game.finished) {
        titre.textContent += " · " + (jeu().libelleMode(window.Noms.partyType(game.typeId)) || "Solo contre Claudia");
      }
      if (jeu().eliminationActif() && game.finished) {
        titre.textContent += " · " + (window.Elimination.texteFin(game.players, jeu().langUi()));
      }
      if (jeu().coopActif() && game.finished) {
        titre.textContent += " · " + (window.Coop ? window.Coop.modeHistorique(jeu().langUi()) : "Coopératif");
      }
      if (jeu().equipesActif() && game.finished) {
        titre.textContent += " · " + (window.Equipes ? window.Equipes.modeHistorique(jeu().langUi()) : "Équipes");
      }
      if (jeu().vraiFauxActif() && game.finished) {
        titre.textContent += " · " + (jeu().langUi() === "en" ? "True or false name" : "Vrai ou faux nom");
      }
    }
    var ligneCat = $("ranking-categorie");
    if (ligneCat) {
      var montrerCat = !!(window.Categorie && window.Categorie.actif(game.typeId) && game.categorieId && game.finished && !game.started);
      ligneCat.hidden = !montrerCat;
      ligneCat.textContent = montrerCat ? window.Categorie.texteFin(game.categorieId, jeu().langUi()) : "";
    }
    var ligneSolo = $("ranking-solo");
    if (ligneSolo) {
      var montrerSolo = !!(jeu().soloActif() && game.finished && !game.started);
      ligneSolo.hidden = !montrerSolo;
      ligneSolo.textContent = montrerSolo && window.Solo
        ? window.Solo.texteFin(game.niveauId, game.categorieId, jeu().langUi(), window.Categorie)
        : "";
    }
    var ligneElim = $("ranking-elimination");
    if (ligneElim) {
      var montrerElim = !!(jeu().eliminationActif() && game.finished && !game.started);
      ligneElim.hidden = !montrerElim;
      ligneElim.textContent = montrerElim && window.Elimination
        ? window.Elimination.textePartage({
          lang: jeu().langUi(),
          joueurs: game.players,
          noms: game.history ? game.history.length : 0,
          survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
          survie: window.Elimination.survie(game.players),
          sansPrenoms: false
        })
        : "";
    }
    var ligneEquipes = $("ranking-equipes");
    if (ligneEquipes) {
      var montrerEqFin = !!(jeu().equipesActif() && game.finished && !game.started && window.Equipes);
      var totFin = montrerEqFin ? window.Equipes.totaux(game.scores, game.players) : { 0: 0, 1: 0 };
      ligneEquipes.hidden = !montrerEqFin;
      ligneEquipes.textContent = montrerEqFin
        ? window.Equipes.textePartage({
          lang: jeu().langUi(),
          nomsEquipes: game.nomsEquipes,
          total0: totFin[0],
          total1: totFin[1]
        })
        : "";
    }
    var ligneCoop = $("ranking-coop");
    if (ligneCoop) {
      var montrerCoop = !!(jeu().coopActif() && game.finished && !game.started);
      ligneCoop.hidden = !montrerCoop;
      ligneCoop.textContent = montrerCoop && window.Coop
        ? window.Coop.textePartage({
          lang: jeu().langUi(),
          points: window.Coop.totalEquipe(game.scores, game.players),
          noms: game.history ? game.history.length : 0,
          objectif: game.objectifCoop,
          victoire: !!game.coopVictoire
        })
        : "";
    }
    if (gagnant) gagnant.textContent = window.Noms.annonceClassement ? window.Noms.annonceClassement(rows) : "";
    if (gagnant && window.Chrono && window.Chrono.actif(game.typeId)) {
      var modeFin = jeu().libelleMode(window.Noms.partyType(game.typeId)) || (window.Phrases ? window.Phrases.t("partyContre") : "Contre-la-montre");
      gagnant.textContent = modeFin + (gagnant.textContent ? " · " + gagnant.textContent : "");
    }
    if (gagnant && jeu().eliminationActif() && window.Elimination) {
      gagnant.textContent = window.Elimination.textePartage({
        lang: jeu().langUi(),
        joueurs: game.players,
        noms: game.history ? game.history.length : 0,
        survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
        survie: window.Elimination.survie(game.players),
        sansPrenoms: false
      });
    }
    if (gagnant && jeu().coopActif() && window.Coop) {
      gagnant.textContent = window.Coop.textePartage({
        lang: jeu().langUi(),
        points: window.Coop.totalEquipe(game.scores, game.players),
        noms: game.history ? game.history.length : 0,
        objectif: game.objectifCoop,
        victoire: !!game.coopVictoire
      });
    }
    if (gagnant && jeu().equipesActif() && window.Equipes) {
      var totG = window.Equipes.totaux(game.scores, game.players);
      gagnant.textContent = window.Equipes.textePartage({
        lang: jeu().langUi(),
        nomsEquipes: game.nomsEquipes,
        total0: totG[0],
        total1: totG[1]
      });
    }
    if (gagnant && gagnant.textContent) jeu().setBubble(gagnant.textContent);
    preparerFin(rows);
    jeu().peindreFinDefi();
    if (jeu().coopActif() && window.Coop) {
      var liCoop = document.createElement("li");
      liCoop.className = "rank-lead";
      jeu().addText(liCoop, "span", "score-name", jeu().langUi() === "en" ? "Team" : "Équipe");
      jeu().addText(liCoop, "strong", "score-figure", window.Noms.formatPoints(window.Coop.totalEquipe(game.scores, game.players)));
      list.appendChild(liCoop);
      jeu().peindreResultatDefiAmi(rows);
      jeu().renderPartage(rows);
      traduirePartage();
      peindreVoteClassement();
      return;
    }
    if (jeu().equipesActif() && window.Equipes) {
      var lignesFin = window.Equipes.lignesScore(game.players, game.scores, game.nomsEquipes, jeu().langUi());
      var gagnEq = window.Equipes.gagnante(game.scores, game.players);
      var fi, liFin, teteFin, bitsFin, fj, memFin;
      for (fi = 0; fi < lignesFin.length; fi++) {
        liFin = document.createElement("li");
        liFin.className = "score-equipe-bloc" + (gagnEq === fi || gagnEq === -1 ? " rank-lead" : "");
        teteFin = document.createElement("div");
        teteFin.className = "score-equipe-tete";
        jeu().addText(teteFin, "span", "score-name", lignesFin[fi].nom);
        jeu().addText(teteFin, "strong", "score-figure", window.Noms.formatPoints(lignesFin[fi].total));
        liFin.appendChild(teteFin);
        bitsFin = [];
        for (fj = 0; fj < lignesFin[fi].joueurs.length; fj++) {
          bitsFin.push(lignesFin[fi].joueurs[fj].name + " " + window.Noms.formatPoints(lignesFin[fi].joueurs[fj].points));
        }
        memFin = document.createElement("p");
        memFin.className = "score-equipe-membres";
        memFin.textContent = bitsFin.join(" · ");
        liFin.appendChild(memFin);
        list.appendChild(liFin);
      }
      jeu().peindreResultatDefiAmi(rows);
      jeu().renderPartage(rows);
      traduirePartage();
      peindreVoteClassement();
      return;
    }
    for (i = 0; i < rows.length; i++) {
      var li = document.createElement("li");
      if (rows[i].place === 1) li.className = "rank-lead";
      jeu().addText(li, "span", "rank-place", String(rows[i].place || i + 1));
      if (rows[i].elimine) li.className = (li.className ? li.className + " " : "") + "is-elimine";
      var nomRang = jeu().addText(li, "span", "score-name", rows[i].name);
      if (rows[i].elimine) {
        jeu().addText(nomRang, "span", "score-out", window.Elimination ? window.Elimination.etiquetteHorsJeu(jeu().langUi()) : "hors jeu");
      }
      jeu().addText(li, "strong", "score-figure", window.Noms.formatPoints(rows[i].points));
      list.appendChild(li);
    }
    jeu().peindreResultatDefiAmi(rows);
    jeu().renderPartage(rows);
    traduirePartage();
    peindreVoteClassement();
  }

  Kekun.ecrans.fin = {
    renderScores: renderScores,
    renderHistory: renderHistory,
    peindreVoteClassement: peindreVoteClassement,
    renderRanking: renderRanking
  };
})(typeof window !== "undefined" ? window : this);

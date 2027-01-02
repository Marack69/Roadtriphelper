/* Écran de la fiche KeKun : affiche ce que calcule window.Kekun.fiche. Lecture locale seulement, aucun réseau. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  var CLE_AVATARS = "kekun-fiche-avatars-v1";
  var AVATARS = [
    { id: "initiale", fr: "Initiale", en: "Initial" },
    { id: "etoile", fr: "Étoile", en: "Star", dessin: "M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" },
    { id: "couronne", fr: "Couronne", en: "Crown", dessin: "M3 8l4.2 3.6L12 5l4.8 6.6L21 8l-1.6 10H4.6z" },
    { id: "eclair", fr: "Éclair", en: "Lightning", dessin: "M13.2 2L4.5 13.4h6L9.8 22l9.2-12h-6.2z" },
    { id: "volant", fr: "Volant", en: "Steering wheel", dessin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.4a6.6 6.6 0 0 1 6.4 5.1c-2-.8-4.2-1.2-6.4-1.2s-4.4.4-6.4 1.2A6.6 6.6 0 0 1 12 5.4zM5.6 12.9c1.6-.7 3.3-1.1 5.1-1.2l-1.3 6.1a6.6 6.6 0 0 1-3.8-4.9zm9 6.1l-1.3-6.1c1.8.1 3.5.5 5.1 1.2a6.6 6.6 0 0 1-3.8 4.9z" },
    { id: "trophee", fr: "Trophée", en: "Trophy", dessin: "M6 3h12v2h3v3a4 4 0 0 1-4 4 5 5 0 0 1-4 2.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 7 12a4 4 0 0 1-4-4V5h3zm-1 4v1a2 2 0 0 0 1.2 1.8A8 8 0 0 1 6 7zm14 0a8 8 0 0 1-.2 2.8A2 2 0 0 0 20 8V7z" }
  ];

  var TEXTES = {
    fr: {
      titre: "Fiche KeKun",
      menu: "Fiche KeKun",
      joueurs: "Joueurs",
      niveau: "Niveau",
      xp: "XP",
      xpRestant: "{n} XP avant le niveau {s}",
      serie: "Série de jours",
      serieJours: "{n} jour",
      serieJoursPluriel: "{n} jours",
      record: "Record : {n}",
      defi: "Série du Défi : {n}",
      aujourdhui: "Joué aujourd'hui",
      pasAujourdhui: "Pas encore joué aujourd'hui",
      badges: "Badges",
      badgesCompte: "{n} sur {t}",
      obtenu: "Obtenu",
      aDebloquer: "À débloquer",
      modes: "Stats par mode",
      mode: "Mode",
      parties: "Parties",
      victoires: "Victoires",
      claudia: "Contre Claudia",
      scores: "Meilleurs scores",
      meilleur: "Meilleur score",
      meilleurDefi: "Défi du jour",
      historique: "20 dernières parties",
      favoris: "Noms favoris",
      fois: "{n} fois",
      vide: "Aucune partie enregistrée sur cet appareil. Joue une partie pour remplir ta fiche.",
      aucuneDonnee: "Rien d'enregistré pour l'instant.",
      inconnu: "résultat inconnu",
      gagnee: "Gagnée",
      retour: "Retour au jeu",
      retourFin: "Retour au classement",
      avatar: "Avatar",
      choisirAvatar: "Choisir l'avatar",
      voirFiche: "Voir la fiche de {n}",
      points: "pts"
    },
    en: {
      titre: "KeKun profile",
      menu: "KeKun profile",
      joueurs: "Players",
      niveau: "Level",
      xp: "XP",
      xpRestant: "{n} XP to level {s}",
      serie: "Day streak",
      serieJours: "{n} day",
      serieJoursPluriel: "{n} days",
      record: "Best: {n}",
      defi: "Challenge streak: {n}",
      aujourdhui: "Played today",
      pasAujourdhui: "Not played yet today",
      badges: "Badges",
      badgesCompte: "{n} of {t}",
      obtenu: "Earned",
      aDebloquer: "Locked",
      modes: "Stats by mode",
      mode: "Mode",
      parties: "Games",
      victoires: "Wins",
      claudia: "Vs Claudia",
      scores: "Best scores",
      meilleur: "Best score",
      meilleurDefi: "Daily challenge",
      historique: "Last 20 games",
      favoris: "Favourite names",
      fois: "{n} times",
      vide: "No game saved on this device yet. Play a game to fill your profile.",
      aucuneDonnee: "Nothing saved yet.",
      inconnu: "result unknown",
      gagnee: "Won",
      retour: "Back to game",
      retourFin: "Back to ranking",
      avatar: "Avatar",
      choisirAvatar: "Choose avatar",
      voirFiche: "See {n}'s profile",
      points: "pts"
    }
  };

  var MODES_EN = {
    chaine: "Chain of famous names",
    contre: "Time attack",
    defi: "Daily challenge",
    categorie: "Imposed category",
    solo: "Solo vs Claudia",
    elimination: "Elimination",
    survie: "Survival",
    coop: "Cooperative",
    equipes: "Teams",
    "vrai-faux": "True or false name",
    inconnu: "Unknown mode"
  };

  var BADGES_EN = {
    "premiere-partie": ["First game", "Finish a first game."],
    "premiere-victoire": ["First win", "Win a game."],
    "claudia-battue": ["Claudia beaten", "Win a game against Claudia."],
    "rival-claudia": ["Claudia's rival", "Win 5 games against Claudia."],
    habitue: ["Road regular", "Finish 10 games."],
    "sur-une-lancee": ["On a roll", "Play 3 days in a row."],
    explorateur: ["Explorer", "Play 3 different modes."],
    "gros-score": ["Big score", "Score at least 100 points in one game."]
  };

  var ouvert = false;
  var origine = "menu";
  var prenomChoisi = "";
  var etatAvant = null;

  function $(id) { return document.getElementById(id); }

  function anglais() {
    return !!(root.Phrases && root.Phrases.lang && root.Phrases.lang() === "en");
  }

  function t(cle, valeurs) {
    var texte = (anglais() ? TEXTES.en : TEXTES.fr)[cle] || TEXTES.fr[cle] || cle;
    if (valeurs) {
      Object.keys(valeurs).forEach(function (k) { texte = texte.split("{" + k + "}").join(String(valeurs[k])); });
    }
    return texte;
  }

  function propre(v) { return String(v || "").replace(/\s+/g, " ").trim().slice(0, 40); }
  function cle(v) { return propre(v).toLowerCase(); }

  function nombre(v) {
    var n = typeof v === "number" && isFinite(v) ? Math.round(v * 100) / 100 : 0;
    try { return n.toLocaleString(anglais() ? "en-CA" : "fr-CA"); } catch (error) { return String(n); }
  }

  function el(tag, className, texte) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (texte != null) node.textContent = String(texte);
    return node;
  }

  function vider(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }

  function magasin() {
    try {
      var jeu = Kekun.jeu;
      if (jeu && typeof jeu.magasin === "function" && jeu.magasin()) return jeu.magasin();
      if (root.Profil && root.Profil.openLocal) return root.Profil.openLocal();
    } catch (error) { /* stockage indisponible */ }
    return null;
  }

  function profils() {
    var store = magasin();
    try { return store && store.lister ? store.lister() : []; } catch (error) { return []; }
  }

  function profilDe(prenom) {
    var store = magasin();
    try { return store && prenom ? store.lireProfil(prenom) : null; } catch (error) { return null; }
  }

  function ficheDe(prenom) {
    try {
      if (Kekun.fiche && Kekun.fiche.lire) return Kekun.fiche.lire(prenom || undefined);
    } catch (error) { /* fiche indisponible */ }
    return null;
  }

  /* Avatars : un choix par joueur, gardé sur l'appareil. */
  function lireAvatars() {
    try {
      var data = JSON.parse(root.localStorage.getItem(CLE_AVATARS) || "{}");
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch (error) { return {}; }
  }

  function avatarDe(prenom) {
    var id = lireAvatars()[cle(prenom)];
    for (var i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return id;
    return "initiale";
  }

  function choisirAvatar(prenom, id) {
    var data = lireAvatars();
    if (!cle(prenom)) return;
    data[cle(prenom)] = id;
    try { root.localStorage.setItem(CLE_AVATARS, JSON.stringify(data)); } catch (error) { /* privé */ }
  }

  function initiale(prenom) {
    var nom = propre(prenom);
    var lettre = nom ? nom.charAt(0) : "?";
    return lettre.toLocaleUpperCase ? lettre.toLocaleUpperCase(anglais() ? "en-CA" : "fr-CA") : lettre.toUpperCase();
  }

  function dessinerAvatar(node, prenom, id) {
    var avatar = null;
    var i;
    vider(node);
    for (i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) avatar = AVATARS[i];
    if (!avatar || !avatar.dessin) {
      node.appendChild(el("span", "fiche-initiale", initiale(prenom)));
      return;
    }
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", avatar.dessin);
    svg.appendChild(path);
    node.appendChild(svg);
  }

  function nomMode(mode) {
    if (anglais() && MODES_EN[mode.id]) return MODES_EN[mode.id];
    return mode.nom;
  }

  function section(titre, id) {
    var bloc = el("section", "fiche-bloc");
    if (id) bloc.id = id;
    bloc.appendChild(el("h3", "fiche-bloc-titre", titre));
    return bloc;
  }

  function peindreEntete(fiche, profil) {
    var tete = $("fiche-entete");
    vider(tete);
    var prenom = fiche.prenom || prenomChoisi;
    var avatar = el("div", "fiche-avatar");
    avatar.setAttribute("aria-hidden", "true");
    dessinerAvatar(avatar, prenom, avatarDe(prenom));
    tete.appendChild(avatar);

    var infos = el("div", "fiche-identite");
    var nom = el("p", "fiche-surnom", prenom || "—");
    infos.appendChild(nom);
    var niveau = el("p", "fiche-niveau");
    niveau.appendChild(el("span", "fiche-niveau-mot", t("niveau")));
    niveau.appendChild(el("strong", "fiche-niveau-nombre", String(fiche.niveau)));
    infos.appendChild(niveau);

    var prog = fiche.progression || { xpNiveau: 0, xpNiveauSuivant: 100, xpRestant: 100 };
    var barre = el("div", "fiche-xp");
    barre.setAttribute("role", "progressbar");
    barre.setAttribute("aria-label", t("xp"));
    barre.setAttribute("aria-valuemin", "0");
    barre.setAttribute("aria-valuemax", String(prog.xpNiveauSuivant));
    barre.setAttribute("aria-valuenow", String(prog.xpNiveau));
    var plein = el("div", "fiche-xp-plein");
    var pct = prog.xpNiveauSuivant > 0 ? Math.max(0, Math.min(100, prog.xpNiveau / prog.xpNiveauSuivant * 100)) : 0;
    plein.style.width = pct + "%";
    barre.appendChild(plein);
    infos.appendChild(barre);
    var legende = el("p", "fiche-xp-legende");
    legende.appendChild(el("span", "", nombre(fiche.xp) + " " + t("xp")));
    legende.appendChild(el("span", "", t("xpRestant", { n: nombre(prog.xpRestant), s: fiche.niveau + 1 })));
    infos.appendChild(legende);
    tete.appendChild(infos);

    var choix = el("div", "fiche-avatars");
    choix.setAttribute("role", "group");
    choix.setAttribute("aria-label", t("choisirAvatar"));
    if (prenom) {
      var actuel = avatarDe(prenom);
      AVATARS.forEach(function (a) {
        var btn = el("button", "fiche-avatar-choix" + (a.id === actuel ? " is-choisi" : ""));
        btn.type = "button";
        btn.setAttribute("aria-pressed", a.id === actuel ? "true" : "false");
        btn.setAttribute("aria-label", anglais() ? a.en : a.fr);
        btn.title = anglais() ? a.en : a.fr;
        dessinerAvatar(btn, prenom, a.id);
        btn.addEventListener("click", function () {
          choisirAvatar(prenom, a.id);
          peindreFiche();
          var boutons = $("fiche-entete").querySelectorAll(".fiche-avatar-choix");
          for (var i = 0; i < boutons.length; i++) {
            if (boutons[i].getAttribute("aria-pressed") === "true") boutons[i].focus();
          }
        });
        choix.appendChild(btn);
      });
      tete.appendChild(choix);
    }
    void profil;
  }

  function peindreJoueurs() {
    var liste = $("fiche-joueurs");
    var tous = profils();
    vider(liste);
    liste.hidden = tous.length < 2;
    if (liste.hidden) return;
    liste.setAttribute("aria-label", t("joueurs"));
    tous.forEach(function (p) {
      var actif = cle(p.prenom) === cle(prenomChoisi);
      var btn = el("button", "btn" + (actif ? "" : " secondary"), p.prenom);
      btn.type = "button";
      btn.setAttribute("aria-pressed", actif ? "true" : "false");
      btn.addEventListener("click", function () {
        prenomChoisi = p.prenom;
        peindreFiche();
      });
      liste.appendChild(btn);
    });
  }

  function peindreSerie(fiche) {
    var bloc = $("fiche-serie");
    vider(bloc);
    bloc.appendChild(el("h3", "fiche-bloc-titre", t("serie")));
    var s = fiche.serie || {};
    var n = s.actuelle || 0;
    var ligne = el("p", "fiche-serie-valeur");
    ligne.appendChild(el("span", "fiche-flamme", "🔥"));
    ligne.lastChild.setAttribute("aria-hidden", "true");
    ligne.appendChild(el("strong", "", t(n >= 2 ? "serieJoursPluriel" : "serieJours", { n: n })));
    bloc.appendChild(ligne);
    var details = [t("record", { n: s.record || 0 })];
    if (s.defi) details.push(t("defi", { n: s.defi }));
    details.push(s.joueAujourdhui ? t("aujourdhui") : t("pasAujourdhui"));
    bloc.appendChild(el("p", "fiche-note", details.join(" · ")));
  }

  function peindreBadges(fiche) {
    var bloc = $("fiche-badges");
    vider(bloc);
    var titre = el("h3", "fiche-bloc-titre", t("badges"));
    titre.appendChild(el("span", "fiche-compte", t("badgesCompte", { n: fiche.badgesObtenus || 0, t: (fiche.badges || []).length })));
    bloc.appendChild(titre);
    var liste = el("ul", "fiche-badges-liste");
    (fiche.badges || []).forEach(function (b) {
      var li = el("li", "fiche-badge" + (b.obtenu ? " is-obtenu" : " is-verrouille"));
      var nom = b.nom;
      var desc = b.description;
      if (anglais() && BADGES_EN[b.id]) {
        nom = BADGES_EN[b.id][0];
        desc = BADGES_EN[b.id][1];
      }
      var pastille = el("span", "fiche-badge-pastille", b.obtenu ? "★" : "☆");
      pastille.setAttribute("aria-hidden", "true");
      li.appendChild(pastille);
      var corps = el("div", "fiche-badge-corps");
      corps.appendChild(el("strong", "fiche-badge-nom", nom));
      corps.appendChild(el("span", "fiche-badge-desc", desc));
      var etat = b.obtenu ? t("obtenu") : (nombre(b.progression) + " / " + nombre(b.objectif));
      corps.appendChild(el("span", "fiche-badge-etat", etat));
      li.appendChild(corps);
      li.setAttribute("aria-label", nom + " · " + (b.obtenu ? t("obtenu") : t("aDebloquer")) + " · " + nombre(b.progression) + " / " + nombre(b.objectif));
      liste.appendChild(li);
    });
    bloc.appendChild(liste);
  }

  function peindreModes(fiche) {
    var bloc = $("fiche-modes");
    vider(bloc);
    bloc.appendChild(el("h3", "fiche-bloc-titre", t("modes")));
    var ids = Object.keys(fiche.modes || {});
    if (!ids.length) {
      bloc.appendChild(el("p", "fiche-note", t("aucuneDonnee")));
      return;
    }
    ids.sort(function (a, b) { return fiche.modes[b].parties - fiche.modes[a].parties; });
    var table = el("table", "fiche-table");
    var thead = el("thead");
    var tr = el("tr");
    [t("mode"), t("parties"), t("victoires"), t("claudia")].forEach(function (libelle, i) {
      var th = el("th", i ? "fiche-num" : "", libelle);
      th.scope = "col";
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    table.appendChild(thead);
    var tbody = el("tbody");
    var inconnu = false;
    ids.forEach(function (id) {
      var m = fiche.modes[id];
      var ligne = el("tr");
      var th = el("th", "", nomMode(m));
      th.scope = "row";
      ligne.appendChild(th);
      ligne.appendChild(el("td", "fiche-num", String(m.parties)));
      var victoires = String(m.victoires);
      if (m.resultatsInconnus) {
        victoires += " *";
        inconnu = true;
      }
      ligne.appendChild(el("td", "fiche-num", victoires));
      ligne.appendChild(el("td", "fiche-num", String(m.victoiresClaudia)));
      tbody.appendChild(ligne);
    });
    table.appendChild(tbody);
    bloc.appendChild(table);
    if (inconnu) bloc.appendChild(el("p", "fiche-note", "* " + t("inconnu")));
  }

  function peindreScores(fiche) {
    var bloc = $("fiche-scores");
    vider(bloc);
    bloc.appendChild(el("h3", "fiche-bloc-titre", t("scores")));
    var s = fiche.meilleursScores || { global: 0, parMode: {}, defi: null };
    var liste = el("ul", "fiche-scores-liste");
    function ligne(nom, valeur, fort) {
      var li = el("li", "fiche-score" + (fort ? " is-global" : ""));
      li.appendChild(el("span", "fiche-score-nom", nom));
      li.appendChild(el("strong", "fiche-score-valeur", nombre(valeur)));
      liste.appendChild(li);
    }
    ligne(t("meilleur"), s.global || 0, true);
    Object.keys(s.parMode || {}).forEach(function (id) {
      var mode = (fiche.modes && fiche.modes[id]) || { id: id, nom: id };
      ligne(nomMode(mode), s.parMode[id]);
    });
    if (s.defi != null) ligne(t("meilleurDefi"), s.defi);
    bloc.appendChild(liste);
  }

  function peindreHistorique(profil) {
    var bloc = $("fiche-historique");
    vider(bloc);
    bloc.appendChild(el("h3", "fiche-bloc-titre", t("historique")));
    var hist = profil && Array.isArray(profil.historique) ? profil.historique.slice(0, 20) : [];
    if (!hist.length) {
      bloc.appendChild(el("p", "fiche-note", t("aucuneDonnee")));
      return;
    }
    var liste = el("ol", "fiche-historique-liste");
    hist.forEach(function (h) {
      var li = el("li", "fiche-partie" + (h.gagne === true ? " is-gagnee" : ""));
      var haut = el("div", "fiche-partie-haut");
      var mode = h.mode || "";
      if (anglais() && Kekun.fiche && Kekun.fiche.identifierMode) {
        var id = Kekun.fiche.identifierMode(mode).id;
        if (MODES_EN[id]) mode = MODES_EN[id] + (mode.indexOf(" · ") !== -1 ? mode.slice(mode.indexOf(" · ")) : "");
      }
      haut.appendChild(el("span", "fiche-partie-mode", mode));
      haut.appendChild(el("strong", "fiche-partie-points", nombre(h.points) + " " + (anglais() ? (Math.abs(h.points) === 1 ? "pt" : "pts") : (Math.abs(h.points) >= 2 ? "pts" : "pt"))));
      li.appendChild(haut);
      var bas = [h.jourLocal || h.date || ""];
      if (h.categorie && mode.indexOf(h.categorie) === -1) bas.push(h.categorie);
      var autres = (h.joueurs || []).filter(function (n) { return cle(n) !== cle(profil.prenom); });
      if (autres.length) bas.push((anglais() ? "with " : "avec ") + autres.join(", "));
      if (h.gagne === true) bas.push(t("gagnee"));
      li.appendChild(el("div", "fiche-partie-bas", bas.filter(Boolean).join(" · ")));
      liste.appendChild(li);
    });
    bloc.appendChild(liste);
  }

  function peindreFavoris(fiche) {
    var bloc = $("fiche-favoris");
    vider(bloc);
    bloc.appendChild(el("h3", "fiche-bloc-titre", t("favoris")));
    var favoris = fiche.nomsFavoris || [];
    if (!favoris.length) {
      bloc.appendChild(el("p", "fiche-note", t("aucuneDonnee")));
      return;
    }
    var liste = el("ol", "fiche-favoris-liste");
    favoris.forEach(function (f) {
      var li = el("li", "fiche-favori");
      li.appendChild(el("span", "fiche-favori-nom", f.nom));
      li.appendChild(el("span", "fiche-favori-nombre", t("fois", { n: f.nombre })));
      liste.appendChild(li);
    });
    bloc.appendChild(liste);
  }

  function choisirPrenom(demande) {
    var tous = profils();
    var i;
    if (demande) {
      for (i = 0; i < tous.length; i++) if (cle(tous[i].prenom) === cle(demande)) return tous[i].prenom;
      return propre(demande);
    }
    if (prenomChoisi) {
      for (i = 0; i < tous.length; i++) if (cle(tous[i].prenom) === cle(prenomChoisi)) return tous[i].prenom;
    }
    var jeu = Kekun.jeu;
    var actif = "";
    try { actif = jeu && jeu.profilActif ? propre(jeu.profilActif()) : ""; } catch (error) { actif = ""; }
    for (i = 0; i < tous.length; i++) if (actif && cle(tous[i].prenom) === cle(actif)) return tous[i].prenom;
    return tous.length ? tous[0].prenom : "";
  }

  function peindreFiche(demande) {
    if (!$("panel-fiche")) return;
    prenomChoisi = choisirPrenom(demande);
    var fiche = ficheDe(prenomChoisi) || { prenom: prenomChoisi, niveau: 1, xp: 0, progression: {}, serie: {}, modes: {}, badges: [], nomsFavoris: [], meilleursScores: {} };
    var profil = profilDe(prenomChoisi);
    $("fiche-titre").textContent = t("titre");
    $("btn-fiche-fermer").textContent = origine === "fin" ? t("retourFin") : t("retour");
    peindreJoueurs();
    peindreEntete(fiche, profil);
    var vide = $("fiche-vide");
    vide.textContent = t("vide");
    vide.hidden = !!(profil && (profil.parties || (profil.historique || []).length)) || !!fiche.parties;
    peindreSerie(fiche);
    peindreBadges(fiche);
    peindreModes(fiche);
    peindreScores(fiche);
    peindreHistorique(profil);
    peindreFavoris(fiche);
  }

  function cacher(id) {
    var node = $(id);
    if (node) node.hidden = true;
  }

  function ouvrirFiche(prenom, depuis) {
    var panel = $("panel-fiche");
    if (!panel) return;
    if (!ouvert) {
      origine = depuis === "fin" ? "fin" : "menu";
      etatAvant = {
        classes: ["page-parties", "page-amis", "page-resultat"].filter(function (c) { return document.body.classList.contains(c); }),
        panneaux: ["panel-parties", "panel-amis", "panel-resultat", "panel-jeu", "panel-propos"].filter(function (id) { return $(id) && !$(id).hidden; })
      };
      if (origine === "fin") prenomChoisi = "";
    }
    ouvert = true;
    if (Kekun.ecrans.menus && Kekun.ecrans.menus.closeGameMenu) Kekun.ecrans.menus.closeGameMenu();
    document.body.classList.remove("page-parties", "page-amis", "page-resultat");
    document.body.classList.add("page-fiche");
    ["panel-parties", "panel-amis", "panel-resultat", "panel-jeu", "panel-propos"].forEach(cacher);
    panel.hidden = false;
    peindreFiche(typeof prenom === "string" ? prenom : "");
    var corps = $("fiche-corps");
    if (corps) corps.scrollTop = 0;
    try { $("fiche-titre").focus({ preventScroll: true }); } catch (error) { $("fiche-titre").focus(); }
  }

  function fermerFiche() {
    var panel = $("panel-fiche");
    if (!panel || !ouvert) return;
    ouvert = false;
    panel.hidden = true;
    document.body.classList.remove("page-fiche");
    if (etatAvant) {
      etatAvant.classes.forEach(function (c) { document.body.classList.add(c); });
      etatAvant.panneaux.forEach(function (id) { if ($(id)) $(id).hidden = false; });
    } else if ($("panel-jeu")) {
      $("panel-jeu").hidden = false;
    }
    etatAvant = null;
    if ($("btn-back-game") && origine !== "fin") $("btn-back-game").hidden = true;
  }

  /* Écran de fin : le nom d'un joueur sur le podium ou dans le classement ouvre sa fiche. */
  function nomCliquable(cible) {
    if (!document.body.classList.contains("partie-terminee")) return null;
    var node = cible && cible.closest ? cible.closest("#ranking-podium .podium-nom, #ranking-list .score-name") : null;
    if (!node) return null;
    var nom = propre(node.childNodes.length && node.firstChild && node.firstChild.nodeType === 3 ? node.firstChild.nodeValue : node.textContent);
    if (!nom || cle(nom) === "claudia") return null;
    var tous = profils();
    for (var i = 0; i < tous.length; i++) if (cle(tous[i].prenom) === cle(nom)) return tous[i].prenom;
    return null;
  }

  function preparerNomsFin() {
    if (!document.body.classList.contains("partie-terminee")) return;
    var noms = document.querySelectorAll("#ranking-podium .podium-nom, #ranking-list .score-name");
    for (var i = 0; i < noms.length; i++) {
      var prenom = nomCliquable(noms[i]);
      if (!prenom) continue;
      if (noms[i].getAttribute("data-fiche") === prenom) continue;
      noms[i].setAttribute("data-fiche", prenom);
      noms[i].setAttribute("role", "button");
      noms[i].setAttribute("tabindex", "0");
      noms[i].setAttribute("aria-label", t("voirFiche", { n: prenom }));
      noms[i].classList.add("fiche-lien");
    }
  }

  function brancher() {
    if (!$("panel-fiche") || !document.body) return;
    if ($("btn-fiche")) $("btn-fiche").addEventListener("click", function () { prenomChoisi = ""; ouvrirFiche("", "menu"); });
    if ($("btn-fiche-fermer")) $("btn-fiche-fermer").addEventListener("click", fermerFiche);
    document.addEventListener("click", function (event) {
      var prenom = nomCliquable(event.target);
      if (prenom) ouvrirFiche(prenom, "fin");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && ouvert) {
        fermerFiche();
        return;
      }
      if ((event.key === "Enter" || event.key === " ") && event.target && event.target.classList && event.target.classList.contains("fiche-lien")) {
        var prenom = nomCliquable(event.target);
        if (prenom) {
          event.preventDefault();
          ouvrirFiche(prenom, "fin");
        }
      }
    });
    /* Un autre écran ouvert depuis le menu referme la fiche. */
    ["btn-parties", "btn-amis", "btn-about", "btn-back-game"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("click", function () { if (ouvert) fermerFiche(); }, true);
    });
    ["btn-lang-fr", "btn-lang-en"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("click", function () { if (ouvert) setTimeout(function () { peindreFiche(); }, 0); });
    });
    if (root.MutationObserver) {
      var observateur = new MutationObserver(preparerNomsFin);
      observateur.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      ["ranking-podium", "ranking-list"].forEach(function (id) {
        if ($(id)) observateur.observe($(id), { childList: true, subtree: true });
      });
    }
    preparerNomsFin();
  }

  Kekun.ecrans.fiche = {
    ouvrirFiche: ouvrirFiche,
    fermerFiche: fermerFiche,
    peindreFiche: peindreFiche,
    brancher: brancher
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brancher);
  else brancher();
})(typeof window !== "undefined" ? window : this);

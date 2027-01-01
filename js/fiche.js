/* Fiche KeKun : statistiques calculées sur l'appareil. Aucun DOM, aucun réseau.
   XP = parties × XP_PARTIE + victoires × XP_VICTOIRE + victoires contre Claudia × XP_CLAUDIA.
   Niveau 1 à 0 XP, puis un niveau de plus à chaque XP_PAR_NIVEAU points d'expérience. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kekun = root.Kekun || {};
  root.Kekun.fiche = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var CONSTANTES = {
    XP_PARTIE: 10,
    XP_VICTOIRE: 20,
    XP_CLAUDIA: 10,
    XP_PAR_NIVEAU: 100,
    MAX_FAVORIS: 5,
    MAX_HISTORIQUE: 20
  };

  /* condition : un champ de la fiche et le minimum à atteindre. */
  var BADGES = [
    { id: "premiere-partie", nom: "Première partie", description: "Terminer une première partie.", condition: { stat: "parties", minimum: 1 } },
    { id: "premiere-victoire", nom: "Première victoire", description: "Gagner une partie.", condition: { stat: "victoires", minimum: 1 } },
    { id: "claudia-battue", nom: "Claudia battue", description: "Gagner une partie contre Claudia.", condition: { stat: "victoiresClaudia", minimum: 1 } },
    { id: "rival-claudia", nom: "Rival de Claudia", description: "Gagner 5 parties contre Claudia.", condition: { stat: "victoiresClaudia", minimum: 5 } },
    { id: "habitue", nom: "Habitué de la route", description: "Terminer 10 parties.", condition: { stat: "parties", minimum: 10 } },
    { id: "sur-une-lancee", nom: "Sur une lancée", description: "Jouer 3 jours de suite.", condition: { stat: "serie.record", minimum: 3 } },
    { id: "explorateur", nom: "Explorateur", description: "Jouer à 3 modes différents.", condition: { stat: "nombreModes", minimum: 3 } },
    { id: "gros-score", nom: "Gros pointage", description: "Obtenir au moins 100 points dans une partie.", condition: { stat: "meilleursScores.global", minimum: 100 } }
  ];

  /* Regroupe les libellés français et anglais, sans séparer les niveaux ni les catégories. */
  var MODES = [
    { id: "chaine", nom: "Chaîne des noms célèbres", alias: ["chaine", "chaine des noms celebres", "chain of famous names", "classique", "classic"] },
    { id: "contre", nom: "Contre-la-montre", alias: ["contre", "contre la montre", "time attack"] },
    { id: "defi", nom: "Défi du jour", alias: ["defi", "defi du jour", "daily challenge"] },
    { id: "categorie", nom: "Catégorie imposée", alias: ["categorie", "categorie imposee", "imposed category"] },
    { id: "solo", nom: "Solo contre Claudia", alias: ["solo", "solo contre claudia", "solo vs claudia"] },
    { id: "elimination", nom: "Élimination", alias: ["elimination"] },
    { id: "survie", nom: "Survie", alias: ["survie", "survival"] },
    { id: "coop", nom: "Coopératif", alias: ["coop", "cooperatif", "cooperative"] },
    { id: "equipes", nom: "Équipes", alias: ["equipes", "teams"] },
    { id: "vrai-faux", nom: "Vrai ou faux nom", alias: ["vrai faux", "vrai ou faux", "vrai ou faux nom", "true or false", "true or false name"] }
  ];

  function objet(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function texte(v) { return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : ""; }
  function nombre(v) { return typeof v === "number" && isFinite(v); }
  function compte(v) { return nombre(v) && v > 0 ? Math.floor(v) : 0; }
  function liste(v) { return Array.isArray(v) ? v.filter(objet) : []; }

  function plier(v) {
    var t = texte(v);
    if (typeof t.normalize === "function") t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t.toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function identifierMode(mode) {
    var base = texte(mode).split(" · ")[0].trim();
    var cle = plier(base);
    var i;
    for (i = 0; i < MODES.length; i++) {
      if (MODES[i].alias.indexOf(cle) !== -1) return { id: MODES[i].id, nom: MODES[i].nom };
    }
    if (!cle) return { id: "inconnu", nom: "Mode inconnu" };
    return { id: "autre-" + cle.slice(0, 80).replace(/ /g, "-"), nom: base.slice(0, 80) };
  }

  function progression(donnees) {
    var d = objet(donnees) ? donnees : {};
    var p = objet(d.profil) ? d.profil : {};
    var hist = historique(d);
    var parties = Math.max(compte(p.parties), hist.length);
    var victoires = compte(p.victoires);
    var claudia = compte(p.victoiresClaudia);
    var connus = 0, connusClaudia = 0, cumul = 0, i;
    for (i = 0; i < hist.length; i++) {
      if (hist[i].gagne === true) {
        connus++;
        if (contreClaudia(hist[i])) connusClaudia++;
      }
    }
    if (!Array.isArray(d.historique) && Array.isArray(p.statsModes)) {
      var victoiresModes = 0, claudiaModes = 0;
      liste(p.statsModes).forEach(function (m) {
        cumul += compte(m.parties);
        victoiresModes += compte(m.victoires);
        claudiaModes += compte(m.victoiresClaudia);
      });
      connus = Math.max(connus, victoiresModes);
      connusClaudia = Math.max(connusClaudia, claudiaModes);
    }
    parties = Math.max(parties, cumul);
    victoires = Math.max(victoires, connus, claudia);
    claudia = Math.max(claudia, connusClaudia);
    victoires = Math.max(victoires, claudia);
    var xp = parties * CONSTANTES.XP_PARTIE + victoires * CONSTANTES.XP_VICTOIRE + claudia * CONSTANTES.XP_CLAUDIA;
    var niveau = 1 + Math.floor(xp / CONSTANTES.XP_PAR_NIVEAU);
    var debut = (niveau - 1) * CONSTANTES.XP_PAR_NIVEAU;
    return {
      parties: parties,
      victoires: victoires,
      victoiresClaudia: claudia,
      xp: xp,
      niveau: niveau,
      xpNiveau: xp - debut,
      xpNiveauSuivant: CONSTANTES.XP_PAR_NIVEAU,
      xpRestant: CONSTANTES.XP_PAR_NIVEAU - (xp - debut)
    };
  }

  function historique(d) {
    d = objet(d) ? d : {};
    var p = objet(d.profil) ? d.profil : {};
    return liste(Array.isArray(d.historique) ? d.historique : p.historique).slice(0, CONSTANTES.MAX_HISTORIQUE);
  }

  function contreClaudia(ligne) {
    if (typeof ligne.contreClaudia === "boolean") return ligne.contreClaudia;
    return identifierMode(ligne.mode).id === "solo";
  }

  function jourEst(date) {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(date);
      var y = "", m = "", d = "";
      parts.forEach(function (part) {
        if (part.type === "year") y = part.value;
        if (part.type === "month") m = part.value;
        if (part.type === "day") d = part.value;
      });
      return y + "-" + m + "-" + d;
    } catch (error) {
      return date.toISOString().slice(0, 10);
    }
  }

  function numeroJour(v) {
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    var t = Date.parse(v + "T00:00:00Z");
    if (!isFinite(t)) return null;
    if (new Date(t).toISOString().slice(0, 10) !== v) return null;
    return Math.round(t / 86400000);
  }

  function dateJour(n) {
    return new Date(n * 86400000).toISOString().slice(0, 10);
  }

  function reference(options) {
    var o = objet(options) ? options : {};
    var explicite = numeroJour(o.aujourdhui);
    var maintenant;
    if (explicite !== null) {
      return { aujourdhui: explicite, utc: null };
    }
    maintenant = o.maintenant instanceof Date ? new Date(o.maintenant.getTime())
      : (o.maintenant != null ? new Date(o.maintenant) : new Date());
    if (!isFinite(maintenant.getTime())) maintenant = new Date();
    return {
      aujourdhui: numeroJour(jourEst(maintenant)),
      utc: numeroJour(maintenant.toISOString().slice(0, 10))
    };
  }

  /* Les jours viennent de l'historique et du Défi (commun à l'appareil).
     La série reste active jusqu'à la fin du lendemain du dernier jour joué. */
  function serieJours(donnees, options) {
    var d = objet(donnees) ? donnees : {};
    var defi = objet(d.defi) ? d.defi : {};
    var ref = reference(options);
    var jours = Object.create(null);
    var i, n;

    function ajouter(jour) {
      if (jour !== null && jour <= ref.aujourdhui) jours[jour] = true;
    }

    historique(d).forEach(function (ligne) {
      var local = numeroJour(ligne.jourLocal);
      var jour;
      if (local !== null) {
        ajouter(local);
        return;
      }
      jour = numeroJour(ligne.date);
      if (jour === null && typeof ligne.date === "string" && /^\d{4}-\d{2}-\d{2}T/.test(ligne.date)) {
        var instant = new Date(ligne.date);
        if (isFinite(instant.getTime())) jour = numeroJour(jourEst(instant));
      }
      /* Les anciennes parties ont une date UTC : le soir au Québec, c'est déjà le lendemain. */
      if (jour !== null && jour === ref.aujourdhui + 1 && ref.utc === jour) jour = ref.aujourdhui;
      ajouter(jour);
    });

    if (objet(defi.essais)) {
      Object.keys(defi.essais).forEach(function (key) {
        var essai = defi.essais[key];
        if (objet(essai) && essai.termine === true) ajouter(numeroJour(key));
      });
    }
    var dernierDefi = numeroJour(defi.dernierJour);
    var serieDefi = compte(defi.serie);
    if (dernierDefi !== null && serieDefi > 0 && dernierDefi <= ref.aujourdhui) {
      for (i = 0; i < Math.min(serieDefi, 10000); i++) ajouter(dernierDefi - i);
    }

    var tries = Object.keys(jours).map(Number).sort(function (a, b) { return a - b; });
    var record = 0, suite = 0;
    for (i = 0; i < tries.length; i++) {
      suite = i > 0 && tries[i] === tries[i - 1] + 1 ? suite + 1 : 1;
      if (suite > record) record = suite;
    }
    var joue = !!jours[ref.aujourdhui];
    n = joue ? ref.aujourdhui : ref.aujourdhui - 1;
    var actuelle = 0;
    while (jours[n]) {
      actuelle++;
      n--;
    }
    return {
      actuelle: actuelle,
      record: record,
      joueAujourdhui: joue,
      dernierJour: tries.length ? dateJour(tries[tries.length - 1]) : "",
      defi: dernierDefi !== null && (dernierDefi === ref.aujourdhui || dernierDefi === ref.aujourdhui - 1) ? serieDefi : 0
    };
  }

  /* Tous les cumuls gardés par le profil, ou seulement les 20 dernières parties d'un ancien profil. */
  function statsModes(donnees) {
    var d = objet(donnees) ? donnees : {};
    var p = objet(d.profil) ? d.profil : {};
    var out = {};
    var cumul = !Array.isArray(d.historique) && Array.isArray(p.statsModes);
    var lignes = cumul ? liste(p.statsModes) : historique(d);

    lignes.forEach(function (ligne) {
      var mode = identifierMode(ligne.mode);
      var parties = cumul ? compte(ligne.parties) : 1;
      if (!parties) return;
      var pts = cumul ? ligne.meilleurScore : ligne.points;
      pts = nombre(pts) ? pts : 0;
      if (!out[mode.id]) {
        out[mode.id] = {
          id: mode.id, nom: mode.nom, parties: 0, victoires: 0,
          victoiresClaudia: 0, meilleurScore: pts, resultatsInconnus: 0
        };
      }
      var cible = out[mode.id];
      cible.parties += parties;
      if (pts > cible.meilleurScore) cible.meilleurScore = pts;
      if (cumul) {
        cible.victoires += compte(ligne.victoires);
        cible.victoiresClaudia += compte(ligne.victoiresClaudia);
        cible.resultatsInconnus += compte(ligne.resultatsInconnus);
      } else if (typeof ligne.gagne === "boolean") {
        if (ligne.gagne) {
          cible.victoires++;
          if (contreClaudia(ligne)) cible.victoiresClaudia++;
        }
      } else {
        cible.resultatsInconnus++;
      }
    });

    /* Anciennes données : répartir les totaux seulement quand la réponse est certaine. */
    var ids = Object.keys(out);
    var total = 0, inconnus = 0, connus = 0, connusClaudia = 0;
    ids.forEach(function (id) {
      total += out[id].parties;
      inconnus += out[id].resultatsInconnus;
      connus += out[id].victoires;
      connusClaudia += out[id].victoiresClaudia;
    });
    if (inconnus && !Array.isArray(d.historique) && total === compte(p.parties)) {
      var restants = Math.max(0, compte(p.victoires) - connus);
      var restantsClaudia = Math.max(0, compte(p.victoiresClaudia) - connusClaudia);
      var modesInconnus = ids.filter(function (id) { return out[id].resultatsInconnus > 0; });
      if (restants === 0 && restantsClaudia === 0) {
        ids.forEach(function (id) { out[id].resultatsInconnus = 0; });
      } else if (modesInconnus.length === 1) {
        var seul = out[modesInconnus[0]];
        var claudiaPossible = seul.id === "solo" || restantsClaudia === 0;
        if (claudiaPossible && restants <= seul.resultatsInconnus && restantsClaudia <= restants) {
          seul.victoires += restants;
          seul.victoiresClaudia += restantsClaudia;
          seul.resultatsInconnus = 0;
        }
      }
    }
    return out;
  }

  function meilleursScores(donnees, modes) {
    var d = objet(donnees) ? donnees : {};
    var p = objet(d.profil) ? d.profil : {};
    var defi = objet(d.defi) ? d.defi : {};
    var m = objet(modes) ? modes : statsModes(d);
    var global = nombre(p.meilleurScore) ? p.meilleurScore : 0;
    var parMode = {};
    var meilleurDefi = null;
    Object.keys(m).forEach(function (id) {
      if (!objet(m[id]) || !nombre(m[id].meilleurScore)) return;
      parMode[id] = m[id].meilleurScore;
      if (m[id].meilleurScore > global) global = m[id].meilleurScore;
    });
    historique(d).forEach(function (ligne) {
      if (nombre(ligne.points) && ligne.points > global) global = ligne.points;
    });
    if (objet(defi.essais)) {
      Object.keys(defi.essais).forEach(function (key) {
        var essai = defi.essais[key];
        if (objet(essai) && essai.termine === true && nombre(essai.points)) {
          if (meilleurDefi === null || essai.points > meilleurDefi) meilleurDefi = essai.points;
        }
      });
    }
    return { global: global, parMode: parMode, defi: meilleurDefi };
  }

  function nomsFavoris(donnees, limite) {
    var d = objet(donnees) ? donnees : {};
    var p = objet(d.profil) ? d.profil : {};
    var index = Object.create(null);
    var max = nombre(limite) && limite >= 0 ? Math.floor(limite) : CONSTANTES.MAX_FAVORIS;

    function ajouter(valeur, fois) {
      var nom = texte(valeur).slice(0, 120);
      var cle = plier(nom);
      if (!cle || !fois) return;
      if (!index[cle]) index[cle] = { nom: nom, nombre: 0 };
      index[cle].nombre += fois;
    }

    if (!Array.isArray(d.historique) && Array.isArray(p.nomsNommes)) {
      liste(p.nomsNommes).forEach(function (item) { ajouter(item.nom, compte(item.nombre)); });
    } else {
      /* De la plus ancienne à la plus récente pour garder le premier affichage du nom. */
      historique(d).slice().reverse().forEach(function (ligne) {
        if (Array.isArray(ligne.noms)) ligne.noms.forEach(function (nom) { ajouter(nom, 1); });
      });
    }
    return Object.keys(index).map(function (key) { return index[key]; }).sort(function (a, b) {
      if (b.nombre !== a.nombre) return b.nombre - a.nombre;
      var x = plier(a.nom), y = plier(b.nom);
      return x < y ? -1 : (x > y ? 1 : 0);
    }).slice(0, max);
  }

  function badges(stats) {
    var s = objet(stats) ? stats : {};
    return BADGES.map(function (badge) {
      var c = badge.condition;
      var valeur = s;
      String(c.stat).split(".").forEach(function (key) {
        valeur = objet(valeur) && Object.prototype.hasOwnProperty.call(valeur, key) ? valeur[key] : 0;
      });
      valeur = nombre(valeur) ? valeur : 0;
      return {
        id: badge.id,
        nom: badge.nom,
        description: badge.description,
        obtenu: valeur >= c.minimum,
        progression: Math.max(0, Math.min(valeur, c.minimum)),
        objectif: c.minimum
      };
    });
  }

  /* donnees : { profil, defi, historique facultatif }. Ne modifie pas l'entrée. */
  function calculer(donnees, options) {
    var d = objet(donnees) ? donnees : {};
    var o = objet(options) ? options : {};
    var p = objet(d.profil) ? d.profil : {};
    var prog = progression(d);
    var modes = statsModes(d);
    var out = {
      prenom: texte(p.prenom),
      parties: prog.parties,
      victoires: prog.victoires,
      victoiresClaudia: prog.victoiresClaudia,
      xp: prog.xp,
      niveau: prog.niveau,
      progression: {
        xpNiveau: prog.xpNiveau,
        xpNiveauSuivant: prog.xpNiveauSuivant,
        xpRestant: prog.xpRestant
      },
      serie: serieJours(d, o),
      modes: modes,
      nombreModes: Object.keys(modes).filter(function (id) { return id !== "inconnu"; }).length,
      meilleursScores: meilleursScores(d, modes),
      nomsFavoris: nomsFavoris(d, o.limiteFavoris),
      badges: [],
      badgesObtenus: 0
    };
    out.badges = badges(out);
    out.badgesObtenus = out.badges.filter(function (b) { return b.obtenu; }).length;
    return out;
  }

  function dependance(nom) {
    try {
      if (nom === "profil" && root.Profil) return root.Profil;
      if (nom === "stockage" && root.Kekun && root.Kekun.stockage) return root.Kekun.stockage;
      if (typeof module === "object" && module.exports && typeof require === "function") {
        return nom === "profil" ? require("./profil.js") : require("./stockage.js");
      }
    } catch (error) { /* module absent */ }
    return null;
  }

  function essayer(fn, defaut) {
    try {
      var v = fn();
      return v == null ? defaut : v;
    } catch (error) {
      return defaut;
    }
  }

  /* Lecture seule. Sans prénom : profil actif, sinon le premier profil (comme « Mes parties »).
     options : { magasin } ou { storage }, et { maintenant } ou { aujourdhui } facultatifs. */
  function lire(prenom, options) {
    var o = objet(options) ? options : {};
    if (objet(prenom)) {
      o = prenom;
      prenom = o.prenom;
    }
    var Profil = dependance("profil");
    var Stockage = dependance("stockage");
    var jeu = root.Kekun && root.Kekun.jeu;
    var magasin = o.magasin || null;
    if (!magasin && !o.storage && jeu && typeof jeu.magasin === "function") {
      magasin = essayer(function () { return jeu.magasin(); }, null);
    }
    if (!magasin && Profil && typeof Profil.openLocal === "function") {
      magasin = essayer(function () {
        var storage = o.storage || (Stockage && Stockage.magasinLocal ? Stockage.magasinLocal() : null);
        return Profil.openLocal(storage);
      }, null);
    }
    if (!magasin) return calculer({}, o);
    var profil = null;
    var nom = texte(prenom);
    if (!nom && !o.storage && jeu && typeof jeu.profilActif === "function") {
      nom = texte(essayer(function () { return jeu.profilActif(); }, ""));
      if (nom) profil = essayer(function () { return magasin.lireProfil(nom); }, null);
      if (!profil) nom = "";
    }
    if (nom) {
      if (!profil) profil = essayer(function () { return magasin.lireProfil(nom); }, null);
    } else {
      var profils = essayer(function () { return magasin.lister(); }, []);
      profil = Array.isArray(profils) && profils.length ? profils[0] : null;
    }
    var defi = essayer(function () { return magasin.lireDefi(); }, null);
    if (!profil) {
      var vide = calculer({ defi: nom ? null : defi }, o);
      vide.prenom = nom;
      return vide;
    }
    return calculer({ profil: profil, defi: defi }, o);
  }

  return {
    CONSTANTES: CONSTANTES,
    BADGES: BADGES,
    MODES: MODES,
    identifierMode: identifierMode,
    progression: progression,
    serieJours: serieJours,
    statsModes: statsModes,
    meilleursScores: meilleursScores,
    nomsFavoris: nomsFavoris,
    badges: badges,
    calculer: calculer,
    lire: lire
  };
});

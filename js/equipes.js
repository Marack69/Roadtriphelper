/* Mode équipes : répartition, tours, totaux et phrases. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Equipes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "equipes";
  var MIN_JOUEURS = 2;
  var NOM_MAX = 16;
  var NOMS_DEFAUT = {
    fr: ["Équipe avant", "Équipe arrière"],
    en: ["Front team", "Back team"]
  };

  function fold(value) {
    var text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function actif(typeId) {
    return typeId === TYPE_ID;
  }

  function nomsDefaut(lang) {
    return NOMS_DEFAUT[langOf(lang)].slice();
  }

  function nettoyerNom(value, lang, index) {
    var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (text.length > NOM_MAX) text = text.slice(0, NOM_MAX).replace(/\s+$/g, "");
    if (!text) return nomsDefaut(lang)[index === 1 ? 1 : 0];
    return text;
  }

  function nJoueurs(joueurs) {
    if (typeof joueurs === "number") return joueurs > 0 ? Math.floor(joueurs) : 0;
    return joueurs && joueurs.length ? joueurs.length : 0;
  }

  function assezDeJoueurs(joueurs) {
    return nJoueurs(joueurs) >= MIN_JOUEURS;
  }

  function idDe(joueur, index) {
    if (joueur && typeof joueur === "object" && joueur.id != null) return joueur.id;
    if (typeof joueur === "number" || typeof joueur === "string") return joueur;
    return index;
  }

  function repartirAlternance(joueurs) {
    var affectation = [];
    var i;
    var n = nJoueurs(joueurs);
    for (i = 0; i < n; i++) affectation.push(i % 2);
    return affectation;
  }

  function copierAffectation(affectation, n) {
    var out = [];
    var i;
    n = typeof n === "number" ? n : (affectation && affectation.length) || 0;
    for (i = 0; i < n; i++) {
      out.push(affectation && affectation[i] === 1 ? 1 : 0);
    }
    return out;
  }

  function comptes(affectation) {
    var n0 = 0;
    var n1 = 0;
    var i;
    if (!affectation) return { 0: 0, 1: 0 };
    for (i = 0; i < affectation.length; i++) {
      if (affectation[i] === 1) n1 += 1;
      else n0 += 1;
    }
    return { 0: n0, 1: n1 };
  }

  function equipeVide(affectation) {
    var c = comptes(affectation);
    return c[0] === 0 || c[1] === 0;
  }

  function affectationValide(affectation, joueurs) {
    var n = nJoueurs(joueurs);
    if (n < MIN_JOUEURS) return false;
    if (!affectation || affectation.length !== n) return false;
    return !equipeVide(affectation);
  }

  function basculerJoueur(affectation, index, joueurs) {
    var next = copierAffectation(affectation, nJoueurs(joueurs) || (affectation && affectation.length) || 0);
    var i = typeof index === "number" ? index : -1;
    var actuel, cible, c;
    if (i < 0 || i >= next.length) {
      return { ok: false, affectation: next, raison: "joueur" };
    }
    actuel = next[i] === 1 ? 1 : 0;
    cible = actuel === 1 ? 0 : 1;
    c = comptes(next);
    if (c[actuel] <= 1) {
      return { ok: false, affectation: next, raison: "vide" };
    }
    next[i] = cible;
    if (!affectationValide(next, joueurs || next.length)) {
      return { ok: false, affectation: copierAffectation(affectation, next.length), raison: "vide" };
    }
    return { ok: true, affectation: next, raison: "" };
  }

  function membresIds(joueurs, affectation, equipe) {
    var out = [];
    var i, id;
    if (!joueurs) return out;
    for (i = 0; i < joueurs.length; i++) {
      if ((affectation && affectation[i] === 1 ? 1 : 0) !== (equipe === 1 ? 1 : 0)) continue;
      id = idDe(joueurs[i], i);
      out.push(id);
    }
    return out;
  }

  function equipeDeJoueur(player, index, affectation) {
    if (player && (player.equipe === 0 || player.equipe === 1)) return player.equipe;
    if (affectation && typeof index === "number" && index >= 0 && index < affectation.length) {
      return affectation[index] === 1 ? 1 : 0;
    }
    return 0;
  }

  function membresEquipe(joueurs, equipe) {
    var out = [];
    var i;
    if (!joueurs) return out;
    for (i = 0; i < joueurs.length; i++) {
      if (!joueurs[i]) continue;
      if (equipeDeJoueur(joueurs[i], i) === (equipe === 1 ? 1 : 0)) out.push(joueurs[i]);
    }
    return out;
  }

  function indexParId(joueurs, id) {
    var i;
    if (!joueurs) return -1;
    for (i = 0; i < joueurs.length; i++) {
      if (joueurs[i] && joueurs[i].id === id) return i;
    }
    return -1;
  }

  function etatTourVide() {
    return { derniers: [null, null] };
  }

  function copierEtatTour(etat) {
    etat = etat || etatTourVide();
    return {
      derniers: [
        etat.derniers && etat.derniers[0] != null ? etat.derniers[0] : null,
        etat.derniers && etat.derniers[1] != null ? etat.derniers[1] : null
      ]
    };
  }

  function noterDernier(etat, player) {
    var next = copierEtatTour(etat);
    var eq;
    if (!player) return next;
    eq = player.equipe === 1 ? 1 : 0;
    next.derniers[eq] = player.id;
    return next;
  }

  function prochainDansEquipe(membres, dernierId, sens) {
    var n = membres && membres.length ? membres.length : 0;
    var step = sens === -1 ? -1 : 1;
    var i, idx;
    if (!n) return null;
    if (dernierId == null) return step === -1 ? membres[n - 1] : membres[0];
    idx = -1;
    for (i = 0; i < n; i++) {
      if (membres[i] && membres[i].id === dernierId) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return step === -1 ? membres[n - 1] : membres[0];
    idx = (idx + step) % n;
    if (idx < 0) idx += n;
    return membres[idx];
  }

  function prochainIndex(joueurs, depuis, sens, etat) {
    var actuel, equipeActuelle, equipeSuivante, membres, choisi, idx;
    if (!joueurs || !joueurs.length) return 0;
    depuis = typeof depuis === "number" ? depuis : 0;
    if (depuis < 0 || depuis >= joueurs.length) depuis = 0;
    actuel = joueurs[depuis];
    equipeActuelle = equipeDeJoueur(actuel, depuis);
    equipeSuivante = equipeActuelle === 1 ? 0 : 1;
    membres = membresEquipe(joueurs, equipeSuivante);
    choisi = prochainDansEquipe(membres, etat && etat.derniers ? etat.derniers[equipeSuivante] : null, sens);
    if (!choisi) return depuis;
    idx = indexParId(joueurs, choisi.id);
    return idx >= 0 ? idx : depuis;
  }

  function premierIndex(joueurs, sens) {
    var membres = membresEquipe(joueurs, 0);
    var choisi;
    if (!joueurs || !joueurs.length) return 0;
    if (!membres.length) return 0;
    choisi = prochainDansEquipe(membres, null, sens);
    return choisi ? indexParId(joueurs, choisi.id) : 0;
  }

  function totalEquipe(scores, joueurs, equipe) {
    var total = 0;
    var i, id, pts, eq;
    scores = scores || {};
    if (!joueurs) return 0;
    for (i = 0; i < joueurs.length; i++) {
      if (!joueurs[i]) continue;
      eq = equipeDeJoueur(joueurs[i], i);
      if (eq !== (equipe === 1 ? 1 : 0)) continue;
      id = joueurs[i].id;
      pts = typeof scores[id] === "number" && isFinite(scores[id]) ? scores[id] : 0;
      total += pts;
    }
    return total;
  }

  function totaux(scores, joueurs) {
    return {
      0: totalEquipe(scores, joueurs, 0),
      1: totalEquipe(scores, joueurs, 1)
    };
  }

  function gagnante(scores, joueurs) {
    var t = totaux(scores, joueurs);
    if (t[0] > t[1]) return 0;
    if (t[1] > t[0]) return 1;
    return -1;
  }

  function appliquerAffectation(joueurs, affectation) {
    var i;
    if (!joueurs) return joueurs;
    for (i = 0; i < joueurs.length; i++) {
      if (!joueurs[i]) continue;
      joueurs[i].equipe = affectation && affectation[i] === 1 ? 1 : 0;
    }
    return joueurs;
  }

  function prenomCourt(nom) {
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    return propre.split(" ")[0] || propre;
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
    if (folded === "h") return true;
    return false;
  }

  function articleEquipe(nom, lang) {
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    var folded = fold(propre);
    if (langOf(lang) === "en") return propre;
    if (!propre) return "L'équipe";
    if (folded.indexOf("equipe ") === 0 || folded === "equipe") {
      return (commenceParVoyelle(propre) ? "L'" : "La ") + propre.charAt(0).toLowerCase() + propre.slice(1);
    }
    return propre;
  }

  function nomPourAnnonce(nom, lang) {
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    if (langOf(lang) === "en") return propre;
    return propre;
  }

  function annonceTour(nomEquipe, nomJoueur, lettre, lang) {
    var equipe = nomPourAnnonce(nomEquipe, lang);
    var prenom = prenomCourt(nomJoueur);
    var L = String(lettre || "").slice(0, 1).toUpperCase();
    if (langOf(lang) === "en") {
      if (L) return equipe + ", your turn " + prenom + ", in " + L + "!";
      return equipe + ", your turn " + prenom + "!";
    }
    if (L) return equipe + ", à toi " + prenom + ", en " + L + " !";
    return equipe + ", à toi " + prenom + " !";
  }

  function hint(lang) {
    if (langOf(lang) === "en") {
      return "Two teams. Turns alternate. Team score is the sum of its players. Same letter and scoring rules as the classic game.";
    }
    return "Deux équipes. Les tours alternent. Le total d'une équipe est la somme de ses joueurs. Même lettre et même pointage que le mode classique.";
  }

  function modeHistorique(lang) {
    return langOf(lang) === "en" ? "Teams" : "Équipes";
  }

  function questionConfig(lang) {
    if (langOf(lang) === "en") {
      return "Teams: tap a player to switch sides. Say ready when both teams have someone.";
    }
    return "Équipes : touche un joueur pour changer de côté. Dis c'est bon quand chaque équipe a quelqu'un.";
  }

  function questionMinimum(lang) {
    if (langOf(lang) === "en") return "Team mode needs at least two players.";
    return "Le mode équipes demande au moins deux joueurs.";
  }

  function questionVide(lang) {
    if (langOf(lang) === "en") return "A team cannot be empty. Tap a player to switch sides.";
    return "Une équipe ne peut pas être vide. Touche un joueur pour changer de côté.";
  }

  function estConfirmation(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    return folded === "cest bon" || folded === "c est bon" || folded === "ok" || folded === "okay" ||
      folded === "oui" || folded === "vas y" || folded === "cest parti" || folded === "go" ||
      folded === "ready" || folded === "lets go" || folded === "parfait" || folded === "done";
  }

  function estLancement(phrase) {
    var folded = fold(phrase);
    if (!folded) return false;
    if (folded === "equipes" || folded === "equipe" || folded === "teams" || folded === "team") return true;
    if (folded.indexOf("mode equipes") !== -1 || folded.indexOf("mode equipe") !== -1) return true;
    if (folded.indexOf("en equipes") !== -1 || folded.indexOf("team mode") !== -1) return true;
    if (folded.indexOf("heads up") !== -1) return true;
    return false;
  }

  function lignesScore(joueurs, scores, nomsEquipes, lang) {
    var noms = nomsEquipes && nomsEquipes.length === 2 ? nomsEquipes : nomsDefaut(lang);
    var t = totaux(scores, joueurs);
    var lignes = [];
    var eq, membres, i, pts;
    for (eq = 0; eq < 2; eq++) {
      membres = [];
      for (i = 0; i < (joueurs || []).length; i++) {
        if (!joueurs[i] || equipeDeJoueur(joueurs[i], i) !== eq) continue;
        pts = scores && typeof scores[joueurs[i].id] === "number" ? scores[joueurs[i].id] : 0;
        membres.push({ id: joueurs[i].id, name: joueurs[i].name, points: pts });
      }
      lignes.push({
        equipe: eq,
        nom: nettoyerNom(noms[eq], lang, eq),
        total: t[eq],
        joueurs: membres
      });
    }
    return lignes;
  }

  function rangsProfil(joueurs, scores) {
    var g = gagnante(scores, joueurs);
    var rows = [];
    var i, pts, eq, place;
    for (i = 0; i < (joueurs || []).length; i++) {
      if (!joueurs[i]) continue;
      pts = scores && typeof scores[joueurs[i].id] === "number" ? scores[joueurs[i].id] : 0;
      eq = equipeDeJoueur(joueurs[i], i);
      if (g === -1) place = 1;
      else place = eq === g ? 1 : 2;
      rows.push({ name: joueurs[i].name, points: pts, place: place, equipe: eq });
    }
    return rows;
  }

  function textePartage(options) {
    options = options || {};
    var lang = langOf(options.lang);
    var noms = options.nomsEquipes && options.nomsEquipes.length === 2
      ? [nettoyerNom(options.nomsEquipes[0], lang, 0), nettoyerNom(options.nomsEquipes[1], lang, 1)]
      : nomsDefaut(lang);
    var t0 = typeof options.total0 === "number" && isFinite(options.total0) ? options.total0 : 0;
    var t1 = typeof options.total1 === "number" && isFinite(options.total1) ? options.total1 : 0;
    var g = t0 === t1 ? -1 : (t0 > t1 ? 0 : 1);
    var nomG, sg, sp;
    if (g === -1) {
      if (lang === "en") return noms[0] + " and " + noms[1] + " tie " + t0 + " to " + t1;
      return "Égalité " + t0 + " à " + t1;
    }
    nomG = noms[g];
    sg = g === 0 ? t0 : t1;
    sp = g === 0 ? t1 : t0;
    if (lang === "en") return nomG + " wins " + sg + " to " + sp;
    if (fold(nomG).indexOf("equipe") === 0) {
      return "L'" + nomG.charAt(0).toLowerCase() + nomG.slice(1) + " gagne " + sg + " à " + sp;
    }
    return nomG + " gagne " + sg + " à " + sp;
  }

  return {
    TYPE_ID: TYPE_ID,
    MIN_JOUEURS: MIN_JOUEURS,
    NOM_MAX: NOM_MAX,
    actif: actif,
    fold: fold,
    nomsDefaut: nomsDefaut,
    nettoyerNom: nettoyerNom,
    assezDeJoueurs: assezDeJoueurs,
    repartirAlternance: repartirAlternance,
    copierAffectation: copierAffectation,
    comptes: comptes,
    equipeVide: equipeVide,
    affectationValide: affectationValide,
    basculerJoueur: basculerJoueur,
    membresIds: membresIds,
    membresEquipe: membresEquipe,
    equipeDeJoueur: equipeDeJoueur,
    etatTourVide: etatTourVide,
    copierEtatTour: copierEtatTour,
    noterDernier: noterDernier,
    prochainDansEquipe: prochainDansEquipe,
    prochainIndex: prochainIndex,
    premierIndex: premierIndex,
    totalEquipe: totalEquipe,
    totaux: totaux,
    gagnante: gagnante,
    appliquerAffectation: appliquerAffectation,
    annonceTour: annonceTour,
    textePartage: textePartage,
    texteFin: textePartage,
    hint: hint,
    modeHistorique: modeHistorique,
    questionConfig: questionConfig,
    questionMinimum: questionMinimum,
    questionVide: questionVide,
    estConfirmation: estConfirmation,
    estLancement: estLancement,
    lignesScore: lignesScore,
    rangsProfil: rangsProfil,
    articleEquipe: articleEquipe
  };
});

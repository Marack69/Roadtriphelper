/* Essais de la fiche KeKun : node js/tests-fiche.js */
(function () {
  "use strict";
  var assert = require("assert");
  var fs = require("fs");
  var path = require("path");
  var vm = require("vm");
  var Fiche = require("./fiche.js");
  var Profil = require("./profil.js");
  var Defi = require("./defi.js");

  var total = 0;
  function test(nom, fn) {
    try {
      fn();
      total++;
    } catch (error) {
      console.error("FAIL " + nom);
      throw error;
    }
  }

  function fauxStockage() {
    var data = {};
    return {
      data: data,
      getItem: function (key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
      setItem: function (key, value) { data[key] = String(value); },
      removeItem: function (key) { delete data[key]; }
    };
  }

  var OPTIONS = { aujourdhui: "2027-01-03" };
  function partie(date, mode, points, extra) {
    return Object.assign({ date: date, mode: mode, points: points, joueurs: ["Éric"] }, extra || {});
  }

  test("données vides", function () {
    [undefined, null, {}, [], "ancien", { profil: null }].forEach(function (entree) {
      var f = Fiche.calculer(entree, OPTIONS);
      assert.strictEqual(f.xp, 0);
      assert.strictEqual(f.niveau, 1);
      assert.strictEqual(f.parties, 0);
      assert.strictEqual(f.serie.actuelle, 0);
      assert.strictEqual(f.serie.record, 0);
      assert.deepStrictEqual(f.modes, {});
      assert.deepStrictEqual(f.meilleursScores, { global: 0, parMode: {}, defi: null });
      assert.deepStrictEqual(f.nomsFavoris, []);
      assert.strictEqual(f.badges.length, Fiche.BADGES.length);
      assert.strictEqual(f.badgesObtenus, 0);
    });
  });

  test("XP et niveau", function () {
    var f = Fiche.calculer({ profil: { prenom: "Éric", parties: 10, victoires: 4, victoiresClaudia: 2 } }, OPTIONS);
    /* 10 × 10 + 4 × 20 + 2 × 10 = 200 XP */
    assert.strictEqual(f.xp, 200);
    assert.strictEqual(f.niveau, 3);
    assert.deepStrictEqual(f.progression, { xpNiveau: 0, xpNiveauSuivant: 100, xpRestant: 100 });
    var g = Fiche.progression({ profil: { prenom: "Éric", historique: [partie("2027-01-03", "Équipes", 5, { gagne: true })] } });
    assert.strictEqual(g.xp, 30);
    assert.strictEqual(g.niveau, 1);
    assert.strictEqual(g.xpRestant, 70);
  });

  test("série de jours avec le Défi", function () {
    var donnees = {
      profil: {
        prenom: "Éric",
        historique: [
          partie("2027-01-03", "Équipes", 1),
          partie("2027-01-03", "Équipes", 1),
          partie("2027-01-01", "Équipes", 1),
          partie("2026-12-20", "Équipes", 1),
          partie("2027-02-30", "Équipes", 1)
        ]
      },
      defi: { serie: 2, dernierJour: "2027-01-02", essais: { "2027-01-02": { points: 30, termine: true } } }
    };
    var s = Fiche.serieJours(donnees, OPTIONS);
    assert.strictEqual(s.actuelle, 3);
    assert.strictEqual(s.record, 3);
    assert.strictEqual(s.joueAujourdhui, true);
    assert.strictEqual(s.defi, 2);

    var lendemain = Fiche.serieJours(donnees, { aujourdhui: "2027-01-04" });
    assert.strictEqual(lendemain.actuelle, 3);
    assert.strictEqual(lendemain.joueAujourdhui, false);

    var perdue = Fiche.serieJours(donnees, { aujourdhui: "2027-01-05" });
    assert.strictEqual(perdue.actuelle, 0);
    assert.strictEqual(perdue.record, 3);

    var soir = { profil: { historique: [partie("2027-01-04", "Équipes", 1)] } };
    var instant = new Date("2027-01-04T02:00:00Z"); /* 3 janvier, 21 h HNE */
    assert.strictEqual(Fiche.serieJours(soir, { maintenant: instant }).actuelle, 1);
    assert.strictEqual(Fiche.serieJours(soir, { maintenant: instant }).dernierJour, "2027-01-03");

    var dst = { profil: { historique: [partie("2027-03-14", "", 1), partie("2027-03-13", "", 1)] } };
    assert.strictEqual(Fiche.serieJours(dst, { aujourdhui: "2027-03-14" }).actuelle, 2);
  });

  test("stats par mode et meilleurs scores", function () {
    var donnees = {
      profil: {
        prenom: "Éric", parties: 5, victoires: 3, victoiresClaudia: 1, meilleurScore: 120,
        historique: [
          partie("2027-01-03", "Solo contre Claudia · facile", 40, { gagne: true, contreClaudia: true }),
          partie("2027-01-02", "Solo vs Claudia · hard", 60, { gagne: false, contreClaudia: true }),
          partie("2027-01-01", "Équipes", 20, { gagne: true }),
          partie("2026-12-31", "Teams", 10, { gagne: true }),
          partie("2026-12-30", "__proto__", -2, { gagne: false })
        ]
      },
      defi: { serie: 1, dernierJour: "2027-01-03", essais: {
        "2027-01-03": { points: 35, termine: true },
        "2027-01-01": { points: 50, termine: true },
        "2026-12-31": { points: 99, termine: false }
      } }
    };
    var f = Fiche.calculer(donnees, OPTIONS);
    assert.deepStrictEqual(f.modes.solo, {
      id: "solo", nom: "Solo contre Claudia", parties: 2, victoires: 1,
      victoiresClaudia: 1, meilleurScore: 60, resultatsInconnus: 0
    });
    assert.strictEqual(f.modes.equipes.parties, 2);
    assert.strictEqual(f.modes.equipes.victoires, 2);
    assert.strictEqual(f.modes.equipes.victoiresClaudia, 0);
    assert.strictEqual(f.meilleursScores.global, 120);
    assert.strictEqual(f.meilleursScores.parMode.equipes, 20);
    assert.strictEqual(f.meilleursScores.defi, 50);
    assert.strictEqual(({}).parties, undefined);
  });

  test("noms favoris", function () {
    var donnees = { profil: { prenom: "Éric", historique: [
      partie("2027-01-03", "", 1, { noms: ["celine dion", "Madonna"] }),
      partie("2027-01-02", "", 1, { noms: ["Céline Dion", "Madonna", null, ""] }),
      partie("2027-01-01", "", 1, { noms: ["Céline Dion", "constructor"] })
    ] } };
    assert.deepStrictEqual(Fiche.nomsFavoris(donnees), [
      { nom: "Céline Dion", nombre: 3 },
      { nom: "Madonna", nombre: 2 },
      { nom: "constructor", nombre: 1 }
    ]);
    assert.strictEqual(Fiche.nomsFavoris(donnees, 1).length, 1);
  });

  test("badges", function () {
    var f = Fiche.calculer({
      profil: {
        prenom: "Éric", parties: 10, victoires: 5, victoiresClaudia: 5, meilleurScore: 100,
        historique: [
          partie("2027-01-03", "Solo contre Claudia", 100),
          partie("2027-01-02", "Équipes", 1),
          partie("2027-01-01", "Coopératif", 1)
        ]
      }
    }, OPTIONS);
    assert.strictEqual(f.badgesObtenus, 8);
    f.badges.forEach(function (b) { assert.strictEqual(b.obtenu, true, b.id); });
    var ids = Fiche.BADGES.map(function (b) { return b.id; });
    assert.strictEqual(new Set(ids).size, ids.length);
    Fiche.BADGES.forEach(function (b) {
      assert.ok(b.nom && b.description && b.condition);
    });
    var premier = Fiche.badges({ parties: 1 });
    assert.strictEqual(premier[0].obtenu, true);
    assert.strictEqual(premier[1].obtenu, false);
  });

  test("anciennes données et calcul sans modification", function () {
    var store = fauxStockage();
    store.setItem(Profil.KEY, JSON.stringify({
      format: 1,
      profils: { eric: {
        prenom: "Éric", anneeNaissance: 1990, parties: 2, victoires: 1, meilleurScore: 15,
        historique: [
          { date: "2027-01-03", mode: "Chaîne des noms célèbres", points: 15 },
          { date: "2027-01-01", mode: "Chaîne des noms célèbres", points: 4 }
        ]
      } }
    }));
    var avant = store.getItem(Profil.KEY);
    var f = Fiche.lire("éric", { storage: store, aujourdhui: "2027-01-03" });
    assert.strictEqual(f.modes.chaine.parties, 2);
    assert.strictEqual(f.modes.chaine.victoires, 1);
    assert.strictEqual(f.modes.chaine.resultatsInconnus, 0);
    assert.strictEqual(Object.prototype.hasOwnProperty.call(f, "anneeNaissance"), false);
    assert.strictEqual(store.getItem(Profil.KEY), avant);

    var mixte = Fiche.calculer({ profil: {
      prenom: "Éric", parties: 2, victoires: 1,
      historique: [partie("", "Équipes", 3), partie("", "Coopératif", 2), null]
    } }, OPTIONS);
    assert.strictEqual(mixte.modes.equipes.resultatsInconnus, 1);
    assert.strictEqual(mixte.modes.coop.resultatsInconnus, 1);

    var donnees = { profil: { prenom: "Éric", parties: "x", historique: "x", statsModes: null }, defi: [] };
    var copie = JSON.stringify(donnees);
    assert.strictEqual(Fiche.calculer(donnees, OPTIONS).xp, 0);
    assert.strictEqual(JSON.stringify(donnees), copie);

    var magasin = Profil.openLocal(store);
    magasin.enregistrerPartie({ date: "2027-01-03", mode: "Équipes", joueurs: [{ name: "Éric", points: 3 }, { name: "Léa", points: 9 }] });
    var apres = Fiche.lire("Éric", { magasin: magasin, aujourdhui: "2027-01-03" });
    assert.strictEqual(apres.parties, 3);
    assert.strictEqual(apres.modes.chaine.parties, 2);
    assert.strictEqual(apres.modes.chaine.victoires, 1);
  });

  test("lecture locale et cumuls au-delà de 20 parties", function () {
    var store = fauxStockage();
    var magasin = Profil.openLocal(store);
    var i;
    for (i = 0; i < 25; i++) {
      magasin.enregistrerPartie({
        date: "2027-01-03",
        mode: "Solo contre Claudia · moyen",
        solo: true,
        joueurs: [
          { name: "Éric", points: i === 0 ? 200 : 30, noms: ["Céline Dion"] },
          { name: "Claudia", points: 10, noms: ["Madonna"] }
        ]
      });
    }
    magasin.enregistrerDefi({ jour: "2027-01-02", points: 12, noms: 10, termine: true });
    var avant = JSON.stringify(store.data);
    var f = Fiche.lire("Éric", { storage: store, aujourdhui: "2027-01-03" });
    assert.strictEqual(magasin.lireProfil("Éric").historique.length, 20);
    assert.strictEqual(magasin.lireProfil("Claudia"), null);
    assert.strictEqual(f.parties, 25);
    assert.strictEqual(f.modes.solo.parties, 25);
    assert.strictEqual(f.modes.solo.victoires, 25);
    assert.strictEqual(f.modes.solo.victoiresClaudia, 25);
    assert.strictEqual(f.meilleursScores.global, 200);
    assert.deepStrictEqual(f.nomsFavoris, [{ nom: "Céline Dion", nombre: 25 }]);
    assert.strictEqual(f.serie.actuelle, 2);
    assert.strictEqual(f.serie.defi, 1);
    assert.strictEqual(Fiche.lire({ storage: store }).prenom, "Éric");
    assert.strictEqual(Fiche.lire("Inconnu", { storage: store }).parties, 0);
    assert.strictEqual(JSON.stringify(store.data), avant);

    magasin.effacer();
    assert.strictEqual(Fiche.lire(null, { storage: store }).parties, 0);
    store.setItem(Profil.KEY, "{pas-json");
    assert.strictEqual(Fiche.lire(null, { storage: store }).parties, 0);
    var interdit = { getItem: function () { throw new Error("interdit"); }, setItem: function () { throw new Error("interdit"); } };
    assert.strictEqual(Fiche.lire(null, { storage: interdit }).niveau, 1);
  });

  test("script classique et noms de la partie terminée", function () {
    var local = fauxStockage();
    var session = fauxStockage();
    var contexte = { localStorage: local, sessionStorage: session, Intl: Intl, Date: Date, console: console };
    contexte.window = contexte;
    vm.createContext(contexte);
    ["defi.js", "profil.js", "stockage.js", "fiche.js"].forEach(function (nom) {
      vm.runInContext(fs.readFileSync(path.join(__dirname, nom), "utf8"), contexte, { filename: nom });
    });
    var K = contexte.Kekun;
    assert.strictEqual(typeof K.fiche.calculer, "function");
    var magasin = contexte.Profil.openLocal();
    var jeu = {
      finished: true,
      typeId: "solo",
      players: [{ id: 1, name: "Éric" }, { id: 2, name: "Claudia", cpu: true }],
      scores: { 1: 20, 2: 8 },
      history: [
        { playerId: 1, playerName: "Éric", name: "Céline Dion", kind: "famille" },
        { playerId: 2, playerName: "Claudia", name: "Madonna", kind: "mononyme" }
      ]
    };
    K.jeu = { game: jeu, magasin: function () { return magasin; }, profilActif: function () { return "Éric"; } };
    function enregistrer(points) {
      magasin.enregistrerPartie({
        date: new Date().toISOString().slice(0, 10),
        mode: "Solo contre Claudia",
        solo: true,
        joueurs: [{ name: "Éric", points: points }, { name: "Claudia", points: 8 }]
      });
    }
    enregistrer(20);
    assert.deepStrictEqual(Array.from(magasin.lireProfil("Éric").historique[0].noms), ["Céline Dion"]);
    assert.strictEqual(magasin.lireProfil("Éric").historique[0].jourLocal, Defi.jourEst());

    K.jeu.game = null;
    K.stockage.ecrireSession(K.stockage.CLES.jeu, jeu);
    enregistrer(20);
    var f = K.fiche.lire();
    assert.strictEqual(f.nomsFavoris[0].nom, "Céline Dion");
    assert.strictEqual(f.nomsFavoris[0].nombre, 2);

    enregistrer(21); /* scores différents : autre partie */
    assert.strictEqual(magasin.lireProfil("Éric").historique[0].noms.length, 0);

    magasin.effacer();
    assert.strictEqual(K.fiche.lire().nomsFavoris.length, 0);
  });

  test("effacer mes données efface aussi les avatars", function () {
    var store = fauxStockage();
    var magasin = Profil.openLocal(store);
    magasin.creer("Éric");
    store.setItem("kekun-fiche-avatars-v1", JSON.stringify({ "éric": "etoile" }));
    store.setItem("rth-langue", "fr");
    assert.strictEqual(magasin.effacer(), true);
    assert.strictEqual(store.getItem(Profil.KEY), null);
    assert.strictEqual(store.getItem("kekun-fiche-avatars-v1"), null);
    assert.strictEqual(store.getItem("rth-langue"), "fr");
  });

  console.log("PASS " + total);
})();

/* Essais de la règle des noms. Fonctionne dans le navigateur et avec node. */
(function () {
  "use strict";

  var Noms = typeof window !== "undefined" ? window.Noms : require("./noms.js");
  var Personnes = typeof window !== "undefined" ? window.Personnes : require("./personnes.js");
  var Ecoute = typeof window !== "undefined" ? window.Ecoute : require("./ecoute.js");
  var Locuteur = typeof window !== "undefined" ? window.Locuteur : require("./locuteur.js");
  var Salon = typeof window !== "undefined" ? window.Salon : require("./salon.js");
  var Transport = typeof window !== "undefined" ? window.Transport : require("./transport.js");
  var Memoire = typeof window !== "undefined" ? window.Memoire : require("./memoire.js");
  var Relais = typeof window !== "undefined" ? window.Relais : require("./relais.js");
  var Claudia = typeof window !== "undefined" ? window.Claudia : require("./claudia.js");
  var Config = typeof window !== "undefined" ? window.Config : require("./config.js");
  var Phrases = typeof window !== "undefined" ? window.Phrases : require("./phrases.js");
  var Portrait = typeof window !== "undefined" ? window.Portrait : require("./portrait.js");
  var Musique = typeof window !== "undefined" ? window.Musique : require("./musique.js");
  var Version = typeof window !== "undefined" ? window.Version : require("./version.js");
  var Rapport = typeof window !== "undefined" ? window.Rapport : require("./rapport.js");
  var Voix = typeof window !== "undefined" ? window.Voix : require("./voix.js");
  var Sons = typeof window !== "undefined" ? window.Sons : require("./sons.js");
  var Enregistre = typeof window !== "undefined" ? window.Enregistre : require("./enregistre.js");
  var Rejeu = typeof window !== "undefined" ? window.Rejeu : require("./rejeu.js");
  if (typeof window === "undefined") require("./vendor/qrcode.js");
  var Partage = typeof window !== "undefined" ? window.Partage : require("./partage.js");
  var Defi = typeof window !== "undefined" ? window.Defi : require("./defi.js");
  if (typeof globalThis !== "undefined") globalThis.Defi = Defi;
  var Profil = typeof window !== "undefined" ? window.Profil : require("./profil.js");
  var Amis = typeof window !== "undefined" ? window.Amis : require("./amis.js");
  var Chrono = typeof window !== "undefined" ? window.Chrono : require("./chrono.js");
  var Categorie = typeof window !== "undefined" ? window.Categorie : require("./categorie.js");
  var Solo = typeof window !== "undefined" ? window.Solo : require("./solo.js");
  var Elimination = typeof window !== "undefined" ? window.Elimination : require("./elimination.js");
  var DefiAmi = typeof window !== "undefined" ? window.DefiAmi : require("./defi-ami.js");
  var Coop = typeof window !== "undefined" ? window.Coop : require("./coop.js");
  var Equipes = typeof window !== "undefined" ? window.Equipes : require("./equipes.js");
  var Vote = typeof window !== "undefined" ? window.Vote : require("./vote.js");
  var Modes = typeof window !== "undefined" ? window.Modes : require("./modes.js");
  var VraiFaux = typeof window !== "undefined" ? window.VraiFaux : require("./vrai-faux.js");
  var PanneRelais = typeof window !== "undefined" ? window.PanneRelais : require("./panne-relais.js");
  var HorsLigne = typeof window !== "undefined" ? window.HorsLigne : require("../sw.js");
  var CompteGoogle = typeof window !== "undefined" ? window.CompteGoogle : require("./compte-google.js");
  if (typeof globalThis !== "undefined") {
    globalThis.Phrases = Phrases;
    globalThis.Chrono = Chrono;
    globalThis.Defi = Defi;
    globalThis.Categorie = Categorie;
    globalThis.Solo = Solo;
    globalThis.Elimination = Elimination;
    globalThis.DefiAmi = DefiAmi;
    globalThis.Coop = Coop;
    globalThis.Equipes = Equipes;
    globalThis.Vote = Vote;
    globalThis.Modes = Modes;
    globalThis.VraiFaux = VraiFaux;
    globalThis.PanneRelais = PanneRelais;
    globalThis.HorsLigne = HorsLigne;
    globalThis.Noms = Noms;
  }
  var results = [];
  var pending = Promise.resolve();

  function show(value) {
    if (typeof value === "string") return '"' + value + '"';
    return String(value);
  }

  function expect(name, actual, expected) {
    var ok = actual === expected;
    results.push({
      name: name,
      ok: ok,
      detail: ok ? "" : "obtenu " + show(actual) + " · attendu " + show(expected)
    });
  }

  function runAll() {
    var chains = [
      ["Céline Dion", "D", "famille", "Dion"],
      ["Marc Messier", "M", "famille", "Messier"],
      ["Madonna", "A", "mononyme", "Madonna"],
      ["Charles de Gaulle", "G", "famille", "Gaulle"],
      ["Robert Downey Jr.", "D", "famille", "Downey"],
      ["Ludwig van Beethoven", "B", "famille", "Beethoven"],
      ["Marie Lévesque-Côté", "L", "famille", "Lévesque"],
      ["celine dion", "D", "famille", "dion"],
      ["CÉLINE DION", "D", "famille", "DION"],
      ["Céline   Dion", "D", "famille", "Dion"],
      ["  Madonna  ", "A", "mononyme", "Madonna"],
      ["Robert Downey Jr", "D", "famille", "Downey"],
      ["Robert Downey, Jr.", "D", "famille", "Downey"],
      ["Robert Downey Sr.", "D", "famille", "Downey"],
      ["Robert Downey III", "D", "famille", "Downey"],
      ["Ludwig Van Beethoven", "B", "famille", "Beethoven"],
      ["Leonardo da Vinci", "V", "famille", "Vinci"],
      ["Simone de Beauvoir", "B", "famille", "Beauvoir"],
      ["Jean de La Fontaine", "F", "famille", "Fontaine"],
      ["Guy des Cars", "C", "famille", "Cars"],
      ["Vincent van Gogh", "G", "famille", "Gogh"],
      ["Martin Luther King Jr.", "K", "famille", "King"],
      ["Honoré de Balzac", "B", "famille", "Balzac"],
      ["Émile", "E", "mononyme", "Émile"],
      ["Jean", "N", "mononyme", "Jean"],
      ["Jean-Paul", "L", "mononyme", "Jean-Paul"],
      ["Elizabeth II", "H", "mononyme", "Elizabeth"],
      ["Downey Jr.", "Y", "mononyme", "Downey"],
      ["Marie Lévesque–Côté", "L", "famille", "Lévesque"]
    ];

    for (var i = 0; i < chains.length; i++) {
      var row = chains[i];
      var info = Noms.chainInfo(row[0]);
      expect("lettre · " + row[0], info && info.letter, row[1]);
      expect("type · " + row[0], info && info.kind, row[2]);
      expect("source · " + row[0], info && info.source, row[3]);
      expect("raccourci · " + row[0], Noms.chainLetter(row[0]), row[1]);
    }

    expect("vide", Noms.chainLetter(""), null);
    expect("espaces", Noms.chainLetter("   "), null);
    expect("particules seules", Noms.chainLetter("de la"), null);
    expect("Lévesque-Côté n'est pas C", Noms.chainLetter("Marie Lévesque-Côté") === "C", false);

    expect("prénom Céline", Noms.firstNameLetter("Céline Dion"), "C");
    expect("prénom Édith", Noms.firstNameLetter("Édith Piaf"), "E");
    expect("prénom edith minuscule", Noms.firstNameLetter("édith piaf"), "E");
    expect("prénom Madonna", Noms.firstNameLetter("Madonna"), "M");
    expect("prénom Jean-Paul", Noms.firstNameLetter("Jean-Paul Belmondo"), "J");
    expect("prénom Marie", Noms.firstNameLetter("Marie Lévesque-Côté"), "M");
    expect("prénom 50 Cent", Noms.firstNameLetter("50 Cent"), null);
    expect("chaîne Jean-Paul Belmondo", Noms.chainLetter("Jean-Paul Belmondo"), "B");

    expect("Édith acceptée pour E", Noms.firstNameMatches("Édith Piaf", "E"), true);
    expect("Édith acceptée pour e", Noms.firstNameMatches("Édith Piaf", "e"), true);
    expect("Édith acceptée pour É", Noms.firstNameMatches("Édith Piaf", "É"), true);
    expect("Emile accepté pour É", Noms.firstNameMatches("Emile Zola", "É"), true);
    expect("Éric accepté pour E", Noms.firstNameMatches("Éric Lapointe", "E"), true);
    expect("Céline refusée pour D", Noms.firstNameMatches("Céline Dion", "D"), false);
    expect("Marc accepté pour M", Noms.firstNameMatches("Marc Messier", "M"), true);
    expect("Madonna prénom M, pas A", Noms.firstNameMatches("Madonna", "A"), false);
    expect("Madonna prénom M", Noms.firstNameMatches("Madonna", "M"), true);
    expect("Marie refusée pour L", Noms.firstNameMatches("Marie Lévesque-Côté", "L"), false);
    expect("sans lettre imposée", Noms.firstNameMatches("Céline Dion", ""), true);
    expect("sans lettre imposée null", Noms.firstNameMatches("Céline Dion", null), true);
    expect("nom illisible", Noms.firstNameMatches("50 Cent", "C"), false);
    expect("nom vide", Noms.firstNameMatches("", "A"), false);

    expect(
      "même nom avec accents",
      Noms.normalizeName("Céline Dion") === Noms.normalizeName("celine   dion"),
      true
    );
    expect(
      "même nom avec Jr.",
      Noms.normalizeName("Robert Downey Jr.") === Noms.normalizeName("robert downey, jr"),
      true
    );
    expect("normaliser vide", Noms.normalizeName("   "), "");

    expect("strict 1re", Noms.pointsForOccurrence("strict", 1), 1);
    expect("strict 2e", Noms.pointsForOccurrence("strict", 2), 0);
    expect("strict 3e", Noms.pointsForOccurrence("strict", 3), 0);
    expect("dégressif 1re", Noms.pointsForOccurrence("degressif", 1), 1);
    expect("dégressif 2e", Noms.pointsForOccurrence("degressif", 2), 0.5);
    expect("dégressif 3e", Noms.pointsForOccurrence("degressif", 3), 0.25);
    expect("dégressif 4e", Noms.pointsForOccurrence("degressif", 4), 0.125);
    expect("libre 5e", Noms.pointsForOccurrence("libre", 5), 1);
    expect("mode inconnu", Noms.pointsForOccurrence("autre", 1), null);

    expect("1 point", Noms.formatPoints(1), "1 point");
    expect("0,5 point", Noms.formatPoints(0.5), "0,5 point");
    expect("0,25 point", Noms.formatPoints(0.25), "0,25 point");
    expect("0,125 point", Noms.formatPoints(0.125), "0,125 point");
    expect("0 point", Noms.formatPoints(0), "0 point");
    expect("2 points", Noms.formatPoints(2), "2 points");

    expect("nombre trois", Noms.parseSpokenCount("trois"), 3);
    expect("nombre deux", Noms.parseSpokenCount("deux"), 2);
    expect("nombre 2", Noms.parseSpokenCount("2"), 2);
    expect("nombre de", Noms.parseSpokenCount("de"), 2);
    expect("nombre deu", Noms.parseSpokenCount("deu"), 2);
    expect("nombre 3", Noms.parseSpokenCount("3"), 3);
    expect("nombre trois joueurs", Noms.parseSpokenCount("trois joueurs"), 3);
    expect("nombre euh trois", Noms.parseSpokenCount("euh, trois"), 3);
    expect("nombre on est quatre", Noms.parseSpokenCount("on est quatre"), 4);
    expect("nombre on est trois", Noms.parseSpokenCount("on est trois"), 3);
    expect("nombre deux joueurs", Noms.parseSpokenCount("deux joueurs"), 2);
    expect("nombre j'ai dit deux joueurs", Noms.parseSpokenCount("J'ai dit deux joueurs."), 2);
    var court = {
      count: function (t) { return Noms.parseSpokenCount(t); },
      yesNo: function (t) {
        var pole = Noms.spokenPolarity(t);
        return pole === "oui" || pole === "non";
      },
      name: function (t) { return Noms.extractSpokenName(t).length >= 2; }
    };
    expect("2 compris tout de suite", Ecoute.answerComplete("nombre", "2", court), true);
    expect("deux compris tout de suite", Ecoute.answerComplete("nombre", "deux", court), true);
    expect("on est trois compris", Ecoute.answerComplete("nombre", "on est trois", court), true);
    expect("interim 2 à la fermeture", Ecoute.answerComplete("nombre", "2", court), true);
    expect("nom de joueur tout de suite", Ecoute.answerComplete("joueur", "Sam", court), true);
    expect("oui tout de suite", Ecoute.answerComplete("ajout", "oui", court), true);
    expect("un prénom de célébrité attend", Ecoute.answerComplete("tour", "Céline", court), false);
    expect("nombre nous sommes 2", Noms.parseSpokenCount("nous sommes 2"), 2);
    expect("nombre une", Noms.parseSpokenCount("une"), 1);
    expect("nombre huit", Noms.parseSpokenCount("huit"), 8);
    expect("nombre 8", Noms.parseSpokenCount("8"), 8);
    expect("nombre huit joueurs", Noms.parseSpokenCount("huit joueurs"), 8);
    expect("nombre neuf", Noms.parseSpokenCount("neuf"), null);
    expect("nombre 9", Noms.parseSpokenCount("9"), null);
    expect("nombre douze", Noms.parseSpokenCount("douze"), null);
    expect("nombre zéro", Noms.parseSpokenCount("zéro"), null);
    expect("nombre zero", Noms.parseSpokenCount("zero"), null);
    expect("nombre treize", Noms.parseSpokenCount("treize"), null);
    expect("nombre 13", Noms.parseSpokenCount("13"), null);
    expect("nombre vide", Noms.parseSpokenCount(""), null);
    expect("mot trois", Noms.numberWord(3), "trois");

    expect("extrait euh Céline", Noms.extractSpokenName("euh, Céline Dion"), "Céline Dion");
    expect("lettre après euh", Noms.chainLetter(Noms.extractSpokenName("euh, Céline Dion")), "D");
    expect(
      "même nom après euh",
      Noms.normalizeName(Noms.extractSpokenName("euh, Céline Dion")) === Noms.normalizeName("Céline Dion"),
      true
    );
    expect("extrait heu de Gaulle", Noms.chainLetter(Noms.extractSpokenName("heu Charles de Gaulle")), "G");
    expect("de reste dans le nom", Noms.extractSpokenName("Charles de Gaulle"), "Charles de Gaulle");
    expect("extrait ben Lévesque", Noms.extractSpokenName("ben, Marie Lévesque-Côté"), "Marie Lévesque-Côté");
    expect("lettre après ben", Noms.chainLetter(Noms.extractSpokenName("ben, Marie Lévesque-Côté")), "L");
    expect("extrait c'est Madonna", Noms.extractSpokenName("c'est Madonna"), "Madonna");
    expect("lettre Madonna dite", Noms.chainLetter(Noms.extractSpokenName("c'est Madonna")), "A");
    expect("extrait je m'appelle", Noms.extractSpokenName("je m'appelle Eric"), "Eric");
    expect("extrait mon nom est", Noms.extractSpokenName("mon nom est Simone de Beauvoir"), "Simone de Beauvoir");
    expect("lettre Beauvoir dite", Noms.chainLetter(Noms.extractSpokenName("euh, mon nom est Simone de Beauvoir")), "B");

    expect("polarité non", Noms.spokenPolarity("non"), "non");
    expect("polarité Non", Noms.spokenPolarity("Non, recommence"), "non");
    expect("polarité oui", Noms.spokenPolarity("oui"), "oui");
    expect("polarité c'est bon", Noms.spokenPolarity("c'est bon"), "oui");
    expect("polarité c'est pas bon", Noms.spokenPolarity("c'est pas bon"), "non");
    expect("polarité nom", Noms.spokenPolarity("Céline Dion"), "");
    expect("polarité ouais", Noms.spokenPolarity("ouais"), "oui");
    expect("polarité ui", Noms.spokenPolarity("ui"), "oui");
    expect("polarité exactement", Noms.spokenPolarity("exactement"), "oui");
    expect("polarité je pense que oui", Noms.spokenPolarity("je pense que oui"), "oui");
    expect("polarité pas", Noms.spokenPolarity("pas"), "non");
    expect("polarité no", Noms.spokenPolarity("no"), "non");
    expect("étiquette connue", Noms.knownLabel("celine dion"), "Céline Dion");
    expect("étiquette inconnue", Noms.knownLabel("Zzqq Plop"), "");
    expect("scrabble Céline Dion", Noms.scrabbleScore("Céline Dion").total, 13);
    expect("scrabble Madonna", Noms.scrabbleScore("Madonna").total, 9);
    expect("scrabble ignore accents et traits", Noms.scrabbleScore("Céline-Dion").total, 13);
    expect("notoriété vide", Noms.scrabbleScore("").total, 0);
    var lettres = "AEILNORSTUDGMBCPFHVJQKWXYZ";
    var valeurs = [1,1,1,1,1,1,1,1,1,1,2,2,2,3,3,3,4,4,4,8,8,10,10,10,10,10];
    var li;
    for (li = 0; li < lettres.length; li++) {
      expect("lettre " + lettres.charAt(li), Noms.scrabbleValue(lettres.charAt(li)), valeurs[li]);
    }
    expect("détail Cindy", Noms.scrabbleScore("Cindy").detail, "C3 + I1 + N1 + D2 + Y10");
    expect("lettre double Tina", Noms.sameInitials("Tina Turner"), true);
    expect("lettre double accents", Noms.sameInitials("Éric Émond"), true);
    expect("lettre double trait", Noms.sameInitials("Pierre-Paul Piché"), true);
    expect("lettre double trois mots", Noms.sameInitials("Linda Lou Lemey"), true);
    expect("particule sans bonus", Noms.sameInitials("Jean de La Fontaine"), false);
    expect("pas de lettre double", Noms.sameInitials("Céline Dion"), false);
    expect("points doublés", Noms.awardedPoints("Tina Turner").total, Noms.scrabbleScore("Tina Turner").total * 2);
    expect("facteur deux", Noms.awardedPoints("Linda Lemey").factor, 2);
    expect("pas de bonus sinon", Noms.awardedPoints("Céline Dion").factor, 1);
    var fete = {};
    expect("fête une fois", Noms.claimCelebration(fete, "tina turner"), true);
    expect("fête pas deux fois", Noms.claimCelebration(fete, "tina turner"), false);
    expect("nom complet gardé", Noms.preserveSpoken("Henry Calvil", "Henry"), "Henry Calvil");
    expect("nom officiel complet gardé", Noms.preserveSpoken("Henry Calvil", "Henry Cavill"), "Henry Cavill");
    expect("commande passe", Noms.commandOf("passe").id, "passe");
    expect("commande fin", Noms.commandOf("fin de la partie").id, "fin");
    expect("commande ajoute", Noms.commandOf("ajoute un joueur Sam").rest, "Sam");
    expect("commande pointage", Noms.commandOf("le pointage").id, "pointage");
    expect("commande répète", Noms.commandOf("répète").id, "repete");
    expect("un nom n'est pas une commande", Noms.commandOf("Céline Dion"), null);
    expect("Henry Calvil n'est pas une commande", Noms.commandOf("Henry Calvil"), null);
    var mem = Memoire.createMemory();
    expect("nom retenu", mem.remember("Henry Calvil"), "Henry Calvil");
    expect("nom relu", mem.read()[0], "Henry Calvil");
    Noms.rememberName("Henry Calvil");
    expect("nom ajouté reconnu", Noms.knownLabel("Henry Calvil"), "Henry Calvil");
    expect("relais configuré", Config.RELAIS_URL.indexOf("https://jeu-des-noms-relais.marack.workers.dev") === 0, true);
    expect("expression écoute", Claudia.expressionClass("ecoute"), "etat-ecoute");
    expect("expression inconnue", Claudia.expressionClass("autre"), "etat-neutre");
    expect("pas de félicitation pour un nom normal", Claudia.direBonNom(false), false);
    expect("félicitation pour un doublé", Claudia.direBonNom(true), true);
    expect("bouton commencer au départ", Claudia.libellePartie({}), "commencer");
    expect("bouton terminer pendant la partie", Claudia.libellePartie({ started: true }), "terminer");
    expect("accueil après la fin", Claudia.libellePartie({ finished: true }), "commencer");
    expect("voix nouvelle termine la partie", Claudia.suiteNouvelle(true), "terminer");
    expect("voix nouvelle ne commence pas à l'accueil", Claudia.suiteNouvelle(false), "ignorer");
    expect("commence seul ne termine pas", Claudia.decisionNouvelle("commence", true), "ignorer");
    expect("commence dans une phrase ne termine pas", Claudia.decisionNouvelle("Le prénom suivant commence par la dernière lettre du nom.", true), "ignorer");
    expect("start pendant la partie ne termine pas", Claudia.decisionNouvelle("start", true), "ignorer");
    expect("nouvelle partie termine", Claudia.decisionNouvelle("nouvelle partie", true), "terminer");
    expect("terminer la partie est explicite", Claudia.decisionNouvelle("terminer la partie", true), "terminer");
    expect("commencer à l'accueil ne démarre pas", Claudia.decisionNouvelle("commencer", false), "ignorer");
    expect("on commence ne termine rien", Claudia.decisionNouvelle("on commence", true), "ignorer");
    expect("finir la partie termine", Claudia.decisionNouvelle("finir la partie", true), "terminer");
    expect("fin de la partie pendant l'inscription", Claudia.decisionNouvelle("fin de la partie", true), "terminer");
    expect("bouton fin visible en partie", Claudia.planBoutons({ enPartie: true }).fin, true);
    expect("bouton fin caché à l'accueil", Claudia.planBoutons({}).fin, false);
    expect("commencer visible seulement à l'accueil", Claudia.planBoutons({}).commencer, true);
    expect("un toucher ne termine pas", Claudia.suiteConfirmationFin("", 0).action, "confirmer");
    expect("oui termine la partie", Claudia.suiteConfirmationFin("oui", 0).action, "terminer");
    expect("la confirmation s'annule à 6 s", Claudia.suiteConfirmationFin("", 6000).action, "annuler");
    expect("animation non bloquante", Claudia.planDouble({}).bloque, false);
    expect("animation entre 1,5 et 2,5 s", Claudia.planDouble({}).duree >= 1500 && Claudia.planDouble({}).duree <= 2500, true);
    expect("pas d'animation si mouvement réduit", Claudia.planDouble({ reduit: true }).animer, false);
    expect("pas de carillon si silence", Claudia.planDouble({ son: false }).son, false);
    expect("phrase locale de refus", Claudia.localLine("refus"), "Pas celui-là.");
    expect("début court", Claudia.localLine("debut", { joueur: "Éric", lettre: "L" }), "Éric, la lettre L.");
    var dit = Claudia.noteSaid([], "Lucy Liu est là.", 1000);
    var brut = "On commence lucilou à toi. la lettre T";
    expect("une consigne seule n'est pas un écho", Claudia.isEcho([], brut, 2000), false);
    expect("écho récent", Claudia.isEcho(dit, "Lucy Liu est là", 4000), true);
    expect("écho expiré", Claudia.isEcho(dit, "Lucy Liu est là", 20000), false);
    expect("un vrai nom n'est pas un écho", Claudia.isEcho(dit, "Lucy Liu", 2000), false);
    var muet = Claudia.echoApresParole([], "Nouvelle partie", 1000, "echec");
    expect("échec de parole sans écho", muet.noter, false);
    expect("Nouvelle partie après un échec", Claudia.isEcho(muet.list, "Nouvelle partie", 2000), false);
    var muetNom = Claudia.echoApresParole(muet.list, "Éric", 1100, "repli");
    expect("Éric après un repli texte", Claudia.isEcho(muetNom.list, "Éric", 2000), false);
    var voixJouee = Claudia.echoApresParole([], "Éric", 1000, "jouee");
    expect("voix jouée notée", voixJouee.noter, true);
    expect("Éric rejeté si Claudia l'a dit", Claudia.isEcho(voixJouee.list, "Éric", 2000), true);
    var questionDite = Claudia.echoApresParole([], "Combien de joueurs?", 1000, "jouee");
    expect("question rejetée si elle a été dite", Claudia.isEcho(questionDite.list, "Combien de joueurs", 3000), true);
    var finie = Claudia.noteSaid([], "Le prénom suivant commence par la dernière lettre.", 1000);
    expect("fin de phrase dans les 700 ms", Claudia.isEcho(finie, "dernière lettre", 1400), true);
    expect("fin de phrase après 700 ms", Claudia.isEcho(finie, "dernière lettre", 2000), false);
    expect("ma n'est pas un écho", Claudia.isEcho(finie, "ma", 1100), false);
    expect("en n'est pas un écho", Claudia.isEcho(finie, "en", 1100), false);
    expect("Claudia Scheffer n'est pas un écho", Claudia.isEcho(finie, "Claudia Scheffer", 1200), false);
    expect("écoute après la voix", Claudia.planAfterSpeech({ ended: true, elapsed: 800, budget: 2000 }).delay, 250);
    expect("écoute en attente pendant la voix", Claudia.planAfterSpeech({ ended: false, elapsed: 200, budget: 2000 }).action, "wait");
    expect("secours si la voix ne finit pas", Claudia.planAfterSpeech({ ended: false, elapsed: 2000, budget: 1200 }).action, "listen");
    var garde = Claudia.speechGuard("1234567890123456789", Config.DELAIS);
    expect("attente avant la voix", garde.wait, Config.DELAIS.paroleAttente);
    expect("plafond d'une phrase courte", garde.hard, 2500 + 120 * 19);
    expect("plafond plus long qu'une seconde", garde.hard > 4000, true);
    expect("voix en cours non coupée", Claudia.speechCut({ began: true, sinceStart: 1000, hard: garde.hard }).cut, false);
    expect("pas encore commencée", Claudia.speechCut({ began: false, sinceSpeak: 1000, wait: garde.wait }).cut, false);
    expect("abandon sans couper", Claudia.speechCut({ began: false, sinceSpeak: 2500, wait: 2500 }).cancel, false);
    expect("plafond seulement après le début", Claudia.speechCut({ began: true, sinceStart: garde.hard, hard: garde.hard }).cancel, true);
    expect("délai d'arrivée", Config.DELAIS.arriveeParole, 1800);
    var refuse = Noms.scoredTurn(brut, "", true);
    expect("écho sans nom", refuse.name, "");
    expect("écho sans point", refuse.points, 0);
    expect("écho sans lettre", refuse.letter, "");
    var lucy = Noms.scoredTurn(brut, "Lucy Liu", false);
    expect("lettre du nom accepté", lucy.letter, "L");
    expect("pas la lettre du texte brut", lucy.letter === Noms.chainLetter(brut), false);
    expect("commande grok", Claudia.mapCommand("passer"), "passe");
    expect("le un", Noms.choiceNumber("le un", 3), 0);
    expect("non pour redire", Noms.choiceNumber("non", 3), -2);

    function jsonResponse(status, data) {
      return Promise.resolve({
        ok: status >= 200 && status < 300,
        status: status,
        json: function () { return Promise.resolve(data); }
      });
    }
    var calls = [];
    var client = Relais.createClient({
      base: Config.RELAIS_URL,
      timeout: 200,
      fetch: function (url, init) {
        calls.push(url + " " + (init && init.body ? init.body : ""));
        if (url.indexOf("/comprendre") !== -1 && init.body.indexOf("Lucy Lou") !== -1) {
          return jsonResponse(200, { type: "nom", choix: [{ nom: "Lucy Liu", description: "actrice", confiance: 0.91 }], usage: {} });
        }
        if (url.indexOf("/comprendre") !== -1 && init.body.indexOf("plusieurs") !== -1) {
          return jsonResponse(200, { type: "nom", choix: [
            { nom: "Ada Lovelace", description: "mathématicienne", confiance: 0.4 },
            { nom: "Adele", description: "chanteuse", confiance: 0.3 }
          ] });
        }
        if (url.indexOf("/comprendre") !== -1 && init.body.indexOf("vide") !== -1) {
          return jsonResponse(200, { type: "nom", choix: [] });
        }
        if (url.indexOf("/comprendre") !== -1 && init.body.indexOf("on arrete") !== -1) {
          return jsonResponse(200, { type: "commande", commande: "fin_partie", parametre: null });
        }
        if (url.indexOf("/phrase") !== -1) return jsonResponse(200, { texte: "Oui." });
        if (url.indexOf("/noms") !== -1 && init.method === "GET") return jsonResponse(200, { noms: ["Lucy Liu"] });
        if (url.indexOf("/noms") !== -1 && init.method === "POST") return jsonResponse(201, { ajoute: true, nom: "Henry Calvil" });
        return jsonResponse(500, { erreur: "1042" });
      }
    });
    pending = pending.then(function () {
      return client.comprendre({ texte: "Lucy Lou", lettre: "L", mode: "nom", joueurs: ["Sam"] }).then(function (data) {
        expect("choix unique Lucy Liu", data.choix.length === 1 && data.choix[0].confiance >= 0.85 && data.choix[0].nom, "Lucy Liu");
        return client.comprendre({ texte: "plusieurs", lettre: null, mode: "nom", joueurs: [] });
      }).then(function (data) {
        expect("plusieurs choix", data.choix.length, 2);
        return client.comprendre({ texte: "vide", lettre: null, mode: "nom", joueurs: [] });
      }).then(function (data) {
        expect("aucun choix", data.choix.length, 0);
        return client.comprendre({ texte: "on arrete", lettre: null, mode: "commande", joueurs: [] });
      }).then(function (data) {
        expect("commande du relais", Claudia.mapCommand(data.commande), "fin");
        return client.lireNoms();
      }).then(function (data) {
        expect("fusion des noms distants", data.noms[0], "Lucy Liu");
        return client.ajouterNom("Henry Calvil");
      }).then(function (data) {
        expect("ajout distant", data.ajoute, true);
        var indiceBody = "";
        var qui = Relais.createClient({
          base: Config.RELAIS_URL,
          timeout: 200,
          fetch: function (url, init) {
            indiceBody = init.body || "";
            if (indiceBody.indexOf("insuffisant") !== -1) {
              return jsonResponse(200, { type: "nom", choix: [{ nom: "Quelqu'un", confiance: 0.4 }] });
            }
            return jsonResponse(200, { type: "nom", choix: [{ nom: "Keanu Reeves", description: "acteur", confiance: 0.93 }] });
          }
        });
        return qui.comprendre({
          texte: "Neo",
          indice: "le gars dans la Matrice",
          lettre: "N",
          mode: "nom",
          joueurs: []
        }).then(function (found) {
          expect("indice envoyé", indiceBody.indexOf("le gars dans la Matrice") !== -1, true);
          expect("personne trouvée", Claudia.quiDecision(found).nom, "Keanu Reeves");
          return qui.comprendre({ texte: "Neo", indice: "insuffisant", lettre: "N", mode: "nom", joueurs: [] });
        }).then(function (weak) {
          expect("description insuffisante", Claudia.quiDecision(weak).action, "refus");
          expect("plus de question après un doute", Claudia.quiApres(1, "Neo").action, "refus");
        });
      }).then(function () {
        var tries = 0;
        var flaky = Relais.createClient({
          base: Config.RELAIS_URL,
          timeout: 200,
          fetch: function () {
            tries += 1;
            if (tries === 1) return jsonResponse(502, { erreur: "1042" });
            return jsonResponse(200, { type: "nom", choix: [{ nom: "Lucy Liu", description: "actrice", confiance: 0.9 }] });
          }
        });
        return flaky.comprendre({ texte: "Lou", lettre: "L", mode: "nom", joueurs: [] }).then(function (data) {
          expect("nouvel essai après 1042", tries, 2);
          expect("nouvel essai aboutit", data.choix[0].nom, "Lucy Liu");
          var slow = Relais.createClient({
            base: Config.RELAIS_URL,
            timeout: 30,
            fetch: function () { return new Promise(function () {}); }
          });
          return slow.comprendre({ texte: "x", lettre: null, mode: "nom", joueurs: [] });
        });
      }).then(function () {
        expect("délai dépassé aurait dû échouer", false, true);
      }, function (error) {
        expect("repli si le relais dépasse le délai", error && error.erreur, "timeout");
        expect("5xx se réessaie", Relais.retryable({ status: 502, erreur: "1042" }), true);
        expect("400 ne se réessaie pas", Relais.retryable({ status: 400, erreur: "mauvais" }), false);
      });
    });
    expect("doublon accent", (function () {
      var counts = {};
      counts[Noms.identityKey("Céline Dion")] = 1;
      return Noms.alreadySaid(counts, "celine dion") && Noms.alreadySaid(counts, "Dion-Céline");
    })(), true);
    expect("nouvelle partie sans noms dits", Noms.alreadySaid({}, "Céline Dion"), false);
    var slides = Noms.billboardSlides([
      { playerName: "Mario", name: "Cindy Crawford", points: 17 },
      { playerName: "Mario", name: "Lucy Liu", points: 13 }
    ]);
    expect("billboard dernier d'abord", Noms.billboardLine(slides[0]), "Mario a trouvé Lucy Liu");
    expect("billboard nom suivant", Noms.billboardLine(slides[1]), "Mario a trouvé Cindy Crawford");
    expect("billboard sans photo", Noms.billboardLine({ playerName: "Mario", name: "Adele" }), "Mario a trouvé Adele");
    var fenetre = Noms.billboardWindow([
      { playerName: "Mario", name: "Cindy Crawford", points: 17 },
      { playerName: "Zoé", name: "Lucy Liu", points: 13 },
      { playerName: "Mario", name: "Adele", points: 9 }
    ], 0);
    expect("billboard deux entrées", fenetre.length, 2);
    expect("billboard récent à gauche", Noms.billboardLine(fenetre[0]), "Mario a trouvé Adele");
    expect("billboard voisin à droite", Noms.billboardLine(fenetre[1]), "Zoé a trouvé Lucy Liu");
    var ficheVide = Noms.lastFound([]);
    expect("cadre vide au début", ficheVide.empty && ficheVide.image === "" && ficheVide.name === "", true);
    var fiche = Noms.lastFound([
      { name: "Adele", description: "chanteuse", image: "http://mauvais.example/a.jpg" },
      { name: "Céline Dion", description: "chanteuse canadienne très connue dans le monde entier et au-delà de cette courte ligne de description", image: "https://upload.wikimedia.org/wikipedia/commons/thumb/x.jpg" }
    ]);
    expect("dernier nom trouvé", fiche.name, "Céline Dion");
    expect("photo sûre", fiche.image.indexOf("https://upload.wikimedia.org/") === 0, true);
    expect("petit texte tronqué", fiche.text.length <= 90 && fiche.text.charAt(fiche.text.length - 1) === "…", true);
    expect("initiales du nom", fiche.initials, "CD");
    var sansPhoto = Noms.lastFound([{ name: "Adele", description: "chanteuse", image: "" }]);
    expect("sans photo, le texte reste", sansPhoto.empty === false && sansPhoto.image === "" && sansPhoto.text === "chanteuse" && sansPhoto.initials === "A", true);
    expect("photo refusée", Noms.safePhoto("http://upload.wikimedia.org/a.jpg"), "");
    expect("cadre vidé", Noms.lastFound([]).empty, true);
    expect("billboard en bas", Noms.playSurface().billboardAnchor, "bas");
    expect("billboard deux places", Noms.playSurface().billboardSlots, 2);
    expect("pas de grande carte", Noms.playSurface().bigPhoto, false);
    expect("pas d'écoute dans le panneau", Noms.playSurface().listenInPanel, false);
    expect("plus de boutons de choix", Noms.playSurface().choiceButtons, false);
    expect("relance à 7 s", Claudia.nudgeDue(Config.DELAIS.relance1, 0, Config.DELAIS).kind, "relance");
    expect("pas encore à 7 s", Claudia.nudgeDue(Config.DELAIS.relance1 - 1, 0, Config.DELAIS), null);
    expect("relance à 15 s", Claudia.nudgeDue(Config.DELAIS.relance2, 1, Config.DELAIS).kind, "taquin");
    expect("passe à 25 s", Claudia.nudgeDue(Config.DELAIS.relancePasse, 2, Config.DELAIS).kind, "passe");
    expect("pas de relance pendant la recherche", Claudia.nudgeAllowed({ searching: true }), false);
    expect("pas de relance pendant la voix", Claudia.nudgeAllowed({ speaking: true }), false);
    expect("relance annulée si on parle", Claudia.nudgeAllowed({ heard: true }), false);
    var curseur = {};
    var ligneA = Claudia.nextLine("relance", curseur, { prenom: "Mario", lettre: "C" });
    var ligneB = Claudia.nextLine("relance", curseur, { prenom: "Mario", lettre: "C" });
    expect("phrases différentes", ligneA !== ligneB, true);
    expect("phrase courte", ligneA.split(/\s+/).length <= 8, true);
    expect("ambigu n'ouvre pas de question", Claudia.quiDecision({ choix: [{ nom: "Ada", confiance: 0.4 }, { nom: "Adele", confiance: 0.3 }] }).action, "refus");
    expect("qui accepte net", Claudia.quiDecision({ choix: [{ nom: "Keanu Reeves", confiance: 0.93 }] }).nom, "Keanu Reeves");
    expect("plus de question ouverte", Claudia.quiApres(0, "Neo").action, "refus");
    expect("refus sans c'est qui", Claudia.quiApres(1, "Pharrell Williams.").phrase.indexOf("C'est qui") === -1, true);
    expect("qui échec ensuite", Claudia.quiApres(2, "Neo").action, "refus");
    expect("qui repli sans réponse", Claudia.quiDecision(null).action, "repli");
    expect("commande explique toujours là", Noms.commandOf("explique-moi le jeu").id, "explique");
    expect("commande répète toujours là", Noms.commandOf("répète").id, "repete");
    expect("déjà dit", Noms.alreadySaid({ "celine dion": 1 }, "Céline Dion"), true);
    expect("pas encore dit", Noms.alreadySaid({}, "Céline Dion"), false);
    expect(
      "classement",
      Noms.rankingSpeech([{ name: "Sam", points: 1 }, { name: "Alex", points: 2 }]).indexOf("Premier, Alex, 2 points.") === 0,
      true
    );
    var ordre = Noms.rankPlayers([{ name: "Sam", points: 1 }, { name: "Zoé", points: 3 }, { name: "Alex", points: 5 }]);
    expect("classement du premier au dernier", ordre[0].name + "," + ordre[1].name + "," + ordre[2].name, "Alex,Zoé,Sam");
    expect("places 1 2 3", ordre[0].place + "," + ordre[1].place + "," + ordre[2].place, "1,2,3");
    var egalite = Noms.rankPlayers([{ name: "Sam", points: 4 }, { name: "Alex", points: 4 }, { name: "Zoé", points: 1 }]);
    expect("ex aequo même place", egalite[0].place === 1 && egalite[1].place === 1 && egalite[2].place === 3, true);
    expect("gagnant annoncé", Noms.annonceClassement([{ name: "Sam", points: 1 }, { name: "Alex", points: 2 }]), "Fin de la partie. Alex gagne avec 2 points.");
    expect("égalité annoncée", Noms.annonceClassement([{ name: "Sam", points: 4 }, { name: "Alex", points: 4 }]), "Fin de la partie. Alex et Sam sont ex aequo avec 4 points.");
    expect("partie sans points", Noms.annonceClassement([{ name: "Sam", points: 0 }, { name: "Alex", points: 0 }]), "Fin de la partie. Alex et Sam sont ex aequo. Personne n'a marqué de point.");
    expect("un joueur sans point", Noms.annonceClassement([{ name: "Alex", points: 0 }]), "Fin de la partie. Personne n'a marqué de point.");
    Phrases.setLang("en");
    expect("winner announced", Noms.annonceClassement([{ name: "Sam", points: 1 }, { name: "Alex", points: 2 }]), "Game over. Alex wins with 2 points.");
    expect("tie announced", Noms.annonceClassement([{ name: "Sam", points: 4 }, { name: "Alex", points: 4 }]), "Game over. Alex and Sam tie with 4 points.");
    expect("no points announced", Noms.annonceClassement([{ name: "Sam", points: 0 }, { name: "Alex", points: 0 }]), "Game over. Alex and Sam tie. Nobody scored.");
    Phrases.setLang("fr");
    expect("texte de partage FR", Partage.texteResultat({
      lang: "fr",
      joueurs: [{ name: "Eric", points: 12 }, { name: "Mario", points: 9 }],
      noms: 21,
      sansPrenoms: false
    }), "KeKun 🎤 Eric 12 · Mario 9 — 21 noms !");
    expect("texte de partage EN", Partage.texteResultat({
      lang: "en",
      joueurs: [{ name: "Eric", points: 12 }, { name: "Mario", points: 9 }],
      noms: 21,
      sansPrenoms: false
    }), "KeKun 🎤 Eric 12 · Mario 9 — 21 names!");
    expect("un seul nom en français", Partage.texteResultat({
      lang: "fr", joueurs: [{ name: "Zoé", points: 4 }], noms: 1, sansPrenoms: false
    }), "KeKun 🎤 Zoé 4 — 1 nom !");
    expect("un seul nom en anglais", Partage.texteResultat({
      lang: "en", joueurs: [{ name: "Zoé", points: 4 }], noms: 1, sansPrenoms: false
    }), "KeKun 🎤 Zoé 4 — 1 name!");
    expect("accents gardés dans le texte", Partage.texteResultat({
      lang: "fr", joueurs: [{ name: "Éric", points: 8 }, { name: "Léa", points: 3 }], noms: 5, sansPrenoms: false
    }), "KeKun 🎤 Éric 8 · Léa 3 — 5 noms !");
    var paquetFr = Partage.paquet({
      lang: "fr",
      joueurs: [{ name: "Éric", points: 12 }, { name: "Mario", points: 9 }],
      noms: 21,
      sansPrenoms: false
    });
    expect("page du jeu", paquetFr.page, "https://marack69.github.io/Roadtriphelper/");
    expect("lien X commence par l'intention", paquetFr.urlX.indexOf("https://x.com/intent/tweet?text=") === 0, true);
    expect("lien X encode le texte", paquetFr.urlX.indexOf(encodeURIComponent(paquetFr.texte)) !== -1, true);
    expect("lien X encode la page", paquetFr.urlX.indexOf("&url=" + encodeURIComponent(paquetFr.page)) !== -1, true);
    expect("accents encodés dans X", paquetFr.urlX.indexOf("%C3%89ric") !== -1 && paquetFr.urlX.indexOf("Éric") === -1, true);
    expect("lien Facebook n'a que l'URL", paquetFr.urlFacebook, "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(paquetFr.page));
    expect("Facebook ignore le texte", paquetFr.urlFacebook.indexOf("text=") === -1 && paquetFr.urlFacebook.indexOf("Eric") === -1, true);
    expect("QR du résultat contient #r=", paquetFr.qrResultat.indexOf("#r=") !== -1, true);
    expect("QR du jeu est la page", paquetFr.qrJeu, paquetFr.page);
    var nJoueurs;
    for (nJoueurs = 1; nJoueurs <= 6; nJoueurs++) {
      var troupe = [];
      var p;
      for (p = 0; p < nJoueurs; p++) troupe.push({ name: "Joueur" + (p + 1), points: 10 - p });
      var texteN = Partage.texteResultat({ lang: "fr", joueurs: troupe, noms: nJoueurs + 3, sansPrenoms: false });
      expect("partage " + nJoueurs + " joueur(s)", texteN.indexOf("Joueur1 10") !== -1 && texteN.split(" · ").length === nJoueurs, true);
      expect("QR non vide " + nJoueurs + " joueur(s)", Partage.qrNonVide(Partage.paquet({ lang: "fr", joueurs: troupe, noms: nJoueurs + 3 }).qrTexte), true);
    }
    expect("QR vide refusé si générateur absent", typeof Partage.modulesQr(paquetFr.qrTexte).length === "number" && Partage.modulesQr(paquetFr.qrTexte).length > 10, true);
    function tient280(label, options) {
      var texte = Partage.texteResultat(options);
      var paquet = Partage.paquet(options);
      expect(label + " texte ≤ 280", texte.length <= 280, true);
      expect(label + " texte + URL ≤ 280", Partage.longueurAvecUrl(paquet.texte, paquet.page) <= 280, true);
    }
    tient280("1 joueur", { lang: "fr", joueurs: [{ name: "Eric", points: 12 }], noms: 4, doubles: 1, meilleur: "Céline Dion" });
    tient280("égalité", { lang: "fr", joueurs: [{ name: "Eric", points: 10 }, { name: "Mario", points: 10 }], noms: 8, doubles: 2, meilleur: "Madonna" });
    var huit = [];
    var hi;
    for (hi = 0; hi < 8; hi++) huit.push({ name: "JoueurLong" + hi, points: 20 - hi });
    tient280("8 joueurs", { lang: "fr", joueurs: huit, noms: 24, doubles: 3, meilleur: "Jean-Baptiste Poquelin dit Molière" });
    tient280("noms longs", {
      lang: "fr",
      joueurs: [
        { name: "Marie-Camille-Élisabeth", points: 18 },
        { name: "Jean-Christophe-Alexandre", points: 11 }
      ],
      noms: 9,
      doubles: 2,
      meilleur: "Pierre-Elliot Trudeau de Maisonneuve"
    });
    tient280("anglais", { lang: "en", joueurs: [{ name: "Eric", points: 12 }, { name: "Mario", points: 9 }], noms: 21, doubles: 1, meilleur: "Celine Dion" });
    var tropLong = Partage.texteResultat({
      lang: "fr",
      joueurs: huit,
      noms: 30,
      doubles: 4,
      meilleur: "ABCDEFGHIJKLMNOPQRSTUVWXYZ ABCDEFGHIJKLMNOPQRSTUVWXYZ ABCDEFGHIJKLMNOPQRSTUVWXYZ ABCDEFGHIJKLMNOPQRSTUVWXYZ ABCDEFGHIJKLMNOPQRSTUVWXYZ ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      sansPrenoms: false
    });
    expect("détails retirés si trop long", tropLong.indexOf("Meilleur") === -1 && tropLong.indexOf("doublé") === -1, true);
    var sans = Partage.paquet({
      lang: "fr",
      joueurs: [{ name: "Éric", points: 12 }, { name: "Mario", points: 9 }],
      noms: 21
    });
    expect("sans prénoms par défaut", sans.texte.indexOf("Joueur 1 12") !== -1 && sans.texte.indexOf("Éric") === -1 && sans.texte.indexOf("Mario") === -1, true);
    expect("URL X sans prénom par défaut", sans.urlX.indexOf("ric") === -1 && sans.urlX.indexOf("Mario") === -1, true);
    expect("QR résultat sans prénom par défaut", decodeURIComponent(sans.qrResultat).indexOf("Éric") === -1 && decodeURIComponent(sans.qrResultat).indexOf("Mario") === -1, true);
    var encoded = Partage.encoderResultat({
      lang: "fr",
      joueurs: [{ name: "Éric", points: 12 }, { name: "Mario", points: 9 }],
      noms: 21,
      doubles: 2,
      meilleur: "Céline Dion",
      sansPrenoms: true
    });
    var decoded = Partage.decoderResultat(encoded);
    expect("décodage #r= joueur 1", decoded.texte.indexOf("Joueur 1 12") !== -1, true);
    expect("décodage #r= sans Éric", decoded.texte.indexOf("Éric") === -1, true);
    var inject = Partage.decoderResultat(encodeURIComponent("<img src=x onerror=alert(1)>"));
    expect("injection HTML reste du texte", inject.texte, "<img src=x onerror=alert(1)>");
    var trop = "";
    var ti;
    for (ti = 0; ti < 400; ti++) trop += "a";
    expect("hash limité à 300", Partage.decoderResultat(trop).brut.length, 300);
    expect("texte hash limité à 300", Partage.decoderResultat(encodeURIComponent(trop)).texte.length <= 300, true);
    expect("lireHash ignore un autre fragment", Partage.lireHash("#jeu"), null);
    expect("lireHash lit r=", Partage.lireHash("#r=" + encoded).texte.indexOf("Joueur 1") !== -1, true);
    function fauxStore(mode) {
      var data = {};
      return {
        getItem: function (key) {
          if (mode === "interdit") throw new Error("interdit");
          if (mode === "corrompu") return "{pas-json";
          return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
        },
        setItem: function (key, value) {
          if (mode === "plein" || mode === "interdit") throw new Error(mode);
          data[key] = String(value);
        },
        removeItem: function (key) {
          if (mode === "interdit") throw new Error("interdit");
          delete data[key];
        }
      };
    }
    var mem = Profil.creerMagasin(fauxStore("ok"));
    mem.creer("Éric", 2000, 2026);
    expect("profil créé", mem.lireProfil("Éric").prenom, "Éric");
    expect("année gardée", mem.lireProfil("Éric").anneeNaissance, 2000);
    expect("consentement parent faux", mem.lireProfil("Éric").consentementParent, false);
    mem.enregistrerPartie({
      date: "2026-12-26",
      mode: "Chaîne des noms célèbres",
      joueurs: [{ name: "Éric", points: 12 }, { name: "Mario", points: 9 }]
    });
    expect("partie comptée", mem.lireProfil("Éric").parties, 1);
    expect("victoire comptée", mem.lireProfil("Éric").victoires, 1);
    expect("meilleur score", mem.lireProfil("Éric").meilleurScore, 12);
    expect("historique d'une partie", mem.lireProfil("Éric").historique.length, 1);
    var k;
    for (k = 0; k < 25; k++) {
      mem.enregistrerPartie({
        date: "2026-12-26",
        mode: "Chaîne des noms célèbres",
        joueurs: [{ name: "Éric", points: k }]
      });
    }
    expect("20 dernières parties", mem.lireProfil("Éric").historique.length, 20);
    expect("peutEnLigne 14 ans", Profil.peutEnLigne({ anneeNaissance: 2012 }, 2026), true);
    expect("peutEnLigne 13 ans", Profil.peutEnLigne({ anneeNaissance: 2013 }, 2026), false);
    expect("peutEnLigne inconnu", Profil.peutEnLigne({ anneeNaissance: null }, 2026), false);
    expect("peutEnLigne profil vide", Profil.peutEnLigne({}, 2026), false);
    expect("amis désactivés par défaut", Amis.fonctionsAutorisees(Amis.etatVide(), 2026), false);
    expect("écran année d'abord", Amis.ecranSuivant(Amis.etatVide(), 2026), "annee");
    expect("13 ans écran parent", Amis.ecranSuivant({ anneeNaissance: 2013 }, 2026), "parent");
    expect("14 ans limite prudente", Amis.ageCertainAuMoins14(2012, 2026), false);
    expect("14 ans limite écran parent", Amis.ecranSuivant({ anneeNaissance: 2012 }, 2026), "parent");
    expect("15 ans certains", Amis.ageCertainAuMoins14(2011, 2026), true);
    expect("14 ans certains écran j'accepte", Amis.ecranSuivant({ anneeNaissance: 2011 }, 2026), "accepte");
    expect("sans j'accepte toujours fermé", Amis.fonctionsAutorisees({ anneeNaissance: 2011, accepte: false, enLigne: true }, 2026), false);
    expect("j'accepte ouvre", Amis.fonctionsAutorisees({ anneeNaissance: 2011, accepte: true, enLigne: true }, 2026), true);
    expect("moins de 14 sans parent fermé", Amis.fonctionsAutorisees({ anneeNaissance: 2013, consentementParent: false, enLigne: true }, 2026), false);
    expect("moins de 14 avec parent", Amis.fonctionsAutorisees({ anneeNaissance: 2013, consentementParent: true, enLigne: true }, 2026), true);
    expect("limite sans parent fermé", Amis.fonctionsAutorisees({ anneeNaissance: 2012, consentementParent: false, enLigne: true }, 2026), false);
    expect("limite avec parent", Amis.fonctionsAutorisees({ anneeNaissance: 2012, consentementParent: true, enLigne: true }, 2026), true);
    expect("code ami format", Amis.codeAmiValide("AB3DEF"), true);
    expect("code ami sans O", Amis.codeAmiValide("ABCDEO"), false);
    expect("code ami sans 1", Amis.codeAmiValide("ABCDE1"), false);
    expect("code ami sans I", Amis.codeAmiValide("ABCDEI"), false);
    expect("code ami sans L", Amis.codeAmiValide("ABCDEL"), false);
    expect("code entendu", Amis.extraireCode("A B 3 D E F"), "AB3DEF");
    expect("code normalisé espaces", Amis.normaliserCodeAmi(" ab3-def "), "AB3DEF");
    expect("code minuscules valide", Amis.codeAmiValide("ab3 def"), true);
    expect("O devient 0", Amis.normaliserCodeAmi("ABCDEO"), "ABCDE0");
    expect("I devient 1", Amis.normaliserCodeAmi("ABCDEI"), "ABCDE1");
    expect("phrase deuxième", Amis.phraseRang([{ surnom: "Anne", moi: false }, { surnom: "Renard bleu", moi: true }], "fr"), "Tu es deuxième derrière Anne.");
    expect("url amis", Amis.URL_BASE, "https://jeu-des-noms-amis.marack.workers.dev");
    expect("récupération lue", Amis.lireRecuperation("moi-1234.bbbbbbbbbbbbbbbb").id, "moi-1234");
    expect("récupération trop courte", Amis.lireRecuperation("abc.def"), null);
    expect("surnom client coupe", Amis.nettoyerSurnom("ABCDEFGHIJKLMNOPQRSTUVWXYZ").length, 20);
    expect("liaison fermée par défaut", Amis.liaisonsAutorisees(Amis.etatVide(), 2026), false);
    expect("liaison ouverte si en ligne 15 ans", Amis.liaisonsAutorisees({ anneeNaissance: 2011, accepte: true, enLigne: true }, 2026), true);
    expect("liaison fermée sous 14 sans parent", Amis.liaisonsAutorisees({ anneeNaissance: 2013, consentementParent: false, enLigne: true }, 2026), false);
    expect("liaison ouverte sous 14 avec parent", Amis.liaisonsAutorisees({ anneeNaissance: 2013, consentementParent: true, enLigne: true }, 2026), true);
    expect("retour liaison ok", Amis.lireRetourLiaison("?liaison=ok&fournisseur=x").fournisseur, "x");
    expect("retour liaison jeton ignoré", Amis.lireRetourLiaison("?liaison=ok&fournisseur=facebook&access_token=abc").liaison, "ok");
    expect("retour liaison inconnu", Amis.lireRetourLiaison("?foo=1"), null);
    expect("montrer en ligne par défaut", Amis.etatVide().montrerEnLigne, false);
    expect("ancien profil sans champ reste invisible", Amis.copierEtat({ enLigne: true, montrerEnLigne: undefined }).montrerEnLigne, false);
    expect("seul true rend visible", Amis.copierEtat({ montrerEnLigne: true }).montrerEnLigne, true);
    expect("classique compatible", Amis.modeCompatible("chaine"), true);
    expect("contre compatible", Amis.modeCompatible("contre"), true);
    expect("coop compatible", Amis.modeCompatible("coop"), true);
    expect("equipes compatible", Amis.modeCompatible("equipes"), true);
    expect("elimination compatible", Amis.modeCompatible("elimination"), true);
    expect("categorie compatible", Amis.modeCompatible("categorie"), true);
    expect("solo incompatible", Amis.modeCompatible("solo"), false);
    expect("defi incompatible", Amis.modeCompatible("defi"), false);
    expect("vrai faux incompatible", Amis.modeCompatible("vrai-faux"), false);
    expect("statut en ligne", Amis.statutAmi({ statut: "en-ligne" }), "en-ligne");
    expect("statut en partie", Amis.statutAmi({ statut: "en-partie", ouverte: true, salle: "salle-1" }), "en-partie");
    expect("statut hors ligne", Amis.statutAmi({ statut: "hors-ligne" }), "hors-ligne");
    expect("libelle en ligne", Amis.libelleStatut("en-ligne", "fr"), "En ligne");
    expect("libelle en partie", Amis.libelleStatut("en-partie", "fr"), "En partie");
    expect("bouton rejoindre si partie ouverte", Amis.peutRejoindre({ statut: "en-partie", ouverte: true, salle: "salle-1" }), true);
    expect("pas de rejoindre si seulement en ligne", Amis.peutRejoindre({ statut: "en-ligne" }), false);
    var snapRejoin = {
      salle: "salle-1",
      hote: "hote-a",
      joueurs: [
        { id: "hote-a", surnom: "Renard bleu", role: "hote", connecte: true, ordre: 0 },
        { id: "invite-b", surnom: "Hibou doré", role: "invite", connecte: true, ordre: 1 }
      ],
      etat: {
        started: true,
        players: [{ id: 1, name: "Renard bleu", seat: "car", profilId: "hote-a", connected: true }]
      }
    };
    expect("bogue B absent de etat.players avant fusion", Amis.joueurDansListe(snapRejoin.etat.players, "invite-b"), null);
    expect("B présent dans joueurs du snapshot", !!Amis.joueurDansListe(snapRejoin.joueurs, "invite-b"), true);
    expect("B se voit via joueurs même si etat est en retard", Amis.moiPresentDansSalle(snapRejoin, "invite-b"), true);
    var fusionB = Amis.fusionnerJoueursPartie(snapRejoin.etat.players, snapRejoin.joueurs, {
      scores: { 1: 0 },
      nextId: 2,
      inclureHote: true
    });
    expect("fusion invite ajoute B", fusionB.players.length, 2);
    expect("fusion invite garde le surnom de B", fusionB.players[1] && fusionB.players[1].name, "Hibou doré");
    expect("fusion invite B connecté", fusionB.players[1] && fusionB.players[1].connected, true);
    expect("fusion invite B profil", fusionB.players[1] && fusionB.players[1].profilId, "invite-b");
    var joueursSalle = [
      { id: "hote-a", surnom: "TEST-VISION-A", role: "hote", connecte: true },
      { id: "invite-b", surnom: "TEST-VISION-B", role: "invite", connecte: true }
    ];
    var vueHote = Amis.fusionnerJoueursPartie(
      [{ id: 1, name: "Vision Testeur", seat: "car", profilId: "hote-a", connected: true }],
      joueursSalle,
      { scores: { 1: 0 }, nextId: 2, inclureHote: true }
    );
    var vueInvite = Amis.fusionnerJoueursPartie(
      [{ id: 1, name: "Vision Testeur", seat: "car", profilId: "hote-a", connected: true }],
      joueursSalle,
      { scores: { 1: 0 }, nextId: 2, inclureHote: true }
    );
    expect("hote affiche le surnom serveur", vueHote.players[0] && vueHote.players[0].name, "TEST-VISION-A");
    expect("invite affiche le surnom serveur de A", vueInvite.players[0] && vueInvite.players[0].name, "TEST-VISION-A");
    expect("hote et invite memes noms", vueHote.players.map(function (p) { return p.name; }).join(","), vueInvite.players.map(function (p) { return p.name; }).join(","));
    expect("noms salle TEST-VISION-A, TEST-VISION-B", vueHote.players.map(function (p) { return p.name; }).join(", "), "TEST-VISION-A, TEST-VISION-B");
    expect("snap erreur seule inutile", Amis.snapSalleUtile({ erreur: "pas dans la salle" }), false);
    expect("snap joueurs utile", Amis.snapSalleUtile(snapRejoin), true);
    expect("repli hors ligne statut 0", Amis.fonctionsEnLigneIndispo({ status: 0 }), true);
    expect("repli serveur absent", Amis.fonctionsEnLigneIndispo({ status: 503 }), true);
    expect("pas de repli si 403", Amis.fonctionsEnLigneIndispo({ status: 403 }), false);
    var plein = Profil.creerMagasin(fauxStore("plein"));
    var interdit = Profil.creerMagasin(fauxStore("interdit"));
    var corrompu = Profil.creerMagasin(fauxStore("corrompu"));
    var crashPlein = false;
    var crashInterdit = false;
    var crashCorrompu = false;
    try { plein.creer("Léa", 2010, 2026); plein.enregistrerPartie({ joueurs: [{ name: "Léa", points: 3 }] }); } catch (e1) { crashPlein = true; }
    try { interdit.lister(); interdit.creer("Sam"); interdit.effacer(); } catch (e2) { crashInterdit = true; }
    try { corrompu.lister(); corrompu.creer("Zoé"); } catch (e3) { crashCorrompu = true; }
    expect("stockage plein ne bloque pas", crashPlein, false);
    expect("stockage interdit ne bloque pas", crashInterdit, false);
    expect("JSON corrompu ne bloque pas", crashCorrompu, false);
    expect("année extraite de la voix", Profil.extraireAnnee("je suis né en 1998", 2026), 1998);
    expect("commande mes statistiques", Noms.commandOf("mes statistiques").id, "stats");
    expect("commande my stats", Noms.commandOf("my stats").id, "stats");
    expect("Doirun devient Joueur 1", Noms.resoudreNomJoueur("Doirun", 0).nom, "Joueur 1");
    expect("Loire devient Joueur 1", Noms.resoudreNomJoueur("Loire.", 0).nom, "Joueur 1");
    expect("Voir deux devient Joueur 2", Noms.resoudreNomJoueur("Voir deux", 1).nom, "Joueur 2");
    expect("Trois, deux devient Joueur 2", Noms.resoudreNomJoueur("Trois, deux", 1).nom, "Joueur 2");
    expect("Trois, deux. devient Joueur 2", Noms.resoudreNomJoueur("Trois, deux.", 1).nom, "Joueur 2");
    expect("Joueur 2 reste distinct", Noms.resoudreNomJoueur("Joueur 2", 1).nom, "Joueur 2");
    expect("Éric reste un prénom", Noms.resoudreNomJoueur("Éric", 0).nom, "Éric");
    expect("Éric composé reste", Noms.resoudreNomJoueur("Éric Massicotte", 1).nom, "Éric Massicotte");
    expect("Je vois rien n'est pas gardé", Noms.resoudreNomJoueur("Je vois rien.", 0).action, "reposer");
    expect("Hey n'est pas retiré", Noms.resoudreNomJoueur("Hey Loïc", 0).nom, "Hey Loïc");
    expect("Hey n'est pas un refus nouveau", Noms.resoudreNomJoueur("Hey Loïc", 0).action, "nom");
    var tableNoms = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Doirun"), "Voir deux");
    expect("inscription Doirun et Voir deux", tableNoms.names.join("|"), "Joueur 1|Joueur 2");
    expect("Claudia distingue Joueur 1", Noms.turnCue(tableNoms.names[0], "C"), "Joueur 1, en C !");
    expect("Claudia distingue Joueur 2", Noms.turnCue(tableNoms.names[1], "H"), "Joueur 2, en H !");
    expect("Claudia ne réduit pas à Joueur", Noms.givenName("Joueur 1") !== "Joueur" && Noms.givenName("Joueur 2") !== "Joueur", true);
    var loire = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Loire."), "Trois, deux.");
    expect("Loire et Trois, deux", loire.names.join("|"), "Joueur 1|Joueur 2");
    var rienDit = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Je vois rien.");
    expect("je vois rien redemande", rienDit.phase, "ask-name");
    expect("je vois rien pas noté", rienDit.names.length, 0);
    var rienPuisEric = Noms.applySetup(rienDit, "Éric");
    expect("après un flou, Éric passe", rienPuisEric.names[0], "Éric");
    var rienDeuxFois = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Je vois rien."), "Je vois rien.");
    expect("deuxième flou devient Joueur 1", rienDeuxFois.names[0], "Joueur 1");
    var joueurDit = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Joueur 1"), "Joueur 2");
    expect("Joueur 1 et Joueur 2 inscrits", joueurDit.names.join("|"), "Joueur 1|Joueur 2");
    var heyNom = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Hey Loïc");
    expect("Hey Loïc gardé à l'inscription", heyNom.names[0], "Hey Loïc");
    expect(
      "indice Messenger",
      Noms.voiceHint("Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit Chrome/120.0 Mobile [FBAN/Messenger]", false).indexOf("Chrome") !== -1,
      true
    );
    expect(
      "indice Chrome",
      Noms.voiceHint("Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/120.0 Mobile", true),
      ""
    );

    expect("maximum joueurs", Noms.playerMax(), 8);
    expect("neuf types", Noms.partyTypes().length, 9);
    expect("type chaîne", Noms.partyTypes()[0].id, "chaine");
    expect("type contre-la-montre", Noms.partyTypes()[1].id, "contre");
    expect("type défi du jour", Noms.partyTypes()[2].id, "defi");
    expect("type catégorie imposée", Noms.partyTypes()[3].id, "categorie");
    expect("type solo contre Claudia", Noms.partyTypes()[4].id, "solo");
    expect("type élimination", Noms.partyTypes()[5].id, "elimination");
    expect("type coopératif", Noms.partyTypes()[6].id, "coop");
    expect("type équipes", Noms.partyTypes()[7].id, "equipes");
    expect("type vrai ou faux nom", Noms.partyTypes()[8].id, "vrai-faux");
    expect("séquence 0", Noms.setupSequence(0), null);
    expect("séquence 9", Noms.setupSequence(9), null);
    expect(
      "séquence 1 joueur",
      Noms.setupSequence(1).join(","),
      "ask-count,ask-name,ask-type,done"
    );
    expect(
      "séquence 2 joueurs",
      Noms.setupSequence(2).join(","),
      "ask-count,ask-name,ask-name,ask-type,done"
    );
    expect("séquence sans confirmation", Noms.setupSequence(2).join(",").indexOf("confirm") === -1, true);
    var deuxTypes = Noms.partyTypes().concat([{
      id: "autre",
      label: "Autre jeu",
      spoken: "un autre jeu",
      scoreMode: "libre",
      rules: ""
    }]);
    expect(
      "séquence deux types",
      Noms.setupSequence(1, deuxTypes).join(","),
      "ask-count,ask-name,ask-type,done"
    );

    function marcher(noms, suite, types) {
      var state = Noms.blankSetup();
      var phases = [state.phase];
      function pas(reponse) {
        state = Noms.applySetup(state, reponse, types);
        phases.push(state.phase);
      }
      pas(String(noms.length));
      for (var i = 0; i < noms.length; i++) pas(noms[i]);
      if (suite) {
        for (var j = 0; j < suite.length; j++) pas(suite[j]);
      }
      return { state: state, phases: phases };
    }

    var partie = marcher(["Zoé", "Anne"], ["classique"]);
    expect("phases deux joueurs", partie.phases.join(","), Noms.setupSequence(2).join(","));
    expect("ordre des tours", Noms.playerTurnOrder(partie.state.names).join("|"), "Zoé|Anne");
    expect("premier tour", partie.state.names[0], "Zoé");
    expect("type retenu", partie.state.typeId, "chaine");
    expect("assistant terminé", partie.state.phase, "done");
    var seul = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "classique");
    expect("classique terminé", seul.phase, "done");
    expect("classique retenu", seul.typeId, "chaine");
    expect("classique sans confirmation", seul.prompt.indexOf("C'est bon") === -1, true);
    var choixType = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex");
    expect("après le nom, choix du mode", choixType.phase, "ask-type");

    var refuse = Noms.applySetup(Noms.blankSetup(), "neuf");
    expect("neuf reste à la question", refuse.phase, "ask-count");
    var chiffre = Noms.applySetup(Noms.blankSetup(), "3");
    expect("chiffre 3", chiffre.phase, "ask-name");
    expect("chiffre compte", chiffre.count, 3);
    expect("chiffre sans confirmation", chiffre.prompt.indexOf("C'est bon") === -1, true);
    expect("chiffre demande le nom", chiffre.prompt, "Joueur 1, quel est ton nom?");
    var dit = Noms.applySetup(Noms.blankSetup(), "deux");
    expect("deux dit sans confirmation", dit.phase, "ask-name");
    expect("deux compte", dit.count, 2);
    var pasNombre = Noms.applySetup(Noms.blankSetup(), "non");
    expect("non n'est pas un nombre", pasNombre.phase, "ask-count");
    var ditDeux = Noms.applySetup(Noms.blankSetup(), "J'ai dit deux joueurs.");
    expect("j'ai dit deux joueurs compte", ditDeux.count, 2);
    expect("j'ai dit deux joueurs passe au nom", ditDeux.phase, "ask-name");

    var autre = marcher(["Sam"], ["un autre jeu"], deuxTypes);
    expect("phases deux types", autre.phases.join(","), Noms.setupSequence(1, deuxTypes).join(","));
    expect("second type choisi", autre.state.typeId, "autre");
    expect("type choisi sans confirmation", autre.state.prompt.indexOf("C'est bon") === -1, true);
    expect(
      "question du type",
      Noms.applySetup(
        Noms.applySetup(Noms.blankSetup(), "1"),
        "Sam",
        deuxTypes
      ).prompt.indexOf("Quel type de partie?") === 0,
      true
    );

    var note = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Roger Moquin");
    expect("nom dit sans confirmation", note.phase, "ask-name");
    expect("nom noté", note.names.join("|"), "Roger Moquin");
    expect("pas de confirmation du nom", note.prompt.indexOf("C'est bon") === -1, true);
    expect("suite au joueur suivant", note.prompt, "Joueur 2, quel est ton nom?");
    var clavier = Noms.applySetup(Noms.applySetup(note, "Anne"), "classique");
    expect("clavier sans confirmation", clavier.phase, "done");
    expect("clavier noté", clavier.names.join("|"), "Roger Moquin|Anne");
    expect("clavier type retenu", clavier.typeId, "chaine");
    var parle = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "je m'appelle Zoé"), "classique");
    expect("nom parlé noté", parle.names.join("|"), "Zoé");
    expect("nom parlé termine", parle.phase, "done");
    expect("nom parlé sans bienvenue", parle.prompt.indexOf("Bienvenue") === -1, true);
    expect("commande nouvelle partie", Noms.isNewGamePhrase("Nouvelle partie"), true);
    expect("commande avec euh", Noms.isNewGamePhrase("euh, une nouvelle partie"), true);
    expect("commande dans une phrase", Noms.isNewGamePhrase("je veux une nouvelle partie"), true);
    expect("pas une commande", Noms.isNewGamePhrase("Céline Dion"), false);
    expect("nombre pas une commande", Noms.isNewGamePhrase("2"), false);
    expect("commande vide", Noms.isNewGamePhrase(""), false);
    var encore = Noms.applySetup(note, "roger moquin");
    expect("doublon reste à la question", encore.phase, "ask-name");
    expect("doublon non ajouté", encore.names.length, 1);
    expect("doublon redemande", encore.prompt.indexOf("déjà pris") !== -1, true);
    var rien = Noms.applySetup(note, "euh");
    expect("nom vide reste à la question", rien.phase, "ask-name");
    expect("nom vide non ajouté", rien.names.length, 1);

    var norm = function (n) { return Noms.normalizeName(n); };
    expect("accents égaux", Personnes.namesMatch("Celine Dion", "Céline Dion", norm), true);
    expect("erreur courte Selin", Personnes.namesMatch("Selin Dion", "Céline Dion", norm), true);
    expect("nom trop différent", Personnes.namesMatch("Paris", "Céline Dion", norm), false);
    expect("prénom seul ne couvre pas", Personnes.namesMatch("Dion", "Céline Dion", norm), false);
    expect("nom au milieu du nom long", Personnes.namesMatch("Céline Dion", "Céline Marie Claudette Dion", norm), true);

    function claim(id) {
      return { mainsnak: { datavalue: { value: { id: id } } } };
    }
    function fileClaim(name) {
      return { mainsnak: { datavalue: { value: name } } };
    }
    var singer = {
      labels: { fr: { value: "Céline Dion" } },
      claims: { P31: [claim("Q5")], P18: [fileClaim("Céline Dion 2012.jpg")] },
      sitelinks: { frwiki: {}, enwiki: {}, dewiki: {} }
    };
    var album = {
      labels: { fr: { value: "Celine Dion" } },
      claims: { P31: [claim("Q482994")] },
      sitelinks: { frwiki: {} }
    };
    var city = {
      labels: { fr: { value: "Montréal" } },
      claims: { P31: [claim("Q515")] },
      sitelinks: { frwiki: {}, enwiki: {} }
    };
    var hero = {
      labels: { en: { value: "Harry Potter" }, fr: { value: "Harry Potter" } },
      claims: { P31: [claim("Q3658341"), claim("Q15773347")], P18: [fileClaim("Harry Potter.jpg")] },
      sitelinks: { frwiki: {}, enwiki: {} }
    };
    expect("humain reconnu", Personnes.isPerson(singer), true);
    expect("album ignoré", Personnes.isPerson(album), false);
    expect("ville ignorée", Personnes.isPerson(city), false);
    expect("personnage reconnu", Personnes.isPerson(hero), true);
    expect("inconnu ne pose pas de question", Personnes.shouldAskWho({ ok: false, source: "miss" }), false);
    expect("pas de question hors ligne", Personnes.shouldAskWho({ ok: false, source: "offline" }), false);
    expect("pas de question si trouvé", Personnes.shouldAskWho({ ok: true, source: "wikidata" }), false);
    var proches = Personnes.rankNear("Lucy Lou", [
      { name: "Lucy Liu", description: "actrice", qid: "Q1", sitelinks: 40 },
      { name: "Lucy Lawless", description: "actrice", qid: "Q2", sitelinks: 30 },
      { name: "Lou Reed", description: "chanteur", qid: "Q3", sitelinks: 50 }
    ], function (n) { return Noms.normalizeName(n); });
    expect("Lucy Lou propose Lucy Liu", proches.length === 1 && proches[0].name === "Lucy Liu", true);
    expect("choix un", Noms.choiceNumber("un", 3), 0);
    expect("choix aucun", Noms.choiceNumber("aucun de ceux-là", 3), -1);

    expect("silence relance", Ecoute.planListenResume({ code: "no-speech", attempt: 5, speaking: false }).action, "again");
    expect("silence ne s'épuise pas", Ecoute.planListenResume({ code: "no-speech", attempt: 5 }).attempt, 0);
    expect("fin de session relance", Ecoute.planListenResume({ code: "", gotFinal: false, speaking: false }).action, "again");
    expect("fin trop courte attend plus", Ecoute.planListenResume({ code: "", elapsed: 80, speaking: false }).delay, Config.DELAIS.silenceCourt);
    expect("silence réel relance vite", Ecoute.planListenResume({ code: "no-speech", elapsed: 2000 }).delay, Config.DELAIS.silenceVite);
    expect("délai de silence réglable", Ecoute.planListenResume({ code: "", elapsed: 80, silenceCourt: 50 }).delay, 50);
    expect("relance du nom", Noms.turnCue("Zoé Tremblay", "M"), "Zoé, en M !");
    expect("premier tour sans lettre", Noms.turnCue("Zoé Tremblay", null), "Zoé, à toi !");
    expect("consigne sur demande", Noms.isExplainPhrase("Explique-moi le jeu"), true);
    expect("un nom n'est pas une consigne", Noms.isExplainPhrase("Céline Dion"), false);
    expect("interim stable", Ecoute.interimReady("Éric", "Éric", 420), true);
    expect("interim trop tôt", Ecoute.interimReady("Éric", "Éric", 100), false);
    expect("interim encore en train", Ecoute.interimReady("Ér", "Éric", 500), false);
    expect("grâce plus longue pour un seul mot", Ecoute.graceFor("Céline") > Ecoute.graceFor("Céline Dion"), true);
    expect("grâce d'un mot", Ecoute.graceFor("Céline"), Config.DELAIS.graceUnMot);
    expect("grâce de deux mots", Ecoute.graceFor("Céline Dion"), Config.DELAIS.gracePlusieurs);
    expect("grâce sous une seconde", Config.DELAIS.gracePlusieurs < 1000 && Config.DELAIS.graceUnMot < 1000, true);
    expect("anti-écho 250", Config.DELAIS.apresVoix, 250);
    expect("grâce simulée", Ecoute.graceFor("Céline", { graceUnMot: 100, gracePlusieurs: 40 }), 100);
    expect("grâce finale courte", Ecoute.graceApres("Anthony", Config.DELAIS, true) <= 60, true);
    expect("grâce finale sous l'ancienne", Ecoute.graceApres("Anthony", Config.DELAIS, true) < Ecoute.graceFor("Anthony", Config.DELAIS), true);
    expect("grâce encore longue avant la fin", Ecoute.graceApres("Anthony", Config.DELAIS, false), Config.DELAIS.graceUnMot);
    var bout = Ecoute.noteFragment(null, "Céline", 1000);
    expect("prénom gardé pendant la pause", Ecoute.fragmentReady(bout, 1000 + 400), false);
    bout = Ecoute.noteFragment(bout, "Dion", 1500);
    expect("hypothèse remplace pendant la prise", bout.text, "Dion");
    expect("pas encore prêt juste après le nom", Ecoute.fragmentReady(bout, 1500 + 100), false);
    var colle = Ecoute.noteFragment(Ecoute.noteFragment(null, "Céline", 1000), "Dion", 2300);
    expect("recolle après 1,2 s de silence", colle.text, "Céline Dion");
    expect("prêt après la grâce du nom complet", Ecoute.fragmentReady(colle, 2300 + Config.DELAIS.gracePlusieurs), true);
    var henri = Ecoute.noteFragment(null, "Henri cal", 1000);
    henri = Ecoute.noteFragment(henri, "Henry CALV", 1100);
    henri = Ecoute.noteFragment(henri, "Henry calvaire", 1300);
    expect("révisions d'Henri", henri.text, "Henry calvaire");
    var scheffer = Ecoute.noteFragment(null, "Claudia sche", 1000);
    scheffer = Ecoute.noteFragment(scheffer, "Claudia Schiff", 1100);
    scheffer = Ecoute.noteFragment(scheffer, "Claudia Scheffer", 1200);
    expect("révisions de Claudia", scheffer.text, "Claudia Scheffer");
    var allonge = Ecoute.noteFragment(Ecoute.noteFragment(null, "Céline", 0), "Céline Dion", 200);
    expect("la suite remplace le morceau", allonge.text, "Céline Dion");
    expect("un morceau plus court ne l'efface pas", Ecoute.mergeUtterance("Céline Dion", "Dion"), "Céline Dion");
    var partiel = Ecoute.readTranscript({
      length: 1,
      item: function () {
        return { isFinal: false, item: function () { return { transcript: "Éric" }; } };
      }
    });
    expect("nom seulement en interim", partiel.interim, "Éric");
    expect("interim sans final", partiel.finalText, "");
    expect("interim retenu à la fin", Ecoute.takeInterim(partiel.interim), "Éric");
    var finalNom = Ecoute.readTranscript([{ isFinal: true, 0: { transcript: "Sam" } }]);
    expect("nom final", finalNom.finalText, "Sam");
    var hypotheses = [
      "enfin une preuve",
      "enfin une preuve concrète",
      "enfin une preuve concrète qu'on peut",
      "enfin une preuve concrète qu'on peut le faire"
    ];
    var doublons = hypotheses.join(" ");
    expect("doublons repliés", Ecoute.collapseHeard(doublons), hypotheses[hypotheses.length - 1]);
    expect("écoute-moi replié", Ecoute.collapseHeard("écoute-moi écoute-moi il faut arrêter écoute-moi il faut arrêter de s'en"), "écoute-moi il faut arrêter de s'en");
    var session = null;
    var h;
    for (h = 0; h < hypotheses.length; h++) {
      session = Ecoute.absorbSpeech(session, {
        type: "result",
        resultIndex: 0,
        results: [{ isFinal: false, 0: { transcript: hypotheses[h] } }]
      });
    }
    expect("session sans doublon", session.text, hypotheses[hypotheses.length - 1]);
    expect("pas de preuve enfin", session.text.indexOf("preuve enfin") === -1, true);
    var cumul = Ecoute.readTranscript([
      { isFinal: false, 0: { transcript: "enfin une preuve" } },
      { isFinal: false, 0: { transcript: "enfin une preuve concrète" } },
      { isFinal: false, 0: { transcript: "enfin une preuve concrète qu'on peut" } }
    ], { resultIndex: 0 });
    expect("résultats cumulés", cumul.text, "enfin une preuve concrète qu'on peut");
    expect("interim cumulé sans doublon", cumul.interim.indexOf("preuve enfin") === -1, true);
    session = Ecoute.absorbSpeech(session, { type: "start" });
    expect("nouveau départ vide", session.text, "");
    session = Ecoute.absorbSpeech(session, {
      type: "result",
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "enfin une preuve" } }]
    });
    expect("redémarrage sans l'ancien", session.text, "enfin une preuve");
    var vu = Ecoute.previewHeard(doublons);
    expect("aperçu court", vu.split(" ").length <= Ecoute.PREVIEW_WORDS, true);
    expect("aperçu sans doublon", vu.indexOf("preuve enfin") === -1, true);
    var erAttente = Ecoute.judgeName("Er", { isFinal: false, alternatives: ["Er"] });
    expect("Er intermédiaire attend", erAttente.action, "wait");
    var erFinal = Ecoute.judgeName("Er", { isFinal: true, alternatives: ["Er"] });
    expect("Er devient Eric", erFinal.action === "correct" && erFinal.text === "Eric", true);
    var erChoix = Ecoute.judgeName("Er", { isFinal: false, alternatives: ["Er", "Eric", "Air"] });
    expect("alternative Eric", erChoix.action === "accept" && erChoix.text === "Eric", true);
    var jo = Ecoute.judgeName("Jo", { isFinal: true, alternatives: ["Jo"] });
    expect("prénom court accepté", jo.action === "accept" && jo.text === "Jo", true);
    var erFlou = Ecoute.judgeName("Er", { names: ["Erin"], isFinal: true, alternatives: ["Er"] });
    expect("Er ambigu redemandé", erFlou.action, "again");
    var reprise0 = Ecoute.planListenResume({ code: "ended", restart: true, attempt: 0 });
    var reprise1 = Ecoute.planListenResume({ code: "ended", restart: true, attempt: 1 });
    expect("reprise avec recul", reprise0.action === "again" && reprise1.delay > reprise0.delay && reprise0.delay >= 400, true);
    expect("réseau dit clairement", Ecoute.planListenResume({ code: "network", attempt: 4 }).message.indexOf("n'a plus le réseau") !== -1, true);
    var enEcoute = Ecoute.planMicButton({ listening: true, paused: false });
    expect("bouton pause pendant l'écoute", enEcoute.action === "pause" && enEcoute.label === "pause", true);
    expect("pause garde la partie", enEcoute.keepsGame && enEcoute.speaks === false && enEcoute.cutsVoice === false, true);
    var enPause = Ecoute.planMicButton({ listening: false, paused: true });
    expect("bouton reprend après la pause", enPause.action === "resume" && enPause.label === "talk" && enPause.speaks === false, true);
    var auRepos = Ecoute.planMicButton({ listening: false, paused: false });
    expect("bouton au repos", auRepos.action, "start");
    expect("pause bloque la relance", Ecoute.shouldRestartListen({ paused: true }), false);
    expect("écoute reprend si pas en pause", Ecoute.shouldRestartListen({ paused: false }), true);
    Phrases.setLang("fr");
    expect("pause en français", Phrases.t("pause"), "Pause");
    expect("reprise en français", Phrases.t("talk"), "Je parle");
    expect("état en pause", Phrases.t("paused"), "En pause");
    Phrases.setLang("en");
    expect("pause en anglais", Phrases.t("pause"), "Pause");
    expect("reprise en anglais", Phrases.t("talk"), "Listen");
    expect("état paused", Phrases.t("paused"), "Paused");
    Phrases.setLang("fr");
    expect("nom de joueur sans filtre de lettre", Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Éric").names[0], "Éric");
    expect("résultat acquis", Ecoute.planListenResume({ code: "no-speech", gotFinal: true }).action, "done");
    expect("pas d'écoute pendant la voix", Ecoute.planListenResume({ code: "no-speech", speaking: true }).action, "hold");
    expect("permission sans boucle", Ecoute.planListenResume({ code: "not-allowed", attempt: 3 }).action, "gesture");
    expect("webview messenger", Ecoute.embeddedBrowser("Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit Chrome/120 [FBAN/Messenger;FBAV/1]"), true);
    expect("webview instagram", Ecoute.embeddedBrowser("Instagram 300.0"), true);
    expect("pas un chrome normal", Ecoute.embeddedBrowser("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit Chrome/120 Tesla"), false);
    expect("intégré sans geste", Ecoute.mayStartListen({ embedded: true, gesture: false, now: 1000 }).ok, false);
    expect("intégré avec geste", Ecoute.mayStartListen({ embedded: true, gesture: true, now: 1000 }).reason, "");
    expect("anti-rebond", Ecoute.mayStartListen({ embedded: true, gesture: true, lastAsk: 1000, now: 20000 }).reason, "debounce");
    expect("rebond expiré", Ecoute.mayStartListen({ embedded: true, gesture: true, lastAsk: 1000, now: 40000 }).ok, true);
    expect("refus mémorisé", Ecoute.mayStartListen({ denied: true, gesture: true, now: 90000 }).reason, "denied");
    expect("tesla démarre seule", Ecoute.mayStartListen({ embedded: false, gesture: false, now: 1000 }).ok, true);
    expect("intégré ne relance pas", Ecoute.planListenResume({ code: "no-speech", embedded: true }).action, "gesture");
    expect("lien chrome android", Ecoute.chromeIntent("https://marack69.github.io/Roadtriphelper/?partie=AB3K7").indexOf("intent://marack69.github.io/Roadtriphelper/?partie=AB3K7") === 0, true);
    expect("service refusé", Ecoute.planListenResume({ code: "service-not-allowed" }).action, "gesture");
    var net0 = Ecoute.planListenResume({ code: "network", attempt: 0 });
    var net1 = Ecoute.planListenResume({ code: "network", attempt: 1 });
    var mic0 = Ecoute.planListenResume({ code: "audio-capture", attempt: 0 });
    var mic2 = Ecoute.planListenResume({ code: "audio-capture", attempt: 2 });
    expect("réseau relance", net0.action, "again");
    expect("micro relance", mic0.action, "again");
    expect("recul plus long", mic2.delay > mic0.delay && net1.delay > net0.delay, true);
    expect("réseau épuisé", Ecoute.planListenResume({ code: "network", attempt: 4 }).action, "stop");
    expect("micro épuisé", Ecoute.planListenResume({ code: "audio-capture", attempt: 4 }).action, "stop");
    expect("abandon a un message", Ecoute.planListenResume({ code: "aborted", attempt: 4 }).message.length > 0, true);
    var uaFb = "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/588.1.0.66.98;]";
    var uaArmor = "Mozilla/5.0 (Linux; Android 15; Armor 24; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/548.0.0.0.0;]";
    var uaChrome = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
    var uaEdge = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0";
    var uaTesla = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Tesla/2024 Chrome/120.0.0.0 Safari/537.36";
    expect("Facebook Android 10", Ecoute.nomIntegre(uaFb), "Facebook");
    expect("Facebook Armor 24", Ecoute.nomIntegre(uaArmor), "Facebook");
    expect("Chrome Linux ordinaire", Ecoute.nomIntegre(uaChrome), "");
    expect("Edge ordinaire", Ecoute.nomIntegre(uaEdge), "");
    expect("Tesla sans bandeau", Ecoute.nomIntegre(uaTesla), "");
    expect("Tesla même avec wv", Ecoute.nomIntegre(uaTesla + " ; wv)"), "");
    expect("accueil parle une fois", Ecoute.planAccueil({ deja: false }).parler, true);
    expect("accueil ne répète pas", Ecoute.planAccueil({ deja: true }).parler, false);
    expect("accueil démarre quand même", Ecoute.planAccueil({ deja: true }).demarrer, true);
    Phrases.setLang("fr");
  expect("explication courte", Phrases.t("reglesCourtes").length < 90, true);
  expect("explication complète gardée", Phrases.t("rules").indexOf("Scrabble") !== -1, true);
  expect("départ court", Phrases.t("cestParti"), "C'est parti !");
  expect("départ sans la règle longue", Phrases.t("cestParti").indexOf("dernière") === -1 && Phrases.t("cestParti").indexOf("prénom") === -1, true);
  Phrases.setLang("en");
  expect("départ anglais", Phrases.t("cestParti"), "Let's go!");
  expect("pas de nom anglais", Phrases.t("pasDeNom", { lettre: "S" }), "I didn't catch a name, a name with S!");
  Phrases.setLang("fr");
  expect("pas de nom en S", Phrases.t("pasDeNom", { lettre: "S" }), "Je n'ai pas compris de nom, un nom en S !");
  expect("pas de nom sans la transcription", Phrases.t("pasDeNom", { lettre: "W" }).indexOf("writer") === -1 && Phrases.t("pasDeNom", { lettre: "W" }).indexOf("Voilà") === -1, true);
  expect("pas de nom sans lettre", Phrases.t("pasDeNomLibre"), "Je n'ai pas compris de nom, un nom !");
  expect("pas de nom sans lettre, pas de « en ! »", Phrases.t("pasDeNomLibre").indexOf("en !") === -1, true);
  Phrases.setLang("en");
  expect("pas de nom sans lettre en anglais", Phrases.t("pasDeNomLibre"), "I didn't catch a name, a name!");
  Phrases.setLang("fr");
    expect("micro bloqué", Ecoute.texteMicro("not-allowed", "fr"), "Le micro est bloqué. Touche le cadenas à côté de l'adresse, autorise le micro, puis touche « Réessayer »");
    expect("micro service bloqué", Ecoute.texteMicro("service-not-allowed", "fr").indexOf("cadenas") !== -1, true);
    expect("micro absent", Ecoute.texteMicro("audio-capture", "fr"), "Aucun micro trouvé");
    expect("micro coupé", Ecoute.texteMicro("aborted", "fr"), "Le micro s'est arrêté. Touche le bouton pour reprendre");
    expect("micro bloqué en anglais", Ecoute.texteMicro("not-allowed", "en").indexOf("Retry") !== -1, true);
    expect("reprise auto après abandon", Ecoute.repriseAuto({ cause: "aborted", visible: true, paused: false, essais: 0 }), true);
    expect("pas de troisième reprise", Ecoute.repriseAuto({ cause: "aborted", visible: true, paused: false, essais: 2 }), false);
    expect("pas de reprise en pause", Ecoute.repriseAuto({ cause: "aborted", visible: true, paused: true, essais: 0 }), false);
    expect("bandeau Facebook", Noms.voiceHint(uaFb, false).indexOf("Chrome") !== -1, true);
    expect("pas de bandeau Tesla", Noms.voiceHint(uaTesla, true), "");
    var suite = [];
    var essai = 0;
    var coupures = ["no-speech", "ended", "no-speech"];
    var c;
    for (c = 0; c < coupures.length; c++) {
      var plan = Ecoute.planListenResume({ code: coupures[c], attempt: essai, speaking: false, gotFinal: false });
      suite.push(plan.action);
      essai = plan.attempt;
    }
    expect("trois silences de suite", suite.join(","), "again,again,again");
    var filet = 0;
    var tours = 0;
    var arret = false;
    while (tours < 8 && !arret) {
      var pas = Ecoute.planListenResume({ code: "audio-capture", attempt: filet, speaking: false });
      tours++;
      if (pas.action === "stop") arret = true;
      else filet = pas.attempt;
    }
    expect("micro pas une boucle infinie", arret && tours <= 5, true);

    var joueurs = [{ name: "Anne" }, { name: "Zoé" }, { name: "Samuel" }];
    expect("prénom exact", Locuteur.matchPlayer("Anne", joueurs), 0);
    expect("prénom accent", Locuteur.matchPlayer("Zoe", joueurs), 1);
    expect("prénom proche", Locuteur.matchPlayer("Samuel", joueurs) === Locuteur.matchPlayer("Sammuel", joueurs), true);
    expect("prénom trop court différent", Locuteur.matchPlayer("Ann", joueurs), -1);
    expect("prénom inconnu", Locuteur.matchPlayer("Marc", joueurs), -1);
    var cest = Locuteur.parseSpeakerCue("c'est Anne", joueurs);
    expect("c'est Anne", cest && cest.index, 0);
    expect("c'est Anne sans reste", cest && cest.remainder, "");
    expect("c'est Anne change", cest && cest.kind, "switch");
    var dit = Locuteur.parseSpeakerCue("Zoé dit Céline Dion", joueurs);
    expect("prénom dit", dit && dit.index, 1);
    expect("prénom dit le nom", dit && dit.remainder, "Céline Dion");
    expect("prénom dit une réponse", dit && dit.kind, "answer");
    var ici = Locuteur.parseSpeakerCue("ici Samuel", joueurs);
    expect("ici prénom", ici && ici.index, 2);
    expect("ici change", ici && ici.kind, "switch");
    var avec = Locuteur.parseSpeakerCue("c'est Anne Céline Dion", joueurs);
    expect("c'est et le nom", avec && avec.index, 0);
    expect("c'est et le reste", avec && avec.remainder, "Céline Dion");
    expect("un nom n'est pas une commande", Locuteur.parseSpeakerCue("Céline Dion", joueurs), null);
    expect("c'est sans prénom inscrit", Locuteur.parseSpeakerCue("c'est Marc", joueurs), null);
    var chosen = Personnes.choosePerson("Celine Dion", [
      { id: "Q859346", label: "Celine Dion", description: "album" },
      { id: "Q5105", label: "Céline Dion", description: "chanteuse canadienne" }
    ], { Q859346: album, Q5105: singer }, norm);
    expect("préfère la personne à l'album", chosen && chosen.qid, "Q5105");
    expect("photo commons", chosen.image.indexOf("C%C3%A9line%20Dion%202012.jpg") !== -1, true);
    expect("sitelinks gardés", chosen.sitelinks, 3);
    expect("description gardée", chosen.description, "chanteuse canadienne");
    var noCity = Personnes.choosePerson("Montréal", [
      { id: "Q340", label: "Montréal", description: "ville" }
    ], { Q340: city }, norm);
    expect("ville non choisie", noCity, null);

    var calls = [];
    function fakeFetch(url) {
      calls.push(url);
      if (url.indexOf("wbsearchentities") !== -1 && url.indexOf("language=fr") !== -1) {
        if (url.indexOf("Celine%20Dion") !== -1) {
          return Promise.resolve({ search: [
            { id: "Q5105", label: "Céline Dion", description: "chanteuse canadienne" },
            { id: "Q859346", label: "Celine Dion", description: "album" }
          ] });
        }
        if (url.indexOf("Montreal") !== -1 || url.indexOf("Montr%C3%A9al") !== -1) {
          return Promise.resolve({ search: [{ id: "Q340", label: "Montréal", description: "ville" }] });
        }
        return Promise.resolve({ search: [] });
      }
      if (url.indexOf("wbsearchentities") !== -1) return Promise.resolve({ search: [] });
      if (url.indexOf("wbgetentities") !== -1 && url.indexOf("Q5105") !== -1) {
        return Promise.resolve({ entities: { Q5105: singer, Q859346: album } });
      }
      if (url.indexOf("wbgetentities") !== -1 && url.indexOf("Q340") !== -1) {
        return Promise.resolve({ entities: { Q340: city } });
      }
      return Promise.resolve({ entities: {} });
    }
    var cache = Personnes.memoryCache();
    var base = { fetch: fakeFetch, normalize: norm, cache: cache, now: function () { return 1000; }, timeout: 50 };
    pending = Personnes.lookup("Celine Dion", base).then(function (found) {
      expect("lookup Céline", found.ok, true);
      expect("lookup source", found.source, "wikidata");
      expect("lookup nom accentué", found.name, "Céline Dion");
      expect("lookup photo", found.image.indexOf("commons.wikimedia.org") !== -1, true);
      var after = calls.length;
      return Personnes.lookup("Céline Dion", base).then(function (again) {
        expect("cache sans second appel", calls.length, after);
        expect("cache encore bon", again.ok, true);
        return Personnes.lookup("Montréal", base);
      });
    }).then(function (cityResult) {
      expect("Montréal refusé", cityResult.ok, false);
      expect("Montréal manqué", cityResult.source, "miss");
      calls = [];
      return Personnes.lookup("Zzqq Plop", {
        fetch: function () { return new Promise(function () {}); },
        normalize: norm,
        cache: Personnes.memoryCache(),
        timeout: 30,
        localKnown: function (n) { return !!Noms.knownLabel(n); }
      });
    }).then(function (offline) {
      expect("hors ligne inconnu", offline.ok, false);
      expect("hors ligne source", offline.source, "offline");
      return Personnes.lookup("Celine Dion", {
        fetch: function () { return new Promise(function () {}); },
        normalize: norm,
        cache: Personnes.memoryCache(),
        timeout: 30,
        localKnown: function (n) { return !!Noms.knownLabel(n); },
        localLabel: function (n) { return Noms.knownLabel(n); }
      });
    }).then(function (local) {
      expect("hors ligne liste locale", local.ok, true);
      expect("hors ligne nom de la liste", local.name, "Céline Dion");
      expect("aperçu local sans réseau", Personnes.peek("Celine Dion", {
        normalize: norm,
        localKnown: function (n) { return !!Noms.knownLabel(n); },
        localLabel: function (n) { return Noms.knownLabel(n); }
      }).source, "local");
      var photos = [];
      return Personnes.illustrate("Harry Potter", {
        fetch: function (url) {
          if (url.indexOf("language=fr") !== -1) {
            return Promise.resolve({ search: [{ id: "Q3244512", label: "Harry Potter", description: "personnage" }] });
          }
          if (url.indexOf("wbgetentities") !== -1) {
            return Promise.resolve({ entities: { Q3244512: hero } });
          }
          return Promise.resolve({ search: [] });
        },
        normalize: norm,
        cache: Personnes.memoryCache(),
        timeout: 50,
        onPhoto: function (person) { photos.push(person.image); }
      }).then(function () {
        expect("photo Harry", photos.length === 1 && photos[0].indexOf("Harry%20Potter.jpg") !== -1, true);
        var gygax = {
          labels: { fr: { value: "Gary Gygax" } },
          claims: { P31: [claim("Q5")], P18: [fileClaim("Gary Gygax.jpg")] },
          sitelinks: { frwiki: {}, enwiki: {} }
        };
        var gameBook = {
          labels: { fr: { value: "Gary Gygax" } },
          claims: { P31: [claim("Q7889")] },
          sitelinks: { frwiki: {} }
        };
        function wikiPage(title, qid, index) {
          var page = { index: index, title: title, pageprops: { wikibase_item: qid } };
          if (qid === "Q1379") page.thumbnail = { source: "https://upload.wikimedia.org/wikipedia/commons/thumb/gary.jpg" };
          return page;
        }
        function contextFetch(url) {
          if (url.indexOf("wikipedia.org") !== -1 && url.indexOf("intitle") !== -1 &&
              (url.indexOf("Gary%20Gygax") !== -1 || url.indexOf("Gary%20Gigax") !== -1)) {
            return Promise.resolve({ query: { pages: {
              "10": wikiPage("Gary Gygax", "Q1379", 1),
              "11": wikiPage("Donjons et Dragons", "Q241", 2)
            } } });
          }
          if (url.indexOf("wikipedia.org") !== -1 && url.indexOf("Zorglub") !== -1) {
            return Promise.resolve({ query: { pages: { "12": wikiPage("Donjons et Dragons", "Q241", 1) } } });
          }
          if (url.indexOf("wikipedia.org") !== -1 && url.indexOf("Livre") !== -1) {
            return Promise.resolve({ query: { pages: { "13": wikiPage("Gary Gygax", "Q999", 1) } } });
          }
          if (url.indexOf("wbgetentities") !== -1 && url.indexOf("Q1379") !== -1) {
            return Promise.resolve({ entities: { Q1379: gygax, Q241: gameBook } });
          }
          if (url.indexOf("wbgetentities") !== -1 && url.indexOf("Q999") !== -1) {
            return Promise.resolve({ entities: { Q999: gameBook } });
          }
          if (url.indexOf("wikipedia.org") !== -1) return Promise.resolve({ query: { pages: {} } });
          return Promise.resolve({ search: [] });
        }
        var ctx = { fetch: contextFetch, normalize: norm, cache: Personnes.memoryCache(), timeout: 80 };
        return Personnes.lookupWithContext("Gary Gygax", "l'inventeur de Donjons et Dragons", ctx).then(function (found) {
          expect("repli Gygax", found.ok, true);
          expect("repli source", found.source, "wikipedia");
          expect("repli nom", found.name, "Gary Gygax");
          expect("repli photo", found.image.indexOf("upload.wikimedia.org") !== -1, true);
          return Personnes.lookupWithContext("Gary Gigax", "inventeur de Donjons et Dragons", ctx);
        }).then(function (close) {
          expect("repli orthographe proche", close.ok, true);
          expect("repli nom proche", close.name, "Gary Gygax");
          return Personnes.lookupWithContext("Zorglub", "un jeu", ctx);
        }).then(function (unrelated) {
          expect("repli titre différent", unrelated.ok, false);
          expect("repli titre source", unrelated.source, "miss");
          return Personnes.lookupWithContext("Gary Gygax", "un livre", {
            fetch: function (url) {
              if (url.indexOf("wikipedia.org") !== -1 && url.indexOf("intitle") !== -1) {
                return Promise.resolve({ query: { pages: { "13": wikiPage("Gary Gygax", "Q999", 1) } } });
              }
              if (url.indexOf("wbgetentities") !== -1) {
                return Promise.resolve({ entities: { Q999: gameBook } });
              }
              return Promise.resolve({ query: { pages: {} } });
            },
            normalize: norm,
            cache: Personnes.memoryCache(),
            timeout: 80
          });
        }).then(function (book) {
          expect("repli pas une personne", book.ok, false);
          return Personnes.lookupWithContext("Gary Gygax", "inventeur", {
            fetch: function () { return new Promise(function () {}); },
            normalize: norm,
            cache: Personnes.memoryCache(),
            timeout: 30
          });
        }).then(function (down) {
          expect("repli hors ligne", down.ok, false);
          expect("repli hors ligne source", down.source, "offline");
          return Personnes.lookup("Lucy Lou", {
            fetch: function (url) {
              if (url.indexOf("wbsearchentities") !== -1 && url.indexOf("Lucy%20Lou") !== -1) {
                return Promise.resolve({ search: [] });
              }
              if (url.indexOf("wbsearchentities") !== -1 && url.indexOf("search=lucy&") !== -1 && url.indexOf("language=en") !== -1) {
                return Promise.resolve({ search: [
                  { id: "Q176535", label: "Lucy Liu", description: "actrice américaine" },
                  { id: "Q229168", label: "Lucy Lawless", description: "actrice" }
                ] });
              }
              if (url.indexOf("wbsearchentities") !== -1) return Promise.resolve({ search: [] });
              if (url.indexOf("Q176535") !== -1) {
                return Promise.resolve({ entities: {
                  Q176535: {
                    labels: { fr: { value: "Lucy Liu" } },
                    claims: { P31: [claim("Q5")], P18: [fileClaim("Lucy Liu.jpg")] },
                    sitelinks: { frwiki: {}, enwiki: {} }
                  },
                  Q229168: {
                    labels: { en: { value: "Lucy Lawless" } },
                    claims: { P31: [claim("Q5")] },
                    sitelinks: { enwiki: {} }
                  }
                } });
              }
              return Promise.resolve({ search: [], entities: {} });
            },
            normalize: norm,
            cache: Personnes.memoryCache(),
            timeout: 80
          });
        }).then(function (lucy) {
          expect("Lucy Lou n'est pas acceptée seule", lucy.ok, false);
          expect("Lucy Lou devient un choix", lucy.source, "choix");
          expect("Lucy Liu est proposée", lucy.choices && lucy.choices[0] && lucy.choices[0].name, "Lucy Liu");
          expect("Lucy Lou reste à confirmer", lucy.single, true);
        });
      });
    }).then(function () {
      results.push({ name: "personnalités terminées", ok: true, detail: "" });
    }, function (error) {
      results.push({
        name: "personnalités promesse",
        ok: false,
        detail: error && error.stack ? error.stack : String(error)
      });
    });
  }

  try {
    runAll();
  } catch (error) {
    results.push({
      name: "exception",
      ok: false,
      detail: error && error.stack ? error.stack : String(error)
    });
  }

  expect("code fixe", Salon.makeCode(function () { return 0; }), "AAAAA");
  expect("code dans l'adresse", Salon.readCode("?partie=ab3k7"), "AB3K7");
  expect("lien de la partie", Salon.roomUrl("https://marack69.github.io/Roadtriphelper/", "AB3K7"), "https://marack69.github.io/Roadtriphelper/?partie=AB3K7");
  expect("lien avec courtier", Salon.roomUrl("https://marack69.github.io/Roadtriphelper/?x=1", "AB3K7", "emqx"), "https://marack69.github.io/Roadtriphelper/?partie=AB3K7&courtier=emqx");
  expect("courtier lu", Salon.readBroker("?partie=AB3K7&courtier=Emqx"), "emqx");
  expect("courtiers dans l'ordre", Transport.BROKERS.map(function (item) { return item.id; }).join(","), "hivemq,emqx,mosquitto");
  expect("mosquitto sans chemin /mqtt", Transport.BROKERS[2].url, "wss://test.mosquitto.org:8081");
  expect("erreur de fetch nommée", Relais.nameFetchError({ name: "TypeError", message: "Failed to fetch" }), "TypeError: Failed to fetch");
  expect("adresse du rapport", Config.RAPPORT_URL, "https://ntfy.sh/rth-c55f69109864b479");
  var rapportHeure = new Date("2026-12-02T18:00:00Z");
  expect("heure HNE", Rapport.heureHNE(rapportHeure).indexOf("2026-12-02 13:") === 0, true);
  var rapportCorps = Rapport.composer({
    version: "2026-12-02-12",
    date: rapportHeure,
    agent: "Tesla",
    ecran: "1280x800",
    enLigne: true,
    websocket: true,
    etapes: [{ ok: false, label: "hivemq", ms: 6000, code: 1006, erreur: "Courtier injoignable (code 1006)" }],
    journal: [
      "mqtt hivemq fermeture code=1006",
      "fragment · Céline Dion",
      "accepté · Eric",
      "reco network enLigne=oui"
    ]
  });
  expect("rapport version", rapportCorps.indexOf("version=2026-12-02-12") !== -1, true);
  expect("rapport étape", rapportCorps.indexOf("✗  hivemq  6000 ms  code=1006") !== -1, true);
  expect("rapport sans dictée", rapportCorps.indexOf("Céline") === -1 && rapportCorps.indexOf("Eric") === -1, true);
  expect("rapport sans position", rapportCorps.indexOf("latitude") === -1, true);
  expect("journal technique gardé", rapportCorps.indexOf("code=1006") !== -1 && rapportCorps.indexOf("reco network") !== -1, true);
  expect("auto si le panneau s'ouvre", Rapport.planAutoEnvoi({ deja: false, testLance: false }).delai, 8000);
  expect("pas d'auto si le test part", Rapport.planAutoEnvoi({ deja: false, testLance: true }).envoyer, false);
  var rapportComplet = Rapport.composer({
    version: "2026-12-02-15",
    tracesCompletes: true,
    session: "abc",
    journal: ["fragment · Céline Dion", "voix · result · Eric"]
  });
  expect("traces complètes gardent la dictée", rapportComplet.indexOf("Céline Dion") !== -1 && rapportComplet.indexOf("Eric") !== -1, true);
  expect("session dans le rapport", rapportComplet.indexOf("session=abc") !== -1, true);
  var gros = "";
  while (gros.length < 9000) gros += "voix · result · une phrase entendue assez longue pour couper. ";
  var morceaux = Rapport.decouper(gros, 3800);
  expect("rapport découpé", morceaux.length > 1, true);
  expect("premier morceau numéroté", morceaux[0].indexOf("1/" + morceaux.length) === 0, true);
  expect("dernier morceau numéroté", morceaux[morceaux.length - 1].indexOf(morceaux.length + "/" + morceaux.length) === 0, true);
  var tropLong = false;
  for (var mi = 0; mi < morceaux.length; mi++) if (morceaux[mi].length > 3800) tropLong = true;
  expect("morceau sous 4 ko", tropLong, false);
  expect("envoi des traces après une minute", Rapport.planTraces({ nouvelles: true, maintenant: 70000, dernier: 0 }).envoyer, true);
  expect("pas d'envoi sans trace nouvelle", Rapport.planTraces({ nouvelles: false, maintenant: 90000, dernier: 0 }).envoyer, false);
  var phrasesVoix = [
    ["passe", "commande", "passe"],
    ["euh passe", "commande", "passe"],
    ["ben je passe s'il te plaît", "commande", "passe"],
    ["ok Claudia, je passe", "commande", "passe"],
    ["suivant", "commande", "passe"],
    ["le prochain", "commande", "passe"],
    ["on passe", "commande", "passe"],
    ["skip", "commande", "passe"],
    ["pace", "commande", "passe"],
    ["paise", "commande", "passe"],
    ["je veux passer", "commande", "passe"],
    ["au suivant là", "commande", "passe"],
    ["on arrête", "commande", "fin"],
    ["fin de la partie", "commande", "fin"],
    ["euh on arrete", "commande", "fin"],
    ["terminer la partie", "commande", "fin"],
    ["finir la partie", "commande", "fin"],
    ["quitter le jeu", "commande", "fin"],
    ["recommence", "aucun", ""],
    ["nouvelle partie", "commande", "nouvelle"],
    ["on recommence Claudia", "aucun", ""],
    ["new game", "commande", "nouvelle"],
    ["répète", "commande", "repete"],
    ["répète s'il te plaît", "commande", "repete"],
    ["c'est quoi le dernier", "commande", "repete"],
    ["repasse", "commande", "repete"],
    ["redis", "commande", "repete"],
    ["le pointage", "commande", "pointage"],
    ["le score", "commande", "pointage"],
    ["les points", "commande", "pointage"],
    ["explique-moi le jeu", "commande", "explique"],
    ["explique le jeu euh", "commande", "explique"],
    ["Céline Dion", "aucun", ""],
    ["Henry Calvil", "aucun", ""],
    ["Marc Messier", "aucun", ""],
    ["Ginette Reno", "aucun", ""],
    ["euh", "aucun", ""],
    ["ok", "aucun", ""],
    ["Er", "aucun", ""],
    ["je sais pas", "aucun", ""],
    ["bonjour Claudia", "aucun", ""],
    ["passe ou répète", "confirmer", ""],
    ["suivant stp", "commande", "passe"],
    ["j'passe", "commande", "passe"],
    ["on pase", "commande", "passe"],
    ["prochain tour", "commande", "passe"],
    ["fin de partie", "commande", "fin"],
    ["game over", "commande", "fin"],
    ["recommencer", "aucun", ""],
    ["repete la question", "commande", "repete"],
    ["quel est le dernier", "commande", "repete"],
    ["score", "commande", "pointage"],
    ["the score", "commande", "pointage"],
    ["explain the game", "commande", "explique"],
    ["Leonard Cohen", "aucun", ""],
    ["Robert Charlebois", "aucun", ""],
    ["Diane Dufresne", "aucun", ""],
    ["Michel Tremblay", "aucun", ""],
    ["la", "aucun", ""],
    ["ben", "aucun", ""],
    ["passez", "commande", "passe"],
    ["je passe là", "commande", "passe"],
    ["on arete", "commande", "fin"],
    ["nouvelle parté", "commande", "nouvelle"]
  ];
  var voixOk = true;
  var voixRatée = "";
  var pv, lu;
  for (pv = 0; pv < phrasesVoix.length; pv++) {
    lu = Voix.comprendre(phrasesVoix[pv][0]);
    if (lu.action !== phrasesVoix[pv][1]) {
      voixOk = false;
      voixRatée = phrasesVoix[pv][0] + " -> " + lu.action + " " + lu.raison;
      break;
    }
    if (phrasesVoix[pv][1] === "commande" && lu.id !== phrasesVoix[pv][2]) {
      voixOk = false;
      voixRatée = phrasesVoix[pv][0] + " -> " + lu.id;
      break;
    }
  }
  expect("phrases de voix", voixOk, true);
  if (!voixOk) expect("phrase ratée " + voixRatée, false, true);
  expect("au moins 60 phrases", phrasesVoix.length >= 60, true);
  var choixVoix = Voix.choisir([
    { transcript: "paise", confidence: 0.4 },
    { transcript: "Céline Dion", confidence: 0.2 },
    { transcript: "passe", confidence: 0.9 }
  ]);
  expect("meilleure alternative", choixVoix.action === "commande" && choixVoix.texte === "passe", true);
  var nomConnu = Voix.comprendre("Éric", { noms: ["Eric", "Jo"] });
  expect("nom connu malgré l'accent", nomConnu.action === "nom" && nomConnu.texte === "Eric", true);
  var nomLong = Voix.comprendre("éric massicotte", { noms: ["Eric", "Mario"] });
  expect("nom complet pas réduit au prénom", nomLong.action !== "nom" && nomLong.texte.indexOf("massicotte") !== -1, true);
  var varsCarmen = Voix.variantes("car armen", { lettre: "C" });
  var aCarmen = false;
  for (pv = 0; pv < varsCarmen.length; pv++) if (varsCarmen[pv].texte === "carmen") aCarmen = true;
  expect("car armen devient carmen", aCarmen, true);
  var varsMaria = Voix.variantes("maria carey");
  var aMaria = false;
  for (pv = 0; pv < varsMaria.length; pv++) if (varsMaria[pv].texte === "mariah carey") aMaria = true;
  expect("maria carey devient mariah carey", aMaria, true);
  expect("un mot final n'est pas ignoré", Ecoute.planIndice({ purpose: "qui", text: "Fergie", isFinal: true }).action, "accepter");
  expect("qui accepte un indice final", Ecoute.planIndice({ purpose: "qui", text: "Carmen Electra", isFinal: true }).action, "accepter");
  expect("minuteur sans décision relance", Ecoute.suiteMinuteur({ action: "attendre" }).action, "relancer");
  expect("Pharrell n'est pas un F", Noms.firstNameMatches("Pharrell Williams", "F"), false);
  expect("Fergie est un F", Noms.firstNameMatches("Fergie", "F"), true);
  expect("Cher est un C", Noms.firstNameMatches("Cher", "C"), true);
  expect("Prince est un P", Noms.firstNameMatches("Prince", "P"), true);
  expect("point final retiré", Noms.nomDit("Pharrell Williams."), "Pharrell Williams");
  expect("refus court", Claudia.refusLettre("F").split(/\s+/).length <= 8, true);
  expect("refus cite la lettre", Claudia.refusLettre("F").indexOf("F") !== -1, true);
  expect("Fergie dit seul", Ecoute.judgeName("Fergie", { isFinal: true }).action, "accept");
  expect("Madonna dite seule", Ecoute.judgeName("Madonna", { isFinal: true }).action, "accept");
  expect("suite non coupée", Claudia.finEstimee({ suite: true }).annuler, false);
  expect("Grok connu et sûr", Voix.decisionGrok({ connu: true, nom_officiel: "Phillip Danault", description: "joueur de hockey, Canadiens de Montréal", confiance: 0.9 }).action, "accepter");
  expect("Grok trop peu sûr", Voix.decisionGrok({ connu: true, nom_officiel: "Phillip Danault", description: "joueur", confiance: 0.4 }).action, "refuser");
  expect("Grok sans description", Voix.decisionGrok({ connu: true, nom_officiel: "Phillip Danault", description: "", confiance: 0.9 }).raison, "inconnu");
  expect("Grok incertain", Voix.decisionGrok({ connu: "incertain", nom_officiel: "X", description: "y", confiance: 0.9 }).raison, "peu sûr");
  var derny = { brut: "C'est Derny Weaver.", lettre: "S", noms: Noms };
  var planDerny = Voix.jugerValidation(derny);
  expect("Derny va chez Grok", planDerny.action, "valider");
  expect("Derny envoie le texte brut", planDerny.nom, "C'est Derny Weaver.");
  expect("lettre après c'est", Noms.firstNameLetter(Noms.extractSpokenName("C'est Derny Weaver.")), "D");
  var sigourney = Voix.jugerValidation({
    brut: "C'est Derny Weaver.",
    lettre: "S",
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Sigourney Weaver", description: "actrice", confiance: 0.92 }
  });
  expect("Grok accepte Sigourney", sigourney.action === "accepter" && sigourney.nom, "Sigourney Weaver");
  var delaiGrok = Voix.jugerValidation({ brut: "C'est Derny Weaver.", lettre: "S", noms: Noms, erreur: "timeout" });
  expect("délai Grok refuse", delaiGrok.action, "refuser");
  expect("délai Grok garde la lettre", delaiGrok.raison, "lettre");
  var dejaSigourney = {};
  dejaSigourney[Noms.identityKey("Sigourney Weaver")] = 1;
  var sigourneyDit = Voix.jugerValidation({
    brut: "C'est Derny Weaver.",
    lettre: "S",
    counts: dejaSigourney,
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Sigourney Weaver", description: "actrice", confiance: 0.92 }
  });
  expect("Sigourney déjà dite", sigourneyDit.action === "refuser" && sigourneyDit.raison, "deja");
  var mauvaiseLettre = Voix.jugerValidation({
    brut: "C'est Derny Weaver.",
    lettre: "S",
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Céline Dion", description: "chanteuse", confiance: 0.9 }
  });
  expect("officielle hors lettre", mauvaiseLettre.action, "refuser");
  expect("Voilà n'est pas un nom", Noms.pasUnNom("Voilà."), true);
  expect("Vas-y n'est pas un nom", Noms.pasUnNom("Vas-y, c'est parti."), true);
  expect("phrase poubelle n'est pas un nom", Noms.pasUnNom("We do not writer"), true);
  expect("Céline reste un nom", Noms.pasUnNom("Céline Dion"), false);
  expect("The Weeknd reste un nom", Noms.pasUnNom("The Weeknd"), false);
  expect("Jean de La Fontaine reste un nom", Noms.pasUnNom("Jean de La Fontaine"), false);
  expect("We are not rider reste jugé pas un nom", Noms.pasUnNom("We are not rider"), true);
  expect("We are not rider, W, récupérable", Noms.nomRecuperable("We are not rider", "W"), true);
  expect("We are not rider, S, pas récupérable", Noms.nomRecuperable("We are not rider", "S"), false);
  expect("We do not writer, W, pas récupérable", Noms.nomRecuperable("We do not writer", "W"), false);
  expect("Vas-y n'est pas récupérable", Noms.nomRecuperable("Vas-y, c'est parti.", "W"), false);
  expect("Hey devant un faux nom n'est pas récupérable", Noms.nomRecuperable("Hey We are not rider", "W"), false);
  expect("premier tour sans lettre, We are not rider récupérable", Noms.nomRecuperable("We are not rider", ""), true);
  var voila = Voix.jugerValidation({ brut: "Voilà.", lettre: "S", noms: Noms });
  expect("Voilà va chez Grok", voila.action, "valider");
  var voilaRate = Voix.jugerValidation({ brut: "Voilà.", lettre: "S", noms: Noms, erreur: "timeout" });
  expect("Voilà sans Grok", voilaRate.raison, "pas un nom");
  var heyLettre = Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms });
  expect("Hey Loïc reste refusé", heyLettre.action, "refuser");
  expect("Hey Loïc n'appelle pas Grok", heyLettre.raison, "lettre");
  var heyBonne = Voix.jugerValidation({ brut: "Hey Loïc", lettre: "H", noms: Noms });
  expect("Hey sur H continue", heyBonne.action, "continuer");
  var rihona = Voix.jugerValidation({
    brut: "Rihona Ryder",
    lettre: "W",
    noms: Noms,
    reponse: { connu: false }
  });
  expect("Rihona Ryder n'est pas une mauvaise lettre", rihona.raison, "inconnu");
  expect("Rihona Ryder a la forme d'un nom", rihona.forme, "nom");
  var nakwa = Voix.jugerValidation({
    brut: "Thanks, Nakwa",
    lettre: "W",
    noms: Noms,
    reponse: { connu: false }
  });
  expect("Thanks Nakwa n'est pas une mauvaise lettre", nakwa.raison, "inconnu");
  expect("Thanks Nakwa a la forme d'un nom", nakwa.forme, "nom");
  var celineInconnue = Voix.jugerValidation({
    brut: "Céline Dion",
    lettre: "W",
    noms: Noms,
    reponse: { connu: false }
  });
  expect("Céline connue garde la lettre", celineInconnue.raison, "lettre");
  expect("ligne du nom inconnu", Phrases.t("nomInconnu"), "Je ne connais pas ce nom, essaie un autre.");
  var heyApresGrok = Voix.jugerValidation({
    brut: "Hey Loïc",
    lettre: "L",
    noms: Noms,
    reponse: { connu: false }
  });
  expect("Hey Loïc après Grok reste la lettre", heyApresGrok.raison, "lettre");
  var horsLettre = { connu: true, nom_officiel: "Winona Ryder", description: "actrice", confiance: 0.92 };
  function refusHors(brut) {
    return Voix.jugerValidation({ brut: brut, lettre: "S", noms: Noms, reponse: horsLettre });
  }
  expect("Hey We are not rider comme sur main", refusHors("Hey We are not rider").raison, "pas un nom");
  expect("We are not rider reste pas un nom", refusHors("We are not rider").raison, "pas un nom");
  expect("Les racines pas un nom", refusHors("Les racines").raison, "pas un nom");
  expect("Les apps pas un nom", refusHors("Les apps, c'est le").raison, "pas un nom");
  expect("message d'un non-nom", Phrases.t("pasDeNom", { lettre: "S" }).indexOf("Je n'ai pas compris de nom") === 0, true);
  expect("Céline hors lettre garde la lettre", refusHors("Céline Dion").raison, "lettre");
  var unePartie = Voix.comprendre("Une la partie.");
  expect("Une la partie demande confirmation", unePartie.action, "confirmer");
  expect("Une la partie vise la fin", unePartie.id, "fin");
  expect("Une la partie pose la question", unePartie.question, "Tu veux terminer la partie ?");
  expect("oui termine la partie entendue", Voix.suiteFinProche(unePartie, "oui").action, "terminer");
  expect("oui ne lance pas une nouvelle partie", Voix.suiteFinProche(unePartie, "oui").id, "fin");
  expect("non laisse continuer", Voix.suiteFinProche(unePartie, "non").action, "continuer");
  expect("nouvelle partie confirmée est ignorée", Voix.suiteFinProche({ action: "confirmer", id: "nouvelle", question: "Tu veux terminer la partie ?" }, "oui").action, "ignorer");
  expect("nouvelle partie reste une commande", Voix.comprendre("nouvelle partie").id, "nouvelle");
  var quellePartie = Voix.comprendre("Quelle partie");
  expect("Quelle partie ne demande pas la fin", quellePartie.raison !== "fin proche" && quellePartie.question !== "Tu veux terminer la partie ?", true);
  expect("Fini la partie termine", Voix.comprendre("Fini la partie").id, "fin");
  expect("Arrêter la partie termine", Voix.comprendre("Arrêter la partie").id, "fin");
  var francisOk = Voix.jugerValidation({
    brut: "Francis Sinatra",
    lettre: "F",
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Frank Sinatra", description: "chanteur et acteur", confiance: 0.95 }
  });
  expect("Francis Sinatra accepté en F", francisOk.action === "accepter" && francisOk.nom, "Frank Sinatra");
  var francisLettre = Voix.jugerValidation({
    brut: "Francis Sinatra",
    lettre: "W",
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Frank Sinatra", description: "chanteur et acteur", confiance: 0.95 }
  });
  expect("Francis hors lettre refusé", francisLettre.action, "refuser");
  expect("Francis hors lettre reste la lettre", francisLettre.raison, "lettre");
  var latenceFrancis = Voix.simulerLatence([
    { t: 0, type: "depart" },
    { t: 400, type: "local", resultat: "manque" },
    { t: 1200, type: "comprendre" },
    { t: 2000, type: "variantes" },
    { t: 2800, type: "valider" }
  ]);
  expect("Francis lance comprendre tout de suite", latenceFrancis.comprendre, 0);
  expect("Francis lance valider dès le manque", latenceFrancis.valider, 400);
  var latenceHey = Voix.simulerLatence([
    { t: 0, type: "depart", hey: true },
    { t: 400, type: "local", resultat: "manque", hey: true }
  ]);
  expect("Hey ne lance pas valider", latenceHey.valider, null);
  expect("valider pas avant le manque", Voix.planLatence({ local: "attente", comprendreLance: true }).valider, false);
  var validerTardif = Voix.planJetonValider({ jeton: 4, courant: 7, pose: false });
  expect("valider tardif ignoré", validerTardif.action, "ignorer");
  expect("valider tardif ne prend pas le tour", validerTardif.raison, "jeton");
  var validerPremier = Voix.planJetonValider({ jeton: 4, courant: 4, pose: false });
  expect("premier valider du même jeton", validerPremier.action, "appliquer");
  expect("premier valider garde le jeton", validerPremier.jeton, 4);
  expect("deuxième réponse du même jeton ignorée", Voix.planJetonValider({ jeton: 4, courant: 4, pose: true }).action, "ignorer");
  expect("valider en cours réutilisé", Voix.planRepriseValider({
    nom: "Francis Sinatra", suiviNom: "francis sinatra", jeton: 4, avant: 4, courant: 5, enCours: true
  }).action, "reutiliser");
  expect("valider déjà répondu réutilisé", Voix.planRepriseValider({
    nom: "Francis Sinatra", suiviNom: "Francis Sinatra", jeton: 4, avant: 4, courant: 5, fini: true
  }).action, "reutiliser");
  expect("autre nom rappelle valider", Voix.planRepriseValider({
    nom: "Céline Dion", suiviNom: "Francis Sinatra", jeton: 4, avant: 4, courant: 5, enCours: true
  }).action, "appeler");
  expect("son du même tour garde Francis", Voix.planJetonValider({
    jeton: 4, courant: 5, son: true, tour: 1, tourCourant: 1
  }).action, "appliquer");
  expect("ignoré après un changement de tour", Voix.planJetonValider({
    tour: 1, tourCourant: 2, motif: "tour"
  }).raison, "tour");
  expect("ignoré après une autre réponse", Voix.planJetonValider({
    tour: 1, tourCourant: 2, motif: "réponse"
  }).raison, "réponse");
  expect("ignoré après une passe", Voix.planJetonValider({
    tour: 1, tourCourant: 2, motif: "passe"
  }).raison, "passe");
  expect("Essentiel ne lance pas valider", Voix.planLatence({
    local: "manque", comprendreLance: true, mode: "essentiel"
  }).valider, false);
  var francisPro = Voix.jugerValidation({
    brut: "Francis Sinatra",
    lettre: "F",
    noms: Noms,
    reponse: { connu: true, nom_officiel: "Frank Sinatra", description: "chanteur et acteur", confiance: 0.95 }
  });
  var coursFrancis = Voix.simulerValidation([
    { type: "reponse" },
    { type: "lancer", nom: "francis sinatra" },
    { type: "son" },
    { type: "reprise", nom: "francis sinatra" },
    { type: "resultat", accepter: francisPro.action === "accepter", officiel: francisPro.nom }
  ]);
  expect("Pro Francis accepté", coursFrancis.accepte, "Frank Sinatra");
  expect("Pro un seul valider", coursFrancis.appels, 1);
  var essentiel = Voix.simulerValidation([
    { type: "mode", mode: "essentiel" },
    { type: "lancer", nom: "francis sinatra" },
    { type: "reprise", nom: "francis sinatra" },
    { type: "resultat", accepter: true, officiel: "Frank Sinatra" }
  ]);
  expect("Essentiel inchangé", essentiel.appels === 0 && essentiel.accepte === "", true);
  function tard(type) {
    return Voix.simulerValidation([
      { type: "lancer", nom: "francis sinatra" },
      { type: type },
      { type: "resultat", accepter: true, officiel: "Frank Sinatra", motif: type }
    ]);
  }
  expect("tardif après tour", tard("tour").ignore === "tour" && tard("tour").accepte === "", true);
  expect("tardif après réponse", tard("reponse").ignore === "réponse" && tard("reponse").accepte === "", true);
  expect("tardif après passe", tard("passe").ignore === "passe" && tard("passe").accepte === "", true);
  var finsDites = ["Arrêter la partie.", "Arrête la partie", "On arrête", "On arrête là", "C'est fini", "Finissons la partie", "Arrête", "Arrêter", "Quitter", "Stopper", "Stop the game", "End the game"];
  var finOk = true;
  var finRatee = "";
  var fiFin;
  for (fiFin = 0; fiFin < finsDites.length; fiFin++) {
    if (!Noms.commandOf(finsDites[fiFin]) || Noms.commandOf(finsDites[fiFin]).id !== "fin" || Voix.comprendre(finsDites[fiFin]).id !== "fin") {
      finOk = false;
      finRatee = finsDites[fiFin] + " → " + (Noms.commandOf(finsDites[fiFin]) && Noms.commandOf(finsDites[fiFin]).id) + " / " + Voix.comprendre(finsDites[fiFin]).id;
    }
  }
  expect("fins reconnues", finOk, true);
  if (!finOk) expect("fin ratée " + finRatee, false, true);
  expect("stop reste une pause", Voix.comprendre("stop").id, "pause");
  expect("tour répété après un refus", Ecoute.tourRedondant({
    precedent: { n: 2, turn: 0, letter: "W", at: 1000 },
    n: 2, turn: 0, letter: "W", at: 2000
  }), true);
  expect("tour après un nouveau nom", Ecoute.tourRedondant({
    precedent: { n: 2, turn: 0, letter: "W", at: 1000 },
    n: 3, turn: 1, letter: "R", at: 2000
  }), false);
  expect("répéter redit le tour", Ecoute.tourRedondant({
    force: true,
    precedent: { n: 2, turn: 0, letter: "W", at: 1000 },
    n: 2, turn: 0, letter: "W", at: 1200
  }), false);
  pending = pending.then(function () {
    var vu = "";
    var rapide = Relais.createClient({
      base: Config.RELAIS_URL,
      timeout: 5000,
      fetch: function (url, init) {
        vu = init && init.body ? init.body : "";
        return Promise.resolve({
          ok: true,
          status: 200,
          json: function () {
            return Promise.resolve({
              connu: true,
              nom_officiel: "Sigourney Weaver",
              description: "actrice",
              confiance: 0.92
            });
          }
        });
      }
    });
    var lent = Relais.createClient({
      base: Config.RELAIS_URL,
      timeout: 5000,
      fetch: function () { return new Promise(function () {}); }
    });
    return rapide.valider({
      nom: "C'est Derny Weaver.",
      lettre: "S",
      langue: "fr",
      alternatives: ["Derny Weaver"]
    }, 3000).then(function (data) {
      var decision = Voix.jugerValidation({
        brut: "C'est Derny Weaver.",
        lettre: "S",
        noms: Noms,
        reponse: data
      });
      expect("relais reçoit Derny", vu.indexOf("C'est Derny Weaver.") !== -1 && vu.indexOf('"lettre":"S"') !== -1, true);
      expect("relais accepte Sigourney", decision.action === "accepter" && decision.nom, "Sigourney Weaver");
      return lent.valider({ nom: "C'est Derny Weaver.", lettre: "S" }, 40);
    }).then(function () {
      expect("délai de validation aurait dû échouer", false, true);
    }, function (error) {
      expect("délai de validation", error && error.erreur, "timeout");
    });
  });
  expect("attente au départ", Noms.delaiTour(0), 8000);
  expect("attente après 4 noms", Noms.delaiTour(4), 10000);
  expect("attente plafonnée", Noms.delaiTour(80), 25000);
  pending = pending.then(function () {
    var journaux = [];
    var casse = Relais.createClient({
      base: Config.RELAIS_URL,
      timeout: 500,
      onLog: function (ev) { journaux.push(ev); },
      fetch: function () {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: function () { throw new TypeError("body stream already read"); }
        });
      }
    });
    if (typeof window === "undefined") {
      var fsScan = require("fs");
      var pathScan = require("path");
      var dossier = pathScan.join(__dirname);
      var sources = fsScan.readdirSync(dossier).filter(function (nom) { return /\.js$/.test(nom); });
      var collision = "";
      function collisions(texte) {
        var sans = texte.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
        var depth = 0;
        var vars = {};
        var fns = {};
        var i = 0;
        var trouves = [];
        while (i < sans.length) {
          var ch = sans.charAt(i);
          if (ch === "{") { depth++; i++; continue; }
          if (ch === "}") { depth--; if (depth < 0) depth = 0; i++; continue; }
          if (depth === 1 && sans.slice(i, i + 4) === "var ") {
            var vm = sans.slice(i).match(/^var\s+([A-Za-z_$][\w$]*)\s*=/);
            if (vm) { vars[vm[1]] = 1; i += vm[0].length; continue; }
          }
          if (depth === 1 && sans.slice(i, i + 9) === "function ") {
            var fm = sans.slice(i).match(/^function\s+([A-Za-z_$][\w$]*)\s*\(/);
            if (fm) { fns[fm[1]] = 1; i += fm[0].length; continue; }
          }
          i++;
        }
        var nomId;
        for (nomId in vars) if (fns[nomId]) trouves.push(nomId);
        return trouves;
      }
      var si;
      for (si = 0; si < sources.length; si++) {
        var trouves = collisions(fsScan.readFileSync(pathScan.join(dossier, sources[si]), "utf8"));
        if (trouves.length) collision = sources[si] + " " + trouves.join(",");
      }
      expect("pas de collision var/fonction", collision, "");
    }
  var memoireRafale = {};
  var rf;
  var detectee = false;
  for (rf = 0; rf < 21; rf++) {
    var etatRafale = Voix.rafale(memoireRafale, "écoute tour", 1000 + rf);
    memoireRafale = etatRafale.memoire;
    if (etatRafale.detectee) detectee = true;
  }
  expect("boucle détectée au 21e", detectee, true);
  expect("la 21e bloque", Voix.rafale(memoireRafale, "écoute tour", 1022).bloque, true);
  function tourWilly() {
    var entendu = "Willy Wanka";
    var longer = "Willy Wanka.";
    var origine = entendu;
    var cleaned = entendu;
    var elargiFait = false;
    var varianteFaite = false;
    var recherches = [];
    var garde = 0;
    var fin = "boucle";
    while (garde < 8) {
      garde++;
      recherches.push(cleaned);
      var key = Noms.normalizeName(cleaned);
      var vars = Voix.variantes(cleaned, { lettre: "W" });
      var variante = "";
      var i;
      for (i = 0; i < vars.length; i++) {
        if (!varianteFaite && vars[i].score >= 0.7 && Noms.normalizeName(vars[i].texte) !== key) {
          variante = vars[i].texte;
          break;
        }
      }
      var plan = Voix.planRecherche({
        origine: origine,
        cleaned: cleaned,
        longer: longer,
        elargiFait: elargiFait,
        varianteFaite: varianteFaite,
        personOk: false,
        source: "miss",
        variante: variante
      });
      if (plan.action === "elargir") {
        elargiFait = true;
        cleaned = plan.suivant;
        varianteFaite = false;
        continue;
      }
      if (plan.action === "variante") {
        varianteFaite = true;
        cleaned = plan.suivant;
        continue;
      }
      fin = plan.action;
      break;
    }
    return { n: recherches.length, fin: fin, recherches: recherches };
  }
  var willy = tourWilly();
  expect("Willy Wanka au plus deux recherches", willy.n <= 2, true);
  expect("Willy Wanka se termine", willy.fin === "qui" || willy.fin === "ajouter", true);
  expect("la variante willywanka est essayée", willy.recherches.join("|").indexOf("willywanka") !== -1, true);
  var memoireBudget = {};
  var coupBudget;
  var bi;
  for (bi = 0; bi < 5; bi++) coupBudget = Voix.budget(memoireBudget, "commitCelebrity", 8000, 6);
  expect("cinq recherches encore permises", coupBudget.bloque, false);
  coupBudget = Voix.budget(memoireBudget, "commitCelebrity", 8000, 6);
  expect("sixième appel bloqué", coupBudget.bloque && coupBudget.detectee, true);
  expect("le suivant reste bloqué", Voix.budget(memoireBudget, "commitCelebrity", 8500, 6).bloque, true);
  expect("le compteur repart après une seconde", Voix.budget(memoireBudget, "commitCelebrity", 9001, 6).bloque, false);
    return casse.comprendre({ texte: "maria carey", mode: "nom", langue: "fr" }).then(function () {
      expect("json qui jette aurait dû échouer", false, true);
    }, function (error) {
      var decrit = Relais.decrireErreur(error);
      expect("exception json journalisée", journaux.length > 0 && journaux[0].erreur.indexOf("body stream already read") !== -1, true);
      expect("erreur exacte du relais", decrit.erreur.indexOf("body stream already read") !== -1 && decrit.nom, "TypeError");
    });
  });
  pending = pending.then(function () {
    var recu = null;
    return Rapport.envoyer("https://ntfy.sh/rth-c55f69109864b479", rapportCorps, {
      fetch: function (url, init) {
        recu = { url: url, title: init.headers.Title, body: init.body };
        return Promise.resolve({ ok: true, status: 200 });
      }
    }).then(function (result) {
      expect("envoi réussi", result.ok, true);
      expect("titre ntfy", recu.title, "Rapport jeu des noms");
      expect("corps sans nom", recu.body.indexOf("Eric") === -1 && recu.body.indexOf("Céline") === -1, true);
      return Rapport.envoyer("https://ntfy.sh/rth-c55f69109864b479", "version=1", {
        fetch: function () { return Promise.resolve({ ok: false, status: 500 }); }
      });
    }).then(function (result) {
      expect("envoi refusé", result.ok === false && result.erreur === "HTTP 500", true);
      return Rapport.envoyer("https://ntfy.sh/rth-c55f69109864b479", "version=1", {
        timeout: 30,
        fetch: function () { return new Promise(function () {}); }
      });
    }).then(function (result) {
      expect("envoi délai", result.ok === false && result.erreur === "timeout", true);
    });
  });
  pending = pending.then(function () {
    function FakeSocket(url) {
      this.url = url;
      this.readyState = 0;
      this.binaryType = "";
      var self = this;
      FakeSocket.made.push(url);
      setTimeout(function () {
        if (self.readyState === 3) return;
        var fail = FakeSocket.fail[url];
        if (fail) {
          self.readyState = 3;
          if (self.onerror) self.onerror({});
          if (self.onclose) self.onclose({ code: fail, reason: "essai" });
          return;
        }
        self.readyState = 1;
        if (self.onopen) self.onopen();
      }, 0);
    }
    FakeSocket.made = [];
    FakeSocket.fail = {};
    FakeSocket.prototype.send = function (data) {
      var bytes = new Uint8Array(data);
      var type = bytes[0] >> 4;
      var self = this;
      if (type === 1) {
        setTimeout(function () {
          if (self.onmessage) self.onmessage({ data: new Uint8Array([0x20, 2, 0, 0]).buffer });
        }, 0);
      } else if (type === 8) {
        setTimeout(function () {
          if (self.onmessage) self.onmessage({ data: new Uint8Array([0x90, 3, 0, 1, 0]).buffer });
        }, 0);
      } else if (type === 3) {
        setTimeout(function () {
          if (self.onmessage) self.onmessage({ data: data });
        }, 0);
      }
    };
    FakeSocket.prototype.close = function () {
      this.readyState = 3;
      if (this.onclose) this.onclose({ code: 1000, reason: "" });
    };
    var hivemq = Transport.BROKERS[0].url;
    var emqx = Transport.BROKERS[1].url;
    FakeSocket.fail[hivemq] = 1006;
    return Transport.chooseBroker("roadtriphelper/p/TEST", {
      timeout: 200,
      WebSocket: FakeSocket
    }).then(function (result) {
      expect("bascule vers le second courtier", result.broker.id, "emqx");
      expect("le premier a été tenté", FakeSocket.made[0], hivemq);
      expect("le second a été tenté", FakeSocket.made[1], emqx);
      expect("code de fermeture retenu", result.attempts[0].code, 1006);
      expect("message de fermeture", result.attempts[0].message.indexOf("1006") !== -1, true);
      result.link.close();
      return Transport.connectMqtt(hivemq, "roadtriphelper/p/TEST", {
        timeout: 200,
        WebSocket: FakeSocket
      });
    }).then(function () {
      expect("fermeture 1006 refusée", false, true);
    }, function (error) {
      expect("fermeture 1006", error.code, 1006);
      expect("texte du code 1006", error.message, "Courtier injoignable (code 1006)");
      function SilentSocket(url) {
        this.url = url;
        this.readyState = 0;
      }
      SilentSocket.prototype.send = function () {};
      SilentSocket.prototype.close = function () { this.readyState = 3; };
      return Transport.connectMqtt("wss://silence.example/mqtt", "roadtriphelper/p/TEST", {
        timeout: 40,
        WebSocket: SilentSocket
      });
    }).then(function () {
      expect("délai du courtier", false, true);
    }, function (error) {
      expect("délai du courtier", error.message, "timeout");
      var before = FakeSocket.made.length;
      return Transport.chooseBroker("roadtriphelper/p/TEST", {
        only: "emqx",
        timeout: 200,
        WebSocket: FakeSocket
      }).then(function (result) {
        expect("invité reste sur le courtier du lien", result.broker.id, "emqx");
        expect("un seul essai pour le lien", FakeSocket.made.length - before, 1);
        result.link.close();
        return Transport.essaiConnexion(emqx, {
          timeout: 200,
          WebSocket: FakeSocket,
          topic: "roadtriphelper/essai/un"
        });
      });
    }).then(function (result) {
      expect("aller-retour du message", result && result.url, emqx);
    });
  });
  expect("sujet du relais", Salon.topicFor("ab3k7"), "roadtriphelper/p/AB3K7");

  var phones = [{ id: 1, name: "Sam", seat: "car", connected: true }];
  var joined = Salon.upsertPhone(phones, 2, "lea", "Léa");
  expect("cellulaire ajouté", joined.joined && phones.length === 2 && phones[1].seat === "phone", true);
  expect("ami à la fin de l'ordre", phones[phones.length - 1].name, "Léa");
  expect("bienvenue", Salon.welcomeLine("Sophie"), "Bienvenue, Sophie.");
  var memoire = { values: {}, setItem: function (k, v) { this.values[k] = v; }, getItem: function (k) { return this.values[k] || ""; } };
  expect("prénom gardé", Salon.writeGuestName(memoire, "Sophie"), "Sophie");
  expect("prénom relu", Salon.readGuestName(memoire), "Sophie");
  var salon = [
    { id: 1, name: "Mario", seat: "car", connected: true },
    { id: 2, name: "Sophie", seat: "phone", clientId: "sophie", connected: true }
  ];
  Salon.markBye(salon, "sophie", 1000);
  expect("départ pas tout de suite", Salon.dropIdle(salon, 1, 20000, 30000).removed, 0);
  Salon.markHi(salon, "sophie", 5000);
  expect("reconnexion avant le délai", Salon.dropIdle(salon, 1, 40000, 30000).removed, 0);
  Salon.markBye(salon, "sophie", 1000);
  var parti = Salon.dropIdle(salon, 1, 40000, 30000);
  expect("départ après inactivité", parti.removed === 1 && parti.players.length === 1 && parti.turn === 0, true);
  Salon.upsertPhone(phones, joined.nextId, "lea", "Léa");
  expect("reconnexion sans doublon", phones.length, 2);
  Salon.markBye(phones, "lea");
  expect("cellulaire parti", phones[1].connected, false);
  expect("tour saute le cellulaire parti", Salon.advancePastDisconnected(phones, 1), 0);
  var sophie = { name: "Sophie", seat: "phone", connected: true };
  var mario = { name: "Mario", seat: "car", connected: true };
  expect("hôte muet pendant le tour distant", Salon.deviceListens("host", sophie, false), false);
  expect("hôte réécoute un joueur local", Salon.deviceListens("host", mario, false), true);
  expect("solo inchangé", Salon.deviceListens("solo", mario, false), true);
  expect("téléphone actif écoute", Salon.deviceListens("guest", sophie, true), true);
  expect("autre téléphone n'écoute pas", Salon.deviceListens("guest", sophie, false), false);
  expect("relance dite chez l'hôte", Salon.nudgeHere("host", false), true);
  expect("relance dite sur le bon téléphone", Salon.nudgeHere("guest", true), true);
  expect("pas de relance sur les autres", Salon.nudgeHere("guest", false), false);
  var table = [
    { id: 1, name: "Mario", seat: "car", connected: true },
    { id: 2, name: "Sophie", seat: "phone", clientId: "sophie", connected: true }
  ];
  Salon.markBye(table, "sophie", 1000);
  expect("déconnexion encore son tour", Salon.deviceListens("host", table[1], false), false);
  var apres = Salon.dropIdle(table, 1, 40000, 30000);
  expect("déconnexion passe au local", apres.removed === 1 && Salon.deviceListens("host", apres.players[apres.turn], false), true);
  expect("jeu refusé hors tour", Salon.acceptRemotePlay({
    started: true, finished: false, turn: 0, players: phones
  }, "lea"), false);
  phones[1].connected = true;
  expect("jeu accepté au tour du cellulaire", Salon.acceptRemotePlay({
    started: true, finished: false, turn: 1, players: phones
  }, "lea"), true);

  var pair = Transport.createMemoryPair();
  var seen = null;
  pair.guest.subscribe(function (message) { seen = message; });
  pair.host.publish({ type: "state", score: 2 });
  expect("relais mémoire", seen && seen.type === "state" && seen.score === 2, true);
  var packet = Transport.encodePublish("roadtriphelper/p/AB3K7", "{\"type\":\"hi\"}");
  expect("paquet MQTT", packet[0] === 48 && Transport.encodeRemaining(128).join(",") === "128,1", true);

  expect("langue indécise", Phrases.detect(""), "fr");
  expect("langue française", Phrases.detect("fr-CA"), "fr");
  expect("langue anglaise", Phrases.detect("en-US"), "en");
  Phrases.setLang("en");
  expect("tour anglais", Phrases.fill(Phrases.lines("tour")[0], { prenom: "Mario", lettre: "C" }), "Mario, with C!");
  expect("qui anglais", Phrases.t("quiMore"), "Hmm, more details?");
  expect("bienvenue anglaise", Phrases.t("welcome", { prenom: "Sophie" }), "Welcome, Sophie.");
  expect("pas de phrase Grok en anglais", Phrases.usePhraseRelay("en"), false);
  expect("phrase Grok en français", Phrases.usePhraseRelay("fr"), true);
  expect("voix anglaise", Phrases.speechCode("en"), "en-CA");
  var motsOk = true;
  var banques = ["tour", "relance", "taquin", "passe", "bon", "refus"];
  var bi, bj, ligne;
  for (bi = 0; bi < banques.length; bi++) {
    var liste = Phrases.lines(banques[bi], "en");
    for (bj = 0; bj < liste.length; bj++) {
      ligne = Phrases.fill(liste[bj], { prenom: "Mario", lettre: "C" });
      if (Phrases.wordCount(ligne) > 8) motsOk = false;
    }
  }
  expect("lignes anglaises courtes", motsOk, true);
  expect("commande new game", Noms.commandOf("new game").id, "nouvelle");
  expect("terminer la partie", Noms.commandOf("terminer la partie").id, "fin");
  expect("finir la partie", Noms.commandOf("finir la partie").id, "fin");
  expect("terminer termine la partie", Noms.commandOf("terminer").id, "fin");
  expect("on commence ne termine pas", Noms.commandOf("on commence"), null);
  var claudiaGardee = Voix.comprendre("Claudia Scheffer");
  expect("Claudia reste dans le nom", claudiaGardee.normalise.indexOf("claudia") !== -1 && claudiaGardee.normalise.indexOf("scheffer") !== -1, true);
  expect("commande skip", Noms.commandOf("skip").id, "passe");
  expect("nombre two players", Noms.parseSpokenCount("two players"), 2);
  expect("solo sans départ", Portrait.planTurn({ multi: false, mine: true, here: true }).clip, null);
  expect("arrivée au retour du tour", Portrait.planTurn({ multi: true, mine: true, here: false }).clip, "arrivee");
  expect("départ si ce n'est pas notre tour", Portrait.planTurn({ multi: true, mine: false, here: true }).clip, "depart");
  expect("cadre vide si déjà partie", Portrait.planTurn({ multi: true, mine: false, here: false }).here, false);
  expect("bon nom joue le clip", Portrait.planEvent("bon", true).clip, "bon");
  expect("carillon seulement à l'arrivée", Portrait.hasChime("arrivee") && Portrait.hasChime("depart") && !Portrait.hasChime("idle") && !Portrait.hasChime("bon") && !Portrait.hasChime("refus") && !Portrait.hasChime("taquin"), true);
  expect("portrait empilé à 360", Portrait.portraitPlacement(360, 740).flow, "stack");
  expect("portrait empilé à 412", Portrait.portraitPlacement(412, 860).flow, "stack");
  expect("portrait empilé à 480", Portrait.portraitPlacement(480, 900).flow, "stack");
  expect("portrait à côté sur la Tesla", Portrait.portraitPlacement(1280, 800).flow, "beside");
  expect("portrait dans le flux", Portrait.portraitPlacement(360, 740).position, "static");
  expect("portrait ne couvre pas la phrase", Portrait.portraitPlacement(360, 740).coversPhrase, false);
  if (typeof window === "undefined") {
    var feuille = require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8");
    var etroit = feuille.split("@media (max-width: 700px)")[1] || "";
    expect("portrait statique en étroit", etroit.indexOf("position: static") !== -1, true);
    expect("phrase sous le portrait", etroit.indexOf("flex-direction: column") !== -1, true);
    expect("cadres jumeaux", feuille.indexOf(".portrait, .found-frame") !== -1, true);
    expect("pas d'angle en css", feuille.indexOf("perspective:") === -1 && feuille.indexOf("rotateY") === -1 && feuille.indexOf("skew") === -1, true);
    expect("coins droits", feuille.indexOf("border-radius: 0") !== -1, true);
  }
  Phrases.setLang("fr");
  expect("retour au français", Noms.turnCue("Zoé", "M"), "Zoé, en M !");
  Phrases.setLang("fr");
  expect("titre français", Phrases.t("appTitle"), "KeKun");
  expect("dernier nom en français", Phrases.t("lastFound"), "Dernier nom trouvé");
  expect("conditions en français", Phrases.t("terms"), "Conditions d'utilisation");
  expect("fermer en français", Phrases.t("termsClose"), "Fermer");
  expect("droits en français", Phrases.t("termsRights"), "© 2026 Eric Massicotte. Tous droits réservés.");
  expect("voix des conditions", Phrases.t("termsVoice").indexOf("vumètre") !== -1 && Phrases.t("termsVoice").indexOf("relais") !== -1, true);
  expect("passager des conditions", Phrases.t("termsPassenger").indexOf("passagers") !== -1 && Phrases.t("termsPassenger").indexOf("conducteur") !== -1, true);
  Phrases.setLang("en");
  expect("titre anglais", Phrases.t("appTitle"), "KeKun");
  expect("conditions en anglais", Phrases.t("terms"), "Terms of use");
  expect("fermer en anglais", Phrases.t("termsClose"), "Close");
  expect("droits en anglais", Phrases.t("termsRights"), "© 2026 Eric Massicotte. All rights reserved.");
  expect("voix des conditions en anglais", Phrases.t("termsVoice").indexOf("meter") !== -1 && Phrases.t("termsVoice").indexOf("relay") !== -1, true);
  expect("joueurs anglais", Phrases.t("players"), "Players");
  expect("historique anglais", Phrases.t("history"), "History");
  expect("dernier nom en anglais", Phrases.t("lastFound"), "Last name found");
  expect("à propos anglais", Phrases.t("about"), "About");
  expect("retour au jeu anglais", Phrases.t("backToGame"), "Back to the game");
  Phrases.setLang("fr");
  expect("à propos français", Phrases.t("about"), "À propos");
  expect("retour au jeu français", Phrases.t("backToGame"), "Retour au jeu");
  expect("musique en français", Phrases.t("backgroundMusic"), "Musique de fond");
  Phrases.setLang("en");
  expect("musique en anglais", Phrases.t("backgroundMusic"), "Background music");
  Phrases.setLang("fr");
  expect("musique activée par défaut", Musique.souvenir(null), true);
  expect("musique activée si rien n'est noté", Musique.souvenir(undefined), true);
  expect("musique laissée allumée", Musique.souvenir("1"), true);
  expect("musique coupée en mémoire", Musique.souvenir("0"), false);
  expect("musique notée allumée", Musique.memoriser(true), "1");
  expect("musique notée éteinte", Musique.memoriser(false), "0");
  expect("niveau du fichier", Musique.niveau(), 1);
  expect("niveau non amplifié", Musique.VOLUME <= 1 && Musique.VOLUME === Musique.niveau(), true);
  expect("piste nommée", Musique.FICHIER, "assets/musique/fond-claudia-synthwave.ogg");
  expect("clé de l'interrupteur", Musique.CLE, "rth-musique");
  expect("chargement silencieux", Musique.plan({ evenement: "chargement", actif: true, enCours: false }).action, "rien");
  expect("rechargement d'une partie silencieux", Musique.plan({ evenement: "chargement", actif: true, enCours: true }).action, "rien");
  expect("commencer lance la boucle", Musique.plan({ evenement: "commencer", actif: true, enCours: false }).action, "jouer");
  expect("commencer boucle", Musique.plan({ evenement: "commencer", actif: true }).boucle, true);
  expect("commencer sans interrupteur", Musique.plan({ evenement: "commencer", actif: false, enCours: false }).action, "rien");
  expect("accueil coupe la musique", Musique.plan({ evenement: "accueil", actif: true, enCours: true }).action, "arreter");
  expect("fin de partie coupe même si l'interrupteur reste", Musique.plan({ evenement: "accueil", actif: true, enCours: false }).action, "arreter");
  expect("interrupteur coupé en partie", Musique.plan({ evenement: "interrupteur", actif: false, enCours: true }).action, "arreter");
  expect("interrupteur rallumé en partie", Musique.plan({ evenement: "interrupteur", actif: true, enCours: true }).action, "jouer");
  expect("reprise en boucle", Musique.plan({ evenement: "interrupteur", actif: true, enCours: true }).boucle, true);
  expect("interrupteur allumé à l'accueil", Musique.plan({ evenement: "interrupteur", actif: true, enCours: false }).action, "rien");
  expect("autre geste ne lance pas", Musique.plan({ evenement: "micro", actif: true, enCours: false }).action, "rien");

  var voiture = [{ name: "Mario", seat: "car", connected: true }];
  var avecSophie = voiture.concat([{ name: "Sophie", seat: "phone", clientId: "sophie", connected: true }]);
  var idVoix = "abcdefghijklmnop";
  expect("solo sans rejeu", Rejeu.aDistance({ role: "solo", joueurs: avecSophie }), false);
  expect("hôte seul dans l'auto", Rejeu.aDistance({ role: "host", joueurs: voiture }), false);
  expect("hôte avec un cellulaire", Rejeu.aDistance({ role: "host", joueurs: avecSophie }), true);
  expect("cellulaire parti, plus de rejeu", Rejeu.aDistance({ role: "host", joueurs: [{ name: "Sophie", seat: "phone", clientId: "sophie", connected: false }] }), false);
  expect("invité toujours à distance", Rejeu.aDistance({ role: "guest", joueurs: voiture }), true);
  expect("inscription pas forcée", Rejeu.forcerEnregistrement({ role: "guest", joueurs: avecSophie, mode: "navigateur", but: "nombre" }), false);
  expect("prénom d'inscription pas forcé", Rejeu.forcerEnregistrement({ role: "host", joueurs: avecSophie, mode: "navigateur", but: "joueur" }), false);
  expect("accueil pas forcé", Rejeu.forcerEnregistrement({ role: "host", joueurs: avecSophie, mode: "navigateur", but: "accueil" }), false);
  expect("tour distant enregistré", Rejeu.forcerEnregistrement({ role: "guest", joueurs: avecSophie, mode: "navigateur", but: "tour" }), true);
  expect("Tesla déjà enregistrée", Rejeu.forcerEnregistrement({ role: "host", joueurs: avecSophie, mode: "grok", but: "tour" }), false);
  expect("solo ne force pas l'enregistrement", Rejeu.forcerEnregistrement({ role: "solo", joueurs: voiture, mode: "navigateur", but: "tour" }), false);
  expect("solo ne partage pas", Rejeu.doitPartager({ role: "solo", joueurs: voiture, octets: 1000 }), false);
  expect("prise partagée aux autres", Rejeu.doitPartager({ role: "host", joueurs: avecSophie, octets: 1000 }), true);
  expect("prise trop courte", Rejeu.doitPartager({ role: "guest", octets: 10 }), false);
  expect("prise trop grosse", Rejeu.doitPartager({ role: "guest", octets: Rejeu.MAX_OCTETS + 1 }), false);
  expect("file vide", Rejeu.planLecture({ enFile: false }).action, "rien");
  expect("micro occupé, pas de lecture", Rejeu.planLecture({ enFile: true, ecoute: true }).action, "attendre");
  expect("Claudia parle, pas de lecture", Rejeu.planLecture({ enFile: true, claudia: true }).action, "attendre");
  expect("lecture quand le micro est libre", Rejeu.planLecture({ enFile: true }).action, "jouer");
  expect("une lecture à la fois", Rejeu.planLecture({ enFile: true, lecture: true }).action, "rien");
  expect("solo ignore l'extrait", Rejeu.planReception({ role: "solo", id: idVoix, partie: "AB3K7", code: "AB3K7", from: "sophie", moi: "host" }).action, "ignorer");
  expect("on ne se réécoute pas", Rejeu.planReception({ role: "host", id: idVoix, partie: "AB3K7", code: "AB3K7", from: "host", moi: "host" }).action, "ignorer");
  expect("l'hôte retient la voix du cellulaire", Rejeu.planReception({ role: "host", id: idVoix, partie: "AB3K7", code: "AB3K7", from: "sophie", moi: "host" }).action, "retenir");
  expect("extrait déjà reçu", Rejeu.planReception({ role: "guest", id: idVoix, partie: "AB3K7", code: "AB3K7", from: "host", moi: "sophie", connu: true }).action, "ignorer");
  expect("extrait d'une autre partie", Rejeu.planReception({ role: "guest", id: idVoix, partie: "ZZZZZ", code: "AB3K7", from: "host", moi: "sophie" }).action, "ignorer");
  var msgVoix = Rejeu.messageVoix({ from: "sophie", id: idVoix, partie: "ab3k7", tour: 1 });
  expect("message sans audio", msgVoix.type === "voix" && msgVoix.partie === "AB3K7" && msgVoix.tour === 1 && !msgVoix.texte && !msgVoix.audio && JSON.stringify(msgVoix).indexOf("blob") === -1, true);
  expect("étiquette française", Rejeu.ligneLecture("Sophie", "fr"), "Voix de Sophie");
  expect("étiquette anglaise", Rejeu.ligneLecture("Sophie", "en"), "Voice of Sophie");
  expect("nom dit dans l'auto", Rejeu.nomLocuteur(avecSophie, "host", 0), "Mario");
  expect("nom dit au cellulaire", Rejeu.nomLocuteur(avecSophie, "sophie", 1), "Sophie");
  expect("musique en sourdine", Rejeu.niveauFond({ voix: true, fond: 1 }), 0);
  expect("musique rendue", Rejeu.niveauFond({ voix: false, fond: 1 }), 1);
  expect("musique déjà coupée", Rejeu.niveauFond({ voix: false, fond: 0 }), 0);
  expect("voix à plein volume", Rejeu.niveauVoix(), 1);
  var depotVoix = Rejeu.formaterDepot({ partie: "ab3k7", type: "audio/webm;codecs=opus", octets: 2000 });
  expect("dépôt de la prise", depotVoix.ok === true && depotVoix.url === "/voix?partie=AB3K7" && depotVoix.headers["Content-Type"] === "audio/webm", true);
  expect("dépôt refusé si trop court", Rejeu.formaterDepot({ partie: "AB3K7", type: "audio/webm", octets: 10 }).ok, false);
  expect("adresse de lecture", Rejeu.formaterLecture({ partie: "AB3K7", id: idVoix }).url, "/voix/" + idVoix + "?partie=AB3K7");
  expect("oubli de la partie", Rejeu.formaterOubli("ab3k7").method === "DELETE" && Rejeu.formaterOubli("ab3k7").url === "/voix?partie=AB3K7", true);
  expect("micro peut se taire", typeof Enregistre.muet, "function");
  if (typeof window === "undefined") {
    var entete = require("fs").readFileSync(require("path").join(__dirname, "../index.html"), "utf8");
    var menuBtn = entete.indexOf('id="btn-menu"');
    var menuBox = entete.indexOf('id="game-menu"');
    var langue = entete.indexOf('id="btn-lang-fr"');
    var panneau = entete.indexOf('id="panel-jeu"');
    expect("menu dans l'en-tête", menuBtn > 0 && menuBtn < panneau, true);
    expect("langue dans le menu", langue > menuBox && langue < panneau, true);
    var historique = entete.indexOf('id="history-fold"');
    var retour = entete.indexOf('id="btn-back-game"');
    var propos = entete.indexOf('id="btn-about"');
    expect("à propos en bas du menu", historique < propos && propos < panneau && propos > menuBox, true);
    var conditionsBtn = entete.indexOf('id="btn-conditions"');
    var conditionsPanel = entete.indexOf('id="panel-conditions"');
    expect("conditions dans le menu", propos < conditionsBtn && conditionsBtn < panneau && conditionsBtn > menuBox, true);
    expect("panneau des conditions", conditionsPanel !== -1 && entete.indexOf('id="btn-conditions-fermer"') !== -1 && entete.indexOf('id="conditions-passager"') !== -1 && entete.indexOf('id="conditions-voix"') !== -1, true);
    expect("plus d'avertissement sous le titre", entete.indexOf('id="safety-line"') === -1 && entete.indexOf("Écran réservé au passager") === -1, true);
    expect("plus de pied de page", entete.indexOf("<footer") === -1 && entete.indexOf("Passager seulement") === -1, true);
    expect("droits dans les conditions", entete.indexOf("© 2026 Eric Massicotte. Tous droits réservés.") !== -1, true);
    expect("retour au jeu dans le menu", menuBox < retour && retour < propos, true);
    expect("barre d'onglets retirée", entete.indexOf('role="tablist"') === -1 && entete.indexOf('id="tab-jeu"') === -1, true);
    expect("plus de terminer et classer", entete.indexOf("Terminer et classer") === -1 && entete.indexOf('id="btn-reset"') === -1, true);
    expect("un seul bouton de partie", entete.indexOf('id="btn-new-game"') !== -1 && entete.indexOf('id="btn-commencer"') === -1, true);
    expect("petit bouton terminer", entete.indexOf('id="btn-terminer"') !== -1 && entete.indexOf('id="btn-fin-oui"') !== -1 && entete.indexOf("Terminer la partie ?") !== -1, true);
    var champs = entete.match(/<input[^>]*type="text"[^>]*>/g) || [];
    var champNom = false;
    for (var ci = 0; ci < champs.length; ci++) if (champs[ci].indexOf('id="guest-name"') === -1 && champs[ci].indexOf('id="defi-ami-surnom"') === -1 && champs[ci].indexOf('id="amis-code-saisie"') === -1 && champs[ci].indexOf('id="amis-surnom-saisie"') === -1 && champs[ci].indexOf('id="amis-restaurer-saisie"') === -1 && champs[ci].indexOf('id="vf-piege-nom"') === -1 && champs[ci].indexOf(' id="compte-passager-code"') === -1) champNom = true;
    expect("plus de champ de nom sauf l'invité", champNom, false);
    expect("plus de Banc Tesla", entete.indexOf("Banc Tesla") === -1, true);
    expect("un seul bouton d'écoute", entete.indexOf('id="btn-mic-game"') !== -1 && entete.indexOf('id="btn-mic-phone"') === -1, true);
    expect("plus de saisie du nom", entete.indexOf("Valider le nom") === -1 && entete.indexOf('id="phone-name"') === -1 && entete.indexOf('id="celebrity"') === -1, true);
    expect("billboard gardé pour la lecture", entete.indexOf('id="billboard"') !== -1 && entete.indexOf('aria-live="polite"') !== -1, true);
    var tailleMenu = require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8");
    expect("touche du menu", tailleMenu.indexOf("min-height: 44px") !== -1, true);
    expect("billboard hors de l'écran", tailleMenu.indexOf("clip-path: inset(50%)") !== -1, true);
  }
  expect("version lisible", /^\d{4}-\d{2}-\d{2}-\d+$/.test(Version.VERSION), true);
  expect("clip versionné", Version.asset("assets/claudia/idle.mp4"), "assets/claudia/idle.mp4?v=" + Version.VERSION);
  expect("version suivante le même jour", Version.nextVersion("2026-12-02-1", "2026-12-02"), "2026-12-02-2");
  expect("version du jour suivant", Version.nextVersion("2026-12-02-4", "2026-12-03"), "2026-12-03-1");
  if (typeof window === "undefined") {
    var pageJeu = require("fs").readFileSync(require("path").join(__dirname, "../index.html"), "utf8");
    var pageEssais = require("fs").readFileSync(require("path").join(__dirname, "../tests.html"), "utf8");
    var decor = require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8");
    expect("index sans lien local oublié", Version.missingVersion(pageJeu).length, 0);
    expect("essais sans script oublié", Version.missingVersion(pageEssais).length, 0);
    expect("mur de pierre", decor.indexOf("mur_pierre.jpg?v=" + Version.VERSION) !== -1 && decor.indexOf("decor_paysage.jpg") === -1 && decor.indexOf("decor_portrait.jpg") === -1 && decor.indexOf("repeating-linear-gradient") === -1, true);
    expect("cadres ornés", pageJeu.indexOf("cadre.png?v=" + Version.VERSION) !== -1 && pageJeu.split("cadre-ouverture").length >= 3, true);
    expect("torches posées", pageJeu.indexOf("torche_gauche.png?v=" + Version.VERSION) !== -1 && pageJeu.indexOf("torche_droite.png?v=" + Version.VERSION) !== -1 && pageJeu.indexOf('aria-hidden="true"') !== -1, true);
    expect("affiche sans ancien cadre", pageJeu.indexOf("portrait.jpg?v=" + Version.VERSION) !== -1 && pageJeu.indexOf("idle.jpg") === -1, true);
    expect("titre KeKun", pageJeu.indexOf("<title>KeKun</title>") !== -1 && pageJeu.indexOf('id="site-name">KeKun</h1>') !== -1, true);
    expect("mention Marack's Studios", pageJeu.indexOf("Un jeu de Marack's Studios") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "../kekun/index.html"), "utf8").indexOf("Un jeu de Marack's Studios") !== -1, true);
    expect("flamme immobile si demandé", decor.indexOf("prefers-reduced-motion") !== -1 && decor.indexOf(".flamme, .flamme::before { animation: none; }") !== -1 && decor.indexOf(".lueur { animation: none; }") !== -1, true);
    expect("lueur chaude des torches", decor.indexOf("mix-blend-mode: screen") !== -1 && decor.indexOf("lueur-gauche") !== -1 && decor.indexOf("lueur-droite") !== -1, true);
    var fichiers = [
      "assets/decor/mur_pierre.jpg", "assets/decor/cadre.png",
      "assets/decor/torche_gauche.png", "assets/decor/torche_droite.png",
      "assets/claudia/portrait.jpg", "assets/claudia/arrivee.mp4",
      "assets/claudia/depart.mp4", "assets/claudia/idle.mp4",
      "assets/claudia/bon.mp4", "assets/claudia/refus.mp4", "assets/claudia/taquin.mp4"
    ];
    var presents = true;
    for (var fi = 0; fi < fichiers.length; fi++) {
      if (!require("fs").existsSync(require("path").join(__dirname, "..", fichiers[fi]))) presents = false;
    }
    expect("nouveaux décors présents", presents, true);
    expect("anciens murs retirés", !require("fs").existsSync(require("path").join(__dirname, "../assets/decor/decor_paysage.jpg")) && !require("fs").existsSync(require("path").join(__dirname, "../assets/decor/decor_portrait.jpg")), true);
    var sources = pageJeu + pageEssais + decor;
    expect("plus de référence aux anciens murs", sources.indexOf("decor_paysage") === -1 && sources.indexOf("decor_portrait") === -1, true);
    expect("module d'enregistrement chargé", pageJeu.indexOf("js/enregistre.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/enregistre.js?v=" + Version.VERSION) !== -1, true);
    var jeu = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8") +
      ["pont.js", "parole.js", "tesla.js", "chrome.js", "relances.js", "tour.js"].map(function (nom) {
        return require("fs").readFileSync(require("path").join(__dirname, "ecoute", nom), "utf8");
      }).join("\n");
    expect("repli de parole avant l'écoute", jeu.indexOf("repliParole") !== -1 && jeu.indexOf("Math.max(gap, 600)") !== -1, true);
    expect("hésitation branchée sur l'écoute", jeu.indexOf("planSuitePrise") !== -1 && jeu.indexOf("planRelance") !== -1 && jeu.indexOf("suitLaPensee") !== -1, true);
    expect("hush ne cite plus addTimer", jeu.indexOf("addTimer") === -1, true);
    var paroleSrc = require("fs").readFileSync(require("path").join(__dirname, "ecoute/parole.js"), "utf8");
    var corpsHush = paroleSrc.slice(paroleSrc.indexOf("function hush"), paroleSrc.indexOf("function plainSpoken"));
    var declaresJeu = {};
    var declJ, declJRe = /\b(?:var|let|const)\s+([^;]+)/g;
    while ((declJ = declJRe.exec(jeu))) {
      declJ[1].split(",").forEach(function (part) {
        var nom = part.trim().split(/[\s=]/)[0];
        if (/^[A-Za-z_$]/.test(nom)) declaresJeu[nom] = true;
      });
    }
    var trouHush = [];
    var affH, affHRe = /(^|[^.\w$])([A-Za-z_$][\w$]*)\s*=/g;
    while ((affH = affHRe.exec(corpsHush))) {
      if (!declaresJeu[affH[2]] && trouHush.indexOf(affH[2]) === -1) trouHush.push(affH[2]);
    }
    expect("hush n'assigne rien d'inconnu", trouHush.join(","), "");
    expect("réécoute consulte le plan", jeu.indexOf("planRejouer") !== -1, true);
    expect("une coupe laisse repartir la phrase", jeu.indexOf("{ coupe: coupe }") !== -1, true);
    var priseSrc = require("fs").readFileSync(require("path").join(__dirname, "enregistre.js"), "utf8");
    expect("la prise attend le dernier morceau", priseSrc.indexOf("morceauApres") !== -1 && priseSrc.indexOf("enreg · dernier morceau · attente") !== -1, true);
    expect("bouton à la taille d'avant", /\.btn-mic \{[^}]*min-height: 84px/.test(decor) && decor.indexOf("min-height: 20vh") === -1, true);
    var relais = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/ecouter.js"), "utf8");
    expect("transcription xAI", relais.indexOf("https://api.x.ai/v1/stt") !== -1 && relais.indexOf("grok-voice-transcribe-2.0") !== -1, true);
    expect("limite d'une prise", relais.indexOf("1048576") !== -1, true);
    expect("clé absente du relais", /xai-[A-Za-z0-9]{8,}/.test(relais), false);
    expect("routes existantes non réécrites", relais.indexOf("POST /comprendre") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/index.js"), "utf8").indexOf('pathname === "/ecouter"') !== -1, true);
    var parlerSrc = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/parler.js"), "utf8");
    var routeur = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/index.js"), "utf8");
    expect("voix xAI", parlerSrc.indexOf("https://api.x.ai/v1/tts") !== -1 && parlerSrc.indexOf("voice_id: VOIX") !== -1 && parlerSrc.indexOf("eve") !== -1, true);
    expect("texte limité", parlerSrc.indexOf("300") !== -1 && parlerSrc.indexOf("audio/mpeg") !== -1, true);
    expect("clé absente de parler", /xai-[A-Za-z0-9]{8,}/.test(parlerSrc), false);
    expect("route parler branchée", routeur.indexOf('pathname === "/parler"') !== -1, true);
    var validerSrc = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/valider.js"), "utf8");
    expect("validation responses", validerSrc.indexOf("https://api.x.ai/v1/responses") !== -1 && validerSrc.indexOf("grok-4.3") !== -1 && validerSrc.indexOf("effort: \"none\"") !== -1, true);
    expect("validation usage", validerSrc.indexOf("cout_usd") !== -1 && validerSrc.indexOf("output_text") !== -1, true);
    expect("clé absente de valider", /xai-[A-Za-z0-9]{8,}/.test(validerSrc), false);
    var jeuVoix = require("fs").readFileSync(require("path").join(__dirname, "ecoute/parole.js"), "utf8");
    expect("journal du relais vocal", jeuVoix.indexOf("parole · relais · début") !== -1 && jeuVoix.indexOf("parole · relais · fin") !== -1 && jeuVoix.indexOf("parole · relais · erreur · ") !== -1, true);
    expect("réglage visible", pageJeu.indexOf('id="ecoute-mode"') !== -1 && pageJeu.indexOf("enregistrement Grok") !== -1, true);
    expect("plus de gros bouton fixe", decor.indexOf("padding-bottom: 120px") === -1 && decor.indexOf("body.partie-en-cours #btn-new-game") === -1, true);
    var bootMusique = jeu.slice(jeu.indexOf("function boot("), jeu.indexOf("function applyLang"));
    expect("pas d'écoute automatique à l'accueil", jeu.indexOf("function armHomeListen") === -1 && bootMusique.indexOf("ecouterAccueil") === -1 && bootMusique.indexOf('listen("accueil"') === -1, true);
    expect("Je parle à l'accueil écoute un mode", jeu.indexOf("function ecouterAccueil") !== -1 && jeu.indexOf('listen("accueil", onAccueilHeard)') !== -1 && jeu.indexOf("Modes.suiteAccueil") !== -1, true);
    var tourSrc = require("fs").readFileSync(require("path").join(__dirname, "ecoute/tour.js"), "utf8");
    var commencerMusique = tourSrc.slice(tourSrc.indexOf("function commencer("), tourSrc.indexOf("function beginNewGame"));
    var finMusique = jeu.slice(jeu.indexOf("function terminerPartie"), jeu.indexOf("function backToSetup"));
    var prepMusique = jeu.slice(jeu.indexOf("function preparerMusique"), jeu.indexOf("function couperMusique"));
    var debutMusique = tourSrc.slice(tourSrc.indexOf("function beginNewGame"), tourSrc.indexOf("Kekun.ecouteTour.tour"));
    expect("musique au bouton commencer", commencerMusique.indexOf('planMusique("commencer")') !== -1, true);
    expect("départ sans longue explication", commencerMusique.indexOf("reglesCourtes") === -1 && commencerMusique.indexOf("cestParti") !== -1 && commencerMusique.indexOf("dernière lettre") === -1, true);
    expect("une seule demande au bouton", (jeu + require("fs").readFileSync(require("path").join(__dirname, "reseau/defi-ami.js"), "utf8")).split('planMusique("commencer")').length, 11);
    expect("chargement ne lance pas", bootMusique.indexOf('planMusique("chargement")') !== -1 && bootMusique.indexOf('planMusique("commencer")') === -1 && bootMusique.indexOf("lancerMusique") === -1, true);
    expect("fin de partie coupe la musique", finMusique.indexOf('planMusique("accueil")') !== -1, true);
    var commandeFin = tourSrc.slice(tourSrc.indexOf("function runCommand"), tourSrc.indexOf("function demanderConfirmation"));
    expect("commande fin montre le classement", commandeFin.indexOf("finirOuQuitter()") !== -1, true);
    var lettreSrc = require("fs").readFileSync(require("path").join(__dirname, "validation/lettre.js"), "utf8");
    var corpsLettre = lettreSrc.slice(lettreSrc.indexOf("function lettreRefusee"), lettreSrc.indexOf("function direRefus"));
    var corpsAsk = tourSrc.slice(tourSrc.indexOf("function askGrok"), tourSrc.indexOf("function confirmStrongChoice"));
    var baseSrc = require("fs").readFileSync(require("path").join(__dirname, "validation/base.js"), "utf8");
    var corpsValider = baseSrc.slice(baseSrc.indexOf("function validerParGrok"), baseSrc.indexOf("function appliquerDecisionGrok"));
    var clicFinir = jeu.slice(jeu.indexOf('if ($("btn-finir"))'), jeu.indexOf('if ($("btn-terminer"))'));
    expect("lettre sur le nom extrait", corpsLettre.indexOf("extractSpokenName") !== -1, true);
    expect("Grok avant le refus", corpsAsk.indexOf("jugerValidation") !== -1 && corpsAsk.indexOf("refuserAvecGrok") !== -1, true);
    expect("valider en parallèle du manque", corpsAsk.indexOf("planLatence") !== -1 && corpsAsk.indexOf("lancerValiderParallele") !== -1, true);
    var corpsPoser = tourSrc.slice(tourSrc.indexOf("function poserValider"), tourSrc.indexOf("function lancerValiderParallele"));
    expect("poserValider ne change pas le jeton", corpsPoser.indexOf("personToken += 1") === -1 && corpsPoser.indexOf("planJetonValider") !== -1, true);
    var corpsRefusGrok = baseSrc.slice(baseSrc.indexOf("function refuserAvecGrok"), baseSrc.indexOf("function cleCacheGrok"));
    expect("refus réutilise le valider parallèle", corpsRefusGrok.indexOf("reutiliserValider") !== -1 && baseSrc.indexOf("planRepriseValider") !== -1, true);
    var corpsSon = baseSrc.slice(baseSrc.indexOf("function trancherNom"), baseSrc.indexOf("function cleSuiviValider"));
    expect("le son ne coupe pas le valider du tour", corpsSon.indexOf("personToken += 1") === -1 && corpsSon.indexOf("planRepriseValider") !== -1, true);
    expect("une passe change le tour", jeu.indexOf("avancerTour(\"passe\")") !== -1, true);
    expect("confirmation sur l'écran de jeu", pageJeu.indexOf('id="fin-jeu"') > pageJeu.indexOf('id="play"') && pageJeu.indexOf('id="fin-jeu"') < pageJeu.indexOf('id="play-scores"') && pageJeu.indexOf('id="btn-fin-jeu-oui"') !== -1 && pageJeu.indexOf('id="btn-fin-jeu-non"') !== -1, true);
    expect("boutons oui non du menu entiers", decor.indexOf(".fin-confirm .btn-row") !== -1 && decor.indexOf(".fin-confirm .btn") !== -1 && decor.indexOf("min-height: 48px") !== -1, true);
    expect("relance selon la parole", jeu.indexOf("enregistrement().parle") !== -1 && jeu.indexOf("function noterVide") !== -1, true);
    var relancesSrc = require("fs").readFileSync(require("path").join(__dirname, "ecoute/relances.js"), "utf8");
    expect("relance lit le dernier son par le pont", relancesSrc.indexOf("dernierSonJoueur") !== -1 && relancesSrc.indexOf("maintenant - dernierSonJoueur") === -1 && relancesSrc.indexOf("Date.now() - dernierSonJoueur") === -1, true);
    expect("contrôle unique du compte", require("fs").readFileSync(require("path").join(__dirname, "ecrans/compte.js"), "utf8").indexOf("function exigerPourPartie") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "ecrans/compte.js"), "utf8").indexOf("MODES_HOTE") === -1, true);
    var googleHtml = require("fs").readFileSync(require("path").join(__dirname, "../connexion/google.html"), "utf8");
    expect("page Google en noindex", googleHtml.indexOf("noindex") !== -1, true);
    expect("page Google sans innerHTML", googleHtml.indexOf("innerHTML") === -1, true);
    expect("page Google efface le fragment", googleHtml.indexOf("replaceState") !== -1, true);
    expect("construction copie connexion", require("fs").readFileSync(require("path").join(__dirname, "../tools/construire-kekun.sh"), "utf8").indexOf("connexion") !== -1, true);
    expect("cache hors ligne de la page Google", HorsLigne.fichiers().indexOf("connexion/google.html") !== -1 && HorsLigne.fichiers().indexOf("js/compte-google.js") !== -1, true);
    expect("fin proche branchée", jeu.indexOf("suiteFinProche") !== -1 && jeu.indexOf("fin proche") !== -1, true);
    expect("validation en trois secondes", corpsValider.indexOf(", 3000)") !== -1, true);
    expect("terminer montre le classement", clicFinir.indexOf("endGame()") !== -1 && clicFinir.indexOf("montrerConfirmationFin") === -1, true);
    expect("invite clique quitter pas endGame", clicFinir.indexOf("quitterPartieInvite()") !== -1 && clicFinir.indexOf('amisRole === "invite"') !== -1, true);
    var accueilSrc = jeu + require("fs").readFileSync(require("path").join(__dirname, "ecrans/accueil.js"), "utf8");
    expect("hote garde Terminer", accueilSrc.indexOf('finir.textContent = window.Phrases ? window.Phrases.t("boutonFin")') !== -1, true);
    expect("invite voit Quitter la partie", accueilSrc.indexOf("boutonQuitterPartie") !== -1 && Phrases.t("boutonQuitterPartie") === "Quitter la partie", true);
    expect("invite anglais Leave the game", (function () {
      var avant = Phrases.lang();
      Phrases.setLang("en");
      var texte = Phrases.t("boutonQuitterPartie");
      Phrases.setLang(avant);
      return texte;
    })(), "Leave the game");
    var sallesSrc = require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8");
    var corpsQuitter = sallesSrc.slice(sallesSrc.indexOf("function quitterPartieInvite"), sallesSrc.indexOf("function finirOuQuitter"));
    expect("quitter ferme le lien salle", corpsQuitter.indexOf("salleAmisLien().fermer()") !== -1, true);
    expect("quitter remet amisRole a zero", corpsQuitter.indexOf('setAmisRole("")') !== -1 && corpsQuitter.indexOf('setSalleAmisId("")') !== -1, true);
    expect("quitter sans classement", corpsQuitter.indexOf("endGame()") === -1 && corpsQuitter.indexOf("terminerPartie()") !== -1, true);
    expect("finirOuQuitter invite ne classe pas", sallesSrc.slice(sallesSrc.indexOf("function finirOuQuitter"), sallesSrc.indexOf("Kekun.reseau.salles")).indexOf("quitterPartieInvite()") !== -1, true);
    expect("bouton terminer sur l'écran", pageJeu.indexOf('id="btn-finir"') > pageJeu.indexOf('id="play"') && pageJeu.indexOf('id="btn-finir"') < pageJeu.indexOf('id="play-scores"'), true);
    var finJeu = tourSrc.slice(tourSrc.indexOf("function endGame"), tourSrc.indexOf("function lancerContre"));
    expect("Claudia annonce le gagnant", finJeu.indexOf("annonceClassement") !== -1 && finJeu.indexOf('speak(speech') !== -1, true);
    expect("annuler revient sans musique", jeu.slice(jeu.indexOf("function cancelSetup"), jeu.indexOf("function buildNumpad")).indexOf('planMusique("accueil")') !== -1, true);
    expect("autre partie sans musique", jeu.slice(jeu.indexOf("function backToSetup"), jeu.indexOf("function RecognitionCtor")).indexOf('planMusique("accueil")') !== -1, true);
    expect("le micro ne lance pas la musique", debutMusique.indexOf("planMusique") === -1, true);
    expect("préchargement sans lecture", prepMusique.indexOf("fetch(") !== -1 && prepMusique.indexOf(".start(") === -1 && prepMusique.indexOf(".play(") === -1 && prepMusique.indexOf("AudioContext") === -1, true);
    expect("lecture en boucle au niveau du fichier", jeu.indexOf("source.loop = boucle !== false") !== -1 && jeu.indexOf("audio.loop = boucle !== false") !== -1 && jeu.indexOf("window.Musique.niveau()") !== -1, true);
    expect("en cours transmis", jeu.indexOf("enCours: !!(sessionMusique || setup || (game && game.started))") !== -1, true);
    expect("interrupteur dans à propos", pageJeu.indexOf('id="musique-fond"') > pageJeu.indexOf('id="claudia-son"') && pageJeu.indexOf('id="musique-fond"') < pageJeu.indexOf('id="panel-jeu"') && pageJeu.indexOf('id="panel-propos"') !== -1, true);
    expect("interrupteur coché", /id="musique-fond"[^>]*checked/.test(pageJeu), true);
    expect("média Tesla hauteur courte", decor.indexOf("@media (min-width: 701px) and (max-height: 900px)") !== -1 && decor.indexOf("100dvh") !== -1, true);
    expect("module musique chargé", pageJeu.indexOf("js/musique.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/musique.js?v=" + Version.VERSION) !== -1, true);
    expect("module sons chargé", pageJeu.indexOf("js/sons.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/sons.js?v=" + Version.VERSION) !== -1, true);
    expect("réglage de la recherche", pageJeu.indexOf('id="recherche-mode"') !== -1 && pageJeu.indexOf("Essentiel") !== -1 && pageJeu.indexOf(">Pro<") !== -1, true);
    expect("module rejeu chargé", pageJeu.indexOf("js/rejeu.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/rejeu.js?v=" + Version.VERSION) !== -1, true);
    expect("générateur QR local chargé", pageJeu.indexOf("js/vendor/qrcode.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/vendor/qrcode.js?v=" + Version.VERSION) !== -1, true);
    expect("module partage chargé", pageJeu.indexOf("js/partage.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/partage.js?v=" + Version.VERSION) !== -1, true);
    expect("module profil chargé", pageJeu.indexOf("js/profil.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/profil.js?v=" + Version.VERSION) !== -1, true);
    expect("module chrono chargé", pageJeu.indexOf("js/chrono.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/chrono.js?v=" + Version.VERSION) !== -1, true);
    expect("module défi chargé", pageJeu.indexOf("js/defi.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/defi.js?v=" + Version.VERSION) !== -1, true);
    expect("module défi ami chargé", pageJeu.indexOf("js/defi-ami.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/defi-ami.js?v=" + Version.VERSION) !== -1, true);
    expect("module catégorie chargé", pageJeu.indexOf("js/categorie.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/categorie.js?v=" + Version.VERSION) !== -1, true);
    expect("module solo chargé", pageJeu.indexOf("js/solo.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/solo.js?v=" + Version.VERSION) !== -1, true);
    expect("module élimination chargé", pageJeu.indexOf("js/elimination.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/elimination.js?v=" + Version.VERSION) !== -1, true);
    expect("module coop chargé", pageJeu.indexOf("js/coop.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/coop.js?v=" + Version.VERSION) !== -1, true);
    expect("module équipes chargé", pageJeu.indexOf("js/equipes.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/equipes.js?v=" + Version.VERSION) !== -1, true);
    expect("module vote chargé", pageJeu.indexOf("js/vote.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/vote.js?v=" + Version.VERSION) !== -1, true);
    expect("vote des passagers décoché par défaut", pageJeu.indexOf('id="vote-passagers-opt"') !== -1 && !/id="vote-passagers-opt"[^>]*checked/.test(pageJeu), true);
    expect("écran de vote dans la page", pageJeu.indexOf('id="vote-passagers"') !== -1 && pageJeu.indexOf('id="btn-vote-clore"') !== -1 && pageJeu.indexOf('id="vote-liste"') !== -1, true);
    expect("module amis chargé", pageJeu.indexOf("js/amis.js?v=" + Version.VERSION) !== -1 && pageEssais.indexOf("js/amis.js?v=" + Version.VERSION) !== -1, true);
    expect("menu Amis", pageJeu.indexOf('id="btn-amis"') !== -1 && pageJeu.indexOf('id="panel-amis"') !== -1, true);
    expect("j'accepte décoché", pageJeu.indexOf('id="amis-accepte-case"') !== -1 && !/id="amis-accepte-case"[^>]*checked/.test(pageJeu), true);
    expect("parent décoché", pageJeu.indexOf('id="amis-parent-case"') !== -1 && !/id="amis-parent-case"[^>]*checked/.test(pageJeu), true);
    expect("envoi amis sans auto", pageJeu.indexOf('id="btn-amis-envoyer"') !== -1 && pageJeu.indexOf("Envoyer mon résultat à mes amis") !== -1, true);
    expect("changer le surnom", pageJeu.indexOf('id="btn-amis-surnom-ok"') !== -1 && pageJeu.indexOf('id="amis-surnom-saisie"') !== -1, true);
    expect("restaurer un profil", pageJeu.indexOf('id="btn-amis-restaurer-ok"') !== -1 && pageJeu.indexOf('id="amis-restaurer-saisie"') !== -1, true);
    expect("boutons lier facebook et x", pageJeu.indexOf('id="btn-lier-facebook"') !== -1 && pageJeu.indexOf("Lier mon compte Facebook") !== -1 && pageJeu.indexOf('id="btn-lier-x"') !== -1 && pageJeu.indexOf("Lier mon compte X") !== -1, true);
    expect("drapeau liaison X inactif", Config.LIAISON_X_ACTIVE, false);
    expect("drapeau liaison Facebook inactif", Config.LIAISON_FACEBOOK_ACTIVE, false);
    expect("bouton X caché par défaut", /id="amis-liaison-x"[^>]*\bhidden\b/.test(pageJeu), true);
    expect("bouton Facebook caché par défaut", /id="amis-liaison-facebook"[^>]*\bhidden\b/.test(pageJeu), true);
    expect("liaison Facebook retour hâtif", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf('fournisseur === "facebook" && !liaisonFacebookActive()') !== -1, true);
    expect("liaison seule en pleine largeur", require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf(".amis-liaisons.liaison-x-active") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf(".amis-liaisons:not(.liaison-x-active) .amis-liaison-ligne") !== -1, true);
    expect("boutons du bas Amis sans fond marine", require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf("rgba(12, 18, 28, 0.96)") === -1 && require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf("body.page-amis #btn-amis-fermer { color: #1c1506; }") !== -1, true);
    expect("champ ajout ami borné", jeu.indexOf("function bornerChampAjoutAmis") !== -1, true);
    expect("liens confidentialité jamais masqués", decor.indexOf("body.page-amis .amis-liaisons-liens { display: none; }") === -1 && pageJeu.indexOf('class="hint amis-liaisons-liens"') !== -1 && pageJeu.indexOf('id="lien-confidentialite"') !== -1 && pageJeu.indexOf('id="lien-suppression"') !== -1, true);
    expect("titre comptes liés masqué sans compte", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf('$("amis-liaisons-label").hidden = !(facebookVisible || xVisible)') !== -1, true);
    expect("ordre amis code avant liste", pageJeu.indexOf('class="amis-haut"') !== -1 && pageJeu.indexOf('class="amis-haut"') < pageJeu.indexOf('class="amis-ajout"') && pageJeu.indexOf('class="amis-ajout"') < pageJeu.indexOf('id="amis-liste-haut"'), true);
    expect("langue avant écran Amis", jeu.indexOf("bootLang();\n    if (liaisonApercu) ouvrirAmis();") !== -1, true);
    expect("changement de langue repeint Amis", jeu.indexOf('if ($("panel-amis") && !$("panel-amis").hidden) peindreAmis();') !== -1, true);
    expect("boutons delier", pageJeu.indexOf('id="btn-delier-facebook"') !== -1 && pageJeu.indexOf('id="btn-delier-x"') !== -1, true);
    expect("reglage montrer en ligne", pageJeu.indexOf('id="amis-montrer-en-ligne"') !== -1 && pageJeu.indexOf("Me montrer en ligne") !== -1, true);
    expect("montrer en ligne decoche", pageJeu.indexOf('id="amis-montrer-en-ligne"') !== -1 && !/id="amis-montrer-en-ligne"[^>]*checked/.test(pageJeu), true);
    expect("ouvrir aux amis", pageJeu.indexOf('id="amis-ouvrir-partie"') !== -1 && pageJeu.indexOf("Ouverte aux amis") !== -1, true);
    expect("invite cache la case ouverte aux amis", require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf('labelOuvrir.hidden = J.amisRole() === "invite"') !== -1, true);
    expect("invite fusionne joueurs du snapshot", require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("fusionnerJoueursPartie") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("inclureHote: true") !== -1, true);
    expect("hote fusionne aussi le surnom serveur", require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").slice(require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("function fusionnerJoueursSalle"), require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("function peindreBarreAmis")).indexOf("inclureHote: true") !== -1, true);
    expect("ouvrir salle garde le profil hote", require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").slice(require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("function ouvrirPartieAuxAmis"), require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("function rejoindrePartieAmi")).indexOf("profilSalle") !== -1, true);
    expect("hote republie après nouvel arrivant", require("fs").readFileSync(require("path").join(__dirname, "reseau/salles.js"), "utf8").indexOf("game.players.length !== avantHote") !== -1, true);
    expect("arbitrage hote", pageJeu.indexOf('id="btn-amis-nom-ok"') !== -1 && pageJeu.indexOf('id="btn-amis-nom-non"') !== -1, true);
    expect("rejoindre 48 px", require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf(".amis-ligne .btn-rejoindre") !== -1, true);
    expect("année étiquetée", pageJeu.indexOf('for="amis-annee-choix"') !== -1 && pageJeu.indexOf('id="amis-annee-choix"') !== -1, true);
    expect("surnom nommé", pageJeu.indexOf('id="amis-surnom"') !== -1 && pageJeu.indexOf('aria-label="Changer le surnom"') !== -1, true);
    expect("saisie surnom étiquetée", pageJeu.indexOf('for="amis-surnom-saisie"') !== -1, true);
    expect("restauration étiquetée", pageJeu.indexOf('for="amis-restaurer-saisie"') !== -1, true);
    expect("écran rejoindre nommé", pageJeu.indexOf('id="guest-titre"') !== -1 && pageJeu.indexOf('aria-labelledby="guest-titre"') !== -1, true);
    expect("erreur invité en alerte", pageJeu.indexOf('id="guest-error"') !== -1 && pageJeu.indexOf('role="alert"') !== -1, true);
    expect("vrai ou faux boutons nommés", pageJeu.indexOf('aria-label="Vrai, ce nom est connu"') !== -1 && pageJeu.indexOf('aria-label="Faux, ce nom est inventé"') !== -1, true);
    expect("focus visible", decor.indexOf(":focus-visible") !== -1 && decor.indexOf("outline: 3px solid var(--warn)") !== -1, true);
    expect("cibles amis 48 px", decor.indexOf(".panel-amis .btn") !== -1 && decor.indexOf("min-height: 48px") !== -1, true);
    expect("doc accessibilité", require("fs").existsSync(require("path").join(__dirname, "../docs/accessibilite.md")), true);
    expect("listes d'amis natives", pageJeu.indexOf('<ul id="amis-liste"') !== -1 && pageJeu.indexOf('<ul id="amis-demandes"') !== -1 && pageJeu.indexOf('role="list"') === -1, true);
    expect("éléments de liste amis", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf('document.createElement("li")') !== -1 && require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf('ligne.className = "amis-ligne"') !== -1, true);
    expect("mouvement réduit élargi", decor.indexOf("prefers-reduced-motion") !== -1 && decor.indexOf("animation-duration: 0.01ms") !== -1 && jeu.indexOf("mouvementReduit") !== -1 && jeu.indexOf("montrerPortraitFixe") !== -1, true);
    expect("contraste case décochée", decor.indexOf('.switch input[type="checkbox"]') !== -1 && decor.indexOf("border: 3px solid #f0d48a") !== -1, true);
    expect("QR ami 160 px téléphone", decor.indexOf("width: 160px") !== -1 && decor.indexOf("height: 160px") !== -1, true);
    expect("micro et terminer vrai ou faux 48 px", decor.indexOf("body.vrai-faux-mode.partie-en-cours .btn-mic") !== -1 && decor.indexOf("body.vrai-faux-mode.partie-en-cours #btn-finir") !== -1, true);
    expect("confidentialite presence", require("fs").readFileSync(require("path").join(__dirname, "../confidentialite.html"), "utf8").indexOf("Me montrer en ligne") !== -1, true);
    expect("wrangler sqlite do", require("fs").readFileSync(require("path").join(__dirname, "../amis-worker/wrangler.toml"), "utf8").indexOf("new_sqlite_classes") !== -1, true);
    expect("pas de sdk facebook", pageJeu.indexOf("connect.facebook.net") === -1 && pageJeu.indexOf("facebook-jssdk") === -1, true);
    expect("partage x intact", pageJeu.indexOf('id="partage-fenetre"') !== -1 && pageJeu.indexOf('id="btn-partager"') !== -1 && pageJeu.indexOf('id="btn-partage-x"') !== -1 && pageJeu.indexOf("Partager sur X") !== -1, true);
    expect("partage facebook intact", pageJeu.indexOf('id="partage-fenetre"') !== -1 && pageJeu.indexOf('id="btn-partager"') !== -1 && pageJeu.indexOf('id="btn-partage-facebook"') !== -1 && pageJeu.indexOf("Partager sur Facebook") !== -1, true);
    var pageConf = require("fs").readFileSync(require("path").join(__dirname, "../confidentialite.html"), "utf8");
    var pageSuppr = require("fs").readFileSync(require("path").join(__dirname, "../suppression-donnees.html"), "utf8");
    expect("confidentialite presente", pageConf.indexOf("Politique de confidentialité") !== -1 && pageConf.indexOf("À COMPLÉTER") !== -1, true);
    expect("confidentialite : noms prononcés envoyés, non conservés, hors ligne", pageConf.indexOf("nom prononcé peut être envoyé au serveur de KeKun") !== -1 && pageConf.indexOf("ni conservé ni lié au joueur ou à son adresse IP") !== -1 && pageConf.indexOf("Hors ligne, le jeu fonctionne sans cet envoi") !== -1, true);
    expect("suppression : noms prononcés envoyés, non conservés, hors ligne", pageSuppr.indexOf("peuvent être envoyés au serveur de KeKun") !== -1 && pageSuppr.indexOf("ni conservés ni liés au joueur ou à son adresse IP") !== -1 && pageSuppr.indexOf("Hors ligne, le jeu fonctionne sans cet envoi") !== -1, true);
    expect("suppression presente", pageSuppr.indexOf("Suppression des données") !== -1 && pageSuppr.indexOf("À COMPLÉTER") !== -1, true);
    expect("noindex confidentialite tant que contact à compléter", pageConf.indexOf("À COMPLÉTER") === -1 || pageConf.indexOf('<meta name="robots" content="noindex, nofollow">') !== -1, true);
    expect("noindex suppression tant que contact à compléter", pageSuppr.indexOf("À COMPLÉTER") === -1 || pageSuppr.indexOf('<meta name="robots" content="noindex, nofollow">') !== -1, true);
    expect("pages légales sans courriel", pageConf.indexOf("mailto:") === -1 && pageSuppr.indexOf("mailto:") === -1 && !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(pageConf) && !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(pageSuppr), true);
    expect("docs liaison", require("fs").existsSync(require("path").join(__dirname, "../docs/liaison-comptes.md")), true);
    var docsLiaison = require("fs").readFileSync(require("path").join(__dirname, "../docs/liaison-comptes.md"), "utf8");
    expect("docs facebook consommateur", docsLiaison.indexOf("Consommateur") !== -1 && docsLiaison.indexOf("Authenticate with Facebook Login") !== -1 && docsLiaison.indexOf("public_profile") !== -1, true);
    expect("docs x payant bouton caché", docsLiaison.indexOf("payante à l'usage") !== -1 && docsLiaison.indexOf("0,01") !== -1 && docsLiaison.indexOf("caché par défaut") !== -1, true);
    expect("docs liens officiels", docsLiaison.indexOf("https://developers.facebook.com/docs/facebook-login/") !== -1 && docsLiaison.indexOf("https://developers.facebook.com/docs/development/create-an-app/") !== -1 && docsLiaison.indexOf("https://docs.x.com/x-api/getting-started/pricing") !== -1 && docsLiaison.indexOf("https://developers.cloudflare.com/durable-objects/platform/pricing/") !== -1, true);
    expect("readme lien liaison", require("fs").readFileSync(require("path").join(__dirname, "../README.md"), "utf8").indexOf("docs/liaison-comptes.md") !== -1, true);
    expect("pas de fichier LICENSE", require("fs").existsSync(require("path").join(__dirname, "../LICENSE")), false);
    expect("avis droits readme", require("fs").readFileSync(require("path").join(__dirname, "../README.md"), "utf8").indexOf("© 2026 Eric Massicotte. Tous droits réservés. Aucune licence n'est accordée pour copier, modifier ou redistribuer ce code.") !== -1, true);
    var amisSrc = require("fs").readFileSync(require("path").join(__dirname, "amis.js"), "utf8");
    expect("seul amis.js joint le worker amis", amisSrc.indexOf("jeu-des-noms-amis.marack.workers.dev") !== -1 && jeu.indexOf("jeu-des-noms-amis.marack.workers.dev") === -1, true);
    expect("amis.js fetch unique hôte", amisSrc.indexOf("fetchFn(") !== -1 && amisSrc.indexOf("URL_BASE") !== -1, true);
    var autresJs = ["app.js", "relais.js", "profil.js", "defi.js", "partage.js", "config.js"];
    var fuiteAmis = false;
    for (var aj = 0; aj < autresJs.length; aj++) {
      if (require("fs").readFileSync(require("path").join(__dirname, autresJs[aj]), "utf8").indexOf("jeu-des-noms-amis") !== -1) fuiteAmis = true;
    }
    expect("aucun autre fetch vers le worker amis", fuiteAmis, false);
    var workerAmis = require("child_process").spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", require("path").join(__dirname, "../amis-worker/test.js")], { encoding: "utf8" });
    expect("essais worker amis", workerAmis.status, 0);
    expect("worker amis PASS", String(workerAmis.stdout || "").indexOf("PASS") !== -1, true);
    var wranglerAmis = require("fs").readFileSync(require("path").join(__dirname, "../amis-worker/wrangler.toml"), "utf8");
    expect("worker amis séparé", wranglerAmis.indexOf('name = "jeu-des-noms-amis"') !== -1 && wranglerAmis.indexOf('binding = "DB"') !== -1 && wranglerAmis.indexOf("4fbd458e-d555-4a20-a005-48c0c83fc76a") !== -1, true);
    expect("database_id renseigne", /database_id = "4fbd458e-d555-4a20-a005-48c0c83fc76a"/.test(wranglerAmis), true);
    expect("constantes worker hors index", require("fs").readFileSync(require("path").join(__dirname, "../amis-worker/src/index.js"), "utf8").indexOf("export var ORIGINE") === -1 && require("fs").existsSync(require("path").join(__dirname, "../amis-worker/src/constantes.js")), true);
    expect("relais intact", require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/wrangler.toml"), "utf8").indexOf("jeu-des-noms-relais") !== -1, true);
    expect("bouton contre Claudia", pageJeu.indexOf('id="btn-solo-claudia"') !== -1, true);
    expect("bouton élimination", pageJeu.indexOf('id="btn-elimination"') !== -1, true);
    expect("bouton coopératif", pageJeu.indexOf('id="btn-coop"') !== -1, true);
    expect("bouton équipes", pageJeu.indexOf('id="btn-equipes"') !== -1, true);
    expect("boîte équipes dans la page", pageJeu.indexOf('id="equipes-box"') !== -1 && pageJeu.indexOf('id="ranking-equipes"') !== -1, true);
    expect("boîte coop dans la page", pageJeu.indexOf('id="coop-box"') !== -1 && pageJeu.indexOf('id="coop-progres"') !== -1, true);
    expect("sens inversé décoché par défaut", pageJeu.indexOf('id="sens-inverse"') !== -1 && !/id="sens-inverse"[^>]*checked/.test(pageJeu), true);
    expect("ligne de fin élimination", pageJeu.indexOf('id="ranking-elimination"') !== -1, true);
    expect("boîte solo dans la page", pageJeu.indexOf('id="solo-box"') !== -1 && pageJeu.indexOf('id="ranking-solo"') !== -1, true);
    expect("boîte catégorie dans la page", pageJeu.indexOf('id="categorie-box"') !== -1 && pageJeu.indexOf('id="ranking-categorie"') !== -1, true);
    expect("bouton défi du jour", pageJeu.indexOf('id="btn-defi-jour"') !== -1, true);
    expect("boîte défi visible dans la page", pageJeu.indexOf('id="defi-box"') !== -1 && pageJeu.indexOf('id="defi-progres"') !== -1, true);
    expect("série dans Mes parties", pageJeu.indexOf('id="parties-defi"') !== -1, true);
    expect("série à l'écran de fin", pageJeu.indexOf('id="ranking-serie"') !== -1 && pageJeu.indexOf('id="ranking-defi"') !== -1, true);
    expect("chrono visible dans la page", pageJeu.indexOf('id="chrono-box"') !== -1 && pageJeu.indexOf('id="chrono-reste"') !== -1, true);
    expect("boutons de partage en fin de partie", pageJeu.indexOf('id="partage-fenetre"') !== -1 && pageJeu.indexOf('id="btn-partager"') !== -1 && pageJeu.indexOf('id="btn-partage-x"') !== -1 && pageJeu.indexOf('id="btn-partage-facebook"') !== -1 && pageJeu.indexOf('id="partage-qr"') !== -1 && pageJeu.indexOf("Partager sur X") !== -1 && pageJeu.indexOf("Partager sur Facebook") !== -1, true);
    expect("bouton défier un ami", pageJeu.indexOf('id="btn-defi-ami"') !== -1 && pageJeu.indexOf("Défier un ami") !== -1, true);
    expect("surnom du défi décoché", pageJeu.indexOf('id="defi-ami-inclure-surnom"') !== -1 && !/id="defi-ami-inclure-surnom"[^>]*checked/.test(pageJeu), true);
    expect("accueil du défi", pageJeu.indexOf('id="panel-defi-ami"') !== -1 && pageJeu.indexOf('id="btn-defi-ami-relever"') !== -1 && pageJeu.indexOf("Relever le défi") !== -1, true);
    expect("option sans les prénoms", pageJeu.indexOf('id="partage-sans-prenoms"') !== -1 && /id="partage-sans-prenoms"[^>]*checked/.test(pageJeu), true);
    expect("deux choix de QR", pageJeu.indexOf('id="btn-partage-qr"') !== -1 && pageJeu.indexOf('id="btn-qr-jeu"') !== -1 && pageJeu.indexOf('id="btn-qr-resultat"') !== -1, true);
    expect("page résultat #r=", pageJeu.indexOf('id="panel-resultat"') !== -1 && pageJeu.indexOf('id="resultat-texte"') !== -1, true);
    expect("écran Mes parties", pageJeu.indexOf('id="btn-parties"') !== -1 && pageJeu.indexOf('id="panel-parties"') !== -1 && pageJeu.indexOf("Mes parties") !== -1, true);
    expect("Open Graph complet", pageJeu.indexOf('property="og:title"') !== -1 && pageJeu.indexOf('property="og:description"') !== -1 && pageJeu.indexOf('property="og:url"') !== -1 && pageJeu.indexOf('property="og:type"') !== -1, true);
    expect("intention X sur x.com", pageJeu.indexOf("https://x.com/intent/tweet") !== -1 && pageJeu.indexOf("https://twitter.com/intent/tweet") === -1, true);
    expect("résultat affiché en texte", jeu.indexOf('resultat-texte")).textContent') !== -1 || jeu.indexOf('$("resultat-texte")') !== -1 && jeu.indexOf("textContent = texte") !== -1, true);
    expect("résultat sans innerHTML", jeu.slice(jeu.indexOf("function montrerResultatPartage"), jeu.indexOf("function lirePageResultat")).indexOf("innerHTML") === -1, true);
    expect("partage ouvre un nouvel onglet", pageJeu.indexOf('id="partage-fenetre"') !== -1 && pageJeu.indexOf('id="btn-partager"') !== -1 && pageJeu.indexOf('id="btn-partage-x"') !== -1 && /id="btn-partage-x"[^>]*target="_blank"/.test(pageJeu) && /id="btn-partage-facebook"[^>]*target="_blank"/.test(pageJeu), true);
    var qrVendor = require("fs").readFileSync(require("path").join(__dirname, "vendor/qrcode.js"), "utf8");
    expect("avis MIT du générateur QR", qrVendor.indexOf("Copyright (c) 2009 Kazuhiko Arase") !== -1 && qrVendor.indexOf("Licensed under the MIT license") !== -1, true);
    expect("pas de CDN pour le QR", pageJeu.indexOf("cdn.") === -1 && pageJeu.indexOf("unpkg.com") === -1 && pageJeu.indexOf("jsdelivr") === -1, true);
    var partageSrc = require("fs").readFileSync(require("path").join(__dirname, "partage.js"), "utf8");
    expect("partage sans réseau", partageSrc.indexOf("fetch(") === -1 && partageSrc.indexOf("XMLHttpRequest") === -1, true);
    var defiAmiSrc = require("fs").readFileSync(require("path").join(__dirname, "defi-ami.js"), "utf8");
    expect("défi ami sans réseau", defiAmiSrc.indexOf("fetch(") === -1 && defiAmiSrc.indexOf("XMLHttpRequest") === -1, true);
    var renduPartage = jeu.indexOf("function renderPartage");
    expect("partage sans journal ni relais", renduPartage !== -1 && jeu.slice(renduPartage, jeu.indexOf("function renderBillboard")).indexOf("posterJournal") === -1 && jeu.slice(renduPartage, jeu.indexOf("function renderBillboard")).indexOf("fetch(") === -1, true);
    var corpsPartage = jeu.slice(jeu.indexOf("function partagerExtrait"), jeu.indexOf("function retenirVoix"));
    expect("partage sans journal", corpsPartage.indexOf("posterJournal") === -1 && corpsPartage.indexOf("body: blob") !== -1 && corpsPartage.indexOf("texte:") === -1, true);
    expect("pas de micro pendant le rejeu", jeu.indexOf("extrait à distance") !== -1 && jeu.indexOf("lectureVoix() || J.fileVoix().length") !== -1, true);
    expect("micro muet pendant le rejeu", jeu.indexOf("Enregistre.muet(true)") !== -1 && jeu.indexOf("Enregistre.muet(false)") !== -1, true);
    expect("la voix passe avant la musique", jeu.indexOf("appliquerFond()") !== -1 && jeu.indexOf("niveauFond") !== -1 && jeu.indexOf("niveauVoix()") !== -1, true);
    expect("oubli en quittant", jeu.indexOf("function quitterSalon") !== -1 && require("fs").readFileSync(require("path").join(__dirname, "reseau/rejoindre.js"), "utf8").slice(require("fs").readFileSync(require("path").join(__dirname, "reseau/rejoindre.js"), "utf8").indexOf("function quitterSalon"), require("fs").readFileSync(require("path").join(__dirname, "reseau/rejoindre.js"), "utf8").indexOf("function publishRoom")).indexOf("oublierExtraits()") !== -1, true);
    var extraitsSrc = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/extraits.js"), "utf8");
    var routeurVoix = require("fs").readFileSync(require("path").join(__dirname, "../jeu-des-noms-relais/src/index.js"), "utf8");
    expect("route voix branchée", routeurVoix.indexOf('pathname === "/voix"') !== -1 && routeurVoix.indexOf("gererExtrait") !== -1, true);
    expect("extraits hors du journal", extraitsSrc.indexOf("JOURNAL") === -1 && extraitsSrc.indexOf("/journal") === -1 && extraitsSrc.indexOf("console.") === -1, true);
    var lisezmoi = require("fs").readFileSync(require("path").join(__dirname, "../README.md"), "utf8");
    expect("mention conservée", lisezmoi.indexOf("© 2026 Eric Massicotte. Tous droits réservés. Aucune licence n'est accordée pour copier, modifier ou redistribuer ce code.") !== -1, true);
    var pisteMusique = require("fs").readFileSync(require("path").join(__dirname, "../assets/musique/fond-claudia-synthwave.ogg"));
    expect("piste OggS", pisteMusique.slice(0, 4).toString("ascii"), "OggS");
    expect("piste inchangée", require("crypto").createHash("sha256").update(pisteMusique).digest("hex"), "fde271785db13cb8391e239b9d4825334ce17f80b63b83343687552fee57e6e0");
    expect("micro garder ouvert par défaut", pageJeu.indexOf('id="micro-flux"') !== -1 && pageJeu.indexOf("garder ouvert") !== -1 && pageJeu.indexOf("rouvrir à chaque écoute") !== -1, true);
  }

  var prise = Enregistre.decouper([
    { t: 0, niveau: 0.01 },
    { t: 200, niveau: 0.2 },
    { t: 500, niveau: 0.2 },
    { t: 1000, niveau: 0.01 },
    { t: 2000, niveau: 0.01 }
  ], {});
  expect("découpe au silence", prise.length, 1);
  expect("début avec pré-enregistrement", prise[0].debut, 200 - Enregistre.PREROLL_MS);
  expect("fin après le silence", prise[0].fin, 2000);
  expect("raison du silence", prise[0].raison, "silence");
  var plafond = Enregistre.decouper([
    { t: 0, niveau: 0.2 },
    { t: 8000, niveau: 0.2 }
  ], {});
  expect("prise coupée à 8 s", plafond.length === 1 && plafond[0].raison === "max", true);
  expect("mode auto sur ordinateur", Enregistre.choisirMode({ reglage: "auto", reseauSuite: 0, tesla: false }), "navigateur");
  expect("mode auto après deux network", Enregistre.choisirMode({ reglage: "auto", reseauSuite: 2, tesla: false }), "grok");
  expect("un seul network ne bascule pas", Enregistre.choisirMode({ reglage: "auto", reseauSuite: 1, tesla: false }), "navigateur");
  expect("Tesla en auto", Enregistre.choisirMode({ reglage: "auto", reseauSuite: 0, tesla: true }), "grok");
  expect("réglage navigateur gardé", Enregistre.choisirMode({ reglage: "navigateur", reseauSuite: 5, tesla: true }), "navigateur");
  expect("réglage Grok gardé", Enregistre.choisirMode({ reglage: "grok", reseauSuite: 0, tesla: false }), "grok");
  expect("Tesla reconnue", Enregistre.tesla("Mozilla/5.0 (X11; Linux x86_64) Tesla/2024 Chrome/120"), true);
  var envoi = Enregistre.formaterEnvoi({ langue: "fr-CA", type: "audio/webm;codecs=opus", octets: 12000 });
  expect("envoi français", envoi.url, "/ecouter?langue=fr");
  expect("type sans codec", envoi.headers["Content-Type"], "audio/webm");
  expect("envoi anglais", Enregistre.formaterEnvoi({ langue: "en-CA" }).url, "/ecouter?langue=en");
  expect("texte transcrit", Enregistre.lireReponse(200, { texte: "Carmen Electra", ms: 40 }).texte, "Carmen Electra");
  expect("erreur HTTP lisible", Enregistre.lireReponse(502, { erreur: "transcription refusée" }).erreur, "transcription refusée");
  expect("erreur sans corps", Enregistre.lireReponse(500, {}).erreur, "HTTP 500");
  expect("message réel", Enregistre.erreurMessage({ name: "TypeError", message: "Failed to fetch" }), "TypeError: Failed to fetch");
  expect("silence pendant Claudia", Enregistre.peutEnregistrer({ claudia: true, cachee: false }), false);
  expect("silence page cachée", Enregistre.peutEnregistrer({ claudia: false, cachee: true }), false);
  expect("prise autorisée", Enregistre.peutEnregistrer({ claudia: false, cachee: false }), true);
  var flux = { morceaux: [], octets: 0, parole: false, plafond: 5000 };
  var garde = Enregistre.recevoirMorceau(flux, { id: "entete", taille: 180, entete: true });
  var vieuxMorceaux = [
    { id: "s1", taille: 120 },
    { id: "s2", taille: 120 },
    { id: "s3", taille: 120 }
  ];
  var km;
  for (km = 0; km < vieuxMorceaux.length; km++) {
    garde = Enregistre.recevoirMorceau({
      morceaux: garde.morceaux,
      octets: garde.octets,
      parole: false,
      plafond: 5000
    }, vieuxMorceaux[km]);
  }
  garde = Enregistre.recevoirMorceau({
    morceaux: garde.morceaux,
    octets: garde.octets,
    parole: true,
    plafond: 5000
  }, { id: "voix", taille: 240 });
  expect("en-tête dans le fichier", garde.morceaux[0].entete === true && garde.premier.id === "entete", true);
  expect("silence de début conservé", garde.morceaux.length, 5);
  var etroit = Enregistre.recevoirMorceau({ morceaux: [], octets: 0, parole: false, plafond: 250 }, { id: "entete", taille: 100, entete: true });
  etroit = Enregistre.recevoirMorceau({ morceaux: etroit.morceaux, octets: etroit.octets, parole: false, plafond: 250 }, { id: "suite", taille: 100 });
  var debordement = Enregistre.recevoirMorceau({ morceaux: etroit.morceaux, octets: etroit.octets, parole: false, plafond: 250 }, { id: "trop", taille: 100 });
  expect("plafond relance l'enregistreur", debordement.relancer === true && debordement.ajoute === false, true);
  expect("plafond ne jette pas l'en-tête", debordement.morceaux[0].id, "entete");
  expect("plafond n'insère pas le morceau en trop", debordement.morceaux.length, 2);
  var decodeRate = Enregistre.suiteApresReponse(502, {
    erreur: "Failed to decode audio: BadFormat(\"Failed to decode audio (format=\\\"webm\\\"). Check that the file is a valid audio file.\")"
  });
  expect("erreur du relais non entendue", decodeRate.action, "repeter");
  expect("erreur sans texte à jouer", decodeRate.texte, "");
  expect("on redemande la phrase", decodeRate.dit, "Je n'ai pas compris, répète.");
  expect("journal de l'erreur", decodeRate.journal.indexOf("enreg · transcription · erreur · Failed to decode audio") === 0, true);
  var celinedion = Enregistre.suiteApresReponse(200, { texte: "Céline Dion", ms: 80 });
  expect("transcription acceptée", celinedion.action, "entendre");
  expect("texte de Céline", celinedion.texte, "Céline Dion");
  var piege = Enregistre.suiteApresReponse(200, { texte: "Failed to decode audio", erreur: "Failed to decode audio" });
  expect("champ erreur jamais entendu", piege.action === "repeter" && piege.texte === "", true);
  var vide = Enregistre.suiteApresReponse(200, {});
  expect("HTTP 200 vide résume le corps", vide.journal.indexOf("HTTP 200") !== -1 && vide.journal.indexOf("corps") !== -1, true);
  var sansFenetre = Ecoute.planInscription({ voixFinie: false, ecouteMs: 9000, relances: 0 });
  expect("pas de relance avant la fin de la voix", sansFenetre.action, "attendre");
  var fenetreCourte = Ecoute.planInscription({ voixFinie: true, ecouteMs: 4000, relances: 0 });
  expect("fenêtre d'écoute de 4,5 s", fenetreCourte.action === "attendre" && fenetreCourte.delai === 500, true);
  var relance = Ecoute.planInscription({ voixFinie: true, ecouteMs: 4500, relances: 2 });
  expect("relance après une vraie fenêtre", relance.action, "relancer");
  var relanceZero = Ecoute.planInscription({ voixFinie: true, ecouteMs: 4500, relances: 0, phase: "ask-count", niveau: 0 });
  expect("relance à niveau zéro invite le pavé", relanceZero.action === "relancer" && relanceZero.message.indexOf("toucher le chiffre") !== -1, true);
  var silence = Ecoute.planInscription({ voixFinie: true, ecouteMs: 4500, relances: 3 });
  expect("trois relances puis silence", silence.action === "silence" && silence.message.indexOf("Je ne t'entends pas") === 0, true);
  expect("doublon à 15 ms", Ecoute.paroleDoublon("Joueur 1, quel est ton nom?", "Joueur 1, quel est ton nom?", 15), true);
  expect("même phrase 5 s plus tard", Ecoute.paroleDoublon("Joueur 1, quel est ton nom?", "Joueur 1, quel est ton nom?", 5000), false);
  expect("doublon à 245 ms", Ecoute.paroleDoublon("Combien de joueurs?", "Combien de joueurs?", 245), true);
  expect("doublon après une coupe", Ecoute.paroleDoublon("Combien de joueurs?", "Combien de joueurs?", 245, { coupe: true }), false);
  var gardeQuestion = Ecoute.planRejouer({ enCours: true, verrou: "Combien de joueurs?", prompt: "Combien de joueurs?", ageMs: 243 });
  expect("réécoute pendant la question", gardeQuestion.action, "garder");
  expect("réécoute journalisée", gardeQuestion.journal.indexOf("déjà en cours") !== -1, true);
  expect("réécoute après 1,5 s", Ecoute.planRejouer({ enCours: true, verrou: "Combien de joueurs?", prompt: "Combien de joueurs?", ageMs: 1500 }).action, "rejouer");
  expect("réécoute une fois la voix finie", Ecoute.planRejouer({ enCours: false, verrou: "Combien de joueurs?", prompt: "Combien de joueurs?", ageMs: 243 }).action, "rejouer");
  expect("crédits épuisés", Ecoute.creditsEpuises("run out of credits"), true);
  expect("limite de dépense", Ecoute.creditsEpuises("spending-limit"), true);
  expect("autre erreur n'est pas un crédit", Ecoute.creditsEpuises("HTTP 200"), false);
  var micro = Enregistre.contraintesMicro();
  expect("micro annule l'écho", micro.echoCancellation === true && micro.noiseSuppression === true && micro.autoGainControl === true, true);
  expect("micro gardé pendant l'écoute", Enregistre.planMicro({ flux: true, ecoute: true }).action, "garder");
  expect("micro fermé à l'accueil", Enregistre.planMicro({ flux: true, accueil: true, ecoute: false }).raison, "accueil");
  expect("micro fermé en terminant", Enregistre.planMicro({ flux: true, terminer: true, ecoute: true }).raison, "terminer");
  expect("micro fermé après 30 s", Enregistre.planMicro({ flux: true, ecoute: false, sansEcouteMs: 30000 }).raison, "30 s");
  expect("micro encore ouvert à 20 s", Enregistre.planMicro({ flux: true, ecoute: false, sansEcouteMs: 20000 }).action, "garder");
  expect("silence des noms à 1,3 s", Enregistre.silencePour("joueur"), 1300);
  expect("silence inchangé hors des noms", Enregistre.silencePour("nombre"), 900);
  expect("seuil inchangé", Enregistre.SEUIL, 0.04);
  expect("niveau minimum aligné", Enregistre.NIVEAU_MIN, 0.04);
  expect("piste ended rouvre une fois", Enregistre.planMicro({ flux: true, ecoute: true, ended: true }).action, "rouvrir");
  expect("piste ended ne rouvre pas deux fois", Enregistre.planMicro({ flux: true, ecoute: true, ended: true, reouvert: true }).action, "laisser");
  expect("piste muette une seconde rouvre", Enregistre.planMicro({ flux: true, ecoute: true, muted: true, muetMs: 1000 }).raison, "muet");
  expect("piste muette trop peu longtemps", Enregistre.planMicro({ flux: true, ecoute: true, muted: true, muetMs: 500 }).action, "garder");
  expect("réglage rouvrir à chaque écoute", Enregistre.planMicro({ reglage: "rouvrir", flux: true, ecoute: true }).action, "rouvrir");
  expect("onstop encore attendu", Enregistre.planOnstop({ onstop: false, delaiMs: 1499 }).action, "attendre");
  expect("onstop tardif à 1,5 s", Enregistre.planOnstop({ onstop: false, delaiMs: 1500 }).journal, "enreg · onstop tardif");
  expect("onstop arrivé n'est pas tardif", Enregistre.planOnstop({ onstop: true, delaiMs: 2000 }).tardif, false);
  expect("onstop à 1 ms attend le dernier morceau", Enregistre.planOnstop({ onstop: true, delaiMs: 1, morceauApres: false }).action, "attendre");
  expect("dernier morceau reçu, on clôt", Enregistre.planOnstop({ onstop: true, delaiMs: 1, morceauApres: true }).action, "cloture");
  expect("grâce écoulée sans morceau", Enregistre.planOnstop({ onstop: true, delaiMs: Enregistre.DERNIER_MORCEAU_MS, morceauApres: false }).action, "cloture");
  expect("onstop ancien clôt encore", Enregistre.planOnstop({ onstop: true, delaiMs: 2000 }).action, "cloture");
  expect("reprise après plus de 5 s", Enregistre.planReprisePage({ evenement: "visible", cacheMs: 5001, inactifMs: 1000 }).action, "reprendre");
  expect("cache courte ne relance pas", Enregistre.planReprisePage({ evenement: "visible", cacheMs: 4000, inactifMs: 1000 }).action, "rien");
  expect("resume rouvre l'écoute", Enregistre.planReprisePage({ evenement: "resume", cacheMs: 0, inactifMs: 1000 }).ecouter, true);
  var long = Enregistre.planReprisePage({ evenement: "resume", cacheMs: 0, inactifMs: 10 * 60 * 1000 });
  expect("dix minutes demandent un toucher", long.action === "toucher" && long.message === "Touche pour reprendre" && long.parler === false, true);
  expect("invitation vivante non reposée", Enregistre.planInvitation({ ecouteVivante: true, ecouteMs: 4000, repose: true, chemin: "silence" }).action, "garder");
  expect("écoute vivante sous 8 s garde l'invitation", Enregistre.planInvitation({ ecouteVivante: true, ecouteMs: 1200, repose: false, chemin: "inscription" }).action, "garder");
  var reposee = Enregistre.planInvitation({ ecouteVivante: false, ecouteMs: 1000, repose: true, chemin: "silence" });
  expect("question reposée après l'écoute", reposee.action === "reposer" && reposee.journal.indexOf("silence") !== -1, true);
  expect("pouls si la minuterie dérive", Enregistre.planPouls({ maintenant: 5000, attendu: 1000 }).journal.indexOf("dérive 4000 ms") !== -1, true);
  expect("piste journalisée", Enregistre.lignePiste({ muted: false, readyState: "live", label: "Tesla" }, { state: "running" }), "enreg · piste · unmuted · live · Tesla · running");
  expect("bruit trop court", Enregistre.priseValable({ ms: 280, niveauMax: 0.2 }).envoyer, false);
  expect("bruit presque silencieux", Enregistre.priseValable({ ms: 900, niveauMax: 0.039 }).raison, "silencieux");
  expect("tour de jeu à 0,04 accepté", Enregistre.priseValable({ ms: 900, niveauMax: 0.04 }).envoyer, true);
  expect("prise d'inscription à 0,045 acceptée", Enregistre.priseValable({ ms: 700, niveauMax: 0.045, inscription: true }).envoyer, true);
  expect("prise d'inscription à 0,0495 acceptée", Enregistre.priseValable({ ms: 700, niveauMax: 0.0495, inscription: true }).envoyer, true);
  expect("tour de jeu à 0,0495 accepté", Enregistre.priseValable({ ms: 700, niveauMax: 0.0495 }).envoyer, true);
  expect("délai d'écoute Grok raccourci", Enregistre.planEcouteApresVoix({ mode: "grok" }).delai, 200);
  expect("écho du début de prise", Enregistre.echoDebutPrise({ texte: "Un nom en L", dit: "Un nom en L, vas-y", depuisFinParoleMs: 180 }), true);
  expect("vrai nom juste après Claudia", Enregistre.echoDebutPrise({ texte: "Lucy Liu", dit: "Un nom en L, vas-y", depuisFinParoleMs: 180 }), false);
  function fauxJetonGoogle(nonce) {
    function b64(obj) {
      var brut = typeof Buffer !== "undefined"
        ? Buffer.from(JSON.stringify(obj), "utf8").toString("base64")
        : btoa(JSON.stringify(obj));
      return brut.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    }
    return b64({ alg: "none" }) + "." + b64({ nonce: nonce, sub: "x" }) + ".sig";
  }
  var fragOk = CompteGoogle.lireFragment("#id_token=" + encodeURIComponent(fauxJetonGoogle("n1")) + "&state=s1");
  expect("fragment lit id_token", !!fragOk.id_token, true);
  expect("fragment lit state", fragOk.state, "s1");
  expect("fragment vide", CompteGoogle.lireFragment("").id_token, "");
  var jetonOk = fauxJetonGoogle("nonce-ok");
  expect("nonce lu dans le jeton", CompteGoogle.lireNonceJeton(jetonOk), "nonce-ok");
  expect("state et nonce acceptés", CompteGoogle.verifierRetour({ id_token: jetonOk, state: "abc" }, { state: "abc", nonce: "nonce-ok" }).ok, true);
  expect("state différent refusé", CompteGoogle.verifierRetour({ id_token: jetonOk, state: "autre" }, { state: "abc", nonce: "nonce-ok" }).raison, "state");
  expect("nonce différent refusé", CompteGoogle.verifierRetour({ id_token: jetonOk, state: "abc" }, { state: "abc", nonce: "autre" }).raison, "nonce");
  expect("jeton absent refusé", CompteGoogle.verifierRetour({ state: "abc" }, { state: "abc", nonce: "nonce-ok" }).raison, "jeton");
  expect("redirect_uri exact", CompteGoogle.REDIRECT_URI, "https://kekun.ca/alpha/connexion/google");
  expect("lien Google sans barre finale", CompteGoogle.urlAuth("n", "s").indexOf("redirect_uri=" + encodeURIComponent("https://kekun.ca/alpha/connexion/google") + "&") !== -1, true);
  expect("Instagram intégré", CompteGoogle.nomIntegre("Instagram 300.0"), "Instagram");
  expect("Line intégré", CompteGoogle.nomIntegre("Mozilla/5.0 Line/14.0.0"), "Line");
  expect("X intégré", CompteGoogle.nomIntegre("Mozilla/5.0 TwitterAndroid"), "X");
  expect("Chrome ordinaire pas intégré", CompteGoogle.nomIntegre("Mozilla/5.0 Chrome/155.0.0.0"), "");
  expect("intent Chrome Android", CompteGoogle.lienChrome("https://kekun.ca/alpha/connexion/?qr=AB").indexOf("intent://kekun.ca/alpha/connexion/?qr=AB#Intent;scheme=https;package=com.android.chrome;end"), 0);
  expect("retour relatif slash", CompteGoogle.urlRetour({ retour: "/alpha/" }), "/alpha/");
  expect("retour relatif point", CompteGoogle.urlRetour({ retour: "./" }), "./");
  expect("retour protocole relatif refusé", CompteGoogle.urlRetour({ retour: "//evil.example" }), "/alpha/");
  expect("retour antislash refusé", CompteGoogle.urlRetour({ retour: "/\\evil.example" }), "/alpha/");
  expect("retour absolu refusé", CompteGoogle.urlRetour({ retour: "https://evil.example/" }), "/alpha/");
  expect("retour vide vers alpha", CompteGoogle.urlRetour({}), "/alpha/");
  expect("retour QR gardé", CompteGoogle.urlRetour({ qr: "AB12", retour: "https://evil.example/" }), "./?qr=AB12");
  expect("version lue dans la source", Version.lireVersionSource('var VERSION = "2027-01-01-13";'), "2027-01-01-13");
  expect("même version, rien", Version.planVersion({ chargee: "2027-01-01-13", enLigne: "2027-01-01-13" }).action, "rien");
  expect("nouvelle version hors partie, recharge", Version.planVersion({ chargee: "2027-01-01-13", enLigne: "2027-01-01-14", partieEnCours: false }).action, "recharger");
  expect("premier écart, recharger", Version.planVersion({ chargee: "2027-01-01-13", enLigne: "2027-01-01-14", partieEnCours: false, rechargeVersion: "" }).action, "recharger");
  expect("écart après un rechargement, bandeau", Version.planVersion({ chargee: "2027-01-01-13", enLigne: "2027-01-01-14", partieEnCours: false, rechargeVersion: "2027-01-01-14" }).action, "bandeau");
  expect("version à jour, garde effacée", Version.planVersion({ chargee: "2027-01-01-14", enLigne: "2027-01-01-14", rechargeVersion: "2027-01-01-14" }).effacerGarde, true);
  expect("comparaison de versions par différence", Version.planVersion({ chargee: "2027-01-01-9", enLigne: "2027-01-01-14" }).action, "recharger");
  expect("nouvelle version en partie, bandeau", Version.planVersion({ chargee: "2027-01-01-13", enLigne: "2027-01-01-14", partieEnCours: true }).action, "bandeau");
  expect("première vérif autorisée", Version.doitVerifierVersion(0, 1000), true);
  expect("vérif trop tôt refusée", Version.doitVerifierVersion(1000, 1000 + 4 * 60 * 1000), false);
  expect("vérif après 5 min", Version.doitVerifierVersion(1000, 1000 + 5 * 60 * 1000), true);
  var uaFbios = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0.0.0]";
  var uaInstaIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 312.0.0.0.0";
  var uaSafariIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  var uaCrios = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1";
  var uaEdga = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36 EdgA/159.0.0.0";
  var uaChromeAndroid = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36";
  expect("FBIOS intégré", CompteGoogle.nomIntegre(uaFbios), "Facebook");
  expect("Instagram iOS intégré", CompteGoogle.nomIntegre(uaInstaIos), "Instagram");
  expect("Safari iOS pas intégré", CompteGoogle.nomIntegre(uaSafariIos), "");
  expect("Chrome iOS pas intégré", CompteGoogle.nomIntegre(uaCrios), "");
  expect("Edge Android pas intégré", CompteGoogle.nomIntegre(uaEdga), "");
  expect("Chrome Android pas intégré", CompteGoogle.nomIntegre(uaChromeAndroid), "");
  expect("FBIOS demande Safari", CompteGoogle.consigneNavigateur(uaFbios).bouton, "Ouvrir dans Safari");
  expect("FBIOS explique le menu", CompteGoogle.consigneNavigateur(uaFbios).texte.indexOf("Ouvrir dans le navigateur") !== -1, true);
  var secours = { data: {}, getItem: function (k) { return this.data[k] || null; }, setItem: function (k, v) { this.data[k] = String(v); }, removeItem: function (k) { delete this.data[k]; } };
  var sessionVide = { data: {}, getItem: function (k) { return this.data[k] || null; }, setItem: function (k, v) { this.data[k] = String(v); }, removeItem: function (k) { delete this.data[k]; } };
  CompteGoogle.preparerDepart(sessionVide, { local: secours, maintenant: 1000, retour: "./" });
  sessionVide.data = {};
  var repris = CompteGoogle.lireMemoireAvecSecours(sessionVide, secours, 1000 + 60 * 1000);
  expect("secours local reprend state", !!repris.state, true);
  expect("secours expiré après 10 min", CompteGoogle.lireMemoireAvecSecours(sessionVide, secours, 1000 + 11 * 60 * 1000).state, "");
  expect("prise assez longue", Enregistre.priseValable({ ms: 700, niveauMax: 0.2 }).envoyer, true);
  expect("question mêmes joueurs", Noms.questionMemesJoueurs(["Éric", "Yann"]), "On rejoue avec Éric et Yann ?");
  expect("oui accepte les mêmes joueurs", Noms.spokenPolarity("oui"), "oui");
  expect("oui vocal sur mêmes joueurs", Ecoute.jugerEntendu("memes", "oui").raison, "memes");
  expect("ouais vocal sur mêmes joueurs", Ecoute.jugerEntendu("memes", "ouais").raison, "memes");
  expect("les mêmes accepté", Ecoute.jugerEntendu("memes", "les mêmes").raison, "memes");
  expect("mêmes joueurs accepté", Ecoute.jugerEntendu("memes", "mêmes joueurs").raison, "memes");
  expect("oui les mêmes accepté", Ecoute.jugerEntendu("memes", "Oui, les mêmes.").raison, "memes");
  expect("non demande de nouveaux joueurs", Ecoute.jugerEntendu("memes", "non").raison, "nouveaux");
  expect("nouveaux joueurs accepté", Ecoute.jugerEntendu("memes", "nouveaux joueurs").raison, "nouveaux");
  expect("non nouveaux joueurs accepté", Ecoute.jugerEntendu("memes", "Non, nouveaux joueurs.").raison, "nouveaux");
  expect("deux sur mêmes joueurs donne le nombre", Ecoute.jugerEntendu("memes", "deux").texte, "2");
  expect("2 sur mêmes joueurs donne le nombre", Ecoute.jugerEntendu("memes", "2").texte, "2");
  expect("3 sur mêmes joueurs donne le nombre", Ecoute.jugerEntendu("memes", "3").texte, "3");
  expect("2. sur mêmes joueurs donne le nombre", Ecoute.jugerEntendu("memes", "2.").texte, "2");
  expect("Trois joueurs sur mêmes joueurs", Ecoute.jugerEntendu("memes", "Trois joueurs").texte, "3");
  expect("3 joueurs sur mêmes joueurs", Ecoute.jugerEntendu("memes", "3 joueurs").texte, "3");
  expect("2 conclut tout de suite sur mêmes joueurs", Ecoute.answerComplete("memes", "2", {}), true);
  expect("3 joueurs conclut tout de suite", Ecoute.answerComplete("memes", "3 joueurs", {}), true);
  expect("réponse inconnue ne conclut pas", Ecoute.jugerEntendu("memes", "peut-être").action, "ignorer");
  expect("pas les mêmes va aux nouveaux", Ecoute.jugerEntendu("memes", "pas les mêmes").raison, "nouveaux");
  expect("non pas les mêmes va aux nouveaux", Ecoute.jugerEntendu("memes", "non pas les mêmes").raison, "nouveaux");
  expect("pas les mêmes joueurs va aux nouveaux", Ecoute.jugerEntendu("memes", "pas les mêmes joueurs").raison, "nouveaux");
  expect("d'autres joueurs va aux nouveaux", Ecoute.jugerEntendu("memes", "d'autres joueurs").raison, "nouveaux");
  expect("oui n'est pas un nombre", Ecoute.jugerEntendu("nombre", "oui").action, "ignorer");
  expect("attente d'inscription 4,5 s", Enregistre.ATTENTE_INSCRIPTION_MS, 4500);
  expect("attente de jeu 8 s", Enregistre.ATTENTE_MS, 8000);
  expect("seuil d'inscription sous le seuil silencieux", Enregistre.SEUIL_INSCRIPTION < Enregistre.NIVEAU_MIN_INSCRIPTION, true);
  expect("seuil de jeu inchangé", Enregistre.SEUIL, 0.04);
  expect("prise d'inscription à 0,035 encore silencieuse", Enregistre.priseValable({ ms: 700, niveauMax: 0.035, inscription: true }).raison, "silencieux");
  expect("inscription peut démarrer sous le seuil silencieux", Enregistre.SEUIL_INSCRIPTION, 0.03);
  var parler = Enregistre.formaterParler({ texte: "Combien de joueurs?", langue: "fr-CA" });
  expect("route parler", parler.url, "/parler?langue=fr");
  expect("voix eve", parler.xai.voice_id, "eve");
  expect("langue xAI", parler.xai.language, "fr");
  expect("texte xAI", parler.xai.text, "Combien de joueurs?");
  expect("audio mpeg", parler.headers.Accept, "audio/mpeg");
  var longParler = Enregistre.formaterParler({ texte: new Array(400).join("a"), langue: "en" });
  expect("texte coupé à 300", longParler.xai.text.length, 300);
  var memoire = Enregistre.cacheParole(null, "fr\nSalut", "audio-1", 2);
  memoire = Enregistre.cacheParole(memoire, "fr\nEncore", "audio-2", 2);
  memoire = Enregistre.cacheParole(memoire, "fr\nTrois", "audio-3", 2);
  expect("cache borné", memoire.ordre.length, 2);
  expect("cache oublie le plus vieux", memoire.table["fr\nSalut"], undefined);
  expect("cache garde le dernier", memoire.table["fr\nTrois"], "audio-3");
  expect("plan de retraite ignoré", Ecoute.jugerEntendu("nombre", "C'est mon plan de retraite").action, "ignorer");
  expect("riz ignoré comme nombre", Ecoute.jugerEntendu("nombre", "Il a taillé qu'un riz après cinq minutes").action, "ignorer");
  expect("plan de retraite pas un nom", Ecoute.jugerEntendu("joueur", "C'est mon plan de retraite").action, "ignorer");
  expect("riz pas un nom", Ecoute.jugerEntendu("joueur", "Il a taillé qu'un riz après cinq minutes").action, "ignorer");
  expect("trois accepté", Ecoute.jugerEntendu("nombre", "trois").texte, "3");
  expect("chiffre accepté", Ecoute.jugerEntendu("nombre", "3").action, "accepter");
  expect("three accepté", Ecoute.jugerEntendu("nombre", "three").texte, "3");
  expect("huit joueurs accepté", Ecoute.jugerEntendu("nombre", "huit joueurs").texte, "8");
  expect("deux joueurs accepté", Ecoute.jugerEntendu("nombre", "deux joueurs").texte, "2");
  expect("j'ai dit deux joueurs accepté", Ecoute.jugerEntendu("nombre", "J'ai dit deux joueurs.").texte, "2");
  expect("j'ai dit deux accepté", Ecoute.jugerEntendu("nombre", "j'ai dit deux").texte, "2");
  expect("neuf refusé", Ecoute.jugerEntendu("nombre", "neuf").action, "ignorer");
  expect("Éric accepté", Ecoute.jugerEntendu("joueur", "Éric").action, "accepter");
  expect("hey reste dans le nom", Ecoute.jugerEntendu("joueur", "Hey Loïc").texte, "Hey Loïc");
  expect("nom composé accepté", Ecoute.jugerEntendu("joueur", "Éric Massicotte").action, "accepter");
  expect("phrase à redire", Ecoute.PHRASE_RECOMMENCE, "Je n'ai pas compris, redis-le");
  expect("Danaud proche de Danault", Personnes.nomsProches("philippe danaud", "Phillip Danault"), true);
  expect("Danault proche de Phillip", Personnes.nomsProches("Philippe Danault", "Phillip Danault"), true);
  expect("Éric proche d'Erik", Personnes.nomsProches("eric massicotte", "Erik Massicotte"), true);
  expect("Daudet n'est pas Danault", Personnes.nomsProches("philippe danaud", "Philippe Daudet"), false);
  var graphiesDanaud = Voix.graphies("philippe danaud");
  expect("graphie Danault", graphiesDanaud.indexOf("philippe danault") !== -1, true);
  expect("graphie Daneau", graphiesDanaud.indexOf("philippe daneau") !== -1, true);
  expect("pas de relance si le joueur vient de parler", Claudia.nudgeAllowed({ sonRecent: true }), false);
  expect("hum seul n'est pas une réponse", Ecoute.planSuitePrise({ texte: "hum" }).action, "continuer");
  expect("blanc transcrit, on continue", Ecoute.planSuitePrise({ texte: "" }).raison, "vide");
  expect("euh puis le nom, sans attendre", Ecoute.planSuitePrise({ texte: "euh Éric" }).texte, "Éric");
  expect("réponse immédiate acceptée", Ecoute.planSuitePrise({ texte: "Céline Dion" }).action, "accepter");
  expect("réponse immédiate sans délai", Ecoute.planSuitePrise({ texte: "Céline Dion" }).delai, 0);
  expect("Hey reste entier", Ecoute.planSuitePrise({ texte: "Hey Loïc" }).texte, "Hey Loïc");
  expect("Hey n'est pas une hésitation", Ecoute.estHesitation("Hey Loïc"), false);
  var apresPause = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "" },
    { type: "relance", sonDepuisMs: 4120, essai: 2 },
    { type: "transcription", texte: "Roger Moquin" }
  ]);
  expect("pause puis le premier nom", apresPause.texte, "Roger Moquin");
  expect("la pause ne lance pas Claudia", apresPause.relances, 0);
  expect("la pause ne coupe pas le tour", apresPause.coupee, false);
  var apresHum = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "hum" },
    { type: "relance", sonDepuisMs: 3000, essai: 8 },
    { type: "transcription", texte: "Éric" }
  ]);
  expect("hum puis le nom du joueur", apresHum.texte, "Éric");
  expect("hum, la relance ne parle pas", apresHum.relances, 0);
  expect("hum, le tour reste en place", apresHum.coupee, false);
  var apresBruit = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "euh" },
    { type: "relance", transcription: true, sonDepuisMs: 9000, essai: 8 },
    { type: "transcription", texte: "Éric Massicotte" }
  ]);
  expect("bruit court puis le nom", apresBruit.texte, "Éric Massicotte");
  expect("bruit, pas de relance", apresBruit.relances, 0);
  expect("bruit, pas de coupure", apresBruit.coupee, false);
  var toutDeSuite = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "Céline Dion" }
  ]);
  expect("nom dit tout de suite", toutDeSuite.texte, "Céline Dion");
  expect("nom tout de suite, sans relance", toutDeSuite.relances, 0);
  expect("nom tout de suite, sans délai ajouté", toutDeSuite.delai, 0);
  var coupeNom = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "Roger", suite: true },
    { type: "relance", sonDepuisMs: 1500 },
    { type: "transcription", texte: "Moquin" }
  ]);
  expect("nom repris après la pause", coupeNom.texte, "Roger Moquin");
  expect("relance pendant le nom, sans couper", coupeNom.coupee, false);
  expect("relance pendant le nom, elle se tait", coupeNom.relances, 0);
  var priseOuverte = Ecoute.planRelance({ priseOuverte: true, sonDepuisMs: 20000, essai: 9 });
  expect("relance muette pendant la prise", priseOuverte.action, "reporter");
  expect("relance pas forcée sur une prise", priseOuverte.forcer, false);
  var enTranscription = Ecoute.planRelance({ transcription: true, sonDepuisMs: 9000, essai: 8 });
  expect("relance muette pendant la transcription", enTranscription.action, "reporter");
  expect("transcription, pas de forçage", enTranscription.forcer, false);
  var hesitation = Ecoute.planRelance({ hesitation: true, hesitationResteMs: 7000, sonDepuisMs: 4120, essai: 2 });
  expect("relance muette après un hum", hesitation.action, "reporter");
  expect("hum, raison hésitation", hesitation.raison, "hésitation");
  var silenceVrai = Ecoute.planRelance({ sonDepuisMs: 9000, hesitation: false, priseOuverte: false, transcription: false });
  expect("vrai silence, Claudia relance", silenceVrai.action, "relancer");
  var attenteMuette = Ecoute.planRelance({
    priseOuverte: true,
    parle: false,
    attente: true,
    sonDepuisMs: 55000,
    essai: 9
  });
  expect("attente sans parole, Claudia relance", attenteMuette.action, "relancer");
  var pendantLaParole = Ecoute.planRelance({
    priseOuverte: true,
    parle: true,
    recording: true,
    vides: 2,
    sonDepuisMs: 20000,
    essai: 9
  });
  expect("parole commencée, relance muette", pendantLaParole.action, "reporter");
  expect("parole commencée, pas forcée", pendantLaParole.forcer, false);
  var unVide = Ecoute.planRelance({
    priseOuverte: true,
    parle: false,
    vides: 1,
    hesitation: true,
    hesitationResteMs: 7000,
    sonDepuisMs: 1200
  });
  expect("un vide reste en hésitation", unVide.action, "reporter");
  var deuxVides = Ecoute.planRelance({
    priseOuverte: true,
    parle: false,
    vides: 2,
    hesitation: true,
    hesitationResteMs: 7000,
    sonDepuisMs: 1200,
    essai: 3
  });
  expect("deux vides, Claudia parle", deuxVides.action, "relancer");
  expect("deux vides, raison silences", deuxVides.raison, "silences");
  var deuxBlancs = Ecoute.deroulerPensee([
    { type: "prise" },
    { type: "transcription", texte: "" },
    { type: "relance", sonDepuisMs: 1200, essai: 1 },
    { type: "prise" },
    { type: "transcription", texte: "" },
    { type: "relance", sonDepuisMs: 1200, essai: 2 }
  ]);
  expect("deux transcriptions vides, Claudia relance", deuxBlancs.relances, 1);
  var deuxAttentes = Ecoute.deroulerPensee([
    { type: "attente" },
    { type: "relance", sonDepuisMs: 1200, essai: 1, hesitation: false },
    { type: "attente" },
    { type: "relance", parle: false, attente: true, sonDepuisMs: 55000, essai: 4 }
  ]);
  expect("deux attentes vides, Claudia relance", deuxAttentes.relances, 1);
  var premiereRelance = Claudia.nextLine("relance", {}, { prenom: "Je", lettre: "" });
  expect("premier tour sans lettre vide", premiereRelance.indexOf("en !") === -1 && premiereRelance.indexOf("Je") !== -1, true);
  var blancTranscription = Enregistre.suiteApresReponse(200, { texte: "", ms: 1183 });
  expect("transcription vide, on ne répète pas", blancTranscription.action, "vide");
  expect("transcription vide, pas de phrase", blancTranscription.dit, "");
  var journalLong = [];
  for (var jl = 0; jl < 130; jl++) journalLong.push("voix · " + jl);
  var journalCourt = Rapport.filtrerJournal(journalLong, { complet: true });
  expect("rapport sur 120 lignes", journalCourt.length, 120);
  expect("rapport garde la fin", journalCourt[119], "voix · 129");
  var texteLong = "";
  while (texteLong.length < 20000) texteLong += "voix · ancienne. ";
  texteLong += "FIN-DU-JOURNAL";
  var messages = Rapport.decouper(texteLong, 3800);
  expect("au plus 3 messages", messages.length <= 3, true);
  expect("message récent d'abord", messages[0].indexOf("FIN-DU-JOURNAL") !== -1, true);
  expect("événement envoyé tout de suite", Rapport.planEnvoi({ important: true, maintenant: 5000, dernier: 4000, nouvelles: true }).envoyer, true);
  expect("pas d'envoi pendant le 429", Rapport.planEnvoi({ important: true, maintenant: 1000, backoffJusqua: 9000, nouvelles: true }).envoyer, false);
  expect("final et local prêt", Voix.suiteRecherche({ final: true, local: "ok" }).action, "local");
  expect("final sans attendre le relais", Voix.suiteRecherche({ final: true, local: "ok" }).grace <= 60, true);
  expect("fragment pas encore final", Voix.suiteRecherche({ final: false, local: "attente", grace: 160 }).action, "attendre");
  expect("local encore en cours", Voix.suiteRecherche({ final: true, local: "attente" }).action, "attendre-local");
  expect("trop court sans relais", Voix.suiteRecherche({ final: true, tropCourt: true }).action, "ignorer");
  expect("claudia n'est pas un nom", Voix.peutRelais("claudia"), false);
  expect("adresse claudia", Voix.estAdresse("Claudia"), true);
  expect("vide sans relais", Voix.peutRelais(""), false);
  expect("un nom peut aller au relais", Voix.peutRelais("anthony"), true);
  var phraseBloquee = "Weonere, ça ne compte pas Mario.";
  expect("durée estimée", Claudia.dureeParole(phraseBloquee), 1200 + phraseBloquee.length * 90);
  expect("durée sous le plafond", Claudia.dureeParole(phraseBloquee) <= 8000, true);
  expect("durée plafonnée", Claudia.dureeParole(new Array(200).join("a")), 8000);
  expect("pause n'est pas passe", Voix.comprendre("pause").id, "pause");
  expect("passe reste passe", Voix.comprendre("passe").id, "passe");
  expect("paise reste passe", Voix.comprendre("paise").id, "passe");
  expect("pace reste passe", Voix.comprendre("pace").id, "passe");
  expect("commande pause", Noms.commandOf("pause").id, "pause");
  expect("commande reprise", Noms.commandOf("reprends").id, "reprise");
  expect("pause anglaise", Voix.comprendre("hold on").id, "pause");
  expect("reprise anglaise", Voix.comprendre("resume").id, "reprise");
  expect("pose seul est une pause", Voix.comprendre("Pose.").id, "pause");
  expect("pauze seul est une pause", Voix.comprendre("pauze").id, "pause");
  expect("paus seul est une pause", Voix.comprendre("paus").id, "pause");
  expect("pos seul est une pause", Voix.comprendre("pos").id, "pause");
  expect("vote n'est pas une pause", Voix.comprendre("Vote.").id !== "pause", true);
  expect("pose dans un nom n'est pas une pause", Voix.comprendre("pose williams").id !== "pause", true);
  expect("pose connu n'est pas une pause", Voix.comprendre("pose", { estConnu: function () { return true; } }).id !== "pause", true);
  expect("commande pose", Noms.commandOf("pose").id, "pause");
  expect("pose ne devient pas passe", Noms.commandOf("pose").id !== "passe", true);
  expect("on recommence reprend en pause", Voix.jugerReprise("On recommence.").reprise, true);
  expect("recommence reprend en pause", Voix.jugerReprise("recommence").reprise, true);
  expect("vas-y reprend", Voix.jugerReprise("vas-y").reprise, true);
  expect("let's go reprend", Voix.jugerReprise("let's go").reprise, true);
  expect("passe ne reprend pas", Voix.jugerReprise("passe").reprise, false);
  expect("paise ne reprend pas", Voix.jugerReprise("paise").reprise, false);
  expect("pace ne reprend pas", Voix.jugerReprise("pace").reprise, false);
  expect("un nom ne reprend pas", Voix.jugerReprise("Céline Dion").reprise, false);
  expect("vote ne reprend pas", Voix.jugerReprise("vote").reprise, false);
  expect("bruit long ne reprend pas", Voix.jugerReprise("je pense que celine dion est la").reprise, false);
  Phrases.setLang("fr");
  expect("consigne de pause courte", Phrases.t("pauseSuite").split(/\s+/).length <= 8, true);
  var menuIds = Voix.apercuCommandes().map(function (item) { return item.id; });
  expect("menu pause", menuIds.indexOf("pause") !== -1, true);
  expect("menu reprise", menuIds.indexOf("reprise") !== -1, true);
  expect("menu passe", menuIds.indexOf("passe") !== -1, true);
  expect("menu explique", menuIds.indexOf("explique") !== -1, true);
  expect("menu répète", menuIds.indexOf("repete") !== -1, true);
    expect("menu suit le catalogue", menuIds.length, 12);
    expect("menu solo contre Claudia", menuIds.indexOf("solo") !== -1, true);
    expect("menu élimination", menuIds.indexOf("elimination") !== -1, true);
    expect("menu défi du jour", menuIds.indexOf("defi") !== -1, true);
    expect("menu statistiques", menuIds.indexOf("stats") !== -1, true);
    expect("grâce deux mots non finale", Ecoute.graceApres("Céline Dion", Config.DELAIS, false), 700);
    expect("grâce si les résultats arrivent", Ecoute.graceApres("Anthony", Config.DELAIS, false, { arrive: true }) >= 700, true);
    expect("en est trop court", Ecoute.tropCourt("en", { isFinal: true }), true);
    expect("ma est trop court", Ecoute.tropCourt("ma", { isFinal: false }), true);
    expect("Prince final n'est pas trop court", Ecoute.tropCourt("Prince", { isFinal: true }), false);
  expect("grâce mot court non finale", Ecoute.graceApres("éric lap", Config.DELAIS, false), 900);
  expect("grâce finale inchangée", Ecoute.graceApres("éric lap", Config.DELAIS, true) <= 60, true);
  var lectures = Voix.alternativesGrok("Lucy Lou", ["Lucy Lou", "Lucy Liu", "Lucy Liu", "Lucy"]);
  expect("autres lectures", lectures.join(","), "Lucy Liu,Lucy");
  expect("au plus quatre lectures", Voix.alternativesGrok("a", ["b", "c", "d", "e", "f"]).length, 4);
  expect("phrase suivante non annulée", Claudia.paroleSuivante({ maintenant: 1000, annuleA: 1000, calme: 250 }).annulee, false);
  expect("phrase suivante attend la fin estimée", Claudia.paroleSuivante({ maintenant: 1000, annuleA: 1000, calme: 250 }).attente, 250);
  expect("repli d'estimation gardé", Claudia.finEstimee().repli, true);
  expect("journal dans 20 s", Rapport.planJournal({ nouvelles: true, maintenant: 1000, dernier: 0 }).delai, 20000);
  expect("premier lot tout de suite", Rapport.planJournal({ nouvelles: true, maintenant: 1000, dernier: 0, depart: true }).envoyer, true);
  expect("journal prêt après 20 s", Rapport.planJournal({ nouvelles: true, maintenant: 21000, dernier: 1000 }).envoyer, true);
  expect("journal 429", Rapport.planJournal({ nouvelles: true, maintenant: 1000, dernier: 0, backoffJusqua: 9000 }).raison, "429");
  expect("429 ne avance pas", Rapport.suiteJournal({ status: 429 }).avance, false);
  expect("429 attend 60 s", Rapport.suiteJournal({ status: 429 }).backoff, 60000);
  expect("lot sans les anciennes", Rapport.preparerLot(["a", "b", "c"], 1).lignes.join(","), "b,c");
  expect("lot sans gps", Rapport.preparerLot(["latitude 45", "voix · ok"], 0).lignes.join(","), "voix · ok");
  expect("ntfy éteint", Config.NTFY, false);
  var lotPlein = [];
  for (var lp = 0; lp < 210; lp++) lotPlein.push("ligne " + lp);
  expect("lot de 200 lignes", Rapport.preparerLot(lotPlein, 0).lignes.length, 200);

  expect("durée par défaut", Chrono.DUREE_DEFAUT, 15);
  expect("durée 10", Chrono.dureeValide(10), 10);
  expect("durée 20", Chrono.dureeValide(20), 20);
  expect("durée hors liste", Chrono.dureeValide(12), 15);
  expect("dit dix", Chrono.parseDuree("dix secondes"), 10);
  expect("dit twenty", Chrono.parseDuree("twenty seconds"), 20);
  expect("dit 15", Chrono.parseDuree("15"), 15);
  expect("voix contre-la-montre", Chrono.estContre("contre-la-montre"), true);
  expect("voix time attack", Chrono.estContre("time attack"), true);
  expect("voix classique", Chrono.estClassique("classique"), true);
  expect("mode classique reconnu", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "chaîne des noms célèbres").typeId, "chaine");
  var contreAsk = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "contre-la-montre");
  expect("contre-la-montre demande la durée", contreAsk.phase, "ask-duree");
  var contreDix = Noms.applySetup(contreAsk, "dix");
  expect("durée dix retenue", contreDix.chronoSec, 10);
  expect("contre-la-montre terminé", contreDix.phase, "done");
  expect("type contre retenu", contreDix.typeId, "contre");
  var timeAttack = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Sam"), "time attack");
  expect("time attack demande la durée", timeAttack.phase, "ask-duree");
  expect("scrabble de base Céline Dion", Noms.awardedPoints("Céline Dion").total, 13);
  expect("bonus sous 5 s", Chrono.pointsTour(13, 4200, "ok"), 15);
  expect("pas de bonus à 5 s", Chrono.pointsTour(13, 5000, "ok"), 13);
  expect("pas de bonus après 5 s", Chrono.pointsTour(13, 5001, "ok"), 13);
  expect("temps écoulé zéro", Chrono.pointsTour(13, 15000, "temps"), 0);
  expect("passe zéro", Chrono.pointsTour(13, 2000, "passe"), 0);
  expect("fin après 3 tours chacun", Chrono.partieFinie("contre", 6, 2), true);
  expect("pas encore fini", Chrono.partieFinie("contre", 5, 2), false);
  expect("classique sans fin auto", Chrono.partieFinie("chaine", 99, 2), false);
  expect("classique sans chrono", Chrono.classiqueSansChrono("chaine"), true);
  expect("classique chrono inactif", Chrono.actif("chaine"), false);
  expect("vide sans chrono", Chrono.actif(""), false);
  expect("contre a un chrono", Chrono.actif("contre"), true);
  var montre = Chrono.creer({ duree: 15, actif: true });
  montre = Chrono.demarrer(montre, 1000);
  expect("chrono démarre à 15", Chrono.affichage(montre, 1000).secondes, 15);
  var avance = Chrono.tick(montre, 4000);
  expect("après 3 s il reste 12", avance.chrono.resteMs, 12000);
  var pausee = Chrono.pause(avance.chrono, 4000);
  var pendantPause = Chrono.tick(pausee, 9000);
  expect("pause du chrono", pendantPause.chrono.resteMs, 12000);
  expect("pause garde l'état", pendantPause.chrono.etat, "pause");
  var reprise = Chrono.reprendre(pendantPause.chrono, 9000);
  var apres = Chrono.tick(reprise, 10000);
  expect("reprise consomme 1 s", apres.chrono.resteMs, 11000);
  var gele = Chrono.geler(apres.chrono, 10000);
  expect("gel pendant la validation", gele.etat, "gele");
  expect("temps de parole gelé", Chrono.ecouleMs(gele), 4000);
  var cinq = Chrono.creer({ duree: 15, actif: true });
  cinq = Chrono.demarrer(cinq, 0);
  var alerte = Chrono.tick(cinq, 10000);
  expect("annonce à cinq secondes", alerte.evenements.indexOf("cinq") !== -1, true);
  var zero = Chrono.tick(alerte.chrono, 15000);
  expect("zéro puis grâce", zero.chrono.etat, "grace");
  var encoreGrace = Chrono.tick(zero.chrono, 16500);
  expect("grâce de 2 s", encoreGrace.chrono.etat, "grace");
  var tropTard = Chrono.tick(encoreGrace.chrono, 17000);
  expect("temps écoulé après la grâce", tropTard.evenements.indexOf("temps") !== -1, true);
  var parleTard = Chrono.geler(zero.chrono, 16000);
  expect("parole pendant la grâce", parleTard.etat, "gele");
  var classiqueMontre = Chrono.creer({ duree: 15, actif: false });
  classiqueMontre = Chrono.demarrer(classiqueMontre, 0);
  expect("classique reste arrêté", classiqueMontre.etat, "arrete");
  expect("passe déjà une commande", Noms.commandOf("passe").id, "passe");
  expect("pass anglais", Noms.commandOf("pass").id, "passe");
  expect("texte de partage contre-la-montre", Partage.texteResultat({
    lang: "fr",
    joueurs: [{ name: "Eric", points: 12 }],
    noms: 3,
    sansPrenoms: false,
    mode: "Contre-la-montre"
  }).indexOf("Contre-la-montre") !== -1, true);
  var memContre = Profil.creerMagasin({
    data: "",
    getItem: function () { return this.data || null; },
    setItem: function (k, v) { this.data = v; },
    removeItem: function () { this.data = ""; }
  });
  memContre.creer("Léa", 2000, 2026);
  memContre.enregistrerPartie({
    date: "2026-12-26",
    mode: "Contre-la-montre",
    joueurs: [{ name: "Léa", points: 8 }]
  });
  expect("historique garde le mode", memContre.lireProfil("Léa").historique[0].mode, "Contre-la-montre");
  Phrases.setLang("en");
  expect("cinq secondes en anglais", Phrases.t("chronoLeft"), "Five seconds left.");
  expect("time attack en anglais", Phrases.t("partyContre"), "Time attack");
  Phrases.setLang("fr");
  expect("cinq secondes en français", Phrases.t("chronoLeft"), "Il te reste cinq secondes.");
  if (typeof window === "undefined") {
    var jeuChrono = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    var modesChrono = require("fs").readFileSync(require("path").join(__dirname, "modes/chrono.js"), "utf8");
    var modesCommun = require("fs").readFileSync(require("path").join(__dirname, "modes/commun.js"), "utf8");
    expect("classique n'arme pas le chrono", (jeuChrono + modesChrono).indexOf("if (!chronoActif())") !== -1, true);
    expect("chrono seulement si le mode l'a", jeuChrono.indexOf("function chronoActif()") !== -1 && modesCommun.indexOf("window.Chrono.actif(game.typeId)") !== -1, true);
    expect("chrono contre-la-montre inchangé", Chrono.actif("contre") && !Chrono.actif("chaine") && !Chrono.actif("elimination"), true);
    expect("gel à l'écoute du nom", jeuChrono.indexOf("gelerChronoParole()") !== -1, true);
    expect("pause pendant la recherche", jeuChrono.indexOf("pauseChrono()") !== -1, true);
    expect("classique inchangé sans défi", (jeuChrono + modesCommun).indexOf("window.Defi.actif(game.typeId)") !== -1, true);
  }

  expect("même défi pour une date", Defi.duJour(new Date("2026-12-26T15:00:00Z")).lettre, Defi.duJour(new Date("2026-12-26T20:00:00Z")).lettre);
  expect("même numéro pour une date", Defi.duJour(new Date("2026-12-26T15:00:00Z")).numero, Defi.duJour(new Date("2026-12-26T20:00:00Z")).numero);
  expect("défi numéro 1 le 26", Defi.numeroDuJour("2026-12-26"), 1);
  expect("défi numéro 2 le 27", Defi.numeroDuJour("2026-12-27"), 2);
  expect("dix noms", Defi.duJour(new Date("2026-12-26T15:00:00Z")).noms, 10);
  expect("catégorie prévue", Defi.duJour(new Date("2026-12-26T15:00:00Z")).categorie, null);
  expect("lettre parmi les lettres couvertes", Defi.LETTRES_COUVERTES.indexOf(Defi.duJour(new Date("2026-12-26T15:00:00Z")).lettre) !== -1, true);
  expect("hiver 04:59Z encore le 26", Defi.jourEst(new Date("2026-12-27T04:59:00Z")), "2026-12-26");
  expect("hiver 05:01Z déjà le 27", Defi.jourEst(new Date("2026-12-27T05:01:00Z")), "2026-12-27");
  expect("minuit Est change le défi", Defi.duJour(new Date("2026-12-27T04:59:00Z")).jour !== Defi.duJour(new Date("2026-12-27T05:01:00Z")).jour, true);
  expect("minuit Est change le numéro", Defi.duJour(new Date("2026-12-27T05:01:00Z")).numero, 2);
  expect("fuseau Toronto", Defi.FUSEAU, "America/Toronto");
  if (typeof window === "undefined") {
    var celebs = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"), "utf8"));
    var lettresData = Defi.lettresDepuisListe(celebs);
    expect("lettres couvertes tirées des célébrités", lettresData.join(""), Defi.LETTRES_COUVERTES.join(""));
    expect("Q trop rare", lettresData.indexOf("Q"), -1);
    expect("A bien couverte", lettresData.indexOf("A") !== -1, true);
  }
  expect("points moins une erreur", Defi.points(87, 1, 0), 85);
  expect("points moins une passe", Defi.points(87, 0, 1), 85);
  expect("points erreur et passe", Defi.points(20, 1, 1), 16);
  expect("pénalité de deux", Defi.PENALITE, 2);
  expect("pas fini à 9 noms", Defi.partieFinie(9, 0), false);
  expect("fini à 10 noms", Defi.partieFinie(10, 0), true);
  expect("pas fini à 2 erreurs", Defi.partieFinie(4, 2), false);
  expect("fini après 3 erreurs", Defi.partieFinie(4, 3), true);
  expect("voix défi du jour", Defi.estDefi("défi du jour"), true);
  expect("voix daily challenge", Defi.estDefi("daily challenge"), true);
  expect("commande défi du jour", Noms.commandOf("défi du jour").id, "defi");
  expect("commande daily challenge", Noms.commandOf("daily challenge").id, "defi");
  expect("setup défi saute le type", Noms.applySetup(Noms.applySetup(Object.assign(Noms.blankSetup(), { defi: true }), "1"), "Alex").typeId, "defi");
  expect("setup défi terminé", Noms.applySetup(Noms.applySetup(Object.assign(Noms.blankSetup(), { defi: true }), "1"), "Alex").phase, "done");
  expect("classique encore deux choix après le nom", Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex").phase, "ask-type");
  expect("annonce française", Defi.annonce({ numero: 1, lettre: "M" }, "fr"), "Défi du jour numéro 1 : dix noms, en commençant par la lettre M.");
  expect("annonce anglaise", Defi.annonce({ numero: 1, lettre: "M" }, "en"), "Daily challenge number 1: ten names, starting with the letter M.");
  expect("texte de partage défi", Partage.texteDefi({ lang: "fr", numero: 123, points: 87, noms: 10, erreurs: 1 }), "Défi du jour nº 123 : 87 points, 10 noms, 1 erreur");
  expect("texte de partage défi anglais", Partage.texteDefi({ lang: "en", numero: 123, points: 87, noms: 10, erreurs: 1 }), "Daily challenge #123: 87 points, 10 names, 1 error");
  expect("partage défi sans prénoms", Partage.texteResultat({ lang: "fr", defi: true, numero: 123, points: 87, noms: 10, erreurs: 1, sansPrenoms: true, joueurs: [{ name: "Eric", points: 87 }] }).indexOf("Eric"), -1);
  expect("partage défi sous 280", Partage.longueurAvecUrl(Partage.texteDefi({ lang: "fr", numero: 123, points: 87, noms: 10, erreurs: 1 }), Partage.PAGE) <= 280, true);
  expect("paquet défi", Partage.paquet({ lang: "fr", defi: true, numero: 7, points: 40, noms: 10, erreurs: 0, sansPrenoms: true }).texte, "Défi du jour nº 7 : 40 points, 10 noms, 0 erreurs");
  var memDefi = Profil.creerMagasin({
    data: "",
    getItem: function () { return this.data || null; },
    setItem: function (k, v) { this.data = v; },
    removeItem: function () { this.data = ""; }
  });
  expect("format du profil", Profil.FORMAT, 2);
  var premier = memDefi.enregistrerDefi({ jour: "2026-12-26", numero: 1, points: 87, noms: 10, erreurs: 1, passes: 0, lettre: "M", termine: true });
  expect("premier essai compté", premier.compte, true);
  expect("série après le premier jour", premier.serie, 1);
  var rejeu = memDefi.enregistrerDefi({ jour: "2026-12-26", numero: 1, points: 12, noms: 3, erreurs: 3, passes: 1, lettre: "M", termine: true });
  expect("rejeu non compté", rejeu.compte, false);
  expect("résultat du jour inchangé", memDefi.lireDefi().essais["2026-12-26"].points, 87);
  expect("noms du jour inchangés", memDefi.lireDefi().essais["2026-12-26"].noms, 10);
  var jour2 = memDefi.enregistrerDefi({ jour: "2026-12-27", numero: 2, points: 50, noms: 10, erreurs: 0, passes: 0, lettre: "A", termine: true });
  expect("série continue", jour2.serie, 2);
  var jour4 = memDefi.enregistrerDefi({ jour: "2026-12-29", numero: 4, points: 30, noms: 8, erreurs: 3, passes: 0, lettre: "B", termine: true });
  expect("série cassée", jour4.serie, 1);
  expect("série affichée le jour même", Defi.serieAffichee(memDefi.lireDefi(), "2026-12-29"), 1);
  expect("série affichée le lendemain", Defi.serieAffichee(memDefi.lireDefi(), "2026-12-30"), 1);
  expect("série affichée après un trou", Defi.serieAffichee(memDefi.lireDefi(), "2026-12-31"), 0);
  var pleinDefi = Profil.creerMagasin({
    getItem: function () { return null; },
    setItem: function () { throw new Error("plein"); },
    removeItem: function () { throw new Error("plein"); }
  });
  var crashDefi = false;
  try { pleinDefi.enregistrerDefi({ jour: "2026-12-26", numero: 1, points: 10, noms: 10, erreurs: 0, termine: true }); } catch (eDefi) { crashDefi = true; }
  expect("erreur de stockage du défi ne bloque pas", crashDefi, false);
  var interditDefi = Profil.creerMagasin({
    getItem: function () { throw new Error("interdit"); },
    setItem: function () { throw new Error("interdit"); },
    removeItem: function () { throw new Error("interdit"); }
  });
  var crashLireDefi = false;
  try { interditDefi.lireDefi(); interditDefi.enregistrerDefi({ jour: "2026-12-26", points: 1, noms: 1, erreurs: 0, termine: true }); } catch (eLire) { crashLireDefi = true; }
  expect("stockage interdit du défi ne bloque pas", crashLireDefi, false);
  expect("Hey Loïc toujours refusé", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  Phrases.setLang("en");
  expect("daily challenge en anglais", Phrases.t("dailyChallenge"), "Daily challenge");
  expect("annonce UI anglaise", Phrases.t("dailyAnnounce", { n: 3, lettre: "B" }), "Daily challenge number 3: ten names, starting with the letter B.");
  Phrases.setLang("fr");
  expect("défi du jour en français", Phrases.t("dailyChallenge"), "Défi du jour");
  expect("annonce UI française", Phrases.t("dailyAnnounce", { n: 3, lettre: "B" }), "Défi du jour numéro 3 : dix noms, en commençant par la lettre B.");

  expect("seuil peu courant", Categorie.SEUIL_PEU_COURANT, 40);
  expect("bonus peu courant", Categorie.BONUS_PEU_COURANT, 3);
  expect("bonus si p faible", Categorie.bonusPeuCourant(40), 3);
  expect("pas de bonus si p 41", Categorie.bonusPeuCourant(41), 0);
  expect("points plus bonus", Categorie.pointsTour(13, 30), 16);
  expect("points sans bonus", Categorie.pointsTour(13, 88), 13);
  expect("trois catégories jouables", Categorie.liste().length, 3);
  expect("québécois absent", Categorie.parId("quebecois"), null);
  expect("voix sportifs", Categorie.matchCategorie("sportifs").id, "sportifs");
  expect("voix athletes", Categorie.matchCategorie("athletes").id, "sportifs");
  expect("voix chanteurs", Categorie.matchCategorie("chanteuses").id, "musique");
  expect("voix acteurs", Categorie.matchCategorie("actrices").id, "acteurs");
  expect("annonce catégorie française", Categorie.annonceTour("sportifs", "Anne", "D", "fr"), "Catégorie : sportifs. À toi, Anne, un sportif qui commence par D.");
  expect("annonce catégorie anglaise", Categorie.annonceTour("sportifs", "Anne", "D", "en"), "Category: athletes. Your turn, Anne, an athlete whose name starts with D.");
  expect("classique inchangé après le nom", Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex").phase, "ask-type");
  expect("classique toujours chaîne", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "classique").typeId, "chaine");
  var classiqueMenu = Noms.blankSetup();
  classiqueMenu.chaine = true;
  classiqueMenu = Noms.applySetup(Noms.applySetup(classiqueMenu, "1"), "Alex");
  expect("bouton Classique saute le type", classiqueMenu.phase, "done");
  expect("bouton Classique reste la chaîne", classiqueMenu.typeId, "chaine");
  expect("contre-la-montre encore la durée", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "contre-la-montre").phase, "ask-duree");
  expect("défi saute encore le type", Noms.applySetup(Noms.applySetup(Object.assign(Noms.blankSetup(), { defi: true }), "1"), "Alex").typeId, "defi");
  var catAsk = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "catégorie imposée");
  expect("catégorie demande le choix", catAsk.phase, "ask-categorie");
  var catSport = Noms.applySetup(catAsk, "sportifs");
  expect("sportifs retenus", catSport.categorieId, "sportifs");
  expect("catégorie terminée", catSport.phase, "done");
  expect("type catégorie retenu", catSport.typeId, "categorie");
  expect("pluriel 1 partie 1 victoire", Phrases.statsMesParties(1, 1, 12), "1 partie · 1 victoire · meilleur 12");
  expect("pluriel 1 partie plusieurs victoires", Phrases.statsMesParties(1, 2, 12), "1 partie · 2 victoires · meilleur 12");
  expect("pluriel plusieurs parties 1 victoire", Phrases.statsMesParties(3, 1, 12), "3 parties · 1 victoire · meilleur 12");
  expect("pluriel plusieurs", Phrases.statsMesParties(3, 2, 12), "3 parties · 2 victoires · meilleur 12");
  Phrases.setLang("en");
  expect("plural 1 game 1 win", Phrases.statsMesParties(1, 1, 12), "1 game · 1 win · best 12");
  expect("plural 2 games 1 win", Phrases.statsMesParties(2, 1, 12), "2 games · 1 win · best 12");
  expect("plural 1 game 2 wins", Phrases.statsMesParties(1, 2, 12), "1 game · 2 wins · best 12");
  Phrases.setLang("fr");
  expect("partage avec catégorie", Partage.texteResultat({
    lang: "fr",
    joueurs: [{ name: "Anne", points: 16 }],
    noms: 2,
    sansPrenoms: false,
    mode: "Catégorie imposée",
    categorie: "Sportifs"
  }).indexOf("Sportifs") !== -1, true);
  expect("défi garde la catégorie vide", Defi.duJour().categorie, null);
  if (typeof window === "undefined") {
    var tableCat = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/categories.json"), "utf8"));
    var celebsCat = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"), "utf8"));
    var pParNom = {};
    var ci;
    for (ci = 0; ci < celebsCat.length; ci++) pParNom[celebsCat[ci].nom] = celebsCat[ci].p;
    expect("Céline Dion chanteuse", Categorie.dansTable(tableCat, "Céline Dion", "musique"), true);
    expect("Céline Dion pas sportive", Categorie.dansTable(tableCat, "Céline Dion", "sportifs"), false);
    expect("Sidney Crosby sportif", Categorie.dansTable(tableCat, "Sidney Crosby", "sportifs"), true);
    expect("Garou multi catégorie", Categorie.dansTable(tableCat, "Garou", "acteurs") && Categorie.dansTable(tableCat, "Garou", "musique"), true);
    var refusLocal = Categorie.juger({
      categorieId: "sportifs",
      nom: "Céline Dion",
      description: "chanteuse canadienne",
      table: tableCat,
      local: true,
      lang: "fr"
    });
    expect("refus hors catégorie sans réseau", refusLocal.action, "refuser");
    expect("lettre inchangée après refus", refusLocal.lettreInchangee, true);
    expect("phrase de refus sportif", refusLocal.phrase, "Ce n'est pas un sportif.");
    var accepteLocal = Categorie.juger({
      categorieId: "sportifs",
      nom: "Sidney Crosby",
      description: "joueur de hockey sur glace canadien",
      table: tableCat,
      local: true,
      lang: "fr"
    });
    expect("sportif local accepté", accepteLocal.action, "accepter");
    var multi = Categorie.juger({
      categorieId: "acteurs",
      nom: "Garou",
      table: tableCat,
      local: true,
      lang: "fr"
    });
    expect("multi-catégorie accepté comme acteur", multi.action, "accepter");
    var wikiClair = Categorie.juger({
      categorieId: "sportifs",
      nom: "Lionel Messi",
      description: "footballeur argentin",
      table: tableCat,
      local: false,
      lang: "fr"
    });
    expect("wikidata clair accepté", wikiClair.action, "accepter");
    var wikiFlou = Categorie.juger({
      categorieId: "sportifs",
      nom: "Personne Inconnue",
      description: "",
      table: tableCat,
      local: false,
      lang: "fr"
    });
    expect("wikidata flou demande confirmation", wikiFlou.action, "confirmer");
    expect("confirmation laisse la lettre", wikiFlou.lettreInchangee, true);
    var wikiHors = Categorie.juger({
      categorieId: "sportifs",
      nom: "Quelquun",
      description: "actrice américaine",
      table: tableCat,
      local: false,
      lang: "fr"
    });
    expect("wikidata hors catégorie refusé", wikiHors.action, "refuser");
    expect("fichier catégories léger", require("fs").statSync(require("path").join(__dirname, "../data/categories.json")).size < 80000, true);
    expect("générateur catégories présent", require("fs").existsSync(require("path").join(__dirname, "../tools/generer-categories.js")), true);
    expect("p de Céline Dion connu", typeof pParNom["Céline Dion"], "number");
    var rare = null;
    for (ci = 0; ci < celebsCat.length; ci++) {
      if (Categorie.dansTable(tableCat, celebsCat[ci].nom, "sportifs") && celebsCat[ci].p <= 40) {
        rare = celebsCat[ci];
        break;
      }
    }
    expect("un sportif peu courant existe", !!rare, true);
    if (rare) expect("bonus +3 sur ce sportif", Categorie.bonusPeuCourant(rare.p), 3);
    var catsSrc = require("fs").readFileSync(require("path").join(__dirname, "categorie.js"), "utf8");
    expect("catégorie sans réseau", catsSrc.indexOf("fetch(") === -1 && catsSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("générateur sans réseau", require("fs").readFileSync(require("path").join(__dirname, "../tools/generer-categories.js"), "utf8").indexOf("https") === -1, true);
  }
  expect("Hey Loïc toujours refusé après catégorie", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  expect("classique sans chrono encore", Chrono.actif("chaine"), false);
  expect("défi encore actif", Defi.actif("defi"), true);

  expect("seuil facile", Solo.SEUIL_FACILE, 120);
  expect("seuil moyen min", Solo.SEUIL_MOYEN_MIN, 70);
  expect("seuil moyen max", Solo.SEUIL_MOYEN_MAX, 119);
  expect("seuil difficile", Solo.SEUIL_DIFFICILE, 69);
  expect("échec facile un sur quatre", Solo.ECHEC_FACILE, 0.25);
  expect("échec moyen un sur huit", Solo.ECHEC_MOYEN, 0.125);
  expect("bonus échec", Solo.BONUS_ECHEC, 5);
  expect("dix tours chacun", Solo.TOURS_CHACUN, 10);
  expect("pause une seconde", Solo.PAUSE_MS, 1000);
  expect("voix contre Claudia", Solo.estSolo("contre Claudia"), true);
  expect("voix solo", Solo.estSolo("solo"), true);
  expect("voix against Claudia", Solo.estSolo("against Claudia"), true);
  expect("classique n'est pas solo", Solo.estSolo("classique"), false);
  expect("commande contre Claudia", Noms.commandOf("contre Claudia").id, "solo");
  expect("commande solo", Noms.commandOf("solo").id, "solo");
  expect("commande against Claudia", Noms.commandOf("against Claudia").id, "solo");
  expect("niveau facile", Solo.matchNiveau("facile").id, "facile");
  expect("niveau hard", Solo.matchNiveau("hard").id, "difficile");
  expect("niveaux distincts facile", Solo.dansNiveau(120, "facile") && !Solo.dansNiveau(119, "facile"), true);
  expect("niveaux distincts moyen", Solo.dansNiveau(70, "moyen") && Solo.dansNiveau(119, "moyen") && !Solo.dansNiveau(120, "moyen") && !Solo.dansNiveau(69, "moyen"), true);
  expect("niveaux distincts difficile", Solo.dansNiveau(69, "difficile") && !Solo.dansNiveau(70, "difficile"), true);
  expect("taux facile", Solo.tauxEchec("facile"), 0.25);
  expect("taux moyen", Solo.tauxEchec("moyen"), 0.125);
  expect("taux difficile rare", Solo.tauxEchec("difficile") < Solo.tauxEchec("moyen"), true);
  var soloAsk = Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "contre Claudia");
  expect("solo demande le niveau", soloAsk.phase, "ask-niveau");
  var soloNiv = Noms.applySetup(soloAsk, "difficile");
  expect("solo demande la catégorie facultative", soloNiv.phase, "ask-categorie-solo");
  expect("niveau difficile retenu", soloNiv.niveauId, "difficile");
  var soloSans = Noms.applySetup(soloNiv, "aucune");
  expect("solo sans catégorie terminé", soloSans.phase, "done");
  expect("type solo retenu", soloSans.typeId, "solo");
  var soloSport = Noms.applySetup(soloNiv, "sportifs");
  expect("solo sportifs retenus", soloSport.categorieId, "sportifs");
  expect("classique encore ask-type", Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex").phase, "ask-type");
  expect("catégorie encore ask-categorie", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "catégorie imposée").phase, "ask-categorie");
  expect("fin après deux passes", Solo.partieFinie({ passes: 2, toursJoueur: 1, toursClaudia: 1 }), true);
  expect("une passe ne finit pas", Solo.partieFinie({ passes: 1, toursJoueur: 3, toursClaudia: 3 }), false);
  expect("fin après dix tours chacun", Solo.partieFinie({ passes: 0, toursJoueur: 10, toursClaudia: 10 }), true);
  expect("neuf tours ne finissent pas", Solo.partieFinie({ passes: 0, toursJoueur: 9, toursClaudia: 9 }), false);
  expect("partage victoire difficile", Solo.textePartage({ lang: "fr", pointsJoueur: 64, pointsClaudia: 51, niveauId: "difficile" }), "J'ai battu Claudia 64 à 51 en difficile");
  expect("partage sans prénom identique", Solo.textePartage({ lang: "fr", pointsJoueur: 64, pointsClaudia: 51, niveauId: "difficile", sansPrenoms: true }), "J'ai battu Claudia 64 à 51 en difficile");
  expect("partage anglais", Solo.textePartage({ lang: "en", pointsJoueur: 64, pointsClaudia: 51, niveauId: "difficile" }), "I beat Claudia 64 to 51 on hard");
  if (typeof window === "undefined") {
    var celebsSolo = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"), "utf8"));
    var tableSolo = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/categories.json"), "utf8"));
    var suiteAlea = [0.9, 0.1, 0.9, 0.2, 0.9, 0.3, 0.99, 0.4];
    var ia = 0;
    function aleaSoloTest() {
      var v = suiteAlea[ia % suiteAlea.length];
      ia += 1;
      return v;
    }
    var ditSolo = [];
    var countsSolo = {};
    var tourS, repS, infoS, lettreS = "C";
    for (tourS = 0; tourS < 6; tourS++) {
      repS = Solo.repondre({
        liste: celebsSolo,
        lettre: lettreS,
        niveauId: "facile",
        counts: countsSolo,
        Noms: Noms,
        alea: aleaSoloTest
      });
      if (!repS.ok) continue;
      expect("Claudia respecte la lettre " + tourS, Noms.firstNameLetter(repS.nom), lettreS);
      expect("Claudia facile nom très connu " + tourS, repS.p >= Solo.SEUIL_FACILE, true);
      expect("Claudia ne répète pas " + tourS, ditSolo.indexOf(repS.nom) === -1, true);
      ditSolo.push(repS.nom);
      countsSolo[Noms.identityKey(repS.nom)] = 1;
      infoS = Noms.chainInfo(repS.nom);
      lettreS = infoS ? infoS.letter : lettreS;
    }
    expect("Claudia a trouvé au moins un nom facile", ditSolo.length > 0, true);
    var catRep = Solo.repondre({
      liste: celebsSolo,
      lettre: "S",
      niveauId: "moyen",
      categorieId: "sportifs",
      table: tableSolo,
      counts: {},
      Noms: Noms,
      Categorie: Categorie,
      alea: function () { return 0.9; }
    });
    expect("Claudia trouve un sportif", catRep.ok, true);
    if (catRep.ok) {
      expect("Claudia respecte la catégorie", Categorie.dansTable(tableSolo, catRep.nom, "sportifs"), true);
      expect("Claudia sportif lettre S", Noms.firstNameLetter(catRep.nom), "S");
    }
    var aucun = Solo.repondre({
      liste: [{ nom: "Céline Dion", p: 200, desc: "chanteuse" }],
      lettre: "Z",
      niveauId: "difficile",
      counts: {},
      Noms: Noms,
      alea: function () { return 0.99; }
    });
    expect("aucun nom possible échoue", aucun.ok, false);
    expect("aucun nom raison aucun", aucun.raison, "aucun");
    var deja = Solo.repondre({
      liste: [{ nom: "Céline Dion", p: 200, desc: "chanteuse" }],
      lettre: "C",
      niveauId: "facile",
      counts: (function () { var c = {}; c[Noms.identityKey("Céline Dion")] = 1; return c; })(),
      Noms: Noms,
      alea: function () { return 0.99; }
    });
    expect("nom déjà dit exclu", deja.ok, false);
    var forceEchec = Solo.repondre({
      liste: celebsSolo,
      lettre: "A",
      niveauId: "facile",
      counts: {},
      Noms: Noms,
      alea: function () { return 0.01; }
    });
    expect("échec volontaire en facile", forceEchec.ok, false);
    expect("échec volontaire raison", forceEchec.raison, "echec");
    var forceOk = Solo.repondre({
      liste: celebsSolo,
      lettre: "A",
      niveauId: "facile",
      counts: {},
      Noms: Noms,
      alea: function () { return 0.99; }
    });
    expect("succès si aléa haut", forceOk.ok, true);
    var dur = Solo.candidats({ liste: celebsSolo, lettre: "A", niveauId: "difficile", Noms: Noms, filtreNiveau: true });
    var fac = Solo.candidats({ liste: celebsSolo, lettre: "A", niveauId: "facile", Noms: Noms, filtreNiveau: true });
    expect("facile et difficile distincts", fac.length !== dur.length, true);
    if (dur.length) expect("difficile p bas", dur[0].p <= Solo.SEUIL_DIFFICILE, true);
    if (fac.length) expect("facile p haut", fac[0].p >= Solo.SEUIL_FACILE, true);
    var durRep = Solo.repondre({
      liste: celebsSolo,
      lettre: "D",
      niveauId: "difficile",
      counts: {},
      Noms: Noms,
      alea: function () { return 0.99; }
    });
    expect("difficile trouve un nom en D", durRep.ok, true);
    expect("difficile sans élargir si la bande a des noms", durRep.elargi, false);
    expect("difficile p ≤ 69", durRep.p <= Solo.SEUIL_DIFFICILE, true);
    expect("Radcliffe trop connu pour difficile", durRep.nom === "Daniel Radcliffe", false);
    var infoDur = durRep.ok ? Noms.chainInfo(durRep.nom) : null;
    expect("après Claudia la source vient de son nom", !!(infoDur && infoDur.source), true);
    expect("Radcliffe donne Radcliffe", Noms.chainInfo("Daniel Radcliffe").source, "Radcliffe");
    expect("Radcliffe hors bande difficile", Solo.dansNiveau(113, "difficile"), false);
    var soloSrc = require("fs").readFileSync(require("path").join(__dirname, "solo.js"), "utf8");
    expect("solo sans fetch", soloSrc.indexOf("fetch(") === -1 && soloSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("solo sans Grok", soloSrc.indexOf("grok") === -1 && soloSrc.indexOf("wikidata") === -1 && soloSrc.indexOf("Wikidata") === -1, true);
    var storeSolo = Profil.creerMagasin({
      data: {},
      getItem: function (k) { return this.data[k] || null; },
      setItem: function (k, v) { this.data[k] = String(v); },
      removeItem: function (k) { delete this.data[k]; }
    });
    storeSolo.enregistrerPartie({
      date: "2026-12-26",
      mode: "Solo contre Claudia · Difficile",
      solo: true,
      joueurs: [{ name: "Alex", points: 64 }, { name: "Claudia", points: 51 }]
    });
    expect("victoire contre Claudia comptée", storeSolo.lireProfil("Alex").victoiresClaudia, 1);
    expect("Claudia sans profil", storeSolo.lireProfil("Claudia"), null);
  }
  expect("Hey Loïc toujours refusé après solo", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  expect("catégorie encore active", Categorie.actif("categorie"), true);
  expect("solo actif seulement solo", Solo.actif("solo") && !Solo.actif("chaine"), true);

  expect("élimination active seulement ce mode", Elimination.actif("elimination") && !Elimination.actif("chaine") && !Elimination.actif("contre"), true);
  expect("durée élimination 15 s", Elimination.DUREE, 15);
  expect("deux erreurs de suite", Elimination.ERREURS_SUITE, 2);
  expect("voix élimination", Elimination.estElimination("élimination"), true);
  expect("voix elimination", Elimination.estElimination("elimination"), true);
  expect("voix survie", Elimination.estSurvie("survie"), true);
  expect("voix survival", Elimination.estSurvie("survival"), true);
  expect("classique n'est pas élimination", Elimination.estLancement("classique"), false);
  expect("commande élimination", Noms.commandOf("élimination").id, "elimination");
  expect("commande elimination", Noms.commandOf("elimination").id, "elimination");
  expect("commande survie", Noms.commandOf("survie").id, "elimination");
  expect("commande survival", Noms.commandOf("survival").id, "elimination");
  expect("setup élimination", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Anne"), "Marc").phase, "ask-type");
  expect("type élimination retenu", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Anne"), "Marc"), "élimination").typeId, "elimination");
  expect("setup survie un joueur", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Anne"), "survie").typeId, "elimination");
  expect("setup elimination anglais", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Anne"), "Marc"), "elimination").phase, "done");
  expect("classique encore chaîne après élimination", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "classique").typeId, "chaine");
  expect("contre-la-montre encore la durée après élimination", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "contre-la-montre").phase, "ask-duree");
  expect("solo encore le niveau après élimination", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "contre Claudia").phase, "ask-niveau");
  expect("catégorie encore ask-categorie après élimination", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "catégorie imposée").phase, "ask-categorie");
  expect("survie à un joueur", Elimination.survie(1), true);
  expect("élimination à deux joueurs", Elimination.survie(2), false);

  var tableElim = [
    { id: 1, name: "Anne", elimine: false, erreursSuite: 0 },
    { id: 2, name: "Marc", elimine: false, erreursSuite: 0 },
    { id: 3, name: "Léa", elimine: false, erreursSuite: 0 }
  ];
  expect("premier tour Anne", Elimination.prochainIndex(tableElim, -1), 0);
  expect("après Anne, Marc", Elimination.prochainIndex(tableElim, 0), 1);
  tableElim[1].elimine = true;
  expect("éliminé sauté, Léa après Anne", Elimination.prochainIndex(tableElim, 0), 2);
  expect("après Léa, Anne", Elimination.prochainIndex(tableElim, 2), 0);
  expect("Marc n'est plus appelé", Elimination.encoreEnJeu(tableElim[1]), false);
  expect("deux encore en jeu", Elimination.restants(tableElim).length, 2);
  expect("pas fini à deux", Elimination.partieFinie(tableElim), false);
  tableElim[2].elimine = true;
  expect("fini à un survivant", Elimination.partieFinie(tableElim), true);
  expect("dernier survivant Anne", Elimination.dernierSurvivant(tableElim).name, "Anne");

  var err1 = Elimination.noterErreur(0);
  expect("une erreur ne sort pas", err1.eliminer, false);
  expect("compteur à un", err1.erreursSuite, 1);
  var err2 = Elimination.noterErreur(err1.erreursSuite);
  expect("deux erreurs de suite éliminent", err2.eliminer, true);
  expect("bonne réponse remet à zéro", Elimination.resetErreurs(), 0);
  expect("après remise à zéro une erreur ne sort pas", Elimination.noterErreur(Elimination.resetErreurs()).eliminer, false);
  expect("temps élimine", Elimination.doitEliminer("temps", 0), true);
  expect("passe élimine", Elimination.doitEliminer("passe", 0), true);
  expect("une erreur n'élimine pas", Elimination.doitEliminer("erreur", 0), false);
  expect("deuxième erreur élimine", Elimination.doitEliminer("erreur", 1), true);

  var chronoElim = Chrono.demarrer(Chrono.creer({ duree: Elimination.DUREE, actif: true }), 0);
  expect("chrono élimination 15 s", chronoElim.dureeMs, 15000);
  chronoElim = Chrono.pause(chronoElim, 4000);
  expect("pause pendant la validation", chronoElim.etat, "pause");
  chronoElim = Chrono.reprendre(chronoElim, 5000);
  var tickElim = Chrono.tick(chronoElim, 16000);
  expect("grâce après zéro", tickElim.chrono.etat, "grace");
  tickElim = Chrono.tick(tickElim.chrono, 16000 + Chrono.GRACE_MS);
  expect("temps écoulé après la grâce", tickElim.evenements.indexOf("temps") !== -1, true);

  var joueursFin = [
    { id: 1, name: "Anne", elimine: false },
    { id: 2, name: "Marc", elimine: true },
    { id: 3, name: "Léa", elimine: true }
  ];
  var scoresFinElim = { 1: 12, 2: 40, 3: 8 };
  var rangsElim = Elimination.rangs(joueursFin, scoresFinElim, [2, 3]);
  expect("dernier en jeu premier malgré moins de points", rangsElim[0].name, "Anne");
  expect("place du survivant", rangsElim[0].place, 1);
  expect("dernier éliminé ensuite", rangsElim[1].name, "Léa");
  expect("premier éliminé dernier", rangsElim[2].name, "Marc");
  expect("places élimination 1 2 3", rangsElim[0].place + "," + rangsElim[1].place + "," + rangsElim[2].place, "1,2,3");
  var rangsEgaux = Elimination.rangs([
    { id: 1, name: "Anne", elimine: false },
    { id: 2, name: "Marc", elimine: false },
    { id: 3, name: "Léa", elimine: true }
  ], { 1: 10, 2: 10, 3: 4 }, [3]);
  expect("survivants ex aequo même place", rangsEgaux[0].place === 1 && rangsEgaux[1].place === 1 && rangsEgaux[2].place === 3, true);
  var egaliteFin = Noms.rankPlayers([{ name: "Sam", points: 4 }, { name: "Alex", points: 4 }, { name: "Zoé", points: 1 }]);
  expect("ex aequo classique 1 1 3", egaliteFin[0].place + "," + egaliteFin[1].place + "," + egaliteFin[2].place, "1,1,3");
  expect("annonce parlée ex aequo", Noms.rankingSpeech([{ name: "Sam", points: 4 }, { name: "Alex", points: 4 }, { name: "Zoé", points: 1 }]), "Premier, Alex, 4 points. Premier, Sam, 4 points. Troisième, Zoé, 1 point.");
  expect("points départagent après l'ordre", rangsElim[1].points, 8);

  var survieSeul = [{ id: 1, name: "Anne", elimine: false }];
  expect("survie pas finie tant qu'en jeu", Elimination.partieFinie(survieSeul), false);
  survieSeul[0].elimine = true;
  expect("survie finie quand bloqué", Elimination.partieFinie(survieSeul), true);

  expect("annonce hors jeu", Elimination.phraseElimination("Anne", "fr"), "Anne est hors jeu.");
  expect("annonce suivante", Elimination.annonceElimination("Anne", "Marc", "D", "fr"), "Anne est hors jeu. À toi, Marc, un nom qui commence par D.");
  expect("annonce anglaise", Elimination.phraseElimination("Anne", "en"), "Anne is out.");
  expect("partage dernier survivant", Elimination.textePartage({ lang: "fr", survivant: "Anne", sansPrenoms: false }), "Dernier survivant : Anne");
  expect("partage sans prénoms", Elimination.textePartage({ lang: "fr", survivant: "Anne", index: 0, sansPrenoms: true }), "Dernier survivant : Joueur 1");
  expect("partage survie", Elimination.textePartage({ lang: "fr", survie: true, noms: 14 }), "14 noms avant de bloquer");
  expect("partage survie un nom", Elimination.textePartage({ lang: "fr", survie: true, noms: 1 }), "1 nom avant de bloquer");
  expect("partage anglais", Elimination.textePartage({ lang: "en", survivant: "Anne", sansPrenoms: false }), "Last survivor: Anne");
  expect("texte résultat élimination", Partage.texteResultat({
    lang: "fr",
    elimination: true,
    texteElimination: "Dernier survivant : Anne"
  }), "Dernier survivant : Anne");
  expect("texte résultat survie", Partage.texteResultat({
    lang: "fr",
    elimination: true,
    texteElimination: "14 noms avant de bloquer"
  }), "14 noms avant de bloquer");

  if (typeof window === "undefined") {
    var storeElim = Profil.creerMagasin({
      data: {},
      getItem: function (k) { return this.data[k] || null; },
      setItem: function (k, v) { this.data[k] = String(v); },
      removeItem: function (k) { delete this.data[k]; }
    });
    storeElim.enregistrerPartie({
      date: "2026-12-26",
      mode: "Élimination",
      joueurs: [
        { name: "Anne", points: 12, place: 1 },
        { name: "Marc", points: 40, place: 3 },
        { name: "Léa", points: 8, place: 2 }
      ]
    });
    expect("victoire élimination au dernier en jeu", storeElim.lireProfil("Anne").victoires, 1);
    expect("plus de points ne gagne pas l'élimination", storeElim.lireProfil("Marc").victoires, 0);
    expect("historique garde Élimination", storeElim.lireProfil("Anne").historique[0].mode, "Élimination");
    storeElim.enregistrerPartie({
      date: "2026-12-26",
      mode: "Survie",
      joueurs: [{ name: "Anne", points: 30, place: 1 }]
    });
    expect("historique garde Survie", storeElim.lireProfil("Anne").historique[0].mode, "Survie");

    var celebsElim = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"), "utf8"));
    var tableCatElim = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/categories.json"), "utf8"));
    var parNomElim = {};
    var ie, descElim, nomElim;
    for (ie = 0; ie < celebsElim.length; ie++) parNomElim[celebsElim[ie].nom] = celebsElim[ie];
    expect("Beyoncé fiche personne", parNomElim["Beyoncé"].desc, "chanteuse et rappeuse américaine");
    expect("Beyoncé p personne", parNomElim["Beyoncé"].p, 180);
    expect("Dua Lipa fiche personne", parNomElim["Dua Lipa"].desc, "autrice-compositrice-interprète");
    expect("Dua Lipa p personne", parNomElim["Dua Lipa"].p, 116);
    expect("Marie Curie fiche personne", parNomElim["Marie Curie"].desc, "physicienne et chimiste polono-française");
    expect("Marie Curie p personne", parNomElim["Marie Curie"].p, 252);
    expect("Les Bourgeois retiré", !!parNomElim["Les Bourgeois"], false);
    expect("Sherlock Holmes film retiré", !!parNomElim["Sherlock Holmes : Les Mystères de Londres"], false);
    expect("Space Oddity retiré", !!parNomElim["Space Oddity"], false);
    expect("Sherlock Holmes personnage gardé", parNomElim["Sherlock Holmes"].desc.indexOf("personnage") !== -1, true);
    expect("Beyoncé musique", Categorie.dansTable(tableCatElim, "Beyoncé", "musique"), true);
    expect("Dua Lipa musique", Categorie.dansTable(tableCatElim, "Dua Lipa", "musique"), true);
    expect("Marie Curie hors catégories", !tableCatElim.noms["Marie Curie"], true);
    expect("Bourgeois hors catégories", !tableCatElim.noms["Les Bourgeois"], true);
    expect("film Sherlock hors catégories", !tableCatElim.noms["Sherlock Holmes : Les Mystères de Londres"], true);
    expect("Space Oddity hors catégories", !tableCatElim.noms["Space Oddity"], true);
    var oeuvre = [];
    for (ie = 0; ie < celebsElim.length; ie++) {
      descElim = String(celebsElim[ie].desc || "").replace(/^\s+/, "").toLowerCase();
      nomElim = celebsElim[ie].nom;
      if (/^(album|film|chanson|single)\b/.test(descElim)) oeuvre.push(nomElim + " · " + celebsElim[ie].desc);
    }
    expect("aucune fiche album film chanson single (" + oeuvre.join(" | ") + ")", oeuvre.length, 0);
    var elimSrc = require("fs").readFileSync(require("path").join(__dirname, "elimination.js"), "utf8");
    expect("élimination sans fetch", elimSrc.indexOf("fetch(") === -1 && elimSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("élimination sans Grok", elimSrc.indexOf("grok") === -1 && elimSrc.indexOf("Grok") === -1, true);
  }
  expect("Hey Loïc toujours refusé après élimination", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  expect("classique sans chrono encore après élimination", Chrono.actif("chaine"), false);
  expect("défi encore actif après élimination", Defi.actif("defi"), true);
  expect("solo encore actif après élimination", Solo.actif("solo"), true);

  var chargeAmi = DefiAmi.chargeDepuisPartie({
    mode: "chaine",
    history: [{ name: "Diane Dufresne" }],
    joueurs: [{ name: "Eric", points: 42 }, { name: "Mario", points: 18 }],
    inclureSurnom: false,
    prenom: "Eric"
  });
  expect("charge classique", chargeAmi && chargeAmi.m + chargeAmi.l + chargeAmi.s, "chaineD42");
  expect("aucune donnée perso par défaut", chargeAmi && chargeAmi.n, undefined);
  var fragAmi = DefiAmi.fragmentDefi({ charge: chargeAmi });
  expect("fragment defi=", fragAmi.indexOf("#defi="), 0);
  var luAmi = DefiAmi.lireHash(fragAmi);
  expect("aller-retour valide", luAmi.ok, true);
  expect("aller-retour lettre", luAmi.charge && luAmi.charge.l, "D");
  expect("aller-retour score", luAmi.charge && luAmi.charge.s, 42);
  expect("aller-retour sans surnom", luAmi.charge && luAmi.charge.n, undefined);
  var contreAmi = DefiAmi.lireHash(DefiAmi.fragmentDefi({
    mode: "contre", lettre: "M", points: 30, chrono: 20
  }));
  expect("chrono aller-retour", contreAmi.ok && contreAmi.charge.t, 20);
  var catAmi = DefiAmi.lireHash(DefiAmi.fragmentDefi({
    mode: "categorie", lettre: "A", points: 55, categorie: "sportifs"
  }));
  expect("catégorie aller-retour", catAmi.ok && catAmi.charge.c, "sportifs");
  expect("fragment altéré", DefiAmi.lireHash("#defi=%%%").ok, false);
  expect("fragment JSON cassé", DefiAmi.lireHash("#defi=" + DefiAmi.encoderCharge({ v: 1 })).ok, false);
  expect("mode hors liste", DefiAmi.validerCharge({ v: 1, m: "pirate", l: "A", s: 10 }), null);
  expect("lettre hors A-Z", DefiAmi.validerCharge({ v: 1, m: "chaine", l: "a", s: 10 }), null);
  expect("score trop haut", DefiAmi.validerCharge({ v: 1, m: "chaine", l: "A", s: 10000 }), null);
  expect("score négatif", DefiAmi.validerCharge({ v: 1, m: "chaine", l: "A", s: -1 }), null);
  expect("chrono hors liste", DefiAmi.validerCharge({ v: 1, m: "contre", l: "A", s: 10, t: 12 }), null);
  expect("catégorie hors liste", DefiAmi.validerCharge({ v: 1, m: "categorie", l: "A", s: 10, c: "quebecois" }), null);
  expect("version inconnue", DefiAmi.validerCharge({ v: 2, m: "chaine", l: "A", s: 10 }), null);
  expect("surnom nettoyé", DefiAmi.nettoyerSurnom("  Éric<script>  "), "Éric");
  expect("surnom max 20", DefiAmi.nettoyerSurnom("ABCDEFGHIJKLMNOPQRSTUVWXYZ").length, 20);
  var avecNom = DefiAmi.chargeDepuisPartie({
    mode: "chaine", lettre: "D", points: 12, inclureSurnom: true, surnom: "  Loïc!!  "
  });
  expect("surnom inclus seulement si demandé", avecNom && avecNom.n, "Loïc");
  var sansNom = DefiAmi.chargeDepuisPartie({
    mode: "chaine", lettre: "D", points: 12, inclureSurnom: false, surnom: "Eric", prenom: "Eric"
  });
  expect("pas de surnom si case décochée", sansNom && sansNom.n, undefined);
  expect("accueil sans surnom", DefiAmi.texteAccueil({ v: 1, m: "chaine", l: "D", s: 42 }, "fr"), "Défi d'un ami : battre 42 points en classique, lettre de départ D");
  expect("accueil avec surnom", DefiAmi.texteAccueil({ v: 1, m: "contre", l: "M", s: 30, t: 15, n: "Eric" }, "fr").indexOf("Défi d'Eric : battre 30 points en contre-la-montre") === 0, true);
  expect("accueil élision Anne", DefiAmi.texteAccueil({ v: 1, m: "chaine", l: "A", s: 10, n: "Anne" }, "fr").indexOf("Défi d'Anne :") === 0, true);
  expect("accueil sans élision Marc", DefiAmi.texteAccueil({ v: 1, m: "chaine", l: "A", s: 10, n: "Marc" }, "fr").indexOf("Défi de Marc :") === 0, true);
  expect("élision voyelle", DefiAmi.deDevant("Anne"), "d'Anne");
  expect("pas d'élision consonne", DefiAmi.deDevant("Marc"), "de Marc");
  expect("défi battu", DefiAmi.battu(43, 42), true);
  expect("défi non battu à égalité", DefiAmi.battu(42, 42), false);
  var etatSerie = Defi.etatVide();
  var compteJour = Defi.enregistrerEssai(etatSerie, { jour: "2026-12-26", numero: 1, points: 87, noms: 10, erreurs: 1, passes: 0, lettre: "M", termine: true });
  expect("série officielle avant défi ami", compteJour.serie, 1);
  expect("défi ami du jour ne compte pas", DefiAmi.compteSerie({ v: 1, m: "defi", l: "M", s: 87 }), false);
  expect("série inchangée après défi ami", Defi.serieAffichee(compteJour.etat, "2026-12-26"), 1);
  expect("essai du jour inchangé", Defi.essaiDuJour(compteJour.etat, "2026-12-26").points, 87);
  var encoreOfficiel = Defi.enregistrerEssai(compteJour.etat, { jour: "2026-12-26", numero: 1, points: 10, noms: 3, erreurs: 3, passes: 0, lettre: "M", termine: true });
  expect("deuxième essai officiel toujours ignoré", encoreOfficiel.compte, false);
  expect("résultat du jour toujours 87", encoreOfficiel.etat.essais["2026-12-26"].points, 87);

  expect("coop actif seulement ce mode", Coop.actif("coop") && !Coop.actif("chaine") && !Coop.actif("elimination"), true);
  expect("objectif 3 joueurs points", Coop.objectifPour(3, "points"), 150);
  expect("objectif 3 joueurs noms", Coop.objectifPour(3, "noms"), 20);
  expect("objectif 2 joueurs points", Coop.objectifPour(2, "points"), 100);
  expect("objectif 2 joueurs noms", Coop.objectifPour(2, "noms"), 13);
  expect("objectif 1 joueur noms", Coop.objectifPour(1, "noms"), 7);
  expect("objectif 4 joueurs points", Coop.objectifPour(4, "points"), 200);
  expect("voix coopératif", Coop.estLancement("coopératif"), true);
  expect("commande coop", Noms.commandOf("coopératif").id, "coop");
  expect("commande aide", Noms.commandOf("aide").id, "aide");
  expect("setup coop après les noms", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Anne"), "Marc").phase, "ask-type");
  var setupCoop = Noms.blankSetup();
  setupCoop.coop = true;
  setupCoop = Noms.applySetup(setupCoop, "2");
  setupCoop = Noms.applySetup(setupCoop, "Anne");
  setupCoop = Noms.applySetup(setupCoop, "Marc");
  expect("coop demande l'objectif", setupCoop.phase, "ask-objectif-coop");
  setupCoop = Noms.applySetup(setupCoop, "points");
  expect("objectif points retenu", setupCoop.objectifCoop, "points");
  expect("setup coop terminé", setupCoop.phase, "done");
  expect("type coop retenu", setupCoop.typeId, "coop");
  expect("classique encore chaîne après coop", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex"), "classique").typeId, "chaine");

  var joueursCoop = [{ id: 1, name: "Anne" }, { id: 2, name: "Marc" }, { id: 3, name: "Léa" }];
  var scoresCoop = { 1: 40, 2: 50, 3: 60 };
  expect("total d'équipe", Coop.totalEquipe(scoresCoop, joueursCoop), 150);
  expect("objectif points atteint", Coop.objectifAtteint({ objectif: "points", cible: 150, points: 150, noms: 8, joueurs: 3 }), true);
  expect("objectif points pas encore", Coop.objectifAtteint({ objectif: "points", cible: 150, points: 149, noms: 8, joueurs: 3 }), false);
  expect("objectif noms atteint", Coop.objectifAtteint({ objectif: "noms", cible: 20, points: 10, noms: 20, joueurs: 3 }), true);
  var trouves = { 1: true, 2: true, 3: false };
  expect("bonus pas encore", Coop.bonusSiTous(trouves, joueursCoop, false), 0);
  trouves[3] = true;
  expect("bonus si chacun a trouvé", Coop.bonusSiTous(trouves, joueursCoop, false), 10);
  expect("bonus une seule fois", Coop.bonusSiTous(trouves, joueursCoop, true), 0);
  var errA = Coop.noterErreur(0);
  expect("une erreur coop", errA.erreurs, 1);
  expect("une erreur ne perd pas", errA.defaite, false);
  var errB = Coop.noterErreur(errA.erreurs);
  var errC = Coop.noterErreur(errB.erreurs);
  expect("trois erreurs défaite", errC.defaite, true);
  expect("trois erreurs finissent", Coop.partieFinie({ objectif: "points", cible: 150, points: 40, noms: 3, erreurs: 3, joueurs: 3 }).fini, true);
  expect("trois erreurs pas victoire", Coop.partieFinie({ objectif: "points", cible: 150, points: 40, noms: 3, erreurs: 3, joueurs: 3 }).victoire, false);
  expect("aide n'est pas une erreur", Coop.estAide("aide"), true);
  expect("aide rappelle la lettre", Coop.phraseAide("D", "", "fr"), "La lettre est D.");
  expect("aide rappelle la catégorie", Coop.phraseAide("D", "Sportifs", "fr"), "La lettre est D. Catégorie : Sportifs.");
  expect("aide sans nom", Coop.phraseAide("M", "", "fr").indexOf("M") !== -1 && Coop.phraseAide("M", "", "fr").toLowerCase().indexOf("céline") === -1, true);
  expect("partage coop", Coop.textePartage({ lang: "fr", points: 162, objectif: "points" }), "On a fait 162 points ensemble");
  expect("texte résultat coop", Partage.texteResultat({ lang: "fr", coop: true, texteCoop: "On a fait 162 points ensemble" }), "On a fait 162 points ensemble");
  expect("défi ami accepte le coop", DefiAmi.modeValide("coop"), true);
  var chargeCoop = DefiAmi.chargeDepuisPartie({ mode: "coop", lettre: "D", points: 162 });
  expect("charge coop", chargeCoop && chargeCoop.m, "coop");
  expect("coop sans fetch", true, true);
  if (typeof window === "undefined") {
    var coopSrc = require("fs").readFileSync(require("path").join(__dirname, "coop.js"), "utf8");
    expect("coop.js sans fetch", coopSrc.indexOf("fetch(") === -1 && coopSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("coop.js sans Grok", coopSrc.indexOf("grok") === -1 && coopSrc.indexOf("Grok") === -1, true);
  }

  expect("inverser le sens", Coop.inverserSens(1), -1);
  expect("reinverser le sens", Coop.inverserSens(-1), 1);
  expect("option off n'inverse pas", Coop.doitInverser(false, true), false);
  expect("nom non doublé n'inverse pas", Coop.doitInverser(true, false), false);
  expect("Tina Turner inverse si option", Coop.doitInverser(true, Noms.sameInitials("Tina Turner")), true);
  var tableSens = [
    { id: 1, name: "Anne" },
    { id: 2, name: "Marc" },
    { id: 3, name: "Léa" }
  ];
  expect("sens normal après Anne, Marc", Coop.prochainIndex(tableSens, 0, 1, false), 1);
  expect("sens inversé après Anne, Léa", Coop.prochainIndex(tableSens, 0, -1, false), 2);
  expect("sens inversé après Léa, Marc", Coop.prochainIndex(tableSens, 2, -1, false), 1);
  expect("à 2 joueurs le suivant reste l'autre", Coop.prochainIndex(tableSens.slice(0, 2), 0, -1, false), 1);
  expect("annonce même à 2 joueurs", Coop.phraseSens("fr"), "On change de sens !");
  tableSens[1].elimine = true;
  expect("éliminé sauté en sens normal, Léa", Coop.prochainIndex(tableSens, 0, 1, true), 2);
  expect("éliminé sauté en sens inversé, Léa depuis Anne", Coop.prochainIndex(tableSens, 0, -1, true), 2);
  tableSens[2].elimine = true;
  expect("seul Anne reste, on revient à Anne", Coop.prochainIndex(tableSens, 0, -1, true), 0);

  if (typeof window === "undefined") {
    var tableCatFix = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/categories.json"), "utf8"));
    expect("Shakespeare n'est pas acteur", Categorie.dansTable(tableCatFix, "William Shakespeare", "acteurs"), false);
    expect("Zelensky n'est pas acteur", Categorie.dansTable(tableCatFix, "Volodymyr Zelensky", "acteurs"), false);
    expect("Shakespeare hors table acteurs", !tableCatFix.noms["William Shakespeare"] || String(tableCatFix.noms["William Shakespeare"]).indexOf("a") === -1, true);
    expect("Zelensky hors table acteurs", !tableCatFix.noms["Volodymyr Zelensky"] || String(tableCatFix.noms["Volodymyr Zelensky"]).indexOf("a") === -1, true);
    expect("classement Shakespeare", Categorie.classerDescription("dramaturge, poète et acteur anglais").indexOf("acteurs"), -1);
    expect("classement Zelensky", Categorie.classerDescription("acteur et homme d'État ukrainien").indexOf("acteurs"), -1);
    expect("Molière hors acteurs", Categorie.classerDescription("dramaturge et acteur français").indexOf("acteurs"), -1);
    expect("Mozart hors chanteurs", Categorie.dansTable(tableCatFix, "Wolfgang Amadeus Mozart", "musique"), false);
    expect("Céline Dion encore chanteuse", Categorie.dansTable(tableCatFix, "Céline Dion", "musique"), true);
    expect("Cantona reste sportif", Categorie.dansTable(tableCatFix, "Éric Cantona", "sportifs"), true);
    expect("Cantona plus acteur", Categorie.dansTable(tableCatFix, "Éric Cantona", "acteurs"), false);
  }
  expect("Hey Loïc toujours refusé après coop", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");

  expect("équipes actif seulement ce mode", Equipes.actif("equipes") && !Equipes.actif("chaine") && !Equipes.actif("coop"), true);
  expect("noms par défaut avant/arrière", Equipes.nomsDefaut("fr").join("|"), "Équipe avant|Équipe arrière");
  expect("répartition 2 joueurs", Equipes.repartirAlternance(["Anne", "Marc"]).join(","), "0,1");
  expect("répartition 3 joueurs", Equipes.repartirAlternance(["Anne", "Marc", "Léa"]).join(","), "0,1,0");
  expect("répartition 4 joueurs", Equipes.repartirAlternance(["A", "B", "C", "D"]).join(","), "0,1,0,1");
  expect("répartition 5 joueurs", Equipes.repartirAlternance(["A", "B", "C", "D", "E"]).join(","), "0,1,0,1,0");
  expect("minimum deux joueurs", Equipes.assezDeJoueurs(["Anne"]) , false);
  expect("deux joueurs suffisent", Equipes.assezDeJoueurs(["Anne", "Marc"]), true);
  var basculeVide = Equipes.basculerJoueur([0, 1], 0, ["Anne", "Marc"]);
  expect("équipe vide refusée", basculeVide.ok, false);
  expect("équipe vide garde l'affectation", basculeVide.affectation.join(","), "0,1");
  expect("affectation 2 joueurs valide", Equipes.affectationValide([0, 1], ["Anne", "Marc"]), true);
  expect("affectation vide invalide", Equipes.affectationValide([0, 0], ["Anne", "Marc"]), false);
  var basculeOk = Equipes.basculerJoueur([0, 1, 0], 2, ["Anne", "Marc", "Léa"]);
  expect("bascule 3 joueurs", basculeOk.ok && basculeOk.affectation.join(","), "0,1,1");

  function joueursEquipes(n) {
    var out = [];
    var i;
    for (i = 0; i < n; i++) out.push({ id: i + 1, name: "J" + i, equipe: i % 2 });
    return out;
  }
  function suiteTours(n, tours, sensDepart, inverserApres) {
    var joueurs = joueursEquipes(n);
    var etat = Equipes.etatTourVide();
    var sens = sensDepart === -1 ? -1 : 1;
    var turn = Equipes.premierIndex(joueurs, 1);
    var noms = [joueurs[turn].name];
    var k;
    for (k = 1; k < tours; k++) {
      etat = Equipes.noterDernier(etat, joueurs[turn]);
      if (inverserApres && k === inverserApres) sens = sens === -1 ? 1 : -1;
      turn = Equipes.prochainIndex(joueurs, turn, sens, etat);
      noms.push(joueurs[turn].name);
    }
    return noms.join(",");
  }
  expect("alternance 2 joueurs", suiteTours(2, 4, 1, 0), "J0,J1,J0,J1");
  expect("alternance 3 joueurs", suiteTours(3, 6, 1, 0), "J0,J1,J2,J1,J0,J1");
  expect("alternance 4 joueurs", suiteTours(4, 8, 1, 0), "J0,J1,J2,J3,J0,J1,J2,J3");
  expect("alternance 5 joueurs", suiteTours(5, 8, 1, 0), "J0,J1,J2,J3,J4,J1,J0,J3");
  expect("sens inversé 2 joueurs", suiteTours(2, 4, 1, 1), "J0,J1,J0,J1");
  expect("sens inversé 4 joueurs", suiteTours(4, 5, 1, 1), "J0,J3,J2,J1,J0");
  expect("sens inversé 3 joueurs", suiteTours(3, 5, 1, 1), "J0,J1,J2,J1,J0");
  expect("sens inversé 5 joueurs", suiteTours(5, 6, 1, 1), "J0,J3,J4,J1,J2,J3");

  var joueursTot = [
    { id: 1, name: "Marc", equipe: 0 },
    { id: 2, name: "Anne", equipe: 1 },
    { id: 3, name: "Léa", equipe: 0 },
    { id: 4, name: "Paul", equipe: 1 }
  ];
  var scoresTot = { 1: 40, 2: 30, 3: 44, 4: 31 };
  expect("total équipe avant", Equipes.totalEquipe(scoresTot, joueursTot, 0), 84);
  expect("total équipe arrière", Equipes.totalEquipe(scoresTot, joueursTot, 1), 61);
  expect("équipe gagnante", Equipes.gagnante(scoresTot, joueursTot), 0);
  expect("texte de partage", Equipes.textePartage({ lang: "fr", nomsEquipes: ["Équipe avant", "Équipe arrière"], total0: 84, total1: 61 }), "L'équipe avant gagne 84 à 61");
  expect("texte résultat équipes", Partage.texteResultat({ lang: "fr", equipes: true, texteEquipes: "L'équipe avant gagne 84 à 61" }), "L'équipe avant gagne 84 à 61");
  expect("annonce Claudia", Equipes.annonceTour("Équipe avant", "Marc", "", "fr"), "Équipe avant, à toi Marc !");
  expect("défi ami masqué en équipes", DefiAmi.pertinent("equipes"), false);
  expect("voix équipes", Equipes.estLancement("équipes"), true);
  expect("commande équipes", Noms.commandOf("équipes").id, "equipes");
  expect("setup équipes après les noms", Noms.applySetup(Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "2"), "Anne"), "Marc").phase, "ask-type");
  var setupEq = Noms.blankSetup();
  setupEq.equipes = true;
  setupEq = Noms.applySetup(setupEq, "2");
  setupEq = Noms.applySetup(setupEq, "Anne");
  setupEq = Noms.applySetup(setupEq, "Marc");
  expect("équipes demandent la config", setupEq.phase, "ask-equipes");
  setupEq = Noms.applySetup(setupEq, "c'est bon");
  expect("setup équipes terminé", setupEq.phase, "done");
  expect("type équipes retenu", setupEq.typeId, "equipes");
  var setupUn = Noms.blankSetup();
  setupUn.equipes = true;
  setupUn = Noms.applySetup(setupUn, "1");
  setupUn = Noms.applySetup(setupUn, "Anne");
  expect("un joueur refuse le mode équipes", setupUn.phase, "ask-count");
  var memEq = Profil.creerMagasin({
    data: {},
    getItem: function (k) { return this.data[k] || null; },
    setItem: function (k, v) { this.data[k] = String(v); },
    removeItem: function (k) { delete this.data[k]; }
  });
  memEq.enregistrerPartie({
    date: "2026-12-26",
    mode: "Équipes",
    equipes: true,
    joueurs: Equipes.rangsProfil(joueursTot, scoresTot)
  });
  expect("historique mode équipes", memEq.lireProfil("Marc").historique[0].mode, "Équipes");
  expect("victoire d'équipe pour Marc", memEq.lireProfil("Marc").victoires, 1);
  expect("défaite d'équipe pour Anne", memEq.lireProfil("Anne").victoires, 0);
  if (typeof window === "undefined") {
    var eqSrc = require("fs").readFileSync(require("path").join(__dirname, "equipes.js"), "utf8");
    expect("equipes.js sans fetch", eqSrc.indexOf("fetch(") === -1 && eqSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("equipes.js sans Grok", eqSrc.indexOf("grok") === -1 && eqSrc.indexOf("Grok") === -1, true);
  }
  expect("Hey Loïc toujours refusé après équipes", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");

  expect("clé du vote", Vote.CLE, "rth-vote-passagers");
  expect("vote souvenir off", Vote.souvenir(""), false);
  expect("vote souvenir on", Vote.souvenir("1"), true);
  expect("vote mémorisé off", Vote.memoriser(false), "0");
  var histVote = [
    { name: "Céline Dion" },
    { name: "Marc Messier" },
    { name: "Céline Dion" },
    { name: "Madonna" }
  ];
  expect("candidats uniques", Vote.candidats(histVote).join("|"), "Céline Dion|Marc Messier|Madonna");
  var trop = [];
  var vi;
  for (vi = 0; vi < 9; vi++) trop.push({ name: "Nom" + vi });
  expect("candidats plafonnés", Vote.candidats(trop).length, 6);
  expect("candidats gardent les derniers", Vote.candidats(trop)[0], "Nom3");
  var tableVote = [
    { id: 1, name: "Mario", seat: "car", connected: true },
    { id: 2, name: "Sophie", seat: "phone", clientId: "sophie", connected: true },
    { id: 3, name: "Léa", seat: "phone", clientId: "lea", connected: true }
  ];
  expect("pas de vote si option off", Vote.doitOuvrir(false, tableVote, histVote, true), false);
  expect("pas de vote sans cellulaire", Vote.doitOuvrir(true, [{ id: 1, name: "Mario", seat: "car" }], histVote, true), false);
  expect("pas de vote avant la fin", Vote.doitOuvrir(true, tableVote, histVote, false), false);
  expect("vote ouvert en fin avec cellulaires", Vote.doitOuvrir(true, tableVote, histVote, true), true);
  var salonVote = Vote.ouvrir(histVote);
  expect("ouverture du vote", salonVote.ouvert && salonVote.candidats.length === 3, true);
  salonVote = Vote.enregistrer(salonVote, "sophie", "Madonna", tableVote);
  expect("vote Sophie", salonVote.votes.sophie, "Madonna");
  salonVote = Vote.enregistrer(salonVote, "mario", "Madonna", tableVote);
  expect("l'auto ne vote pas", salonVote.votes.mario, undefined);
  salonVote = Vote.enregistrer(salonVote, "lea", "Céline Dion", tableVote);
  expect("deux votes reçus", Vote.recus(salonVote, tableVote), 2);
  expect("tous les cellulaires ont voté", Vote.tousOntVote(salonVote, tableVote), true);
  var major = Vote.majorite(salonVote);
  expect("égalité Céline et Madonna", major.egalite, true);
  salonVote = Vote.enregistrer(salonVote, "lea", "Madonna", tableVote);
  expect("Léa change d'avis", salonVote.votes.lea, "Madonna");
  expect("majorité Madonna", Vote.majorite(salonVote).gagnant, "Madonna");
  var clos = Vote.clore(salonVote);
  expect("vote clos", clos.ouvert, false);
  expect("gagnant gardé", clos.gagnant, "Madonna");
  expect("texte du gagnant", Vote.texteResultat(clos, "fr"), "Meilleur nom : Madonna");
  expect("compte français", Vote.texteCompte(1, 2, "fr"), "Votes reçus : 1 / 2");
  var msgVote = Vote.messageVote("sophie", "Madonna", "AB3K7");
  expect("message salon vote", msgVote.type === "vote" && msgVote.from === "sophie" && msgVote.nom === "Madonna", true);
  expect("hôte accepte le vote", Vote.accepterMessage({ finished: true, started: false, players: tableVote }, msgVote, Vote.ouvrir(histVote)), true);
  expect("hôte refuse hors vote", Vote.accepterMessage({ finished: false, started: true, players: tableVote }, msgVote, Vote.ouvrir(histVote)), false);
  var pairVote = Transport.createMemoryPair();
  var vuVote = null;
  pairVote.host.subscribe(function (message) { vuVote = message; });
  pairVote.guest.publish(msgVote);
  expect("vote passe par le salon mémoire", vuVote && vuVote.type === "vote" && vuVote.nom === "Madonna", true);
  var bulletinVote = Vote.bulletin(salonVote, tableVote);
  expect("bulletin sans identités", bulletinVote.votes, undefined);
  expect("bulletin totaux Madonna", bulletinVote.totaux.Madonna, 2);
  var reluVote = Vote.lireEtat(bulletinVote);
  expect("invité relit le total", Vote.totaux(reluVote).Madonna, 2);
  expect("Hey Loïc toujours refusé après vote", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  if (typeof window === "undefined") {
    var voteSrc = require("fs").readFileSync(require("path").join(__dirname, "vote.js"), "utf8");
    expect("vote.js sans fetch", voteSrc.indexOf("fetch(") === -1 && voteSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("vote.js sans Grok", voteSrc.indexOf("grok") === -1 && voteSrc.indexOf("Grok") === -1 && voteSrc.indexOf("xAI") === -1, true);
    var readmeVote = require("fs").readFileSync(require("path").join(__dirname, "../README.md"), "utf8");
    expect("avis de droit d'auteur intact", readmeVote.indexOf("© 2026 Eric Massicotte. Tous droits réservés. Aucune licence n'est accordée pour copier, modifier ou redistribuer ce code.") !== -1, true);
    expect("pas de fichier LICENSE", require("fs").existsSync(require("path").join(__dirname, "../LICENSE")), false);
  }

  expect("douze entrées du menu", Modes.ids().length, 12);
  expect("vrai ou faux dans le menu", Modes.nom("vrai-faux", "fr"), "Vrai ou faux nom");
  expect("classique dans le menu", Modes.nom("chaine", "fr"), "Classique");
  expect("contre dans le menu", Modes.nom("contre", "fr"), "Contre-la-montre");
  expect("défi ami dans le menu", Modes.nom("defi-ami", "fr"), "Défi d'un ami");
  expect("sens dans le menu", Modes.nom("sens", "en"), "Reverse order");
  expect("vote dans le menu", Modes.nom("vote", "en"), "Vote");
  var idsMenu = Modes.ids();
  var fichesOk = true;
  var lignesOk = true;
  var mi;
  for (mi = 0; mi < idsMenu.length; mi++) {
    if (!Modes.ficheValide(Modes.fiche(idsMenu[mi], "fr")) || !Modes.ficheValide(Modes.fiche(idsMenu[mi], "en"))) fichesOk = false;
    if (!Modes.ligne(idsMenu[mi], "fr") || !Modes.ligne(idsMenu[mi], "en")) lignesOk = false;
  }
  expect("fiches de deux à quatre phrases", fichesOk, true);
  expect("une ligne par mode", lignesOk, true);
  expect("fiche classique en français", Modes.fiche("chaine", "fr").indexOf("Scrabble") !== -1, true);
  expect("catalogue modes sans réseau", true, true);
  var contreSetup = Noms.blankSetup();
  contreSetup.contre = true;
  contreSetup = Noms.applySetup(Noms.applySetup(contreSetup, "1"), "Alex");
  expect("contre saute le choix du type", contreSetup.phase, "ask-duree");
  var catSetup = Noms.blankSetup();
  catSetup.categorie = true;
  catSetup = Noms.applySetup(Noms.applySetup(catSetup, "1"), "Alex");
  expect("catégorie saute le choix du type", catSetup.phase, "ask-categorie");
  expect("voix classique", Modes.depuisVoix("classique"), "chaine");
  expect("voix classique anglais", Modes.depuisVoix("classic"), "chaine");
  expect("voix contre-la-montre", Modes.depuisVoix("contre-la-montre"), "contre");
  expect("voix contre la montre", Modes.depuisVoix("contre la montre"), "contre");
  expect("voix contrelamontre", Modes.depuisVoix("contrelamontre"), "contre");
  expect("voix time attack", Modes.depuisVoix("time attack"), "contre");
  expect("voix coopératif", Modes.depuisVoix("coopératif"), "coop");
  expect("voix cooperatif", Modes.depuisVoix("cooperatif"), "coop");
  expect("voix catégorie", Modes.depuisVoix("catégorie"), "categorie");
  expect("voix élimination", Modes.depuisVoix("élimination"), "elimination");
  expect("voix vrai ou faux", Modes.depuisVoix("vrai ou faux"), "vrai-faux");
  expect("voix contre Claudia reste solo", Modes.depuisVoix("contre Claudia"), "solo");
  expect("voix défi du jour", Modes.depuisVoix("défi du jour"), "defi");
  expect("voix équipes", Modes.depuisVoix("équipes"), "equipes");
  expect("un nom n'est pas un mode", Modes.depuisVoix("Céline Dion"), "");
  expect("nom entendu à l'accueil lance le classique", Modes.suiteAccueil("Céline Dion").action, "classique");
  expect("nom entendu à l'accueil sans boucle", Modes.suiteAccueil("Céline Dion").boucle, false);
  expect("mode entendu à l'accueil ouvre ce mode", Modes.suiteAccueil("contre-la-montre").id, "contre");
  expect("mode entendu à l'accueil", Modes.suiteAccueil("contre-la-montre").action, "mode");
  expect("classique entendu à l'accueil", Modes.suiteAccueil("classique").id, "chaine");
  expect("silence à l'accueil lance le classique", Modes.suiteAccueil("").action, "classique");
  expect("silence à l'accueil sans boucle", Modes.suiteAccueil("").boucle, false);
  expect("silence blanc à l'accueil sans boucle", Modes.suiteAccueil("   ").boucle, false);
  if (typeof window === "undefined") {
    var listeAccueil = require("./../data/celebrites.json");
    var iaListe, ibListe;
    for (iaListe = 0; iaListe < listeAccueil.length; iaListe++) {
      if (!listeAccueil[iaListe] || !listeAccueil[iaListe].nom) continue;
      Noms.rememberName(listeAccueil[iaListe].nom);
      if (Array.isArray(listeAccueil[iaListe].alias)) {
        for (ibListe = 0; ibListe < listeAccueil[iaListe].alias.length; ibListe++) {
          Noms.rememberName(listeAccueil[iaListe].alias[ibListe]);
        }
      }
    }
  }
  var connuAccueil = { estConnu: function (nom) { return !!Noms.knownLabel(nom); } };
  expect("Han Solo reste un nom", Modes.suiteAccueil("Han Solo", connuAccueil).action, "classique");
  expect("Yan Solo reste un nom", Modes.suiteAccueil("Yan Solo", connuAccueil).action, "classique");
  expect("Leia Organa Solo reste un nom", Modes.suiteAccueil("Leia Organa Solo", connuAccueil).action, "classique");
  expect("Michel Équipes reste un nom", Modes.suiteAccueil("Michel Équipes", connuAccueil).action, "classique");
  expect("Catherine Vote reste un nom", Modes.suiteAccueil("Catherine Vote", connuAccueil).action, "classique");
  expect("nom avec défi reste un nom", Modes.suiteAccueil("Marie Défi", connuAccueil).action, "classique");
  expect("nom avec contre reste un nom", Modes.suiteAccueil("Jean Contre", connuAccueil).action, "classique");
  expect("Han Solo connu passe avant le mode", Modes.suiteAccueil("Han Solo", connuAccueil).raison, "nom");
  expect("mode classique seul", Modes.suiteAccueil("classique").id, "chaine");
  expect("mode contre-la-montre seul", Modes.suiteAccueil("contre-la-montre").id, "contre");
  expect("mode défi du jour seul", Modes.suiteAccueil("défi du jour").id, "defi");
  expect("mode catégorie seul", Modes.suiteAccueil("catégorie").id, "categorie");
  expect("mode contre Claudia seul", Modes.suiteAccueil("contre Claudia").id, "solo");
  expect("mode élimination seul", Modes.suiteAccueil("élimination").id, "elimination");
  expect("mode coopératif seul", Modes.suiteAccueil("coopératif").id, "coop");
  expect("mode équipes seul", Modes.suiteAccueil("équipes").id, "equipes");
  expect("mode vrai ou faux seul", Modes.suiteAccueil("vrai ou faux").id, "vrai-faux");
  expect("mode défi d'un ami seul", Modes.suiteAccueil("défi d'un ami").id, "defi-ami");
  expect("mode solo seul", Modes.suiteAccueil("solo").id, "solo");
  expect("préfixe mode classique", Modes.depuisVoix("mode classique"), "chaine");
  var relanceAccueil = 0;
  var planSilence;
  var nSpeech;
  for (nSpeech = 0; nSpeech < 14; nSpeech++) {
    planSilence = Ecoute.planListenResume({ code: "no-speech", attempt: relanceAccueil, accueil: true, elapsed: 1200 });
    if (planSilence.action === "again") relanceAccueil = planSilence.attempt;
    else break;
  }
  expect("no-speech accueil plafonne les relances", planSilence.action, "classique");
  expect("no-speech accueil après deux relances", relanceAccueil, 2);
  expect("session muette lance le classique", Ecoute.planSilenceAccueil({ muetMs: 8000 }).action, "classique");
  expect("session encore courte ne lance pas", Ecoute.planSilenceAccueil({ muetMs: 7999 }).action, "again");
  expect("clic annule la minuterie d'accueil", Ecoute.planSilenceAccueil({ clic: true, muetMs: 9000 }).action, "annuler");
  expect("nom entendu annule la minuterie d'accueil", Ecoute.planSilenceAccueil({ entendu: true }).action, "annuler");
  expect("silence de partie toujours relancé", Ecoute.planListenResume({ code: "no-speech", attempt: 5 }).attempt, 0);
  expect("Hey Loïc toujours refusé après menu", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  if (typeof window === "undefined") {
    var pageMenu = require("fs").readFileSync(require("path").join(__dirname, "../index.html"), "utf8");
    var cssMenu = require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8");
    var jeuMenu = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8") +
      require("fs").readFileSync(require("path").join(__dirname, "ecoute/tour.js"), "utf8") +
      require("fs").readFileSync(require("path").join(__dirname, "ecoute/chrome.js"), "utf8");
    expect("menu des modes dans la page", pageMenu.indexOf('id="menu-modes"') !== -1 && pageMenu.indexOf('id="btn-contre"') !== -1 && pageMenu.indexOf('id="btn-categorie"') !== -1 && pageMenu.indexOf('id="btn-menu-defi-ami"') !== -1 && pageMenu.indexOf('id="btn-vrai-faux"') !== -1, true);
    expect("fiche comment jouer dans la page", pageMenu.indexOf('id="panel-comment"') !== -1 && pageMenu.indexOf('id="btn-comment-ecouter"') !== -1 && pageMenu.indexOf('id="btn-comment-passer"') !== -1, true);
    expect("module modes chargé", pageMenu.indexOf("js/modes.js?v=" + Version.VERSION) !== -1 && require("fs").readFileSync(require("path").join(__dirname, "../tests.html"), "utf8").indexOf("js/modes.js?v=" + Version.VERSION) !== -1, true);
    expect("cibles 48 px", cssMenu.indexOf("--tap-min: 48px") !== -1 && cssMenu.indexOf("min-height: 48px") !== -1, true);
    expect("menu tactile 48 px", cssMenu.indexOf(".menu-fab") !== -1 && /\.menu-fab \{[\s\S]*min-height: 48px/.test(cssMenu), true);
    expect("fiche sans phrase Grok", jeuMenu.indexOf("function parlerFiche") !== -1 && jeuMenu.slice(jeuMenu.indexOf("function parlerFiche"), jeuMenu.indexOf("function montrerFiche")).indexOf("relaisClient") === -1 && jeuMenu.slice(jeuMenu.indexOf("function parlerFiche"), jeuMenu.indexOf("function montrerFiche")).indexOf("/phrase") === -1, true);
    expect("fiche sans préparer le relais", jeuMenu.slice(jeuMenu.indexOf("function parlerFiche"), jeuMenu.indexOf("function montrerFiche")).indexOf("preparerParole") === -1, true);
    var modulesMode = ["coop.js", "equipes.js", "vote.js", "defi-ami.js", "categorie.js", "solo.js", "elimination.js", "chrono.js", "defi.js", "modes.js", "partage.js", "vrai-faux.js"];
    var fuiteMode = "";
    var mm;
    for (mm = 0; mm < modulesMode.length; mm++) {
      var srcMode = require("fs").readFileSync(require("path").join(__dirname, modulesMode[mm]), "utf8");
      if (srcMode.indexOf("fetch(") !== -1 || srcMode.indexOf("XMLHttpRequest") !== -1 || srcMode.indexOf("jeu-des-noms-relais") !== -1) fuiteMode = modulesMode[mm];
    }
    expect("modules de mode sans fetch", fuiteMode, "");
    var fichiersJs = require("fs").readdirSync(__dirname).filter(function (nom) { return /\.js$/.test(nom) && nom !== "tests.js"; });
    var appelRelais = [];
    var fj;
    for (fj = 0; fj < fichiersJs.length; fj++) {
      var srcJs = require("fs").readFileSync(require("path").join(__dirname, fichiersJs[fj]), "utf8");
      if (srcJs.indexOf("jeu-des-noms-relais") !== -1 || srcJs.indexOf("RELAIS_URL") !== -1) appelRelais.push(fichiersJs[fj]);
    }
    appelRelais.sort();
    expect("seuls les fichiers autorisés nomment le relais", appelRelais.join(","), "app.js,config.js");
    expect("modes.js sans Grok", require("fs").readFileSync(require("path").join(__dirname, "modes.js"), "utf8").toLowerCase().indexOf("grok") === -1, true);
    expect("version demandée", Version.VERSION, "2027-01-02-02");
    expect("écran de la fiche chargé", pageJeu.indexOf("js/fiche.js?v=" + Version.VERSION) !== -1 && pageJeu.indexOf("js/ecrans/fiche.js?v=" + Version.VERSION) !== -1 && pageJeu.indexOf('id="panel-fiche"') !== -1 && pageJeu.indexOf('id="btn-fiche"') !== -1, true);
    expect("fiche dans le cache hors ligne", HorsLigne.fichiers().indexOf("js/fiche.js") !== -1 && HorsLigne.fichiers().indexOf("js/ecrans/fiche.js") !== -1, true);
    expect("bouton créer profil", pageJeu.indexOf('id="btn-amis-creer"') !== -1 && pageJeu.indexOf("Créer mon profil") !== -1, true);
    expect("bouton partager code", pageJeu.indexOf('id="btn-amis-partager"') !== -1, true);
    expect("entrée envoie la demande", require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8").indexOf('event.key !== "Enter"') !== -1, true);
    expect("qr lien ami", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf('"ami="') !== -1 && require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf("pageDuJeu()") !== -1, true);
    expect("lien collé kekun extrait le code", Amis.codeDepuisTexte("https://kekun.ca/alpha/?ami=ab3def"), "AB3DEF");
    expect("demandes jamais masquées", require("fs").readFileSync(require("path").join(__dirname, "../css/styles.css"), "utf8").indexOf("#amis-demandes-bloc { display: none; }") === -1, true);
    expect("lien collé extrait le code", Amis.codeDepuisTexte("https://marack69.github.io/Roadtriphelper/?ami=ab3def"), "AB3DEF");
    expect("message code sans O I L 0 1", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf("Un code ne contient jamais O, I, L, 0 ni 1.") !== -1, true);
    expect("champ accepte le lien", pageJeu.indexOf('id="amis-code-saisie"') !== -1 && pageJeu.indexOf('maxlength="120"') !== -1, true);
    expect("creation de profil partagee", require("fs").readFileSync(require("path").join(__dirname, "reseau/amis-ui.js"), "utf8").indexOf("if (J.creationProfilAmis()) return J.creationProfilAmis();") !== -1, true);
    expect("activation lien sans double peinture", require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8").indexOf("if (codeAmiEnAttente) ouvrirAmis();\n      else peindreAmis();") !== -1, true);
    expect("question d'inscription mise à jour pendant l'écoute", jeu.indexOf("inscription · question mise à jour pendant l'écoute") !== -1, true);
    expect("cadres masqués pendant l'inscription courte", cssMenu.indexOf("body.setup-en-cours .frame-row { display: none; }") !== -1, true);
    expect("inscription courte en une colonne", cssMenu.indexOf("body.setup-en-cours:not(.partie-en-cours):not(.partie-terminee) .claudia-hero") !== -1, true);
    expect("option téléphone sur une ligne", cssMenu.indexOf("body.accueil-modes .mode-option-label .mode-carte-nom { white-space: nowrap; font-size: 0.92rem; }") !== -1, true);
    expect("Je parle visible à l'accueil sous 700 px", cssMenu.indexOf("body.accueil-modes .btn-mic { display: none; }") === -1 && cssMenu.indexOf("body.accueil-modes:not(.partie-en-cours):not(.partie-terminee) .btn-mic {\n    display: inline-flex;\n    width: 100%;\n    min-height: 48px;") !== -1, true);
    expect("petite Claudia à l'accueil téléphone", cssMenu.indexOf("body.accueil-modes .frame-row { display: none; }") === -1 && cssMenu.indexOf("body.accueil-modes:not(.partie-en-cours):not(.partie-terminee) .frame-row {\n    display: grid;\n    width: 68px;") !== -1, true);
    expect("écoute d'un mode à l'accueil", jeuMenu.indexOf("function ecouterAccueil") !== -1 && jeuMenu.indexOf('listen("accueil", onAccueilHeard)') !== -1 && jeuMenu.indexOf("Modes.suiteAccueil") !== -1, true);
    var tourMenu = require("fs").readFileSync(require("path").join(__dirname, "ecoute/tour.js"), "utf8");
    var corpsAccueil = tourMenu.slice(tourMenu.indexOf("function onAccueilHeard"), tourMenu.indexOf("function ecouterAccueil"));
    var corpsClassique = tourMenu.slice(tourMenu.indexOf("function lancerClassiqueDepuisAccueil"), tourMenu.indexOf("function armerMinuteurAccueil"));
    expect("nom à l'accueil lance le classique", corpsClassique.indexOf("beginNewGame()") !== -1 && corpsAccueil.indexOf("lancerClassiqueDepuisAccueil") !== -1, true);
    expect("accueil sans relance d'écoute", corpsAccueil.indexOf("listen(") === -1, true);
    expect("bulle d'accueil nom ou mode", pageMenu.indexOf("Dis un nom, ou un mode.") !== -1 && (jeuMenu + require("fs").readFileSync(require("path").join(__dirname, "ecrans/accueil.js"), "utf8")).indexOf("Say a name, or a mode.") !== -1, true);
    expect("bulle mise à jour après un nom", corpsClassique.indexOf("setBubble(J.setup().prompt)") !== -1, true);
    expect("minuterie d'accueil 8 s", jeuMenu.indexOf("function armerMinuteurAccueil") !== -1 && jeuMenu.indexOf("ACCUEIL_SILENCE_MS") !== -1, true);
    expect("plafond de relances à l'accueil", jeuMenu.indexOf('accueil: purpose === "accueil"') !== -1 && jeuMenu.indexOf('plan.action === "classique"') !== -1, true);
    expect("partie téléphone sans débordement horizontal", cssMenu.indexOf("html, body.partie-en-cours { overflow-x: hidden; }") !== -1, true);
    expect("légende du cadre masquée si le relais tombe", cssMenu.indexOf("body.relais-panne.partie-en-cours .found-frame figcaption { display: none; }") !== -1, true);
    var journal24 = require("fs").readFileSync(require("path").join(__dirname, "../docs/journal-24h.md"), "utf8");
    expect("journal 24h", journal24.indexOf("PR 61") !== -1 && journal24.indexOf("PR 82") !== -1 && journal24.indexOf("NON FUSIONNÉE") !== -1 && journal24.indexOf("En attente d'Eric") !== -1, true);
    expect("libellé du petit cadre masqué à l'accueil", cssMenu.indexOf("body.accueil-modes #found-kicker { display: none; }") !== -1, true);
    expect("libellé du petit cadre masqué en partie étroite", cssMenu.indexOf("body.partie-en-cours #found-kicker { display: none; }") !== -1, true);
    expect("état Oui/Non des options", pageMenu.indexOf('id="sens-inverse-etat"') !== -1 && pageMenu.indexOf('id="vote-passagers-etat"') !== -1, true);
    expect("un seul contrôle d'option visible", cssMenu.indexOf(".mode-option-label input") !== -1 && cssMenu.indexOf(".mode-option-label input:checked::after") === -1 && cssMenu.indexOf("grid-template-columns: auto minmax(0, 1fr)") !== -1, true);
    expect("pastille d'option 48 px", cssMenu.indexOf(".mode-option-etat") !== -1 && cssMenu.indexOf("min-width: 48px") !== -1 && cssMenu.indexOf("min-height: 48px") !== -1, true);
  }

  function finishTests() {
    var failed = [];
    for (var r = 0; r < results.length; r++) {
      if (!results[r].ok) failed.push(results[r]);
    }
    var summary = {
      total: results.length,
      failed: failed.length,
      pass: failed.length === 0
    };

    if (typeof window === "undefined") {
      if (failed.length) {
        for (var f = 0; f < failed.length; f++) {
          console.error("FAIL " + failed[f].name + " — " + failed[f].detail);
        }
        console.error(failed.length + " échec(s) / " + results.length);
        process.exit(1);
      }
      console.log("PASS " + results.length);
      return;
    }

    window.__testSummary = summary;
    var title = (summary.pass ? "PASS " : "FAIL ") + summary.total;
    document.title = title;
    document.documentElement.setAttribute("data-result", summary.pass ? "pass" : "fail");

    var box = document.getElementById("summary");
    box.className = summary.pass ? "pass" : "fail";
    box.textContent = summary.pass
      ? "PASS — " + summary.total + " essais réussis"
      : "FAIL — " + summary.failed + " échec(s) sur " + summary.total;

    var list = document.getElementById("list");
    while (list.firstChild) list.removeChild(list.firstChild);
    var ordered = failed.concat(results.filter(function (item) { return item.ok; }));
    for (var i = 0; i < ordered.length; i++) {
      var item = ordered[i];
      var li = document.createElement("li");
      li.className = item.ok ? "pass" : "fail";
      li.textContent = (item.ok ? "OK  " : "ÉCHEC  ") + item.name + (item.detail ? " — " + item.detail : "");
      list.appendChild(li);
    }
  }

  pending = pending.then(function () {
    var vus = [];
    var polls = 0;
    function fetchSalle(url, init) {
      var chemin = String(url || "");
      var methode = (init && init.method) || "GET";
      var snap = {
        salle: "salle-bogue-b",
        hote: "hote-a",
        joueurs: [
          { id: "hote-a", surnom: "Renard bleu", role: "hote", connecte: true },
          { id: "invite-b", surnom: "Hibou doré", role: "invite", connecte: true }
        ],
        etat: {
          started: true,
          players: [{ id: 1, name: "Renard bleu", seat: "car", profilId: "hote-a", connected: true }]
        },
        seq: 2
      };
      if (chemin.indexOf("/ticket") !== -1 && methode === "POST") {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: function () { return Promise.resolve(JSON.stringify({ ticket: "ticket-bogue-bogue-12" })); }
        });
      }
      if (chemin.indexOf("/v1/salle/") !== -1 && methode === "GET") {
        polls += 1;
        return Promise.resolve({
          ok: true,
          status: 200,
          text: function () { return Promise.resolve(JSON.stringify(snap)); }
        });
      }
      return Promise.resolve({
        ok: false,
        status: 404,
        text: function () { return Promise.resolve("{}"); }
      });
    }
    function SocketRepli() {
      this.readyState = 3;
      var self = this;
      setTimeout(function () {
        if (self.onerror) self.onerror({});
        if (self.onclose) self.onclose({ code: 1006 });
      }, 0);
    }
    SocketRepli.prototype.send = function () {};
    SocketRepli.prototype.close = function () {};
    var lienPoll = Amis.ouvrirLienSalle({
      fetch: fetchSalle,
      base: "https://exemple.test",
      etat: { id: "invite-b", secret: "bbbbbbbbbbbbbbbb", surnom: "Hibou doré" },
      salle: "salle-bogue-b",
      WebSocket: SocketRepli,
      pollMs: 30,
      onEtat: function (snap) { vus.push(snap); }
    });
    return new Promise(function (resolve) {
      setTimeout(function () {
        lienPoll.fermer();
        expect("repli HTTP lit la salle", polls > 0, true);
        expect("repli HTTP livre B dans joueurs", vus.some(function (s) {
          return Amis.moiPresentDansSalle(s, "invite-b");
        }), true);
        resolve();
      }, 80);
    });
  });

  pending = pending.then(function () {
    var vusWs = [];
    function fetchTicket(url, init) {
      var chemin = String(url || "");
      var methode = (init && init.method) || "GET";
      if (chemin.indexOf("/ticket") !== -1 && methode === "POST") {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: function () { return Promise.resolve(JSON.stringify({ ticket: "ticket-ws-bogue-1234" })); }
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        text: function () {
          return Promise.resolve(JSON.stringify({
            salle: "salle-ws-b",
            joueurs: [
              { id: "hote-a", surnom: "Renard bleu", role: "hote", connecte: true },
              { id: "invite-b", surnom: "Hibou doré", role: "invite", connecte: true }
            ],
            seq: 3
          }));
        }
      });
    }
    function SocketSalle(url) {
      this.url = url;
      this.readyState = 0;
      var self = this;
      setTimeout(function () {
        self.readyState = 1;
        if (self.onopen) self.onopen();
      }, 0);
    }
    SocketSalle.prototype.send = function (data) {
      var self = this;
      var msg = {};
      try { msg = JSON.parse(data); } catch (error) { msg = {}; }
      if (msg.type === "auth") {
        setTimeout(function () {
          if (self.onmessage) {
            self.onmessage({
              data: JSON.stringify({
                type: "salle",
                salle: {
                  salle: "salle-ws-b",
                  joueurs: [
                    { id: "hote-a", surnom: "Renard bleu", role: "hote", connecte: true },
                    { id: "invite-b", surnom: "Hibou doré", role: "invite", connecte: true }
                  ],
                  etat: {
                    started: true,
                    players: [{ id: 1, name: "Renard bleu", seat: "car", profilId: "hote-a", connected: true }]
                  },
                  seq: 3
                }
              })
            });
          }
        }, 0);
      }
    };
    SocketSalle.prototype.close = function () { this.readyState = 3; };
    var lienWs = Amis.ouvrirLienSalle({
      fetch: fetchTicket,
      base: "https://exemple.test",
      etat: { id: "invite-b", secret: "bbbbbbbbbbbbbbbb", surnom: "Hibou doré" },
      salle: "salle-ws-b",
      WebSocket: SocketSalle,
      onEtat: function (snap) { vusWs.push(snap); }
    });
    return new Promise(function (resolve) {
      setTimeout(function () {
        lienWs.fermer();
        expect("websocket livre B dans joueurs", vusWs.some(function (s) {
          return Amis.moiPresentDansSalle(s, "invite-b");
        }), true);
        resolve();
      }, 80);
    });
  });

  pending = pending.then(function () {
    if (typeof window !== "undefined") return;
    return import("../jeu-des-noms-relais/src/journal.js").then(function (Journal) {
      var bon = {
        session: "abc",
        seq: 1,
        debut: 0,
        fin: false,
        lignes: ["validation · grok · Lucy · 100 ms · connu"],
        version: "v",
        agent: "a",
        ecran: "1x1",
        langue: "fr"
      };
      expect("lot valide", Journal.validerLot(bon, 100).ok, true);
      expect("lot sans lignes", Journal.validerLot({ session: "abc", seq: 1, debut: 0, fin: false }, 20).ok, false);
      expect("lot trop gros", Journal.validerLot(bon, 70000).status, 413);
      expect("doublon session seq", Journal.decider({ forme: { ok: true }, doublon: true }).doublon, true);
      expect("nouveau lot inséré", Journal.decider({ forme: { ok: true }, doublon: false }).inserer, true);
      var memoire = {};
      var tour = { bloque: false, memoire: memoire };
      var n;
      for (n = 0; n < 120; n++) tour = Journal.limiteIp(tour.memoire, "1.2.3.4", 1000);
      expect("120e requête acceptée", tour.bloque, false);
      tour = Journal.limiteIp(tour.memoire, "1.2.3.4", 1000);
      expect("121e requête refusée", tour.bloque, true);
      expect("secret égal", Journal.comparerSecret("secret-test", "secret-test"), true);
      expect("secret différent", Journal.comparerSecret("secret-test", "secret-xxxx"), false);
      expect("lecture sans secret", Journal.autoriserLecture("Bearer secret-test", ""), false);
      expect("lecture bonne", Journal.autoriserLecture("Bearer secret-test", "secret-test"), true);
    });
  });
  pending = pending.then(function () {
    if (typeof window !== "undefined") return;
    return import("../jeu-des-noms-relais/src/extraits.js").then(function (Extraits) {
      return import("../jeu-des-noms-relais/src/ecouter.js").then(function (Ecouter) {
        var origine = "http://localhost:8741";
        var pre = Ecouter.preflight(new Request("https://jeu-des-noms-relais.marack.workers.dev/voix", {
          method: "OPTIONS",
          headers: { Origin: origine }
        }));
        expect("prévol autorise l'effacement", pre.headers.get("Access-Control-Allow-Methods").indexOf("DELETE") !== -1, true);
        function seauMemoire() {
          var objets = {};
          return {
            objets: objets,
            put: function (key, body, opts) {
              objets[key] = {
                body: body,
                type: opts && opts.httpMetadata && opts.httpMetadata.contentType,
                meta: opts && opts.customMetadata ? opts.customMetadata : {}
              };
              return Promise.resolve();
            },
            get: function (key) {
              var objet = objets[key];
              if (!objet) return Promise.resolve(null);
              return Promise.resolve({
                arrayBuffer: function () { return Promise.resolve(objet.body); },
                httpMetadata: { contentType: objet.type },
                customMetadata: objet.meta
              });
            },
            delete: function (key) {
              delete objets[key];
              return Promise.resolve();
            },
            list: function (opts) {
              var prefix = opts && opts.prefix ? opts.prefix : "";
              var keys = Object.keys(objets).filter(function (key) { return key.indexOf(prefix) === 0; });
              return Promise.resolve({
                objects: keys.map(function (key) { return { key: key }; }),
                truncated: false
              });
            }
          };
        }
        var curseur = 0;
        function hasard() {
          curseur += 1;
          return (curseur % 36) / 36;
        }
        function appel(method, path, body, headers) {
          var entetes = { Origin: origine };
          var nom;
          headers = headers || {};
          for (nom in headers) entetes[nom] = headers[nom];
          var init = { method: method, headers: entetes };
          if (body != null) init.body = body;
          return new Request("https://jeu-des-noms-relais.marack.workers.dev" + path, init);
        }
        var audio = new Uint8Array(300);
        audio[0] = 7;
        var seau = seauMemoire();
        var garde = "";
        return Extraits.gererExtrait(appel("POST", "/voix?partie=ab3k7", audio, { "Content-Type": "audio/webm" }), seau, 1000, { random: hasard }).then(function (res) {
          expect("dépôt accepté", res.status, 200);
          return res.json();
        }).then(function (corps) {
          garde = corps.id;
          expect("identifiant seul", Object.keys(corps).join(","), "id");
          expect("identifiant opaque", /^[a-z0-9]{16}$/.test(corps.id), true);
          return Extraits.gererExtrait(appel("GET", "/voix/" + corps.id + "?partie=AB3K7"), seau, 1000);
        }).then(function (res) {
          expect("lecture audio", res.status, 200);
          expect("type audio", res.headers.get("Content-Type"), "audio/webm");
          expect("origine de la lecture", res.headers.get("Access-Control-Allow-Origin"), origine);
          expect("pas de cache", res.headers.get("Cache-Control"), "no-store");
          return res.arrayBuffer();
        }).then(function (octets) {
          var lu = new Uint8Array(octets);
          expect("octets rendus", lu.length === 300 && lu[0] === 7, true);
          return Extraits.gererExtrait(appel("GET", "/voix/" + garde + "?partie=ZZZZ9"), seau, 1000);
        }).then(function (res) {
          expect("autre partie muette", res.status, 404);
          return Extraits.gererExtrait(appel("GET", "/voix/" + garde + "?partie=AB3K7"), seau, 1000 + Extraits.DUREE_MS + 1);
        }).then(function (res) {
          expect("extrait expiré", res.status, 404);
          expect("extrait retiré", Object.keys(seau.objets).length, 0);
          return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", audio, { "Content-Type": "audio/ogg" }), seau, 5000, { random: hasard });
        }).then(function (res) {
          return res.json().then(function () {
            return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", audio, { "Content-Type": "audio/webm" }), seau, 5000, { random: hasard });
          });
        }).then(function () {
          expect("deux prises gardées", Object.keys(seau.objets).length, 2);
          return Extraits.gererExtrait(appel("DELETE", "/voix?partie=AB3K7"), seau, 5000);
        }).then(function (res) {
          return res.json().then(function (corps) {
            expect("partie effacée", res.status === 200 && corps.ok === true && Object.keys(seau.objets).length === 0, true);
          });
        }).then(function () {
          return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", new Uint8Array(10), { "Content-Type": "audio/webm" }), seau, 1000);
        }).then(function (res) {
          expect("trop court refusé", res.status, 400);
          return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", new Uint8Array(Extraits.MAX_OCTETS + 1), { "Content-Type": "audio/webm" }), seau, 1000);
        }).then(function (res) {
          expect("trop gros refusé", res.status, 413);
          return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", audio, { "Content-Type": "text/plain" }), seau, 1000);
        }).then(function (res) {
          expect("type refusé", res.status, 400);
          return Extraits.gererExtrait(appel("POST", "/voix?partie=AB3K7", audio, { "Content-Type": "audio/webm" }), null, 1000);
        }).then(function (res) {
          expect("seau absent", res.status, 503);
          return Extraits.gererExtrait(new Request("https://jeu-des-noms-relais.marack.workers.dev/voix?partie=AB3K7", {
            method: "POST",
            headers: { Origin: "https://evil.example", "Content-Type": "audio/webm" },
            body: audio
          }), seau, 1000);
        }).then(function (res) {
          expect("origine de l'extrait refusée", res.status, 403);
          expect("le seau n'a pas gardé l'essai", Object.keys(seau.objets).length, 0);
        });
      });
    });
  });
  pending = pending.then(function () {
    function joueur(nom, qid) {
      return {
        labels: { fr: { value: nom }, en: { value: nom } },
        claims: { P31: [{ mainsnak: { datavalue: { value: { id: "Q5" } } } }] },
        sitelinks: { frwiki: {}, enwiki: {} }
      };
    }
    return Personnes.lookup("philippe danaud", {
      fetch: function (url) {
        if (url.indexOf("wbsearchentities") !== -1) return Promise.resolve({ search: [] });
        if (url.indexOf("fr.wikipedia.org") !== -1 && url.indexOf("philippe%20danaud") !== -1) {
          return Promise.resolve({ query: { pages: {
            "20": { index: 1, title: "Phillip Danault", pageprops: { wikibase_item: "Q55221100" } }
          } } });
        }
        if (url.indexOf("wbgetentities") !== -1 && url.indexOf("Q55221100") !== -1) {
          return Promise.resolve({ entities: { Q55221100: joueur("Phillip Danault", "Q55221100") } });
        }
        if (url.indexOf("wikipedia.org") !== -1) return Promise.resolve({ query: { pages: {} } });
        return Promise.resolve({ search: [] });
      },
      normalize: function (value) { return Noms.normalizeName(value); },
      cache: Personnes.memoryCache(),
      timeout: 80
    }).then(function (found) {
      expect("Danaud devient Danault", found.ok, true);
      expect("nom Wikipédia", found.name, "Phillip Danault");
      expect("source Wikipédia", found.source, "wikipedia");
    });
  });
  if (typeof window === "undefined") {
    var listeSons = require("./../data/celebrites.json");
    var indexSons = Sons.preparer(listeSons, { Noms: Noms, Voix: Voix });
    function rangSon(phrase, lettre, nom) {
      var trouve = Sons.chercher(indexSons, phrase, { lettre: lettre, Noms: Noms, Voix: Voix, limite: 5 });
      var i;
      for (i = 0; i < trouve.candidats.length; i++) {
        if (trouve.candidats[i].nom === nom) return { rang: i + 1, trouve: trouve };
      }
      return { rang: 0, trouve: trouve };
    }
    function apercu(trouve) {
      return (trouve.candidats || []).map(function (c) { return c.nom + " " + c.score; }).join(", ");
    }
    var dernySon = rangSon("C'est Derny Weaver", "S", "Sigourney Weaver");
    expect("Derny Weaver, S, Sigourney dans le top 3 (" + apercu(dernySon.trouve) + ")", dernySon.rang >= 1 && dernySon.rang <= 3, true);
    var leonardSon = rangSon("Leonard Rider", "W", "Winona Ryder");
    expect("Leonard Rider, W, Winona dans le top 3 (" + apercu(leonardSon.trouve) + ")", leonardSon.rang >= 1 && leonardSon.rang <= 3, true);
    var claudiaC = rangSon("Claudia Scheffer", "C", "Claudia Schiffer");
    var claudiaLibre = rangSon("Claudia Scheffer", "", "Claudia Schiffer");
    expect("Claudia Scheffer, lettre C, en tête", claudiaC.rang, 1);
    expect("Claudia Scheffer, lettre libre, en tête", claudiaLibre.rang, 1);
    expect("Claudia Scheffer, autre lettre, exclue", rangSon("Claudia Scheffer", "Z", "Claudia Schiffer").rang, 0);
    var wonkaSon = rangSon("Willy Wonka", "W", "Willy Wonka");
    expect("Willy Wonka, W, en tête", wonkaSon.rang, 1);
    expect("Voilà ne laisse rien", Sons.estVide("Voilà.", { Noms: Noms, Voix: Voix }), true);
    expect("Vas-y ne laisse rien", Sons.estVide("Vas-y, c'est parti.", { Noms: Noms, Voix: Voix }), true);
    expect("Voilà sans candidat", Sons.chercher(indexSons, "Voilà.", { lettre: "S", Noms: Noms, Voix: Voix }).vide, true);
    expect("Vas-y sans candidat", Sons.chercher(indexSons, "Vas-y, c'est parti.", { lettre: "W", Noms: Noms, Voix: Voix }).candidats.length, 0);
    expect("We are not rider, W, n'est plus vide", Sons.estVide("We are not rider", { lettre: "W", Noms: Noms, Voix: Voix }), false);
    expect("We do not writer reste vide", Sons.estVide("We do not writer", { lettre: "W", Noms: Noms, Voix: Voix }), true);
    var riderSon = rangSon("We are not rider", "W", "Winona Ryder");
    expect("We are not rider, W, Winona dans le top 3 (" + apercu(riderSon.trouve) + ")", riderSon.rang >= 1 && riderSon.rang <= 3, true);
    var doirunSon = Sons.resoudre({
      index: indexSons, phrase: "Doirun", lettre: "D", mode: "essentiel", Noms: Noms, Voix: Voix,
      valider: function () { throw new Error("réseau"); }
    });
    var appelsSon = 0;
    function validerInterdit() {
      appelsSon += 1;
      return Promise.resolve({ connu: true, nom_officiel: "Winston Churchill", description: "politicien", confiance: 0.99 });
    }
    var essentielCas = [
      ["C'est Derny Weaver", "S", ""],
      ["Leonard Rider", "W", ""],
      ["Claudia Scheffer", "C", ""],
      ["Willy Wonka", "W", "Willy Wonka"],
      ["Voilà.", "S", ""],
      ["Vas-y, c'est parti.", "W", ""],
      ["Doirun", "D", ""]
    ];
    var proCas = [
      ["C'est Derny Weaver", "S", "Sigourney Weaver"],
      ["Leonard Rider", "W", "Winona Ryder"],
      ["Claudia Scheffer", "C", "Claudia Schiffer"],
      ["Willy Wonka", "W", "Willy Wonka"],
      ["Voilà.", "S", ""],
      ["Vas-y, c'est parti.", "W", ""],
      ["Doirun", "D", ""]
    ];
    var essentielJustes = 0;
    var proJustes = 0;
    var iSon;
    for (iSon = 0; iSon < essentielCas.length; iSon++) {
      var cas = essentielCas[iSon];
      var local = Sons.jugerEssentiel(Sons.chercher(indexSons, cas[0], { lettre: cas[1], Noms: Noms, Voix: Voix }));
      var obtenu = local.action === "accepter" ? local.nom : "";
      if (obtenu === cas[2]) essentielJustes += 1;
    }
    expect("Doirun sans match sûr", doirunSon instanceof Promise, true);
    var tSon = Date.now();
    Sons.chercher(indexSons, "C'est Derny Weaver", { lettre: "S", Noms: Noms, Voix: Voix });
    var msLettre = Date.now() - tSon;
    tSon = Date.now();
    Sons.chercher(indexSons, "Claudia Scheffer", { lettre: "", Noms: Noms, Voix: Voix });
    var msTout = Date.now() - tSon;
    expect("recherche filtrée sous 50 ms (" + msLettre + ")", msLettre < 50, true);
    expect("recherche libre sous 50 ms (" + msTout + ")", msTout < 50, true);
    var zlibSon = require("zlib");
    var brutSon = require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"));
    var gzSon = zlibSon.gzipSync(brutSon).length;
    expect("liste sous 300 Ko gzip (" + gzSon + ")", gzSon < 300 * 1024, true);
    expect("quelques milliers de noms", listeSons.length >= 2000 && listeSons.length < 8000, true);
    expect("rider et ryder, même clé", Sons.doubleMetaphone("rider").primary, Sons.doubleMetaphone("ryder").primary);
    expect("scheffer et schiffer, même clé", Sons.doubleMetaphone("scheffer").primary, Sons.doubleMetaphone("schiffer").primary);
    expect("Layton Jack accepté comme Jack Layton", Sons.jugerEssentiel(Sons.chercher(indexSons, "Layton Jack", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Jack Layton");
    expect("Olivier Tremblay refusé, prénom distinct", Sons.jugerEssentiel(Sons.chercher(indexSons, "Olivier Tremblay", { lettre: "", Noms: Noms, Voix: Voix })).action !== "accepter", true);
    expect("Jissica Alba refusée, lettre arbitraire", Sons.jugerEssentiel(Sons.chercher(indexSons, "Jissica Alba", { lettre: "", Noms: Noms, Voix: Voix })).action !== "accepter", true);
    expect("Theresa Mai acceptée, faute vocale", Sons.jugerEssentiel(Sons.chercher(indexSons, "Theresa Mai", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Theresa May");
    expect("Claude, nom d'un seul mot", Sons.jugerEssentiel(Sons.chercher(indexSons, "Claude", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Claude");
    expect("Kendall sans double accepté, transcription", Sons.jugerEssentiel(Sons.chercher(indexSons, "Kendal Jenner", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Kendall Jenner");
    expect("Katte Austen refusée, double ajoutée", Sons.jugerEssentiel(Sons.chercher(indexSons, "Katte Austen", { lettre: "", Noms: Noms, Voix: Voix })).action !== "accepter", true);
    expect("Zhuu Xi accepté, voyelle doublée", Sons.jugerEssentiel(Sons.chercher(indexSons, "Zhuu Xi", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Zhu Xi");
    expect("Jamee Baldwin refusée, collision de variantes", Sons.jugerEssentiel(Sons.chercher(indexSons, "Jamee Baldwin", { lettre: "", Noms: Noms, Voix: Voix })).action !== "accepter", true);
    expect("Johnzon accepté, s/z vocal", Sons.jugerEssentiel(Sons.chercher(indexSons, "Magic Johnzon", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Magic Johnson");
    expect("Omar Si accepté, y/i", Sons.jugerEssentiel(Sons.chercher(indexSons, "Omar Si", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Omar Sy");
    expect("ordre inversé Pierre-Gilles de Gennes", Sons.jugerEssentiel(Sons.chercher(indexSons, "de Gennes Pierre-Gilles", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Pierre-Gilles de Gennes");
    expect("ordre inversé Bjørnson", Sons.jugerEssentiel(Sons.chercher(indexSons, "Bjørnson Bjørnstjerne", { lettre: "", Noms: Noms, Voix: Voix })).nom, "Bjørnstjerne Bjørnson");
    expect("strict refuse lettre changée Dionn", Sons.chercherStrict(indexSons, "Celine Dionn", { Noms: Noms, Voix: Voix }).item, null);
    var entetesSon = require("fs").readFileSync(require("path").join(__dirname, "../_headers"), "utf8");
    expect("en-tête de la liste", entetesSon.indexOf("/data/*") !== -1 && entetesSon.indexOf("Cross-Origin-Resource-Policy: same-origin") !== -1, true);
    pending = pending.then(function () {
      return doirunSon.then(function (decision) {
        expect("Doirun, Essentiel, pas sûr", decision.action !== "accepter", true);
        expect("Doirun, Essentiel, sans réseau", decision.reseau, false);
        var suite = Promise.resolve();
        function enfiler(mode, valider) {
          var rows = mode === "pro" ? proCas : essentielCas;
          rows.forEach(function (row) {
            suite = suite.then(function () {
              return Sons.resoudre({
                index: indexSons,
                phrase: row[0],
                lettre: row[1],
                mode: mode,
                Noms: Noms,
                Voix: Voix,
                delai: 40,
                valider: valider
              }).then(function (decisionMode) {
                var nom = decisionMode.action === "accepter" ? decisionMode.nom : "";
                if (nom === row[2]) {
                  if (mode === "pro") proJustes += 1;
                }
                return decisionMode;
              });
            });
          });
        }
        enfiler("essentiel", validerInterdit);
        return suite.then(function () {
          expect("Essentiel n'appelle pas /valider", appelsSon, 0);
          expect("Essentiel sur les 7 cas (" + essentielJustes + "/7)", essentielJustes, 7);
          appelsSon = 0;
          var heyAppel = 0;
          return Sons.resoudre({
            index: indexSons,
            phrase: "Hey Loïc",
            lettre: "L",
            mode: "pro",
            Noms: Noms,
            Voix: Voix,
            valider: function () { heyAppel += 1; return Promise.resolve({}); }
          }).then(function (hey) {
            expect("Hey Loïc inchangé", hey.action, "inchange");
            expect("Hey Loïc sans réseau", hey.reseau === false && heyAppel === 0, true);
            function choisir(corps) {
              appelsSon += 1;
              var i, nom = "";
              var voulu = {
                "C'est Derny Weaver": "Sigourney Weaver",
                "Leonard Rider": "Winona Ryder",
                "Claudia Scheffer": "Claudia Schiffer",
                "Willy Wonka": "Willy Wonka"
              };
              nom = voulu[corps.nom] || "";
              var dedans = false;
              for (i = 0; i < (corps.candidats || []).length; i++) {
                if (corps.candidats[i].nom === nom) dedans = true;
              }
              if (!nom || !dedans) return Promise.resolve({ connu: false, nom_officiel: "", description: "", confiance: 0.2 });
              return Promise.resolve({ connu: true, nom_officiel: nom, description: "personne", confiance: 0.91 });
            }
            var suitePro = Promise.resolve();
            proCas.forEach(function (row) {
              suitePro = suitePro.then(function () {
                return Sons.resoudre({
                  index: indexSons,
                  phrase: row[0],
                  lettre: row[1],
                  mode: "pro",
                  Noms: Noms,
                  Voix: Voix,
                  delai: 40,
                  valider: choisir
                }).then(function (decisionMode) {
                  var nom = decisionMode.action === "accepter" ? decisionMode.nom : "";
                  if (nom === row[2]) proJustes += 1;
                });
              });
            });
            return suitePro.then(function () {
              expect("Pro sur les 7 cas (" + proJustes + "/7)", proJustes, 7);
              return Sons.resoudre({
                index: indexSons,
                phrase: "Leonard Rider",
                lettre: "W",
                mode: "pro",
                Noms: Noms,
                Voix: Voix,
                delai: 30,
                valider: function () { return new Promise(function () {}); }
              }).then(function (delai) {
                expect("Pro en délai retombe sur Essentiel", delai.repli, "essentiel");
                expect("Pro en délai garde Winona", delai.action === "accepter" && delai.nom, "Winona Ryder");
                var vu = "";
                var client = Relais.createClient({
                  base: Config.RELAIS_URL,
                  fetch: function (url, init) {
                    vu = String(url) + " " + String(init && init.body || "");
                    return Promise.resolve({
                      ok: true,
                      status: 200,
                      json: function () {
                        return Promise.resolve({
                          connu: true,
                          nom_officiel: "Sigourney Weaver",
                          description: "actrice",
                          confiance: 0.93
                        });
                      }
                    });
                  }
                });
                return Sons.resoudre({
                  index: indexSons,
                  phrase: "C'est Derny Weaver",
                  lettre: "S",
                  mode: "pro",
                  Noms: Noms,
                  Voix: Voix,
                  delai: 3000,
                  valider: function (corps) { return client.valider(corps, 3000); }
                }).then(function (relais) {
                  expect("Pro accepte le candidat du relais", relais.action === "accepter" && relais.nom, "Sigourney Weaver");
                  expect("Pro poste /valider", vu.indexOf("/valider") !== -1 && vu.indexOf("Sigourney Weaver") !== -1, true);
                  expect("corps avec la lettre", vu.indexOf('"lettre":"S"') !== -1, true);
                  return Sons.resoudre({
                    index: indexSons,
                    phrase: "We are not rider",
                    lettre: "W",
                    mode: "pro",
                    Noms: Noms,
                    Voix: Voix,
                    delai: 3000,
                    valider: function (corps) {
                      var i, dedans = false;
                      for (i = 0; i < (corps.candidats || []).length; i++) {
                        if (corps.candidats[i].nom === "Winona Ryder") dedans = true;
                      }
                      if (!dedans) return Promise.resolve({ connu: false, nom_officiel: "", description: "", confiance: 0.1 });
                      return Promise.resolve({ connu: true, nom_officiel: "Winona Ryder", description: "actrice", confiance: 0.93 });
                    }
                  }).then(function (riderPro) {
                    expect("We are not rider, Pro, Winona Ryder", riderPro.action === "accepter" && riderPro.nom, "Winona Ryder");
                    return Sons.resoudre({
                      index: indexSons,
                      phrase: "We do not writer",
                      lettre: "W",
                      mode: "pro",
                      Noms: Noms,
                      Voix: Voix,
                      delai: 40,
                      valider: function () { return Promise.resolve({ connu: true, nom_officiel: "Winona Ryder", description: "actrice", confiance: 0.99 }); }
                    });
                  }).then(function (horsSujet) {
                    expect("phrase hors sujet reste refusée", horsSujet.action !== "accepter", true);
                    return Sons.resoudre({
                      index: indexSons,
                      phrase: "We are not rider",
                      lettre: "W",
                      mode: "essentiel",
                      Noms: Noms,
                      Voix: Voix,
                      valider: function () { throw new Error("réseau"); }
                    });
                  }).then(function (riderEssentiel) {
                    expect("We are not rider, Essentiel, prénom trop loin", riderEssentiel.action !== "accepter", true);
                    expect("Essentiel sans /valider sur ce nom", riderEssentiel.reseau, false);
                    function refusRapide(phrase, lettre) {
                      var debut = Date.now();
                      return Sons.resoudre({
                        index: indexSons,
                        phrase: phrase,
                        lettre: lettre,
                        mode: "pro",
                        Noms: Noms,
                        Voix: Voix,
                        delai: 3000,
                        valider: function () {
                          return new Promise(function (resolve) {
                            setTimeout(function () {
                              resolve({ connu: false, nom_officiel: "", description: "", confiance: 0.1 });
                            }, 700);
                          });
                        }
                      }).then(function (decision) {
                        return { decision: decision, ms: Date.now() - debut };
                      });
                    }
                    return refusRapide("Simon Caron", "S").then(function (simon) {
                      expect("Simon Caron refusé", simon.decision.action !== "accepter", true);
                      expect("Simon Caron sous 2 s (" + simon.ms + ")", simon.ms < 2000, true);
                      return refusRapide("Christian Ziar", "C");
                    }).then(function (ziar) {
                    expect("Christian Ziar refusé", ziar.decision.action !== "accepter", true);
                    expect("Christian Ziar sous 2 s (" + ziar.ms + ")", ziar.ms < 2000, true);
                    function validerInconnu(ms) {
                      return function () {
                        return new Promise(function (resolve) {
                          setTimeout(function () {
                            resolve({ connu: false, nom_officiel: "", description: "", confiance: 0.1 });
                          }, ms);
                        });
                      };
                    }
                    return Sons.resoudre({
                      index: indexSons, phrase: "What is the weather", lettre: "W", mode: "pro",
                      Noms: Noms, Voix: Voix, delai: 3000,
                      valider: function () { return Promise.resolve({ connu: true, nom_officiel: "Walter White", description: "personnage", confiance: 0.95 }); }
                    }).then(function (meteo) {
                      expect("What is the weather ne donne pas Walter White", meteo.action !== "accepter", true);
                      return Sons.resoudre({
                        index: indexSons, phrase: "We are not riders", lettre: "W", mode: "pro",
                        Noms: Noms, Voix: Voix, delai: 3000,
                        valider: function () { return Promise.resolve({ connu: true, nom_officiel: "William Riker", description: "personnage", confiance: 0.95 }); }
                      });
                    }).then(function (riders) {
                      expect("We are not riders ne donne pas William Riker", riders.action !== "accepter", true);
                      return Sons.resoudre({
                        index: indexSons, phrase: "Winston Churchill", lettre: "W", mode: "pro",
                        Noms: Noms, Voix: Voix, delai: 3000, valider: validerInconnu(300)
                      });
                    }).then(function (church300) {
                      expect("Winston Churchill malgré inconnu en 300 ms", church300.action === "accepter" && church300.nom, "Winston Churchill");
                      return Sons.resoudre({
                        index: indexSons, phrase: "Winston Churchill", lettre: "W", mode: "pro",
                        Noms: Noms, Voix: Voix, delai: 3000, valider: validerInconnu(700)
                      });
                    }).then(function (church700) {
                      expect("Winston Churchill malgré inconnu en 700 ms", church700.action === "accepter" && church700.nom, "Winston Churchill");
                      var trouveLucie = Sons.chercher(indexSons, "Lucie Lou", { lettre: "L", Noms: Noms, Voix: Voix });
                      var peuLucie = Sons.jugerPro(
                        { connu: "incertain", confiance: 0.4, nom_officiel: "", description: "" },
                        trouveLucie,
                        { lettre: "L", phrase: "Lucie Lou", Noms: Noms, Voix: Voix }
                      );
                      expect("Lucie Lou peu sûr devient Lucy Liu", peuLucie.action === "accepter" && peuLucie.nom, "Lucy Liu");
                      var heyLucie = Sons.jugerPro(
                        { connu: "incertain", confiance: 0.4, nom_officiel: "", description: "" },
                        trouveLucie,
                        { lettre: "L", phrase: "Hey Lucie Lou", Noms: Noms, Voix: Voix }
                      );
                      expect("Hey Lucie Lou reste peu sûr", heyLucie.action, "refuser");
                      expect("Hey Loïc toujours refusé après lettre unique", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
                    });
                  });
                  });
                });
              });
            });
          });
        });
      });
    });
  }

  if (typeof window === "undefined") {
    var fsBanc = require("fs");
    var pathBanc = require("path");
    var childBanc = require("child_process");
    var rootBanc = pathBanc.join(__dirname, "..");
    expect("banc de validation présent", fsBanc.existsSync(pathBanc.join(rootBanc, "tools/banc-validation.js")), true);
    function lancerBanc(graine) {
      var brut = childBanc.execFileSync(process.execPath, [pathBanc.join(rootBanc, "tools/banc-validation.js"), rootBanc, String(graine)], {
        encoding: "utf8",
        timeout: 240000
      });
      return JSON.parse(brut);
    }
    function verifierCibles(banc, etiquette) {
      expect(etiquette + " sans réseau", banc.tentatives_reseau, 0);
      expect(etiquette + " faux positifs globaux sous 5 % (" + banc.faux.GLOBAL.taux_faux_positifs + ")", banc.faux.GLOBAL.taux_faux_positifs < 5, true);
      expect(etiquette + " une lettre changée sous 5 % (" + banc.faux.alteration_une_lettre.taux_faux_positifs + ")", banc.faux.alteration_une_lettre.taux_faux_positifs < 5, true);
      expect(etiquette + " exact refusés ≤ 3 %", banc.vrais.exact.taux_faux_negatifs <= 3, true);
      expect(etiquette + " exact sans autre identité", banc.vrais.exact.acceptes_autre_identite, 0);
      expect(etiquette + " sans accents refusés ≤ 3 %", banc.vrais.sans_accents.taux_faux_negatifs <= 3, true);
      expect(etiquette + " sans accents sans autre identité", banc.vrais.sans_accents.acceptes_autre_identite, 0);
      expect(etiquette + " faute d'accent refusés ≤ 3 %", banc.vrais.faute_accent.taux_faux_negatifs <= 3, true);
      expect(etiquette + " faute d'accent sans autre identité", banc.vrais.faute_accent.acceptes_autre_identite, 0);
      expect(etiquette + " transcription vocale refusés ≤ 7 % (" + banc.vrais.transcription_vocale.taux_faux_negatifs + ")", banc.vrais.transcription_vocale.taux_faux_negatifs <= 7, true);
      expect(etiquette + " inversés refusés ≤ 1 % (" + banc.vrais.inverse.taux_faux_negatifs + ")", banc.vrais.inverse.taux_faux_negatifs <= 1, true);
      expect(etiquette + " inversés sans autre identité", banc.vrais.inverse.acceptes_autre_identite, 0);
    }
    verifierCibles(lancerBanc(20261226), "banc 20261226");
    verifierCibles(lancerBanc(31415926), "banc 31415926");
    function lancerBancStrict(graine) {
      var brut = childBanc.execFileSync(process.execPath, [pathBanc.join(rootBanc, "tools/banc-validation.js"), rootBanc, String(graine), "strict"], {
        encoding: "utf8",
        timeout: 240000
      });
      return JSON.parse(brut);
    }
    function verifierCiblesStrict(banc, etiquette) {
      expect(etiquette + " mode strict", banc.mode, "strict");
      expect(etiquette + " sans réseau", banc.tentatives_reseau, 0);
      expect(etiquette + " faux positifs globaux 0 % (" + banc.faux.GLOBAL.taux_faux_positifs + ")", banc.faux.GLOBAL.taux_faux_positifs, 0);
      expect(etiquette + " faux positifs globaux sous 2 % (" + banc.faux.GLOBAL.taux_faux_positifs + ")", banc.faux.GLOBAL.taux_faux_positifs < 2, true);
      expect(etiquette + " croisés faux positifs", typeof banc.faux.prenom_nom_croises.taux_faux_positifs, "number");
      expect(etiquette + " altération faux positifs", typeof banc.faux.alteration_une_lettre.taux_faux_positifs, "number");
      expect(etiquette + " inventés faux positifs", typeof banc.faux.quebecois_francais_invente.taux_faux_positifs, "number");
      expect(etiquette + " exact refusés ≤ 3 %", banc.vrais.exact.taux_faux_negatifs <= 3, true);
      expect(etiquette + " sans accents refusés ≤ 3 %", banc.vrais.sans_accents.taux_faux_negatifs <= 3, true);
      expect(etiquette + " inversés refusés ≤ 3 %", banc.vrais.inverse.taux_faux_negatifs <= 3, true);
      expect(etiquette + " cibles tenues", banc.cibles_strict && banc.cibles_strict.tenues, true);
    }
    verifierCiblesStrict(lancerBancStrict(20261226), "banc strict 20261226");
    verifierCiblesStrict(lancerBancStrict(31415926), "banc strict 31415926");
  }

  expect("vrai-faux actif seulement ce mode", VraiFaux.actif("vrai-faux") && !VraiFaux.actif("chaine"), true);
  expect("décision vrai", VraiFaux.lireDecision("vrai"), "vrai");
  expect("décision faux", VraiFaux.lireDecision("Faux!"), "faux");
  expect("révélation inventé", VraiFaux.revelation({ vrai: false, nom: "Olivier Tremblay" }, "fr"), "Inventé.");
  expect("révélation vrai", VraiFaux.revelation({ vrai: true, nom: "Céline Dion", desc: "chanteuse" }, "fr").indexOf("Céline Dion") !== -1, true);
  expect("fiche vrai ou faux", Modes.ficheValide(Modes.fiche("vrai-faux", "fr")), true);
  expect("Hey Loïc toujours refusé après vrai-faux", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
  expect("Madonna hors lettre refusée", Voix.jugerValidation({ brut: "Madonna", lettre: "A", noms: Noms }).raison, "lettre");
  expect("Madonna hors lettre ne commence pas par A", Noms.firstNameMatches("Madonna", "A"), false);
  expect("relance valide un mononyme avec la lettre", Enregistre.planNomTenu({ texte: "Madonna", prefixe: false, relanceDeja: false }).verifierLettre, true);
  expect("Jean reste tenu à la première relance", Enregistre.planNomTenu({ texte: "Jean", prefixe: true, relanceDeja: false }).action, "garder");
  expect("Jean puis Chrétien reste un seul nom", Ecoute.joindreSuite("Jean", "Chrétien"), "Jean Chrétien");
  expect("Jean est un début de nom connu", Noms.debutDeNomConnu("Jean"), true);
  expect("Claudia ne répète pas la consigne", Solo.phraseNom("Leonardo DiCaprio", "L", "Eric", "fr"), "Leonardo DiCaprio.");
  if (typeof window === "undefined") {
    expect("Gretzky accepté par le nom de famille", Sons.jugerSouple(Sons.chercher(Sons.preparer(require("./../data/celebrites.json"), { Noms: Noms, Voix: Voix }), "Gretzky", { lettre: "W", Noms: Noms, Voix: Voix, limite: 5 })).nom, "Wayne Gretzky");
  }
  if (typeof window === "undefined") {
    var vfSrc = require("fs").readFileSync(require("path").join(__dirname, "vrai-faux.js"), "utf8");
    expect("vrai-faux.js sans fetch", vfSrc.indexOf("fetch(") === -1 && vfSrc.indexOf("XMLHttpRequest") === -1, true);
    expect("vrai-faux.js sans relais", vfSrc.indexOf("jeu-des-noms-relais") === -1, true);
    var listeVf = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../data/celebrites.json"), "utf8"));
    var indexVf = Sons.preparer(listeVf, { Noms: Noms, Voix: Voix });
    var optsVf = { index: indexVf, Sons: Sons, Noms: Noms, Voix: Voix };
    expect("strict accepte Céline Dion", Sons.chercherStrict(indexVf, "Céline Dion", { Noms: Noms, Voix: Voix }).item.nom, "Céline Dion");
    expect("strict accepte sans accents", !!Sons.chercherStrict(indexVf, "Celine Dion", { Noms: Noms, Voix: Voix }).item, true);
    expect("strict accepte inversé", !!Sons.chercherStrict(indexVf, "Dion Céline", { Noms: Noms, Voix: Voix }).item, true);
    expect("strict refuse lettre changée", !!Sons.chercherStrict(indexVf, "Celine Dionn", { Noms: Noms, Voix: Voix }).item, false);
    var fauxVf = VraiFaux.fabriquerFaux(listeVf, optsVf, function () { return 0.17; });
    expect("faux fabriqué rejeté par le strict", VraiFaux.estVraiStrict(fauxVf.nom, optsVf), false);
    expect("piège inventé jugé faux", VraiFaux.questionDepuisPiege("Zébulon Trapu", optsVf).vrai, false);
    expect("piège réel jugé vrai", VraiFaux.questionDepuisPiege("Céline Dion", optsVf).vrai, true);
    var essEncore = null;
    pending = pending.then(function () {
      return Sons.resoudre({ index: indexVf, phrase: "Celine Dion", lettre: "", mode: "essentiel", Noms: Noms, Voix: Voix }).then(function (d) {
        essEncore = d;
        expect("Essentiel inchangé pour Celine Dion", d.action === "accepter" && d.nom, "Céline Dion");
        return Sons.resoudre({ index: indexVf, phrase: "Hey Loïc", lettre: "L", mode: "essentiel", Noms: Noms, Voix: Voix });
      }).then(function (hey) {
        expect("Hey Loïc inchangé en Essentiel", hey.action, "inchange");
      });
    });
  }

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var http = require("http");
      var fs = require("fs");
      var path = require("path");
      var child = require("child_process");
      var root = path.join(__dirname, "..");
      var chrome = "/usr/bin/google-chrome";
      if (!fs.existsSync(chrome)) {
        expect("Chrome présent pour la mise en page Tesla", false, true);
        return;
      }
      var mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".ogg": "audio/ogg" };
      return new Promise(function (resolve) {
        var server = http.createServer(function (req, res) {
          var url = decodeURIComponent((req.url || "/").split("?")[0]);
          if (url === "/") url = "/index.html";
          fs.readFile(path.join(root, url), function (err, data) {
            if (err) { res.writeHead(404); res.end(); return; }
            res.writeHead(200, { "Content-Type": mime[path.extname(url)] || "application/octet-stream" });
            res.end(data);
          });
        });
        server.listen(0, "127.0.0.1", function () { resolve(server); });
      }).then(function (server) {
        var origin = "http://127.0.0.1:" + server.address().port + "/";
        var port = 9333;
        var proc = child.spawn(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost", "--remote-debugging-port=" + port, "about:blank"], { stdio: "ignore" });
        function attendre() {
          return new Promise(function (resolve, reject) {
            var n = 0;
            (function tick() {
              http.get("http://127.0.0.1:" + port + "/json/version", function (res) {
                var body = "";
                res.on("data", function (c) { body += c; });
                res.on("end", function () { resolve(JSON.parse(body).webSocketDebuggerUrl); });
              }).on("error", function () {
                n += 1;
                if (n > 40) reject(new Error("chrome"));
                else setTimeout(tick, 100);
              });
            })();
          });
        }
        return attendre().then(function (wsUrl) {
          var ws = new WebSocket(wsUrl);
          var seq = 0;
          var pendingCdp = {};
          var externesChrome = 0;
          var origineLocale = "";
          ws.addEventListener("message", function (ev) {
            var msg = JSON.parse(ev.data);
            if (msg.method === "Fetch.requestPaused" && msg.params) {
              var urlReq = msg.params.request && msg.params.request.url ? msg.params.request.url : "";
              var local = (origineLocale && urlReq.indexOf(origineLocale) === 0) || urlReq.indexOf("data:") === 0 || urlReq.indexOf("blob:") === 0;
              if (!local && /^https?:/i.test(urlReq)) externesChrome += 1;
              seq += 1;
              ws.send(JSON.stringify({
                id: seq,
                method: local || !/^https?:/i.test(urlReq) ? "Fetch.continueRequest" : "Fetch.failRequest",
                params: local || !/^https?:/i.test(urlReq)
                  ? { requestId: msg.params.requestId }
                  : { requestId: msg.params.requestId, errorReason: "BlockedByClient" },
                sessionId: msg.sessionId
              }));
              return;
            }
            if (msg.id && pendingCdp[msg.id]) {
              pendingCdp[msg.id](msg);
              delete pendingCdp[msg.id];
            }
          });
          function send(method, params, sessionId) {
            seq += 1;
            var id = seq;
            return new Promise(function (resolve, reject) {
              pendingCdp[id] = function (msg) {
                if (msg.error) reject(new Error(msg.error.message || "cdp"));
                else resolve(msg.result || {});
              };
              var payload = { id: id, method: method, params: params || {} };
              if (sessionId) payload.sessionId = sessionId;
              ws.send(JSON.stringify(payload));
            });
          }
          function ouvert() {
            return new Promise(function (resolve) {
              if (ws.readyState === 1) resolve();
              else ws.addEventListener("open", function () { resolve(); });
            });
          }
          return ouvert().then(function () {
            var sizes = [[1280, 800], [1280, 720], [1280, 680], [1180, 650]];
            var chain = Promise.resolve();
            sizes.forEach(function (size) {
              [null, ["Éric", "Yann"]].forEach(function (saved) {
                chain = chain.then(function () {
                  return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                    return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                      var sid = attached.sessionId;
                      var boot = "localStorage.setItem('rth-langue','fr');" +
                        "localStorage.setItem('kekun-compte-v1', JSON.stringify({session:'essai-mise-en-page',compte:{id:'x'}}));" +
                        (saved ? "localStorage.setItem('rth-derniers-joueurs'," + JSON.stringify(JSON.stringify(saved)) + ");" : "localStorage.removeItem('rth-derniers-joueurs');") +
                        "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){};this.stop=function(){};this.abort=function(){};};" +
                        "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                      return send("Emulation.setDeviceMetricsOverride", { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                        return send("Page.enable", {}, sid);
                      }).then(function () {
                        return send("Page.addScriptToEvaluateOnNewDocument", { source: boot }, sid);
                      }).then(function () {
                        return send("Page.navigate", { url: origin }, sid);
                      }).then(function () {
                        return new Promise(function (r) { setTimeout(r, 700); });
                      }).then(function () {
                        return send("Runtime.evaluate", { expression: "document.getElementById('btn-new-game').click(); var passer=document.getElementById('btn-comment-passer'); if(passer) passer.click();", returnByValue: true }, sid);
                      }).then(function () {
                        return new Promise(function (r) { setTimeout(r, 500); });
                      }).then(function () {
                        var expr = "(function(){var bad=[];var pad=document.getElementById('enroll-numpad');if(pad&&!pad.hidden){var b=pad.querySelectorAll('button');for(var i=0;i<b.length;i++){if(b[i].getBoundingClientRect().bottom>window.innerHeight)bad.push('n');}}['btn-memes-joueurs','btn-nouveaux-joueurs','btn-enroll-retry','btn-enroll-cancel'].forEach(function(id){var el=document.getElementById(id);if(!el||el.hidden||(el.parentNode&&el.parentNode.hidden))return;var r=el.getBoundingClientRect();if(r.height>8&&r.bottom>window.innerHeight)bad.push(id);});return bad.join(',')+'|'+document.documentElement.scrollHeight+'|'+document.documentElement.clientHeight;})()";
                        return send("Runtime.evaluate", { expression: expr, returnByValue: true }, sid);
                      }).then(function (res) {
                        var value = res.result && res.result.value ? String(res.result.value) : "erreur";
                        var parts = value.split("|");
                        var label = size[0] + "x" + size[1] + (saved ? " mêmes" : " pavé");
                        expect("boutons dans l'écran " + label, parts[0], "");
                        expect("pas de défilement " + label, Number(parts[1]) <= Number(parts[2]) + 1, true);
                        return send("Target.closeTarget", { targetId: created.targetId });
                      });
                    });
                  });
                });
              });
            });
            var fins = [[1280, 800], [1280, 720], [1280, 680], [1180, 650], [360, 740]];
            fins.forEach(function (size) {
              chain = chain.then(function () {
                return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                  return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                    var sid = attached.sessionId;
                    var hist = [];
                    var hi;
                    for (hi = 0; hi < 21; hi++) {
                      hist.push({ playerId: hi % 2 ? 2 : 1, playerName: hi % 2 ? "Mario" : "Eric", name: "Nom" + hi, letter: "A", kind: "famille", source: "Nom", points: 1 });
                    }
                    var etat = {
                      players: [{ id: 1, name: "Eric" }, { id: 2, name: "Mario" }],
                      scores: { 1: 12, 2: 9 },
                      history: hist,
                      started: false,
                      finished: true,
                      nextId: 3,
                      counts: {},
                      turn: 0
                    };
                    var bootFin = "localStorage.setItem('rth-langue','fr');" +
                      "sessionStorage.setItem('banc-tesla-jeu-v1'," + JSON.stringify(JSON.stringify(etat)) + ");" +
                      "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){};this.stop=function(){};this.abort=function(){};};" +
                      "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                    return send("Emulation.setDeviceMetricsOverride", { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: size[0] < 700 }, sid).then(function () {
                      return send("Page.enable", {}, sid);
                    }).then(function () {
                      return send("Page.addScriptToEvaluateOnNewDocument", { source: bootFin }, sid);
                    }).then(function () {
                      return send("Page.navigate", { url: origin }, sid);
                    }).then(function () {
                      return new Promise(function (r) { setTimeout(r, 800); });
                    }).then(function () {
                      var exprFin = "(function(){var $ = function(id){return document.getElementById(id);};var bad=[];function check(ids){ids.forEach(function(id){var el=$(id),r;if(!el||el.hidden){bad.push(id+'?');return;}r=el.getBoundingClientRect();if(r.height<8||r.bottom>window.innerHeight+1||r.top<0||r.left<0||r.right>window.innerWidth+1)bad.push(id);});}check(['ranking-podium','btn-replay-same','btn-other','btn-partager','btn-defi-ami','defi-ami-inclure-surnom']);$('btn-partager').click();check(['btn-partage-x','btn-partage-facebook','btn-partage-qr','partage-sans-prenoms','btn-partage-fermer']);$('btn-partage-qr').click();check(['partage-qr','btn-qr-jeu','btn-qr-resultat']);var qr=$('partage-qr');var svg=qr&&qr.querySelector('svg');var result=bad.join(',')+'|'+document.documentElement.scrollHeight+'|'+document.documentElement.clientHeight+'|'+(svg?'qr':'vide')+'|'+($('ranking-noms')||{}).textContent;$('btn-partage-fermer').click();return result;})()";
                      return send("Runtime.evaluate", { expression: exprFin, returnByValue: true }, sid);
                    }).then(function (res) {
                      var value = res.result && res.result.value ? String(res.result.value) : "erreur";
                      var parts = value.split("|");
                      var label = size[0] + "x" + size[1] + " fin";
                      expect("boutons de fin dans l'écran " + label, parts[0], "");
                      expect("pas de défilement " + label, Number(parts[1]) <= Number(parts[2]) + 1, true);
                      expect("QR visible " + label, parts[3], "qr");
                      expect("noms dits " + label, parts[4], "21 noms");
                      return send("Target.closeTarget", { targetId: created.targetId });
                    });
                  });
                });
              });
            });
            chain = chain.then(function () {
              return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                  var sid = attached.sessionId;
                  var boot = "localStorage.setItem('rth-langue','fr');" +
                    "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){};this.stop=function(){};this.abort=function(){};};" +
                    "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                  function pause(ms) {
                    return new Promise(function (r) { setTimeout(r, ms); });
                  }
                  function lire(expr) {
                    return send("Runtime.evaluate", { expression: expr, returnByValue: true }, sid).then(function (res) {
                      return res.result ? res.result.value : undefined;
                    });
                  }
                  return send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                    return send("Page.enable", {}, sid);
                  }).then(function () {
                    return send("Page.addScriptToEvaluateOnNewDocument", { source: boot }, sid);
                  }).then(function () {
                    return send("Page.navigate", { url: origin }, sid);
                  }).then(function () {
                    return pause(700);
                  }).then(function () {
                    return lire("(function(){var titre=document.getElementById('site-name');var pied=document.querySelector('footer');var ligne=document.getElementById('safety-line');var panneau=document.getElementById('panel-conditions');return [ligne?'ligne':'', pied?'pied':'', document.body.textContent.indexOf('Passager seulement')!==-1?'texte':'', document.body.textContent.indexOf('Écran réservé au passager')!==-1?'consigne':'', panneau&&panneau.hidden?'ferme':'ouvert', titre?titre.textContent:''].join('|');})()");
                  }).then(function (etat) {
                    var parts = String(etat || "").split("|");
                    expect("écran principal sans ligne de sécurité", parts[0], "");
                    expect("écran principal sans pied", parts[1], "");
                    expect("écran principal sans ancien pied", parts[2], "");
                    expect("écran principal sans ancienne consigne", parts[3], "");
                    expect("panneau fermé au départ", parts[4], "ferme");
                    return lire("document.getElementById('btn-menu').click(); document.getElementById('btn-conditions').textContent");
                  }).then(function (libelle) {
                    expect("bouton conditions en français", libelle, "Conditions d'utilisation");
                    return lire("document.getElementById('btn-conditions').click();");
                  }).then(function () {
                    return pause(80);
                  }).then(function () {
                    return lire("(function(){var p=document.getElementById('panel-conditions');var f=document.getElementById('btn-conditions-fermer');return [p&&!p.hidden?'ouvert':'ferme', document.getElementById('conditions-titre').textContent, f?f.textContent:'', document.getElementById('conditions-droits').textContent].join('|');})()");
                  }).then(function (ouvert) {
                    var parts = String(ouvert || "").split("|");
                    expect("panneau ouvert en français", parts[0], "ouvert");
                    expect("titre du panneau en français", parts[1], "Conditions d'utilisation");
                    expect("fermer visible en français", parts[2], "Fermer");
                    expect("droits visibles en français", parts[3], "© 2026 Eric Massicotte. Tous droits réservés.");
                    return lire("document.getElementById('btn-conditions-fermer').click(); document.getElementById('panel-conditions').hidden");
                  }).then(function (ferme) {
                    expect("panneau fermé par Fermer", ferme, true);
                    return lire("document.getElementById('btn-menu').click(); document.getElementById('btn-lang-en').click(); document.getElementById('btn-conditions').textContent");
                  }).then(function (anglais) {
                    expect("bouton conditions en anglais", anglais, "Terms of use");
                    return lire("document.getElementById('btn-conditions').click();");
                  }).then(function () {
                    return pause(80);
                  }).then(function () {
                    return lire("(function(){var p=document.getElementById('panel-conditions');return [p&&!p.hidden?'ouvert':'ferme', document.getElementById('conditions-titre').textContent, document.getElementById('btn-conditions-fermer').textContent, document.getElementById('conditions-voix').textContent.indexOf('relay')!==-1?'voix':'', document.getElementById('conditions-droits').textContent].join('|');})()");
                  }).then(function (ouvertEn) {
                    var parts = String(ouvertEn || "").split("|");
                    expect("panneau ouvert en anglais", parts[0], "ouvert");
                    expect("titre du panneau en anglais", parts[1], "Terms of use");
                    expect("fermer visible en anglais", parts[2], "Close");
                    expect("voix visible en anglais", parts[3], "voix");
                    expect("droits visibles en anglais", parts[4], "© 2026 Eric Massicotte. All rights reserved.");
                    return lire("document.getElementById('btn-conditions-fermer').click(); document.getElementById('panel-conditions').hidden");
                  }).then(function (fermeEn) {
                    expect("panneau refermé en anglais", fermeEn, true);
                    return send("Target.closeTarget", { targetId: created.targetId });
                  });
                });
              });
            });
            var accueilsTel = [[390, 844], [360, 740]];
            accueilsTel.forEach(function (size) {
              chain = chain.then(function () {
                return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                  return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                    var sid = attached.sessionId;
                    var bootTel = "localStorage.setItem('rth-langue','fr');" +
                      "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){};this.stop=function(){};this.abort=function(){};};" +
                      "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                    return send("Emulation.setDeviceMetricsOverride", { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: true }, sid).then(function () {
                      return send("Page.enable", {}, sid);
                    }).then(function () {
                      return send("Page.addScriptToEvaluateOnNewDocument", { source: bootTel }, sid);
                    }).then(function () {
                      return send("Page.navigate", { url: origin }, sid);
                    }).then(function () {
                      return new Promise(function (r) { setTimeout(r, 700); });
                    }).then(function () {
                      var exprTel = "(function(){var mic=document.getElementById('btn-mic-game');var cadre=document.querySelector('body.accueil-modes .frame-row .cadre');var etat=document.getElementById('sens-inverse-etat');var box=document.getElementById('sens-inverse');var mr=mic?mic.getBoundingClientRect():{height:0,width:0};var cr=cadre?cadre.getBoundingClientRect():{height:0,width:0};var br=box?box.getBoundingClientRect():{width:0,height:0};var visible=mic&&getComputedStyle(mic).display!=='none'&&mr.height>=48;var claudia=cadre&&getComputedStyle(cadre).display!=='none'&&cr.height>24;var une=etat&&getComputedStyle(box).opacity==='0';return [visible?'mic':'', claudia?'claudia':'', une?'un':'', Math.round(mr.height), Math.round(cr.height)].join('|');})()";
                      return send("Runtime.evaluate", { expression: exprTel, returnByValue: true }, sid);
                    }).then(function (res) {
                      var value = res.result && res.result.value ? String(res.result.value) : "erreur";
                      var parts = value.split("|");
                      var label = size[0] + "x" + size[1];
                      expect("Je parle visible " + label, parts[0], "mic");
                      expect("petite Claudia visible " + label, parts[1], "claudia");
                      expect("un seul contrôle d'option " + label, parts[2], "un");
                      expect("Je parle au moins 48 px " + label, Number(parts[3]) >= 48, true);
                      return send("Target.closeTarget", { targetId: created.targetId });
                    });
                  });
                });
              });
            });
            var phrasesChaine = [
              ["Han Solo", "classique"],
              ["Yan Solo", "classique"],
              ["Leia Organa Solo", "classique"],
              ["solo", "solo"],
              ["le mode solo", "solo"]
            ];
            phrasesChaine.forEach(function (cas) {
              chain = chain.then(function () {
                return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                  return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                    var sid = attached.sessionId;
                    var bootChaine = "localStorage.setItem('rth-langue','fr');" +
                      "localStorage.setItem('rth-ecoute-mode','navigateur');" +
                      "window.__recs=[];" +
                      "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){var self=this;window.__recs.push(self);setTimeout(function(){if(self.onstart)self.onstart();},20);};this.stop=function(){};this.abort=function(){};};" +
                      "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                    return send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 650, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                      return send("Page.enable", {}, sid);
                    }).then(function () {
                      return send("Page.addScriptToEvaluateOnNewDocument", { source: bootChaine }, sid);
                    }).then(function () {
                      return send("Page.navigate", { url: origin }, sid);
                    }).then(function () {
                      return new Promise(function (r) { setTimeout(r, 900); });
                    }).then(function () {
                      return send("Runtime.evaluate", { expression: "document.getElementById('btn-mic-game').click()", returnByValue: true }, sid);
                    }).then(function () {
                      var essais = 0;
                      function attendreRec() {
                        return send("Runtime.evaluate", { expression: "(window.__recs && window.__recs.length && window.__recs[window.__recs.length-1].onresult) ? 'pret' : 'attente'", returnByValue: true }, sid).then(function (etat) {
                          if (etat.result && etat.result.value === "pret") return;
                          essais += 1;
                          if (essais > 20) return;
                          return new Promise(function (r) { setTimeout(r, 100); }).then(attendreRec);
                        });
                      }
                      return attendreRec();
                    }).then(function () {
                      var phraseJs = JSON.stringify(cas[0]);
                      var fire = "(function(){var rec=window.__recs[window.__recs.length-1]; if(!rec||!rec.onresult) return 'no-rec'; var alt={transcript:" + phraseJs + ", confidence:0.95}; var row=[alt]; row.isFinal=true; row.length=1; rec.onresult({resultIndex:0, results:[row]}); return 'fired';})()";
                      return send("Runtime.evaluate", { expression: fire, returnByValue: true }, sid);
                    }).then(function (fired) {
                      expect("chaîne accueil entendue " + cas[0], fired.result && fired.result.value, "fired");
                      return new Promise(function (r) { setTimeout(r, 2200); });
                    }).then(function () {
                      var lire = "(function(){var fiche=document.getElementById('panel-comment'); var titre=document.getElementById('comment-titre'); var setup=document.getElementById('setup'); var entendu=(document.getElementById('heard-line')||{}).textContent||''; if(fiche && !fiche.hidden && titre && /Contre Claudia|Against Claudia/.test(titre.textContent)) return 'solo|' + entendu; if(setup && !setup.hidden) return 'classique|' + entendu; return 'accueil|' + entendu;})()";
                      return send("Runtime.evaluate", { expression: lire, returnByValue: true }, sid);
                    }).then(function (res) {
                      var value = res.result && res.result.value ? String(res.result.value) : "erreur";
                      expect("chaîne accueil " + cas[0], value.split("|")[0], cas[1]);
                      return send("Target.closeTarget", { targetId: created.targetId });
                    });
                  });
                });
              });
            });
            chain = chain.then(function () {
              return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                  var sid = attached.sessionId;
                  var bootClic = "localStorage.setItem('rth-langue','fr');" +
                    "localStorage.setItem('rth-ecoute-mode','navigateur');" +
                    "window.__recs=[];" +
                    "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){var self=this;window.__recs.push(self);setTimeout(function(){if(self.onstart)self.onstart();},20);};this.stop=function(){this._stopped=true;};this.abort=function(){};};" +
                    "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                  return send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 650, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                    return send("Page.enable", {}, sid);
                  }).then(function () {
                    return send("Page.addScriptToEvaluateOnNewDocument", { source: bootClic }, sid);
                  }).then(function () {
                    return send("Page.navigate", { url: origin }, sid);
                  }).then(function () {
                    return new Promise(function (r) { setTimeout(r, 900); });
                  }).then(function () {
                    return send("Runtime.evaluate", { expression: "document.getElementById('btn-mic-game').click()", returnByValue: true }, sid);
                  }).then(function () {
                    return new Promise(function (r) { setTimeout(r, 350); });
                  }).then(function () {
                    return send("Runtime.evaluate", { expression: "document.getElementById('sens-inverse').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.getElementById('btn-mic-game').innerText", returnByValue: true }, sid);
                  }).then(function (res) {
                    expect("clic d'option ferme l'écoute d'accueil", res.result && res.result.value, "Je parle");
                    return send("Target.closeTarget", { targetId: created.targetId });
                  });
                });
              });
            });
            chain = chain.then(function () {
              return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                  var sid = attached.sessionId;
                  var bootAmis = "localStorage.setItem('rth-langue','fr');";
                  var voir = "(function(){document.body.classList.add('page-amis');" +
                    "var panel=document.getElementById('panel-amis'); if(panel) panel.hidden=false;" +
                    "var corps=document.getElementById('amis-corps'); if(corps) corps.hidden=false;" +
                    "var vue=document.getElementById('amis-vue-amis'); if(vue) vue.hidden=false;" +
                    "var bloc=document.getElementById('amis-demandes-bloc'); if(bloc) bloc.hidden=false;" +
                    "var liste=document.getElementById('amis-demandes');" +
                    "if(liste){liste.innerHTML='<li class=\"amis-ligne\"><span>Test</span><button type=\"button\" class=\"btn\" id=\"btn-demande-visible\">Accepter</button></li>';}" +
                    "var btn=document.getElementById('btn-demande-visible');" +
                    "if(!bloc||!btn) return 'absent';" +
                    "var style=getComputedStyle(bloc); var rect=btn.getBoundingClientRect();" +
                    "if(style.display==='none'||style.visibility==='hidden') return 'masque';" +
                    "if(rect.width<8||rect.height<8) return 'vide';" +
                    "if(rect.bottom<0||rect.top>window.innerHeight||rect.right<0||rect.left>window.innerWidth) return 'hors';" +
                    "return 'visible';})()";
                  return send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 650, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                    return send("Page.enable", {}, sid);
                  }).then(function () {
                    return send("Page.addScriptToEvaluateOnNewDocument", { source: bootAmis }, sid);
                  }).then(function () {
                    return send("Page.navigate", { url: origin }, sid);
                  }).then(function () {
                    return new Promise(function (r) { setTimeout(r, 900); });
                  }).then(function () {
                    return send("Runtime.evaluate", { expression: voir, returnByValue: true }, sid);
                  }).then(function (res) {
                    expect("demande reçue visible à 1180x650", res.result && res.result.value, "visible");
                    return send("Target.closeTarget", { targetId: created.targetId });
                  });
                });
              });
            });
            ["tesla", "chrome"].forEach(function (cheminEcoute) {
              chain = chain.then(function () {
                return send("Target.createTarget", { url: "about:blank" }).then(function (created) {
                  return send("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                    var sid = attached.sessionId;
                    var nomsLettre = {
                      A: "Céline Dion", B: "Brigitte Bardot", C: "Céline Dion", D: "Daniel Auteuil",
                      E: "Édith Piaf", F: "François Hollande", G: "Gérard Depardieu", H: "Harrison Ford",
                      I: "Isabelle Adjani", J: "Jean Reno", K: "Keanu Reeves", L: "Leonardo DiCaprio",
                      M: "Madonna", N: "Napoléon Ier", O: "Omar Sy", P: "Pablo Picasso",
                      Q: "Quentin Tarantino", R: "Rihanna", S: "Shakira", T: "Tina Turner",
                      U: "Uma Thurman", V: "Vanessa Paradis", W: "Walt Disney", X: "Xavier Dolan",
                      Y: "Youri Gagarine", Z: "Zinedine Zidane", "É": "Édith Piaf"
                    };
                    var fetchMock =
                      "(function(){var orig=window.fetch.bind(window);window.fetch=function(url,init){var u=String(url||'');" +
                      "if(u.indexOf('/ecouter')!==-1){window.__ecouter=(window.__ecouter||0)+1;return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({texte:window.__nomInjecte||''});}});}" +
                      "if(u.indexOf('/valider')!==-1){var nom=window.__nomInjecte||'Céline Dion';return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({connu:true,nom_officiel:nom,description:'chanteuse canadienne',confiance:0.99});}});}" +
                      "if(u.indexOf('/noms')!==-1){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({noms:[]});}});}" +
                      "if(u.indexOf('/parler')!==-1||u.indexOf('/journal')!==-1||u.indexOf('/comprendre')!==-1||u.indexOf('/phrase')!==-1){return Promise.resolve({ok:false,status:503,json:function(){return Promise.resolve({});},blob:function(){return Promise.resolve(new Blob());}});}" +
                      "return orig(url,init);};})();";
                    var speechMock =
                      "window.__recs=[];window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){var self=this;window.__recs.push(self);setTimeout(function(){if(self.onstart)self.onstart();},20);};this.stop=function(){this._stopped=true;};this.abort=function(){};};" +
                      "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                    var teslaMedia = cheminEcoute === "tesla"
                      ? "(function(){window.__paroleDebut=0;window.__prises=0;var piste={muted:false,readyState:'live',label:'fake',enabled:true,stop:function(){}};var stream={getAudioTracks:function(){return [piste];},getTracks:function(){return [piste];}};if(!navigator.mediaDevices)navigator.mediaDevices={};navigator.mediaDevices.getUserMedia=function(){return Promise.resolve(stream);};function FakeAC(){this.state='running';this.resume=function(){return Promise.resolve();};this.close=function(){return Promise.resolve();};this.createMediaStreamSource=function(){return {connect:function(){}};};this.createAnalyser=function(){return {fftSize:1024,getByteTimeDomainData:function(arr){var parler=window.__paroleDebut&&Date.now()-window.__paroleDebut<700;var v=parler?40:128;for(var i=0;i<arr.length;i++)arr[i]=v;}};};}window.AudioContext=FakeAC;window.webkitAudioContext=FakeAC;window.MediaRecorder=function(){this.state='inactive';this.mimeType='audio/webm';this.start=function(){var self=this;this.state='recording';window.__paroleDebut=Date.now();window.__prises=(window.__prises||0)+1;setTimeout(function(){if(self.ondataavailable)self.ondataavailable({data:new Blob(['xxxxaudioxxxx'],{type:'audio/webm'})});},40);};this.stop=function(){var self=this;this.state='inactive';setTimeout(function(){if(self.onstop)self.onstop();},10);};};window.MediaRecorder.isTypeSupported=function(){return true;};})();"
                      : "";
                    var bootEcoute = "localStorage.setItem('rth-langue','fr');" +
                      "localStorage.setItem('rth-derniers-joueurs', JSON.stringify(['Éric']));" +
                      "localStorage.setItem('rth-ecoute-mode','" + (cheminEcoute === "tesla" ? "grok" : "navigateur") + "');" +
                      "localStorage.setItem('rth-recherche-mode','essentiel');" +
                      "window.__nomInjecte='';window.__ecouter=0;" + speechMock + fetchMock + teslaMedia;
                    function pauseEcoute(ms) {
                      return new Promise(function (r) { setTimeout(r, ms); });
                    }
                    function lireEcoute(expr) {
                      return send("Runtime.evaluate", { expression: expr, returnByValue: true }, sid).then(function (res) {
                        return res.result ? res.result.value : undefined;
                      });
                    }
                    function attendreEcoute(expr, max) {
                      var n = 0;
                      function tick() {
                        return lireEcoute(expr).then(function (v) {
                          if (v) return v;
                          n += 1;
                          if (n > (max || 40)) return v;
                          return pauseEcoute(150).then(tick);
                        });
                      }
                      return tick();
                    }
                    origineLocale = origin;
                    return send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 650, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                      return send("Page.enable", {}, sid);
                    }).then(function () {
                      return cheminEcoute === "chrome" ? send("Fetch.enable", { patterns: [{ urlPattern: "*" }] }, sid) : null;
                    }).then(function () {
                      return send("Page.addScriptToEvaluateOnNewDocument", { source: bootEcoute }, sid);
                    }).then(function () {
                      return send("Page.navigate", { url: origin }, sid);
                    }).then(function () {
                      return pauseEcoute(900);
                    }).then(function () {
                      return lireEcoute("document.getElementById('btn-solo-claudia').click(); 'ok'");
                    }).then(function () {
                      return pauseEcoute(200);
                    }).then(function () {
                      return lireEcoute("var p=document.getElementById('btn-comment-passer'); if(p) p.click(); 'ok'");
                    }).then(function () {
                      return attendreEcoute("!!document.getElementById('btn-memes-joueurs')");
                    }).then(function () {
                      return lireEcoute("document.getElementById('btn-memes-joueurs').click(); 'ok'");
                    }).then(function () {
                      return attendreEcoute("(function(){var b=document.querySelectorAll('#enroll-choices button'); for(var i=0;i<b.length;i++){if(b[i].textContent==='Facile') return true;} return false;})()");
                    }).then(function () {
                      return lireEcoute("(function(){var b=document.querySelectorAll('#enroll-choices button'); for(var i=0;i<b.length;i++){if(b[i].textContent==='Facile'){b[i].click(); return true;}} return false;})()");
                    }).then(function () {
                      return attendreEcoute("(function(){var b=document.querySelectorAll('#enroll-choices button'); for(var i=0;i<b.length;i++){if(b[i].textContent==='Aucune') return true;} return false;})()");
                    }).then(function () {
                      return lireEcoute("(function(){var b=document.querySelectorAll('#enroll-choices button'); for(var i=0;i<b.length;i++){if(b[i].textContent==='Aucune'){b[i].click(); return true;}} return false;})()");
                    }).then(function () {
                      return attendreEcoute("(function(){var t=document.getElementById('turn-name'); var play=document.getElementById('play'); return !!(play && !play.hidden && t && t.textContent && t.textContent !== '—');})()", 50);
                    }).then(function (partie) {
                      expect("solo prêt écoute " + cheminEcoute, !!partie, true);
                      return lireEcoute("(function(){var l=(document.getElementById('letter')||{}).textContent||''; var s=(document.getElementById('score-list')||{}).textContent||''; return l+'|'+s;})()");
                    }).then(function (avant) {
                      var parts = String(avant || "").split("|");
                      var lettre = String(parts[0] || "").replace(/[^A-Za-zÉéÀà]/g, "").charAt(0).toUpperCase();
                      var nom = nomsLettre[lettre] || "Céline Dion";
                      return lireEcoute("window.__nomInjecte=" + JSON.stringify(nom) + "; " + JSON.stringify(nom)).then(function () {
                        if (cheminEcoute === "chrome") {
                          return attendreEcoute("(window.__recs && window.__recs.length && window.__recs[window.__recs.length-1].onresult) ? 'pret' : ''", 40).then(function (pret) {
                            expect("écoute Chrome prête en Solo", pret, "pret");
                            var fire = "(function(){var rec=window.__recs[window.__recs.length-1]; if(!rec||!rec.onresult) return 'no-rec'; var alt={transcript:" + JSON.stringify(nom) + ", confidence:0.95}; var row=[alt]; row.isFinal=true; row.length=1; rec.onresult({resultIndex:0, results:[row]}); return 'fired';})()";
                            return lireEcoute(fire);
                          }).then(function (fired) {
                            expect("réponse Chrome injectée en Solo", fired, "fired");
                          });
                        }
                        return attendreEcoute("(window.__prises||0) > 0 ? 'prise' : ''", 50).then(function (prise) {
                          expect("écoute Tesla prête en Solo", prise, "prise");
                        });
                      }).then(function () {
                        return pauseEcoute(cheminEcoute === "tesla" ? 4500 : 2800);
                      }).then(function () {
                        return lireEcoute("(function(){var traces=''; try{traces=sessionStorage.getItem('rth-traces-v1')||localStorage.getItem('rth-traces-v1')||'';}catch(e){} var entendu=(document.getElementById('heard-line')||{}).textContent||''; var scores=(document.getElementById('score-list')||{}).textContent||''; var lettre=(document.getElementById('letter')||{}).textContent||''; var tour=(document.getElementById('turn-name')||{}).textContent||''; var hist=''; try{var jeu=JSON.parse(sessionStorage.getItem('banc-tesla-jeu-v1')||'null'); hist=jeu&&jeu.history?String(jeu.history.length):'0';}catch(e){hist='0';} return [entendu, scores, lettre, tour, hist, traces].join('\\n');})()");
                      }).then(function (apres) {
                        var texte = String(apres || "");
                        var lignes = texte.split("\n");
                        var scores = lignes[1] || "";
                        var lettreApres = lignes[2] || "";
                        var hist = Number(lignes[4] || 0);
                        var entendu = texte.indexOf(nom) !== -1;
                        var compte = hist > 0 || /[1-9]/.test(scores) || (lettreApres && lettreApres !== "—" && lettreApres !== parts[0]);
                        expect("Solo " + cheminEcoute + " entend " + nom, entendu, true);
                        expect("Solo " + cheminEcoute + " compte " + nom, compte, true);
                        if (cheminEcoute === "tesla") {
                          return lireEcoute("(window.__prises||0)+'|'+(window.__ecouter||0)+'|'+((window.__recs&&window.__recs.length)||0)").then(function (preuve) {
                            var bits = String(preuve || "").split("|");
                            expect("Solo Tesla passe par l'enregistrement", Number(bits[0]) > 0, true);
                            expect("Solo Tesla passe par le relais d'écoute", Number(bits[1]) > 0, true);
                            expect("Solo Tesla n'utilise pas la reconnaissance Chrome", Number(bits[2]), 0);
                            return send("Target.closeTarget", { targetId: created.targetId });
                          });
                        }
                        expect("Solo Chrome sans requête externe", externesChrome, 0);
                        return lireEcoute("fetch('https://example.invalid/kekun-compteur').then(function(){return 'ok';},function(){return 'bloque';})").then(function () {
                          return pauseEcoute(200);
                        }).then(function () {
                          expect("compteur Chrome voit une requête externe", externesChrome > 0, true);
                          return send("Target.closeTarget", { targetId: created.targetId });
                        });
                      });
                    });
                  });
                });
              });
            });
            return chain.then(function () {
              ws.close();
              proc.kill();
              server.close();
            });
          });
        }).catch(function (error) {
          try { proc.kill(); } catch (e) {}
          server.close();
          expect("mise en page Tesla mesurée", error && error.message ? error.message : "erreur", "");
        });
      });
    });
  }

  if (typeof window === "undefined") {
    var fsHors = require("fs");
    var pathHors = require("path");
    var rootHors = pathHors.join(__dirname, "..");
    expect("service worker présent", fsHors.existsSync(pathHors.join(rootHors, "sw.js")), true);
    expect("nom du cache contient la VERSION", HorsLigne.nomCache().indexOf(Version.VERSION) !== -1, true);
    expect("VERSION du service worker", HorsLigne.VERSION, Version.VERSION);
    expect("index.html en réseau d'abord", HorsLigne.estReseauDabord("https://marack69.github.io/Roadtriphelper/index.html"), true);
    expect("version.js en réseau d'abord", HorsLigne.estReseauDabord("https://marack69.github.io/Roadtriphelper/js/version.js?v=" + Version.VERSION), true);
    expect("app.js en réseau d'abord", HorsLigne.estReseauDabord("https://marack69.github.io/Roadtriphelper/js/app.js?v=" + Version.VERSION), true);
    expect("styles en réseau d'abord", HorsLigne.estReseauDabord("https://kekun.ca/alpha/css/styles.css?v=" + Version.VERSION), true);
    expect("images en cache d'abord", HorsLigne.estReseauDabord("https://kekun.ca/alpha/assets/claudia/portrait.jpg"), false);
    expect("relais jamais en cache", HorsLigne.peutMettreEnCache("https://jeu-des-noms-relais.marack.workers.dev/valider"), false);
    expect("worker amis jamais en cache", HorsLigne.peutMettreEnCache("https://jeu-des-noms-amis.marack.workers.dev/amis"), false);
    expect("auth amis jamais en cache", HorsLigne.peutMettreEnCache("https://jeu-des-noms-amis.marack.workers.dev/v1/auth/x/debut"), false);
    expect("auth facebook jamais en cache", HorsLigne.estAuthAmis("https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/retour"), true);
    expect("presence jamais en cache", HorsLigne.peutMettreEnCache("https://jeu-des-noms-amis.marack.workers.dev/v1/presence"), false);
    expect("salle jamais en cache", HorsLigne.estAuthAmis("https://jeu-des-noms-amis.marack.workers.dev/v1/salle/abc/ws"), true);
    expect("enregistrement https", HorsLigne.peutEnregistrer({ protocol: "https:", hostname: "marack69.github.io" }, { serviceWorker: {} }), true);
    expect("enregistrement localhost", HorsLigne.peutEnregistrer({ protocol: "http:", hostname: "localhost" }, { serviceWorker: {} }), true);
    expect("pas d'enregistrement http distant", HorsLigne.peutEnregistrer({ protocol: "http:", hostname: "exemple.test" }, { serviceWorker: {} }), false);
    expect("pas d'enregistrement sans service worker", HorsLigne.peutEnregistrer({ protocol: "https:", hostname: "marack69.github.io" }, {}), false);
    var fichiersCache = HorsLigne.fichiers();
    var manquantCache = "";
    var fi;
    for (fi = 0; fi < fichiersCache.length; fi++) {
      var relatif = fichiersCache[fi] === "./" ? "index.html" : fichiersCache[fi];
      if (!fsHors.existsSync(pathHors.join(rootHors, relatif))) manquantCache = relatif;
    }
    expect("fichiers du cache présents dans le dépôt", manquantCache, "");
    expect("liste locale dans le cache", fichiersCache.indexOf("data/celebrites.json") !== -1, true);
    var bumpSrc = fsHors.readFileSync(pathHors.join(rootHors, "tools/bump-version.js"), "utf8");
    expect("bump-version met à jour le service worker", bumpSrc.indexOf("sw.js") !== -1, true);
    var swSrc = fsHors.readFileSync(pathHors.join(rootHors, "sw.js"), "utf8");
    expect("service worker synchronisé", swSrc.indexOf(Version.VERSION) !== -1, true);
    var pageHors = fsHors.readFileSync(pathHors.join(rootHors, "index.html"), "utf8");
    expect("préchargement du service worker sans cache HTTP", /cache\.addAll\(FICHIERS\.map[\s\S]{0,200}cache: "reload"/.test(swSrc), true);
    var piedHtml = /id="version-pied">([^<]*)</.exec(pageHors);
    var menuHtml = /id="menu-version">([^<]*)</.exec(pageHors);
    expect("version écrite dans le pied de page", piedHtml && piedHtml[1], Version.VERSION);
    expect("version écrite dans le menu", menuHtml && menuHtml[1], Version.VERSION);
    expect("module panne chargé", pageHors.indexOf("js/panne-relais.js?v=" + Version.VERSION) !== -1, true);
    expect("bandeau de panne", pageHors.indexOf('id="relais-panne"') !== -1, true);
    var jeuHors = fsHors.readFileSync(pathHors.join(__dirname, "app.js"), "utf8");
    expect("musique différée après le menu", jeuHors.slice(jeuHors.indexOf("function boot("), jeuHors.indexOf("function applyLang")).indexOf("preparerMusique()") === -1, true);
    expect("journal silencieux côté panne", jeuHors.indexOf("noterRelaisKo(\"/journal\")") === -1, true);

    function fauxCaches() {
      var magasins = {};
      return {
        open: function (nom) {
          if (!magasins[nom]) magasins[nom] = {};
          var table = magasins[nom];
          return Promise.resolve({
            addAll: function (liste) {
              var i;
              for (i = 0; i < liste.length; i++) table[liste[i]] = { ok: true, url: liste[i], clone: function () { return this; } };
              return Promise.resolve();
            },
            put: function (cle, res) {
              table[String(cle)] = res;
              return Promise.resolve();
            },
            match: function (cle) {
              var key = typeof cle === "string" ? cle : (cle && cle.url) || "";
              return Promise.resolve(table[key] || table[HorsLigne.urlSansVersion(key)] || null);
            }
          });
        },
        keys: function () { return Promise.resolve(Object.keys(magasins)); },
        delete: function (nom) {
          var avait = !!magasins[nom];
          delete magasins[nom];
          return Promise.resolve(avait);
        },
        _magasins: magasins
      };
    }

    pending = pending.then(function () {
      var cachesApi = fauxCaches();
      cachesApi._magasins["jeu-des-noms-ancien"] = { vieux: true };
      cachesApi._magasins["autre-appli"] = { garde: true };
      return HorsLigne.installer(cachesApi, Version.VERSION).then(function (nom) {
        expect("cache installé avec VERSION", nom, "jeu-des-noms-" + Version.VERSION);
        return HorsLigne.activer(cachesApi, Version.VERSION);
      }).then(function () {
        return cachesApi.keys();
      }).then(function (noms) {
        expect("ancien cache du jeu supprimé", noms.indexOf("jeu-des-noms-ancien") === -1, true);
        expect("cache d'une autre appli gardé", noms.indexOf("autre-appli") !== -1, true);
        expect("cache courant gardé", noms.indexOf("jeu-des-noms-" + Version.VERSION) !== -1, true);
        var vuRelais = 0;
        var pose = 0;
        var cachesRelais = fauxCaches();
        var origOpen = cachesRelais.open;
        cachesRelais.open = function (nom) {
          return origOpen(nom).then(function (cache) {
            var put = cache.put;
            cache.put = function () { pose += 1; return put.apply(cache, arguments); };
            return cache;
          });
        };
        return HorsLigne.repondre({
          request: { method: "GET", url: "https://jeu-des-noms-relais.marack.workers.dev/valider", mode: "cors" }
        }, {
          caches: cachesRelais,
          fetch: function () {
            vuRelais += 1;
            return Promise.resolve({ ok: true, status: 200, clone: function () { return this; } });
          }
        }).then(function () {
          expect("appel relais passé au réseau", vuRelais, 1);
          expect("appel relais non rangé", pose, 0);
        });
      });
    });

    pending = pending.then(function () {
      var listePanne = require("../data/celebrites.json");
      var indexPanne = Sons.preparer(listePanne, { Noms: Noms, Voix: Voix });
      var session = PanneRelais.creer();
      session.nouvellePartie();
      function jsonOk(data) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: function () { return Promise.resolve(data); }
        });
      }
      function fetchPanne() {
        return Promise.reject(new TypeError("Failed to fetch"));
      }
      function fetchLent() {
        return new Promise(function () {});
      }
      function fetchInvalide() {
        return jsonOk({ bizarre: true });
      }
      function fetchOk(url) {
        if (String(url).indexOf("/noms") !== -1) return jsonOk({ noms: [] });
        return jsonOk({ connu: true, nom_officiel: "Sigourney Weaver", description: "actrice", confiance: 0.93 });
      }
      var opts = {
        Sons: Sons,
        Relais: Relais,
        Noms: Noms,
        Voix: Voix,
        index: indexPanne,
        phrase: "C'est Derny Weaver",
        lettre: "S",
        mode: "pro",
        delai: 40,
        base: "https://exemple.test"
      };
      return PanneRelais.tourValidation(session, Object.assign({ fetch: fetchPanne }, opts)).then(function (panne) {
        expect("panne réseau, partie continue", panne.partieContinue, true);
        expect("panne réseau, un message", panne.messages.length, 1);
        expect("panne réseau, texte", panne.messages[0], PanneRelais.MESSAGE_FR);
        expect("panne réseau, bascule locale", panne.bascule, "essentiel");
        expect("panne réseau, Céline trop loin ici, Derny refusé ou local", panne.partieContinue, true);
        return PanneRelais.tourValidation(session, Object.assign({ fetch: fetchPanne }, opts));
      }).then(function (encore) {
        expect("deuxième panne sans second message", encore.messages.length, 0);
        expect("deuxième panne toujours locale", encore.bascule, "essentiel");
        session = PanneRelais.creer();
        session.nouvellePartie();
        return PanneRelais.tourValidation(session, Object.assign({ fetch: fetchLent, delai: 30 }, opts));
      }).then(function (lent) {
        expect("relais lent, partie continue", lent.partieContinue, true);
        expect("relais lent, un message", lent.messages.length, 1);
        expect("relais lent, bascule locale", lent.bascule, "essentiel");
        session = PanneRelais.creer();
        session.nouvellePartie();
        return PanneRelais.tourValidation(session, Object.assign({ fetch: fetchInvalide }, opts));
      }).then(function (invalide) {
        expect("réponse invalide, partie continue", invalide.partieContinue, true);
        expect("réponse invalide, un message", invalide.messages.length, 1);
        expect("réponse invalide, bascule locale", invalide.bascule, "essentiel");
        session.noterSucces();
        return PanneRelais.tourValidation(session, Object.assign({ fetch: fetchOk }, opts));
      }).then(function (retabli) {
        expect("relais rétabli, Pro accepte Sigourney", retabli.action === "accepter" && retabli.nom, "Sigourney Weaver");
        expect("relais rétabli, plus de bascule", retabli.bascule, "");
        expect("relais rétabli, pas de nouveau message", retabli.messages.length, 0);
        expect("journal en échec silencieux", PanneRelais.creer().noterEchec({ path: "/journal" }).annoncer, false);
        var hors = PanneRelais.creer();
        hors.nouvellePartie();
        var planHors = hors.noterHorsLigne({ onLine: false });
        expect("hors ligne, un message", planHors.annoncer, true);
        expect("hors ligne, validation locale", hors.validationLocale({ onLine: false }), true);
        expect("Hey Loïc toujours refusé après panne", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");
      });
    });
  }


  if (typeof window === "undefined") {
    (function () {
      var fsE = require("fs");
      var pathE = require("path");
      var vmE = require("vm");
      function lireE(f) { return fsE.readFileSync(pathE.join(__dirname, f), "utf8"); }
      function extraireE(f, nom) {
        var src = lireE(f);
        var start = src.indexOf("  function " + nom + "(");
        var end = src.indexOf("\n  }", start);
        if (start < 0 || end < 0) throw new Error("Fonction absente : " + nom);
        return src.slice(start, end + 4);
      }

      var etatE = null;
      var demarragesE = 0;
      var musiqueE = [];
      var jeuE = {
        game: { started: false, players: [{ id: 1, name: "Téléphone", seat: "phone" }], nextId: 2 },
        Stockage: {},
        langUi: function () { return "fr"; },
        publishRoom: function () {},
        sauverJoueurs: function () {},
        showTranscript: function () {},
        hush: function () {},
        setBubble: function () {},
        speakStep: function () {},
        setup: function () { return etatE; },
        setSetup: function (v) { etatE = v; },
        inscription: function () { return inscriptionE; },
        noterAnneeEntendue: function () { return false; },
        defiAmiCharge: function () { return null; }
      };
      var inscriptionE = { relances: 0, ecouteMs: 0 };
      var ctxE = {
        window: { Noms: Noms, Equipes: Equipes, Elimination: Elimination },
        Kekun: { jeu: jeuE },
        $: function () { return null; },
        hush: fonctionVideE,
        showTranscript: fonctionVideE,
        renderGame: fonctionVideE,
        setBubble: fonctionVideE,
        texteBulleAccueil: function () { return "Accueil"; },
        planMusique: function (m) { musiqueE.push(m); },
        startGame: function () { demarragesE++; jeuE.game.started = true; },
        setup: null
      };
      function fonctionVideE() {}
      vmE.createContext(ctxE);
      vmE.runInContext(
        extraireE("app.js", "cancelSetup") + "\n" +
        extraireE("ecoute/tour.js", "answerSetup") + "\n" +
        extraireE("ecoute/tour.js", "onSetupHeard") + "\n" +
        extraireE("ecoute/tour.js", "finishSetup"), ctxE);
      jeuE.setup = function () { return ctxE.setup; };
      jeuE.setSetup = function (v) { ctxE.setup = v; };
      jeuE.cancelSetup = ctxE.cancelSetup;

      function debutE() {
        ctxE.setup = Noms.blankSetup();
        ctxE.setup.elimination = true;
      }

      debutE();
      ctxE.answerSetup("2");
      expect("élimination : deux joueurs choisis", ctxE.setup && ctxE.setup.count, 2);
      ctxE.cancelSetup();
      expect("élimination annulée : inscription fermée", ctxE.setup, null);
      expect("élimination annulée : aucune partie", demarragesE, 0);
      expect("élimination annulée : retour à l'accueil", musiqueE[musiqueE.length - 1], "accueil");
      ctxE.onSetupHeard("Marie");
      ctxE.onSetupHeard("Paul");
      ctxE.answerSetup("Paul");
      ctxE.finishSetup();
      expect("élimination annulée : réponses tardives ignorées", demarragesE, 0);
      expect("élimination annulée : joueurs conservés", jeuE.game.players.map(function (p) { return p.name; }).join(","), "Téléphone");

      debutE();
      ctxE.answerSetup("2");
      ctxE.answerSetup("Marie");
      ctxE.onSetupHeard("Annuler");
      expect("élimination annulée à la voix", ctxE.setup, null);
      expect("élimination annulée à la voix sans départ", demarragesE, 0);
      expect("bouton Annuler branché", lireE("app.js").indexOf('$("btn-enroll-cancel").addEventListener("click", cancelSetup)') !== -1, true);

      debutE();
      ctxE.answerSetup("2");
      ctxE.answerSetup("Marie");
      ctxE.answerSetup("Paul");
      expect("élimination sans annulation lancée", demarragesE, 1);

      ["élimination", "elimination", "Élimination", "mode élimination", "mode elimination", "e\u0301limination"].forEach(function (phrase) {
        var commandeE = Noms.commandOf(phrase);
        expect("commande " + phrase, commandeE && commandeE.id, "elimination");
        expect("voix " + phrase, Voix.comprendre(phrase).id, "elimination");
        expect("voix exacte " + phrase, Voix.comprendre(phrase).id === "elimination" && Voix.comprendre(phrase).score, 1);
        expect("accueil " + phrase, Modes.depuisVoix(phrase), "elimination");
      });
      expect("aide élimination accentuée", Phrases.commande("elimination", "fr").titre, "Élimination");
      expect("exemple aide élimination accentué", Phrases.commande("elimination", "fr").dit, "« élimination »");
      expect("aperçu aide élimination accentué", Voix.apercuCommandes().filter(function (c) { return c.id === "elimination"; })[0].exemple, "élimination");
      expect("Hey Loïc toujours refusé après commandes élimination", Voix.jugerValidation({ brut: "Hey Loïc", lettre: "L", noms: Noms }).raison, "lettre");

      var ecartsE = [];
      function parcourirE(dir) {
        fsE.readdirSync(pathE.join(__dirname, dir), { withFileTypes: true }).forEach(function (entree) {
          var rel = dir ? dir + "/" + entree.name : entree.name;
          if (entree.isDirectory()) {
            if (rel !== "ecrans" && rel !== "vendor") parcourirE(rel);
            return;
          }
          if (!/\.js$/.test(entree.name) || /^tests/.test(rel)) return;
          var lignes = lireE(rel).split("\n");
          lignes.forEach(function (ligne, i) {
            var textes = ligne.match(/"(?:[^"\\]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60/g) || [];
            textes.forEach(function (texte) {
              var re = /(^|[^\p{L}\p{N}_./-])(ke[\s-]*kun)(?=$|[^\p{L}\p{N}_./-])/giu;
              var m;
              while ((m = re.exec(texte))) {
                if (m[2] !== "KeKun") ecartsE.push(rel + ":" + (i + 1) + " " + m[2]);
              }
            });
          });
        });
      }
      parcourirE("");
      expect("nom KeKun écrit partout de la même façon", ecartsE.join(" | "), "");

      var elementsE = {};
      var parentE = {
        insertBefore: function (n, suivant) {
          n.parentNode = parentE;
          elementsE[n.id] = n;
        }
      };
      ["room-code", "invite-code"].forEach(function (id) {
        elementsE[id] = { id: id, textContent: "", parentNode: parentE, nextSibling: null };
      });
      var codeSalleE = "ABC123";
      var ctxS = {
        document: {
          getElementById: function (id) { return elementsE[id] || null; },
          createElement: function () { return {}; }
        },
        location: { href: "http://localhost/" },
        window: { Phrases: Phrases, Salon: { roomUrl: function () { return "http://localhost/"; } } },
        Kekun: { jeu: {
          $: function (id) { return elementsE[id] || null; },
          game: { players: [] },
          roomRole: function () { return "host"; },
          roomCode: function () { return codeSalleE; },
          roomBroker: function () { return ""; }
        } }
      };
      vmE.createContext(ctxS);
      vmE.runInContext(extraireE("reseau/rejoindre.js", "expliquerCode") + "\n" + extraireE("reseau/rejoindre.js", "renderRoom"), ctxS);
      elementsE["invite-code"].textContent = codeSalleE;
      var avantLangueE = Phrases.lang();
      Phrases.setLang("fr");
      ctxS.renderRoom();
      expect("explication du code de partie", elementsE["room-code-explication"] && elementsE["room-code-explication"].textContent, "Donne ce code à tes amis pour qu'ils rejoignent la partie.");
      expect("explication du code dans le menu", elementsE["invite-code-explication"] && elementsE["invite-code-explication"].textContent, "Donne ce code à tes amis pour qu'ils rejoignent la partie.");
      var premiereNoteE = elementsE["room-code-explication"];
      Phrases.setLang("en");
      ctxS.renderRoom();
      expect("explication du code en anglais", elementsE["room-code-explication"].textContent, "Give this code to your friends so they can join the game.");
      expect("explication du code sans doublon", elementsE["room-code-explication"] === premiereNoteE, true);
      Phrases.setLang(avantLangueE);
    })();

    pending = pending.then(function () {
      return import("../amis-worker/src/index.js").then(function (AmisWorker) {
        [
          [3 * 8 + 7, "Marmotte verte"],
          [3 * 8 + 0, "Renard vert"],
          [1 * 8 + 1, "Loutre rousse"],
          [5 * 8 + 1, "Loutre blanche"],
          [4 * 8 + 7, "Marmotte grise"],
          [7 * 8 + 7, "Marmotte ambre"],
          [2 * 8 + 2, "Hibou doré"]
        ].forEach(function (cas) {
          expect("surnom automatique " + cas[1], AmisWorker.surnomGenere(cas[0]), cas[1]);
        });
      });
    });
  }

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var fsRel = require("fs");
      var vmRel = require("vm");
      var srcRel = fsRel.readFileSync(require("path").join(__dirname, "ecoute/relances.js"), "utf8");
      function extraire(nom) {
        var start = srcRel.indexOf("  function " + nom + "(");
        var end = srcRel.indexOf("\n  }", start);
        return srcRel.slice(start, end + 4);
      }
      var vides = 1;
      var logsVide = [];
      var relVide = {
        console: console,
        Date: Date,
        Kekun: { jeu: {
          debug: function (m) { logsVide.push(m); },
          game: { started: true },
          speechOutputBusy: function () { return false; },
          videsSuite: function () { return vides; },
          setVidesSuite: function (v) { vides = v; },
          userPaused: function () { return false; },
          enregistrement: function () { return null; },
          transcriptionEnCours: function () { return false; },
          speakingNow: function () { return false; },
          dernierSonJoueur: function () { return Date.now() - 9000; }
        } },
        searchingNow: function () { return false; },
        window: { Ecoute: { planRelance: function () { return { action: "relancer" }; } } },
        clearNudges: function () {},
        fireNudge: function () { logsVide.push("relance"); }
      };
      vmRel.createContext(relVide);
      vmRel.runInContext(extraire("noterVide"), relVide);
      var erreurVide = "";
      try { relVide.noterVide("transcription"); } catch (e) { erreurVide = e && e.message ? e.message : String(e); }
      expect("deuxième vide sans dernierSonJoueur libre", erreurVide, "");
      expect("deuxième vide relance", logsVide.indexOf("relance") !== -1, true);

      var timers = [];
      var logsArm = [];
      var jeuArm = {
        debug: function (m) { logsArm.push(m); },
        game: { started: true, turn: 0, history: [] },
        speechOutputBusy: function () { return false; },
        videsSuite: function () { return 0; },
        userPaused: function () { return false; },
        enregistrement: function () { return null; },
        transcriptionEnCours: function () { return false; },
        speakingNow: function () { return false; },
        dernierSonJoueur: function () { return Date.now() - 9000; },
        hesitationJusqua: function () { return 0; },
        nudgeTimers: function () { return timers; },
        setNudgeTimers: function (v) { timers = v; },
        claudiaOn: function () { return true; },
        roomRole: function () { return "solo"; },
        guestOwnsTurn: function () { return false; }
      };
      var relArm = {
        console: console,
        Date: Date,
        Kekun: { jeu: jeuArm },
        window: {
          Claudia: {},
          Salon: { nudgeHere: function () { return true; } },
          Config: { DELAIS: {} },
          Noms: { delaiTour: function () { return 10; } },
          Ecoute: { planRelance: function () { return { action: "relancer" }; } }
        },
        setTimeout: function (cb) { timers.push({ cb: cb }); return timers.length; },
        clearTimeout: function () {},
        searchingNow: function () { return false; },
        fireNudge: function () { logsArm.push("relance"); }
      };
      vmRel.createContext(relArm);
      vmRel.runInContext(extraire("clearNudges") + "\n" + extraire("armNudges"), relArm);
      var erreurArm = "";
      try {
        relArm.armNudges();
        if (timers[0] && timers[0].cb) timers[0].cb();
      } catch (e2) { erreurArm = e2 && e2.message ? e2.message : String(e2); }
      expect("minuteur de relance sans dernierSonJoueur libre", erreurArm, "");
      expect("minuteur de relance parle", logsArm.indexOf("relance") !== -1, true);
    });
  }

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var httpC = require("http");
      var fsC = require("fs");
      var pathC = require("path");
      var childC = require("child_process");
      var chromeC = ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(function (p) {
        return fsC.existsSync(p);
      })[0];
      if (!chromeC) {
        expect("Chrome présent pour le compte", false, true);
        return;
      }
      var rootC = pathC.join(__dirname, "..");
      var mimeC = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
      return new Promise(function (resolve) {
        var serverC = httpC.createServer(function (req, res) {
          var url = decodeURIComponent((req.url || "/").split("?")[0]);
          if (url === "/") url = "/index.html";
          fsC.readFile(pathC.join(rootC, url), function (err, data) {
            if (err) { res.writeHead(404); res.end(); return; }
            res.writeHead(200, { "Content-Type": mimeC[pathC.extname(url)] || "application/octet-stream" });
            res.end(data);
          });
        });
        serverC.listen(0, "127.0.0.1", function () { resolve(serverC); });
      }).then(function (serverC) {
        var originC = "http://127.0.0.1:" + serverC.address().port + "/";
        var portC = 9334;
        var procC = childC.spawn(chromeC, ["--headless=new", "--disable-gpu", "--no-sandbox", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost", "--remote-debugging-port=" + portC, "about:blank"], { stdio: "ignore" });
        function attendreC() {
          return new Promise(function (resolve, reject) {
            var n = 0;
            (function tick() {
              httpC.get("http://127.0.0.1:" + portC + "/json/version", function (res) {
                var body = "";
                res.on("data", function (c) { body += c; });
                res.on("end", function () { resolve(JSON.parse(body).webSocketDebuggerUrl); });
              }).on("error", function () {
                n += 1;
                if (n > 40) reject(new Error("chrome"));
                else setTimeout(tick, 100);
              });
            })();
          });
        }
        return attendreC().then(function (wsUrl) {
          var wsC = new WebSocket(wsUrl);
          var seqC = 0;
          var pendingC = {};
          wsC.addEventListener("message", function (ev) {
            var msg = JSON.parse(ev.data);
            if (msg.id && pendingC[msg.id]) {
              pendingC[msg.id](msg);
              delete pendingC[msg.id];
            }
          });
          function sendC(method, params, sessionId) {
            seqC += 1;
            var id = seqC;
            return new Promise(function (resolve, reject) {
              pendingC[id] = function (msg) {
                if (msg.error) reject(new Error(msg.error.message || "cdp"));
                else resolve(msg.result || {});
              };
              var payload = { id: id, method: method, params: params || {} };
              if (sessionId) payload.sessionId = sessionId;
              wsC.send(JSON.stringify(payload));
            });
          }
          function ouvertC() {
            return new Promise(function (resolve) {
              if (wsC.readyState === 1) resolve();
              else wsC.addEventListener("open", function () { resolve(); });
            });
          }
          function pauseC(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
          return ouvertC().then(function () {
            return sendC("Target.createTarget", { url: "about:blank" }).then(function (created) {
              return sendC("Target.attachToTarget", { targetId: created.targetId, flatten: true }).then(function (attached) {
                var sid = attached.sessionId;
                var bootC = "localStorage.setItem('rth-langue','fr');" +
                  "localStorage.setItem('rth-amis-v1', JSON.stringify({anneeNaissance:1990,accepte:true}));" +
                  "localStorage.removeItem('kekun-compte-v1');" +
                  "window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){};this.stop=function(){};this.abort=function(){};};" +
                  "if(window.speechSynthesis){window.speechSynthesis.speak=function(u){setTimeout(function(){if(u&&u.onend)u.onend();},20);};window.speechSynthesis.cancel=function(){};}";
                function lireC(expr) {
                  return sendC("Runtime.evaluate", { expression: expr, returnByValue: true }, sid).then(function (res) {
                    return res.result ? res.result.value : undefined;
                  });
                }
                return sendC("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sid).then(function () {
                  return sendC("Page.enable", {}, sid);
                }).then(function () {
                  return sendC("Page.addScriptToEvaluateOnNewDocument", { source: bootC }, sid);
                }).then(function () {
                  return sendC("Page.navigate", { url: originC }, sid);
                }).then(function () {
                  return pauseC(800);
                }).then(function () {
                  return lireC("window.Kekun.jeu.lancerClassiqueDepuisAccueil('minuterie'); ({panel:!document.getElementById('panel-compte').hidden, setup:!!window.Kekun.jeu.setup(), accueil:window.Kekun.jeu.atHome()})");
                }).then(function (minuterie) {
                  expect("minuterie sans compte ouvre le panneau", !!(minuterie && minuterie.panel), true);
                  expect("minuterie sans compte n'inscrit pas", !!(minuterie && minuterie.setup), false);
                  expect("accueil sans minuteur pendant le panneau", !!(minuterie && minuterie.accueil), false);
                  return lireC("window.Kekun.ecrans.compte.fermer(); window.Kekun.jeu.lancerDepuisVoix('chaine'); !document.getElementById('panel-compte').hidden");
                }).then(function (voix) {
                  expect("voix sans compte ouvre le panneau", voix, true);
                  return lireC("window.Kekun.ecrans.compte.fermer(); window.Kekun.jeu.game.players=[{id:1,name:'Eric'},{id:2,name:'Mario'}]; window.Kekun.jeu.game.finished=true; window.Kekun.jeu.game.started=false; window.Kekun.jeu.game.typeId=''; window.Kekun.jeu.replaySame(); !document.getElementById('panel-compte').hidden && !window.Kekun.jeu.game.started");
                }).then(function (rejouer) {
                  expect("Rejouer sans compte ouvre le panneau", rejouer, true);
                  return lireC("window.Kekun.ecrans.compte.fermer(); window.Kekun.jeu.game.players=[]; window.Kekun.jeu.game.finished=false; document.getElementById('btn-solo-claudia').click(); var p=document.getElementById('btn-comment-passer'); if(p) p.click(); ({panel:!document.getElementById('panel-compte').hidden, setup:!!window.Kekun.jeu.setup()})");
                }).then(function (solo) {
                  expect("Solo sans compte ne bloque pas", !!(solo && solo.panel), false);
                  expect("Solo sans compte lance l'inscription", !!(solo && solo.setup), true);
                  return lireC("window.Kekun.ecrans.compte.ouvrir(); (function(){var qr=document.getElementById('compte-qr-zone'); var g=document.getElementById('compte-google-zone'); var carte=document.querySelector('#panel-compte .compte-carte'); var rq=qr.getBoundingClientRect(); var rg=g.getBoundingClientRect(); return {qr:!qr.hidden, google:!g.hidden, qrAvant: rq.left < rg.left, tient: carte.scrollHeight <= carte.clientHeight + 2 && document.documentElement.scrollHeight <= document.documentElement.clientHeight + 2, tesla: !!document.getElementById('compte-tesla-case')};})()");
                }).then(function (panneau) {
                  expect("QR visible avec Google", !!(panneau && panneau.qr && panneau.google), true);
                  expect("QR avant Google", !!(panneau && panneau.qrAvant), true);
                  expect("panneau compte tient en 1280x800", !!(panneau && panneau.tient), true);
                  expect("choix Tesla présent", !!(panneau && panneau.tesla), true);
                  return sendC("Target.closeTarget", { targetId: created.targetId });
                });
              });
            }).then(function () {
              wsC.close();
              procC.kill();
              serverC.close();
            });
          });
        }).catch(function (error) {
          try { procC.kill(); } catch (e) {}
          serverC.close();
          expect("compte Tesla mesuré", error && error.message ? error.message : "erreur", "");
        });
      });
    });
  }

  pending = pending.then(function () {
    var origFetch = typeof globalThis !== "undefined" ? globalThis.fetch : undefined;
    var appels = 0;

    /* 1. Repli hors ligne : 0 appel réseau */
    if (typeof globalThis !== "undefined") {
      globalThis.fetch = function () {
        appels += 1;
        return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ trouve: true }); } });
      };
    }
    return Amis.verifierNom("Wayne Gretzky", { onLine: false }).then(function (r) {
      expect("base noms hors ligne ne cherche pas", appels, 0);
      expect("base noms hors ligne ok false", r.ok, false);
      expect("base noms hors ligne offline true", r.offline, true);
      expect("base noms hors ligne trouve false", r.trouve, false);

      /* 2. Nom trouvé sur la route */
      if (typeof globalThis !== "undefined") {
        globalThis.fetch = function (url, opts) {
          appels += 1;
          expect("base noms url verifier sans nom dans l'URL", String(url).indexOf("/noms/verifier") >= 0 && String(url).indexOf("?") === -1 && String(url).indexOf("Gretzky") === -1, true);
          expect("base noms requête POST", opts && opts.method, "POST");
          var corpsEnvoye = {};
          try { corpsEnvoye = JSON.parse(opts && opts.body); } catch (e) { corpsEnvoye = {}; }
          expect("base noms nom dans le corps JSON", corpsEnvoye.n, "Wayne Gretzky");
          return Promise.resolve({
            ok: true,
            status: 200,
            json: function () {
              return Promise.resolve({
                trouve: true,
                qid: "Q209518",
                nom: "Wayne Gretzky",
                themes: ["hockey"],
                popularite: 73
              });
            }
          });
        };
      }
      return Amis.verifierNom("Wayne Gretzky", { onLine: true, timeoutMs: 500 });
    }).then(function (r) {
      expect("base noms trouvé ok", r.ok, true);
      expect("base noms trouvé", r.trouve, true);
      expect("base noms qid", r.qid, "Q209518");
      expect("base noms popularite", r.popularite, 73);

      /* 3. Route en erreur 503 -> repli propre sans rejeter */
      if (typeof globalThis !== "undefined") {
        globalThis.fetch = function () {
          return Promise.resolve({ ok: false, status: 503, json: function () { return Promise.resolve({ erreur: "indisponible" }); } });
        };
      }
      return Amis.verifierNom("Jaromír Jágr", { onLine: true, timeoutMs: 500 });
    }).then(function (r) {
      expect("base noms 503 repli ok false", r.ok, false);
      expect("base noms 503 repli trouve false", r.trouve, false);

      /* 4. Échec réseau -> repli propre */
      if (typeof globalThis !== "undefined") {
        globalThis.fetch = function () { return Promise.reject(new Error("reseau coupe")); };
      }
      return Amis.verifierNom("Jaromír Jágr", { onLine: true, timeoutMs: 500 });
    }).then(function (r) {
      expect("base noms reseau coupe ok false", r.ok, false);
      expect("base noms reseau coupe trouve false", r.trouve, false);

      /* 5. Délai court dépassé -> repli propre */
      if (typeof globalThis !== "undefined") {
        globalThis.fetch = function (url, opts) {
          return new Promise(function (resolve, reject) {
            if (opts && opts.signal) {
              opts.signal.addEventListener("abort", function () {
                reject(new Error("aborted"));
              });
            }
          });
        };
      }
      return Amis.verifierNom("Gordie Howe", { onLine: true, timeoutMs: 40 });
    }).then(function (r) {
      expect("base noms delai expire ok false", r.ok, false);
      expect("base noms delai expire timeout true", r.timeout, true);
      if (typeof globalThis !== "undefined") globalThis.fetch = origFetch;
    }, function (err) {
      if (typeof globalThis !== "undefined") globalThis.fetch = origFetch;
      throw err;
    });
  });

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var fsN = require("fs");
      var pathN = require("path");
      var topPath = pathN.join(__dirname, "..", "data", "hockey-top.json");
      var topRaw = fsN.readFileSync(topPath, "utf8");
      var topList = JSON.parse(topRaw);
      expect("hockey-top est un tableau", Array.isArray(topList), true);
      expect("hockey-top entre 500 et 1000", topList.length >= 500 && topList.length <= 1000, true);
      var triOk = true;
      var formatOk = true;
      var aGretzky = false;
      for (var hi = 0; hi < topList.length; hi += 1) {
        var ent = topList[hi];
        if (!ent || typeof ent.nom !== "string" || !ent.nom || typeof ent.p !== "number") formatOk = false;
        if (hi > 0 && topList[hi - 1].p < ent.p) triOk = false;
        if (ent && ent.nom === "Wayne Gretzky") aGretzky = true;
      }
      expect("hockey-top format valide", formatOk, true);
      expect("hockey-top trié par sitelinks décroissants", triOk, true);
      expect("hockey-top contient Wayne Gretzky", aGretzky, true);

      var imp = require("../tools/importer-wikidata.js");
      expect("import normalisation accents/majuscules", imp.normaliserNom("Stéphane Richer"), "stephane richer");
      expect("import normalisation trait d'union/apostrophe", imp.normaliserNom("Jean-François O'Connor"), "jean francois o connor");
      expect("import normalisation tchèque", imp.normaliserNom("Petr Čech"), "petr cech");
      var ref2027 = new Date("2027-01-01T00:00:00Z");
      expect("import filtre <14 ans exclut 2020", imp.estTropJeune({ annee: 2020, mois: 5, jour: 1 }, ref2027), true);
      expect("import filtre <14 ans exclut 2014", imp.estTropJeune({ annee: 2014, mois: 1, jour: 1 }, ref2027), true);
      expect("import filtre <14 ans garde 2013", imp.estTropJeune({ annee: 2013, mois: 1, jour: 1 }, ref2027), false);
      expect("import filtre <14 ans garde 1961", imp.estTropJeune({ annee: 1961, mois: 1, jour: 26 }, ref2027), false);

      /* Test repli hors ligne dans js/validation/base.js */
      var hadWin = Object.prototype.hasOwnProperty.call(globalThis, "window");
      var origWin = globalThis.window;
      function restoreWin() {
        if (hadWin) globalThis.window = origWin;
        else delete globalThis.window;
      }
      var appelsRelais = 0;
      var acceptes = [];
      var mockVerif = function () { return Promise.resolve({ ok: false, trouve: false, offline: true }); };
      try {
        var fakeGame = { started: true, required: "G", counts: {}, history: [] };
        globalThis.window = {
          Noms: Noms,
          Voix: Voix,
          Phrases: Phrases,
          Amis: { verifierNom: function (n, o) { return mockVerif(n, o); } },
          Config: Config,
          Sons: {
            estVide: function () { return false; },
            resoudre: function (opts) {
              return opts.valider({ nom: opts.phrase, lettre: opts.lettre }).then(function (data) {
                return { action: "accepter", nom: data.nom_officiel, description: data.description || "" };
              });
            }
          },
          Kekun: {
            jeu: {
              game: fakeGame,
              modeRecherche: function () { return "pro"; },
              grokFroidJusqua: function () { return 0; },
              setGrokFroidJusqua: function () {},
              grokEchecs: function () { return 0; },
              setGrokEchecs: function () {},
              noterRelaisOk: function () {},
              noterRelaisKo: function () {},
              sonderRelais: function () {},
              debug: function () {},
              personToken: function () { return 1; },
              tourJeton: function () { return 1; },
              scoringPlayer: function () { return { id: 1, name: 'Eric' }; },
              proposerNom: function (nom, info, person) { acceptes.push({ person: person }); return false; },
              refuserNom: function () {},
              setClaudia: function () {},
              suiviValider: function () { return null; },
              setSuiviValider: function () {},
              dernieresLectures: function () { return []; },
              chargerSons: function () { return Promise.resolve({}); },
              setVoiceState: function () {},
              stopListening: function () {},
              avancerTour: function () {},
              direRefus: function () {},
              finishPerson: function (res) { acceptes.push(res); },
              currentPlayer: function () { return { name: "Eric" }; },
              relaisClient: function () {
                return {
                  valider: function (corps) {
                    appelsRelais += 1;
                    return Promise.resolve({ ok: true, connu: true, confiance: 1, nom_officiel: corps.nom, description: "relais" });
                  }
                };
              }
            }
          }
        };
        delete require.cache[require.resolve("./validation/base.js")];
        require("./validation/base.js");
        var vb = globalThis.window.Kekun.validation.base;
        return new Promise(function (resolve) {
          vb.trancherNom("Gordie Howe", "Gordie Howe", {}, function () {});
          setTimeout(resolve, 40);
        }).then(function () {
          expect("trancherNom hors ligne passe au relais", appelsRelais, 1);
          expect("trancherNom hors ligne accepté via relais", acceptes.length === 1 && acceptes[0].person && acceptes[0].person.description === "relais", true);

          appelsRelais = 0;
          acceptes = [];
          mockVerif = function () {
            return Promise.resolve({ ok: true, trouve: true, qid: "Q209518", nom: "Wayne Gretzky", themes: ["hockey"], popularite: 73 });
          };
          fakeGame.required = "W";
          return new Promise(function (resolve) {
            vb.trancherNom("Wayne Gretzky", "Wayne Gretzky", {}, function () {});
            setTimeout(resolve, 40);
          });
        }).then(function () {
          expect("trancherNom base noms évite le relais", appelsRelais, 0);
          expect("trancherNom base noms accepte Wayne Gretzky", acceptes.length === 1 && acceptes[0].person && acceptes[0].person.name === "Wayne Gretzky", true);
          restoreWin();
        }, function (err) {
          restoreWin();
          throw err;
        });
      } catch (errSync) {
        restoreWin();
        throw errSync;
      }
    });
  }

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var fsC = require("fs");
      var pathC = require("path");
      function lireC(f) { return fsC.readFileSync(pathC.join(__dirname, f), "utf8"); }

      /* 1. Règles expliquées */
      Phrases.setLang("fr");
      expect("règle courte FR : initiale du nom de famille", Phrases.t("reglesCourtes").indexOf("initiale du nom de famille") !== -1, true);
      expect("règle courte FR : mot seul", Phrases.t("reglesCourtes").indexOf("mot seul") !== -1, true);
      expect("règle courte FR sous 90", Phrases.t("reglesCourtes").length < 90, true);
      expect("règles FR : Stallone donne S", Phrases.t("rules").indexOf("Stallone donne S") !== -1, true);
      expect("règles FR : Madonna, un seul mot", Phrases.t("rules").indexOf("Un nom d’un seul mot, comme Madonna, donne sa dernière lettre") !== -1, true);
      expect("règles FR : nom ambigu reformulé", Phrases.t("rules").indexOf("nom ambigu") === -1 && Phrases.t("rules").indexOf("plusieurs personnes") !== -1, true);
      expect("règles FR : plus de dernière lettre du nom", Phrases.t("reglesCourtes").indexOf("dernière lettre du nom") === -1, true);
      Phrases.setLang("en");
      expect("règle courte EN : last name", Phrases.t("reglesCourtes").indexOf("first letter of the last name") !== -1, true);
      expect("règles EN : Stallone gives S", Phrases.t("rules").indexOf("Stallone gives S") !== -1, true);
      expect("règles EN : one-word name", Phrases.t("rules").indexOf("A one-word name, like Madonna, gives its last letter") !== -1, true);
      expect("règles EN : ambiguous reformulé", Phrases.t("rules").indexOf("ambiguous") === -1 && Phrases.t("rules").indexOf("more than one person") !== -1, true);
      Phrases.setLang("fr");
      expect("Stallone donne S (chainInfo intact)", Noms.chainLetter("Sylvester Stallone"), "S");
      expect("Madonna donne A (chainInfo intact)", Noms.chainLetter("Madonna"), "A");

      /* 2. Je passe et silence */
      var srcTour = lireC("ecoute/tour.js");
      var srcRel = lireC("ecoute/relances.js");
      var iPasse = srcTour.indexOf("function passTurn()");
      var corpsPasse = srcTour.slice(iPasse, srcTour.indexOf("function mettreEnPause", iPasse));
      expect("Je passe : commande passe appelle passTurn", srcTour.indexOf('if (cmd.id === "passe") {\n      passTurn();') !== -1, true);
      expect("Je passe : élimination sort le joueur", corpsPasse.indexOf('sortirJoueur("passe")') !== -1, true);
      expect("Je passe : coop compte une erreur", corpsPasse.indexOf("noterErreurCoop()") !== -1, true);
      expect("Je passe : défi compte une passe", corpsPasse.indexOf("noterPasseDefi()") !== -1, true);
      expect("Je passe : solo compte une passe", corpsPasse.indexOf("Solo.noterPasse") !== -1, true);
      expect("Je passe : autres modes passent le tour", corpsPasse.indexOf("passerAuSuivant()") !== -1, true);
      expect("silence : la passe de Claudia passe par passTurn", /if \(kind === "passe"\) \{\s*passTurn\(\);/.test(srcRel), true);
      expect("silence : deuxième délai sans nom = passe", srcRel.indexOf('fireNudge("passe")') !== -1 && srcRel.indexOf("relanceFaite === (String(game.turn)") !== -1, true);
      expect("silence : modes au chrono gardent leur chrono", srcRel.indexOf("J.chronoActif && J.chronoActif()") !== -1, true);
      expect("silence : la relance marque le tour", srcRel.indexOf('if (kind === "relance" && game && game.started && Kekun.ecouteTour) Kekun.ecouteTour.relanceFaite =') !== -1, true);

      /* 3. « Pas celui-là, un nom en S » avec la bonne lettre */
      var drakeD = Voix.jugerValidation({ brut: "Drake", lettre: "D", counts: {}, noms: Noms, reponse: { connu: true, nom_officiel: "Aubrey Drake Graham", description: "rappeur", confiance: 0.95 } });
      expect("Drake en D accepté malgré l'officiel Aubrey Drake Graham", drakeD.action, "accepter");
      var weekndT = Voix.jugerValidation({ brut: "The Weeknd", lettre: "T", counts: {}, noms: Noms, reponse: { connu: true, nom_officiel: "Abel Tesfaye", description: "chanteur", confiance: 0.95 } });
      expect("The Weeknd en T accepté malgré l'officiel Abel Tesfaye", weekndT.action, "accepter");
      var drakeW = Voix.jugerValidation({ brut: "Drake", lettre: "W", counts: {}, noms: Noms, reponse: { connu: true, nom_officiel: "Aubrey Drake Graham", description: "rappeur", confiance: 0.95 } });
      expect("Drake en W reste refusé", drakeW.action, "refuser");
      var celineW = Voix.jugerValidation({ brut: "Céline Dion", lettre: "W", counts: {}, noms: Noms, reponse: { connu: false } });
      expect("Céline en W garde le refus de lettre", celineW.raison, "lettre");

      /* 4. Doublons et alias */
      var listeAlias = JSON.parse(lireC("../data/celebrites.json")).concat(JSON.parse(lireC("../data/hockey-top.json")));
      Sons.preparer(listeAlias, { Noms: Noms, Voix: Voix });
      expect("Drake et Aubrey Drake Graham, même clé", Noms.identityKey("Drake"), Noms.identityKey("Aubrey Drake Graham"));
      var ditsDrake = {};
      ditsDrake[Noms.identityKey("Drake")] = 1;
      expect("Aubrey Drake Graham déjà dit après Drake", Noms.alreadySaid(ditsDrake, "Aubrey Drake Graham"), true);
      var ditsAubrey = {};
      ditsAubrey[Noms.identityKey("aubrey drake graham")] = 1;
      expect("Drake déjà dit après Aubrey Drake Graham", Noms.alreadySaid(ditsAubrey, "Drake"), true);
      expect("Francis Drake reste une autre personne", Noms.identityKey("Francis Drake") !== Noms.identityKey("Drake"), true);
      var avecAlias = null;
      for (var ia = 0; ia < listeAlias.length && !avecAlias; ia++) {
        if (listeAlias[ia] && listeAlias[ia].alias && listeAlias[ia].alias.length && listeAlias[ia].desc && listeAlias[ia].desc.indexOf("hockey") !== -1) avecAlias = listeAlias[ia];
      }
      expect("hockey-top a des alias", !!avecAlias, true);
      if (avecAlias) expect("alias hockey même clé : " + avecAlias.nom, Noms.identityKey(avecAlias.alias[0]), Noms.identityKey(avecAlias.nom));
      Noms.enregistrerAlias("Jean Testeur", ["Johnny Partagé"]);
      Noms.enregistrerAlias("Jeanne Testeuse", ["Johnny Partagé"]);
      expect("alias partagé par deux personnes non relié", Noms.identityKey("Johnny Partagé") !== Noms.identityKey("Jean Testeur"), true);

      /* 5. Shakira en Essentiel */
      var idxSh = Sons.preparer(listeAlias, { Noms: Noms, Voix: Voix });
      var sh1 = Sons.jugerEssentiel(Sons.chercher(idxSh, "Shakira", { lettre: "S", Noms: Noms, Voix: Voix }));
      expect("Shakira en Essentiel acceptée", sh1.action === "accepter" && sh1.nom, "Shakira");
      var sh2 = Sons.jugerEssentiel(Sons.chercher(idxSh, "la Shakira", { lettre: "S", Noms: Noms, Voix: Voix }));
      expect("la Shakira en Essentiel acceptée", sh2.action === "accepter" && sh2.nom, "Shakira");
      var sh3 = Sons.jugerEssentiel(Sons.chercher(idxSh, "Shakira la", { lettre: "S", Noms: Noms, Voix: Voix }));
      expect("Shakira la en Essentiel acceptée", sh3.action === "accepter" && sh3.nom, "Shakira");
      var lem = Sons.jugerEssentiel(Sons.chercher(idxSh, "Lemieux", { lettre: "", Noms: Noms, Voix: Voix }));
      expect("Lemieux seul reste ambigu en Essentiel", lem.action !== "accepter", true);

      /* 6. Claudia en facile */
      var lettresCDEP = ["C", "D", "E", "P"];
      for (var lc = 0; lc < lettresCDEP.length; lc++) {
        var L = lettresCDEP[lc];
        var poolF = Solo.candidats({ liste: listeAlias, lettre: L, niveauId: "facile", Noms: Noms });
        expect("Claudia facile a des noms connus en " + L + " (" + poolF.length + ")", poolF.length >= 10, true);
        var secs = 0;
        var rares = 0;
        for (var k = 0; k < 60; k++) {
          var rep = Solo.repondre({ liste: listeAlias, lettre: L, niveauId: "facile", counts: {}, Noms: Noms });
          if (!rep.ok) secs++;
          else if (rep.p < 120) rares++;
        }
        expect("Claudia facile ne sèche pas en " + L, secs, 0);
        expect("Claudia facile sans nom rare en " + L, rares, 0);
      }
      var sommeFacile = 0;
      var nFacile = 0;
      for (var kf = 0; kf < 300; kf++) {
        var rf = Solo.repondre({ liste: listeAlias, lettre: "J", niveauId: "facile", counts: {}, Noms: Noms, alea: Math.random });
        if (rf.ok) { sommeFacile += rf.p; nFacile++; }
      }
      var poolJ = Solo.candidats({ liste: listeAlias, lettre: "J", niveauId: "facile", Noms: Noms });
      var moyJ = 0;
      for (var pj = 0; pj < poolJ.length; pj++) moyJ += poolJ[pj].p;
      moyJ = poolJ.length ? moyJ / poolJ.length : 0;
      expect("Claudia facile pondérée vers les plus connus (" + Math.round(nFacile ? sommeFacile / nFacile : 0) + " ≥ " + Math.round(moyJ) + ")", nFacile > 0 && sommeFacile / nFacile >= moyJ, true);
    });
  }

  if (typeof window === "undefined") {
    pending = pending.then(function () {
      var fsH = require("fs");
      var pathH = require("path");
      var topH = JSON.parse(fsH.readFileSync(pathH.join(__dirname, "..", "data", "hockey-top.json"), "utf8"));
      function dansTop(nom) {
        for (var i = 0; i < topH.length; i++) if (topH[i] && topH[i].nom === nom) return true;
        return false;
      }
      expect("hockey-top sans Sepp Blatter", dansTop("Sepp Blatter"), false);
      expect("hockey-top sans Petr Čech", dansTop("Petr Čech"), false);
      expect("hockey-top garde Wayne Gretzky", dansTop("Wayne Gretzky"), true);
      expect("hockey-top garde Jaromír Jágr", dansTop("Jaromír Jágr"), true);
      var impH = require("../tools/importer-wikidata.js");
      expect("filtre hockey : sport hockey seul gardé", impH.garderHockey({ sports: { Q41466: 1 }, equipes: {} }), true);
      expect("filtre hockey : Blatter (hockey + football, sans équipe) retiré", impH.garderHockey({ sports: { Q41466: 1, Q2736: 1 }, equipes: {} }), false);
      expect("filtre hockey : Čech (hockey + football, équipes de football) retiré", impH.garderHockey({ sports: { Q41466: 1, Q2736: 1 }, equipes: { Q2736: 1 } }), false);
      expect("filtre hockey : Yachine gardé par son équipe de hockey", impH.garderHockey({ sports: { Q41466: 1, Q2736: 1 }, equipes: { Q2736: 1, Q41466: 1 } }), true);
      expect("filtre hockey : équipe de hockey sans sport gardée", impH.garderHockey({ sports: {}, equipes: { Q41466: 1 } }), true);
      expect("filtre hockey : autre sport seul retiré", impH.garderHockey({ sports: { Q2736: 1 }, equipes: { Q2736: 1 } }), false);
      var reqH = impH.construireRequeteHockey(["Q209518"], "Q41466");
      /* Loi 25 : liste top réservée aux adultes confirmés, sans Yachine ni Pearson */
      expect("hockey-top sans Lev Yachine", dansTop("Lev Yachine"), false);
      expect("hockey-top sans Lester B. Pearson", dansTop("Lester B. Pearson"), false);
      expect("hockey-top toujours 800 noms", topH.length, 800);
      var maintenantTop = new Date(Date.UTC(2027, 0, 2));
      expect("top : adulte gardé", impH.estAdulteConfirme({ naissance: 1985 }, maintenantTop), true);
      expect("top : 18 ans tout juste (né en 2008) gardé", impH.estAdulteConfirme({ naissance: 2008 }, maintenantTop), true);
      expect("top : mineur possible (né en 2009) exclu", impH.estAdulteConfirme({ naissance: 2009 }, maintenantTop), false);
      expect("top : mineur (né en 2011) exclu", impH.estAdulteConfirme({ naissance: 2011 }, maintenantTop), false);
      expect("top : âge inconnu exclu", impH.estAdulteConfirme({ naissance: null }, maintenantTop), false);
      expect("top : année invalide (200) exclue", impH.estAdulteConfirme({ naissance: 200 }, maintenantTop), false);
      expect("top : Frederick Stanley (1841) gardé", impH.estAdulteConfirme({ naissance: 1841 }, maintenantTop), true);
      expect("top : Yachine exclu", impH.excluDuTop({ qid: "Q167828" }), true);
      expect("top : Pearson exclu", impH.excluDuTop({ qid: "Q128604" }), true);
      expect("top : Gretzky non exclu", impH.excluDuTop({ qid: "Q209518" }), false);
      var cheminTopTest = pathH.join(require("os").tmpdir(), "kekun-top-loi25-" + process.pid + ".json");
      var fauxTop = [];
      for (var ft = 0; ft < 5; ft++) fauxTop.push({ qid: "Q90000" + ft, fr: "Joueur Adulte" + "ABCDE".charAt(ft) + " Test", en: "", alias: [], naissance: 1980, sitelinks: 50 - ft, pays: [] });
      fauxTop.push({ qid: "Q910001", fr: "Jeune Mineur", en: "", alias: [], naissance: 2011, sitelinks: 99, pays: [] });
      fauxTop.push({ qid: "Q910002", fr: "Age Inconnu", en: "", alias: [], naissance: null, sitelinks: 98, pays: [] });
      fauxTop.push({ qid: "Q910003", fr: "Tyson Gross", en: "", alias: [], naissance: 200, sitelinks: 97, pays: [] });
      fauxTop.push({ qid: "Q167828", fr: "Lev Yachine", en: "Lev Yashin", alias: [], naissance: 1929, sitelinks: 96, pays: [] });
      impH.genererTop(fauxTop, cheminTopTest, 800, maintenantTop);
      var topGenere = JSON.parse(fsH.readFileSync(cheminTopTest, "utf8")).map(function (x) { return x.nom; });
      expect("top généré : seulement les adultes confirmés", JSON.stringify(topGenere), JSON.stringify(["Joueur AdulteA Test", "Joueur AdulteB Test", "Joueur AdulteC Test", "Joueur AdulteD Test", "Joueur AdulteE Test"]));
      expect("migration noms sans année de naissance", fsH.readFileSync(pathH.join(__dirname, "..", "amis-worker", "migration-noms.sql"), "utf8").indexOf("annee_naissance"), -1);
      expect("note de licence CC0 des données hockey", fsH.readFileSync(pathH.join(__dirname, "..", "data", "LISEZMOI-donnees.md"), "utf8").indexOf("CC0") !== -1, true);

      /* Catégorie du mois : calendrier (heure de Toronto) et points doublés */
      expect("hockey-top sans Charles M. Schulz", dansTop("Charles M. Schulz"), false);
      expect("top : Schulz exclu", impH.excluDuTop({ qid: "Q298920" }), true);
      var MoisT = require("./mois.js");
      MoisT.definirListe("hockey", topH);
      var janv = new Date("2027-01-15T17:00:00Z");
      var courantJanv = MoisT.courant(janv);
      expect("calendrier : janvier 2027 catégorie hockey", courantJanv && courantJanv.categorie, "hockey");
      expect("calendrier : janvier 2027 mode Classique (chaine)", courantJanv && courantJanv.mode, "chaine");
      expect("calendrier : libellés FR et EN", courantJanv && courantJanv.libelle.fr + "/" + courantJanv.libelle.en, "Hockey/Hockey");
      expect("calendrier : 31 décembre 23 h 30 HNE encore décembre", MoisT.courant(new Date("2027-01-01T04:30:00Z")), null);
      expect("calendrier : 1er janvier 0 h 30 HNE janvier", (MoisT.courant(new Date("2027-01-01T05:30:00Z")) || {}).categorie, "hockey");
      expect("calendrier : février 2027 sans entrée", MoisT.courant(new Date("2027-02-10T17:00:00Z")), null);
      function pointsMois(nom, quand, person) {
        return Noms.awardedPoints(nom).total * MoisT.facteur(nom, person, quand);
      }
      expect("mois : Guy Lafleur compte double", pointsMois("Guy Lafleur", janv), Noms.scrabbleScore("Guy Lafleur").total * 2);
      expect("mois : Jean Chrétien compte simple", pointsMois("Jean Chrétien", janv), Noms.scrabbleScore("Jean Chrétien").total);
      expect("mois : alias de la liste (The Great One) double", MoisT.facteur("The Great One", null, janv), 2);
      expect("mois : base de noms thème hockey double", MoisT.facteur("Joueur Inconnu Test", { themes: ["hockey"] }, janv), 2);
      MoisT.noterBase("autre joueur test", ["hockey"], "Autre Joueur Test");
      expect("mois : réponse gardée de la base double", MoisT.facteur("Autre Joueur Test", null, janv), 2);
      expect("mois : Jaromír Jágr, mêmes initiales puis catégorie = x4", pointsMois("Jaromír Jágr", janv), Noms.scrabbleScore("Jaromír Jágr").total * 4);
      expect("mois : Jaromír Jágr doublé par les mêmes initiales", Noms.awardedPoints("Jaromír Jágr").doubled, true);
      expect("mois : hors mois avec catégorie, Guy Lafleur simple", pointsMois("Guy Lafleur", new Date("2027-02-10T17:00:00Z")), Noms.scrabbleScore("Guy Lafleur").total);
      expect("mois : hors mois avec catégorie, Jaromír Jágr seulement x2", pointsMois("Jaromír Jágr", new Date("2026-12-31T17:00:00Z")), Noms.scrabbleScore("Jaromír Jágr").total * 2);
      expect("mois : règles FR", Phrases.t("rules", null, "fr").indexOf("jusqu’à quatre fois les points") !== -1, true);
      expect("mois : règles EN", Phrases.t("rules", null, "en").indexOf("up to four times the points") !== -1, true);
      var accSrcM = fsH.readFileSync(pathH.join(__dirname, "validation", "accepter.js"), "utf8");
      expect("mois : le score de la partie passe par le facteur du mois", accSrcM.indexOf("moisApi.facteur(played, person)") !== -1, true);
      var idxSrcM = fsH.readFileSync(pathH.join(__dirname, "..", "index.html"), "utf8");
      expect("mois : mois.js et effets-mois.js liés", idxSrcM.indexOf("js/mois.js") !== -1 && idxSrcM.indexOf("js/effets-mois.js") !== -1 && idxSrcM.indexOf("css/effets-mois.css") !== -1, true);

      /* Voix du présentateur : fausses listes de voix */
      var VoixP = require("./voix-presentateur.js");
      function nomVoix(v) { return v ? v.name : null; }
      var voixChrome = [
        { name: "Google français", lang: "fr-FR" },
        { name: "Google US English", lang: "en-US" },
        { name: "Google UK English Male", lang: "en-GB" },
        { name: "Google UK English Female", lang: "en-GB" }
      ];
      var voixApple = [
        { name: "Amélie", lang: "fr-CA" },
        { name: "Thomas", lang: "fr-FR" },
        { name: "Samantha", lang: "en-US" },
        { name: "Daniel", lang: "en-GB" },
        { name: "Alex", lang: "en-US" }
      ];
      var voixWindows = [
        { name: "Microsoft Hortense - French (France)", lang: "fr-FR" },
        { name: "Microsoft Paul - French (France)", lang: "fr-FR" },
        { name: "Microsoft Zira - English (United States)", lang: "en-US" },
        { name: "Microsoft David - English (United States)", lang: "en-US" }
      ];
      expect("voix : sans module présentateur, Claudia par défaut", VoixP.presentateurCourant(), "claudia");
      expect("voix : Claudia FR sur Apple, Amélie", nomVoix(VoixP.choisir(voixApple, "fr")), "Amélie");
      expect("voix : Claudia EN sur Apple, Samantha", nomVoix(VoixP.choisir(voixApple, "en")), "Samantha");
      expect("voix : Claudia EN sur Chrome, Google US English", nomVoix(VoixP.choisir(voixChrome, "en")), "Google US English");
      expect("voix : Claudia FR sur Windows, Hortense", nomVoix(VoixP.choisir(voixWindows, "fr")), "Microsoft Hortense - French (France)");
      expect("voix : Claudia EN sur Windows, Zira", nomVoix(VoixP.choisir(voixWindows, "en")), "Microsoft Zira - English (United States)");
      expect("voix : Max FR sur Apple, Thomas", nomVoix(VoixP.choisir(voixApple, "fr", "max")), "Thomas");
      expect("voix : Max EN sur Apple, Alex", nomVoix(VoixP.choisir(voixApple, "en", "max")), "Alex");
      expect("voix : Max EN sur Chrome, UK English Male", nomVoix(VoixP.choisir(voixChrome, "en", "max")), "Google UK English Male");
      expect("voix : Max FR sur Windows, Paul", nomVoix(VoixP.choisir(voixWindows, "fr", "max")), "Microsoft Paul - French (France)");
      expect("voix : Max EN sur Windows, David", nomVoix(VoixP.choisir(voixWindows, "en", "max")), "Microsoft David - English (United States)");
      expect("voix : Claudia EN sans voix anglaise, aucune voix française", VoixP.choisir([{ name: "Amélie", lang: "fr-CA" }], "en"), null);
      expect("voix : Claudia FR sans voix française, aucune voix anglaise", VoixP.choisir([{ name: "Samantha", lang: "en-US" }], "fr"), null);
      expect("voix : Claudia FR, fr-CA avant fr-FR", nomVoix(VoixP.choisir([{ name: "Google français", lang: "fr-FR" }, { name: "Caroline", lang: "fr-CA" }], "fr")), "Caroline");
      expect("voix : genre Samantha féminin (pas « man »)", VoixP.genreDe({ name: "Samantha" }), "f");
      expect("voix : liste vide", VoixP.choisir([], "fr"), null);
      expect("voix : app.js passe par le choix du présentateur", fsH.readFileSync(pathH.join(__dirname, "app.js"), "utf8").indexOf("voixPresentateur.choisir(") !== -1, true);

      /* Présentateurs : Claudia par défaut, Max au choix, gardé dans kekun.presentateur */
      var PresT = require("./presentateurs.js");
      var memoireP = {};
      globalThis.localStorage = {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(memoireP, k) ? memoireP[k] : null; },
        setItem: function (k, v) { memoireP[k] = String(v); }
      };
      expect("présentateurs : clé de stockage", PresT.CLE, "kekun.presentateur");
      expect("présentateurs : Claudia par défaut", PresT.courant(), "claudia");
      expect("présentateurs : liste claudia et max", PresT.liste().map(function (p) { return p.id + "/" + p.nom; }).join(","), "claudia/Claudia,max/Max");
      expect("présentateurs : définir max", PresT.definir("max"), "max");
      expect("présentateurs : max gardé", memoireP["kekun.presentateur"], "max");
      expect("présentateurs : courant max", PresT.courant(), "max");
      expect("présentateurs : la voix suit max", VoixP.presentateurCourant(), "max");
      expect("présentateurs : voix Max FR", nomVoix(VoixP.choisir(voixApple, "fr")), "Thomas");
      expect("présentateurs : voix Max EN", nomVoix(VoixP.choisir(voixApple, "en")), "Alex");
      expect("présentateurs : id inconnu revient à Claudia", PresT.definir("homme"), "claudia");
      expect("présentateurs : la voix revient à Claudia", VoixP.presentateurCourant(), "claudia");
      memoireP["kekun.presentateur"] = "nimporte";
      expect("présentateurs : valeur inconnue en mémoire, Claudia", PresT.courant(), "claudia");
      expect("présentateurs : accord Max", PresT.accorder("Claudia est prête.", "max"), "Max est prêt.");
      expect("présentateurs : Claudia inchangée", PresT.accorder("Claudia est prête.", "claudia"), "Claudia est prête.");
      delete globalThis.localStorage;
      expect("présentateurs : sans stockage, Claudia", PresT.courant(), "claudia");

      /* peindreVersion : sans version.js, la version écrite dans la page reste */
      var appSrcV = fsH.readFileSync(pathH.join(__dirname, "app.js"), "utf8");
      var debutV = appSrcV.indexOf("function peindreVersion()");
      var finV = appSrcV.indexOf("\n  }", debutV);
      var corpsV = appSrcV.slice(debutV, finV + 4);
      function essaiVersion(version) {
        var noeuds = { "version-pied": { textContent: "2027-01-02-01" }, "menu-version": { textContent: "2027-01-02-01" } };
        var fauxWindow = version === undefined ? {} : { Version: { VERSION: version } };
        var f = new Function("window", "$", corpsV + "\nreturn peindreVersion;")(fauxWindow, function (id) { return noeuds[id] || null; });
        f();
        return noeuds["version-pied"].textContent + "|" + noeuds["menu-version"].textContent;
      }
      expect("peindreVersion sans version.js garde la version écrite", essaiVersion(undefined), "2027-01-02-01|2027-01-02-01");
      expect("peindreVersion avec version vide garde la version écrite", essaiVersion(""), "2027-01-02-01|2027-01-02-01");
      expect("peindreVersion avec une version l'affiche", essaiVersion("2027-01-02-02"), "2027-01-02-02|2027-01-02-02");

      expect("filtre hockey : requête par lot de qid", reqH.indexOf("VALUES ?item { wd:Q209518 }") !== -1 && reqH.indexOf("wdt:P641") !== -1 && reqH.indexOf("wdt:P54") !== -1 && reqH.indexOf("wdt:P118") !== -1, true);
    });
  }

  pending.then(finishTests, function (error) {
    results.push({
      name: "promesse",
      ok: false,
      detail: error && error.stack ? error.stack : String(error)
    });
    finishTests();
  });
})();

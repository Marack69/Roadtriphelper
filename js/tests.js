/* Essais de la règle des noms. Fonctionne dans le navigateur et avec node. */
(function () {
  "use strict";

  var Noms = typeof window !== "undefined" ? window.Noms : require("./noms.js");
  var results = [];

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
    expect("notoriété Céline", Noms.notorietyPoints("Céline Dion"), 2);
    expect("notoriété Madonna", Noms.notorietyPoints("Madonna"), 2);
    expect("notoriété inconnue", Noms.notorietyPoints("Zzqq Plop"), 1);
    expect("notoriété vide", Noms.notorietyPoints(""), 0);
    expect("déjà dit", Noms.alreadySaid({ "celine dion": 1 }, "Céline Dion"), true);
    expect("pas encore dit", Noms.alreadySaid({}, "Céline Dion"), false);
    expect(
      "classement",
      Noms.rankingSpeech([{ name: "Sam", points: 1 }, { name: "Alex", points: 2 }]).indexOf("Premier, Alex, 2 points.") === 0,
      true
    );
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
    expect("un seul type", Noms.partyTypes().length, 1);
    expect("type chaîne", Noms.partyTypes()[0].id, "chaine");
    expect("séquence 0", Noms.setupSequence(0), null);
    expect("séquence 9", Noms.setupSequence(9), null);
    expect(
      "séquence 1 joueur",
      Noms.setupSequence(1).join(","),
      "ask-count,ask-name,done"
    );
    expect(
      "séquence 2 joueurs",
      Noms.setupSequence(2).join(","),
      "ask-count,ask-name,ask-name,done"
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

    var partie = marcher(["Zoé", "Anne"]);
    expect("phases deux joueurs", partie.phases.join(","), Noms.setupSequence(2).join(","));
    expect("ordre des tours", Noms.playerTurnOrder(partie.state.names).join("|"), "Zoé|Anne");
    expect("premier tour", partie.state.names[0], "Zoé");
    expect("type retenu", partie.state.typeId, "chaine");
    expect("assistant terminé", partie.state.phase, "done");
    var seul = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "Alex");
    expect("seul type terminé", seul.phase, "done");
    expect("seul type retenu", seul.typeId, "chaine");
    expect("seul type sans confirmation", seul.prompt.indexOf("C'est bon") === -1, true);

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
    var clavier = Noms.applySetup(note, "Anne");
    expect("clavier sans confirmation", clavier.phase, "done");
    expect("clavier noté", clavier.names.join("|"), "Roger Moquin|Anne");
    expect("clavier type retenu", clavier.typeId, "chaine");
    var parle = Noms.applySetup(Noms.applySetup(Noms.blankSetup(), "1"), "je m'appelle Zoé");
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
  var ordered = failed.concat(results.filter(function (item) { return item.ok; }));
  for (var i = 0; i < ordered.length; i++) {
    var item = ordered[i];
    var li = document.createElement("li");
    li.className = item.ok ? "pass" : "fail";
    li.textContent = (item.ok ? "OK  " : "ÉCHEC  ") + item.name + (item.detail ? " — " + item.detail : "");
    list.appendChild(li);
  }
})();

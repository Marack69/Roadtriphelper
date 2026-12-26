/* Mode B16 « Vrai ou faux nom » : questions, faux locaux, pièges. Aucun DOM, aucun réseau. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.VraiFaux = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TYPE_ID = "vrai-faux";
  var TOURS_CHACUN = 3;
  var PRENOMS_QC = ["Olivier", "Félix", "William", "Thomas", "Nathan", "Samuel", "Gabriel", "Jacob", "Alexis", "Antoine", "Mathis", "Xavier", "Loïc", "Émile", "Tristan", "Ludovic", "Maxime", "Simon", "Julien", "Mathieu", "Rosalie", "Léa", "Florence", "Béatrice", "Camille", "Noémie", "Laurence", "Maude", "Ariane", "Océane", "Juliette", "Marianne", "Justine", "Audrey", "Catherine", "Stéphanie", "Geneviève", "Isabelle", "Mélanie", "Karine", "Sylvain", "Martin", "Patrick", "Steve", "Éric", "Annie", "Josée", "Manon", "Chantal", "Luc"];
  var NOMS_QC = ["Tremblay", "Gagnon", "Roy", "Côté", "Bouchard", "Gauthier", "Morin", "Lavoie", "Fortin", "Gagné", "Ouellet", "Pelletier", "Bélanger", "Lévesque", "Bergeron", "Leblanc", "Paquette", "Girard", "Simard", "Boucher", "Caron", "Beaulieu", "Cloutier", "Dubé", "Poirier", "Fournier", "Lapointe", "Leclerc", "Lefebvre", "Poulin", "Nadeau", "Thériault", "Grenier", "Perron", "Martel", "Bédard", "Landry", "Couture", "Desjardins", "Turcotte", "Lachance", "Dupuis", "Allard", "Houle", "Veilleux", "Charron", "Bilodeau", "Lessard", "Deschênes", "Proulx", "Martin", "Bernard", "Dubois", "Durand", "Moreau", "Laurent", "Michel", "Roux", "Mercier"];
  var PARTICULES = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, van: 1, von: 1, di: 1, da: 1, dos: 1, das: 1, del: 1, jr: 1, sr: 1, ii: 1, iii: 1 };

  function langOf(code) {
    return code === "en" ? "en" : "fr";
  }

  function actif(typeId) {
    return typeId === TYPE_ID;
  }

  function fold(value) {
    var text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function choix(liste, rnd) {
    if (!liste || !liste.length) return null;
    var r = typeof rnd === "function" ? rnd() : Math.random();
    return liste[Math.floor(r * liste.length) % liste.length];
  }

  function decouperNom(nom) {
    var t = String(nom || "").trim().split(/\s+/);
    var fin, famille;
    if (t.length < 2) return null;
    fin = t.length - 1;
    while (fin > 0 && PARTICULES[fold(t[fin])]) fin--;
    famille = t.slice(fin).join(" ");
    if (!t[0] || !famille) return null;
    return { prenom: t[0], famille: famille };
  }

  function outilsSons(options) {
    options = options || {};
    var g = typeof globalThis !== "undefined" ? globalThis : {};
    return {
      Sons: options.Sons || g.Sons || null,
      Noms: options.Noms || g.Noms || null,
      Voix: options.Voix || g.Voix || null,
      index: options.index || null
    };
  }

  function estVraiStrict(nom, options) {
    var outils = outilsSons(options);
    var Sons = outils.Sons;
    var trouvaille;
    if (!Sons || !outils.index) return false;
    if (Sons.chercherStrict) {
      trouvaille = Sons.chercherStrict(outils.index, nom, { Noms: outils.Noms, Voix: outils.Voix });
      return !!(trouvaille && trouvaille.item);
    }
    return false;
  }

  function jugeStrict(nom, options) {
    var outils = outilsSons(options);
    if (outils.Sons && outils.Sons.chercherStrict && outils.index) {
      var trouvaille = outils.Sons.chercherStrict(outils.index, nom, { Noms: outils.Noms, Voix: outils.Voix });
      if (trouvaille && trouvaille.item) {
        return {
          vrai: true,
          nom: trouvaille.item.nom,
          desc: trouvaille.item.desc || "",
          invente: false
        };
      }
    }
    return { vrai: false, nom: String(nom || "").replace(/\s+/g, " ").trim(), desc: "", invente: true };
  }

  function alterationLettre(nom, rnd) {
    var lettres = "abcdefghijklmnopqrstuvwxyz";
    var chars = Array.from(String(nom || ""));
    var i, j, c, out, essais;
    for (essais = 0; essais < 24; essais++) {
      i = 1 + Math.floor((typeof rnd === "function" ? rnd() : Math.random()) * Math.max(1, chars.length - 1));
      if (i >= chars.length) i = chars.length - 1;
      if (!/[A-Za-zÀ-ÿ]/.test(chars[i])) continue;
      c = chars.slice();
      j = Math.floor((typeof rnd === "function" ? rnd() : Math.random()) * 26);
      c[i] = c[i] === c[i].toLowerCase() ? lettres.charAt(j) : lettres.charAt(j).toUpperCase();
      if (fold(c[i]) === fold(chars[i])) continue;
      out = c.join("").replace(/\s+/g, " ").trim();
      if (out && fold(out) !== fold(nom)) return out;
    }
    return null;
  }

  function fabriquerFaux(liste, options, rnd) {
    var essais = 0;
    var type, nom, a, b, d1, d2, item, piege;
    liste = liste || [];
    while (essais < 80) {
      essais++;
      type = essais % 3;
      nom = "";
      if (type === 0) {
        a = choix(liste, rnd);
        b = choix(liste, rnd);
        d1 = a && decouperNom(a.nom);
        d2 = b && decouperNom(b.nom);
        if (!d1 || !d2 || a.nom === b.nom) continue;
        nom = d1.prenom + " " + d2.famille;
        piege = "prenom_nom_croises";
      } else if (type === 1) {
        nom = choix(PRENOMS_QC, rnd) + " " + choix(NOMS_QC, rnd);
        piege = "quebecois_francais_invente";
      } else {
        item = choix(liste, rnd);
        if (!item || String(item.nom || "").trim().split(/\s+/).length < 2) continue;
        nom = alterationLettre(item.nom, rnd);
        piege = "alteration_une_lettre";
      }
      if (!nom) continue;
      if (estVraiStrict(nom, options)) continue;
      return { nom: nom, vrai: false, desc: "", type: piege, invente: true };
    }
    nom = "Zébulon Trapu";
    if (estVraiStrict(nom, options)) nom = "Quirinus Plouf";
    return { nom: nom, vrai: false, desc: "", type: "quebecois_francais_invente", invente: true };
  }

  function choisirVrai(liste, rnd) {
    var eligibles = [];
    var i, e;
    liste = liste || [];
    for (i = 0; i < liste.length; i++) {
      e = liste[i];
      if (e && e.nom && String(e.nom).length <= 60 && /\S/.test(e.nom)) eligibles.push(e);
    }
    e = choix(eligibles, rnd);
    if (!e) return { nom: "Céline Dion", vrai: true, desc: "chanteuse québécoise", type: "vrai", invente: false };
    return { nom: e.nom, vrai: true, desc: String(e.desc || "").replace(/\s+/g, " ").trim(), type: "vrai", invente: false };
  }

  function tirerQuestion(liste, options, rnd) {
    var r = typeof rnd === "function" ? rnd() : Math.random();
    if (r < 0.5) return choisirVrai(liste, rnd);
    return fabriquerFaux(liste, options, rnd);
  }

  function lireDecision(texte) {
    var t = fold(texte);
    if (!t) return "";
    if (t === "vrai" || t === "true" || t === "oui" || t === "yes" || t === "cest vrai" || t === "c est vrai" || t === "real" || t === "connu") return "vrai";
    if (t === "faux" || t === "false" || t === "non" || t === "no" || t === "cest faux" || t === "c est faux" || t === "invente" || t === "fake") return "faux";
    if (t.indexOf("piege") === 0 || t === "trap" || t.indexOf("pieger") !== -1) return "piege";
    return "";
  }

  function questionDepuisPiege(nom, options) {
    var juge = jugeStrict(nom, options);
    return {
      nom: String(nom || "").replace(/\s+/g, " ").trim(),
      vrai: !!juge.vrai,
      desc: juge.desc || "",
      type: "piege",
      invente: !juge.vrai,
      officiel: juge.vrai ? juge.nom : ""
    };
  }

  function bonneReponse(question, decision) {
    if (!question || (decision !== "vrai" && decision !== "faux")) return false;
    return (decision === "vrai") === !!question.vrai;
  }

  function revelation(question, lang) {
    var en = langOf(lang) === "en";
    if (!question) return "";
    if (question.vrai) {
      var nom = question.officiel || question.nom;
      var desc = question.desc || "";
      if (en) return desc ? ("True: " + nom + ". " + desc) : ("True: " + nom + ".");
      return desc ? ("Vrai : " + nom + ". " + desc) : ("Vrai : " + nom + ".");
    }
    return en ? "Made up." : "Inventé.";
  }

  function annonce(question, joueur, lang) {
    var nom = question && question.nom ? question.nom : "";
    var qui = joueur || "";
    if (langOf(lang) === "en") {
      return (qui ? qui + ", " : "") + nom + ". True or false?";
    }
    return (qui ? "À toi, " + qui + ". " : "") + nom + ". Vrai ou faux?";
  }

  function hint(lang) {
    return langOf(lang) === "en"
      ? "One point for a correct true-or-false answer. After the answer, the name is revealed."
      : "Un point pour la bonne réponse. Après la réponse, le nom est révélé.";
  }

  function partieFinie(toursFaits, nJoueurs) {
    var n = nJoueurs > 0 ? nJoueurs : 1;
    return (toursFaits || 0) >= TOURS_CHACUN * n;
  }

  function textePartage(options) {
    options = options || {};
    var pts = options.points || 0;
    if (langOf(options.lang) === "en") return "True or false names: " + pts + " points";
    return "Vrai ou faux nom : " + pts + " points";
  }

  function etatVide() {
    return {
      question: null,
      phase: "question",
      toursFaits: 0,
      piegePour: "",
      revelation: ""
    };
  }

  return {
    TYPE_ID: TYPE_ID,
    TOURS_CHACUN: TOURS_CHACUN,
    actif: actif,
    fold: fold,
    fabriquerFaux: fabriquerFaux,
    choisirVrai: choisirVrai,
    tirerQuestion: tirerQuestion,
    estVraiStrict: estVraiStrict,
    jugeStrict: jugeStrict,
    lireDecision: lireDecision,
    questionDepuisPiege: questionDepuisPiege,
    bonneReponse: bonneReponse,
    revelation: revelation,
    annonce: annonce,
    hint: hint,
    partieFinie: partieFinie,
    textePartage: textePartage,
    etatVide: etatVide
  };
});

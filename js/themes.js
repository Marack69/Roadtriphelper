/* Thèmes complets (visuel + ambiance sonore). Aucun démarrage audio sans geste. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Themes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CLE = "kekun-theme";
  var REPLI_MOIS = {
    categorie: "hockey",
    mode: "classique",
    libelleFr: "Les joueurs de hockey valent double!",
    libelleEn: "Hockey players are worth double!",
    nomFr: "Hockey",
    nomEn: "Hockey"
  };

  var CATALOGUE = [
    {
      id: "hockey",
      nomFr: "Hockey",
      nomEn: "Hockey",
      ambiance: "synthese-hockey"
    },
    {
      id: "classique",
      nomFr: "Classique",
      nomEn: "Classic",
      ambiance: "fichier"
    }
  ];

  function liste() {
    return CATALOGUE.slice();
  }

  function parId(id) {
    var i;
    var cle = String(id || "").toLowerCase();
    for (i = 0; i < CATALOGUE.length; i++) {
      if (CATALOGUE[i].id === cle) return CATALOGUE[i];
    }
    return null;
  }

  function lireMoisCourant(sourceMois) {
    var api = sourceMois;
    var brut = null;
    if (!api && typeof window !== "undefined" && window.Mois) api = window.Mois;
    if (api && typeof api.courant === "function") {
      try { brut = api.courant(); } catch (error) { brut = null; }
    }
    if (!brut || typeof brut !== "object") {
      return {
        categorie: REPLI_MOIS.categorie,
        mode: REPLI_MOIS.mode,
        libelleFr: REPLI_MOIS.libelleFr,
        libelleEn: REPLI_MOIS.libelleEn,
        nomFr: REPLI_MOIS.nomFr,
        nomEn: REPLI_MOIS.nomEn,
        source: "repli"
      };
    }
    var cat = String(brut.categorie || REPLI_MOIS.categorie).toLowerCase();
    var mode = String(brut.mode || REPLI_MOIS.mode).toLowerCase();
    var lib = brut.libelle;
    var libFr = "";
    var libEn = "";
    if (lib && typeof lib === "object") {
      libFr = String(lib.fr || lib.FR || "");
      libEn = String(lib.en || lib.EN || "");
    } else if (typeof lib === "string") {
      libFr = lib;
      libEn = lib;
    }
    if (!libFr) libFr = String(brut.libelleFr || brut.libelle_fr || REPLI_MOIS.libelleFr);
    if (!libEn) libEn = String(brut.libelleEn || brut.libelle_en || REPLI_MOIS.libelleEn);
    var nomCap = cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : REPLI_MOIS.nomFr;
    var nomFr = String(brut.nomFr || brut.categorieFr || nomCap);
    var nomEn = String(brut.nomEn || brut.categorieEn || nomCap);
    return {
      categorie: cat,
      mode: mode,
      libelleFr: libFr,
      libelleEn: libEn,
      nomFr: nomFr,
      nomEn: nomEn,
      source: "mois"
    };
  }

  function modeIdJeu(modeNom) {
    var m = String(modeNom || "").toLowerCase().trim();
    if (!m || m === "classique" || m === "classic") return "chaine";
    return m;
  }

  function themeDuMois(sourceMois) {
    var m = lireMoisCourant(sourceMois);
    if (parId(m.categorie)) return m.categorie;
    return "classique";
  }

  function souvenir(valeur, sourceMois) {
    if (valeur && parId(valeur)) return parId(valeur).id;
    return themeDuMois(sourceMois);
  }

  function memoriser(id) {
    var item = parId(id);
    return item ? item.id : themeDuMois();
  }

  function utiliseSynthese(id) {
    var item = parId(id);
    return !!(item && item.ambiance === "synthese-hockey");
  }

  /* --- Synthèse Web Audio : ambiance d'aréna de hockey (foule légère + orgue) --- */
  var etatAudio = {
    actif: false,
    ctx: null,
    maitre: null,
    fouleSource: null,
    fouleLfo: null,
    minuterieOrgue: 0,
    indexPhrase: 0,
    niveauBase: 1
  };

  /* Motifs courts d'orgue d'aréna (fréquences en Hz, durée en secondes). */
  var PHRASES_ORGUE = [
    [
      [261.63, 0.22], [329.63, 0.22], [392.0, 0.22], [523.25, 0.42],
      [392.0, 0.2], [523.25, 0.65]
    ],
    [
      [293.66, 0.24], [349.23, 0.24], [440.0, 0.24], [523.25, 0.36],
      [440.0, 0.24], [392.0, 0.6]
    ],
    [
      [261.63, 0.3], [329.63, 0.3], [392.0, 0.3], [440.0, 0.3],
      [392.0, 0.55]
    ]
  ];

  function creerBruitFoule(ctx) {
    var duree = 4;
    var taille = Math.floor(ctx.sampleRate * duree);
    var buffer = ctx.createBuffer(1, taille, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    var i, blanc;
    for (i = 0; i < taille; i++) {
      blanc = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + blanc * 0.029;
      b1 = 0.985 * b1 + blanc * 0.032;
      b2 = 0.950 * b2 + blanc * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }
    /* Fondu doux sur les bords pour boucler sans clic. */
    var fondu = Math.min(2048, Math.floor(taille / 8));
    for (i = 0; i < fondu; i++) {
      var k = i / fondu;
      data[i] *= k;
      data[taille - 1 - i] *= k;
    }
    return buffer;
  }

  function jouerNoteOrgue(ctx, dest, freq, depart, duree, volume) {
    var harmoniques = [1, 2, 3];
    var poids = [0.6, 0.28, 0.12];
    var i, osc, g;
    for (i = 0; i < harmoniques.length; i++) {
      osc = ctx.createOscillator();
      g = ctx.createGain();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq * harmoniques[i], depart);
      g.gain.setValueAtTime(0.0001, depart);
      g.gain.linearRampToValueAtTime(volume * poids[i], depart + 0.035);
      g.gain.setValueAtTime(volume * poids[i] * 0.85, Math.max(depart + 0.04, depart + duree - 0.06));
      g.gain.exponentialRampToValueAtTime(0.0001, depart + duree);
      osc.connect(g);
      g.connect(dest);
      osc.start(depart);
      osc.stop(depart + duree + 0.02);
    }
  }

  function programmerOrgue() {
    if (!etatAudio.actif || !etatAudio.ctx || !etatAudio.maitre) return;
    var ctx = etatAudio.ctx;
    var phrase = PHRASES_ORGUE[etatAudio.indexPhrase % PHRASES_ORGUE.length];
    etatAudio.indexPhrase += 1;
    var t = ctx.currentTime + 0.15;
    var i;
    for (i = 0; i < phrase.length; i++) {
      jouerNoteOrgue(ctx, etatAudio.maitre, phrase[i][0], t, phrase[i][1], 0.085);
      /* Basse d'orgue légère à l'octave inférieure sur la première et dernière note. */
      if (i === 0 || i === phrase.length - 1) {
        jouerNoteOrgue(ctx, etatAudio.maitre, phrase[i][0] * 0.5, t, phrase[i][1] * 1.1, 0.045);
      }
      t += phrase[i][1] + 0.03;
    }
    /* Pause tranquille (foule seule) avant le prochain motif d'orgue. */
    etatAudio.minuterieOrgue = setTimeout(programmerOrgue, 9500);
  }

  function arreterAmbiance() {
    etatAudio.actif = false;
    if (etatAudio.minuterieOrgue) {
      clearTimeout(etatAudio.minuterieOrgue);
      etatAudio.minuterieOrgue = 0;
    }
    if (etatAudio.fouleSource) {
      try { etatAudio.fouleSource.stop(); } catch (error) {}
      try { etatAudio.fouleSource.disconnect(); } catch (error) {}
      etatAudio.fouleSource = null;
    }
    if (etatAudio.fouleLfo) {
      try { etatAudio.fouleLfo.stop(); } catch (error) {}
      try { etatAudio.fouleLfo.disconnect(); } catch (error) {}
      etatAudio.fouleLfo = null;
    }
    if (etatAudio.maitre) {
      try { etatAudio.maitre.disconnect(); } catch (error) {}
      etatAudio.maitre = null;
    }
    etatAudio.ctx = null;
  }

  function demarrerAmbiance(id, ctx, niveau) {
    if (!utiliseSynthese(id) || !ctx) return false;
    if (etatAudio.actif) {
      reglageNiveau(niveau);
      return true;
    }
    try {
      var maitre = ctx.createGain();
      var niv = typeof niveau === "number" ? Math.max(0, Math.min(1, niveau)) : 1;
      maitre.gain.value = niv;
      maitre.connect(ctx.destination);

      /* Foule d'aréna filtrée, douce et constante. */
      var src = ctx.createBufferSource();
      src.buffer = creerBruitFoule(ctx);
      src.loop = true;

      var passeBande = ctx.createBiquadFilter();
      passeBande.type = "bandpass";
      passeBande.frequency.value = 540;
      passeBande.Q.value = 0.7;

      var passeBas = ctx.createBiquadFilter();
      passeBas.type = "lowpass";
      passeBas.frequency.value = 1200;

      var gainFoule = ctx.createGain();
      gainFoule.gain.value = 0.085;

      var lfo = ctx.createOscillator();
      var lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 0.022;
      lfo.connect(lfoGain);
      lfoGain.connect(gainFoule.gain);

      src.connect(passeBande);
      passeBande.connect(passeBas);
      passeBas.connect(gainFoule);
      gainFoule.connect(maitre);

      src.start(0);
      lfo.start(0);

      etatAudio.actif = true;
      etatAudio.ctx = ctx;
      etatAudio.maitre = maitre;
      etatAudio.fouleSource = src;
      etatAudio.fouleLfo = lfo;
      etatAudio.niveauBase = niv;
      etatAudio.minuterieOrgue = setTimeout(programmerOrgue, 900);
      return true;
    } catch (error) {
      arreterAmbiance();
      return false;
    }
  }

  function reglageNiveau(niveau) {
    var niv = typeof niveau === "number" ? Math.max(0, Math.min(1, niveau)) : 1;
    etatAudio.niveauBase = niv;
    if (etatAudio.maitre && etatAudio.maitre.gain) {
      try { etatAudio.maitre.gain.value = niv; } catch (error) {}
    }
  }

  function ambianceActive() {
    return !!etatAudio.actif;
  }

  /* Petit son thématique (ex. doublé / bon coup) sans toucher à js/sons.js. */
  function jouerSon(id, type, ctx) {
    if (!utiliseSynthese(id) || !ctx) return false;
    try {
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      var t = ctx.currentTime;
      var notes = type === "double" ? [392.0, 493.88, 587.33, 783.99] : [392.0, 523.25];
      var i;
      for (i = 0; i < notes.length; i++) {
        jouerNoteOrgue(ctx, ctx.destination, notes[i], t + i * 0.065, 0.24, 0.065);
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function appliquer(id, doc) {
    var cible = doc || (typeof document !== "undefined" ? document : null);
    var choisi = memoriser(id);
    if (cible && cible.body) {
      cible.body.setAttribute("data-theme", choisi);
    }
    return choisi;
  }

  return {
    CLE: CLE,
    REPLI_MOIS: REPLI_MOIS,
    liste: liste,
    parId: parId,
    lireMoisCourant: lireMoisCourant,
    modeIdJeu: modeIdJeu,
    themeDuMois: themeDuMois,
    souvenir: souvenir,
    memoriser: memoriser,
    utiliseSynthese: utiliseSynthese,
    demarrerAmbiance: demarrerAmbiance,
    arreterAmbiance: arreterAmbiance,
    reglageNiveau: reglageNiveau,
    ambianceActive: ambianceActive,
    jouerSon: jouerSon,
    appliquer: appliquer
  };
});

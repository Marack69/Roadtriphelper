/* Enregistrement local quand la reconnaissance du navigateur ne répond pas.
   Le découpage, le choix du mode et le format de l'envoi n'ont aucun DOM :
   les essais les appellent directement. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.Enregistre = api;
})(function () {
  "use strict";

  var SEUIL = 0.04;
  var SEUIL_INSCRIPTION = 0.03;
  var SILENCE_MS = 900;
  var MAX_MS = 8000;
  var PREROLL_MS = 300;
  var ATTENTE_MS = 8000;
  var ATTENTE_INSCRIPTION_MS = 4500;
  var PLAFOND_OCTETS = 900 * 1024;
  var PHRASE_REPETE = "Je n'ai pas compris, répète.";
  var IGNORER_BIP_MS = 220;
  var ECOUTER_MS = 8000;
  var ESSAIS_TRANSCRIPTION_MAX = 3;
  var DUREE_MIN_MS = 400;
  var NIVEAU_MIN = 0.055;
  var NIVEAU_MIN_INSCRIPTION = 0.04;

  function tesla(ua) {
    return /Tesla/i.test(String(ua || ""));
  }

  function choisirMode(options) {
    options = options || {};
    var reglage = options.reglage || "auto";
    if (reglage === "navigateur" || reglage === "grok") return reglage;
    if (options.tesla) return "grok";
    if ((options.reseauSuite || 0) >= 2) return "grok";
    return "navigateur";
  }

  function peutEnregistrer(etat) {
    etat = etat || {};
    if (etat.claudia) return false;
    if (etat.cachee) return false;
    return true;
  }

  function silencePour(but) {
    if (but === "joueur" || but === "tour") return 1300;
    return SILENCE_MS;
  }

  function ignorerBip(etat) {
    etat = etat || {};
    var depuis = typeof etat.depuisMs === "number" ? etat.depuisMs : 0;
    var fenetre = typeof etat.fenetreMs === "number" ? etat.fenetreMs : IGNORER_BIP_MS;
    return depuis < fenetre;
  }

  function planEcouteApresVoix(etat) {
    etat = etat || {};
    if (etat.mode === "grok") return { anticiper: false, attendreFin: true };
    return { anticiper: true, attendreFin: false };
  }

  function planRelanceTranscription(etat) {
    etat = etat || {};
    var essais = typeof etat.essais === "number" ? etat.essais : 0;
    var max = typeof etat.max === "number" ? etat.max : ESSAIS_TRANSCRIPTION_MAX;
    if (essais >= max) {
      return {
        action: "arreter",
        parler: true,
        phrase: etat.langue === "en" ? "I didn't catch that." : "Je n'ai pas saisi.",
        redireConsigne: false
      };
    }
    return {
      action: "relancer",
      parler: false,
      phrase: "",
      redireConsigne: false
    };
  }

  function nomPartiel(texte, options) {
    options = options || {};
    var brut = String(texte || "").replace(/\s+/g, " ").trim();
    if (!brut) return false;
    var mots = brut.split(" ").filter(Boolean);
    if (mots.length !== 1) return false;
    if (options.connu) return false;
    if (options.commande) return false;
    if (options.famille) return false;
    if (options.prenomListe) return true;
    if (options.pending) return true;
    return false;
  }

  function planTourEcoute(etat) {
    etat = etat || {};
    var pending = String(etat.pending || "").replace(/\s+/g, " ").trim();
    var essais = typeof etat.essais === "number" ? etat.essais : 0;
    var texte = String(etat.texte || "").replace(/\s+/g, " ").trim();
    var evenement = etat.evenement || "";
    if (evenement === "vide" || evenement === "erreur" || evenement === "lent") {
      essais += 1;
      var plan = planRelanceTranscription({ essais: essais, langue: etat.langue });
      if (plan.action === "arreter") {
        return { action: "arreter", pending: pending, essais: essais, texte: "", phrase: plan.phrase, reprendre: false };
      }
      return { action: "reprendre", pending: pending, essais: essais, texte: "", phrase: "", reprendre: true };
    }
    if (evenement === "partiel" && texte) {
      var tenu = pending ? (pending + " " + texte).replace(/\s+/g, " ").trim() : texte;
      if (!etat.dejaTenu) {
        return { action: "tenir", pending: tenu, essais: essais, texte: tenu, phrase: "", reprendre: true, partielTenu: true };
      }
      return { action: "decider", pending: "", essais: essais, texte: tenu, phrase: "", reprendre: false };
    }
    if (texte) {
      var joint = pending ? (pending + " " + texte).replace(/\s+/g, " ").trim() : texte;
      if (pending && texte && pending.toLowerCase() !== texte.toLowerCase() && joint.toLowerCase().indexOf(pending.toLowerCase()) !== 0) {
        joint = (pending + " " + texte).replace(/\s+/g, " ").trim();
      }
      return { action: "decider", pending: "", essais: 0, texte: joint, phrase: "", reprendre: false };
    }
    return { action: "reprendre", pending: pending, essais: essais, texte: "", phrase: "", reprendre: true };
  }

  function raisonMode(options) {
    options = options || {};
    if (options.reglage === "navigateur" || options.reglage === "grok") return "réglage";
    if (options.tesla) return "tesla";
    if ((options.reseauSuite || 0) >= 2) return "réseau";
    return "navigateur";
  }

  function avancer(etat) {
    etat = etat || {};
    var seuil = typeof etat.seuil === "number" ? etat.seuil : SEUIL;
    var silence = typeof etat.silenceMs === "number" ? etat.silenceMs : SILENCE_MS;
    var max = typeof etat.maxMs === "number" ? etat.maxMs : MAX_MS;
    if (!etat.recording) {
      if (etat.niveau >= seuil) return { action: "commencer", silentSince: 0 };
      return { action: "attendre", silentSince: 0 };
    }
    if (etat.maintenant - etat.speechAt >= max) {
      return { action: "finir", raison: "max", silentSince: 0 };
    }
    if (etat.niveau < seuil) {
      var depuis = etat.silentSince || etat.maintenant;
      if (etat.maintenant - depuis >= silence) {
        return { action: "finir", raison: "silence", silentSince: depuis };
      }
      return { action: "continuer", silentSince: depuis };
    }
    return { action: "continuer", silentSince: 0 };
  }

  function decouper(samples, options) {
    options = options || {};
    var preroll = typeof options.prerollMs === "number" ? options.prerollMs : PREROLL_MS;
    var etat = {
      recording: false,
      silentSince: 0,
      speechAt: 0,
      seuil: options.seuil,
      silenceMs: options.silenceMs,
      maxMs: options.maxMs
    };
    var segments = [];
    var courant = null;
    var i, decision;
    for (i = 0; i < samples.length; i++) {
      etat.niveau = samples[i].niveau;
      etat.maintenant = samples[i].t;
      decision = avancer(etat);
      if (decision.action === "commencer") {
        etat.recording = true;
        etat.speechAt = samples[i].t;
        etat.silentSince = 0;
        courant = { debut: samples[i].t - preroll, fin: samples[i].t };
      } else if (decision.action === "continuer" && courant) {
        etat.silentSince = decision.silentSince;
        courant.fin = samples[i].t;
      } else if (decision.action === "finir" && courant) {
        courant.fin = samples[i].t;
        courant.raison = decision.raison;
        segments.push(courant);
        courant = null;
        etat.recording = false;
        etat.silentSince = 0;
      }
    }
    if (courant) segments.push(courant);
    return segments;
  }

  function langueCourte(langue) {
    var texte = String(langue || "fr").toLowerCase();
    if (texte.indexOf("en") === 0) return "en";
    return "fr";
  }

  function priseValable(etat) {
    etat = etat || {};
    var ms = typeof etat.ms === "number" ? etat.ms : 0;
    var seuil = etat.inscription ? NIVEAU_MIN_INSCRIPTION : NIVEAU_MIN;
    if (ms < DUREE_MIN_MS) return { envoyer: false, raison: "trop court" };
    if (typeof etat.niveauMax === "number" && etat.niveauMax < seuil) {
      return { envoyer: false, raison: "silencieux" };
    }
    return { envoyer: true, raison: "" };
  }

  function formaterParler(demande) {
    demande = demande || {};
    var langue = langueCourte(demande.langue);
    var texte = String(demande.texte || "").replace(/\s+/g, " ").trim();
    if (texte.length > 300) texte = texte.slice(0, 300);
    return {
      url: "/parler?langue=" + langue,
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "audio/mpeg" },
      corps: { texte: texte },
      cle: langue + "\n" + texte,
      xai: { text: texte, voice_id: "eve", language: langue }
    };
  }

  function cacheParole(cache, cle, audio, max) {
    cache = cache || {};
    var table = {};
    var ordre = [];
    var source = cache.ordre || [];
    var i, k;
    max = max || 8;
    for (i = 0; i < source.length; i++) {
      k = source[i];
      if (k !== cle && cache.table && cache.table[k]) {
        table[k] = cache.table[k];
        ordre.push(k);
      }
    }
    table[cle] = audio;
    ordre.push(cle);
    while (ordre.length > max) delete table[ordre.shift()];
    return { table: table, ordre: ordre };
  }

  function formaterEnvoi(audio) {
    audio = audio || {};
    var type = audio.type || "audio/webm";
    if (type.indexOf(";") !== -1) type = type.slice(0, type.indexOf(";"));
    return {
      url: "/ecouter?langue=" + langueCourte(audio.langue),
      method: "POST",
      headers: { "Content-Type": type },
      octets: audio.octets || 0
    };
  }

  function recevoirMorceau(etat, morceau) {
    etat = etat || {};
    var source = etat.morceaux || [];
    var octets = etat.octets || 0;
    var plafond = typeof etat.plafond === "number" ? etat.plafond : PLAFOND_OCTETS;
    var taille = 0;
    if (morceau && typeof morceau.taille === "number") taille = morceau.taille;
    else if (morceau && typeof morceau.size === "number") taille = morceau.size;
    var premier = source.length ? source[0] : morceau;
    if (source.length > 0 && octets + taille > plafond) {
      return {
        morceaux: source,
        octets: octets,
        relancer: !etat.parole,
        envoyer: !!etat.parole,
        premier: premier,
        ajoute: false
      };
    }
    var suite = [];
    var i;
    for (i = 0; i < source.length; i++) suite.push(source[i]);
    suite.push(morceau);
    return {
      morceaux: suite,
      octets: octets + taille,
      relancer: false,
      envoyer: false,
      premier: suite[0],
      ajoute: true
    };
  }

  function suiteApresReponse(status, corps) {
    corps = corps || {};
    var lu = lireReponse(status, corps);
    var champ = corps.erreur || corps.error || "";
    if (champ && typeof champ !== "string") champ = champ.message || "transcription refusée";
    if (status === 200 && !champ && typeof corps.texte === "string" && !lu.ok) {
      return {
        action: "vide",
        texte: "",
        dit: "",
        journal: "enreg · transcription · vide · HTTP " + status
      };
    }
    if (status !== 200 || champ || !lu.ok) {
      var message = champ || lu.erreur || ("HTTP " + status);
      var resume = "";
      try { resume = JSON.stringify(corps); } catch (error) { resume = ""; }
      if (resume.length > 180) resume = resume.slice(0, 177) + "...";
      return {
        action: "repeter",
        texte: "",
        dit: PHRASE_REPETE,
        journal: "enreg · transcription · erreur · " + message + (resume ? " · corps " + resume : "")
      };
    }
    return {
      action: "entendre",
      texte: lu.texte,
      dit: "",
      journal: "enreg · transcription · " + lu.texte + " · HTTP " + status
    };
  }

  function lireReponse(status, corps) {
    corps = corps || {};
    if (status === 200 && typeof corps.texte === "string" && corps.texte.replace(/\s+/g, " ").trim()) {
      return {
        ok: true,
        texte: corps.texte.replace(/\s+/g, " ").trim(),
        confiance: corps.confiance,
        ms: corps.ms
      };
    }
    var message = corps.erreur || corps.error || corps.message || ("HTTP " + status);
    if (message && typeof message !== "string") message = message.message || "transcription refusée";
    return { ok: false, erreur: String(message), status: status };
  }

  function erreurMessage(error) {
    if (!error) return "erreur inconnue";
    if (typeof error === "string") return error;
    var nom = error.name ? error.name + ": " : "";
    return nom + (error.message || "erreur inconnue");
  }

  function niveauAnalyseur(analyser, tampon) {
    if (!analyser || !analyser.getByteTimeDomainData) return 0;
    var data = tampon;
    if (!data || data.length !== analyser.fftSize) data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    var i, v, sum = 0;
    for (i = 0; i < data.length; i++) {
      v = (data[i] - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / data.length);
  }

  function typeAudio() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "audio/webm";
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) return "audio/webm;codecs=opus";
    if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
    return "";
  }

  var flux = null;
  var dejaRouvert = false;
  var SANS_ECOUTE_MS = 30000;
  var MUET_MS = 1000;
  var ONSTOP_MS = 1500;
  var DERNIER_MORCEAU_MS = 200;
  var REPRISE_VISIBLE_MS = 5000;
  var INACTIF_MS = 10 * 60 * 1000;

  function contraintesMicro() {
    return { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  }

  function planMicro(etat) {
    etat = etat || {};
    var reglage = etat.reglage === "rouvrir" ? "rouvrir" : "garder";
    if (etat.terminer) return { action: "fermer", raison: "terminer", reglage: reglage };
    if (etat.accueil && !etat.ecoute) return { action: "fermer", raison: "accueil", reglage: reglage };
    var sans = typeof etat.sansEcouteMs === "number" ? etat.sansEcouteMs : 0;
    if (!etat.ecoute && sans >= SANS_ECOUTE_MS) return { action: "fermer", raison: "30 s", reglage: reglage };
    if (reglage === "rouvrir") return { action: "rouvrir", raison: "reglage", reglage: reglage };
    if (etat.ended) {
      if (etat.reouvert) return { action: "laisser", raison: "deja rouvert", reglage: reglage };
      return { action: "rouvrir", raison: "ended", reglage: reglage };
    }
    var muet = typeof etat.muetMs === "number" ? etat.muetMs : 0;
    if (etat.muted && muet >= MUET_MS) {
      if (etat.reouvert) return { action: "laisser", raison: "deja rouvert", reglage: reglage };
      return { action: "rouvrir", raison: "muet", reglage: reglage };
    }
    if (etat.flux) return { action: "garder", raison: "ouvert", reglage: reglage };
    return { action: "ouvrir", raison: "absent", reglage: reglage };
  }

  function planOnstop(etat) {
    etat = etat || {};
    var delai = typeof etat.delaiMs === "number" ? etat.delaiMs : 0;
    if (etat.onstop) {
      var grace = typeof etat.graceMs === "number" ? etat.graceMs : DERNIER_MORCEAU_MS;
      if (!etat.morceauApres && delai < grace) return { action: "attendre", tardif: false, journal: "" };
      return { action: "cloture", tardif: false, journal: "" };
    }
    if (delai >= ONSTOP_MS) return { action: "cloture", tardif: true, journal: "enreg · onstop tardif" };
    return { action: "attendre", tardif: false, journal: "" };
  }

  function planReprisePage(etat) {
    etat = etat || {};
    var inactif = typeof etat.inactifMs === "number" ? etat.inactifMs : 0;
    if (inactif >= INACTIF_MS) {
      return {
        action: "toucher",
        parler: false,
        message: etat.langue === "en" ? "Tap to resume" : "Touche pour reprendre",
        rouvrir: false,
        ecouter: false
      };
    }
    var cache = typeof etat.cacheMs === "number" ? etat.cacheMs : 0;
    var reprise = etat.evenement === "resume" || (etat.evenement === "visible" && cache > REPRISE_VISIBLE_MS);
    if (!reprise) return { action: "rien", parler: false, message: "", rouvrir: false, ecouter: false };
    return { action: "reprendre", parler: false, message: "", rouvrir: true, ecouter: true };
  }

  function planInvitation(etat) {
    etat = etat || {};
    var ms = typeof etat.ecouteMs === "number" ? etat.ecouteMs : 0;
    if (etat.ecouteVivante && ms < 8000) return { action: "garder", journal: "" };
    if (etat.repose) {
      return { action: "reposer", journal: "inscription · question reposée · " + (etat.chemin || "inconnu") };
    }
    return { action: "poser", journal: "" };
  }

  function planPouls(etat) {
    etat = etat || {};
    var derive = (typeof etat.maintenant === "number" ? etat.maintenant : 0) - (typeof etat.attendu === "number" ? etat.attendu : 0);
    if (derive > 2000) return { journal: "page · pouls · dérive " + derive + " ms", derive: derive };
    return { journal: "", derive: derive };
  }

  function lignePiste(piste, ctx) {
    var muted = piste && piste.muted ? "muted" : "unmuted";
    var ready = piste && piste.readyState ? piste.readyState : "absent";
    var label = piste && piste.label ? piste.label : "sans nom";
    var etatCtx = ctx && ctx.state ? ctx.state : "absent";
    return "enreg · piste · " + muted + " · " + ready + " · " + label + " · " + etatCtx;
  }

  function ligneCloture(etat) {
    etat = etat || {};
    var niveau = typeof etat.niveauMax === "number" ? etat.niveauMax : 0;
    var n = typeof etat.morceaux === "number" ? etat.morceaux : 0;
    var delai = typeof etat.delaiMs === "number" ? etat.delaiMs : 0;
    return "enreg · clôture · niveauMax " + niveau + " · morceaux " + n + " · onstop " + delai + " ms";
  }

  function journaliser(options, ligne) {
    var fn = options && options.journal;
    if (typeof fn !== "function") return;
    try { fn(ligne); } catch (error) {}
  }

  function pisteAudio(stream) {
    if (!stream || !stream.getAudioTracks) return null;
    var pistes = stream.getAudioTracks();
    return pistes && pistes.length ? pistes[0] : null;
  }

  function couperFlux(ouvert) {
    if (!ouvert) return;
    try {
      if (ouvert.stream && ouvert.stream.getTracks) {
        ouvert.stream.getTracks().forEach(function (piste) { try { piste.stop(); } catch (error) {} });
      }
    } catch (error) {}
    try { if (ouvert.ctx && ouvert.ctx.close) ouvert.ctx.close(); } catch (error) {}
    if (flux === ouvert) flux = null;
  }

  function relacher() {
    dejaRouvert = false;
    if (!flux) return false;
    couperFlux(flux);
    return true;
  }

  function muet(actif) {
    if (!flux || !flux.stream || !flux.stream.getAudioTracks) return false;
    var pistes = flux.stream.getAudioTracks();
    var i;
    for (i = 0; i < pistes.length; i++) {
      try { pistes[i].enabled = !actif; } catch (error) {}
    }
    return true;
  }

  function ouvrirFlux(options, ephemere) {
    return new Promise(function (resolve, reject) {
      var media = typeof navigator !== "undefined" && navigator.mediaDevices;
      if (!media || typeof media.getUserMedia !== "function") {
        reject(new Error("getUserMedia absent"));
        return;
      }
      media.getUserMedia({ audio: contraintesMicro() }).then(function (stream) {
        var AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
        var ctx = null;
        var analyser = null;
        var tampon = null;
        try {
          if (AC) {
            ctx = new AC();
            if (ctx.state === "suspended" && ctx.resume) ctx.resume();
            var source = ctx.createMediaStreamSource(stream);
            analyser = ctx.createAnalyser();
            analyser.fftSize = 1024;
            source.connect(analyser);
            tampon = new Uint8Array(analyser.fftSize);
          }
        } catch (error) {
          ctx = null;
          analyser = null;
          tampon = null;
        }
        var ouvert = {
          stream: stream,
          ctx: ctx,
          analyser: analyser,
          tampon: tampon,
          ephemere: !!ephemere,
          muetDepuis: 0,
          journal: options && options.journal
        };
        var piste = pisteAudio(stream);
        journaliser(ouvert, lignePiste(piste, ctx));
        if (piste) {
          piste.onmute = function () {
            ouvert.muetDepuis = Date.now();
            journaliser(ouvert, "enreg · piste · onmute");
          };
          piste.onunmute = function () {
            ouvert.muetDepuis = 0;
            journaliser(ouvert, "enreg · piste · onunmute");
          };
          piste.onended = function () {
            journaliser(ouvert, "enreg · piste · onended");
          };
        }
        if (ctx) {
          ctx.onstatechange = function () {
            journaliser(ouvert, "enreg · contexte · " + ctx.state);
          };
        }
        resolve(ouvert);
      }, reject);
    });
  }

  function assurerFlux(options, garder) {
    if (!garder) {
      if (flux) couperFlux(flux);
      flux = null;
      return ouvrirFlux(options, true);
    }
    if (flux && flux.stream) {
      var piste = pisteAudio(flux.stream);
      var muetMs = 0;
      if (piste && piste.muted) {
        if (!flux.muetDepuis) flux.muetDepuis = Date.now();
        muetMs = Date.now() - flux.muetDepuis;
      }
      var plan = planMicro({
        reglage: "garder",
        flux: true,
        ecoute: true,
        ended: !piste || piste.readyState === "ended",
        muted: !!(piste && piste.muted),
        muetMs: muetMs,
        reouvert: dejaRouvert
      });
      if (plan.action === "garder" || plan.action === "laisser") {
        if (flux.ctx && flux.ctx.state === "suspended" && flux.ctx.resume) {
          try { flux.ctx.resume(); } catch (error) {}
        }
        flux.journal = options && options.journal;
        flux.ephemere = false;
        return Promise.resolve(flux);
      }
      if (plan.action === "rouvrir") {
        journaliser(options, "enreg · micro · rouvrir · " + plan.raison);
        dejaRouvert = true;
        couperFlux(flux);
        flux = null;
      }
    }
    return ouvrirFlux(options, false).then(function (ouvert) {
      flux = ouvert;
      return ouvert;
    });
  }

  function lancerPrise(ouvert, options, resolve, reject) {
    var stream = ouvert.stream;
    var analyser = ouvert.analyser;
    var tampon = ouvert.tampon;
    var mime = typeAudio();
    var rec;
    try {
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch (error) {
      if (ouvert.ephemere) couperFlux(ouvert);
      reject(error);
      return function () {};
    }
    var chunks = [];
    var octets = 0;
    var recording = false;
    var niveauMax = 0;
    var speechAt = 0;
    var silentSince = 0;
    var debut = Date.now();
    var fini = false;
    var clos = false;
    var sessionGen = 0;
    var gardeOnstop = 0;
    var morceauApresStop = false;
    var attenteMorceau = 0;
    var attenteAnnoncee = false;
    function creerEnregistreur() {
      return mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    }
    function brancher(nouveau) {
      sessionGen += 1;
      var gen = sessionGen;
      rec = nouveau;
      chunks = [];
      octets = 0;
      nouveau.ondataavailable = function (event) {
        if (gen !== sessionGen || !event.data || !event.data.size) return;
        if (fini) {
          morceauApresStop = true;
          chunks.push({ data: event.data, taille: event.data.size });
          return;
        }
        var decision = recevoirMorceau({
          morceaux: chunks,
          octets: octets,
          parole: recording
        }, { data: event.data, taille: event.data.size });
        if (decision.relancer) {
          sessionGen += 1;
          try { nouveau.stop(); } catch (error) {}
          try { brancher(creerEnregistreur()); } catch (error) { finir(false, "start"); }
          return;
        }
        chunks = decision.morceaux;
        octets = decision.octets;
        if (decision.envoyer) finir(true, "plafond");
      };
      try { nouveau.start(100); } catch (error) { finir(false, "start"); }
    }
    function cloture(conserver, pourquoi, tardif, delai) {
      if (clos) return;
      clos = true;
      clearTimeout(gardeOnstop);
      clearTimeout(attenteMorceau);
      attenteMorceau = 0;
      var parties = [];
      var i;
      for (i = 0; i < chunks.length; i++) parties.push(chunks[i].data || chunks[i]);
      var blob = conserver && parties.length ? new Blob(parties, { type: (rec && rec.mimeType) || mime || "audio/webm" }) : null;
      var ms = speechAt ? Date.now() - speechAt : Date.now() - debut;
      journaliser(ouvert, ligneCloture({ niveauMax: niveauMax, morceaux: chunks.length, delaiMs: delai || 0 }));
      if (tardif) journaliser(ouvert, "enreg · onstop tardif");
      if (ouvert.ephemere) couperFlux(ouvert);
      resolve({ blob: blob, ms: ms, pourquoi: pourquoi, niveauMax: niveauMax, morceaux: chunks.length });
    }
    function finir(conserver, pourquoi) {
      if (fini) return;
      fini = true;
      clearInterval(timer);
      var demande = Date.now();
      var courant = rec;
      function apres(venu) {
        if (clos) return;
        var delai = Date.now() - demande;
        if (venu === "erreur" || venu === "inactif") {
          cloture(conserver, pourquoi, false, delai);
          return;
        }
        var plan = planOnstop({
          onstop: venu === "onstop",
          delaiMs: delai,
          morceauApres: morceauApresStop
        });
        if (plan.action === "attendre") {
          if (!attenteAnnoncee) {
            attenteAnnoncee = true;
            journaliser(ouvert, "enreg · dernier morceau · attente");
          }
          if (!attenteMorceau) {
            attenteMorceau = setTimeout(function () {
              attenteMorceau = 0;
              apres(venu);
            }, 40);
          }
          return;
        }
        cloture(conserver, pourquoi, !!plan.tardif, delai);
      }
      if (courant && courant.state !== "inactive") {
        morceauApresStop = false;
        courant.onstop = function () { apres("onstop"); };
        try { courant.stop(); } catch (error) { apres("erreur"); }
        gardeOnstop = setTimeout(function () { apres("delai"); }, ONSTOP_MS);
      } else apres("inactif");
    }
    var timer = setInterval(function () {
      if (fini) return;
      var autorise = true;
      try { if (options.peut) autorise = options.peut() !== false; } catch (error) { autorise = false; }
      if (!autorise) {
        finir(false, "retenu");
        return;
      }
      if (!ouvert.ephemere) {
        var piste = pisteAudio(stream);
        var muetMs = 0;
        if (piste && piste.muted) {
          if (!ouvert.muetDepuis) ouvert.muetDepuis = Date.now();
          muetMs = Date.now() - ouvert.muetDepuis;
        } else ouvert.muetDepuis = 0;
        var planPiste = planMicro({
          reglage: "garder",
          flux: true,
          ecoute: true,
          ended: !piste || piste.readyState === "ended",
          muted: !!(piste && piste.muted),
          muetMs: muetMs,
          reouvert: dejaRouvert
        });
        if (planPiste.action === "rouvrir") {
          journaliser(ouvert, "enreg · micro · rouvrir · " + planPiste.raison);
          dejaRouvert = true;
          ouvert.ephemere = true;
          finir(false, "piste");
          return;
        }
      }
      var maintenant = Date.now();
      var attente = typeof options.attenteMs === "number" ? options.attenteMs : (options.inscription ? ATTENTE_INSCRIPTION_MS : ATTENTE_MS);
      if (!recording && maintenant - debut >= attente) {
        finir(false, "attente");
        return;
      }
      var niveau = analyser ? niveauAnalyseur(analyser, tampon) : 0;
      if (options.onNiveau) options.onNiveau(niveau);
      if (!recording && ignorerBip({ depuisMs: maintenant - debut, fenetreMs: options.ignorerMs })) {
        return;
      }
      if (recording && niveau > niveauMax) niveauMax = niveau;
          var decisionNiveau = avancer({
            recording: recording,
            niveau: niveau,
            maintenant: maintenant,
            speechAt: speechAt,
            silentSince: silentSince,
            silenceMs: options.silenceMs,
            maxMs: typeof options.maxMs === "number" ? options.maxMs : MAX_MS,
            seuil: options.inscription ? SEUIL_INSCRIPTION : SEUIL
          });
      if (decisionNiveau.action === "commencer") {
        recording = true;
        speechAt = maintenant;
        silentSince = 0;
        niveauMax = niveau;
        if (options.onDebut) options.onDebut();
      } else if (decisionNiveau.action === "continuer") {
        silentSince = decisionNiveau.silentSince;
      } else if (decisionNiveau.action === "finir") {
        var duree = speechAt ? maintenant - speechAt : 0;
        var valable = priseValable({ ms: duree, niveauMax: niveauMax, inscription: !!options.inscription });
        if (!valable.envoyer) finir(false, valable.raison);
        else finir(true, decisionNiveau.raison);
      }
    }, 80);
    try { brancher(rec); } catch (error) { finir(false, "start"); }
    return function () { finir(false, "coupe"); };
  }

  function demarrer(options) {
    options = options || {};
    var garder = options.reglage !== "rouvrir";
    var poignee = { stop: function () {} };
    var arreter = null;
    journaliser(options, "enreg · micro · " + (garder ? "garder ouvert" : "rouvrir à chaque écoute"));
    poignee.promesse = assurerFlux(options, garder).then(function (ouvert) {
      return new Promise(function (resolve, reject) {
        arreter = lancerPrise(ouvert, options, resolve, reject);
        poignee.stop = function () { if (arreter) arreter(); };
      });
    });
    poignee.stop = function () { if (arreter) arreter(); };
    return poignee;
  }

  return {
    SEUIL: SEUIL,
    SEUIL_INSCRIPTION: SEUIL_INSCRIPTION,
    ATTENTE_MS: ATTENTE_MS,
    ATTENTE_INSCRIPTION_MS: ATTENTE_INSCRIPTION_MS,
    SILENCE_MS: SILENCE_MS,
    MAX_MS: MAX_MS,
    PREROLL_MS: PREROLL_MS,
    PLAFOND_OCTETS: PLAFOND_OCTETS,
    PHRASE_REPETE: PHRASE_REPETE,
    IGNORER_BIP_MS: IGNORER_BIP_MS,
    ECOUTER_MS: ECOUTER_MS,
    ESSAIS_TRANSCRIPTION_MAX: ESSAIS_TRANSCRIPTION_MAX,
    ignorerBip: ignorerBip,
    planEcouteApresVoix: planEcouteApresVoix,
    planRelanceTranscription: planRelanceTranscription,
    nomPartiel: nomPartiel,
    planTourEcoute: planTourEcoute,
    DUREE_MIN_MS: DUREE_MIN_MS,
    NIVEAU_MIN: NIVEAU_MIN,
    NIVEAU_MIN_INSCRIPTION: NIVEAU_MIN_INSCRIPTION,
    priseValable: priseValable,
    formaterParler: formaterParler,
    cacheParole: cacheParole,
    recevoirMorceau: recevoirMorceau,
    suiteApresReponse: suiteApresReponse,
    tesla: tesla,
    choisirMode: choisirMode,
    silencePour: silencePour,
    raisonMode: raisonMode,
    peutEnregistrer: peutEnregistrer,
    avancer: avancer,
    decouper: decouper,
    langueCourte: langueCourte,
    formaterEnvoi: formaterEnvoi,
    lireReponse: lireReponse,
    erreurMessage: erreurMessage,
    demarrer: demarrer,
    relacher: relacher,
    muet: muet,
    planMicro: planMicro,
    DERNIER_MORCEAU_MS: DERNIER_MORCEAU_MS,
    planOnstop: planOnstop,
    planReprisePage: planReprisePage,
    planInvitation: planInvitation,
    planPouls: planPouls,
    contraintesMicro: contraintesMicro,
    lignePiste: lignePiste,
    ligneCloture: ligneCloture
  };
});

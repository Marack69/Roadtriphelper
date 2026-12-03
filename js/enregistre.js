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
  var SILENCE_MS = 900;
  var MAX_MS = 8000;
  var PREROLL_MS = 300;
  var ATTENTE_MS = 8000;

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

  function demarrer(options) {
    options = options || {};
    var poignee = { stop: function () {} };
    poignee.promesse = new Promise(function (resolve, reject) {
      var media = typeof navigator !== "undefined" && navigator.mediaDevices;
      if (!media || typeof media.getUserMedia !== "function") {
        reject(new Error("getUserMedia absent"));
        return;
      }
      media.getUserMedia({ audio: true }).then(function (stream) {
        var AC = window.AudioContext || window.webkitAudioContext;
        var ctx = AC ? new AC() : null;
        var analyser = null;
        var tampon = null;
        if (ctx) {
          if (ctx.state === "suspended" && ctx.resume) ctx.resume();
          var source = ctx.createMediaStreamSource(stream);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          source.connect(analyser);
          tampon = new Uint8Array(analyser.fftSize);
        }
        var mime = typeAudio();
        var rec;
        try {
          rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        } catch (error) {
          stream.getTracks().forEach(function (piste) { piste.stop(); });
          if (ctx && ctx.close) ctx.close();
          reject(error);
          return;
        }
        var chunks = [];
        var ring = [];
        var recording = false;
        var speechAt = 0;
        var silentSince = 0;
        var debut = Date.now();
        var fini = false;
        rec.ondataavailable = function (event) {
          if (!event.data || !event.data.size) return;
          if (!recording) {
            ring.push({ t: Date.now(), data: event.data });
            var coupe = Date.now() - PREROLL_MS;
            var garde = [];
            var i;
            for (i = 0; i < ring.length; i++) if (ring[i].t >= coupe) garde.push(ring[i]);
            ring = garde;
          } else {
            chunks.push(event.data);
          }
        };
        function cloture(garder, pourquoi) {
          var blob = garder ? new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" }) : null;
          var ms = speechAt ? Date.now() - speechAt : Date.now() - debut;
          try { stream.getTracks().forEach(function (piste) { piste.stop(); }); } catch (error) {}
          try { if (ctx && ctx.close) ctx.close(); } catch (error) {}
          resolve({ blob: blob, ms: ms, pourquoi: pourquoi });
        }
        function finir(garder, pourquoi) {
          if (fini) return;
          fini = true;
          clearInterval(timer);
          if (rec.state !== "inactive") {
            rec.onstop = function () { cloture(garder, pourquoi); };
            try { rec.stop(); } catch (error) { cloture(garder, pourquoi); }
          } else cloture(garder, pourquoi);
        }
        poignee.stop = function () { finir(false, "coupe"); };
        var timer = setInterval(function () {
          if (fini) return;
          var autorise = true;
          try { if (options.peut) autorise = options.peut() !== false; } catch (error) { autorise = false; }
          if (!autorise) {
            finir(false, "retenu");
            return;
          }
          var maintenant = Date.now();
          if (!recording && maintenant - debut >= ATTENTE_MS) {
            finir(false, "attente");
            return;
          }
          var decision = avancer({
            recording: recording,
            niveau: analyser ? niveauAnalyseur(analyser, tampon) : 0,
            maintenant: maintenant,
            speechAt: speechAt,
            silentSince: silentSince
          });
          if (decision.action === "commencer") {
            recording = true;
            speechAt = maintenant;
            silentSince = 0;
            var j;
            for (j = 0; j < ring.length; j++) chunks.push(ring[j].data);
            ring = [];
            if (options.onDebut) options.onDebut();
          } else if (decision.action === "continuer") {
            silentSince = decision.silentSince;
          } else if (decision.action === "finir") {
            finir(true, decision.raison);
          }
        }, 80);
        try { rec.start(100); } catch (error) { finir(false, "start"); }
      }, reject);
    });
    return poignee;
  }

  return {
    SEUIL: SEUIL,
    SILENCE_MS: SILENCE_MS,
    MAX_MS: MAX_MS,
    PREROLL_MS: PREROLL_MS,
    tesla: tesla,
    choisirMode: choisirMode,
    peutEnregistrer: peutEnregistrer,
    avancer: avancer,
    decouper: decouper,
    langueCourte: langueCourte,
    formaterEnvoi: formaterEnvoi,
    lireReponse: lireReponse,
    erreurMessage: erreurMessage,
    demarrer: demarrer
  };
});

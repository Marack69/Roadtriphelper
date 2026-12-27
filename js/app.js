/* Le jeu des noms : sonde micro et partie.
   Le micro reste dans l'appareil. Wikidata sert seulement à vérifier
   qu'un nom est une personne ou un personnage connu. Aucun traceur. */
(function () {
  "use strict";

  var JOURNAL_KEY = "banc-tesla-journal-v1";
  var GAME_KEY = "banc-tesla-jeu-v1";
  var TAB_KEY = "banc-tesla-onglet";
  var PERSON_KEY = "banc-tesla-personnes-v1";
  var LOG_CAP = 4000;
  var BENCH_N = 4000000;

  var SUM_WASM = new Uint8Array([
    0, 97, 115, 109, 1, 0, 0, 0, 1, 6, 1, 96, 1, 127, 1, 127, 3, 2, 1, 0, 7, 7, 1,
    3, 115, 117, 109, 0, 0, 10, 37, 1, 35, 1, 2, 127, 2, 64, 3, 64, 32, 1, 32, 0, 79,
    13, 1, 32, 2, 32, 1, 106, 33, 2, 32, 1, 65, 1, 106, 33, 1, 12, 0, 11, 11, 32, 2, 11
  ]);
  var SIMD_WASM = new Uint8Array([
    0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0,
    65, 0, 253, 15, 253, 98, 11
  ]);
  var THREADS_WASM = new Uint8Array([
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 4, 1, 3, 1, 1, 10,
    11, 1, 9, 0, 65, 0, 254, 16, 2, 0, 26, 11
  ]);

  var journal = [];
  var journalDropped = 0;
  var lastMark = null;
  var clearArmed = false;
  var clearTimer = 0;
  var resetArmed = false;
  var resetTimer = 0;

  var mic = {
    supported: null,
    permission: "attente",
    errorName: "",
    errorMessage: "",
    permQuery: "",
    devices: [],
    stream: null,
    audioCtx: null,
    analyser: null,
    timeData: null,
    level: null,
    timer: null,
    raf: 0,
    lastTick: 0,
    running: false,
    pending: false,
    hadSession: false,
    stopRequested: false
  };

  var caps = {
    ua: "",
    brands: "",
    platform: "",
    mobile: false,
    hardwareConcurrency: null,
    deviceMemory: null,
    audioWorklet: null,
    crossOriginIsolated: null,
    simd: null,
    threads: null,
    sab: "attente",
    webgpu: null,
    jsScore: null,
    jsMs: null,
    wasmScore: null,
    wasmMs: null,
    wasmState: "attente",
    benchNote: "",
    speechSynthesis: null,
    speechRecognitionKind: "attente",
    voiceName: "",
    voiceLang: "",
    voiceLocal: null
  };

  var game = {
    players: [],
    nextId: 1,
    mode: null,
    started: false,
    turn: 0,
    required: null,
    last: null,
    counts: {},
    scores: {},
    history: [],
    typeId: "",
    finished: false,
    celebrated: {},
    chronoSec: 15,
    toursFaits: 0,
    defiErreurs: 0,
    defiPasses: 0,
    defiNumero: 0,
    defiJour: "",
    defiLettre: "",
    defiCategorie: null,
    defiRejeu: false,
    defiDoitFinir: false,
    defiCompte: false,
    defiSerie: 0,
    categorieId: "",
    niveauId: "",
    soloPasses: 0,
    soloToursJoueur: 0,
    soloToursClaudia: 0,
    ordreElimination: [],
    elimDoitSortir: false,
    objectifCoop: "",
    coopErreurs: 0,
    coopTrouves: {},
    coopBonusDonne: false,
    coopVictoire: false,
    coopDoitFinir: false,
    nomsEquipes: ["", ""],
    derniersEquipe: { derniers: [null, null] },
    sens: 1,
    sensInverse: false,
    vote: null,
    vf: null
  };

  var speechVoice = null;
  var speechRec = null;
  var speechListening = false;
  var userPaused = false;
  var dernieresLectures = [];
  var annulationSynth = 0;
  var journalIndex = 0;
  var journalSeq = 0;
  var journalTimer = 0;
  var journalBackoff = 0;
  var currentTab = "micro";
  var speakerIndex = null;
  var voteApercu = "";
  var roomRole = "solo";
  var roomCode = "";
  var roomBroker = "";
  var guestId = "";
  var roomLink = null;
  var guestPulse = 0;
  var guestSpokenTurn = -1;
  var guestVote = "";
  var idleSweep = 0;
  var micDenied = false;
  var micEmbedded = false;
  var micLastAsk = 0;
  var listenFromGesture = false;
  var pendingJoin = false;
  var pendingQui = null;
  var nudgeTimers = [];
  var nudgeCursor = {};
  var portraitHere = true;
  var portraitSound = true;
  var musiqueActive = true;
  var sessionMusique = false;
  var musiqueOctets = null;
  var musiqueBuffer = null;
  var musiqueSource = null;
  var musiqueGain = null;
  var musiqueElement = null;
  var musiqueGeneration = 0;
  var musiqueEnDemande = false;
  var langPinned = false;
  var roomLang = "fr";
  var partageSansPrenoms = true;
  var qrMode = "resultat";
  var pageResultat = false;
  var pageDefiAmi = false;
  var defiAmiCharge = null;
  var defiAmiPartie = null;
  var defiAmiInclureSurnom = false;
  var DEFI_AMI_KEY = "rth-defi-ami";
  var magasinProfil = null;
  var profilActif = "";
  var partiesOuvertes = false;
  var amisOuverts = false;
  var amisCreationOuverte = false;
  var codeAmiEnAttente = "";
  var magasinAmis = null;
  var amisPeriode = "jour";
  var amisVue = "amis";
  var amisEcouteCode = false;
  var liaisonApercu = "";
  var presenceApercu = "";
  var liaisonsCache = [];
  var presenceTimer = 0;
  var salleAmisId = "";
  var salleAmisLien = null;
  var amisRole = "";
  var amisSeq = 0;
  var amisProposition = null;
  var serveurAmisOk = false;
  var nouveauxProfils = [];
  var anneesIgnorees = {};
  var taquinClipPlayed = false;
  var personToken = 0;
  var tourJeton = 0;
  var tourMotif = "";
  var suiviValider = null;
  var chronoEtat = null;
  var chronoTimer = 0;
  var chronoGeleMs = null;

  function avancerTour(motif) {
    tourJeton += 1;
    tourMotif = motif || "tour";
  }
  var sonsIndex = null;
  var ecouteTour = { pending: "", essais: 0, partielTenu: false, cle: "" };
  var sonsChargement = null;
  var stageTimer = 0;
  var personMemory = {};
  var homeNeedsGesture = false;
  var explicationDite = false;
  var explicationJusqua = 0;
  var microCoupe = false;
  var reprisesAuto = 0;
  var homeKeepListening = false;
  var homeTimer = 0;
  var accueilMinuteur = 0;
  var accueilEcouteDepuis = 0;
  var speakToken = 0;
  var hearToken = 0;
  var resumeToken = 0;
  var speakingNow = false;
  var speechTail = false;
  var speechEndedAt = 0;
  var repliParole = false;
  var voixRelais = false;
  var lectureRelais = false;
  var lectureVoix = false;
  var lectureEtiquette = "";
  var fileVoix = [];
  var voixConnues = {};
  var voixOrdre = [];
  var voixGeneration = 0;
  var audioVoix = null;
  var voixUrl = "";
  var voixTimer = 0;
  var voixCoupe = 0;
  var cacheAudio = { table: {}, ordre: [] };
  var audioRelais = null;
  var reseauSuite = 0;
  var enregistrement = null;
  var enregGeneration = 0;
  var echoUntil = 0;
  var lastSpoken = "";
  var saidLog = [];
  var answerState = null;
  var answerTimer = 0;
  var answerHeld = false;
  var listenSink = null;
  var pendingConfirm = null;
  var pendingChoices = null;
  var addingName = false;
  var searchTimer = 0;
  var searchSpeakTimer = 0;
  var bonNomCount = 0;
  var claudiaPref = true;
  var relaisClient = null;
  var billboardIndex = 0;
  var billboardTimer = 0;
  var nameStore = null;
  var listenPaused = null;
  var speakPump = 0;
  var setup = null;
  var audioUnlocked = false;
  var audioCtxUnlock = null;
  var debugLines = [];

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function stamp(date) {
    var d = date || new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function formatFixed(value, digits) {
    if (typeof value !== "number" || !isFinite(value)) return "—";
    return value.toFixed(digits).replace(".", ",");
  }

  function yn(value) {
    if (value === true) return "oui";
    if (value === false) return "non";
    return "…";
  }

  function addText(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function readStore(key) {
    try {
      var raw = sessionStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function personCacheStore() {
    var cap = 160;
    function read() {
      try {
        var raw = localStorage.getItem(PERSON_KEY);
        if (!raw) return personMemory;
        var data = JSON.parse(raw);
        if (!data || typeof data !== "object") return personMemory;
        return data;
      } catch (error) {
        return personMemory;
      }
    }
    function write(data) {
      personMemory = data;
      try {
        localStorage.setItem(PERSON_KEY, JSON.stringify(data));
      } catch (error) {}
    }
    return {
      get: function (key) {
        var data = read();
        return data[key] || null;
      },
      set: function (key, value) {
        var data = read();
        data[key] = value;
        var keys = [];
        var name;
        for (name in data) {
          if (Object.prototype.hasOwnProperty.call(data, name)) keys.push(name);
        }
        if (keys.length > cap) {
          keys.sort(function (a, b) { return (data[a].until || 0) - (data[b].until || 0); });
          var drop = keys.length - cap;
          var i;
          for (i = 0; i < drop; i++) delete data[keys[i]];
        }
        write(data);
      }
    };
  }

  var personCache = personCacheStore();

  function writeStore(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  }

  function persistJournal() {
    writeStore(JOURNAL_KEY, {
      entries: journal,
      dropped: journalDropped,
      lastMark: lastMark
    });
  }

  function trimJournal() {
    if (journal.length <= LOG_CAP) return;
    var keepNotice = journal[0] && journal[0].msg.indexOf("ANCIENNES LIGNES") === 0;
    if (keepNotice) {
      var extra = journal.length - LOG_CAP;
      journalDropped += extra;
      journal.splice(1, extra);
      journal[0].msg = "ANCIENNES LIGNES retirées du journal (" + journalDropped + ")";
      journal[0].t = stamp();
      return;
    }
    journalDropped += journal.length - (LOG_CAP - 1);
    journal.splice(0, journal.length - (LOG_CAP - 1));
    journal.unshift({
      t: stamp(),
      msg: "ANCIENNES LIGNES retirées du journal (" + journalDropped + ")"
    });
  }

  function renderLog() {
    var pre = $("log");
    if (!pre) return;
    var distance = pre.scrollHeight - pre.scrollTop - pre.clientHeight;
    var stick = distance < 48;
    var top = pre.scrollTop;
    var lines = new Array(journal.length);
    for (var i = 0; i < journal.length; i++) {
      lines[i] = "[" + journal[i].t + "] " + journal[i].msg;
    }
    pre.textContent = lines.join("\n");
    var count = journal.length + " ligne" + (journal.length > 1 ? "s" : "");
    if (journalDropped) count += " · " + journalDropped + " retirées";
    $("log-count").textContent = count;
    if (stick) pre.scrollTop = pre.scrollHeight;
    else pre.scrollTop = top;
  }

  function log(msg) {
    journal.push({ t: stamp(), msg: msg });
    trimJournal();
    persistJournal();
    var last = $("last-line");
    if (last) {
      var entry = journal[journal.length - 1];
      last.textContent = "[" + entry.t + "] " + entry.msg;
    }
    renderLog();
    refreshReportIfIdle();
  }

  function restoreJournal() {
    var data = readStore(JOURNAL_KEY);
    if (!data || !Array.isArray(data.entries)) return false;
    var entries = [];
    for (var i = 0; i < data.entries.length; i++) {
      var item = data.entries[i];
      if (item && typeof item.t === "string" && typeof item.msg === "string") {
        entries.push({ t: item.t, msg: item.msg });
      }
    }
    journal = entries;
    journalDropped = typeof data.dropped === "number" ? data.dropped : 0;
    if (data.lastMark && typeof data.lastMark.label === "string" && typeof data.lastMark.t === "string") {
      lastMark = { label: data.lastMark.label, t: data.lastMark.t };
    }
    return entries.length > 0;
  }

  function levelPercent(level) {
    if (typeof level !== "number" || !isFinite(level)) return null;
    return Math.max(0, Math.min(100, Math.round(Math.sqrt(level) * 180)));
  }

  function currentTrack() {
    if (!mic.stream || typeof mic.stream.getAudioTracks !== "function") return null;
    var tracks = mic.stream.getAudioTracks();
    return tracks.length ? tracks[0] : null;
  }

  function pisteSnapshot() {
    if (!mic.running) {
      if (mic.hadSession) return { piste: "off", go: null, label: "MICRO ARRÊTÉ" };
      return { piste: "off", go: null, label: "EN ATTENTE" };
    }
    var track = currentTrack();
    if (!track) return { piste: "dead", go: false, label: "NO-GO — aucune piste" };
    if (track.readyState === "ended") return { piste: "ended", go: false, label: "NO-GO — piste terminée" };
    if (track.muted) return { piste: "mute", go: false, label: "NO-GO — piste muette" };
    if (!track.enabled) return { piste: "dead", go: false, label: "NO-GO — piste désactivée" };
    if (track.readyState === "live") return { piste: "live", go: true, label: "GO — piste live" };
    return { piste: "dead", go: false, label: "NO-GO — piste inactive" };
  }

  function permCode() {
    if (mic.permission === "accordée") return "oui";
    if (mic.permission === "refusée") return "non";
    if (mic.permission === "erreur") return "err";
    return "attente";
  }

  function gpuCode() {
    if (!caps.webgpu) return "…";
    if (!caps.webgpu.api) return "non";
    if (caps.webgpu.adapter) return "oui";
    return "sans";
  }

  function sabCode() {
    if (caps.sab === "oui") return "oui";
    if (caps.sab === "absent") return "non";
    if (caps.sab === "bloque") return "bloque";
    return "…";
  }

  function wasmCode() {
    if (caps.wasmState === "ok") return String(caps.wasmScore);
    if (caps.wasmState === "echec") return "echec";
    return "…";
  }

  function asrCode() {
    if (caps.speechRecognitionKind === "SpeechRecognition") return "std";
    if (caps.speechRecognitionKind === "webkitSpeechRecognition") return "webkit";
    if (caps.speechRecognitionKind === "absent") return "non";
    return "…";
  }

  function shortCode() {
    var snap = pisteSnapshot();
    var niv = levelPercent(mic.level);
    return [
      "SEC=" + yn(window.isSecureContext === true),
      "MED=" + yn(mic.supported),
      "PERM=" + permCode(),
      "PISTE=" + snap.piste,
      "NIV=" + (niv === null ? "—" : String(niv)),
      "GPU=" + gpuCode(),
      "SIMD=" + yn(caps.simd),
      "THR=" + yn(caps.threads),
      "SAB=" + sabCode(),
      "ISO=" + yn(caps.crossOriginIsolated),
      "AW=" + yn(caps.audioWorklet),
      "CPU=" + (caps.hardwareConcurrency == null ? "—" : String(caps.hardwareConcurrency)),
      "MEM=" + (caps.deviceMemory == null ? "—" : String(caps.deviceMemory)),
      "JS=" + (caps.jsScore == null ? "…" : String(caps.jsScore)),
      "WASM=" + wasmCode(),
      "TTS=" + yn(caps.speechSynthesis),
      "ASR=" + asrCode()
    ].join(" ");
  }

  function updateCode() {
    var node = $("short-code");
    if (node) node.textContent = shortCode();
  }

  function gpuText() {
    if (!caps.webgpu) return "lecture…";
    if (!caps.webgpu.api) return "navigator.gpu absent";
    if (caps.webgpu.error) return "erreur — " + caps.webgpu.error;
    if (!caps.webgpu.adapter) {
      var detail = caps.webgpu.detail && caps.webgpu.detail !== "aucun adaptateur"
        ? " — " + caps.webgpu.detail
        : "";
      return "API présente, aucun adaptateur" + detail;
    }
    var bits = ["API oui", "adaptateur oui"];
    if (caps.webgpu.description) bits.push(caps.webgpu.description);
    else {
      var extra = [caps.webgpu.vendor, caps.webgpu.architecture, caps.webgpu.device].filter(function (part) {
        return !!part;
      });
      if (extra.length) bits.push(extra.join(" · "));
    }
    return bits.join(" — ");
  }

  function sabLabel() {
    if (caps.sab === "oui") return "oui, utilisable";
    if (caps.sab === "absent") return "absent";
    if (caps.sab === "bloque") return "bloqué (page non isolée)";
    return "lecture…";
  }

  function scoreLabel(score, ms) {
    if (score == null) return "calcul…";
    var text = String(score) + " op/ms";
    if (ms != null) text += " · " + formatFixed(ms, 1) + " ms";
    return text;
  }

  function ynLabel(value) {
    if (value === true) return "oui";
    if (value === false) return "non";
    return "lecture…";
  }

  function buildReport() {
    var lines = [];
    lines.push((window.Phrases ? window.Phrases.t("appTitle") : "Le jeu des noms") + " — rapport");
    lines.push("Date : " + stamp());
    lines.push("URL : " + location.href);
    lines.push("Contexte sécurisé : " + (window.isSecureContext ? "oui" : "non"));
    lines.push("");
    lines.push("Agent");
    lines.push(caps.ua || navigator.userAgent || "—");
    if (caps.platform) lines.push("Plateforme : " + caps.platform + (caps.mobile ? " · mobile" : ""));
    if (caps.brands) lines.push("Marques : " + caps.brands);
    lines.push("");
    lines.push("Capacités");
    lines.push("WebGPU : " + gpuText());
    lines.push("WASM SIMD : " + ynLabel(caps.simd));
    lines.push("WASM threads : " + ynLabel(caps.threads));
    lines.push("SharedArrayBuffer : " + sabLabel());
    lines.push("crossOriginIsolated : " + ynLabel(caps.crossOriginIsolated));
    lines.push("AudioWorklet : " + ynLabel(caps.audioWorklet));
    lines.push("hardwareConcurrency : " + (caps.hardwareConcurrency == null ? "non divulgué" : String(caps.hardwareConcurrency)));
    lines.push("deviceMemory : " + (caps.deviceMemory == null ? "non divulguée" : caps.deviceMemory + " Go"));
    lines.push("Indice JS : " + scoreLabel(caps.jsScore, caps.jsMs));
    lines.push("Indice WASM : " + (caps.wasmState === "echec" ? "échec" : scoreLabel(caps.wasmScore, caps.wasmMs)));
    if (caps.benchNote) lines.push(caps.benchNote);
    lines.push("");
    lines.push("Voix");
    lines.push("speechSynthesis : " + ynLabel(caps.speechSynthesis));
    lines.push("Voix choisie : " + voiceReport());
    lines.push("SpeechRecognition : " + (caps.speechRecognitionKind || "absent"));
    lines.push("Moteur : " + speechEngineNote());
    lines.push("");
    lines.push("Micro");
    lines.push("getUserMedia : " + (mic.supported ? "pris en charge" : mic.supported === false ? "absent" : "inconnu"));
    lines.push("Permission demandée : " + mic.permission);
    if (mic.permQuery) lines.push("Permissions API : " + permQueryLabel(mic.permQuery));
    lines.push("Erreur : " + (mic.errorName ? mic.errorName + " — " + mic.errorMessage : "—"));
    lines.push("Micros vus : " + (mic.devices.length ? mic.devices.length + " — " + mic.devices.join(" · ") : "0"));
    lines.push("En cours : " + (mic.running ? "oui" : "non"));
    lines.push("AudioContext : " + (mic.audioCtx ? mic.audioCtx.state : "—"));
    lines.push("Dernière marque : " + (lastMark ? lastMark.label + " · " + lastMark.t : "—"));
    lines.push("");
    lines.push("Code");
    lines.push(shortCode());
    lines.push("");
    lines.push("Journal");
    for (var i = 0; i < journal.length; i++) {
      lines.push("[" + journal[i].t + "] " + journal[i].msg);
    }
    lines.push("");
    lines.push("Le vumètre n'a pas quitté l'appareil.");
    lines.push(speechEngineNote());
    return lines.join("\n");
  }

  function refreshReportIfIdle() {
    var details = $("report-details");
    var box = $("report-full");
    if (!details || !box || !details.open) return;
    if (document.activeElement === box) return;
    box.value = buildReport();
  }

  function renderCaps() {
    var root = $("caps");
    if (!root) return;
    clearNode(root);
    function row(label, value) {
      var div = document.createElement("div");
      div.className = "cap-row";
      addText(div, "span", "cap-k", label);
      addText(div, "span", "cap-v", value);
      root.appendChild(div);
    }
    row("Agent", caps.ua || "—");
    if (caps.brands) row("Marques", caps.brands);
    if (caps.platform) row("Plateforme", caps.platform + (caps.mobile ? " · mobile" : ""));
    row("WebGPU", gpuText());
    row("WASM SIMD", ynLabel(caps.simd));
    row("WASM threads", ynLabel(caps.threads));
    row("SharedArrayBuffer", sabLabel());
    row("crossOriginIsolated", ynLabel(caps.crossOriginIsolated));
    row("AudioWorklet", ynLabel(caps.audioWorklet));
    row("Cœurs logiques", caps.hardwareConcurrency == null ? "non divulgué" : String(caps.hardwareConcurrency));
    row("Mémoire", caps.deviceMemory == null ? "non divulguée" : caps.deviceMemory + " Go (approx.)");
    row("Indice JS", scoreLabel(caps.jsScore, caps.jsMs));
    row("Indice WASM", caps.wasmState === "echec" ? "échec" : scoreLabel(caps.wasmScore, caps.wasmMs));
    row("Synthèse vocale", voiceReport());
    row("Reconnaissance", speechEngineNote());
    var note = $("bench-note");
    var parts = ["Indice : tours par milliseconde pour additionner 4 000 000 entiers. Médiane de 3 essais, après un échauffement."];
    if (caps.benchNote) parts.push(caps.benchNote);
    note.textContent = parts.join(" ");
  }

  function detectSimd() {
    if (typeof WebAssembly === "undefined" || typeof WebAssembly.validate !== "function") return false;
    try { return WebAssembly.validate(SIMD_WASM); } catch (error) { return false; }
  }

  function detectThreads() {
    if (typeof WebAssembly === "undefined" || typeof WebAssembly.validate !== "function") return false;
    try { return WebAssembly.validate(THREADS_WASM); } catch (error) { return false; }
  }

  function detectSab() {
    if (typeof SharedArrayBuffer !== "function") return "absent";
    try {
      var buffer = new SharedArrayBuffer(8);
      return buffer.byteLength === 8 ? "oui" : "bloque";
    } catch (error) {
      return "bloque";
    }
  }

  function detectAudioWorklet() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !AC.prototype) return false;
    return "audioWorklet" in AC.prototype;
  }

  function readUaHints() {
    var data = navigator.userAgentData;
    if (!data) return;
    if (data.brands && data.brands.length) {
      var parts = [];
      for (var i = 0; i < data.brands.length; i++) {
        parts.push((data.brands[i].brand || "") + " " + (data.brands[i].version || ""));
      }
      caps.brands = parts.join(", ");
    }
    caps.platform = data.platform || "";
    caps.mobile = !!data.mobile;
  }

  function detectWebGPU() {
    if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== "function") {
      caps.webgpu = { api: false, adapter: false };
      return Promise.resolve();
    }
    var request;
    try {
      request = navigator.gpu.requestAdapter();
    } catch (error) {
      caps.webgpu = { api: true, adapter: false, error: error.message || String(error) };
      return Promise.resolve();
    }
    var timeout = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error("délai dépassé")); }, 4000);
    });
    return Promise.race([request, timeout]).then(function (adapter) {
      if (!adapter) {
        caps.webgpu = { api: true, adapter: false, detail: "aucun adaptateur" };
        return;
      }
      function apply(info) {
        info = info || {};
        caps.webgpu = {
          api: true,
          adapter: true,
          vendor: info.vendor || "",
          architecture: info.architecture || "",
          device: info.device || "",
          description: info.description || ""
        };
      }
      var info = null;
      try { info = adapter.info || null; } catch (error) { info = null; }
      if (info) {
        apply(info);
        return;
      }
      if (typeof adapter.requestAdapterInfo === "function") {
        return adapter.requestAdapterInfo().then(apply, function () { apply(null); });
      }
      apply(null);
    }, function (error) {
      caps.webgpu = {
        api: true,
        adapter: false,
        error: error && error.message ? error.message : String(error)
      };
    });
  }

  function jsSum(n) {
    var s = 0;
    for (var i = 0; i < n; i++) s = (s + i) | 0;
    return s;
  }

  function timeLoop(fn) {
    var sink = fn();
    var samples = [];
    for (var i = 0; i < 3; i++) {
      var t0 = performance.now();
      sink = fn();
      samples.push(performance.now() - t0);
    }
    samples.sort(function (a, b) { return a - b; });
    return { ms: samples[1], sink: sink };
  }

  function scoreOf(ms, n) {
    if (!(ms > 0)) return n;
    return Math.round(n / ms);
  }

  function runBench() {
    try {
      var js = timeLoop(function () { return jsSum(BENCH_N); });
      caps.jsScore = scoreOf(js.ms, BENCH_N);
      caps.jsMs = js.ms;
    } catch (error) {
      caps.benchNote = "JS : " + (error.message || error);
    }
    renderCaps();
    updateCode();

    if (typeof WebAssembly === "undefined" || typeof WebAssembly.instantiate !== "function") {
      caps.wasmState = "echec";
      caps.benchNote = "WebAssembly.instantiate est absent.";
      renderCaps();
      updateCode();
      log("INDICE JS=" + (caps.jsScore == null ? "—" : caps.jsScore) + " WASM=echec");
      return;
    }

    WebAssembly.instantiate(SUM_WASM).then(function (result) {
      var sum = result.instance.exports.sum;
      if (typeof sum !== "function" || sum(1000) !== jsSum(1000)) {
        caps.wasmState = "echec";
        caps.benchNote = "Le contrôle WASM ne correspond pas au calcul JS.";
        return;
      }
      var wasm = timeLoop(function () { return sum(BENCH_N); });
      if ((wasm.sink | 0) !== (jsSum(BENCH_N) | 0)) {
        caps.wasmState = "echec";
        caps.benchNote = "Résultat WASM différent du JS sur la charge complète.";
        return;
      }
      caps.wasmScore = scoreOf(wasm.ms, BENCH_N);
      caps.wasmMs = wasm.ms;
      caps.wasmState = "ok";
    }, function (error) {
      caps.wasmState = "echec";
      caps.benchNote = "WASM : " + (error && error.message ? error.message : error);
    }).then(function () {
      renderCaps();
      updateCode();
      log("INDICE JS=" + (caps.jsScore == null ? "—" : caps.jsScore) + " WASM=" + wasmCode());
    });
  }

  function loadCaps() {
    try {
      caps.ua = navigator.userAgent || "";
      readUaHints();
      caps.hardwareConcurrency = typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : null;
      caps.deviceMemory = typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null;
      caps.audioWorklet = detectAudioWorklet();
      caps.crossOriginIsolated = typeof crossOriginIsolated === "boolean" ? crossOriginIsolated : false;
      caps.simd = detectSimd();
      caps.threads = detectThreads();
      caps.sab = detectSab();
      detectSpeechApis();
    } catch (error) {
      caps.benchNote = "Lecture des capacités : " + (error.message || error);
    }
    renderCaps();
    updateCode();
    renderSpeechStatus();
    log("CAPACITÉS · " + shortCode());
    log("RECONNAISSANCE " + speechEngineNote());
    detectWebGPU().then(function () {
      renderCaps();
      updateCode();
      log("WEBGPU · " + gpuText());
    });
    setTimeout(runBench, 80);
  }

  function permQueryLabel(value) {
    if (value === "granted") return "accordée";
    if (value === "denied") return "refusée";
    if (value === "prompt") return "à demander";
    if (!value) return "…";
    return value;
  }

  function permClass(value) {
    if (value === "accordée") return "ok";
    if (value === "refusée" || value === "erreur") return "bad";
    return "";
  }

  function renderMarks() {
    if (!$("last-mark")) return;
    var marks = document.querySelectorAll("[data-mark]");
    for (var i = 0; i < marks.length; i++) {
      var on = !!(lastMark && marks[i].getAttribute("data-mark") === lastMark.label);
      marks[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    $("last-mark").textContent = lastMark
      ? "Dernière marque : " + lastMark.label + " · " + lastMark.t
      : "Aucune marque pour l'instant.";
  }

  function paintMeter(level) {
    var bar = $("meter-bar");
    var label = $("meter-label");
    if (!bar || !label) return;
    if (typeof level !== "number") {
      bar.style.width = "0%";
      label.textContent = "—";
      return;
    }
    var pct = levelPercent(level);
    bar.style.width = pct + "%";
    label.textContent = formatFixed(level, 3) + " RMS · " + pct + " %";
  }

  function renderMic() {
    if (!$("btn-start-mic")) return;
    $("insecure-banner").hidden = window.isSecureContext === true;
    $("secure-value").textContent = window.isSecureContext ? "oui" : "non";
    var api = $("api-value");
    if (mic.supported === true) api.textContent = "pris en charge";
    else if (mic.supported === false) api.textContent = "absent";
    else api.textContent = "…";
    var perm = $("perm-value");
    perm.textContent = mic.permission;
    perm.className = "value " + permClass(mic.permission);
    $("perm-query-value").textContent = permQueryLabel(mic.permQuery);
    $("error-value").textContent = mic.errorName ? mic.errorName + " — " + mic.errorMessage : "—";
    $("device-value").textContent = mic.devices.length
      ? mic.devices.length + " — " + mic.devices.join(" · ")
      : "0";
    $("ctx-value").textContent = mic.audioCtx ? mic.audioCtx.state : "—";
    var snap = pisteSnapshot();
    var badge = $("piste-badge");
    badge.textContent = snap.label;
    badge.className = "badge" + (snap.go === true ? " go" : snap.go === false ? " nogo" : "");
    $("btn-start-mic").disabled = mic.running || mic.pending;
    $("btn-stop-mic").disabled = !mic.running && !mic.pending;
    updateCode();
  }

  function readLevel() {
    if (!mic.analyser || !mic.timeData) return null;
    try {
      mic.analyser.getByteTimeDomainData(mic.timeData);
    } catch (error) {
      return null;
    }
    var sum = 0;
    var data = mic.timeData;
    for (var i = 0; i < data.length; i++) {
      var v = (data[i] - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / data.length);
  }

  function loopMeter() {
    if (!mic.running) return;
    var level = readLevel();
    if (level !== null) mic.level = level;
    paintMeter(mic.level);
    mic.raf = requestAnimationFrame(loopMeter);
  }

  function tick() {
    if (!mic.running) return;
    var now = Date.now();
    var gap = (now - mic.lastTick) / 1000;
    mic.lastTick = now;
    var level = readLevel();
    if (level !== null) mic.level = level;
    var track = currentTrack();
    var ctxState = mic.audioCtx ? mic.audioCtx.state : "absent";
    var active = mic.stream && typeof mic.stream.active === "boolean" ? String(mic.stream.active) : "—";
    var line = "TICK +" + formatFixed(gap, 1) + " s niveau=" +
      (mic.level === null ? "—" : formatFixed(mic.level, 3)) +
      " ctx=" + ctxState + " streamActive=" + active;
    if (!track) {
      line += " piste=absente PAS LIVE";
    } else {
      var live = track.readyState === "live" && !track.muted && track.enabled;
      line += " readyState=" + track.readyState +
        " muted=" + track.muted +
        " enabled=" + track.enabled +
        (live ? " LIVE" : " PAS LIVE");
    }
    log(line);
    renderMic();
    paintMeter(mic.level);
  }

  function bindTrack(track) {
    track.addEventListener("ended", function () {
      log("PISTE ended — readyState=" + track.readyState + " muted=" + track.muted);
      renderMic();
    });
    track.addEventListener("mute", function () {
      log("PISTE mute — muted=" + track.muted + " readyState=" + track.readyState);
      renderMic();
    });
    track.addEventListener("unmute", function () {
      log("PISTE unmute — muted=" + track.muted + " readyState=" + track.readyState);
      renderMic();
    });
  }

  function stopTracks(stream) {
    if (!stream || typeof stream.getTracks !== "function") return;
    var tracks = stream.getTracks();
    for (var i = 0; i < tracks.length; i++) {
      try { tracks[i].stop(); } catch (error) {}
    }
  }

  function releaseAudio() {
    if (mic.raf) {
      cancelAnimationFrame(mic.raf);
      mic.raf = 0;
    }
    if (mic.timer) {
      clearInterval(mic.timer);
      mic.timer = null;
    }
    var ctx = mic.audioCtx;
    mic.audioCtx = null;
    mic.analyser = null;
    mic.timeData = null;
    mic.level = null;
    if (ctx && typeof ctx.close === "function") {
      try { ctx.close(); } catch (error) {}
    }
  }

  function finishStop(reason) {
    releaseAudio();
    stopTracks(mic.stream);
    mic.stream = null;
    mic.running = false;
    mic.pending = false;
    mic.stopRequested = false;
    log(reason);
    renderMic();
    paintMeter(null);
  }

  function ensureAudioContext() {
    if (mic.audioCtx) return mic.audioCtx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      mic.audioCtx = ctx;
      ctx.onstatechange = function () {
        if (mic.audioCtx !== ctx) return;
        log("AUDIOCONTEXT " + ctx.state);
        renderMic();
      };
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        var resumed = ctx.resume();
        if (resumed && typeof resumed.then === "function") {
          resumed.then(function () {}, function (error) {
            log("AUDIOCONTEXT reprise impossible — " + (error && error.message ? error.message : error));
          });
        }
      }
      return ctx;
    } catch (error) {
      log("AUDIOCONTEXT erreur — " + (error && error.message ? error.message : error));
      return null;
    }
  }

  function setupAudio(stream) {
    var ctx = mic.audioCtx || ensureAudioContext();
    if (!ctx) {
      log("AUDIOCONTEXT absent — le niveau ne pourra pas être mesuré");
      return;
    }
    try {
      var source = ctx.createMediaStreamSource(stream);
      var analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.4;
      source.connect(analyser);
      mic.analyser = analyser;
      mic.timeData = new Uint8Array(analyser.fftSize);
      log("AUDIOCONTEXT " + ctx.state + " — analyse branchée, haut-parleur non branché");
    } catch (error) {
      log("AUDIOCONTEXT erreur — " + (error && error.message ? error.message : error));
    }
  }

  function onStream(stream) {
    mic.pending = false;
    if (mic.stopRequested) {
      stopTracks(stream);
      releaseAudio();
      mic.stopRequested = false;
      mic.running = false;
      log("Flux reçu puis arrêté avant l'analyse");
      renderMic();
      paintMeter(null);
      return;
    }
    mic.permission = "accordée";
    mic.errorName = "";
    mic.errorMessage = "";
    mic.stream = stream;
    mic.running = true;
    mic.hadSession = true;
    var tracks = stream.getAudioTracks();
    log("Permission accordée — pistes=" + tracks.length);
    var track = tracks.length ? tracks[0] : null;
    if (track) {
      bindTrack(track);
      var settings = {};
      try { settings = track.getSettings ? track.getSettings() : {}; } catch (error) { settings = {}; }
      log(
        "PISTE label=" + (track.label || "—") +
        " readyState=" + track.readyState +
        " muted=" + track.muted +
        " enabled=" + track.enabled +
        " sampleRate=" + (settings.sampleRate || "—") +
        " channelCount=" + (settings.channelCount || "—")
      );
    } else {
      log("PISTE aucune piste audio dans le flux");
    }
    setupAudio(stream);
    mic.lastTick = Date.now();
    mic.timer = setInterval(tick, 1000);
    loopMeter();
    renderMic();
    refreshDevices().then(renderMic);
  }

  function onMicError(error) {
    mic.pending = false;
    mic.stopRequested = false;
    releaseAudio();
    var name = error && error.name ? error.name : "Error";
    var message = error && error.message ? error.message : String(error);
    mic.permission = name === "NotAllowedError" || name === "PermissionDeniedError" ? "refusée" : "erreur";
    mic.errorName = name;
    mic.errorMessage = message;
    log("ERREUR " + name + " — " + message);
    renderMic();
    paintMeter(null);
  }

  function startMic() {
    if (mic.pending || mic.running) return;
    if (setup) cancelSetup();
    else hush();
    mic.supported = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
    if (!mic.supported) {
      mic.permission = "erreur";
      mic.errorName = "API absente";
      mic.errorMessage = "navigator.mediaDevices.getUserMedia est introuvable.";
      log("ERREUR API absente — getUserMedia introuvable");
      renderMic();
      return;
    }
    if (!window.isSecureContext) {
      log("CONTEXTE non sécurisé — getUserMedia exige HTTPS (localhost inclus sur un ordinateur)");
    }
    ensureAudioContext();
    mic.pending = true;
    mic.stopRequested = false;
    mic.permission = "attente";
    mic.errorName = "";
    mic.errorMessage = "";
    log("Demande du micro…");
    renderMic();
    try {
      var pending = navigator.mediaDevices.getUserMedia({ audio: true });
      if (!pending || typeof pending.then !== "function") {
        onMicError({ name: "TypeError", message: "getUserMedia n'a pas renvoyé de promesse." });
        return;
      }
      pending.then(onStream, onMicError);
    } catch (error) {
      onMicError(error);
    }
  }

  function stopMic() {
    if (mic.pending && !mic.stream) {
      mic.stopRequested = true;
      mic.pending = false;
      log("Arrêt demandé pendant la demande de permission");
      renderMic();
      return;
    }
    if (!mic.running && !mic.stream) return;
    finishStop("Micro arrêté");
  }

  function refreshDevices() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") {
      mic.devices = [];
      return Promise.resolve();
    }
    return navigator.mediaDevices.enumerateDevices().then(function (list) {
      var inputs = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].kind === "audioinput") inputs.push(list[i].label || "micro sans nom");
      }
      mic.devices = inputs;
    }, function () {
      mic.devices = [];
    });
  }

  function watchPermission() {
    if (!navigator.permissions || typeof navigator.permissions.query !== "function") {
      mic.permQuery = "indisponible";
      return;
    }
    var query;
    try {
      query = navigator.permissions.query({ name: "microphone" });
    } catch (error) {
      mic.permQuery = "indisponible";
      return;
    }
    Promise.resolve(query).then(function (status) {
      mic.permQuery = status.state || "indisponible";
      status.onchange = function () {
        mic.permQuery = status.state || "indisponible";
        log("PERMISSION navigateur → " + mic.permQuery);
        renderMic();
      };
      renderMic();
    }, function () {
      mic.permQuery = "indisponible";
      renderMic();
    });
  }

  function setMark(label) {
    lastMark = { label: label, t: stamp() };
    renderMarks();
    log("MARQUE · " + label + " (passager)");
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    var done = false;
    try { done = document.execCommand("copy"); } catch (error) { done = false; }
    document.body.removeChild(area);
    return done;
  }

  function copyReport() {
    var text = buildReport();
    var box = $("report-full");
    var status = $("copy-status");
    box.value = text;
    function ok() { status.textContent = "Rapport copié."; }
    function fail() {
      $("report-details").open = true;
      box.focus();
      box.select();
      status.textContent = "Copie automatique indisponible. Le rapport est sélectionné.";
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(ok, function () {
        if (fallbackCopy(text)) ok();
        else fail();
      });
      return;
    }
    if (fallbackCopy(text)) ok();
    else fail();
  }

  function onClearLog() {
    var btn = $("btn-clear-log");
    if (!clearArmed) {
      clearArmed = true;
      btn.textContent = "Confirmer l'effacement";
      clearTimer = setTimeout(function () {
        clearArmed = false;
        btn.textContent = "Effacer le journal";
      }, 3500);
      return;
    }
    clearTimeout(clearTimer);
    clearArmed = false;
    btn.textContent = "Effacer le journal";
    journal = [];
    journalDropped = 0;
    lastMark = null;
    renderMarks();
    log("Journal effacé");
  }

  function applyMode(mode) {
    game.mode = mode;
    var inputs = document.querySelectorAll('input[name="mode"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].checked = inputs[i].value === mode;
    }
  }

  function setSetupMsg(text) {
    var node = $("setup-msg");
    if (!node) return;
    node.textContent = text || "";
    node.className = "msg" + (text ? " bad" : "");
    node.hidden = !text;
  }

  function setGameMsg(text, kind) {
    var node = $("game-msg");
    node.textContent = text || "";
    node.className = "msg" + (kind ? " " + kind : "");
  }

  function saveGame() {
    writeStore(GAME_KEY, game);
  }

  function modeTitle(mode) {
    if (mode === "strict") return "Strict";
    if (mode === "degressif") return "Dégressif";
    if (mode === "libre") return "Libre";
    return "—";
  }

  function chronoActif() {
    if (!game.started) return false;
    if (window.Chrono && window.Chrono.actif(game.typeId)) return true;
    return eliminationActif();
  }

  function defiActif() {
    return !!(window.Defi && window.Defi.actif(game.typeId));
  }

  function categorieActif() {
    return !!(window.Categorie && window.Categorie.actif(game.typeId) && game.categorieId);
  }

  function soloActif() {
    return !!(window.Solo && window.Solo.actif(game.typeId));
  }

  function eliminationActif() {
    return !!(window.Elimination && window.Elimination.actif(game.typeId));
  }

  function coopActif() {
    return !!(window.Coop && window.Coop.actif(game.typeId));
  }

  function equipesActif() {
    return !!(window.Equipes && window.Equipes.actif(game.typeId));
  }

  function vraiFauxActif() {
    return !!(window.VraiFaux && window.VraiFaux.actif(game.typeId));
  }

  function listeVraiFaux() {
    return sonsIndex && sonsIndex.items ? sonsIndex.items : [];
  }

  function optionsVraiFaux() {
    return { index: sonsIndex, Sons: window.Sons, Noms: window.Noms, Voix: window.Voix };
  }

  function etatVf() {
    if (!game.vf) game.vf = window.VraiFaux ? window.VraiFaux.etatVide() : { question: null, phase: "question", toursFaits: 0, revelation: "" };
    return game.vf;
  }

  function preparerQuestionVf() {
    var vf = etatVf();
    if (!window.VraiFaux) return;
    if (vf.question && vf.phase === "question") return;
    vf.question = window.VraiFaux.tirerQuestion(listeVraiFaux(), optionsVraiFaux());
    vf.phase = "question";
    vf.revelation = "";
    vf.saisiePiege = false;
  }

  function peindreVraiFaux() {
    var box = $("vf-box");
    var montrer = !!(vraiFauxActif() && game.started);
    var vf = etatVf();
    var q = vf.question;
    var lang = langUi();
    var n = game.players.length || 1;
    var total = window.VraiFaux ? window.VraiFaux.TOURS_CHACUN * n : 3;
    if (!box) return;
    box.hidden = !montrer;
    if (!montrer) return;
    if ($("vf-caption")) $("vf-caption").textContent = lang === "en" ? "True or false name" : "Vrai ou faux nom";
    if ($("vf-progres")) $("vf-progres").textContent = (vf.toursFaits || 0) + " / " + total;
    if ($("vf-nom")) $("vf-nom").textContent = q && q.nom ? q.nom : "—";
    if ($("vf-revelation")) {
      $("vf-revelation").hidden = vf.phase !== "revele";
      $("vf-revelation").textContent = vf.revelation || "";
    }
    if ($("vf-actions")) $("vf-actions").hidden = vf.phase !== "question";
    if ($("btn-vf-vrai")) {
      $("btn-vf-vrai").textContent = lang === "en" ? "True" : "Vrai";
      $("btn-vf-vrai").setAttribute("aria-label", lang === "en" ? "True, this name is known" : "Vrai, ce nom est connu");
    }
    if ($("btn-vf-faux")) {
      $("btn-vf-faux").textContent = lang === "en" ? "False" : "Faux";
      $("btn-vf-faux").setAttribute("aria-label", lang === "en" ? "False, this name is invented" : "Faux, ce nom est inventé");
    }
    if ($("btn-vf-piege")) {
      $("btn-vf-piege").hidden = vf.phase !== "question" || game.players.length < 2;
      $("btn-vf-piege").textContent = lang === "en" ? "Trap the others" : "Piéger les autres";
    }
    if ($("vf-piege-saisie")) $("vf-piege-saisie").hidden = !vf.saisiePiege || vf.phase !== "question";
    if ($("vf-piege-label")) $("vf-piege-label").textContent = lang === "en" ? "Type a name to trap" : "Tape un nom pour piéger";
    if ($("btn-vf-piege-ok")) $("btn-vf-piege-ok").textContent = lang === "en" ? "Offer this name" : "Proposer ce nom";
    if ($("btn-vf-suite")) {
      $("btn-vf-suite").hidden = vf.phase !== "revele";
      $("btn-vf-suite").textContent = lang === "en" ? "Continue" : "Continuer";
    }
  }

  function revelerVraiFaux(decision) {
    var vf = etatVf();
    var q = vf.question;
    var player = scoringPlayer();
    var ok, phrase;
    if (!game.started || !vraiFauxActif() || !q || vf.phase !== "question") return;
    if (decision !== "vrai" && decision !== "faux") return;
    ok = window.VraiFaux.bonneReponse(q, decision);
    if (ok && player) game.scores[player.id] = (game.scores[player.id] || 0) + 1;
    vf.phase = "revele";
    vf.revelation = window.VraiFaux.revelation(q, langUi());
    vf.saisiePiege = false;
    phrase = (ok
      ? (langUi() === "en" ? "Correct. " : "Bonne réponse. ")
      : (langUi() === "en" ? "Wrong. " : "Mauvaise réponse. ")) + vf.revelation;
    game.history.push({
      playerId: player ? player.id : 0,
      playerName: player ? player.name : "",
      name: q.nom,
      letter: "",
      kind: q.vrai ? "vrai" : "faux",
      source: q.nom,
      points: ok ? 1 : 0
    });
    vf.toursFaits = (vf.toursFaits || 0) + 1;
    game.toursFaits = vf.toursFaits;
    saveGame();
    renderGame();
    setBubble(phrase);
    setGameMsg(phrase, ok ? "ok" : "bad");
    speak(phrase, function () {}, "vf-revele");
  }

  function proposerPiegeVf(nom) {
    var vf = etatVf();
    var propre = String(nom || "").replace(/\s+/g, " ").trim();
    var question;
    if (!game.started || !vraiFauxActif() || vf.phase !== "question") return;
    if (!propre) {
      setGameMsg(langUi() === "en" ? "Say or type a name." : "Dis ou tape un nom.", "bad");
      return;
    }
    question = window.VraiFaux.questionDepuisPiege(propre, optionsVraiFaux());
    vf.question = question;
    vf.saisiePiege = false;
    vf.phase = "question";
    game.turn = prochainTourIndex(game.turn);
    speakerIndex = null;
    saveGame();
    renderGame();
    announceTurn();
  }

  function suiteVraiFaux() {
    var vf = etatVf();
    if (!game.started || !vraiFauxActif()) return;
    if (window.VraiFaux.partieFinie(vf.toursFaits, game.players.length)) {
      endGame();
      return;
    }
    vf.question = null;
    vf.phase = "question";
    game.turn = prochainTourIndex(game.turn);
    speakerIndex = null;
    preparerQuestionVf();
    saveGame();
    renderGame();
    announceTurn();
  }

  function sensInverseOn() {
    var box = $("sens-inverse");
    if (box) return !!box.checked;
    return game.sensInverse === true;
  }

  function votePassagersOn() {
    var box = $("vote-passagers-opt");
    if (box) return !!box.checked;
    try { return window.Vote && window.Vote.souvenir(localStorage.getItem(window.Vote.CLE)); } catch (error) { return false; }
  }

  function voteOuvert() {
    return !!(window.Vote && game.vote && game.vote.ouvert && game.finished && !game.started);
  }

  function langVote() {
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function joueurEnJeu(player) {
    if (!eliminationActif()) return !!player;
    return !!(window.Elimination && window.Elimination.encoreEnJeu(player));
  }

  function prochainTourIndex(depuis) {
    if (!game.players.length) return 0;
    if (equipesActif() && window.Equipes) {
      return window.Equipes.prochainIndex(game.players, depuis, game.sens === -1 ? -1 : 1, game.derniersEquipe);
    }
    if (window.Coop && window.Coop.prochainIndex) {
      return window.Coop.prochainIndex(game.players, depuis, game.sens === -1 ? -1 : 1, eliminationActif());
    }
    if (eliminationActif() && window.Elimination) {
      return window.Elimination.prochainIndex(game.players, depuis);
    }
    var step = game.sens === -1 ? -1 : 1;
    var n = game.players.length;
    var idx = (depuis + step) % n;
    if (idx < 0) idx += n;
    return idx;
  }

  function noterTourEquipe() {
    if (!equipesActif() || !window.Equipes) return;
    game.derniersEquipe = window.Equipes.noterDernier(game.derniersEquipe, game.players[game.turn]);
  }

  function passerAuSuivant() {
    noterTourEquipe();
    game.turn = prochainTourIndex(game.turn);
  }

  function suivantEnJeu() {
    if (!game.players.length) return null;
    return game.players[prochainTourIndex(game.turn)] || null;
  }

  function joueurClaudia(player) {
    return !!(player && (player.cpu === true || (window.Solo && player.name === window.Solo.NOM_CLAUDIA)));
  }

  function tourDeClaudia() {
    return soloActif() && game.started && joueurClaudia(game.players[game.turn]);
  }

  function joueurHumainSolo() {
    var i;
    for (i = 0; i < game.players.length; i++) {
      if (!joueurClaudia(game.players[i])) return game.players[i];
    }
    return game.players[0] || null;
  }

  var soloTimer = 0;
  var soloAlea = null;

  var categoriesTable = null;
  var categoriesChargement = null;
  var pendingCategorie = null;

  function chargerCategories() {
    if (categoriesTable) return Promise.resolve(categoriesTable);
    if (categoriesChargement) return categoriesChargement;
    if (typeof window.fetch !== "function") {
      categoriesTable = { noms: {} };
      return Promise.resolve(categoriesTable);
    }
    var url = window.Version && window.Version.asset ? window.Version.asset("data/categories.json") : "data/categories.json";
    categoriesChargement = window.fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("categories");
      return res.json();
    }).then(function (data) {
      categoriesTable = data && typeof data === "object" ? data : { noms: {} };
      debug("categorie · table · " + (categoriesTable.noms ? Object.keys(categoriesTable.noms).length : 0));
      return categoriesTable;
    }, function () {
      categoriesTable = { noms: {} };
      debug("categorie · table · indisponible");
      return categoriesTable;
    });
    return categoriesChargement;
  }

  function poidsNom(nom) {
    var items = sonsIndex && sonsIndex.items ? sonsIndex.items : [];
    var cle = window.Noms && window.Noms.normalizeName ? window.Noms.normalizeName(nom) : "";
    var i;
    if (!cle) return 0;
    for (i = 0; i < items.length; i++) {
      if (window.Noms.normalizeName(items[i].nom) === cle) return items[i].poids || 0;
    }
    return 0;
  }

  function connuLocal(nom) {
    return poidsNom(nom) > 0 || !!(window.Categorie && categoriesTable && window.Categorie.nomDansTable(categoriesTable, nom));
  }

  function langUi() {
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function cacherConfirmCategorie() {
    pendingCategorie = null;
    if ($("categorie-confirm")) $("categorie-confirm").hidden = true;
  }

  function montrerConfirmCategorie(pending) {
    pendingCategorie = pending;
    var box = $("categorie-confirm");
    var question = $("categorie-confirm-question");
    if (question) question.textContent = pending && pending.question ? pending.question : "";
    if (box) box.hidden = false;
    setGameMsg(pending && pending.question ? pending.question : "", "");
    setBubble(pending && pending.question ? pending.question : "");
    speak(pending && pending.question ? pending.question : "", function () {
      if (pendingCategorie && game.started) listen("reglage", onCategorieConfirmHeard);
    }, "categorie-confirm");
  }

  function onCategorieConfirmHeard(heard) {
    var pending = pendingCategorie;
    var pole;
    if (!pending) return;
    pole = window.Noms && window.Noms.spokenPolarity ? window.Noms.spokenPolarity(heard) : "";
    if (pole === "oui") {
      cacherConfirmCategorie();
      acceptPlayed(pending.played, pending.info, pending.person, pending.player);
      return;
    }
    if (pole === "non") {
      cacherConfirmCategorie();
      refuserCategorie(pending.phraseRefus || (window.Categorie ? window.Categorie.juger({
        categorieId: game.categorieId,
        nom: pending.played,
        local: true,
        lang: langUi()
      }).phrase : "Ce n'est pas dans la catégorie."));
      return;
    }
    listen("reglage", onCategorieConfirmHeard);
  }

  function refuserCategorie(phrase) {
    var texte = phrase || "Ce n'est pas dans la catégorie.";
    setVoiceState("");
    setClaudia("decu");
    setGameMsg(texte, "bad");
    noterErreurCoop();
    retryTurn(texte);
  }

  function proposerNom(played, info, person, player) {
    var suite;
    if (!categorieActif() && !soloCategorieActif()) return acceptPlayed(played, info, person, player);
    suite = function () {
      var local = !!(person && (person.source === "son" || person.source === "local")) || connuLocal(played);
      var verdict = window.Categorie.juger({
        categorieId: game.categorieId,
        nom: played,
        description: person && person.description ? person.description : "",
        table: categoriesTable,
        local: local,
        connuLocal: local,
        lang: langUi()
      });
      if (window.Noms.alreadySaid(game.counts, played) || lettreRefusee(played)) {
        return acceptPlayed(played, info, person, player);
      }
      if (verdict.action === "refuser") {
        refuserCategorie(verdict.phrase);
        return false;
      }
      if (verdict.action === "confirmer") {
        montrerConfirmCategorie({
          played: played,
          info: info,
          person: person,
          player: player,
          question: verdict.phrase,
          phraseRefus: window.Categorie.parId(game.categorieId)
            ? (langUi() === "en" ? window.Categorie.parId(game.categorieId).refusEn : window.Categorie.parId(game.categorieId).refusFr)
            : ""
        });
        return false;
      }
      return acceptPlayed(played, info, person, player);
    };
    if (!categoriesTable) {
      chargerCategories().then(suite);
      return false;
    }
    return suite();
  }

  function defiDuJour() {
    try {
      return window.Defi && window.Defi.duJour ? window.Defi.duJour() : null;
    } catch (error) {
      return null;
    }
  }

  function lireEtatDefi() {
    var store = magasin();
    try {
      return store && store.lireDefi ? store.lireDefi() : (window.Defi ? window.Defi.etatVide() : null);
    } catch (error) {
      return window.Defi ? window.Defi.etatVide() : null;
    }
  }

  function totalPointsDefi() {
    var noms = window.Defi && window.Defi.sommeNoms ? window.Defi.sommeNoms(game.history) : 0;
    return window.Defi && window.Defi.points
      ? window.Defi.points(noms, game.defiErreurs, game.defiPasses)
      : noms;
  }

  function texteSerieDefi(serie) {
    var n = typeof serie === "number" && serie > 0 ? Math.floor(serie) : 0;
    if (window.Phrases) {
      return n === 1 ? window.Phrases.t("dailyStreak", { n: n }) : window.Phrases.t("dailyStreakMany", { n: n });
    }
    return n === 1 ? "Série : 1 jour" : "Série : " + n + " jours";
  }

  function texteProgresDefi() {
    var n = game.history ? game.history.length : 0;
    var e = game.defiErreurs || 0;
    if (window.Phrases) {
      return e === 1
        ? window.Phrases.t("dailyProgress", { n: n, e: e })
        : window.Phrases.t("dailyProgressMany", { n: n, e: e });
    }
    return n + " / 10 noms · " + e + (e === 1 ? " erreur" : " erreurs");
  }

  function peindreDefi() {
    var box = $("defi-box");
    var caption = $("defi-caption");
    var progres = $("defi-progres");
    var note = $("defi-note");
    var montrer = defiActif() && game.started;
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    if (caption) caption.textContent = window.Phrases ? window.Phrases.t("partyDefi") : "Défi du jour";
    if (progres) progres.textContent = texteProgresDefi();
    if (note) {
      note.hidden = !game.defiRejeu;
      note.textContent = game.defiRejeu
        ? (window.Phrases ? window.Phrases.t("dailyReplay") : "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.")
        : "";
    }
  }

  function peindreCategorie() {
    var box = $("categorie-box");
    var caption = $("categorie-caption");
    var nom = $("categorie-nom");
    var montrer = !!(window.Categorie && window.Categorie.actif(game.typeId) && game.categorieId && game.started);
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    if (caption) caption.textContent = langUi() === "en" ? "Category" : "Catégorie";
    if (nom) nom.textContent = window.Categorie.libelle(game.categorieId, langUi());
  }

  function soloCategorieActif() {
    return !!(soloActif() && game.categorieId && window.Categorie && window.Categorie.valide(game.categorieId));
  }

  function peindreSolo() {
    var box = $("solo-box");
    var caption = $("solo-caption");
    var niveau = $("solo-niveau");
    var montrer = !!(soloActif() && game.started);
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    if (caption) caption.textContent = langUi() === "en" ? "Solo vs Claudia" : "Solo contre Claudia";
    if (niveau) {
      var texte = window.Solo.libelleNiveau(game.niveauId, langUi()) || "";
      if (game.categorieId && window.Categorie) {
        texte += (texte ? " · " : "") + window.Categorie.libelle(game.categorieId, langUi());
      }
      niveau.textContent = texte;
    }
    if (soloCategorieActif()) {
      var boxCat = $("categorie-box");
      var capCat = $("categorie-caption");
      var nomCat = $("categorie-nom");
      if (boxCat) boxCat.hidden = false;
      if (capCat) capCat.textContent = langUi() === "en" ? "Category" : "Catégorie";
      if (nomCat) nomCat.textContent = window.Categorie.libelle(game.categorieId, langUi());
    }
  }

  function listeLocaleSolo() {
    var items = sonsIndex && sonsIndex.items ? sonsIndex.items : [];
    var out = [];
    var i;
    for (i = 0; i < items.length; i++) {
      out.push({
        nom: items[i].nom,
        p: items[i].poids || 0,
        desc: items[i].desc || ""
      });
    }
    return out;
  }

  function partieSoloFinie() {
    if (!soloActif() || !window.Solo) return false;
    return window.Solo.partieFinie({
      passes: game.soloPasses || 0,
      toursJoueur: game.soloToursJoueur || 0,
      toursClaudia: game.soloToursClaudia || 0
    });
  }

  function noterTourSolo(player) {
    if (!soloActif()) return false;
    if (joueurClaudia(player)) game.soloToursClaudia = (game.soloToursClaudia || 0) + 1;
    else game.soloToursJoueur = (game.soloToursJoueur || 0) + 1;
    return partieSoloFinie();
  }

  function aleaSolo() {
    if (typeof soloAlea === "function") return soloAlea();
    if (typeof window.__soloAlea === "function") return window.__soloAlea();
    return Math.random();
  }

  function jouerTourClaudia() {
    if (!tourDeClaudia() || !window.Solo) return;
    stopListening();
    clearNudges();
    setClaudia("reflechit");
    setBubble(langUi() === "en" ? "My turn…" : "À moi…");
    if (soloTimer) clearTimeout(soloTimer);
    soloTimer = setTimeout(function () {
      soloTimer = 0;
      if (!game.started || !tourDeClaudia()) return;
      var pret = chargerSons();
      var cats = game.categorieId ? chargerCategories() : Promise.resolve(categoriesTable);
      Promise.all([pret, cats]).then(function () {
        if (!game.started || !tourDeClaudia()) return;
        var verdict = window.Solo.repondre({
          liste: listeLocaleSolo(),
          lettre: game.required,
          niveauId: game.niveauId || "moyen",
          categorieId: game.categorieId || "",
          counts: game.counts,
          table: categoriesTable,
          Noms: window.Noms,
          Categorie: window.Categorie,
          alea: aleaSolo
        });
        var claudia = game.players[game.turn];
        var humain = joueurHumainSolo();
        if (!verdict.ok) {
          var phrase = window.Solo.phraseEchec(langUi(), aleaSolo);
          if (humain) game.scores[humain.id] = (game.scores[humain.id] || 0) + window.Solo.BONUS_ECHEC;
          game.turn = prochainTourIndex(game.turn);
          var finiEchec = noterTourSolo(claudia);
          setGameMsg(phrase, "ok");
          setBubble(phrase);
          saveGame();
          renderGame();
          speak(phrase, function () {
            if (finiEchec) endGame();
            else if (game.started) announceTurn();
          }, "solo-echec");
          return;
        }
        var info = window.Noms.chainInfo(verdict.nom);
        if (!info) {
          announceTurn();
          return;
        }
        acceptPlayed(verdict.nom, info, {
          name: verdict.nom,
          description: verdict.desc || "",
          sitelinks: verdict.p || 0,
          source: "local"
        }, claudia);
      });
    }, window.Solo.PAUSE_MS);
  }

  function penaliteDefi() {
    var player = scoringPlayer();
    if (!player) return;
    game.scores[player.id] = (game.scores[player.id] || 0) - (window.Defi ? window.Defi.PENALITE : 2);
  }

  function noterErreurDefi() {
    if (!defiActif() || !game.started) return false;
    game.defiErreurs = (game.defiErreurs || 0) + 1;
    penaliteDefi();
    peindreDefi();
    if (window.Defi.partieFinie(game.history.length, game.defiErreurs)) {
      game.defiDoitFinir = true;
      return true;
    }
    return false;
  }

  function noterPasseDefi() {
    if (!defiActif() || !game.started) return;
    game.defiPasses = (game.defiPasses || 0) + 1;
    penaliteDefi();
    peindreDefi();
  }

  function optionsCoop() {
    return {
      objectif: game.objectifCoop === "noms" ? "noms" : "points",
      cible: window.Coop ? window.Coop.objectifPour(game.players, game.objectifCoop) : 0,
      joueurs: game.players,
      noms: game.history ? game.history.length : 0,
      points: window.Coop ? window.Coop.totalEquipe(game.scores, game.players) : 0,
      erreurs: game.coopErreurs || 0
    };
  }

  function peindreCoop() {
    var box = $("coop-box");
    var caption = $("coop-caption");
    var progres = $("coop-progres");
    var aide = $("btn-coop-aide");
    var montrer = !!(coopActif() && game.started);
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    if (caption) caption.textContent = langUi() === "en" ? "Team" : "Équipe";
    if (progres && window.Coop) progres.textContent = window.Coop.texteProgress(optionsCoop(), langUi());
    if (aide) {
      aide.hidden = false;
      aide.textContent = langUi() === "en" ? "Help" : "Aide";
    }
  }

  function peindreEquipes() {
    var box = $("equipes-box");
    var caption = $("equipes-caption");
    var tour = $("equipes-tour");
    var montrer = !!(equipesActif() && game.started);
    var player, eq, nom;
    if (box) box.hidden = !montrer;
    if (!montrer) return;
    player = game.players[game.turn];
    eq = player && player.equipe === 1 ? 1 : 0;
    nom = (game.nomsEquipes && game.nomsEquipes[eq]) || (window.Equipes ? window.Equipes.nomsDefaut(langUi())[eq] : "");
    if (caption) caption.textContent = langUi() === "en" ? "Teams" : "Équipes";
    if (tour) tour.textContent = nom + (player ? " · " + player.name : "");
  }

  function peindreSens() {
    var node = $("sens-indicateur");
    var montrer = !!(game.sensInverse && (game.started || game.finished));
    if (!node) return;
    node.hidden = !montrer;
    if (!montrer) return;
    node.textContent = window.Coop ? window.Coop.etiquetteSens(game.sens, langUi()) : (game.sens === -1 ? "Sens inversé" : "Sens normal");
  }

  function noterErreurCoop() {
    if (!coopActif() || !game.started || !window.Coop) return false;
    var note = window.Coop.noterErreur(game.coopErreurs);
    game.coopErreurs = note.erreurs;
    peindreCoop();
    renderScores();
    if (note.defaite) {
      game.coopDoitFinir = true;
      game.coopVictoire = false;
      return true;
    }
    return false;
  }

  function noterErreurElimination() {
    if (!eliminationActif() || !game.started || !window.Elimination) return false;
    var player = game.players[game.turn];
    if (!player || player.elimine) return false;
    var note = window.Elimination.noterErreur(player.erreursSuite);
    player.erreursSuite = note.erreursSuite;
    if (note.eliminer) {
      game.elimDoitSortir = true;
      return true;
    }
    return false;
  }

  function sortirJoueur(motif, prefixe) {
    if (!eliminationActif() || !game.started || !window.Elimination) return;
    var player = game.players[game.turn];
    if (!player) return;
    player.elimine = true;
    player.erreursSuite = 0;
    game.ordreElimination = game.ordreElimination || [];
    if (game.ordreElimination.indexOf(player.id) === -1) game.ordreElimination.push(player.id);
    speakerIndex = null;
    var fini = window.Elimination.partieFinie(game.players);
    var suivant = fini ? null : game.players[window.Elimination.prochainIndex(game.players, game.turn)];
    if (!fini && suivant) game.turn = game.players.indexOf(suivant);
    var phrase = window.Elimination.annonceElimination(
      player.name,
      suivant ? suivant.name : "",
      game.required,
      langUi()
    );
    if (prefixe) phrase = prefixe + " " + phrase;
    setGameMsg(phrase, fini ? "ok" : "bad");
    setBubble(phrase);
    saveGame();
    renderGame();
    publishRoom();
    if (fini) {
      speak(phrase, function () { endGame(); }, "elim-fin");
      return;
    }
    speak(phrase, function () {
      if (game.started) announceTurn();
    }, "elim-tour");
  }

  function noterNomDefi() {
    if (!defiActif()) return false;
    peindreDefi();
    return window.Defi.partieFinie(game.history.length, game.defiErreurs);
  }

  function peindreFinDefi() {
    var ligne = $("ranking-defi");
    var serieEl = $("ranking-serie");
    var rejeu = $("ranking-rejeu");
    var show = defiActif() && game.finished && !game.started;
    var noms = game.history ? game.history.length : 0;
    var erreurs = game.defiErreurs || 0;
    var points = totalPointsDefi();
    var lang = window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
    if (ligne) ligne.hidden = !show;
    if (serieEl) serieEl.hidden = !show;
    if (rejeu) rejeu.hidden = !show;
    peindreEnvoiAmis(show);
    if (!show) return;
    if (ligne) {
      if (window.Partage && window.Partage.texteDefi) {
        ligne.textContent = window.Partage.texteDefi({
          lang: lang,
          numero: game.defiNumero,
          points: points,
          noms: noms,
          erreurs: erreurs,
          sansPrenoms: true
        });
      } else {
        ligne.textContent = "Défi du jour nº " + game.defiNumero + " : " + points + " points, " + noms + " noms, " + erreurs + " erreur";
      }
    }
    if (serieEl) serieEl.textContent = texteSerieDefi(game.defiSerie);
    if (rejeu) {
      if (game.defiRejeu || !game.defiCompte) {
        rejeu.textContent = window.Phrases ? window.Phrases.t("dailyReplay") : "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.";
      } else {
        rejeu.textContent = window.Phrases ? window.Phrases.t("dailyCounted") : "Résultat du jour gardé.";
      }
    }
    if (ligne && ligne.textContent) setBubble(ligne.textContent + " · " + texteSerieDefi(game.defiSerie));
  }

  function peindreDefiParties() {
    var node = $("parties-defi");
    var etat, jour, serie, essai, texte;
    if (!node) return;
    try {
      etat = lireEtatDefi();
      jour = window.Defi ? window.Defi.jourEst() : "";
      serie = window.Defi && window.Defi.serieAffichee ? window.Defi.serieAffichee(etat, jour) : 0;
      essai = window.Defi && window.Defi.essaiDuJour ? window.Defi.essaiDuJour(etat, jour) : null;
      texte = texteSerieDefi(serie);
      if (essai && window.Partage && window.Partage.texteDefi) {
        texte += " · " + window.Partage.texteDefi({
          lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
          numero: essai.numero,
          points: essai.points,
          noms: essai.noms,
          erreurs: essai.erreurs
        });
      }
      node.textContent = texte;
      node.hidden = false;
    } catch (error) {
      node.textContent = texteSerieDefi(0);
      node.hidden = false;
    }
  }

  function enregistrerDefiFin() {
    var store = magasin();
    var defi = defiDuJour();
    var resultat, suite, jour;
    game.defiCompte = false;
    game.defiSerie = 0;
    if (!defiActif() || !window.Defi) return;
    jour = game.defiJour || (defi && defi.jour) || window.Defi.jourEst();
    try {
      resultat = {
        jour: jour,
        numero: game.defiNumero || (defi && defi.numero) || window.Defi.numeroDuJour(jour),
        points: totalPointsDefi(),
        noms: game.history ? game.history.length : 0,
        erreurs: game.defiErreurs || 0,
        passes: game.defiPasses || 0,
        lettre: game.defiLettre || game.required || "",
        categorie: game.defiCategorie == null ? null : game.defiCategorie,
        termine: true
      };
      if (store && store.enregistrerDefi) suite = store.enregistrerDefi(resultat);
      game.defiCompte = !!(suite && suite.compte);
      game.defiSerie = suite && typeof suite.serie === "number"
        ? suite.serie
        : (window.Defi.serieAffichee ? window.Defi.serieAffichee(lireEtatDefi(), jour) : 0);
    } catch (error) {
      game.defiCompte = false;
      try {
        game.defiSerie = window.Defi.serieAffichee(lireEtatDefi(), jour);
      } catch (ignore) {
        game.defiSerie = 0;
      }
    }
  }

  function libelleMode(party) {
    if (window.Noms && window.Noms.typeLabel && party) return window.Noms.typeLabel(party);
    return party && party.label ? party.label : "";
  }

  function arreterChrono() {
    if (chronoTimer) {
      clearInterval(chronoTimer);
      chronoTimer = 0;
    }
  }

  function peindreChrono() {
    var box = $("chrono-box");
    var reste = $("chrono-reste");
    var caption = $("chrono-caption");
    var boutons, i, btn, vue;
    if (!box) return;
    if (!chronoActif()) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (caption) caption.textContent = window.Phrases ? window.Phrases.t("chronoLabel") : "Temps";
    vue = window.Chrono.affichage(chronoEtat || window.Chrono.creer({ duree: game.chronoSec, actif: true }), Date.now());
    if (reste) reste.textContent = String(vue.secondes);
    box.classList.toggle("is-urgent", !!vue.urgent);
    if ($("chrono-durees")) $("chrono-durees").hidden = !!eliminationActif();
    boutons = $("chrono-durees") ? $("chrono-durees").querySelectorAll("[data-duree]") : [];
    for (i = 0; i < boutons.length; i++) {
      btn = boutons[i];
      btn.classList.toggle("is-on", Number(btn.getAttribute("data-duree")) === window.Chrono.dureeValide(game.chronoSec));
    }
  }

  function signalFinChrono() {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx, osc, gain, maintenant;
    if (!AC) return;
    ctx = audioCtxUnlock;
    if (!ctx) {
      try { ctx = new AC(); audioCtxUnlock = ctx; } catch (error) { return; }
    }
    if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    maintenant = ctx.currentTime;
    osc = ctx.createOscillator();
    gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 523;
    gain.gain.setValueAtTime(0.0001, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.04, maintenant + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, maintenant + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(maintenant);
    osc.stop(maintenant + 0.32);
  }

  function noterTourFait() {
    if (!chronoActif() && !(window.Chrono && window.Chrono.actif(game.typeId)) && !eliminationActif()) return false;
    game.toursFaits = (game.toursFaits || 0) + 1;
    return window.Chrono.partieFinie(game.typeId, game.toursFaits, game.players.length, window.Chrono.TOURS_CHACUN);
  }

  function tempsEcoule() {
    if (!chronoActif()) return;
    arreterChrono();
    chronoEtat = window.Chrono.geler(chronoEtat || window.Chrono.creer({ duree: game.chronoSec }), Date.now());
    signalFinChrono();
    var phrase = window.Phrases ? window.Phrases.t("chronoUp") : "Temps écoulé.";
    setGameMsg(phrase, "bad");
    setBubble(phrase);
    avancerTour("temps");
    if (eliminationActif()) {
      sortirJoueur("temps", phrase);
      return;
    }
    passerAuSuivant();
    speakerIndex = null;
    var fini = noterTourFait();
    saveGame();
    renderGame();
    publishRoom();
    if (fini) {
      speak(phrase, function () { endGame(); }, "chrono-fin");
      return;
    }
    speak(phrase, function () {
      if (game.started) announceTurn();
    }, "chrono-fin");
  }

  function ticChrono() {
    var vu, i;
    if (!chronoActif() || !chronoEtat) return;
    if (userPaused || searchingNow() || pendingQui || speakingNow) {
      if (chronoEtat.etat === "marche" || chronoEtat.etat === "grace") {
        chronoEtat = window.Chrono.pause(chronoEtat, Date.now());
      }
      peindreChrono();
      return;
    }
    if (chronoEtat.etat === "pause" || chronoEtat.etat === "pause-grace") {
      chronoEtat = window.Chrono.reprendre(chronoEtat, Date.now());
    }
    vu = window.Chrono.tick(chronoEtat, Date.now());
    chronoEtat = vu.chrono;
    peindreChrono();
    for (i = 0; i < vu.evenements.length; i++) {
      if (vu.evenements[i] === "cinq") {
        var alerte = window.Phrases ? window.Phrases.t("chronoLeft") : "Il te reste cinq secondes.";
        chronoEtat = window.Chrono.pause(chronoEtat, Date.now());
        speak(alerte, function () {
          if (!game.started || !chronoActif()) return;
          chronoEtat = window.Chrono.reprendre(chronoEtat, Date.now());
          if (RecognitionCtor()) listenTurn();
        }, "chrono-cinq");
        return;
      }
      if (vu.evenements[i] === "temps") {
        tempsEcoule();
        return;
      }
    }
  }

  function demarrerChronoTour() {
    if (!chronoActif()) {
      arreterChrono();
      chronoEtat = window.Chrono ? window.Chrono.creer({ actif: false }) : null;
      chronoGeleMs = null;
      peindreChrono();
      return;
    }
    chronoGeleMs = null;
    chronoEtat = window.Chrono.demarrer(window.Chrono.creer({ duree: game.chronoSec, actif: true }), Date.now());
    arreterChrono();
    chronoTimer = setInterval(ticChrono, 200);
    peindreChrono();
  }

  function gelerChronoParole() {
    if (!chronoActif() || !chronoEtat) return;
    chronoEtat = window.Chrono.geler(chronoEtat, Date.now());
    chronoGeleMs = window.Chrono.ecouleMs(chronoEtat);
    arreterChrono();
    peindreChrono();
  }

  function pauseChrono() {
    if (!chronoActif() || !chronoEtat) return;
    chronoEtat = window.Chrono.pause(chronoEtat, Date.now());
    peindreChrono();
  }

  function reglerDureeChrono(sec) {
    if (!window.Chrono || !window.Chrono.actif(game.typeId)) return;
    game.chronoSec = window.Chrono.dureeValide(sec);
    if (chronoEtat) chronoEtat = window.Chrono.reglerDuree(chronoEtat, game.chronoSec);
    saveGame();
    peindreChrono();
  }

  function updateTitle() {
    if (currentTab !== "jeu") return;
    if (game.started && game.required) {
      document.title = window.Phrases ? window.Phrases.t("letterTitle", { lettre: game.required }) : "Lettre " + game.required + " — Le jeu des noms";
    } else if (game.started) {
      document.title = window.Phrases ? window.Phrases.t("firstRound") : "Première manche — Le jeu des noms";
    } else {
      document.title = window.Phrases ? window.Phrases.t("appTitle") : "Le jeu des noms";
    }
  }

  function renderScores() {
    var list = $("score-list");
    clearNode(list);
    if (!game.players.length) {
      addText(list, "li", "empty", "Ajoute des joueurs pour voir le pointage.");
      return;
    }
    if (equipesActif() && window.Equipes) {
      var lignesEq = window.Equipes.lignesScore(game.players, game.scores, game.nomsEquipes, langUi());
      var tourEq = game.players[game.turn] ? (game.players[game.turn].equipe === 1 ? 1 : 0) : 0;
      var ei, liEqB, tete, membresTxt, bitsM, mj;
      for (ei = 0; ei < lignesEq.length; ei++) {
        liEqB = document.createElement("li");
        liEqB.className = "score-equipe-bloc" + (game.started && ei === tourEq ? " is-current" : "");
        tete = document.createElement("div");
        tete.className = "score-equipe-tete";
        addText(tete, "span", "score-name", lignesEq[ei].nom);
        addText(tete, "strong", "score-figure", window.Noms.formatPoints(lignesEq[ei].total));
        liEqB.appendChild(tete);
        bitsM = [];
        for (mj = 0; mj < lignesEq[ei].joueurs.length; mj++) {
          bitsM.push(lignesEq[ei].joueurs[mj].name + " " + window.Noms.formatPoints(lignesEq[ei].joueurs[mj].points));
        }
        membresTxt = document.createElement("p");
        membresTxt.className = "score-equipe-membres";
        membresTxt.textContent = bitsM.join(" · ");
        liEqB.appendChild(membresTxt);
        list.appendChild(liEqB);
      }
      if ($("scores-title")) $("scores-title").textContent = langUi() === "en" ? "Team scores" : "Pointage des équipes";
      return;
    }
    if (coopActif()) {
      var totalEq = window.Coop ? window.Coop.totalEquipe(game.scores, game.players) : 0;
      var liEq = document.createElement("li");
      liEq.className = "score-equipe";
      addText(liEq, "span", "score-name", langUi() === "en" ? "Team" : "Équipe");
      var ptsEq = document.createElement("strong");
      ptsEq.className = "score-points";
      addText(ptsEq, "span", "score-figure", window.Noms.formatPoints(totalEq));
      liEq.appendChild(ptsEq);
      list.appendChild(liEq);
      if ($("scores-title")) $("scores-title").textContent = langUi() === "en" ? "Team score" : "Total d'équipe";
      return;
    }
    if ($("scores-title")) $("scores-title").textContent = window.Phrases ? window.Phrases.t("scoreTitle") : "Pointage";
    var best = 0;
    var i;
    for (i = 0; i < game.players.length; i++) {
      var pts = game.scores[game.players[i].id] || 0;
      if (pts > best) best = pts;
    }
    var leaders = 0;
    for (i = 0; i < game.players.length; i++) {
      if (best > 0 && (game.scores[game.players[i].id] || 0) === best) leaders++;
    }
    for (i = 0; i < game.players.length; i++) {
      var player = game.players[i];
      var points = game.scores[player.id] || 0;
      var li = document.createElement("li");
      if (game.started && i === game.turn) li.className = "current";
      if (eliminationActif() && player.elimine) li.className = (li.className ? li.className + " " : "") + "is-elimine";
      var nomScore = addText(li, "span", "score-name", player.name);
      if (eliminationActif() && player.elimine) {
        addText(nomScore, "span", "score-out", window.Elimination ? window.Elimination.etiquetteHorsJeu(langUi()) : "hors jeu");
      }
      var pts = document.createElement("strong");
      pts.className = "score-points";
      addText(pts, "span", "score-figure", window.Noms.formatPoints(points));
      if (leaders === 1 && points === best && best > 0) addText(pts, "span", "score-lead", "en tête");
      li.appendChild(pts);
      list.appendChild(li);
    }
  }

  function renderHistory() {
    var list = $("history");
    clearNode(list);
    if (!game.history.length) {
      addText(list, "li", "empty", "Les noms acceptés s'afficheront ici.");
      return;
    }
    for (var i = game.history.length - 1; i >= 0; i--) {
      var item = game.history[i];
      var li = document.createElement("li");
      if (i === game.history.length - 1) li.className = "history-in";
      var text = document.createElement("div");
      text.className = "history-text";
      addText(text, "p", "who", item.playerName || "");
      addText(text, "p", "what", item.name || "");
      var detail = window.Noms.formatPoints(item.points || 0);
      var breakdown = window.Noms.scrabbleScore(item.name || "");
      if (breakdown.detail) detail += " · " + breakdown.detail;
      if (item.doubled) detail += " · ×2";
      if (item.occurrence > 1) detail += " · " + item.occurrence + "e fois";
      if (item.kind === "mononyme") detail += " · dernière lettre de " + (item.source || "") + " → " + (item.letter || "");
      else detail += " · " + (item.source || "") + " → " + (item.letter || "");
      addText(text, "p", "detail", detail);
      li.appendChild(text);
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
  }

  function renderRanking() {
    var box = $("ranking");
    var list = $("ranking-list");
    if (!box || !list) return;
    var show = !!game.finished && !game.started;
    box.hidden = !show;
    clearNode(list);
    if (!show) return;
    var rows = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    if (eliminationActif() && window.Elimination) {
      rows = window.Elimination.rangs(game.players, game.scores, game.ordreElimination);
    } else {
      rows = window.Noms.rankPlayers(rows);
    }
    var titre = $("ranking-title");
    var gagnant = $("ranking-winner");
    if (titre) {
      titre.textContent = window.Phrases ? window.Phrases.t("rankingTitle") : "Classement";
      if (window.Chrono && window.Chrono.actif(game.typeId)) {
        titre.textContent += " · " + (libelleMode(window.Noms.partyType(game.typeId)) || "Contre-la-montre");
      }
      if (defiActif()) {
        titre.textContent += " · " + (libelleMode(window.Noms.partyType(game.typeId)) || "Défi du jour");
      }
      if (categorieActif() || (window.Categorie && window.Categorie.actif(game.typeId) && game.finished)) {
        titre.textContent += " · " + (libelleMode(window.Noms.partyType(game.typeId)) || "Catégorie imposée");
      }
      if (soloActif() && game.finished) {
        titre.textContent += " · " + (libelleMode(window.Noms.partyType(game.typeId)) || "Solo contre Claudia");
      }
      if (eliminationActif() && game.finished) {
        titre.textContent += " · " + (window.Elimination.texteFin(game.players, langUi()));
      }
      if (coopActif() && game.finished) {
        titre.textContent += " · " + (window.Coop ? window.Coop.modeHistorique(langUi()) : "Coopératif");
      }
      if (equipesActif() && game.finished) {
        titre.textContent += " · " + (window.Equipes ? window.Equipes.modeHistorique(langUi()) : "Équipes");
      }
      if (vraiFauxActif() && game.finished) {
        titre.textContent += " · " + (langUi() === "en" ? "True or false name" : "Vrai ou faux nom");
      }
    }
    var ligneCat = $("ranking-categorie");
    if (ligneCat) {
      var montrerCat = !!(window.Categorie && window.Categorie.actif(game.typeId) && game.categorieId && game.finished && !game.started);
      ligneCat.hidden = !montrerCat;
      ligneCat.textContent = montrerCat ? window.Categorie.texteFin(game.categorieId, langUi()) : "";
    }
    var ligneSolo = $("ranking-solo");
    if (ligneSolo) {
      var montrerSolo = !!(soloActif() && game.finished && !game.started);
      ligneSolo.hidden = !montrerSolo;
      ligneSolo.textContent = montrerSolo && window.Solo
        ? window.Solo.texteFin(game.niveauId, game.categorieId, langUi(), window.Categorie)
        : "";
    }
    var ligneElim = $("ranking-elimination");
    if (ligneElim) {
      var montrerElim = !!(eliminationActif() && game.finished && !game.started);
      ligneElim.hidden = !montrerElim;
      ligneElim.textContent = montrerElim && window.Elimination
        ? window.Elimination.textePartage({
          lang: langUi(),
          joueurs: game.players,
          noms: game.history ? game.history.length : 0,
          survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
          survie: window.Elimination.survie(game.players),
          sansPrenoms: false
        })
        : "";
    }
    var ligneEquipes = $("ranking-equipes");
    if (ligneEquipes) {
      var montrerEqFin = !!(equipesActif() && game.finished && !game.started && window.Equipes);
      var totFin = montrerEqFin ? window.Equipes.totaux(game.scores, game.players) : { 0: 0, 1: 0 };
      ligneEquipes.hidden = !montrerEqFin;
      ligneEquipes.textContent = montrerEqFin
        ? window.Equipes.textePartage({
          lang: langUi(),
          nomsEquipes: game.nomsEquipes,
          total0: totFin[0],
          total1: totFin[1]
        })
        : "";
    }
    var ligneCoop = $("ranking-coop");
    if (ligneCoop) {
      var montrerCoop = !!(coopActif() && game.finished && !game.started);
      ligneCoop.hidden = !montrerCoop;
      ligneCoop.textContent = montrerCoop && window.Coop
        ? window.Coop.textePartage({
          lang: langUi(),
          points: window.Coop.totalEquipe(game.scores, game.players),
          noms: game.history ? game.history.length : 0,
          objectif: game.objectifCoop,
          victoire: !!game.coopVictoire
        })
        : "";
    }
    if (gagnant) gagnant.textContent = window.Noms.annonceClassement ? window.Noms.annonceClassement(rows) : "";
    if (gagnant && window.Chrono && window.Chrono.actif(game.typeId)) {
      var modeFin = libelleMode(window.Noms.partyType(game.typeId)) || (window.Phrases ? window.Phrases.t("partyContre") : "Contre-la-montre");
      gagnant.textContent = modeFin + (gagnant.textContent ? " · " + gagnant.textContent : "");
    }
    if (gagnant && eliminationActif() && window.Elimination) {
      gagnant.textContent = window.Elimination.textePartage({
        lang: langUi(),
        joueurs: game.players,
        noms: game.history ? game.history.length : 0,
        survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
        survie: window.Elimination.survie(game.players),
        sansPrenoms: false
      });
    }
    if (gagnant && coopActif() && window.Coop) {
      gagnant.textContent = window.Coop.textePartage({
        lang: langUi(),
        points: window.Coop.totalEquipe(game.scores, game.players),
        noms: game.history ? game.history.length : 0,
        objectif: game.objectifCoop,
        victoire: !!game.coopVictoire
      });
    }
    if (gagnant && equipesActif() && window.Equipes) {
      var totG = window.Equipes.totaux(game.scores, game.players);
      gagnant.textContent = window.Equipes.textePartage({
        lang: langUi(),
        nomsEquipes: game.nomsEquipes,
        total0: totG[0],
        total1: totG[1]
      });
    }
    if (gagnant && gagnant.textContent) setBubble(gagnant.textContent);
    peindreFinDefi();
    if (coopActif() && window.Coop) {
      var liCoop = document.createElement("li");
      liCoop.className = "rank-lead";
      addText(liCoop, "span", "score-name", langUi() === "en" ? "Team" : "Équipe");
      addText(liCoop, "strong", "score-figure", window.Noms.formatPoints(window.Coop.totalEquipe(game.scores, game.players)));
      list.appendChild(liCoop);
      peindreResultatDefiAmi(rows);
      renderPartage(rows);
      peindreVoteClassement();
      return;
    }
    if (equipesActif() && window.Equipes) {
      var lignesFin = window.Equipes.lignesScore(game.players, game.scores, game.nomsEquipes, langUi());
      var gagnEq = window.Equipes.gagnante(game.scores, game.players);
      var fi, liFin, teteFin, bitsFin, fj, memFin;
      for (fi = 0; fi < lignesFin.length; fi++) {
        liFin = document.createElement("li");
        liFin.className = "score-equipe-bloc" + (gagnEq === fi || gagnEq === -1 ? " rank-lead" : "");
        teteFin = document.createElement("div");
        teteFin.className = "score-equipe-tete";
        addText(teteFin, "span", "score-name", lignesFin[fi].nom);
        addText(teteFin, "strong", "score-figure", window.Noms.formatPoints(lignesFin[fi].total));
        liFin.appendChild(teteFin);
        bitsFin = [];
        for (fj = 0; fj < lignesFin[fi].joueurs.length; fj++) {
          bitsFin.push(lignesFin[fi].joueurs[fj].name + " " + window.Noms.formatPoints(lignesFin[fi].joueurs[fj].points));
        }
        memFin = document.createElement("p");
        memFin.className = "score-equipe-membres";
        memFin.textContent = bitsFin.join(" · ");
        liFin.appendChild(memFin);
        list.appendChild(liFin);
      }
      peindreResultatDefiAmi(rows);
      renderPartage(rows);
      peindreVoteClassement();
      return;
    }
    for (i = 0; i < rows.length; i++) {
      var li = document.createElement("li");
      if (rows[i].place === 1) li.className = "rank-lead";
      addText(li, "span", "rank-place", String(rows[i].place || i + 1));
      if (rows[i].elimine) li.className = (li.className ? li.className + " " : "") + "is-elimine";
      var nomRang = addText(li, "span", "score-name", rows[i].name);
      if (rows[i].elimine) {
        addText(nomRang, "span", "score-out", window.Elimination ? window.Elimination.etiquetteHorsJeu(langUi()) : "hors jeu");
      }
      addText(li, "strong", "score-figure", window.Noms.formatPoints(rows[i].points));
      list.appendChild(li);
    }
    peindreResultatDefiAmi(rows);
    renderPartage(rows);
    peindreVoteClassement();
  }

  function peindreVoteClassement() {
    var ligne = $("ranking-vote");
    if (!ligne) return;
    var texte = "";
    if (window.Vote && game.vote && !game.vote.ouvert && (game.vote.gagnant || game.vote.egalite || (game.vote.candidats && game.vote.candidats.length))) {
      texte = window.Vote.texteResultat(game.vote, langVote());
    }
    ligne.hidden = !texte || voteOuvert();
    ligne.textContent = texte;
  }

  function renderVote() {
    var box = $("vote-passagers");
    var liste = $("vote-liste");
    var titre = $("vote-titre");
    var kicker = $("vote-kicker");
    var consigne = $("vote-consigne");
    var compte = $("vote-compte");
    var resultat = $("vote-resultat");
    var attente = $("vote-attente");
    var clore = $("btn-vote-clore");
    var i;
    var guest = roomRole === "guest" || voteApercu === "telephone";
    if (!box || !liste) return;
    if (!voteOuvert() || !window.Vote) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (kicker) kicker.textContent = window.Phrases ? window.Phrases.t("voteKicker") : "Vote des passagers";
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("voteTitle") : "Meilleur nom de la partie";
    if (consigne) {
      consigne.textContent = guest
        ? (window.Phrases ? window.Phrases.t("voteHintGuest") : "Touche le nom que tu préfères.")
        : (window.Phrases ? window.Phrases.t("voteHintHost") : "Les cellulaires votent. La majorité tranche.");
    }
    clearNode(liste);
    var bulletin = window.Vote.bulletin(game.vote, game.players);
    var totaux = bulletin.totaux || {};
    for (i = 0; i < bulletin.candidats.length; i++) {
      var nom = bulletin.candidats[i];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn secondary vote-choix" + (guest && guestVote === nom ? " vote-mien" : "");
      btn.setAttribute("data-nom", nom);
      if (!guest) btn.disabled = true;
      addText(btn, "span", "vote-nom", nom);
      if (!guest) addText(btn, "span", "vote-n", String(totaux[nom] || 0));
      liste.appendChild(btn);
    }
    if (compte) compte.textContent = window.Vote.texteCompte(bulletin.recus, bulletin.attendus, langVote());
    if (resultat) {
      resultat.hidden = true;
      resultat.textContent = "";
    }
    if (attente) {
      attente.hidden = !(guest && guestVote);
      attente.textContent = window.Phrases ? window.Phrases.t("voteSent") : "Vote envoyé. En attente des autres.";
    }
    if (clore) {
      clore.hidden = guest;
      clore.textContent = window.Phrases ? window.Phrases.t("voteClose") : "Clore le vote";
    }
  }

  function ouvrirVoteFin() {
    if (!window.Vote) return;
    game.vote = window.Vote.etatVide();
    guestVote = "";
    if (!window.Vote.doitOuvrir(votePassagersOn(), game.players, game.history, true)) return;
    if (roomRole !== "host" && voteApercu !== "voiture") return;
    game.vote = window.Vote.ouvrir(game.history);
  }

  function cloreVote() {
    if (!window.Vote || !voteOuvert()) return;
    if (roomRole === "guest" || voteApercu === "telephone") return;
    game.vote = window.Vote.clore(game.vote);
    saveGame();
    renderGame();
    publishRoom();
    var dit = window.Vote.texteResultat(game.vote, langVote());
    if (dit) {
      setBubble(dit);
      if (claudiaOn()) speak(dit, function () {}, "vote");
    }
  }

  function recevoirVote(message) {
    if (roomRole !== "host" || !window.Vote) return;
    if (!window.Vote.accepterMessage(game, message, game.vote)) return;
    game.vote = window.Vote.enregistrer(game.vote, message.from, message.nom, game.players);
    if (window.Vote.tousOntVote(game.vote, game.players)) {
      game.vote = window.Vote.clore(game.vote);
    }
    saveGame();
    renderGame();
    publishRoom();
  }

  function envoyerVote(nom) {
    if (!voteOuvert() || !window.Vote) return;
    var choisi = nom;
    guestVote = choisi;
    if (voteApercu === "telephone") {
      renderGame();
      return;
    }
    if (roomRole !== "guest" || !roomLink || !guestId) return;
    roomLink.publish(window.Vote.messageVote(guestId, choisi, roomCode));
    renderGame();
  }

  function dessinerQr(host, texte) {
    var svg, grid, ns, fond, r, c, cell;
    if (!host || !window.Partage) return;
    clearNode(host);
    grid = window.Partage.modulesQr(texte);
    if (!grid.length) return;
    ns = "http://www.w3.org/2000/svg";
    svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + grid.length + " " + grid.length);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("aria-hidden", "true");
    fond = document.createElementNS(ns, "rect");
    fond.setAttribute("width", String(grid.length));
    fond.setAttribute("height", String(grid.length));
    fond.setAttribute("fill", "#ffffff");
    svg.appendChild(fond);
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        if (!grid[r][c]) continue;
        cell = document.createElementNS(ns, "rect");
        cell.setAttribute("x", String(c));
        cell.setAttribute("y", String(r));
        cell.setAttribute("width", "1");
        cell.setAttribute("height", "1");
        cell.setAttribute("fill", "#111111");
        svg.appendChild(cell);
      }
    }
    host.appendChild(svg);
  }

  function optionsPartage(rows) {
    var stats = window.Partage && window.Partage.statsHistorique
      ? window.Partage.statsHistorique(game.history)
      : { doubles: 0, meilleur: "" };
    return {
      lang: window.Phrases ? window.Phrases.lang() : "fr",
      joueurs: rows || [],
      noms: game.history ? game.history.length : 0,
      doubles: stats.doubles,
      meilleur: stats.meilleur,
      sansPrenoms: partageSansPrenoms,
      mode: window.Chrono && window.Chrono.actif(game.typeId)
        ? (window.Phrases && window.Phrases.lang() === "en" ? window.Phrases.t("partyContre") : "Contre-la-montre")
        : (window.Categorie && window.Categorie.actif(game.typeId)
          ? (window.Phrases ? window.Phrases.t("partyCategorie") : "Catégorie imposée")
          : (soloActif() ? (window.Phrases ? window.Phrases.t("partySolo") : "Solo contre Claudia") : "")),
      categorie: (window.Categorie && game.categorieId && (window.Categorie.actif(game.typeId) || soloActif()))
        ? window.Categorie.libelle(game.categorieId, langUi())
        : "",
      defi: defiActif(),
      solo: soloActif(),
      elimination: eliminationActif(),
      coop: coopActif(),
      equipes: equipesActif(),
      texteEquipes: equipesActif() && window.Equipes ? window.Equipes.textePartage({
        lang: langUi(),
        nomsEquipes: game.nomsEquipes,
        total0: window.Equipes.totaux(game.scores, game.players)[0],
        total1: window.Equipes.totaux(game.scores, game.players)[1]
      }) : "",
      texteCoop: coopActif() && window.Coop ? window.Coop.textePartage({
        lang: langUi(),
        points: window.Coop.totalEquipe(game.scores, game.players),
        noms: game.history ? game.history.length : 0,
        objectif: game.objectifCoop,
        victoire: !!game.coopVictoire
      }) : "",
      texteElimination: eliminationActif() && window.Elimination ? window.Elimination.textePartage({
        lang: langUi(),
        joueurs: game.players,
        noms: game.history ? game.history.length : 0,
        survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
        index: (function () {
          var s = window.Elimination.dernierSurvivant(game.players);
          var i;
          if (!s) return 0;
          for (i = 0; i < game.players.length; i++) if (game.players[i] === s) return i;
          return 0;
        })(),
        survie: window.Elimination.survie(game.players),
        sansPrenoms: partageSansPrenoms
      }) : "",
      niveau: soloActif() && window.Solo ? window.Solo.libelleNiveau(game.niveauId, langUi()) : "",
      texteSolo: soloActif() && window.Solo ? window.Solo.textePartage({
        lang: langUi(),
        pointsJoueur: (joueurHumainSolo() && game.scores[joueurHumainSolo().id]) || 0,
        pointsClaudia: (function () {
          var i;
          for (i = 0; i < game.players.length; i++) {
            if (joueurClaudia(game.players[i])) return game.scores[game.players[i].id] || 0;
          }
          return 0;
        })(),
        niveauId: game.niveauId
      }) : "",
      numero: game.defiNumero || 0,
      points: defiActif() ? totalPointsDefi() : 0,
      erreurs: game.defiErreurs || 0
    };
  }

  function renderPartage(rows) {
    var nomsEl = $("ranking-noms");
    var qrHost = $("partage-qr");
    var lienX = $("btn-partage-x");
    var lienFb = $("btn-partage-facebook");
    var hint = $("partage-qr-hint");
    var box = $("partage-fin");
    var check = $("partage-sans-prenoms");
    var label = $("partage-sans-prenoms-label");
    var btnJeu = $("btn-qr-jeu");
    var btnRes = $("btn-qr-resultat");
    var lang = window.Phrases ? window.Phrases.lang() : "fr";
    var n = game.history ? game.history.length : 0;
    var paquet, qrTexte;
    if (box) box.hidden = false;
    if (nomsEl) {
      if (window.Phrases) {
        nomsEl.textContent = n === 1 ? window.Phrases.t("rankingNamesOne") : window.Phrases.t("rankingNamesMany", { n: n });
      } else {
        nomsEl.textContent = n === 1 ? "1 nom" : n + " noms";
      }
    }
    if (lienX) lienX.textContent = window.Phrases ? window.Phrases.t("shareX") : "Partager sur X";
    if (lienFb) lienFb.textContent = window.Phrases ? window.Phrases.t("shareFacebook") : "Partager sur Facebook";
    if (label) label.textContent = window.Phrases ? window.Phrases.t("shareAnonymous") : "Sans les prénoms";
    if (btnJeu) btnJeu.textContent = window.Phrases ? window.Phrases.t("shareQrGame") : "Ouvrir le jeu sur le téléphone";
    if (btnRes) btnRes.textContent = window.Phrases ? window.Phrases.t("shareQrResult") : "Partager ce résultat";
    if (check) check.checked = !!partageSansPrenoms;
    if (btnJeu) btnJeu.classList.toggle("secondary", qrMode !== "jeu");
    if (btnRes) btnRes.classList.toggle("secondary", qrMode !== "resultat");
    if (hint) {
      hint.textContent = qrMode === "jeu"
        ? (window.Phrases ? window.Phrases.t("shareQrHintGame") : "Scanne pour ouvrir le jeu")
        : (qrMode === "ami"
          ? (window.Phrases ? window.Phrases.t("shareQrHintFriend") : "Scanne pour ouvrir ce défi")
          : (window.Phrases ? window.Phrases.t("shareQrHint") : "Scanne pour ouvrir ce résultat"));
    }
    if (qrHost) {
      qrHost.setAttribute("aria-label", qrMode === "jeu"
        ? (window.Phrases ? window.Phrases.t("shareQrLabelGame") : "Code QR du jeu")
        : (qrMode === "ami"
          ? (window.Phrases ? window.Phrases.t("shareQrLabelFriend") : "Code QR du défi")
          : (window.Phrases ? window.Phrases.t("shareQrLabel") : "Code QR du résultat")));
    }
    peindreDefiAmiFin(rows);
    if (!window.Partage) return;
    paquet = window.Partage.paquet(optionsPartage(rows));
    if (lienX) lienX.href = paquet.urlX;
    if (lienFb) lienFb.href = paquet.urlFacebook;
    qrTexte = qrMode === "jeu" ? paquet.qrJeu : paquet.qrResultat;
    if (qrMode === "ami") qrTexte = urlDefiAmiCourant(rows) || qrTexte;
    dessinerQr(qrHost, qrTexte);
  }

  function magasinAmisLocal() {
    if (magasinAmis) return magasinAmis;
    try {
      magasinAmis = window.Amis && window.Amis.openLocal ? window.Amis.openLocal() : null;
    } catch (error) {
      magasinAmis = null;
    }
    return magasinAmis;
  }

  function texteAmis(key, fallback) {
    return window.Phrases ? window.Phrases.t(key) : fallback;
  }

  function montrerMsgAmis(texte) {
    var node = $("amis-msg");
    if (!node) return;
    node.hidden = !texte;
    node.textContent = texte || "";
  }

  function dessinerQrAmis(host, texte) {
    if (!host) return;
    dessinerQr(host, texte);
  }

  function lienCodeAmi(code) {
    var propre = window.Amis && window.Amis.codeAmiValide(code) ? window.Amis.normaliserCodeAmi(code) : "";
    return "https://marack69.github.io/Roadtriphelper/?ami=" + propre;
  }

  function profilAmisPret() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    return !!(window.Amis && etat && window.Amis.fonctionsAutorisees(etat));
  }

  function remplirCodeAmiEnAttente() {
    if (!codeAmiEnAttente || !profilAmisPret()) return;
    if ($("amis-code-saisie") && !$("amis-code-saisie").value) $("amis-code-saisie").value = codeAmiEnAttente;
  }

  function lireLienAmi() {
    var params, brut, code;
    try { params = new URLSearchParams(location.search); } catch (error) { return; }
    brut = params.get("ami");
    if (brut == null) return;
    code = window.Amis && window.Amis.codeAmiValide(brut) ? window.Amis.normaliserCodeAmi(brut) : "";
    if (code) {
      codeAmiEnAttente = code;
      try { localStorage.setItem("rth-ami-code", code); } catch (error) {}
    }
    params.delete("ami");
    try {
      history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash);
    } catch (error) {}
    remplirCodeAmiEnAttente();
  }

  function partagerCodeAmi() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var code = etat && etat.code ? etat.code : "";
    var lien = lienCodeAmi(code);
    var texte = (langUi() === "en" ? "My friend code: " : "Mon code d'ami : ") + code + " " + lien;
    if (!code) return;
    if (navigator.share) {
      navigator.share({ title: langUi() === "en" ? "Friend code" : "Code d'ami", text: texte, url: lien }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lien).then(function () {
        montrerMsgAmis(langUi() === "en" ? "Link copied" : "Lien copié");
      }).catch(function () {
        montrerMsgAmis(lien);
      });
      return;
    }
    montrerMsgAmis(lien);
  }

  function remplirAnneesAmis() {
    var select = $("amis-annee-choix");
    var now = window.Amis && window.Amis.anneeCourante ? window.Amis.anneeCourante() : new Date().getFullYear();
    var y, opt, vide;
    if (!select) return;
    while (select.firstChild) select.removeChild(select.firstChild);
    vide = document.createElement("option");
    vide.value = "";
    vide.textContent = langUi() === "en" ? "Year" : "Année";
    select.appendChild(vide);
    for (y = now; y >= now - 100; y--) {
      opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      select.appendChild(opt);
    }
  }

  function peindreEnvoiAmis(showDefi) {
    var box = $("amis-envoi");
    var btn = $("btn-amis-envoyer");
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var pret = !!(showDefi && etat && window.Amis && window.Amis.fonctionsAutorisees(etat) && etat.id && etat.secret);
    if (box) box.hidden = !pret;
    if (btn) btn.textContent = texteAmis("friendsSend", "Envoyer mon résultat à mes amis");
  }

  function cacherEcransAmis() {
    if ($("amis-creer")) $("amis-creer").hidden = true;
    if ($("amis-annee")) $("amis-annee").hidden = true;
    if ($("amis-accepte")) $("amis-accepte").hidden = true;
    if ($("amis-parent")) $("amis-parent").hidden = true;
    if ($("amis-corps")) $("amis-corps").hidden = true;
    if ($("amis-pied")) $("amis-pied").hidden = true;
    if ($("amis-surnom-edit")) $("amis-surnom-edit").hidden = true;
    if ($("amis-liaisons")) $("amis-liaisons").hidden = true;
  }

  function peindreListeAmis(host, rows, actions) {
    var i, row, ligne, nom, btn;
    if (!host) return;
    clearNode(host);
    rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      ligne = document.createElement("li");
      ligne.className = "amis-ligne";
      nom = document.createElement("span");
      nom.textContent = (row.surnom || "") + (row.code ? " · " + row.code : "");
      if (actions === "amis") {
        var statut = window.Amis && window.Amis.statutAmi ? window.Amis.statutAmi(row) : (row.statut || "hors-ligne");
        var badge = document.createElement("span");
        badge.className = "amis-statut " + statut;
        badge.textContent = window.Amis && window.Amis.libelleStatut
          ? window.Amis.libelleStatut(statut, langUi())
          : (statut === "en-partie" ? "En partie" : (statut === "en-ligne" ? "En ligne" : "Hors ligne"));
        nom.appendChild(document.createElement("br"));
        nom.appendChild(badge);
      }
      ligne.appendChild(nom);
      if (actions === "amis" && window.Amis && window.Amis.peutRejoindre && window.Amis.peutRejoindre(row)) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-rejoindre";
        btn.textContent = texteAmis("friendsJoin", "Rejoindre");
        btn.setAttribute("aria-label", (langUi() === "en" ? "Join " : "Rejoindre ") + (row.surnom || ""));
        btn.setAttribute("data-salle", row.salle || "");
        btn.addEventListener("click", function (event) {
          rejoindrePartieAmi(event.currentTarget.getAttribute("data-salle"));
        });
        ligne.appendChild(btn);
      }
      if (actions === "demandes") {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.textContent = langUi() === "en" ? "Accept" : "Accepter";
        btn.setAttribute("aria-label", (langUi() === "en" ? "Accept " : "Accepter ") + (row.surnom || ""));
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          repondreDemandeAmi(event.currentTarget.getAttribute("data-id"), true);
        });
        ligne.appendChild(btn);
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn secondary";
        btn.textContent = langUi() === "en" ? "Decline" : "Refuser";
        btn.setAttribute("aria-label", (langUi() === "en" ? "Decline " : "Refuser ") + (row.surnom || ""));
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          repondreDemandeAmi(event.currentTarget.getAttribute("data-id"), false);
        });
        ligne.appendChild(btn);
      } else if (actions === "amis") {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn secondary";
        btn.textContent = langUi() === "en" ? "Remove" : "Retirer";
        btn.setAttribute("data-id", row.id);
        btn.addEventListener("click", function (event) {
          retirerAmiListe(event.currentTarget.getAttribute("data-id"));
        });
        ligne.appendChild(btn);
      }
      host.appendChild(ligne);
    }
  }

  function messageErreurAmis(error) {
    if (error && error.status === 503 && error.erreur === "liaison non configurée") {
      return texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée.");
    }
    if (error && error.erreur === "code invalide") {
      return langUi() === "en" ? "That friend code is not valid." : "Ce code d'ami n'est pas valide.";
    }
    if (error && error.erreur === "code inconnu") {
      return langUi() === "en" ? "No profile has that friend code." : "Aucun profil n'a ce code d'ami.";
    }
    if (error && error.erreur === "soi-meme") {
      return langUi() === "en" ? "That is your own friend code." : "C'est ton propre code d'ami.";
    }
    if (error && error.erreur === "deja amis") {
      return langUi() === "en" ? "You are already friends." : "Vous êtes déjà amis.";
    }
    if (error && (error.status === 429 || error.erreur === "plafond demandes")) {
      return langUi() === "en" ? "Too many friend requests. Try again later." : "Trop de demandes d'ami. Réessaie plus tard.";
    }
    if (error && error.erreur === "age") {
      return langUi() === "en" ? "Online friends need the age confirmation." : "Les amis en ligne demandent la confirmation d'âge.";
    }
    if (!error || error.status === 0) return texteAmis("friendsUndeployed", "Le serveur des amis n'est pas encore en ligne. Le jeu continue.");
    return texteAmis("friendsOffline", "Le serveur des amis ne répond pas. Le jeu continue.");
  }

  function liaisonDe(fournisseur) {
    var i;
    for (i = 0; i < liaisonsCache.length; i++) {
      if (liaisonsCache[i] && liaisonsCache[i].fournisseur === fournisseur) return liaisonsCache[i];
    }
    return null;
  }

  function liaisonXActive() {
    return !!(window.Config && window.Config.LIAISON_X_ACTIVE === true);
  }

  function liaisonFacebookActive() {
    return !!(window.Config && window.Config.LIAISON_FACEBOOK_ACTIVE === true);
  }

  function liaisonXVisible() {
    return liaisonXActive() || !!liaisonDe("x");
  }

  function liaisonFacebookVisible() {
    return liaisonFacebookActive() || !!liaisonDe("facebook");
  }

  function peindreUneLiaison(fournisseur) {
    var lien = liaisonDe(fournisseur);
    var btn = $("btn-lier-" + fournisseur);
    var box = $("amis-lie-" + fournisseur);
    var nom = $("amis-lie-" + fournisseur + "-nom");
    var delier = $("btn-delier-" + fournisseur);
    if (btn) btn.hidden = !!lien;
    if (box) box.hidden = !lien;
    if (nom) nom.textContent = lien ? (lien.nom || "") : "";
    if (delier) delier.textContent = texteAmis("friendsUnlink", "Délier");
    if (btn) {
      btn.textContent = fournisseur === "facebook"
        ? texteAmis("friendsLinkFacebook", "Lier mon compte Facebook")
        : texteAmis("friendsLinkX", "Lier mon compte X");
    }
  }

  function peindreLiaisons() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var ok = !!(window.Amis && window.Amis.liaisonsAutorisees && window.Amis.liaisonsAutorisees(etat));
    if (liaisonApercu) ok = true;
    if ($("amis-liaisons")) $("amis-liaisons").hidden = !ok;
    if (!ok) return;
    if ($("amis-liaisons-label")) $("amis-liaisons-label").textContent = texteAmis("friendsLinkTitle", "Comptes liés");
    if ($("lien-confidentialite")) $("lien-confidentialite").textContent = texteAmis("friendsPrivacy", "Confidentialité");
    if ($("lien-suppression")) $("lien-suppression").textContent = texteAmis("friendsDeleteData", "Suppression des données");
    if (liaisonApercu === "lie") {
      liaisonsCache = [
        { fournisseur: "facebook", nom: "Camille Facebook" },
        { fournisseur: "x", nom: "@anne_x" }
      ];
    } else if (liaisonApercu === "lier") {
      liaisonsCache = [];
    }
    var xVisible = liaisonXVisible();
    var facebookVisible = liaisonFacebookVisible();
    if ($("amis-liaisons-label")) $("amis-liaisons-label").hidden = !(facebookVisible || xVisible);
    if ($("amis-liaison-facebook")) $("amis-liaison-facebook").hidden = !facebookVisible;
    if ($("amis-liaison-x")) $("amis-liaison-x").hidden = !xVisible;
    if ($("amis-liaisons")) $("amis-liaisons").classList.toggle("liaison-x-active", xVisible && facebookVisible);
    if ($("amis-liaisons-note")) {
      $("amis-liaisons-note").hidden = !(facebookVisible || xVisible);
      $("amis-liaisons-note").textContent = xVisible
        ? texteAmis("friendsLinkNote", "")
        : texteAmis("friendsLinkNoteFacebook", "");
    }
    peindreUneLiaison("facebook");
    peindreUneLiaison("x");
    if (!liaisonFacebookActive() && $("btn-lier-facebook")) $("btn-lier-facebook").hidden = true;
    if (!liaisonXActive() && $("btn-lier-x")) $("btn-lier-x").hidden = true;
  }

  function messageRetourLiaison(retour) {
    if (!retour) return "";
    if (retour.liaison === "ok") return texteAmis("friendsLinkOk", "Compte lié.");
    if (retour.liaison === "refus") return texteAmis("friendsLinkRefuse", "La liaison a été annulée.");
    if (retour.liaison === "deja-lie") return texteAmis("friendsLinkTaken", "Ce compte est déjà lié à un autre profil.");
    if (retour.liaison === "non-configuree") return texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée.");
    return texteAmis("friendsLinkError", "La liaison n'a pas fonctionné. Réessaie.");
  }

  function lireApercuLiaison() {
    var hote = "";
    var mode = "";
    try { hote = String(location.hostname || ""); } catch (error) { hote = ""; }
    if (hote !== "localhost" && hote !== "127.0.0.1") return "";
    try { mode = new URLSearchParams(location.search).get("apercu-liaison") || ""; } catch (error) { mode = ""; }
    if (mode === "lier" || mode === "lie") return mode;
    return "";
  }

  function preparerApercuLiaison() {
    var store = magasinAmisLocal();
    liaisonApercu = lireApercuLiaison();
    if (!liaisonApercu || !store) return;
    store.definirAnnee(1990);
    store.accepter(true);
    store.activer();
    store.garderProfil({
      id: "apercu-profil-liaison",
      secret: "aaaaaaaaaaaaaaaaaaaaaaaa",
      code: "AB3DEF",
      surnom: "Renard bleu"
    });
  }

  function lancerLiaison(fournisseur) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (fournisseur === "x" && !liaisonXActive()) return;
    if (fournisseur === "facebook" && !liaisonFacebookActive()) return;
    if (liaisonApercu) {
      montrerMsgAmis(texteAmis("friendsLinkOff", "La liaison des comptes n'est pas encore configurée."));
      return;
    }
    if (!window.Amis || !window.Amis.liaisonsAutorisees(etat)) {
      montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.preparerLiaison({ etat: profil, fournisseur: fournisseur });
    }).then(function (rep) {
      if (!rep || !rep.url) throw { status: 0 };
      location.href = rep.url;
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function delierLiaison(fournisseur) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (liaisonApercu) {
      liaisonsCache = liaisonsCache.filter(function (row) { return row.fournisseur !== fournisseur; });
      liaisonApercu = "lier";
      peindreLiaisons();
      montrerMsgAmis(texteAmis("friendsUnlinked", "Compte délié."));
      return;
    }
    if (!window.Amis || !etat) return;
    window.Amis.delierCompte({ etat: etat, fournisseur: fournisseur }).then(function () {
      montrerMsgAmis(texteAmis("friendsUnlinked", "Compte délié."));
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function appliquerRetourLiaison() {
    var retour = window.Amis && window.Amis.lireRetourLiaison ? window.Amis.lireRetourLiaison(location.search) : null;
    var propre;
    if (!retour) return;
    try {
      propre = location.pathname + (location.hash || "");
      history.replaceState(null, "", propre);
    } catch (error) { /* ignore */ }
    ouvrirAmis();
    montrerMsgAmis(messageRetourLiaison(retour));
  }

  var creationProfilAmis = null;

  function assurerProfilAmis() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!store || !window.Amis) return Promise.reject({ status: 0 });
    if (!window.Amis.fonctionsAutorisees(etat)) return Promise.reject({ status: 0, erreur: "desactive" });
    function confirmerSiAutorise(profil) {
      if (!window.Amis.fonctionsAutorisees(store.lire())) return Promise.resolve(profil);
      return window.Amis.confirmerAge({ etat: profil }).then(function () { return profil; });
    }
    if (etat.id && etat.secret) return confirmerSiAutorise(etat);
    if (creationProfilAmis) return creationProfilAmis;
    creationProfilAmis = window.Amis.creerProfil({}).then(function (profil) {
      return store.garderProfil(profil);
    }).then(confirmerSiAutorise).then(function (profil) {
      creationProfilAmis = null;
      return profil;
    }, function (error) {
      creationProfilAmis = null;
      throw error;
    });
    return creationProfilAmis;
  }

  function chargerAmisReseau() {
    var store = magasinAmisLocal();
    montrerMsgAmis("");
    return window.Amis.sante({}).catch(function () {
      throw { status: 0, erreur: "hors-ligne" };
    }).then(function () {
      serveurAmisOk = true;
      demarrerPresence();
      return assurerProfilAmis();
    }).then(function (etat) {
      return window.Amis.lireProfil({ etat: etat }).then(function (profil) {
        var store = magasinAmisLocal();
        if (store && profil) {
          store.garderProfil({
            id: etat.id,
            secret: etat.secret,
            code: profil.code || etat.code,
            surnom: profil.surnom || etat.surnom
          });
        }
        return store ? store.lire() : etat;
      }).catch(function () { return etat; });
    }).then(function (etat) {
      if ($("amis-code")) $("amis-code").textContent = etat.code || "——————";
      if ($("amis-surnom")) {
      $("amis-surnom").textContent = etat.surnom || "";
      $("amis-surnom").setAttribute("aria-label", (langUi() === "en" ? "Change nickname, " : "Changer le surnom, ") + (etat.surnom || ""));
    }
      dessinerQrAmis($("amis-qr"), lienCodeAmi(etat.code || ""));
      return Promise.all([
        window.Amis.listerDemandes({ etat: etat }),
        window.Amis.listerAmis({ etat: etat }),
        window.Amis.classement({ etat: etat, periode: amisPeriode }),
        window.Amis.lireLiaisons({ etat: etat }).catch(function () { return { liaisons: [] }; })
      ]);
    }).then(function (paquets) {
      var voix;
      peindreListeAmis($("amis-demandes"), paquets[0] && paquets[0].demandes, "demandes");
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = !(paquets[0] && paquets[0].demandes && paquets[0].demandes.length);
      peindreListeAmis($("amis-liste"), paquets[1] && paquets[1].amis, "amis");
      bornerChampAjoutAmis();
      peindreRangAmis(paquets[2] && paquets[2].classement);
      voix = window.Amis.phraseRang(paquets[2] && paquets[2].classement, langUi());
      if ($("amis-rang-voix")) $("amis-rang-voix").textContent = voix;
      liaisonsCache = paquets[3] && Array.isArray(paquets[3].liaisons) ? paquets[3].liaisons : [];
      peindreLiaisons();
    }).catch(function (error) {
      serveurAmisOk = false;
      montrerMsgAmis(messageErreurAmis(error) || texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
      if ($("amis-presence-note")) {
        $("amis-presence-note").hidden = false;
        $("amis-presence-note").textContent = texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles");
      }
      peindreLiaisons();
    });
  }

  function peindreRangAmis(rows) {
    var host = $("amis-rang");
    var i, li;
    if (!host) return;
    clearNode(host);
    rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      li = document.createElement("li");
      li.textContent = (rows[i].surnom || "") + " · " + (rows[i].points || 0);
      host.appendChild(li);
    }
  }

  function peindreAmis() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : (window.Amis ? window.Amis.etatVide() : {});
    var ecran = window.Amis ? window.Amis.ecranSuivant(etat) : "annee";
    if ($("amis-titre")) $("amis-titre").textContent = texteAmis("friendsTitle", "Amis");
    if ($("amis-annee-label")) $("amis-annee-label").textContent = texteAmis("friendsYear", "Année de naissance");
    if ($("amis-annee-note")) $("amis-annee-note").textContent = texteAmis("friendsYearNote", "Seulement l'année. Elle reste dans cet appareil et n'est pas envoyée.");
    if ($("btn-amis-annee-ok")) $("btn-amis-annee-ok").textContent = texteAmis("friendsYearOk", "Continuer");
    if ($("amis-accepte-texte")) $("amis-accepte-texte").textContent = texteAmis("friendsAcceptText", "");
    if ($("amis-accepte-label")) $("amis-accepte-label").textContent = texteAmis("friendsAccept", "J'accepte");
    if ($("btn-amis-accepte-ok")) $("btn-amis-accepte-ok").textContent = texteAmis("friendsActivate", "Activer les amis en ligne");
    if ($("amis-parent-titre")) $("amis-parent-titre").textContent = texteAmis("friendsParentTitle", "Demande à un parent");
    if ($("amis-parent-texte")) $("amis-parent-texte").textContent = texteAmis("friendsParentText", "");
    if ($("amis-parent-label")) $("amis-parent-label").textContent = texteAmis("friendsParentAccept", "Un parent accepte les fonctions en ligne");
    if ($("btn-amis-parent-ok")) $("btn-amis-parent-ok").textContent = texteAmis("friendsYearOk", "Continuer");
    if ($("amis-code-label")) $("amis-code-label").textContent = texteAmis("friendsMyCode", "Mon code d'ami");
    if ($("btn-amis-partager")) $("btn-amis-partager").textContent = langUi() === "en" ? "Copy / Share" : "Copier / Partager";
    if ($("amis-code-saisie-label")) $("amis-code-saisie-label").textContent = texteAmis("friendsAdd", "Ajouter un ami");
    if ($("btn-amis-ajouter")) $("btn-amis-ajouter").textContent = texteAmis("friendsAsk", "Demander");
    if ($("btn-amis-dire")) $("btn-amis-dire").textContent = texteAmis("friendsSayCode", "Dire le code");
    if ($("amis-demandes-label")) $("amis-demandes-label").textContent = texteAmis("friendsRequests", "Demandes reçues");
    if ($("amis-liste-label")) $("amis-liste-label").textContent = texteAmis("friendsList", "Mes amis");
    if ($("btn-amis-jour")) $("btn-amis-jour").textContent = texteAmis("friendsDay", "Classement du jour");
    if ($("btn-amis-semaine")) $("btn-amis-semaine").textContent = texteAmis("friendsWeek", "Classement de la semaine");
    if ($("btn-amis-recup")) $("btn-amis-recup").textContent = texteAmis("friendsRecover", "Code de récupération");
    if ($("amis-recup-hint")) $("amis-recup-hint").textContent = texteAmis("friendsRecoverHint", "");
    if ($("btn-amis-restaurer-ok")) $("btn-amis-restaurer-ok").textContent = texteAmis("friendsRestoreOk", "Restaurer");
    if ($("btn-amis-surnom-ok")) $("btn-amis-surnom-ok").textContent = texteAmis("friendsSaveNick", "Enregistrer");
    if ($("btn-amis-supprimer")) $("btn-amis-supprimer").textContent = texteAmis("friendsDelete", "Supprimer mon profil en ligne");
    if ($("amis-suppr-question")) $("amis-suppr-question").textContent = texteAmis("friendsDeleteAsk", "Supprimer mon profil en ligne ?");
    if ($("btn-amis-fermer")) $("btn-amis-fermer").textContent = texteAmis("backToGame", "Retour au jeu");
    if ($("amis-montrer-label")) $("amis-montrer-label").textContent = texteAmis("friendsShowOnline", "Me montrer en ligne");
    if ($("amis-montrer-en-ligne")) $("amis-montrer-en-ligne").checked = etat.montrerEnLigne === true;
    if ($("btn-amis-vue-amis")) $("btn-amis-vue-amis").textContent = texteAmis("friendsTitle", "Amis");
    if ($("btn-amis-vue-rang")) $("btn-amis-vue-rang").textContent = langUi() === "en" ? "Ranking" : "Classement";
    cacherEcransAmis();
    montrerMsgAmis("");
    if (ecran === "annee" && !amisCreationOuverte) {
      if ($("amis-creer")) $("amis-creer").hidden = false;
      if ($("amis-creer-texte")) $("amis-creer-texte").textContent = langUi() === "en"
        ? "Create your profile to add friends. Your birth year stays on this device."
        : "Crée ton profil pour ajouter des amis. L'année de naissance reste dans cet appareil.";
      if ($("btn-amis-creer")) $("btn-amis-creer").textContent = langUi() === "en" ? "Create my profile" : "Créer mon profil";
      return;
    }
    if (ecran === "annee") {
      remplirAnneesAmis();
      if ($("amis-annee")) $("amis-annee").hidden = false;
      return;
    }
    if (ecran === "parent") {
      if ($("amis-parent")) $("amis-parent").hidden = false;
      if ($("amis-parent-case")) $("amis-parent-case").checked = !!etat.consentementParent;
      return;
    }
    if (ecran === "accepte" || ecran === "active") {
      if ($("amis-accepte")) $("amis-accepte").hidden = false;
      if ($("amis-accepte-case")) $("amis-accepte-case").checked = !!etat.accepte;
      return;
    }
    if ($("amis-corps")) $("amis-corps").hidden = false;
    if ($("amis-pied")) $("amis-pied").hidden = false;
    remplirCodeAmiEnAttente();
    peindreVueAmis();
    peindreLiaisons();
    if (liaisonApercu) {
      if ($("amis-code")) $("amis-code").textContent = etat.code || "AB3DEF";
      if ($("amis-surnom")) {
        $("amis-surnom").textContent = etat.surnom || "Renard bleu";
        $("amis-surnom").setAttribute("aria-label", "Changer le surnom, " + ($("amis-surnom").textContent || ""));
      }
      dessinerQrAmis($("amis-qr"), lienCodeAmi(etat.code || "AB3DEF"));
      peindreListeAmis($("amis-liste"), [], "amis");
      peindreListeAmis($("amis-demandes"), [], "demandes");
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = true;
      return;
    }
    if (presenceApercu === "amis") {
      peindreApercuPresence();
      return;
    }
    chargerAmisReseau();
  }

  function peindreVueAmis() {
    if ($("amis-vue-amis")) $("amis-vue-amis").hidden = amisVue !== "amis";
    if ($("amis-vue-rang")) $("amis-vue-rang").hidden = amisVue !== "rang";
    if ($("btn-amis-vue-amis")) {
      $("btn-amis-vue-amis").classList.toggle("secondary", amisVue !== "amis");
      $("btn-amis-vue-amis").setAttribute("aria-pressed", amisVue === "amis" ? "true" : "false");
    }
    if ($("btn-amis-vue-rang")) {
      $("btn-amis-vue-rang").classList.toggle("secondary", amisVue !== "rang");
      $("btn-amis-vue-rang").setAttribute("aria-pressed", amisVue === "rang" ? "true" : "false");
    }
  }

  function bornerChampAjoutAmis() {
    var corps = $("amis-corps");
    var nodes, i, el, fr, cr, cutTop, cutBottom;
    if (!corps) return;
    cr = corps.getBoundingClientRect();
    nodes = corps.querySelectorAll("input, button, .amis-ligne, .amis-code, .amis-qr");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      fr = el.getBoundingClientRect();
      cutTop = Math.max(0, Math.round(cr.top - fr.top));
      cutBottom = Math.max(0, Math.round(fr.bottom - cr.bottom));
      el.style.clipPath = (cutTop || cutBottom) ? ("inset(" + cutTop + "px 0 " + cutBottom + "px 0)") : "";
      el.style.visibility = (cutTop > 1 || cutBottom > 1) ? "hidden" : "";
    }
  }

  function brancherBornesAjoutAmis() {
    var corps = $("amis-corps");
    if (!corps || corps.getAttribute("data-bornes-ajout") === "1") return;
    corps.setAttribute("data-bornes-ajout", "1");
    corps.addEventListener("scroll", bornerChampAjoutAmis);
    window.addEventListener("resize", bornerChampAjoutAmis);
  }

  function ouvrirAmis() {
    amisOuverts = true;
    partiesOuvertes = false;
    pageResultat = false;
    document.body.classList.add("page-amis");
    document.body.classList.remove("page-parties", "page-resultat");
    if ($("panel-amis")) $("panel-amis").hidden = false;
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    if ($("btn-back-game")) $("btn-back-game").hidden = false;
    closeGameMenu();
    peindreAmis();
    brancherBornesAjoutAmis();
    bornerChampAjoutAmis();
    if (window.requestAnimationFrame) window.requestAnimationFrame(bornerChampAjoutAmis);
  }

  function fermerAmis() {
    amisOuverts = false;
    amisEcouteCode = false;
    document.body.classList.remove("page-amis");
    if ($("panel-amis")) $("panel-amis").hidden = true;
    if ($("amis-suppr-confirm")) $("amis-suppr-confirm").hidden = true;
    if ($("amis-recup-box")) $("amis-recup-box").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
    if ($("btn-back-game")) $("btn-back-game").hidden = currentTab !== "propos";
    renderGame();
  }

  function ajouterAmiSaisi(codeBrut) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var code = window.Amis && window.Amis.codeDepuisTexte ? window.Amis.codeDepuisTexte(codeBrut) : "";
    var amitieImmediate = false;
    if (!code) {
      montrerMsgAmis(langUi() === "en"
        ? "That friend code is not valid. A code never contains O, I, L, 0 or 1."
        : "Ce code d'ami n'est pas valide. Un code ne contient jamais O, I, L, 0 ni 1.");
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.demanderAmi({ etat: profil, code: code });
    }).then(function (reponse) {
      amitieImmediate = !!(reponse && reponse.accepte);
      if ($("amis-code-saisie")) $("amis-code-saisie").value = "";
      codeAmiEnAttente = "";
      try { localStorage.removeItem("rth-ami-code"); } catch (error) {}
      return chargerAmisReseau();
    }).then(function () {
      montrerMsgAmis(amitieImmediate
        ? (langUi() === "en" ? "You are now friends" : "Vous êtes maintenant amis")
        : (langUi() === "en" ? "Request sent" : "Demande envoyée"));
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function repondreDemandeAmi(id, accepter) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var appel = accepter ? window.Amis.accepterDemande : window.Amis.refuserDemande;
    appel({ etat: etat, id: id }).then(function () {
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function retirerAmiListe(id) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    window.Amis.retirerAmi({ etat: etat, id: id }).then(function () {
      return chargerAmisReseau();
    }).catch(function (error) {
      montrerMsgAmis(messageErreurAmis(error));
    });
  }

  function siegeDistant(player) {
    return !!(player && (player.seat === "phone" || player.seat === "ami"));
  }

  function inviteAmiPossedeTour() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var current = game.players[game.turn];
    if (amisRole !== "invite" || !current || !etat) return false;
    return current.connected !== false && (current.profilId === etat.id || current.clientId === etat.id);
  }

  function etatPartiePourSalle() {
    var people = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      people.push({
        id: game.players[i].id,
        name: game.players[i].name,
        seat: game.players[i].seat || "car",
        clientId: game.players[i].clientId || "",
        profilId: game.players[i].profilId || "",
        connected: game.players[i].connected !== false,
        score: game.scores[game.players[i].id] || 0,
        elimine: !!game.players[i].elimine,
        equipe: game.players[i].equipe === 1 ? 1 : 0
      });
    }
    return {
      players: people,
      scores: game.scores,
      turn: game.turn,
      required: game.required,
      history: (game.history || []).slice(-12),
      counts: game.counts,
      started: !!game.started,
      finished: !!game.finished,
      typeId: game.typeId || "",
      mode: game.mode || "strict"
    };
  }

  function publierSalleAmis() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (amisRole !== "hote" || !salleAmisId || !window.Amis || !etat) return;
    window.Amis.publierEtatSalle({ etat: etat, salle: salleAmisId, etatJeu: etatPartiePourSalle() }).catch(function () {});
    peindreBarreAmis();
  }

  function appliquerSalleAmis(snap) {
    var etatJeu, i, people, scores;
    if (!snap) return;
    if (typeof snap.seq === "number") amisSeq = snap.seq;
    amisProposition = snap.proposition || null;
    if (amisRole === "hote") {
      var avantHote = game.players.length;
      if (snap.joueurs) fusionnerJoueursSalle(snap.joueurs);
      if (amisProposition && amisProposition.nom) peindreArbitrageAmis();
      else if ($("amis-arbitrage")) $("amis-arbitrage").hidden = true;
      if (snap.joueurs) {
        for (i = 0; i < game.players.length; i++) {
          if (game.players[i].seat === "ami" && game.players[i].connected === false && game.started && game.turn === i) {
            passTurn();
            break;
          }
        }
      }
      peindreBarreAmis();
      if (snap.joueurs && game.players.length !== avantHote) publierSalleAmis();
      return;
    }
    if (amisRole !== "invite") return;
    etatJeu = snap.etat;
    if (etatJeu) {
      people = [];
      scores = etatJeu.scores || {};
      for (i = 0; i < (etatJeu.players || []).length; i++) {
        people.push(etatJeu.players[i]);
        if (etatJeu.players[i] && etatJeu.players[i].id != null && scores[etatJeu.players[i].id] == null) {
          scores[etatJeu.players[i].id] = etatJeu.players[i].score || 0;
        }
      }
      game.players = people;
      game.scores = scores;
      game.turn = etatJeu.turn || 0;
      game.required = etatJeu.required || null;
      game.history = sanitizeHistory(etatJeu.history || []);
      game.counts = etatJeu.counts || {};
      game.started = !!etatJeu.started;
      game.finished = !!etatJeu.finished;
      if (etatJeu.typeId) game.typeId = etatJeu.typeId;
    }
    if (snap.joueurs && window.Amis && window.Amis.fusionnerJoueursPartie) {
      var fusionInvite = window.Amis.fusionnerJoueursPartie(game.players, snap.joueurs, {
        scores: game.scores,
        nextId: game.nextId,
        inclureHote: true
      });
      game.players = fusionInvite.players;
      game.scores = fusionInvite.scores;
      game.nextId = fusionInvite.nextId;
    }
    if (!etatJeu && !(snap.joueurs && snap.joueurs.length)) {
      peindreBarreAmis();
      return;
    }
    if (game.started || game.finished) {
      $("play").hidden = false;
      if ($("setup")) $("setup").hidden = true;
      selectTab("jeu");
    }
    renderGame();
    peindreBarreAmis();
    if (inviteAmiPossedeTour() && game.started && !game.finished) {
      speak(window.Noms.turnCue(game.players[game.turn].name, game.required) || "À toi.", function () {
        if (inviteAmiPossedeTour()) listenTurn();
      }, "ami-tour");
    }
  }

  function fusionnerJoueursSalle(joueurs) {
    var fusion, moi, j;
    var store = magasinAmisLocal();
    moi = store ? store.lire() : null;
    joueurs = joueurs || [];
    if (window.Amis && window.Amis.fusionnerJoueursPartie) {
      fusion = window.Amis.fusionnerJoueursPartie(game.players, joueurs, {
        scores: game.scores,
        nextId: game.nextId,
        inclureHote: true
      });
      game.players = fusion.players;
      game.scores = fusion.scores;
      game.nextId = fusion.nextId;
    }
    if (moi) {
      for (j = 0; j < game.players.length; j++) {
        if (!game.players[j].profilId && j === 0) game.players[j].profilId = moi.id;
      }
      if (game.players[0] && moi.surnom && game.players[0].profilId === moi.id) {
        game.players[0].name = moi.surnom;
      }
    }
    saveGame();
    renderGame();
  }

  function peindreBarreAmis() {
    var barre = $("amis-partie-barre");
    var noms = [];
    var i, player, btn, store, etat, compatible;
    store = magasinAmisLocal();
    etat = store ? store.lire() : null;
    compatible = !!(window.Amis && window.Amis.modeCompatible && window.Amis.modeCompatible(game.typeId || "chaine"));
    if (!barre) return;
    if (presenceApercu === "partie") {
      barre.hidden = false;
    } else {
      barre.hidden = !(game.started && compatible && serveurAmisOk && etat && window.Amis && window.Amis.fonctionsAutorisees(etat));
      if (salleAmisId && amisRole) barre.hidden = false;
      else if (amisRole === "invite") barre.hidden = !game.started;
    }
    document.body.classList.toggle("partie-amis", !barre.hidden);
    if ($("amis-ouvrir-partie")) {
      var labelOuvrir = $("amis-ouvrir-partie").closest ? $("amis-ouvrir-partie").closest("label") : $("amis-ouvrir-partie").parentNode;
      if (labelOuvrir) labelOuvrir.hidden = amisRole === "invite";
      $("amis-ouvrir-partie").disabled = amisRole === "invite" || !compatible;
      $("amis-ouvrir-partie").checked = !!salleAmisId && amisRole === "hote";
    }
    if ($("amis-ouvrir-label")) $("amis-ouvrir-label").textContent = texteAmis("friendsOpenGame", "Ouverte aux amis");
    for (i = 0; i < game.players.length; i++) {
      player = game.players[i];
      if (player.seat === "ami" || (amisRole && (i === 0 || player.profilId || player.clientId))) {
        noms.push((player.name || "") + (player.connected === false ? " (parti)" : ""));
      }
    }
    if ($("amis-connectes")) {
      $("amis-connectes").textContent = noms.length
        ? (texteAmis("friendsConnected", "Connectés") + " : " + noms.join(", "))
        : "";
    }
    if ($("amis-retirer-liste")) {
      clearNode($("amis-retirer-liste"));
      if (amisRole === "hote") {
        for (i = 0; i < game.players.length; i++) {
          player = game.players[i];
          if (player.seat !== "ami") continue;
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn secondary";
          btn.textContent = texteAmis("friendsKick", "Retirer") + " " + player.name;
          btn.setAttribute("data-id", player.profilId || player.clientId || "");
          btn.addEventListener("click", function (event) {
            retirerJoueurDistant(event.currentTarget.getAttribute("data-id"));
          });
          $("amis-retirer-liste").appendChild(btn);
        }
      }
    }
    peindreArbitrageAmis();
  }

  function peindreArbitrageAmis() {
    var box = $("amis-arbitrage");
    if (!box) return;
    if (amisRole !== "hote" || !amisProposition || !amisProposition.nom) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if ($("amis-arbitrage-texte")) {
      $("amis-arbitrage-texte").textContent = texteAmis("friendsProposed", "Nom proposé") + " : " + amisProposition.nom;
    }
    if ($("btn-amis-nom-ok")) $("btn-amis-nom-ok").textContent = texteAmis("friendsAcceptName", "Accepter");
    if ($("btn-amis-nom-non")) $("btn-amis-nom-non").textContent = texteAmis("friendsRefuseName", "Refuser");
  }

  function brancherSalleAmis(salle, role) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    salleAmisId = salle;
    amisRole = role;
    if (salleAmisLien) {
      try { salleAmisLien.fermer(); } catch (error) { /* ignore */ }
    }
    if (!window.Amis || !etat) return;
    salleAmisLien = window.Amis.ouvrirLienSalle({
      etat: etat,
      salle: salle,
      onEtat: appliquerSalleAmis
    });
  }

  function battrePresenceMaintenant() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!window.Amis || !etat || !window.Amis.fonctionsAutorisees(etat) || !etat.id) return;
    window.Amis.battrePresence({
      etat: etat,
      visible: etat.montrerEnLigne === true,
      salle: salleAmisId,
      ouverte: !!(salleAmisId && amisRole === "hote"),
      mode: game.typeId || ""
    }).then(function (reponse) {
      serveurAmisOk = true;
      if (amisOuverts && reponse && Array.isArray(reponse.demandes)) {
        peindreListeAmis($("amis-demandes"), reponse.demandes, "demandes");
        if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = !reponse.demandes.length;
      }
      if (amisOuverts && reponse && Array.isArray(reponse.amis)) {
        peindreListeAmis($("amis-liste"), reponse.amis, "amis");
      }
    }, function () {
      serveurAmisOk = false;
    });
  }

  function demarrerPresence() {
    if (presenceTimer) return;
    battrePresenceMaintenant();
    presenceTimer = setInterval(battrePresenceMaintenant, window.Amis && window.Amis.BATTEMENT_MS ? window.Amis.BATTEMENT_MS : 45000);
  }

  function ouvrirPartieAuxAmis() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    if (!window.Amis || !etat || !window.Amis.fonctionsAutorisees(etat)) {
      montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
      return;
    }
    if (!window.Amis.modeCompatible(game.typeId || "chaine")) return;
    var profilSalle = null;
    assurerProfilAmis().then(function (profil) {
      profilSalle = profil;
      return window.Amis.creerSalle({ etat: profil, mode: game.typeId || "chaine", ouverte: true });
    }).then(function (snap) {
      serveurAmisOk = true;
      amisRole = "hote";
      salleAmisId = snap.salle;
      if (game.players[0]) {
        game.players[0].profilId = (profilSalle && profilSalle.id) || etat.id;
        game.players[0].seat = game.players[0].seat || "car";
        if ((profilSalle && profilSalle.surnom) || etat.surnom) {
          game.players[0].name = (profilSalle && profilSalle.surnom) || etat.surnom;
        }
      }
      if (snap.joueurs) fusionnerJoueursSalle(snap.joueurs);
      brancherSalleAmis(snap.salle, "hote");
      publierSalleAmis();
      battrePresenceMaintenant();
      peindreBarreAmis();
    }).catch(function () {
      serveurAmisOk = false;
      if ($("amis-ouvrir-partie")) $("amis-ouvrir-partie").checked = false;
      setGameMsg(texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"), "bad");
      peindreBarreAmis();
    });
  }

  function rejoindrePartieAmi(salle) {
    var store = magasinAmisLocal();
    if (!salle) return;
    if (!serveurAmisOk && !presenceApercu) {
      montrerMsgAmis(texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
      return;
    }
    assurerProfilAmis().then(function (profil) {
      return window.Amis.rejoindreSalle({ etat: profil, salle: salle });
    }).then(function (snap) {
      fermerAmis();
      amisRole = "invite";
      salleAmisId = salle;
      brancherSalleAmis(salle, "invite");
      appliquerSalleAmis(snap);
    }).catch(function (error) {
      montrerMsgAmis(error && error.status === 403
        ? (langUi() === "en" ? "You cannot join this game." : "Tu ne peux pas rejoindre cette partie.")
        : texteAmis("friendsOnlineOff", "Fonctions en ligne indisponibles"));
    });
  }

  function retirerJoueurDistant(id) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var i;
    if (!id || !salleAmisId || !window.Amis) return;
    window.Amis.retirerJoueurSalle({ etat: etat, salle: salleAmisId, id: id }).then(function (snap) {
      game.players = game.players.filter(function (p) { return p.profilId !== id && p.clientId !== id; });
      if (game.turn >= game.players.length) game.turn = 0;
      saveGame();
      renderGame();
      appliquerSalleAmis(snap);
      publierSalleAmis();
    }).catch(function () {});
  }

  function arbitrerNomAmi(accepte) {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var nom = amisProposition && amisProposition.nom;
    if (!nom) return;
    if (accepte) takeTurnUtterance(nom);
    else retryTurn(langUi() === "en" ? "The host refused that name." : "L'hôte a refusé ce nom.");
    window.Amis.arbitrerSalle({
      etat: etat,
      salle: salleAmisId,
      accepte: !!accepte,
      nom: nom,
      etatJeu: etatPartiePourSalle()
    }).catch(function () {});
    amisProposition = null;
    peindreArbitrageAmis();
    publierSalleAmis();
  }

  function lireApercuPresence() {
    var hote = "";
    var mode = "";
    try { hote = String(location.hostname || ""); } catch (error) { hote = ""; }
    if (hote !== "localhost" && hote !== "127.0.0.1") return "";
    try { mode = new URLSearchParams(location.search).get("apercu-presence") || ""; } catch (error) { mode = ""; }
    if (mode === "amis" || mode === "partie") return mode;
    return "";
  }

  function preparerApercuPresence() {
    var store = magasinAmisLocal();
    presenceApercu = lireApercuPresence();
    if (!presenceApercu || !store) return;
    store.definirAnnee(1990);
    store.accepter(true);
    store.activer();
    store.garderProfil({
      id: "apercu-profil-presence",
      secret: "aaaaaaaaaaaaaaaaaaaaaaaa",
      code: "AB3DEF",
      surnom: "Renard bleu"
    });
    serveurAmisOk = true;
  }

  function peindreApercuPresence() {
    if (presenceApercu === "amis") {
      if ($("amis-demandes-bloc")) $("amis-demandes-bloc").hidden = true;
      dessinerQrAmis($("amis-qr"), "AB3DEF");
      peindreListeAmis($("amis-liste"), [
        { id: "a1", surnom: "Loutre verte", code: "CD4EFG", statut: "en-ligne" },
        { id: "a2", surnom: "Hibou doré", code: "HJ5KMN", statut: "en-partie", salle: "salle-apercu-1", ouverte: true, mode: "chaine" },
        { id: "a3", surnom: "Castor gris", code: "PQ6RST", statut: "hors-ligne" }
      ], "amis");
      bornerChampAjoutAmis();
      if ($("amis-code")) $("amis-code").textContent = "AB3DEF";
      if ($("amis-surnom")) $("amis-surnom").textContent = "Renard bleu";
      if ($("amis-presence-note")) $("amis-presence-note").hidden = true;
      return;
    }
    if (presenceApercu === "partie") {
      amisRole = "hote";
      salleAmisId = "salle-apercu-1";
      game.players = [
        { id: 1, name: "Renard bleu", seat: "car", connected: true, profilId: "hote" },
        { id: 2, name: "Hibou doré", seat: "ami", connected: true, profilId: "invite", clientId: "invite" }
      ];
      game.scores = { 1: 12, 2: 8 };
      game.started = true;
      game.finished = false;
      game.turn = 1;
      game.required = "D";
      game.typeId = "chaine";
      setup = null;
      if ($("setup")) $("setup").hidden = true;
      if ($("play")) $("play").hidden = false;
      renderGame();
      peindreBarreAmis();
    }
  }

  function magasin() {
    if (magasinProfil) return magasinProfil;
    try {
      magasinProfil = window.Profil && window.Profil.openLocal ? window.Profil.openLocal() : null;
    } catch (error) {
      magasinProfil = null;
    }
    return magasinProfil;
  }

  function dateDuJour() {
    try {
      return new Date().toISOString().slice(0, 10);
    } catch (error) {
      return "";
    }
  }

  function enregistrerProfilsFin() {
    var store = magasin();
    var rows = [];
    var i, party, result;
    nouveauxProfils = [];
    if (!store || !game.players.length) return;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    if (eliminationActif() && window.Elimination) {
      rows = window.Elimination.rangs(game.players, game.scores, game.ordreElimination);
    }
    if (equipesActif() && window.Equipes) {
      rows = window.Equipes.rangsProfil(game.players, game.scores);
    }
    party = window.Noms.partyType(game.typeId);
    try {
      result = store.enregistrerPartie({
        date: dateDuJour(),
        mode: window.Categorie && window.Categorie.actif(game.typeId)
          ? window.Categorie.modeHistorique(game.categorieId, langUi())
          : (soloActif() && window.Solo
            ? window.Solo.modeHistorique(game.niveauId, langUi())
            : (eliminationActif() && window.Elimination
              ? window.Elimination.modeHistorique(game.players, langUi())
              : (coopActif() && window.Coop
                ? window.Coop.modeHistorique(langUi())
                : (equipesActif() && window.Equipes
                  ? window.Equipes.modeHistorique(langUi())
                  : (libelleMode(party) || (game.mode || "")))))),
        categorie: window.Categorie && game.categorieId && (window.Categorie.actif(game.typeId) || soloActif())
          ? window.Categorie.libelle(game.categorieId, langUi())
          : "",
        solo: soloActif(),
        equipes: equipesActif(),
        joueurs: rows
      });
      nouveauxProfils = result && result.nouveaux ? result.nouveaux : [];
    } catch (error) {
      nouveauxProfils = [];
    }
  }

  function remplirAnnees() {
    var select = $("parties-annee-choix");
    var now = new Date().getFullYear();
    var y, opt, vide;
    if (!select) return;
    while (select.firstChild) select.removeChild(select.firstChild);
    vide = document.createElement("option");
    vide.value = "";
    vide.textContent = window.Phrases && window.Phrases.lang() === "en" ? "Year" : "Année";
    select.appendChild(vide);
    for (y = now; y >= now - 100; y--) {
      opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      select.appendChild(opt);
    }
  }

  function montrerAnnee(prenom) {
    var box = $("parties-annee");
    var label = $("parties-annee-label");
    if (!box) return;
    profilActif = prenom || profilActif;
    remplirAnnees();
    if (label) label.textContent = window.Phrases ? window.Phrases.t("birthYear") : "Année de naissance (optionnelle)";
    box.hidden = !profilActif;
  }

  function peindreParties() {
    var store = magasin();
    var liste = $("parties-liste");
    var vide = $("parties-vide");
    var detail = $("parties-detail");
    var stats = $("parties-stats");
    var hist = $("parties-historique");
    var profils, i, btn, profil, j, li, ligne;
    if ($("parties-titre")) $("parties-titre").textContent = window.Phrases ? window.Phrases.t("myGames") : "Mes parties";
    if ($("btn-effacer-donnees")) $("btn-effacer-donnees").textContent = window.Phrases ? window.Phrases.t("eraseData") : "Effacer mes données";
    if ($("parties-effacer-question")) $("parties-effacer-question").textContent = window.Phrases ? window.Phrases.t("eraseAsk") : "Effacer mes données ?";
    if ($("btn-effacer-oui")) $("btn-effacer-oui").textContent = window.Phrases ? window.Phrases.t("eraseYes") : "Oui";
    if ($("btn-effacer-non")) $("btn-effacer-non").textContent = window.Phrases ? window.Phrases.t("eraseNo") : "Non";
    if ($("btn-annee-ok")) $("btn-annee-ok").textContent = window.Phrases ? window.Phrases.t("birthYearSave") : "Enregistrer l'année";
    if ($("btn-annee-plus-tard")) $("btn-annee-plus-tard").textContent = window.Phrases ? window.Phrases.t("birthYearLater") : "Plus tard";
    if ($("btn-parties-fermer")) $("btn-parties-fermer").textContent = window.Phrases ? window.Phrases.t("backToGame") : "Retour au jeu";
    peindreDefiParties();
    if (!liste) return;
    clearNode(liste);
    profils = [];
    try { profils = store ? store.lister() : []; } catch (error) { profils = []; }
    if (vide) {
      vide.hidden = profils.length > 0;
      vide.textContent = window.Phrases ? window.Phrases.t("myGamesEmpty") : "Aucune partie enregistrée sur cet appareil.";
    }
    if (!profilActif && profils.length) profilActif = profils[0].prenom;
    if (nouveauxProfils.length && !profilActif) profilActif = nouveauxProfils[0];
    for (i = 0; i < profils.length; i++) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn" + (profils[i].prenom === profilActif ? "" : " secondary");
      btn.textContent = profils[i].prenom;
      btn.setAttribute("data-prenom", profils[i].prenom);
      btn.addEventListener("click", function (event) {
        profilActif = event.currentTarget.getAttribute("data-prenom") || "";
        peindreParties();
      });
      liste.appendChild(btn);
    }
    profil = null;
    try { profil = store && profilActif ? store.lireProfil(profilActif) : null; } catch (error) { profil = null; }
    if (detail) detail.hidden = !profil;
    if (profil && stats) {
      stats.textContent = window.Phrases && window.Phrases.statsMesParties
        ? window.Phrases.statsMesParties(profil.parties, profil.victoires, profil.meilleurScore)
        : (profil.parties + (profil.parties === 1 ? " partie" : " parties"));
    }
    var soloStats = $("parties-solo");
    if (soloStats) {
      var nClaudia = profil && typeof profil.victoiresClaudia === "number" ? profil.victoiresClaudia : 0;
      soloStats.hidden = !profil;
      if (profil) {
        soloStats.textContent = langUi() === "en"
          ? (nClaudia === 1 ? "1 win against Claudia" : nClaudia + " wins against Claudia")
          : (nClaudia === 1 ? "1 victoire contre Claudia" : nClaudia + " victoires contre Claudia");
      }
    }
    if (hist) {
      clearNode(hist);
      if (profil) {
        for (j = 0; j < profil.historique.length && j < 4; j++) {
          ligne = profil.historique[j];
          li = document.createElement("li");
          li.textContent = (ligne.date || "") + " · " + (ligne.mode || "") +
            (ligne.categorie && String(ligne.mode || "").indexOf(ligne.categorie) === -1 ? " · " + ligne.categorie : "") +
            " · " + (ligne.joueurs || []).join(", ") + " · " + ligne.points;
          hist.appendChild(li);
        }
      }
    }
    if (profil && profil.anneeNaissance == null && !anneesIgnorees[profil.prenom]) montrerAnnee(profil.prenom);
    else if ($("parties-annee")) $("parties-annee").hidden = true;
  }

  function noterAnneeEntendue(heard) {
    var box = $("parties-annee");
    var store = magasin();
    var annee;
    if (!partiesOuvertes || !box || box.hidden || !profilActif) return false;
    annee = window.Profil && window.Profil.extraireAnnee ? window.Profil.extraireAnnee(heard) : null;
    if (annee == null) return false;
    try { if (store) store.definirAnnee(profilActif, annee); } catch (error) {}
    box.hidden = true;
    peindreParties();
    return true;
  }

  function ouvrirParties() {
    partiesOuvertes = true;
    amisOuverts = false;
    pageResultat = false;
    document.body.classList.add("page-parties");
    document.body.classList.remove("page-resultat", "page-amis");
    if ($("panel-amis")) $("panel-amis").hidden = true;
    if ($("panel-parties")) $("panel-parties").hidden = false;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    if ($("btn-back-game")) $("btn-back-game").hidden = false;
    closeGameMenu();
    peindreParties();
  }

  function fermerParties() {
    partiesOuvertes = false;
    document.body.classList.remove("page-parties");
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("parties-effacer-confirm")) $("parties-effacer-confirm").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
    if ($("btn-back-game")) $("btn-back-game").hidden = currentTab !== "propos";
    renderGame();
  }

  function montrerResultatPartage(lu) {
    var texte = lu && lu.texte ? String(lu.texte).slice(0, 300) : "";
    var lienX = $("btn-resultat-x");
    var lienFb = $("btn-resultat-facebook");
    var page = window.Partage ? window.Partage.PAGE : "https://marack69.github.io/Roadtriphelper/";
    pageResultat = true;
    partiesOuvertes = false;
    document.body.classList.add("page-resultat");
    document.body.classList.remove("page-parties", "partie-terminee", "partie-en-cours");
    if ($("panel-resultat")) $("panel-resultat").hidden = false;
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    if ($("resultat-titre")) $("resultat-titre").textContent = window.Phrases ? window.Phrases.t("resultTitle") : "Résultat partagé";
    if ($("resultat-texte")) $("resultat-texte").textContent = texte;
    if ($("btn-resultat-jeu")) $("btn-resultat-jeu").textContent = window.Phrases ? window.Phrases.t("resultOpen") : "Ouvrir le jeu";
    if (lienX) {
      lienX.textContent = window.Phrases ? window.Phrases.t("shareX") : "Partager sur X";
      lienX.href = window.Partage ? window.Partage.urlX(texte, page) : "https://x.com/intent/tweet";
    }
    if (lienFb) {
      lienFb.textContent = window.Phrases ? window.Phrases.t("shareFacebook") : "Partager sur Facebook";
      lienFb.href = window.Partage ? window.Partage.urlFacebook(page) : "https://www.facebook.com/sharer/sharer.php";
    }
  }

  function lirePageResultat() {
    if (!window.Partage || !window.Partage.lireHash) return null;
    try {
      return window.Partage.lireHash(location.hash || "");
    } catch (error) {
      return null;
    }
  }

  function appliquerHash() {
    var defiLu = lirePageDefiAmi();
    var lu;
    if (defiLu && defiLu.present) {
      if (defiLu.ok) {
        montrerAccueilDefiAmi(defiLu.charge);
        return true;
      }
      ignorerDefiAmiInvalide();
      return true;
    }
    lu = lirePageResultat();
    if (lu) {
      montrerResultatPartage(lu);
      return true;
    }
    if (pageDefiAmi) {
      cacherAccueilDefiAmi();
      renderGame();
    }
    if (pageResultat) {
      pageResultat = false;
      document.body.classList.remove("page-resultat");
      if ($("panel-resultat")) $("panel-resultat").hidden = true;
      if ($("panel-jeu")) $("panel-jeu").hidden = false;
      renderGame();
    }
    return false;
  }

  function renderBillboard() {
    var track = $("billboard-track");
    var slides, i, item, slot, img, copy, line, points;
    if (!track || !window.Noms.playSurface) return;
    slides = window.Noms.billboardWindow(game.history, billboardIndex);
    clearNode(track);
    track.classList.remove("billboard-in");
    if (!slides.length) {
      line = document.createElement("p");
      line.className = "billboard-line";
      line.textContent = "En attente d'un nom";
      track.appendChild(line);
      return;
    }
    void track.offsetWidth;
    track.classList.add("billboard-in");
    for (i = 0; i < slides.length; i++) {
      item = slides[i];
      slot = document.createElement("div");
      slot.className = "billboard-slot";
      if (item.image) {
        img = document.createElement("img");
        img.className = "billboard-photo";
        img.alt = "";
        img.src = item.image;
        img.addEventListener("error", function () {
          if (this.parentNode) this.parentNode.removeChild(this);
        });
        slot.appendChild(img);
      }
      copy = document.createElement("div");
      copy.className = "billboard-copy";
      line = document.createElement("p");
      line.className = "billboard-line";
      line.textContent = window.Noms.billboardLine(item);
      points = document.createElement("p");
      points.className = "billboard-points";
      points.textContent = window.Noms.formatPoints(item.points || 0) + (item.doubled ? " ×2" : "");
      if (item.doubled) slot.className += " is-double";
      copy.appendChild(line);
      copy.appendChild(points);
      slot.appendChild(copy);
      track.appendChild(slot);
    }
  }

  function armBillboard() {
    if (billboardTimer) clearInterval(billboardTimer);
    billboardTimer = setInterval(function () {
      if (!game.history || game.history.length < 3) return;
      billboardIndex = (billboardIndex + 1) % game.history.length;
      renderBillboard();
    }, 7000);
  }

  function renderTurn() {
    var party = window.Noms.partyType(game.typeId);
    $("mode-label").textContent = party ? libelleMode(party) : "Mode " + modeTitle(game.mode);
    if ($("scores-hint")) {
      if (defiActif()) {
        $("scores-hint").textContent = window.Phrases
          ? window.Phrases.t("dailyHint")
          : "Dix noms à partir de la lettre du jour. Moins 2 points par nom refusé ou par passe. Fin après 10 noms ou 3 erreurs.";
      } else if (window.Chrono && window.Chrono.actif(game.typeId)) {
        $("scores-hint").textContent = window.Phrases && window.Phrases.lang() === "en"
          ? "Scrabble points, plus 2 if you answer in under 5 seconds. Time's up: 0 points, same letter."
          : "Points Scrabble, plus 2 si tu réponds en moins de 5 s. Temps écoulé : 0 point, la lettre ne change pas.";
      } else if (window.Categorie && window.Categorie.actif(game.typeId)) {
        $("scores-hint").textContent = langUi() === "en"
          ? "Usual points, plus 3 for an uncommon name. A name outside the category is refused, same letter."
          : "Points habituels, plus 3 pour un nom peu courant. Un nom hors catégorie est refusé, la lettre ne change pas.";
      } else if (soloActif()) {
        $("scores-hint").textContent = langUi() === "en"
          ? "Usual points. Claudia answers from the local list. Two passes, or ten turns each, end the game."
          : "Points habituels. Claudia répond avec la liste locale. Deux passes, ou dix tours chacun, terminent la partie.";
      } else if (eliminationActif() && window.Elimination) {
        $("scores-hint").textContent = window.Elimination.hint(game.players, langUi());
      } else if (coopActif() && window.Coop) {
        $("scores-hint").textContent = window.Coop.hint(game.objectifCoop, window.Coop.objectifPour(game.players, game.objectifCoop), langUi());
      } else if (equipesActif() && window.Equipes) {
        $("scores-hint").textContent = window.Equipes.hint(langUi());
      } else if (vraiFauxActif() && window.VraiFaux) {
        $("scores-hint").textContent = window.VraiFaux.hint(langUi());
      } else {
        $("scores-hint").textContent = window.Phrases && window.Phrases.lang() === "en"
          ? "A name scores the Scrabble sum of its letters. Same first letter for first and last name doubles the points. A name counts once."
          : "Un nom vaut la somme Scrabble de ses lettres. Si le prénom et le nom commencent par la même lettre, les points sont doublés. Un nom ne compte qu'une fois.";
      }
    }
    peindreChrono();
    peindreDefi();
    peindreCategorie();
    peindreSolo();
    peindreCoop();
    peindreEquipes();
    peindreVraiFaux();
    peindreSens();
    if (game.finished && !game.started) {
      $("turn-name").textContent = "Partie terminée";
      $("next-name").textContent = "";
      $("letter").textContent = "—";
      $("letter-caption").textContent = "Classement";
      $("letter-why").textContent = "";
      updateTitle();
      return;
    }
    if (!game.started || !game.players.length) {
      updateTitle();
      return;
    }
    var player = game.players[game.turn];
    var following = suivantEnJeu();
    $("turn-name").textContent = player ? player.name : "—";
    if (eliminationActif() && window.Elimination && window.Elimination.survie(game.players)) {
      $("next-name").textContent = langUi() === "en" ? "Survival: how many names before you get stuck." : "Survie : combien de noms avant de bloquer.";
    } else if (game.players.length < 2) $("next-name").textContent = "Un seul joueur : le tour reste ici.";
    else $("next-name").textContent = following ? "Ensuite : " + following.name : "";
    if (!game.required) {
      $("letter").textContent = "—";
      $("letter-caption").textContent = "Première manche";
      $("letter-why").textContent = "N'importe quel prénom. La lettre du suivant viendra de ce nom.";
    } else {
      var letterNode = $("letter");
      if (letterNode.getAttribute("data-letter") !== game.required) {
        letterNode.setAttribute("data-letter", game.required);
        letterNode.classList.remove("letter-pop");
        void letterNode.offsetWidth;
        letterNode.classList.add("letter-pop");
      }
      letterNode.textContent = game.required;
      $("letter-caption").textContent = "Prochain prénom en";
      if (game.last && game.last.kind === "mononyme") {
        $("letter-why").textContent = "Dernière lettre de « " + game.last.source + " ».";
      } else if (game.last) {
        $("letter-why").textContent = "À cause de « " + game.last.source + " ».";
      } else {
        $("letter-why").textContent = "";
      }
    }
    updateTitle();
  }

  function renderGame() {
    if (pageDefiAmi) {
      peindreAccueilDefiAmi();
      return;
    }
    if (pageResultat) {
      appliquerHash();
      return;
    }
    if (partiesOuvertes) {
      peindreParties();
      return;
    }
    if (amisOuverts) {
      return;
    }
    peindreBoutonPartie();
    var started = !!game.started;
    var finished = !!game.finished && !started;
    $("setup").hidden = started || finished || roomRole === "guest" || pendingJoin || !setup;
    $("play").hidden = !(started || finished);
    document.body.classList.toggle("partie-en-cours", started);
    document.body.classList.toggle("partie-terminee", finished);
    document.body.classList.toggle("setup-en-cours", !!(setup && !started && !finished));
    document.body.classList.toggle("contre-montre", !!(window.Chrono && window.Chrono.actif(game.typeId) && (started || finished)));
    document.body.classList.toggle("defi-jour", !!(defiActif() && (started || finished)));
    document.body.classList.toggle("categorie-imposee", !!(window.Categorie && window.Categorie.actif(game.typeId) && (started || finished)));
    document.body.classList.toggle("solo-contre-claudia", !!(soloActif() && (started || finished)));
    document.body.classList.toggle("elimination-mode", !!(eliminationActif() && (started || finished)));
    document.body.classList.toggle("coop-mode", !!(coopActif() && (started || finished)));
    document.body.classList.toggle("equipes-mode", !!(equipesActif() && (started || finished)));
    document.body.classList.toggle("vrai-faux-mode", !!(vraiFauxActif() && (started || finished)));
    document.body.classList.toggle("config-equipes", !!(setup && setup.phase === "ask-equipes"));
    document.body.classList.toggle("sens-inverse", !!(game.sensInverse && (started || finished)));
    document.body.classList.toggle("vote-en-cours", voteOuvert());
    document.body.classList.toggle("vote-invite", voteOuvert() && (roomRole === "guest" || voteApercu === "telephone"));
    document.body.classList.toggle("joueurs-nombreux", finished && game.players.length >= 4);
    if ($("btn-replay-same")) {
      $("btn-replay-same").hidden = !finished || roomRole === "guest";
      $("btn-replay-same").textContent = window.Phrases ? window.Phrases.t("replaySame") : "Rejouer";
    }
    if ($("btn-other")) {
      $("btn-other").hidden = !finished || roomRole === "guest";
      $("btn-other").textContent = window.Phrases ? window.Phrases.t("goHome") : "Accueil";
    }
    if ($("game-form")) $("game-form").hidden = finished;
    if ($("btn-listen")) $("btn-listen").hidden = finished;
    if ($("btn-replay")) $("btn-replay").hidden = finished;
    renderScores();
    renderHistory();
    renderBillboard();
    renderRanking();
    renderVote();
    renderTurn();
    renderFound();
    renderSpeaker();
    renderRoom();
    peindreBarreAmis();
    renderEnroll();
    renderVoiceBanner();
    if (roomRole === "guest") {
      if ($("setup")) $("setup").hidden = true;
      if ($("btn-invite")) $("btn-invite").hidden = true;
    }
  }

  function sanitizeHistory(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || typeof item.name !== "string" || typeof item.playerName !== "string") continue;
      out.push({
        playerId: item.playerId,
        playerName: item.playerName,
        name: item.name,
        letter: typeof item.letter === "string" ? item.letter : "",
        kind: item.kind === "mononyme" ? "mononyme" : "famille",
        source: typeof item.source === "string" ? item.source : "",
        points: typeof item.points === "number" ? item.points : 0,
        occurrence: typeof item.occurrence === "number" ? item.occurrence : 1,
        image: typeof item.image === "string" ? item.image : "",
        description: typeof item.description === "string" ? item.description : "",
        doubled: item.doubled === true,
        sitelinks: typeof item.sitelinks === "number" ? item.sitelinks : 0
      });
    }
    return out;
  }

  function restoreGame() {
    var data = readStore(GAME_KEY);
    if (!data || !Array.isArray(data.players)) return;
    var players = [];
    var seen = {};
    var maxId = 0;
    var maxPlayers = window.Noms.playerMax();
    for (var i = 0; i < data.players.length && players.length < maxPlayers; i++) {
      var item = data.players[i];
      if (!item || typeof item.name !== "string") continue;
      var name = item.name.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!name || !window.Noms.normalizeName(name)) continue;
      var id = typeof item.id === "number" ? item.id : players.length + 1;
      if (seen[id]) continue;
      seen[id] = 1;
      if (id > maxId) maxId = id;
      players.push({
        id: id,
        name: name,
        cpu: item.cpu === true || (window.Solo && name === window.Solo.NOM_CLAUDIA && data.typeId === "solo"),
        elimine: item.elimine === true,
        erreursSuite: typeof item.erreursSuite === "number" && item.erreursSuite > 0 ? Math.floor(item.erreursSuite) : 0,
        equipe: item.equipe === 1 ? 1 : 0,
        seat: item.seat === "phone" ? "phone" : (item.seat === "ami" ? "ami" : (item.seat === "car" ? "car" : undefined)),
        profilId: typeof item.profilId === "string" ? item.profilId : "",
        clientId: typeof item.clientId === "string" ? item.clientId : "",
        connected: item.connected !== false
      });
    }
    game.players = players;
    game.nextId = Math.max(maxId + 1, typeof data.nextId === "number" ? data.nextId : 1);
    if (data.mode === "strict" || data.mode === "degressif" || data.mode === "libre") applyMode(data.mode);
    game.started = data.started === true && players.length > 0;
    game.turn = typeof data.turn === "number" ? data.turn : 0;
    if (game.turn < 0 || game.turn >= players.length) game.turn = 0;
    game.required = typeof data.required === "string" && /^[A-Z]$/.test(data.required) ? data.required : null;
    game.last = data.last && typeof data.last.letter === "string" ? data.last : null;
    game.counts = data.counts && typeof data.counts === "object" ? data.counts : {};
    game.scores = data.scores && typeof data.scores === "object" ? data.scores : {};
    game.history = sanitizeHistory(data.history);
    game.typeId = typeof data.typeId === "string" ? data.typeId : "";
    game.chronoSec = window.Chrono ? window.Chrono.dureeValide(data.chronoSec) : 15;
    game.toursFaits = typeof data.toursFaits === "number" && data.toursFaits > 0 ? Math.floor(data.toursFaits) : 0;
    game.defiErreurs = typeof data.defiErreurs === "number" && data.defiErreurs > 0 ? Math.floor(data.defiErreurs) : 0;
    game.defiPasses = typeof data.defiPasses === "number" && data.defiPasses > 0 ? Math.floor(data.defiPasses) : 0;
    game.defiNumero = typeof data.defiNumero === "number" && data.defiNumero > 0 ? Math.floor(data.defiNumero) : 0;
    game.defiJour = typeof data.defiJour === "string" ? data.defiJour : "";
    game.defiLettre = typeof data.defiLettre === "string" ? data.defiLettre : "";
    game.defiCategorie = data.defiCategorie == null || data.defiCategorie === "" ? null : String(data.defiCategorie);
    game.defiRejeu = data.defiRejeu === true;
    game.defiDoitFinir = false;
    game.defiCompte = data.defiCompte === true;
    game.defiSerie = typeof data.defiSerie === "number" && data.defiSerie > 0 ? Math.floor(data.defiSerie) : 0;
    game.categorieId = typeof data.categorieId === "string" && window.Categorie && window.Categorie.valide(data.categorieId)
      ? data.categorieId
      : "";
    game.niveauId = typeof data.niveauId === "string" && window.Solo && window.Solo.niveauValide(data.niveauId)
      ? data.niveauId
      : "";
    game.soloPasses = typeof data.soloPasses === "number" && data.soloPasses > 0 ? Math.floor(data.soloPasses) : 0;
    game.soloToursJoueur = typeof data.soloToursJoueur === "number" && data.soloToursJoueur > 0 ? Math.floor(data.soloToursJoueur) : 0;
    game.soloToursClaudia = typeof data.soloToursClaudia === "number" && data.soloToursClaudia > 0 ? Math.floor(data.soloToursClaudia) : 0;
    game.ordreElimination = Array.isArray(data.ordreElimination) ? data.ordreElimination.slice() : [];
    game.elimDoitSortir = false;
    game.objectifCoop = data.objectifCoop === "noms" ? "noms" : (data.objectifCoop === "points" ? "points" : "");
    game.coopErreurs = typeof data.coopErreurs === "number" && data.coopErreurs > 0 ? Math.floor(data.coopErreurs) : 0;
    game.coopTrouves = data.coopTrouves && typeof data.coopTrouves === "object" ? data.coopTrouves : {};
    game.coopBonusDonne = data.coopBonusDonne === true;
    game.coopVictoire = data.coopVictoire === true;
    game.coopDoitFinir = false;
    game.nomsEquipes = Array.isArray(data.nomsEquipes) && data.nomsEquipes.length === 2
      ? [String(data.nomsEquipes[0] || ""), String(data.nomsEquipes[1] || "")]
      : ["", ""];
    game.derniersEquipe = window.Equipes && window.Equipes.copierEtatTour
      ? window.Equipes.copierEtatTour(data.derniersEquipe)
      : { derniers: [null, null] };
    game.sens = data.sens === -1 ? -1 : 1;
    game.sensInverse = data.sensInverse === true;
    game.vote = window.Vote ? window.Vote.lireEtat(data.vote) : null;
    game.vf = data.vf && typeof data.vf === "object" ? data.vf : (window.VraiFaux ? window.VraiFaux.etatVide() : null);
    if (data.voteApercu === "voiture" || data.voteApercu === "telephone") {
      voteApercu = data.voteApercu;
    }
    game.finished = data.finished === true && game.started !== true;
    if (!game.started && !game.finished) {
      game.history = [];
      game.counts = {};
      game.scores = {};
      game.required = null;
      game.last = null;
      game.turn = 0;
    }
  }

  function startGame() {
    if (game.players.length < 1) return;
    dernierTour = null;
    if (!game.mode) game.mode = "strict";
    game.finished = false;
    game.started = true;
    if (panneRelais) {
      panneRelais.nouvellePartie();
      if (typeof navigator !== "undefined" && navigator.onLine === false) noterRelaisKo("/valider");
      else if (panneRelais.etat().local) noterRelaisKo("/valider");
    }
    game.turn = 0;
    game.required = null;
    game.last = null;
    game.counts = {};
    game.history = [];
    game.scores = {};
    game.celebrated = {};
    game.toursFaits = 0;
    game.defiErreurs = 0;
    game.defiPasses = 0;
    game.defiDoitFinir = false;
    game.defiCompte = false;
    game.soloPasses = 0;
    game.soloToursJoueur = 0;
    game.soloToursClaudia = 0;
    game.ordreElimination = [];
    game.elimDoitSortir = false;
    game.coopErreurs = 0;
    game.coopTrouves = {};
    game.coopBonusDonne = false;
    game.coopVictoire = false;
    game.coopDoitFinir = false;
    game.derniersEquipe = window.Equipes ? window.Equipes.etatTourVide() : { derniers: [null, null] };
    game.sens = 1;
    game.sensInverse = sensInverseOn();
    game.vote = window.Vote ? window.Vote.etatVide() : null;
    game.vf = window.VraiFaux ? window.VraiFaux.etatVide() : null;
    guestVote = "";
    if (equipesActif() && window.Equipes) {
      game.turn = window.Equipes.premierIndex(game.players, 1);
    }
    if (soloTimer) {
      clearTimeout(soloTimer);
      soloTimer = 0;
    }
    if (defiActif()) {
      var defiStart = defiDuJour();
      var etatDefi = lireEtatDefi();
      game.defiNumero = defiStart ? defiStart.numero : 1;
      game.defiJour = defiStart ? defiStart.jour : "";
      game.defiLettre = defiStart ? defiStart.lettre : "A";
      game.defiCategorie = defiStart ? defiStart.categorie : null;
      game.required = game.defiLettre;
      if (defiAmiPartie && defiAmiPartie.l) {
        game.defiLettre = defiAmiPartie.l;
        game.required = defiAmiPartie.l;
      }
      game.defiRejeu = !!(window.Defi && window.Defi.dejaCompte(etatDefi, game.defiJour));
      game.defiSerie = window.Defi && window.Defi.serieAffichee ? window.Defi.serieAffichee(etatDefi, game.defiJour) : 0;
    } else {
      game.defiNumero = 0;
      game.defiJour = "";
      game.defiLettre = "";
      game.defiCategorie = null;
      game.defiRejeu = false;
      game.defiSerie = 0;
    }
    if (!(window.Categorie && window.Categorie.actif(game.typeId)) && !soloActif()) game.categorieId = "";
    if (!soloActif()) game.niveauId = "";
    if (window.Categorie && window.Categorie.actif(game.typeId)) chargerCategories();
    if (soloActif()) {
      chargerSons();
      if (game.categorieId) chargerCategories();
    }
    cacherConfirmCategorie();
    if (!game.chronoSec) game.chronoSec = 15;
    if (eliminationActif()) game.chronoSec = window.Elimination ? window.Elimination.DUREE : 15;
    if (!coopActif()) game.objectifCoop = game.objectifCoop || "";
    if (vraiFauxActif()) chargerSons();
    appliquerLettreDefiAmi();
    for (var ei = 0; ei < game.players.length; ei++) {
      game.players[ei].elimine = false;
      game.players[ei].erreursSuite = 0;
    }
    arreterChrono();
    chronoEtat = null;
    chronoGeleMs = null;
    for (var i = 0; i < game.players.length; i++) game.scores[game.players[i].id] = 0;
    setSetupMsg("");
    setGameMsg("", "");
    saveGame();
    renderGame();
    peindreBarreAmis();
    if ($("celebrity")) $("celebrity").value = "";
    showTranscript("", false);
    personToken += 1;
    speakerIndex = null;
    clearWho();
    hidePerson();
    portraitHere = false;
    playPortraitClip("arrivee", true, afterArrivalOrDelay(function () {
      portraitHere = true;
      if (!game.started) return;
      if (defiActif()) {
        var dit = window.Defi.annonce({
          numero: game.defiNumero,
          lettre: game.defiLettre || game.required
        }, window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr");
        if (game.defiRejeu) {
          dit += " " + (window.Phrases ? window.Phrases.t("dailyReplay") : "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.");
        }
        setBubble(dit);
        speak(dit, function () {
          if (game.started) announceTurn();
        }, "defi-annonce");
        return;
      }
      if (coopActif() && window.Coop) {
        var ditCoop = window.Coop.annonceDebut(game.objectifCoop, window.Coop.objectifPour(game.players, game.objectifCoop), langUi());
        setBubble(ditCoop);
        speak(ditCoop, function () {
          if (game.started) announceTurn();
        }, "coop-annonce");
        return;
      }
      if (equipesActif() && window.Equipes) {
        var ditEq = langUi() === "en" ? "Team mode. Turns alternate." : "Mode équipes. Les tours alternent.";
        setBubble(ditEq);
        speak(ditEq, function () {
          if (game.started) announceTurn();
        }, "equipes-annonce");
        return;
      }
      if (vraiFauxActif()) {
        chargerSons().then(function () {
          if (!game.started) return;
          preparerQuestionVf();
          announceTurn();
        });
        return;
      }
      announceTurn();
    }));
  }

  function firstToken(name) {
    var tokens = window.Noms.tokenize(name);
    return tokens.length ? tokens[0] : name;
  }

  function carillon() {
    if (!portraitSound) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = audioCtxUnlock;
    if (!ctx) {
      ctx = new AC();
      audioCtxUnlock = ctx;
    }
    if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    var maintenant = ctx.currentTime;
    var notes = [880, 1174, 1568];
    var i, osc, gain;
    for (i = 0; i < notes.length; i++) {
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = notes[i];
      gain.gain.setValueAtTime(0.0001, maintenant);
      gain.gain.exponentialRampToValueAtTime(0.05, maintenant + 0.02 + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, maintenant + 0.4 + i * 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(maintenant + i * 0.07);
      osc.stop(maintenant + 0.5 + i * 0.07);
    }
  }

  function animerDouble(nom) {
    var plan = window.Claudia && window.Claudia.planDouble ? window.Claudia.planDouble({
      reduit: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
      son: portraitSound
    }) : { animer: true, son: portraitSound, duree: 2000, bloque: false };
    debug("doublé · animation début · " + nom);
    if (!plan.animer) {
      debug("doublé · animation fin · " + nom);
      return;
    }
    var cadre = $("found-frame") || document.querySelector(".cadre");
    if (cadre) {
      cadre.classList.remove("double-glow");
      void cadre.offsetWidth;
      cadre.classList.add("double-glow");
    }
    var host = document.querySelector(".claudia-hero");
    var i, star;
    if (host) {
      for (i = 0; i < 8; i++) {
        star = document.createElement("span");
        star.className = "spark spark-gold spark-double";
        star.style.left = (12 + i * 10) + "%";
        host.appendChild(star);
      }
    }
    if (plan.son) {
      try { carillon(); } catch (error) {}
    }
    setTimeout(function () {
      if (cadre) cadre.classList.remove("double-glow");
      if (host) {
        var nodes = host.querySelectorAll(".spark-double");
        var n;
        for (n = 0; n < nodes.length; n++) {
          if (nodes[n].parentNode) nodes[n].parentNode.removeChild(nodes[n]);
        }
      }
      debug("doublé · animation fin · " + nom);
    }, plan.duree || 2000);
  }

  function celebrateDouble() {
    var board = $("billboard");
    if (board) {
      board.classList.remove("is-double");
      void board.offsetWidth;
      board.classList.add("is-double");
    }
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    celebrate();
    var host = document.querySelector(".claudia-hero");
    if (!host) return;
    var nodes = host.querySelectorAll(".spark");
    var n;
    for (n = 0; n < nodes.length; n++) nodes[n].className = "spark spark-gold";
  }

  function celebrate() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var host = document.querySelector(".claudia-hero");
    if (!host) return;
    var i, star;
    for (i = 0; i < 7; i++) {
      star = document.createElement("span");
      star.className = "spark";
      star.style.left = (18 + i * 10) + "%";
      host.appendChild(star);
    }
    setTimeout(function () {
      var nodes = host.querySelectorAll(".spark");
      var n;
      for (n = 0; n < nodes.length; n++) {
        if (nodes[n].parentNode) nodes[n].parentNode.removeChild(nodes[n]);
      }
    }, window.Config && window.Config.DELAIS ? window.Config.DELAIS.animationMs : 420);
  }

  function refuserLettre() {
    var phrase = window.Claudia && window.Claudia.refusLettre
      ? window.Claudia.refusLettre(game.required || "")
      : "Pas celui-là, un nom en " + (game.required || "") + " !";
    debug("lettre · refus · " + (game.required || ""));
    setGameMsg(phrase, "bad");
    noterErreurDefi();
    noterErreurElimination();
    noterErreurCoop();
    retryTurn(phrase);
  }

  function lettreRefusee(nom) {
    var propre = window.Noms && window.Noms.extractSpokenName
      ? (window.Noms.extractSpokenName(nom) || (window.Noms.nomDit ? window.Noms.nomDit(nom) : ""))
      : String(nom || "");
    if (!game.required || !propre) return false;
    if (!window.Noms.firstNameLetter(propre)) return false;
    if (window.Noms.firstNameMatches(propre, game.required)) return false;
    if (String(propre).replace(/\s+/g, " ").trim().indexOf(" ") === -1) return false;
    return true;
  }

  function direRefus(plan) {
    var phrase;
    if (plan && plan.raison === "pas un nom") {
      if (game.required) {
        phrase = window.Phrases
          ? window.Phrases.t("pasDeNom", { lettre: game.required })
          : "Je n'ai pas compris de nom, un nom en " + game.required + " !";
      } else {
        phrase = window.Phrases
          ? window.Phrases.t("pasDeNomLibre")
          : "Je n'ai pas compris de nom, un nom !";
      }
      debug("nom · pas compris · " + (game.required || ""));
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    if (plan && plan.raison === "lettre") {
      refuserLettre();
      return;
    }
    if (plan && plan.raison === "deja") {
      phrase = window.Phrases
        ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" })
        : "Déjà dit.";
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    if (plan && plan.raison === "inconnu" && plan.forme === "nom") {
      phrase = window.Phrases
        ? window.Phrases.t("nomInconnu")
        : "Je ne connais pas ce nom, essaie un autre.";
      debug("nom · inconnu · " + (plan.nom || ""));
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      setGameMsg(phrase, "bad");
      retryTurn(phrase);
      return;
    }
    refuserNom();
  }

  function repliValidation(raw) {
    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: raw,
      lettre: game.required || "",
      counts: game.counts,
      erreur: "timeout",
      noms: window.Noms
    }) : { action: "refuser", raison: "inconnu" };
    direRefus(plan);
  }

  function outilsSon() {
    return { Noms: window.Noms, Voix: window.Voix };
  }

  function modeRecherche() {
    try {
      if (localStorage.getItem("rth-recherche-mode") === "essentiel") return "essentiel";
    } catch (error) {}
    return "pro";
  }

  function modeValidation() {
    if (panneRelais && panneRelais.validationLocale(typeof navigator !== "undefined" ? navigator : null)) {
      return "essentiel";
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "essentiel";
    return modeRecherche();
  }

  function enregistrerHorsLigne() {
    try {
      if (!navigator.serviceWorker) return;
      var https = location.protocol === "https:";
      var local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
      if (!https && !local) return;
      navigator.serviceWorker.register("sw.js").then(function () {}, function () {});
    } catch (error) { /* le jeu continue sans cache hors ligne */ }
  }

  function textePanneRelais() {
    if (window.Phrases && window.Phrases.t) return window.Phrases.t("relaisPanne");
    if (panneRelais) return panneRelais.message();
    return "Connexion perdue : je vérifie les noms avec la liste de l'auto.";
  }

  function montrerPanneRelais(visible) {
    var node = $("relais-panne");
    if (!node) return;
    if (!visible) {
      node.hidden = true;
      node.textContent = "";
      document.body.classList.remove("relais-panne");
      return;
    }
    node.hidden = false;
    node.textContent = textePanneRelais();
    document.body.classList.add("relais-panne");
  }

  function direSynthesePanne(texte) {
    if (!texte) return;
    try {
      if (window.speechSynthesis && typeof SpeechSynthesisUtterance === "function") {
        var utter = new SpeechSynthesisUtterance(texte);
        utter.lang = window.Phrases ? window.Phrases.speechCode() : "fr-CA";
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch (error) {}
    speak(texte, function () {}, "panne-relais");
  }

  function noterRelaisOk() {
    if (!panneRelais) return;
    panneRelais.noterSucces();
    montrerPanneRelais(false);
  }

  function noterRelaisKo(path) {
    if (!panneRelais) return;
    if (window.PanneRelais && window.PanneRelais.estJournal(path)) return;
    var plan = panneRelais.noterEchec({ path: path || "/valider" });
    if (plan.annoncer) {
      montrerPanneRelais(true);
      direSynthesePanne(plan.message);
    } else if (plan.local && game && game.started) {
      montrerPanneRelais(true);
    }
    debug("relais · panne · " + (path || "") + " · validation locale");
  }

  function sonderRelais() {
    if (!relaisClient || !relaisClient.lireNoms) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    relaisClient.lireNoms().then(function () {
      noterRelaisOk();
    }, function () {});
  }

  function peindreRecherche() {
    var select = $("recherche-mode");
    if (!select) return;
    select.value = modeRecherche();
  }

  function chargerSons() {
    if (sonsIndex) return Promise.resolve(sonsIndex);
    if (sonsChargement) return sonsChargement;
    if (!window.Sons || typeof window.fetch !== "function") {
      sonsIndex = window.Sons ? window.Sons.preparer([], outilsSon()) : null;
      return Promise.resolve(sonsIndex);
    }
    var url = window.Version && window.Version.asset ? window.Version.asset("data/celebrites.json") : "data/celebrites.json";
    sonsChargement = window.fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("liste");
      return res.json();
    }).then(function (data) {
      var ic, ia;
      if (window.Noms && window.Noms.rememberName && Array.isArray(data)) {
        for (ic = 0; ic < data.length; ic++) {
          if (!data[ic] || !data[ic].nom) continue;
          window.Noms.rememberName(data[ic].nom);
          if (Array.isArray(data[ic].alias)) {
            for (ia = 0; ia < data[ic].alias.length; ia++) window.Noms.rememberName(data[ic].alias[ia]);
          }
        }
      }
      sonsIndex = window.Sons.preparer(data, outilsSon());
      debug("son · liste · " + (sonsIndex && sonsIndex.items ? sonsIndex.items.length : 0));
      return sonsIndex;
    }, function () {
      sonsIndex = window.Sons.preparer([], outilsSon());
      debug("son · liste · indisponible");
      return sonsIndex;
    });
    return sonsChargement;
  }

  function wikiSur(demande, person) {
    if (!person || !person.ok || person.source === "choix" || !person.name || !window.Personnes || !window.Noms) return false;
    if (game.required && !window.Noms.firstNameMatches(person.name, game.required)) return false;
    if (window.Noms.alreadySaid(game.counts, person.name)) return false;
    var norm = function (n) { return window.Noms.normalizeName(n); };
    return window.Personnes.namesMatch(demande, person.name, norm) || window.Personnes.nomsProches(demande, person.name);
  }

  function accepterSon(nom, description) {
    var info = window.Noms.chainInfo(nom);
    if (!info) {
      refuserNom();
      return;
    }
    var person = {
      ok: true,
      source: "son",
      name: nom,
      description: description || "",
      image: "",
      sitelinks: 0,
      query: nom
    };
    debug("son · accepté · " + nom);
    setClaudia("content");
    if (proposerNom(nom, info, person, scoringPlayer()) && window.Personnes) {
      window.Personnes.illustrate(nom, personOptions(personToken));
    }
  }

  function trancherNom(raw, suite) {
    if (!window.Sons || !window.Noms) { suite({ grok: true }); return; }
    if (window.Noms.precedeDeHey && window.Noms.precedeDeHey(raw)) { suite({ grok: true }); return; }
    if (window.Sons.estVide(raw, { Noms: window.Noms, Voix: window.Voix, lettre: game.required || "" })) {
      direRefus({ action: "refuser", raison: "pas un nom" });
      return;
    }
    var token = personToken;
    var tour = tourJeton;
    var mode = modeValidation();
    var clos = false;
    function vivant() {
      return token === personToken && tour === tourJeton && game.started;
    }
    function gagner(fn) {
      if (clos || !vivant()) return;
      clos = true;
      fn();
    }
    chargerSons().then(function (index) {
      if (!vivant()) return;
      var demande = window.Noms.extractSpokenName(raw) || raw;
      var wiki = null;
      window.Sons.resoudre({
        index: index,
        phrase: raw,
        lettre: game.required || "",
        counts: game.counts,
        mode: mode,
        Noms: window.Noms,
        Voix: window.Voix,
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        lectures: dernieresLectures,
        delai: 3000,
        valider: function (corps) {
          var suivi = suiviValider;
          var reprise = window.Voix && window.Voix.planRepriseValider ? window.Voix.planRepriseValider({
            nom: cleSuiviValider(corps && corps.nom ? corps.nom : raw),
            suiviNom: suivi && suivi.nom,
            jeton: suivi && suivi.tour,
            avant: tour,
            courant: tourJeton,
            fini: !!(suivi && suivi.fini),
            enCours: !!(suivi && suivi.promesse && !suivi.fini)
          }) : { action: "appeler" };
          if (reprise.action === "reutiliser" && suivi && suivi.promesse) {
            debug("son · valider repris");
            return suivi.promesse;
          }
          if (modeValidation() === "essentiel" || Date.now() < grokFroidJusqua || !relaisClient || !relaisClient.valider) {
            if (modeValidation() === "essentiel") sonderRelais();
            return Promise.reject({ erreur: "froid" });
          }
          setVoiceState("cherche");
          stopListening();
          var depuis = Date.now();
          debug("son · candidats · " + (corps.alternatives || []).join(" | "));
          return relaisClient.valider(corps, 3000).then(function (data) {
            grokEchecs = 0;
            noterRelaisOk();
            debug("son · pro · " + (Date.now() - depuis) + " ms · " + (data && data.nom_officiel ? data.nom_officiel : "inconnu"));
            return data;
          }, function (error) {
            grokEchecs += 1;
            if (grokEchecs >= 2) grokFroidJusqua = Date.now() + 60000;
            noterRelaisKo("/valider");
            debug("son · pro · " + (Date.now() - depuis) + " ms · erreur");
            return Promise.reject(error);
          });
        }
      }).then(function (decision) {
        if (!vivant()) return;
        if (suiviValider && suiviValider.applique && suiviValider.tour === tourJeton && suiviValider.jeton === personToken) return;
        debug("son · " + mode + " · " + (decision.action || "") + " · " + (decision.nom || decision.raison || ""));
        if (decision.repli === "essentiel" && mode === "pro") {
          noterRelaisKo("/valider");
          window.Sons.resoudre({
            index: index,
            phrase: raw,
            lettre: game.required || "",
            counts: game.counts,
            mode: "essentiel",
            Noms: window.Noms,
            Voix: window.Voix,
            langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
            lectures: dernieresLectures
          }).then(function (local) {
            if (!vivant()) return;
            if (local.action === "accepter" && local.nom) {
              gagner(function () { accepterSon(local.nom, local.description); });
              return;
            }
            suite({ grok: false });
          }, function () { suite({ grok: false }); });
          return;
        }
        if (decision.action === "aucun" || decision.raison === "vide" || decision.raison === "son faible") {
          gagner(function () { direRefus({ action: "refuser", raison: "pas un nom" }); });
          return;
        }
        if (decision.action === "accepter" && decision.nom) {
          gagner(function () { accepterSon(decision.nom, decision.description); });
          return;
        }
        if (clos) return;
        if (window.Noms.pasUnNom && window.Noms.pasUnNom(raw)) {
          gagner(function () { direRefus({ action: "refuser", raison: "pas un nom" }); });
          return;
        }
        if (mode === "pro" && decision.action === "refuser") {
          gagner(function () {
            avancerTour("refus");
            if (decision.raison === "lettre") direRefus({ action: "refuser", raison: "lettre", nom: decision.nom });
            else if (decision.raison === "deja") direRefus({ action: "refuser", raison: "deja", nom: decision.nom });
            else direRefus({ action: "refuser", raison: "inconnu", forme: "nom", nom: decision.nom || demande });
          });
          return;
        }
        var suiteLocale = function () { gagner(function () { suite({ grok: false }); }); };
        if (!wiki) { suiteLocale(); return; }
        wiki.then(function (person) {
          if (!vivant() || clos) return;
          if (wikiSur(demande, person)) {
            gagner(function () {
              var info = window.Noms.chainInfo(person.name);
              if (!info) { suite({ grok: false }); return; }
              setClaudia("content");
              proposerNom(person.name, info, person, scoringPlayer());
            });
            return;
          }
          suiteLocale();
        }, suiteLocale);
      }, function () {
        if (!clos && vivant() && !(suiviValider && suiviValider.applique)) suite({ grok: false });
      });
    }, function () { suite({ grok: mode !== "essentiel" }); });
  }

  function cleSuiviValider(nom) {
    var extrait = window.Noms && window.Noms.extractSpokenName ? (window.Noms.extractSpokenName(nom) || nom) : nom;
    if (window.Noms && window.Noms.normalizeName) return window.Noms.normalizeName(extrait || nom);
    return String(extrait || nom || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function reutiliserValider(raw, info, player, repli, jetonAvant) {
    var suivi = suiviValider;
    if (!suivi || !window.Voix || !window.Voix.planRepriseValider) return false;
    var plan = window.Voix.planRepriseValider({
      nom: cleSuiviValider(raw),
      suiviNom: suivi.nom,
      jeton: suivi.jeton,
      avant: jetonAvant,
      courant: personToken,
      fini: !!suivi.fini,
      enCours: !suivi.fini && !!suivi.promesse
    });
    if (plan.action !== "reutiliser") return false;
    var jetonAppliquer = personToken;
    function appliquerData(data) {
      if (jetonAppliquer !== personToken || !game.started) return;
      if (!data) {
        if (repli) repli();
        return;
      }
      var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
      ecrireCacheGrok(raw, { decision: decision }, decision.action === "accepter");
      debug("validation · reprise · " + raw);
      appliquerDecisionGrok(raw, info, player, jetonAppliquer, decision, 0, repli);
    }
    if (suivi.fini) {
      if (suivi.erreur) {
        if (repli) repli();
      } else appliquerData(suivi.data);
    } else {
      suivi.promesse.then(appliquerData, function () { if (repli) repli(); });
    }
    return true;
  }

  function refuserAvecGrok(raw) {
    var jetonAvant = personToken;
    trancherNom(raw, function (opts) {
      if (opts && opts.grok) {
        var extrait = window.Noms.extractSpokenName(raw) || raw;
        var info = window.Noms.chainInfo(extrait);
        if (reutiliserValider(raw, info, scoringPlayer(), function () { repliValidation(raw); }, jetonAvant)) return;
        personToken += 1;
        validerParGrok(raw, info, scoringPlayer(), personToken, function () { repliValidation(raw); });
        return;
      }
      repliValidation(raw);
    });
  }

  function retryTurn(sentence) {
    if (portraitHere) playPortraitClip("refus", true, null);
    setClaudia("decu");
    var hero = document.querySelector(".claudia-hero");
    if (hero) {
      hero.classList.remove("is-shake");
      void hero.offsetWidth;
      hero.classList.add("is-shake");
    }
    pauseChrono();
    speak(sentence, function () {
      if (game.defiDoitFinir) {
        game.defiDoitFinir = false;
        endGame();
        return;
      }
      if (game.elimDoitSortir) {
        game.elimDoitSortir = false;
        sortirJoueur("erreur");
        return;
      }
      if (game.coopDoitFinir) {
        game.coopDoitFinir = false;
        endGame();
        return;
      }
      if (game.started) listenTurn();
    }, "refus");
  }

  function commitCelebrity(raw, fromKeyboard, suivi) {
    if (!game.started || !game.players.length) return;
    if (window.Voix && window.Voix.budget) {
      var coup = window.Voix.budget(appelsRecherche, "commitCelebrity", Date.now(), 6);
      appelsRecherche = coup.memoire;
      if (coup.bloque) {
        if (coup.detectee) debug("boucle détectée · commitCelebrity");
        hideSearch();
        retryTurn("Répète, s'il te plaît.");
        return;
      }
    }
    if (rejectEcho(raw)) return;
    if (!raw) {
      setGameMsg("Écris un nom complet. Par exemple : Céline Dion.", "bad");
      retryTurn("Un nom complet.");
      return;
    }
    var cleaned = window.Noms.extractSpokenName(raw) || raw;
    suivi = suivi || {};
    var origine = suivi.origine || cleaned;
    var elargiFait = !!suivi.elargiFait;
    if (!suivi.sonFait) {
      trancherNom(raw, function (opts) {
        commitCelebrity(raw, fromKeyboard, {
          origine: origine,
          elargiFait: elargiFait,
          sonFait: true,
          sansGrok: !(opts && opts.grok)
        });
      });
      return;
    }
    var info = window.Noms.chainInfo(cleaned);
    var initial = window.Noms.firstNameLetter(cleaned);
    if (!info || !initial) {
      setGameMsg("Je ne trouve pas de lettre dans ce nom. Essaie Marc Messier.", "bad");
      if ($("celebrity")) $("celebrity").value = raw;
      retryTurn("Pas de lettre.");
      return;
    }
    var planNom = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: raw,
      lettre: game.required || "",
      counts: game.counts,
      noms: window.Noms
    }) : null;
    if (planNom && planNom.action === "valider") {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      if (!suivi.sansGrok) {
        var extraitGrok = window.Noms.extractSpokenName(raw) || raw;
        personToken += 1;
        validerParGrok(raw, window.Noms.chainInfo(extraitGrok), scoringPlayer(), personToken, function () { repliValidation(raw); });
      } else {
        repliValidation(raw);
      }
      return;
    }
    if (planNom && planNom.action === "refuser" && (planNom.raison === "lettre" || planNom.raison === "pas un nom")) {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      direRefus(planNom);
      return;
    }
    if (lettreRefusee(cleaned)) {
      if ($("celebrity")) $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      refuserLettre();
      return;
    }
    var key = window.Noms.normalizeName(cleaned);
    if (window.Noms.alreadySaid(game.counts, cleaned)) {
      setGameMsg("« " + cleaned + " » a déjà été dit.", "bad");
      if ($("celebrity")) $("celebrity").value = "";
      showTranscript(cleaned, false);
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      retryTurn(window.Phrases ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" }) : "Déjà dit, " + (scoringPlayer() ? scoringPlayer().name : "toi") + ".");
      return;
    }
    personToken += 1;
    var token = personToken;
    var player = scoringPlayer();
    var chercheDepuis = Date.now();
    var opts = personOptions(token);
    function finishPerson(person) {
      if (token !== personToken || !game.started) return;
      debug("comprehension · recherche · " + cleaned + " · " + (Date.now() - chercheDepuis) + " ms · " + (person && person.ok ? "trouvé" : "introuvable") + " · " + (person && person.source ? person.source : ""));
      hideSearch();
      var longer = answerState && answerState.text ? answerState.text : "";
      var variante = "";
      if (!opts.varianteFaite && window.Voix && window.Voix.variantes) {
        var vars = window.Voix.variantes(cleaned, { lettre: game.required });
        var vi;
        for (vi = 0; vi < vars.length; vi++) {
          if (vars[vi].score >= 0.7 && window.Noms.normalizeName(vars[vi].texte) !== key) {
            variante = vars[vi].texte;
            break;
          }
        }
      }
      var plan = window.Voix && window.Voix.planRecherche ? window.Voix.planRecherche({
        origine: origine,
        cleaned: cleaned,
        longer: longer,
        elargiFait: elargiFait,
        varianteFaite: !!opts.varianteFaite,
        personOk: !!(person && person.ok),
        source: person && person.source ? person.source : "",
        variante: variante
      }) : { action: person && person.ok ? "accepter" : "ajouter" };
      if (plan.action === "elargir") {
        debug("recherche élargie · " + plan.suivant);
        commitCelebrity(plan.suivant, false, { origine: origine, elargiFait: true });
        return;
      }
      hideSearch();
      if (person && person.source === "choix" && person.choices && person.choices.length) {
        refuserNom();
        return;
      }
      if (plan.action === "variante" && window.Personnes) {
        opts.varianteFaite = true;
        debug("comprehension · variantes · " + cleaned + " | " + plan.suivant + " (0.72)");
        cleaned = plan.suivant;
        key = window.Noms.normalizeName(cleaned);
        info = window.Noms.chainInfo(cleaned) || info;
        window.Personnes.lookup(cleaned, opts).then(finishPerson, function () {
          finishPerson({ ok: false, source: "offline" });
        });
        return;
      }
      if (!person || !person.ok) {
        hidePerson();
        var pose = origine || cleaned;
        var poseInfo = window.Noms.chainInfo(pose) || info;
        if (person && (person.source === "miss" || person.source === "offline")) {
          if (suivi.sansGrok) {
            refuserNom();
            return;
          }
          validerParGrok(pose, poseInfo, player, token);
          return;
        }
        refuserNom();
        return;
      }
      var played = window.Noms.preserveSpoken(cleaned, cleaned);
      var playedInfo = info;
      if (person.name && window.Noms.normalizeName(person.name) === key) {
        var renamed = window.Noms.chainInfo(person.name);
        if (renamed) {
          played = window.Noms.preserveSpoken(cleaned, person.name);
          playedInfo = window.Noms.chainInfo(played) || renamed;
        }
      }
      if (proposerNom(played, playedInfo, person, player) && !person.image && window.Personnes) {
        window.Personnes.illustrate(cleaned, opts);
      }
    }
    if (!window.Personnes) {
      finishPerson(window.Noms.notorietyPoints(cleaned) === 2
        ? { ok: true, source: "local", name: window.Noms.knownLabel(cleaned) || cleaned, image: "" }
        : { ok: false, source: "offline" });
      return;
    }
    var peeked = window.Personnes.peek(cleaned, opts);
    if (peeked) {
      finishPerson(peeked);
      return;
    }
    hidePerson();
    hideChoices();
    armSearch(cleaned);
    debug("recherche sans couper l'écoute · " + cleaned);
    window.Personnes.lookup(cleaned, opts).then(finishPerson, function () {
      finishPerson({ ok: false, source: "offline" });
    });
  }

  function nameFieldLabel() {
    return document.querySelector('label[for="celebrity"]');
  }

  function nameSubmitButton() {
    return document.querySelector("#game-form button[type=submit]");
  }

  function setNameEntry() {
    var label = nameFieldLabel();
    var button = nameSubmitButton();
    if (label) label.textContent = "Ou tape le nom complet";
    if (button) button.textContent = "Valider le nom";
    if ($("celebrity")) $("celebrity").placeholder = "ex. Céline Dion";
  }

  function clearWho() {
    setNameEntry();
  }

  function phraseInconnu() {
    var liste = window.Phrases && window.Phrases.lines ? window.Phrases.lines("inconnu") : null;
    if (liste && liste.length) return liste[0];
    return "Je ne connais pas, essaie un autre.";
  }

  function refuserNom() {
    setVoiceState("");
    setClaudia("decu");
    setGameMsg(phraseInconnu(), "bad");
    envoyerRapportImportant();
    noterErreurDefi();
    noterErreurElimination();
    noterErreurCoop();
    retryTurn(phraseInconnu());
  }

  function cleCacheGrok(nom) {
    return "grok:" + window.Noms.normalizeName(nom);
  }

  function lireCacheGrok(nom) {
    if (!personCache || !personCache.get) return null;
    var hit = personCache.get(cleCacheGrok(nom));
    if (!hit || typeof hit !== "object") return null;
    if (typeof hit.until === "number" && hit.until < Date.now()) return null;
    return hit;
  }

  function ecrireCacheGrok(nom, record, positif) {
    if (!personCache || !personCache.set) return;
    record.until = Date.now() + (positif ? 30 * 24 * 60 * 60 * 1000 : 6 * 60 * 60 * 1000);
    personCache.set(cleCacheGrok(nom), record);
  }

  function validerParGrok(nom, info, player, token, repli) {
    if (token !== personToken || !game.started) return;
    var cache = lireCacheGrok(nom);
    if (cache && cache.decision) {
      appliquerDecisionGrok(nom, info, player, token, cache.decision, 0, repli);
      return;
    }
    if (modeValidation() === "essentiel" || Date.now() < grokFroidJusqua || !relaisClient || !relaisClient.valider) {
      debug("validation · grok · " + nom + " · 0 ms · erreur");
      setVoiceState("");
      if (modeValidation() === "essentiel") sonderRelais();
      if (repli) repli();
      else retryTurn(window.Phrases ? window.Phrases.t("verif") : "Je ne peux pas vérifier pour l'instant, essaie un autre nom.");
      return;
    }
    setVoiceState("cherche");
    stopListening();
    var depuis = Date.now();
    var autres = window.Voix && window.Voix.alternativesGrok ? window.Voix.alternativesGrok(nom, dernieresLectures) : [];
    relaisClient.valider({
      nom: nom,
      lettre: game.required || "",
      langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
      alternatives: autres
    }, 3000).then(function (data) {
      if (token !== personToken || !game.started) return;
      grokEchecs = 0;
      noterRelaisOk();
      var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
      var ms = Date.now() - depuis;
      var cout = data && data.usage && typeof data.usage.cout_usd === "number" ? " · " + data.usage.cout_usd + " usd" : "";
      debug("validation · grok · " + nom + " · " + ms + " ms · " + (decision.action === "accepter" ? "connu" : "inconnu") + cout);
      ecrireCacheGrok(nom, { decision: decision }, decision.action === "accepter");
      appliquerDecisionGrok(nom, info, player, token, decision, ms, repli);
    }, function (error) {
      if (token !== personToken || !game.started) return;
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: "erreur", status: 0 };
      grokEchecs += 1;
      if (grokEchecs >= 2) grokFroidJusqua = Date.now() + 60000;
      noterRelaisKo("/valider");
      debug("validation · grok · " + nom + " · " + (Date.now() - depuis) + " ms · erreur");
      setVoiceState("");
      if (repli) repli();
      else retryTurn(window.Phrases ? window.Phrases.t("verif") : "Je ne peux pas vérifier pour l'instant, essaie un autre nom.");
    });
  }

  function appliquerDecisionGrok(nom, info, player, token, decision, ms, repli) {
    if (token !== personToken || !game.started) return;
    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: nom,
      lettre: game.required || "",
      counts: game.counts,
      decision: decision,
      noms: window.Noms
    }) : null;
    if (plan && plan.action === "accepter") {
      var person = {
        ok: true,
        source: "grok",
        name: plan.nom,
        description: plan.description || (decision && decision.description) || "",
        image: "",
        sitelinks: 0,
        query: nom
      };
      var playedInfo = window.Noms.chainInfo(plan.nom) || info;
      if (!playedInfo) {
        if (repli) repli();
        else refuserNom();
        return;
      }
      setClaudia("content");
      proposerNom(plan.nom, playedInfo, person, player);
      return;
    }
    if (plan && plan.action === "refuser") {
      direRefus(plan);
      return;
    }
    if (decision && decision.action === "accepter") {
      var secours = {
        ok: true,
        source: "grok",
        name: decision.nom,
        description: decision.description,
        image: "",
        sitelinks: 0,
        query: nom
      };
      var secoursInfo = window.Noms.chainInfo(decision.nom) || info;
      if (!secoursInfo) {
        refuserNom();
        return;
      }
      setClaudia("content");
      proposerNom(decision.nom, secoursInfo, secours, player);
      return;
    }
    refuserNom();
  }

  function personOptions(token) {
    return {
      normalize: function (n) { return window.Noms.normalizeName(n); },
      localKnown: function (n) { return !!window.Noms.knownLabel(n); },
      localLabel: function (n) { return window.Noms.knownLabel(n); },
      cache: personCache,
      timeout: window.Config && window.Config.DELAIS ? window.Config.DELAIS.wikidataMs : 1600,
      lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
      onPhoto: function (person) {
        if (token !== personToken || !game.started || !person || !person.image) return;
        if (!game.history.length) return;
        var last = game.history[game.history.length - 1];
        var shown = window.Noms.normalizeName(last.name);
        var asked = window.Noms.normalizeName(person.query || "");
        var official = window.Noms.normalizeName(person.name || "");
        if (shown !== asked && shown !== official) return;
        last.image = person.image;
        if (typeof person.description === "string" && person.description) last.description = person.description;
        if (typeof person.sitelinks === "number") last.sitelinks = person.sitelinks;
        renderFound();
        renderBillboard();
        renderHistory();
        saveGame();
      }
    };
  }

  function hideStage() {
    clearTimeout(stageTimer);
    stageTimer = 0;
    var stage = $("person-stage");
    if (!stage) return;
    stage.hidden = true;
    if ($("person-stage-photo")) $("person-stage-photo").removeAttribute("src");
  }

  function showStage(person) {
    var stage = $("person-stage");
    var img = $("person-stage-photo");
    if (!stage || !img || !person || !person.image) return;
    img.alt = person.name || "";
    img.onerror = function () { hideStage(); };
    img.src = person.image;
    $("person-stage-name").textContent = person.name || "";
    stage.hidden = false;
    clearTimeout(stageTimer);
    stageTimer = setTimeout(hideStage, 4500);
  }

  function hidePerson() {
    var card = $("person-card");
    hideStage();
    if (!card) return;
    card.hidden = true;
    if ($("person-photo")) $("person-photo").removeAttribute("src");
  }

  function renderFound() {
    var frame = $("found-frame");
    if (!frame || !window.Noms || typeof window.Noms.lastFound !== "function") return;
    var card = window.Noms.lastFound(game.history);
    var photo = $("found-photo");
    var initials = $("found-initials");
    var blank = $("found-empty");
    var name = $("found-name");
    var desc = $("found-desc");
    if (name) name.textContent = card.name;
    if (desc) desc.textContent = card.text;
    if (card.image && photo) {
      photo.alt = card.name;
      photo.hidden = false;
      photo.onerror = function () {
        photo.hidden = true;
        photo.removeAttribute("src");
        if (initials) {
          initials.hidden = false;
          initials.textContent = card.initials;
        }
        if (blank) blank.hidden = true;
      };
      if (photo.getAttribute("src") !== card.image) photo.src = card.image;
      if (initials) initials.hidden = true;
      if (blank) blank.hidden = true;
      return;
    }
    if (photo) {
      photo.hidden = true;
      photo.removeAttribute("src");
      photo.alt = "";
    }
    if (card.empty) {
      if (initials) initials.hidden = true;
      if (blank) blank.hidden = false;
      return;
    }
    if (initials) {
      initials.hidden = false;
      initials.textContent = card.initials;
    }
    if (blank) blank.hidden = true;
  }

  function showPerson(person) {
    if (!game.history.length || !person) return;
    var last = game.history[game.history.length - 1];
    if (person.image) last.image = person.image;
    if (person.description) last.description = String(person.description);
    renderFound();
  }

  function acceptPlayed(played, info, person, player) {
    var playedKey = window.Noms.normalizeName(played);
    if (!playedKey || window.Noms.alreadySaid(game.counts, played)) {
      setGameMsg("« " + played + " » a déjà été dit.", "bad");
      noterErreurDefi();
      noterErreurElimination();
      noterErreurCoop();
      retryTurn(window.Phrases ? window.Phrases.t("already", { prenom: scoringPlayer() ? scoringPlayer().name : "" }) : "Déjà dit, " + (scoringPlayer() ? scoringPlayer().name : "toi") + ".");
      return false;
    }
    if (lettreRefusee(played)) {
      refuserLettre();
      return false;
    }
    avancerTour("tour");
    var award = window.Noms.awardedPoints(played);
    var elapsed = chronoGeleMs;
    if (elapsed == null && chronoEtat && window.Chrono) elapsed = window.Chrono.ecouleMs(chronoEtat);
    var points = window.Chrono && window.Chrono.actif(game.typeId)
      ? window.Chrono.pointsTour(award.total, elapsed, "ok")
      : award.total;
    if (eliminationActif()) points = award.total;
    var bonusCategorie = 0;
    if (categorieActif() && window.Categorie) {
      bonusCategorie = window.Categorie.bonusPeuCourant(poidsNom(played));
      points += bonusCategorie;
    }
    var bonus = window.Chrono && window.Chrono.actif(game.typeId) && window.Chrono.bonusRapide(elapsed);
    var messageBonusCoop = "";
    if (award.doubled) window.Noms.claimCelebration(game.celebrated, window.Noms.identityKey(played));
    game.counts[window.Noms.identityKey(played)] = 1;
    game.scores[player.id] = (game.scores[player.id] || 0) + points;
    game.history.push({
      playerId: player.id,
      playerName: player.name,
      name: played,
      letter: info.letter,
      kind: info.kind,
      source: info.source,
      points: points,
      doubled: !!award.doubled,
      occurrence: 1,
      image: person && person.image ? person.image : "",
      description: person && person.description ? String(person.description) : "",
      sitelinks: person && typeof person.sitelinks === "number" ? person.sitelinks : 0
    });
    game.required = info.letter;
    game.last = { letter: info.letter, kind: info.kind, source: info.source };
    if (player) player.erreursSuite = 0;
    if (coopActif() && player) {
      game.coopTrouves = game.coopTrouves || {};
      game.coopTrouves[player.id] = true;
      var bonusEq = window.Coop.bonusSiTous(game.coopTrouves, game.players, game.coopBonusDonne);
      if (bonusEq) {
        game.scores[player.id] = (game.scores[player.id] || 0) + bonusEq;
        game.coopBonusDonne = true;
        points += bonusEq;
        messageBonusCoop = langUi() === "en" ? " Everyone found a name, plus ten." : " Chacun a trouvé un nom, plus dix.";
      }
    }
    var changeSens = window.Coop && window.Coop.doitInverser(game.sensInverse, award.doubled);
    if (changeSens) game.sens = window.Coop.inverserSens(game.sens);
    passerAuSuivant();
    speakerIndex = null;
    var finiMontre = noterTourFait();
    var finiDefi = noterNomDefi();
    var finiSolo = noterTourSolo(player);
    var finiCoop = false;
    if (coopActif() && window.Coop) {
      var etatCoop = window.Coop.partieFinie(optionsCoop());
      if (etatCoop.fini && etatCoop.victoire) {
        finiCoop = true;
        game.coopVictoire = true;
      }
    }
    var message = coopActif()
      ? ("L'équipe marque " + window.Noms.formatPoints(points) + ".")
      : (equipesActif() && window.Equipes
        ? ((game.nomsEquipes && game.nomsEquipes[player.equipe === 1 ? 1 : 0]) || player.name) + " marque " + window.Noms.formatPoints(points) + "."
        : (player.name + " marque " + window.Noms.formatPoints(points) + "."));
    if (messageBonusCoop) message += messageBonusCoop;
    if (bonus) message += " " + (window.Phrases ? window.Phrases.t("chronoBonus") : "Bonus rapidité, plus deux.");
    if (bonusCategorie) {
      message += langUi() === "en" ? " Uncommon name, plus three." : " Nom peu courant, plus trois.";
    }
    setGameMsg(message, "ok");
    if ($("celebrity")) $("celebrity").value = "";
    showTranscript(played, false);
    hidePerson();
    saveGame();
    renderGame();
    billboardIndex = 0;
    publishRoom();
    if (amisRole === "invite" && salleAmisId && window.Amis) {
      var storeNom = magasinAmisLocal();
      window.Amis.envoyerNomSalle({
        etat: storeNom ? storeNom.lire() : null,
        salle: salleAmisId,
        nom: played,
        points: points,
        accepteLocal: true
      }).catch(function () {});
    } else if (amisRole === "hote") {
      publierSalleAmis();
    }
    setClaudia("content");
    if (finiMontre || finiDefi || finiSolo || finiCoop) {
      speak(message, function () { endGame(); }, finiDefi ? "fin-defi" : (finiSolo ? "fin-solo" : (finiCoop ? "fin-coop" : "fin-montre")));
      return true;
    }
    if (changeSens) {
      var phraseSens = window.Coop ? window.Coop.phraseSens(langUi()) : "On change de sens !";
      debug("sens · inversé · " + phraseSens);
      setBubble(phraseSens);
      setGameMsg(message + " " + phraseSens, "ok");
      speak(phraseSens, function () {
        announceTurn();
      }, "sens");
      return true;
    }
    if (award.doubled && window.Claudia && window.Claudia.direBonNom && window.Claudia.direBonNom(true)) {
      var phrase = window.Phrases ? window.Phrases.t("doubles") : "Lettres doubles, points doubles !";
      debug("félicitation · doublé · " + phrase);
      setBubble(phrase);
      setGameMsg(message + " " + phrase, "ok");
      speak(phrase, function () {
        announceTurn();
      }, "double");
      try { animerDouble(played); } catch (error) {
        debug("doublé · animation fin · " + played);
      }
    } else if (soloActif() && joueurClaudia(player)) {
      var lettreSuiv = info.letter;
      var humainSuiv = joueurHumainSolo();
      var dit = window.Solo.phraseNom(played, lettreSuiv, humainSuiv ? humainSuiv.name : "", langUi());
      setBubble(dit);
      speak(dit, function () {
        if (game.started) announceTurn();
      }, "solo-nom");
    } else {
      announceTurn();
    }
    return true;
  }

  function endGame() {
    if (!game.started || !game.players.length) return;
    dernierTour = null;
    cacherConfirmationFin();
    hush();
    arreterChrono();
    chronoEtat = null;
    game.started = false;
    game.finished = true;
    var rows = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    var speech = window.Noms.annonceClassement ? window.Noms.annonceClassement(rows) : window.Noms.rankingSpeech(rows);
    if (defiActif() && window.Partage && window.Partage.texteDefi) {
      speech = window.Partage.texteDefi({
        lang: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        numero: game.defiNumero,
        points: totalPointsDefi(),
        noms: game.history ? game.history.length : 0,
        erreurs: game.defiErreurs || 0
      });
    }
    if (soloActif() && window.Solo) {
      var scoresFin = window.Solo.scoresSolo(rows);
      speech = window.Solo.textePartage({
        lang: langUi(),
        pointsJoueur: scoresFin.joueur,
        pointsClaudia: scoresFin.claudia,
        niveauId: game.niveauId
      });
    }
    if (eliminationActif() && window.Elimination) {
      speech = window.Elimination.textePartage({
        lang: langUi(),
        joueurs: game.players,
        noms: game.history ? game.history.length : 0,
        survivant: (window.Elimination.dernierSurvivant(game.players) || {}).name,
        survie: window.Elimination.survie(game.players),
        sansPrenoms: false
      });
    }
    if (coopActif() && window.Coop) {
      speech = window.Coop.textePartage({
        lang: langUi(),
        points: window.Coop.totalEquipe(game.scores, game.players),
        noms: game.history ? game.history.length : 0,
        objectif: game.objectifCoop,
        victoire: !!game.coopVictoire
      });
    }
    if (equipesActif() && window.Equipes) {
      var totSpeech = window.Equipes.totaux(game.scores, game.players);
      speech = window.Equipes.textePartage({
        lang: langUi(),
        nomsEquipes: game.nomsEquipes,
        total0: totSpeech[0],
        total1: totSpeech[1]
      });
    }
    debug("partie · classement · " + speech);
    setGameMsg(speech, "ok");
    showTranscript("", false);
    personToken += 1;
    clearWho();
    hidePerson();
    saveGame();
    enregistrerProfilsFin();
    if (defiActif() && compteSerieDefiAmi()) enregistrerDefiFin();
    ouvrirVoteFin();
    saveGame();
    renderGame();
    publishRoom();
    setClaudia("content");
    setBubble(speech);
    playPortraitClip("depart", false, function () { showPortraitAway(); });
    if (claudiaOn()) speak(speech, function () {}, "fin");
    if (window.Config && window.Config.NTFY && tracesCompletes) {
      tracesNouvelles = true;
      dernierEnvoiTraces = Date.now();
      posterRapport([]);
    }
    posterJournal(true, false);
    oublierExtraits();
    if (panneRelais) panneRelais.finPartie();
    montrerPanneRelais(false);
  }

  function replaySame() {
    if (!game.players.length) return;
    hush();
    game.finished = false;
    startGame();
  }

  function compteSerieDefiAmi() {
    if (!defiAmiPartie) return true;
    if (window.DefiAmi && window.DefiAmi.compteSerie) return window.DefiAmi.compteSerie(defiAmiPartie);
    return defiAmiPartie.m !== "defi";
  }

  function appliquerLettreDefiAmi() {
    if (!defiAmiPartie || !defiAmiPartie.l) return;
    game.required = defiAmiPartie.l;
    if (defiActif()) game.defiLettre = defiAmiPartie.l;
  }

  function restaurerDefiAmiPartie() {
    var brut, charge;
    try { brut = sessionStorage.getItem(DEFI_AMI_KEY); } catch (error) { brut = ""; }
    if (!brut || !window.DefiAmi) return;
    try { charge = window.DefiAmi.validerCharge(JSON.parse(brut)); } catch (error) { charge = null; }
    defiAmiPartie = charge;
  }

  function lirePageDefiAmi() {
    if (!window.DefiAmi || !window.DefiAmi.lireHash) return { present: false, ok: false, charge: null };
    try {
      return window.DefiAmi.lireHash(location.hash || "");
    } catch (error) {
      return { present: String(location.hash || "").indexOf("defi=") !== -1, ok: false, charge: null };
    }
  }

  function pageDuJeu() {
    try {
      return (location.origin || "") + (location.pathname || "/");
    } catch (error) {
      return window.DefiAmi ? window.DefiAmi.PAGE : "https://marack69.github.io/Roadtriphelper/";
    }
  }

  function optionsDefiAmi(rows) {
    var champ = $("defi-ami-surnom");
    var prenom = game.players && game.players[0] ? game.players[0].name : "";
    var points = 0;
    if (defiActif()) points = totalPointsDefi();
    else if (soloActif()) points = (joueurHumainSolo() && game.scores[joueurHumainSolo().id]) || 0;
    else if (coopActif() && window.Coop) points = window.Coop.totalEquipe(game.scores, game.players);
    return {
      mode: game.typeId || "chaine",
      typeId: game.typeId || "chaine",
      history: game.history,
      lettreDefi: game.defiLettre || "",
      lettre: window.DefiAmi ? window.DefiAmi.lettreDepuisHistorique(game.history, defiActif() ? game.defiLettre : "") : "",
      joueurs: rows || [],
      points: points,
      chrono: game.chronoSec,
      categorie: game.categorieId || "",
      niveau: game.niveauId || "",
      inclureSurnom: !!defiAmiInclureSurnom,
      surnom: champ ? champ.value : "",
      prenom: prenom,
      page: pageDuJeu()
    };
  }

  function urlDefiAmiCourant(rows) {
    if (!window.DefiAmi) return "";
    return window.DefiAmi.urlDefi(optionsDefiAmi(rows));
  }

  function peindreChampSurnomDefiAmi() {
    var champ = $("defi-ami-surnom");
    var check = $("defi-ami-inclure-surnom");
    var prenom;
    if (check) check.checked = !!defiAmiInclureSurnom;
    if (!champ) return;
    champ.hidden = !defiAmiInclureSurnom;
    if (defiAmiInclureSurnom && !champ.value) {
      prenom = game.players && game.players[0] ? game.players[0].name : "";
      champ.value = window.DefiAmi ? window.DefiAmi.prenomCourt(prenom) : "";
    }
  }

  function peindreDefiAmiFin(rows) {
    var box = $("defi-ami-fin");
    var btn = $("btn-defi-ami");
    var label = $("defi-ami-surnom-label");
    var montrer = !!(game.finished && !game.started && window.DefiAmi && window.DefiAmi.pertinent(game.typeId || "chaine"));
    if (box) box.hidden = !montrer;
    if (btn) btn.textContent = window.Phrases ? window.Phrases.t("challengeFriend") : "Défier un ami";
    if (label) label.textContent = window.Phrases ? window.Phrases.t("challengeNickname") : "Inclure mon surnom";
    peindreChampSurnomDefiAmi();
    if (btn) btn.classList.toggle("secondary", qrMode !== "ami");
  }

  function lancerDefiAmi() {
    qrMode = "ami";
    renderRanking();
  }

  function scoreAmiCourant(rows) {
    if (defiActif()) return totalPointsDefi();
    if (soloActif()) return (joueurHumainSolo() && game.scores[joueurHumainSolo().id]) || 0;
    if (coopActif() && window.Coop) return window.Coop.totalEquipe(game.scores, game.players);
    return window.DefiAmi ? window.DefiAmi.scoreDepuisPartie({ joueurs: rows || [] }) : 0;
  }

  function peindreResultatDefiAmi(rows) {
    var node = $("ranking-defi-ami");
    var score, texte;
    if (!node) return;
    if (!defiAmiPartie || !game.finished || game.started || !window.DefiAmi) {
      node.hidden = true;
      node.textContent = "";
      return;
    }
    score = scoreAmiCourant(rows);
    texte = window.DefiAmi.texteResultat(score, defiAmiPartie.s, langUi());
    node.hidden = false;
    node.textContent = texte;
    if (texte) setBubble(texte);
  }

  function cacherAccueilDefiAmi() {
    pageDefiAmi = false;
    document.body.classList.remove("page-defi-ami");
    if ($("panel-defi-ami")) $("panel-defi-ami").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = false;
  }

  function peindreAccueilDefiAmi() {
    var titre = $("defi-ami-titre");
    var texte = $("defi-ami-texte");
    var relever = $("btn-defi-ami-relever");
    var accueil = $("btn-defi-ami-accueil");
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("challengeTitle") : "Défi d'un ami";
    if (texte && window.DefiAmi) texte.textContent = window.DefiAmi.texteAccueil(defiAmiCharge, langUi());
    if (relever) relever.textContent = window.Phrases ? window.Phrases.t("challengeAccept") : "Relever le défi";
    if (accueil) accueil.textContent = window.Phrases ? window.Phrases.t("goHome") : "Accueil";
  }

  function montrerAccueilDefiAmi(charge) {
    defiAmiCharge = charge;
    pageDefiAmi = true;
    pageResultat = false;
    partiesOuvertes = false;
    document.body.classList.add("page-defi-ami");
    document.body.classList.remove("page-resultat", "page-parties", "partie-terminee", "partie-en-cours");
    if ($("panel-defi-ami")) $("panel-defi-ami").hidden = false;
    if ($("panel-resultat")) $("panel-resultat").hidden = true;
    if ($("panel-parties")) $("panel-parties").hidden = true;
    if ($("panel-jeu")) $("panel-jeu").hidden = true;
    if ($("panel-propos")) $("panel-propos").hidden = true;
    peindreAccueilDefiAmi();
  }

  function ignorerDefiAmiInvalide() {
    var message = window.DefiAmi ? window.DefiAmi.texteInvalide(langUi()) : "Ce lien de défi n'est pas valide.";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    cacherAccueilDefiAmi();
    setSetupMsg(message);
    renderGame();
  }

  function quitterAccueilDefiAmi() {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    defiAmiCharge = null;
    cacherAccueilDefiAmi();
    renderGame();
  }

  function appliquerDefiAmiAuSetup(etat) {
    var type;
    if (!etat || !defiAmiCharge || !window.Noms) return false;
    type = window.Noms.partyType(defiAmiCharge.m);
    if (!type) return false;
    etat.typeId = defiAmiCharge.m;
    etat.pendingTypeId = defiAmiCharge.m;
    etat.chronoSec = defiAmiCharge.t || etat.chronoSec || 15;
    etat.categorieId = defiAmiCharge.c || "";
    etat.niveauId = defiAmiCharge.k || "";
    etat.defi = defiAmiCharge.m === "defi";
    etat.solo = defiAmiCharge.m === "solo";
    etat.elimination = defiAmiCharge.m === "elimination";
    etat.coop = defiAmiCharge.m === "coop";
    if (etat.coop && !etat.objectifCoop) etat.objectifCoop = "points";
    etat.soloCatFaite = true;
    if (etat.solo && etat.names && etat.names.length > 1) {
      etat.names = [etat.names[0]];
      etat.count = 1;
    }
    etat.phase = "done";
    etat.prompt = "";
    return true;
  }

  function releverDefiAmi() {
    if (!defiAmiCharge) return;
    unlockAudio();
    planMusique("commencer");
    cacherAccueilDefiAmi();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
      location.hash = "";
    }
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (defiAmiCharge.m === "solo" && anciens.length) anciens = [anciens[0]];
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      if (defiAmiCharge.m === "solo") {
        setup.solo = true;
        setup.count = 1;
      }
    }
    preparerParole(setup.prompt);
    setSetupMsg("");
    buildNumpad();
    renderGame();
    speakStep();
  }

  function quitterSalon() {
    oublierExtraits();
    if (idleSweep) {
      clearInterval(idleSweep);
      idleSweep = 0;
    }
    if (guestPulse) {
      clearInterval(guestPulse);
      guestPulse = 0;
    }
    if (roomLink) {
      try { roomLink.publish({ type: "bye", from: roomRole === "guest" ? guestId : "host", code: roomCode }); } catch (error) {}
      try { roomLink.close(); } catch (error) {}
      roomLink = null;
    }
    roomRole = "solo";
    roomCode = "";
    roomBroker = "";
    pendingJoin = false;
    try { sessionStorage.removeItem("rth-host"); } catch (error) {}
    try { sessionStorage.removeItem("rth-guest"); } catch (error) {}
    if ($("room-card")) $("room-card").hidden = true;
    if ($("guest-join")) $("guest-join").hidden = true;
    if ($("room-status")) $("room-status").hidden = true;
    renderRoom();
  }

  function finirOuQuitter() {
    if (amisRole === "invite") {
      quitterPartieInvite();
      return;
    }
    if (game.started && game.players && game.players.length) {
      endGame();
      return;
    }
    terminerPartie();
  }

  function terminerPartie() {
    debug("partie · terminée par le joueur");
    cacherConfirmationFin();
    hush();
    userPaused = false;
    montrerBandeauPause(false);
    setup = null;
    arreterChrono();
    chronoEtat = null;
    game.started = false;
    game.finished = false;
    game.players = [];
    game.history = [];
    game.scores = {};
    game.required = null;
    game.last = null;
    game.turn = 0;
    defiAmiPartie = null;
    try { sessionStorage.removeItem(DEFI_AMI_KEY); } catch (error) {}
    setGameMsg("", "");
    showTranscript("", false);
    setBubble(texteBulleAccueil());
    personToken += 1;
    clearWho();
    hidePerson();
    quitterSalon();
    saveGame();
    renderGame();
    planMusique("accueil");
    if (microIdle) {
      clearTimeout(microIdle);
      microIdle = 0;
    }
    if (window.Enregistre && window.Enregistre.relacher && window.Enregistre.relacher()) {
      debug("enreg · micro · fermé · terminer");
    }
    selectTab("jeu");
  }

  function backToSetup() {
    hush();
    game.started = false;
    game.finished = false;
    defiAmiPartie = null;
    try { sessionStorage.removeItem(DEFI_AMI_KEY); } catch (error) {}
    setGameMsg("", "");
    showTranscript("", false);
    personToken += 1;
    clearWho();
    hidePerson();
    saveGame();
    renderGame();
    planMusique("accueil");
  }

  function RecognitionCtor() {
    if (typeof window.SpeechRecognition === "function") return window.SpeechRecognition;
    if (typeof window.webkitSpeechRecognition === "function") return window.webkitSpeechRecognition;
    return null;
  }

  function detectSpeechApis() {
    if (typeof window.SpeechRecognition === "function") caps.speechRecognitionKind = "SpeechRecognition";
    else if (typeof window.webkitSpeechRecognition === "function") caps.speechRecognitionKind = "webkitSpeechRecognition";
    else caps.speechRecognitionKind = "absent";
    caps.speechSynthesis = typeof window.speechSynthesis !== "undefined" &&
      typeof window.SpeechSynthesisUtterance === "function";
  }

  function speechEngineNote() {
    var kind = caps.speechRecognitionKind || "absent";
    if (kind === "attente") return "lecture…";
    if (kind === "absent") return "SpeechRecognition absent. Saisie au clavier.";
    var ua = navigator.userAgent || "";
    var edge = /Edg\//.test(ua);
    var chrome = /Chrome|Chromium/.test(ua) && !edge;
    var safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
    var api = "API " + kind + ". ";
    if (edge) return api + "Edge envoie généralement cette reconnaissance à un service Microsoft (réseau). Le vumètre reste local.";
    if (chrome) return api + "Chrome envoie généralement cette reconnaissance à un service Google (réseau). Le vumètre reste local.";
    if (safari) return api + "Safari peut reconnaître sur l'appareil, selon la version. Le vumètre reste local.";
    return api + "Ce moteur peut envoyer la parole à un serveur. Le vumètre reste local.";
  }

  function voiceReport() {
    if (!caps.speechSynthesis) return "absente";
    if (!caps.voiceName) return "oui, aucune voix française détectée (lang forcé fr-CA)";
    return caps.voiceName + " · " + caps.voiceLang + " · " + (caps.voiceLocal ? "locale" : "distante");
  }

  function voiceScore(voice) {
    var lang = String(voice.lang || "").toLowerCase().replace(/_/g, "-");
    var folded = String(voice.name || "").toLowerCase();
    if (typeof String.prototype.normalize === "function") {
      folded = folded.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    var score = 0;
    var wantEn = window.Phrases && window.Phrases.lang() === "en";
    if (wantEn) {
      if (lang === "en-ca") score += 100;
      else if (lang.indexOf("en-ca") === 0) score += 90;
      else if (lang === "en-us" || lang.indexOf("en-us") === 0) score += 70;
      else if (lang === "en" || lang.indexOf("en-") === 0) score += 40;
      else return -1;
      if (voice.localService) score += 8;
      return score;
    }
    if (lang === "fr-ca") score += 100;
    else if (lang.indexOf("fr-ca") === 0) score += 90;
    else if (lang === "fr-fr" || lang.indexOf("fr-fr") === 0) score += 70;
    else if (lang === "fr" || lang.indexOf("fr-") === 0) score += 40;
    else return -1;
    var nice = ["amelie", "denise", "caroline", "claude", "thomas", "nicolas", "google francais du canada"];
    var i;
    for (i = 0; i < nice.length; i++) {
      if (folded.indexOf(nice[i]) !== -1) score += 15;
    }
    if (voice.localService) score += 8;
    if (voice.default) score += 2;
    return score;
  }

  function pickVoice() {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== "function") return;
    var list = window.speechSynthesis.getVoices() || [];
    var best = null;
    var bestScore = -1;
    var i, score;
    for (i = 0; i < list.length; i++) {
      score = voiceScore(list[i]);
      if (score > bestScore) {
        bestScore = score;
        best = list[i];
      }
    }
    speechVoice = best;
    if (best && best.name !== caps.voiceName) {
      caps.voiceName = best.name;
      caps.voiceLang = best.lang || "";
      caps.voiceLocal = !!best.localService;
      log("VOIX « " + best.name + " » lang=" + best.lang + " local=" + (best.localService ? "oui" : "non"));
      renderCaps();
      updateCode();
    }
    renderSpeechStatus();
  }

  function renderSpeechStatus() {
    renderVoiceBanner();
  }

  function showVoiceFallback() {
    renderVoiceBanner();
    renderGame();
  }

  function copyText(text) {
    var value = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {}, function () {});
      return;
    }
    var area = document.createElement("textarea");
    area.value = value;
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); } catch (error) { /* privé */ }
    document.body.removeChild(area);
  }

  function renderVoiceBanner() {
    var node = $("open-chrome");
    if (!node || !window.Noms || typeof window.Noms.voiceHint !== "function") return;
    var ua = navigator.userAgent || "";
    var hint = window.Enregistre && window.Enregistre.tesla(ua) ? "" : window.Noms.voiceHint(ua, !!RecognitionCtor());
    if (micDenied && !hint) hint = "Ouvre dans Chrome pour utiliser la voix.";
    node.textContent = hint;
    node.hidden = !hint;
    var actions = $("chrome-actions");
    if (actions) actions.hidden = !hint;
    var intent = $("chrome-intent");
    if (intent && window.Ecoute) {
      var android = window.Ecoute.isAndroid(navigator.userAgent || "");
      intent.hidden = !hint || !android;
      if (android) intent.href = "intent://marack69.github.io/Roadtriphelper/#Intent;scheme=https;package=com.android.chrome;end";
    }
  }

  var TRACE_CAP = 1500;
  var TRACE_KEY = "rth-traces-v1";
  var tracesCompletes = true;
  var traceFiltre = "tout";
  var traceSession = "";
  var tracesNouvelles = false;
  var dernierEnvoiTraces = 0;
  var traceTimer = 0;
  var traceEcriture = 0;
  var traceSale = false;
  var relaisFroidJusqua = 0;
  var relaisEchecs = 0;
  var grokEchecs = 0;
  var grokFroidJusqua = 0;
  var panneRelais = window.PanneRelais ? window.PanneRelais.creer() : null;
  var finPhraseJoueur = 0;
  var specul = { cle: "", token: 0, promise: null };
  var ecouteVerrou = 0;
  var rafales = {};
  var appelsRecherche = {};

  function heureTrace(date) {
    if (window.Rapport && window.Rapport.heureMs) return window.Rapport.heureMs(date || new Date());
    return stamp(date);
  }

  function garderTraces() {
    var payload = JSON.stringify(debugLines);
    try { sessionStorage.setItem(TRACE_KEY, payload); } catch (error) {}
    try { localStorage.setItem(TRACE_KEY, payload); } catch (error) {}
  }

  function restaurerTraces() {
    debugLines = [];
    try { sessionStorage.removeItem(TRACE_KEY); } catch (error) {}
    try { localStorage.removeItem(TRACE_KEY); } catch (error) {}
  }

  function ligneVisible(line) {
    if (traceFiltre === "tout") return true;
    return line.indexOf(traceFiltre + " ·") !== -1 || line.indexOf(traceFiltre + "  ") !== -1;
  }

  function peindreJournal() {
    var box = $("debug-log");
    if (!box) return;
    var shown = [];
    var i;
    for (i = 0; i < debugLines.length; i++) {
      if (ligneVisible(debugLines[i])) shown.push(debugLines[i]);
    }
    box.textContent = shown.join("\n");
    box.scrollTop = box.scrollHeight;
  }

  function noterRafale(cle) {
    if (!window.Voix || !window.Voix.rafale) return false;
    var resultat = window.Voix.rafale(rafales, cle, Date.now());
    rafales = resultat.memoire;
    if (resultat.detectee) {
      debugLines.push(heureTrace() + " boucle détectée · " + cle);
      traceSale = true;
    }
    return resultat.bloque;
  }

  function pousserTrace(line) {
    debugLines.push(line);
    tracesNouvelles = true;
    while (debugLines.length > TRACE_CAP) debugLines.shift();
    traceSale = true;
    if (!traceEcriture) {
      traceEcriture = setTimeout(function () {
        traceEcriture = 0;
        if (traceSale) {
          traceSale = false;
          garderTraces();
        }
        var dock = $("debug-dock");
        if (dock && !dock.hidden) peindreJournal();
      }, 250);
    }
    planifierTraces();
  }

  function debug(msg) {
    pousserTrace(heureTrace() + " " + msg);
  }

  function journalVoix(step, detail) {
    pousserTrace(heureTrace() + " " + step + (detail ? "  " + detail : ""));
  }

  function rapportTexte() {
    var head = [
      "agent=" + (navigator.userAgent || ""),
      "ecran=" + (window.screen ? screen.width + "x" + screen.height : ""),
      "vue=" + window.innerWidth + "x" + window.innerHeight,
      "enLigne=" + (navigator.onLine ? "oui" : "non"),
      "WebSocket=" + (typeof WebSocket === "function" ? "oui" : "non"),
      "SpeechRecognition=" + ((window.SpeechRecognition || window.webkitSpeechRecognition) ? "oui" : "non"),
      "speechSynthesis=" + (window.speechSynthesis ? "oui" : "non")
    ];
    return head.concat(debugLines).join("\n");
  }

  function noterMilieu() {
    journalVoix("milieu", rapportTexte().split("\n").slice(0, 7).join(" | "));
  }

  var rapportDejaEnvoye = false;
  var rapportTestLance = false;
  var rapportAuto = 0;
  var rapportBackoff = 0;
  var dernierSonJoueur = 0;
  var transcriptionEnCours = false;
  var hesitationJusqua = 0;
  var videsSuite = 0;
  var bipActif = true;
  var bipDeja = false;
  var inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false };
  var creditsEchecs = 0;
  var creditsCoupes = false;
  var microIdle = 0;
  var pageGel = false;
  var pageCacheeA = 0;
  var pageActiveA = Date.now();

  function etatRapport(ok) {
    var node = $("rapport-etat");
    if (node) node.textContent = ok ? "Rapport envoyé ✓" : "Envoi impossible";
  }

  function posterRapport(etapes) {
    if (!window.Rapport || !window.Config || !window.Config.RAPPORT_URL) {
      journalVoix("rapport", "envoi impossible  adresse absente");
      etatRapport(false);
      return Promise.resolve({ ok: false });
    }
    var body = window.Rapport.composer({
      version: window.Version ? window.Version.VERSION : "",
      date: new Date(),
      agent: navigator.userAgent || "",
      ecran: window.screen ? screen.width + "x" + screen.height : "",
      enLigne: !!navigator.onLine,
      websocket: typeof WebSocket === "function",
      speechRecognition: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
      speechSynthesis: !!window.speechSynthesis,
      etapes: etapes || [],
      journal: debugLines.slice(),
      tracesCompletes: tracesCompletes,
      session: traceSession
    });
    var morceaux = window.Rapport.decouper ? window.Rapport.decouper(body, 3800) : [body];
    var chaine = Promise.resolve({ ok: true });
    var p;
    for (p = 0; p < morceaux.length; p++) {
      (function (texte, index) {
        chaine = chaine.then(function (prev) {
          if (prev && prev.ok === false && index > 0) return prev;
          var titre = window.Rapport.TITRE + (morceaux.length > 1 ? " " + (index + 1) + "/" + morceaux.length : "");
          return window.Rapport.envoyer(window.Config.RAPPORT_URL, texte, { fetch: fetch, timeout: 5000, title: titre });
        });
      })(morceaux[p], p);
    }
    return chaine.then(function (result) {
      if (result && result.status === 429) {
        rapportBackoff = Date.now() + 60000;
        etatRapport(false);
        journalVoix("rapport", "429, pause 60 s");
        return result;
      }
      if (result.ok) {
        etatRapport(true);
        journalVoix("rapport", "envoyé");
      } else {
        etatRapport(false);
        journalVoix("rapport", "envoi impossible  " + (result.erreur || ""));
      }
      return result;
    });
  }

  function ntfyActif() {
    return !!(window.Config && window.Config.NTFY);
  }

  function envoyerRapportImportant() {
    if (!ntfyActif()) return;
    if (!window.Rapport || !window.Rapport.planEnvoi) return;
    var plan = window.Rapport.planEnvoi({
      nouvelles: true,
      maintenant: Date.now(),
      dernier: dernierEnvoiTraces || 0,
      important: true,
      backoffJusqua: rapportBackoff
    });
    if (!plan.envoyer) return;
    dernierEnvoiTraces = Date.now();
    tracesNouvelles = false;
    posterRapport([]);
  }

  function posterJournal(fin, beacon) {
    if (ntfyActif() || !window.Rapport || !window.Rapport.preparerLot || !window.Config) return;
    try {
      var lot = window.Rapport.preparerLot(debugLines, journalIndex);
      if (!lot.lignes.length && !fin) return;
      var corps = {
        session: traceSession || "local",
        version: window.Version ? window.Version.VERSION : "",
        agent: navigator.userAgent || "",
        ecran: window.screen ? screen.width + "x" + screen.height : "",
        langue: window.Phrases && window.Phrases.lang ? window.Phrases.lang() : "fr",
        debut: journalIndex,
        seq: journalSeq,
        lignes: lot.lignes,
        fin: !!fin
      };
      var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + "/journal";
      var envoi = window.Rapport.envoyerJournal(url, corps, {
        beacon: !!beacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function",
        beaconFn: function (adresse, texte) {
          try { return navigator.sendBeacon(adresse, new Blob([texte], { type: "text/plain;charset=UTF-8" })); }
          catch (error) { return false; }
        },
        fetch: function (adresse, init) { return window.fetch.call(window, adresse, init); }
      });
      Promise.resolve(envoi).then(function (result) {
        var suite = window.Rapport.suiteJournal(result || {});
        if (suite.backoff) journalBackoff = Date.now() + suite.backoff;
        else if (!result || !result.beacon) journalBackoff = 0;
        if (suite.avance) {
          journalIndex = lot.prochain;
          journalSeq += 1;
        }
        if (journalIndex < debugLines.length) planifierJournal();
      }, function () {
        journalBackoff = Date.now() + 60000;
      });
    } catch (error) { /* le jeu continue */ }
  }

  function planifierJournal() {
    if (ntfyActif() || !window.Rapport || !window.Rapport.planJournal || journalTimer) return;
    var plan = window.Rapport.planJournal({
      nouvelles: journalIndex < debugLines.length,
      maintenant: Date.now(),
      dernier: dernierEnvoiTraces || 0,
      backoffJusqua: journalBackoff,
      fin: false
    });
    if (!plan.delai && !plan.envoyer) return;
    journalTimer = setTimeout(function () {
      journalTimer = 0;
      if (journalIndex >= debugLines.length) return;
      dernierEnvoiTraces = Date.now();
      posterJournal(false, false);
    }, plan.envoyer ? 0 : plan.delai);
  }

  function planifierTraces() {
    if (!ntfyActif()) {
      planifierJournal();
      return;
    }
    if (!window.Rapport || !window.Rapport.planTraces || traceTimer) return;
    if (!dernierEnvoiTraces) dernierEnvoiTraces = Date.now();
    var plan = (window.Rapport.planEnvoi || window.Rapport.planTraces)({
      nouvelles: tracesNouvelles && tracesCompletes,
      maintenant: Date.now(),
      dernier: dernierEnvoiTraces,
      backoffJusqua: rapportBackoff
    });
    if (!plan.envoyer && !plan.delai) return;
    traceTimer = setTimeout(function () {
      traceTimer = 0;
      if (!tracesNouvelles || !tracesCompletes) return;
      tracesNouvelles = false;
      dernierEnvoiTraces = Date.now();
      posterRapport([]);
    }, plan.envoyer ? 0 : plan.delai);
  }

  function planifierRapportAuto() {
    if (!ntfyActif()) return;
    var plan = window.Rapport ? window.Rapport.planAutoEnvoi({
      deja: rapportDejaEnvoye,
      testLance: rapportTestLance
    }) : { envoyer: false };
    if (!plan.envoyer || rapportAuto) return;
    rapportAuto = setTimeout(function () {
      rapportAuto = 0;
      if (rapportTestLance || rapportDejaEnvoye) return;
      rapportDejaEnvoye = true;
      posterRapport([]);
    }, plan.delai || 8000);
  }

  function ouvrirJournal() {
    var box = $("debug-dock") || $("debug-log");
    if (!box) return;
    box.hidden = false;
    peindreJournal();
    noterMilieu();
    planifierRapportAuto();
  }

  function montrerEchecConnexion(message) {
    setSetupMsg(message);
    var button = $("btn-voir-journal");
    if (button) button.hidden = false;
    if ($("guest-wait")) $("guest-wait").textContent = message;
    if ($("guest-error")) {
      $("guest-error").hidden = false;
      $("guest-error").textContent = message;
    }
  }

  function setVoiceState(kind) {
    if (userPaused) kind = "pause";
    montrerBandeauPause(kind === "pause");
    var node = $("voice-state");
    if (!node) return;
    if (kind === "parle") {
      node.hidden = true;
      node.className = "voice-state speak";
      node.textContent = "";
      paintMic("parle");
      peindreBandeau("parle");
    } else if (kind === "ecoute") {
      node.hidden = true;
      node.className = "voice-state listen";
      node.textContent = "";
      paintMic("ecoute");
      peindreBandeau("ecoute");
    } else if (kind === "j-ecoute") {
      node.hidden = false;
      node.className = "voice-state listen";
      node.textContent = "J'écoute";
      paintMic("ecoute");
      peindreBandeau("ecoute");
    } else if (kind === "cherche") {
      node.hidden = true;
      node.className = "voice-state";
      node.textContent = "";
      paintMic("cherche");
    } else if (kind === "transcrit") {
      node.hidden = false;
      node.className = "voice-state listen";
      node.textContent = "Je transcris";
      paintMic("reflechit");
      peindreBandeau("");
    } else if (kind === "geste") {
      node.hidden = false;
      node.className = "voice-state";
      node.textContent = "Touche l'écran, puis dis « Nouvelle partie ».";
      peindreBandeau("");
    } else if (kind === "distance") {
      node.hidden = false;
      node.className = "voice-state listen";
      node.textContent = lectureEtiquette || "Voix à distance";
      paintMic("neutre");
      peindreBandeau("");
    } else if (kind === "pause" || userPaused) {
      node.hidden = false;
      node.className = "voice-state pause";
      node.textContent = window.Phrases ? window.Phrases.t("paused") : "En pause";
      paintMic("pause");
      peindreBandeau("");
      montrerBandeauPause(true);
    } else {
      node.hidden = true;
      node.textContent = "";
      node.className = "voice-state";
      var hero = document.querySelector(".claudia-hero");
      var current = hero ? hero.getAttribute("data-etat") : "";
      paintMic(current === "reflechit" ? "reflechit" : "neutre");
      if (current !== "parle") peindreBandeau("");
      montrerBandeauPause(false);
    }
  }

  function montrerBandeauPause(oui) {
    var bandeau = $("pause-bandeau");
    if (bandeau) bandeau.hidden = !oui;
  }

  function peindreCommandes() {
    var liste = $("commandes-liste");
    if (!liste || !window.Voix || !window.Voix.apercuCommandes || !window.Phrases) return;
    var apercu = window.Voix.apercuCommandes();
    var i, item, ligne, li, fort, dit;
    while (liste.firstChild) liste.removeChild(liste.firstChild);
    for (i = 0; i < apercu.length; i++) {
      item = apercu[i];
      ligne = window.Phrases.commande ? window.Phrases.commande(item.id) : null;
      li = document.createElement("li");
      fort = document.createElement("strong");
      fort.textContent = ligne && ligne.titre ? ligne.titre : item.etiquette;
      dit = document.createElement("span");
      dit.textContent = " " + (ligne && ligne.dit ? ligne.dit : "« " + item.exemple + " »");
      li.appendChild(fort);
      li.appendChild(dit);
      liste.appendChild(li);
    }
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    debug("audio débloqué");
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!audioCtxUnlock) audioCtxUnlock = new AC();
        if (audioCtxUnlock.state === "suspended" && audioCtxUnlock.resume) audioCtxUnlock.resume();
        var osc = audioCtxUnlock.createOscillator();
        var gain = audioCtxUnlock.createGain();
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(audioCtxUnlock.destination);
        osc.start(0);
        osc.stop(audioCtxUnlock.currentTime + 0.02);
      }
    } catch (error) {}
    try {
      if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
    } catch (error) {}
    pickVoice();
  }

  function montrerMicro(code) {
    var lang = window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
    var texte = window.Ecoute && window.Ecoute.texteMicro ? window.Ecoute.texteMicro(code, lang) : speechErrorText(code);
    var node = $("voice-state");
    if (node) {
      node.hidden = !texte;
      node.className = "voice-state";
      node.textContent = texte || "";
    }
    var btn = $("btn-reessayer");
    if (btn) btn.hidden = !texte;
    if (texte) paintMic("neutre");
  }

  function cacherMicro() {
    var btn = $("btn-reessayer");
    if (btn) btn.hidden = true;
  }

  function speechErrorText(code) {
    if (code === "not-allowed" || code === "service-not-allowed") {
      return "Micro de reconnaissance bloqué. Autorise-le, puis réessaie.";
    }
    if (code === "network") {
      return "La reconnaissance n'a plus le réseau. Touche l'écran pour réessayer.";
    }
    if (code === "audio-capture") {
      return "Aucun micro pour la reconnaissance. Réessaie.";
    }
    if (code === "language-not-supported") {
      return "Le français canadien n'est pas offert par la reconnaissance. Réessaie.";
    }
    return "Reconnaissance interrompue (" + code + "). Réessaie.";
  }

  function texteEtatVocal(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    return t === "J'écoute" || t === "J'écoute…" || t === "Je transcris" || t === "Je transcris…";
  }

  function showTranscript(text, interim) {
    var etat = texteEtatVocal(text);
    var shown = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(text) : (text || "");
    if (interim && shown && !etat && window.Ecoute) shown = window.Ecoute.previewHeard(shown);
    var node = setup ? $("enroll-transcript") : $("live-transcript");
    if (node) {
      node.textContent = shown;
      node.className = "transcript" + (interim ? " interim" : "");
      if (node.id === "enroll-transcript") node.hidden = !shown;
    }
    var heard = $("heard-line");
    if (!heard || etat || shown === "J'écoute" || shown === "Je transcris") return;
    if (!shown) {
      heard.textContent = window.Phrases ? window.Phrases.t("heard", { texte: "…" }) : "J'ai entendu : …";
      return;
    }
    heard.textContent = window.Phrases ? window.Phrases.t("heard", { texte: shown }) : "J'ai entendu : " + shown;
  }

  function paintMic(etat) {
    if (userPaused) etat = "pause";
    var text = window.Phrases ? window.Phrases.t("talk") : "Je parle";
    var labels, i, btn, phone;
    if (etat === "pause") text = window.Phrases ? window.Phrases.t("talk") : "Je parle";
    else if (etat === "ecoute") text = "À TOI DE PARLER";
    else if (etat === "cherche") text = "Je recherche…";
    else if (etat === "reflechit") text = window.Phrases ? window.Phrases.t("thinking") : "Je cherche";
    else if (etat === "parle") text = "CLAUDIA PARLE…";
    labels = document.querySelectorAll(".mic-label");
    for (i = 0; i < labels.length; i++) labels[i].textContent = text;
    btn = $("btn-mic-game");
    phone = $("btn-mic-phone");
    if (btn) {
      btn.setAttribute("data-etat", etat || "neutre");
      btn.setAttribute("aria-pressed", etat === "ecoute" ? "true" : "false");
    }
    if (phone) phone.setAttribute("data-etat", etat || "neutre");
  }

  function pauseListening() {
    userPaused = true;
    hearToken += 1;
    resumeToken += 1;
    listenFromGesture = false;
    if (answerTimer) clearTimeout(answerTimer);
    answerTimer = 0;
    answerState = null;
    answerHeld = false;
    listenSink = null;
    clearNudges();
    stopListening();
    pauseProbeForSpeech();
    pauseChrono();
    setVoiceState("pause");
    debug("écoute en pause");
  }

  function setHearStatus(text) {
    showTranscript(text, false);
  }

  function logHeard(purpose, text) {
    var bit = String(text || "").replace(/\s+/g, " ").trim();
    if (bit.length > 90) bit = bit.slice(0, 87) + "…";
    log("ENTENDU " + purpose + " · " + bit);
  }

    function stopListening(raison) {
    if (enregistrement || speechRec || speechListening) {
      debug("écoute · annulée · " + (raison || "nouvelle écoute"));
    }
    enregGeneration += 1;
    if (enregistrement && enregistrement.stop) {
      try { enregistrement.stop(); } catch (error) {}
    }
    enregistrement = null;
    var rec = speechRec;
    speechRec = null;
    speechListening = false;
    suiteMicro(false);
    if (!rec) return;
    if (rec._stableTimer) clearTimeout(rec._stableTimer);
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.stop();
    } catch (error) {}
  }

  function hush() {
    speakToken += 1;
    hearToken += 1;
    clearInterval(speakPump);
    clearTimeout(homeTimer);
    homeTimer = 0;
    homeKeepListening = false;
    annulerMinuteurAccueil();
    resumeToken += 1;
    speakingNow = false;
    answerState = null;
    answerHeld = false;
    if (answerTimer) clearTimeout(answerTimer);
    answerTimer = 0;
    listenSink = null;
    fileParole = [];
    paroleEnCours = false;
    pendingChoices = null;
    pendingConfirm = null;
    pendingQui = null;
    clearNudges();
    addingName = false;
    hideSearch();
    hideChoices();
    stopListening("hush");
    couperLecture();
    paroleCoupee = true;
    setVoiceState("");
    lectureRelais = false;
    if (audioRelais) {
      try { audioRelais.pause(); } catch (error) {}
      audioRelais = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (error) {}
    }
  }

  function pauseProbeForSpeech() {
    if (!(mic.running || mic.pending || mic.stream)) return;
    finishStop("Micro du test mis en pause : la reconnaissance vocale prend le micro.");
    mic.stopRequested = true;
  }

  function plainSpoken(text) {
    return String(text || "").toLowerCase()
      .replace(/[àâä]/g, "a").replace(/[éèêë]/g, "e").replace(/[ïî]/g, "i")
      .replace(/[ôö]/g, "o").replace(/[ùûü]/g, "u").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function echoOfPrompt(text) {
    if (!lastSpoken) return false;
    var dt = speechEndedAt ? Date.now() - speechEndedAt : 0;
    if (speechEndedAt && dt > 10000) return false;
    if (!speechEndedAt && Date.now() > echoUntil) return false;
    if (window.Claudia && window.Claudia.estEchoFin) return window.Claudia.estEchoFin(text, lastSpoken, speechEndedAt ? dt : 0);
    return false;
  }

  var dernierTour = null;
  var fileParole = [];
  var paroleEnCours = false;
  var paroleVerrou = "";
  var paroleVerrouAt = 0;
  var paroleCoupee = false;
  var paroleAttenteVoix = 0;

  function speak(text, done, qui) {
    pageActiveA = Date.now();
    debug("parole · appel · " + (qui || "direct"));
    if (finPhraseJoueur) {
      debug("fin de phrase joueur → début de voix de Claudia · " + (Date.now() - finPhraseJoueur) + " ms");
      finPhraseJoueur = 0;
    }
    var propre = String(text || "").replace(/\s+/g, " ").trim();
    var maintenant = Date.now();
    var coupe = paroleCoupee;
    if (window.Ecoute && window.Ecoute.paroleDoublon && window.Ecoute.paroleDoublon(paroleVerrou, propre, maintenant - paroleVerrouAt, { coupe: coupe })) {
      debug("parole · doublon ignoré · " + propre);
      return;
    }
    paroleCoupee = false;
    paroleVerrou = propre;
    paroleVerrouAt = maintenant;
    fileParole.push({ text: text, done: done });
    if (!paroleEnCours) direMaintenant();
  }

  function direMaintenant() {
    if (!fileParole.length) {
      paroleEnCours = false;
      return;
    }
    paroleEnCours = true;
    if (lectureVoix) {
      if (!paroleAttenteVoix) {
        paroleAttenteVoix = setTimeout(function () {
          paroleAttenteVoix = 0;
          direMaintenant();
        }, 80);
      }
      return;
    }
    if (paroleAttenteVoix) {
      clearTimeout(paroleAttenteVoix);
      paroleAttenteVoix = 0;
    }
    var item = fileParole.shift();
    prononcer(item.text, function () {
      var avant = speakToken;
      if (item.done) item.done();
      if (speakToken !== avant) return;
      paroleEnCours = false;
      direMaintenant();
    });
  }

  function marquerEcho(text) {
    lastSpoken = String(text || "");
    echoUntil = Date.now() + 10000;
    if (window.Claudia && window.Claudia.echoApresParole) {
      saidLog = window.Claudia.echoApresParole(saidLog, text, Date.now(), "jouee").list;
    }
  }

  function montrerRepli(text) {
    var dit = $("voice-state");
    if (dit) {
      dit.hidden = false;
      dit.className = "voice-state";
      dit.textContent = text;
    }
    showTranscript(text, false);
  }

  function vouloirRelais() {
    if (voixRelais) return true;
    return !!(window.Enregistre && window.Enregistre.tesla(navigator.userAgent || ""));
  }

  function preparerParole(texte) {
    if (!texte || !window.Enregistre || !window.Enregistre.formaterParler || !window.Config) return;
    var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
    var demande = window.Enregistre.formaterParler({ texte: texte, langue: langue });
    if (!demande.corps.texte || cacheAudio.table[demande.cle]) return;
    var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + demande.url;
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "POST",
        headers: demande.headers,
        body: JSON.stringify(demande.corps)
      });
    } catch (error) { return; }
    Promise.resolve(requete).then(function (res) {
      if (!res || !res.ok) return null;
      return res.blob();
    }).then(function (blob) {
      if (!blob || !blob.size) return;
      cacheAudio = window.Enregistre.cacheParole(cacheAudio, demande.cle, blob, 16);
    }, function () {});
  }

  function bipMicro() {
    if (!bipActif) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtxUnlock) audioCtxUnlock = new AC();
      var ctx = audioCtxUnlock;
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var t = ctx.currentTime;
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (error) {}
  }

  function peindreBandeau(mode) {
    if (mode === "ecoute") {
      if (!bipDeja) {
        bipDeja = true;
        bipMicro();
      }
    } else {
      bipDeja = false;
    }
  }

  function urlMusique() {
    var fichier = window.Musique.FICHIER;
    return window.Version ? window.Version.asset(fichier) : fichier;
  }

  function preparerMusique() {
    if (musiqueOctets || !window.Musique || typeof window.fetch !== "function") return;
    fetch(urlMusique()).then(function (res) {
      if (!res.ok) return null;
      return res.arrayBuffer();
    }).then(function (raw) {
      if (raw) musiqueOctets = raw;
    }, function () {});
  }

  function couperMusique() {
    var jouait = !!(musiqueSource || musiqueElement || musiqueEnDemande);
    musiqueGeneration += 1;
    musiqueEnDemande = false;
    if (musiqueSource) {
      try { musiqueSource.stop(); } catch (error) {}
      try { musiqueSource.disconnect(); } catch (error) {}
      musiqueSource = null;
    }
    if (musiqueGain) {
      try { musiqueGain.disconnect(); } catch (error) {}
      musiqueGain = null;
    }
    if (musiqueElement) {
      try {
        musiqueElement.pause();
        musiqueElement.removeAttribute("src");
        musiqueElement.load();
      } catch (error) {}
      musiqueElement = null;
    }
    if (jouait) debug("musique · arrêt");
  }

  function contexteMusique() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtxUnlock) audioCtxUnlock = new AC();
    if (audioCtxUnlock.state === "suspended" && audioCtxUnlock.resume) {
      try { audioCtxUnlock.resume(); } catch (error) {}
    }
    return audioCtxUnlock;
  }

  function demarrerSource(buffer, generation, boucle) {
    if (generation !== musiqueGeneration) return;
    if (musiqueSource || musiqueElement) {
      musiqueEnDemande = false;
      return;
    }
    var ctx = contexteMusique();
    if (!ctx) {
      repliElement(generation, boucle);
      return;
    }
    try {
      var source = ctx.createBufferSource();
      var gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = boucle !== false;
      gain.gain.value = window.Musique.niveau();
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      musiqueSource = source;
      musiqueGain = gain;
      musiqueEnDemande = false;
      appliquerFond();
      debug("musique · lecture");
    } catch (error) {
      repliElement(generation, boucle);
    }
  }

  function repliElement(generation, boucle) {
    if (generation !== musiqueGeneration || musiqueSource || musiqueElement) return;
    var audio = new Audio(urlMusique());
    audio.loop = boucle !== false;
    audio.volume = window.Musique.niveau();
    musiqueElement = audio;
    musiqueEnDemande = false;
    appliquerFond();
    var joue = audio.play();
    if (joue && typeof joue.then === "function") joue.then(function () {}, function () {});
    debug("musique · lecture");
  }

  function decoderMusique(raw, generation, boucle) {
    if (generation !== musiqueGeneration) return;
    var ctx = contexteMusique();
    if (!ctx || typeof ctx.decodeAudioData !== "function") {
      repliElement(generation, boucle);
      return;
    }
    var copie = raw.slice(0);
    var promis;
    try { promis = ctx.decodeAudioData(copie); } catch (error) { promis = null; }
    if (promis && typeof promis.then === "function") {
      promis.then(function (buffer) {
        musiqueBuffer = buffer;
        demarrerSource(buffer, generation, boucle);
      }, function () { repliElement(generation, boucle); });
      return;
    }
    ctx.decodeAudioData(copie, function (buffer) {
      musiqueBuffer = buffer;
      demarrerSource(buffer, generation, boucle);
    }, function () { repliElement(generation, boucle); });
  }

  function lancerMusique(boucle) {
    if (musiqueSource || musiqueElement || musiqueEnDemande || !window.Musique) return;
    var generation = musiqueGeneration;
    musiqueEnDemande = true;
    if (musiqueBuffer) {
      demarrerSource(musiqueBuffer, generation, boucle);
      return;
    }
    if (musiqueOctets) {
      decoderMusique(musiqueOctets, generation, boucle);
      return;
    }
    fetch(urlMusique()).then(function (res) {
      if (!res.ok) throw new Error("http");
      return res.arrayBuffer();
    }).then(function (raw) {
      musiqueOctets = raw;
      decoderMusique(raw, generation, boucle);
    }, function () {
      repliElement(generation, boucle);
    });
  }

  function planMusique(evenement) {
    if (!window.Musique || typeof window.Musique.plan !== "function") return;
    if (evenement === "commencer") sessionMusique = true;
    if (evenement === "accueil") sessionMusique = false;
    var decision = window.Musique.plan({
      evenement: evenement,
      actif: musiqueActive,
      enCours: !!(sessionMusique || setup || (game && game.started))
    });
    if (decision.action === "jouer") lancerMusique(decision.boucle);
    else if (decision.action === "arreter") couperMusique();
  }

  function parlerParRelais(text, token, goListen) {
    lectureRelais = true;
    debug("parole · relais · début");
    var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
    var demande = window.Enregistre.formaterParler({ texte: text, langue: langue });
    var rate = false;
    function echec(message) {
      if (rate || token !== speakToken) return;
      rate = true;
      lectureRelais = false;
      debug("parole · relais · erreur · " + message);
      if (noterCredits(message)) return;
      debug("parole repli · texte à l'écran");
      repliParole = true;
      montrerRepli(text);
      goListen("repli");
    }
    function jouer(blob) {
      if (token !== speakToken) return;
      var url = URL.createObjectURL(blob);
      var audio = new Audio(url);
      audioRelais = audio;
      var anticipe = false;
      audio.onplaying = function () {
        if (token !== speakToken) return;
        marquerEcho(text);
      };
      audio.ontimeupdate = function () {
        if (anticipe || token !== speakToken || !audio.duration || !isFinite(audio.duration)) return;
        var planVoix = window.Enregistre && window.Enregistre.planEcouteApresVoix
          ? window.Enregistre.planEcouteApresVoix({ mode: modeEffectif() })
          : { anticiper: true };
        if (!planVoix.anticiper) return;
        var reste = Math.round((audio.duration - audio.currentTime) * 1000);
        if (reste > 180 || reste < 40) return;
        anticipe = true;
        rate = true;
        speechTail = true;
        debug("écart parole→écoute " + reste + " ms avant la fin");
        lectureRelais = false;
        goListen("anticipé");
      };
      audio.onended = function () {
        if (token !== speakToken) return;
        debug("parole · relais · fin");
        try { URL.revokeObjectURL(url); } catch (error) {}
        audioRelais = null;
        if (anticipe) {
          lectureRelais = false;
          return;
        }
        rate = true;
        setTimeout(function () {
          lectureRelais = false;
          goListen("relais");
        }, 600);
      };
      audio.onerror = function () {
        try { URL.revokeObjectURL(url); } catch (error) {}
        echec("lecture");
      };
      var promesse = audio.play();
      if (promesse && promesse.then) {
        promesse.then(function () {}, function (error) {
          echec(window.Enregistre.erreurMessage(error));
        });
      }
    }
    if (cacheAudio.table[demande.cle]) {
      jouer(cacheAudio.table[demande.cle]);
      return;
    }
    var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + demande.url;
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "POST",
        headers: demande.headers,
        body: JSON.stringify(demande.corps)
      });
    } catch (error) {
      echec(window.Enregistre.erreurMessage(error));
      return;
    }
    Promise.resolve(requete).then(function (res) {
      if (!res.ok) {
        return res.json().then(function (corps) {
          var message = (corps && (corps.erreur || corps.error)) || ("HTTP " + res.status);
          throw new Error(typeof message === "string" ? message : ("HTTP " + res.status));
        }, function () {
          throw new Error("HTTP " + res.status);
        });
      }
      return res.blob();
    }).then(function (blob) {
      if (token !== speakToken) return;
      if (!blob || !blob.size) throw new Error("audio vide");
      cacheAudio = window.Enregistre.cacheParole(cacheAudio, demande.cle, blob, 8);
      jouer(blob);
    }).catch(function (error) {
      if (token !== speakToken) return;
      echec(window.Enregistre.erreurMessage(error));
    });
  }

  function prononcer(text, done) {
    var token = ++speakToken;
    var started = Date.now();
    var called = false;
    var basculeRelais = false;
    resumeToken += 1;
    speakingNow = true;
    speechTail = false;
    echoUntil = 0;
    lastSpoken = "";
    answerState = null;
    answerHeld = false;
    if (answerTimer) clearTimeout(answerTimer);
    answerTimer = 0;
    stopListening("parole");
    clearInterval(speakPump);
    function goListen(why) {
      if (token !== speakToken || called) return;
      called = true;
      clearInterval(speakPump);
      speakingNow = false;
      speechEndedAt = Date.now();
      debug("voix · parole fin · " + (speechEndedAt - started) + " ms · " + why);
      if (done) done();
      else setVoiceState("");
    }
    if (!text) {
      debug("parole absente · ");
      goListen("absente");
      return;
    }
    if (vouloirRelais() && window.Enregistre && window.Enregistre.formaterParler) {
      setVoiceState("parle");
      debug("voix · parole début · " + text);
      basculeRelais = true;
      parlerParRelais(text, token, goListen);
      return;
    }
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") {
      debug("parole absente · " + text);
      if (window.Enregistre && window.Enregistre.formaterParler) {
        voixRelais = true;
        basculeRelais = true;
        parlerParRelais(text, token, goListen);
        return;
      }
      goListen("absente");
      return;
    }
    setVoiceState("parle");
    debug("voix · parole début · " + text);
    var portraitVideo = $("portrait-video");
    if (portraitVideo) portraitVideo.muted = true;
    var utter;
    try {
      utter = new SpeechSynthesisUtterance(text);
    } catch (error) {
      goListen("erreur");
      return;
    }
    utter.lang = window.Phrases ? window.Phrases.speechCode() : (speechVoice && speechVoice.lang ? speechVoice.lang : "fr-CA");
    utter.rate = 1.05;
    if (speechVoice) utter.voice = speechVoice;
    var guard = window.Claudia
      ? window.Claudia.speechGuard(text, window.Config && window.Config.DELAIS)
      : { wait: 2500, hard: Math.min(12000, 2500 + String(text).length * 120) };
    var began = false;
    var voiceStartedAt = 0;
    utter.onstart = function () {
      if (token !== speakToken || called) return;
      began = true;
      voiceStartedAt = Date.now();
      marquerEcho(text);
      debug("parole commencée");
      var estimee = window.Claudia && window.Claudia.dureeParole
        ? window.Claudia.dureeParole(text)
        : Math.min(8000, 1200 + String(text).length * 90);
      setTimeout(function () {
        if (token !== speakToken || called || basculeRelais) return;
        debug("parole · onend manquant · durée estimée " + estimee + " ms");
        var planFin = window.Claudia && window.Claudia.finEstimee
          ? window.Claudia.finEstimee({ suite: fileParole.length > 0 })
          : { annuler: fileParole.length === 0 };
        if (planFin.annuler) {
          essaiParole = 1;
          try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (error) {}
          annulationSynth = Date.now();
        } else {
          debug("parole · suite en file · sans couper");
        }
        goListen("onend manquant");
      }, estimee);
      setTimeout(function () {
        if (token !== speakToken || called) return;
        var cut = window.Claudia.speechCut({
          began: true,
          sinceStart: Date.now() - voiceStartedAt,
          hard: guard.hard
        });
        if (!cut.cut) return;
        debug("parole plafond");
        if (cut.cancel) {
          try { window.speechSynthesis.cancel(); } catch (error) {}
        }
        speechTail = false;
        goListen("plafond");
      }, guard.hard);
    };
    utter.onend = function () {
      if (token !== speakToken || called) return;
      speechTail = false;
      var plan = window.Claudia ? window.Claudia.planAfterSpeech({ ended: true, elapsed: Date.now() - started, budget: guard.hard }) : { delay: 250 };
      debug("parole finie, écoute dans " + plan.delay + " ms");
      setTimeout(function () { goListen("fin"); }, plan.delay);
    };
    utter.onerror = function (event) {
      var raison = event && event.error ? event.error : "";
      if (raison === "interrupted" || raison === "canceled" || raison === "cancelled") {
        debug("voix · parole interrompue · " + raison);
        if (essaiParole < 1 && annulationSynth && Date.now() - annulationSynth < 800 && token === speakToken) {
          essaiParole += 1;
          lancerParole();
        }
        return;
      }
      debug("parole erreur" + (raison ? " · " + raison : ""));
      speechTail = false;
      if (!began && window.Enregistre && window.Enregistre.formaterParler) {
        voixRelais = true;
        basculeRelais = true;
        parlerParRelais(text, token, goListen);
        return;
      }
      debug("parole repli · texte à l'écran");
      repliParole = true;
      montrerRepli(text);
      goListen("repli");
    };
    setTimeout(function () {
      if (token !== speakToken || called || began || basculeRelais) return;
      var cut = window.Claudia.speechCut({ began: false, sinceSpeak: Date.now() - started, wait: guard.wait });
      if (!cut.cut) return;
      debug("parole jamais commencée");
      goListen(cut.why || "attente");
    }, guard.wait);
    speakPump = setInterval(function () {
      if (token !== speakToken) {
        clearInterval(speakPump);
        return;
      }
      try {
        if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch (error) {}
    }, 4000);
    var essaiParole = 0;
    function lancerParole() {
      var attente = 20;
      if (window.Claudia && window.Claudia.paroleSuivante) {
        attente += window.Claudia.paroleSuivante({
          maintenant: Date.now(),
          annuleA: annulationSynth,
          calme: 250
        }).attente;
      }
      setTimeout(function () {
        if (token !== speakToken) return;
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        } catch (error) { goListen("erreur"); }
      }, attente);
    }
    lancerParole();
  }

  function speechOutputBusy() {
    if (speakingNow || lectureRelais || lectureVoix) return true;
    var synth = window.speechSynthesis;
    return !!(synth && (synth.speaking || synth.pending));
  }

  function sinkAlive() {
    return !!(listenSink && listenSink.token === hearToken);
  }

  function armAnswer() {
    if (answerTimer) clearTimeout(answerTimer);
    if (!answerState || !answerState.text) return;
    var delais = window.Config && window.Config.DELAIS;
    var grace = window.Ecoute.graceApres
      ? window.Ecoute.graceApres(answerState.text, delais, false, { arrive: true })
      : window.Ecoute.graceFor(answerState.text, delais);
    var wait = answerState.at + grace - Date.now();
    if (wait < 0) wait = 0;
    answerTimer = setTimeout(commitAnswer, wait);
  }

  function nameHints() {
    var list = [];
    var i;
    if (setup && setup.names) {
      for (i = 0; i < setup.names.length; i++) list.push(setup.names[i]);
    }
    if (game && game.players) {
      for (i = 0; i < game.players.length; i++) {
        if (game.players[i] && game.players[i].name) list.push(game.players[i].name);
      }
    }
    return list;
  }

  function hearFragment(text, isFinal, alternatives) {
    if (!text || !sinkAlive()) return;
    dernierSonJoueur = Date.now();
    if (echoOfPrompt(text) || (window.Claudia && window.Claudia.isEcho(saidLog, text, Date.now()))) {
      debug("comprehension · rejeté · raison=écho de Claudia · " + text);
      return;
    }
    var purpose = listenSink ? listenSink.purpose : "";
    if ((purpose === "tour" || purpose === "joueur") && window.Ecoute.tropCourt && window.Ecoute.tropCourt(text, { isFinal: !!isFinal })) {
      debug("écoute · trop court · " + text);
      showTranscript(text, true);
      if (isFinal && speechRec) speechRec._interim = "";
      return;
    }
    if ((purpose === "nombre" || purpose === "joueur" || purpose === "memes") && window.Ecoute.jugerEntendu) {
      var juge = window.Ecoute.jugerEntendu(purpose, text);
      if (juge.action === "ignorer") {
        var motsEntendus = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
        var tropLong = motsEntendus > 4 || (purpose === "joueur" && motsEntendus > 3);
        if (isFinal || tropLong) {
          debug("comprehension · rejeté · " + juge.raison + " · " + text);
          refuserEntendu();
          return;
        }
        showTranscript(text, true);
        return;
      }
    }
    if (purpose === "joueur" && window.Ecoute.judgeName) {
      var judged = window.Ecoute.judgeName(text, {
        names: nameHints(),
        isFinal: !!isFinal,
        purpose: "joueur",
        alternatives: alternatives && alternatives.length ? alternatives : [text]
      });
      if (judged.action === "wait") {
        showTranscript(text, true);
        return;
      }
      if (judged.action === "again") {
        showTranscript(text, true);
        if (isFinal && sinkAlive()) {
          if (speechRec) {
            speechRec._settled = true;
            speechRec._gotFinal = true;
          }
          answerState = null;
          listenSink.onFinal("");
        }
        return;
      }
      text = judged.text;
      if (judged.ready) isFinal = true;
    }
    var before = answerState && answerState.text ? answerState.text : "";
    var now = Date.now();
    answerState = window.Ecoute.noteFragment(answerState, text, now, { isFinal: !!isFinal });
    if (alternatives && alternatives.length) answerState.alts = alternatives;
    var grew = window.Noms.normalizeName(answerState.text) !== window.Noms.normalizeName(before);
    var graceMontree = window.Ecoute.graceApres
      ? window.Ecoute.graceApres(answerState.text, window.Config && window.Config.DELAIS, !!isFinal, { arrive: !isFinal })
      : window.Ecoute.graceFor(answerState.text, window.Config && window.Config.DELAIS);
    debug("fragment · " + answerState.text + " · grâce " + graceMontree + " ms");
    clearNudges();
    showTranscript(answerState.text, !isFinal);
    if (purpose === "tour") speculerNom(answerState.text);
    if (isFinal && purpose === "tour") {
      setTimeout(function () {
        if (!answerState || !sinkAlive()) return;
        answerState.at = Date.now() - 100000;
        commitAnswer();
      }, graceMontree);
      return;
    }
    if (purpose === "joueur") {
      if (isFinal) {
        answerState.at = Date.now() - 100000;
        commitAnswer();
      } else if (grew) {
        answerHeld = false;
        armAnswer();
      }
      return;
    }
    if ((purpose === "qui" || purpose === "ajout") && window.Ecoute.planIndice) {
      var indice = window.Ecoute.planIndice({ purpose: purpose, text: answerState.text, isFinal: !!isFinal });
      debug("comprehension · " + purpose + " · " + indice.raison + " · " + answerState.text);
      if (indice.action === "attendre") {
        showTranscript(answerState.text, true);
        if (purpose === "qui" && indice.delai) {
          answerState.at = Date.now();
          if (answerTimer) clearTimeout(answerTimer);
          answerTimer = setTimeout(function () {
            if (!answerState || !sinkAlive()) return;
            var encore = window.Ecoute.planIndice({ purpose: "qui", text: answerState.text, isFinal: true });
            debug("comprehension · qui · " + encore.raison);
            if (encore.action !== "accepter") {
              var suite = window.Ecoute.suiteMinuteur ? window.Ecoute.suiteMinuteur(encore) : { action: "relancer" };
              debug("écoute · minuteur sans décision · " + suite.action);
              answerState = null;
              answerTimer = 0;
              if (suite.action === "relancer" && game.started) fireNudge("relance");
              else if (sinkAlive() && listenSink) listen(purpose, listenSink.onFinal);
              return;
            }
            commitAnswer();
          }, indice.delai);
        }
        return;
      }
      if (indice.action === "accepter" && purpose === "qui") {
        answerState.at = Date.now() - 100000;
        commitAnswer();
        return;
      }
    }
    if (listenSink && window.Ecoute.answerComplete(listenSink.purpose, answerState.text, shortAnswerAsk())) {
      debug("réponse courte · " + answerState.text);
      answerState.at = Date.now() - 100000;
      commitAnswer();
      return;
    }
    if (!grew) return;
    if (answerHeld) debug("nom allongé pendant la recherche · " + answerState.text);
    answerHeld = false;
    armAnswer();
  }

  function refuserEntendu() {
    var purpose = listenSink ? listenSink.purpose : "";
    var suite = listenSink ? listenSink.onFinal : null;
    answerState = null;
    answerHeld = false;
    if (answerTimer) clearTimeout(answerTimer);
    answerTimer = 0;
    if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") {
      stopListening();
      if (suite) suite("");
      return;
    }
    var phrase = window.Ecoute.PHRASE_RECOMMENCE || "Je n'ai pas compris, redis-le";
    var avis = $("voice-state");
    if (avis) {
      avis.hidden = false;
      avis.className = "voice-state";
      avis.textContent = phrase;
    }
    var ligne = $("heard-line");
    if (ligne) ligne.textContent = phrase;
    stopListening();
    if (!suite) return;
    setTimeout(function () {
      if (!sinkAlive()) return;
      listen(purpose, suite, 0, "", 0, false, false);
    }, 400);
  }

  function shortAnswerAsk() {
    return {
      count: function (text) { return window.Noms.parseSpokenCount(text); },
      yesNo: function (text) {
        var pole = window.Noms.spokenPolarity(text);
        return pole === "oui" || pole === "non";
      },
      name: function (text) {
        var judged = window.Ecoute.judgeName(text, { names: nameHints(), isFinal: true, stable: true });
        return judged.action === "accept" || judged.action === "correct";
      }
    };
  }

  function commitAnswer() {
    answerTimer = 0;
    if (answerHeld || !sinkAlive() || !answerState || !window.Ecoute.fragmentReady(answerState, Date.now())) return;
    var text = answerState.text;
    dernieresLectures = answerState.alts || [];
    var delay = Date.now() - answerState.at;
    var sink = listenSink;
    answerHeld = true;
    if (speechRec) {
      speechRec._gotFinal = true;
      speechRec._settled = true;
    }
    debug("accepté · " + text + " · " + delay + " ms");
    debug("écoute ouverte pendant la recherche");
    showTranscript(text, false);
    logHeard(sink.purpose, text);
    sink.onFinal(String(text).trim());
  }

  function altsBruts(event) {
    var out = [];
    var results = event && event.results;
    var row, n, i, alt;
    if (!results || !results.length) return out;
    row = results[results.length - 1];
    n = row && typeof row.length === "number" ? row.length : 0;
    for (i = 0; i < n && out.length < 10; i++) {
      alt = row[i];
      if ((!alt || typeof alt !== "object") && row.item) alt = row.item(i);
      if (!alt || !alt.transcript) continue;
      out.push({
        transcript: String(alt.transcript),
        confidence: typeof alt.confidence === "number" ? alt.confidence : 0,
        final: !!row.isFinal
      });
    }
    return out;
  }

  function journaliserResultat(event, purpose, lang) {
    var alts = altsBruts(event);
    var i, bit;
    var final = false;
    if (event && event.results && event.results.length) {
      var row = event.results[event.results.length - 1];
      final = !!(row && row.isFinal);
    }
    if (!alts.length) {
      debug("voix · result · vide · final=" + (final ? "oui" : "non") + " · but=" + purpose + " · langue=" + lang);
      return;
    }
    for (i = 0; i < alts.length; i++) {
      bit = alts[i];
      debug("voix · result · final=" + (final ? "oui" : "non") + " · alt=" + (i + 1) + " · confiance=" + bit.confidence + " · " + bit.transcript + " · but=" + purpose + " · langue=" + lang + " · claudia=" + (speakingNow ? "parle" : "silence"));
    }
  }

  function reglageEcoute() {
    try {
      var valeur = localStorage.getItem("rth-ecoute-mode");
      if (valeur === "navigateur" || valeur === "grok" || valeur === "auto") return valeur;
    } catch (error) {}
    return "auto";
  }

  function peindreModeEcoute() {
    var select = $("ecoute-mode");
    if (!select) return;
    select.value = reglageEcoute();
  }

  function memoriserBascule(pourquoi) {
    if (reglageEcoute() === "grok") return;
    try { localStorage.setItem("rth-ecoute-mode", "grok"); } catch (error) {}
    peindreModeEcoute();
    debug("enreg · bascule · " + pourquoi);
  }

  function reglageMicro() {
    try {
      var valeur = localStorage.getItem("rth-micro-flux");
      if (valeur === "rouvrir") return "rouvrir";
    } catch (error) {}
    return "garder";
  }

  function peindreMicroFlux() {
    var select = $("micro-flux");
    if (!select) return;
    select.value = reglageMicro();
  }

  function suiteMicro(ecoute) {
    if (microIdle) {
      clearTimeout(microIdle);
      microIdle = 0;
    }
    if (ecoute || !window.Enregistre || !window.Enregistre.planMicro) return;
    var plan = window.Enregistre.planMicro({
      reglage: reglageMicro(),
      flux: true,
      ecoute: false,
      sansEcouteMs: 0,
      accueil: atHome()
    });
    if (plan.action === "fermer" && window.Enregistre.relacher()) {
      debug("enreg · micro · fermé · " + plan.raison);
      return;
    }
    microIdle = setTimeout(function () {
      microIdle = 0;
      if (speechListening || !window.Enregistre) return;
      var suite = window.Enregistre.planMicro({
        reglage: reglageMicro(),
        flux: true,
        ecoute: false,
        sansEcouteMs: 30000,
        accueil: atHome()
      });
      if (suite.action === "fermer" && window.Enregistre.relacher()) {
        debug("enreg · micro · fermé · " + suite.raison);
      }
    }, 30000);
  }

  function modeEffectif() {
    if (!window.Enregistre) return "navigateur";
    var mode = window.Enregistre.choisirMode({
      reglage: reglageEcoute(),
      reseauSuite: reseauSuite,
      tesla: window.Enregistre.tesla(navigator.userAgent || "")
    });
    if (mode === "grok" && reglageEcoute() === "auto" && window.Enregistre.tesla(navigator.userAgent || "")) {
      memoriserBascule("tesla");
    }
    return mode;
  }

  function ecouterParEnregistrement(purpose, onFinal, token, lang, verrou) {
    var gen = enregGeneration;
    var garde = { pending: "", fini: false, essais: 0, partielTenu: false };
    if (ecouteTour.cle === String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "")) {
      garde.pending = ecouteTour.pending || "";
      garde.essais = ecouteTour.essais || 0;
      garde.partielTenu = !!ecouteTour.partielTenu;
    } else {
      ecouteTour = { pending: "", essais: 0, partielTenu: false, cle: String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "") };
    }
    var ticket = 0;
    var prochain = 0;
    var fileSuite = [];
    var tourne = false;
    var transcriptions = 0;
    function vivant() {
      return token === hearToken && verrou === ecouteVerrou && gen === enregGeneration;
    }
    function pensee() {
      return !!(window.Ecoute && window.Ecoute.suitLaPensee && window.Ecoute.suitLaPensee(purpose));
    }
    function marquerSon() {
      dernierSonJoueur = Date.now();
      pageActiveA = Date.now();
    }
    function noterHesitation() {
      var delai = 8000;
      var d = window.Config && window.Config.DELAIS ? window.Config.DELAIS : {};
      if (game.started && window.Noms && window.Noms.delaiTour) {
        delai = window.Noms.delaiTour(game.history ? game.history.length : 0, {
          base: d.attenteBase,
          pas: d.attentePas,
          plafond: d.attentePlafond
        });
      }
      hesitationJusqua = Date.now() + delai;
      marquerSon();
      if (game.started) armNudges();
    }
    function cleTour() {
      return String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "");
    }
    function syncGarde() {
      if (ecouteTour.cle !== cleTour()) {
        ecouteTour = { pending: "", essais: 0, partielTenu: false, cle: cleTour() };
      }
      garde.pending = ecouteTour.pending;
      garde.essais = ecouteTour.essais;
      garde.partielTenu = ecouteTour.partielTenu;
    }
    function sauverGarde() {
      ecouteTour.pending = garde.pending || "";
      ecouteTour.essais = garde.essais || 0;
      ecouteTour.partielTenu = !!garde.partielTenu;
      ecouteTour.cle = cleTour();
    }
    function ouvrirSiLibre() {
      if (!vivant() || creditsCoupes || garde.fini) return;
      if (enregistrement) {
        garde.reprendreApresFermeture = true;
        return;
      }
      garde.reprendreApresFermeture = false;
      if (!ouvrirSession()) listen(purpose, onFinal, 1, lang, 0, false, false);
    }
    function reprendreMemeTour() {
      sauverGarde();
      garde.reprendreApresFermeture = true;
      ouvrirSiLibre();
    }
    function reprendreApresFermeture() {
      if (!garde.reprendreApresFermeture || garde.fini) return;
      ouvrirSiLibre();
    }
    function validerTexte(texte) {
      var propre = String(texte || "").replace(/\s+/g, " ").trim();
      if (!propre || garde.fini) return;
      garde.fini = true;
      garde.pending = "";
      ecouteTour.pending = "";
      ecouteTour.essais = 0;
      ecouteTour.partielTenu = false;
      hesitationJusqua = 0;
      videsSuite = 0;
      if (!enregistrement && gen === enregGeneration) speechListening = false;
      setVoiceState("");
      hearFragment(propre, true, [propre]);
    }
    function textePartiel(texte) {
      var propre = String(texte || "").replace(/\s+/g, " ").trim();
      var mots;
      if (!propre || purpose !== "tour") return false;
      mots = propre.split(/\s+/).filter(Boolean);
      if (mots.length !== 1) return false;
      if (window.Noms && window.Noms.commandOf && window.Noms.commandOf(propre)) return false;
      if (window.Noms && window.Noms.debutDeNomConnu && window.Noms.debutDeNomConnu(propre)) return true;
      if (window.Noms && window.Noms.mononymeConnu && window.Noms.mononymeConnu(propre)) return false;
      if (garde.pending) return true;
      return false;
    }
    function passerFile() {
      var i, item;
      if (tourne) return;
      for (i = 0; i < fileSuite.length; i++) {
        if (fileSuite[i].n !== prochain) continue;
        item = fileSuite.splice(i, 1)[0];
        prochain += 1;
        tourne = true;
        try { item.travail(); } catch (error) {
          debug("écoute · suite · " + (error && error.message ? error.message : "erreur"));
        }
        tourne = false;
        passerFile();
        return;
      }
    }
    function quandPret(n, travail) {
      fileSuite.push({ n: n, travail: travail });
      passerFile();
    }
    function finTranscription() {
      transcriptions = Math.max(0, transcriptions - 1);
      transcriptionEnCours = transcriptions > 0;
    }
    function relancerEcoute(delai) {
      setTimeout(function () {
        if (!vivant() || creditsCoupes || enregistrement) return;
        if (!ouvrirSession()) listen(purpose, onFinal, 1, lang, 0, false, false);
      }, delai);
    }
    function montrerErreur(texte) {
      var avis = $("voice-state");
      setVoiceState("");
      if (avis) {
        avis.hidden = false;
        avis.className = "voice-state";
        avis.textContent = texte;
      }
      var ligne = $("heard-line");
      if (ligne) ligne.textContent = texte;
    }
    function couperSuite(suiteSession) {
      if (!suiteSession || !suiteSession.stop) return;
      suiteSession.ignore = true;
      try { suiteSession.stop(); } catch (error) {}
    }
    function traiterReponse(rep, debutHttp, suiteSession) {
      if (!vivant() || garde.fini) {
        couperSuite(suiteSession);
        return;
      }
      var decision = window.Enregistre.suiteApresReponse(rep.status, rep.corps);
      var ms = Date.now() - debutHttp;
      var plan = null;
      var brut = decision.action === "entendre" ? decision.texte : "";
      if ((decision.action === "entendre" || decision.action === "vide") && window.Ecoute && window.Ecoute.planSuitePrise) {
        plan = window.Ecoute.planSuitePrise({
          texte: brut,
          suiteCommencee: !!(suiteSession && suiteSession.parle)
        });
      }
      if (plan && plan.action !== "accepter") {
        debug(decision.journal + " · " + ms + " ms · " + plan.raison);
        creditsEchecs = 0;
        if (plan.raison === "vide" && pensee()) {
          garde.essais = (garde.essais || 0) + 1;
          sauverGarde();
          var planVide = window.Enregistre.planRelanceTranscription
            ? window.Enregistre.planRelanceTranscription({ essais: garde.essais, langue: langUi() })
            : { action: "relancer" };
          if (planVide.action === "arreter") {
            couperSuite(suiteSession);
            montrerErreur(planVide.phrase);
            if (planVide.phrase) {
              speak(planVide.phrase, function () {
                if (game.started) listenTurn();
              }, "relance-courte");
            }
            return;
          }
          if (noterVide("transcription")) {
            couperSuite(suiteSession);
            return;
          }
        }
        if (plan.action === "tenir") {
          garde.pending = window.Ecoute.joindreSuite(garde.pending, plan.texte);
          debug("écoute · suite · " + garde.pending);
        } else if (garde.pending) {
          couperSuite(suiteSession);
          validerTexte(garde.pending);
          return;
        }
        noterHesitation();
        setVoiceState("j-ecoute");
        showTranscript(garde.pending || "J'écoute", true);
        if (!suiteSession) reprendreMemeTour();
        return;
      }
      if ((plan && plan.action === "accepter") || (!plan && decision.action === "entendre")) {
        var entendu = window.Ecoute && window.Ecoute.joindreSuite
          ? window.Ecoute.joindreSuite(garde.pending, plan ? plan.texte : decision.texte)
          : decision.texte;
        if (textePartiel(entendu) && !garde.partielTenu) {
          debug(decision.journal + " · " + ms + " ms · morceau tenu · " + entendu);
          garde.pending = entendu;
          garde.partielTenu = true;
          sauverGarde();
          noterHesitation();
          setVoiceState("j-ecoute");
          showTranscript(garde.pending, true);
          couperSuite(suiteSession);
          reprendreMemeTour();
          return;
        }
        debug(decision.journal + " · " + ms + " ms");
        noterRelaisOk();
        creditsEchecs = 0;
        couperSuite(suiteSession);
        validerTexte(entendu);
        return;
      }
      var resume = window.Ecoute && window.Ecoute.resumeCorps ? window.Ecoute.resumeCorps(rep.corps) : "";
      debug(decision.journal + " · " + ms + " ms · HTTP " + rep.status + (resume ? " · " + resume : ""));
      if (rep.status !== 200 || (rep.corps && (rep.corps.erreur || rep.corps.error))) noterRelaisKo("/ecouter");
      else noterRelaisOk();
      if (noterCredits(decision.journal)) return;
      if (suiteSession && suiteSession.parle) {
        noterHesitation();
        return;
      }
      couperSuite(suiteSession);
      garde.essais = (garde.essais || 0) + 1;
      sauverGarde();
      var planErr = window.Enregistre.planRelanceTranscription
        ? window.Enregistre.planRelanceTranscription({ essais: garde.essais, langue: langUi() })
        : { action: "relancer" };
      if (planErr.action === "arreter") {
        montrerErreur(planErr.phrase || decision.dit);
        if (planErr.phrase) {
          speak(planErr.phrase, function () {
            if (game.started) listenTurn();
          }, "relance-courte");
        }
        return;
      }
      montrerErreur(decision.dit);
      reprendreMemeTour();
    }
    function ouvrirSession() {
      if (!vivant()) return null;
      if (!window.Enregistre.peutEnregistrer({ claudia: speakingNow || speechOutputBusy(), cachee: !!document.hidden })) {
        return null;
      }
      speechListening = true;
      suiteMicro(true);
      var session = window.Enregistre.demarrer({
        reglage: reglageMicro(),
        inscription: purpose === "nombre" || purpose === "joueur" || purpose === "memes",
        attenteMs: (purpose === "nombre" || purpose === "joueur" || purpose === "memes") && window.Enregistre.ATTENTE_INSCRIPTION_MS ? window.Enregistre.ATTENTE_INSCRIPTION_MS : undefined,
        silenceMs: window.Enregistre.silencePour ? window.Enregistre.silencePour(purpose) : undefined,
        maxMs: window.Enregistre.MAX_MS,
        ignorerMs: window.Enregistre.IGNORER_BIP_MS,
        journal: function (ligne) { debug(ligne); },
        peut: function () {
          return vivant() && window.Enregistre.peutEnregistrer({
            claudia: speakingNow || speechOutputBusy(),
            cachee: !!document.hidden
          });
        },
        onDebut: function () {
          session.parle = true;
          marquerSon();
          debug("enreg · début");
        },
        onNiveau: function (niveau) {
          if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") {
            if (!inscription.niveau || niveau > inscription.niveau) inscription.niveau = niveau;
          }
        }
      });
      session.parle = false;
      session.ticket = ticket++;
      enregistrement = session;
      session.promesse.then(function (prise) {
        if (enregistrement === session) enregistrement = null;
        if (session.ignore) {
          quandPret(session.ticket, function () {
            if (!enregistrement && gen === enregGeneration) speechListening = false;
            essayerLecture();
            reprendreApresFermeture();
          });
          return;
        }
        if (!vivant()) {
          quandPret(session.ticket, function () {
            debug("écoute · annulée · jeton périmé" + (prise && prise.pourquoi ? " · " + prise.pourquoi : ""));
            if (!enregistrement && gen === enregGeneration) speechListening = false;
          });
          return;
        }
        if (!prise || !prise.blob || !prise.blob.size) {
          quandPret(session.ticket, function () {
          if (garde.fini) return;
          if (!enregistrement && gen === enregGeneration) speechListening = false;
          suiteMicro(!!enregistrement);
          essayerLecture();
          if (prise && (prise.pourquoi === "trop court" || prise.pourquoi === "silencieux")) {
            debug("enreg · ignoré · " + prise.pourquoi + " · " + (prise.ms || 0) + " ms · niveau " + (prise.niveauMax || 0));
          } else {
            debug("enreg · fin · " + (prise && prise.ms ? prise.ms : 0) + " ms · 0 Ko · niveau " + (prise && prise.niveauMax ? prise.niveauMax : 0));
          }
          if (garde.pending) {
            validerTexte(garde.pending);
            return;
          }
          if ((purpose === "nombre" || purpose === "joueur" || purpose === "memes") && prise && (prise.pourquoi === "trop court" || prise.pourquoi === "silencieux")) {
            retourPriseFaible(purpose);
            return;
          }
          var vraiSilence = !prise || prise.pourquoi === "attente";
          if (pensee() && prise && prise.pourquoi === "attente" && noterVide("attente")) return;
          if (vraiSilence && (purpose === "nombre" || purpose === "joueur" || purpose === "memes")) {
            suiteSilenceInscription(purpose, onFinal, lang);
            return;
          }
          if (!vraiSilence && pensee()) noterHesitation();
          relancerEcoute(200);
          });
          return;
        }
        var ko = prise.blob.size / 1024;
        var koTexte = ko >= 10 ? String(Math.round(ko)) : String(Math.round(ko * 10) / 10);
        debug("enreg · fin · " + prise.ms + " ms · " + koTexte + " Ko · niveau " + (prise.niveauMax || 0));
        partagerExtrait(prise.blob);
        var suiteSession = pensee() ? ouvrirSession() : null;
        if (!suiteSession && !enregistrement && gen === enregGeneration) speechListening = false;
        suiteMicro(!!enregistrement);
        essayerLecture();
        setVoiceState("transcrit");
        showTranscript("Je transcris", true);
        var envoi = window.Enregistre.formaterEnvoi({
          langue: lang,
          type: prise.blob.type,
          octets: prise.blob.size
        });
        var debutHttp = Date.now();
        var url = String(window.Config.RELAIS_URL || "").replace(/\/$/, "") + envoi.url;
        var controle = typeof AbortController === "function" ? new AbortController() : null;
        var coupeHttp = setTimeout(function () {
          if (controle) controle.abort();
        }, window.Enregistre.ECOUTER_MS || 8000);
        transcriptions += 1;
        transcriptionEnCours = true;
        var requete;
        try {
          requete = window.fetch.call(window, url, {
            method: "POST",
            headers: {
              "Content-Type": envoi.headers["Content-Type"],
              "Accept": "application/json"
            },
            body: prise.blob,
            signal: controle ? controle.signal : undefined
          });
        } catch (error) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            if (garde.fini || !vivant()) return;
            debug("enreg · erreur · " + window.Enregistre.erreurMessage(error));
            noterRelaisKo("/ecouter");
            if (suiteSession && suiteSession.parle) {
              noterHesitation();
              return;
            }
            couperSuite(suiteSession);
            setVoiceState("");
            setHearStatus(window.Enregistre.erreurMessage(error));
          });
          return;
        }
        Promise.resolve(requete).then(function (res) {
          return res.json().then(function (corps) {
            return { status: res.status, corps: corps };
          }, function () {
            return { status: res.status, corps: {} };
          });
        }).then(function (rep) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            traiterReponse(rep, debutHttp, suiteSession);
          });
        }, function (error) {
          clearTimeout(coupeHttp);
          quandPret(session.ticket, function () {
            finTranscription();
            if (!vivant() || garde.fini) return;
            var message = window.Enregistre.erreurMessage(error);
            if (error && error.name === "AbortError") message = "délai 8 s";
            debug("enreg · erreur · " + message);
            noterRelaisKo("/ecouter");
            if (noterCredits(message)) return;
            if (suiteSession && suiteSession.parle) {
              noterHesitation();
              return;
            }
            couperSuite(suiteSession);
            garde.essais = (garde.essais || 0) + 1;
            sauverGarde();
            var planRelanceTx = window.Enregistre.planRelanceTranscription
              ? window.Enregistre.planRelanceTranscription({ essais: garde.essais, langue: langUi() })
              : { action: "relancer", parler: false };
            setVoiceState("");
            if (planRelanceTx.action === "arreter") {
              setHearStatus(planRelanceTx.phrase || message);
              if (planRelanceTx.parler && planRelanceTx.phrase) {
                speak(planRelanceTx.phrase, function () {
                  if (game.started) listenTurn();
                }, "relance-courte");
              }
              return;
            }
            setHearStatus(message);
            reprendreMemeTour();
          });
        });
      }, function (error) {
        if (enregistrement === session) enregistrement = null;
        quandPret(session.ticket, function () {
          if (session.ignore || garde.fini) return;
          if (!enregistrement && gen === enregGeneration) speechListening = false;
          suiteMicro(false);
          essayerLecture();
          if (!vivant()) {
            debug("écoute · annulée · jeton périmé");
            return;
          }
          var message = window.Enregistre.erreurMessage(error);
          debug("enreg · erreur · " + message);
          setVoiceState("");
          setHearStatus(message);
        });
      });
      return session;
    }
    if (!window.Enregistre.peutEnregistrer({ claudia: speakingNow || speechOutputBusy(), cachee: !!document.hidden })) {
      debug("enreg · retenue · " + (document.hidden ? "page cachée" : "Claudia parle"));
      setTimeout(function () {
        if (!vivant()) return;
        listen(purpose, onFinal, 0, lang, 0, false, false);
      }, 400);
      return false;
    }
    if (ecouteTour.cle !== String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "")) {
      ecouteTour = { pending: "", essais: 0, partielTenu: false, cle: String(purpose || "") + "|" + String(game && game.turn) + "|" + String(game && game.required || "") };
    }
    listenSink = { token: token, onFinal: onFinal, purpose: purpose };
    if (purpose === "nombre" || purpose === "joueur" || purpose === "memes") inscription.ecouteDepuis = Date.now();
    setVoiceState("j-ecoute");
    showTranscript("J'écoute", true);
    if (!ouvrirSession()) {
      setTimeout(function () {
        if (!vivant()) return;
        listen(purpose, onFinal, 0, lang, 0, false, false);
      }, 400);
    }
    return true;
  }

  function listen(purpose, onFinal, attempt, lang, waited, settled, gesture) {
    var verrou = ++ecouteVerrou;
    if (gesture === undefined) gesture = !!listenFromGesture;
    if (userPaused && !gesture && purpose !== "pause") return false;
    if (gesture) userPaused = false;
    var token = hearToken;
    attempt = attempt || 0;
    lang = lang || (window.Phrases ? window.Phrases.speechCode() : "fr-CA");
    waited = waited || 0;
    listenFromGesture = false;
    var gate = window.Ecoute.mayStartListen({
      embedded: micEmbedded,
      gesture: gesture,
      denied: micDenied,
      lastAsk: micLastAsk,
      now: Date.now()
    });
    if (!gate.ok) {
      setVoiceState("");
      paintMic("neutre");
      if (gate.reason === "denied" || micEmbedded) showVoiceFallback();
      return false;
    }
    if (purpose !== "accueil" && remoteTurn()) {
      holdHostMic(game.players[game.turn]);
      return false;
    }
    if (speakingNow || (speechOutputBusy() && waited < 25)) {
      if (!waited) debug("voix · retenue · Claudia parle · but=" + purpose);
      setTimeout(function () {
        if (token !== hearToken) return;
        listen(purpose, onFinal, attempt, lang, waited + 1, settled, gesture);
      }, 80);
      return false;
    }
    if (purpose !== "pause" && !speechListening && !enregistrement && (lectureVoix || fileVoix.length)) {
      if (!lectureVoix && !claudiaOccupe() && !userPaused) essayerLecture();
      if (!waited) debug("voix · retenue · extrait à distance · but=" + purpose);
      setTimeout(function () {
        if (token !== hearToken) return;
        listen(purpose, onFinal, attempt, lang, waited + 1, settled, gesture);
      }, 80);
      return false;
    }
    if (!settled) {
      var gap = speechTail ? 0 : 50;
      if (mic.running || mic.pending || mic.stream) {
        pauseProbeForSpeech();
        gap = Math.max(gap, 160);
        debug("micro du test libéré avant l'écoute");
      }
      if (repliParole) {
        gap = Math.max(gap, 600);
        repliParole = false;
      }
      if (gap === 0) {
        listen(purpose, onFinal, attempt, lang, waited, true, gesture);
        return false;
      }
      setTimeout(function () {
        if (token !== hearToken) return;
        if (speechEndedAt) {
          debug("écart parole→écoute " + (Date.now() - speechEndedAt) + " ms");
          speechEndedAt = 0;
        }
        listen(purpose, onFinal, attempt, lang, waited, true, gesture);
      }, gap);
      return false;
    }
    if (speechListening) {
      if (speakingNow || speechOutputBusy()) {
        debug("voix · ouverture ignorée · déjà ouverte · but=" + purpose);
        return false;
      }
      debug("voix · réouverture · déjà ouverte · but=" + purpose);
      stopListening();
    }
    if (noterRafale("écoute " + purpose)) {
      debug("voix · ouverture arrêtée · boucle · but=" + purpose);
      return false;
    }
    stopListening();
    listenPaused = null;
    if (window.Enregistre) {
      var modeChoisi = modeEffectif();
      var forceDistance = !!(window.Rejeu && window.Rejeu.forcerEnregistrement({
        role: roomRole,
        joueurs: game.players,
        mode: modeChoisi,
        but: purpose
      }));
      if (forceDistance) modeChoisi = "grok";
      debug("écoute · mode · " + modeChoisi + " · " + window.Enregistre.raisonMode({
        reglage: reglageEcoute(),
        tesla: window.Enregistre.tesla(navigator.userAgent || ""),
        reseauSuite: reseauSuite
      }) + (forceDistance ? " · distance" : ""));
      if (modeChoisi === "grok") return ecouterParEnregistrement(purpose, onFinal, token, lang, verrou);
    }
    function alive() { return token === hearToken && verrou === ecouteVerrou; }
    function follow(plan, nextLang) {
      if (!alive() || !plan) return;
      if (plan.action === "hold" || plan.action === "done") return;
      if (plan.action === "again") {
        if (plan.message) setHearStatus(plan.message);
        var stamp = resumeToken;
        var holds = 0;
        debug("écoute relance " + plan.attempt + " · " + plan.delay + " ms");
        function retryLater() {
          if (!alive() || stamp !== resumeToken) return;
          if (holds < 15 && speechOutputBusy()) {
            holds += 1;
            debug("écoute relance reportée · " + purpose);
            setTimeout(retryLater, 80);
            return;
          }
          listen(purpose, onFinal, plan.attempt, nextLang || lang, 0, false, false, true);
        }
        setTimeout(retryLater, Math.max(200, plan.delay || 0));
        return;
      }
      listenPaused = { purpose: purpose, onFinal: onFinal, lang: nextLang || lang };
      if (plan.action === "gesture") {
        if (purpose === "accueil") {
          homeNeedsGesture = true;
          setVoiceState("geste");
        } else {
          setVoiceState("");
          setHearStatus(plan.message);
        }
        return;
      }
      homeNeedsGesture = false;
      setVoiceState("");
      setHearStatus(plan.message || "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape.");
    }
    var Ctor = RecognitionCtor();
    if (!Ctor) {
      debug("écoute impossible · SpeechRecognition absent · " + purpose);
      setVoiceState("");
      setHearStatus("Ce navigateur n'a pas la reconnaissance vocale. Le micro du test, lui, est local.");
      return false;
    }
    pauseProbeForSpeech();
    var rec;
    try {
      rec = new Ctor();
    } catch (error) {
      log("RECONNAISSANCE constructeur " + (error.message || error));
      debug("écoute constructeur " + (error.message || error));
      setVoiceState("");
      setHearStatus("La reconnaissance n'a pas démarré. Tape ta réponse.");
      return false;
    }
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 10;
    rec._gotFinal = false;
    rec._settled = false;
    rec._interim = "";
    rec._alts = [];
    rec._startedAt = Date.now();
    speechRec = rec;
    if (!arguments[7]) {
      answerState = null;
      answerHeld = false;
      if (answerTimer) clearTimeout(answerTimer);
      answerTimer = 0;
      showTranscript("", true);
    }
    if (micEmbedded) micLastAsk = Date.now();
    listenSink = { token: token, onFinal: onFinal, purpose: purpose };
    debug("voix · ouverture · but=" + purpose + " · langue=" + lang + " · claudia=" + (speakingNow ? "parle" : "silence") + " · micro=" + (micDenied ? "bloqué" : "demandé") + " · niveau=" + (mic.stream ? "flux présent" : "indisponible"));
    var audioParti = 0;
    function marquer(nom) {
      rec["on" + nom] = function () {
        if (!alive()) return;
        if (nom === "audiostart") audioParti = Date.now();
        if (nom === "soundstart" || nom === "speechstart") dernierSonJoueur = Date.now();
        var delaiSon = nom === "soundstart" && audioParti ? " · délai " + (Date.now() - audioParti) + " ms" : "";
        debug("voix · " + nom + delaiSon + " · but=" + purpose + " · langue=" + lang + " · claudia=" + (speakingNow || speechOutputBusy() ? "parle" : "silence"));
      };
    }
    marquer("audiostart");
    marquer("soundstart");
    marquer("speechstart");
    marquer("speechend");
    marquer("soundend");
    marquer("audioend");
    rec.onnomatch = function () {
      if (!alive()) return;
      debug("voix · nomatch · but=" + purpose + " · langue=" + lang);
    };
    rec.onstart = function () {
      if (!alive()) return;
      speechListening = true;
      reprisesAuto = 0;
      microCoupe = false;
      cacherMicro();
      setVoiceState("ecoute");
      debug("voix · start · but=" + purpose + " · langue=" + lang + " · claudia=" + (speakingNow ? "parle" : "silence"));
    };
    rec.onresult = function (event) {
      if (!alive() || rec._settled) return;
      journaliserResultat(event, purpose, lang);
      var heard = window.Ecoute.absorbSpeech(null, {
        type: "result",
        resultIndex: typeof event.resultIndex === "number" ? event.resultIndex : 0,
        results: event.results,
        names: nameHints(),
        purpose: purpose
      });
      var bit = heard.text;
      if (purpose !== "accueil" && window.Voix && heard.alternatives && heard.alternatives.length) {
        var choix = window.Voix.choisir(altsBruts(event), {
          noms: nameHints(),
          purpose: purpose,
          estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
        });
        if (choix && choix.texte && choix.action !== "aucun") {
          var motsBit = String(bit || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
          var motsChoix = String(choix.texte || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
          if (!(purpose === "tour" && motsBit > 1 && motsChoix <= 1)) bit = choix.texte;
        }
        if (choix) debug("comprehension · alternatives · " + choix.raison + " · score=" + choix.score + " · " + (choix.texte || ""));
      }
      if (!bit) return;
      rec._interim = bit;
      rec._alts = heard.alternatives || [];
      if (heard.isFinal) reseauSuite = 0;
      hearFragment(bit, heard.isFinal, heard.alternatives);
    };
    rec.onerror = function (event) {
      if (!alive() || rec._settled) return;
      var code = event && event.error ? event.error : "inconnu";
      var message = event && event.message ? event.message : "";
      journalVoix("voix", "error · " + code + (message ? " · " + message : "") + " · but=" + purpose + " · enLigne=" + (navigator.onLine ? "oui" : "non"));
      if (code === "network") {
        reseauSuite += 1;
        if (reseauSuite >= 2 && reglageEcoute() === "auto") memoriserBascule("network " + reseauSuite);
      } else if (code !== "aborted" && code !== "no-speech") {
        reseauSuite = 0;
      }
      rec._settled = true;
      if (code === "aborted" && speechRec !== rec) return;
      if (code === "language-not-supported" && lang === "en-CA") {
        follow({ action: "again", delay: 200, attempt: 0, message: "" }, "en-US");
        return;
      }
      if (code === "language-not-supported" && lang !== "fr-FR" && lang !== "en-US") {
        follow({ action: "again", delay: 200, attempt: 0, message: "" }, "fr-FR");
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
        if (code === "not-allowed" || code === "service-not-allowed") micDenied = true;
        debug("micro · refusé · " + code);
        montrerMicro(code);
        return;
      }
      if (code === "aborted" && document.visibilityState === "hidden") {
        microCoupe = true;
        debug("micro · refusé · aborted");
        montrerMicro("aborted");
        return;
      }
      var plan = window.Ecoute.planListenResume({
        code: code,
        attempt: attempt,
        elapsed: Date.now() - rec._startedAt,
        speaking: speakingNow || speechOutputBusy(),
        gotFinal: false,
        embedded: micEmbedded,
        denied: micDenied,
        accueil: purpose === "accueil"
      });
      if (purpose === "accueil" && plan.action === "classique") {
        lancerClassiqueDepuisAccueil(plan.raison || "silence");
        return;
      }
      if (plan.action !== "again") log("RECONNAISSANCE erreur " + code);
      follow(plan, lang);
    };
    rec.onend = function () {
      if (speechRec !== rec) return;
      speechListening = false;
      speechRec = null;
      essayerLecture();
      if (!alive() || rec._settled || rec._gotFinal) return;
      rec._settled = true;
      var kept = window.Ecoute.takeInterim(rec._interim);
      if (kept && window.Ecoute.tropCourt && window.Ecoute.tropCourt(kept, { isFinal: true })) {
        debug("écoute · trop court · " + kept);
        kept = "";
      }
      if (kept && listenSink && listenSink.purpose === "joueur") {
        var judged = window.Ecoute.judgeName(kept, {
          names: nameHints(),
          isFinal: true,
          stable: true,
          alternatives: rec._alts
        });
        if (judged.action === "accept" || judged.action === "correct") {
          hearFragment(judged.text, true, rec._alts);
          return;
        }
        if (judged.action === "again" && sinkAlive()) {
          answerState = null;
          listenSink.onFinal("");
          return;
        }
      }
      if (!sinkAlive()) return;
      var duree = Date.now() - rec._startedAt;
      var planFin = window.Ecoute.planListenResume({
        code: "ended",
        restart: purpose === "accueil" ? false : (!micEmbedded && !micDenied),
        attempt: attempt,
        elapsed: duree,
        speaking: speakingNow || speechOutputBusy(),
        gotFinal: false,
        embedded: micEmbedded,
        denied: micDenied,
        accueil: purpose === "accueil"
      });
      if (purpose === "accueil" && planFin.action === "classique") {
        lancerClassiqueDepuisAccueil(planFin.raison || "silence");
        return;
      }
      var pourquoi = planFin.action === "again"
        ? (duree >= 2500 && duree <= 7000 && !rec._interim
          ? "silence navigateur, session fermée sans résultat, relance"
          : "relance en gardant le fragment")
        : planFin.action;
      debug("voix · end · " + duree + " ms · " + pourquoi + " · but=" + purpose + " · claudia=" + (speakingNow ? "parle" : "silence"));
      follow(planFin, lang);
    };
    try {
      if (!alive()) return false;
      rec.start();
      speechListening = true;
      return true;
    } catch (error) {
      speechRec = null;
      speechListening = false;
      log("RECONNAISSANCE start " + (error.message || error));
      debug("écoute start " + (error.message || error));
      follow(window.Ecoute.planListenResume({
        code: "audio-capture",
        attempt: attempt,
        elapsed: Date.now() - rec._startedAt,
        speaking: speakingNow || speechOutputBusy(),
        gotFinal: false,
        embedded: micEmbedded,
        denied: micDenied
      }), lang);
      return false;
    }
  }

  function turnPrompt() {
    var player = game.players[game.turn];
    if (!player) return "";
    if (categorieActif() && window.Categorie && window.Categorie.annonceTour) {
      return window.Categorie.annonceTour(game.categorieId, player.name, game.required, langUi());
    }
    if (soloActif() && window.Solo && window.Solo.annonceTour) {
      return window.Solo.annonceTour(player.name, game.required, game.niveauId, game.categorieId, langUi());
    }
    if (equipesActif() && window.Equipes) {
      var eqTour = player.equipe === 1 ? 1 : 0;
      var nomEq = (game.nomsEquipes && game.nomsEquipes[eqTour]) || window.Equipes.nomsDefaut(langUi())[eqTour];
      return window.Equipes.annonceTour(nomEq, player.name, game.required, langUi());
    }
    return window.Noms.turnCue(player.name, game.required);
  }

  function explainGame() {
    if (Date.now() < explicationJusqua) {
      debug("accueil · explication déjà dite");
      return;
    }
    explicationJusqua = Date.now() + 25000;
    var text = window.Phrases ? window.Phrases.t("rules") : "";
    if (!text) return;
    hush();
    speak(text, function () {
      if (setup) speakStep("explique");
      else if (game.started) listenTurn();
    }, "explique");
  }

  function atHome() {
    if (roomRole === "guest" || pendingJoin) return false;
    return currentTab === "jeu" && !game.started && !game.finished && !setup;
  }

  function lancerDepuisVoix(id) {
    var lancer = null;
    if (id === "chaine") lancer = commencer;
    else if (id === "contre") lancer = lancerContre;
    else if (id === "categorie") lancer = lancerCategorie;
    else if (id === "defi") lancer = lancerDefi;
    else if (id === "solo") lancer = lancerSolo;
    else if (id === "elimination") lancer = lancerElimination;
    else if (id === "coop") lancer = lancerCoop;
    else if (id === "equipes") lancer = lancerEquipes;
    else if (id === "vrai-faux") lancer = lancerVraiFaux;
    else if (id !== "defi-ami") return;
    stopListening();
    ouvrirMode(id, lancer);
  }

  function texteBulleAccueil() {
    return langUi() === "en" ? "Say a name, or a mode." : "Dis un nom, ou un mode.";
  }

  function annulerMinuteurAccueil() {
    if (accueilMinuteur) clearTimeout(accueilMinuteur);
    accueilMinuteur = 0;
  }

  function lancerClassiqueDepuisAccueil(raison) {
    annulerMinuteurAccueil();
    if (!atHome()) return;
    debug("accueil · classique · " + (raison || "silence"));
    stopListening();
    beginNewGame();
    if (setup && setup.prompt) setBubble(setup.prompt);
  }

  function armerMinuteurAccueil() {
    var limite = window.Ecoute && window.Ecoute.ACCUEIL_SILENCE_MS ? window.Ecoute.ACCUEIL_SILENCE_MS : 8000;
    annulerMinuteurAccueil();
    accueilEcouteDepuis = Date.now();
    accueilMinuteur = setTimeout(function () {
      var plan;
      accueilMinuteur = 0;
      if (!atHome()) return;
      plan = window.Ecoute && window.Ecoute.planSilenceAccueil
        ? window.Ecoute.planSilenceAccueil({ muetMs: Date.now() - accueilEcouteDepuis })
        : { action: "classique" };
      if (plan.action === "classique") lancerClassiqueDepuisAccueil("minuterie");
    }, limite);
  }

  function onAccueilHeard(heard) {
    var suite;
    if (!atHome()) return;
    annulerMinuteurAccueil();
    suite = window.Modes && window.Modes.suiteAccueil
      ? window.Modes.suiteAccueil(heard, {
        estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
      })
      : { action: "classique", id: "chaine", raison: "repli", boucle: false };
    if (suite.action === "mode" && suite.id) {
      debug("accueil · mode · " + suite.id + " · " + String(heard || "").slice(0, 80));
      lancerDepuisVoix(suite.id);
      return;
    }
    debug("accueil · classique · " + (suite.raison || "") + " · " + String(heard || "").slice(0, 80));
    lancerClassiqueDepuisAccueil(suite.raison || "nom");
  }

  function ecouterAccueil() {
    if (!atHome()) return;
    setBubble(texteBulleAccueil());
    armerMinuteurAccueil();
    chargerSons();
    listen("accueil", onAccueilHeard);
  }

  function remoteTurn() {
    if (!game.started) return false;
    if (amisRole === "invite") return !inviteAmiPossedeTour();
    if (amisRole === "hote" && game.players[game.turn] && game.players[game.turn].seat === "ami") {
      return game.players[game.turn].connected !== false;
    }
    if (!window.Salon) return false;
    return !window.Salon.deviceListens(roomRole, game.players[game.turn], guestOwnsTurn());
  }

  function holdHostMic(player) {
    stopListening();
    setVoiceState("");
    setClaudia("neutre");
    paintMic("attente");
    var labels = document.querySelectorAll(".mic-label");
    var i;
    var text = window.Phrases ? window.Phrases.t("turnOf", { prenom: player && player.name ? player.name : "" }) : "Au tour de " + (player && player.name ? player.name : "");
    for (i = 0; i < labels.length; i++) labels[i].textContent = text;
  }

  function clearNudges() {
    var i;
    for (i = 0; i < nudgeTimers.length; i++) clearTimeout(nudgeTimers[i]);
    nudgeTimers = [];
  }

  function searchingNow() {
    var pill = $("search-pill");
    return !!((pill && !pill.hidden) || pendingQui);
  }

  function armNudges() {
    clearNudges();
    if (!game.started || !claudiaOn() || !window.Claudia || !window.Salon) return;
    if (!window.Salon.nudgeHere(roomRole, guestOwnsTurn())) return;
    if (roomRole === "guest") return;
    var d = window.Config && window.Config.DELAIS ? window.Config.DELAIS : {};
    var delai = window.Noms.delaiTour(game.history ? game.history.length : 0, {
      base: d.attenteBase,
      pas: d.attentePas,
      plafond: d.attentePlafond
    });
    var turnAt = game.turn;
    debug("relance · armée · dans " + delai + " ms");
    function programmer(attente, essai) {
      nudgeTimers.push(setTimeout(function () {
        if (!game.started || game.turn !== turnAt) {
          debug("relance · annulée · tour changé");
          return;
        }
        if (userPaused) {
          debug("relance · annulée · pause");
          return;
        }
        var maintenant = Date.now();
        var enParole = !!(enregistrement && enregistrement.parle);
        var planRel = window.Ecoute && window.Ecoute.planRelance ? window.Ecoute.planRelance({
          priseOuverte: enParole,
          parle: enParole,
          recording: enParole,
          attente: !!(enregistrement && !enregistrement.parle),
          vides: videsSuite,
          transcription: transcriptionEnCours,
          hesitation: maintenant < hesitationJusqua,
          hesitationResteMs: hesitationJusqua - maintenant,
          sonDepuisMs: dernierSonJoueur ? maintenant - dernierSonJoueur : 99999,
          recherche: searchingNow(),
          parole: speakingNow || speechOutputBusy(),
          essai: essai
        }) : null;
        if (planRel && planRel.action === "reporter") {
          debug("relance · reportée · " + planRel.raison);
          if (planRel.forcer && essai >= 8) {
            debug("relance · forcée");
            fireNudge("relance");
          } else {
            programmer(planRel.delai || 1200, essai + 1);
          }
          return;
        }
        if (ecouteTour && ecouteTour.pending) {
          debug("relance · nom tenu avant la relance");
          validerNomTenu();
          return;
        }
        debug("relance · partie");
        fireNudge("relance");
      }, attente));
    }
    programmer(delai, 0);
  }

  function noterVide(origine) {
    videsSuite += 1;
    debug("écoute · vide · " + videsSuite + " · " + (origine || ""));
    if (videsSuite < 2 || !game.started || userPaused) return false;
    var plan = window.Ecoute && window.Ecoute.planRelance ? window.Ecoute.planRelance({
      parle: !!(enregistrement && enregistrement.parle),
      recording: !!(enregistrement && enregistrement.parle),
      attente: true,
      vides: videsSuite,
      transcription: transcriptionEnCours,
      recherche: searchingNow(),
      parole: speakingNow || speechOutputBusy(),
      sonDepuisMs: dernierSonJoueur ? Date.now() - dernierSonJoueur : 99999
    }) : { action: "relancer" };
    if (plan.action !== "relancer") return false;
    videsSuite = 0;
    clearNudges();
    debug("relance · silences");
    fireNudge("relance");
    return true;
  }

  function validerNomTenu() {
    var texte = ecouteTour && ecouteTour.pending ? String(ecouteTour.pending).replace(/\s+/g, " ").trim() : "";
    var suite;
    if (!texte || !game.started) return false;
    suite = listenSink && listenSink.onFinal ? listenSink.onFinal : null;
    ecouteTour.pending = "";
    ecouteTour.partielTenu = false;
    ecouteTour.essais = 0;
    debug("écoute · nom tenu validé · " + texte);
    stopListening("nom tenu");
    if (suite) suite(texte);
    else if (game.started) takeTurnUtterance(texte);
    return true;
  }

  function fireNudge(kind) {
    debug("relance · voix · " + kind);
    if (kind === "relance" && validerNomTenu()) return;
    var player = game.players[game.turn];
    if (!player || !claudiaOn()) return;
    if (player.seat === "phone" && player.connected === false) return;
    var line = window.Claudia.nextLine(kind, nudgeCursor, {
      prenom: window.Noms.givenName(player.name),
      lettre: game.required || ""
    });
    if (kind === "taquin" && !taquinClipPlayed && portraitHere) {
      taquinClipPlayed = true;
      playPortraitClip("taquin", true, null);
    }
    setClaudia(kind === "relance" ? "parle" : "taquin");
    setBubble(line);
    if (roomRole === "host" && roomLink) {
      roomLink.publish({ type: "relance", kind: kind, text: line, turn: game.turn, from: "host" });
    }
    var remote = !window.Salon.deviceListens(roomRole, player, false);
    speak(line, function () {
      if (!game.started || game.turn === undefined) return;
      if (kind === "passe") {
        passTurn();
        return;
      }
      if (remote) holdHostMic(player);
      else if (RecognitionCtor()) listenTurn();
    }, "relance");
  }

  function startQui(spoken) {
    pendingQui = null;
    var nom = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(spoken) : String(spoken || "");
    var plan = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: nom,
      lettre: game.required || "",
      counts: game.counts,
      noms: window.Noms
    }) : null;
    debug("qui · retiré · " + nom);
    if (plan && plan.action === "valider") {
      refuserAvecGrok(nom);
      return;
    }
    if (plan && plan.action === "refuser") {
      direRefus(plan);
      return;
    }
    if (lettreRefusee(nom)) refuserLettre();
    else refuserNom();
  }

  function onQuiHeard(text) {
    var qui = pendingQui;
    var clue = String(text || "").replace(/\s+/g, " ").trim();
    if (!qui || !clue) return;
    pendingQui = null;
    if (!relaisClient) {
      commitCelebrity(qui.spoken, false);
      return;
    }
    personToken += 1;
    var token = personToken;
    showSearchNow(qui.spoken);
    relaisClient.comprendre({
      texte: qui.spoken,
      indice: clue,
      lettre: game.required,
      mode: "nom",
      joueurs: playerNames(),
      langue: relayLang()
    }).then(function (data) {
      if (!game.started) return;
      hideSearch();
      var decision = window.Claudia.quiDecision(data);
      if (decision.action === "accepter") {
        confirmStrongChoice(data.choix[0], qui.spoken, token);
        return;
      }
      if (decision.action === "repli") {
        commitCelebrity(qui.spoken, false);
        return;
      }
      startQui(qui.spoken, token, qui.attempt + 1);
    }, function (error) {
      if (!game.started) return;
      hideSearch();
      noterRelaisKo("/comprendre");
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: "rejet", nom: "", message: "", stack: "", status: "" };
      debug("relais · échec · " + detail.erreur + " · HTTP " + detail.status + " · nom=" + (detail.nom || "") + " · " + (detail.message || ""));
      var cible = clue;
      if (window.Voix && window.Voix.variantes) {
        var vars = window.Voix.variantes(clue, { lettre: game.required });
        debug("comprehension · variantes · " + vars.map(function (v) { return v.texte + " (" + v.score + " " + v.raison + ")"; }).join(" | "));
        if (vars.length && vars[0].score >= 0.7) cible = vars[0].texte;
      }
      if (window.Noms.tokenize(cible).length < 2 && window.Noms.tokenize(qui.spoken).length >= 2) cible = qui.spoken;
      commitCelebrity(cible, false);
    });
  }

  function relayLang() {
    if (roomRole === "guest" && (roomLang === "en" || roomLang === "fr")) return roomLang;
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function afterArrivalOrDelay(done) {
    var fired = false;
    var cap = window.Config && window.Config.DELAIS && typeof window.Config.DELAIS.arriveeParole === "number"
      ? window.Config.DELAIS.arriveeParole : 1800;
    function once() {
      if (fired) return;
      fired = true;
      var video = $("portrait-video");
      if (video) video.muted = true;
      if (done) done();
    }
    setTimeout(once, cap);
    return once;
  }

  function mouvementReduit() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function montrerPortraitFixe() {
    var video = $("portrait-video");
    var frame = $("portrait");
    if (frame) frame.classList.remove("is-away");
    if (!video) return;
    try { video.pause(); } catch (error) {}
    video.removeAttribute("src");
    try { video.load(); } catch (error) {}
    video.hidden = false;
    video.poster = window.Version ? window.Version.asset("assets/claudia/portrait.jpg") : "assets/claudia/portrait.jpg";
  }

  function playPortraitClip(clip, thenIdle, done) {
    var video = $("portrait-video");
    var frame = $("portrait");
    if (!video) { if (done) done(); return; }
    if (frame) frame.classList.remove("is-away");
    var empty = frame ? frame.querySelector(".portrait-empty") : null;
    if (empty) empty.hidden = true;
    video.hidden = false;
    if (mouvementReduit()) {
      montrerPortraitFixe();
      if (done) done();
      return;
    }
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      if (done) done();
    }
    video.loop = clip === "idle";
    video.muted = speakingNow || !(portraitSound && window.Portrait && window.Portrait.hasChime(clip));
    video.onended = function () {
      video.onended = null;
      if (thenIdle && clip !== "idle") playPortraitClip("idle", false, null);
      finish();
    };
    video.onerror = function () { finish(); };
    var clipPath = "assets/claudia/" + clip + ".mp4";
    video.src = window.Version ? window.Version.asset(clipPath) : clipPath;
    function start(forceMute) {
      if (forceMute) video.muted = true;
      var pendingPlay;
      try { pendingPlay = video.play(); } catch (error) {
        if (!forceMute) { start(true); return; }
        finish();
        return;
      }
      if (pendingPlay && pendingPlay.then) {
        pendingPlay.then(function () {}, function () {
          if (!forceMute) start(true);
          else finish();
        });
      }
    }
    start(false);
  }

  function showPortraitAway() {
    portraitHere = false;
    var frame = $("portrait");
    var video = $("portrait-video");
    if (frame) frame.classList.add("is-away");
    if (video) { try { video.pause(); } catch (error) {} }
  }

  function listenTurn() {
    if (!game.started) return;
    if (tourDeClaudia()) return;
    var current = game.players[game.turn];
    if (eliminationActif() && current && current.elimine) {
      game.turn = prochainTourIndex(game.turn);
      current = game.players[game.turn];
    }
    if (chronoActif()) {
      if (!chronoEtat || chronoEtat.etat === "arrete" || chronoEtat.etat === "fini") {
        demarrerChronoTour();
      } else if (chronoEtat.etat === "gele") {
        chronoEtat = window.Chrono.relancerEcoute(chronoEtat, Date.now());
        chronoGeleMs = null;
        if (!chronoTimer) chronoTimer = setInterval(ticChrono, 200);
        peindreChrono();
      } else if (chronoEtat.etat === "pause" || chronoEtat.etat === "pause-grace") {
        chronoEtat = window.Chrono.reprendre(chronoEtat, Date.now());
        if (!chronoTimer) chronoTimer = setInterval(ticChrono, 200);
        peindreChrono();
      }
    } else {
      arreterChrono();
      peindreChrono();
    }
    if (!RecognitionCtor()) return;
    if (roomRole === "guest") {
      if (!guestOwnsTurn()) return;
      listen("tour", onTurnHeard);
      return;
    }
    if (amisRole === "invite") {
      if (!inviteAmiPossedeTour()) return;
      listen("tour", onTurnHeard);
      return;
    }
    if (roomRole === "host" && current && current.seat === "phone" && current.connected) return;
    if (amisRole === "hote" && current && current.seat === "ami" && current.connected !== false) return;
    listen("tour", onTurnHeard);
  }

  function onTurnHeard(heard) {
    if (!game.started) return;
    gelerChronoParole();
    finPhraseJoueur = Date.now();
    if (roomRole === "guest") {
      if (!guestOwnsTurn() || !roomLink) return;
      var asking = pendingQui || (game.remoteAsk && String(game.remoteAsk).indexOf("qui:") === 0);
      roomLink.publish({
        type: asking ? "context" : "play",
        from: guestId,
        text: heard
      });
      return;
    }
    if (amisRole === "invite") {
      if (!inviteAmiPossedeTour()) return;
      takeTurnUtterance(heard);
      return;
    }
    if (pendingQui) {
      onQuiHeard(heard);
      return;
    }
    takeTurnUtterance(heard);
  }

  function scoringPlayer() {
    if (speakerIndex !== null && game.players[speakerIndex] && joueurEnJeu(game.players[speakerIndex])) {
      return game.players[speakerIndex];
    }
    return game.players[game.turn];
  }

  function chooseSpeaker(index) {
    if (!game.started || !game.players[index]) return;
    if (eliminationActif() && game.players[index].elimine) return;
    speakerIndex = index;
    renderSpeaker();
    var name = game.players[index].name;
    setGameMsg(name + " a la main.", "ok");
  }


  function speakAside(text) {
    speak(text, function () {
      if (game.started && RecognitionCtor()) listenTurn();
    }, "aparte");
  }

  function hideSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    if (searchSpeakTimer) clearTimeout(searchSpeakTimer);
    searchTimer = 0;
    searchSpeakTimer = 0;
    var pill = $("search-pill");
    if (pill) {
      pill.hidden = true;
      pill.textContent = "";
    }
  }

  function armSearch(name) {
    stopListening();
    pauseChrono();
    setVoiceState("cherche");
    hideSearch();
    searchTimer = setTimeout(function () {
      var pill = $("search-pill");
      if (!pill) return;
      pill.hidden = false;
      pill.textContent = "Je cherche " + name + "…";
    }, 400);
    searchSpeakTimer = 0;
  }

  function hideChoices() {
    pendingChoices = null;
    var box = $("name-choices");
    if (!box) return;
    box.hidden = true;
    while (box.firstChild) box.removeChild(box.firstChild);
  }

  function showChoices(choices, spoken, info, player, token) {
    var box = $("name-choices");
    var i;
    if (window.Noms.playSurface && !window.Noms.playSurface().choiceButtons) {
      startQui(spoken, token, 0);
      return;
    }
    if (!box) return;
    hideChoices();
    pendingChoices = { choices: choices, spoken: spoken, info: info, player: player, token: token };
    box.hidden = false;
    for (i = 0; i < choices.length; i++) {
      (function (index) {
        var choice = choices[index];
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn choice-btn";
        var label = document.createElement("span");
        label.textContent = (choices.length > 1 ? (index + 1) + ". " : "") + choice.name;
        btn.appendChild(label);
        btn.addEventListener("click", function () { choosePerson(index); });
        box.appendChild(btn);
      })(i);
    }
    var none = document.createElement("button");
    none.type = "button";
    none.className = "btn secondary choice-btn";
    none.textContent = "Aucun de ceux-là";
    none.addEventListener("click", function () { choosePerson(-1); });
    box.appendChild(none);
    var speech = [];
    if (choices.length === 1) speech.push(choices[0].name + "?");
    else {
      var nums = ["Un", "Deux", "Trois", "Quatre", "Cinq"];
      for (i = 0; i < choices.length; i++) speech.push(nums[i] + ", " + choices[i].name);
    }
    setGameMsg(choices.length === 1 ? choices[0].name + " ?" : "Lequel?", "");
    speak(speech.join(". ") + ".", function () {
      if (pendingChoices && pendingChoices.token === token && game.started) listen("choix", onChoiceHeard);
    }, "choix");
  }

  function choosePerson(index) {
    var pending = pendingChoices;
    pendingChoices = null;
    hideChoices();
    if (!pending || pending.token !== personToken || !game.started) return;
    if (index < 0 || !pending.choices[index]) {
      refuserNom();
      return;
    }
    var choice = pending.choices[index];
    var info = window.Noms.chainInfo(choice.name);
    if (!info) {
      validerParGrok(choice.name, null, pending.player, pending.token);
      return;
    }
    var person = {
      ok: true,
      source: "wikidata",
      name: choice.name,
      image: choice.image || "",
      description: choice.description || "",
      qid: choice.qid || "",
      sitelinks: choice.sitelinks || 0,
      query: choice.name
    };
    proposerNom(choice.name, info, person, pending.player);
  }

  function onChoiceHeard(heard) {
    if (!pendingChoices) return;
    var cmd = window.Noms.commandOf(heard);
    if (cmd) {
      hideChoices();
      runCommand(cmd);
      return;
    }
    var index = window.Noms.choiceNumber(heard, pendingChoices.choices.length);
    if (index === -2) {
      hideChoices();
      setClaudia("ecoute");
      if (game.started) listenTurn();
      return;
    }
    if (index === null) {
      var folded = window.Noms.normalizeName(heard);
      var i;
      for (i = 0; i < pendingChoices.choices.length; i++) {
        if (window.Noms.normalizeName(pendingChoices.choices[i].name) === folded) index = i;
      }
    }
    if (index === null) {
      listen("choix", onChoiceHeard);
      return;
    }
    choosePerson(index);
  }

  function addCarPlayer(name) {
    var label = String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!label || !game.started) return;
    game.players.push({ id: game.nextId++, name: label, seat: "car", connected: true });
    if (!game.scores) game.scores = {};
    game.scores[game.players[game.players.length - 1].id] = 0;
    saveGame();
    renderGame();
    publishRoom();
    speak(label + " est là.", function () {
      if (game.started) listenTurn();
    }, "joueur");
  }

  function removeCarPlayer(rawName) {
    if (!game.started || game.players.length < 2) {
      setGameMsg("Il reste un seul joueur.", "");
      retryTurn("Il reste un seul joueur.");
      return;
    }
    var index = game.turn;
    var wanted = window.Noms.normalizeName(rawName || "");
    var i, name;
    if (wanted) {
      for (i = 0; i < game.players.length; i++) {
        name = window.Noms.normalizeName(game.players[i].name);
        if (name === wanted || name.indexOf(wanted) === 0) index = i;
      }
    }
    var gone = game.players[index];
    if (!gone) return;
    game.players.splice(index, 1);
    if (game.turn >= game.players.length) game.turn = 0;
    saveGame();
    renderGame();
    publishRoom();
    speak(gone.name + " quitte.", function () {
      if (game.started) announceTurn();
    }, "retrait");
  }

  function sayScores() {
    var rows = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      rows.push({ name: game.players[i].name, points: game.scores[game.players[i].id] || 0 });
    }
    var speech = window.Noms.rankingSpeech(rows);
    setGameMsg(speech, "ok");
    speak(speech, function () {
      if (setup) speakStep("pointage");
      else if (game.started) listenTurn();
    }, "pointage");
  }

  function mettreEnPause() {
    if (userPaused) return;
    var phrase = window.Phrases ? window.Phrases.t("pauseOk") : "D'accord, on fait une pause.";
    var suite = window.Phrases ? window.Phrases.t("pauseSuite") : "Dis reprise pour continuer.";
    speak(phrase, function () {
      speak(suite, function () {
        pauseListening();
        if (userPaused) listen("pause", onPauseHeard);
      }, "pause-suite");
    }, "pause");
  }

  function onPauseHeard(heard) {
    if (!userPaused) return;
    var dit = String(heard || "").replace(/\s+/g, " ").trim();
    var juge = window.Voix && window.Voix.jugerReprise ? window.Voix.jugerReprise(dit) : { reprise: false, score: 0 };
    var lu = window.Voix ? window.Voix.comprendre(dit, {
      noms: playerNames(),
      estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
    }) : null;
    var cmd = window.Noms.commandOf(dit);
    var id = lu && lu.action === "commande" ? lu.id : (cmd && cmd.id);
    if (juge.reprise || id === "reprise") {
      debug("pause · reprise par · " + dit.slice(0, 80));
      reprendreJeu();
      return;
    }
    debug("pause · ignoré · " + dit.slice(0, 80) + " · score " + juge.score);
    if (userPaused) listen("pause", onPauseHeard);
  }

  function reprendreJeu() {
    if (!userPaused) return;
    userPaused = false;
    setVoiceState("");
    debug("écoute reprise");
    var phrase = window.Phrases ? window.Phrases.t("resumeOk") : "On reprend.";
    speak(phrase, function () {
      if (game.started) {
        listenTurn();
        armNudges();
      } else if (setup) speakStep("reprise");
    }, "reprise");
  }

  function passTurn() {
    if (!game.started || !game.players.length) return;
    gelerChronoParole();
    avancerTour("passe");
    personToken += 1;
    noterPasseDefi();
    var passeur = scoringPlayer();
    if (eliminationActif()) {
      sortirJoueur("passe");
      return;
    }
    if (coopActif()) {
      noterErreurCoop();
      game.turn = prochainTourIndex(game.turn);
      speakerIndex = null;
      saveGame();
      publishRoom();
      if (game.coopDoitFinir) {
        game.coopDoitFinir = false;
        endGame();
        return;
      }
      announceTurn();
      return;
    }
    passerAuSuivant();
    var finiMontre = noterTourFait();
    var finiSolo = false;
    if (soloActif() && !joueurClaudia(passeur)) {
      game.soloPasses = window.Solo.noterPasse(game.soloPasses || 0);
      finiSolo = noterTourSolo(passeur);
    }
    saveGame();
    publishRoom();
    if (finiMontre || finiSolo) {
      endGame();
      return;
    }
    announceTurn();
  }

  function runCommand(cmd) {
    if (!cmd || !cmd.id) return false;
    debug("commande · " + cmd.id);
    if (cmd.id === "nouvelle" || cmd.id === "fin") {
      var enCours = !!(game.started || setup);
      var decision = cmd.id === "fin"
        ? (enCours ? "terminer" : "ignorer")
        : (window.Claudia && window.Claudia.decisionNouvelle
          ? window.Claudia.decisionNouvelle(cmd.brut || "", enCours)
          : "ignorer");
      if (decision === "terminer") {
        finirOuQuitter();
        return true;
      }
      debug("commande · " + cmd.id + " ignorée · " + (cmd.brut || ""));
      if (game.started) listenTurn();
      else if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
      return true;
    }
    if (cmd.id === "explique") {
      explainGame();
      return true;
    }
    if (cmd.id === "repete") {
      if (setup) speakStep("repete");
      else if (game.started) announceTurn(true);
      return true;
    }
    if (cmd.id === "pause") {
      mettreEnPause();
      return true;
    }
    if (cmd.id === "reprise") {
      reprendreJeu();
      return true;
    }
    if (cmd.id === "passe") {
      passTurn();
      return true;
    }
    if (window.Chrono && window.Chrono.actif(game.typeId) && cmd.id === "duree") {
      reglerDureeChrono(cmd.rest);
      if (game.started) listenTurn();
      return true;
    }
    if (cmd.id === "pointage") {
      sayScores();
      return true;
    }
    if (cmd.id === "stats") {
      ouvrirParties();
      return true;
    }
    if (cmd.id === "defi") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerDefi();
      return true;
    }
    if (cmd.id === "solo") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerSolo();
      return true;
    }
    if (cmd.id === "elimination") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerElimination();
      return true;
    }
    if (cmd.id === "coop") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerCoop();
      return true;
    }
    if (cmd.id === "equipes") {
      if (game.started) {
        listenTurn();
        return true;
      }
      lancerEquipes();
      return true;
    }
    if (cmd.id === "aide") {
      if (!game.started) return true;
      direAide();
      return true;
    }
    if (cmd.id === "ajoute") {
      if (!game.started) return true;
      if (cmd.rest) addCarPlayer(cmd.rest);
      else {
        addingName = true;
        speak("Son nom?", function () {
          if (game.started) listenTurn();
        }, "ajout");
      }
      return true;
    }
    if (cmd.id === "retire") {
      removeCarPlayer(cmd.rest);
      return true;
    }
    return false;
  }

  function demanderConfirmation(verdict) {
    pendingConfirm = verdict;
    var question = verdict && verdict.question
      ? verdict.question
      : ("Tu veux dire " + (verdict.etiquette || verdict.texte) + " ?");
    if (verdict && verdict.raison === "fin proche") montrerConfirmationFin(verdict.question);
    debug("comprehension · confirmation · " + question);
    speak(question, function () {
      if (pendingConfirm && game.started) listen("reglage", onConfirmHeard);
    }, "confirmation");
  }

  function onConfirmHeard(heard) {
    var verdict = pendingConfirm;
    if (!verdict) return;
    var pole = window.Noms.spokenPolarity(heard);
    debug(window.Voix ? window.Voix.ligneDecision(window.Voix.comprendre(heard)) : ("comprehension · confirmation entendue · " + heard));
    if (verdict.raison === "fin proche") {
      var suiteFin = window.Voix && window.Voix.suiteFinProche
        ? window.Voix.suiteFinProche(verdict, pole || heard)
        : { action: pole === "oui" ? "terminer" : (pole === "non" ? "continuer" : "confirmer"), id: "fin" };
      if (suiteFin.id === "nouvelle") suiteFin = { action: "ignorer", id: "fin" };
      if (suiteFin.action === "terminer") {
        pendingConfirm = null;
        cacherConfirmationFin();
        finirOuQuitter();
        return;
      }
      if (suiteFin.action === "continuer" || suiteFin.action === "ignorer") {
        pendingConfirm = null;
        cacherConfirmationFin();
        debug("comprehension · fin refusée");
        if (game.started) listenTurn();
        return;
      }
      listen("reglage", onConfirmHeard);
      return;
    }
    if (pole === "oui") {
      pendingConfirm = null;
      runCommand({ id: verdict.id, rest: "" });
      return;
    }
    if (pole === "non") {
      pendingConfirm = null;
      debug("comprehension · confirmation refusée");
      if (game.started) listenTurn();
      return;
    }
    listen("reglage", onConfirmHeard);
  }

  function lireUtterance(raw) {
    if (!window.Voix) return null;
    var verdict = window.Voix.comprendre(raw, {
      noms: playerNames(),
      estConnu: function (nom) { return !!(window.Noms && window.Noms.knownLabel(nom)); }
    });
    debug(window.Voix.ligneDecision(verdict));
    return verdict;
  }

  function takeTurnUtterance(raw) {
    if (noterAnneeEntendue(raw)) return;
    if (!game.started) return;
    if (tourDeClaudia()) return;
    if (vraiFauxActif() && window.VraiFaux) {
      var vfTour = etatVf();
      var decisionVf = window.VraiFaux.lireDecision(raw);
      if (vfTour.phase === "revele") {
        suiteVraiFaux();
        return;
      }
      if (vfTour.saisiePiege) {
        proposerPiegeVf(window.Noms.extractSpokenName(raw) || raw);
        return;
      }
      if (decisionVf === "vrai" || decisionVf === "faux") {
        revelerVraiFaux(decisionVf);
        return;
      }
      if (decisionVf === "piege") {
        vfTour.saisiePiege = true;
        renderGame();
        speak(langUi() === "en" ? "Say the trap name." : "Dis le nom du piège.", function () {
          if (game.started) listenTurn();
        }, "vf-piege");
        return;
      }
      speak(langUi() === "en" ? "Say true or false." : "Dis vrai ou faux.", function () {
        if (game.started) listenTurn();
      }, "vf-aide");
      return;
    }
    if (window.Ecoute && window.Ecoute.tropCourt && window.Ecoute.tropCourt(raw, { isFinal: true })) {
      debug("écoute · trop court · " + raw);
      listenTurn();
      return;
    }
    var lu = lireUtterance(raw);
    var nomConnuTour = !!(window.Noms && window.Noms.knownLabel && window.Noms.knownLabel(raw));
    if (lu && lu.action === "confirmer") {
      demanderConfirmation(lu);
      return;
    }
    if (!nomConnuTour && lu && lu.action === "commande") {
      runCommand({ id: lu.id, rest: "", brut: raw });
      return;
    }
    var cmd = nomConnuTour ? null : window.Noms.commandOf(raw);
    if (cmd) {
      cmd.brut = raw;
      runCommand(cmd);
      return;
    }
    if (window.Chrono && window.Chrono.actif(game.typeId)) {
      var dureeDite = window.Chrono.parseDuree(raw);
      if (dureeDite) {
        reglerDureeChrono(dureeDite);
        listenTurn();
        return;
      }
    }
    if (addingName) {
      addingName = false;
      addCarPlayer(window.Noms.extractSpokenName(raw) || raw);
      return;
    }
    if (pendingChoices) {
      onChoiceHeard(raw);
      return;
    }
    if (window.Noms.isExplainPhrase(raw)) {
      explainGame();
      return;
    }
    var cue = window.Locuteur && window.Locuteur.parseSpeakerCue
      ? window.Locuteur.parseSpeakerCue(raw, game.players)
      : null;
    if (cue && cue.index >= 0) {
      speakerIndex = cue.index;
      renderSpeaker();
      if (!cue.remainder) {
        var who = game.players[cue.index].name;
        setGameMsg(who + " a la main.", "ok");
        showTranscript(who, false);
        speak(who + " a la main.", function () {
          if (game.started) listenTurn();
        }, "main");
        return;
      }
      askGrok(cue.remainder);
      return;
    }
    askGrok(raw);
  }

  function claudiaOn() {
    var box = $("claudia-parle");
    if (box) return !!box.checked;
    return claudiaPref !== false;
  }

  function setClaudia(etat) {
    var node = $("claudia");
    if (!node || !window.Claudia) return;
    node.className = "claudia " + window.Claudia.expressionClass(etat);
    var hero = document.querySelector(".claudia-hero");
    if (hero) hero.setAttribute("data-etat", etat);
    paintMic(etat);
  }

  function setBubble(text) {
    var node = $("claudia-bubble");
    if (node && text) node.textContent = text;
  }

  function showSearchNow(name) {
    hideSearch();
    var pill = $("search-pill");
    if (pill) {
      pill.hidden = false;
      pill.textContent = "Je cherche " + name + "…";
    }
    setClaudia("reflechit");
    searchSpeakTimer = 0;
  }

  function maybePhrase(event, detail) {
    if (!claudiaOn() || !window.Claudia) return;
    if (event === "bon_nom") {
      bonNomCount += 1;
      if (!window.Claudia.shouldSayBonNom(bonNomCount)) return;
    }
    var local = window.Claudia.localLine(event, detail);
    function say(text) {
      if (!text) return;
      setBubble(text);
      speakAside(text);
    }
    if (!window.Relais || !relaisClient || (window.Phrases && !window.Phrases.usePhraseRelay())) {
      say(local);
      return;
    }
    relaisClient.phrase({
      evenement: event,
      joueur: detail && detail.joueur ? detail.joueur : "",
      lettre: detail && detail.lettre ? detail.lettre : "",
      nom: detail && detail.nom ? detail.nom : "",
      langue: window.Phrases ? window.Phrases.lang() : "fr"
    }).then(function (data) {
      noterRelaisOk();
      say(data && data.texte ? data.texte : local);
    }, function () {
      noterRelaisKo("/phrase");
      say(local);
    });
  }

  function playerNames() {
    var out = [];
    var i;
    for (i = 0; i < game.players.length; i++) out.push(game.players[i].name);
    return out;
  }

  function rejectEcho(text) {
    if (!window.Claudia || !window.Claudia.isEcho(saidLog, text, Date.now())) return false;
    debug("écho ignoré · " + text);
    answerState = null;
    answerHeld = false;
    if (answerTimer) clearTimeout(answerTimer);
    answerTimer = 0;
    if (game.started && RecognitionCtor()) listenTurn();
    return true;
  }

  function essayerNom(entendu, candidats, index, token) {
    if (token !== personToken || !game.started) return;
    if (!candidats || index >= candidats.length || !window.Personnes) {
      commitCelebrity(entendu, false);
      return;
    }
    window.Personnes.lookup(candidats[index], personOptions(token)).then(function (person) {
      if (token !== personToken || !game.started) return;
      var nomTrouve = person && person.ok && person.name ? person.name : "";
      if (nomTrouve && window.Personnes.nomsProches(entendu, nomTrouve)) {
        var info = window.Noms.chainInfo(nomTrouve);
        if (info && (!game.required || window.Noms.firstNameMatches(nomTrouve, game.required))) {
          debug("nom proche · " + entendu + " → " + nomTrouve);
          setClaudia("content");
          proposerNom(nomTrouve, info, person, scoringPlayer());
          return;
        }
      }
      essayerNom(entendu, candidats, index + 1, token);
    }, function () {
      essayerNom(entendu, candidats, index + 1, token);
    });
  }

  function speculerNom(texte) {
    if (!window.Personnes || !window.Noms || !game.started) return;
    if (modeValidation() === "pro") return;
    var cleaned = window.Noms.extractSpokenName(texte) || texte;
    cleaned = String(cleaned || "").replace(/\s+/g, " ").trim();
    if (cleaned.length < 4) return;
    var cle = window.Noms.normalizeName(cleaned);
    if (!cle || specul.cle === cle) return;
    var token = specul.token + 1;
    var promesse = window.Personnes.lookup(cleaned, personOptions(personToken));
    specul = { cle: cle, token: token, promise: promesse, texte: cleaned };
    promesse.then(function () {}, function () {});
  }

  function noterEchecRelais(detail) {
    relaisEchecs += 1;
    if (relaisEchecs >= 2) {
      relaisFroidJusqua = Date.now() + 15000;
      debug("relais · pause 15 s · " + relaisEchecs + " échecs" + (detail ? " · " + detail : ""));
    }
  }

  function askGrok(raw) {
    var text = window.Noms && window.Noms.nomDit ? window.Noms.nomDit(raw) : String(raw || "").replace(/\s+/g, " ").trim();
    var planEntree = null;
    if (!text || rejectEcho(text)) return;
    planEntree = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
      brut: text,
      lettre: game.required || "",
      counts: game.counts,
      noms: window.Noms
    }) : null;
    if (planEntree && planEntree.action === "valider") {
      refuserAvecGrok(text);
      return;
    }
    if (planEntree && planEntree.action === "refuser" && (planEntree.raison === "lettre" || planEntree.raison === "pas un nom" || planEntree.raison === "deja")) {
      direRefus(planEntree);
      return;
    }
    var verdict = window.Voix ? window.Voix.comprendre(text, { noms: playerNames() }) : null;
    if (window.Voix && window.Voix.peutRelais && !window.Voix.peutRelais(verdict || text)) {
      if (window.Voix.estAdresse && window.Voix.estAdresse(text)) {
        debug("adresse · " + text);
        finPhraseJoueur = 0;
        if (game.started) listenTurn();
        return;
      }
      commitCelebrity(text, false);
      return;
    }
    if (!relaisClient) {
      commitCelebrity(text, false);
      return;
    }
    personToken += 1;
    avancerTour("réponse");
    suiviValider = null;
    var token = personToken;
    var tour = tourJeton;
    if (!finPhraseJoueur) finPhraseJoueur = Date.now();
    if (Date.now() < relaisFroidJusqua || (panneRelais && panneRelais.validationLocale(navigator))) {
      debug("relais · sauté · échec récent, repli local sans nouvel appel · " + text);
      if (panneRelais && panneRelais.validationLocale(navigator)) sonderRelais();
      commitCelebrity(text, false);
      return;
    }
    var relaisDepuis = Date.now();
    var repondu = false;
    var nomPose = false;
    var validerLance = false;
    var localEtat = "attente";
    var relaisData = null;
    var relaisErreur = null;
    function poserValider(info, decision, ms) {
      var garde = window.Voix && window.Voix.planJetonValider ? window.Voix.planJetonValider({
        tour: tour,
        tourCourant: tourJeton,
        motif: tour === tourJeton ? "" : tourMotif,
        son: true,
        jeton: token,
        courant: personToken,
        pose: nomPose
      }) : { action: nomPose || tour !== tourJeton ? "ignorer" : "appliquer" };
      if (garde.action !== "appliquer" || !game.started || !info) return false;
      nomPose = true;
      repondu = true;
      if (suiviValider) suiviValider.applique = true;
      appliquerDecisionGrok(text, info, scoringPlayer(), token, decision, ms, function () {});
      return true;
    }
    function lancerValiderParallele() {
      var plan = window.Voix && window.Voix.planLatence ? window.Voix.planLatence({
        local: "manque",
        comprendreLance: true,
        validerLance: validerLance,
        hey: !!(planEntree && planEntree.raison === "hey"),
        mode: modeValidation()
      }) : null;
      if (!plan || !plan.valider) return;
      if (personToken !== token) return;
      if (modeValidation() === "essentiel" || Date.now() < grokFroidJusqua || !relaisClient || !relaisClient.valider) return;
      validerLance = true;
      var jeton = token;
      var depuisVal = Date.now();
      var autres = window.Voix && window.Voix.alternativesGrok ? window.Voix.alternativesGrok(text, dernieresLectures) : [];
      debug("validation · parallèle · " + text);
      var promesse = relaisClient.valider({
        nom: text,
        lettre: game.required || "",
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr",
        alternatives: autres
      }, 3000);
      suiviValider = {
        jeton: jeton,
        tour: tour,
        nom: cleSuiviValider(text),
        promesse: promesse,
        fini: false,
        data: null,
        erreur: null,
        applique: false
      };
      promesse.then(function (data) {
        if (suiviValider && suiviValider.promesse === promesse) {
          suiviValider.fini = true;
          suiviValider.data = data;
        }
        var garde = window.Voix && window.Voix.planJetonValider ? window.Voix.planJetonValider({
          tour: tour,
          tourCourant: tourJeton,
          motif: tour === tourJeton ? "" : tourMotif,
          son: true,
          jeton: jeton,
          courant: personToken,
          pose: nomPose
        }) : { action: "appliquer" };
        if (!game.started || garde.action !== "appliquer") {
          debug("validation · parallèle · " + (garde.raison || "ignoré"));
          return;
        }
        var decision = window.Voix && window.Voix.decisionGrok ? window.Voix.decisionGrok(data) : { action: "refuser", raison: "inconnu" };
        var juge = window.Voix && window.Voix.jugerValidation ? window.Voix.jugerValidation({
          brut: text,
          lettre: game.required || "",
          counts: game.counts,
          decision: decision,
          noms: window.Noms
        }) : { action: "refuser", raison: "inconnu" };
        if (juge.action !== "accepter" || !juge.nom) {
          debug("validation · parallèle · rejeté · " + (juge.raison || ""));
          return;
        }
        var infoVal = window.Noms.chainInfo(juge.nom);
        if (!infoVal) return;
        if (game.required && !window.Noms.firstNameMatches(juge.nom, game.required)) return;
        debug("validation · parallèle · " + (Date.now() - depuisVal) + " ms · " + juge.nom);
        noterRelaisOk();
        poserValider(infoVal, decision, Date.now() - depuisVal);
      }, function (error) {
        if (suiviValider && suiviValider.promesse === promesse) {
          suiviValider.fini = true;
          suiviValider.erreur = error || { erreur: "erreur" };
        }
        noterRelaisKo("/valider");
        debug("validation · parallèle · erreur");
      });
    }
    function uneFois(fn) {
      if (repondu || token !== personToken || !game.started) return;
      repondu = true;
      fn();
    }
    function conclure() {
      if (repondu || token !== personToken || !game.started) return;
      if (localEtat === "ok") return;
      if (localEtat === "attente") return;
      if (!relaisData && !relaisErreur) return;
      uneFois(function () {
        if (relaisErreur) {
          commitCelebrity(text, false);
          envoyerRapportImportant();
          return;
        }
        traiterRelais(relaisData);
      });
    }
    function traiterRelais(data) {
      hideSearch();
      if (data && data.type === "commande") {
        var id = window.Claudia.mapCommand(data.commande);
        if (id && id !== "inconnu") {
          runCommand({ id: id, rest: data.parametre || "", brut: text });
          return;
        }
      }
      var decision = window.Claudia.quiDecision(data);
      if (decision.action === "accepter" && window.Personnes && window.Personnes.nomsProches &&
          window.Personnes.nomsProches(text, decision.nom)) {
        confirmStrongChoice(data.choix[0], text, token);
        return;
      }
      if (decision.action === "accepter" || (data && data.choix && data.choix.length)) {
        var candidats = window.Voix && window.Voix.graphies ? window.Voix.graphies(text) : [text];
        var ci;
        if (data && data.choix) {
          for (ci = 0; ci < data.choix.length && ci < 4; ci++) {
            if (data.choix[ci] && data.choix[ci].nom && candidats.indexOf(data.choix[ci].nom.toLowerCase()) === -1) {
              candidats.push(data.choix[ci].nom);
            }
          }
        }
        if (candidats.length > 8) candidats = candidats.slice(0, 8);
        debug("recherche graphies · " + candidats.join(" | "));
        essayerNom(text, candidats, 0, token);
        return;
      }
      if (decision.action === "qui") {
        startQui(text, token, 0);
        return;
      }
      setClaudia("decu");
      refuserAvecGrok(text);
    }
    var cle = window.Noms.normalizeName(window.Noms.extractSpokenName(text) || text);
    var localP = null;
    if (modeValidation() !== "pro" && window.Personnes) {
      localP = specul.cle === cle && specul.promise
        ? specul.promise
        : window.Personnes.lookup(window.Noms.extractSpokenName(text) || text, personOptions(token));
    }
    function suiteLocaleAsk(person) {
      if (token !== personToken || !game.started) return;
      if (person && person.ok && person.source !== "choix") {
        var name = person.name || text;
        var info = window.Noms.chainInfo(name);
        if (info && (!game.required || window.Noms.firstNameMatches(name, game.required))) {
          localEtat = "ok";
          uneFois(function () {
            debug("réponse locale sans attendre le relais · " + name);
            setClaudia("content");
            proposerNom(name, info, person, scoringPlayer());
          });
          return;
        }
      }
      localEtat = "manque";
      lancerValiderParallele();
      conclure();
    }
    if (modeValidation() === "pro") {
      localEtat = "manque";
      lancerValiderParallele();
      conclure();
    } else if (localP) {
      localP.then(suiteLocaleAsk, function () { suiteLocaleAsk(null); });
    } else {
      suiteLocaleAsk(null);
    }
    debug("relais · comprendre · " + text);
    relaisClient.comprendre({
      texte: text,
      lettre: game.required,
      mode: "nom",
      joueurs: playerNames(),
      langue: relayLang()
    }, 3000).then(function (data) {
      relaisEchecs = 0;
      noterRelaisOk();
      relaisData = data;
      if (localEtat === "ok" || repondu) return;
      if (localEtat === "attente") return;
      conclure();
    }, function (error) {
      if (token !== personToken || !game.started) return;
      var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: error && error.erreur ? error.erreur : "rejet", status: "", nom: "", message: "", stack: "" };
      debug("relais · échec · " + detail.erreur + " · HTTP " + detail.status + " · nom=" + (detail.nom || "") + " · " + (Date.now() - relaisDepuis) + " ms · repli local");
      if (detail.erreur === "timeout" || detail.erreur.indexOf("Failed to fetch") !== -1 || detail.erreur === "json" || detail.status === 504) {
        noterEchecRelais(detail.erreur);
      }
      noterRelaisKo("/comprendre");
      relaisErreur = detail;
      if (repondu || localEtat === "ok") return;
      if (localEtat === "attente") return;
      conclure();
    });
  }

  function confirmStrongChoice(choice, spoken, token) {
    var opts = personOptions(token);
    window.Personnes.lookup(choice.nom, opts).then(function (person) {
      if (token !== personToken || !game.started) return;
      var name = window.Noms.preserveSpoken(spoken, person && person.ok && person.name ? person.name : choice.nom);
      var info = window.Noms.chainInfo(name);
      if (!person || !person.ok || !info || (game.required && !window.Noms.firstNameMatches(name, game.required))) {
        startQui(spoken, token, 0);
        return;
      }
      person.name = name;
      setClaudia("content");
      proposerNom(name, info, person, scoringPlayer());
    }, function () {
      if (token !== personToken || !game.started) return;
      startQui(spoken, token, 0);
    });
  }

  function showGrokChoices(choix, spoken, token) {
    var mapped = [];
    var i;
    for (i = 0; i < choix.length && i < 3; i++) {
      mapped.push({
        name: choix[i].nom,
        description: choix[i].description || "",
        image: "",
        qid: "",
        sitelinks: 0
      });
    }
    setClaudia("neutre");
    showChoices(mapped, spoken, window.Noms.chainInfo(spoken), scoringPlayer(), token);
  }

  function renderSpeaker() {
    var box = $("speaker-pills");
    if (!box) return;
    clearNode(box);
    if (!game.started || !game.players.length) return;
    var active = speakerIndex !== null && game.players[speakerIndex] ? speakerIndex : game.turn;
    var i;
    for (i = 0; i < game.players.length; i++) {
      (function (index) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn speaker-pill" + (index === active ? " active" : "") + (game.players[index].elimine ? " is-elimine" : "");
        btn.setAttribute("aria-pressed", index === active ? "true" : "false");
        btn.textContent = game.players[index].name;
        if (game.players[index].elimine) {
          var outTag = document.createElement("span");
          outTag.className = "pill-tag is-out";
          outTag.textContent = window.Elimination ? window.Elimination.etiquetteHorsJeu(langUi()) : "hors jeu";
          btn.appendChild(outTag);
        } else if (index === game.turn) {
          var tag = document.createElement("span");
          tag.className = "pill-tag";
          tag.textContent = "au tour";
          btn.appendChild(tag);
        }
        btn.addEventListener("click", function () { chooseSpeaker(index); });
        box.appendChild(btn);
      })(i);
    }
  }

  function announceTurn(force) {
    if (!game.started) return;
    if (vraiFauxActif() && window.VraiFaux) {
      var vfAnnonce = etatVf();
      var joueurVf = game.players[game.turn];
      var promptVf;
      if (!vfAnnonce.question) preparerQuestionVf();
      promptVf = window.VraiFaux.annonce(vfAnnonce.question, joueurVf ? joueurVf.name : "", langUi());
      setBubble(promptVf);
      setClaudia("parle");
      renderGame();
      speak(promptVf, function () {
        if (!game.started) return;
        setClaudia("ecoute");
        listenTurn();
      }, "vf-tour");
      return;
    }
    if (tourDeClaudia()) {
      jouerTourClaudia();
      return;
    }
    arreterChrono();
    chronoEtat = window.Chrono ? window.Chrono.creer({ duree: game.chronoSec, actif: !!(window.Chrono.actif(game.typeId) || eliminationActif()) }) : null;
    chronoGeleMs = null;
    peindreChrono();
    if (window.Salon && roomRole !== "guest") {
      var next = window.Salon.advancePastDisconnected(game.players, game.turn);
      if (next !== game.turn) {
        game.turn = next;
        renderGame();
        publishRoom();
      }
    }
    if (amisRole === "hote" && game.players[game.turn] && game.players[game.turn].seat === "ami" && game.players[game.turn].connected === false) {
      var saute = game.turn;
      var nAmi = game.players.length;
      var k;
      for (k = 1; k <= nAmi; k++) {
        var cand = game.players[(saute + k) % nAmi];
        if (!(cand && cand.seat === "ami" && cand.connected === false)) {
          game.turn = (saute + k) % nAmi;
          break;
        }
      }
      renderGame();
      publierSalleAmis();
    }
    if (eliminationActif() && game.players[game.turn] && game.players[game.turn].elimine) {
      game.turn = prochainTourIndex(game.turn - 1);
      renderGame();
      publishRoom();
    }
    clearWho();
    videsSuite = 0;
    taquinClipPlayed = false;
    var prompt = turnPrompt();
    var plan = window.Portrait ? window.Portrait.planTurn({
      multi: hasPhoneSeat(),
      mine: mineHasTurn(),
      here: portraitHere
    }) : { clip: null, here: true, speak: true };
    portraitHere = plan.here;
    function afterArrival() {
      if (!game.started) return;
      if (!plan.speak) {
        armNudges();
        if (remoteTurn()) holdHostMic(game.players[game.turn]);
        return;
      }
      var marqueTour = {
        n: game.history ? game.history.length : 0,
        turn: game.turn,
        letter: game.required || "",
        at: Date.now()
      };
      if (window.Ecoute && window.Ecoute.tourRedondant && window.Ecoute.tourRedondant({
        force: force === true,
        precedent: dernierTour,
        n: marqueTour.n,
        turn: marqueTour.turn,
        letter: marqueTour.letter,
        at: marqueTour.at
      })) {
        debug("parole · tour ignoré · déjà annoncé");
        armNudges();
        if (remoteTurn()) holdHostMic(game.players[game.turn]);
        else listenTurn();
        return;
      }
      dernierTour = marqueTour;
      preparerParole(prompt);
      setBubble(prompt);
      setClaudia("parle");
      speak(prompt, function () {
      if (!game.started) return;
      armNudges();
      if (remoteTurn()) {
        holdHostMic(game.players[game.turn]);
        return;
      }
      if (micEmbedded || micDenied) {
        setVoiceState("");
        paintMic("neutre");
        renderGame();
        if (chronoActif()) demarrerChronoTour();
        return;
      }
      setClaudia("ecoute");
      listenTurn();
    }, "tour");
    }
    if (plan.clip === "arrivee") playPortraitClip("arrivee", true, afterArrivalOrDelay(afterArrival));
    else if (plan.clip === "depart") playPortraitClip("depart", false, function () { showPortraitAway(); afterArrival(); });
    else if (!plan.here) { showPortraitAway(); afterArrival(); }
    else afterArrival();
  }

  function hasPhoneSeat() {
    var i;
    for (i = 0; i < game.players.length; i++) if (game.players[i].seat === "phone") return true;
    return false;
  }

  function mineHasTurn() {
    if (roomRole === "guest") return guestOwnsTurn();
    if (amisRole === "invite") return inviteAmiPossedeTour();
    var player = game.players[game.turn];
    return !(player && siegeDistant(player) && player.seat === "phone") && !(player && player.seat === "ami");
  }

  function replayQuestion() {
    if (!game.started) return;
    clearWho();
    hush();
    renderGame();
    speak(turnPrompt(), function () {
      if (game.started) listenTurn();
    }, "repete-tour");
  }

  function listenPurpose(phase) {
    if (phase === "ask-same") return "memes";
    if (phase.indexOf("confirm") !== -1) return "confirm";
    if (phase.indexOf("name") !== -1) return "joueur";
    if (phase.indexOf("type") !== -1) return "type";
    if (phase.indexOf("duree") !== -1) return "type";
    if (phase.indexOf("categorie") !== -1) return "type";
    if (phase.indexOf("niveau") !== -1) return "type";
    if (phase.indexOf("equipes") !== -1) return "type";
    return "nombre";
  }

  function peindreMemesJoueurs() {
    var box = $("enroll-choices");
    if (!box || !setup || setup.phase !== "ask-same") return;
    clearNode(box);
    box.hidden = false;
    var oui = document.createElement("button");
    oui.type = "button";
    oui.className = "btn block btn-hero";
    oui.id = "btn-memes-joueurs";
    oui.textContent = window.Phrases && window.Phrases.lang() === "en" ? "Same players" : "Mêmes joueurs";
    oui.addEventListener("click", accepterMemesJoueurs);
    var non = document.createElement("button");
    non.type = "button";
    non.className = "btn secondary block";
    non.id = "btn-nouveaux-joueurs";
    non.textContent = window.Phrases && window.Phrases.lang() === "en" ? "New players" : "Nouveaux joueurs";
    non.addEventListener("click", refuserMemesJoueurs);
    box.appendChild(oui);
    box.appendChild(non);
  }

  function lireNomsEquipesSetup() {
    var a = $("equipe-nom-0");
    var b = $("equipe-nom-1");
    if (!setup) return;
    if (!setup.nomsEquipes) setup.nomsEquipes = window.Equipes ? window.Equipes.nomsDefaut(langUi()) : ["Équipe avant", "Équipe arrière"];
    if (a) setup.nomsEquipes[0] = window.Equipes ? window.Equipes.nettoyerNom(a.value, langUi(), 0) : a.value;
    if (b) setup.nomsEquipes[1] = window.Equipes ? window.Equipes.nettoyerNom(b.value, langUi(), 1) : b.value;
  }

  function peindreConfigEquipes(box) {
    var noms, affect, i, eq, col, titre, btn, label, input, row, ok;
    if (!box || !setup) return;
    clearNode(box);
    box.hidden = false;
    if (!window.Equipes) return;
    if (!setup.nomsEquipes || setup.nomsEquipes.length !== 2) setup.nomsEquipes = window.Equipes.nomsDefaut(langUi());
    if (!setup.affectationEquipes || setup.affectationEquipes.length !== setup.names.length) {
      setup.affectationEquipes = window.Equipes.repartirAlternance(setup.names);
    }
    noms = setup.nomsEquipes;
    affect = setup.affectationEquipes;
    row = document.createElement("div");
    row.className = "equipes-config";
    var nomsBox = document.createElement("div");
    nomsBox.className = "equipes-noms";
    for (i = 0; i < 2; i++) {
      label = document.createElement("label");
      label.setAttribute("for", "equipe-nom-" + i);
      label.textContent = langUi() === "en" ? (i === 0 ? "Front team" : "Back team") : (i === 0 ? "Équipe avant" : "Équipe arrière");
      input = document.createElement("input");
      input.type = "text";
      input.id = "equipe-nom-" + i;
      input.maxLength = window.Equipes.NOM_MAX;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.value = noms[i] || window.Equipes.nomsDefaut(langUi())[i];
      input.addEventListener("change", lireNomsEquipesSetup);
      input.addEventListener("input", lireNomsEquipesSetup);
      label.appendChild(input);
      nomsBox.appendChild(label);
    }
    row.appendChild(nomsBox);
    var cols = document.createElement("div");
    cols.className = "equipes-colonnes";
    for (eq = 0; eq < 2; eq++) {
      col = document.createElement("div");
      col.className = "equipes-colonne";
      for (i = 0; i < setup.names.length; i++) {
        if ((affect[i] === 1 ? 1 : 0) !== eq) continue;
        (function (index) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn secondary equipes-joueur";
          btn.textContent = setup.names[index];
          btn.addEventListener("click", function () {
            var suite;
            lireNomsEquipesSetup();
            suite = window.Equipes.basculerJoueur(setup.affectationEquipes, index, setup.names);
            if (!suite.ok) {
              setup.prompt = window.Equipes.questionVide(langUi());
              $("enroll-title").textContent = setup.prompt;
              setBubble(setup.prompt);
              return;
            }
            setup.affectationEquipes = suite.affectation;
            renderGame();
          });
          col.appendChild(btn);
        })(i);
      }
      cols.appendChild(col);
    }
    row.appendChild(cols);
    ok = document.createElement("button");
    ok.type = "button";
    ok.className = "btn block";
    ok.id = "btn-equipes-ok";
    ok.textContent = langUi() === "en" ? "Ready" : "C'est bon";
    ok.addEventListener("click", function () {
      lireNomsEquipesSetup();
      answerSetup(langUi() === "en" ? "ready" : "c'est bon");
    });
    row.appendChild(ok);
    box.appendChild(row);
  }

  function renderTypeChoices() {
    var box = $("enroll-choices");
    if (!box) return;
    clearNode(box);
    if (setup && setup.phase === "ask-same") return;
    if (setup && setup.phase === "ask-duree") {
      box.hidden = false;
      var durees = window.Chrono ? window.Chrono.DUREES : [10, 15, 20];
      var d;
      for (d = 0; d < durees.length; d++) {
        (function (sec) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn block";
          btn.textContent = sec + " s";
          btn.addEventListener("click", function () { answerSetup(String(sec)); });
          box.appendChild(btn);
        })(durees[d]);
      }
      return;
    }
    if (setup && setup.phase === "ask-categorie") {
      box.hidden = false;
      var cats = window.Categorie ? window.Categorie.liste() : [];
      var c;
      for (c = 0; c < cats.length; c++) {
        (function (cat) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn block";
          btn.textContent = langUi() === "en" ? cat.labelEn : cat.label;
          btn.addEventListener("click", function () { answerSetup(cat.spoken); });
          box.appendChild(btn);
        })(cats[c]);
      }
      return;
    }
    if (setup && setup.phase === "ask-niveau") {
      box.hidden = false;
      var niveaux = window.Solo ? window.Solo.listeNiveaux() : [];
      var n;
      for (n = 0; n < niveaux.length; n++) {
        (function (niv) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn block";
          btn.textContent = langUi() === "en" ? niv.labelEn : niv.label;
          btn.addEventListener("click", function () { answerSetup(niv.spoken); });
          box.appendChild(btn);
        })(niveaux[n]);
      }
      return;
    }
    if (setup && setup.phase === "ask-equipes") {
      peindreConfigEquipes(box);
      return;
    }
    if (setup && setup.phase === "ask-objectif-coop") {
      box.hidden = false;
      var objs = [
        { spoken: langUi() === "en" ? "points" : "points", label: langUi() === "en" ? "Points" : "Points" },
        { spoken: langUi() === "en" ? "names" : "noms", label: langUi() === "en" ? "Names" : "Noms" }
      ];
      var o;
      for (o = 0; o < objs.length; o++) {
        (function (obj) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn block";
          btn.textContent = obj.label;
          btn.addEventListener("click", function () { answerSetup(obj.spoken); });
          box.appendChild(btn);
        })(objs[o]);
      }
      return;
    }
    if (setup && setup.phase === "ask-categorie-solo") {
      box.hidden = false;
      var catsSolo = window.Categorie ? window.Categorie.liste() : [];
      var cs;
      for (cs = 0; cs < catsSolo.length; cs++) {
        (function (cat) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn block";
          btn.textContent = langUi() === "en" ? cat.labelEn : cat.label;
          btn.addEventListener("click", function () { answerSetup(cat.spoken); });
          box.appendChild(btn);
        })(catsSolo[cs]);
      }
      var aucune = document.createElement("button");
      aucune.type = "button";
      aucune.className = "btn secondary block";
      aucune.textContent = langUi() === "en" ? "No category" : "Aucune";
      aucune.addEventListener("click", function () { answerSetup(langUi() === "en" ? "none" : "aucune"); });
      box.appendChild(aucune);
      return;
    }
    if (!setup || setup.phase !== "ask-type") {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var types = window.Noms.partyTypes();
    var i;
    for (i = 0; i < types.length; i++) {
      (function (type) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn block";
        btn.textContent = window.Noms.typeLabel ? window.Noms.typeLabel(type) : type.label;
        btn.addEventListener("click", function () { answerSetup(type.label); });
        box.appendChild(btn);
      })(types[i]);
    }
  }

  var finConfirmTimer = 0;

  function cacherConfirmationFin() {
    if (finConfirmTimer) clearTimeout(finConfirmTimer);
    finConfirmTimer = 0;
    var box = $("fin-confirm");
    if (box) box.hidden = true;
    var jeu = $("fin-jeu");
    if (jeu) jeu.hidden = true;
  }

  function montrerConfirmationFin(question) {
    var texte = question || "Terminer la partie ?";
    var questionMenu = $("fin-question");
    if (questionMenu) questionMenu.textContent = texte;
    var questionJeu = $("fin-jeu-question");
    if (questionJeu) questionJeu.textContent = texte;
    var box = $("fin-confirm");
    if (box) {
      box.hidden = false;
      if (box.scrollIntoView) box.scrollIntoView({ block: "nearest" });
    }
    var jeu = $("fin-jeu");
    if (jeu && game && game.started) jeu.hidden = false;
    if (!box && !jeu) return;
    if (finConfirmTimer) clearTimeout(finConfirmTimer);
    finConfirmTimer = setTimeout(function () {
      finConfirmTimer = 0;
      var plan = window.Claudia && window.Claudia.suiteConfirmationFin
        ? window.Claudia.suiteConfirmationFin("", 6000)
        : { action: "annuler" };
      if (plan.action !== "terminer") cacherConfirmationFin();
    }, 6000);
  }

  var ficheModeId = "";

  function langModes() {
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function peindreCarteMode(id) {
    var item = window.Modes && window.Modes.parId ? window.Modes.parId(id) : null;
    if (!item) return;
    var carte = $(item.bouton);
    if (!carte) return;
    var nom = carte.querySelector(".mode-carte-nom");
    var ligne = carte.querySelector(".mode-carte-ligne");
    if (nom) nom.textContent = window.Modes.nom(id, langModes());
    if (ligne) ligne.textContent = window.Modes.ligne(id, langModes());
  }

  function peindreMenuModes() {
    var menu = $("menu-modes");
    var titre = $("menu-modes-titre");
    var actif = !!(setup || (game && game.started));
    var finie = !!(game && game.finished && !game.started);
    var ids, i, aides;
    if (titre) titre.textContent = window.Phrases ? window.Phrases.t("modesTitle") : "Modes";
    if (window.Modes && window.Modes.ids) {
      ids = window.Modes.ids();
      for (i = 0; i < ids.length; i++) peindreCarteMode(ids[i]);
    }
    aides = document.querySelectorAll(".mode-carte-aide");
    for (i = 0; i < aides.length; i++) {
      aides[i].textContent = window.Phrases ? window.Phrases.t("howToPlay") : "Comment jouer";
    }
    if ($("comment-kicker")) $("comment-kicker").textContent = window.Phrases ? window.Phrases.t("howToPlay") : "Comment jouer";
    if ($("btn-comment-ecouter")) $("btn-comment-ecouter").textContent = window.Phrases ? window.Phrases.t("listenCard") : "Écouter";
    if ($("btn-comment-passer")) $("btn-comment-passer").textContent = window.Phrases ? window.Phrases.t("skipCard") : "Passer";
    if (menu) menu.hidden = actif || finie || roomRole === "guest" || pendingJoin;
    document.body.classList.toggle("accueil-modes", !!(menu && !menu.hidden));
    peindreEtatOption("sens-inverse", "sens-inverse-etat");
    peindreEtatOption("vote-passagers-opt", "vote-passagers-etat");
  }

  function peindreEtatOption(idCase, idEtat) {
    var box = $(idCase);
    var etat = $(idEtat);
    var on = !!(box && box.checked);
    if (!etat) return;
    etat.textContent = window.Phrases ? window.Phrases.t(on ? "optionYes" : "optionNo") : (on ? "Oui" : "Non");
    etat.classList.toggle("is-on", on);
  }

  function parlerFiche(texte) {
    var propre = String(texte || "").replace(/\s+/g, " ").trim();
    if (!propre) return;
    if (!claudiaOn()) return;
    hush();
    if (window.speechSynthesis && typeof SpeechSynthesisUtterance === "function") {
      try {
        var utter = new SpeechSynthesisUtterance(propre);
        utter.lang = langModes() === "en" ? "en-CA" : "fr-CA";
        if (speechVoice) utter.voice = speechVoice;
        window.speechSynthesis.speak(utter);
        debug("fiche · parole locale");
        return;
      } catch (error) {}
    }
    speak(propre, null, "fiche");
  }

  function montrerFiche(id, ensuite) {
    var panel = $("panel-comment");
    var texte = window.Modes && window.Modes.fiche ? window.Modes.fiche(id, langModes()) : "";
    ficheModeId = id || "";
    if ($("comment-titre")) $("comment-titre").textContent = window.Modes ? window.Modes.nom(id, langModes()) : "";
    if ($("comment-texte")) $("comment-texte").textContent = texte;
    if (panel) panel.hidden = false;
    document.body.classList.add("fiche-ouverte");
    panelCommentSuite = typeof ensuite === "function" ? ensuite : null;
    parlerFiche(texte);
  }

  var panelCommentSuite = null;

  function cacherFiche() {
    var panel = $("panel-comment");
    if (panel) panel.hidden = true;
    document.body.classList.remove("fiche-ouverte");
    ficheModeId = "";
    panelCommentSuite = null;
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (error) {}
    }
  }

  function passerFiche() {
    var suite = panelCommentSuite;
    cacherFiche();
    if (suite) suite();
  }

  function ouvrirMode(id, lancer) {
    unlockAudio();
    montrerFiche(id, lancer);
  }

  function peindreBoutonPartie() {
    var button = $("btn-new-game");
    if (!button) return;
    peindreMenuModes();
    var actif = !!(setup || (game && game.started));
    var finie = !!(game && game.finished && !game.started);
    button.hidden = actif || finie;
    if ($("btn-contre")) $("btn-contre").hidden = actif || finie;
    if ($("btn-categorie")) $("btn-categorie").hidden = actif || finie;
    if ($("btn-menu-defi-ami")) $("btn-menu-defi-ami").hidden = actif || finie;
    if ($("btn-defi-jour")) {
      $("btn-defi-jour").hidden = actif || finie;
    }
    if ($("btn-solo-claudia")) {
      $("btn-solo-claudia").hidden = actif || finie;
    }
    if ($("btn-elimination")) {
      $("btn-elimination").hidden = actif || finie;
    }
    if ($("btn-coop")) {
      $("btn-coop").hidden = actif || finie;
    }
    if ($("btn-equipes")) {
      $("btn-equipes").hidden = actif || finie;
    }
    if ($("btn-vrai-faux")) {
      $("btn-vrai-faux").hidden = actif || finie;
    }
    var fin = $("btn-terminer");
    if (fin) fin.hidden = !actif;
    var finir = $("btn-finir");
    if (finir) {
      finir.hidden = !(game && game.started);
      if (amisRole === "invite") {
        finir.textContent = window.Phrases ? window.Phrases.t("boutonQuitterPartie") : "Quitter la partie";
      } else {
        finir.textContent = window.Phrases ? window.Phrases.t("boutonFin") : "Terminer";
      }
    }
  }

  function quitterPartieInvite() {
    var store = magasinAmisLocal();
    var etat = store ? store.lire() : null;
    var salle = salleAmisId;
    if (salleAmisLien) {
      try { salleAmisLien.fermer(); } catch (error) { /* ignore */ }
      salleAmisLien = null;
    }
    if (salle && window.Amis && etat && window.Amis.deconnecterSalle) {
      window.Amis.deconnecterSalle({ etat: etat, salle: salle }).catch(function () {});
    }
    amisRole = "";
    salleAmisId = "";
    amisSeq = 0;
    amisProposition = null;
    terminerPartie();
  }

  function renderEnroll() {
    var panel = $("enroll-panel");
    var button = $("btn-new-game");
    if (!panel || !button) return;
    var active = !!setup && !game.started;
    peindreBoutonPartie();
    panel.hidden = !active;
    $("enroll-numpad").hidden = !active || setup.phase !== "ask-count";
    peindreMemesJoueurs();
    if (!active) return;
    if (typeof panel.scrollIntoView === "function") panel.scrollIntoView({ block: "nearest" });
    $("enroll-title").textContent = setup.prompt || "Nouvelle partie";
    var heardNode = $("enroll-heard");
    heardNode.textContent = "";
    heardNode.hidden = true;
    if ($("enroll-transcript")) {
      $("enroll-transcript").hidden = setup.phase === "ask-equipes";
    }
    renderTypeChoices();
    peindreMemesJoueurs();
  }

  function montrerMessageBloquant(texte) {
    var avis = $("voice-state");
    if (avis) {
      avis.hidden = false;
      avis.className = "voice-state";
      avis.textContent = texte;
    }
    var ligne = $("heard-line");
    if (ligne) ligne.textContent = texte;
    var btn = $("btn-reessayer");
    if (btn) btn.hidden = false;
    stopListening();
    setVoiceState("");
  }

  function noterCredits(message) {
    if (!window.Ecoute || !window.Ecoute.creditsEpuises || !window.Ecoute.creditsEpuises(message)) return false;
    creditsEchecs += 1;
    debug("credits · " + String(message || "").slice(0, 160));
    if (creditsEchecs >= 2) {
      creditsCoupes = true;
      debug("credits · épuisés · arrêt");
      montrerMessageBloquant(window.Ecoute.MESSAGE_CREDITS);
      return true;
    }
    return false;
  }

  function marquerFenetreInscription() {
    if (!inscription.ecouteDepuis) return;
    inscription.ecouteMs += Date.now() - inscription.ecouteDepuis;
    inscription.ecouteDepuis = 0;
  }

  function retourPriseFaible(purpose) {
    var phrase = purpose === "joueur"
      ? "Je t'ai à peine entendu, redis ton nom."
      : purpose === "memes"
        ? "Je t'ai à peine entendu, redis oui ou non."
        : "Je t'ai à peine entendu, redis le nombre.";
    setBubble(phrase);
    speak(phrase, function () {
      if (!setup || inscription.silence || creditsCoupes) return;
      listen(purpose, onSetupHeard);
    }, "inscription");
  }

  function suiteSilenceInscription(purpose, onFinal, lang) {
    marquerFenetreInscription();
    if (creditsCoupes || inscription.silence) return;
    var plan = window.Ecoute && window.Ecoute.planInscription ? window.Ecoute.planInscription({
      voixFinie: inscription.voixFinie > 0,
      ecouteMs: inscription.ecouteMs,
      relances: inscription.relances,
      phase: setup && setup.phase,
      niveau: inscription.niveau || 0
    }) : { action: "relancer" };
    if (plan.action === "silence") {
      inscription.silence = true;
      debug("inscription · silence · " + inscription.relances);
      montrerMessageBloquant(plan.message || window.Ecoute.MESSAGE_SOURD);
      return;
    }
    if (plan.action === "relancer") {
      inscription.relances += 1;
      inscription.ecouteMs = 0;
      debug("inscription · relance · " + inscription.relances);
      if (plan.message) {
        setBubble(plan.message);
        speak(plan.message, function () { speakStep("silence"); }, "inscription");
      } else speakStep("silence");
      return;
    }
    setTimeout(function () {
      if (!setup || creditsCoupes || inscription.silence) return;
      listen(purpose || listenPurpose(setup.phase), onFinal || onSetupHeard, 1, lang || "", 0, false, false);
    }, 200);
  }

  function speakStep(chemin) {
    if (!setup || setup.phase === "done" || inscription.silence || creditsCoupes) return;
    var repose = chemin === "silence" || chemin === "repete" || chemin === "replay" || chemin === "explique" || chemin === "pointage" || chemin === "reprise" || chemin === "salon";
    var vivante = !!(speechListening && listenSink && (listenSink.purpose === "nombre" || listenSink.purpose === "joueur" || listenSink.purpose === "memes"));
    var ms = inscription.ecouteDepuis ? Date.now() - inscription.ecouteDepuis : 0;
    var planQ = window.Enregistre && window.Enregistre.planInvitation ? window.Enregistre.planInvitation({
      ecouteVivante: vivante,
      ecouteMs: vivante ? ms : 8000,
      repose: repose,
      chemin: chemin || "inscription"
    }) : { action: "poser", journal: "" };
    if (planQ.action === "garder") {
      var titreInscription = $("enroll-title");
      var dejaAffiche = !!(titreInscription && setup.prompt && titreInscription.textContent === setup.prompt);
      if (dejaAffiche) {
        debug("inscription · question gardée · " + (chemin || "inscription") + " · " + ms + " ms");
        return;
      }
      debug("inscription · question mise à jour pendant l'écoute · " + (setup.prompt || ""));
    }
    if (planQ.journal) debug(planQ.journal);
    var phase = setup.phase;
    inscription.voixFinie = 0;
    inscription.ecouteDepuis = 0;
    renderGame();
    speak(setup.prompt, function () {
      if (!setup || setup.phase !== phase || inscription.silence || creditsCoupes) return;
      inscription.voixFinie = Date.now();
      inscription.ecouteMs = 0;
      if (micEmbedded || micDenied) return;
      listen(listenPurpose(phase), onSetupHeard);
    }, "inscription");
  }

  function onSetupHeard(heard) {
    if (noterAnneeEntendue(heard)) return;
    if (!setup) return;
    if (!String(heard || "").replace(/\s+/g, " ").trim()) {
      suiteSilenceInscription(listenPurpose(setup.phase), onSetupHeard, "");
      return;
    }
    inscription.relances = 0;
    inscription.ecouteMs = 0;
    var cmd = window.Noms.commandOf(heard);
    if (window.Defi && window.Defi.estDefi(heard)) {
      lancerDefiDepuisSetup();
      return;
    }
    if (window.Solo && window.Solo.estSolo(heard)) {
      lancerSoloDepuisSetup();
      return;
    }
    if (window.Elimination && window.Elimination.estLancement(heard)) {
      lancerEliminationDepuisSetup();
      return;
    }
    if (window.Equipes && window.Equipes.estLancement(heard)) {
      lancerEquipesDepuisSetup();
      return;
    }
    if (window.VraiFaux && /vrai ou faux|true or false/.test(String(heard || "").toLowerCase())) {
      lancerVraiFauxDepuisSetup();
      return;
    }
    if (cmd && cmd.id !== "ajoute" && cmd.id !== "retire" && cmd.id !== "passe") {
      cmd.brut = heard;
      runCommand(cmd);
      return;
    }
    answerSetup(heard);
  }

  function answerSetup(raw) {
    if (!setup) return;
    if (setup.phase === "ask-same") {
      var jugeMemes = window.Ecoute && window.Ecoute.jugerEntendu
        ? window.Ecoute.jugerEntendu("memes", raw)
        : { action: "ignorer" };
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "memes") {
        accepterMemesJoueurs();
        return;
      }
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "nouveaux") {
        refuserMemesJoueurs();
        return;
      }
      if (jugeMemes.action === "accepter" && jugeMemes.raison === "nombre") {
        refuserMemesJoueurs();
        answerSetup(jugeMemes.texte);
        return;
      }
      speakStep("silence");
      return;
    }
    var noted = setup.phase === "ask-count" ? window.Noms.parseSpokenCount(raw) : null;
    hush();
    setup = window.Noms.applySetup(setup, raw);
    if (noted) setBubble(noted + (noted > 1 ? " joueurs." : " joueur."));
    if (setup && setup.phase === "ask-type" && appliquerDefiAmiAuSetup(setup)) {
      finishSetup();
      return;
    }
    if (setup.phase === "done") finishSetup();
    else speakStep();
  }

  function finishSetup() {
    var done = setup;
    var type = done ? window.Noms.partyType(done.typeId) : null;
    var kept = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      if (game.players[i].seat === "phone") kept.push(game.players[i]);
    }
    setup = null;
    game.players = [];
    game.typeId = done && done.typeId ? done.typeId : "";
    game.categorieId = done && done.categorieId ? done.categorieId : "";
    game.niveauId = done && done.niveauId ? done.niveauId : "";
    game.objectifCoop = done && done.objectifCoop === "noms" ? "noms" : (done && done.objectifCoop === "points" ? "points" : "");
    game.nomsEquipes = window.Equipes
      ? [
        window.Equipes.nettoyerNom(done && done.nomsEquipes && done.nomsEquipes[0], langUi(), 0),
        window.Equipes.nettoyerNom(done && done.nomsEquipes && done.nomsEquipes[1], langUi(), 1)
      ]
      : ["Équipe avant", "Équipe arrière"];
    game.derniersEquipe = window.Equipes ? window.Equipes.etatTourVide() : { derniers: [null, null] };
    game.chronoSec = done && done.chronoSec ? done.chronoSec : 15;
    if (defiAmiCharge && defiAmiCharge.m === "contre" && defiAmiCharge.t) game.chronoSec = defiAmiCharge.t;
    game.mode = type && type.scoreMode ? type.scoreMode : "strict";
    if (done) {
      var nomsSetup = done.names.slice();
      if (window.Solo && window.Solo.actif(game.typeId) && nomsSetup.length > 1) nomsSetup = [nomsSetup[0]];
      for (i = 0; i < nomsSetup.length; i++) {
        game.players.push({
          id: game.nextId++,
          name: nomsSetup[i],
          seat: "car",
          connected: true,
          equipe: done && done.affectationEquipes && done.affectationEquipes[i] === 1 ? 1 : 0
        });
      }
      if (window.Solo && window.Solo.actif(game.typeId)) {
        game.players.push({
          id: game.nextId++,
          name: window.Solo.NOM_CLAUDIA,
          seat: "car",
          connected: true,
          cpu: true
        });
      }
    }
    for (i = 0; i < kept.length; i++) game.players.push(kept[i]);
    showTranscript("", false);
    sauverJoueurs(game.players);
    if (defiAmiCharge) {
      defiAmiPartie = defiAmiCharge;
      try { sessionStorage.setItem(DEFI_AMI_KEY, JSON.stringify(defiAmiPartie)); } catch (error) {}
    }
    startGame();
    publishRoom();
  }

  function oublierDefiAmiLance() {
    defiAmiCharge = null;
    defiAmiPartie = null;
    try { sessionStorage.removeItem(DEFI_AMI_KEY); } catch (error) {}
  }

  function lancerContre() {
    debug("démarrage · contre-la-montre");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        contre: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.contre = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerCategorie() {
    debug("démarrage · catégorie imposée");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        categorie: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.categorie = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerDefi() {
    debug("démarrage · défi du jour");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        defi: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.defi = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerSolo() {
    debug("démarrage · solo contre Claudia");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        solo: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.solo = true;
      setup.count = 1;
      setup.phase = "ask-name";
      setup.prompt = window.Noms.applySetup(window.Noms.blankSetup(), "1").prompt;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerSoloDepuisSetup() {
    if (!setup) {
      lancerSolo();
      return;
    }
    setup.solo = true;
    if (setup.phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (setup.names && setup.names.length) {
      setup.names = [setup.names[0]];
      setup.count = 1;
      setup.typeId = "solo";
      setup.phase = "ask-niveau";
      setup.prompt = window.Noms.niveauQuestion ? window.Noms.niveauQuestion() : "Quel niveau? Facile, moyen ou difficile.";
      speakStep();
      return;
    }
    setup.count = 1;
    setup.phase = "ask-name";
    setup.prompt = window.Noms.applySetup(window.Noms.blankSetup(), "1").prompt;
    speakStep();
  }

  function direAide() {
    if (!game.started || !window.Coop) return;
    if (!coopActif()) {
      listenTurn();
      return;
    }
    var cat = "";
    if ((categorieActif() || soloCategorieActif()) && game.categorieId && window.Categorie) {
      cat = window.Categorie.libelle(game.categorieId, langUi());
    }
    var phrase = window.Coop.phraseAide(game.required, cat, langUi());
    setBubble(phrase);
    setGameMsg(phrase, "ok");
    speak(phrase, function () {
      if (game.started) listenTurn();
    }, "aide");
  }

  function lancerEquipes() {
    debug("démarrage · équipes");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        equipes: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.equipes = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerVraiFaux() {
    debug("démarrage · vrai ou faux nom");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        vraiFaux: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.vraiFaux = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerVraiFauxDepuisSetup() {
    if (!setup) {
      lancerVraiFaux();
      return;
    }
    setup.vraiFaux = true;
    if (setup.phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (setup.names && setup.count && setup.names.length >= setup.count) {
      setup.typeId = "vrai-faux";
      setup.phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function lancerEquipesDepuisSetup() {
    if (!setup) {
      lancerEquipes();
      return;
    }
    setup.equipes = true;
    if (setup.phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (setup.names && setup.count && setup.names.length >= setup.count) {
      if (setup.names.length < 2) {
        setup.prompt = window.Equipes ? window.Equipes.questionMinimum(langUi()) : "Le mode équipes demande au moins deux joueurs.";
        speakStep();
        return;
      }
      setup.typeId = "equipes";
      setup.nomsEquipes = window.Equipes ? window.Equipes.nomsDefaut(langUi()) : ["Équipe avant", "Équipe arrière"];
      setup.affectationEquipes = window.Equipes ? window.Equipes.repartirAlternance(setup.names) : [];
      setup.phase = "ask-equipes";
      setup.prompt = window.Equipes ? window.Equipes.questionConfig(langUi()) : "Équipes : touche un joueur.";
      speakStep();
      return;
    }
    speakStep();
  }

  function lancerCoop() {
    debug("démarrage · coopératif");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        coop: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.coop = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerElimination() {
    debug("démarrage · élimination");
    oublierDefiAmiLance();
    unlockAudio();
    planMusique("commencer");
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = {
        phase: "ask-same",
        names: anciens,
        elimination: true,
        prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en")
      };
    } else {
      setup = window.Noms.blankSetup();
      setup.elimination = true;
    }
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    speakStep();
  }

  function lancerEliminationDepuisSetup() {
    if (!setup) {
      lancerElimination();
      return;
    }
    setup.elimination = true;
    if (setup.phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (setup.names && setup.count && setup.names.length >= setup.count) {
      setup.typeId = "elimination";
      setup.phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function lancerDefiDepuisSetup() {
    if (!setup) {
      lancerDefi();
      return;
    }
    setup.defi = true;
    if (setup.phase === "ask-same") {
      accepterMemesJoueurs();
      return;
    }
    if (setup.names && setup.count && setup.names.length >= setup.count) {
      setup.typeId = "defi";
      setup.phase = "done";
      finishSetup();
      return;
    }
    speakStep();
  }

  function commencer() {
    debug("démarrage · bouton Commencer");
    debug("accueil · bouton commencer");
    posterJournal(false, false);
    unlockAudio();
    planMusique("commencer");
    var plan = window.Ecoute && window.Ecoute.planAccueil ? window.Ecoute.planAccueil({ deja: explicationDite }) : { parler: !explicationDite, demarrer: true };
    if (!plan.parler) {
      beginNewGame();
      return;
    }
    explicationDite = true;
    try { sessionStorage.setItem("rth-explication", "1"); } catch (error) {}
    var courte = window.Phrases ? window.Phrases.t("cestParti") : "C'est parti !";
    speak(courte, function () {
      beginNewGame();
    }, "depart");
  }

  function beginNewGame() {
    if (game.started) {
      hush();
      game.started = false;
      game.finished = false;
    }
    unlockAudio();
    hush();
    chargerSons();
    inscription = { voixFinie: 0, ecouteDepuis: 0, ecouteMs: 0, relances: 0, silence: false, niveau: 0 };
    var anciens = lireJoueursSauves();
    if (anciens.length) {
      setup = { phase: "ask-same", names: anciens, chaine: true, prompt: window.Noms.questionMemesJoueurs(anciens, window.Phrases && window.Phrases.lang() === "en") };
      debug("démarrage · mêmes joueurs proposés · " + anciens.join(", "));
    } else {
      setup = window.Noms.blankSetup();
      setup.chaine = true;
    }
    defiAmiCharge = null;
    defiAmiPartie = null;
    try { sessionStorage.removeItem(DEFI_AMI_KEY); } catch (error) {}
    preparerParole(setup.prompt);
    envoyerRapportImportant();
    setSetupMsg("");
    if ($("enroll-input")) $("enroll-input").value = "";
    speakStep();
  }

  var JOUEURS_KEY = "rth-derniers-joueurs";

  function lireJoueursSauves() {
    var noms = [];
    var i;
    try {
      var brut = JSON.parse(localStorage.getItem(JOUEURS_KEY) || "[]");
      if (Array.isArray(brut)) {
        for (i = 0; i < brut.length; i++) {
          if (typeof brut[i] === "string" && brut[i].replace(/\s+/g, " ").trim()) noms.push(brut[i].replace(/\s+/g, " ").trim().slice(0, 40));
        }
      }
    } catch (error) {}
    if (!noms.length && game.players && game.players.length) {
      for (i = 0; i < game.players.length; i++) {
        if (game.players[i] && game.players[i].name && !joueurClaudia(game.players[i])) noms.push(game.players[i].name);
      }
    }
    return noms;
  }

  function sauverJoueurs(players) {
    var noms = [];
    var i;
    for (i = 0; i < (players || []).length; i++) {
      if (players[i] && players[i].name && !joueurClaudia(players[i])) noms.push(players[i].name);
    }
    try { localStorage.setItem(JOUEURS_KEY, JSON.stringify(noms)); } catch (error) {}
  }

  function accepterMemesJoueurs() {
    if (!setup || setup.phase !== "ask-same") return;
    debug("démarrage · mêmes joueurs");
    var noms = setup.names || [];
    setup = {
      phase: "ask-type",
      count: noms.length,
      index: noms.length,
      names: noms.slice(),
      pendingName: "",
      nameAsk: 0,
      typeId: "",
      pendingTypeId: "",
      chronoSec: 15,
      defi: !!(setup && setup.defi),
      solo: !!(setup && setup.solo),
      elimination: !!(setup && setup.elimination),
      coop: !!(setup && setup.coop),
      equipes: !!(setup && setup.equipes),
      vraiFaux: !!(setup && setup.vraiFaux),
      contre: !!(setup && setup.contre),
      categorie: !!(setup && setup.categorie),
      chaine: !!(setup && setup.chaine),
      objectifCoop: "",
      nomsEquipes: ["", ""],
      affectationEquipes: [],
      categorieId: "",
      niveauId: "",
      soloCatFaite: false,
      prompt: ""
    };
    if (setup.defi) {
      setup.typeId = "defi";
      setup.phase = "done";
      finishSetup();
      return;
    }
    if (setup.solo) {
      setup.names = setup.names.length ? [setup.names[0]] : setup.names;
      setup.count = 1;
      setup.typeId = "solo";
      setup.phase = "ask-niveau";
      setup.prompt = window.Noms.niveauQuestion ? window.Noms.niveauQuestion() : (window.Solo ? window.Solo.questionNiveau(langUi()) : "Quel niveau?");
      speakStep();
      return;
    }
    if (setup.elimination) {
      setup.typeId = "elimination";
      setup.phase = "done";
      finishSetup();
      return;
    }
    if (setup.equipes) {
      setup.typeId = "equipes";
      if (!setup.names || setup.names.length < 2) {
        setup.phase = "ask-count";
        setup.prompt = window.Equipes ? window.Equipes.questionMinimum(langUi()) : "Le mode équipes demande au moins deux joueurs.";
        speakStep();
        return;
      }
      setup.nomsEquipes = window.Equipes ? window.Equipes.nomsDefaut(langUi()) : ["Équipe avant", "Équipe arrière"];
      setup.affectationEquipes = window.Equipes ? window.Equipes.repartirAlternance(setup.names) : [];
      setup.phase = "ask-equipes";
      setup.prompt = window.Equipes ? window.Equipes.questionConfig(langUi()) : "Équipes : touche un joueur pour changer de côté.";
      speakStep();
      return;
    }
    if (setup.vraiFaux) {
      setup.typeId = "vrai-faux";
      setup.phase = "done";
      finishSetup();
      return;
    }
    if (setup.contre) {
      setup.typeId = "contre";
      setup.phase = "ask-duree";
      setup.prompt = window.Noms.dureeQuestion ? window.Noms.dureeQuestion() : "Combien de secondes? Dix, quinze ou vingt.";
      speakStep();
      return;
    }
    if (setup.categorie) {
      setup.typeId = "categorie";
      setup.phase = "ask-categorie";
      setup.prompt = window.Noms.categorieQuestion ? window.Noms.categorieQuestion() : "Quelle catégorie? Acteurs, chanteurs ou sportifs.";
      speakStep();
      return;
    }
    if (setup.chaine) {
      setup.typeId = "chaine";
      setup.phase = "done";
      finishSetup();
      return;
    }
    if (setup.coop) {
      setup.typeId = "coop";
      setup.phase = "ask-objectif-coop";
      setup.prompt = window.Coop && window.Coop.questionObjectif
        ? window.Coop.questionObjectif(langUi())
        : "Objectif d'équipe? Points, ou noms.";
      speakStep();
      return;
    }
    if (appliquerDefiAmiAuSetup(setup)) {
      finishSetup();
      return;
    }
    if (window.Noms.partyTypes().length === 1) {
      setup.typeId = window.Noms.partyTypes()[0].id;
      setup.phase = "done";
      finishSetup();
      return;
    }
    setup.prompt = window.Noms.typeQuestion ? window.Noms.typeQuestion() : "Quel type de partie?";
    speakStep();
  }

  function refuserMemesJoueurs() {
    debug("démarrage · nouveaux joueurs");
    var flags = setup || {};
    setup = window.Noms.blankSetup();
    setup.defi = !!flags.defi;
    setup.solo = !!flags.solo;
    setup.elimination = !!flags.elimination;
    setup.coop = !!flags.coop;
    setup.equipes = !!flags.equipes;
    setup.vraiFaux = !!flags.vraiFaux;
    setup.contre = !!flags.contre;
    setup.categorie = !!flags.categorie;
    setup.chaine = !!flags.chaine;
    if (setup.solo) {
      setup.count = 1;
      setup.phase = "ask-name";
      setup.prompt = window.Noms.applySetup(window.Noms.blankSetup(), "1").prompt;
    }
    speakStep();
  }

  function replaySetup() {
    if (!setup) return;
    var plan = window.Ecoute && window.Ecoute.planRejouer ? window.Ecoute.planRejouer({
      enCours: paroleEnCours,
      verrou: paroleVerrou,
      prompt: setup.prompt,
      ageMs: paroleVerrouAt ? Date.now() - paroleVerrouAt : 0
    }) : { action: "rejouer", journal: "" };
    if (plan.action === "garder") {
      if (plan.journal) debug(plan.journal);
      return;
    }
    hush();
    speakStep("replay");
  }

  function cancelSetup() {
    setup = null;
    hush();
    showTranscript("", false);
    if ($("enroll-input")) $("enroll-input").value = "";
    renderGame();
    planMusique("accueil");
  }

  function buildNumpad() {
    var pad = $("enroll-numpad");
    if (!pad || pad.childNodes.length) return;
    var n;
    for (n = 1; n <= 6; n++) {
      (function (value) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn numpad-big";
        btn.textContent = String(value);
        btn.setAttribute("aria-label", value + (value > 1 ? " joueurs" : " joueur"));
        btn.addEventListener("click", function () {
          debug("démarrage · pavé · " + value);
          answerSetup(String(value));
        });
        pad.appendChild(btn);
      })(n);
    }
  }

  function selectTab(name) {
    if (name !== "micro" && name !== "jeu" && name !== "propos") name = "jeu";
    var leavingGame = currentTab === "jeu" && name !== "jeu";
    currentTab = name;
    if (partiesOuvertes && name === "jeu") fermerParties();
    if (amisOuverts && name === "jeu") fermerAmis();
    if ($("btn-back-game")) $("btn-back-game").hidden = name !== "propos" && !partiesOuvertes && !amisOuverts;
    if ($("btn-about")) $("btn-about").setAttribute("aria-current", name === "propos" ? "page" : "false");
    if ($("panel-micro")) $("panel-micro").hidden = name !== "micro";
    $("panel-jeu").hidden = name !== "jeu";
    if ($("panel-propos")) $("panel-propos").hidden = name !== "propos";
    var lede = document.querySelector(".lede");
    if (lede) lede.hidden = name === "jeu";
    writeStore(TAB_KEY, name);
    if (name === "micro") document.title = window.Phrases ? window.Phrases.t("appTitle") : "Le jeu des noms";
    else updateTitle();
    if (name === "jeu") return;
    if (leavingGame && !game.started && !setup) {
      homeNeedsGesture = false;
      stopListening();
      setVoiceState("");
    }
  }

  function appliquerReprise(plan) {
    if (!plan || plan.action === "rien") return false;
    if (plan.action === "toucher") {
      pageGel = true;
      debug("page · reprise · touche");
      montrerMessageBloquant(plan.message || "Touche pour reprendre");
      return true;
    }
    if (plan.action === "reprendre") {
      debug("page · reprise · écoute");
      pageActiveA = Date.now();
      if (game.started) listenTurn();
      else if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
      return true;
    }
    return false;
  }

  function bindPageLife() {
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", function () {
        debug("enreg · appareils · devicechange");
      });
    }
    var poulsAttendu = Date.now() + 1000;
    setInterval(function () {
      var maintenant = Date.now();
      var pouls = window.Enregistre && window.Enregistre.planPouls
        ? window.Enregistre.planPouls({ maintenant: maintenant, attendu: poulsAttendu })
        : { journal: "" };
      if (pouls.journal) debug(pouls.journal);
      poulsAttendu = maintenant + 1000;
    }, 1000);
    document.addEventListener("visibilitychange", function () {
      debug("page · visibilitychange · " + document.visibilityState);
      if (document.visibilityState === "visible") debug("page · visible");
      if (document.visibilityState === "hidden") {
        pageCacheeA = Date.now();
        posterJournal(true, true);
        return;
      }
      var cacheMs = pageCacheeA ? Date.now() - pageCacheeA : 0;
      pageCacheeA = 0;
      var reprise = window.Enregistre && window.Enregistre.planReprisePage ? window.Enregistre.planReprisePage({
        evenement: "visible",
        cacheMs: cacheMs,
        inactifMs: Date.now() - pageActiveA,
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr"
      }) : { action: "rien" };
      if (appliquerReprise(reprise)) return;
      var plan = window.Ecoute && window.Ecoute.repriseAuto ? window.Ecoute.repriseAuto({
        cause: microCoupe ? "aborted" : "",
        visible: true,
        paused: userPaused,
        essais: reprisesAuto
      }) : { };
      if (plan === true) {
        reprisesAuto += 1;
        microCoupe = false;
        debug("micro · reprise auto");
        cacherMicro();
        if (game.started) listenTurn();
        else if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
      }
    });
    document.addEventListener("freeze", function () {
      debug("page · freeze");
      if (!pageCacheeA) pageCacheeA = Date.now();
    });
    document.addEventListener("resume", function () {
      debug("page · resume");
      var cacheMs = pageCacheeA ? Date.now() - pageCacheeA : 0;
      pageCacheeA = 0;
      var reprise = window.Enregistre && window.Enregistre.planReprisePage ? window.Enregistre.planReprisePage({
        evenement: "resume",
        cacheMs: cacheMs,
        inactifMs: Date.now() - pageActiveA,
        langue: window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr"
      }) : { action: "rien" };
      appliquerReprise(reprise);
    });
    window.addEventListener("pagehide", function (event) {
      stopListening();
      log("PAGE pagehide persisted=" + (event.persisted ? "oui" : "non"));
      posterJournal(true, true);
    });
    window.addEventListener("pageshow", function (event) {
      log("PAGE pageshow persisted=" + (event.persisted ? "oui" : "non"));
    });
  }

  function closeGameMenu() {
    var menu = $("game-menu");
    var btn = $("btn-menu");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function openConditions() {
    var panel = $("panel-conditions");
    if (!panel) return;
    panel.hidden = false;
    if ($("btn-conditions-fermer")) $("btn-conditions-fermer").focus();
  }

  function closeConditions() {
    var panel = $("panel-conditions");
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if ($("btn-menu")) $("btn-menu").focus();
  }

  function ligneTest(ok, label, ms, detail) {
    return (ok ? "✓" : "✗") + "  " + label + "  " + ms + " ms" + (detail ? "  " + detail : "");
  }

  function probeRelais(path) {
    var base = window.Config && window.Config.RELAIS_URL ? String(window.Config.RELAIS_URL).replace(/\/$/, "") : "";
    var started = Date.now();
    return new Promise(function (resolve) {
      var finished = false;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        resolve({ ok: false, ms: Date.now() - started, detail: "timeout" });
      }, 6000);
      fetch(base + path, { method: "GET", headers: { Accept: "application/json" } }).then(function (res) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        var ok = path === "/" ? true : res.ok;
        resolve({ ok: ok, ms: Date.now() - started, detail: "HTTP " + res.status });
      }, function (error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({
          ok: false,
          ms: Date.now() - started,
          detail: window.Relais && window.Relais.nameFetchError ? window.Relais.nameFetchError(error) : "TypeError: Failed to fetch"
        });
      });
    });
  }

  function probeMicro() {
    var started = Date.now();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      return Promise.resolve({ ok: false, ms: 0, detail: "getUserMedia absent" });
    }
    return new Promise(function (resolve) {
      var finished = false;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        resolve({ ok: false, ms: Date.now() - started, detail: "timeout" });
      }, 4000);
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (finished) {
          stream.getTracks().forEach(function (track) { track.stop(); });
          return;
        }
        finished = true;
        clearTimeout(timer);
        stream.getTracks().forEach(function (track) { track.stop(); });
        resolve({ ok: true, ms: Date.now() - started, detail: "disponible" });
      }, function (error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({ ok: false, ms: Date.now() - started, detail: error && error.name ? error.name : "micro" });
      });
    });
  }

  function runConnexionTest() {
    var out = $("test-connexion");
    var button = $("btn-test-connexion");
    if (button) button.disabled = true;
    rapportTestLance = true;
    if (rapportAuto) {
      clearTimeout(rapportAuto);
      rapportAuto = 0;
    }
    var lines = [];
    var etapes = [];
    function noter(ok, label, ms, code, erreur) {
      etapes.push({ ok: ok, label: label, ms: ms, code: code, erreur: erreur || "" });
    }
    function show(line) {
      lines.push(line);
      if (out) out.textContent = lines.join("\n");
      try { journalVoix("essai", line); } catch (error) { /* le texte reste visible */ }
    }
    try {
    show("Test démarré");
    var brokers = window.Transport.BROKERS.slice();
    var index = 0;
    function nextBroker() {
      if (index >= brokers.length) return probeMicro();
      var broker = brokers[index];
      index += 1;
      var started = Date.now();
      return window.Transport.essaiConnexion(broker.url, { timeout: 6000 }).then(function (result) {
        noter(true, broker.id, result.ms, "", broker.url);
        show(ligneTest(true, broker.id, result.ms, broker.url));
        return nextBroker();
      }, function (error) {
        var code = error && (error.code || error.code === 0) ? error.code : "";
        var detail = error && error.message ? error.message : "échec";
        noter(false, broker.id, Date.now() - started, code, detail);
        show(ligneTest(false, broker.id, Date.now() - started, (code !== "" ? "code " + code + "  " : "") + detail));
        return nextBroker();
      });
    }
    probeRelais("/").then(function (res) {
      noter(res.ok, "Relais GET /", res.ms, "", res.detail);
      show(ligneTest(res.ok, "Relais GET /", res.ms, res.detail));
      return probeRelais("/noms");
    }).then(function (res) {
      noter(res.ok, "Relais GET /noms", res.ms, "", res.detail);
      show(ligneTest(res.ok, "Relais GET /noms", res.ms, res.detail));
      return nextBroker();
    }).then(function (res) {
      if (res) {
        noter(res.ok, "Micro", res.ms, "", res.detail);
        show(ligneTest(res.ok, "Micro", res.ms, res.detail));
      }
      if (button) button.disabled = false;
      rapportDejaEnvoye = true;
      return posterRapport(etapes);
    }, function (error) {
      show(ligneTest(false, "Test", 0, error && error.message ? error.message : "échec"));
      if (button) button.disabled = false;
      rapportDejaEnvoye = true;
      return posterRapport(etapes);
    });
    } catch (error) {
      show(ligneTest(false, "Test", 0, error && error.message ? error.message : "échec"));
      if (button) button.disabled = false;
    }
  }

  function copierRapport() {
    var text = rapportTexte();
    var extra = $("test-connexion");
    if (extra && extra.textContent) text += "\n\n" + extra.textContent;
    var area = $("debug-report");
    function montrer() {
      if (!area) return;
      area.hidden = false;
      area.value = text;
      try { area.focus(); area.select(); } catch (error) { /* privé */ }
      journalVoix("rapport", "affiché, le presse-papier a refusé");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        journalVoix("rapport", "copié");
      }, montrer);
      return;
    }
    montrer();
  }

  function bindEvents() {
    if ($("tab-micro")) $("tab-micro").addEventListener("click", function () { selectTab("micro"); });
    if ($("btn-start-mic")) $("btn-start-mic").addEventListener("click", startMic);
    if ($("btn-stop-mic")) $("btn-stop-mic").addEventListener("click", stopMic);
    var marks = document.querySelectorAll("[data-mark]");
    for (var i = 0; i < marks.length; i++) {
      marks[i].addEventListener("click", function () {
        setMark(this.getAttribute("data-mark"));
      });
    }
    if ($("btn-copy")) $("btn-copy").addEventListener("click", copyReport);
    if ($("btn-clear-log")) $("btn-clear-log").addEventListener("click", onClearLog);
    if ($("report-details")) $("report-details").addEventListener("toggle", function () {
      if ($("report-details").open) $("report-full").value = buildReport();
    });
    $("btn-replay-same").addEventListener("click", replaySame);
    $("btn-other").addEventListener("click", backToSetup);
    $("btn-new-game").addEventListener("click", function () {
      ouvrirMode("chaine", commencer);
    });
    if ($("btn-contre")) $("btn-contre").addEventListener("click", function () {
      ouvrirMode("contre", lancerContre);
    });
    if ($("btn-categorie")) $("btn-categorie").addEventListener("click", function () {
      ouvrirMode("categorie", lancerCategorie);
    });
    if ($("btn-menu-defi-ami")) $("btn-menu-defi-ami").addEventListener("click", function () {
      ouvrirMode("defi-ami", null);
    });
    if ($("btn-defi-jour")) $("btn-defi-jour").addEventListener("click", function () {
      ouvrirMode("defi", lancerDefi);
    });
    if ($("btn-solo-claudia")) $("btn-solo-claudia").addEventListener("click", function () {
      ouvrirMode("solo", lancerSolo);
    });
    if ($("btn-elimination")) $("btn-elimination").addEventListener("click", function () {
      ouvrirMode("elimination", lancerElimination);
    });
    if ($("btn-coop")) $("btn-coop").addEventListener("click", function () {
      ouvrirMode("coop", lancerCoop);
    });
    if ($("btn-equipes")) $("btn-equipes").addEventListener("click", function () {
      ouvrirMode("equipes", lancerEquipes);
    });
    if ($("btn-vrai-faux")) $("btn-vrai-faux").addEventListener("click", function () {
      ouvrirMode("vrai-faux", lancerVraiFaux);
    });
    if ($("btn-vf-vrai")) $("btn-vf-vrai").addEventListener("click", function () {
      revelerVraiFaux("vrai");
    });
    if ($("btn-vf-faux")) $("btn-vf-faux").addEventListener("click", function () {
      revelerVraiFaux("faux");
    });
    if ($("btn-vf-suite")) $("btn-vf-suite").addEventListener("click", function () {
      suiteVraiFaux();
    });
    if ($("btn-vf-piege")) $("btn-vf-piege").addEventListener("click", function () {
      var vf = etatVf();
      vf.saisiePiege = true;
      renderGame();
      speak(langUi() === "en" ? "Say or type the trap name." : "Dis ou tape le nom du piège.", function () {
        if (game.started) listenTurn();
      }, "vf-piege");
    });
    if ($("btn-vf-piege-ok")) $("btn-vf-piege-ok").addEventListener("click", function () {
      proposerPiegeVf($("vf-piege-nom") ? $("vf-piege-nom").value : "");
      if ($("vf-piege-nom")) $("vf-piege-nom").value = "";
    });
    if ($("vf-piege-nom")) $("vf-piege-nom").addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        proposerPiegeVf($("vf-piege-nom").value);
        $("vf-piege-nom").value = "";
      }
    });
    if ($("btn-comment-ecouter")) $("btn-comment-ecouter").addEventListener("click", function () {
      unlockAudio();
      parlerFiche($("comment-texte") ? $("comment-texte").textContent : "");
    });
    if ($("btn-comment-passer")) $("btn-comment-passer").addEventListener("click", function () {
      passerFiche();
    });
    var aidesFiche = document.querySelectorAll(".mode-carte-aide");
    var ai;
    for (ai = 0; ai < aidesFiche.length; ai++) {
      aidesFiche[ai].addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        ouvrirMode(this.getAttribute("data-fiche"), null);
      });
    }
    if ($("btn-coop-aide")) $("btn-coop-aide").addEventListener("click", function () {
      direAide();
    });
    if ($("sens-inverse")) $("sens-inverse").addEventListener("change", function () {
      try { localStorage.setItem("rth-sens-inverse", $("sens-inverse").checked ? "1" : "0"); } catch (error) {}
      peindreEtatOption("sens-inverse", "sens-inverse-etat");
    });
    if ($("vote-passagers-opt")) $("vote-passagers-opt").addEventListener("change", function () {
      try { localStorage.setItem(window.Vote.CLE, window.Vote.memoriser($("vote-passagers-opt").checked)); } catch (error) {}
      peindreEtatOption("vote-passagers-opt", "vote-passagers-etat");
    });
    if ($("btn-vote-clore")) $("btn-vote-clore").addEventListener("click", function () {
      cloreVote();
    });
    if ($("vote-liste")) $("vote-liste").addEventListener("click", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest("[data-nom]") : null;
      if (!btn || btn.disabled) return;
      envoyerVote(btn.getAttribute("data-nom") || "");
    });
    if ($("btn-finir")) $("btn-finir").addEventListener("click", function () {
      if (amisRole === "invite") {
        quitterPartieInvite();
        return;
      }
      endGame();
    });
    if ($("btn-terminer")) $("btn-terminer").addEventListener("click", function () {
      montrerConfirmationFin();
    });
    function confirmerFinOui() {
      var plan = window.Claudia && window.Claudia.suiteConfirmationFin
        ? window.Claudia.suiteConfirmationFin("oui", 0)
        : { action: "terminer" };
      pendingConfirm = null;
      cacherConfirmationFin();
      if (plan.action === "terminer") finirOuQuitter();
    }
    function confirmerFinNon() {
      pendingConfirm = null;
      cacherConfirmationFin();
    }
    if ($("btn-fin-oui")) $("btn-fin-oui").addEventListener("click", confirmerFinOui);
    if ($("btn-fin-jeu-oui")) $("btn-fin-jeu-oui").addEventListener("click", confirmerFinOui);
    if ($("btn-fin-non")) $("btn-fin-non").addEventListener("click", confirmerFinNon);
    if ($("btn-fin-jeu-non")) $("btn-fin-jeu-non").addEventListener("click", confirmerFinNon);
    if ($("chrono-durees")) {
      $("chrono-durees").addEventListener("click", function (event) {
        var btn = event.target && event.target.closest ? event.target.closest("[data-duree]") : null;
        if (!btn) return;
        reglerDureeChrono(btn.getAttribute("data-duree"));
      });
    }
    if ($("btn-reprendre")) $("btn-reprendre").addEventListener("click", function () {
      unlockAudio();
      reprendreJeu();
    });
    if ($("btn-reessayer")) $("btn-reessayer").addEventListener("click", function () {
      cacherMicro();
      var node = $("voice-state");
      if (node) node.hidden = true;
      microCoupe = false;
      reprisesAuto = 0;
      micDenied = false;
      inscription.silence = false;
      inscription.relances = 0;
      inscription.ecouteMs = 0;
      creditsCoupes = false;
      creditsEchecs = 0;
      pageGel = false;
      pageActiveA = Date.now();
      listenFromGesture = true;
      unlockAudio();
      if (game.started) listenTurn();
      else if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
    });
    if ($("btn-explain")) $("btn-explain").addEventListener("click", explainGame);
    if ($("btn-explain-play")) $("btn-explain-play").addEventListener("click", explainGame);
    if ($("btn-invite")) $("btn-invite").addEventListener("click", invitePhones);
    if ($("btn-parties")) $("btn-parties").addEventListener("click", ouvrirParties);
    if ($("btn-parties-fermer")) $("btn-parties-fermer").addEventListener("click", fermerParties);
    if ($("amis-montrer-en-ligne")) $("amis-montrer-en-ligne").addEventListener("change", function () {
      var store = magasinAmisLocal();
      if (!store || !store.montrerEnLigne) return;
      store.montrerEnLigne($("amis-montrer-en-ligne").checked);
      battrePresenceMaintenant();
    });
    if ($("amis-ouvrir-partie")) $("amis-ouvrir-partie").addEventListener("change", function () {
      if ($("amis-ouvrir-partie").checked) ouvrirPartieAuxAmis();
      else if (salleAmisId && window.Amis) {
        var storeOuv = magasinAmisLocal();
        window.Amis.ouvrirSalleAmis({ etat: storeOuv ? storeOuv.lire() : null, salle: salleAmisId, ouverte: false }).catch(function () {});
      }
    });
    if ($("btn-amis-nom-ok")) $("btn-amis-nom-ok").addEventListener("click", function () { arbitrerNomAmi(true); });
    if ($("btn-amis-nom-non")) $("btn-amis-nom-non").addEventListener("click", function () { arbitrerNomAmi(false); });
    if ($("btn-amis")) $("btn-amis").addEventListener("click", ouvrirAmis);
    if ($("btn-amis-fermer")) $("btn-amis-fermer").addEventListener("click", fermerAmis);
    if ($("btn-amis-annee-ok")) $("btn-amis-annee-ok").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var choix = $("amis-annee-choix");
      var annee = choix ? choix.value : "";
      if (!store || !window.Amis || window.Amis.anneeValide(annee) == null) {
        montrerMsgAmis(langUi() === "en" ? "Choose a year of birth." : "Choisis une année de naissance.");
        if ($("amis-msg")) $("amis-msg").hidden = false;
        return;
      }
      store.definirAnnee(annee);
      peindreAmis();
    });
    if ($("btn-amis-accepte-ok")) $("btn-amis-accepte-ok").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var box = $("amis-accepte-case");
      if (!store || !box || !box.checked) {
        montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
        if ($("amis-msg")) $("amis-msg").hidden = false;
        return;
      }
      store.accepter(true);
      store.activer();
      if (codeAmiEnAttente) ouvrirAmis();
      else peindreAmis();
    });
    if ($("btn-amis-parent-ok")) $("btn-amis-parent-ok").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var box = $("amis-parent-case");
      if (!store || !box || !box.checked) {
        montrerMsgAmis(texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées."));
        if ($("amis-msg")) $("amis-msg").hidden = false;
        return;
      }
      store.consentirParent(true);
      store.activer();
      if (codeAmiEnAttente) ouvrirAmis();
      else peindreAmis();
    });
    if ($("btn-amis-creer")) $("btn-amis-creer").addEventListener("click", function () {
      amisCreationOuverte = true;
      peindreAmis();
    });
    if ($("btn-amis-partager")) $("btn-amis-partager").addEventListener("click", function () {
      partagerCodeAmi();
    });
    if ($("btn-amis-ajouter")) $("btn-amis-ajouter").addEventListener("click", function () {
      ajouterAmiSaisi($("amis-code-saisie") ? $("amis-code-saisie").value : "");
    });
    if ($("amis-code-saisie")) $("amis-code-saisie").addEventListener("keydown", function (event) {
      if (event.key !== "Enter") return;
      event.preventDefault();
      ajouterAmiSaisi($("amis-code-saisie").value);
    });
    if ($("btn-amis-dire")) $("btn-amis-dire").addEventListener("click", function () {
      amisEcouteCode = true;
      listenFromGesture = true;
      unlockAudio();
      listen("amis-code", function (heard) {
        amisEcouteCode = false;
        ajouterAmiSaisi(heard);
      }, 1, "", 0, false, true);
    });
    if ($("btn-amis-vue-amis")) $("btn-amis-vue-amis").addEventListener("click", function () {
      amisVue = "amis";
      peindreVueAmis();
    });
    if ($("btn-amis-vue-rang")) $("btn-amis-vue-rang").addEventListener("click", function () {
      amisVue = "rang";
      peindreVueAmis();
    });
    if ($("btn-amis-jour")) $("btn-amis-jour").addEventListener("click", function () {
      amisPeriode = "jour";
      amisVue = "rang";
      peindreVueAmis();
      chargerAmisReseau();
    });
    if ($("btn-amis-semaine")) $("btn-amis-semaine").addEventListener("click", function () {
      amisPeriode = "semaine";
      amisVue = "rang";
      peindreVueAmis();
      chargerAmisReseau();
    });
    if ($("amis-surnom")) $("amis-surnom").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var etat = store ? store.lire() : null;
      var edit = $("amis-surnom-edit");
      if (edit) edit.hidden = !edit.hidden;
      if ($("amis-surnom-saisie") && etat) $("amis-surnom-saisie").value = etat.surnom || "";
    });
    if ($("btn-amis-surnom-ok")) $("btn-amis-surnom-ok").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var etat = store ? store.lire() : null;
      var surnom = $("amis-surnom-saisie") ? $("amis-surnom-saisie").value : "";
      if (!window.Amis || !etat) return;
      window.Amis.changerSurnom({ etat: etat, surnom: surnom }).then(function (rep) {
        store.garderProfil({
          id: etat.id,
          secret: etat.secret,
          code: etat.code,
          surnom: (rep && rep.surnom) || surnom
        });
        if ($("amis-surnom-edit")) $("amis-surnom-edit").hidden = true;
        return chargerAmisReseau();
      }).catch(function (error) {
        montrerMsgAmis(messageErreurAmis(error));
      });
    });
    if ($("btn-amis-recup")) $("btn-amis-recup").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var etat = store ? store.lire() : null;
      var code = window.Amis ? window.Amis.codeRecuperation(etat) : "";
      var box = $("amis-recup-box");
      if (box) box.hidden = !box.hidden;
      if (box && !box.hidden) dessinerQrAmis($("amis-recup-qr"), code);
    });
    if ($("btn-amis-restaurer-ok")) $("btn-amis-restaurer-ok").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var brut = $("amis-restaurer-saisie") ? $("amis-restaurer-saisie").value : "";
      var creds = window.Amis ? window.Amis.lireRecuperation(brut) : null;
      if (!store || !creds) {
        montrerMsgAmis(langUi() === "en" ? "That recovery code is not valid." : "Ce code de récupération n'est pas valide.");
        if ($("amis-msg")) $("amis-msg").hidden = false;
        return;
      }
      window.Amis.lireProfil({ etat: creds }).then(function (profil) {
        store.garderProfil({
          id: creds.id,
          secret: creds.secret,
          code: profil.code,
          surnom: profil.surnom
        });
        if ($("amis-recup-box")) $("amis-recup-box").hidden = true;
        return chargerAmisReseau();
      }).catch(function (error) {
        montrerMsgAmis(messageErreurAmis(error));
      });
    });
    if ($("btn-amis-supprimer")) $("btn-amis-supprimer").addEventListener("click", function () {
      if ($("amis-suppr-confirm")) $("amis-suppr-confirm").hidden = false;
    });
    if ($("btn-amis-suppr-non")) $("btn-amis-suppr-non").addEventListener("click", function () {
      if ($("amis-suppr-confirm")) $("amis-suppr-confirm").hidden = true;
    });
    if ($("btn-amis-suppr-oui")) $("btn-amis-suppr-oui").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var etat = store ? store.lire() : null;
      if ($("amis-suppr-confirm")) $("amis-suppr-confirm").hidden = true;
      if (!window.Amis || !etat || !etat.id) {
        if (store) store.oublierProfil();
        peindreAmis();
        return;
      }
      window.Amis.supprimerProfil({ etat: etat }).then(function () {
        store.toutEffacer();
        peindreAmis();
      }).catch(function (error) {
        montrerMsgAmis(messageErreurAmis(error));
      });
    });
    if ($("btn-lier-facebook")) $("btn-lier-facebook").addEventListener("click", function () {
      lancerLiaison("facebook");
    });
    if ($("btn-lier-x")) $("btn-lier-x").addEventListener("click", function () {
      lancerLiaison("x");
    });
    if ($("btn-delier-facebook")) $("btn-delier-facebook").addEventListener("click", function () {
      delierLiaison("facebook");
    });
    if ($("btn-delier-x")) $("btn-delier-x").addEventListener("click", function () {
      delierLiaison("x");
    });
    if ($("btn-amis-envoyer")) $("btn-amis-envoyer").addEventListener("click", function () {
      var store = magasinAmisLocal();
      var etat = store ? store.lire() : null;
      var msg = $("amis-envoi-msg");
      if (!window.Amis || !etat || !window.Amis.fonctionsAutorisees(etat)) {
        if (msg) {
          msg.hidden = false;
          msg.textContent = texteAmis("friendsDisabled", "Les fonctions en ligne sont désactivées.");
        }
        return;
      }
      window.Amis.envoyerResultat({
        etat: etat,
        points: totalPointsDefi(),
        noms: game.history ? game.history.length : 0,
        erreurs: game.defiErreurs || 0
      }).then(function (rep) {
        store.noterEnvoi(rep && rep.jour);
        if (msg) {
          msg.hidden = false;
          msg.textContent = texteAmis("friendsSent", "Résultat envoyé à tes amis.");
        }
      }).catch(function (error) {
        if (msg) {
          msg.hidden = false;
          msg.textContent = error && error.status === 409
            ? texteAmis("friendsAlready", "Résultat déjà envoyé aujourd'hui.")
            : messageErreurAmis(error);
        }
      });
    });
    if ($("partage-sans-prenoms")) $("partage-sans-prenoms").addEventListener("change", function () {
      partageSansPrenoms = !!$("partage-sans-prenoms").checked;
      renderRanking();
    });
    if ($("btn-qr-jeu")) $("btn-qr-jeu").addEventListener("click", function () {
      qrMode = "jeu";
      renderRanking();
    });
    if ($("btn-qr-resultat")) $("btn-qr-resultat").addEventListener("click", function () {
      qrMode = "resultat";
      renderRanking();
    });
    if ($("btn-defi-ami")) $("btn-defi-ami").addEventListener("click", lancerDefiAmi);
    if ($("defi-ami-inclure-surnom")) $("defi-ami-inclure-surnom").addEventListener("change", function () {
      defiAmiInclureSurnom = !!$("defi-ami-inclure-surnom").checked;
      peindreChampSurnomDefiAmi();
      if (qrMode === "ami") renderRanking();
    });
    if ($("defi-ami-surnom")) $("defi-ami-surnom").addEventListener("input", function () {
      if (qrMode === "ami") renderRanking();
    });
    if ($("btn-defi-ami-relever")) $("btn-defi-ami-relever").addEventListener("click", releverDefiAmi);
    if ($("btn-defi-ami-accueil")) $("btn-defi-ami-accueil").addEventListener("click", function () {
      quitterAccueilDefiAmi();
    });
    if ($("btn-resultat-jeu")) $("btn-resultat-jeu").addEventListener("click", function () {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (error) {
        location.hash = "";
      }
      appliquerHash();
    });
    if ($("btn-annee-ok")) $("btn-annee-ok").addEventListener("click", function () {
      var store = magasin();
      var choix = $("parties-annee-choix");
      var annee = choix ? choix.value : "";
      try { if (store && profilActif) store.definirAnnee(profilActif, annee); } catch (error) {}
      if ($("parties-annee")) $("parties-annee").hidden = true;
      peindreParties();
    });
    if ($("btn-annee-plus-tard")) $("btn-annee-plus-tard").addEventListener("click", function () {
      if (profilActif) anneesIgnorees[profilActif] = true;
      if ($("parties-annee")) $("parties-annee").hidden = true;
    });
    if ($("btn-effacer-donnees")) $("btn-effacer-donnees").addEventListener("click", function () {
      if ($("parties-effacer-confirm")) $("parties-effacer-confirm").hidden = false;
    });
    if ($("btn-effacer-non")) $("btn-effacer-non").addEventListener("click", function () {
      if ($("parties-effacer-confirm")) $("parties-effacer-confirm").hidden = true;
    });
    if ($("btn-effacer-oui")) $("btn-effacer-oui").addEventListener("click", function () {
      var store = magasin();
      try { if (store) store.effacer(); } catch (error) {}
      profilActif = "";
      nouveauxProfils = [];
      if ($("parties-effacer-confirm")) $("parties-effacer-confirm").hidden = true;
      peindreParties();
    });
    window.addEventListener("hashchange", function () { appliquerHash(); });
    if ($("guest-form")) $("guest-form").addEventListener("submit", submitGuestJoin);
    $("btn-enroll-retry").addEventListener("click", replaySetup);
    $("btn-enroll-cancel").addEventListener("click", cancelSetup);
    if ($("btn-listen")) $("btn-listen").addEventListener("click", function () { announceTurn(true); });
    if ($("btn-lang-fr")) $("btn-lang-fr").addEventListener("click", function () { applyLang("fr", true); });
    if ($("btn-lang-en")) $("btn-lang-en").addEventListener("click", function () { applyLang("en", true); });
    if ($("btn-menu")) $("btn-menu").addEventListener("click", function () {
      var menu = $("game-menu");
      if (!menu) return;
      menu.hidden = !menu.hidden;
      this.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
    });
    if ($("btn-about")) $("btn-about").addEventListener("click", function () {
      selectTab("propos");
      closeGameMenu();
    });
    if ($("btn-conditions")) $("btn-conditions").addEventListener("click", function () {
      openConditions();
      closeGameMenu();
    });
    if ($("btn-conditions-fermer")) $("btn-conditions-fermer").addEventListener("click", closeConditions);
    if ($("panel-conditions")) $("panel-conditions").addEventListener("click", function (event) {
      if (event.target === $("panel-conditions")) closeConditions();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeConditions();
    });
    if ($("btn-back-game")) $("btn-back-game").addEventListener("click", function () {
      if (amisOuverts) fermerAmis();
      else if (partiesOuvertes) fermerParties();
      else selectTab("jeu");
      closeGameMenu();
    });
    document.addEventListener("pointerdown", function (event) {
      var menu = $("game-menu");
      var btn = $("btn-menu");
      if (!menu || menu.hidden) return;
      var target = event.target;
      if (menu.contains(target) || (btn && btn.contains(target))) return;
      closeGameMenu();
    });
    if ($("btn-mic-game")) $("btn-mic-game").addEventListener("click", function () {
      if (micDenied) {
        showVoiceFallback();
        return;
      }
      var plan = window.Ecoute.planMicButton({
        listening: !!(speechListening || speechRec),
        paused: userPaused
      });
      if (plan.action === "pause") {
        pauseListening();
        return;
      }
      listenFromGesture = true;
      if (plan.action === "resume") {
        if (atHome()) ecouterAccueil();
        else if (!game.started) beginNewGame();
        else {
          listenTurn();
          armNudges();
        }
        return;
      }
      if (atHome()) ecouterAccueil();
      else if (!game.started) beginNewGame();
      else if (micEmbedded) listenTurn();
      else announceTurn(true);
    });
    if ($("btn-mic-phone")) $("btn-mic-phone").addEventListener("click", function () {
      if (micDenied) {
        showVoiceFallback();
        return;
      }
      listenFromGesture = true;
      listenTurn();
    });
    if ($("phone-form")) $("phone-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var input = $("phone-name");
      var value = input ? input.value.replace(/\s+/g, " ").trim() : "";
      if (!value) return;
      if (input) input.value = "";
      if (roomRole === "guest") {
        if (guestOwnsTurn() && roomLink) {
          var asking = pendingQui || (game.remoteAsk && String(game.remoteAsk).indexOf("qui:") === 0);
          roomLink.publish({
            type: asking ? "context" : "play",
            from: guestId,
            text: value
          });
        }
        return;
      }
      if (pendingQui) {
        onQuiHeard(value);
        return;
      }
    });
    if ($("btn-voir-journal")) $("btn-voir-journal").addEventListener("click", ouvrirJournal);
    if ($("btn-test-connexion")) $("btn-test-connexion").addEventListener("click", runConnexionTest);
    if ($("btn-copy-journal")) $("btn-copy-journal").addEventListener("click", copierRapport);
    if ($("btn-envoyer-rapport")) $("btn-envoyer-rapport").addEventListener("click", function () {
      tracesNouvelles = true;
      dernierEnvoiTraces = Date.now();
      posterRapport([]);
    });
    try {
      if (localStorage.getItem("rth-bip") === "0") bipActif = false;
    } catch (error) {}
    if ($("bip-micro")) {
      $("bip-micro").checked = bipActif;
      $("bip-micro").addEventListener("change", function () {
        bipActif = !!$("bip-micro").checked;
        try { localStorage.setItem("rth-bip", bipActif ? "1" : "0"); } catch (error) {}
      });
    }
    preparerParole("Combien de joueurs?");
    preparerParole("How many players?");
    preparerParole("Nouvelle partie");
    if ($("recherche-mode")) {
      peindreRecherche();
      $("recherche-mode").addEventListener("change", function () {
        var choix = $("recherche-mode").value === "essentiel" ? "essentiel" : "pro";
        try { localStorage.setItem("rth-recherche-mode", choix); } catch (error) {}
        debug("démarrage · mode · " + choix);
        debug("son · mode · " + choix);
      });
    }
    if ($("ecoute-mode")) {
      peindreModeEcoute();
      $("ecoute-mode").addEventListener("change", function () {
        var choix = $("ecoute-mode").value;
        if (choix !== "auto" && choix !== "navigateur" && choix !== "grok") choix = "auto";
        try { localStorage.setItem("rth-ecoute-mode", choix); } catch (error) {}
        reseauSuite = 0;
        debug("enreg · mode · " + choix);
      });
    }
    if ($("micro-flux")) {
      peindreMicroFlux();
      $("micro-flux").addEventListener("change", function () {
        var choix = $("micro-flux").value === "rouvrir" ? "rouvrir" : "garder";
        try { localStorage.setItem("rth-micro-flux", choix); } catch (error) {}
        debug("enreg · micro · " + (choix === "rouvrir" ? "rouvrir à chaque écoute" : "garder ouvert"));
        if (choix === "rouvrir" && window.Enregistre && window.Enregistre.relacher && window.Enregistre.relacher()) {
          debug("enreg · micro · fermé · reglage");
        }
      });
    }
    if ($("traces-completes")) {
      $("traces-completes").checked = tracesCompletes;
      $("traces-completes").addEventListener("change", function () {
        tracesCompletes = !!this.checked;
        try { localStorage.setItem("rth-traces-completes", tracesCompletes ? "1" : "0"); } catch (error) {}
        debug("reseau · traces complètes · " + (tracesCompletes ? "activées" : "désactivées"));
      });
    }
    var filtres = document.querySelectorAll("[data-filtre]");
    var f;
    for (f = 0; f < filtres.length; f++) {
      filtres[f].addEventListener("click", function () {
        traceFiltre = this.getAttribute("data-filtre") || "tout";
        peindreJournal();
      });
    }
    if ($("btn-copy-link")) $("btn-copy-link").addEventListener("click", function () {
      copyText(roomCode ? window.Salon.roomUrl(location.href, roomCode, roomBroker) : location.href);
    });
    if ($("person-stage")) $("person-stage").addEventListener("pointerdown", function (event) {
      event.preventDefault();
      hideStage();
    });
    $("btn-replay").addEventListener("click", replayQuestion);
    document.addEventListener("pointerdown", function (event) {
      unlockAudio();
      pageActiveA = Date.now();
      if (accueilMinuteur) annulerMinuteurAccueil();
      if (atHome() && (speechListening || speechRec)) {
        var micAccueil = $("btn-mic-game");
        var cibleAccueil = event && event.target;
        if (!(micAccueil && cibleAccueil && micAccueil.contains(cibleAccueil))) {
          stopListening("accueil");
          paintMic("neutre");
        }
      }
      if (pageGel) {
        pageGel = false;
        var gel = $("voice-state");
        if (gel) gel.hidden = true;
        cacherMicro();
        if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
        else if (game.started) listenTurn();
        return;
      }
      if (inscription.silence || creditsCoupes) {
        inscription.silence = false;
        inscription.relances = 0;
        inscription.ecouteMs = 0;
        creditsCoupes = false;
        creditsEchecs = 0;
        var bloque = $("voice-state");
        if (bloque) bloque.hidden = true;
        cacherMicro();
        if (setup) listen(listenPurpose(setup.phase), onSetupHeard);
        else if (game.started) listenTurn();
        return;
      }
      var blocked = homeNeedsGesture;
      var paused = listenPaused;
      homeNeedsGesture = false;
      listenPaused = null;
      if (paused && !speakingNow && paused.purpose !== "accueil" && (game.started || setup)) {
        listen(paused.purpose, paused.onFinal, 0, paused.lang);
        return;
      }
      if (blocked) return;
    }, true);
    var title = document.querySelector("h1");
    var titleTaps = [];
    if (title) {
      title.addEventListener("click", function () {
        var now = Date.now();
        titleTaps.push(now);
        var recent = [];
        var i;
        for (i = 0; i < titleTaps.length; i++) {
          if (now - titleTaps[i] < 2500) recent.push(titleTaps[i]);
        }
        titleTaps = recent;
        if (titleTaps.length >= 5) {
          titleTaps = [];
          var box = $("debug-dock") || $("debug-log");
          if (!box) return;
          if (box.hidden) ouvrirJournal();
          else box.hidden = true;
          debug("journal " + (box.hidden ? "fermé" : "ouvert"));
        }
      });
    }
  }

  function boot() {
    if (!window.Noms || typeof window.Noms.chainLetter !== "function" ||
        !window.Personnes || typeof window.Personnes.lookup !== "function" ||
        !window.Ecoute || typeof window.Ecoute.planListenResume !== "function" ||
        !window.Locuteur || typeof window.Locuteur.parseSpeakerCue !== "function" ||
        !window.Salon || typeof window.Salon.makeCode !== "function" ||
        !window.Transport || typeof window.Transport.createMemoryPair !== "function" ||
        !window.Memoire || typeof window.Memoire.createMemory !== "function" ||
        !window.Config || !window.Config.RELAIS_URL ||
        !window.Relais || typeof window.Relais.createClient !== "function" ||
        !window.Claudia || typeof window.Claudia.expressionClass !== "function" ||
        !window.Musique || typeof window.Musique.plan !== "function" ||
        !window.Sons || typeof window.Sons.chercher !== "function" ||
        !window.Chrono || typeof window.Chrono.creer !== "function" ||
        !window.Vote || typeof window.Vote.ouvrir !== "function" ||
        !window.Defi || typeof window.Defi.duJour !== "function") {
      var bootError = $("boot-error");
      bootError.hidden = false;
      bootError.textContent = "Un fichier du jeu n'a pas chargé. Vérifie que les fichiers sont au complet.";
      return;
    }
    try {
      var reglageTraces = localStorage.getItem("rth-traces-completes");
      if (reglageTraces === "0") tracesCompletes = false;
    } catch (error) {}
    try {
      traceSession = sessionStorage.getItem("rth-session-traces") || "";
      if (!traceSession) {
        traceSession = String(Date.now()).slice(-6) + Math.random().toString(36).slice(2, 6);
        sessionStorage.setItem("rth-session-traces", traceSession);
      }
    } catch (error) {
      traceSession = "local";
    }
    restaurerTraces();
    document.addEventListener("visibilitychange", function () {
      debug("reseau · visibilité · " + document.visibilityState);
    });
    var ids = [
      "panel-jeu", "panel-propos", "btn-about", "btn-back-game",
      "panel-conditions", "btn-conditions", "btn-conditions-fermer",
      "conditions-titre", "conditions-passager", "conditions-voix", "conditions-droits",
      "setup", "setup-msg", "menu-modes", "menu-modes-titre", "btn-new-game", "btn-contre", "btn-categorie", "btn-menu-defi-ami", "btn-vrai-faux", "btn-defi-jour", "btn-solo-claudia", "btn-elimination", "btn-coop", "btn-equipes", "btn-coop-aide", "panel-comment", "comment-kicker", "comment-titre", "comment-texte", "btn-comment-ecouter", "btn-comment-passer", "btn-explain", "btn-invite", "room-card", "room-code", "room-link",
      "room-people", "room-hint", "guest-join", "guest-code", "guest-form", "guest-name",
      "guest-send", "guest-error", "guest-wait", "room-status",
      "play", "mode-label", "defi-box", "defi-caption", "defi-progres", "categorie-box", "categorie-caption", "categorie-nom", "categorie-confirm", "btn-categorie-oui", "btn-categorie-non", "solo-box", "solo-caption", "solo-niveau", "coop-box", "coop-caption", "coop-progres", "equipes-box", "equipes-caption", "equipes-tour", "vf-box", "vf-caption", "vf-progres", "vf-nom", "vf-revelation", "btn-vf-vrai", "btn-vf-faux", "btn-vf-piege", "vf-piege-saisie", "vf-piege-nom", "btn-vf-piege-ok", "btn-vf-suite", "sens-indicateur", "chrono-box", "chrono-caption", "chrono-reste", "chrono-durees", "speaker-pills", "turn-name", "next-name",
      "letter-caption", "letter", "letter-why",
      "voice-state", "btn-reessayer", "pause-bandeau", "pause-titre", "pause-consigne", "btn-reprendre", "open-chrome", "debug-log",
      "claudia", "portrait", "portrait-video", "btn-lang-fr", "btn-lang-en", "claudia-son", "musique-fond", "sens-inverse",
      "claudia-bubble", "heard-line", "claudia-parle", "btn-mic-game",
      "found-frame", "found-photo", "found-name", "found-desc", "found-kicker",
      "btn-menu", "game-menu", "commandes-fold", "menu-commandes", "commandes-liste", "invite-code", "billboard", "billboard-track", "debug-dock",
      "btn-test-connexion", "btn-copy-journal", "btn-voir-journal", "test-connexion", "ecoute-mode", "micro-flux", "bip-micro", "recherche-mode",
      "chrome-actions", "btn-copy-link", "chrome-intent",
      "game-msg",
      "score-list", "history",
      "btn-replay-same", "btn-other",
      "ranking", "ranking-title", "ranking-winner", "ranking-defi", "ranking-serie", "ranking-categorie", "ranking-solo", "ranking-elimination", "ranking-coop", "ranking-equipes", "ranking-vote", "ranking-rejeu", "ranking-list",
      "vote-passagers", "vote-kicker", "vote-titre", "vote-consigne", "vote-liste", "vote-compte", "vote-resultat", "vote-attente", "btn-vote-clore", "vote-passagers-opt",
      "ranking-noms", "ranking-defi-ami", "defi-ami-fin", "btn-defi-ami", "defi-ami-inclure-surnom", "defi-ami-surnom-label", "defi-ami-surnom",
      "partage-fin", "btn-partage-x", "btn-partage-facebook",
      "partage-qr", "partage-qr-hint", "partage-sans-prenoms", "btn-qr-jeu", "btn-qr-resultat",
      "panel-defi-ami", "defi-ami-titre", "defi-ami-texte", "btn-defi-ami-relever", "btn-defi-ami-accueil",
      "panel-resultat", "resultat-titre", "resultat-texte", "btn-resultat-x", "btn-resultat-facebook", "btn-resultat-jeu",
      "panel-parties", "btn-parties", "parties-titre", "parties-defi", "parties-solo", "parties-liste", "btn-effacer-donnees", "btn-parties-fermer",
      "panel-amis", "btn-amis", "amis-titre", "btn-amis-fermer", "amis-annee", "amis-annee-choix", "btn-amis-annee-ok",
      "amis-accepte", "amis-accepte-case", "btn-amis-accepte-ok", "amis-parent", "amis-parent-case", "btn-amis-parent-ok",
      "amis-corps", "amis-vue-amis", "amis-vue-rang", "btn-amis-vue-amis", "btn-amis-vue-rang",
      "amis-creer", "btn-amis-creer", "amis-code", "amis-qr", "btn-amis-partager", "amis-code-saisie", "btn-amis-ajouter", "btn-amis-dire",
      "amis-demandes", "amis-liste", "btn-amis-jour", "btn-amis-semaine", "amis-rang", "amis-rang-voix",
      "btn-amis-recup", "amis-recup-qr", "btn-amis-supprimer", "btn-amis-envoyer",
      "amis-pied", "amis-surnom", "amis-surnom-saisie", "btn-amis-surnom-ok",
      "amis-restaurer-saisie", "btn-amis-restaurer-ok",
      "amis-liaisons", "btn-lier-facebook", "btn-lier-x", "btn-delier-facebook", "btn-delier-x",
      "play-turn", "play-scores", "scores-title", "scores-hint",
      "enroll-panel", "enroll-title", "enroll-heard", "enroll-transcript", "enroll-numpad",
      "enroll-choices", "btn-terminer", "btn-finir", "fin-confirm", "btn-fin-oui", "btn-fin-non",
      "fin-jeu", "fin-jeu-question", "btn-fin-jeu-oui", "btn-fin-jeu-non",
      "btn-enroll-retry", "btn-enroll-cancel",
      "search-pill", "name-choices", "btn-replay", "btn-explain-play"
    ];
    var missing = [];
    for (var i = 0; i < ids.length; i++) {
      if (!$(ids[i])) missing.push(ids[i]);
    }
    if (missing.length) {
      $("boot-error").hidden = false;
      $("boot-error").textContent = "Interface incomplète : " + missing.join(", ");
      return;
    }

    mic.supported = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
    var restored = restoreJournal();
    restoreGame();
    if (game.started && panneRelais) panneRelais.nouvellePartie();
    if (voteApercu === "voiture") roomRole = "host";
    if (voteApercu === "telephone") {
      roomRole = "guest";
      guestId = guestId || "apercu";
    }
    restaurerDefiAmiPartie();
    magasin();
    preparerApercuLiaison();
    preparerApercuPresence();
    try { codeAmiEnAttente = localStorage.getItem("rth-ami-code") || ""; } catch (error) { codeAmiEnAttente = ""; }
    lireLienAmi();
    if (appliquerHash()) {
      if ($("btn-categorie-oui")) $("btn-categorie-oui").addEventListener("click", function () { onCategorieConfirmHeard("oui"); });
      if ($("btn-categorie-non")) $("btn-categorie-non").addEventListener("click", function () { onCategorieConfirmHeard("non"); });
      buildNumpad();
      bindEvents();
      bindPageLife();
      bootLang();
      if (liaisonApercu) ouvrirAmis();
      else if (presenceApercu === "amis") ouvrirAmis();
      else if (presenceApercu === "partie") peindreApercuPresence();
      else appliquerRetourLiaison();
      return;
    }
    if (game.started) chargerSons();
    if (game.started && window.Categorie && window.Categorie.actif(game.typeId)) chargerCategories();
    if (game.started && window.Solo && window.Solo.actif(game.typeId) && game.categorieId) chargerCategories();
    if ($("btn-categorie-oui")) $("btn-categorie-oui").addEventListener("click", function () { onCategorieConfirmHeard("oui"); });
    if ($("btn-categorie-non")) $("btn-categorie-non").addEventListener("click", function () { onCategorieConfirmHeard("non"); });
    buildNumpad();
    bindEvents();
    bindPageLife();
    renderLog();
    renderMarks();
    renderGame();
    armBillboard();
    renderMic();
    if (window.Salon && window.Salon.readCode(location.search)) pendingJoin = true;
    var savedTab = readStore(TAB_KEY);
    selectTab(savedTab === "propos" ? "propos" : "jeu");
    bootLang();
    if (liaisonApercu) ouvrirAmis();
    else if (presenceApercu === "amis") ouvrirAmis();
    else if (presenceApercu === "partie") peindreApercuPresence();
    else if (codeAmiEnAttente) ouvrirAmis();
    else appliquerRetourLiaison();
    demarrerPresence();
    log(
      "PAGE ouverte · secure=" + (window.isSecureContext ? "oui" : "non") +
      " · visibilité=" + document.visibilityState +
      " · reprise=" + (restored ? "oui" : "non")
    );
    watchPermission();
    refreshDevices().then(renderMic);
    loadCaps();
    if (window.speechSynthesis && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    }
    pickVoice();
    setTimeout(pickVoice, 500);
    setTimeout(pickVoice, 1500);
    renderSpeechStatus();
    micEmbedded = window.Ecoute.embeddedBrowser(navigator.userAgent || "");
    debug("page · reco=" + (RecognitionCtor() ? "oui" : "non") + " · intégré=" + (micEmbedded ? "oui" : "non") + " · " + (navigator.userAgent || ""));
    var nomNav = window.Ecoute.nomIntegre ? window.Ecoute.nomIntegre(navigator.userAgent || "") : "";
    if (nomNav) debug("navigateur intégré · détecté · " + nomNav);
    posterJournal(false, false);
    try { explicationDite = sessionStorage.getItem("rth-explication") === "1"; } catch (error) { explicationDite = false; }
    if (window.Memoire) {
      nameStore = window.Memoire.openLocal();
      var stored = nameStore.read();
      var n;
      for (n = 0; n < stored.length; n++) window.Noms.rememberName(stored[n]);
      if (stored.length) debug("noms ajoutés rechargés · " + stored.length);
    }
    try {
      claudiaPref = localStorage.getItem("rth-claudia-parle") !== "0";
    } catch (error) { claudiaPref = true; }
    if ($("claudia-parle")) {
      $("claudia-parle").checked = claudiaPref;
      $("claudia-parle").addEventListener("change", function () {
        claudiaPref = $("claudia-parle").checked;
        try { localStorage.setItem("rth-claudia-parle", claudiaPref ? "1" : "0"); } catch (error) { /* privé */ }
      });
    }
    if (window.Relais && window.Config) {
      relaisClient = window.Relais.createClient({
        base: window.Config.RELAIS_URL,
        fetch: function (url, init) { return window.fetch.call(window, url, init); },
        timeout: window.Config.DELAIS ? window.Config.DELAIS.grokMs : 2200,
        onLog: function (ev) {
          journalVoix("relais", ev.path + "  HTTP " + ev.status + "  " + ev.ms + " ms" + (ev.erreur ? "  " + ev.erreur : ""));
        }
      });
      relaisClient.lireNoms().then(function (data) {
        var noms = data && data.noms ? data.noms : [];
        var i;
        for (i = 0; i < noms.length; i++) {
          window.Noms.rememberName(noms[i]);
          if (nameStore) nameStore.remember(noms[i]);
        }
        if (noms.length) debug("noms du relais · " + noms.length);
        noterRelaisOk();
      }, function (error) {
        var detail = window.Relais && window.Relais.decrireErreur ? window.Relais.decrireErreur(error) : { erreur: "rejet", status: "", nom: "", message: "" };
        debug("noms du relais indisponibles · " + detail.erreur + " · HTTP " + detail.status + " · nom=" + (detail.nom || ""));
        noterRelaisKo("/noms");
      });
    }
    try { portraitSound = localStorage.getItem("rth-claudia-son") !== "0"; } catch (error) { portraitSound = true; }
    if ($("claudia-son")) {
      $("claudia-son").checked = portraitSound;
      $("claudia-son").addEventListener("change", function () {
        portraitSound = $("claudia-son").checked;
        try { localStorage.setItem("rth-claudia-son", portraitSound ? "1" : "0"); } catch (error) { /* privé */ }
      });
    }
    try {
      musiqueActive = window.Musique.souvenir(localStorage.getItem(window.Musique.CLE));
    } catch (error) { musiqueActive = true; }
    if ($("sens-inverse")) {
      var sensSauve = "";
      try { sensSauve = localStorage.getItem("rth-sens-inverse") || ""; } catch (error) { sensSauve = ""; }
      $("sens-inverse").checked = sensSauve === "1";
    }
    if ($("vote-passagers-opt")) {
      var voteSauve = "";
      try { voteSauve = localStorage.getItem(window.Vote.CLE) || ""; } catch (error) { voteSauve = ""; }
      $("vote-passagers-opt").checked = window.Vote.souvenir(voteSauve);
    }
    if ($("musique-fond")) {
      $("musique-fond").checked = musiqueActive;
      $("musique-fond").addEventListener("change", function () {
        musiqueActive = !!$("musique-fond").checked;
        try { localStorage.setItem(window.Musique.CLE, window.Musique.memoriser(musiqueActive)); } catch (error) { /* privé */ }
        if (musiqueActive) unlockAudio();
        planMusique("interrupteur");
      });
    }
    playPortraitClip("idle", false, null);
    noterMilieu();
    bootRoom();
    planMusique("chargement");
    enregistrerHorsLigne();
    if (panneRelais) panneRelais.noterHorsLigne(navigator);
  }

  function applyLang(code, fromUser) {
    if (fromUser) langPinned = true;
    if (!fromUser && langPinned && roomRole === "guest") return;
    if (window.Phrases) window.Phrases.setLang(code === "en" ? "en" : "fr");
    try { localStorage.setItem("rth-langue", window.Phrases ? window.Phrases.lang() : "fr"); } catch (error) { /* privé */ }
    applyChrome();
    if (panneRelais) panneRelais.setLangue(code === "en" ? "en" : "fr");
    if ($("relais-panne") && !$("relais-panne").hidden) montrerPanneRelais(true);
    if (userPaused) setVoiceState("pause");
    else if (speechListening) paintMic("ecoute");
    else {
      var heroNow = document.querySelector(".claudia-hero");
      var heroEtat = heroNow ? heroNow.getAttribute("data-etat") : "";
      paintMic(heroEtat === "parle" ? "parle" : heroEtat === "reflechit" ? "reflechit" : "neutre");
    }
    pickVoice();
    if (game) renderGame();
    else peindreMenuModes();
    if (atHome()) setBubble(texteBulleAccueil());
    if ($("panel-amis") && !$("panel-amis").hidden) peindreAmis();
  }

  function bootLang() {
    var saved = "";
    try { saved = localStorage.getItem("rth-langue") || ""; } catch (error) { saved = ""; }
    var code = saved === "en" || saved === "fr" ? saved : (window.Phrases ? window.Phrases.detect(navigator.language || "") : "fr");
    applyLang(code, false);
  }

  function applyChrome() {
    if (!window.Phrases) return;
    var map = {
      "site-name": "appTitle",
      "btn-reessayer": "retry",
      "btn-explain": "explain",
      "btn-explain-play": "repeatHelp",
      "btn-replay": "replay",
      "btn-invite": "invite",
      "btn-parties": "myGames",
      "btn-amis": "friends",
      "guest-send": "join",
      "guest-titre": "join",
      "guest-bienvenue": "welcomeTitle",
      "btn-about": "about",
      "btn-back-game": "backToGame",
      "btn-conditions": "terms",
      "conditions-titre": "terms",
      "conditions-passager": "termsPassenger",
      "conditions-voix": "termsVoice",
      "conditions-droits": "termsRights",
      "btn-conditions-fermer": "termsClose",
      "site-lede": "lede",
      "menu-players": "players",
      "menu-history": "history",
      "menu-commandes": "voiceCommands",
      "btn-reprendre": "reprendre",
      "btn-finir": "boutonFin",
      "pause-titre": "paused",
      "pause-consigne": "pauseHint",
      "found-kicker": "lastFound",
      "btn-test-connexion": "testConnexion",
      "btn-copy-journal": "copyReport",
      "btn-voir-journal": "seeDetails"
    };
    var id;
    for (id in map) if ($(id)) $(id).textContent = window.Phrases.t(map[id]);
    var nameLabel = document.querySelector("label[for='guest-name']");
    if (nameLabel) nameLabel.textContent = window.Phrases.t("yourName");
    var celeb = document.querySelector("label[for='celebrity']");
    if (celeb) celeb.textContent = window.Phrases.t("orFullName");
    var phone = document.querySelector("label[for='phone-name']");
    if (phone) phone.textContent = window.Phrases.t("orFullName");
    var talk = document.querySelector("label[for='claudia-parle']");
    if (talk) talk.lastChild.nodeValue = " " + window.Phrases.t("claudiaTalks");
    var sound = document.querySelector("label[for='claudia-son']");
    if (sound) sound.lastChild.nodeValue = " " + window.Phrases.t("claudiaSound");
    var fond = document.querySelector("label[for='musique-fond']");
    if (fond) fond.lastChild.nodeValue = " " + window.Phrases.t("backgroundMusic");
    if ($("sens-inverse-note")) $("sens-inverse-note").textContent = window.Phrases.t("optionsInMenu");
    peindreMenuModes();
    if ($("recherche-label")) $("recherche-label").textContent = window.Phrases.t("soundSearch");
    if ($("recherche-note")) $("recherche-note").textContent = window.Phrases.t("soundHint");
    document.documentElement.lang = window.Phrases.lang() === "en" ? "en-CA" : "fr-CA";
    peindreCommandes();
    var title = window.Phrases.t("appTitle");
    var og = document.querySelector('meta[property="og:title"]');
    var apple = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (og) og.setAttribute("content", title);
    if (apple) apple.setAttribute("content", title);
    var fr = $("btn-lang-fr");
    var en = $("btn-lang-en");
    var english = window.Phrases.lang() === "en";
    if (fr) {
      fr.classList.toggle("lang-on", !english);
      fr.setAttribute("aria-pressed", !english ? "true" : "false");
    }
    if (en) {
      en.classList.toggle("lang-on", english);
      en.setAttribute("aria-pressed", english ? "true" : "false");
    }
    updateTitle();
    peindreBoutonPartie();
  }

  function publishRoom() {
    if (roomRole !== "host" || !roomLink || !window.Salon) return;
    var people = [];
    var i;
    for (i = 0; i < game.players.length; i++) {
      var player = game.players[i];
      people.push({
        id: player.id,
        name: player.name,
        seat: player.seat || "car",
        clientId: player.clientId || "",
        connected: player.connected !== false,
        score: game.scores[player.id] || 0
      });
    }
    var recent = game.history.slice(-12);
    roomLink.publish({
      type: "state",
      from: "host",
      code: roomCode,
      players: people,
      turn: game.turn,
      required: game.required,
      scores: game.scores,
      history: recent,
      counts: game.counts,
      started: game.started,
      finished: game.finished,
      ask: pendingQui ? "qui:" + pendingQui.spoken : "",
      langue: window.Phrases ? window.Phrases.lang() : "fr",
      courtier: roomBroker,
      notice: $("game-msg") ? $("game-msg").textContent : "",
      vote: window.Vote ? window.Vote.bulletin(game.vote, game.players) : null
    });
    renderRoom();
  }

  function renderRoom() {
    var code = $("room-code");
    var link = $("room-link");
    var people = $("room-people");
    var status = $("room-status");
    var card = $("room-card");
    if (card) card.hidden = roomRole !== "host" || !roomCode;
    if (code && roomRole === "host") code.textContent = roomCode;
    if (link && roomRole === "host") {
      link.textContent = window.Salon.roomUrl(location.href, roomCode, roomBroker);
      link.href = link.textContent;
    }
    if (people && roomRole === "host") {
      var names = [];
      var i;
      for (i = 0; i < game.players.length; i++) {
        var player = game.players[i];
        if (player.seat === "phone") {
          names.push(player.name + (player.connected === false ? " (parti)" : ""));
        }
      }
      people.textContent = names.length ? "Cellulaires : " + names.join(", ") : "En attente d'un cellulaire.";
    }
    if (status) {
      status.hidden = roomRole === "solo";
      if (roomRole === "host") status.textContent = "Partie " + roomCode + " · l'écran de l'auto est l'arbitre.";
      if (roomRole === "guest") status.textContent = guestOwnsTurn() ? "À toi." : "Tu suis la partie " + roomCode + ".";
    }
  }

  function claudiaOccupe() {
    if (speakingNow || lectureRelais) return true;
    var synth = window.speechSynthesis;
    return !!(synth && (synth.speaking || synth.pending));
  }

  function appliquerFond() {
    var fond = 1;
    if (window.Musique && typeof window.Musique.niveau === "function") fond = window.Musique.niveau();
    var niveau = window.Rejeu ? window.Rejeu.niveauFond({ voix: lectureVoix, fond: fond }) : (lectureVoix ? 0 : fond);
    if (musiqueGain && musiqueGain.gain) {
      try { musiqueGain.gain.value = niveau; } catch (error) {}
    }
    if (musiqueElement) {
      try { musiqueElement.volume = niveau; } catch (error) {}
    }
  }

  function identiteVoix() {
    return roomRole === "guest" ? (guestId || "") : "host";
  }

  function baseRelais() {
    return String(window.Config && window.Config.RELAIS_URL || "").replace(/\/$/, "");
  }

  function partagerExtrait(blob) {
    if (!window.Rejeu || !blob || !window.Config) return;
    var etat = { role: roomRole, joueurs: game.players, octets: blob.size };
    if (!window.Rejeu.doitPartager(etat)) return;
    var demande = window.Rejeu.formaterDepot({
      partie: roomCode,
      type: blob.type || "audio/webm",
      octets: blob.size
    });
    if (!demande.ok) {
      debug("playback · ignoré · " + demande.raison);
      return;
    }
    var url = baseRelais() + demande.url;
    var tour = game.turn;
    var from = identiteVoix();
    var code = roomCode;
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "POST",
        headers: demande.headers,
        body: blob
      });
    } catch (error) {
      debug("playback · relais · injoignable");
      return;
    }
    Promise.resolve(requete).then(function (res) {
      return res.json().then(function (corps) {
        return { ok: !!(res && res.ok), corps: corps || {} };
      }, function () {
        return { ok: false, corps: {} };
      });
    }).then(function (rep) {
      var erreur = rep.corps && rep.corps.erreur ? String(rep.corps.erreur).slice(0, 80) : "";
      if (!rep.ok || !rep.corps.id || !roomLink || roomCode !== code) {
        if (!rep.ok) debug("playback · relais · " + (erreur || "refus"));
        return;
      }
      roomLink.publish(window.Rejeu.messageVoix({
        from: from,
        id: rep.corps.id,
        partie: code,
        tour: tour
      }));
      debug("playback · envoyé");
    }, function () {
      debug("playback · relais · injoignable");
    });
  }

  function retenirVoix(id) {
    if (!id || voixConnues[id]) return false;
    voixConnues[id] = true;
    voixOrdre.push(id);
    while (voixOrdre.length > 40) delete voixConnues[voixOrdre.shift()];
    return true;
  }

  function recevoirVoix(message) {
    if (!window.Rejeu || !message) return;
    var plan = window.Rejeu.planReception({
      role: roomRole,
      from: message.from,
      moi: identiteVoix(),
      id: message.id,
      partie: message.partie,
      code: roomCode,
      connu: !!(message.id && voixConnues[message.id])
    });
    if (plan.action !== "retenir") return;
    retenirVoix(message.id);
    fileVoix.push({ id: message.id, from: message.from, tour: message.tour });
    var max = window.Rejeu.MAX_FILE || 6;
    while (fileVoix.length > max) fileVoix.shift();
    essayerLecture();
  }

  function couperLecture() {
    voixGeneration += 1;
    lectureVoix = false;
    lectureEtiquette = "";
    if (voixCoupe) {
      clearTimeout(voixCoupe);
      voixCoupe = 0;
    }
    if (voixTimer) {
      clearTimeout(voixTimer);
      voixTimer = 0;
    }
    if (paroleAttenteVoix) {
      clearTimeout(paroleAttenteVoix);
      paroleAttenteVoix = 0;
    }
    if (audioVoix) {
      try { audioVoix.onended = null; audioVoix.onerror = null; audioVoix.pause(); } catch (error) {}
      audioVoix = null;
    }
    if (voixUrl) {
      try { URL.revokeObjectURL(voixUrl); } catch (error) {}
      voixUrl = "";
    }
    if (window.Enregistre && window.Enregistre.muet) window.Enregistre.muet(false);
    appliquerFond();
  }

  function finLecture(rapide, gen) {
    if (typeof gen === "number" && gen !== voixGeneration) return;
    voixGeneration += 1;
    if (voixCoupe) {
      clearTimeout(voixCoupe);
      voixCoupe = 0;
    }
    if (audioVoix) {
      try { audioVoix.onended = null; audioVoix.onerror = null; audioVoix.pause(); } catch (error) {}
      audioVoix = null;
    }
    if (voixUrl) {
      try { URL.revokeObjectURL(voixUrl); } catch (error) {}
      voixUrl = "";
    }
    if (voixTimer) {
      clearTimeout(voixTimer);
      voixTimer = 0;
    }
    var delai = rapide ? 0 : (window.Rejeu ? window.Rejeu.SILENCE_APRES_MS : 400);
    function relacher() {
      voixTimer = 0;
      if (window.Enregistre && window.Enregistre.muet) window.Enregistre.muet(false);
      lectureVoix = false;
      lectureEtiquette = "";
      appliquerFond();
      if (!speechListening && !userPaused) setVoiceState("");
      essayerLecture();
    }
    if (!delai) relacher();
    else voixTimer = setTimeout(relacher, delai);
  }

  function jouerExtrait(blob, item, gen) {
    if (gen !== voixGeneration || !lectureVoix) return;
    if (speechListening || enregistrement) {
      fileVoix.unshift(item);
      lectureVoix = false;
      if (window.Enregistre && window.Enregistre.muet) window.Enregistre.muet(false);
      appliquerFond();
      return;
    }
    var langue = window.Phrases && window.Phrases.lang && window.Phrases.lang() === "en" ? "en" : "fr";
    var nom = window.Rejeu.nomLocuteur(game.players, item.from, item.tour);
    lectureEtiquette = window.Rejeu.ligneLecture(nom, langue);
    setVoiceState("distance");
    var local;
    try { local = URL.createObjectURL(blob); } catch (error) {
      finLecture(true, gen);
      return;
    }
    voixUrl = local;
    var audio = new Audio(local);
    audio.volume = window.Rejeu.niveauVoix();
    audio.setAttribute("playsinline", "");
    audioVoix = audio;
    if (voixCoupe) clearTimeout(voixCoupe);
    voixCoupe = setTimeout(function () {
      if (gen !== voixGeneration) return;
      finLecture(true, gen);
    }, 12000);
    audio.onended = function () {
      if (gen !== voixGeneration) return;
      debug("playback · fin");
      finLecture(false, gen);
    };
    audio.onerror = function () {
      if (gen !== voixGeneration) return;
      finLecture(true, gen);
    };
    var promesse;
    try { promesse = audio.play(); } catch (error) {
      finLecture(true, gen);
      return;
    }
    if (promesse && promesse.then) {
      promesse.then(function () {
        if (gen !== voixGeneration) return;
        debug("playback · lecture");
      }, function () {
        if (gen !== voixGeneration) return;
        debug("playback · lecture refusée");
        finLecture(true, gen);
      });
    }
  }

  function essayerLecture() {
    if (!window.Rejeu) return;
    var plan = window.Rejeu.planLecture({
      enFile: fileVoix.length > 0,
      lecture: lectureVoix,
      ecoute: !!(speechListening || enregistrement),
      claudia: claudiaOccupe(),
      pause: userPaused
    });
    if (plan.action !== "jouer") return;
    var item = fileVoix.shift();
    if (!item) return;
    var demande = window.Rejeu.formaterLecture({ partie: roomCode, id: item.id });
    if (!demande.ok || !window.Config) return;
    lectureVoix = true;
    appliquerFond();
    if (window.Enregistre && window.Enregistre.muet) window.Enregistre.muet(true);
    var gen = ++voixGeneration;
    var url = baseRelais() + demande.url;
    var controle = typeof AbortController === "function" ? new AbortController() : null;
    if (voixCoupe) clearTimeout(voixCoupe);
    voixCoupe = setTimeout(function () {
      if (controle) controle.abort();
    }, 8000);
    var requete;
    try {
      requete = window.fetch.call(window, url, {
        method: "GET",
        headers: { Accept: "audio/webm, audio/ogg, audio/mp4, audio/mpeg, audio/wav" },
        signal: controle ? controle.signal : undefined
      });
    } catch (error) {
      clearTimeout(voixCoupe);
      finLecture(true, gen);
      return;
    }
    Promise.resolve(requete).then(function (res) {
      if (!res || !res.ok) throw new Error("refus");
      return res.blob();
    }).then(function (blob) {
      clearTimeout(voixCoupe);
      voixCoupe = 0;
      if (gen !== voixGeneration || !blob || !blob.size) throw new Error("vide");
      jouerExtrait(blob, item, gen);
    }, function () {
      clearTimeout(voixCoupe);
      voixCoupe = 0;
      if (gen !== voixGeneration) return;
      debug("playback · relais · lecture impossible");
      finLecture(true, gen);
    });
  }

  function oublierExtraits() {
    var code = roomCode;
    fileVoix = [];
    voixConnues = {};
    voixOrdre = [];
    couperLecture();
    if (!code || !window.Rejeu || !window.Config) return;
    var demande = window.Rejeu.formaterOubli(code);
    if (!demande.ok) return;
    try {
      window.fetch.call(window, baseRelais() + demande.url, { method: "DELETE" }).then(function () {}, function () {});
    } catch (error) {}
  }

  function hostReceive(message) {
    if (!message || message.from === "host" || roomRole !== "host") return;
    if (message.type === "voix") {
      recevoirVoix(message);
      return;
    }
    if (message.type === "join") {
      var before = game.players.length;
      var added = window.Salon.upsertPhone(game.players, game.nextId, message.from, message.name);
      game.nextId = added.nextId;
      if (added.joined && game.scores) game.scores[game.players[game.players.length - 1].id] = 0;
      if (added.joined) {
        var last = game.players[game.players.length - 1];
        if (last) last.seen = Date.now();
        var line = window.Salon.welcomeLine(message.name);
        if (line) {
          setBubble(line);
          if (claudiaOn()) speak(line, function () {
            if (setup) speakStep("salon");
            else if (game.started) listenTurn();
          }, "salon");
        }
      }
      if (added.joined || game.players.length !== before) {
        saveGame();
        renderGame();
      }
      publishRoom();
      return;
    }
    if (message.type === "hi") {
      var known = false;
      var i;
      for (i = 0; i < game.players.length; i++) {
        if (game.players[i].clientId === message.from && game.players[i].connected) known = true;
      }
      window.Salon.markHi(game.players, message.from, Date.now());
      if (!known) publishRoom();
      renderRoom();
      return;
    }
    if (message.type === "bye") {
      window.Salon.markBye(game.players, message.from, Date.now());
      clearNudges();
      renderGame();
      publishRoom();
      if (remoteTurn()) holdHostMic(game.players[game.turn]);
      return;
    }
    if (message.type === "vote") {
      recevoirVote(message);
      return;
    }
    if (message.type === "play" || message.type === "context") {
      if (!window.Salon.acceptRemotePlay(game, message.from)) return;
      if (pendingQui) {
        onQuiHeard(message.text || "");
        return;
      }
      takeTurnUtterance(message.text || "");
    }
  }

  function invitePhones() {
    if (roomRole === "guest") return;
    var code = roomCode || window.Salon.makeCode();
    if ($("invite-code")) $("invite-code").textContent = code;
    openHost(code).then(function () {
      var url = window.Salon.roomUrl(location.href, code, roomBroker);
      if ($("room-link")) {
        $("room-link").textContent = url;
        $("room-link").href = url;
      }
      if (navigator.share) {
        navigator.share({ title: "Le jeu des noms", text: "Rejoins la partie " + code, url: url }).then(function () {}, function () {
          copyText(url);
        });
      } else {
        copyText(url);
      }
    });
  }

  function openHost(code) {
    roomRole = "host";
    roomCode = code;
    try { sessionStorage.setItem("rth-host", JSON.stringify({ code: code })); } catch (error) { /* privé */ }
    var card = $("room-card");
    if (card) card.hidden = false;
    renderRoom();
    if (roomLink) {
      try { roomLink.close(); } catch (error) { /* déjà fermé */ }
      roomLink = null;
    }
    return window.Transport.chooseBroker(window.Salon.topicFor(code), {
      prefer: (function () { try { return localStorage.getItem("rth-courtier") || ""; } catch (error) { return ""; } })(),
      timeout: 6000,
      onEvent: function (ev) {
        journalVoix("mqtt", [ev.broker || "", ev.step || "", ev.url || "", ev.code ? "code=" + ev.code : "", ev.raison || "", typeof ev.readyState === "number" ? "readyState=" + ev.readyState : "", ev.ms ? ev.ms + " ms" : ""].join(" ").replace(/\s+/g, " ").trim());
      }
    }).then(function (result) {
      var link = result.link;
      if (roomRole !== "host" || roomCode !== code) {
        link.close();
        return;
      }
      roomBroker = result.broker.id;
      try { localStorage.setItem("rth-courtier", roomBroker); } catch (error) { /* privé */ }
      journalVoix("mqtt", "retenu " + result.broker.id + " " + result.broker.url);
      roomLink = link;
      link.subscribe(hostReceive);
      if ($("room-hint")) $("room-hint").textContent = "Un ami ouvre le lien et entre son prénom.";
      if (idleSweep) clearInterval(idleSweep);
      idleSweep = setInterval(function () {
        if (roomRole !== "host") return;
        var current = game.players[game.turn];
        var swept = window.Salon.dropIdle(game.players, game.turn, Date.now(), 30000);
        if (!swept.removed) return;
        var gone = current && swept.players.indexOf(current) === -1;
        game.players = swept.players;
        game.turn = swept.turn;
        if (voteOuvert() && window.Vote && window.Vote.tousOntVote(game.vote, game.players)) {
          game.vote = window.Vote.clore(game.vote);
        }
        saveGame();
        renderGame();
        publishRoom();
        if (gone && game.started && !game.finished) announceTurn();
      }, 5000);
      publishRoom();
      renderRoom();
    }).catch(function (error) {
      roomRole = "solo";
      roomLink = null;
      roomBroker = "";
      if ($("room-card")) $("room-card").hidden = true;
      if ($("room-hint")) $("room-hint").textContent = "";
      var cause = error && error.message ? error.message : "Courtier injoignable";
      journalVoix("mqtt", "multijoueur indisponible. Le jeu solo et le relais continuent. " + cause);
      montrerEchecConnexion(cause + ". Le jeu continue en solo.");
      renderRoom();
    });
  }

  function guestOwnsTurn() {
    var current = game.players[game.turn];
    return !!(current && current.clientId === guestId && current.connected !== false);
  }

  function applyGuestSnapshot(message) {
    if (!message || message.type !== "state") return;
    var etaitFinie = !!game.finished;
    var people = [];
    var scores = {};
    var i;
    for (i = 0; i < message.players.length; i++) {
      var player = message.players[i];
      people.push({
        id: player.id,
        name: player.name,
        seat: player.seat,
        clientId: player.clientId,
        connected: player.connected
      });
      scores[player.id] = player.score || 0;
    }
    game.players = people;
    game.scores = message.scores || scores;
    game.turn = message.turn || 0;
    game.required = message.required || null;
    game.history = sanitizeHistory(message.history || []);
    game.counts = message.counts || {};
    game.started = !!message.started;
    game.finished = !!message.finished;
    game.remoteAsk = message.ask || "";
    if (window.Vote) {
      game.vote = window.Vote.lireEtat(message.vote);
      if (message.vote && message.vote.totaux) game.vote.totaux = message.vote.totaux;
      if (message.vote && typeof message.vote.recus === "number") game.vote.recus = message.vote.recus;
      if (message.vote && typeof message.vote.attendus === "number") game.vote.attendus = message.vote.attendus;
    }
    if (message.langue === "en" || message.langue === "fr") {
      roomLang = message.langue;
      if (!langPinned && window.Phrases && window.Phrases.lang() !== message.langue) applyLang(message.langue, false);
    }
    if (message.notice) setGameMsg(message.notice, "ok");
    if (game.started || game.finished) {
      $("play").hidden = false;
      if ($("guest-join")) $("guest-join").hidden = true;
      selectTab("jeu");
    }
    renderGame();
    if (!etaitFinie && game.finished && roomRole === "guest") {
      var dit = $("ranking-winner") ? $("ranking-winner").textContent : "";
      if (dit && claudiaOn()) speak(dit, function () {}, "fin");
    }
    if (guestOwnsTurn() && guestSpokenTurn !== game.turn && !game.finished) {
      guestSpokenTurn = game.turn;
      var guestPlayer = game.players[game.turn];
      var guestCue = guestPlayer ? window.Noms.turnCue(guestPlayer.name, game.required) : "À toi.";
      speak(guestCue || "À toi.", function () {
        if (micEmbedded || micDenied) {
          setVoiceState("");
          renderGame();
          return;
        }
        listenTurn();
      }, "invite");
    }
  }

  function submitGuestJoin(event) {
    event.preventDefault();
    var name = $("guest-name").value.replace(/\s+/g, " ").trim();
    if (!name) {
      $("guest-error").hidden = false;
      $("guest-error").textContent = "Écris ton prénom.";
      return;
    }
    $("guest-error").hidden = true;
    window.Salon.writeGuestName(window.localStorage, name);
    joinGuest(roomCode, name);
  }

  function joinGuest(code, name) {
    roomRole = "guest";
    roomCode = code;
    if (!guestId) guestId = "p" + Math.random().toString(36).slice(2, 10);
    try {
      sessionStorage.setItem("rth-guest", JSON.stringify({ code: code, id: guestId, name: name }));
    } catch (error) { /* privé */ }
    $("guest-join").hidden = false;
    $("guest-wait").hidden = false;
    $("guest-wait").textContent = "Connexion à la partie " + code + "…";
    var courtier = window.Salon.readBroker(location.search);
    window.Transport.chooseBroker(window.Salon.topicFor(code), {
      only: courtier,
      timeout: 6000,
      onEvent: function (ev) {
        journalVoix("mqtt", [ev.broker || "", ev.step || "", ev.url || "", ev.code ? "code=" + ev.code : "", typeof ev.readyState === "number" ? "readyState=" + ev.readyState : "", ev.ms ? ev.ms + " ms" : ""].join(" ").replace(/\s+/g, " ").trim());
      }
    }).then(function (result) {
      var link = result.link;
      roomBroker = result.broker.id;
      journalVoix("mqtt", "retenu " + result.broker.id + " " + result.broker.url);
      roomLink = link;
      link.subscribe(function (message) {
        if (!message || message.from === guestId) return;
        if (message.type === "voix") {
          recevoirVoix(message);
          return;
        }
        if (message.type === "relance") {
          if (!guestOwnsTurn() || message.turn !== game.turn || !claudiaOn()) return;
          setBubble(message.text || "");
          speak(message.text || "", function () {
            if (guestOwnsTurn() && !remoteTurn()) listenTurn();
          }, "relance-invite");
          return;
        }
        if (message.type === "state") applyGuestSnapshot(message);
      });
      function hello(type) {
        link.publish({ type: type, from: guestId, name: name, code: code });
      }
      hello("join");
      guestPulse = setInterval(function () { hello("hi"); }, 8000);
      $("guest-wait").textContent = "Tu es dans la partie.";
    if ($("guest-form")) $("guest-form").hidden = true;
      window.addEventListener("pagehide", function () {
        try { link.publish({ type: "bye", from: guestId }); } catch (error) { /* parti */ }
      });
    }).catch(function (error) {
      var cause = error && error.message ? error.message : "Courtier injoignable";
      journalVoix("mqtt", "invitation impossible. Le jeu solo et le relais continuent. " + cause);
      montrerEchecConnexion(cause + ". Réessaie avec le lien de l'hôte.");
    });
  }

  function showGuestJoin(code) {
    pendingJoin = true;
    roomCode = code;
    hearToken += 1;
    resumeToken += 1;
    stopListening();
    setVoiceState("");
    $("guest-join").hidden = false;
    $("guest-code").textContent = code;
    $("setup").hidden = true;
    var saved = window.Salon.readGuestName(window.localStorage);
    if (saved && $("guest-name") && !$("guest-name").value) $("guest-name").value = saved;
    selectTab("jeu");
  }

  function bootRoom() {
    var code = window.Salon.readCode(location.search);
    var hostRaw = "";
    var guestRaw = "";
    try { hostRaw = sessionStorage.getItem("rth-host") || ""; } catch (error) { hostRaw = ""; }
    try { guestRaw = sessionStorage.getItem("rth-guest") || ""; } catch (error) { guestRaw = ""; }
    var hostSaved = null;
    var guestSaved = null;
    try { hostSaved = hostRaw ? JSON.parse(hostRaw) : null; } catch (error) { hostSaved = null; }
    try { guestSaved = guestRaw ? JSON.parse(guestRaw) : null; } catch (error) { guestSaved = null; }
    if (hostSaved && hostSaved.code && (!code || code === hostSaved.code)) {
      openHost(hostSaved.code);
      return;
    }
    if (code) {
      showGuestJoin(code);
      if (guestSaved && guestSaved.code === code && guestSaved.name) {
        guestId = guestSaved.id || "";
        joinGuest(code, guestSaved.name);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

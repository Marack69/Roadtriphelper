/* Le jeu des noms : sonde micro et partie.
   Le micro reste dans l'appareil. Wikidata sert seulement à vérifier
   qu'un nom est une personne ou un personnage connu. Aucun traceur. */
(function () {
  "use strict";

  var Stockage = window.Kekun && window.Kekun.stockage;
  var JOURNAL_KEY = Stockage.CLES.journal;
  var GAME_KEY = Stockage.CLES.jeu;
  var TAB_KEY = Stockage.CLES.onglet;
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
  var themeActif = "hockey";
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
    window.Kekun.modes.commun.avancerTour(motif);
  }

  var sonsIndex = null;
  var sonsChargement = null;
  var stageTimer = 0;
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
    return Stockage.lireSession(key);
  }

  var personCache = Stockage.cachePersonnes();

  function writeStore(key, value) {
    Stockage.ecrireSession(key, value);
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
    lines.push((window.Phrases ? window.Phrases.t("appTitle") : "KeKun") + " — rapport");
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
    return window.Kekun.modes.commun.chronoActif();
  }

  function defiActif() {
    return window.Kekun.modes.commun.defiActif();
  }

  function categorieActif() {
    return window.Kekun.modes.commun.categorieActif();
  }

  function soloActif() {
    return window.Kekun.modes.commun.soloActif();
  }

  function eliminationActif() {
    return window.Kekun.modes.commun.eliminationActif();
  }

  function coopActif() {
    return window.Kekun.modes.commun.coopActif();
  }

  function equipesActif() {
    return window.Kekun.modes.commun.equipesActif();
  }

  function vraiFauxActif() {
    return window.Kekun.modes.commun.vraiFauxActif();
  }

  function listeVraiFaux() {
    return window.Kekun.modes.vraiFaux.listeVraiFaux();
  }

  function optionsVraiFaux() {
    return window.Kekun.modes.vraiFaux.optionsVraiFaux();
  }

  function etatVf() {
    return window.Kekun.modes.vraiFaux.etatVf();
  }

  function preparerQuestionVf() {
    window.Kekun.modes.vraiFaux.preparerQuestionVf();
  }

  function peindreVraiFaux() {
    window.Kekun.modes.vraiFaux.peindreVraiFaux();
  }

  function revelerVraiFaux(decision) {
    return window.Kekun.ecouteTour.tour.revelerVraiFaux(decision);
  }

  function proposerPiegeVf(nom) {
    return window.Kekun.ecouteTour.tour.proposerPiegeVf(nom);
  }

  function suiteVraiFaux() {
    return window.Kekun.ecouteTour.tour.suiteVraiFaux();
  }

  function sensInverseOn() {
    var box = $("sens-inverse");
    if (box) return !!box.checked;
    return game.sensInverse === true;
  }

  function votePassagersOn() {
    return window.Kekun.reseau.vote.votePassagersOn();
  }

  function voteOuvert() {
    return window.Kekun.reseau.vote.voteOuvert();
  }

  function langVote() {
    return window.Kekun.reseau.vote.langVote();
  }

  function joueurEnJeu(player) {
    return window.Kekun.modes.commun.joueurEnJeu(player);
  }

  function prochainTourIndex(depuis) {
    return window.Kekun.modes.commun.prochainTourIndex(depuis);
  }

  function noterTourEquipe() {
    window.Kekun.modes.commun.noterTourEquipe();
  }

  function passerAuSuivant() {
    window.Kekun.modes.commun.passerAuSuivant();
  }

  function suivantEnJeu() {
    return window.Kekun.modes.commun.suivantEnJeu();
  }

  function joueurClaudia(player) {
    return window.Kekun.modes.commun.joueurClaudia(player);
  }

  function tourDeClaudia() {
    return window.Kekun.modes.commun.tourDeClaudia();
  }

  function joueurHumainSolo() {
    return window.Kekun.modes.commun.joueurHumainSolo();
  }

  var soloTimer = 0;
  var soloAlea = null;

  var categoriesTable = null;
  var categoriesChargement = null;
  var pendingCategorie = null;

  function chargerCategories() {
    return window.Kekun.modes.categorie.chargerCategories();
  }

  function poidsNom(nom) {
    return window.Kekun.modes.categorie.poidsNom(nom);
  }

  function connuLocal(nom) {
    return window.Kekun.modes.categorie.connuLocal(nom);
  }

  function langUi() {
    return window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr";
  }

  function cacherConfirmCategorie() {
    return window.Kekun.validation.categorie.cacherConfirmCategorie();
  }

  function montrerConfirmCategorie(pending) {
    return window.Kekun.validation.categorie.montrerConfirmCategorie(pending);
  }

  function onCategorieConfirmHeard(heard) {
    return window.Kekun.validation.categorie.onCategorieConfirmHeard(heard);
  }

  function refuserCategorie(phrase) {
    return window.Kekun.validation.categorie.refuserCategorie(phrase);
  }

  function proposerNom(played, info, person, player) {
    return window.Kekun.validation.categorie.proposerNom(played, info, person, player);
  }

  function defiDuJour() {
    return window.Kekun.modes.defi.defiDuJour();
  }

  function lireEtatDefi() {
    return window.Kekun.modes.defi.lireEtatDefi();
  }

  function totalPointsDefi() {
    return window.Kekun.modes.defi.totalPointsDefi();
  }

  function texteSerieDefi(serie) {
    return window.Kekun.modes.defi.texteSerieDefi(serie);
  }

  function texteProgresDefi() {
    return window.Kekun.modes.defi.texteProgresDefi();
  }

  function peindreDefi() {
    window.Kekun.modes.defi.peindreDefi();
  }

  function peindreCategorie() {
    window.Kekun.modes.categorie.peindreCategorie();
  }

  function soloCategorieActif() {
    return window.Kekun.modes.solo.soloCategorieActif();
  }

  function peindreSolo() {
    window.Kekun.modes.solo.peindreSolo();
  }

  function listeLocaleSolo() {
    return window.Kekun.modes.solo.listeLocaleSolo();
  }

  function partieSoloFinie() {
    return window.Kekun.modes.solo.partieSoloFinie();
  }

  function noterTourSolo(player) {
    return window.Kekun.modes.solo.noterTourSolo(player);
  }

  function aleaSolo() {
    return window.Kekun.modes.solo.aleaSolo();
  }

  function jouerTourClaudia() {
    return window.Kekun.ecouteTour.tour.jouerTourClaudia();
  }

  function penaliteDefi() {
    window.Kekun.modes.defi.penaliteDefi();
  }

  function noterErreurDefi() {
    return window.Kekun.modes.defi.noterErreurDefi();
  }

  function noterPasseDefi() {
    window.Kekun.modes.defi.noterPasseDefi();
  }

  function optionsCoop() {
    return window.Kekun.modes.coop.optionsCoop();
  }

  function peindreCoop() {
    window.Kekun.modes.coop.peindreCoop();
  }

  function peindreEquipes() {
    window.Kekun.modes.equipes.peindreEquipes();
  }

  function peindreSens() {
    window.Kekun.modes.coop.peindreSens();
  }

  function noterErreurCoop() {
    return window.Kekun.modes.coop.noterErreurCoop();
  }

  function noterErreurElimination() {
    return window.Kekun.modes.elimination.noterErreurElimination();
  }

  function sortirJoueur(motif, prefixe) {
    return window.Kekun.ecouteTour.tour.sortirJoueur(motif, prefixe);
  }

  function noterNomDefi() {
    return window.Kekun.modes.defi.noterNomDefi();
  }

  function peindreFinDefi() {
    return window.Kekun.reseau.amisUi.peindreFinDefi();
  }

  function peindreDefiParties() {
    window.Kekun.ecrans.parties.peindreDefiParties();
  }

  function enregistrerDefiFin() {
    window.Kekun.modes.defi.enregistrerDefiFin();
  }

  function libelleMode(party) {
    return window.Kekun.modes.commun.libelleMode(party);
  }

  function arreterChrono() {
    window.Kekun.modes.chrono.arreterChrono();
  }

  function peindreChrono() {
    window.Kekun.modes.chrono.peindreChrono();
  }

  function signalFinChrono() {
    return window.Kekun.ecouteTour.tour.signalFinChrono();
  }

  function noterTourFait() {
    return window.Kekun.modes.chrono.noterTourFait();
  }

  function tempsEcoule() {
    return window.Kekun.ecouteTour.tour.tempsEcoule();
  }

  function ticChrono() {
    return window.Kekun.ecouteTour.tour.ticChrono();
  }

  function demarrerChronoTour() {
    window.Kekun.modes.chrono.demarrerChronoTour();
  }

  function gelerChronoParole() {
    window.Kekun.modes.chrono.gelerChronoParole();
  }

  function pauseChrono() {
    window.Kekun.modes.chrono.pauseChrono();
  }

  function reglerDureeChrono(sec) {
    window.Kekun.modes.chrono.reglerDureeChrono(sec);
  }

  function updateTitle() {
    if (currentTab !== "jeu") return;
    if (game.started && game.required) {
      document.title = window.Phrases ? window.Phrases.t("letterTitle", { lettre: game.required }) : "Lettre " + game.required + " — KeKun";
    } else if (game.started) {
      document.title = window.Phrases ? window.Phrases.t("firstRound") : "Première manche — KeKun";
    } else {
      document.title = window.Phrases ? window.Phrases.t("appTitle") : "KeKun";
    }
  }

  function renderScores() {
    window.Kekun.ecrans.fin.renderScores();
  }

  function renderHistory() {
    window.Kekun.ecrans.fin.renderHistory();
  }

  function renderRanking() {
    window.Kekun.ecrans.fin.renderRanking();
  }

  function peindreVoteClassement() {
    window.Kekun.ecrans.fin.peindreVoteClassement();
  }

  function renderVote() {
    return window.Kekun.reseau.vote.renderVote();
  }

  function ouvrirVoteFin() {
    return window.Kekun.reseau.vote.ouvrirVoteFin();
  }

  function cloreVote() {
    return window.Kekun.reseau.vote.cloreVote();
  }

  function recevoirVote(message) {
    return window.Kekun.reseau.vote.recevoirVote(message);
  }

  function envoyerVote(nom) {
    return window.Kekun.reseau.vote.envoyerVote(nom);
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
      erreurs: game.defiErreurs || 0,
      page: pageDuJeu()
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
    return window.Kekun.reseau.amisUi.magasinAmisLocal();
  }

  function texteAmis(key, fallback) {
    return window.Kekun.reseau.amisUi.texteAmis(key, fallback);
  }

  function montrerMsgAmis(texte) {
    return window.Kekun.reseau.amisUi.montrerMsgAmis(texte);
  }

  function dessinerQrAmis(host, texte) {
    return window.Kekun.reseau.amisUi.dessinerQrAmis(host, texte);
  }

  function lienCodeAmi(code) {
    return window.Kekun.reseau.amisUi.lienCodeAmi(code);
  }

  function profilAmisPret() {
    return window.Kekun.reseau.amisUi.profilAmisPret();
  }

  function remplirCodeAmiEnAttente() {
    return window.Kekun.reseau.amisUi.remplirCodeAmiEnAttente();
  }

  function lireLienAmi() {
    return window.Kekun.reseau.amisUi.lireLienAmi();
  }

  function partagerCodeAmi() {
    return window.Kekun.reseau.amisUi.partagerCodeAmi();
  }

  function remplirAnneesAmis() {
    return window.Kekun.reseau.amisUi.remplirAnneesAmis();
  }

  function peindreEnvoiAmis(showDefi) {
    return window.Kekun.reseau.amisUi.peindreEnvoiAmis(showDefi);
  }

  function cacherEcransAmis() {
    return window.Kekun.reseau.amisUi.cacherEcransAmis();
  }

  function peindreListeAmis(host, rows, actions) {
    return window.Kekun.reseau.amisUi.peindreListeAmis(host, rows, actions);
  }

  function messageErreurAmis(error) {
    return window.Kekun.reseau.amisUi.messageErreurAmis(error);
  }

  function liaisonDe(fournisseur) {
    return window.Kekun.reseau.amisUi.liaisonDe(fournisseur);
  }

  function liaisonXActive() {
    return window.Kekun.reseau.amisUi.liaisonXActive();
  }

  function liaisonFacebookActive() {
    return window.Kekun.reseau.amisUi.liaisonFacebookActive();
  }

  function liaisonXVisible() {
    return window.Kekun.reseau.amisUi.liaisonXVisible();
  }

  function liaisonFacebookVisible() {
    return window.Kekun.reseau.amisUi.liaisonFacebookVisible();
  }

  function peindreUneLiaison(fournisseur) {
    return window.Kekun.reseau.amisUi.peindreUneLiaison(fournisseur);
  }

  function peindreLiaisons() {
    return window.Kekun.reseau.amisUi.peindreLiaisons();
  }

  function messageRetourLiaison(retour) {
    return window.Kekun.reseau.amisUi.messageRetourLiaison(retour);
  }

  function lireApercuLiaison() {
    return window.Kekun.reseau.amisUi.lireApercuLiaison();
  }

  function preparerApercuLiaison() {
    return window.Kekun.reseau.amisUi.preparerApercuLiaison();
  }

  function lancerLiaison(fournisseur) {
    return window.Kekun.reseau.amisUi.lancerLiaison(fournisseur);
  }

  function delierLiaison(fournisseur) {
    return window.Kekun.reseau.amisUi.delierLiaison(fournisseur);
  }

  function appliquerRetourLiaison() {
    return window.Kekun.reseau.amisUi.appliquerRetourLiaison();
  }

  var creationProfilAmis = null;

  function assurerProfilAmis() {
    return window.Kekun.reseau.amisUi.assurerProfilAmis();
  }

  function chargerAmisReseau() {
    return window.Kekun.reseau.amisUi.chargerAmisReseau();
  }

  function peindreRangAmis(rows) {
    return window.Kekun.reseau.amisUi.peindreRangAmis(rows);
  }

  function peindreAmis() {
    return window.Kekun.reseau.amisUi.peindreAmis();
  }

  function peindreVueAmis() {
    return window.Kekun.reseau.amisUi.peindreVueAmis();
  }

  function bornerChampAjoutAmis() {
    return window.Kekun.reseau.amisUi.bornerChampAjoutAmis();
  }

  function brancherBornesAjoutAmis() {
    return window.Kekun.reseau.amisUi.brancherBornesAjoutAmis();
  }

  function ouvrirAmis() {
    return window.Kekun.reseau.amisUi.ouvrirAmis();
  }

  function fermerAmis() {
    return window.Kekun.reseau.amisUi.fermerAmis();
  }

  function ajouterAmiSaisi(codeBrut) {
    return window.Kekun.reseau.amisUi.ajouterAmiSaisi(codeBrut);
  }

  function repondreDemandeAmi(id, accepter) {
    return window.Kekun.reseau.amisUi.repondreDemandeAmi(id, accepter);
  }

  function retirerAmiListe(id) {
    return window.Kekun.reseau.amisUi.retirerAmiListe(id);
  }

  function siegeDistant(player) {
    return window.Kekun.reseau.salles.siegeDistant(player);
  }

  function inviteAmiPossedeTour() {
    return window.Kekun.reseau.salles.inviteAmiPossedeTour();
  }

  function etatPartiePourSalle() {
    return window.Kekun.reseau.salles.etatPartiePourSalle();
  }

  function publierSalleAmis() {
    return window.Kekun.reseau.salles.publierSalleAmis();
  }

  function appliquerSalleAmis(snap) {
    return window.Kekun.reseau.salles.appliquerSalleAmis(snap);
  }

  function fusionnerJoueursSalle(joueurs) {
    return window.Kekun.reseau.salles.fusionnerJoueursSalle(joueurs);
  }

  function peindreBarreAmis() {
    return window.Kekun.reseau.salles.peindreBarreAmis();
  }

  function peindreArbitrageAmis() {
    return window.Kekun.reseau.salles.peindreArbitrageAmis();
  }

  function brancherSalleAmis(salle, role) {
    return window.Kekun.reseau.salles.brancherSalleAmis(salle, role);
  }

  function battrePresenceMaintenant() {
    return window.Kekun.reseau.salles.battrePresenceMaintenant();
  }

  function demarrerPresence() {
    return window.Kekun.reseau.salles.demarrerPresence();
  }

  function ouvrirPartieAuxAmis() {
    return window.Kekun.reseau.salles.ouvrirPartieAuxAmis();
  }

  function rejoindrePartieAmi(salle) {
    return window.Kekun.reseau.salles.rejoindrePartieAmi(salle);
  }

  function retirerJoueurDistant(id) {
    return window.Kekun.reseau.salles.retirerJoueurDistant(id);
  }

  function arbitrerNomAmi(accepte) {
    return window.Kekun.reseau.salles.arbitrerNomAmi(accepte);
  }

  function lireApercuPresence() {
    return window.Kekun.reseau.salles.lireApercuPresence();
  }

  function preparerApercuPresence() {
    return window.Kekun.reseau.salles.preparerApercuPresence();
  }

  function peindreApercuPresence() {
    return window.Kekun.reseau.salles.peindreApercuPresence();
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
    window.Kekun.ecrans.parties.remplirAnnees();
  }

  function montrerAnnee(prenom) {
    window.Kekun.ecrans.parties.montrerAnnee(prenom);
  }

  function peindreParties() {
    window.Kekun.ecrans.parties.peindreParties();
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
    window.Kekun.ecrans.parties.ouvrirParties();
  }

  function fermerParties() {
    window.Kekun.ecrans.parties.fermerParties();
  }

  function montrerResultatPartage(lu) {
    var texte = lu && lu.texte ? String(lu.texte).slice(0, 300) : "";
    var lienX = $("btn-resultat-x");
    var lienFb = $("btn-resultat-facebook");
    var page = pageDuJeu();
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
    return window.Kekun.ecouteTour.tour.startGame();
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
    if (window.Themes && window.Themes.utiliseSynthese(themeActif)) {
      if (window.Themes.jouerSon(themeActif, "double", ctx)) return;
    }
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
    return window.Kekun.validation.lettre.refuserLettre();
  }

  function lettreRefusee(nom) {
    return window.Kekun.validation.lettre.lettreRefusee(nom);
  }

  function direRefus(plan) {
    return window.Kekun.validation.lettre.direRefus(plan);
  }

  function repliValidation(raw) {
    return window.Kekun.validation.lettre.repliValidation(raw);
  }

  function outilsSon() {
    return window.Kekun.validation.base.outilsSon();
  }

  function modeRecherche() {
    try {
      if (Stockage.rechercheEssentiel()) return "essentiel";
    } catch (error) {}
    return "pro";
  }

  function modeValidation() {
    return window.Kekun.validation.base.modeValidation();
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

  var derniereVerifVersion = 0;
  var versionEnLigneVue = "";

  function peindreVersion() {
    var texte = window.Version && window.Version.VERSION ? String(window.Version.VERSION).trim() : "";
    /* Sans version.js (ou version vide), on garde la version écrite dans la page. */
    if (!texte) return;
    if ($("version-pied")) $("version-pied").textContent = texte;
    if ($("menu-version")) $("menu-version").textContent = texte;
  }

  function montrerBandeauVersion() {
    var bandeau = $("bandeau-version");
    if (bandeau) bandeau.hidden = false;
  }

  function lireGardeRecharge() {
    try { return sessionStorage.getItem("kekun-recharge-version") || ""; } catch (error) { return ""; }
  }

  function ecrireGardeRecharge(version) {
    try {
      if (version) sessionStorage.setItem("kekun-recharge-version", version);
      else sessionStorage.removeItem("kekun-recharge-version");
    } catch (error) { /* ignore */ }
  }

  function rechargerNouvelleVersion(versionVisee) {
    ecrireGardeRecharge(versionVisee || "");
    function suite() {
      location.reload();
    }
    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistration) {
      suite();
      return;
    }
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (reg && reg.update) return reg.update();
    }).then(suite, suite);
  }

  function verifierVersionEnLigne() {
    var Version = window.Version;
    if (!Version || !Version.doitVerifierVersion) return;
    var maintenant = Date.now();
    if (!Version.doitVerifierVersion(derniereVerifVersion, maintenant)) return;
    derniereVerifVersion = maintenant;
    fetch("js/version.js?t=" + maintenant, { cache: "no-store" }).then(function (res) {
      return res.text();
    }).then(function (texte) {
      var enLigne = Version.lireVersionSource(texte);
      versionEnLigneVue = enLigne;
      var plan = Version.planVersion({
        chargee: Version.VERSION,
        enLigne: enLigne,
        partieEnCours: !!(game && game.started),
        rechargeVersion: lireGardeRecharge()
      });
      if (plan.effacerGarde) ecrireGardeRecharge("");
      if (plan.action === "bandeau") montrerBandeauVersion();
      else if (plan.action === "recharger") rechargerNouvelleVersion(plan.viser || enLigne);
    }).catch(function () { /* hors ligne : on garde la version chargée */ });
  }

  function textePanneRelais() {
    return window.Kekun.ecouteTour.tesla.textePanneRelais();
  }

  function montrerPanneRelais(visible) {
    return window.Kekun.ecouteTour.tesla.montrerPanneRelais(visible);
  }

  function direSynthesePanne(texte) {
    return window.Kekun.ecouteTour.tesla.direSynthesePanne(texte);
  }

  function noterRelaisOk() {
    return window.Kekun.ecouteTour.tesla.noterRelaisOk();
  }

  function noterRelaisKo(path) {
    return window.Kekun.ecouteTour.tesla.noterRelaisKo(path);
  }

  function sonderRelais() {
    return window.Kekun.ecouteTour.tesla.sonderRelais();
  }

  function peindreRecherche() {
    window.Kekun.ecrans.reglages.peindreRecherche();
  }

  function chargerSons() {
    if (sonsIndex) return Promise.resolve(sonsIndex);
    if (sonsChargement) return sonsChargement;
    if (!window.Sons || typeof window.fetch !== "function") {
      sonsIndex = window.Sons ? window.Sons.preparer([], outilsSon()) : null;
      return Promise.resolve(sonsIndex);
    }
    var url = window.Version && window.Version.asset ? window.Version.asset("data/celebrites.json") : "data/celebrites.json";
    var urlHockey = window.Version && window.Version.asset ? window.Version.asset("data/hockey-top.json") : "data/hockey-top.json";
    var reqCelebs = window.fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("liste");
      return res.json();
    });
    var reqHockey = window.fetch(urlHockey, { headers: { Accept: "application/json" } }).then(function (res) {
      return res.ok ? res.json() : [];
    }, function () { return []; });
    sonsChargement = Promise.all([reqCelebs, reqHockey]).then(function (listes) {
      var data = Array.isArray(listes[0]) ? listes[0].slice() : [];
      var hockey = Array.isArray(listes[1]) ? listes[1] : [];
      if (hockey.length) {
        var vus = {};
        var ih, cleH;
        for (ih = 0; ih < data.length; ih++) {
          if (data[ih] && data[ih].nom) vus[window.Noms ? window.Noms.normalizeName(data[ih].nom) : data[ih].nom.toLowerCase()] = 1;
        }
        for (ih = 0; ih < hockey.length; ih++) {
          if (!hockey[ih] || !hockey[ih].nom) continue;
          cleH = window.Noms ? window.Noms.normalizeName(hockey[ih].nom) : hockey[ih].nom.toLowerCase();
          if (!vus[cleH]) { vus[cleH] = 1; data.push(hockey[ih]); }
        }
      }
      return data;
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
    return window.Kekun.validation.base.wikiSur(demande, person);
  }

  function accepterSon(nom, description) {
    return window.Kekun.validation.base.accepterSon(nom, description);
  }

  function trancherNom(raw, suite) {
    return window.Kekun.validation.base.trancherNom(raw, suite);
  }

  function cleSuiviValider(nom) {
    return window.Kekun.validation.base.cleSuiviValider(nom);
  }

  function reutiliserValider(raw, info, player, repli, jetonAvant) {
    return window.Kekun.validation.base.reutiliserValider(raw, info, player, repli, jetonAvant);
  }

  function refuserAvecGrok(raw) {
    return window.Kekun.validation.base.refuserAvecGrok(raw);
  }

  function retryTurn(sentence) {
    return window.Kekun.ecouteTour.relances.retryTurn(sentence);
  }

  function commitCelebrity(raw, fromKeyboard, suivi) {
    return window.Kekun.validation.accepter.commitCelebrity(raw, fromKeyboard, suivi);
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
    return window.Kekun.validation.lettre.phraseInconnu();
  }

  function refuserNom() {
    return window.Kekun.validation.lettre.refuserNom();
  }

  function cleCacheGrok(nom) {
    return window.Kekun.validation.base.cleCacheGrok(nom);
  }

  function lireCacheGrok(nom) {
    return window.Kekun.validation.base.lireCacheGrok(nom);
  }

  function ecrireCacheGrok(nom, record, positif) {
    return window.Kekun.validation.base.ecrireCacheGrok(nom, record, positif);
  }

  function validerParGrok(nom, info, player, token, repli) {
    return window.Kekun.validation.base.validerParGrok(nom, info, player, token, repli);
  }

  function appliquerDecisionGrok(nom, info, player, token, decision, ms, repli) {
    return window.Kekun.validation.base.appliquerDecisionGrok(nom, info, player, token, decision, ms, repli);
  }

  function personOptions(token) {
    return window.Kekun.validation.base.personOptions(token);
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
    return window.Kekun.validation.accepter.acceptPlayed(played, info, person, player);
  }

  function endGame() {
    return window.Kekun.ecouteTour.tour.endGame();
  }

  function replaySame() {
    if (!game.players.length) return;
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.noterOrigine === "function") {
      window.Kekun.ecrans.compte.noterOrigine("rejouer");
    }
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.exigerPourPartie === "function" &&
        !window.Kekun.ecrans.compte.exigerPourPartie({
          solo: !!(window.Solo && window.Solo.actif(game.typeId)),
          suite: replaySame
        })) {
      return;
    }
    hush();
    game.finished = false;
    startGame();
  }

  function compteSerieDefiAmi() {
    return window.Kekun.reseau.defiAmi.compteSerieDefiAmi();
  }

  function appliquerLettreDefiAmi() {
    return window.Kekun.reseau.defiAmi.appliquerLettreDefiAmi();
  }

  function restaurerDefiAmiPartie() {
    return window.Kekun.reseau.defiAmi.restaurerDefiAmiPartie();
  }

  function lirePageDefiAmi() {
    return window.Kekun.reseau.defiAmi.lirePageDefiAmi();
  }

  function pageDuJeu() {
    return window.Kekun.reseau.defiAmi.pageDuJeu();
  }

  function optionsDefiAmi(rows) {
    return window.Kekun.reseau.defiAmi.optionsDefiAmi(rows);
  }

  function urlDefiAmiCourant(rows) {
    return window.Kekun.reseau.defiAmi.urlDefiAmiCourant(rows);
  }

  function peindreChampSurnomDefiAmi() {
    return window.Kekun.reseau.defiAmi.peindreChampSurnomDefiAmi();
  }

  function peindreDefiAmiFin(rows) {
    return window.Kekun.reseau.defiAmi.peindreDefiAmiFin(rows);
  }

  function lancerDefiAmi() {
    return window.Kekun.reseau.defiAmi.lancerDefiAmi();
  }

  function scoreAmiCourant(rows) {
    return window.Kekun.reseau.defiAmi.scoreAmiCourant(rows);
  }

  function peindreResultatDefiAmi(rows) {
    return window.Kekun.reseau.defiAmi.peindreResultatDefiAmi(rows);
  }

  function cacherAccueilDefiAmi() {
    return window.Kekun.reseau.defiAmi.cacherAccueilDefiAmi();
  }

  function peindreAccueilDefiAmi() {
    return window.Kekun.reseau.defiAmi.peindreAccueilDefiAmi();
  }

  function montrerAccueilDefiAmi(charge) {
    return window.Kekun.reseau.defiAmi.montrerAccueilDefiAmi(charge);
  }

  function ignorerDefiAmiInvalide() {
    return window.Kekun.reseau.defiAmi.ignorerDefiAmiInvalide();
  }

  function quitterAccueilDefiAmi() {
    return window.Kekun.reseau.defiAmi.quitterAccueilDefiAmi();
  }

  function appliquerDefiAmiAuSetup(etat) {
    return window.Kekun.reseau.defiAmi.appliquerDefiAmiAuSetup(etat);
  }

  function releverDefiAmi() {
    return window.Kekun.reseau.defiAmi.releverDefiAmi();
  }

  function quitterSalon() {
    return window.Kekun.reseau.rejoindre.quitterSalon();
  }

  function finirOuQuitter() {
    return window.Kekun.reseau.salles.finirOuQuitter();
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
    Stockage.oublierDefiAmi();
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
    Stockage.oublierDefiAmi();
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
    return window.Kekun.ecouteTour.chrome.RecognitionCtor();
  }

  function detectSpeechApis() {
    return window.Kekun.ecouteTour.chrome.detectSpeechApis();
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
    var voixPresentateur = window.Kekun && window.Kekun.voixPresentateur;
    if (voixPresentateur && typeof voixPresentateur.choisir === "function") {
      /* La voix suit le présentateur affiché (Claudia par défaut), sans voix de l'autre langue. */
      best = voixPresentateur.choisir(list, window.Phrases && window.Phrases.lang() === "en" ? "en" : "fr");
    } else {
      for (i = 0; i < list.length; i++) {
        score = voiceScore(list[i]);
        if (score > bestScore) {
          bestScore = score;
          best = list[i];
        }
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
    return window.Kekun.ecouteTour.tour.showVoiceFallback();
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
      if (android) intent.href = window.Ecoute.chromeIntent(location.href);
    }
  }

  var TRACE_CAP = 1500;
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
    Stockage.garderTraces(payload);
  }

  function restaurerTraces() {
    debugLines = [];
    Stockage.oublierTraces();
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

  function stockageJournal() {
    try { return window.localStorage || null; } catch (error) { return null; }
  }

  function journalDistantPermis() {
    if (!window.Rapport || !window.Rapport.journalDistantPermis) return true;
    return window.Rapport.journalDistantPermis({
      hote: window.location ? window.location.hostname : "",
      recherche: window.location ? window.location.search : "",
      webdriver: typeof navigator !== "undefined" && navigator.webdriver === true,
      agent: typeof navigator !== "undefined" ? navigator.userAgent || "" : ""
    });
  }

  /* Recul partagé entre onglets (localStorage) : vaut pour tous les envois du journal. */
  function journalEnRecul() {
    var jusqua = journalBackoff;
    if (window.Rapport && window.Rapport.lireReculJournal) {
      jusqua = Math.max(jusqua, window.Rapport.lireReculJournal(stockageJournal()).jusqua);
    }
    return Date.now() < jusqua;
  }

  function posterJournal(fin, beacon) {
    if (ntfyActif() || !window.Rapport || !window.Rapport.preparerLot || !window.Config) return;
    if (!journalDistantPermis()) return;
    if (journalEnRecul()) return;
    try {
      var lot = window.Rapport.preparerLot(debugLines, journalIndex);
      /* Aucun envoi vide, même en fin de session ou par beacon. */
      if (!lot.lignes.length) return;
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
        var statutJ = result && typeof result.status === "number" ? result.status : 0;
        if (window.Rapport.noterResultatJournal && (!result || !result.beacon)) {
          window.Rapport.noterResultatJournal(stockageJournal(), result || { status: 0 }, Date.now());
        }
        if (suite.backoff && statutJ !== 0 && statutJ < 500) journalBackoff = Date.now() + suite.backoff;
        else if (!result || !result.beacon) journalBackoff = 0;
        if (suite.avance) {
          journalIndex = lot.prochain;
          journalSeq += 1;
        }
        if (journalIndex < debugLines.length) planifierJournal();
      }, function () {
        if (window.Rapport.noterResultatJournal) window.Rapport.noterResultatJournal(stockageJournal(), { status: 0 }, Date.now());
        else journalBackoff = Date.now() + 60000;
      });
    } catch (error) { /* le jeu continue */ }
  }

  function planifierJournal() {
    if (ntfyActif() || !window.Rapport || !window.Rapport.planJournal || journalTimer) return;
    if (!journalDistantPermis()) return;
    var reculPartage = window.Rapport.lireReculJournal ? window.Rapport.lireReculJournal(stockageJournal()).jusqua : 0;
    var plan = window.Rapport.planJournal({
      nouvelles: journalIndex < debugLines.length,
      maintenant: Date.now(),
      dernier: dernierEnvoiTraces || 0,
      backoffJusqua: Math.max(journalBackoff || 0, reculPartage || 0),
      fin: false
    });
    if (!plan.delai && !plan.envoyer) return;
    journalTimer = setTimeout(function () {
      journalTimer = 0;
      if (journalIndex >= debugLines.length) return;
      if (journalEnRecul()) { planifierJournal(); return; }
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
    return window.Kekun.ecouteTour.parole.setVoiceState(kind);
  }

  function montrerBandeauPause(oui) {
    return window.Kekun.ecouteTour.parole.montrerBandeauPause(oui);
  }

  function peindreCommandes() {
    window.Kekun.ecrans.reglages.peindreCommandes();
  }

  function unlockAudio() {
    return window.Kekun.ecouteTour.tour.unlockAudio();
  }

  function montrerMicro(code) {
    return window.Kekun.ecouteTour.tour.montrerMicro(code);
  }

  function cacherMicro() {
    return window.Kekun.ecouteTour.tour.cacherMicro();
  }

  function speechErrorText(code) {
    return window.Kekun.ecouteTour.chrome.speechErrorText(code);
  }

  function texteEtatVocal(text) {
    return window.Kekun.ecouteTour.parole.texteEtatVocal(text);
  }

  function showTranscript(text, interim) {
    return window.Kekun.ecouteTour.parole.showTranscript(text, interim);
  }

  function paintMic(etat) {
    return window.Kekun.ecouteTour.parole.paintMic(etat);
  }

  function pauseListening() {
    return window.Kekun.ecouteTour.relances.pauseListening();
  }

  function setHearStatus(text) {
    return window.Kekun.ecouteTour.tour.setHearStatus(text);
  }

  function logHeard(purpose, text) {
    return window.Kekun.ecouteTour.tour.logHeard(purpose, text);
  }

    function stopListening(raison) {
      return window.Kekun.ecouteTour.tour.stopListening(raison);
    }

  function hush() {
    return window.Kekun.ecouteTour.parole.hush();
  }

  function pauseProbeForSpeech() {
    return window.Kekun.ecouteTour.tour.pauseProbeForSpeech();
  }

  function plainSpoken(text) {
    return window.Kekun.ecouteTour.parole.plainSpoken(text);
  }

  function echoOfPrompt(text) {
    return window.Kekun.ecouteTour.parole.echoOfPrompt(text);
  }

  var dernierTour = null;
  var fileParole = [];
  var paroleEnCours = false;
  var paroleVerrou = "";
  var paroleVerrouAt = 0;
  var paroleCoupee = false;
  var paroleAttenteVoix = 0;

  function speak(text, done, qui) {
    return window.Kekun.ecouteTour.parole.speak(text, done, qui);
  }

  function direMaintenant() {
    return window.Kekun.ecouteTour.parole.direMaintenant();
  }

  function marquerEcho(text) {
    return window.Kekun.ecouteTour.parole.marquerEcho(text);
  }

  function montrerRepli(text) {
    return window.Kekun.ecouteTour.parole.montrerRepli(text);
  }

  function vouloirRelais() {
    return window.Kekun.ecouteTour.parole.vouloirRelais();
  }

  function preparerParole(texte) {
    return window.Kekun.ecouteTour.parole.preparerParole(texte);
  }

  function bipMicro() {
    return window.Kekun.ecouteTour.parole.bipMicro();
  }

  function peindreBandeau(mode) {
    return window.Kekun.ecouteTour.parole.peindreBandeau(mode);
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
    var jouait = !!(musiqueSource || musiqueElement || musiqueEnDemande || (window.Themes && window.Themes.ambianceActive && window.Themes.ambianceActive()));
    musiqueGeneration += 1;
    musiqueEnDemande = false;
    if (window.Themes && typeof window.Themes.arreterAmbiance === "function") {
      window.Themes.arreterAmbiance();
    }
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
    if (window.Themes && window.Themes.utiliseSynthese(themeActif)) {
      if (window.Themes.ambianceActive && window.Themes.ambianceActive()) return;
      var ctxTheme = contexteMusique();
      if (ctxTheme) {
        var nivInit = window.Rejeu ? window.Rejeu.niveauFond({ voix: lectureVoix, fond: window.Musique ? window.Musique.niveau() : 1 }) : (lectureVoix ? 0 : 1);
        if (window.Themes.demarrerAmbiance(themeActif, ctxTheme, nivInit)) {
          debug("musique · ambiance " + themeActif);
          return;
        }
      }
    }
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
    return window.Kekun.ecouteTour.parole.parlerParRelais(text, token, goListen);
  }

  function prononcer(text, done) {
    return window.Kekun.ecouteTour.parole.prononcer(text, done);
  }

  function speechOutputBusy() {
    return window.Kekun.ecouteTour.parole.speechOutputBusy();
  }

  function sinkAlive() {
    return window.Kekun.ecouteTour.relances.sinkAlive();
  }

  function armAnswer() {
    return window.Kekun.ecouteTour.relances.armAnswer();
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
    return window.Kekun.ecouteTour.chrome.hearFragment(text, isFinal, alternatives);
  }

  function refuserEntendu() {
    return window.Kekun.ecouteTour.relances.refuserEntendu();
  }

  function shortAnswerAsk() {
    return window.Kekun.ecouteTour.relances.shortAnswerAsk();
  }

  function commitAnswer() {
    return window.Kekun.ecouteTour.relances.commitAnswer();
  }

  function altsBruts(event) {
    return window.Kekun.ecouteTour.chrome.altsBruts(event);
  }

  function journaliserResultat(event, purpose, lang) {
    return window.Kekun.ecouteTour.chrome.journaliserResultat(event, purpose, lang);
  }

  function reglageEcoute() {
    return window.Kekun.ecouteTour.tesla.reglageEcoute();
  }

  function peindreModeEcoute() {
    window.Kekun.ecrans.reglages.peindreModeEcoute();
  }

  function memoriserBascule(pourquoi) {
    return window.Kekun.ecouteTour.tesla.memoriserBascule(pourquoi);
  }

  function reglageMicro() {
    return window.Kekun.ecouteTour.tesla.reglageMicro();
  }

  function peindreMicroFlux() {
    window.Kekun.ecrans.reglages.peindreMicroFlux();
  }

  function suiteMicro(ecoute) {
    return window.Kekun.ecouteTour.tesla.suiteMicro(ecoute);
  }

  function modeEffectif() {
    return window.Kekun.ecouteTour.tesla.modeEffectif();
  }

  function ecouterParEnregistrement(purpose, onFinal, token, lang, verrou) {
    return window.Kekun.ecouteTour.tesla.ecouterParEnregistrement(purpose, onFinal, token, lang, verrou);
  }

  function listen(purpose, onFinal, attempt, lang, waited, settled, gesture) {
    return window.Kekun.ecouteTour.chrome.listen(purpose, onFinal, attempt, lang, waited, settled, gesture);
  }

  function turnPrompt() {
    return window.Kekun.ecouteTour.parole.turnPrompt();
  }

  function explainGame() {
    return window.Kekun.ecouteTour.parole.explainGame();
  }

  function atHome() {
    return window.Kekun.ecouteTour.tour.atHome();
  }

  function lancerDepuisVoix(id) {
    return window.Kekun.ecouteTour.tour.lancerDepuisVoix(id);
  }

  function texteBulleAccueil() {
    return window.Kekun.ecouteTour.tour.texteBulleAccueil();
  }

  function annulerMinuteurAccueil() {
    return window.Kekun.ecouteTour.tour.annulerMinuteurAccueil();
  }

  function lancerClassiqueDepuisAccueil(raison) {
    return window.Kekun.ecouteTour.tour.lancerClassiqueDepuisAccueil(raison);
  }

  function armerMinuteurAccueil() {
    return window.Kekun.ecouteTour.tour.armerMinuteurAccueil();
  }

  function onAccueilHeard(heard) {
    return window.Kekun.ecouteTour.tour.onAccueilHeard(heard);
  }

  function ecouterAccueil() {
    return window.Kekun.ecouteTour.tour.ecouterAccueil();
  }

  function remoteTurn() {
    return window.Kekun.ecouteTour.tour.remoteTurn();
  }

  function holdHostMic(player) {
    return window.Kekun.ecouteTour.tour.holdHostMic(player);
  }

  function clearNudges() {
    return window.Kekun.ecouteTour.relances.clearNudges();
  }

  function searchingNow() {
    return window.Kekun.ecouteTour.relances.searchingNow();
  }

  function armNudges() {
    return window.Kekun.ecouteTour.relances.armNudges();
  }

  function noterVide(origine) {
    return window.Kekun.ecouteTour.relances.noterVide(origine);
  }

  function fireNudge(kind) {
    return window.Kekun.ecouteTour.relances.fireNudge(kind);
  }

  function startQui(spoken) {
    return window.Kekun.ecouteTour.tour.startQui(spoken);
  }

  function onQuiHeard(text) {
    return window.Kekun.ecouteTour.tour.onQuiHeard(text);
  }

  function relayLang() {
    return window.Kekun.ecouteTour.tesla.relayLang();
  }

  function afterArrivalOrDelay(done) {
    return window.Kekun.ecouteTour.tour.afterArrivalOrDelay(done);
  }

  function mouvementReduit() {
    return window.Kekun.ecouteTour.parole.mouvementReduit();
  }

  function montrerPortraitFixe() {
    return window.Kekun.ecouteTour.parole.montrerPortraitFixe();
  }

  function playPortraitClip(clip, thenIdle, done) {
    return window.Kekun.ecouteTour.parole.playPortraitClip(clip, thenIdle, done);
  }

  function showPortraitAway() {
    return window.Kekun.ecouteTour.parole.showPortraitAway();
  }

  function listenTurn() {
    return window.Kekun.ecouteTour.tour.listenTurn();
  }

  function onTurnHeard(heard) {
    return window.Kekun.ecouteTour.tour.onTurnHeard(heard);
  }

  function scoringPlayer() {
    return window.Kekun.ecouteTour.tour.scoringPlayer();
  }

  function chooseSpeaker(index) {
    return window.Kekun.ecouteTour.tour.chooseSpeaker(index);
  }


  function speakAside(text) {
    return window.Kekun.ecouteTour.parole.speakAside(text);
  }

  function hideSearch() {
    return window.Kekun.ecouteTour.tour.hideSearch();
  }

  function armSearch(name) {
    return window.Kekun.ecouteTour.tour.armSearch(name);
  }

  function hideChoices() {
    return window.Kekun.ecouteTour.tour.hideChoices();
  }

  function showChoices(choices, spoken, info, player, token) {
    return window.Kekun.ecouteTour.tour.showChoices(choices, spoken, info, player, token);
  }

  function choosePerson(index) {
    return window.Kekun.ecouteTour.tour.choosePerson(index);
  }

  function onChoiceHeard(heard) {
    return window.Kekun.ecouteTour.tour.onChoiceHeard(heard);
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
    return window.Kekun.ecouteTour.tour.mettreEnPause();
  }

  function onPauseHeard(heard) {
    return window.Kekun.ecouteTour.tour.onPauseHeard(heard);
  }

  function reprendreJeu() {
    return window.Kekun.ecouteTour.tour.reprendreJeu();
  }

  function passTurn() {
    return window.Kekun.ecouteTour.tour.passTurn();
  }

  function runCommand(cmd) {
    return window.Kekun.ecouteTour.tour.runCommand(cmd);
  }

  function demanderConfirmation(verdict) {
    return window.Kekun.ecouteTour.tour.demanderConfirmation(verdict);
  }

  function onConfirmHeard(heard) {
    return window.Kekun.ecouteTour.tour.onConfirmHeard(heard);
  }

  function lireUtterance(raw) {
    return window.Kekun.ecouteTour.tour.lireUtterance(raw);
  }

  function takeTurnUtterance(raw) {
    return window.Kekun.ecouteTour.tour.takeTurnUtterance(raw);
  }

  function claudiaOn() {
    return window.Kekun.ecouteTour.parole.claudiaOn();
  }

  function setClaudia(etat) {
    return window.Kekun.ecouteTour.parole.setClaudia(etat);
  }

  function setBubble(text) {
    return window.Kekun.ecouteTour.parole.setBubble(text);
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
    return window.Kekun.ecouteTour.parole.maybePhrase(event, detail);
  }

  function playerNames() {
    var out = [];
    var i;
    for (i = 0; i < game.players.length; i++) out.push(game.players[i].name);
    return out;
  }

  function rejectEcho(text) {
    return window.Kekun.ecouteTour.tour.rejectEcho(text);
  }

  function essayerNom(entendu, candidats, index, token) {
    return window.Kekun.ecouteTour.tour.essayerNom(entendu, candidats, index, token);
  }

  function speculerNom(texte) {
    return window.Kekun.ecouteTour.tour.speculerNom(texte);
  }

  function noterEchecRelais(detail) {
    return window.Kekun.ecouteTour.tour.noterEchecRelais(detail);
  }

  function askGrok(raw) {
    return window.Kekun.ecouteTour.tour.askGrok(raw);
  }

  function confirmStrongChoice(choice, spoken, token) {
    return window.Kekun.ecouteTour.tour.confirmStrongChoice(choice, spoken, token);
  }

  function showGrokChoices(choix, spoken, token) {
    return window.Kekun.ecouteTour.tour.showGrokChoices(choix, spoken, token);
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
    return window.Kekun.ecouteTour.parole.announceTurn(force);
  }

  function hasPhoneSeat() {
    return window.Kekun.ecouteTour.tour.hasPhoneSeat();
  }

  function mineHasTurn() {
    return window.Kekun.ecouteTour.tour.mineHasTurn();
  }

  function replayQuestion() {
    return window.Kekun.ecouteTour.tour.replayQuestion();
  }

  function listenPurpose(phase) {
    return window.Kekun.ecouteTour.tour.listenPurpose(phase);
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
    return window.Kekun.ecrans.accueil.langModes();
  }

  function peindreCarteMode(id) {
    window.Kekun.ecrans.accueil.peindreCarteMode(id);
  }

  function peindreMenuModes() {
    window.Kekun.ecrans.accueil.peindreMenuModes();
  }

  function peindreEtatOption(idCase, idEtat) {
    window.Kekun.ecrans.accueil.peindreEtatOption(idCase, idEtat);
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
    window.Kekun.ecrans.aide.montrerFiche(id, ensuite);
  }

  var panelCommentSuite = null;

  function cacherFiche() {
    window.Kekun.ecrans.aide.cacherFiche();
  }

  function passerFiche() {
    var suite = panelCommentSuite;
    cacherFiche();
    if (suite) suite();
  }

  function ouvrirMode(id, lancer) {
    if (window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.originePartie === "function" &&
        window.Kekun.ecrans.compte.originePartie() !== "voix") {
      window.Kekun.ecrans.compte.noterOrigine("bouton");
    }
    if (id !== "solo" && window.Kekun && window.Kekun.ecrans && window.Kekun.ecrans.compte &&
        typeof window.Kekun.ecrans.compte.exigerPourPartie === "function" &&
        !window.Kekun.ecrans.compte.exigerPourPartie({
          suite: function () { ouvrirMode(id, lancer); }
        })) {
      return;
    }
    unlockAudio();
    montrerFiche(id, lancer);
  }

  function peindreBoutonPartie() {
    window.Kekun.ecrans.accueil.peindreBoutonPartie();
  }

  function quitterPartieInvite() {
    return window.Kekun.reseau.salles.quitterPartieInvite();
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
    return window.Kekun.ecouteTour.relances.retourPriseFaible(purpose);
  }

  function suiteSilenceInscription(purpose, onFinal, lang) {
    return window.Kekun.ecouteTour.relances.suiteSilenceInscription(purpose, onFinal, lang);
  }

  function speakStep(chemin) {
    return window.Kekun.ecouteTour.parole.speakStep(chemin);
  }

  function onSetupHeard(heard) {
    return window.Kekun.ecouteTour.tour.onSetupHeard(heard);
  }

  function answerSetup(raw) {
    return window.Kekun.ecouteTour.tour.answerSetup(raw);
  }

  function finishSetup() {
    return window.Kekun.ecouteTour.tour.finishSetup();
  }

  function oublierDefiAmiLance() {
    return window.Kekun.reseau.defiAmi.oublierDefiAmiLance();
  }

  function lancerContre() {
    return window.Kekun.ecouteTour.tour.lancerContre();
  }

  function lancerCategorie() {
    return window.Kekun.ecouteTour.tour.lancerCategorie();
  }

  function lancerDefi() {
    return window.Kekun.ecouteTour.tour.lancerDefi();
  }

  function lancerSolo() {
    return window.Kekun.ecouteTour.tour.lancerSolo();
  }

  function lancerSoloDepuisSetup() {
    return window.Kekun.ecouteTour.tour.lancerSoloDepuisSetup();
  }

  function direAide() {
    return window.Kekun.ecouteTour.tour.direAide();
  }

  function lancerEquipes() {
    return window.Kekun.ecouteTour.tour.lancerEquipes();
  }

  function lancerVraiFaux() {
    return window.Kekun.ecouteTour.tour.lancerVraiFaux();
  }

  function lancerVraiFauxDepuisSetup() {
    return window.Kekun.ecouteTour.tour.lancerVraiFauxDepuisSetup();
  }

  function lancerEquipesDepuisSetup() {
    return window.Kekun.ecouteTour.tour.lancerEquipesDepuisSetup();
  }

  function lancerCoop() {
    return window.Kekun.ecouteTour.tour.lancerCoop();
  }

  function lancerElimination() {
    return window.Kekun.ecouteTour.tour.lancerElimination();
  }

  function lancerEliminationDepuisSetup() {
    return window.Kekun.ecouteTour.tour.lancerEliminationDepuisSetup();
  }

  function lancerDefiDepuisSetup() {
    return window.Kekun.ecouteTour.tour.lancerDefiDepuisSetup();
  }

  function commencer() {
    return window.Kekun.ecouteTour.tour.commencer();
  }

  function beginNewGame() {
    return window.Kekun.ecouteTour.tour.beginNewGame();
  }

  function lireJoueursSauves() {
    var noms = Stockage.lireJoueurs();
    var i;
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
    Stockage.ecrireJoueurs(noms);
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
    var elimination = !!(setup && setup.elimination);
    setup = null;
    hush();
    if (elimination) setBubble(texteBulleAccueil());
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
    if (name === "micro") document.title = window.Phrases ? window.Phrases.t("appTitle") : "KeKun";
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
      if (document.visibilityState === "visible") {
        debug("page · visible");
        verifierVersionEnLigne();
      }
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
      verifierVersionEnLigne();
    });
  }

  function closeGameMenu() {
    window.Kekun.ecrans.menus.closeGameMenu();
  }

  function openConditions() {
    window.Kekun.ecrans.menus.openConditions();
  }

  function closeConditions() {
    window.Kekun.ecrans.menus.closeConditions();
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
    if ($("btn-mode-mois")) $("btn-mode-mois").addEventListener("click", function () {
      var mois = window.Themes && window.Themes.lireMoisCourant ? window.Themes.lireMoisCourant() : { mode: "classique" };
      var idMois = window.Themes && window.Themes.modeIdJeu ? window.Themes.modeIdJeu(mois.mode) : "chaine";
      var cible = window.Modes && window.Modes.parId ? window.Modes.parId(idMois) : null;
      var btn = cible && cible.bouton ? $(cible.bouton) : $("btn-new-game");
      if (btn) btn.click();
    });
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
      Stockage.ecrireSensInverse($("sens-inverse").checked);
      peindreEtatOption("sens-inverse", "sens-inverse-etat");
    });
    if ($("vote-passagers-opt")) $("vote-passagers-opt").addEventListener("change", function () {
      Stockage.ecrireVote(window.Vote, $("vote-passagers-opt").checked);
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
      if (Stockage.bipCoupe()) bipActif = false;
    } catch (error) {}
    if ($("bip-micro")) {
      $("bip-micro").checked = bipActif;
      $("bip-micro").addEventListener("change", function () {
        bipActif = !!$("bip-micro").checked;
        Stockage.ecrireBip(bipActif);
      });
    }
    preparerParole("Combien de joueurs?");
    preparerParole("How many players?");
    preparerParole("Nouvelle partie");
    if ($("recherche-mode")) {
      peindreRecherche();
      $("recherche-mode").addEventListener("change", function () {
        var choix = $("recherche-mode").value === "essentiel" ? "essentiel" : "pro";
        Stockage.ecrireRecherche(choix);
        debug("démarrage · mode · " + choix);
        debug("son · mode · " + choix);
      });
    }
    if ($("ecoute-mode")) {
      peindreModeEcoute();
      $("ecoute-mode").addEventListener("change", function () {
        var choix = $("ecoute-mode").value;
        if (choix !== "auto" && choix !== "navigateur" && choix !== "grok") choix = "auto";
        Stockage.ecrireEcoute(choix);
        reseauSuite = 0;
        debug("enreg · mode · " + choix);
      });
    }
    if ($("micro-flux")) {
      peindreMicroFlux();
      $("micro-flux").addEventListener("change", function () {
        var choix = $("micro-flux").value === "rouvrir" ? "rouvrir" : "garder";
        Stockage.ecrireMicroFlux(choix);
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
        Stockage.ecrireTracesCompletes(tracesCompletes);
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

  function brancherEcrans() {
    if (!window.Kekun || !window.Kekun.ecrans || typeof window.Kekun.ecrans.brancher !== "function") return;
    window.Kekun.ecrans.brancher({
      $: $,
      game: game,
      clearNode: clearNode,
      addText: addText,
      setup: function () { return setup; },
      roomRole: function () { return roomRole; },
      pendingJoin: function () { return pendingJoin; },
      amisRole: function () { return amisRole; },
      langUi: langUi,
      langVote: langVote,
      langModes: langModes,
      equipesActif: equipesActif,
      coopActif: coopActif,
      eliminationActif: eliminationActif,
      soloActif: soloActif,
      defiActif: defiActif,
      categorieActif: categorieActif,
      vraiFauxActif: vraiFauxActif,
      libelleMode: libelleMode,
      voteOuvert: voteOuvert,
      setBubble: setBubble,
      peindreFinDefi: peindreFinDefi,
      peindreResultatDefiAmi: peindreResultatDefiAmi,
      renderPartage: renderPartage,
      peindreMenuModes: peindreMenuModes,
      peindreCommandes: peindreCommandes,
      peindreBoutonPartie: peindreBoutonPartie,
      updateTitle: updateTitle,
      parlerFiche: parlerFiche,
      setFicheModeId: function (id) { ficheModeId = id; },
      setPanelCommentSuite: function (suite) { panelCommentSuite = suite; },
      reglageEcoute: reglageEcoute,
      reglageMicro: reglageMicro,
      modeRecherche: modeRecherche,
      magasin: magasin,
      profilActif: function () { return profilActif; },
      setProfilActif: function (prenom) { profilActif = prenom; },
      nouveauxProfils: function () { return nouveauxProfils; },
      anneesIgnorees: anneesIgnorees,
      lireEtatDefi: lireEtatDefi,
      texteSerieDefi: texteSerieDefi,
      setPartiesOuvertes: function (ouvert) { partiesOuvertes = !!ouvert; },
      setAmisOuverts: function (ouvert) { amisOuverts = !!ouvert; },
      setPageResultat: function (ouvert) { pageResultat = !!ouvert; },
      currentTab: function () { return currentTab; },
      closeGameMenu: closeGameMenu,
      renderGame: renderGame,
      debug: debug,
      saveGame: saveGame,
      renderScores: renderScores,
      scoringPlayer: scoringPlayer,
      chronoActif: chronoActif,
      defiActif: defiActif,
      soloActif: soloActif,
      eliminationActif: eliminationActif,
      coopActif: coopActif,
      equipesActif: equipesActif,
      vraiFauxActif: vraiFauxActif,
      joueurClaudia: joueurClaudia,
      partieSoloFinie: partieSoloFinie,
      soloCategorieActif: soloCategorieActif,
      listeVraiFaux: listeVraiFaux,
      optionsVraiFaux: optionsVraiFaux,
      etatVf: etatVf,
      texteProgresDefi: texteProgresDefi,
      totalPointsDefi: totalPointsDefi,
      defiDuJour: defiDuJour,
      peindreDefi: peindreDefi,
      peindreCoop: peindreCoop,
      peindreChrono: peindreChrono,
      arreterChrono: arreterChrono,
      poidsNom: poidsNom,
      optionsCoop: optionsCoop,
      ticChrono: ticChrono,
      sonsIndex: function () { return sonsIndex; },
      soloAlea: function () { return soloAlea; },
      chronoTimer: function () { return chronoTimer; },
      setChronoTimer: function (v) { chronoTimer = v; },
      chronoEtat: function () { return chronoEtat; },
      setChronoEtat: function (v) { chronoEtat = v; },
      chronoGeleMs: function () { return chronoGeleMs; },
      setChronoGeleMs: function (v) { chronoGeleMs = v; },
      categoriesTable: function () { return categoriesTable; },
      setCategoriesTable: function (v) { categoriesTable = v; },
      categoriesChargement: function () { return categoriesChargement; },
      setCategoriesChargement: function (v) { categoriesChargement = v; },
      tourJeton: function () { return tourJeton; },
      setTourJeton: function (v) { tourJeton = v; },
      tourMotif: function () { return tourMotif; },
      setTourMotif: function (v) { tourMotif = v; }
    });
  }

  function brancherReseau() {
    var api = window.Kekun && window.Kekun.jeu;
    if (!api) return;
    api.Stockage = Stockage;
    api.stopListening = stopListening;
    api.announceTurn = announceTurn;
    api.applyLang = applyLang;
    api.assurerProfilAmis = assurerProfilAmis;
    api.bornerChampAjoutAmis = bornerChampAjoutAmis;
    api.buildNumpad = buildNumpad;
    api.chargerSons = chargerSons;
    api.claudiaOn = claudiaOn;
    api.clearNudges = clearNudges;
    api.copyText = copyText;
    api.demarrerPresence = demarrerPresence;
    api.dessinerQr = dessinerQr;
    api.dessinerQrAmis = dessinerQrAmis;
    api.endGame = endGame;
    api.fermerAmis = fermerAmis;
    api.holdHostMic = holdHostMic;
    api.hush = hush;
    api.joueurHumainSolo = joueurHumainSolo;
    api.journalVoix = journalVoix;
    api.lireJoueursSauves = lireJoueursSauves;
    api.listenTurn = listenTurn;
    api.magasinAmisLocal = magasinAmisLocal;
    api.montrerEchecConnexion = montrerEchecConnexion;
    api.montrerMsgAmis = montrerMsgAmis;
    api.onQuiHeard = onQuiHeard;
    api.oublierExtraits = oublierExtraits;
    api.pageDuJeu = pageDuJeu;
    api.passTurn = passTurn;
    api.peindreApercuPresence = peindreApercuPresence;
    api.peindreListeAmis = peindreListeAmis;
    api.planMusique = planMusique;
    api.preparerParole = preparerParole;
    api.publishRoom = publishRoom;
    api.recevoirVoix = recevoirVoix;
    api.recevoirVote = recevoirVote;
    api.rejoindrePartieAmi = rejoindrePartieAmi;
    api.remoteTurn = remoteTurn;
    api.renderRanking = renderRanking;
    api.retryTurn = retryTurn;
    api.sanitizeHistory = sanitizeHistory;
    api.selectTab = selectTab;
    api.setGameMsg = setGameMsg;
    api.setSetupMsg = setSetupMsg;
    api.setVoiceState = setVoiceState;
    api.speak = speak;
    api.speakStep = speakStep;
    api.takeTurnUtterance = takeTurnUtterance;
    api.terminerPartie = terminerPartie;
    api.texteAmis = texteAmis;
    api.unlockAudio = unlockAudio;
    api.amisCreationOuverte = function () { return amisCreationOuverte; };
    api.amisOuverts = function () { return amisOuverts; };
    api.amisPeriode = function () { return amisPeriode; };
    api.amisProposition = function () { return amisProposition; };
    api.amisVue = function () { return amisVue; };
    api.codeAmiEnAttente = function () { return codeAmiEnAttente; };
    api.creationProfilAmis = function () { return creationProfilAmis; };
    api.defiAmiCharge = function () { return defiAmiCharge; };
    api.defiAmiInclureSurnom = function () { return defiAmiInclureSurnom; };
    api.defiAmiPartie = function () { return defiAmiPartie; };
    api.guestId = function () { return guestId; };
    api.guestPulse = function () { return guestPulse; };
    api.guestSpokenTurn = function () { return guestSpokenTurn; };
    api.guestVote = function () { return guestVote; };
    api.hearToken = function () { return hearToken; };
    api.idleSweep = function () { return idleSweep; };
    api.langPinned = function () { return langPinned; };
    api.liaisonApercu = function () { return liaisonApercu; };
    api.liaisonsCache = function () { return liaisonsCache; };
    api.magasinAmis = function () { return magasinAmis; };
    api.micDenied = function () { return micDenied; };
    api.micEmbedded = function () { return micEmbedded; };
    api.pendingQui = function () { return pendingQui; };
    api.presenceApercu = function () { return presenceApercu; };
    api.presenceTimer = function () { return presenceTimer; };
    api.qrMode = function () { return qrMode; };
    api.resumeToken = function () { return resumeToken; };
    api.roomBroker = function () { return roomBroker; };
    api.roomCode = function () { return roomCode; };
    api.roomLink = function () { return roomLink; };
    api.salleAmisId = function () { return salleAmisId; };
    api.salleAmisLien = function () { return salleAmisLien; };
    api.serveurAmisOk = function () { return serveurAmisOk; };
    api.voteApercu = function () { return voteApercu; };
    api.setAmisEcouteCode = function (v) { amisEcouteCode = v; };
    api.setAmisProposition = function (v) { amisProposition = v; };
    api.setAmisRole = function (v) { amisRole = v; };
    api.setAmisSeq = function (v) { amisSeq = v; };
    api.setCodeAmiEnAttente = function (v) { codeAmiEnAttente = v; };
    api.setCreationProfilAmis = function (v) { creationProfilAmis = v; };
    api.setDefiAmiCharge = function (v) { defiAmiCharge = v; };
    api.setDefiAmiPartie = function (v) { defiAmiPartie = v; };
    api.setGuestId = function (v) { guestId = v; };
    api.setGuestPulse = function (v) { guestPulse = v; };
    api.setGuestSpokenTurn = function (v) { guestSpokenTurn = v; };
    api.setGuestVote = function (v) { guestVote = v; };
    api.setHearToken = function (v) { hearToken = v; };
    api.setIdleSweep = function (v) { idleSweep = v; };
    api.setInscription = function (v) { inscription = v; };
    api.setLiaisonApercu = function (v) { liaisonApercu = v; };
    api.setLiaisonsCache = function (v) { liaisonsCache = v; };
    api.setMagasinAmis = function (v) { magasinAmis = v; };
    api.setPageDefiAmi = function (v) { pageDefiAmi = !!v; };
    api.setPendingJoin = function (v) { pendingJoin = v; };
    api.setPresenceApercu = function (v) { presenceApercu = v; };
    api.setPresenceTimer = function (v) { presenceTimer = v; };
    api.setQrMode = function (v) { qrMode = v; };
    api.setResumeToken = function (v) { resumeToken = v; };
    api.setRoomBroker = function (v) { roomBroker = v; };
    api.setRoomCode = function (v) { roomCode = v; };
    api.setRoomLang = function (v) { roomLang = v; };
    api.setRoomLink = function (v) { roomLink = v; };
    api.setRoomRole = function (v) { roomRole = v; };
    api.setSalleAmisId = function (v) { salleAmisId = v; };
    api.setSalleAmisLien = function (v) { salleAmisLien = v; };
    api.setServeurAmisOk = function (v) { serveurAmisOk = v; };
    api.setSetup = function (v) { setup = v; };
  }

  function brancherValidation() {
    var api = window.Kekun && window.Kekun.jeu;
    if (!api) return;
    api.game = game;
    api.panneRelais = panneRelais;
    api.personCache = personCache;
    api.acceptPlayed = acceptPlayed;
    api.animerDouble = animerDouble;
    api.armSearch = armSearch;
    api.avancerTour = avancerTour;
    api.chargerCategories = chargerCategories;
    api.chargerSons = chargerSons;
    api.connuLocal = connuLocal;
    api.direRefus = direRefus;
    api.endGame = endGame;
    api.envoyerRapportImportant = envoyerRapportImportant;
    api.hideChoices = hideChoices;
    api.hidePerson = hidePerson;
    api.hideSearch = hideSearch;
    api.listen = listen;
    api.magasinAmisLocal = magasinAmisLocal;
    api.modeRecherche = modeRecherche;
    api.noterErreurCoop = noterErreurCoop;
    api.noterErreurDefi = noterErreurDefi;
    api.noterErreurElimination = noterErreurElimination;
    api.noterNomDefi = noterNomDefi;
    api.noterRelaisKo = noterRelaisKo;
    api.noterRelaisOk = noterRelaisOk;
    api.noterTourFait = noterTourFait;
    api.noterTourSolo = noterTourSolo;
    api.passerAuSuivant = passerAuSuivant;
    api.personOptions = personOptions;
    api.proposerNom = proposerNom;
    api.publierSalleAmis = publierSalleAmis;
    api.refuserLettre = refuserLettre;
    api.refuserNom = refuserNom;
    api.rejectEcho = rejectEcho;
    api.renderBillboard = renderBillboard;
    api.renderFound = renderFound;
    api.renderHistory = renderHistory;
    api.repliValidation = repliValidation;
    api.retryTurn = retryTurn;
    api.scoringPlayer = scoringPlayer;
    api.setClaudia = setClaudia;
    api.showTranscript = showTranscript;
    api.soloCategorieActif = soloCategorieActif;
    api.sonderRelais = sonderRelais;
    api.speak = speak;
    api.startQui = startQui;
    api.trancherNom = trancherNom;
    api.validerParGrok = validerParGrok;
    api.lettreRefusee = lettreRefusee;
    api.answerState = function () { return answerState; };
    api.appelsRecherche = function () { return appelsRecherche; };
    api.billboardIndex = function () { return billboardIndex; };
    api.dernieresLectures = function () { return dernieresLectures; };
    api.grokEchecs = function () { return grokEchecs; };
    api.grokFroidJusqua = function () { return grokFroidJusqua; };
    api.pendingCategorie = function () { return pendingCategorie; };
    api.personToken = function () { return personToken; };
    api.relaisClient = function () { return relaisClient; };
    api.speakerIndex = function () { return speakerIndex; };
    api.suiviValider = function () { return suiviValider; };
    api.setAppelsRecherche = function (v) { appelsRecherche = v; };
    api.setBillboardIndex = function (v) { billboardIndex = v; };
    api.setGrokEchecs = function (v) { grokEchecs = v; };
    api.setGrokFroidJusqua = function (v) { grokFroidJusqua = v; };
    api.setPendingCategorie = function (v) { pendingCategorie = v; };
    api.setPersonToken = function (v) { personToken = v; };
    api.setSpeakerIndex = function (v) { speakerIndex = v; };
  }

  function brancherEcoute() {
    var api = window.Kekun && window.Kekun.jeu;
    if (!api) return;
    api.$ = $;
    api.RecognitionCtor = RecognitionCtor;
    api.Stockage = Stockage;
    api.acceptPlayed = acceptPlayed;
    api.accepterMemesJoueurs = accepterMemesJoueurs;
    api.addCarPlayer = addCarPlayer;
    api.afterArrivalOrDelay = afterArrivalOrDelay;
    api.aleaSolo = aleaSolo;
    api.announceTurn = announceTurn;
    api.annulerMinuteurAccueil = annulerMinuteurAccueil;
    api.appliquerDecisionGrok = appliquerDecisionGrok;
    api.appliquerDefiAmiAuSetup = appliquerDefiAmiAuSetup;
    api.appliquerLettreDefiAmi = appliquerLettreDefiAmi;
    api.armAnswer = armAnswer;
    api.armNudges = armNudges;
    api.arreterChrono = arreterChrono;
    api.atHome = atHome;
    api.avancerTour = avancerTour;
    api.cacherConfirmCategorie = cacherConfirmCategorie;
    api.cacherConfirmationFin = cacherConfirmationFin;
    api.cacherMicro = cacherMicro;
    api.caps = caps;
    api.categorieActif = categorieActif;
    api.chargerCategories = chargerCategories;
    api.chargerSons = chargerSons;
    api.chronoActif = chronoActif;
    api.claudiaOccupe = claudiaOccupe;
    api.claudiaOn = claudiaOn;
    api.cleSuiviValider = cleSuiviValider;
    api.clearNudges = clearNudges;
    api.clearWho = clearWho;
    api.commitAnswer = commitAnswer;
    api.commitCelebrity = commitCelebrity;
    api.compteSerieDefiAmi = compteSerieDefiAmi;
    api.coopActif = coopActif;
    api.couperLecture = couperLecture;
    api.debug = debug;
    api.defiActif = defiActif;
    api.defiDuJour = defiDuJour;
    api.demarrerChronoTour = demarrerChronoTour;
    api.direRefus = direRefus;
    api.echoOfPrompt = echoOfPrompt;
    api.ecouterAccueil = ecouterAccueil;
    api.ecouterParEnregistrement = ecouterParEnregistrement;
    api.eliminationActif = eliminationActif;
    api.endGame = endGame;
    api.enregistrerDefiFin = enregistrerDefiFin;
    api.enregistrerProfilsFin = enregistrerProfilsFin;
    api.envoyerRapportImportant = envoyerRapportImportant;
    api.equipesActif = equipesActif;
    api.essayerLecture = essayerLecture;
    api.etatVf = etatVf;
    api.explainGame = explainGame;
    api.finirOuQuitter = finirOuQuitter;
    api.finishStop = finishStop;
    api.fireNudge = fireNudge;
    api.game = game;
    api.gelerChronoParole = gelerChronoParole;
    api.guestOwnsTurn = guestOwnsTurn;
    api.hasPhoneSeat = hasPhoneSeat;
    api.hearFragment = hearFragment;
    api.hideChoices = hideChoices;
    api.hidePerson = hidePerson;
    api.hideSearch = hideSearch;
    api.holdHostMic = holdHostMic;
    api.hush = hush;
    api.inviteAmiPossedeTour = inviteAmiPossedeTour;
    api.jouerTourClaudia = jouerTourClaudia;
    api.joueurClaudia = joueurClaudia;
    api.joueurEnJeu = joueurEnJeu;
    api.joueurHumainSolo = joueurHumainSolo;
    api.journalVoix = journalVoix;
    api.lancerClassiqueDepuisAccueil = lancerClassiqueDepuisAccueil;
    api.lancerDepuisVoix = lancerDepuisVoix;
    api.replaySame = replaySame;
    api.langUi = langUi;
    api.cancelSetup = cancelSetup;
    api.lettreRefusee = lettreRefusee;
    api.lireEtatDefi = lireEtatDefi;
    api.lireJoueursSauves = lireJoueursSauves;
    api.listeLocaleSolo = listeLocaleSolo;
    api.listen = listen;
    api.listenPurpose = listenPurpose;
    api.listenTurn = listenTurn;
    api.log = log;
    api.logHeard = logHeard;
    api.marquerFenetreInscription = marquerFenetreInscription;
    api.memoriserBascule = memoriserBascule;
    api.mic = mic;
    api.mineHasTurn = mineHasTurn;
    api.modeEffectif = modeEffectif;
    api.modeValidation = modeValidation;
    api.montrerConfirmationFin = montrerConfirmationFin;
    api.montrerMessageBloquant = montrerMessageBloquant;
    api.montrerMicro = montrerMicro;
    api.montrerPanneRelais = montrerPanneRelais;
    api.nameHints = nameHints;
    api.noterAnneeEntendue = noterAnneeEntendue;
    api.noterCredits = noterCredits;
    api.noterErreurCoop = noterErreurCoop;
    api.noterPasseDefi = noterPasseDefi;
    api.noterRafale = noterRafale;
    api.noterRelaisKo = noterRelaisKo;
    api.noterRelaisOk = noterRelaisOk;
    api.noterTourFait = noterTourFait;
    api.noterTourSolo = noterTourSolo;
    api.noterVide = noterVide;
    api.nudgeCursor = nudgeCursor;
    api.onSetupHeard = onSetupHeard;
    api.optionsVraiFaux = optionsVraiFaux;
    api.oublierDefiAmiLance = oublierDefiAmiLance;
    api.oublierExtraits = oublierExtraits;
    api.ouvrirMode = ouvrirMode;
    api.ouvrirParties = ouvrirParties;
    api.ouvrirVoteFin = ouvrirVoteFin;
    api.paintMic = paintMic;
    api.panneRelais = panneRelais;
    api.partagerExtrait = partagerExtrait;
    api.passTurn = passTurn;
    api.passerAuSuivant = passerAuSuivant;
    api.pauseChrono = pauseChrono;
    api.pauseListening = pauseListening;
    api.pauseProbeForSpeech = pauseProbeForSpeech;
    api.peindreBarreAmis = peindreBarreAmis;
    api.peindreChrono = peindreChrono;
    api.peindreModeEcoute = peindreModeEcoute;
    api.personOptions = personOptions;
    api.pickVoice = pickVoice;
    api.planMusique = planMusique;
    api.playPortraitClip = playPortraitClip;
    api.playerNames = playerNames;
    api.posterJournal = posterJournal;
    api.posterRapport = posterRapport;
    api.preparerParole = preparerParole;
    api.preparerQuestionVf = preparerQuestionVf;
    api.prochainTourIndex = prochainTourIndex;
    api.proposerNom = proposerNom;
    api.publierSalleAmis = publierSalleAmis;
    api.publishRoom = publishRoom;
    api.refuserAvecGrok = refuserAvecGrok;
    api.refuserEntendu = refuserEntendu;
    api.refuserLettre = refuserLettre;
    api.refuserMemesJoueurs = refuserMemesJoueurs;
    api.refuserNom = refuserNom;
    api.reglageEcoute = reglageEcoute;
    api.reglerDureeChrono = reglerDureeChrono;
    api.relayLang = relayLang;
    api.remoteTurn = remoteTurn;
    api.removeCarPlayer = removeCarPlayer;
    api.renderGame = renderGame;
    api.renderSpeaker = renderSpeaker;
    api.renderVoiceBanner = renderVoiceBanner;
    api.retourPriseFaible = retourPriseFaible;
    api.sauverJoueurs = sauverJoueurs;
    api.saveGame = saveGame;
    api.sayScores = sayScores;
    api.searchingNow = searchingNow;
    api.sensInverseOn = sensInverseOn;
    api.setBubble = setBubble;
    api.setClaudia = setClaudia;
    api.setGameMsg = setGameMsg;
    api.setHearStatus = setHearStatus;
    api.setSetupMsg = setSetupMsg;
    api.setVoiceState = setVoiceState;
    api.shortAnswerAsk = shortAnswerAsk;
    api.showPortraitAway = showPortraitAway;
    api.showSearchNow = showSearchNow;
    api.showTranscript = showTranscript;
    api.showVoiceFallback = showVoiceFallback;
    api.siegeDistant = siegeDistant;
    api.sinkAlive = sinkAlive;
    api.soloActif = soloActif;
    api.soloCategorieActif = soloCategorieActif;
    api.sonderRelais = sonderRelais;
    api.sortirJoueur = sortirJoueur;
    api.speak = speak;
    api.speakStep = speakStep;
    api.speculerNom = speculerNom;
    api.speechErrorText = speechErrorText;
    api.speechOutputBusy = speechOutputBusy;
    api.stamp = stamp;
    api.suiteMicro = suiteMicro;
    api.suiteSilenceInscription = suiteSilenceInscription;
    api.totalPointsDefi = totalPointsDefi;
    api.tourDeClaudia = tourDeClaudia;
    api.turnPrompt = turnPrompt;
    api.validerParGrok = validerParGrok;
    api.vraiFauxActif = vraiFauxActif;
    api.accueilEcouteDepuis = function () { return accueilEcouteDepuis; };
    api.setAccueilEcouteDepuis = function (v) { accueilEcouteDepuis = v; };
    api.accueilMinuteur = function () { return accueilMinuteur; };
    api.setAccueilMinuteur = function (v) { accueilMinuteur = v; };
    api.addingName = function () { return addingName; };
    api.setAddingName = function (v) { addingName = v; };
    api.amisRole = function () { return amisRole; };
    api.setAmisRole = function (v) { amisRole = v; };
    api.annulationSynth = function () { return annulationSynth; };
    api.setAnnulationSynth = function (v) { annulationSynth = v; };
    api.answerHeld = function () { return answerHeld; };
    api.setAnswerHeld = function (v) { answerHeld = v; };
    api.answerState = function () { return answerState; };
    api.setAnswerState = function (v) { answerState = v; };
    api.answerTimer = function () { return answerTimer; };
    api.setAnswerTimer = function (v) { answerTimer = v; };
    api.audioCtxUnlock = function () { return audioCtxUnlock; };
    api.setAudioCtxUnlock = function (v) { audioCtxUnlock = v; };
    api.audioRelais = function () { return audioRelais; };
    api.setAudioRelais = function (v) { audioRelais = v; };
    api.audioUnlocked = function () { return audioUnlocked; };
    api.setAudioUnlocked = function (v) { audioUnlocked = v; };
    api.bipActif = function () { return bipActif; };
    api.setBipActif = function (v) { bipActif = v; };
    api.bipDeja = function () { return bipDeja; };
    api.setBipDeja = function (v) { bipDeja = v; };
    api.bonNomCount = function () { return bonNomCount; };
    api.setBonNomCount = function (v) { bonNomCount = v; };
    api.cacheAudio = function () { return cacheAudio; };
    api.setCacheAudio = function (v) { cacheAudio = v; };
    api.categoriesTable = function () { return categoriesTable; };
    api.setCategoriesTable = function (v) { categoriesTable = v; };
    api.chronoEtat = function () { return chronoEtat; };
    api.setChronoEtat = function (v) { chronoEtat = v; };
    api.chronoGeleMs = function () { return chronoGeleMs; };
    api.setChronoGeleMs = function (v) { chronoGeleMs = v; };
    api.chronoTimer = function () { return chronoTimer; };
    api.setChronoTimer = function (v) { chronoTimer = v; };
    api.claudiaPref = function () { return claudiaPref; };
    api.setClaudiaPref = function (v) { claudiaPref = v; };
    api.creditsCoupes = function () { return creditsCoupes; };
    api.setCreditsCoupes = function (v) { creditsCoupes = v; };
    api.creditsEchecs = function () { return creditsEchecs; };
    api.setCreditsEchecs = function (v) { creditsEchecs = v; };
    api.currentTab = function () { return currentTab; };
    api.setCurrentTab = function (v) { currentTab = v; };
    api.defiAmiCharge = function () { return defiAmiCharge; };
    api.setDefiAmiCharge = function (v) { defiAmiCharge = v; };
    api.defiAmiPartie = function () { return defiAmiPartie; };
    api.setDefiAmiPartie = function (v) { defiAmiPartie = v; };
    api.dernierEnvoiTraces = function () { return dernierEnvoiTraces; };
    api.setDernierEnvoiTraces = function (v) { dernierEnvoiTraces = v; };
    api.dernierSonJoueur = function () { return dernierSonJoueur; };
    api.setDernierSonJoueur = function (v) { dernierSonJoueur = v; };
    api.dernierTour = function () { return dernierTour; };
    api.setDernierTour = function (v) { dernierTour = v; };
    api.dernieresLectures = function () { return dernieresLectures; };
    api.setDernieresLectures = function (v) { dernieresLectures = v; };
    api.echoUntil = function () { return echoUntil; };
    api.setEchoUntil = function (v) { echoUntil = v; };
    api.ecouteVerrou = function () { return ecouteVerrou; };
    api.setEcouteVerrou = function (v) { ecouteVerrou = v; };
    api.enregGeneration = function () { return enregGeneration; };
    api.setEnregGeneration = function (v) { enregGeneration = v; };
    api.enregistrement = function () { return enregistrement; };
    api.setEnregistrement = function (v) { enregistrement = v; };
    api.explicationDite = function () { return explicationDite; };
    api.setExplicationDite = function (v) { explicationDite = v; };
    api.explicationJusqua = function () { return explicationJusqua; };
    api.setExplicationJusqua = function (v) { explicationJusqua = v; };
    api.fileParole = function () { return fileParole; };
    api.setFileParole = function (v) { fileParole = v; };
    api.fileVoix = function () { return fileVoix; };
    api.setFileVoix = function (v) { fileVoix = v; };
    api.finPhraseJoueur = function () { return finPhraseJoueur; };
    api.setFinPhraseJoueur = function (v) { finPhraseJoueur = v; };
    api.grokFroidJusqua = function () { return grokFroidJusqua; };
    api.setGrokFroidJusqua = function (v) { grokFroidJusqua = v; };
    api.guestId = function () { return guestId; };
    api.setGuestId = function (v) { guestId = v; };
    api.guestVote = function () { return guestVote; };
    api.setGuestVote = function (v) { guestVote = v; };
    api.hearToken = function () { return hearToken; };
    api.setHearToken = function (v) { hearToken = v; };
    api.hesitationJusqua = function () { return hesitationJusqua; };
    api.setHesitationJusqua = function (v) { hesitationJusqua = v; };
    api.homeKeepListening = function () { return homeKeepListening; };
    api.setHomeKeepListening = function (v) { homeKeepListening = v; };
    api.homeNeedsGesture = function () { return homeNeedsGesture; };
    api.setHomeNeedsGesture = function (v) { homeNeedsGesture = v; };
    api.homeTimer = function () { return homeTimer; };
    api.setHomeTimer = function (v) { homeTimer = v; };
    api.inscription = function () { return inscription; };
    api.setInscription = function (v) { inscription = v; };
    api.journal = function () { return journal; };
    api.setJournal = function (v) { journal = v; };
    api.lastSpoken = function () { return lastSpoken; };
    api.setLastSpoken = function (v) { lastSpoken = v; };
    api.lectureEtiquette = function () { return lectureEtiquette; };
    api.setLectureEtiquette = function (v) { lectureEtiquette = v; };
    api.lectureRelais = function () { return lectureRelais; };
    api.setLectureRelais = function (v) { lectureRelais = v; };
    api.lectureVoix = function () { return lectureVoix; };
    api.setLectureVoix = function (v) { lectureVoix = v; };
    api.listenFromGesture = function () { return listenFromGesture; };
    api.setListenFromGesture = function (v) { listenFromGesture = v; };
    api.listenPaused = function () { return listenPaused; };
    api.setListenPaused = function (v) { listenPaused = v; };
    api.listenSink = function () { return listenSink; };
    api.setListenSink = function (v) { listenSink = v; };
    api.micDenied = function () { return micDenied; };
    api.setMicDenied = function (v) { micDenied = v; };
    api.micEmbedded = function () { return micEmbedded; };
    api.setMicEmbedded = function (v) { micEmbedded = v; };
    api.micLastAsk = function () { return micLastAsk; };
    api.setMicLastAsk = function (v) { micLastAsk = v; };
    api.microCoupe = function () { return microCoupe; };
    api.setMicroCoupe = function (v) { microCoupe = v; };
    api.microIdle = function () { return microIdle; };
    api.setMicroIdle = function (v) { microIdle = v; };
    api.nudgeTimers = function () { return nudgeTimers; };
    api.setNudgeTimers = function (v) { nudgeTimers = v; };
    api.pageActiveA = function () { return pageActiveA; };
    api.setPageActiveA = function (v) { pageActiveA = v; };
    api.paroleAttenteVoix = function () { return paroleAttenteVoix; };
    api.setParoleAttenteVoix = function (v) { paroleAttenteVoix = v; };
    api.paroleCoupee = function () { return paroleCoupee; };
    api.setParoleCoupee = function (v) { paroleCoupee = v; };
    api.paroleEnCours = function () { return paroleEnCours; };
    api.setParoleEnCours = function (v) { paroleEnCours = v; };
    api.paroleVerrou = function () { return paroleVerrou; };
    api.setParoleVerrou = function (v) { paroleVerrou = v; };
    api.paroleVerrouAt = function () { return paroleVerrouAt; };
    api.setParoleVerrouAt = function (v) { paroleVerrouAt = v; };
    api.pendingChoices = function () { return pendingChoices; };
    api.setPendingChoices = function (v) { pendingChoices = v; };
    api.pendingConfirm = function () { return pendingConfirm; };
    api.setPendingConfirm = function (v) { pendingConfirm = v; };
    api.pendingJoin = function () { return pendingJoin; };
    api.setPendingJoin = function (v) { pendingJoin = v; };
    api.pendingQui = function () { return pendingQui; };
    api.setPendingQui = function (v) { pendingQui = v; };
    api.personToken = function () { return personToken; };
    api.setPersonToken = function (v) { personToken = v; };
    api.portraitHere = function () { return portraitHere; };
    api.setPortraitHere = function (v) { portraitHere = v; };
    api.portraitSound = function () { return portraitSound; };
    api.setPortraitSound = function (v) { portraitSound = v; };
    api.relaisClient = function () { return relaisClient; };
    api.setRelaisClient = function (v) { relaisClient = v; };
    api.relaisEchecs = function () { return relaisEchecs; };
    api.setRelaisEchecs = function (v) { relaisEchecs = v; };
    api.relaisFroidJusqua = function () { return relaisFroidJusqua; };
    api.setRelaisFroidJusqua = function (v) { relaisFroidJusqua = v; };
    api.repliParole = function () { return repliParole; };
    api.setRepliParole = function (v) { repliParole = v; };
    api.reprisesAuto = function () { return reprisesAuto; };
    api.setReprisesAuto = function (v) { reprisesAuto = v; };
    api.reseauSuite = function () { return reseauSuite; };
    api.setReseauSuite = function (v) { reseauSuite = v; };
    api.resumeToken = function () { return resumeToken; };
    api.setResumeToken = function (v) { resumeToken = v; };
    api.roomLang = function () { return roomLang; };
    api.setRoomLang = function (v) { roomLang = v; };
    api.roomLink = function () { return roomLink; };
    api.setRoomLink = function (v) { roomLink = v; };
    api.roomRole = function () { return roomRole; };
    api.setRoomRole = function (v) { roomRole = v; };
    api.saidLog = function () { return saidLog; };
    api.setSaidLog = function (v) { saidLog = v; };
    api.searchSpeakTimer = function () { return searchSpeakTimer; };
    api.setSearchSpeakTimer = function (v) { searchSpeakTimer = v; };
    api.searchTimer = function () { return searchTimer; };
    api.setSearchTimer = function (v) { searchTimer = v; };
    api.setup = function () { return setup; };
    api.setSetup = function (v) { setup = v; };
    api.soloTimer = function () { return soloTimer; };
    api.setSoloTimer = function (v) { soloTimer = v; };
    api.speakPump = function () { return speakPump; };
    api.setSpeakPump = function (v) { speakPump = v; };
    api.speakToken = function () { return speakToken; };
    api.setSpeakToken = function (v) { speakToken = v; };
    api.speakerIndex = function () { return speakerIndex; };
    api.setSpeakerIndex = function (v) { speakerIndex = v; };
    api.speakingNow = function () { return speakingNow; };
    api.setSpeakingNow = function (v) { speakingNow = v; };
    api.specul = function () { return specul; };
    api.setSpecul = function (v) { specul = v; };
    api.speechEndedAt = function () { return speechEndedAt; };
    api.setSpeechEndedAt = function (v) { speechEndedAt = v; };
    api.speechListening = function () { return speechListening; };
    api.setSpeechListening = function (v) { speechListening = v; };
    api.speechRec = function () { return speechRec; };
    api.setSpeechRec = function (v) { speechRec = v; };
    api.speechTail = function () { return speechTail; };
    api.setSpeechTail = function (v) { speechTail = v; };
    api.speechVoice = function () { return speechVoice; };
    api.setSpeechVoice = function (v) { speechVoice = v; };
    api.suiviValider = function () { return suiviValider; };
    api.setSuiviValider = function (v) { suiviValider = v; };
    api.taquinClipPlayed = function () { return taquinClipPlayed; };
    api.setTaquinClipPlayed = function (v) { taquinClipPlayed = v; };
    api.tourJeton = function () { return tourJeton; };
    api.setTourJeton = function (v) { tourJeton = v; };
    api.tourMotif = function () { return tourMotif; };
    api.setTourMotif = function (v) { tourMotif = v; };
    api.tracesCompletes = function () { return tracesCompletes; };
    api.setTracesCompletes = function (v) { tracesCompletes = v; };
    api.tracesNouvelles = function () { return tracesNouvelles; };
    api.setTracesNouvelles = function (v) { tracesNouvelles = v; };
    api.transcriptionEnCours = function () { return transcriptionEnCours; };
    api.setTranscriptionEnCours = function (v) { transcriptionEnCours = v; };
    api.userPaused = function () { return userPaused; };
    api.setUserPaused = function (v) { userPaused = v; };
    api.videsSuite = function () { return videsSuite; };
    api.setVidesSuite = function (v) { videsSuite = v; };
    api.voixRelais = function () { return voixRelais; };
    api.setVoixRelais = function (v) { voixRelais = v; };
  }

  function etapeInit(nom, etape) {
    try {
      return etape();
    } catch (error) {
      try { debug("init · erreur · " + nom + " · " + (error && error.message ? error.message : error)); } catch (e) { /* ignore */ }
      try { console.warn("KeKun init " + nom, error); } catch (e) { /* ignore */ }
    }
  }

  function boot() {
    /* La version s'affiche tout de suite, même si une étape plus loin échoue. */
    etapeInit("version", peindreVersion);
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
        !window.Defi || typeof window.Defi.duJour !== "function" ||
        !Stockage || typeof Stockage.lireSession !== "function" ||
        !window.Kekun || !window.Kekun.ecrans || !window.Kekun.ecrans.accueil || !window.Kekun.ecrans.fin ||
        !window.Kekun.modes || !window.Kekun.modes.commun || !window.Kekun.modes.solo ||
        !window.Kekun.reseau || !window.Kekun.reseau.amisUi || !window.Kekun.reseau.salles ||
        !window.Kekun.reseau.rejoindre || !window.Kekun.reseau.defiAmi || !window.Kekun.reseau.vote ||
        !window.Kekun.validation || !window.Kekun.validation.categorie || !window.Kekun.validation.lettre ||
        !window.Kekun.validation.base || !window.Kekun.validation.accepter ||
        !window.Kekun.ecouteTour || !window.Kekun.ecouteTour.tour || !window.Kekun.ecouteTour.parole ||
        !window.Kekun.ecouteTour.tesla || !window.Kekun.ecouteTour.chrome || !window.Kekun.ecouteTour.relances) {
      var bootError = $("boot-error");
      bootError.hidden = false;
      bootError.textContent = "Un fichier du jeu n'a pas chargé. Vérifie que les fichiers sont au complet.";
      return;
    }
    brancherEcrans();
    brancherReseau();
    brancherValidation();
    brancherEcoute();
    try {
      var reglageTraces = Stockage.lireTracesCompletes();
      if (reglageTraces === "0") tracesCompletes = false;
    } catch (error) {}
    try {
      traceSession = Stockage.lireSessionTraces();
      if (!traceSession) {
        traceSession = String(Date.now()).slice(-6) + Math.random().toString(36).slice(2, 6);
        Stockage.ecrireSessionTraces(traceSession);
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
    codeAmiEnAttente = Stockage.lireAmiCode();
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
    explicationDite = Stockage.explicationDite();
    if (window.Memoire) {
      nameStore = window.Memoire.openLocal();
      var stored = nameStore.read();
      var n;
      for (n = 0; n < stored.length; n++) window.Noms.rememberName(stored[n]);
      if (stored.length) debug("noms ajoutés rechargés · " + stored.length);
    }
    try {
      claudiaPref = Stockage.claudiaParle();
    } catch (error) { claudiaPref = true; }
    if ($("claudia-parle")) {
      $("claudia-parle").checked = claudiaPref;
      $("claudia-parle").addEventListener("change", function () {
        claudiaPref = $("claudia-parle").checked;
        Stockage.ecrireClaudiaParle(claudiaPref);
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
    portraitSound = Stockage.claudiaSon();
    if ($("claudia-son")) {
      $("claudia-son").checked = portraitSound;
      $("claudia-son").addEventListener("change", function () {
        portraitSound = $("claudia-son").checked;
        Stockage.ecrireClaudiaSon(portraitSound);
      });
    }
    try {
      musiqueActive = Stockage.souvenirMusique(window.Musique);
    } catch (error) { musiqueActive = true; }
    if ($("sens-inverse")) {
      var sensSauve = "";
      sensSauve = Stockage.lireSensInverse();
      $("sens-inverse").checked = sensSauve === "1";
    }
    if ($("vote-passagers-opt")) {
      var voteSauve = "";
      voteSauve = Stockage.lireVote(window.Vote);
      $("vote-passagers-opt").checked = window.Vote.souvenir(voteSauve);
    }
    if ($("musique-fond")) {
      $("musique-fond").checked = musiqueActive;
      $("musique-fond").addEventListener("change", function () {
        musiqueActive = !!$("musique-fond").checked;
        Stockage.ecrireMusique(window.Musique, musiqueActive);
        if (musiqueActive) unlockAudio();
        planMusique("interrupteur");
      });
    }
    function peindreSelecteurTheme() {
      var en = langUi() === "en";
      if ($("menu-theme-label")) $("menu-theme-label").textContent = en ? "Theme" : "Thème";
      if ($("btn-theme-hockey")) {
        $("btn-theme-hockey").textContent = "Hockey";
        var isH = themeActif === "hockey";
        $("btn-theme-hockey").setAttribute("aria-pressed", isH ? "true" : "false");
        $("btn-theme-hockey").classList.toggle("lang-on", isH);
      }
      if ($("btn-theme-classique")) {
        $("btn-theme-classique").textContent = en ? "Classic" : "Classique";
        var isC = themeActif === "classique";
        $("btn-theme-classique").setAttribute("aria-pressed", isC ? "true" : "false");
        $("btn-theme-classique").classList.toggle("lang-on", isC);
      }
    }
    function choisirTheme(id, parUtilisateur) {
      if (!window.Themes) return;
      var precedent = themeActif;
      themeActif = window.Themes.appliquer(id);
      if (parUtilisateur) {
        try { localStorage.setItem(window.Themes.CLE, themeActif); } catch (error) {}
      }
      peindreSelecteurTheme();
      if (parUtilisateur && precedent !== themeActif) {
        var framePortrait = $("portrait");
        var absent = !!(framePortrait && framePortrait.classList.contains("is-away"));
        if (absent && window.Kekun.ecouteTour && window.Kekun.ecouteTour.parole) {
          window.Kekun.ecouteTour.parole.montrerPortraitFixe();
          framePortrait.classList.add("is-away");
        } else {
          playPortraitClip("idle", false, null);
        }
      }
      if (parUtilisateur && precedent !== themeActif && musiqueActive && (sessionMusique || setup || (game && game.started))) {
        couperMusique();
        unlockAudio();
        planMusique("interrupteur");
      }
    }
    (function initTheme() {
      var sauve = "";
      if (window.Themes) {
        try { sauve = localStorage.getItem(window.Themes.CLE) || ""; } catch (error) {}
        choisirTheme(window.Themes.souvenir(sauve), false);
      }
      if ($("btn-theme-hockey")) $("btn-theme-hockey").addEventListener("click", function () { choisirTheme("hockey", true); });
      if ($("btn-theme-classique")) $("btn-theme-classique").addEventListener("click", function () { choisirTheme("classique", true); });
    })();
    etapeInit("portrait", function () { playPortraitClip("idle", false, null); });
    etapeInit("milieu", noterMilieu);
    etapeInit("salon", bootRoom);
    etapeInit("musique", function () { planMusique("chargement"); });
    etapeInit("hors ligne", enregistrerHorsLigne);
    etapeInit("version", peindreVersion);
    etapeInit("bandeau de version", function () {
      if ($("bandeau-version")) {
        $("bandeau-version").addEventListener("click", function () {
          rechargerNouvelleVersion(versionEnLigneVue || lireGardeRecharge());
        });
      }
    });
    etapeInit("vérification de version", verifierVersionEnLigne);
    etapeInit("panne du relais", function () { if (panneRelais) panneRelais.noterHorsLigne(navigator); });
  }

  function applyLang(code, fromUser) {
    if (fromUser) langPinned = true;
    if (!fromUser && langPinned && roomRole === "guest") return;
    if (window.Phrases) window.Phrases.setLang(code === "en" ? "en" : "fr");
    Stockage.ecrireLangue(window.Phrases ? window.Phrases.lang() : "fr");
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
    saved = Stockage.lireLangue();
    var code = saved === "en" || saved === "fr" ? saved : (window.Phrases ? window.Phrases.detect(navigator.language || "") : "fr");
    applyLang(code, false);
  }

  function applyChrome() {
    window.Kekun.ecrans.menus.applyChrome();
    var en = langUi() === "en";
    if ($("menu-theme-label")) $("menu-theme-label").textContent = en ? "Theme" : "Thème";
    if ($("btn-theme-classique")) $("btn-theme-classique").textContent = en ? "Classic" : "Classique";
  }

  function publishRoom() {
    return window.Kekun.reseau.rejoindre.publishRoom();
  }

  function renderRoom() {
    return window.Kekun.reseau.rejoindre.renderRoom();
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
    if (window.Themes && typeof window.Themes.reglageNiveau === "function") {
      window.Themes.reglageNiveau(niveau);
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
    return window.Kekun.reseau.rejoindre.hostReceive(message);
  }

  function invitePhones() {
    return window.Kekun.reseau.rejoindre.invitePhones();
  }

  function openHost(code) {
    return window.Kekun.reseau.rejoindre.openHost(code);
  }

  function guestOwnsTurn() {
    return window.Kekun.reseau.rejoindre.guestOwnsTurn();
  }

  function applyGuestSnapshot(message) {
    return window.Kekun.reseau.rejoindre.applyGuestSnapshot(message);
  }

  function submitGuestJoin(event) {
    return window.Kekun.reseau.rejoindre.submitGuestJoin(event);
  }

  function joinGuest(code, name) {
    return window.Kekun.reseau.rejoindre.joinGuest(code, name);
  }

  function showGuestJoin(code) {
    return window.Kekun.reseau.rejoindre.showGuestJoin(code);
  }

  function bootRoom() {
    return window.Kekun.reseau.rejoindre.bootRoom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

/* Banc Tesla : sonde micro et jeu des noms.
   Tout reste dans l'appareil. Aucun fetch, aucun traceur. */
(function () {
  "use strict";

  var JOURNAL_KEY = "banc-tesla-journal-v1";
  var GAME_KEY = "banc-tesla-jeu-v1";
  var TAB_KEY = "banc-tesla-onglet";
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
    history: []
  };

  var speechVoice = null;
  var speechRec = null;
  var speechListening = false;
  var speakToken = 0;
  var enroll = {
    active: false,
    phase: "",
    count: 0,
    index: 0,
    names: [],
    pendingName: ""
  };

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
    lines.push("Banc Tesla — rapport");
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
    if (enroll.active) cancelEnroll();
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

  function selectedMode() {
    var inputs = document.querySelectorAll('input[name="mode"]');
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].checked) return inputs[i].value;
    }
    return null;
  }

  function applyMode(mode) {
    game.mode = mode;
    var inputs = document.querySelectorAll('input[name="mode"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].checked = inputs[i].value === mode;
    }
  }

  function setModesDisabled(disabled) {
    var inputs = document.querySelectorAll('input[name="mode"]');
    for (var i = 0; i < inputs.length; i++) inputs[i].disabled = disabled;
  }

  function setSetupMsg(text) {
    var node = $("setup-msg");
    node.textContent = text || "";
    node.className = "msg" + (text ? " bad" : "");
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

  function updateTitle() {
    var jeu = $("tab-jeu").getAttribute("aria-selected") === "true";
    if (!jeu) return;
    if (game.started && game.required) document.title = "Lettre " + game.required + " — jeu des noms";
    else if (game.started) document.title = "Première manche — jeu des noms";
    else document.title = "Banc Tesla — jeu des noms";
  }

  function renderPlayers() {
    var list = $("player-list");
    clearNode(list);
    if (!game.players.length) {
      addText(list, "p", "empty", "Personne pour l'instant. Ajoute au moins un nom.");
      return;
    }
    for (var i = 0; i < game.players.length; i++) {
      (function (player) {
        var chip = document.createElement("div");
        chip.className = "chip";
        addText(chip, "span", "", player.name);
        if (!game.started) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "icon-btn";
          btn.setAttribute("aria-label", "Retirer " + player.name);
          btn.textContent = "×";
          btn.addEventListener("click", function () { removePlayer(player.id); });
          chip.appendChild(btn);
        }
        list.appendChild(chip);
      })(game.players[i]);
    }
  }

  function renderScores() {
    var list = $("score-list");
    clearNode(list);
    if (!game.players.length) {
      addText(list, "li", "empty", "Ajoute des joueurs pour voir le pointage.");
      return;
    }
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
      addText(li, "span", "", player.name);
      var label = window.Noms.formatPoints(points);
      if (leaders === 1 && points === best && best > 0) label += " · en tête";
      addText(li, "strong", "", label);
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
    for (var i = 0; i < game.history.length; i++) {
      var item = game.history[i];
      var li = document.createElement("li");
      addText(li, "p", "who", item.playerName || "");
      addText(li, "p", "what", item.name || "");
      var detail = window.Noms.formatPoints(item.points || 0);
      if (item.occurrence > 1) detail += " · " + item.occurrence + "e fois";
      if (item.kind === "mononyme") detail += " · dernière lettre de " + (item.source || "") + " → " + (item.letter || "");
      else detail += " · " + (item.source || "") + " → " + (item.letter || "");
      addText(li, "p", "detail", detail);
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
  }

  function renderTurn() {
    $("mode-label").textContent = "Mode " + modeTitle(game.mode);
    if (!game.started || !game.players.length) {
      updateTitle();
      return;
    }
    var player = game.players[game.turn];
    var following = game.players[(game.turn + 1) % game.players.length];
    $("turn-name").textContent = player ? player.name : "—";
    if (game.players.length < 2) $("next-name").textContent = "Un seul joueur : le tour reste ici.";
    else $("next-name").textContent = following ? "Ensuite : " + following.name : "";
    if (!game.required) {
      $("letter").textContent = "—";
      $("letter-caption").textContent = "Première manche";
      $("letter-why").textContent = "N'importe quel prénom. La lettre du suivant viendra de ce nom.";
    } else {
      $("letter").textContent = game.required;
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
    var started = !!game.started;
    $("setup").hidden = started;
    $("play").hidden = !started;
    setModesDisabled(started);
    $("player-name").disabled = started || enroll.active;
    $("btn-add-player").disabled = started || enroll.active;
    $("btn-enroll").disabled = enroll.active;
    $("btn-enroll").textContent = enroll.active ? "Inscription en cours" : "Inscrire les joueurs à voix haute";
    $("solo-hint").hidden = game.players.length !== 1;
    $("btn-start-game").disabled = game.players.length < 1 || !selectedMode();
    renderPlayers();
    renderScores();
    renderHistory();
    renderTurn();
    renderEnroll();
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
        occurrence: typeof item.occurrence === "number" ? item.occurrence : 1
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
    for (var i = 0; i < data.players.length && players.length < 12; i++) {
      var item = data.players[i];
      if (!item || typeof item.name !== "string") continue;
      var name = item.name.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!name || !window.Noms.normalizeName(name)) continue;
      var id = typeof item.id === "number" ? item.id : players.length + 1;
      if (seen[id]) continue;
      seen[id] = 1;
      if (id > maxId) maxId = id;
      players.push({ id: id, name: name });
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
    if (!game.started) {
      game.history = [];
      game.counts = {};
      game.scores = {};
      game.required = null;
      game.last = null;
      game.turn = 0;
    }
  }

  function addPlayer(event) {
    event.preventDefault();
    if (game.started) return;
    var input = $("player-name");
    var name = input.value.replace(/\s+/g, " ").trim();
    if (!name) {
      setSetupMsg("Écris un nom de joueur.");
      return;
    }
    if (!window.Noms.normalizeName(name)) {
      setSetupMsg("Utilise des lettres pour le nom du joueur.");
      return;
    }
    if (game.players.length >= 12) {
      setSetupMsg("Douze joueurs, c'est le maximum.");
      return;
    }
    var key = window.Noms.normalizeName(name);
    for (var i = 0; i < game.players.length; i++) {
      if (window.Noms.normalizeName(game.players[i].name) === key) {
        setSetupMsg("Ce joueur est déjà dans la liste.");
        return;
      }
    }
    game.players.push({ id: game.nextId++, name: name.slice(0, 40) });
    input.value = "";
    setSetupMsg("");
    saveGame();
    renderGame();
    input.focus();
  }

  function removePlayer(id) {
    if (game.started) return;
    var next = [];
    for (var i = 0; i < game.players.length; i++) {
      if (game.players[i].id !== id) next.push(game.players[i]);
    }
    game.players = next;
    setSetupMsg("");
    saveGame();
    renderGame();
  }

  function startGame() {
    var mode = selectedMode();
    if (game.players.length < 1) {
      setSetupMsg("Ajoute au moins un joueur.");
      return;
    }
    if (!mode) {
      setSetupMsg("Choisis un mode de répétition avant de commencer.");
      return;
    }
    game.mode = mode;
    game.started = true;
    game.turn = 0;
    game.required = null;
    game.last = null;
    game.counts = {};
    game.history = [];
    game.scores = {};
    for (var i = 0; i < game.players.length; i++) game.scores[game.players[i].id] = 0;
    setSetupMsg("");
    setGameMsg("", "");
    saveGame();
    renderGame();
    $("celebrity").value = "";
    showTranscript("", false);
    announceTurn();
  }

  function firstToken(name) {
    var tokens = window.Noms.tokenize(name);
    return tokens.length ? tokens[0] : name;
  }

  function submitCelebrity(event) {
    event.preventDefault();
    if (!game.started || !game.players.length) return;
    var raw = $("celebrity").value.replace(/\s+/g, " ").trim();
    hush();
    commitCelebrity(raw, true);
  }

  function commitCelebrity(raw, fromKeyboard) {
    if (!game.started || !game.players.length) return;
    if (!raw) {
      setGameMsg("Écris un nom complet. Par exemple : Céline Dion.", "bad");
      speak("Écris ou dis un nom complet.", function () {
        if (!fromKeyboard) listenTurn();
      });
      return;
    }
    var cleaned = window.Noms.extractSpokenName(raw) || raw;
    var info = window.Noms.chainInfo(cleaned);
    var initial = window.Noms.firstNameLetter(cleaned);
    if (!info || !initial) {
      setGameMsg("Je ne trouve pas de lettre dans ce nom. Essaie Marc Messier.", "bad");
      $("celebrity").value = raw;
      speak("Je ne trouve pas de lettre dans ce nom.", function () {
        if (!fromKeyboard) listenTurn();
      });
      return;
    }
    if (game.required && !window.Noms.firstNameMatches(cleaned, game.required)) {
      var mismatch = "Pas cette fois. Le prénom doit commencer par " + game.required +
        ". « " + firstToken(cleaned) + " » commence par " + initial + ".";
      setGameMsg(mismatch, "bad");
      $("celebrity").value = cleaned;
      showTranscript(cleaned, false);
      speak(mismatch, function () {
        if (!fromKeyboard) listenTurn();
      });
      return;
    }
    var key = window.Noms.normalizeName(cleaned);
    var occurrence = (game.counts[key] || 0) + 1;
    var points = window.Noms.pointsForOccurrence(game.mode, occurrence);
    if (points === null) {
      setGameMsg("Mode de jeu inconnu. Recommence la partie.", "bad");
      return;
    }
    var player = game.players[game.turn];
    game.counts[key] = occurrence;
    game.scores[player.id] = (game.scores[player.id] || 0) + points;
    game.history.push({
      playerId: player.id,
      playerName: player.name,
      name: cleaned,
      letter: info.letter,
      kind: info.kind,
      source: info.source,
      points: points,
      occurrence: occurrence
    });
    game.required = info.letter;
    game.last = { letter: info.letter, kind: info.kind, source: info.source };
    game.turn = (game.turn + 1) % game.players.length;
    var bridge = info.kind === "mononyme"
      ? "Nom d'un seul mot : dernière lettre de « " + info.source + " », donc " + info.letter + "."
      : "« " + info.source + " » donne " + info.letter + " pour le prochain prénom.";
    var extra = "";
    if (occurrence > 1) {
      if (game.mode === "strict") extra = " Déjà joué : 0 point en mode strict.";
      else if (game.mode === "degressif") extra = " Répétition : " + window.Noms.formatPoints(points) + ".";
      else extra = " Répétition comptée, mode libre.";
    }
    var message = player.name + " marque " + window.Noms.formatPoints(points) + ". " + bridge + extra;
    setGameMsg(message, points > 0 ? "ok" : "bad");
    $("celebrity").value = "";
    showTranscript(cleaned, false);
    saveGame();
    renderGame();
    speak(message, function () {
      if (!game.started) return;
      announceTurn();
    });
  }

  function onReset() {
    var btn = $("btn-reset");
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = "Confirmer la remise à zéro";
      resetTimer = setTimeout(function () {
        resetArmed = false;
        btn.textContent = "Recommencer la partie";
      }, 3500);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    btn.textContent = "Recommencer la partie";
    game.started = false;
    game.turn = 0;
    game.required = null;
    game.last = null;
    game.counts = {};
    game.history = [];
    game.scores = {};
    setGameMsg("", "");
    showTranscript("", false);
    saveGame();
    renderGame();
    hush();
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
    if (lang === "fr-ca") score += 100;
    else if (lang.indexOf("fr-ca") === 0) score += 90;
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
    var node = $("speech-status");
    if (!node) return;
    var hasRec = caps.speechRecognitionKind && caps.speechRecognitionKind !== "absent" && caps.speechRecognitionKind !== "attente";
    var hasTts = !!caps.speechSynthesis;
    if ($("btn-enroll")) $("btn-enroll").hidden = !hasRec;
    if ($("btn-listen")) $("btn-listen").hidden = !hasRec;
    if ($("btn-replay")) $("btn-replay").hidden = !hasTts;
    if (!hasRec && !hasTts) {
      node.textContent = "Ce navigateur n'a ni synthèse ni reconnaissance vocale. On joue au clavier.";
    } else if (!hasRec) {
      node.textContent = "La reconnaissance vocale n'est pas disponible dans ce navigateur. Les noms se tapent. La synthèse annonce quand même les tours.";
    } else {
      var voiceBit = caps.voiceName ? " Voix : " + caps.voiceName + " (" + caps.voiceLang + ")." : "";
      node.textContent = speechEngineNote() + voiceBit;
    }
  }

  function speechErrorText(code) {
    if (code === "not-allowed" || code === "service-not-allowed") {
      return "Micro de reconnaissance bloqué. Autorise-le, ou tape le nom.";
    }
    if (code === "network") {
      return "La reconnaissance de ce navigateur a besoin du réseau. Tape le nom, ou réessaie.";
    }
    if (code === "audio-capture") {
      return "Aucun micro pour la reconnaissance. Tape le nom.";
    }
    if (code === "language-not-supported") {
      return "Le français canadien n'est pas offert par la reconnaissance. Tape le nom.";
    }
    return "Reconnaissance interrompue (" + code + "). Réessaie, ou tape le nom.";
  }

  function showTranscript(text, interim) {
    var node = enroll.active ? $("enroll-transcript") : $("live-transcript");
    if (!node) return;
    node.textContent = text || "";
    node.className = "transcript" + (interim ? " interim" : "");
  }

  function setHearStatus(text) {
    showTranscript(text, false);
  }

  function logHeard(purpose, text) {
    var bit = String(text || "").replace(/\s+/g, " ").trim();
    if (bit.length > 90) bit = bit.slice(0, 87) + "…";
    log("ENTENDU " + purpose + " · " + bit);
  }

  function stopListening() {
    var rec = speechRec;
    speechRec = null;
    speechListening = false;
    if (!rec) return;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.stop();
    } catch (error) {}
  }

  function hush() {
    speakToken += 1;
    stopListening();
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (error) {}
    }
  }

  function pauseProbeForSpeech() {
    if (!(mic.running || mic.pending || mic.stream)) return;
    finishStop("Micro du test mis en pause : la reconnaissance vocale prend le micro.");
    mic.stopRequested = true;
  }

  function speak(text, done) {
    var token = ++speakToken;
    function finish() {
      if (token !== speakToken || finish.done) return;
      finish.done = true;
      if (done) done();
    }
    if (!text || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") {
      finish();
      return;
    }
    try { window.speechSynthesis.cancel(); } catch (error) {}
    var utter;
    try {
      utter = new SpeechSynthesisUtterance(text);
    } catch (error) {
      finish();
      return;
    }
    utter.lang = "fr-CA";
    utter.rate = 0.96;
    if (speechVoice) utter.voice = speechVoice;
    utter.onend = finish;
    utter.onerror = finish;
    var budget = Math.min(14000, 1600 + String(text).length * 90);
    setTimeout(finish, budget);
    setTimeout(function () {
      if (token !== speakToken) return;
      try { window.speechSynthesis.speak(utter); } catch (error) { finish(); }
    }, 50);
  }

  function listen(purpose, onFinal) {
    stopListening();
    var Ctor = RecognitionCtor();
    if (!Ctor) return false;
    pauseProbeForSpeech();
    var rec;
    try {
      rec = new Ctor();
    } catch (error) {
      log("RECONNAISSANCE constructeur " + (error.message || error));
      setHearStatus("La reconnaissance n'a pas démarré.");
      return false;
    }
    rec.lang = "fr-CA";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    speechRec = rec;
    speechListening = true;
    showTranscript("J'écoute…", true);
    rec.onresult = function (event) {
      var interim = "";
      var finalText = "";
      var i, bit;
      for (i = 0; i < event.results.length; i++) {
        bit = event.results[i][0] ? event.results[i][0].transcript : "";
        if (event.results[i].isFinal) finalText += bit;
        else interim += bit;
      }
      if (finalText) {
        logHeard(purpose, finalText);
        showTranscript(finalText, false);
        onFinal(String(finalText).trim());
      } else {
        showTranscript(interim, true);
      }
    };
    rec.onerror = function (event) {
      var code = event && event.error ? event.error : "inconnu";
      if (code === "aborted") return;
      if (code === "no-speech") {
        setHearStatus("Je n'ai rien entendu. Réessaie, ou tape.");
        return;
      }
      log("RECONNAISSANCE erreur " + code);
      setHearStatus(speechErrorText(code));
    };
    rec.onend = function () {
      if (speechRec !== rec) return;
      speechListening = false;
      speechRec = null;
    };
    try {
      rec.start();
      return true;
    } catch (error) {
      speechRec = null;
      speechListening = false;
      log("RECONNAISSANCE start " + (error.message || error));
      setHearStatus("La reconnaissance n'a pas démarré. Tape le nom.");
      return false;
    }
  }

  function turnPrompt() {
    var player = game.players[game.turn];
    if (!player) return "";
    if (!game.required) return "À toi, " + player.name + ". Dis un nom complet.";
    return "À toi, " + player.name + ", un prénom qui commence par " + game.required + ".";
  }

  function listenTurn() {
    if (!game.started || !RecognitionCtor()) return;
    listen("tour", onTurnHeard);
  }

  function onTurnHeard(heard) {
    if (!game.started) return;
    var name = window.Noms.extractSpokenName(heard);
    if (!name) {
      setGameMsg("Je n'ai pas saisi de nom. Réessaie, ou corrige au clavier.", "bad");
      speak("Je n'ai pas saisi de nom.", function () { listenTurn(); });
      return;
    }
    $("celebrity").value = name;
    showTranscript(name, false);
    commitCelebrity(name, false);
  }

  function announceTurn() {
    if (!game.started) return;
    var prompt = turnPrompt();
    speak(prompt, function () {
      if (!game.started) return;
      if (RecognitionCtor()) listenTurn();
    });
  }

  function replayQuestion() {
    if (!game.started) return;
    stopListening();
    speak(turnPrompt());
  }

  function renderEnroll() {
    var panel = $("enroll-panel");
    if (!panel) return;
    panel.hidden = !enroll.active;
    var confirm = enroll.phase === "confirm-count" || enroll.phase === "confirm-name";
    $("btn-enroll-yes").hidden = !enroll.active || !confirm;
    $("btn-enroll-no").hidden = !enroll.active || !confirm;
    if (!enroll.active) return;
    if (typeof panel.scrollIntoView === "function") panel.scrollIntoView({ block: "center" });
    if (enroll.phase === "ask-count") {
      $("enroll-title").textContent = "Combien de joueurs?";
      $("enroll-heard").textContent = "…";
    } else if (enroll.phase === "confirm-count") {
      $("enroll-title").textContent = "C'est bon?";
      $("enroll-heard").textContent = enroll.count + " joueurs";
    } else if (enroll.phase === "ask-name") {
      $("enroll-title").textContent = "Joueur " + (enroll.index + 1) + ", quel est ton nom?";
      $("enroll-heard").textContent = "…";
    } else if (enroll.phase === "confirm-name") {
      $("enroll-title").textContent = "Bienvenue";
      $("enroll-heard").textContent = enroll.pendingName || "…";
    }
  }

  function askCount() {
    enroll.phase = "ask-count";
    renderEnroll();
    speak("Combien de joueurs?", function () {
      if (enroll.active && enroll.phase === "ask-count") listen("nombre", onCountHeard);
    });
  }

  function onCountHeard(heard) {
    if (!enroll.active) return;
    var n = window.Noms.parseSpokenCount(heard);
    if (!n) {
      setHearStatus("Je n'ai pas compris le nombre. Dis par exemple : trois.");
      speak("Je n'ai pas compris. Combien de joueurs?", function () {
        if (enroll.active && enroll.phase === "ask-count") listen("nombre", onCountHeard);
      });
      return;
    }
    enroll.count = n;
    confirmCount();
  }

  function confirmCount() {
    enroll.phase = "confirm-count";
    renderEnroll();
    var said = window.Noms.numberWord(enroll.count);
    said = said.charAt(0).toUpperCase() + said.slice(1);
    speak(said + " joueurs. C'est bon?", function () {
      if (enroll.active && enroll.phase === "confirm-count") listen("confirm", onCountConfirm);
    });
  }

  function onCountConfirm(heard) {
    if (!enroll.active) return;
    var polarity = window.Noms.spokenPolarity(heard);
    var corrected = window.Noms.parseSpokenCount(heard);
    if (polarity === "non") {
      if (corrected && window.Noms.tokenize(heard).length > 1) {
        enroll.count = corrected;
        confirmCount();
        return;
      }
      askCount();
      return;
    }
    if (polarity === "oui") {
      enroll.names = [];
      enroll.index = 0;
      askPlayerName();
      return;
    }
    if (corrected) {
      enroll.count = corrected;
      confirmCount();
      return;
    }
    speak("Dis oui, ou non pour recommencer.", function () {
      if (enroll.active && enroll.phase === "confirm-count") listen("confirm", onCountConfirm);
    });
  }

  function askPlayerName() {
    enroll.phase = "ask-name";
    enroll.pendingName = "";
    renderEnroll();
    var prompt = "Joueur " + window.Noms.numberWord(enroll.index + 1) + ", quel est ton nom?";
    speak(prompt, function () {
      if (enroll.active && enroll.phase === "ask-name") listen("joueur", onPlayerHeard);
    });
  }

  function onPlayerHeard(heard) {
    if (!enroll.active) return;
    var name = window.Noms.extractSpokenName(heard);
    if (!name || !window.Noms.normalizeName(name)) {
      setHearStatus("Je n'ai pas saisi le nom.");
      speak("Je n'ai pas saisi le nom. Joueur " + window.Noms.numberWord(enroll.index + 1) + ", quel est ton nom?", function () {
        if (enroll.active && enroll.phase === "ask-name") listen("joueur", onPlayerHeard);
      });
      return;
    }
    enroll.pendingName = name.slice(0, 40);
    confirmPlayer();
  }

  function confirmPlayer() {
    enroll.phase = "confirm-name";
    renderEnroll();
    speak("Bienvenue " + enroll.pendingName + ". C'est bon?", function () {
      if (enroll.active && enroll.phase === "confirm-name") listen("confirm", onPlayerConfirm);
    });
  }

  function onPlayerConfirm(heard) {
    if (!enroll.active) return;
    var polarity = window.Noms.spokenPolarity(heard);
    var renamed = window.Noms.extractSpokenName(heard);
    if (polarity === "non") {
      var renamedFirst = renamed ? window.Noms.normalizeName(window.Noms.tokenize(renamed)[0] || "") : "";
      if (renamed && renamedFirst && renamedFirst !== "non" && window.Noms.tokenize(heard).length > 1) {
        enroll.pendingName = renamed.slice(0, 40);
        confirmPlayer();
        return;
      }
      askPlayerName();
      return;
    }
    if (polarity === "oui") {
      acceptPlayer();
      return;
    }
    if (renamed && window.Noms.normalizeName(renamed)) {
      enroll.pendingName = renamed.slice(0, 40);
      confirmPlayer();
      return;
    }
    speak("Dis oui, ou non pour recommencer.", function () {
      if (enroll.active && enroll.phase === "confirm-name") listen("confirm", onPlayerConfirm);
    });
  }

  function acceptPlayer() {
    var key = window.Noms.normalizeName(enroll.pendingName);
    var i;
    for (i = 0; i < enroll.names.length; i++) {
      if (window.Noms.normalizeName(enroll.names[i]) === key) {
        speak("Ce nom est déjà pris. Joueur " + window.Noms.numberWord(enroll.index + 1) + ", quel est ton nom?", function () {
          enroll.phase = "ask-name";
          renderEnroll();
          if (enroll.active) listen("joueur", onPlayerHeard);
        });
        return;
      }
    }
    enroll.names.push(enroll.pendingName);
    enroll.index += 1;
    if (enroll.index < enroll.count) askPlayerName();
    else finishEnroll();
  }

  function finishEnroll() {
    stopListening();
    enroll.active = false;
    game.players = [];
    var i;
    for (i = 0; i < enroll.names.length; i++) {
      game.players.push({ id: game.nextId++, name: enroll.names[i] });
    }
    renderEnroll();
    startGame();
  }

  function beginEnroll() {
    if (!RecognitionCtor()) {
      setSetupMsg("Ce navigateur n'a pas la reconnaissance vocale. Ajoute les joueurs au clavier.");
      renderSpeechStatus();
      return;
    }
    if (!selectedMode()) {
      setSetupMsg("Choisis un mode de répétition avant l'inscription vocale.");
      return;
    }
    enroll.active = true;
    enroll.phase = "ask-count";
    enroll.count = 0;
    enroll.index = 0;
    enroll.names = [];
    enroll.pendingName = "";
    setSetupMsg("");
    renderGame();
    askCount();
  }

  function enrollYes() {
    if (!enroll.active) return;
    hush();
    if (enroll.phase === "confirm-count") {
      enroll.names = [];
      enroll.index = 0;
      askPlayerName();
      return;
    }
    if (enroll.phase === "confirm-name") acceptPlayer();
  }

  function enrollNo() {
    if (!enroll.active) return;
    hush();
    if (enroll.phase === "confirm-count") askCount();
    else if (enroll.phase === "confirm-name") askPlayerName();
  }

  function replayEnroll() {
    if (!enroll.active) return;
    hush();
    if (enroll.phase === "confirm-count") confirmCount();
    else if (enroll.phase === "ask-name") askPlayerName();
    else if (enroll.phase === "confirm-name") confirmPlayer();
    else askCount();
  }

  function cancelEnroll() {
    enroll.active = false;
    hush();
    showTranscript("", false);
    renderGame();
  }

  function selectTab(name) {
    if (name !== "micro" && name !== "jeu") name = "micro";
    var tabs = document.querySelectorAll('[role="tab"]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-tab") === name;
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      tabs[i].tabIndex = on ? 0 : -1;
    }
    $("panel-micro").hidden = name !== "micro";
    $("panel-jeu").hidden = name !== "jeu";
    writeStore(TAB_KEY, name);
    if (name === "micro") document.title = "Banc Tesla — test micro";
    else updateTitle();
  }

  function bindPageLife() {
    document.addEventListener("visibilitychange", function () {
      log("VISIBILITÉ " + document.visibilityState);
    });
    document.addEventListener("freeze", function () {
      log("PAGE freeze");
    });
    document.addEventListener("resume", function () {
      log("PAGE resume");
    });
    window.addEventListener("pagehide", function (event) {
      stopListening();
      log("PAGE pagehide persisted=" + (event.persisted ? "oui" : "non"));
    });
    window.addEventListener("pageshow", function (event) {
      log("PAGE pageshow persisted=" + (event.persisted ? "oui" : "non"));
    });
  }

  function bindEvents() {
    $("tab-micro").addEventListener("click", function () { selectTab("micro"); });
    $("tab-jeu").addEventListener("click", function () { selectTab("jeu"); });
    document.querySelector('[role="tablist"]').addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
      var current = document.querySelector('[role="tab"][aria-selected="true"]').getAttribute("data-tab");
      var names = ["micro", "jeu"];
      var index = current === "jeu" ? 1 : 0;
      var next = index;
      if (event.key === "ArrowRight") next = (index + 1) % names.length;
      if (event.key === "ArrowLeft") next = (index - 1 + names.length) % names.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = names.length - 1;
      event.preventDefault();
      selectTab(names[next]);
      document.querySelector('[data-tab="' + names[next] + '"]').focus();
    });
    $("btn-start-mic").addEventListener("click", startMic);
    $("btn-stop-mic").addEventListener("click", stopMic);
    var marks = document.querySelectorAll("[data-mark]");
    for (var i = 0; i < marks.length; i++) {
      marks[i].addEventListener("click", function () {
        setMark(this.getAttribute("data-mark"));
      });
    }
    $("btn-copy").addEventListener("click", copyReport);
    $("btn-clear-log").addEventListener("click", onClearLog);
    $("report-details").addEventListener("toggle", function () {
      if ($("report-details").open) $("report-full").value = buildReport();
    });
    $("player-form").addEventListener("submit", addPlayer);
    $("btn-start-game").addEventListener("click", startGame);
    $("game-form").addEventListener("submit", submitCelebrity);
    $("btn-reset").addEventListener("click", onReset);
    $("btn-enroll").addEventListener("click", beginEnroll);
    $("btn-enroll-yes").addEventListener("click", enrollYes);
    $("btn-enroll-no").addEventListener("click", enrollNo);
    $("btn-enroll-retry").addEventListener("click", replayEnroll);
    $("btn-enroll-cancel").addEventListener("click", cancelEnroll);
    $("btn-listen").addEventListener("click", announceTurn);
    $("btn-replay").addEventListener("click", replayQuestion);
    $("celebrity").addEventListener("focus", function () {
      if (speechListening) stopListening();
    });
    var modes = document.querySelectorAll('input[name="mode"]');
    for (var m = 0; m < modes.length; m++) {
      modes[m].addEventListener("change", function () {
        if (game.started) return;
        game.mode = selectedMode();
        setSetupMsg("");
        saveGame();
        renderGame();
      });
    }
  }

  function boot() {
    if (!window.Noms || typeof window.Noms.chainLetter !== "function") {
      var bootError = $("boot-error");
      bootError.hidden = false;
      bootError.textContent = "js/noms.js n'a pas chargé. Vérifie que les fichiers sont au complet.";
      return;
    }
    var ids = [
      "tab-micro", "tab-jeu", "panel-micro", "panel-jeu", "insecure-banner", "secure-value",
      "api-value", "perm-value", "perm-query-value", "error-value", "device-value", "ctx-value",
      "meter-bar", "meter-label", "piste-badge", "last-line", "mark-park", "mark-drive", "mark-move",
      "last-mark", "btn-start-mic", "btn-stop-mic", "short-code", "btn-copy", "copy-status",
      "report-details", "report-full", "log", "log-count", "btn-clear-log", "caps", "bench-note",
      "player-form", "player-name", "player-list", "setup-msg", "btn-start-game", "btn-add-player",
      "setup", "play", "mode-label", "turn-name", "next-name", "letter-caption", "letter", "letter-why",
      "game-form", "celebrity", "game-msg", "score-list", "history", "btn-reset", "solo-hint",
      "speech-status", "btn-enroll", "enroll-panel", "enroll-title", "enroll-heard",
      "enroll-transcript", "btn-enroll-yes", "btn-enroll-no", "btn-enroll-retry",
      "btn-enroll-cancel", "live-transcript", "btn-listen", "btn-replay"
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
    bindEvents();
    bindPageLife();
    renderLog();
    renderMarks();
    renderGame();
    renderMic();
    var savedTab = readStore(TAB_KEY);
    selectTab(savedTab === "jeu" || savedTab === "micro" ? savedTab : "micro");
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
    renderSpeechStatus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

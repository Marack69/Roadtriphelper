#!/usr/bin/env node
/* Banc B16 « Vrai ou faux nom » : fiabilité de la validation locale.
   Mode par défaut : Essentiel (cibles déjà tenues).
   Mode strict : node tools/banc-validation.js [chemin] [graine] strict
   Hors ligne : fetch/http/https/net sont bloqués ; aucune URL n'est appelée.
   Usage : node tools/banc-validation.js [chemin/du/depot] [graine] [strict]
   Défaut : racine du dépôt, graine 20261226, mode Essentiel.
   N'écrit rien dans le dépôt. BANC_SORTIE=/tmp/banc écrit resultats.json et resultats.csv. */
"use strict";
const path = require("path");
const fs = require("fs");

// --- Blocage réseau ---
let tentativesReseau = 0;
function bloque() { tentativesReseau++; throw new Error("réseau interdit dans le banc"); }
globalThis.fetch = bloque;
for (const m of ["http", "https", "net", "tls", "dns", "dgram"]) {
  const mod = require(m);
  for (const k of ["request", "get", "connect", "createConnection", "lookup", "resolve"]) {
    if (typeof mod[k] === "function") { try { mod[k] = bloque; } catch (e) {} }
  }
}

const ARGS = process.argv.slice(2).filter((a) => a !== "strict" && a !== "--strict");
const MODE_STRICT = process.argv.indexOf("strict") !== -1 || process.argv.indexOf("--strict") !== -1 || process.env.BANC_MODE === "strict";
const REPO = path.resolve(ARGS[0] || path.join(__dirname, ".."));
const OUT = process.env.BANC_SORTIE ? path.resolve(process.env.BANC_SORTIE) : "";
const Noms = require(path.join(REPO, "js/noms.js"));
require(path.join(REPO, "js/voix.js"));
const Voix = globalThis.Voix;
const Sons = require(path.join(REPO, "js/sons.js"));
const liste = JSON.parse(fs.readFileSync(path.join(REPO, "data/celebrites.json"), "utf8"));
const index = Sons.preparer(liste, { Noms: Noms, Voix: Voix });

// --- Générateur pseudo-aléatoire déterministe ---
let graine = ARGS[1] ? Number(ARGS[1]) : 20261226;
if (!graine) graine = 20261226;
function rnd() { graine |= 0; graine = (graine + 0x6D2B79F5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function choix(a) { return a[Math.floor(rnd() * a.length)]; }
function melanger(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const plier = (s) => Voix.plier(s);
const sansAccents = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Ensemble des formes réelles (noms + alias), pliées.
const reels = new Set();
const reelsSansEspaces = new Set();
for (const e of liste) {
  for (const f of [e.nom].concat(e.alias || [])) {
    const p = plier(f);
    if (p) { reels.add(p); reelsSansEspaces.add(p.replace(/ /g, "")); }
  }
}
const estReel = (s) => reels.has(plier(s)) || reelsSansEspaces.has(plier(s).replace(/ /g, ""));

// --- Appel de la validation locale ---
async function juger(phrase) {
  const vide = Sons.estVide(phrase, { Noms: Noms, Voix: Voix, lettre: "" });
  const mode = MODE_STRICT ? "strict" : "essentiel";
  const d = MODE_STRICT
    ? await Sons.resoudreStrict({ index: index, phrase: phrase, lettre: "", counts: {}, Noms: Noms, Voix: Voix, langue: "fr" })
    : await Sons.resoudre({ index: index, phrase: phrase, lettre: "", counts: {}, mode: "essentiel", Noms: Noms, Voix: Voix, langue: "fr" });
  const t = MODE_STRICT
    ? { candidats: d.nom ? [{ nom: d.nom, score: 1 }] : [] }
    : Sons.chercher(index, phrase, { Noms: Noms, Voix: Voix, lettre: "" });
  const top = t.candidats[0];
  return {
    accepte: !vide && d.action === "accepter",
    vide: vide,
    raison: vide ? "pas un nom" : d.raison,
    nom: d.action === "accepter" ? d.nom : "",
    score: d.score, marge: d.marge, reseau: !!d.reseau,
    candidat: top ? top.nom : "",
    candidats: t.candidats.map((c) => c.nom + ":" + c.score),
    mode: mode
  };
}

async function estVraiStrict(nom) {
  const d = await Sons.resoudreStrict({ index: index, phrase: nom, lettre: "", counts: {}, Noms: Noms, Voix: Voix, langue: "fr" });
  return d.action === "accepter";
}

// --- Formes des vrais noms ---
function fauteAccent(nom) {
  const chars = Array.from(nom);
  const idx = [];
  chars.forEach((c, i) => { if (/[À-ÿ]/.test(c) && sansAccents(c) !== c) idx.push(i); });
  if (idx.length) {
    const i = choix(idx);
    const base = sansAccents(chars[i]).toLowerCase();
    const variantes = { e: ["è", "ê", "ë"], a: ["à", "â", "ä"], i: ["î", "ï", "í"], o: ["ô", "ö", "ó"], u: ["ù", "û", "ü"], c: ["c"], n: ["ñ"] }[base] || [];
    const autres = variantes.filter((v) => v.toLowerCase() !== chars[i].toLowerCase());
    if (autres.length) { let v = choix(autres); if (chars[i] !== chars[i].toLowerCase()) v = v.toUpperCase(); chars[i] = v; return chars.join(""); }
    chars[i] = sansAccents(chars[i]); // ç, ñ : on retire la cédille
    return chars.join("");
  }
  // Pas d'accent : on en ajoute un à tort sur une voyelle.
  const voy = [];
  chars.forEach((c, i) => { if (/[aeiou]/i.test(c)) voy.push(i); });
  if (!voy.length) return null;
  const i = choix(voy);
  const ajout = { a: "á", e: "é", i: "í", o: "ó", u: "ú" }[chars[i].toLowerCase()];
  chars[i] = chars[i] === chars[i].toLowerCase() ? ajout : ajout.toUpperCase();
  return chars.join("");
}

const REGLES_VOIX = [
  [/ph/i, "f"], [/th/i, "t"], [/ck/i, "k"], [/qu/i, "k"], [/eau/i, "o"], [/au/i, "o"],
  [/ai/i, "é"], [/ei/i, "é"], [/ou/i, "u"], [/y/i, "i"], [/ch/i, "sh"], [/sh/i, "ch"],
  [/c(?=[eiyé])/i, "s"], [/s(?=[aeiouy])/i, "z"], [/w/i, "v"], [/k/i, "c"],
  [/([bcdfglmnprst])\1/i, "$1"], [/([^s\s])s\b/i, "$1"], [/e\b/i, ""], [/\b(h)/i, ""],
  [/ll/i, "y"], [/tion\b/i, "sion"], [/ez\b/i, "é"], [/er\b/i, "é"]
];
function fauteVoix(nom) {
  const regles = melanger(REGLES_VOIX);
  for (const [re, rep] of regles) {
    if (re.test(nom)) {
      const out = nom.replace(re, rep).replace(/\s+/g, " ").trim();
      if (out && plier(out) !== plier(nom)) return out;
      if (out && out !== nom) return out;
    }
  }
  // Repli : voyelle doublée ou lettre finale muette ajoutée
  const m = nom.match(/[aeioué]/i);
  if (m) return nom.replace(m[0], m[0] + m[0]);
  return nom + "e";
}
function inverser(nom) {
  const t = nom.split(/\s+/);
  if (t.length < 2) return null;
  return t.slice(1).concat([t[0]]).join(" ");
}

// --- Faux noms ---
const PARTICULES = new Set(["de", "du", "des", "la", "le", "les", "van", "von", "di", "da", "dos", "das", "del", "jr", "sr", "ii", "iii", "ier"]);
function decouperNom(nom) {
  const t = nom.split(/\s+/);
  if (t.length < 2) return null;
  if (!/^[\p{L}'’-]+$/u.test(t[0])) return null;
  let fin = t.length - 1;
  while (fin > 0 && PARTICULES.has(plier(t[fin]))) fin--;
  const famille = t.slice(fin).join(" ");
  if (/\d/.test(nom) || /^(ier|er|jr|sr|ii|iii)$/i.test(plier(t[t.length - 1]))) return null;
  return { prenom: t[0], famille: famille };
}

function alterationLettre(nom) {
  const lettres = "abcdefghijklmnopqrstuvwxyz";
  const chars = Array.from(sansAccents(nom));
  const positions = [];
  chars.forEach((c, i) => { if (/[a-z]/i.test(c) && i > 0) positions.push(i); });
  const essais = melanger(positions);
  for (const i of essais) {
    const ops = melanger(["sub", "del", "ins", "swap"]);
    for (const op of ops) {
      const c = chars.slice();
      if (op === "sub") { const l = choix(lettres.split("").filter((x) => x !== c[i].toLowerCase())); c[i] = c[i] === c[i].toLowerCase() ? l : l.toUpperCase(); }
      else if (op === "del") { if (c[i] === " ") continue; c.splice(i, 1); }
      else if (op === "ins") { const l = choix(lettres.split("")); c.splice(i, 0, l); }
      else if (op === "swap") { if (i + 1 >= c.length || c[i + 1] === " " || c[i] === " " || c[i] === c[i + 1]) continue; [c[i], c[i + 1]] = [c[i + 1], c[i]]; }
      const out = c.join("").replace(/\s+/g, " ").trim();
      if (out.split(" ").length !== nom.split(/\s+/).length) continue;
      if (!estReel(out) && plier(out) !== plier(nom)) return out;
    }
  }
  return null;
}

const PRENOMS_QC = ["Olivier", "Félix", "William", "Thomas", "Nathan", "Samuel", "Gabriel", "Jacob", "Alexis", "Antoine", "Mathis", "Xavier", "Loïc", "Émile", "Tristan", "Ludovic", "Maxime", "Simon", "Julien", "Mathieu", "Rosalie", "Léa", "Florence", "Béatrice", "Camille", "Noémie", "Laurence", "Maude", "Ariane", "Océane", "Juliette", "Marianne", "Justine", "Audrey", "Catherine", "Stéphanie", "Geneviève", "Isabelle", "Mélanie", "Karine", "Sylvain", "Martin", "Patrick", "Steve", "Éric", "Annie", "Josée", "Manon", "Chantal", "Luc"];
const NOMS_QC = ["Tremblay", "Gagnon", "Roy", "Côté", "Bouchard", "Gauthier", "Morin", "Lavoie", "Fortin", "Gagné", "Ouellet", "Pelletier", "Bélanger", "Lévesque", "Bergeron", "Leblanc", "Paquette", "Girard", "Simard", "Boucher", "Caron", "Beaulieu", "Cloutier", "Dubé", "Poirier", "Fournier", "Lapointe", "Leclerc", "Lefebvre", "Poulin", "Nadeau", "Thériault", "Grenier", "Perron", "Martel", "Bédard", "Landry", "Couture", "Desjardins", "Turcotte", "Lachance", "Dupuis", "Allard", "Houle", "Veilleux", "Charron", "Bilodeau", "Lessard", "Deschênes", "Proulx", "Martin", "Bernard", "Dubois", "Durand", "Moreau", "Laurent", "Michel", "Roux", "Fournier", "Mercier"];

async function main() {
  const resultats = { depot: REPO, graine: graine, mode: MODE_STRICT ? "strict" : "essentiel", commit: null, liste: liste.length, index: index.items.length, seuils: { SEUIL: Sons.SEUIL, SEUIL_SURNOM: Sons.SEUIL_SURNOM, SEUIL_MONO: Sons.SEUIL_MONO, MARGE: Sons.MARGE } };

  // ===== Vrais noms =====
  const eligibles = liste.filter((e) => e.nom && e.nom.length <= 60 && /\p{L}/u.test(e.nom));
  const multi = melanger(eligibles.filter((e) => e.nom.trim().split(/\s+/).length >= 2));
  const mono = melanger(eligibles.filter((e) => e.nom.trim().split(/\s+/).length === 1));
  const vraisChoisis = multi.slice(0, 340).concat(mono.slice(0, 60));
  const vrais = [];
  for (const e of vraisChoisis) {
    const formes = { exact: e.nom, sans_accents: sansAccents(e.nom), faute_accent: fauteAccent(e.nom), transcription_vocale: fauteVoix(e.nom), inverse: inverser(e.nom) };
    for (const [type, forme] of Object.entries(formes)) {
      if (!forme) continue;
      const r = await juger(forme);
      const memeIdentite = r.accepte && (plier(r.nom) === plier(e.nom) || (e.alias || []).some((a) => plier(a) === plier(r.nom)));
      vrais.push({ source: e.nom, type: type, forme: forme, identique_exact: forme === e.nom, ...r, bonne_identite: memeIdentite });
    }
  }

  // ===== Faux noms =====
  const faux = [];
  const vusFaux = new Set();
  async function ajouterFaux(type, nom, detail) {
    const k = plier(nom);
    if (!k || vusFaux.has(k) || estReel(nom)) return false;
    if (MODE_STRICT && await estVraiStrict(nom)) return false;
    vusFaux.add(k);
    faux.push({ type: type, saisie: nom, detail: detail || "" });
    return true;
  }
  // 1. prénom d'une célébrité + nom d'une autre
  const decoupes = liste.map((e) => ({ nom: e.nom, d: decouperNom(e.nom) })).filter((x) => x.d);
  let essais = 0;
  while (faux.filter((f) => f.type === "prenom_nom_croises").length < 150 && essais < 20000) {
    essais++;
    const a = choix(decoupes), b = choix(decoupes);
    if (a.nom === b.nom) continue;
    if (plier(a.d.prenom) === plier(b.d.prenom)) continue;
    const nom = a.d.prenom + " " + b.d.famille;
    await ajouterFaux("prenom_nom_croises", nom, a.nom + " + " + b.nom);
  }
  // 2. altération d'une lettre d'un vrai nom
  const sourcesAlt = melanger(liste.filter((e) => e.nom.trim().split(/\s+/).length >= 2 && !/\d/.test(e.nom)));
  for (const e of sourcesAlt) {
    if (faux.filter((f) => f.type === "alteration_une_lettre").length >= 150) break;
    const alt = alterationLettre(e.nom);
    if (alt) await ajouterFaux("alteration_une_lettre", alt, e.nom);
  }
  // 3. noms québécois/français inventés
  const combos = melanger(PRENOMS_QC.flatMap((p) => NOMS_QC.map((n) => p + " " + n)));
  for (const c of combos) {
    if (faux.filter((f) => f.type === "quebecois_francais_invente").length >= 150) break;
    await ajouterFaux("quebecois_francais_invente", c, "");
  }
  for (const f of faux) Object.assign(f, await juger(f.saisie));

  // ===== Franco Leoni et voisins =====
  const cas = [];
  for (const p of ["Franco Leoni", "franco leoni", "Frank Leoni", "Sergio Leone", "François Legault"]) {
    const r = await juger(p);
    cas.push({ phrase: p, dans_liste: estReel(p), ...r });
  }

  // ===== Statistiques =====
  const pct = (a, b) => b ? Math.round((1000 * a) / b) / 10 : null;
  const statsVrais = {};
  for (const v of vrais) {
    const s = statsVrais[v.type] || (statsVrais[v.type] = { n: 0, refuses: 0, acceptes_autre_identite: 0, formes_identiques_exact: 0 });
    s.n++;
    if (!v.accepte) s.refuses++;
    else if (!v.bonne_identite) s.acceptes_autre_identite++;
    if (v.identique_exact) s.formes_identiques_exact++;
  }
  for (const s of Object.values(statsVrais)) { s.taux_faux_negatifs = pct(s.refuses, s.n); s.taux_erreur_identite = pct(s.acceptes_autre_identite, s.n); }
  const statsFaux = {};
  for (const f of faux) {
    const s = statsFaux[f.type] || (statsFaux[f.type] = { n: 0, acceptes: 0 });
    s.n++; if (f.accepte) s.acceptes++;
  }
  const totalFaux = faux.length, fpTotal = faux.filter((f) => f.accepte).length;
  for (const s of Object.values(statsFaux)) s.taux_faux_positifs = pct(s.acceptes, s.n);
  statsFaux.GLOBAL = { n: totalFaux, acceptes: fpTotal, taux_faux_positifs: pct(fpTotal, totalFaux) };
  const totalVrais = vrais.length, fnTotal = vrais.filter((v) => !v.accepte).length;

  resultats.tentatives_reseau = tentativesReseau;
  resultats.vrais_noms_sources = vraisChoisis.length;
  resultats.vrais = statsVrais;
  resultats.vrais_global = { n: totalVrais, refuses: fnTotal, taux_faux_negatifs: pct(fnTotal, totalVrais), acceptes_autre_identite: vrais.filter((v) => v.accepte && !v.bonne_identite).length };
  resultats.faux = statsFaux;
  resultats.cas_particuliers = cas;
  resultats.sous_5_pourcent = statsFaux.GLOBAL.taux_faux_positifs < 5;
  if (MODE_STRICT) {
    const exactFn = statsVrais.exact ? statsVrais.exact.taux_faux_negatifs : 100;
    const accFn = statsVrais.sans_accents ? statsVrais.sans_accents.taux_faux_negatifs : 100;
    const invFn = statsVrais.inverse ? statsVrais.inverse.taux_faux_negatifs : 100;
    resultats.cibles_strict = {
      faux_positifs_sous_2: statsFaux.GLOBAL.taux_faux_positifs < 2,
      exact_refuses_max_3: exactFn <= 3,
      sans_accents_refuses_max_3: accFn <= 3,
      inverses_refuses_max_3: invFn <= 3
    };
    resultats.cibles_strict.tenues = resultats.cibles_strict.faux_positifs_sous_2
      && resultats.cibles_strict.exact_refuses_max_3
      && resultats.cibles_strict.sans_accents_refuses_max_3
      && resultats.cibles_strict.inverses_refuses_max_3;
  }

  if (OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, "resultats.json"), JSON.stringify({ resume: resultats, vrais: vrais, faux: faux }, null, 1));
    const csv = ["classe,type,source,forme,accepte,raison,nom_accepte,candidat,score,marge,bonne_identite"];
    const q = (x) => '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"';
    for (const v of vrais) csv.push(["vrai", v.type, v.source, v.forme, v.accepte, v.raison, v.nom, v.candidat, v.score, v.marge, v.bonne_identite].map(q).join(","));
    for (const f of faux) csv.push(["faux", f.type, f.detail, f.saisie, f.accepte, f.raison, f.nom, f.candidat, f.score, f.marge, ""].map(q).join(","));
    fs.writeFileSync(path.join(OUT, "resultats.csv"), csv.join("\n") + "\n");
  }
  console.log(JSON.stringify(resultats, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });

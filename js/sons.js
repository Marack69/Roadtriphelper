/* Recherche par le son. Aucun DOM, aucun réseau.
   Les clés phonétiques sont calculées au chargement.
   Voix.retirerRemplissage et Noms.extractSpokenName préparent la phrase.
   Voix.phonetique et une clé Double Metaphone notent les candidats. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Sons = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var SEUIL = 0.82;
  var SEUIL_SURNOM = 0.74;
  var SEUIL_MONO = 0.93;
  var MARGE = 0.08;
  var SURNOM_FORT = 0.86;
  var DELAI_PRO = 3000;
  var LIMITE = 5;
  var PARTICULES = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, van: 1, von: 1, di: 1, da: 1, dos: 1, das: 1, ten: 1, ter: 1, jr: 1, sr: 1 };
  var PARTICULES_IDENT = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, van: 1, von: 1, di: 1, da: 1, dos: 1, das: 1, ten: 1, ter: 1 };

  function outilsDe(options) {
    options = options || {};
    var g = typeof globalThis !== "undefined" ? globalThis : {};
    return {
      Noms: options.Noms || g.Noms || null,
      Voix: options.Voix || g.Voix || null
    };
  }

  function arrondir(n) {
    return Math.round(n * 1000) / 1000;
  }

  function distance(a, b) {
    var s = String(a || "");
    var t = String(b || "");
    var n = s.length;
    var m = t.length;
    var prev = [];
    var cur = [];
    var i, j, cout;
    if (!n) return m;
    if (!m) return n;
    if (n < m) {
      var swap = s;
      s = t;
      t = swap;
      n = s.length;
      m = t.length;
    }
    for (j = 0; j <= m; j++) prev[j] = j;
    for (i = 1; i <= n; i++) {
      cur[0] = i;
      var min = i;
      for (j = 1; j <= m; j++) {
        cout = s.charAt(i - 1) === t.charAt(j - 1) ? 0 : 1;
        var val = prev[j] + 1;
        if (cur[j - 1] + 1 < val) val = cur[j - 1] + 1;
        if (prev[j - 1] + cout < val) val = prev[j - 1] + cout;
        cur[j] = val;
        if (val < min) min = val;
      }
      var tmp = prev;
      prev = cur;
      cur = tmp;
    }
    return prev[m];
  }

  function simTexte(a, b) {
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    if (a === b) return 1;
    var d = distance(a, b);
    return 1 - d / Math.max(a.length, b.length);
  }

  /* Double Metaphone, primaire et alternatif, tronqué à 6.
     Assez complet pour les noms propres anglais et français. */
  function doubleMetaphone(mot) {
    var s = String(mot || "").toUpperCase().replace(/[^A-Z]/g, "");
    var primary = "";
    var alternate = "";
    var i = 0;
    var len = s.length;
    function add(p, a) {
      var alt = a == null ? p : a;
      if (p && primary.length < 6) primary += p;
      if (alt && alternate.length < 6) alternate += alt;
    }
    function at(k) { return s.charAt(i + k); }
    function slice(n) { return s.slice(i, i + n); }
    function voyelle(ch) { return "AEIOUY".indexOf(ch) !== -1; }
    if (!s) return { primary: "", alternate: "" };
    if (slice(2) === "GN" || slice(2) === "KN" || slice(2) === "PN" || slice(2) === "AE" || slice(2) === "WR") i++;
    while (i < len && (primary.length < 6 || alternate.length < 6)) {
      var ch = at(0);
      if (voyelle(ch)) {
        if (i === 0) add("A");
        i++;
        continue;
      }
      if (ch === "B") {
        add("P");
        i += at(1) === "B" ? 2 : 1;
        continue;
      }
      if (ch === "C") {
        if (slice(2) === "CH") {
          add("X");
          i += 2;
          continue;
        }
        if (at(1) === "C" && i > 0) { i++; continue; }
        if ("EIY".indexOf(at(1)) !== -1) add("S");
        else add("K");
        i++;
        continue;
      }
      if (ch === "D") {
        if (slice(3) === "DGE" || slice(3) === "DGY" || slice(3) === "DGI") {
          add("J");
          i += 3;
          continue;
        }
        add("T");
        i += at(1) === "D" ? 2 : 1;
        continue;
      }
      if (ch === "F") {
        add("F");
        i += at(1) === "F" ? 2 : 1;
        continue;
      }
      if (ch === "G") {
        if (at(1) === "H") {
          if (i > 0 && !voyelle(at(2))) { i += 2; continue; }
          add("K");
          i += 2;
          continue;
        }
        if (at(1) === "N") { add("N"); i += 2; continue; }
        if ("EIY".indexOf(at(1)) !== -1) add("J", "K");
        else add("K");
        i += at(1) === "G" ? 2 : 1;
        continue;
      }
      if (ch === "H") {
        if (voyelle(at(1)) && (i === 0 || voyelle(at(-1)))) add("H");
        i++;
        continue;
      }
      if (ch === "J") { add("J"); i++; continue; }
      if (ch === "K") {
        if (at(1) !== "N") add("K");
        i += at(1) === "K" ? 2 : 1;
        continue;
      }
      if (ch === "L") { add("L"); i += at(1) === "L" ? 2 : 1; continue; }
      if (ch === "M") { add("M"); i += at(1) === "M" ? 2 : 1; continue; }
      if (ch === "N") { add("N"); i += at(1) === "N" ? 2 : 1; continue; }
      if (ch === "P") {
        if (at(1) === "H") { add("F"); i += 2; continue; }
        add("P");
        i += at(1) === "P" ? 2 : 1;
        continue;
      }
      if (ch === "Q") { add("K"); i++; continue; }
      if (ch === "R") { add("R"); i += at(1) === "R" ? 2 : 1; continue; }
      if (ch === "S") {
        if (slice(3) === "SCH") { add("X", "SK"); i += 3; continue; }
        if (slice(2) === "SH" || slice(3) === "SIO" || slice(3) === "SIA") { add("X"); i += 2; continue; }
        add("S");
        i += at(1) === "S" ? 2 : 1;
        continue;
      }
      if (ch === "T") {
        if (slice(3) === "TIA" || slice(4) === "TION" || slice(3) === "TCH") { add("X"); i += 3; continue; }
        if (slice(2) === "TH") { add("0", "T"); i += 2; continue; }
        add("T");
        i += at(1) === "T" ? 2 : 1;
        continue;
      }
      if (ch === "V") { add("F"); i++; continue; }
      if (ch === "W") {
        if (i === 0 && voyelle(at(1))) add("W", "A");
        else if (voyelle(at(1))) add("F");
        i++;
        continue;
      }
      if (ch === "X") { add("KS"); i++; continue; }
      if (ch === "Z") { add("S"); i++; continue; }
      i++;
    }
    return { primary: primary, alternate: alternate || primary };
  }

  function phonetiqueFr(mot, voix) {
    if (voix && voix.phonetique) {
      return String(voix.phonetique(mot) || "").replace(/\s+/g, "");
    }
    var m = String(mot || "");
    m = m.replace(/eau/g, "o").replace(/au/g, "o").replace(/oi/g, "wa");
    m = m.replace(/ph/g, "f").replace(/qu/g, "k").replace(/ch/g, "sh").replace(/gn/g, "n");
    m = m.replace(/ou/g, "u").replace(/ai/g, "e").replace(/ei/g, "e");
    m = m.replace(/c([ei])/g, "s$1").replace(/h/g, "");
    m = m.replace(/(.)\1+/g, "$1");
    if (m.length > 3 && m.charAt(m.length - 1) === "e") m = m.slice(0, -1);
    return m;
  }

  function plierNom(nom, voix) {
    /* ø, å, ł ne se déplient pas en NFD : sans ça « Bjørnson » devient deux jetons. */
    var brut = String(nom || "")
      .replace(/[øØ]/g, "o")
      .replace(/[åÅ]/g, "a")
      .replace(/[ðÐ]/g, "d")
      .replace(/[þÞ]/g, "th")
      .replace(/[łŁ]/g, "l")
      .replace(/ß/g, "ss");
    var text = voix && voix.plier ? voix.plier(brut) : brut.toLowerCase();
    return String(text || "").replace(/'/g, "").replace(/\s+/g, " ").trim();
  }

  var ROMAINS = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|xiii|xiv|xv|xvi)$/;

  function ajouterVar(out, x) {
    x = String(x || "");
    if (x && out.indexOf(x) === -1) out.push(x);
  }

  function substVoix(m) {
    m = m.replace(/ph/g, "f").replace(/th/g, "t");
    m = m.replace(/ck/g, "k").replace(/qu/g, "k");
    m = m.replace(/eaux/g, "o").replace(/eau/g, "o").replace(/au/g, "o");
    m = m.replace(/ai/g, "e").replace(/ei/g, "e").replace(/ay/g, "e").replace(/ey/g, "e");
    m = m.replace(/ou/g, "u");
    m = m.replace(/sch/g, "sh").replace(/ch/g, "sh");
    m = m.replace(/c(?=[eiy])/g, "s");
    m = m.replace(/w/g, "v");
    m = m.replace(/k/g, "c").replace(/q/g, "c");
    m = m.replace(/y/g, "i");
    m = m.replace(/tion$/g, "sion");
    m = m.replace(/ez$/g, "e");
    return m;
  }

  function finsVoix(out, x, base) {
    ajouterVar(out, x);
    if (/s$/.test(base) && x.length > 3 && x.charAt(x.length - 1) === "s") ajouterVar(out, x.slice(0, -1));
    if (/e$/.test(base) && x.length > 3 && x.charAt(x.length - 1) === "e") ajouterVar(out, x.slice(0, -1));
    if (/er$/.test(base) && x.length > 3 && /er$/.test(x)) {
      ajouterVar(out, x.slice(0, -1));
      ajouterVar(out, x.slice(0, -2) + "e");
    }
    if (/ez$/.test(base) && x.length > 3 && /ez$/.test(x)) ajouterVar(out, x.slice(0, -2) + "e");
  }

  /* Variantes d'un jeton déjà plié : homophones, lettres muettes,
     doubles, è/ai, c/k/qu. Pas une lettre arbitraire. */
  function variantesVoix(mot) {
    var base = String(mot || "");
    var out = [];
    var m, sansH, sansH0, llY, llI, dbl, dbl2, i, x, auO, eauO, sz, ck;
    ajouterVar(out, base);
    if (!base || ROMAINS.test(base) || /^\d+$/.test(base)) return out;
    if (base.length <= 2) {
      if (base.length === 2 && base.charAt(1) === "e") ajouterVar(out, base.charAt(0));
      if (base.indexOf("y") !== -1) ajouterVar(out, base.replace(/y/g, "i"));
      if (base.indexOf("i") !== -1) ajouterVar(out, base.replace(/i/g, "y"));
      if (base.indexOf("k") !== -1) ajouterVar(out, base.replace(/k/g, "c"));
      if (base.indexOf("c") !== -1) ajouterVar(out, base.replace(/c/g, "k"));
      return out;
    }
    m = substVoix(base);
    ajouterVar(out, m);
    sansH0 = base.replace(/h/g, "");
    ajouterVar(out, sansH0);
    ajouterVar(out, base.replace(/ll/g, "y"));
    ajouterVar(out, base.replace(/ll/g, "i"));
    ajouterVar(out, sansH0.replace(/ll/g, "y"));
    sansH = m.replace(/h/g, "");
    ajouterVar(out, sansH);
    eauO = base.replace(/eau/g, "o");
    ajouterVar(out, eauO);
    auO = base.replace(/au/g, "o");
    ajouterVar(out, auO);
    llY = sansH.replace(/ll/g, "y");
    ajouterVar(out, llY);
    llI = sansH.replace(/ll/g, "i");
    ajouterVar(out, llI);
    dbl = sansH.replace(/(.)\1+/g, "$1");
    ajouterVar(out, dbl);
    dbl2 = llI.replace(/(.)\1+/g, "$1");
    ajouterVar(out, dbl2);
    ajouterVar(out, base.replace(/(.)\1+/g, "$1"));
    sz = base.replace(/s(?=[aeiouy])/g, "z");
    ajouterVar(out, sz);
    ck = base.replace(/ck/g, "k");
    ajouterVar(out, ck);
    finsVoix(out, base, base);
    finsVoix(out, sansH0, base);
    finsVoix(out, sansH, base);
    finsVoix(out, llY, base);
    finsVoix(out, llI, base);
    finsVoix(out, dbl, base);
    finsVoix(out, dbl2, base);
    finsVoix(out, m, base);
    finsVoix(out, sz, base);
    for (i = 0; i < out.length; i++) {
      x = out[i];
      ajouterVar(out, x.replace(/([aeiou])s([aeiou])/g, "$1z$2"));
      ajouterVar(out, x.replace(/^s(?=[aeiouy])/, "z"));
      ajouterVar(out, x.replace(/s(?=[aeiouy])/g, "z"));
    }
    return out;
  }

  function jeton(mot, voix) {
    var n = String(mot || "");
    var dm = doubleMetaphone(n);
    return { n: n, dm: dm.primary, alt: dm.alternate, fr: phonetiqueFr(n, voix), voix: variantesVoix(n) };
  }

  function decouper(texte, voix) {
    var mots = String(texte || "").split(" ").filter(Boolean);
    var out = [];
    var i;
    for (i = 0; i < mots.length; i++) out.push(jeton(mots[i], voix));
    return out;
  }

  function famille(tokens) {
    var i;
    for (i = tokens.length - 1; i >= 0; i--) {
      if (!PARTICULES[tokens[i].n]) return tokens[i];
    }
    return tokens[tokens.length - 1];
  }

  function prenomTok(tokens) {
    var i;
    for (i = 0; i < tokens.length; i++) {
      if (!PARTICULES[tokens[i].n]) return tokens[i];
    }
    return tokens[0];
  }

  function voixDe(tok) {
    if (tok && tok.voix && tok.voix.length) return tok.voix;
    return variantesVoix(tok && tok.n);
  }

  function jetonsEgaux(a, b) {
    var va, vb;
    if (!a || !b || !a.n || !b.n) return false;
    if (a.n === b.n) return true;
    if (ROMAINS.test(a.n) || ROMAINS.test(b.n) || /^\d+$/.test(a.n) || /^\d+$/.test(b.n)) {
      if ((a.n === "ie" && b.n === "ier") || (a.n === "ier" && b.n === "ie")) return true;
      return false;
    }
    if ((a.n === "ie" && b.n === "ier") || (a.n === "ier" && b.n === "ie")) return true;
    /* Homophones : même forme après ph/f, ai/ay, k/c, etc. */
    if (a.n.length > 2 && b.n.length > 2 && substVoix(a.n) === substVoix(b.n)) return true;
    /* Sens unique : la saisie est une variante vocale du nom, ou l'inverse.
       On n'accepte plus deux fautes qui se rejoignent au milieu (Jamee / James). */
    va = voixDe(a);
    vb = voixDe(b);
    if (vb.indexOf(a.n) !== -1 || va.indexOf(b.n) !== -1) {
      /* Une lettre doublée en trop (Katte, Henrii) n'est pas une transcription :
         le banc vocal réduit les doubles, il ne les invente pas. */
      if (doubleAjoute(a.n, b.n)) return false;
      return true;
    }
    return false;
  }

  function doubleAjoute(plusLong, plusCourt) {
    var i, reduit, ch, firstVoy;
    if (!plusLong || !plusCourt || plusLong.length !== plusCourt.length + 1) return false;
    for (i = 1; i < plusLong.length; i++) {
      if (plusLong.charAt(i) !== plusLong.charAt(i - 1)) continue;
      reduit = plusLong.slice(0, i) + plusLong.slice(i + 1);
      if (reduit !== plusCourt) continue;
      ch = plusLong.charAt(i).toLowerCase();
      /* Le banc vocal, à défaut d'autre règle, double la première voyelle.
         Une consonne doublée en trop, ou une voyelle plus loin, reste une faute. */
      if ("aeiouy".indexOf(ch) === -1) return true;
      firstVoy = plusCourt.toLowerCase().search(/[aeiouy]/);
      if (firstVoy === -1) return true;
      if (i - 1 !== firstVoy && i !== firstVoy) return true;
      return false;
    }
    return false;
  }

  function copierToks(tokens) {
    return tokens.slice();
  }

  function inverserBouts(tokens) {
    var out = copierToks(tokens);
    var tmp;
    if (out.length < 2) return out;
    tmp = out[0];
    out[0] = out[out.length - 1];
    out[out.length - 1] = tmp;
    return out;
  }

  function renverserToks(tokens) {
    return tokens.slice().reverse();
  }

  function tournerGauche(tokens) {
    if (tokens.length < 2) return copierToks(tokens);
    return tokens.slice(1).concat([tokens[0]]);
  }

  function tournerDroite(tokens) {
    if (tokens.length < 2) return copierToks(tokens);
    return [tokens[tokens.length - 1]].concat(tokens.slice(0, -1));
  }

  function utilesToks(tokens) {
    var out = [];
    var i;
    for (i = 0; i < tokens.length; i++) {
      if (!PARTICULES_IDENT[tokens[i].n]) out.push(tokens[i]);
    }
    return out.length ? out : tokens;
  }

  function aParticule(tokens) {
    var i;
    for (i = 0; i < tokens.length; i++) {
      if (PARTICULES_IDENT[tokens[i].n]) return true;
    }
    return false;
  }

  function jointToks(tokens) {
    var i, out = [];
    for (i = 0; i < tokens.length; i++) out.push(tokens[i].n);
    return out.join(" ");
  }

  function tokensIdentite(phrase, options) {
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    var Voix = outils.Voix;
    var brut = String(phrase || "");
    var dit = Noms && Noms.nomDit ? (Noms.nomDit(brut) || brut) : brut;
    var extrait = Noms && Noms.extractSpokenName ? (Noms.extractSpokenName(brut) || "") : "";
    var pDit, pEx;
    if (!extrait) extrait = dit || brut;
    else if (dit) {
      /* « ben » est un tic de parole, mais aussi une particule de nom
         (Ben Affleck, Khalifa ben…). On le garde s'il ouvre un nom composé. */
      pDit = plierNom(dit, Voix).split(" ").filter(Boolean);
      pEx = plierNom(extrait, Voix).split(" ").filter(Boolean);
      if (pDit.length > pEx.length && /^(ben|ibn|bin|al)$/.test(pDit[0])) extrait = dit;
    }
    if (!extrait) extrait = brut;
    return decouper(plierNom(extrait, Voix), Voix);
  }

  function alignerToks(q, c) {
    var i;
    if (q.length !== c.length) return false;
    for (i = 0; i < q.length; i++) {
      if (!jetonsEgaux(q[i], c[i])) return false;
    }
    return true;
  }

  function alignerExact(q, c) {
    var i;
    if (q.length !== c.length) return false;
    for (i = 0; i < q.length; i++) {
      if (!q[i] || !c[i] || q[i].n !== c[i].n) return false;
    }
    return true;
  }

  function variantesOrdre(tokens) {
    var out = [tokens, inverserBouts(tokens), renverserToks(tokens), tournerGauche(tokens), tournerDroite(tokens)];
    var i, tour;
    if (tokens.length >= 3 && tokens.length <= 6) {
      tour = tokens;
      for (i = 0; i < tokens.length - 1; i++) {
        tour = tournerGauche(tour);
        out.push(tour);
      }
    }
    return out;
  }

  /* Identité Essentiel : le prénom et le nom doivent tous deux coller.
     L'ordre inversé (prénom/nom) est accepté. Un alias déjà listé aussi. */
  function identiteForme(q, forme) {
    var c = forme.tokens;
    var vars, i, exact, voix;
    if (!q.length || !c.length) return { ok: false, exact: false };
    if (q.length === 1 && c.length === 1) {
      exact = q[0].n === c[0].n;
      voix = jetonsEgaux(q[0], c[0]);
      return { ok: voix, exact: exact };
    }
    if (q.length === 1 || c.length === 1) return { ok: false, exact: false };
    vars = variantesOrdre(q);
    for (i = 0; i < vars.length; i++) {
      if (alignerExact(vars[i], c)) return { ok: true, exact: true };
    }
    for (i = 0; i < vars.length; i++) {
      if (alignerToks(vars[i], c)) return { ok: true, exact: false };
    }
    /* Particules omises seulement : « Ludwig Beethoven » pour Ludwig van Beethoven.
       Si la particule est dite, on ne fusionne pas avec l'entrée sans particule. */
    if (!aParticule(q) && aParticule(c)) {
      for (i = 0; i < vars.length; i++) {
        if (alignerExact(utilesToks(vars[i]), utilesToks(c))) return { ok: true, exact: true };
      }
      for (i = 0; i < vars.length; i++) {
        if (alignerToks(utilesToks(vars[i]), utilesToks(c))) return { ok: true, exact: false };
      }
    }
    return { ok: false, exact: false };
  }

  function identiteNomOfficiel(q, forme) {
    var c = forme.tokens;
    var vars, i;
    if (!q.length || !c.length) return false;
    if (q.length === 1 && c.length === 1) return jetonsEgaux(q[0], c[0]);
    if (q.length === 1 || c.length === 1) return false;
    vars = variantesOrdre(q);
    for (i = 0; i < vars.length; i++) {
      if (alignerExact(vars[i], c) || alignerToks(vars[i], c)) return true;
    }
    return false;
  }

  function tokenSim(a, b) {
    if (!a || !b || !a.n || !b.n) return 0;
    if (a.n === b.n) return 1;
    if (a.n.length <= 2 || b.n.length <= 2) return 0;
    var lit = simTexte(a.n, b.n);
    if (lit < 0) lit = 0;
    var memes = a.dm && a.dm === b.dm && a.dm.length >= 3 && Math.abs(a.n.length - b.n.length) <= 2;
    var pho = 0;
    if (memes && lit >= 0.72) pho = 0.97;
    else if (a.dm && b.dm && a.dm.length >= 3 && b.dm.length >= 3 && lit >= 0.5) pho = simTexte(a.dm, b.dm) * 0.9;
    var fr = a.fr && b.fr && lit >= 0.5 ? simTexte(a.fr, b.fr) : 0;
    if (fr * 0.95 > pho) pho = fr * 0.95;
    if (pho > lit + 0.2 && !(memes && lit >= 0.72)) pho = lit + 0.2;
    return Math.max(lit, pho);
  }

  function noter(q, forme) {
    var c = forme.tokens;
    var i, j, s, best;
    if (!q.length || !c.length) return { score: 0, surnom: 0, exact: false };
    if (q.length === forme.tokens.length) {
      var pareil = true;
      for (i = 0; i < q.length; i++) if (q[i].n !== c[i].n) pareil = false;
      if (pareil) return { score: 1, surnom: q.length > 1 ? 1 : 0, exact: true };
    }
    if (q.length === 1 && c.length === 1) {
      return { score: arrondir(tokenSim(q[0], c[0])), surnom: 0, exact: false };
    }
    if (q.length === 1) {
      var preSeul = tokenSim(q[0], c[0]);
      var surSeul = tokenSim(q[0], famille(c));
      var scoreFam = surSeul >= 0.95 ? surSeul : surSeul * 0.72;
      return { score: arrondir(Math.max(preSeul, scoreFam)), surnom: surSeul, exact: false };
    }
    if (c.length === 1) {
      /* Un seul mot (« Claude ») ne gagne pas contre un nom complet
         juste parce que le prénom sonne pareil. */
      var joint = q.map(function (t) { return t.n; }).join(" ");
      var plein = simTexte(joint, forme.joint);
      var bestTok = 0;
      for (i = 0; i < q.length; i++) {
        s = tokenSim(q[i], c[0]);
        if (s > bestTok) bestTok = s;
      }
      var scoreMono = Math.max(plein, bestTok * 0.45);
      if (plein < 0.6) scoreMono = Math.min(scoreMono, 0.6);
      return { score: arrondir(scoreMono), surnom: 0, exact: false };
    }
    var pre = tokenSim(q[0], c[0]);
    var sur = tokenSim(famille(q), famille(c));
    var sum = 0;
    for (i = 0; i < q.length; i++) {
      best = 0;
      for (j = 0; j < c.length; j++) {
        s = tokenSim(q[i], c[j]);
        if (s > best) best = s;
      }
      sum += best;
    }
    var moyen = sum / q.length;
    var plein = simTexte(q.map(function (t) { return t.n; }).join(" "), forme.joint);
    var score = pre * 0.2 + sur * 0.48 + moyen * 0.2 + plein * 0.12;
    if (sur >= SURNOM_FORT) {
      var plancher = 0.56 + sur * 0.3 + pre * 0.1;
      if (plancher > score) score = plancher;
    }
    if (pre >= 0.92 && sur >= 0.75) {
      var haut = 0.62 + pre * 0.2 + sur * 0.18;
      if (haut > score) score = haut;
    }
    /* Le début du nom de famille entendu dans le prénom mal coupé
       (« derny » dans « sigourney ») reste un signal faible : le nom
       de famille porte déjà le plancher. */
    if (score > 1) score = 1;
    return { score: arrondir(score), surnom: arrondir(sur), exact: false };
  }

  function lettreDe(nom, Noms) {
    if (Noms && Noms.firstNameLetter) return Noms.firstNameLetter(nom) || "";
    var mot = plierNom(nom, null).split(" ")[0] || "";
    var ch = mot.charAt(0).toUpperCase();
    return ch >= "A" && ch <= "Z" ? ch : "";
  }

  function formeDe(texte, voix) {
    var joint = plierNom(texte, voix);
    return { joint: joint, tokens: decouper(joint, voix) };
  }

  function pousser(table, cle, item) {
    if (!cle || cle.length < 2) return;
    var sec = table[cle];
    if (!sec) table[cle] = [item];
    else if (sec[sec.length - 1] !== item) sec.push(item);
  }

  function pousserMot(table, cle, item) {
    if (!cle) return;
    var sec = table[cle];
    if (!sec) table[cle] = [item];
    else if (sec[sec.length - 1] !== item) sec.push(item);
  }

  function ranger(item, parDm, parBide, parMot, parVoix) {
    var f, t, j, tok, v, p, fa, vp, vf, ip, iff;
    for (f = 0; f < item.formes.length; f++) {
      t = item.formes[f].tokens;
      for (j = 0; j < t.length; j++) {
        tok = t[j];
        pousserMot(parMot, tok.n, item);
        for (v = 0; v < (tok.voix || []).length; v++) pousserMot(parVoix, tok.voix[v], item);
        if (tok.n.length < 3) continue;
        pousser(parDm, tok.dm, item);
        if (tok.alt && tok.alt !== tok.dm) pousser(parDm, tok.alt, item);
        if (tok.n.length >= 4) pousser(parBide, tok.n.slice(0, 2), item);
      }
      if (t.length >= 2) {
        p = prenomTok(t);
        fa = famille(t);
        for (ip = 0; ip < voixDe(p).length; ip++) {
          vp = voixDe(p)[ip];
          for (iff = 0; iff < voixDe(fa).length; iff++) {
            vf = voixDe(fa)[iff];
            pousserMot(parVoix, vp + " " + vf, item);
            if (vp !== vf) pousserMot(parVoix, vf + " " + vp, item);
          }
        }
      }
    }
  }

  function preparer(liste, options) {
    var outils = outilsDe(options);
    var voix = outils.Voix;
    var Noms = outils.Noms;
    var items = [];
    var parLettre = {};
    var parDm = {};
    var parBide = {};
    var parMot = {};
    var parVoix = {};
    var vu = {};
    var i, j, entree, nom, cle, alias, formes, lettre, item, sec;
    liste = liste || [];
    if (Noms && typeof Noms.enregistrerAliasListe === "function") Noms.enregistrerAliasListe(liste);
    for (i = 0; i < liste.length; i++) {
      entree = liste[i] || {};
      nom = String(entree.nom || entree.n || "").replace(/\s+/g, " ").trim();
      if (!nom || nom.length > 60) continue;
      cle = Noms && Noms.normalizeName ? Noms.normalizeName(nom) : plierNom(nom, voix);
      if (!cle || vu[cle]) continue;
      vu[cle] = 1;
      formes = [formeDe(nom, voix)];
      alias = entree.alias || entree.a || [];
      if (!alias || !alias.length) alias = [];
      for (j = 0; j < alias.length && formes.length < 4; j++) {
        var autre = String(alias[j] || "").replace(/\s+/g, " ").trim();
        if (!autre || autre.length > 60) continue;
        var f = formeDe(autre, voix);
        if (!f.joint || f.joint === formes[0].joint) continue;
        formes.push(f);
      }
      if (!formes[0].tokens.length) continue;
      lettre = lettreDe(nom, Noms);
      item = {
        _id: items.length,
        nom: nom,
        desc: String(entree.desc || entree.d || "").replace(/\s+/g, " ").trim(),
        lettre: lettre,
        poids: typeof entree.p === "number" ? entree.p : 0,
        formes: formes
      };
      items.push(item);
      sec = parLettre[lettre];
      if (!sec) parLettre[lettre] = [item];
      else sec.push(item);
      ranger(item, parDm, parBide, parMot, parVoix);
    }
    return { items: items, parLettre: parLettre, parDm: parDm, parBide: parBide, parMot: parMot, parVoix: parVoix, Noms: Noms, Voix: voix };
  }

  function normaliser(phrase, options) {
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    var Voix = outils.Voix;
    var brut = String(phrase || "");
    var extrait = Noms && Noms.extractSpokenName ? (Noms.extractSpokenName(brut) || "") : "";
    if (!extrait && Noms && Noms.nomDit) extrait = Noms.nomDit(brut);
    if (!extrait) extrait = brut;
    var sans = Voix && Voix.retirerRemplissage ? Voix.retirerRemplissage(extrait) : plierNom(extrait, Voix);
    if (!sans && Voix && Voix.retirerRemplissage) sans = Voix.retirerRemplissage(brut);
    return String(sans || "").replace(/\s+/g, " ").trim();
  }

  function recuperable(phrase, options, Noms) {
    var lettre = options && options.lettre != null ? options.lettre : "";
    return !!(Noms && Noms.nomRecuperable && Noms.nomRecuperable(phrase, lettre));
  }

  function estVide(phrase, options) {
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    if (!String(phrase || "").trim()) return true;
    if (Noms && Noms.pasUnNom && Noms.pasUnNom(phrase) && !recuperable(phrase, options, Noms)) return true;
    var texte = normaliser(phrase, options);
    if (!texte) return true;
    if (Noms && Noms.pasUnNom && Noms.pasUnNom(texte) && !recuperable(phrase, options, Noms) && !recuperable(texte, options, Noms)) return true;
    return false;
  }

  function verser(bucket, vu, pool) {
    var i, item;
    if (!bucket) return;
    for (i = 0; i < bucket.length; i++) {
      item = bucket[i];
      if (vu[item._id]) continue;
      vu[item._id] = 1;
      pool.push(item);
    }
  }

  function bassin(index, q, cleLettre) {
    var pool = [];
    var vu = {};
    var i, j, tok, p, fa, ip, iff;
    if (!index) return pool;
    for (i = 0; i < q.length; i++) {
      tok = q[i];
      if (index.parMot) verser(index.parMot[tok.n], vu, pool);
      if (index.parVoix) {
        verser(index.parVoix[tok.n], vu, pool);
        for (j = 0; j < voixDe(tok).length; j++) verser(index.parVoix[voixDe(tok)[j]], vu, pool);
      }
      if (tok.n.length < 3) continue;
      if (index.parDm) {
        verser(index.parDm[tok.dm], vu, pool);
        if (tok.alt && tok.alt !== tok.dm) verser(index.parDm[tok.alt], vu, pool);
      }
      if (index.parBide && tok.n.length >= 4) verser(index.parBide[tok.n.slice(0, 2)], vu, pool);
    }
    if (q.length >= 2 && index.parVoix) {
      p = prenomTok(q);
      fa = famille(q);
      for (ip = 0; ip < voixDe(p).length; ip++) {
        for (iff = 0; iff < voixDe(fa).length; iff++) {
          verser(index.parVoix[voixDe(p)[ip] + " " + voixDe(fa)[iff]], vu, pool);
          verser(index.parVoix[voixDe(fa)[iff] + " " + voixDe(p)[ip]], vu, pool);
        }
      }
    }
    if (!cleLettre) return pool;
    var filtre = [];
    for (i = 0; i < pool.length; i++) {
      if (pool[i].lettre === cleLettre) filtre.push(pool[i]);
    }
    return filtre;
  }

  function chercher(index, phrase, options) {
    options = options || {};
    var outils = outilsDe(options);
    if (index && index.Noms && !options.Noms) options.Noms = index.Noms;
    if (index && index.Voix && !options.Voix) options.Voix = index.Voix;
    outils = outilsDe(options);
    if (estVide(phrase, options)) return { vide: true, normalise: "", candidats: [], tokens: 0 };
    var normalise = normaliser(phrase, outils);
    var q = decouper(normalise, outils.Voix);
    if (!q.length) return { vide: true, normalise: "", candidats: [], tokens: 0 };
    var qIdent = tokensIdentite(phrase, outils);
    if (!qIdent.length) qIdent = q;
    var Noms = outils.Noms;
    var lettre = options.lettre == null ? "" : String(options.lettre);
    var cleLettre = "";
    if (lettre) cleLettre = Noms && Noms.firstNameLetter ? (Noms.firstNameLetter(lettre) || lettre.toUpperCase()) : lettre.toUpperCase();
    var pool = bassin(index, q, cleLettre);
    var poolId = bassin(index, qIdent, cleLettre);
    var vuPool = {};
    var p;
    for (p = 0; p < pool.length; p++) vuPool[pool[p]._id] = 1;
    for (p = 0; p < poolId.length; p++) {
      if (!vuPool[poolId[p]._id]) {
        vuPool[poolId[p]._id] = 1;
        pool.push(poolId[p]);
      }
    }
    var counts = options.counts || null;
    var limite = typeof options.limite === "number" ? options.limite : LIMITE;
    if (limite < 3) limite = 3;
    if (limite > 5) limite = 5;
    var meilleurs = [];
    var i, k, item, note, meilleur, id, identite, exactId, officiel, nomJoint, qJoint, varsOff, vo;
    for (i = 0; i < pool.length; i++) {
      item = pool[i];
      if (lettre && Noms && Noms.firstNameMatches && !Noms.firstNameMatches(item.nom, lettre)) continue;
      if (counts && Noms && Noms.alreadySaid && Noms.alreadySaid(counts, item.nom)) continue;
      meilleur = { score: 0, surnom: 0, exact: false };
      identite = false;
      exactId = false;
      for (k = 0; k < item.formes.length; k++) {
        note = noter(q, item.formes[k]);
        if (note.score > meilleur.score) meilleur = note;
        id = identiteForme(qIdent, item.formes[k]);
        if (id.ok) identite = true;
        if (id.exact) exactId = true;
      }
      if (identite) {
        if (exactId) {
          meilleur = { score: 1, surnom: qIdent.length > 1 ? 1 : 0, exact: true };
        } else if (meilleur.score < 0.99) {
          meilleur = { score: 0.99, surnom: 1, exact: false };
        }
      }
      nomJoint = plierNom(item.nom, outils.Voix);
      qJoint = jointToks(qIdent);
      officiel = nomJoint === qJoint;
      if (!officiel) {
        varsOff = variantesOrdre(qIdent);
        for (vo = 0; vo < varsOff.length; vo++) {
          if (jointToks(varsOff[vo]) === nomJoint) officiel = true;
        }
      }
      /* Alias trompeur (Alexandre le Grand / « alexandre iii ») : le nom
         officiel passe devant, même si la saisie a une faute vocale. */
      if (!officiel && item.formes[0] && identiteNomOfficiel(qIdent, item.formes[0])) officiel = true;
      if (!identite && meilleur.score < 0.4) continue;
      meilleurs.push({
        nom: item.nom,
        desc: item.desc,
        score: meilleur.score,
        surnom: meilleur.surnom,
        exact: !!meilleur.exact,
        complet: identite,
        officiel: officiel,
        poids: item.poids
      });
    }
    meilleurs.sort(trier);
    return {
      vide: false,
      normalise: normalise,
      tokens: q.length,
      dit: String(phrase || ""),
      candidats: meilleurs.slice(0, limite)
    };
  }

  function trier(a, b) {
    if (!!b.complet !== !!a.complet) return a.complet ? -1 : 1;
    if (!!b.officiel !== !!a.officiel) return a.officiel ? -1 : 1;
    if (!!b.exact !== !!a.exact) return a.exact ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return (b.poids || 0) - (a.poids || 0);
  }

  function nomFamilleSeul(trouvaille) {
    if (!trouvaille || trouvaille.tokens !== 1) return null;
    var liste = trouvaille.candidats || [];
    var q = String(trouvaille.normalise || "").replace(/\s+/g, " ").trim();
    if (!q || !liste.length) return null;
    var i, item, toks, fam, sim, hits, mono;
    mono = false;
    hits = [];
    for (i = 0; i < liste.length; i++) {
      item = liste[i];
      toks = String(item.nom || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
      if (toks.length === 1 && plierNom(item.nom, null) === q) mono = true;
      if (toks.length < 2) continue;
      fam = toks[toks.length - 1];
      sim = simTexte(q, plierNom(fam, null));
      if (sim >= 0.95) hits.push({ item: item, sim: sim });
    }
    if (mono) return { action: "refuser", raison: "mononyme" };
    if (hits.length !== 1) return hits.length > 1 ? { action: "refuser", raison: "ambigu" } : null;
    return {
      action: "accepter",
      raison: "famille",
      nom: hits[0].item.nom,
      description: hits[0].item.desc || "",
      score: hits[0].sim,
      marge: hits[0].sim
    };
  }

  function jugerSouple(trouvaille) {
    if (!trouvaille || trouvaille.vide) return { action: "refuser", raison: "vide", score: 0, marge: 0, nom: "", description: "" };
    var liste = trouvaille.candidats || [];
    if (!liste.length) return { action: "refuser", raison: "aucun", score: 0, marge: 0, nom: "", description: "" };
    var topExact = liste[0];
    if (!(topExact && topExact.exact && topExact.score >= 0.99)) {
      var famille = nomFamilleSeul(trouvaille);
      if (famille && famille.action === "accepter") return famille;
      if (famille && famille.action === "refuser" && (famille.raison === "ambigu" || famille.raison === "mononyme")) {
        return { action: "refuser", raison: famille.raison, nom: "", description: "", score: liste[0].score, marge: 0 };
      }
    }
    var top = liste[0];
    var second = liste.length > 1 ? liste[1].score : 0;
    var marge = arrondir(top.score - second);
    var seuil = trouvaille.tokens < 2 ? SEUIL_MONO : (top.surnom >= SURNOM_FORT ? SEUIL_SURNOM : SEUIL);
    if (top.exact && top.score >= 0.99) seuil = 0.99;
    if (top.score + 1e-9 >= seuil && marge + 1e-9 >= (top.exact ? 0 : MARGE)) {
      return {
        action: "accepter",
        raison: "seuil",
        nom: top.nom,
        description: top.desc || "",
        score: top.score,
        marge: marge
      };
    }
    return {
      action: "refuser",
      raison: top.score + 1e-9 < seuil ? "seuil" : "marge",
      nom: "",
      description: "",
      score: top.score,
      marge: marge
    };
  }

  function mononymeAvecLa(trouvaille, top) {
    if (!trouvaille || !top || trouvaille.tokens !== 1) return false;
    var q = String(trouvaille.normalise || "").replace(/\s+/g, " ").trim();
    if (!q) return false;
    var nomTop = String(top.nom || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (nomTop.length !== 1) return false;
    if (plierNom(top.nom, null) !== q) return false;
    var ids = tokensIdentite(trouvaille.dit != null ? trouvaille.dit : "", outilsDe({}));
    if (ids.length < 2) return false;
    var autres = 0;
    var i;
    for (i = 0; i < ids.length; i++) {
      if (ids[i].n === q) continue;
      if (ids[i].n !== "la") return false;
      autres++;
    }
    return autres > 0;
  }

  function jugerEssentiel(trouvaille) {
    if (!trouvaille || trouvaille.vide) return { action: "refuser", raison: "vide", score: 0, marge: 0, nom: "", description: "" };
    var liste = trouvaille.candidats || [];
    if (!liste.length) return { action: "refuser", raison: "aucun", score: 0, marge: 0, nom: "", description: "" };
    var top = liste[0];
    var second = liste.length > 1 ? liste[1] : null;
    var marge = arrondir(top.score - (second ? second.score : 0));
    /* « la » est un tic de parole retiré pour le score, mais gardé pour
       l'identité : « la Shakira » donne un score exact sans identité.
       Un mononyme dit exactement, avec seulement « la » en plus, est accepté. */
    if (!top.complet && top.exact && mononymeAvecLa(trouvaille, top)) {
      return {
        action: "accepter",
        raison: "seuil",
        nom: top.nom,
        description: top.desc || "",
        score: top.score,
        marge: marge
      };
    }
    if (!top.complet) {
      var familleEssentiel = nomFamilleSeul(trouvaille);
      if (familleEssentiel && familleEssentiel.action === "accepter") return familleEssentiel;
      return {
        action: "refuser",
        raison: "identite",
        nom: "",
        description: "",
        score: top.score,
        marge: marge
      };
    }
    if (second && second.complet && !top.exact && marge + 1e-9 < MARGE) {
      /* Un alias d'une autre personne ne doit pas bloquer le nom officiel. */
      if (!(top.officiel && !second.officiel)) {
        var dit = String(trouvaille.normalise || "").replace(/\s+/g, "");
        var nomTop = plierNom(top.nom, outilsDe({}).Voix || (typeof globalThis !== "undefined" ? globalThis.Voix : null)).replace(/\s+/g, "");
        var nomSecond = plierNom(second.nom, outilsDe({}).Voix || (typeof globalThis !== "undefined" ? globalThis.Voix : null)).replace(/\s+/g, "");
        if (!nomTop) nomTop = String(top.nom || "").toLowerCase().replace(/\s+/g, "");
        if (!nomSecond) nomSecond = String(second.nom || "").toLowerCase().replace(/\s+/g, "");
        var procheTop = dit ? simTexte(dit, nomTop) : 0;
        var procheSecond = dit ? simTexte(dit, nomSecond) : 0;
        if (!(top.officiel && second.officiel && procheTop >= procheSecond + 0.03)) {
          return {
            action: "refuser",
            raison: "marge",
            nom: "",
            description: "",
            score: top.score,
            marge: marge
          };
        }
      }
    }
    return {
      action: "accepter",
      raison: "seuil",
      nom: top.nom,
      description: top.desc || "",
      score: top.score,
      marge: marge
    };
  }

  function cleNom(nom, Noms) {
    if (Noms && Noms.normalizeName) return Noms.normalizeName(nom);
    return plierNom(nom, null);
  }

  function retrouver(nom, candidats, Noms) {
    var cle = cleNom(nom, Noms);
    var i;
    if (!cle) return null;
    candidats = candidats || [];
    for (i = 0; i < candidats.length; i++) {
      if (cleNom(candidats[i].nom, Noms) === cle) return candidats[i];
    }
    return null;
  }

  function jugerPro(reponse, trouvaille, options) {
    options = options || {};
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    var Voix = outils.Voix;
    var data = reponse || {};
    var conf = typeof data.confiance === "number" ? data.confiance : 0;
    var dit = String(data.nom_officiel || "").replace(/\s+/g, " ").trim();
    var lettre = options.lettre || "";
    var counts = options.counts || null;
    var candidats = trouvaille && trouvaille.candidats ? trouvaille.candidats : [];
    var ditExtrait = Noms && Noms.extractSpokenName
      ? (Noms.extractSpokenName(options.phrase || "") || String(options.phrase || ""))
      : String(options.phrase || "");
    function lettreOk(nom) {
      if (!lettre || !Noms || !Noms.firstNameMatches) return true;
      if (Noms.firstNameMatches(nom, lettre)) return true;
      /* Nom dit dans la bonne lettre, officiel sous un autre prénom
         (« Drake » → « Aubrey Drake Graham ») : la lettre reste bonne. */
      return !!ditExtrait && Noms.firstNameMatches(ditExtrait, lettre);
    }
    function deja(nom) {
      return !!(counts && Noms && Noms.alreadySaid && Noms.alreadySaid(counts, nom));
    }
    function graphiesLettre() {
      var liste = [options.phrase || ""].concat(options.alternatives || []);
      var out = [];
      var vus = {};
      var i, texte, cle;
      for (i = 0; i < liste.length; i++) {
        texte = String(liste[i] && liste[i].transcript ? liste[i].transcript : liste[i] || "").replace(/\s+/g, " ").trim();
        if (!texte) continue;
        if (!lettreOk(texte)) continue;
        cle = texte.toLowerCase();
        if (vus[cle]) continue;
        vus[cle] = 1;
        out.push(texte);
      }
      return out;
    }
    function reprisePeuSur() {
      var phrase = String(options.phrase || "").replace(/\s+/g, " ").trim();
      var graphies, unique, connuUnique, i, nomCand;
      if (Noms && Noms.precedeDeHey && Noms.precedeDeHey(phrase)) return null;
      if (dit && lettreOk(dit) && !deja(dit)) {
        return { action: "accepter", raison: "lettre unique", nom: dit, description: String(data.description || "").trim(), confiance: conf };
      }
      graphies = graphiesLettre();
      if (graphies.length !== 1) return null;
      unique = graphies[0];
      connuUnique = retrouver(unique, candidats, Noms);
      if (connuUnique && lettreOk(connuUnique.nom) && !deja(connuUnique.nom)) {
        return { action: "accepter", raison: "lettre unique", nom: connuUnique.nom, description: connuUnique.desc || "", confiance: conf };
      }
      var topCand = candidats[0];
      nomCand = topCand && topCand.nom;
      if (!nomCand || !lettreOk(nomCand) || deja(nomCand)) return null;
      var famUnique = unique.toLowerCase().split(/\s+/).pop();
      var famCand = String(nomCand).toLowerCase().split(/\s+/).pop();
      if (simTexte(famUnique, famCand) < 0.66 && distance(famUnique, famCand) > 1) return null;
      return {
        action: "accepter",
        raison: "lettre unique",
        nom: nomCand,
        description: topCand.desc || "",
        confiance: conf
      };
    }
    if (!(conf >= 0.7) || !dit) {
      var reprise = reprisePeuSur();
      if (reprise) return reprise;
      return { action: "refuser", raison: "peu sûr", nom: "" };
    }
    var connu = retrouver(dit, candidats, Noms);
    var officiel = connu ? connu.nom : dit;
    if (!lettreOk(officiel)) return { action: "refuser", raison: "lettre", nom: officiel };
    if (deja(officiel)) return { action: "refuser", raison: "deja", nom: officiel };
    if (connu) {
      var description = String(data.description || "").replace(/\s+/g, " ").trim() || connu.desc || "";
      return { action: "accepter", raison: "candidat", nom: officiel, description: description, confiance: conf };
    }
    var decision = Voix && Voix.decisionGrok ? Voix.decisionGrok(data) : null;
    if (decision && decision.action === "accepter" && decision.nom) {
      if (!lettreOk(decision.nom)) return { action: "refuser", raison: "lettre", nom: decision.nom };
      if (deja(decision.nom)) return { action: "refuser", raison: "deja", nom: decision.nom };
      return {
        action: "accepter",
        raison: "grok",
        nom: decision.nom,
        description: decision.description || "",
        confiance: conf
      };
    }
    return { action: "refuser", raison: "inconnu", nom: "" };
  }

  function corpsValider(phrase, lettre, trouvaille, langue) {
    var liste = trouvaille && trouvaille.candidats ? trouvaille.candidats : [];
    var alternatives = [];
    var candidats = [];
    var i;
    for (i = 0; i < liste.length && candidats.length < 5; i++) {
      candidats.push({ nom: liste[i].nom, description: liste[i].desc || "" });
      if (alternatives.length < 4) alternatives.push(liste[i].nom);
    }
    return {
      nom: String(phrase || "").replace(/\s+/g, " ").trim(),
      lettre: String(lettre || ""),
      langue: langue === "en" ? "en" : "fr",
      alternatives: alternatives,
      /* Le relais actuel ignore ce champ et ne transmet que alternatives.
         Le prompt proposé est décrit dans la demande de fusion. */
      candidats: candidats
    };
  }

  function avecDelai(promise, ms) {
    return new Promise(function (resolve, reject) {
      var fini = false;
      var timer = setTimeout(function () {
        if (fini) return;
        fini = true;
        reject({ erreur: "timeout" });
      }, ms);
      Promise.resolve(promise).then(function (value) {
        if (fini) return;
        fini = true;
        clearTimeout(timer);
        resolve(value);
      }, function (error) {
        if (fini) return;
        fini = true;
        clearTimeout(timer);
        reject(error || { erreur: "erreur" });
      });
    });
  }

  /* Validation STRICTE : nom ou alias exact, après pliage
     accents/casse/ponctuation, ou ordre inversé prénom/nom.
     Aucune tolérance phonétique, aucune lettre changée. */
  function plierStrict(texte, voix) {
    var brut = String(texte || "");
    if (voix && voix.plier) return String(voix.plier(brut) || "").replace(/'/g, "").replace(/\s+/g, " ").trim();
    var t = brut;
    if (typeof t.normalize === "function") t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function clesOrdreStrict(joint) {
    var mots = String(joint || "").split(" ").filter(Boolean);
    var cles = [];
    var vu = {};
    function ajouter(s) {
      if (s && !vu[s]) {
        vu[s] = 1;
        cles.push(s);
      }
    }
    ajouter(mots.join(" "));
    if (mots.length >= 2) {
      ajouter(mots.slice().reverse().join(" "));
      ajouter(mots.slice(1).concat([mots[0]]).join(" "));
      ajouter([mots[mots.length - 1]].concat(mots.slice(0, -1)).join(" "));
      if (mots.length > 2) {
        var bouts = mots.slice();
        var tmp = bouts[0];
        bouts[0] = bouts[bouts.length - 1];
        bouts[bouts.length - 1] = tmp;
        ajouter(bouts.join(" "));
      }
    }
    return cles;
  }

  function indexStrictDe(index, voix) {
    var table = {};
    var items = index && index.items ? index.items : [];
    var i, f, c, cles, item;
    for (i = 0; i < items.length; i++) {
      item = items[i];
      for (f = 0; f < item.formes.length; f++) {
        cles = clesOrdreStrict(item.formes[f].joint || plierStrict(item.formes[f].joint, voix));
        for (c = 0; c < cles.length; c++) {
          if (!table[cles[c]]) table[cles[c]] = item;
        }
      }
    }
    return table;
  }

  function chercherStrict(index, phrase, options) {
    options = options || {};
    var outils = outilsDe(options);
    if (index && index.Noms && !options.Noms) options.Noms = index.Noms;
    if (index && index.Voix && !options.Voix) options.Voix = index.Voix;
    outils = outilsDe(options);
    var Noms = outils.Noms;
    var Voix = outils.Voix;
    var brut = String(phrase || "");
    var extrait = Noms && Noms.extractSpokenName ? (Noms.extractSpokenName(brut) || "") : "";
    if (!extrait) extrait = brut;
    var q = plierStrict(extrait, Voix);
    if (!q) q = plierStrict(brut, Voix);
    if (!q) return { vide: true, normalise: "", item: null };
    if (!index) return { vide: false, normalise: q, item: null };
    if (!index._strict) index._strict = indexStrictDe(index, Voix);
    var table = index._strict;
    var cles = clesOrdreStrict(q);
    var i, item;
    for (i = 0; i < cles.length; i++) {
      item = table[cles[i]];
      if (item) return { vide: false, normalise: q, item: item };
    }
    return { vide: false, normalise: q, item: null };
  }

  function resoudreStrict(options) {
    options = options || {};
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    if (Noms && Noms.precedeDeHey && Noms.precedeDeHey(options.phrase)) {
      return Promise.resolve({ action: "inchange", raison: "hey", reseau: false, candidats: [], mode: "strict", nom: "", description: "" });
    }
    if (estVide(options.phrase, options)) {
      return Promise.resolve({ action: "aucun", raison: "vide", reseau: false, candidats: [], mode: "strict", nom: "", description: "" });
    }
    var trouvaille = chercherStrict(options.index, options.phrase, options);
    if (!trouvaille.item) {
      return Promise.resolve({
        action: "refuser",
        raison: "strict",
        nom: "",
        description: "",
        score: 0,
        marge: 0,
        reseau: false,
        repli: "",
        candidats: [],
        mode: "strict"
      });
    }
    return Promise.resolve({
      action: "accepter",
      raison: "strict",
      nom: trouvaille.item.nom,
      description: trouvaille.item.desc || "",
      score: 1,
      marge: 1,
      reseau: false,
      repli: "",
      candidats: [{ nom: trouvaille.item.nom, desc: trouvaille.item.desc || "", score: 1 }],
      mode: "strict"
    });
  }

  function resoudre(options) {
    options = options || {};
    if (options.mode === "strict") return resoudreStrict(options);
    var outils = outilsDe(options);
    var Noms = outils.Noms;
    var mode = options.mode === "essentiel" ? "essentiel" : "pro";
    if (Noms && Noms.precedeDeHey && Noms.precedeDeHey(options.phrase)) {
      return Promise.resolve({ action: "inchange", raison: "hey", reseau: false, candidats: [], mode: mode, nom: "", description: "" });
    }
    if (estVide(options.phrase, options)) {
      return Promise.resolve({ action: "aucun", raison: "vide", reseau: false, candidats: [], mode: mode, nom: "", description: "" });
    }
    var trouvaille = chercher(options.index, options.phrase, options);
    /* Essentiel : prénom et nom. Pro : le repli local garde l'ancien seuil. */
    var local = mode === "essentiel" ? jugerEssentiel(trouvaille) : jugerSouple(trouvaille);
    var recupere = !!(Noms && Noms.pasUnNom && Noms.pasUnNom(options.phrase));
    if (recupere && local.action !== "accepter") {
      return Promise.resolve({
        action: "refuser",
        raison: "son faible",
        nom: "",
        description: "",
        score: local.score,
        marge: local.marge,
        reseau: false,
        repli: "",
        candidats: trouvaille.candidats,
        mode: mode
      });
    }
    function localOut(repli) {
      return {
        action: local.action,
        raison: repli ? "repli" : local.raison,
        nom: local.action === "accepter" ? local.nom : "",
        description: local.action === "accepter" ? local.description : "",
        score: local.score,
        marge: local.marge,
        reseau: !!repli,
        repli: repli ? "essentiel" : "",
        candidats: trouvaille.candidats,
        mode: mode
      };
    }
    if (mode === "essentiel" || !trouvaille.candidats.length || typeof options.valider !== "function") {
      return Promise.resolve(localOut(false));
    }
    /* Un seul mot trop loin (« Doirun ») n'est pas envoyé au relais :
       le modèle inventerait un nom. */
    if (trouvaille.tokens < 2 && trouvaille.candidats[0].score < SEUIL_MONO) {
      return Promise.resolve(localOut(false));
    }
    var corps = corpsValider(options.phrase, options.lettre || "", trouvaille, options.langue);
    var delai = typeof options.delai === "number" ? options.delai : DELAI_PRO;
    return avecDelai(options.valider(corps), delai).then(function (data) {
      var decision = jugerPro(data, trouvaille, options);
      if (decision.action === "accepter") {
        return {
          action: "accepter",
          raison: decision.raison,
          nom: decision.nom,
          description: decision.description || "",
          reseau: true,
          repli: "",
          candidats: trouvaille.candidats,
          mode: "pro",
          corps: corps
        };
      }
      if (local.action === "accepter" && local.nom) {
        return {
          action: "accepter",
          raison: "local",
          nom: local.nom,
          description: local.description || "",
          score: local.score,
          marge: local.marge,
          reseau: true,
          repli: "",
          candidats: trouvaille.candidats,
          mode: "pro",
          corps: corps
        };
      }
      return {
        action: "refuser",
        raison: decision.raison || "inconnu",
        nom: decision.nom || "",
        description: "",
        reseau: true,
        repli: "",
        candidats: trouvaille.candidats,
        mode: "pro",
        corps: corps
      };
    }, function () {
      var repli = localOut(true);
      repli.corps = corps;
      return repli;
    });
  }

  return {
    SEUIL: SEUIL,
    SEUIL_SURNOM: SEUIL_SURNOM,
    SEUIL_MONO: SEUIL_MONO,
    MARGE: MARGE,
    DELAI_PRO: DELAI_PRO,
    doubleMetaphone: doubleMetaphone,
    phonetiqueFr: phonetiqueFr,
    normaliser: normaliser,
    estVide: estVide,
    preparer: preparer,
    chercher: chercher,
    jugerEssentiel: jugerEssentiel,
    jugerSouple: jugerSouple,
    jugerPro: jugerPro,
    corpsValider: corpsValider,
    chercherStrict: chercherStrict,
    resoudreStrict: resoudreStrict,
    resoudre: resoudre
  };
});

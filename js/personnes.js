/* Vérifie qu'un nom est une personne ou un personnage connu.
   Wikidata (recherche, puis type) et photo Wikimedia Commons.
   Aucun DOM. Le fetch est remplaçable pour les essais. */
(function (factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.Personnes = api;
  }
})(function () {
  "use strict";

  var POSITIVE_MS = 30 * 24 * 60 * 60 * 1000;
  var NEGATIVE_MS = 6 * 60 * 60 * 1000;
  var DEFAULT_TIMEOUT = 2800;
  /* Types Wikidata : humain, ou personnage (film, série, BD, jeu, mythe). */
  var PERSON_TYPES = {
    Q5: 1,
    Q15632617: 1,
    Q95074: 1,
    Q1114461: 1,
    Q15773347: 1,
    Q3658341: 1,
    Q15773317: 1,
    Q15711870: 1,
    Q87576284: 1,
    Q80447738: 1,
    Q3375722: 1,
    Q1569167: 1,
    Q4271324: 1,
    Q22988604: 1
  };

  function foldKey(value) {
    var text = String(value || "")
      .replace(/\u0153/g, "oe")
      .replace(/\u0152/g, "OE")
      .replace(/\u00e6/g, "ae")
      .replace(/\u00c6/g, "AE");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function keyOf(value, normalize) {
    if (typeof normalize === "function") {
      var key = normalize(value);
      return key ? String(key) : "";
    }
    return foldKey(value);
  }

  function editDistance(a, b, max) {
    var la = a.length;
    var lb = b.length;
    if (la < lb) {
      var swap = a;
      a = b;
      b = swap;
      la = a.length;
      lb = b.length;
    }
    if (la - lb > max) return max + 1;
    var prev = [];
    var j;
    for (j = 0; j <= lb; j++) prev.push(j);
    var i;
    for (i = 1; i <= la; i++) {
      var cur = [i];
      var rowMin = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var val = prev[j] + 1;
        if (cur[j - 1] + 1 < val) val = cur[j - 1] + 1;
        if (prev[j - 1] + cost < val) val = prev[j - 1] + cost;
        cur.push(val);
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[lb];
  }

  function limitFor(length) {
    if (length >= 10) return 2;
    if (length >= 6) return 1;
    return 0;
  }

  function tokenClose(a, b) {
    if (a === b) return true;
    var max = a.length >= 6 ? 1 : 0;
    if (!max) return false;
    return editDistance(a, b, max) <= max;
  }

  var PRENOMS = [
    ["philippe", "phillip", "philip", "filippe"],
    ["eric", "erik", "erick"],
    ["catherine", "katherine", "kathryn", "katharine"],
    ["stephen", "steven"],
    ["marc", "mark"],
    ["sara", "sarah"]
  ];

  function prenomCanon(mot) {
    var i, j;
    for (i = 0; i < PRENOMS.length; i++) {
      for (j = 0; j < PRENOMS[i].length; j++) {
        if (PRENOMS[i][j] === mot) return PRENOMS[i][0];
      }
    }
    return mot;
  }

  function motProche(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (prenomCanon(a) === prenomCanon(b)) return true;
    var long = Math.max(a.length, b.length);
    var max = long >= 6 ? 2 : (long >= 4 ? 1 : 0);
    if (!max) return false;
    return editDistance(a, b, max) <= max;
  }

  function nomsProches(query, label) {
    var q = foldKey(query).split(" ").filter(Boolean);
    var l = foldKey(label).split(" ").filter(Boolean);
    var i, j, found;
    if (q.length < 2 || l.length < 2) return false;
    if (Math.abs(q.length - l.length) > 1) return false;
    if (!motProche(q[0], l[0]) || !motProche(q[q.length - 1], l[l.length - 1])) return false;
    for (i = 0; i < q.length; i++) {
      found = false;
      for (j = 0; j < l.length; j++) {
        if (motProche(q[i], l[j])) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  }

  function namesMatch(query, label, normalize) {
    var q = keyOf(query, normalize);
    var l = keyOf(label, normalize);
    if (!q || !l) return false;
    if (q === l) return true;
    var max = limitFor(q.length);
    if (max && editDistance(q, l, max) <= max) return true;
    var qt = q.split(" ");
    var lt = l.split(" ");
    if (qt.length < 2 || lt.length < qt.length) return false;
    if (!tokenClose(qt[0], lt[0]) || !tokenClose(qt[qt.length - 1], lt[lt.length - 1])) return false;
    var i, j, found;
    for (i = 0; i < qt.length; i++) {
      found = false;
      for (j = 0; j < lt.length; j++) {
        if (tokenClose(qt[i], lt[j])) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  }

  function nameDistance(query, label, normalize) {
    var q = keyOf(query, normalize);
    var l = keyOf(label, normalize);
    if (!q || !l) return 99;
    if (q === l) return 0;
    return editDistance(q, l, 8);
  }

  function claimValues(entity, prop) {
    var list = entity && entity.claims && entity.claims[prop];
    var out = [];
    var i, value;
    if (!list) return out;
    for (i = 0; i < list.length; i++) {
      value = list[i] && list[i].mainsnak && list[i].mainsnak.datavalue
        ? list[i].mainsnak.datavalue.value
        : null;
      if (value && value.id) out.push(value.id);
      else if (typeof value === "string" && value) out.push(value);
    }
    return out;
  }

  function isPerson(entity) {
    var ids = claimValues(entity, "P31");
    var i;
    for (i = 0; i < ids.length; i++) {
      if (PERSON_TYPES[ids[i]]) return true;
    }
    return false;
  }

  function sitelinkCount(entity) {
    var links = entity && entity.sitelinks;
    var n = 0;
    var key;
    if (!links) return 0;
    for (key in links) {
      if (Object.prototype.hasOwnProperty.call(links, key)) n++;
    }
    return n;
  }

  var labelLang = "fr";

  function entityLabel(entity, fallback) {
    var labels = entity && entity.labels;
    var first = labelLang === "en" ? "en" : "fr";
    var second = first === "en" ? "fr" : "en";
    if (labels && labels[first] && labels[first].value) return labels[first].value;
    if (labels && labels[second] && labels[second].value) return labels[second].value;
    return fallback || "";
  }

  function commonsThumb(filename, width) {
    return "https://commons.wikimedia.org/wiki/Special:FilePath/" +
      encodeURIComponent(filename) + "?width=" + (width || 320);
  }

  function commonsPage(filename) {
    return "https://commons.wikimedia.org/wiki/File:" +
      encodeURIComponent(String(filename).replace(/ /g, "_"));
  }

  function searchUrl(name, lang) {
    return "https://www.wikidata.org/w/api.php?action=wbsearchentities&search=" +
      encodeURIComponent(name) +
      "&language=" + (lang || "fr") +
      "&uselang=" + (lang || "fr") + "&type=item&limit=8&format=json&origin=*";
  }

  function entitiesUrl(ids) {
    return "https://www.wikidata.org/w/api.php?action=wbgetentities&ids=" +
      encodeURIComponent(ids.join("|")) +
      "&props=claims%7Csitelinks%7Clabels&languages=fr%7Cen&format=json&origin=*";
  }

  function choosePerson(query, hits, entities, normalize) {
    var best = null;
    var i, hit, ent, label, alt, distance, file, cand;
    hits = hits || [];
    entities = entities || {};
    for (i = 0; i < hits.length; i++) {
      hit = hits[i];
      if (!hit || !hit.id) continue;
      ent = entities[hit.id];
      if (!ent || ent.missing || !isPerson(ent)) continue;
      label = entityLabel(ent, hit.label || "");
      alt = hit.label || "";
      if (!namesMatch(query, label, normalize) && !namesMatch(query, alt, normalize) &&
          !nomsProches(query, label) && !nomsProches(query, alt)) continue;
      distance = nameDistance(query, label, normalize);
      if (alt) {
        var altDistance = nameDistance(query, alt, normalize);
        if (altDistance < distance) distance = altDistance;
      }
      file = "";
      var files = claimValues(ent, "P18");
      if (files.length && files[0].indexOf("Q") !== 0) file = files[0];
      cand = {
        ok: true,
        source: "wikidata",
        qid: hit.id,
        name: label || alt || query,
        description: hit.description || "",
        image: file ? commonsThumb(file, 800) : "",
        page: file ? commonsPage(file) : "",
        sitelinks: sitelinkCount(ent),
        distance: distance,
        query: query
      };
      if (!best || cand.distance < best.distance ||
          (cand.distance === best.distance && cand.sitelinks > best.sitelinks)) {
        best = cand;
      }
    }
    return best;
  }

  function blank(ok, source, name) {
    return {
      ok: ok,
      source: source,
      qid: "",
      name: name || "",
      description: "",
      image: "",
      page: "",
      sitelinks: 0,
      query: name || ""
    };
  }

  function nowOf(options) {
    if (options && typeof options.now === "function") return options.now();
    return Date.now();
  }

  function cacheGet(options, key) {
    if (!options || !options.cache || typeof options.cache.get !== "function") return null;
    var hit = options.cache.get(key);
    if (!hit || typeof hit !== "object") return null;
    if (typeof hit.until === "number" && hit.until < nowOf(options)) return null;
    return hit;
  }

  function cacheSet(options, key, record, ttl) {
    if (!options || !options.cache || typeof options.cache.set !== "function") return;
    record.until = nowOf(options) + ttl;
    options.cache.set(key, record);
  }

  function localResult(name, options) {
    var label = options && typeof options.localLabel === "function" ? options.localLabel(name) : "";
    var result = blank(true, "local", label || name);
    result.query = name;
    return result;
  }

  function isLocal(name, options) {
    return !!(options && typeof options.localKnown === "function" && options.localKnown(name));
  }

  function defaultFetch(url) {
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch"));
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("http");
      return res.json();
    });
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject(new Error("timeout"));
      }, ms);
      promise.then(function (value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }, function (error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  function matchedHits(name, hits, normalize) {
    var out = [];
    var i;
    hits = hits || [];
    for (i = 0; i < hits.length; i++) {
      if (!hits[i] || !hits[i].id) continue;
      if (namesMatch(name, hits[i].label || "", normalize)) out.push(hits[i]);
    }
    return out;
  }

  function searchLang(name, lang, fetchFn, normalize) {
    return fetchFn(searchUrl(name, lang)).then(function (data) {
      return matchedHits(name, data && data.search, normalize);
    });
  }

  function finishMatched(name, hits, fetchFn, normalize) {
    var ids = [];
    var i;
    for (i = 0; i < hits.length && ids.length < 8; i++) ids.push(hits[i].id);
    if (!ids.length) return Promise.resolve(null);
    return fetchFn(entitiesUrl(ids)).then(function (data) {
      return choosePerson(name, hits, data && data.entities, normalize);
    });
  }

  function rankNear(query, people, normalize) {
    var q = keyOf(query, normalize);
    var qt = q ? q.split(" ") : [];
    var out = [];
    var seen = {};
    var i, person, key, tokens, surname, limit, dist, id;
    if (qt.length < 2) return out;
    people = people || [];
    for (i = 0; i < people.length; i++) {
      person = people[i];
      if (!person || !person.name) continue;
      key = keyOf(person.name, normalize);
      tokens = key ? key.split(" ") : [];
      if (tokens.length < 2 || tokens[0] !== qt[0] || key === q) continue;
      surname = qt[qt.length - 1];
      limit = surname.length <= 4 ? 1 : 2;
      dist = editDistance(surname, tokens[tokens.length - 1], limit);
      if (dist > limit) continue;
      id = person.qid || key;
      if (seen[id]) continue;
      seen[id] = 1;
      out.push({
        name: person.name,
        description: person.description || "",
        image: person.image || "",
        qid: person.qid || "",
        sitelinks: person.sitelinks || 0,
        distance: dist
      });
    }
    out.sort(function (a, b) {
      if (a.distance !== b.distance) return a.distance - b.distance;
      return (b.sitelinks || 0) - (a.sitelinks || 0);
    });
    return out.slice(0, 5);
  }

  function gatherNear(name, options) {
    var fetchFn = options && options.fetch ? options.fetch : defaultFetch;
    var normalize = options && options.normalize;
    var key = keyOf(name, normalize);
    var first = key ? key.split(" ")[0] : "";
    if (!first || key.split(" ").length < 2) return Promise.resolve(null);
    function pull(lang) {
      return fetchFn(searchUrl(first, lang)).then(function (data) {
        return data && data.search ? data.search : [];
      }, function () { return []; });
    }
    return pull("en").then(function (enHits) {
      return pull("fr").then(function (frHits) {
        var hits = enHits.concat(frHits);
        var people = [];
        var i;
        for (i = 0; i < hits.length; i++) {
          if (!hits[i] || !hits[i].label || !hits[i].id) continue;
          people.push({
            name: hits[i].label,
            description: hits[i].description || "",
            qid: hits[i].id
          });
        }
        var ranked = rankNear(name, people, normalize);
        if (!ranked.length) return null;
        var ids = [];
        for (i = 0; i < ranked.length; i++) ids.push(ranked[i].qid);
        return fetchFn(entitiesUrl(ids)).then(function (data) {
          var entities = data && data.entities ? data.entities : {};
          var confirmed = [];
          for (i = 0; i < ranked.length; i++) {
            var ent = entities[ranked[i].qid];
            if (!ent || !isPerson(ent)) continue;
            var files = claimValues(ent, "P18");
            var file = files.length && files[0].indexOf("Q") !== 0 ? files[0] : "";
            confirmed.push({
              name: entityLabel(ent, ranked[i].name),
              description: ranked[i].description,
              qid: ranked[i].qid,
              image: file ? commonsThumb(file, 160) : "",
              sitelinks: sitelinkCount(ent),
              distance: ranked[i].distance
            });
          }
          confirmed = rankNear(name, confirmed, normalize);
          if (!confirmed.length) return null;
          return {
            ok: false,
            source: "choix",
            name: name,
            query: name,
            single: confirmed.length === 1 && confirmed[0].distance <= 1,
            choices: confirmed
          };
        }, function () { return null; });
      });
    });
  }

  function wikipediaNom(name, fetchFn, normalize) {
    function une(lang) {
      return fetchFn(wikiSearchUrl(lang, name)).then(function (data) {
        var pages = pagesFromWiki(data);
        var matched = [];
        var i;
        for (i = 0; i < pages.length; i++) {
          if (namesMatch(name, pages[i].title, normalize) || nomsProches(name, pages[i].title)) {
            matched.push(pages[i]);
          }
        }
        if (!matched.length) return null;
        return finishWikiPages(name, matched, fetchFn, normalize).then(function (found) {
          if (found && found.ok) found.source = "wikipedia";
          return found;
        });
      }, function () { return null; });
    }
    return une("fr").then(function (found) {
      if (found && found.ok) return found;
      return une("en");
    });
  }

  function network(name, options) {
    var fetchFn = options && options.fetch ? options.fetch : defaultFetch;
    var normalize = options && options.normalize;
    var first = options && options.lang === "en" ? "en" : "fr";
    var second = first === "en" ? "fr" : "en";
    labelLang = first;
    return searchLang(name, first, fetchFn, normalize).then(function (hits) {
      if (hits.length) return finishMatched(name, hits, fetchFn, normalize);
      labelLang = second;
      return searchLang(name, second, fetchFn, normalize).then(function (hitsEn) {
        if (!hitsEn.length) return null;
        return finishMatched(name, hitsEn, fetchFn, normalize);
      });
    }).then(function (found) {
      if (found && found.ok) return found;
      return wikipediaNom(name, fetchFn, normalize).then(function (wiki) {
        if (wiki && wiki.ok) return wiki;
        if (found && found.source === "choix") return found;
        return gatherNear(name, options);
      });
    });
  }

  function peek(name, options) {
    var key = keyOf(name, options && options.normalize);
    if (!key) return blank(false, "miss", "");
    var hit = cacheGet(options, key);
    if (hit && hit.ok) return hit;
    if (isLocal(name, options)) return localResult(name, options);
    if (hit && hit.ok === false) return hit;
    return null;
  }

  function lookup(name, options) {
    options = options || {};
    var key = keyOf(name, options.normalize);
    if (!key) return Promise.resolve(blank(false, "miss", ""));
    var seen = peek(name, options);
    if (seen) return Promise.resolve(seen);
    var timeout = typeof options.timeout === "number" ? options.timeout : DEFAULT_TIMEOUT;
    return withTimeout(network(name, options), timeout).then(function (found) {
      if (found && found.source === "choix" && found.choices && found.choices.length) {
        found.query = name;
        return found;
      }
      if (found && found.ok) {
        found.query = name;
        cacheSet(options, key, found, options.positiveMs || POSITIVE_MS);
        return found;
      }
      var miss = blank(false, "miss", name);
      miss.query = name;
      cacheSet(options, key, miss, options.negativeMs || NEGATIVE_MS);
      return miss;
    }, function () {
      if (isLocal(name, options)) return localResult(name, options);
      var offline = blank(false, "offline", name);
      offline.query = name;
      return offline;
    });
  }

  function shouldAskWho(person) {
    return !!(person && person.ok === false && person.source === "miss");
  }

  function wikiSearchUrl(lang, query) {
    return "https://" + lang + ".wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
      encodeURIComponent(query) +
      "&gsrlimit=6&gsrnamespace=0&prop=pageprops%7Cpageimages&ppprop=wikibase_item&pithumbsize=800&format=json&origin=*";
  }

  function contextQueries(name, context) {
    var base = String(name || "").replace(/["<>]/g, "").replace(/\s+/g, " ").trim();
    var extra = String(context || "").replace(/['’]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    var list = [];
    if (base && extra) list.push(base + " " + extra);
    if (base && extra) list.push('intitle:"' + base + '" ' + extra);
    if (base) list.push('intitle:"' + base + '"');
    return list;
  }

  function pagesFromWiki(data) {
    var pages = data && data.query && data.query.pages;
    var out = [];
    var id, page;
    if (!pages) return out;
    for (id in pages) {
      if (!Object.prototype.hasOwnProperty.call(pages, id)) continue;
      page = pages[id];
      if (!page || page.missing || !page.title) continue;
      out.push({
        title: page.title,
        index: typeof page.index === "number" ? page.index : 99,
        qid: page.pageprops && page.pageprops.wikibase_item ? page.pageprops.wikibase_item : "",
        thumb: page.thumbnail && page.thumbnail.source ? page.thumbnail.source : ""
      });
    }
    out.sort(function (a, b) { return a.index - b.index; });
    return out;
  }

  function matchingPages(name, pages, normalize) {
    var out = [];
    var i;
    for (i = 0; i < pages.length; i++) {
      if (namesMatch(name, pages[i].title, normalize)) out.push(pages[i]);
    }
    return out;
  }

  function finishWikiPages(name, pages, fetchFn, normalize) {
    var ids = [];
    var hits = [];
    var thumbs = {};
    var i;
    for (i = 0; i < pages.length && ids.length < 6; i++) {
      if (!pages[i].qid) continue;
      ids.push(pages[i].qid);
      hits.push({ id: pages[i].qid, label: pages[i].title, description: "" });
      if (pages[i].thumb) thumbs[pages[i].qid] = pages[i].thumb;
    }
    if (!ids.length) return Promise.resolve(null);
    return fetchFn(entitiesUrl(ids)).then(function (data) {
      var chosen = choosePerson(name, hits, data && data.entities, normalize);
      if (chosen && thumbs[chosen.qid]) chosen.image = thumbs[chosen.qid];
      return chosen;
    });
  }

  function contextNetwork(name, context, options) {
    var fetchFn = options && options.fetch ? options.fetch : defaultFetch;
    var normalize = options && options.normalize;
    var langs = ["fr", "en"];
    var queries = contextQueries(name, context);
    function step(langIndex, queryIndex) {
      if (!queries.length || langIndex >= langs.length) return Promise.resolve(null);
      if (queryIndex >= queries.length) return step(langIndex + 1, 0);
      return fetchFn(wikiSearchUrl(langs[langIndex], queries[queryIndex])).then(function (data) {
        var matched = matchingPages(name, pagesFromWiki(data), normalize);
        if (!matched.length) return step(langIndex, queryIndex + 1);
        return finishWikiPages(name, matched, fetchFn, normalize).then(function (found) {
          if (found && found.ok) return found;
          return step(langIndex, queryIndex + 1);
        });
      });
    }
    return step(0, 0);
  }

  function lookupWithContext(name, context, options) {
    options = options || {};
    var key = keyOf(name, options.normalize);
    if (!key) return Promise.resolve(blank(false, "miss", ""));
    var cached = cacheGet(options, key);
    if (cached && cached.ok) return Promise.resolve(cached);
    var timeout = typeof options.timeout === "number" ? options.timeout : 4000;
    return withTimeout(contextNetwork(name, context, options), timeout).then(function (found) {
      if (found && found.ok) {
        found.query = name;
        found.source = "wikipedia";
        cacheSet(options, key, found, options.positiveMs || POSITIVE_MS);
        return found;
      }
      var miss = blank(false, "miss", name);
      miss.query = name;
      return miss;
    }, function () {
      var offline = blank(false, "offline", name);
      offline.query = name;
      return offline;
    });
  }

  function illustrate(name, options) {
    options = options || {};
    var key = keyOf(name, options.normalize);
    var hit = key ? cacheGet(options, key) : null;
    if (hit && hit.ok && hit.image) {
      if (typeof options.onPhoto === "function") options.onPhoto(hit);
      return Promise.resolve(hit);
    }
    var timeout = typeof options.timeout === "number" ? options.timeout : DEFAULT_TIMEOUT;
    return withTimeout(network(name, options), timeout).then(function (found) {
      if (found && found.ok) {
        found.query = name;
        cacheSet(options, key, found, options.positiveMs || POSITIVE_MS);
        if (found.image && typeof options.onPhoto === "function") options.onPhoto(found);
        return found;
      }
      return null;
    }, function () {
      return null;
    });
  }

  function memoryCache() {
    var box = {};
    return {
      get: function (key) { return box[key] || null; },
      set: function (key, value) { box[key] = value; }
    };
  }

  return {
    namesMatch: namesMatch,
    nomsProches: nomsProches,
    rankNear: rankNear,
    isPerson: isPerson,
    choosePerson: choosePerson,
    commonsThumb: commonsThumb,
    searchUrl: searchUrl,
    peek: peek,
    lookup: lookup,
    shouldAskWho: shouldAskWho,
    lookupWithContext: lookupWithContext,
    illustrate: illustrate,
    memoryCache: memoryCache
  };
});

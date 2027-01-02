/* Service worker du jeu des noms.
   Cache nommé avec VERSION. index.html, js/version.js, les scripts et les styles : réseau d'abord.
   Le reste : cache d'abord, rafraîchi quand VERSION change.
   Relais et Worker amis : jamais mis en cache. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HorsLigne = api;
  if (root && typeof root.addEventListener === "function" && root.caches && typeof root.skipWaiting === "function") {
    api.brancher(root);
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "2027-01-02-01";
  var PREFIXE = "jeu-des-noms-";

  var FICHIERS = [
    "./",
    "index.html",
    "css/styles.css",
    "js/version.js",
    "js/config.js",
    "js/rapport.js",
    "js/phrases.js",
    "js/portrait.js",
    "js/relais.js",
    "js/claudia.js",
    "js/noms.js",
    "js/personnes.js",
    "js/ecoute.js",
    "js/enregistre.js",
    "js/voix.js",
    "js/sons.js",
    "js/locuteur.js",
    "js/salon.js",
    "js/transport.js",
    "js/memoire.js",
    "js/musique.js",
    "js/rejeu.js",
    "js/vendor/qrcode.js",
    "js/partage.js",
    "js/defi.js",
    "js/defi-ami.js",
    "js/categorie.js",
    "js/solo.js",
    "js/elimination.js",
    "js/coop.js",
    "js/equipes.js",
    "js/vote.js",
    "js/vrai-faux.js",
    "js/modes.js",
    "js/profil.js",
    "js/fiche.js",
    "js/amis.js",
    "js/chrono.js",
    "js/panne-relais.js",
    "js/stockage.js",
    "js/ecrans/pont.js",
    "js/ecrans/accueil.js",
    "js/ecrans/reglages.js",
    "js/ecrans/menus.js",
    "js/ecrans/aide.js",
    "js/ecrans/parties.js",
    "js/ecrans/fin.js",
    "js/ecrans/fiche.js",
    "js/compte-google.js",
    "js/ecrans/compte.js",
    "connexion/index.html",
    "connexion/google.html",
    "js/modes/pont.js",
    "js/modes/commun.js",
    "js/modes/classique.js",
    "js/modes/solo.js",
    "js/modes/elimination.js",
    "js/modes/vrai-faux.js",
    "js/modes/categorie.js",
    "js/modes/coop.js",
    "js/modes/equipes.js",
    "js/modes/defi.js",
    "js/modes/chrono.js",
    "js/reseau/pont.js",
    "js/reseau/amis-ui.js",
    "js/reseau/salles.js",
    "js/reseau/rejoindre.js",
    "js/reseau/defi-ami.js",
    "js/reseau/vote.js",
    "js/validation/pont.js",
    "js/validation/categorie.js",
    "js/validation/lettre.js",
    "js/validation/base.js",
    "js/validation/accepter.js",
    "js/ecoute/pont.js",
    "js/ecoute/parole.js",
    "js/ecoute/tesla.js",
    "js/ecoute/chrome.js",
    "js/ecoute/relances.js",
    "js/ecoute/tour.js",
    "js/app.js",
    "js/themes.js",
    "js/mois.js",
    "js/effets-mois.js",
    "css/effets-mois.css",
    "js/voix-presentateur.js",
    "js/presentateurs.js",
    "data/celebrites.json",
    "data/hockey-top.json",
    "data/categories.json",
    "assets/claudia/arrivee.mp4",
    "assets/claudia/bon.mp4",
    "assets/claudia/depart.mp4",
    "assets/claudia/idle.mp4",
    "assets/claudia/portrait.jpg",
    "assets/claudia/refus.mp4",
    "assets/claudia/taquin.mp4",
    "assets/claudia/hockey/portrait.jpg",
    "assets/claudia/hockey/arrivee.mp4",
    "assets/claudia/hockey/bon.mp4",
    "assets/claudia/hockey/depart.mp4",
    "assets/claudia/hockey/idle.mp4",
    "assets/claudia/hockey/refus.mp4",
    "assets/claudia/hockey/taquin.mp4",
    "assets/presentateur-max/portrait.jpg",
    "assets/presentateur-max/arrivee.mp4",
    "assets/presentateur-max/bon.mp4",
    "assets/presentateur-max/depart.mp4",
    "assets/presentateur-max/idle.mp4",
    "assets/presentateur-max/refus.mp4",
    "assets/presentateur-max/taquin.mp4",
    "assets/presentateur-max/hockey/portrait.jpg",
    "assets/presentateur-max/hockey/arrivee.mp4",
    "assets/presentateur-max/hockey/bon.mp4",
    "assets/presentateur-max/hockey/depart.mp4",
    "assets/presentateur-max/hockey/idle.mp4",
    "assets/presentateur-max/hockey/refus.mp4",
    "assets/presentateur-max/hockey/taquin.mp4",
    "assets/decor/cadre.png",
    "assets/decor/mur_pierre.jpg",
    "assets/decor/torche_droite.png",
    "assets/decor/torche_gauche.png",
    "assets/musique/fond-claudia-synthwave.ogg",
    "manifest.webmanifest",
    "assets/favicon.svg",
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-512.png",
    "apple-touch-icon.png",
    "favicon-32.png",
    "favicon-16.png",
    "favicon.ico"
  ];

  function nomCache(version) {
    return PREFIXE + String(version || VERSION);
  }

  function fichiers() {
    return FICHIERS.slice();
  }

  function hoteDe(url) {
    try {
      return new URL(String(url), "https://marack69.github.io/Roadtriphelper/").hostname;
    } catch (error) {
      return "";
    }
  }

  function cheminDe(url) {
    try {
      var parsed = new URL(String(url), "https://marack69.github.io/Roadtriphelper/");
      return parsed.pathname || "";
    } catch (error) {
      return String(url || "");
    }
  }

  function estRelaisOuAmis(url) {
    var texte = String(url || "");
    var hote = hoteDe(texte);
    if (hote === "jeu-des-noms-relais.marack.workers.dev") return true;
    if (hote === "jeu-des-noms-amis.marack.workers.dev") return true;
    if (texte.indexOf("jeu-des-noms-relais.marack.workers.dev") !== -1) return true;
    if (texte.indexOf("jeu-des-noms-amis.marack.workers.dev") !== -1) return true;
    return false;
  }

  function estAuthAmis(url) {
    var chemin = cheminDe(url);
    if (chemin.indexOf("/v1/") !== -1) return true;
    if (String(url || "").indexOf("/v1/") !== -1) return true;
    return false;
  }

  function estReseauSeulement(url) {
    if (estRelaisOuAmis(url)) return true;
    var hote = hoteDe(url);
    if (!hote) return false;
    if (hote === "marack69.github.io" || hote === "kekun.ca" || hote === "localhost" || hote === "127.0.0.1") return false;
    return true;
  }

  function estReseauDabord(url) {
    var chemin = cheminDe(url);
    if (!chemin || chemin === "/" || /\/Roadtriphelper\/?$/.test(chemin) || /\/alpha\/?$/.test(chemin)) return true;
    if (/\/index\.html$/.test(chemin) || chemin === "index.html") return true;
    if (/\/js\/version\.js$/.test(chemin) || chemin === "js/version.js") return true;
    /* Scripts et styles : réseau d'abord, pour ne jamais servir un vieux app.js
       avec un index.html neuf quand le réseau répond. Hors ligne : le cache. */
    if (/\.(js|css)$/.test(chemin)) return true;
    if (/\/sw\.js$/.test(chemin)) return true;
    return false;
  }

  function peutMettreEnCache(url) {
    if (estReseauSeulement(url) || estRelaisOuAmis(url) || estAuthAmis(url)) return false;
    return true;
  }

  function peutEnregistrer(loc, nav) {
    loc = loc || {};
    nav = nav || {};
    if (!nav.serviceWorker) return false;
    var protocole = String(loc.protocol || "");
    var hote = String(loc.hostname || "");
    if (protocole === "https:") return true;
    if (hote === "localhost" || hote === "127.0.0.1") return true;
    return false;
  }

  function enregistrer(nav, loc) {
    nav = nav || (typeof navigator !== "undefined" ? navigator : null);
    loc = loc || (typeof location !== "undefined" ? location : null);
    if (!peutEnregistrer(loc, nav)) return Promise.resolve(null);
    try {
      return nav.serviceWorker.register("sw.js").then(function (reg) {
        return reg;
      }, function () {
        return null;
      });
    } catch (error) {
      return Promise.resolve(null);
    }
  }

  function urlSansVersion(url) {
    try {
      var parsed = new URL(String(url), "https://marack69.github.io/Roadtriphelper/");
      parsed.search = "";
      parsed.hash = "";
      return parsed.href;
    } catch (error) {
      return String(url || "").split("?")[0];
    }
  }

  function installer(cacheApi, version) {
    var nom = nomCache(version);
    return cacheApi.open(nom).then(function (cache) {
      /* cache: "reload" : on ignore le cache HTTP du navigateur (max-age=14400),
         sinon la nouvelle version peut précharger les fichiers de l'ancienne. */
      return cache.addAll(FICHIERS.map(function (fichier) {
        try {
          return new Request(fichier, { cache: "reload" });
        } catch (error) {
          return fichier;
        }
      }));
    }).then(function () {
      return nom;
    });
  }

  function activer(cacheApi, version) {
    var garde = nomCache(version);
    return cacheApi.keys().then(function (noms) {
      return Promise.all(noms.map(function (nom) {
        if (String(nom).indexOf(PREFIXE) !== 0) return null;
        if (nom === garde) return null;
        return cacheApi.delete(nom);
      }));
    }).then(function () {
      return garde;
    });
  }

  function reponseOk(res) {
    return !!(res && res.ok && res.status !== 206);
  }

  function depuisCache(cacheApi, request) {
    var cle = urlSansVersion(request.url || request);
    return cacheApi.open(nomCache()).then(function (cache) {
      return cache.match(cle).then(function (hit) {
        if (hit) return hit;
        return cache.match(request);
      });
    });
  }

  function ranger(cacheApi, request, res) {
    if (!peutMettreEnCache(request.url || request) || !reponseOk(res)) return Promise.resolve(res);
    var copie = res.clone();
    var cle = urlSansVersion(request.url || request);
    return cacheApi.open(nomCache()).then(function (cache) {
      return cache.put(cle, copie);
    }).then(function () {
      return res;
    }, function () {
      return res;
    });
  }

  function reseauDabord(cacheApi, fetchFn, request) {
    return fetchFn(request).then(function (res) {
      return ranger(cacheApi, request, res);
    }, function () {
      return depuisCache(cacheApi, request).then(function (hit) {
        if (hit) return hit;
        return fetchFn(request);
      });
    });
  }

  function cacheDabord(cacheApi, fetchFn, request) {
    return depuisCache(cacheApi, request).then(function (hit) {
      if (hit) return hit;
      return fetchFn(request).then(function (res) {
        return ranger(cacheApi, request, res);
      });
    });
  }

  function repondre(event, env) {
    env = env || {};
    var request = event.request;
    var cacheApi = env.caches;
    var fetchFn = env.fetch;
    if (!request || request.method !== "GET") {
      return fetchFn(request);
    }
    var url = request.url;
    if (!peutMettreEnCache(url) || estRelaisOuAmis(url) || estAuthAmis(url) || estReseauSeulement(url)) {
      return fetchFn(request);
    }
    if (request.mode === "navigate" || estReseauDabord(url)) {
      return reseauDabord(cacheApi, fetchFn, request);
    }
    return cacheDabord(cacheApi, fetchFn, request);
  }

  function brancher(worker) {
    worker.addEventListener("install", function (event) {
      event.waitUntil(installer(worker.caches, VERSION).then(function () {
        return worker.skipWaiting();
      }));
    });
    worker.addEventListener("activate", function (event) {
      event.waitUntil(activer(worker.caches, VERSION).then(function () {
        return worker.clients.claim();
      }));
    });
    worker.addEventListener("fetch", function (event) {
      var request = event.request;
      if (!request) return;
      if (request.method !== "GET") return;
      if (estRelaisOuAmis(request.url) || estAuthAmis(request.url) || estReseauSeulement(request.url)) return;
      event.respondWith(repondre(event, { caches: worker.caches, fetch: worker.fetch.bind(worker) }));
    });
  }

  return {
    VERSION: VERSION,
    PREFIXE: PREFIXE,
    nomCache: nomCache,
    fichiers: fichiers,
    estRelaisOuAmis: estRelaisOuAmis,
    estAuthAmis: estAuthAmis,
    estReseauSeulement: estReseauSeulement,
    estReseauDabord: estReseauDabord,
    peutMettreEnCache: peutMettreEnCache,
    peutEnregistrer: peutEnregistrer,
    enregistrer: enregistrer,
    installer: installer,
    activer: activer,
    repondre: repondre,
    brancher: brancher,
    urlSansVersion: urlSansVersion
  };
});

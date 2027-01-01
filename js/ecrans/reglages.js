/* Réglages affichés : écoute, micro, recherche, commandes. */
(function (root) {
  "use strict";
  var Kekun = root.Kekun = root.Kekun || {};
  Kekun.ecrans = Kekun.ecrans || {};

  function jeu() {
    return Kekun.jeu;
  }

  function peindreModeEcoute() {
    var select = jeu().$("ecoute-mode");
    if (!select) return;
    select.value = jeu().reglageEcoute();
  }

  function peindreMicroFlux() {
    var select = jeu().$("micro-flux");
    if (!select) return;
    select.value = jeu().reglageMicro();
  }

  function peindreRecherche() {
    var select = jeu().$("recherche-mode");
    if (!select) return;
    select.value = jeu().modeRecherche();
  }

  function peindreCommandes() {
    var liste = jeu().$("commandes-liste");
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

  Kekun.ecrans.reglages = {
    peindreModeEcoute: peindreModeEcoute,
    peindreMicroFlux: peindreMicroFlux,
    peindreRecherche: peindreRecherche,
    peindreCommandes: peindreCommandes
  };
})(typeof window !== "undefined" ? window : this);

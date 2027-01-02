# Licences et sources des sons — KeKun

## Thème Classique
- **Musique de fond** : `assets/musique/fond-claudia-synthwave.ogg` — piste déjà présente dans le dépôt KeKun.
- **Carillon du portrait** : synthèse Web Audio API (3 ondes sinusoïdales, `js/app.js`) — généré localement, domaine public (CC0 1.0).

## Thème Hockey (janvier)
- **Ambiance d'aréna (foule légère)** : synthèse Web Audio API dans `js/themes.js` (bruit filtré passe-bande/passe-bas avec modulation lente LFO, aucun échantillon externe) — généré localement, CC0 1.0 Universal.
- **Orgue d'aréna (motifs de fond)** : synthèse Web Audio API additive (onde triangulaire + harmoniques sinusoïdales, `js/themes.js`) — généré localement, CC0 1.0 Universal.
- **Petit son thématique (doublé / coup d'éclat)** : court motif d'orgue synthétisé en Web Audio API (`Themes.jouerSon` dans `js/themes.js`) — généré localement, CC0 1.0 Universal.

Aucun fichier audio tiers protégé ni aucune dépendance npm n'est utilisé.

# Données de noms

## hockey-top.json

Liste locale des joueurs de hockey les plus connus, proposée par Claudia et gardée
dans l'appareil pour jouer hors ligne.

Source : Wikidata (https://www.wikidata.org), extrait par `tools/importer-wikidata.js`.
Les données structurées de Wikidata sont publiées sous licence **CC0 1.0** (domaine public) :
https://creativecommons.org/publicdomain/zero/1.0/
https://www.wikidata.org/wiki/Wikidata:Licensing

La base complète (environ 38 000 noms) vit dans une base D1 séparée (`NOMS_DB`) et sert
seulement à vérifier un nom dit par le joueur. Elle ne contient pas l'année de naissance.

La liste `hockey-top.json` ne garde que des adultes confirmés (18 ans ou plus, année de
naissance connue et plausible). Les personnes de moins de 18 ans, d'âge inconnu ou d'année
invalide restent seulement dans la base D1. Lev Yachine et Lester B. Pearson sont exclus
de la liste par `EXCLUSIONS_TOP` dans l'importeur.

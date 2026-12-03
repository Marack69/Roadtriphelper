# Journal des parties

Le jeu envoie ses traces à `POST /journal`. Elles restent dans la base D1 `JOURNAL`. Rien n'est publié.

Créer la base, une fois, depuis ce dossier :

```bash
wrangler d1 create jeu-des-noms-journal
wrangler d1 execute jeu-des-noms-journal --file=schema-journal.sql
wrangler secret put LECTURE_JOURNAL
```

Coller l'identifiant de la base dans `wrangler.toml`, à `database_id`. Le secret `LECTURE_JOURNAL` ne va pas dans un fichier.

Lire les parties. Le jeton reste dans l'environnement du shell, pas dans la commande affichée ici :

```bash
curl -s -H "Authorization: Bearer ${LECTURE_JOURNAL}" \
  https://jeu-des-noms-relais.marack.workers.dev/journal/sessions

curl -s -H "Authorization: Bearer ${LECTURE_JOURNAL}" \
  https://jeu-des-noms-relais.marack.workers.dev/journal/session/SESSION
```

Sans l'en-tête, les deux lectures répondent 401. `SESSION` est la valeur `session` d'une ligne de `/journal/sessions`.

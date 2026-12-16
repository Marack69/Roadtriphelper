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

## Extraits de voix

Une partie à distance dépose la prise sur `POST /voix?partie=CODE` et les autres appareils la relisent avec `GET /voix/ID?partie=CODE`. `DELETE /voix?partie=CODE` efface la partie. Les objets restent dans le seau R2 `EXTRAITS` au plus 20 minutes. Aucun octet n'est copié dans le journal D1.

Créer le seau, une fois, depuis ce dossier :

```bash
wrangler r2 bucket create jeu-des-noms-extraits
```

Le binding est déjà nommé dans `wrangler.toml`. Pour le mettre en ligne sans retirer les routes déjà là (`/`, `/noms`, `/comprendre`, `/ecouter`, `/parler`, `/valider`, `/journal`), ajoute les branches `/voix` dans le `fetch` du Worker déjà déployé, avec `env.EXTRAITS`, puis déploie ce Worker. Sans ce seau, le jeu continue et ne rejoue pas les voix.

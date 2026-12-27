# Lier un profil à Facebook et à X

Ce guide est pour Eric. Rien n'est encore déployé. Ne lance pas `wrangler deploy` tant que le `database_id` vaut `A_REMPLIR` et que les secrets ne sont pas posés.

Le jeu n'embarque aucun SDK Facebook. La liaison se fait par redirection, côté Worker `jeu-des-noms-amis`.

Les liens de partage X et Facebook déjà en ligne ne changent pas.

## Adresses exactes

Jeu (GitHub Pages) :

- Site : `https://marack69.github.io/Roadtriphelper/`
- Confidentialité : `https://marack69.github.io/Roadtriphelper/confidentialite.html`
- Suppression des données : `https://marack69.github.io/Roadtriphelper/suppression-donnees.html`

Worker (après déploiement) :

- Base : `https://jeu-des-noms-amis.marack.workers.dev`
- Retour X : `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/x/retour`
- Retour Facebook : `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/retour`
- Suppression Facebook (callback) : `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/suppression`

Si GitHub Pages sert le dépôt avec une autre casse (`roadtriphelper` au lieu de `Roadtriphelper`), **À VÉRIFIER** l'adresse réelle dans le navigateur, puis utilise exactement celle qui s'ouvre.

## Ce que le Worker garde

Seulement : fournisseur, identifiant externe, nom affiché ou handle, date de liaison.

Aucun jeton d'accès n'est conservé après la lecture du profil.

Sans les secrets, les routes de liaison répondent `503` et le message « liaison non configurée ».

## 1. Facebook (developers.facebook.com)

1. Ouvre [https://developers.facebook.com](https://developers.facebook.com) et connecte-toi.
2. Crée une app. Deux familles existent aujourd'hui : **Facebook Login for Business** et une app **Consumer**. Pour un jeu grand public, commence par le type Consumer / connexion grand public. **À VÉRIFIER** dans le tableau de bord actuel : Meta change parfois les noms des types d'app.
3. Ajoute le produit **Facebook Login**.
4. Dans les réglages Facebook Login, URI de redirection OAuth valides, colle exactement :

   `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/retour`

5. Dans les réglages de base de l'app :
   - URL de la politique de confidentialité : `https://marack69.github.io/Roadtriphelper/confidentialite.html`
   - Suppression des données : tu peux indiquer l'URL d'instructions  
     `https://marack69.github.io/Roadtriphelper/suppression-donnees.html`  
     **ou** l'URL de callback  
     `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/suppression`
   - URL du site : `https://marack69.github.io/Roadtriphelper/`
6. Permissions : **`public_profile` seulement**. Ne demande pas l'adresse courriel.
7. Mode développement : seuls les comptes ajoutés comme administrateur, développeur ou testeur peuvent se connecter. Passe en mode Live seulement quand la politique, la suppression et l'app sont prêtes. **À VÉRIFIER** : Meta peut exiger une vérification d'app avant le mode Live, même pour `public_profile`.
8. Copie l'identifiant de l'app et la clé secrète. Ne les mets jamais dans le dépôt.

Les pages `confidentialite.html` et `suppression-donnees.html` doivent être en ligne sur GitHub Pages **avant** de passer l'app Facebook en Live. Remplis le contact **À COMPLÉTER** dans ces pages.

## 2. X (developer.x.com)

1. Ouvre [https://developer.x.com](https://developer.x.com) et connecte-toi.
2. Crée un projet et une app.
3. Active OAuth 2.0. Type : **Web App**, client **confidentiel** (l'app a un secret).
4. URL de rappel (callback) exacte :

   `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/x/retour`

5. URL du site : `https://marack69.github.io/Roadtriphelper/`
6. Permissions / scopes : lecture seulement. Le Worker demande `users.read tweet.read`.
7. Copie le Client ID et le Client Secret OAuth 2.0. Pas les clés OAuth 1.0.

**À VÉRIFIER** : l'accès à `GET /2/users/me` peut dépendre du forfait ou des crédits de l'API X. Ce dépôt n'a pas pu lire docs.x.com (accès refusé). Ne suppose pas que c'est gratuit. Rien de payant n'a été activé ici.

## 3. Secrets Wrangler

Dans le dossier `amis-worker/`, une commande à la fois. Colle la valeur quand Wrangler la demande. Ne l'écris pas dans un fichier du dépôt.

```bash
npx wrangler secret put X_CLIENT_ID
npx wrangler secret put X_CLIENT_SECRET
npx wrangler secret put FB_APP_ID
npx wrangler secret put FB_APP_SECRET
```

Ces commandes envoient les secrets au Worker déjà créé. Si le Worker n'est pas encore déployé, crée d'abord la base D1, remplace `A_REMPLIR`, applique le schéma, **puis** déploie, **puis** pose les secrets. Le déploiement n'est pas fait dans cette version.

Schéma (nouvelle base) :

```bash
npx wrangler d1 execute jeu-des-noms-amis --remote --file=./schema.sql
```

Si `schema.sql` a déjà été appliqué avant cette version :

```bash
npx wrangler d1 execute jeu-des-noms-amis --remote --file=./migration-liaisons.sql
```

## 4. Essayer sans déployer

```bash
node amis-worker/test.js
```

Les essais simulent X et Facebook. Ils ne contactent pas les vrais serveurs.

## Points non vérifiés

- Accès réel à `/2/users/me` et coût éventuel du forfait X : **À VÉRIFIER**.
- Nom exact du type d'app Facebook (Business ou Consumer) dans le tableau de bord actuel : **À VÉRIFIER**.
- Casse réelle de l'URL GitHub Pages (`Roadtriphelper` ou `roadtriphelper`) : **À VÉRIFIER**.
- Le Worker amis n'est pas déployé. Les redirections OAuth n'ont pas été essayées contre X ni Facebook.

# Lier un profil à Facebook et à X

Ce guide est pour Eric. Rien n'est encore déployé. Ne lance pas `wrangler deploy` tant que le `database_id` vaut `A_REMPLIR` et que les secrets ne sont pas posés.

Le jeu n'embarque aucun SDK Facebook. La liaison se fait par redirection, côté Worker `jeu-des-noms-amis`.

Les liens de partage X et Facebook déjà en ligne ne changent pas.

Les boutons **Lier mon compte Facebook** et **Lier mon compte X** sont cachés par défaut (`LIAISON_FACEBOOK_ACTIVE = false` et `LIAISON_X_ACTIVE = false` dans `js/config.js`) tant que la liaison n'est pas configurée. Les routes Facebook et X du Worker restent en place.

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

Documentation : [Facebook Login](https://developers.facebook.com/docs/facebook-login/) et [créer une app](https://developers.facebook.com/docs/development/create-an-app/).

1. Ouvre [https://developers.facebook.com](https://developers.facebook.com) et connecte-toi.
2. Crée une app de type **Consommateur**. Cas d'usage : **Authenticate with Facebook Login**.
3. Ajoute le produit **Facebook Login** s'il n'est pas déjà là.
4. Dans les réglages Facebook Login, URI de redirection OAuth valides, colle exactement :

   `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/retour`

5. Dans les réglages de base de l'app :
   - URL de la politique de confidentialité : `https://marack69.github.io/Roadtriphelper/confidentialite.html`
   - URL de suppression des données : `https://marack69.github.io/Roadtriphelper/suppression-donnees.html`  
     Le callback Worker reste disponible :  
     `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/facebook/suppression`
   - URL du site : `https://marack69.github.io/Roadtriphelper/`
6. Permissions : **`public_profile` seulement**. Ne demande pas l'adresse courriel. Sur une app Consommateur, `public_profile` a un accès avancé automatique, sans vérification d'entreprise. Passe quand même le niveau d'accès à avancé dans le tableau de bord si Meta le laisse d'abord en accès standard.
7. Mode Live : obligatoire pour que des personnes sans rôle sur l'app puissent se connecter. Meta exige alors l'URL de confidentialité et l'URL de suppression des données.
8. Copie l'identifiant de l'app et la clé secrète. Ne les mets jamais dans le dépôt.

Les pages `confidentialite.html` et `suppression-donnees.html` doivent être en ligne sur GitHub Pages **avant** de passer l'app Facebook en Live. Remplis le contact **À COMPLÉTER** dans ces pages. Tant que ce contact n'est pas rempli, ces deux pages portent `noindex`.

## 2. X (developer.x.com)

L'API X est **payante à l'usage**, sans palier gratuit. Une lecture utilisateur coûte environ **0,01 $ par ressource**. Tarifs : [https://docs.x.com/x-api/getting-started/pricing](https://docs.x.com/x-api/getting-started/pricing). Pour cette raison, le bouton X est caché par défaut. Les routes Worker restent intactes si tu réactives plus tard `LIAISON_X_ACTIVE`.

1. Ouvre [https://developer.x.com](https://developer.x.com) et connecte-toi.
2. Crée un projet et une app.
3. Active OAuth 2.0. Type : **Web App**, client **confidentiel** (l'app a un secret).
4. URL de rappel (callback) exacte :

   `https://jeu-des-noms-amis.marack.workers.dev/v1/auth/x/retour`

5. URL du site : `https://marack69.github.io/Roadtriphelper/`
6. Permissions / scopes : lecture seulement. Le Worker demande `users.read tweet.read`.
7. Copie le Client ID et le Client Secret OAuth 2.0. Pas les clés OAuth 1.0.

Rien de payant n'a été activé ici.

## 3. Secrets Wrangler

Dans le dossier `amis-worker/`, une commande à la fois. Colle la valeur quand Wrangler la demande. Ne l'écris pas dans un fichier du dépôt.

```bash
npx wrangler secret put X_CLIENT_ID
npx wrangler secret put X_CLIENT_SECRET
npx wrangler secret put FB_APP_ID
npx wrangler secret put FB_APP_SECRET
```

Ces commandes envoient les secrets au Worker déjà créé. Si le Worker n'est pas encore déployé, crée d'abord la base D1, remplace `A_REMPLIR`, applique le schéma, **puis** déploie, **puis** pose les secrets. Le déploiement n'est pas fait dans cette version.

Les Durable Objects SQLite du Worker amis suivent les [tarifs Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/). Le forfait Workers Free n'accepte que le stockage SQLite.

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

- Casse réelle de l'URL GitHub Pages (`Roadtriphelper` ou `roadtriphelper`) : **À VÉRIFIER**.
- Le Worker amis n'est pas déployé. Les redirections OAuth n'ont pas été essayées contre X ni Facebook.

# Le jeu des noms

Petite application statique pour le navigateur Chromium de la voiture.
Deux onglets :

- **Test micro** — sonde go / no-go. Le passager voit si le micro reste vivant quand on passe en Drive ou quand la voiture roule.
- **Mini jeu des noms** — à la voix quand le navigateur sait reconnaître le français, sinon au clavier.

Aucun outil de construction, aucune dépendance. Les noms passent par un relais Grok déjà publié (`https://jeu-des-noms-relais.marack.workers.dev`, `js/config.js`). Aucune clé n'est dans le dépôt. Si le relais ne répond pas, s'il est trop lent, ou si l'appareil est hors ligne, le jeu l'annonce une fois par partie, puis vérifie les noms avec la liste locale (comportement Essentiel). Dès que le relais répond de nouveau, le mode Pro reprend, sans répéter le message. Le journal (`/journal`) en échec reste silencieux.
Le vumètre reste dans l'appareil. La reconnaissance vocale de Chrome et d'Edge, elle, envoie en général la parole à un service du navigateur : c'est écrit à l'écran et dans le rapport.

## Lancer sur un ordinateur

`http://localhost` est un contexte sécurisé : Chrome y autorise le micro.
Une adresse IP (`http://192.168.x.x`) ne l'est pas, et le micro sera refusé.

```bash
python3 -m http.server 8741
```

Ouvrir <http://localhost:8741/>.

Les essais de la règle : <http://localhost:8741/tests.html>.
L'en-tête doit afficher PASS. En ligne de commande, si Node est installé :

```bash
node js/tests.js
node tools/banc-validation.js
node tools/banc-validation.js . 20261226 strict
```

## Héberger en HTTPS

Le micro de la Tesla exige HTTPS. Un fichier ouvert en `file://`, ou un site en HTTP, ne peut pas appeler `getUserMedia`.

Déposer le dossier tel quel chez un hébergeur de fichiers statiques. Il n'y a pas de commande de build.

### GitHub Pages

1. Pousser ce dossier sur la branche publiée (`main` ou `gh-pages`).
2. Réglages du dépôt → Pages → déployer depuis cette branche. Dossier : `/` (racine).
3. L'adresse ressemble à `https://<utilisateur>.github.io/<dépôt>/`. Le sous-dossier est prévu : les liens (`css/`, `js/`, `tests.html`) sont relatifs, sans barre au début.
4. Le fichier `.nojekyll` est là pour que Pages serve les fichiers tels quels.

GitHub Pages n'envoie pas d'en-têtes personnalisés. Le rapport affichera alors SharedArrayBuffer et l'isolation à « non » ou « bloqué ». Le micro, lui, fonctionne quand même.

### Netlify

1. Glisser le dossier dans l'interface Netlify, ou relier le dépôt Git.
2. Réglage de build : commande vide, dossier publié = la racine.
3. Le fichier `_headers` active l'isolation (`Cross-Origin-Opener-Policy` et `Cross-Origin-Embedder-Policy`), ce qui débloque `SharedArrayBuffer`.

### Cloudflare Pages

1. Créer un projet Pages. Commande de build vide, dossier de sortie = la racine.
2. Le même fichier `_headers` est reconnu.

### Vercel

1. Importer le dépôt. Framework : Other. Commande de build vide.
2. `vercel.json` envoie les mêmes en-têtes.

Si un hébergeur réagit mal à l'isolation, retirer les deux lignes COOP / COEP. Le reste de l'application continue de fonctionner ; seul le test SharedArrayBuffer restera bloqué.

## Tester dans la Tesla

1. Ouvrir le navigateur de la voiture et aller sur l'adresse HTTPS.
2. Rester sur l'onglet **Test micro**. Le passager mène l'essai. La personne au volant ne touche pas à l'écran.
3. Appuyer sur **Activer le micro** et accepter la permission si elle s'affiche. Parler : la barre de niveau doit bouger.
4. Appuyer sur **Stationné**.
5. Passer en Drive. Le passager appuie sur **En Drive**.
6. Rouler un peu. Le passager appuie sur **En mouvement**.
7. Lire le journal, une ligne par seconde :
   - `LIVE` : la piste est encore active. Un niveau près de zéro veut seulement dire que personne ne parle.
   - `mute`, `ended` ou `PAS LIVE` : la voiture a coupé le micro.
   - un trou dans les `+… s` : le navigateur a ralenti la page.
   - `VISIBILITÉ hidden`, `PAGE freeze` ou `pagehide` : la page a été mise en veille.
8. Lire le code court à l'écran. **Copier le rapport** met le journal complet dans le presse-papiers quand le navigateur le permet. Sinon, ouvrir « Voir le rapport complet » et sélectionner le texte à la main.

Le journal de l'onglet est gardé dans `sessionStorage` : un rechargement de la même page ne l'efface pas. Fermer l'onglet l'efface. **Effacer le journal** demande une confirmation, pour ne pas perdre l'essai par un faux toucher.

Liste à cocher, mode par mode, pour le passager : [docs/essai-tesla.md](docs/essai-tesla.md).

## Sur un téléphone

1. Publier en HTTPS, puis ouvrir l'adresse dans Chrome ou Edge. Safari iOS reconnaît parfois la parole sur l'appareil. Chrome et Edge passent souvent par un serveur : le rapport le dit.
2. Autoriser le micro. Sur l'onglet du jeu, dire « Nouvelle partie » ou toucher le bouton. Le nombre de joueurs, chaque nom et le type de partie sont notés tout de suite, sans « C'est bon? ». Si le navigateur bloque le micro avant un contact, le premier toucher n'importe où ouvre l'écoute.
3. À chaque tour, elle annonce « À toi, …, un prénom qui commence par … » et écoute. Le nom reconnu est noté directement. **Écouter le nom** réessaie le tour. Le champ en dessous sert à taper un nom, qui est noté directement.
4. Si le navigateur n'a pas `SpeechRecognition` (possible dans la Tesla), un message le dit et on tape les noms. La synthèse vocale annonce quand même les tours si une voix française est installée.
5. La même adresse HTTPS sert ensuite dans la voiture. Garder la barre oblique finale du sous-dossier (`…/dépôt/`).

La voix préférée est une voix `fr-CA` (Amélie, Denise, Caroline, Claude, ou Google français du Canada), sinon une autre voix `fr-*`.

## Règle du jeu des noms

On entre le nom complet d'une célébrité. La première lettre du **nom de famille** devient la lettre obligatoire du **prénom** suivant.

- `Céline Dion` → D
- `Marc Messier` → M
- `Madonna` → A (un seul mot : on prend la **dernière** lettre)
- `Charles de Gaulle` → G (`de`, `du`, `des`, `la`, `le`, `van`, `von`, `di`, `da` sont ignorés)
- `Robert Downey Jr.` → D (`Jr`, `Sr`, `II`, `III` sont ignorés)
- `Ludwig van Beethoven` → B
- `Marie Lévesque-Côté` → L (trait d'union : première partie seulement)

La comparaison ignore les accents et les majuscules : É vaut E. Un prénom qui ne commence pas par la lettre demandée est refusé, avec un message, et le tour ne change pas.

Un nom n'est accepté que s'il désigne une personne ou un personnage connu. Avant Wikidata, la page compare le son du nom entendu à une liste locale (`data/celebrites.json`, chargée au début de la partie). Le mode **Pro** (le défaut) envoie les noms les plus proches au relais `/valider` et n'accepte une réponse que si c'est l'un de ces noms, ou si elle passe les contrôles déjà en place. Le mode **Essentiel**, dans À propos, ne fait pas cet appel : il n'accepte un nom de la liste que si le prénom et le nom de famille correspondent tous les deux, y compris dans l'ordre inversé (« Layton Jack » pour Jack Layton). Le nom de famille seul ne suffit plus. Les fautes de transcription vocale (homophones, lettres muettes, doubles lettres, è/ai, c/k/qu) restent tolérées ; une lettre changée au hasard dans un nom connu est refusée. Les noms d'un seul mot et les alias déjà listés restent reconnus. Une phrase vide après les mots de remplissage (« Voilà », « Vas-y, c'est parti ») ne déclenche aucun appel. La page interroge aussi Wikidata (recherche, puis type humain ou personnage). Si Wikidata ne le trouve pas, elle demande « C'est qui, ça? » et cherche l'article Wikipédia avec le nom et la description, en français puis en anglais. Le titre trouvé doit rester proche du nom dit. La photo, quand elle existe, vient de Wikimedia Commons : elle s'affiche en grand quelques secondes (un toucher la ferme) et une vignette reste dans l'historique. Sans réseau, ou si la réponse tarde, seuls les noms déjà dans la liste locale passent, sans question.

Par défaut, les points vont au joueur dont c'est le tour. « C'est Anne », « ici Anne » ou « Anne dit … » donne la main à un prénom inscrit. De grosses pastilles font la même chose au doigt.

Modes, choisis dans le menu d'accueil (même gabarit : nom court et une ligne), à la voix ou par bouton. Chaque mode a une fiche « Comment jouer » de deux à quatre phrases, lue par Claudia avec la synthèse déjà utilisée pour ses phrases. **Écouter** relit la fiche, **Passer** lance le mode :

- **Chaîne des noms célèbres** — le mode classique, sans chrono.
- **Contre-la-montre** — la même chaîne, avec 15 secondes pour répondre (10 ou 20 au choix). Points Scrabble, plus 2 si la réponse arrive en moins de 5 secondes. Temps écoulé : 0 point, le tour passe, la lettre ne change pas. La partie s'arrête après 3 tours chacun. « Passe » fait passer le tour.
- **Défi du jour** — le même défi pour tout le monde, calculé dans l'appareil à partir de la date en heure de l'Est (`America/Toronto`). Dix noms, en commençant par la lettre du jour. Se joue seul ou à tour de rôle. Points habituels, moins 2 par nom refusé ou par passe. Fin après 10 noms ou 3 erreurs. Un seul essai compte par jour ; on peut rejouer pour le plaisir. Lancement par le bouton ou en disant « défi du jour ».
- **Catégorie imposée** — même chaîne que le mode classique. Avant la partie, on choisit acteurs, chanteurs ou sportifs, à la voix ou par bouton. Un nom hors catégorie est refusé, la lettre ne change pas. Un nom trouvé seulement par Wikidata passe si la description correspond clairement ; sinon Claudia demande oui ou non. Points habituels, plus 3 si le nom est peu courant (`p` ≤ 40 dans `data/celebrites.json`). La catégorie « Québécois » attend une meilleure couverture.
- **Solo contre Claudia** — un joueur contre Claudia, même chaîne. Claudia répond avec un nom de `data/celebrites.json`, jamais un nom déjà dit, sans Grok ni Wikidata. Le nom du joueur est validé comme d'habitude. Une catégorie (acteurs, chanteurs, sportifs) est facultative. Trois niveaux, d'après le champ `p` : facile `p` ≥ 120 (noms très connus), moyen `70` ≤ `p` ≤ 119, difficile `p` ≤ 69 (noms moins connus). Pour que ce soit jouable, Claudia « ne trouve pas » environ 1 fois sur 4 en facile, 1 fois sur 8 en moyen, et rarement en difficile (environ 1 fois sur 20) ; elle échoue toujours s'il ne reste aucun nom possible. Dans ce cas le joueur gagne la manche et marque +5. Points habituels pour chacun ; Claudia compte au classement. Fin quand le joueur dit « je passe » deux fois, ou après 10 tours chacun. Lancement par le bouton **Contre Claudia** ou en disant « contre Claudia », « solo » ou « against Claudia ».
- **Élimination** — même chaîne, 15 secondes pour répondre (chrono de contre-la-montre, pause pendant la validation, grâce). Temps écoulé, « passe », ou deux erreurs de suite : le joueur est hors jeu. Une bonne réponse remet le compteur d'erreurs à zéro. Un joueur éliminé n'est plus appelé ; il reste visible, barré. Le dernier encore en jeu gagne. Points habituels par nom accepté. Le classement suit l'ordre d'élimination (dernier en jeu = 1er), puis les points. Minimum deux joueurs. À un joueur, variante **survie** : combien de noms avant de bloquer. Claudia dit « Anne est hors jeu » puis appelle le suivant. Lancement par le bouton **Élimination** ou en disant « élimination », « elimination », « survie » ou « survival ».
- **Équipes** — deux équipes, inspiré de Heads Up! Noms par défaut « Équipe avant » et « Équipe arrière », modifiables et courts. Les joueurs inscrits sont répartis en alternance ; un toucher change un joueur d'équipe. Minimum deux joueurs, aucune équipe vide. Les tours alternent : le joueur suivant de l'équipe suivante. Lettre, refus d'un nom déjà dit, pointage Scrabble et doublement des initiales identiques, comme en classique. Si le sens inversé est actif, l'ordre des joueurs de chaque équipe s'inverse ; avec deux équipes, le tour passe toujours à l'autre équipe. Le total de chaque équipe s'affiche en grand, les points individuels en petit. Claudia annonce « Équipe avant, à toi Marc ». Fin comme le mode classique. Partage : « L'équipe avant gagne 84 à 61 ». **Défier un ami** est masqué dans ce mode : le défi porte un score individuel à battre, pas un match entre deux équipes. Le profil local et l'historique enregistrent la partie en mode équipes. Lancement par le bouton **Équipes** ou en disant « équipes », « mode équipes » ou « teams ».
- **Coopératif** — toute la voiture forme une équipe. Au départ, on choisit l'objectif : un total de points, ou enchaîner N noms, avant 3 erreurs. L'objectif suit le nombre de joueurs : pour 3 joueurs, 150 points ou 20 noms ; sinon `arrondi(150 × n / 3)` points ou `arrondi(20 × n / 3)` noms. Un seul total d'équipe s'affiche. Bonus +10 si chaque joueur a trouvé au moins un nom. Un nom refusé ou « je passe » compte comme erreur. Dire « aide » : Claudia rappelle la lettre (et la catégorie s'il y en a une), sans donner de nom et sans compter d'erreur. Fin : objectif atteint (victoire) ou 3 erreurs (défaite). Partage : « On a fait 162 points ensemble ». **Défier un ami** reste disponible : le lien `#defi=` porte le mode coopératif et le total d'équipe à battre. Lancement par le bouton **Coopératif** ou en disant « coopératif », « coop » ou « cooperative ».
- **Sens inversé** — option dans le menu des modes, désactivée par défaut. Si elle est cochée, un nom dont le prénom et le nom commencent par la même lettre (déjà doublé au pointage) inverse l'ordre des tours. Claudia dit « On change de sens ! » et l'écran l'indique. À 2 joueurs, le suivant ne change pas, mais l'annonce reste. En élimination, les joueurs hors jeu sont sautés dans les deux sens.
- **Vote des passagers** — option dans le menu des modes, désactivée par défaut. Si elle est cochée et qu'au moins un cellulaire est dans le salon (`?partie=CODE`), la fin de partie ouvre un vote pour le meilleur nom. Chaque cellulaire envoie un nom sur le même canal MQTT que le salon. L'écran de l'auto compte les votes ; la majorité tranche. En cas d'égalité, l'écran l'indique. L'hôte peut clore le vote. Sans cellulaire, ou si l'option est décochée, la fin de partie reste celle d'avant. Aucun appel au relais Grok.
- **Vrai ou faux nom** — hors ligne, à choisir dans le menu (ce n'est pas le mode par défaut). Le jeu montre un nom et le lit. Les joueurs disent si c'est une personne connue de `data/celebrites.json` ou un nom inventé. Un point pour la bonne réponse. Ensuite : vrai = nom et description ; faux = « Inventé ». Les faux sont fabriqués dans l'appareil (prénom d'une célébrité + nom d'une autre, nom québécois ou français inventé, une lettre changée) et jetés s'ils collent encore à une vraie entrée. Un joueur peut dire ou taper un nom pour piéger les autres : ce nom est jugé en validation stricte (nom ou alias exact, accents/casse/ponctuation pliés, ou ordre inversé). Aucune tolérance phonétique.

Le pointage Strict / Dégressif / Libre ci-dessous reste celui des répétitions, inchangé pour la chaîne classique.

- **Strict** — un nom déjà dit vaut 0 point.
- **Dégressif** — chaque répétition vaut la moitié de la précédente (1, puis 0,5, puis 0,25…).
- **Libre** — les répétitions comptent 1 point.

Le pointage est la somme Scrabble francophone des lettres du nom, sans accents : A E I L N O R S T U valent 1, D G M valent 2, B C P valent 3, F H V valent 4, J Q valent 8, K W X Y Z valent 10. Les espaces et les traits d'union ne comptent pas. Si le prénom et le nom commencent par la même lettre, comme Tina Turner, ce total est doublé. Un nom déjà dit dans la partie est refusé, sans point et sans changer la lettre. La liste repart à zéro à chaque nouvelle partie. Un ami rejoint avec le lien ?partie=CODE, sans refaire la configuration. En fin de partie, **Défier un ami** crée un lien `#defi=` (lettre, mode, score à battre) et un QR, sans serveur. Le surnom n'entre dans le lien que si la case est cochée. Un défi d'ami basé sur le défi du jour ne compte pas pour la série. Pendant son tour, l'auto n'écoute pas. Quand un cellulaire est dans la partie, la prise enregistrée au micro est déposée sur le relais le temps de la partie et rejouée aux autres appareils. L'appareil qui vient de parler ne se la réécoute pas, et une partie sans cellulaire ne rejoue rien. Le micro ne s'ouvre pas pendant cette lecture. La musique de fond se tait le temps de la voix. Rien de cet extrait n'entre dans le journal. Les délais sont regroupés dans Config.DELAIS. Un nom ambigu déclenche une question « Qui ? » au lieu de boutons.

## Portrait et langue

Le portrait de Claudia est une vidéo, sous `assets/claudia/` : `arrivee`, `depart`, `idle`, `bon`, `refus`, `taquin`, plus l'affiche `portrait.jpg`. Le mur de pierre, le cadre doré et les deux torches sont dans `assets/decor/`. L'arrivée et le départ ont un petit carillon, coupé par « Carillon du portrait ». Les autres extraits n'ont pas de piste sonore. La boucle `assets/musique/fond-claudia-synthwave.ogg` démarre au bouton Commencer, joue en boucle à son niveau d'origine, et s'arrête au retour à l'accueil. L'interrupteur « Musique de fond » est dans À propos, à côté du carillon, activé par défaut (`rth-musique`). La voix n'est plus coupée par un court délai de sécurité : on attend qu'elle commence, puis qu'elle finisse. Les boutons FR et EN changent les textes, la voix et la reconnaissance. Le français reste le défaut. En anglais, les phrases viennent de la banque locale : le relais `/phrase` n'est pas appelé. `/comprendre` reçoit quand même `langue`.

## Fichiers

- `index.html` — l'application
- `css/styles.css`
- `js/noms.js` — règle des lettres, sans interface
- `js/sons.js` — recherche par le son, sans interface
- `js/personnes.js` — vérification Wikidata, repli Wikipédia et photo Commons
- `data/celebrites.json` — noms connus pour la recherche par le son (Wikidata, CC0)
- `data/categories.json` — table nom → catégories, tirée des descriptions locales. Un dramaturge, un politicien ou un écrivain n'entre pas chez les acteurs du seul fait d'avoir joué ; un compositeur n'entre pas chez les chanteurs.
- `tools/generer-celebrites.js` — reconstruit cette liste
- `tools/generer-categories.js` — reconstruit `data/categories.json` sans réseau
- `tools/banc-validation.js` — banc hors ligne de la validation Essentiel (vrais noms, faux noms). `node tools/banc-validation.js` depuis la racine ; une 2e graine : `node tools/banc-validation.js . 31415926`. Mode strict : `node tools/banc-validation.js . 20261226 strict`
- `js/vrai-faux.js` — mode Vrai ou faux nom : questions, faux locaux et pièges, sans interface ni réseau
- `docs/essai-tesla.md` — liste à cocher pour un essai dans la Tesla
- `docs/accessibilite.md` — passe rapide sur Amis, Rejoindre et Vrai ou faux nom, et ce qui reste
- `js/categorie.js` — catégorie imposée : table, mots-clés, bonus et phrases, sans interface
- `js/solo.js` — solo contre Claudia : niveaux, choix local, échec, fin et phrases, sans interface
- `js/elimination.js` — élimination et survie : tours, erreurs, classement et phrases, sans interface
- `js/coop.js` — mode coopératif et ordre des tours (sens inversé), sans interface
- `js/equipes.js` — mode équipes : répartition, alternance, totaux et phrases, sans interface
- `js/vote.js` — vote des passagers en fin de partie, sans interface
- `js/modes.js` — menu des modes et fiches « Comment jouer », sans interface ni réseau
- `js/ecoute.js` — reprise de l'écoute après une coupure
- `js/locuteur.js` — qui parle, à partir du tour ou d'un prénom inscrit
- `js/salon.js` — code de partie, joueurs au cellulaire, tour à distance
- `js/transport.js` — relais remplaçable (mémoire pour les essais, MQTT public pour le prototype)
- `js/memoire.js` — noms ajoutés, d'abord dans le navigateur, remplaçable par un service partagé
- `js/config.js` — adresse du relais Grok
- `js/relais.js` — appels `/comprendre`, `/phrase` et `/noms`, avec un seul nouvel essai
- `js/claudia.js` — expressions et phrases de la maîtresse de jeu
- `js/musique.js` — quand la musique de fond part et s'arrête
- `js/rejeu.js` — quand rejouer une prise aux joueurs qui ne sont pas au même endroit
- `js/partage.js` — texte et liens de partage en fin de partie
- `js/profil.js` — profils et historique locaux, dans le navigateur seulement
- `js/amis.js` — code d'ami, liste d'amis et classement du défi du jour. Seul fichier client qui joint `https://jeu-des-noms-amis.marack.workers.dev`.
- `amis-worker/` — Worker Cloudflare séparé (D1 + Durable Objects SQLite) pour les amis, la présence et les parties rejoignables. Distinct du relais `jeu-des-noms-relais`.
- `confidentialite.html` — politique de confidentialité
- `suppression-donnees.html` — instructions de suppression des données
- `docs/liaison-comptes.md` — étapes pour créer les apps Facebook et X, puis poser les secrets
- `js/chrono.js` — contre-la-montre : durée, bonus, pause et fin, sans interface
- `js/defi.js` — défi du jour : date de l'Est, lettre, points, fin et série, sans interface
- `js/defi-ami.js` — défi lancé à un ami par lien `#defi=`, sans serveur
- `js/vendor/qrcode.js` — générateur QR local (Kazuhiko Arase, MIT)
- `assets/musique/fond-claudia-synthwave.ogg` — boucle jouée telle quelle

Claudia est un personnage ouvert d'[anabology](https://claudia.gallery), généré par IA. Les phrases viennent de Grok. Le jeu est non officiel. Claudia est toujours adulte.
- `js/app.js` — micro, capacités, jeu et voix
- `js/panne-relais.js` — panne, lenteur ou hors ligne du relais : un message, validation locale, retour au relais
- `sw.js` — service worker : cache hors ligne de l'application, portée du dossier du site
- `tests.html` et `js/tests.js` — essais de la règle
- `_headers`, `vercel.json` — en-têtes HTTPS pour l'isolation
- `.nojekyll` — pour GitHub Pages

## Amis et classement (B12, B13)

Les fonctions en ligne sont **désactivées par défaut**. À la création du profil en ligne, le jeu demande seulement l'année de naissance. Cette année reste dans l'appareil : elle n'est pas envoyée au serveur.

Loi 25 : un renseignement d'un mineur de moins de 14 ans demande le consentement d'un parent. Comme seule l'année est connue, une personne née en (année en cours − 14) peut encore avoir 13 ans. Choix prudent : 14 ans certains seulement si `année en cours − année de naissance ≥ 15`. Exemple en 2026 : née en 2011 = 14 ans certains, case « J'accepte » ; née en 2012 ou 2013 = écran « Demande à un parent ».

Données envoyées, seulement après consentement : surnom, code d'ami, scores du défi du jour. Aucun prénom réel, aucune voix, aucune position. Pas de classement public mondial : le classement du jour et de la semaine ne montre que les amis acceptés.

Si les fonctions en ligne sont activées, et si le joueur a 14 ans ou plus (ou le consentement d'un parent), les boutons **Lier mon compte Facebook** et **Lier mon compte X** restent dans le code, mais ils sont cachés par défaut (`LIAISON_FACEBOOK_ACTIVE` et `LIAISON_X_ACTIVE` dans `js/config.js`) tant que la liaison n'est pas configurée. L'API X est payante à l'usage. La liaison passe par le Worker, sans SDK Facebook dans la page. Le serveur ne garde que le fournisseur, l'identifiant externe, le nom affiché et la date. Aucun jeton d'accès n'est conservé. Les boutons de partage en fin de partie restent ceux d'avant.

Présence : un ami accepté voit **En ligne** (application ouverte, battement toutes les 45 s, expiration après 2 min), **En partie** ou **Hors ligne**. Le réglage **Me montrer en ligne** est désactivé par défaut (Loi 25, paramètres les plus protecteurs). Tant qu'il n'est pas coché, une partie « Ouverte aux amis » n'apparaît pas dans la liste des amis. Le Worker refuse le battement et l'entrée dans une salle si le profil n'a pas l'indicateur 14 ans et plus ou consentement parental. L'année de naissance n'est pas envoyée. Un profil peut créer au plus 6 salles par heure. Un inconnu ne voit rien.

Parties rejoignables : l'hôte peut ouvrir sa partie aux amis. Modes compatibles : Classique, Contre-la-montre, Catégorie, Coopératif, Équipes, Élimination. Modes laissés en local : Défi du jour, Solo contre Claudia, Vrai ou faux nom, Défi d'un ami. Dans la liste d'amis, **Rejoindre** (au moins 48 px) apparaît si un ami a une partie ouverte. Les tours alternent entre appareils. Chaque appareil garde son micro et sa synthèse vocale. L'appareil qui a la parole valide le nom ; l'hôte arbitre et reste l'autorité de l'état. Si un joueur distant se déconnecte, son tour est passé ; il peut revenir. L'hôte peut retirer un joueur. Maximum 8 joueurs. Le Worker utilise des Durable Objects SQLite et le WebSocket Hibernation, avec repli en polling HTTP. Forfait gratuit : [tarifs Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/).

Si le serveur ne répond pas, ou s'il n'est pas encore déployé, les boutons en ligne sont cachés ou le jeu indique « Fonctions en ligne indisponibles ». Le jeu local continue.

Politique de confidentialité : [confidentialite.html](confidentialite.html). Suppression des données : [suppression-donnees.html](suppression-donnees.html). Pour créer les apps et poser les secrets : [docs/liaison-comptes.md](docs/liaison-comptes.md).

Si le serveur ne répond pas, ou s'il n'est pas encore déployé, le menu Amis l'indique et le jeu continue.

### Déployer `amis-worker` (forfait gratuit, Durable Objects SQLite)

Ne pas toucher au Worker `jeu-des-noms-relais`. Dans le dossier `amis-worker/` :

```bash
npx wrangler d1 create jeu-des-noms-amis
```

Copier le `database_id` renvoyé dans `amis-worker/wrangler.toml` (remplacer `A_REMPLIR`). Puis :

```bash
npx wrangler d1 execute jeu-des-noms-amis --remote --file=./schema.sql
npx wrangler deploy
```

L'adresse prévue est `https://jeu-des-noms-amis.marack.workers.dev`. CORS : seulement l'origine `https://marack69.github.io`. Essais sans déployer : `node amis-worker/test.js`.

Si la base D1 existe déjà, appliquer aussi `migration-presence.sql` (présence, indicateur d'âge, plafond de salles). Les Durable Objects SQLite (`SallePartie`, `new_sqlite_classes`) sont déclarés dans `wrangler.toml`. Sur le forfait Workers Free, seuls ces Durable Objects SQLite sont disponibles. Aucun `wrangler deploy` n'est lancé depuis ce dépôt.

Les secrets `X_CLIENT_ID`, `X_CLIENT_SECRET`, `FB_APP_ID` et `FB_APP_SECRET` se posent avec `npx wrangler secret put`, jamais dans le code. Détail : [docs/liaison-comptes.md](docs/liaison-comptes.md).

## Jeu hors ligne

Après une première visite en HTTPS (ou sur `localhost`), le service worker `sw.js` garde l'application et `data/celebrites.json` dans l'appareil. On peut alors jouer en Essentiel, et dans les modes qui n'ont pas besoin du réseau, même sans signal. L'enregistrement ne se fait qu'en HTTPS ou sur localhost ; si le navigateur n'a pas de service worker, le jeu continue sans cache.

Le nom du cache contient la VERSION (`jeu-des-noms-` + numéro). `index.html` et `js/version.js` passent d'abord par le réseau, avec repli sur le cache. Le reste est servi depuis le cache, et un nouveau numéro de VERSION ouvre un nouveau cache. À l'activation, les anciens caches de ce jeu sont effacés ; `skipWaiting` et `clients.claim` évitent de rester coincé sur une vieille version. Les appels au relais et au Worker amis ne sont jamais mis en cache.

La musique de fond n'est plus téléchargée à l'ouverture du menu : elle part au début de la partie.

## Version des fichiers

GitHub Pages garde chaque fichier environ dix minutes. Le numéro unique est dans `js/version.js`. Il est recopié sur les liens locaux de `index.html` et `tests.html`, sur les photos du décor dans le CSS, sur les clips du portrait, et dans `sw.js`. Pour le faire avancer avant une mise en ligne : `node tools/bump-version.js`. La page HTML et `js/version.js` sont demandés au réseau d'abord ; dès qu'ils se rechargent, le CSS, les scripts, les vidéos et les décors arrivent avec le nouveau numéro.

## Activer GitHub Pages

Ouvrir **Settings** > **Pages**, choisir **Deploy from a branch**, branche `main`, dossier `/` (root).

L'adresse attendue est https://marack69.github.io/roadtriphelper/.

© 2026 Eric Massicotte. Tous droits réservés. Aucune licence n'est accordée pour copier, modifier ou redistribuer ce code.

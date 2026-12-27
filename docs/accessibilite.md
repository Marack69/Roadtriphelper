# Accessibilité — passe v-21

Passe sur les restes de la v-20, plus le zoom à 200 %.
Le look or / sombre est conservé. Les boutons du bas de l’écran Amis restent lisibles (texte clair sur fond sombre, contour or). « Retour au jeu » reste doré et lisible.

## Corrigé dans cette passe

- Contraste du texte courant : les couleurs déjà en place (`#f4f6f8`, `#c5ced8`, `#9aa6b4`, or) tiennent le seuil WCAG AA 4,5:1 sur le fond sombre.
- Noms accessibles : année de naissance, surnom, code de récupération, titre Rejoindre, boutons Vrai / Faux, Rejoindre / Accepter / Refuser dans les listes d’amis.
- Cibles d’au moins 48 px sur Amis, Rejoindre et Vrai ou faux nom, y compris le micro et Terminer dans ce mode.
- Ordre de tabulation de l’écran Amis aligné sur l’ordre visuel : code, ajout, liste, demandes, puis les boutons du bas.
- Focus visible déjà en place (`:focus-visible`, contour or 3 px).
- Messages d’erreur et d’attente de Rejoindre annoncés (`role="alert"` / `role="status"`).
- `prefers-reduced-motion` : animations et transitions coupées ou réduites (flammes, lueurs, portrait, effets de bouton). Les vidéos d’arrivée restent en image fixe (`portrait.jpg`).
- Listes d’amis et de demandes : vrais `ul` / `li`, même rendu visuel.
- Cases non cochées (ex. « Me montrer en ligne ») : bordure or `#f0d48a` d’au moins 3:1 contre le fond sombre.
- QR d’ami sur téléphone (360×740) : 160 px de côté, sans chevauchement, pour un scan à environ 1 m.
- Zoom à 200 % (équivalent 640×400 CSS) : les écrans menu, partie, Amis, Rejoindre et Vrai ou faux nom se parcourent sans contenu coupé.

## Ce qui reste

- Pas d’audit WCAG complet des autres écrans (accueil hors menu, vote, pages légales, À propos).
- Pas d’essai avec un lecteur d’écran réel (VoiceOver, NVDA, TalkBack) ni dans le navigateur de la Tesla.
- L’ordre de focus du menu hamburger et du reste du jeu n’a pas été revu dans cette passe.
- Le QR de récupération suit la même taille que le QR d’ami ; il n’a pas été mesuré à part pour un scan à 1 m hors téléphone.

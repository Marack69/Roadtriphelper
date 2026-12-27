# Accessibilité — passe v-20

Passe rapide sur trois écrans : **Amis**, **Rejoindre**, **Vrai ou faux nom**.
Le look or / sombre est conservé. Les boutons du bas de l’écran Amis restent lisibles (texte clair sur fond sombre, contour or).

## Corrigé dans cette passe

- Contraste du texte courant : les couleurs déjà en place (`#f4f6f8`, `#c5ced8`, `#9aa6b4`, or) tiennent le seuil WCAG AA 4,5:1 sur le fond sombre.
- Noms accessibles : année de naissance, surnom, code de récupération, titre Rejoindre, boutons Vrai / Faux, Rejoindre / Accepter / Refuser dans les listes d’amis.
- Cibles d’au moins 48 px sur ces trois écrans, y compris en 360×740 et sur les hauteurs courtes.
- Ordre de tabulation de l’écran Amis aligné sur l’ordre visuel : code, ajout, liste, demandes, puis les boutons du bas.
- Focus visible déjà en place (`:focus-visible`, contour or 3 px).
- Messages d’erreur et d’attente de Rejoindre annoncés (`role="alert"` / `role="status"`).

## Ce qui reste

- Pas d’audit WCAG complet des autres écrans (accueil, partie classique, vote, pages légales, À propos).
- Pas d’essai avec un lecteur d’écran réel (VoiceOver, NVDA, TalkBack) ni dans le navigateur de la Tesla.
- Le code QR d’ami fait 48 px de côté sur téléphone : lisible comme image, trop petit pour être scanné confortablement.
- Les listes d’amis sont des `div` avec `role="list"` plutôt que des listes natives `ul` / `li`.
- `prefers-reduced-motion` n’est pas encore pris en compte (portrait, billboard, torches).
- Le zoom texte à 200 % n’a pas été vérifié sur ces trois écrans.
- L’ordre de focus du menu hamburger et du reste du jeu n’a pas été revu dans cette passe.
- Les cases à cocher gardent le style « interrupteur » du jeu ; le contraste de l’état décoché n’a pas été mesuré séparément.
- En partie « Vrai ou faux nom », le bouton micro et le bouton Terminer suivent encore les règles de hauteur des autres modes.

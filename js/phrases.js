/* Phrases FR/EN. Le français est la langue par défaut. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Phrases = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var BANKS = {
    fr: {
      tour: [
        "{prenom}, en {lettre} !",
        "{prenom}, trouve en {lettre} !",
        "{prenom}, la lettre {lettre} !",
        "À toi {prenom}, en {lettre} !",
        "{prenom}, cherche en {lettre} !"
      ],
      relance: [
        "Allez {prenom}, un nom en {lettre} !",
        "{prenom}, je t'écoute !",
        "Un nom en {lettre}, {prenom} !",
        "{prenom}, lance-toi !",
        "Allez, la lettre {lettre} !"
      ],
      taquin: [
        "{prenom}, toujours rien ?",
        "Réveille-toi, {prenom} !",
        "Un effort, {prenom} !",
        "{prenom}, un indice ?",
        "On attend, {prenom} !"
      ],
      passe: [
        "{prenom}, on passe ?",
        "Je passe ton tour !",
        "Tour suivant, {prenom} !",
        "On saute, {prenom} !",
        "Pas grave, on passe !"
      ],
      bon: [
        "Oui, super nom !",
        "Bravo, j'adore !",
        "Excellent, continue !",
        "Beau nom, bravo !",
        "Oui, bien joué !"
      ],
      inconnu: [
        "Je ne connais pas, essaie un autre.",
        "Inconnu, un autre nom.",
        "Pas celui-là, essaie encore."
      ],
      refus: [
        "Pas celui-là !",
        "Hmm, réessaie !",
        "Non, un autre !",
        "Presque, encore !",
        "Raté, recommence !"
      ]
    },
    en: {
      tour: [
        "{name}, with {letter}!",
        "{name}, find one with {letter}!",
        "{name}, the letter {letter}!",
        "Your turn {name}, with {letter}!",
        "{name}, hunt one down with {letter}!"
      ],
      relance: [
        "Come on {name}, a name with {letter}!",
        "{name}, I'm listening!",
        "A name with {letter}, {name}!",
        "{name}, go for it!",
        "Come on, the letter {letter}!"
      ],
      taquin: [
        "{name}, still nothing?",
        "Wake up, {name}!",
        "Make an effort, {name}!",
        "{name}, want a hint?",
        "We're waiting, {name}!"
      ],
      passe: [
        "{name}, shall we skip?",
        "I'm skipping your turn!",
        "Next turn, {name}!",
        "Skipping you, {name}!",
        "No worries, moving on!"
      ],
      bon: [
        "Yes, great name!",
        "Bravo, I love it!",
        "Excellent, keep going!",
        "Nice name, well done!",
        "Yes, well played!"
      ],
      inconnu: [
        "I don't know that one, try another.",
        "Unknown, another name.",
        "Not that one, try again."
      ],
      refus: [
        "Not that one!",
        "Hmm, try again!",
        "No, another one!",
        "Almost, once more!",
        "Missed, try again!"
      ]
    }
  };

  var TEXT = {
    fr: {
      turnFree: "{prenom}, à toi !",
      qui: "Qui ça ?",
      quiHeard: "C'est qui, {heard} ?",
      quiMore: "Hmm, plus de détails ?",
      quiFail: "Pas trouvé, on passe !",
      quiTell: "Dis-moi qui c'est.",
      already: "Déjà dit, {prenom}.",
      verif: "Je ne peux pas vérifier pour l'instant, essaie un autre nom.",
      relaisPanne: "Connexion perdue : je vérifie les noms avec la liste de l'auto.",
      doubles: "Lettres doubles, points doubles !",
      gameOver: "Fin de la partie.",
      rankingTitle: "Classement",
      rankingNamesOne: "1 nom",
      rankingNamesMany: "{n} noms",
      shareX: "Partager sur X",
      shareFacebook: "Partager sur Facebook",
      shareQrHint: "Scanne pour ouvrir ce résultat",
      shareQrHintGame: "Scanne pour ouvrir le jeu",
      shareQrLabel: "Code QR du résultat",
      shareQrLabelGame: "Code QR du jeu",
      shareAnonymous: "Sans les prénoms",
      shareQrGame: "Ouvrir le jeu sur le téléphone",
      shareQrResult: "Partager ce résultat",
      shareQrHintFriend: "Scanne pour ouvrir ce défi",
      shareQrLabelFriend: "Code QR du défi",
      challengeFriend: "Défier un ami",
      challengeNickname: "Inclure mon surnom",
      challengeAccept: "Relever le défi",
      challengeTitle: "Défi d'un ami",
      resultTitle: "Résultat partagé",
      resultOpen: "Ouvrir le jeu",
      myGames: "Mes parties",
      myGamesEmpty: "Aucune partie enregistrée sur cet appareil.",
      myGamesStats: "{parties} parties · {victoires} victoires · meilleur {score}",
      myGamesStatsOneParty: "{parties} partie · {victoires} victoires · meilleur {score}",
      myGamesStatsOneWin: "{parties} parties · {victoires} victoire · meilleur {score}",
      myGamesStatsOneBoth: "{parties} partie · {victoires} victoire · meilleur {score}",
      birthYear: "Année de naissance (optionnelle)",
      birthYearSave: "Enregistrer l'année",
      birthYearLater: "Plus tard",
      friends: "Amis",
      friendsTitle: "Amis",
      friendsYear: "Année de naissance",
      friendsYearNote: "Seulement l'année. Elle reste dans cet appareil et n'est pas envoyée.",
      friendsYearOk: "Continuer",
      friendsAcceptText: "Les fonctions en ligne envoient un surnom, un code d'ami et les scores du défi du jour. Aucun prénom réel, aucune voix, aucune position, aucune année de naissance.",
      friendsAccept: "J'accepte",
      friendsActivate: "Activer les amis en ligne",
      friendsParentTitle: "Demande à un parent",
      friendsParentText: "Les fonctions en ligne sont fermées tant qu'un parent n'a pas donné son accord. Si le parent accepte, le jeu enverra un surnom, un code d'ami et les scores du défi du jour. L'année de naissance reste ici. Aucun prénom réel, aucune voix, aucune position.",
      friendsParentAccept: "Un parent accepte les fonctions en ligne",
      friendsMyCode: "Mon code d'ami",
      friendsAdd: "Ajouter un ami",
      friendsAsk: "Demander",
      friendsSayCode: "Dire le code",
      friendsRequests: "Demandes reçues",
      friendsList: "Mes amis",
      friendsDay: "Classement du jour",
      friendsWeek: "Classement de la semaine",
      friendsRecover: "Code de récupération",
      friendsRecoverHint: "Montre ce code QR pour retrouver le profil sur un autre appareil.",
      friendsRestore: "Restaurer un profil",
      friendsRestoreOk: "Restaurer",
      friendsSaveNick: "Enregistrer",
      friendsDelete: "Supprimer mon profil en ligne",
      friendsDeleteAsk: "Supprimer mon profil en ligne ?",
      friendsSend: "Envoyer mon résultat à mes amis",
      friendsOffline: "Le serveur des amis ne répond pas. Le jeu continue.",
      friendsUndeployed: "Le serveur des amis n'est pas encore en ligne. Le jeu continue.",
      friendsNeedProfile: "Crée d'abord ton profil d'ami.",
      friendsSent: "Résultat envoyé à tes amis.",
      friendsAlready: "Résultat déjà envoyé aujourd'hui.",
      friendsDisabled: "Les fonctions en ligne sont désactivées.",
      friendsLinkTitle: "Comptes liés",
      friendsLinkNote: "Lie Facebook ou X pour reconnaître ce profil. Le jeu ne garde que le nom affiché. Aucun jeton n'est conservé.",
      friendsLinkNoteFacebook: "Lie Facebook pour reconnaître ce profil. Le jeu ne garde que le nom affiché. Aucun jeton n'est conservé.",
      friendsLinkFacebook: "Lier mon compte Facebook",
      friendsLinkX: "Lier mon compte X",
      friendsUnlink: "Délier",
      friendsLinkOff: "La liaison des comptes n'est pas encore configurée.",
      friendsLinkOk: "Compte lié.",
      friendsLinkRefuse: "La liaison a été annulée.",
      friendsLinkError: "La liaison n'a pas fonctionné. Réessaie.",
      friendsLinkTaken: "Ce compte est déjà lié à un autre profil.",
      friendsUnlinked: "Compte délié.",
      friendsPrivacy: "Confidentialité",
      friendsDeleteData: "Suppression des données",
      friendsShowOnline: "Me montrer en ligne",
      friendsOnline: "En ligne",
      friendsInGame: "En partie",
      friendsOfflineStatus: "Hors ligne",
      friendsJoin: "Rejoindre",
      friendsOnlineOff: "Fonctions en ligne indisponibles",
      friendsOpenGame: "Ouverte aux amis",
      friendsConnected: "Connectés",
      friendsAcceptName: "Accepter",
      friendsRefuseName: "Refuser",
      friendsKick: "Retirer",
      friendsProposed: "Nom proposé",
      eraseData: "Effacer mes données",
      eraseAsk: "Effacer mes données ?",
      eraseYes: "Oui",
      eraseNo: "Non",
      replaySame: "Rejouer",
      goHome: "Accueil",
      left: "{prenom} est parti.",
      here: "{prenom} est là.",
      welcome: "Bienvenue, {prenom}.",
      floor: "{prenom} a la main.",
      yourTurn: "À toi.",
      addName: "Ajouter {prenom} ?",
      theirName: "Son nom ?",
      noPlayers: "Aucun joueur.",
      place0: "Premier", place1: "Deuxième", place2: "Troisième", place3: "Quatrième",
      place4: "Cinquième", place5: "Sixième", place6: "Septième", place7: "Huitième",
      howMany: "Combien de joueurs?",
      howManyAgain: "Je n'ai pas compris. Combien de joueurs?",
      playerName: "Joueur {n}, quel est ton nom?",
      nameAgain: "Je n'ai pas saisi le nom. Joueur {n}, quel est ton nom?",
      nameTaken: "Ce nom est déjà pris. Joueur {n}, quel est ton nom?",
      typeQuestion: "Quel type de partie? {type}.",
      typeOr: "Quel type de partie? {type}.",
      chronoAsk: "Combien de secondes? Dix, quinze ou vingt.",
      chronoLeft: "Il te reste cinq secondes.",
      chronoUp: "Temps écoulé.",
      chronoLabel: "Temps",
      chronoBonus: "Bonus rapidité, plus deux.",
      partyContre: "Contre-la-montre",
      partyClassic: "Chaîne des noms célèbres",
      partyDefi: "Défi du jour",
      partyCategorie: "Catégorie imposée",
      partySolo: "Solo contre Claudia",
      soloButton: "Contre Claudia",
      partyElimination: "Élimination",
      partySurvie: "Survie",
      eliminationButton: "Élimination",
      partyCoop: "Coopératif",
      coopButton: "Coopératif",
      partyEquipes: "Équipes",
      equipesButton: "Équipes",
      partyVraiFaux: "Vrai ou faux nom",
      vraiFauxButton: "Vrai ou faux nom",
      reverseToggle: "Sens inversé",
      voteToggle: "Vote des passagers",
      voteNote: "Désactivé par défaut. En fin de partie, les cellulaires du salon votent pour le meilleur nom. Sans cellulaire, rien ne change.",
      voteKicker: "Vote des passagers",
      voteTitle: "Meilleur nom de la partie",
      voteHintHost: "Les cellulaires votent. La majorité tranche.",
      voteHintGuest: "Touche le nom que tu préfères.",
      voteClose: "Clore le vote",
      voteSent: "Vote envoyé. En attente des autres.",
      voteBest: "Meilleur nom : {nom}",
      voteTie: "Égalité.",
      voteNone: "Aucun vote.",
      dailyChallenge: "Défi du jour",
      dailyAnnounce: "Défi du jour numéro {n} : dix noms, en commençant par la lettre {lettre}.",
      dailyReplay: "Tu peux rejouer pour le plaisir. Le résultat du jour reste le même.",
      dailyProgress: "{n} / 10 noms · {e} erreur",
      dailyProgressMany: "{n} / 10 noms · {e} erreurs",
      dailyStreak: "Série : {n} jour",
      dailyStreakMany: "Série : {n} jours",
      dailyCounted: "Résultat du jour gardé.",
      dailyHint: "Dix noms à partir de la lettre du jour. Moins 2 points par nom refusé ou par passe. Fin après 10 noms ou 3 erreurs.",
      dailyDoneNames: "Les dix noms sont trouvés.",
      dailyDoneErrors: "Trois erreurs : le défi s'arrête.",
      orNumber: "Ou tape le nombre",
      orName: "Ou tape le nom",
      orType: "Ou tape le type",
      orAnswer: "Ou tape la réponse",
      orFullName: "",
      chrome: "Pour jouer avec ta voix, ouvre ce jeu dans Chrome",
      micBlocked: "Le micro est bloqué. Touche l'écran pour réécouter, ou tape.",
      netLost: "La reconnaissance n'a plus le réseau. Touche l'écran pour réessayer.",
      micDead: "Le micro ne répond pas. Touche l'écran pour réessayer.",
      listenStopped: "L'écoute s'est arrêtée. Touche l'écran pour réessayer, ou tape.",
      tapNew: "Touche l'écran, puis dis « Nouvelle partie ».",
      connecting: "Connexion à la partie {code}…",
      following: "Tu suis la partie {code}.",
      noneOf: "Aucun de ceux-là",
      localLineDebut: "{prenom}, la lettre {lettre}.",
      localLineBon: "{nom}.",
      localLineRefus: "Pas celui-là.",
      localLineNext: "{prenom}.",
      localLineFin: "Fin de la partie.",
      localLineYes: "Oui.",
      pointOne: "point",
      pointMany: "points",
      marks: "{prenom} marque {points}.",
      turnOf: "Au tour de {prenom}",
      appTitle: "KeKun",
      letterTitle: "Lettre {lettre} — KeKun",
      firstRound: "Première manche — KeKun",
      newGame: "Nouvelle partie",
      commencer: "Commencer",
      terminer: "Terminer la partie",
      retry: "Réessayer",
      reglesCourtes: "Suivant : initiale du nom de famille, ou dernière lettre d’un mot seul.",
      cestParti: "C'est parti !",
      pasDeNom: "Je n'ai pas compris de nom, un nom en {lettre} !",
      pasDeNomLibre: "Je n'ai pas compris de nom, un nom !",
      nomInconnu: "Je ne connais pas ce nom, essaie un autre.",
      boutonFin: "Terminer",
      boutonQuitterPartie: "Quitter la partie",
      explain: "Explique-moi le jeu",
      repeatHelp: "Répéter l'aide",
      replay: "Réécouter la question",
      invite: "Inviter des amis",
      players: "Joueurs",
      history: "Historique",
      lastFound: "Dernier nom trouvé",
      testConnexion: "Test de connexion",
      copyReport: "Copier le rapport",
      seeDetails: "Voir les détails",
      lede: "Le vumètre reste dans l'appareil. Dans Chrome et Edge, la reconnaissance des noms peut envoyer la parole à un service du navigateur.",
      terms: "Conditions d'utilisation",
      termsClose: "Fermer",
      termsPassenger: "Ce jeu est fait pour les passagers. Le conducteur ne touche pas l'écran et garde les yeux sur la route. Quand la voiture roule, l'écran est réservé au passager.",
      termsVoice: "Le vumètre, le niveau du micro, reste sur l'appareil. Pendant l'écoute, y compris l'inscription, la voix peut partir pour la transcription : dans la Tesla, la prise est enregistrée puis envoyée au relais ; dans Chrome et Edge, la reconnaissance du navigateur peut envoyer la parole à un service du navigateur.",
      termsRights: "© 2026 Eric Massicotte. Tous droits réservés.",
      join: "Rejoindre",
      yourName: "Ton prénom",
      welcomeTitle: "Bienvenue",
      about: "À propos",
      backToGame: "Retour au jeu",
      claudiaTalks: "Claudia parle",
      claudiaSound: "Carillon du portrait",
      backgroundMusic: "Musique de fond",
      soundSearch: "Recherche par le son",
      soundHint: "Pro envoie les noms qui sonnent pareil au relais. Essentiel décide dans l'appareil, sans Grok.",
      listen: "Écouter",
      talk: "Je parle",
      pause: "Pause",
      paused: "En pause",
      pauseOk: "D'accord, on fait une pause.",
      pauseSuite: "Dis reprise pour continuer.",
      pauseHint: "Dis « reprise » pour continuer",
      reprendre: "Reprendre",
      voiceCommands: "Commandes vocales",
      roomCodeExplanation: "Donne ce code à tes amis pour qu'ils rejoignent la partie.",
      resumeOk: "On reprend.",
      ecoute: "J'écoute",
      thinking: "Je cherche",
      speaking: "Je parle",
      heard: "J'ai entendu : {texte}",
      scoreTitle: "Pointage",
      whoseTurn: "Au tour de",
      letterAsked: "Lettre demandée",
      partySpoken: "la chaîne des noms célèbres",
      partyLabel: "Chaîne des noms célèbres",
      rules: "Le prénom suivant commence par l’initiale du nom de famille : Stallone donne S. Un nom d’un seul mot, comme Madonna, donne sa dernière lettre. Les accents ne comptent pas. Un nom vaut la somme Scrabble de ses lettres. Si le prénom et le nom commencent par la même lettre, comme Tina Turner, les points sont doublés. Pendant un mois avec une catégorie, un nom de cette catégorie compte double, dans tous les modes ; si les deux bonus s’appliquent, ils se multiplient, jusqu’à quatre fois les points. Si un nom peut désigner plusieurs personnes, Claudia demande de qui il s’agit. Un nom ne compte qu'une fois par partie.",
      modesTitle: "Modes",
      howToPlay: "Comment jouer",
      listenCard: "Écouter",
      skipCard: "Passer",
      modeClassicShort: "Classique",
      modeContreShort: "Contre-la-montre",
      modeDefiShort: "Défi du jour",
      modeCategorieShort: "Catégorie",
      modeSoloShort: "Contre Claudia",
      modeElimShort: "Élimination",
      modeCoopShort: "Coopératif",
      modeEquipesShort: "Équipes",
      modeDefiAmiShort: "Défi d'un ami",
      modeSensShort: "Sens inversé",
      modeVoteShort: "Vote",
      modeClassicLine: "La chaîne des noms, sans chrono.",
      modeContreLine: "Même chaîne, avec un chrono.",
      modeDefiLine: "Dix noms, la même lettre pour tous.",
      modeCategorieLine: "Acteurs, chanteurs ou sportifs seulement.",
      modeSoloLine: "Un joueur contre Claudia.",
      modeElimLine: "Le dernier encore en jeu gagne.",
      modeCoopLine: "Toute la voiture, une seule équipe.",
      modeEquipesLine: "Deux équipes, les tours alternent.",
      modeDefiAmiLine: "Un lien et un QR, sans serveur.",
      modeSensLine: "Option : un nom double change le sens.",
      modeVoteLine: "Option : les cellulaires votent à la fin.",
      optionsInMenu: "Le sens inversé et le vote des passagers se règlent dans le menu des modes, à l'accueil.",
      optionYes: "Oui",
      optionNo: "Non"
    },
    en: {
      turnFree: "{name}, your turn!",
      qui: "Who's that?",
      quiHeard: "Who's {heard}?",
      quiMore: "Hmm, more details?",
      quiFail: "Couldn't find it, moving on!",
      quiTell: "Tell me who it is.",
      already: "Already said, {name}.",
      verif: "I can't check right now, try another name.",
      relaisPanne: "Connection lost: I'm checking names with the car's list.",
      doubles: "Double letters, double points!",
      gameOver: "Game over.",
      rankingTitle: "Standings",
      rankingNamesOne: "1 name",
      rankingNamesMany: "{n} names",
      shareX: "Share on X",
      shareFacebook: "Share on Facebook",
      shareQrHint: "Scan to open this result",
      shareQrHintGame: "Scan to open the game",
      shareQrLabel: "QR code for this result",
      shareQrLabelGame: "QR code for the game",
      shareAnonymous: "Without first names",
      shareQrGame: "Open the game on the phone",
      shareQrResult: "Share this result",
      shareQrHintFriend: "Scan to open this challenge",
      shareQrLabelFriend: "QR code for this challenge",
      challengeFriend: "Challenge a friend",
      challengeNickname: "Include my nickname",
      challengeAccept: "Take the challenge",
      challengeTitle: "A friend's challenge",
      resultTitle: "Shared result",
      resultOpen: "Open the game",
      myGames: "My games",
      myGamesEmpty: "No games saved on this device.",
      myGamesStats: "{parties} games · {victoires} wins · best {score}",
      myGamesStatsOneParty: "{parties} game · {victoires} wins · best {score}",
      myGamesStatsOneWin: "{parties} games · {victoires} win · best {score}",
      myGamesStatsOneBoth: "{parties} game · {victoires} win · best {score}",
      birthYear: "Year of birth (optional)",
      birthYearSave: "Save the year",
      birthYearLater: "Later",
      friends: "Friends",
      friendsTitle: "Friends",
      friendsYear: "Year of birth",
      friendsYearNote: "Only the year. It stays on this device and is not sent.",
      friendsYearOk: "Continue",
      friendsAcceptText: "Online features send a nickname, a friend code and daily challenge scores. No real first name, no voice, no location, no year of birth.",
      friendsAccept: "I accept",
      friendsActivate: "Turn on online friends",
      friendsParentTitle: "Ask a parent",
      friendsParentText: "Online features stay off until a parent agrees. If the parent accepts, the game will send a nickname, a friend code and daily challenge scores. The year of birth stays here. No real first name, no voice, no location.",
      friendsParentAccept: "A parent accepts online features",
      friendsMyCode: "My friend code",
      friendsAdd: "Add a friend",
      friendsAsk: "Ask",
      friendsSayCode: "Say the code",
      friendsRequests: "Requests received",
      friendsList: "My friends",
      friendsDay: "Today's ranking",
      friendsWeek: "This week's ranking",
      friendsRecover: "Recovery code",
      friendsRecoverHint: "Show this QR code to restore the profile on another device.",
      friendsRestore: "Restore a profile",
      friendsRestoreOk: "Restore",
      friendsSaveNick: "Save",
      friendsDelete: "Delete my online profile",
      friendsDeleteAsk: "Delete my online profile?",
      friendsSend: "Send my result to my friends",
      friendsOffline: "The friends server is not answering. The game continues.",
      friendsUndeployed: "The friends server is not online yet. The game continues.",
      friendsNeedProfile: "Create your friend profile first.",
      friendsSent: "Result sent to your friends.",
      friendsAlready: "Result already sent today.",
      friendsDisabled: "Online features are off.",
      friendsLinkTitle: "Linked accounts",
      friendsLinkNote: "Link Facebook or X to recognize this profile. The game only keeps the display name. No token is stored.",
      friendsLinkNoteFacebook: "Link Facebook to recognize this profile. The game only keeps the display name. No token is stored.",
      friendsLinkFacebook: "Link my Facebook account",
      friendsLinkX: "Link my X account",
      friendsUnlink: "Unlink",
      friendsLinkOff: "Account linking is not configured yet.",
      friendsLinkOk: "Account linked.",
      friendsLinkRefuse: "Linking was cancelled.",
      friendsLinkError: "Linking did not work. Try again.",
      friendsLinkTaken: "This account is already linked to another profile.",
      friendsUnlinked: "Account unlinked.",
      friendsPrivacy: "Privacy",
      friendsDeleteData: "Data deletion",
      friendsShowOnline: "Show me online",
      friendsOnline: "Online",
      friendsInGame: "In a game",
      friendsOfflineStatus: "Offline",
      friendsJoin: "Join",
      friendsOnlineOff: "Online features unavailable",
      friendsOpenGame: "Open to friends",
      friendsConnected: "Connected",
      friendsAcceptName: "Accept",
      friendsRefuseName: "Refuse",
      friendsKick: "Remove",
      friendsProposed: "Proposed name",
      eraseData: "Erase my data",
      eraseAsk: "Erase my data?",
      eraseYes: "Yes",
      eraseNo: "No",
      replaySame: "Play again",
      goHome: "Home",
      left: "{name} has left.",
      here: "{name} is here.",
      welcome: "Welcome, {name}.",
      floor: "{name} has the floor.",
      yourTurn: "Your turn.",
      addName: "Add {name}?",
      theirName: "Their name?",
      noPlayers: "No players.",
      place0: "First", place1: "Second", place2: "Third", place3: "Fourth",
      place4: "Fifth", place5: "Sixth", place6: "Seventh", place7: "Eighth",
      howMany: "How many players?",
      howManyAgain: "I didn't catch that. How many players?",
      playerName: "Player {n}, what's your name?",
      nameAgain: "I missed the name. Player {n}, what's your name?",
      nameTaken: "That name is taken. Player {n}, what's your name?",
      typeQuestion: "What kind of game? {type}.",
      typeOr: "What kind of game? {type}.",
      chronoAsk: "How many seconds? Ten, fifteen, or twenty.",
      chronoLeft: "Five seconds left.",
      chronoUp: "Time's up.",
      chronoLabel: "Time",
      chronoBonus: "Speed bonus, plus two.",
      partyContre: "Time attack",
      partyClassic: "Chain of famous names",
      partyDefi: "Daily challenge",
      partyCategorie: "Imposed category",
      partySolo: "Solo vs Claudia",
      soloButton: "Against Claudia",
      partyElimination: "Elimination",
      partySurvie: "Survival",
      eliminationButton: "Elimination",
      partyCoop: "Cooperative",
      coopButton: "Cooperative",
      partyEquipes: "Teams",
      equipesButton: "Teams",
      partyVraiFaux: "True or false name",
      vraiFauxButton: "True or false name",
      reverseToggle: "Reverse order",
      voteToggle: "Passenger vote",
      voteNote: "Off by default. At the end of a game, phones in the room vote for the best name. With no phone, nothing changes.",
      voteKicker: "Passenger vote",
      voteTitle: "Best name of the game",
      voteHintHost: "Phones vote. Majority wins.",
      voteHintGuest: "Tap the name you like best.",
      voteClose: "Close the vote",
      voteSent: "Vote sent. Waiting for the others.",
      voteBest: "Best name: {nom}",
      voteTie: "It's a tie.",
      voteNone: "No votes.",
      dailyChallenge: "Daily challenge",
      dailyAnnounce: "Daily challenge number {n}: ten names, starting with the letter {letter}.",
      dailyReplay: "You can play again for fun. Today's result stays the same.",
      dailyProgress: "{n} / 10 names · {e} error",
      dailyProgressMany: "{n} / 10 names · {e} errors",
      dailyStreak: "Streak: {n} day",
      dailyStreakMany: "Streak: {n} days",
      dailyCounted: "Today's result is saved.",
      dailyHint: "Ten names from today's letter. Minus 2 points per refused name or pass. Ends after 10 names or 3 errors.",
      dailyDoneNames: "All ten names found.",
      dailyDoneErrors: "Three errors: the challenge stops.",
      orNumber: "Or type the number",
      orName: "Or type the name",
      orType: "Or type the type",
      orAnswer: "Or type the answer",
      orFullName: "",
      chrome: "To play with your voice, open this game in Chrome",
      micBlocked: "The mic is blocked. Tap the screen to listen again, or type.",
      netLost: "Speech recognition lost the network. Tap the screen to retry.",
      micDead: "The mic isn't responding. Tap the screen to retry.",
      listenStopped: "Listening stopped. Tap to retry, or type.",
      tapNew: "Tap the screen, then say \"New game\".",
      connecting: "Connecting to game {code}...",
      following: "You're following game {code}.",
      noneOf: "None of these",
      localLineDebut: "{name}, the letter {letter}.",
      localLineBon: "{nom}.",
      localLineRefus: "Not that one!",
      localLineNext: "{name}.",
      localLineFin: "Game over.",
      localLineYes: "Yes.",
      pointOne: "point",
      pointMany: "points",
      marks: "{name} scores {points}.",
      turnOf: "{name}'s turn",
      appTitle: "KeKun",
      letterTitle: "Letter {letter} — KeKun",
      firstRound: "First round — KeKun",
      newGame: "New game",
      commencer: "Start",
      terminer: "End the game",
      retry: "Retry",
      reglesCourtes: "Next: first letter of the last name, or last letter of a one-word name.",
      cestParti: "Let's go!",
      pasDeNom: "I didn't catch a name, a name with {letter}!",
      pasDeNomLibre: "I didn't catch a name, a name!",
      nomInconnu: "I don't know that name, try another.",
      boutonFin: "End",
      boutonQuitterPartie: "Leave the game",
      explain: "Explain the game",
      repeatHelp: "Repeat the help",
      replay: "Replay the question",
      invite: "Invite friends",
      players: "Players",
      history: "History",
      lastFound: "Last name found",
      testConnexion: "Connection test",
      copyReport: "Copy the report",
      seeDetails: "See the details",
      lede: "The meter stays on the device. In Chrome and Edge, name recognition may send speech to a browser service.",
      terms: "Terms of use",
      termsClose: "Close",
      termsPassenger: "This game is for passengers. The driver does not touch the screen and keeps their eyes on the road. When the car is moving, the screen is reserved for the passenger.",
      termsVoice: "The meter, the microphone level, stays on the device. While listening, including enrollment, voice may be sent for transcription: in the Tesla, the take is recorded and then sent to the relay; in Chrome and Edge, the browser's recognition may send speech to a browser service.",
      termsRights: "© 2026 Eric Massicotte. All rights reserved.",
      join: "Join",
      yourName: "Your first name",
      welcomeTitle: "Welcome",
      about: "About",
      backToGame: "Back to the game",
      claudiaTalks: "Claudia speaks",
      claudiaSound: "Portrait chime",
      backgroundMusic: "Background music",
      soundSearch: "Sound-alike search",
      soundHint: "Pro asks the relay to choose among close names. Essentiel stays on the device, without Grok.",
      listen: "Listen",
      talk: "Listen",
      pause: "Pause",
      paused: "Paused",
      pauseOk: "Okay, paused.",
      pauseSuite: "Say resume to continue.",
      pauseHint: "Say « resume » to continue",
      reprendre: "Resume",
      voiceCommands: "Voice commands",
      roomCodeExplanation: "Give this code to your friends so they can join the game.",
      resumeOk: "Let's go.",
      ecoute: "Listening",
      thinking: "Looking",
      speaking: "Speaking",
      heard: "I heard: {texte}",
      scoreTitle: "Score",
      whoseTurn: "Turn",
      letterAsked: "Letter",
      partySpoken: "the chain of famous names",
      partyLabel: "Chain of famous names",
      rules: "The next first name starts with the first letter of the last name: Stallone gives S. A one-word name, like Madonna, gives its last letter. Accents do not count. A name scores the French Scrabble sum of its letters. If the first name and the last name start with the same letter, like Tina Turner, the points are doubled. During a month with a category, a name from that category counts double, in every mode; if both bonuses apply, they multiply, up to four times the points. If a name could mean more than one person, Claudia asks who it is. A name counts once per game.",
      modesTitle: "Modes",
      howToPlay: "How to play",
      listenCard: "Listen",
      skipCard: "Skip",
      modeClassicShort: "Classic",
      modeContreShort: "Time attack",
      modeDefiShort: "Daily challenge",
      modeCategorieShort: "Category",
      modeSoloShort: "Against Claudia",
      modeElimShort: "Elimination",
      modeCoopShort: "Cooperative",
      modeEquipesShort: "Teams",
      modeDefiAmiShort: "Friend challenge",
      modeSensShort: "Reverse order",
      modeVoteShort: "Vote",
      modeClassicLine: "The name chain, with no timer.",
      modeContreLine: "Same chain, with a timer.",
      modeDefiLine: "Ten names, the same letter for everyone.",
      modeCategorieLine: "Actors, singers, or athletes only.",
      modeSoloLine: "One player against Claudia.",
      modeElimLine: "The last player still in wins.",
      modeCoopLine: "The whole car, one team.",
      modeEquipesLine: "Two teams, turns alternate.",
      modeDefiAmiLine: "A link and a QR code, with no server.",
      modeSensLine: "Option: a double-letter name reverses turns.",
      modeVoteLine: "Option: phones vote at the end.",
      optionsInMenu: "Reverse order and the passenger vote are set in the mode menu, on the home screen.",
      optionYes: "Yes",
      optionNo: "No"
    }
  };

  var current = "fr";

  function norm(lang) {
    return lang === "en" ? "en" : "fr";
  }

  function detect(browserLang) {
    var text = String(browserLang || "").trim().toLowerCase();
    if (!text || text === "und" || text === "*") return "fr";
    if (text.indexOf("fr") === 0) return "fr";
    return "en";
  }

  function setLang(lang) {
    current = norm(lang);
    return current;
  }

  function lang() {
    return current;
  }

  function fill(template, vars) {
    vars = vars || {};
    var prenom = vars.prenom || vars.name || "";
    var lettre = vars.lettre || vars.letter || "";
    return String(template || "")
      .replace(/\{prenom\}/g, prenom)
      .replace(/\{name\}/g, prenom)
      .replace(/\{lettre\}/g, lettre)
      .replace(/\{letter\}/g, lettre)
      .replace(/\{heard\}/g, vars.heard || "")
      .replace(/\{texte\}/g, vars.texte || "")
      .replace(/\{nom\}/g, vars.nom || "")
      .replace(/\{n\}/g, vars.n != null ? String(vars.n) : "")
      .replace(/\{e\}/g, vars.e != null ? String(vars.e) : "")
      .replace(/\{numero\}/g, vars.numero != null ? String(vars.numero) : "")
      .replace(/\{code\}/g, vars.code || "")
      .replace(/\{type\}/g, vars.type || "")
      .replace(/\{points\}/g, vars.points || "")
      .replace(/\{parties\}/g, vars.parties != null ? String(vars.parties) : "")
      .replace(/\{victoires\}/g, vars.victoires != null ? String(vars.victoires) : "")
      .replace(/\{score\}/g, vars.score != null ? String(vars.score) : "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function t(key, vars, langCode) {
    var table = TEXT[norm(langCode || current)] || TEXT.fr;
    var raw = table[key];
    if (!raw) raw = TEXT.fr[key] || "";
    return fill(raw, vars);
  }

  function statsMesParties(parties, victoires, score, langCode) {
    var nParties = typeof parties === "number" && isFinite(parties) ? Math.max(0, Math.floor(parties)) : 0;
    var nVictoires = typeof victoires === "number" && isFinite(victoires) ? Math.max(0, Math.floor(victoires)) : 0;
    var key = "myGamesStats";
    if (nParties === 1 && nVictoires === 1) key = "myGamesStatsOneBoth";
    else if (nParties === 1) key = "myGamesStatsOneParty";
    else if (nVictoires === 1) key = "myGamesStatsOneWin";
    return t(key, { parties: nParties, victoires: nVictoires, score: score }, langCode);
  }

  var COMMANDES = {
    fr: {
      pause: { titre: "Pause", dit: "« pause »" },
      reprise: { titre: "Reprendre", dit: "« reprise », « on continue »" },
      passe: { titre: "Passer", dit: "« passe »" },
      nouvelle: { titre: "Nouvelle partie", dit: "« nouvelle partie »" },
      explique: { titre: "Expliquer le jeu", dit: "« explique »" },
      repete: { titre: "Répéter", dit: "« répète »" },
      fin: { titre: "Terminer", dit: "« arrêter », « c'est fini », « terminer la partie »" },
      pointage: { titre: "Le pointage", dit: "« pointage »" },
      stats: { titre: "Mes parties", dit: "« mes statistiques »" },
      defi: { titre: "Défi du jour", dit: "« défi du jour »" },
      solo: { titre: "Solo contre Claudia", dit: "« contre Claudia », « solo »" },
      elimination: { titre: "Élimination", dit: "« élimination »" }
    },
    en: {
      pause: { titre: "Pause", dit: "« pause »" },
      reprise: { titre: "Resume", dit: "« resume », « let's go »" },
      passe: { titre: "Skip", dit: "« pass »" },
      nouvelle: { titre: "New game", dit: "« new game »" },
      explique: { titre: "Explain the game", dit: "« explain »" },
      repete: { titre: "Repeat", dit: "« repeat »" },
      fin: { titre: "End the game", dit: "« end the game », « finish the game »" },
      pointage: { titre: "Score", dit: "« score »" },
      stats: { titre: "My games", dit: "« my stats »" },
      defi: { titre: "Daily challenge", dit: "« daily challenge »" },
      solo: { titre: "Solo vs Claudia", dit: "« against Claudia », « solo »" },
      elimination: { titre: "Elimination", dit: "« elimination »" }
    }
  };

  function commande(id, langCode) {
    var table = COMMANDES[norm(langCode || current)] || COMMANDES.fr;
    return table[id] || COMMANDES.fr[id] || null;
  }

  function lines(kind, langCode) {
    var bank = BANKS[norm(langCode || current)] || BANKS.fr;
    return (bank[kind] || BANKS.fr[kind] || []).slice();
  }

  function usePhraseRelay(langCode) {
    return norm(langCode || current) !== "en";
  }

  function speechCode(langCode) {
    return norm(langCode || current) === "en" ? "en-CA" : "fr-CA";
  }

  function wordCount(text) {
    var bits = String(text || "").split(/\s+/);
    var n = 0;
    var i;
    for (i = 0; i < bits.length; i++) if (bits[i]) n++;
    return n;
  }

  /* Point d'entrée unique des répliques et textes du présentateur.
     Aujourd'hui, il renvoie une phrase préparée ; plus tard, une autre source pourra s'y brancher.
     Événements : "entendu" ({ texte, langue }) et "accord-presentateur" ({ texte, presentateur }). */
  var ACCORDS_PRESENTATEUR = {
    max: { nom: "Max", genre: "m", accords: [["prête", "prêt"], ["contente", "content"], ["heureuse", "heureux"]] }
  };

  function dire(evenement, contexte) {
    contexte = contexte || {};
    if (evenement === "entendu") {
      return t("heard", { texte: contexte.texte || "…" }, contexte.langue);
    }
    if (evenement === "accord-presentateur") {
      var texte = String(contexte.texte == null ? "" : contexte.texte);
      var fiche = ACCORDS_PRESENTATEUR[contexte.presentateur];
      if (!fiche) return texte;
      texte = texte.replace(/\bClaudia\b/g, fiche.nom);
      if (fiche.genre === "m") {
        for (var i = 0; i < fiche.accords.length; i++) {
          texte = texte.replace(new RegExp("\\b" + fiche.accords[i][0] + "\\b", "g"), fiche.accords[i][1]);
        }
      }
      return texte;
    }
    return t(evenement, contexte, contexte.langue);
  }

  return {
    dire: dire,
    detect: detect,
    setLang: setLang,
    lang: lang,
    t: t,
    statsMesParties: statsMesParties,
    commande: commande,
    fill: fill,
    lines: lines,
    usePhraseRelay: usePhraseRelay,
    speechCode: speechCode,
    wordCount: wordCount,
    BANKS: BANKS
  };
});

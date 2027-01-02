/* Constantes du Worker amis. Hors de index.js : wrangler refuse
   les exports de valeurs depuis le module d'entrée. */
export var ORIGINE = "https://marack69.github.io";
export var ORIGINES = [ORIGINE, "https://kekun.ca"];
export var FUSEAU = "America/Toronto";
export var ALPHABET_CODE = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export var LIMITE_CORPS = 2048;
export var LIMITE_SURNOM = 20;
export var LIMITE_CODE = 6;
export var PLAFOND_IP = 8;
export var PLAFOND_DEMANDES = 12;
export var PLAFOND_DEMANDES_IP = 60;
export var PLAFOND_SALLES_HEURE = 6;
export var PLAFOND_NOMS_IP = 300;
export var POINTS_MAX = 9999;
/* Surnoms automatiques : genre de chaque nom ("m" ou "f") et deux formes de chaque adjectif. */
export var ANIMAUX = [
  { nom: "Renard", genre: "m" },
  { nom: "Loutre", genre: "f" },
  { nom: "Hibou", genre: "m" },
  { nom: "Castor", genre: "m" },
  { nom: "Lynx", genre: "m" },
  { nom: "Héron", genre: "m" },
  { nom: "Caribou", genre: "m" },
  { nom: "Marmotte", genre: "f" }
];
export var COULEURS = [
  { m: "bleu", f: "bleue" },
  { m: "roux", f: "rousse" },
  { m: "doré", f: "dorée" },
  { m: "vert", f: "verte" },
  { m: "gris", f: "grise" },
  { m: "blanc", f: "blanche" },
  { m: "noir", f: "noire" },
  { m: "ambre", f: "ambre" }
];

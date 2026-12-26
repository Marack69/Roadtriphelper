-- Schéma D1 (SQLite) du Worker jeu-des-noms-amis.
-- Données minimales : surnom, code d'ami, secret haché, scores du défi du jour.
-- Aucune année de naissance, aucun prénom réel, aucune voix, aucune position.

CREATE TABLE IF NOT EXISTS profils (
  id TEXT PRIMARY KEY,
  secret_hash TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  surnom TEXT NOT NULL,
  cree_le TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS demandes (
  id TEXT PRIMARY KEY,
  de_id TEXT NOT NULL,
  vers_id TEXT NOT NULL,
  cree_le TEXT NOT NULL,
  UNIQUE (de_id, vers_id)
);

CREATE TABLE IF NOT EXISTS amities (
  a_id TEXT NOT NULL,
  b_id TEXT NOT NULL,
  depuis TEXT NOT NULL,
  PRIMARY KEY (a_id, b_id)
);

CREATE TABLE IF NOT EXISTS resultats (
  profil_id TEXT NOT NULL,
  jour TEXT NOT NULL,
  points INTEGER NOT NULL,
  noms INTEGER NOT NULL DEFAULT 0,
  erreurs INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profil_id, jour)
);

CREATE TABLE IF NOT EXISTS compteur_ip (
  ip TEXT NOT NULL,
  jour TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (ip, jour)
);

CREATE INDEX IF NOT EXISTS idx_profils_code ON profils (code);
CREATE INDEX IF NOT EXISTS idx_demandes_vers ON demandes (vers_id);
CREATE INDEX IF NOT EXISTS idx_demandes_de ON demandes (de_id);
CREATE INDEX IF NOT EXISTS idx_amities_a ON amities (a_id);
CREATE INDEX IF NOT EXISTS idx_resultats_jour ON resultats (jour);
CREATE INDEX IF NOT EXISTS idx_compteur_ip_jour ON compteur_ip (ip, jour);

-- Schéma D1 (SQLite) du Worker jeu-des-noms-amis.
-- Données minimales : surnom, code d'ami, secret haché, scores du défi du jour.
-- Aucune année de naissance, aucun prénom réel, aucune voix, aucune position.

CREATE TABLE IF NOT EXISTS profils (
  id TEXT PRIMARY KEY,
  secret_hash TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  surnom TEXT NOT NULL,
  cree_le TEXT NOT NULL,
  age_ok INTEGER NOT NULL DEFAULT 0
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

-- Liaisons Facebook / X : fournisseur, id externe, nom affiché, date.
-- Aucun jeton d'accès. Les tables oauth_* ne gardent que l'état temporaire PKCE.
CREATE TABLE IF NOT EXISTS liaisons (
  profil_id TEXT NOT NULL,
  fournisseur TEXT NOT NULL,
  externe_id TEXT NOT NULL,
  nom_affiche TEXT NOT NULL,
  lie_le TEXT NOT NULL,
  PRIMARY KEY (profil_id, fournisseur),
  UNIQUE (fournisseur, externe_id)
);

CREATE TABLE IF NOT EXISTS oauth_tickets (
  ticket_hash TEXT PRIMARY KEY,
  fournisseur TEXT NOT NULL,
  profil_id TEXT NOT NULL,
  cree_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_etats (
  state TEXT PRIMARY KEY,
  fournisseur TEXT NOT NULL,
  profil_id TEXT NOT NULL,
  code_verifier TEXT NOT NULL,
  cree_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS suppressions (
  code TEXT PRIMARY KEY,
  fournisseur TEXT NOT NULL,
  externe_id TEXT NOT NULL,
  statut TEXT NOT NULL,
  cree_le TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profils_code ON profils (code);
CREATE INDEX IF NOT EXISTS idx_demandes_vers ON demandes (vers_id);
CREATE INDEX IF NOT EXISTS idx_demandes_de ON demandes (de_id);
CREATE INDEX IF NOT EXISTS idx_amities_a ON amities (a_id);
CREATE INDEX IF NOT EXISTS idx_resultats_jour ON resultats (jour);
CREATE INDEX IF NOT EXISTS idx_compteur_ip_jour ON compteur_ip (ip, jour);
CREATE INDEX IF NOT EXISTS idx_liaisons_externe ON liaisons (fournisseur, externe_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tickets_profil ON oauth_tickets (profil_id);
CREATE INDEX IF NOT EXISTS idx_oauth_etats_profil ON oauth_etats (profil_id);

-- Présence : battement, visibilité, partie ouverte. Expire après ~2 min.
-- Aucune voix, aucune position.
CREATE TABLE IF NOT EXISTS presence (
  profil_id TEXT PRIMARY KEY,
  vu_ms INTEGER NOT NULL,
  visible INTEGER NOT NULL DEFAULT 0,
  salle_id TEXT,
  ouverte INTEGER NOT NULL DEFAULT 0,
  mode TEXT
);

CREATE TABLE IF NOT EXISTS tickets_salle (
  ticket_hash TEXT PRIMARY KEY,
  profil_id TEXT NOT NULL,
  salle_id TEXT NOT NULL,
  cree_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS compteur_salles (
  profil_id TEXT NOT NULL,
  heure INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (profil_id, heure)
);

CREATE INDEX IF NOT EXISTS idx_presence_vu ON presence (vu_ms);
CREATE INDEX IF NOT EXISTS idx_tickets_salle ON tickets_salle (salle_id);
CREATE INDEX IF NOT EXISTS idx_compteur_salles_heure ON compteur_salles (profil_id, heure);

-- Comptes KeKun : sujet Google et courriel seulement. Ni nom ni photo.
CREATE TABLE IF NOT EXISTS comptes (
  id TEXT PRIMARY KEY,
  fournisseur TEXT NOT NULL,
  sujet TEXT NOT NULL,
  courriel TEXT NOT NULL,
  cree_le TEXT NOT NULL,
  profil_ami_id TEXT,
  UNIQUE (fournisseur, sujet)
);

CREATE TABLE IF NOT EXISTS sessions (
  jeton_hash TEXT PRIMARY KEY,
  compte_id TEXT NOT NULL,
  cree_le TEXT NOT NULL,
  expire_le TEXT NOT NULL,
  derniere_utilisation TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS connexions_qr (
  code TEXT PRIMARY KEY,
  code_court TEXT NOT NULL,
  etat TEXT NOT NULL,
  cree_ms INTEGER NOT NULL,
  expire_ms INTEGER NOT NULL,
  compte_id TEXT,
  session_remise INTEGER NOT NULL DEFAULT 0,
  echecs_code INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sessions_compte ON sessions (compte_id);
CREATE INDEX IF NOT EXISTS idx_comptes_profil ON comptes (profil_ami_id);
CREATE INDEX IF NOT EXISTS idx_connexions_qr_expire ON connexions_qr (expire_ms);

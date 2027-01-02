-- Migration D1 : comptes KeKun (Google), sessions et connexion par QR.
-- À appliquer si schema.sql a déjà été exécuté. Ne modifie aucune table existante.
-- On garde le sujet Google et le courriel. Ni le nom ni la photo.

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

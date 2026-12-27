-- Migration D1 : liaisons Facebook / X, états OAuth temporaires, suivi de suppression.
-- À appliquer si schema.sql a déjà été exécuté avant cette version.
-- Aucun jeton d'accès n'est stocké.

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

CREATE INDEX IF NOT EXISTS idx_liaisons_externe ON liaisons (fournisseur, externe_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tickets_profil ON oauth_tickets (profil_id);
CREATE INDEX IF NOT EXISTS idx_oauth_etats_profil ON oauth_etats (profil_id);

-- Migration : présence et tickets de salle. À appliquer si la base existe déjà.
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

-- Indicateur seulement : 14 ans et plus, ou consentement parental. Jamais l'année.
ALTER TABLE profils ADD COLUMN age_ok INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS compteur_salles (
  profil_id TEXT NOT NULL,
  heure INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (profil_id, heure)
);

CREATE INDEX IF NOT EXISTS idx_presence_vu ON presence (vu_ms);
CREATE INDEX IF NOT EXISTS idx_tickets_salle ON tickets_salle (salle_id);
CREATE INDEX IF NOT EXISTS idx_compteur_salles_heure ON compteur_salles (profil_id, heure);

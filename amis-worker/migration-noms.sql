-- Migration D1 : base de noms à grande échelle (thème hockey et thèmes suivants).
-- À appliquer sur la base D1 dédiée (binding NOMS_DB). Ne modifie aucune table des amis.
-- L'année de naissance ne sert qu'au filtre d'âge à l'import : elle n'est pas stockée ici.

CREATE TABLE IF NOT EXISTS noms (
  qid TEXT PRIMARY KEY,
  nom TEXT NOT NULL,
  nom_norm TEXT NOT NULL,
  theme TEXT NOT NULL,
  popularite INTEGER NOT NULL DEFAULT 0,
  pays TEXT NOT NULL DEFAULT '',
  alias TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS noms_alias (
  nom_norm TEXT NOT NULL,
  qid TEXT NOT NULL,
  PRIMARY KEY (nom_norm, qid)
);

CREATE INDEX IF NOT EXISTS idx_noms_nom_norm ON noms (nom_norm);
CREATE INDEX IF NOT EXISTS idx_noms_theme ON noms (theme);
CREATE INDEX IF NOT EXISTS idx_noms_alias_norm ON noms_alias (nom_norm);

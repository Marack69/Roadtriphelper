CREATE TABLE IF NOT EXISTS lots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session TEXT,
  seq INTEGER,
  recu TEXT,
  version TEXT,
  agent TEXT,
  ecran TEXT,
  langue TEXT,
  fin INTEGER,
  lignes TEXT
);

CREATE INDEX IF NOT EXISTS lots_session ON lots(session);

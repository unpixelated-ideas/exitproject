CREATE TABLE IF NOT EXISTS locations (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, address TEXT NOT NULL,
 identity_key TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS reviews (
 nomination_id TEXT PRIMARY KEY REFERENCES nominations(id),
 notes TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS assignments (
 id TEXT PRIMARY KEY NOT NULL, location_id TEXT NOT NULL REFERENCES locations(id),
 period_id TEXT NOT NULL, station_id TEXT NOT NULL, exit_id TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('selected','approved','published','withdrawn')),
 notes TEXT NOT NULL, verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 published_at TEXT, withdrawn_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS one_location ON assignments(location_id) WHERE status!='withdrawn';
CREATE UNIQUE INDEX IF NOT EXISTS one_exit ON assignments(exit_id) WHERE status!='withdrawn';
CREATE TABLE IF NOT EXISTS review_log (
 revision INTEGER PRIMARY KEY, action TEXT NOT NULL, details TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Production only: exit-project-votes. Never apply to the test database.
CREATE TABLE IF NOT EXISTS environment_marker (
 id INTEGER PRIMARY KEY CHECK(id = 1),
 environment TEXT NOT NULL CHECK(environment = 'production')
);
INSERT OR IGNORE INTO environment_marker VALUES (1, 'production');
CREATE TABLE IF NOT EXISTS submissions (
 receipt TEXT PRIMARY KEY,
 period_id TEXT NOT NULL,
 browser_hash TEXT NOT NULL,
 request_id TEXT NOT NULL,
 ballot_json TEXT NOT NULL CHECK(json_valid(ballot_json)),
 submitted_at TEXT NOT NULL,
 UNIQUE(period_id, browser_hash)
);

CREATE TABLE IF NOT EXISTS station_results (
 period_id TEXT NOT NULL,
 station_id TEXT NOT NULL,
 result_json TEXT NOT NULL CHECK(json_valid(result_json)),
 finalized_at TEXT NOT NULL,
 algorithm_version TEXT NOT NULL,
 PRIMARY KEY(period_id, station_id)
);
CREATE TABLE IF NOT EXISTS tabulation_failures (
 period_id TEXT NOT NULL,
 station_id TEXT NOT NULL,
 error_code TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 1,
 last_attempt_at TEXT NOT NULL,
 PRIMARY KEY(period_id, station_id)
);
CREATE TABLE IF NOT EXISTS tabulation_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 period_id TEXT NOT NULL,
 station_id TEXT NOT NULL,
 action TEXT NOT NULL,
 recorded_at TEXT NOT NULL,
 details TEXT NOT NULL
);

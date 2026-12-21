-- Additive. Apply only to the matching submissions schema.
CREATE TABLE IF NOT EXISTS nominations (
 id TEXT PRIMARY KEY NOT NULL,
 receipt TEXT NOT NULL REFERENCES submissions(receipt),
 period_id TEXT NOT NULL,
 station_id TEXT NOT NULL,
 submitted_name TEXT NOT NULL CHECK(length(submitted_name) BETWEEN 1 AND 160),
 submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 location_id TEXT,
 review_status TEXT NOT NULL DEFAULT 'pending'
   CHECK(review_status IN ('pending','reviewing','eligible','ineligible','not_selected','selected','published','withdrawn')),
 UNIQUE(receipt, station_id)
);
CREATE INDEX IF NOT EXISTS nominations_review ON nominations(period_id, station_id, review_status);
CREATE TRIGGER IF NOT EXISTS nominations_original
BEFORE UPDATE OF id, receipt, period_id, station_id, submitted_name, submitted_at ON nominations
BEGIN
 SELECT RAISE(ABORT, 'immutable nomination');
END;

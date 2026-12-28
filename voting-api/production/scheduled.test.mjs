import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './worker.mjs';
import manifest from './manifest.json' with { type: 'json' };
import { ALGORITHM_VERSION } from './tabulation.mjs';

// Only the D1 methods used by the scheduler and results endpoint.
function localDatabase(db) {
 function prepare(sql, args = []) {
  return {
   bind: (...values) => prepare(sql, values),
   first: () => db.prepare(sql).get(...args),
   all: () => ({ results: db.prepare(sql).all(...args) }),
   run: () => db.prepare(sql).run(...args),
  };
 }
 return {
  prepare,
  batch(statements) {
   db.exec('BEGIN');
   try {
    statements.forEach(s => s.run());
    db.exec('COMMIT');
   } catch (error) {
    db.exec('ROLLBACK');
    throw error;
   }
  },
 };
}

test('first close publishes supported numbers, retries a failed write and leaves finalized stations alone', async t => {
 const period = manifest.periods['2027-01-01'];
 const close = Date.parse(period.closesAt);
 t.mock.timers.enable({ apis: ['Date'], now: close - 1 });
 const db = new DatabaseSync(':memory:');
 t.after(() => db.close());
 db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
 const env = { DB: localDatabase(db) };
 const stationId = '180';
 const exits = period.stations[stationId];
 const votes = [
  ...Array(2).fill([4,2,3,1]),
  ...Array(3).fill([1,4,3,2]),
  ...Array(4).fill([1,2,4,3]),
 ];
 votes.forEach((numbers, i) => {
  const ballot = Object.fromEntries(Object.entries(period.stations).map(([id, ids]) =>
   [id, Object.fromEntries(ids.map((exit, j) => [exit, id === stationId ? numbers[j] : j + 1]))]));
  db.prepare('INSERT INTO submissions (receipt,period_id,browser_hash,request_id,ballot_json,submitted_at) VALUES (?,?,?,?,?,?)')
   .run('receipt' + i, period.id, 'browser' + i, 'request' + i, JSON.stringify(ballot), period.startsAt);
 });
 async function run() {
  let pending;
  await worker.scheduled({}, env, { waitUntil(promise) { pending = promise; } });
  await pending;
 }
 const result = () => worker.fetch(new Request(
  'https://exit-project-voting.cloaks-chimps-6e.workers.dev/results?periodId=' + period.id + '&stationId=' + stationId
 ), env);
 const rows = () => db.prepare('SELECT * FROM station_results ORDER BY station_id').all();
 await run();
 assert.equal((await result()).status, 403);
 assert.equal(rows().length, 0);
 t.mock.timers.setTime(close);
 assert.equal((await result()).status, 202);
 // A failed audit write must roll back this station's result, leaving the rest intact.
 db.exec(`CREATE TRIGGER fail_once BEFORE INSERT ON tabulation_audit WHEN NEW.station_id='180'
          BEGIN SELECT RAISE(ABORT, 'temporary failure'); END`);
 await run();
 assert.equal((await result()).status, 202);
 const others = rows();
 assert.equal(others.length, Object.keys(period.stations).length - 1);
 assert.equal(db.prepare('SELECT station_id FROM tabulation_failures').get().station_id, stationId);
 db.exec('DROP TRIGGER fail_once');
 t.mock.timers.setTime(close + 15 * 60_000);
 await run();
 const response = await result();
 assert.equal(response.status, 200);
 const { result: published } = await response.json();
 assert.equal(published.algorithmVersion, ALGORITHM_VERSION);
 assert.deepEqual(exits.map(id => published.winning[id]), [1,2,4,3]);
 assert.deepEqual(published.assignments[2].skipped, [{ exitId: exits[2], number: 3, votes: 5 }]);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM tabulation_failures').get().n, 0);
 assert.deepEqual(rows().filter(row => row.station_id !== stationId), others);
 const complete = rows();
 t.mock.timers.setTime(close + 30 * 60_000);
 await run();
 assert.deepEqual(rows(), complete);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM tabulation_audit').get().n, complete.length);
});

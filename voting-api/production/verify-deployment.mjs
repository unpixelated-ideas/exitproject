import assert from 'node:assert/strict';
import manifest from './manifest.json' with { type: 'json' };
import { isPeriodOpen } from './validation.mjs';

const production = 'https://exit-project-voting.cloaks-chimps-6e.workers.dev';
const test = 'https://exit-project-voting-test.cloaks-chimps-6e.workers.dev';
const origin = 'https://unpixelated-ideas.github.io';

async function read(base, path, headers = {}) {
  const response = await fetch(new URL(path, base), {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  assert.equal(response.status, 200, `${base}${path}`);
  return { response, body: await response.json() };
}

const { body: health } = await read(production, '/health');
assert.deepEqual(health, { environment: 'production', status: 'ready' });
const { body: snapshot, response } = await read(production, '/periods', { Origin: origin });
assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
assert.equal(snapshot.environment, 'production');
assert.equal(snapshot.timeZone, manifest.timeZone);
const serverNow = Date.parse(snapshot.serverNow);
assert.ok(Number.isFinite(serverNow), 'Expected a valid server clock');
const expected = Object.values(manifest.periods).filter(period => isPeriodOpen(period, serverNow));
assert.deepEqual(
  snapshot.periods,
  expected.map(({ id, startsAt, closesAt, stations }) => ({
    id, startsAt, closesAt, stationIds: Object.keys(stations),
  })),
);
const { body: testHealth } = await read(test, '/health');
assert.equal(testHealth.environment, 'test');
assert.equal(testHealth.status, 'ready');
assert.equal(testHealth.acceptsRealVotes, false);
console.log(JSON.stringify({ health, snapshot, testHealth }, null, 2));

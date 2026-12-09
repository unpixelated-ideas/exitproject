import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './worker.mjs';
import manifest from './manifest.json' with { type: 'json' };
const host = 'https://exit-project-voting.cloaks-chimps-6e.workers.dev';
test('production accepts once per browser/period, recovers retries, rejects closed and test ballots', async context => {
 let clock = '2027-01-02T12:00:00Z';
 context.mock.timers.enable({ apis: ['Date'], now: new Date(clock) });
 const db = new DatabaseSync(':memory:');
 context.after(() => db.close());
 db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
 // Use a deterministic database clock as well as a deterministic Worker clock.
 const wrap = (sql, args = []) => ({ bind: (...values) => wrap(sql, values),
  first: async () => db.prepare(sql).get(...args) ?? null,
  run: async () => ({ meta: { changes: Number(db.prepare(sql.replaceAll("julianday('now')", `julianday('${clock}')`)).run(...args).changes) } }),
 });
 let allowed = true;
 const env = {
  DB: { prepare: sql => wrap(sql) },
  TURNSTILE_SECRET: 'test-secret',
  VOTE_LIMITER: { async limit({ key }) {
   assert.equal(key, '192.0.2.1');
   return { success: allowed };
  } },
 };
 const consumed = new Set();
 const verify = context.mock.method(globalThis, 'fetch', async (url, { body }) => {
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(body.get('secret'), 'test-secret');
  assert.equal(body.has('remoteip'), false);
  const token = body.get('response');
  const success = token !== 'invalid' && !consumed.has(token);
  consumed.add(token);
  return Response.json({
   success,
   hostname: token === 'wrong-host' ? 'example.com' : 'unpixelated-ideas.github.io',
   action: token === 'wrong-action' ? 'other' : 'vote',
  });
 });
 const period = manifest.periods['2027-01-01'];
 const payload = { periodId: period.id, browserId: crypto.randomUUID(), requestId: crypto.randomUUID(), ballot: Object.fromEntries(Object.entries(period.stations).map(([s, exits]) => [s, Object.fromEntries(exits.map((e, i) => [e, i + 1]))])) };
 const submit = body => worker.fetch(new Request(host + '/votes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' }, body: JSON.stringify(body) }), env);
 assert.equal((await submit({ ...payload, periodId: 'test-opening-v1' })).status, 400);
 clock = '2027-01-01T05:00:00Z'; context.mock.timers.setTime(Date.parse(clock));
 assert.equal((await submit(payload)).status, 403);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 0);
 const beforeLaunch = await (await worker.fetch(new Request(host + '/periods'), env)).json();
 assert.deepEqual(beforeLaunch.periods, []);
 clock = '2027-01-01T05:00:01Z'; context.mock.timers.setTime(Date.parse(clock));
 const atLaunch = await (await worker.fetch(new Request(host + '/periods'), env)).json();
 assert.deepEqual(atLaunch.periods.map(p => p.id), [period.id]);
 allowed = false;
 const limited = await submit({ ...payload, turnstileToken: 'unused' });
 assert.equal(limited.status, 429);
 assert.equal(limited.headers.get('Retry-After'), '60');
 assert.equal(verify.mock.callCount(), 0);
 allowed = true;
 assert.equal((await submit(payload)).status, 400);
 assert.equal((await submit({ ...payload, turnstileToken: 'invalid' })).status, 403);
 assert.equal((await submit({ ...payload, turnstileToken: 'wrong-action' })).status, 403);
 assert.equal((await submit({ ...payload, turnstileToken: 'wrong-host' })).status, 403);
 assert.equal((await worker.fetch(new Request(host + '/health'), env)).status, 200);
 assert.equal((await worker.fetch(new Request(host + '/health'), { ...env, TURNSTILE_SECRET: undefined })).status, 503);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 0);
 const first = await submit({ ...payload, turnstileToken: 'valid' }); assert.equal(first.status, 201); const receipt = (await first.json()).receipt;
 assert.equal((await (await submit(payload)).json()).receipt, receipt);
 assert.equal((await submit({ ...payload, requestId: crypto.randomUUID() })).status, 409);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 1);
 assert.equal((await submit({ ...payload, browserId: crypto.randomUUID(), turnstileToken: 'valid' })).status, 403);
 const concurrent = { ...payload, browserId: crypto.randomUUID() };
 const raced = await Promise.all([
  submit({ ...concurrent, turnstileToken: 'race-1' }),
  submit({ ...concurrent, turnstileToken: 'race-2' }),
 ]);
 assert.deepEqual(raced.map(r => r.status).sort(), [200,201]);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 2);
 assert.equal((await submit({...payload,browserId:[payload.browserId]})).status,400);
 assert.equal((await worker.fetch(new Request(host+'/periods',{headers:{Origin:'https://example.com'}}),env)).status,403);
 assert.equal((await worker.fetch(new Request(host+'/votes',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:'x'.repeat(32769)}),env)).status,413);
 assert.equal((await worker.fetch(new Request(host+'/periods'),{DB:{prepare(){throw Error('offline');}}})).status,503);
 clock = '2027-01-08T05:00:00Z'; context.mock.timers.setTime(new Date(clock).getTime());
 assert.equal((await submit({ ...payload, browserId: crypto.randomUUID() })).status, 403);
 assert.equal((await (await submit(payload)).json()).receipt, receipt);
 const open = await (await worker.fetch(new Request(host + '/periods'), env)).json();
 assert.deepEqual(open.periods.map(p => p.id), ['2027-01-04']);
 function ballotFor(date, browserId) {
  return { periodId: date, browserId, turnstileToken: crypto.randomUUID(), requestId: crypto.randomUUID(), ballot: Object.fromEntries(
   Object.entries(manifest.periods[date].stations).map(([station, exits]) => [station, Object.fromEntries(exits.map((exit, index) => [exit, index + 1]))])
  ) };
 }
 for (const [time, dates] of [
  ['2027-01-08T04:59:59.999Z', ['2027-01-01', '2027-01-04']],
  ['2027-04-01T04:00:01Z', ['2027-03-29', '2027-04-01']],
  ['2027-04-05T04:00:00Z', ['2027-04-01', '2027-04-05']],
  ['2028-01-03T04:59:59.999Z', ['2027-12-27']],
 ]) {
  clock = time;
  context.mock.timers.setTime(Date.parse(clock));
  const browserId = crypto.randomUUID();
  for (const date of dates) assert.equal((await submit(ballotFor(date, browserId))).status, 201, date);
 }
 clock = '2028-01-03T05:00:00Z';
 context.mock.timers.setTime(Date.parse(clock));
 assert.equal((await submit(ballotFor('2027-12-27', crypto.randomUUID()))).status, 403);
 db.exec('DELETE FROM environment_marker');
 assert.equal((await submit(payload)).status, 503);
});

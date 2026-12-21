import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './worker.mjs';
import manifest from './manifest.json' with { type: 'json' };

test('accepted ballots authorize private, atomic, period-bound nominations', async context => {
 const db = new DatabaseSync(':memory:');
 context.after(() => db.close());
 const apply = file => db.exec(readFileSync(new URL(file, import.meta.url), 'utf8'));
 apply('schema.sql');
 const first = manifest.periods['2027-01-01'];
 const second = manifest.periods['2027-01-04'];
 let clock = second.startsAt;
 context.mock.timers.enable({ apis: ['Date'], now: new Date(clock) });
 const wrap = (sql, args = []) => ({
  bind: (...values) => wrap(sql, values),
  first: async () => db.prepare(sql).get(...args),
  run: async () => ({meta: db.prepare(sql.replaceAll("julianday('now')", "julianday('" + clock + "')")).run(...args)}),
 });
 let allowed = true;
 const origin = 'https://unpixelated-ideas.github.io';
 const env = { DB: {prepare: wrap}, TURNSTILE_SECRET: 'local',
  VOTE_LIMITER: {limit: async () => ({success:true})},
  NOMINATION_LIMITER: {limit: async () => ({success:allowed})} };
 context.mock.method(globalThis, 'fetch', async () => Response.json({ success:true, action:'vote', hostname:new URL(origin).hostname }));
 const post = (path, data, source=origin) => worker.fetch(new Request('https://exit-project-voting.cloaks-chimps-6e.workers.dev/'+path, {
  method:'POST', headers:{Origin:source,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.2'}, body:JSON.stringify(data)
 }),env);
 const browserId = crypto.randomUUID();
 async function accept(period, browser=browserId) {
  const proof = {periodId:period.id, browserId:browser, requestId:crypto.randomUUID()};
  const ballot = Object.fromEntries(Object.entries(period.stations).map(([s,exits]) =>
   [s,Object.fromEntries(exits.map((id,i)=>[id,i+1]))]));
  const vote = await post('votes',{...proof,ballot,turnstileToken:'local'});
  assert.equal(vote.status,201);
  return {...proof,receipt:(await vote.json()).receipt};
 }
 const a = await accept(first);
 const name = "  Café 서울 & O'Brien  ";
 const entries = Object.keys(first.stations).slice(0,2).map(stationId=>({stationId,name}));
 const send = (changes={}) => post('nominations',{...a,entries,...changes});
 assert.equal((await send()).status,503); // migration absent
 assert.equal(db.prepare('SELECT count(*) n FROM submissions').get().n,1);
 apply('001-nominations.sql');
 apply('001-nominations.sql');
 allowed=false;
 assert.equal((await send()).status,429);
 const b = await accept(second);
 allowed=true;
 assert.equal((await post('nominations',{...a,entries},'https://example.org')).status,403);
 for (const key of ['browserId','requestId']) assert.equal((await send({[key]:crypto.randomUUID()})).status,403);
 assert.equal((await send({receipt:b.receipt})).status,403);
 assert.equal((await send({periodId:'preview-135-st-v1'})).status,400);
 assert.equal((await send({periodId:'test-opening-v1'})).status,400);
 assert.equal((await send({entries:[entries[0],entries[0]]})).status,400);
 assert.equal((await send({entries:[{stationId:'__proto__',name}]})).status,400);
 for (const bad of [' ','a\n','x'.repeat(161),'\ud800',false]) {
  assert.equal((await send({entries:[entries[0],{...entries[1],name:bad}]})).status,400);
 }
 const other = {...b,entries:[{stationId:Object.keys(second.stations)[0],name}]};
 clock = new Date(Date.parse(second.startsAt)-1).toISOString();
 assert.equal((await post('nominations',other)).status,403);
 clock = second.startsAt;
 assert.equal((await post('nominations',other)).status,201);
 const late = await accept(first,crypto.randomUUID());
 clock = new Date(Date.parse(first.closesAt)-1).toISOString();
 const results = await Promise.all([send(),send()]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,201]);
 assert.equal((await send({entries:[{...entries[0],name:'changed'}]})).status,409);
 clock = first.closesAt;
 assert.equal((await send(late)).status,403);
 assert.equal((await send()).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM nominations').get().n,3);
 assert.equal(db.prepare('SELECT submitted_name FROM nominations').get().submitted_name,name);
 assert.throws(()=>db.exec("UPDATE nominations SET submitted_name='x'"),/immutable/);
 assert.equal(db.prepare('SELECT count(*) n FROM submissions').get().n,3);
 const read=await worker.fetch(new Request('https://exit-project-voting.cloaks-chimps-6e.workers.dev/nominations',{headers:{Origin:origin}}),env);
 assert.equal(read.status,405);
 assert.equal((await read.text()).includes(name),false);
});

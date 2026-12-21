import { tabulateStation } from './tabulation.mjs';
import { saveNominations } from './nominations.mjs';
import { recognition } from './recognition.mjs';
import manifest from './manifest.json' with { type: 'json' };
import { isPeriodOpen, validateBallot } from './validation.mjs';
const HOST = 'exit-project-voting.cloaks-chimps-6e.workers.dev';
const ORIGIN = 'https://unpixelated-ideas.github.io';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function verifyTurnstile(token, secret) {
 const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
  method: 'POST',
  body: new URLSearchParams({ secret, response: token }),
  signal: AbortSignal.timeout(5000),
 });
 if (!response.ok) throw new Error('Turnstile unavailable');
 const result = await response.json();
 return result.success === true && result.hostname === new URL(ORIGIN).hostname && result.action === 'vote';
}
function reply(status, body, headers = {}) {
 return new Response(JSON.stringify({ environment: 'production', ...body }), { status, headers: {
  'Content-Type': 'application/json', 'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': ORIGIN, 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff', ...headers,
 } });
}
async function readJSON(request) {
 if (!request.body) throw new Error('body');
 const reader = request.body.getReader(); const chunks = []; let length = 0;
 while (true) {
  const { done, value } = await reader.read(); if (done) break;
  length += value.length;
  if (length > 32768) { await reader.cancel(); throw new Error('size'); }
  chunks.push(value);
 }
 const bytes = new Uint8Array(length); let offset = 0;
 for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
 return JSON.parse(new TextDecoder().decode(bytes));
}
async function finalizeDue(env, now = Date.now(), periodId) {
 const marker = await env.DB.prepare('SELECT environment FROM environment_marker WHERE id=1').first();
 if (marker?.environment !== 'production') throw new Error('production_database_required');
 const report = [];
 for (const period of Object.values(manifest.periods)) {
  if (periodId && period.id !== periodId) continue;
  if (Date.parse(period.closesAt) > now) continue;
  const existing = (await env.DB.prepare('SELECT station_id FROM station_results WHERE period_id=?').bind(period.id).all()).results;
  const pending = Object.keys(period.stations).filter(id => !existing.some(row => row.station_id === id));
  if (!pending.length) continue;
  const submissions = (await env.DB.prepare('SELECT period_id,ballot_json,submitted_at FROM submissions WHERE period_id=? AND submitted_at>=? AND submitted_at<?').bind(period.id, period.startsAt, period.closesAt).all()).results;
  for (const stationId of pending) {
   try {
    const result = tabulateStation(period, stationId, submissions);
    const finalizedAt = new Date(now).toISOString();
    await env.DB.batch([
     env.DB.prepare('INSERT OR IGNORE INTO station_results (period_id,station_id,result_json,finalized_at,algorithm_version) VALUES (?,?,?,?,?)').bind(period.id,stationId,JSON.stringify({ ...result, finalizedAt }),finalizedAt,result.algorithmVersion),
     env.DB.prepare('DELETE FROM tabulation_failures WHERE period_id=? AND station_id=?').bind(period.id,stationId),
     env.DB.prepare('INSERT INTO tabulation_audit (period_id,station_id,action,recorded_at,details) VALUES (?,?,?,?,?)').bind(period.id,stationId,'finalization_attempt',finalizedAt,result.algorithmVersion),
    ]);
    report.push({ periodId: period.id, stationId, status: 'finalized' });
   } catch (error) {
    const code = error instanceof Error ? error.message : 'unknown';
    await env.DB.prepare('INSERT INTO tabulation_failures (period_id,station_id,error_code,last_attempt_at) VALUES (?,?,?,?) ON CONFLICT(period_id,station_id) DO UPDATE SET error_code=excluded.error_code,last_attempt_at=excluded.last_attempt_at,attempts=attempts+1').bind(period.id,stationId,code,new Date(now).toISOString()).run();
    report.push({ periodId: period.id, stationId, status: 'failed', error: code });
   }
  }
 }
 return report;
}
export default {
 async scheduled(_event, env, ctx) { ctx.waitUntil(finalizeDue(env)); },
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.hostname !== HOST) return reply(503, { error: 'production_host_required' });
  if (request.headers.has('Origin') && request.headers.get('Origin') !== ORIGIN) return reply(403, { error: 'origin_not_allowed' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
   'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin',
  } });
  const nominations = url.pathname === '/nominations';
  if (nominations && request.headers.get('Origin') !== ORIGIN) return reply(403, { error: 'origin_not_allowed' });
  if ((nominations || url.pathname === '/votes') && request.method === 'POST') {
   const limiter = nominations ? env.NOMINATION_LIMITER : env.VOTE_LIMITER;
   const ip = request.headers.get('CF-Connecting-IP');
   if (!ip || !limiter) return reply(503, { error: 'rate_limiter_unavailable' });
   try {
    const { success } = await limiter.limit({ key: ip });
    if (!success) return reply(429, { error: 'rate_limited' }, { 'Retry-After': '60' });
   } catch { return reply(503, { error: 'rate_limiter_unavailable' }); }
  }
  try {
   const marker = await env.DB.prepare('SELECT environment FROM environment_marker WHERE id=1').first();
   if (marker?.environment !== 'production') return reply(503, { error: 'production_database_required' });
   const now = Date.now();
   if (url.pathname === '/results' && request.method === 'GET') {
    const periodId = url.searchParams.get('periodId'), stationId = url.searchParams.get('stationId');
    if (!periodId || !stationId || !Object.hasOwn(manifest.periods, periodId) || !Object.hasOwn(manifest.periods[periodId].stations, stationId)) return reply(400, { error: 'invalid_request' });
    if (Date.parse(manifest.periods[periodId].closesAt) > now) return reply(403, { error: 'period_open' });
    const row = await env.DB.prepare('SELECT result_json FROM station_results WHERE period_id=? AND station_id=?').bind(periodId,stationId).first();
    return row ? reply(200, { result: JSON.parse(row.result_json) }) : reply(202, { status: 'tallying' });
   }
   if (url.pathname.startsWith('/admin/')) {
    if (!env.ADMIN_TOKEN || request.headers.get('Authorization') !== `Bearer ${env.ADMIN_TOKEN}`) return reply(403, { error: 'forbidden' });
    if (url.pathname === '/admin/failures' && request.method === 'GET') return reply(200, { failures: (await env.DB.prepare('SELECT * FROM tabulation_failures ORDER BY last_attempt_at DESC').all()).results });
    if (url.pathname === '/admin/retry' && request.method === 'POST') {
     const periodId = url.searchParams.get('periodId');
     if (!periodId || !Object.hasOwn(manifest.periods, periodId)) return reply(400, { error: 'invalid_request' });
     return reply(200, { report: await finalizeDue(env, now, periodId) });
    }
    if (url.pathname === '/admin/correct' && request.method === 'POST') {
     const body = await readJSON(request);
     const { periodId, stationId, expectedFinalizedAt, reason } = body ?? {};
     const period = manifest.periods[periodId];
     if (!period || !Object.hasOwn(period.stations, stationId) || Date.parse(period.closesAt) > now || typeof expectedFinalizedAt !== 'string' || typeof reason !== 'string' || reason.trim().length < 10 || reason.length > 1000) return reply(400, { error: 'invalid_request' });
     const previous = await env.DB.prepare('SELECT result_json,finalized_at FROM station_results WHERE period_id=? AND station_id=?').bind(periodId,stationId).first();
     if (!previous || previous.finalized_at !== expectedFinalizedAt) return reply(409, { error: 'result_changed' });
     const submissions = (await env.DB.prepare('SELECT period_id,ballot_json,submitted_at FROM submissions WHERE period_id=? AND submitted_at>=? AND submitted_at<?').bind(periodId,period.startsAt,period.closesAt).all()).results;
     const result = tabulateStation(period, stationId, submissions);
     const finalizedAt = new Date().toISOString();
     await env.DB.batch([
      env.DB.prepare('UPDATE station_results SET result_json=?,finalized_at=?,algorithm_version=? WHERE period_id=? AND station_id=? AND finalized_at=?').bind(JSON.stringify({ ...result, finalizedAt }),finalizedAt,result.algorithmVersion,periodId,stationId,expectedFinalizedAt),
      env.DB.prepare('INSERT INTO tabulation_audit (period_id,station_id,action,recorded_at,details) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM station_results WHERE period_id=? AND station_id=? AND finalized_at=?)').bind(periodId,stationId,'authorized_correction',finalizedAt,JSON.stringify({ reason, previous: JSON.parse(previous.result_json), revised: result }),periodId,stationId,finalizedAt),
     ]);
     return reply(200, { result: { ...result, finalizedAt } });
    }
    return reply(405, { error: 'method_not_allowed' });
   }
   if (url.pathname === '/recognition' && request.method === 'GET') {
    const date = url.searchParams.get('period');
    const station = url.searchParams.get('station');
    const period = Object.hasOwn(manifest.periods, date) ? manifest.periods[date] : undefined;
    return reply(200, { places: await recognition(env.DB, period, station, now) });
   }
   if (url.pathname === '/periods' && request.method === 'GET') return reply(200, {
    timeZone: manifest.timeZone, serverNow: new Date(now).toISOString(),
    periods: Object.values(manifest.periods).filter(p => isPeriodOpen(p, now)).map(({ id, startsAt, closesAt, stations }) => ({ id, startsAt, closesAt, stationIds: Object.keys(stations) })),
   });
   if (url.pathname === '/health' && request.method === 'GET') {
    if (!env.VOTE_LIMITER || !env.TURNSTILE_SECRET) return reply(503, { error: 'voting_protection_unconfigured' });
    await env.DB.prepare('SELECT receipt FROM submissions LIMIT 1').first();
    return reply(200, { status: 'ready' });
   }
   if (!nominations && url.pathname !== '/votes') return reply(404, { error: 'not_found' });
   if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
   if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return reply(415, { error: 'json_required' });
   let payload;
   try { payload = await readJSON(request); } catch (error) { return reply(error.message === 'size' ? 413 : 400, { error: 'invalid_body' }); }
   if (!payload || typeof payload.browserId !== 'string' || typeof payload.requestId !== 'string' || typeof payload.periodId !== 'string' || !uuid.test(payload.browserId ?? '') || !uuid.test(payload.requestId ?? '') || !Object.hasOwn(manifest.periods, payload.periodId ?? '')) return reply(400, { error: 'invalid_request' });
   const period = manifest.periods[payload.periodId];
   const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${period.id}:${payload.browserId}`));
   const browserHash = [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
   if (nominations) return await saveNominations(env.DB, period, payload, browserHash, reply);
   if (!validateBallot(period, payload.ballot)) return reply(400, { error: 'invalid_ballot' });
   const canonical = JSON.stringify(Object.fromEntries(Object.entries(period.stations).map(([station, exits]) => [station, Object.fromEntries(exits.map(exit => [exit, payload.ballot[station][exit]]))])));
   const lookup = () => env.DB.prepare('SELECT receipt, request_id, ballot_json FROM submissions WHERE period_id=? AND browser_hash=?').bind(period.id, browserHash).first();
   const existing = await lookup();
   const respondExisting = saved => saved.request_id === payload.requestId && saved.ballot_json === canonical
    ? reply(200, { receipt: saved.receipt, replayed: true }) : reply(409, { error: 'already_voted' });
   // An identical retry may recover an accepted receipt after closing, but never writes.
   if (existing) return respondExisting(existing);
   if (!isPeriodOpen(period, Date.now())) return reply(403, { error: 'period_closed' });
   if (!env.TURNSTILE_SECRET) return reply(503, { error: 'verification_unavailable' });
   const token = payload.turnstileToken;
   if (typeof token !== 'string' || !token || token.length > 2048) return reply(400, { error: 'verification_required' });
   try {
    if (!await verifyTurnstile(token, env.TURNSTILE_SECRET)) {
     const saved = await lookup();
     return saved ? respondExisting(saved) : reply(403, { error: 'verification_failed' });
    }
   } catch { return reply(503, { error: 'verification_unavailable' }); }
   const receipt = `VOTE-${crypto.randomUUID()}`;
   // Enforce uniqueness and the time window atomically at insertion, including races.
   const result = await env.DB.prepare("INSERT INTO submissions (receipt,period_id,browser_hash,request_id,ballot_json,submitted_at) SELECT ?,?,?,?,?,? WHERE julianday('now') >= julianday(?) AND julianday('now') < julianday(?) ON CONFLICT(period_id,browser_hash) DO NOTHING")
    .bind(receipt, period.id, browserHash, payload.requestId, canonical, new Date().toISOString(), period.startsAt, period.closesAt).run();
   const saved = await lookup();
   if (!saved) return reply(403, { error: 'period_closed' });
   return result.meta.changes ? reply(201, { receipt: saved.receipt, replayed: false }) : respondExisting(saved);
  } catch { return reply(503, { error: 'database_unavailable' }); }
 },
};

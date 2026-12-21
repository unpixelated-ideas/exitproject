// One atomic set per accepted ballot. The receipt alone is not authorization.
export async function saveNominations(db, period, payload, browserHash, reply) {
 const { receipt, entries, requestId } = payload;
 if (typeof receipt !== 'string' || !/^VOTE-[a-f0-9-]{36}$/.test(receipt) ||
     !Array.isArray(entries) || !entries.length || entries.length > Object.keys(period.stations).length)
  return reply(400, { error: 'invalid_nominations' });

 const seen = new Set();
 const rows = [];
 for (const entry of entries) {
  const { stationId, name } = entry ?? {};
  if (typeof stationId !== 'string' || !Object.hasOwn(period.stations, stationId) || seen.has(stationId) ||
      typeof name !== 'string' || name.length > 160 || !name.trim() || /[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(name))
   return reply(400, { error: 'invalid_nominations' });
  seen.add(stationId);
  rows.push({ id: crypto.randomUUID(), stationId, name });
 }
 const owner = await db.prepare('SELECT 1 AS ok FROM submissions WHERE receipt=? AND period_id=? AND browser_hash=? AND request_id=?')
  .bind(receipt, period.id, browserHash, requestId).first();
 if (!owner) return reply(403, { error: 'invalid_receipt' });

 const data = JSON.stringify(rows);
 const result = await db.prepare(`INSERT INTO nominations (id,receipt,period_id,station_id,submitted_name)
 SELECT json_extract(value,'$.id'), ?, ?, json_extract(value,'$.stationId'), json_extract(value,'$.name')
 FROM json_each(?)
 WHERE julianday('now') >= julianday(?) AND julianday('now') < julianday(?)
 AND NOT EXISTS (SELECT 1 FROM nominations WHERE receipt=?)`)
  .bind(receipt, period.id, data, period.startsAt, period.closesAt, receipt).run();
 if (result.meta.changes === rows.length) return reply(201, { saved: true });

 // An identical retry can confirm an earlier write even after closing.
 const prior = await db.prepare(`SELECT count(*) AS total, count(j.value) AS matched
 FROM nominations n LEFT JOIN json_each(?) j
 ON n.station_id=json_extract(j.value,'$.stationId') AND n.submitted_name=json_extract(j.value,'$.name')
 WHERE n.receipt=?`).bind(data, receipt).first();
 if (!prior.total) return reply(403, { error: 'period_closed' });
 if (prior.total !== rows.length || prior.matched !== rows.length) return reply(409, { error: 'already_submitted' });
 return reply(200, { saved: true });
}

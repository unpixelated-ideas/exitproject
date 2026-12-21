// Only this projection is public. Never join submissions, reviews or nominations here.
export async function recognition(db, period, stationId, now) {
 if (!period || !Object.hasOwn(period.stations,stationId) || !(now >= Date.parse(period.closesAt))) return [];
 const {results} = await db.prepare(`
  SELECT a.exit_id AS exitId, l.name, l.address
  FROM assignments a JOIN locations l ON l.id=a.location_id
  WHERE a.period_id=? AND a.station_id=? AND a.status='published'
    AND a.published_at IS NOT NULL AND a.withdrawn_at IS NULL
  ORDER BY a.exit_id`).bind(period.id,stationId).all();
 return results.filter(row=>period.stations[stationId].includes(row.exitId))
  .map(({exitId,name,address})=>({exitId,name,address}));
}

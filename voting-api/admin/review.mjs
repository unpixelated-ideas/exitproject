import manifest from '../production/manifest.json' with {type:'json'};

const error = code => { throw new Error(code); };
function field(value, max, optional=false) {
 if (typeof value !== 'string' || value.length > max || /[\p{Cc}\p{Cs}]/u.test(value.replace(/[\n\r]/g,'')) ||
     (!optional && !value.trim())) error('invalid');
 return value.trim();
}
const key = s => s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
const scoped = (row,a) => row.station_id===a.station_id && row.period_id===a.period_id && row.location_id===a.location_id;
export async function snapshot(db) {
 const [log,n,l,a] = await db.batch([
  'SELECT coalesce(max(revision),0) AS revision FROM review_log',
  `SELECT n.id,period_id,station_id,submitted_name,submitted_at,location_id,review_status,coalesce(r.notes,'') AS notes
   FROM nominations n LEFT JOIN reviews r ON n.id=r.nomination_id ORDER BY submitted_at DESC,n.id`,
  'SELECT id,name,address FROM locations ORDER BY name',
  'SELECT * FROM assignments ORDER BY verified_at DESC'
 ].map(sql=>db.prepare(sql)));
 return {revision:log.results[0].revision, rows:n.results, locations:l.results, assignments:a.results};
}
export async function update(db,cmd,now=Date.now()) {
 const {revision,rows,locations,assignments}=await snapshot(db);
 if (cmd.revision!==revision) error('stale');
 const active=assignments.filter(a=>a.status!=='withdrawn');
 const loc=id=>locations.find(l=>l.id===id) || error('invalid');
 const writes=[];
 const add=(sql,...args)=>writes.push(db.prepare(sql).bind(...args));
 const audit={};
 const notes=()=>field(cmd.notes,2000,true);
 const identity=()=>{
  const name=field(cmd.name,160), address=field(cmd.address,300);
  if (/[\n\r]/.test(name+address)) error('invalid');
  const identityKey=JSON.stringify([key(name),key(address)]);
  return [name,address,identityKey];
 };
 if (cmd.action==='review') {
  const row=rows.find(r=>r.id===cmd.id) || error('invalid');
  if (!['pending','reviewing','eligible','ineligible','not_selected'].includes(cmd.status)) error('invalid');
  if (active.some(a=>scoped(row,a)) && row.review_status==='eligible' &&
      (cmd.status!=='eligible'||cmd.location!==row.location_id) &&
      !rows.some(r=>r.id!==row.id && scoped(r,row) && r.review_status==='eligible')) error('withdrawFirst');
  let id=cmd.location ? loc(cmd.location).id : null;
  if (cmd.location==='') {
   const [name,address,k]=identity();
   id=crypto.randomUUID();
   add('INSERT INTO locations(id,name,address,identity_key) VALUES (?,?,?,?)',id,name,address,k);
  }
  if (cmd.status==='eligible' && !id) error('invalid');
  add('UPDATE nominations SET location_id=?,review_status=? WHERE id=?',id,cmd.status,row.id);
  add('INSERT INTO reviews VALUES (?,?) ON CONFLICT(nomination_id) DO UPDATE SET notes=excluded.notes',row.id,notes());
  Object.assign(audit,{id:row.id,location:id,status:cmd.status,notes:notes()});
 } else if (cmd.action==='edit'||cmd.action==='merge') {
  const source=loc(cmd.id);
  if (active.some(a=>a.location_id===source.id)) error('withdrawFirst');
  if (cmd.action==='edit') {
   const [name,address,k]=identity();
   add('UPDATE locations SET name=?,address=?,identity_key=? WHERE id=?',name,address,k,source.id);
   Object.assign(audit,{source,name,address});
  } else {
   const target=loc(cmd.target);
   if (target.id===source.id) error('invalid');
   add('UPDATE nominations SET location_id=? WHERE location_id=?',target.id,source.id);
   add('UPDATE assignments SET location_id=? WHERE location_id=?',target.id,source.id);
   add('DELETE FROM locations WHERE id=?',source.id);
   Object.assign(audit,{source,target});
  }
 } else if (cmd.action==='select') {
  const row=rows.find(r=>r.id===cmd.id && r.review_status==='eligible') || error('invalid');
  const period=manifest.periods[row.period_id];
  if (!period?.stations[row.station_id]?.includes(cmd.exit) || cmd.walk!==true || cmd.eligible!==true) error('invalid');
  const location=loc(row.location_id);
  if (active.some(a=>a.exit_id===cmd.exit||a.location_id===location.id)) error('occupied');
  const id=crypto.randomUUID();
  add("INSERT INTO assignments(id,location_id,period_id,station_id,exit_id,status,notes) VALUES(?,?,?,?,?,'selected',?)",
   id,location.id,row.period_id,row.station_id,cmd.exit,notes());
  Object.assign(audit,{id,location,exit:cmd.exit,station:row.station_id,period:row.period_id,notes:notes()});
 } else {
  const a=active.find(a=>a.id===cmd.id) || error('invalid');
  if (cmd.action==='approve' && a.status==='selected') {
   add("UPDATE assignments SET status='approved' WHERE id=?",a.id);
  } else if (cmd.action==='publish' && a.status==='approved') {
   const period=manifest.periods[a.period_id];
   if (!period || now<Date.parse(period.closesAt)) error('closedOnly');
   add("UPDATE assignments SET status='published',published_at=CURRENT_TIMESTAMP WHERE id=?",a.id);
  } else if (cmd.action==='withdraw') {
   add("UPDATE assignments SET status='withdrawn',withdrawn_at=CURRENT_TIMESTAMP WHERE id=?",a.id);
  } else error('invalid');
  Object.assign(audit,{assignment:a});
 }
 // A concurrent editor claiming the same next revision aborts the entire D1 batch.
 const guard=db.prepare('INSERT INTO review_log(revision,action,details) VALUES(?,?,?)').bind(revision+1,cmd.action,JSON.stringify(audit));
 try { await db.batch([guard,...writes]); }
 catch(e) {
  if (String(e).includes('review_log.revision')) error('stale');
  if (String(e).includes('UNIQUE')) error('occupied');
  throw e;
 }
}

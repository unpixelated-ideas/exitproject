import { DatabaseSync } from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function fixture() {
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE environment_marker(id INTEGER PRIMARY KEY,environment TEXT); INSERT INTO environment_marker VALUES(1,'fixture'); CREATE TABLE submissions(receipt TEXT PRIMARY KEY)");
 for (const path of ['../production/001-nominations.sql','002-review.sql']) db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 const names=['Corner Books','Corner Books','Corner Bookshop','Sunrise Café','Sunrise Café','Garden Library','Cloud Cinema','Corner Books','Sky Bakery'];
 names.forEach((name,i)=>{
  db.prepare('INSERT INTO submissions VALUES (?)').run('private'+i);
  db.prepare('INSERT INTO nominations(id,receipt,period_id,station_id,submitted_name) VALUES(?,?,?,?,?)')
   .run(String(i),'private'+i,i<7?'2027-01-01':'2027-12-27',i<7?'443':'complex-611',name);
 });
 db.exec(`INSERT INTO locations VALUES('books','Corner Books','1 Sample Street, Bronx','["corner books","1 sample street, bronx"]'),
 ('other','Corner Bookshop','1 Sample St, Bronx','["corner bookshop","1 sample st, bronx"]'),
 ('cafe','Sunrise Café','2 Example Avenue, Bronx','["sunrise café","2 example avenue, bronx"]');
 UPDATE nominations SET location_id='books', review_status='eligible' WHERE id IN ('0','1');
 UPDATE nominations SET location_id='other', review_status='reviewing' WHERE id='2';
 UPDATE nominations SET location_id='cafe', review_status='eligible' WHERE id IN ('3','4');`);
 function wrap(sql,args=[]) {
  return {bind:(...values)=>wrap(sql,values), first:()=>db.prepare(sql).get(...args), execute:()=>({results:db.prepare(sql).all(...args)})};
 }
 return {db,DB:{prepare:wrap,batch(statements){
  db.exec('BEGIN');
  try { const result=statements.map(s=>s.execute()); db.exec('COMMIT'); return result; }
  catch(e){ db.exec('ROLLBACK'); throw e; }
 }}};
}

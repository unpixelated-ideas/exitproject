import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import manifest from './manifest.json' with { type: 'json' };
import {fixture} from '../admin/fixture.mjs';
import {snapshot,update} from '../admin/review.mjs';

test('public recognition exposes only published fields after close and honors withdrawal',async t=>{
 const {db,DB}=fixture();
 t.after(()=>db.close());
 const period=manifest.periods['2027-01-01'];
 const end=Date.parse(period.closesAt);
 t.mock.timers.enable({apis:['Date'],now:end-1});
 const env={DB:{prepare(sql){
  if(sql.includes('environment_marker'))return {first:()=>({environment:'production'})};
  return {bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)})})};
 }}};
 async function get(id='443',date=period.id){
  const res=await worker.fetch(new Request('https://exit-project-voting.cloaks-chimps-6e.workers.dev/recognition?period='+date+'&station='+id),env);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  return res.json();
 }
 const empty={environment:'production',places:[]};
 const act=async(action,id,exit)=>update(DB,{revision:(await snapshot(DB)).revision,action,id,exit,notes:'private',walk:true,eligible:true},end);
 const [first,second]=period.stations['443'];
 await act('select','0',first);
 await act('select','3',second);
 const id=(await snapshot(DB)).assignments.find(a=>a.exit_id===first).id;
 await act('approve',id);
 t.mock.timers.setTime(end);
 assert.deepEqual(await get(),empty);
 await act('publish',id);
 assert.deepEqual(await get(),{environment:'production',places:[{exitId:first,name:'Corner Books',address:'1 Sample Street, Bronx'}]});
 assert.deepEqual(await get('143'),empty);
 assert.deepEqual(await get('443','__proto__'),empty);
 t.mock.timers.setTime(end-1);
 assert.deepEqual(await get(),empty);
 t.mock.timers.setTime(end);
 await act('withdraw',id);
 assert.deepEqual(await get(),empty);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {publicPlaces} from '../src/domain/recognition.ts';
import {stationVotingState} from '../src/domain/stationDetails.ts';
import {availableVotingPeriods,periodCutoff} from '../src/data/schedule.ts';

test('only finalized physical exits receive public recognition',()=>{
 const payload={environment:'production',places:[
  {exitId:'a',name:'서울',address:'Main',notes:'internal'},
  {exitId:'unknown',name:'unmatched',address:'Main'},
  {exitId:'b',name:'',address:'Main'},
 ]};
 const numbers={a:2,b:1};
 assert.deepEqual([...publicPlaces(payload,numbers)],[['a',{name:'서울',address:'Main'}]]);
 assert.equal(publicPlaces(payload,{}).size,0);
 assert.equal(publicPlaces({...payload,environment:'test'},numbers).size,0);
 const date='2027-01-01';
 const close=periodCutoff(availableVotingPeriods[date]);
 assert.equal(stationVotingState(date,close-1,numbers).kind,'active');
 assert.equal(stationVotingState(date,close).kind,'pending');
 assert.equal(stationVotingState(date,close,numbers).kind,'results');
});

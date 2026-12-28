import test from 'node:test';
import assert from 'node:assert/strict';
import {drainedPool,observedPeak} from '../src/liquidity.js';
import {evaluate} from '../src/engine.js';
const samples=[{time:1,mc:20000,liq:10000},{time:2,mc:25000,liq:12000}];

test('a price without liquidity is flagged',()=>{
 const d=drainedPool(samples,{mc:9000000,liq:5});
 assert.equal(d.priceHeld,true);assert.equal(d.peakLiq,12000);assert.match(d.message,/Price shown/);
});
test('a crash together with liquidity is flagged without claiming a held price',()=>{
 assert.equal(drainedPool(samples,{mc:100,liq:50}).priceHeld,false);
});
test('normal changes, tiny pools and first observations are not flagged',()=>{
 assert.equal(drainedPool(samples,{mc:20000,liq:2400}),null);
 assert.equal(drainedPool([{time:1,mc:5000,liq:900}],{mc:5000,liq:1}),null);
 assert.equal(drainedPool(undefined,{mc:5000,liq:1}),null);
});
test('a drained pool cannot raise the observed peak',()=>{
 assert.equal(observedPeak(25000,9000000,{}),25000);
 assert.equal(observedPeak(25000,30000,null),30000);
 assert.equal(observedPeak(undefined,5000,null),5000);
});
test('a drained pool blocks a signal that would otherwise pass',()=>{
 const now=1e9,old={time:now-60000,liq:4000,holders:100},p={mc:10000,liq:5000,holders:120,created:now-120000};
 assert.equal(evaluate(p,old,now).label,'EARLY WATCH');
 assert.equal(evaluate({...p,security:{critical:true}},old,now).label,'OBSERVE');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {falsePrice,observedPeak} from '../src/liquidity.js';
import {evaluate} from '../src/engine.js';
const samples=[{time:1,mc:20000,liq:10000},{time:2,mc:25000,liq:12000}];

test('a price without liquidity is flagged',()=>{
 const d=falsePrice(samples,{mc:9000000,liq:5});
 assert.equal(d.priceHeld,true);assert.equal(d.peakLiq,12000);assert.match(d.message,/Price shown/);
});
test('a crash together with liquidity is flagged without claiming a held price',()=>{
 assert.equal(falsePrice(samples,{mc:100,liq:50}).priceHeld,false);
});
test('normal changes, tiny pools and first observations are not flagged',()=>{
 assert.equal(falsePrice(samples,{mc:20000,liq:2400}),null);
 assert.equal(falsePrice([{time:1,mc:5000,liq:900}],{mc:5000,liq:1}),null);
 assert.equal(falsePrice(undefined,{mc:5000,liq:1}),null);
});
test('a drained pool cannot raise the observed peak',()=>{
 assert.equal(observedPeak(25000,9000000,50000,{}),25000);
 assert.equal(observedPeak(25000,30000,12000,null),30000);
 assert.equal(observedPeak(undefined,5000,0,null),5000);
 assert.equal(observedPeak(6737,29973646,2,null),6737);
});
test('a drained pool blocks a signal that would otherwise pass',()=>{
 const now=1e9,old={time:now-60000,liq:4000,holders:100},p={mc:10000,liq:5000,holders:120,created:now-120000};
 assert.equal(evaluate(p,old,now).label,'EARLY WATCH');
 assert.equal(evaluate({...p,security:{critical:true}},old,now).label,'OBSERVE');
});

const jump={mc:370720533,liq:50681},before=[{time:1,mc:6440,liq:11451},{time:2,mc:6391,liq:11409}];
test('a sudden price that liquidity does not support is flagged',()=>{
 const m=falsePrice(before,jump);assert.equal(m.kind,'unbacked');assert.equal(m.jumpFrom,6391);
});
test('the mark stays while the price is frozen, also after samples expire',()=>{
 const first=falsePrice(before,jump);
 assert.equal(falsePrice([...before,{time:3,...jump}],jump,first).kind,'unbacked');
 assert.equal(falsePrice([{time:9,...jump}],jump,first).kind,'unbacked');
 assert.equal(falsePrice([{time:9,...jump}],{mc:7000,liq:12000},first),null);
});
test('a drained mark survives expired samples and clears when liquidity returns',()=>{
 const first=falsePrice(samples,{mc:20000,liq:5});
 assert.equal(falsePrice([{time:9,mc:20000,liq:5}],{mc:20000,liq:5},first).kind,'drained');
 assert.equal(falsePrice([{time:9,mc:20000,liq:5}],{mc:20000,liq:11000},first),null);
});
test('fast growth with matching liquidity and steady long growth are not flagged',()=>{
 assert.equal(falsePrice([{time:1,mc:6000,liq:10000}],{mc:240000,liq:60000}),null);
 const steady=Array.from({length:12},(_,i)=>({time:i,mc:5000*2**i,liq:10000}));
 assert.equal(falsePrice(steady,{mc:5000*2**12,liq:10000}),null);
});
test('unusable numbers give no mark',()=>{
 assert.equal(falsePrice([{time:1,mc:0,liq:0},{time:2,mc:null,liq:null}],{mc:9000,liq:5000}),null);
});

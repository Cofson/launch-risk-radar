import test from 'node:test';
import assert from 'node:assert/strict';
import {mayEnrich,needsTrades} from '../src/enrichment.js';
import {aggregateTrades} from '../src/intelligence.js';
import {evaluate} from '../src/engine.js';
const now=1700000000000,old={time:now-60000,liq:10000},flat={chain:'solana',liq:10500},grew={chain:'solana',liq:11500};
const trade=(id,kind,usd,age)=>({id:String(id),attributes:{kind,volume_in_usd:String(usd),tx_from_address:'w'+id,block_timestamp:new Date(now-age).toISOString()}});

test('growing tokens are checked after the normal limit is used up',()=>{
 assert.equal(mayEnrich(flat,old,4,now,{}),false);assert.equal(mayEnrich(grew,old,4,now,{}),true);
 assert.equal(mayEnrich(grew,old,8,now,{}),false);
});
test('Solana trades are requested only when a signal is possible',()=>{
 assert.equal(needsTrades(flat,old,now,{}),false);assert.equal(needsTrades(flat,old,now,{INTELLIGENCE_URL:'x'}),true);assert.equal(needsTrades(grew,old,now),true);
 assert.equal(needsTrades(grew,{...old,time:now-200000},now),false);assert.equal(needsTrades(grew,undefined,now),false);
 assert.equal(needsTrades({...flat,chain:'bsc'},undefined,now),true);
});
test('a page that is not full is the whole history of a new pool',()=>{
 const r=aggregateTrades([trade(1,'buy',2000,60000)],'p',now,now-240000);
 assert.equal(r.complete,true);assert.equal(r.netFlow,2000);assert.equal(r.priorNetFlow,0);
});
test('a full page, an old pool and an unknown age stay unknown',()=>{
 const full=Array.from({length:300},(_,i)=>trade(i,'buy',10,1000+i));
 assert.equal(aggregateTrades(full,'p',now,now-240000).complete,false);
 assert.equal(aggregateTrades([trade(1,'buy',10,1000)],'p',now,now-2*86400000).complete,false);
 assert.equal(aggregateTrades([trade(1,'buy',10,1000)],'p',now).complete,false);
});
test('the earlier window of one reply can be the baseline',()=>{
 const p={mc:10000,liq:11500,created:now-900000,netFlow:2000,trades:{complete:true,priorNetFlow:500}};
 assert.equal(evaluate(p,old,now).label,'EARLY WATCH');
 assert.equal(evaluate({...p,trades:{complete:true,priorNetFlow:1900}},old,now).label,'OBSERVE');
 assert.equal(evaluate({...p,trades:{complete:false,priorNetFlow:null}},old,now).label,'OBSERVE');
});

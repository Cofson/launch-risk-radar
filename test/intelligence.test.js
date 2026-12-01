import test from 'node:test';import assert from 'node:assert/strict';import {aggregateTrades,missed} from '../src/intelligence.js';import {evaluate} from '../src/engine.js';
const now=Date.now(), trade=(id,kind,usd,wallet,offset=1000)=>({id,attributes:{kind,volume_in_usd:String(usd),tx_from_address:wallet,block_timestamp:new Date(now-offset).toISOString()}});
test('trade deduplication and signer counts',()=>{const a=trade('1','buy',200,'a');const r=aggregateTrades([a,a,trade('2','sell',50,'b')],'pool',now);assert.equal(r.netFlow,null);assert.equal(r.buyers,1);assert.equal(r.sellers,1)});
test('truncated trade window is unknown',()=>assert.equal(aggregateTrades(Array.from({length:300},(_,i)=>trade(String(i),'buy',1,'a')),'pool',now).netFlow,null));
test('missed winners exclude alerted pools',()=>assert.equal(missed({a:{first:5000,peak:50000},b:{first:5000,peak:100000,firstAlert:6000}}).length,1));
test('missing prior flow is not acceleration',()=>assert.equal(evaluate({mc:10000,liq:5000,created:now-1000,netFlow:3000},{time:now-60000,liq:4000,netFlow:null},now).label,'OBSERVE'));

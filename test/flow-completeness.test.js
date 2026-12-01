import test from 'node:test';import assert from 'node:assert/strict';import {aggregateTrades} from '../src/intelligence.js';
const now=1700000000000;
const trade=(id,kind,usd,time)=>({id,attributes:{kind,volume_in_usd:String(usd),tx_from_address:id,block_timestamp:new Date(time).toISOString()}});
test('recent only trades cannot certify complete five-minute flow',()=>{const r=aggregateTrades([trade('a','buy',200,now-1000)],'pool',now);assert.equal(r.complete,false);assert.equal(r.netFlow,null);assert.equal(r.buyUsd,200)});
test('observed cross-window trades can mark coverage when small page',()=>{const r=aggregateTrades([trade('a','buy',200,now-1000),trade('b','sell',40,now-601000)],'pool',now);assert.equal(r.complete,true);assert.equal(r.netFlow,200)});

import test from 'node:test';import assert from 'node:assert/strict';import {extractStonkLaunches,stonkfunLaunches} from '../src/stonkfun.js';
const mint='9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump';
test('StonkFun recent launch parsing never invents missing timestamps',()=>{const now=Date.parse('2026-11-30T20:00:00Z');const x=extractStonkLaunches({pools:[{mint,createdAt:'2026-11-30T19:57:00Z'},{mint:'bad',createdAt:'2026-11-30T19:55:00Z'},{mint}]},now);assert.equal(x.length,1);assert.equal(x[0].mint,mint)});
test('StonkFun degraded feed is an error, not empty success',()=>assert.throws(()=>extractStonkLaunches({pools:[],degraded:true}),/degraded/));
test('StonkFun makes official v2 call and returns discovery hints',async()=>{const now=Date.parse('2026-11-30T20:00:00Z');const got=await stonkfunLaunches(async url=>{assert.match(url,/api\/v2\/launches\/recent/);return {ok:true,json:async()=>({pools:[{mint,createdAt:'2026-11-30T19:59:00Z'}]})}},now);assert.equal(got.length,1)});

import test from 'node:test';import assert from 'node:assert/strict';import {parseRugcheck,rugcheck} from '../src/rugcheck.js';
const mint='9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump';
test('Rugcheck parses creator, LP locks and insiders without marking verified',()=>{const r=parseRugcheck({mint,creator:'wallet',lpLockedPct:35,insiderNetworks:[{}],topHolders:[{owner:'wallet',pct:55}],risks:[]},mint);assert.equal(r.creator,'wallet');assert.equal(r.lpLockedPct,35);assert.equal(r.insiderNetworkCount,1);assert.equal(r.verified,false)});
test('Rugcheck detects risk and rejects wrong token identity',()=>{assert.equal(parseRugcheck({mint,rugged:true},mint).critical,true);assert.throws(()=>parseRugcheck({mint:'not-this'},mint),/mismatch/)});
test('Rugcheck makes no trades and reads only token report',async()=>{const r=await rugcheck(mint,async(u)=>{assert.match(u,/api.rugcheck.xyz/);return {ok:true,json:async()=>({mint})}});assert.equal(r.verified,false)});

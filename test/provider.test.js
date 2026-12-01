import test from 'node:test';import assert from 'node:assert/strict';import {normalizeEvidence} from '../src/provider.js';
const row={chain:'solana',mint:'mint',pool:'pool'},now=Date.now(),x={...row,time:new Date(now).toISOString(),holders:42};
test('rejects mismatched identity',()=>assert.throws(()=>normalizeEvidence({...x,pool:'other'},row,now)));
test('rejects stale evidence',()=>assert.throws(()=>normalizeEvidence({...x,time:new Date(now-300000).toISOString()},row,now)));
test('external claims cannot verify safety',()=>assert.equal(normalizeEvidence({...x,lpSafe:true,deployerSafe:true,bundlesSafe:true,ownersSafe:true,contractSafe:true},row,now).verified,false));
test('negative external risk blocks',()=>assert.equal(normalizeEvidence({...x,lpSafe:false},row,now).critical,true));

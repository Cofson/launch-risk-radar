import test from 'node:test';import assert from 'node:assert/strict';import {parseSolanaGoPlus,riskVerdict} from '../src/security-extra.js';
const mint='9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump';
test('Solana GoPlus mintable flag is critical',()=>{const x=parseSolanaGoPlus({result:{[mint]:{mintable:'1',is_locked:'0'}}},mint);assert.equal(x.critical,true);assert.equal(x.lpLocked,false);assert.equal(x.verified,false)});
test('missing security data never certifies safety',()=>{const x=riskVerdict({goplus:{source:'GoPlus',critical:false,lpLocked:true}});assert.equal(x.verified,false);assert.equal(x.lpSafe,true);assert.equal(x.bundleVerified,false);assert.ok(x.unknown.length>0)});

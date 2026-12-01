import test from 'node:test';import assert from 'node:assert/strict';import {parseEvmDeployer,evmLpIndicators,evmDeployer} from '../src/evm-forensics.js';
const token='0x1234567890abcdef1234567890abcdef12345678',owner='0x1111111111111111111111111111111111111111';
test('EVM deployer requires exact contract identity',()=>{assert.equal(parseEvmDeployer([{contractAddress:owner,contractCreator:owner}],[],token).creator,null)});
test('EVM creator with sampled inbound funding never certifies safety',()=>{const x=parseEvmDeployer([{contractAddress:token,contractCreator:owner,txHash:'0xaa'}],[{from:token,to:owner}],token);assert.equal(x.creator,owner);assert.deepEqual(x.fundingSenders,[token]);assert.equal(x.verified,false)});
test('EVM LP does not infer safety from irrelevant owner',()=>{const x=evmLpIndicators({lpHolders:[{address:owner,is_locked:true}]},token);assert.equal(x.poolMatched,false);assert.equal(x.locked,null)});
test('Etherscan missing key is explicit unknown',async()=>{const x=await evmDeployer({chain:'ethereum',mint:token},{apiKey:''});assert.equal(x.verified,false);assert.match(x.unknown[0],/missing/)});

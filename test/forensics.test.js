import test from 'node:test';import assert from 'node:assert/strict';
import {assessPoolLiquidity,analyzeDeployer,analyzeTxCohort,consolidateForensics,solanaCohortRpc} from '../src/forensics.js';
const mint='9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump';const pool='9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump';
test('pool lock indicator requires exact pool match',()=>{const x=assessPoolLiquidity({markets:[{pubkey:'not-this-pool',lpLockedPct:100}]},pool);assert.equal(x.status,'UNKNOWN');assert.equal(x.verified,false)});
test('matching pool but not locked means risk not proof of rug',()=>{const x=assessPoolLiquidity({markets:[{pubkey:pool,lpLockedPct:12}]},pool);assert.equal(x.critical,true);assert.equal(x.lockedPct,12);assert.equal(x.verified,false)});
test('deployer linked prior rugged tokens yields adverse evidence',()=>{const x=analyzeDeployer({creator:mint,creatorTokens:[{rugged:true},{rugged:false}]});assert.equal(x.observedPriorRugs,1);assert.equal(x.critical,true)});
test('cohort detects same-slot signers but does not claim a bundle',()=>{const a=Array.from({length:2},(_,i)=>({slot:101,meta:{err:null},transaction:{message:{accountKeys:[{pubkey:i?'5iqjhP5ig6JWdXQf6hYAwojZeMf11pTCvH87gCQtpump':mint,signer:true}],instructions:[]}}}));const x=analyzeTxCohort(a);assert.equal(x.potentialCoordination,true);assert.equal(x.sharedSlotGroups[0].count,2);assert.equal(x.critical,null);assert.equal(x.firstBlockCovered,false)});
test('funding cluster inference is limited to observed signer destinations',()=>{const signer='5iqjhP5ig6JWdXQf6hYAwojZeMf11pTCvH87gCQtpump';const t=[mint,signer].map(s=>({slot:20,meta:{err:null},transaction:{message:{accountKeys:[{pubkey:s,signer:true}],instructions:[{program:'system',parsed:{type:'transfer',info:{source:pool,destination:s,lamports:'99999'}}}]}}}));const x=analyzeTxCohort(t);assert.equal(x.sharedFundingGroups.length,1);assert.equal(x.sharedFundingGroups[0].recipients.length,2)});
test('unknown forensics never certifies BUY',()=>{const x=consolidateForensics({pool:assessPoolLiquidity({},pool),cohort:analyzeTxCohort([])});assert.equal(x.verified,false);assert.equal(x.critical,false)});
test('RPC unavailable degrades via explicit error',async()=>{await assert.rejects(solanaCohortRpc({chain:'solana',mint,pool},{get:async()=>({ok:false,status:429})}),/429/)});
test('Solana RPC collector samples earliest among most recent signatures and retains uncertainty',async()=>{
 const owner='5iqjhP5ig6JWdXQf6hYAwojZeMf11pTCvH87gCQtpump';let calls=[];
 const get=async(_url,opts)=>{const request=JSON.parse(opts.body);calls.push(request.method);
  const result=request.method==='getSignaturesForAddress'?[{signature:'later',slot:5,err:null},{signature:'earlier',slot:3,err:null}]:{slot:request.params[0]==='earlier'?3:5,meta:{err:null},transaction:{message:{accountKeys:[{pubkey:owner,signer:true}],instructions:[]}}};
  return {ok:true,json:async()=>({result})};};
 const r=await solanaCohortRpc({chain:'solana',mint,pool},{get,sampleLimit:2});
 assert.equal(r.resolvedTransactions,2);assert.equal(r.firstBlockCovered,false);assert.equal(r.sampledDistinctSigners,1);assert.deepEqual(calls,['getSignaturesForAddress','getTransaction','getTransaction']);
});

for(const [input,expected,critical] of [[0,0,true],[0.5,0.5,true],[1,1,true],[25,25,true],[100,100,null]]){
 test(`Rugcheck locked percent ${input} preserves percentage-point units`,()=>{
  const r=assessPoolLiquidity({markets:[{pubkey:pool,lpLockedPct:input}]},pool);
  assert.equal(r.lockedPct,expected);assert.equal(r.critical,critical);assert.equal(r.verified,false);
 });
}
test('Rugcheck invalid percent and ambiguous pool are unknown',()=>{
 for(const v of [-1,101,'bogus']){const r=assessPoolLiquidity({markets:[{pubkey:pool,lpLockedPct:v}]},pool);assert.equal(r.lockedPct,null);assert.equal(r.status,'UNKNOWN')}
 const r=assessPoolLiquidity({markets:[{pubkey:pool,lpLockedPct:99},{pubkey:pool,lpLockedPct:100}]},pool);assert.equal(r.poolMatched,false);assert.equal(r.verified,false);
});
test('Burned percentage uses same 0-100 unit contract',()=>{
 const r=assessPoolLiquidity({markets:[{pubkey:pool,lpBurnedPct:0.5}]},pool);assert.equal(r.burnedPct,0.5);assert.equal(r.critical,true);
});

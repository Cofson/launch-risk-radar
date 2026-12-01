import test from 'node:test';
import assert from 'node:assert/strict';
import {geckoBaseMints,rotatingNetwork,discover} from '../src/discovery.js';
import {classifyObservedOutcome,observedOutcomeReport} from '../src/outcomes.js';
const sol='7H7JvvgJunnQk1btm4RxJjJ5F4w5rp72DvMEyLGDpump';
test('pool relationships require exact network identity and valid address',()=>{
 const data={data:[{relationships:{base_token:{data:{id:'solana_'+sol}}}},{relationships:{base_token:{data:{id:'eth_'+sol}}}}]};
 assert.deepEqual([...geckoBaseMints(data,'solana','solana')],[sol]);
 assert.throws(()=>geckoBaseMints({},'solana','solana'),/Invalid/);
});
test('rotates four chains every minute',()=>{
 assert.equal(rotatingNetwork(0)[0],'solana');
 assert.equal(rotatingNetwork(60000)[0],'base');
 assert.equal(rotatingNetwork(120000)[0],'bsc');
 assert.equal(rotatingNetwork(180000)[0],'ethereum');
});
test('discovery only requests one Gecko network per scan and both Dex feeds',async()=>{
 const urls=[];const fake=async url=>{urls.push(url);return{ok:true,json:async()=>url.includes('geckoterminal')?{data:[{relationships:{base_token:{data:{id:'solana_'+sol}}}}]}:[]}};
 const out=await discover({now:0,get:fake});
 assert.equal(urls.length,3);assert.equal(out.groups.solana.has(sol),true);assert.equal(out.errors.length,0);
});
test('missed multiple requires first observed MC in target range and no alert',()=>{
 assert.deepEqual(classifyObservedOutcome({first:8000,peak:800000,firstAlert:null}),{multiple:100,tier:'100x',missed:true});
 assert.equal(classifyObservedOutcome({first:200000,peak:4000000,firstAlert:null}).missed,false);
 assert.equal(classifyObservedOutcome({first:8000,peak:100000,firstAlert:9000}).missed,false);
 assert.equal(observedOutcomeReport({a:{chain:'solana',mint:sol,pool:'p',symbol:'X',first:8000,peak:100000,firstAlert:null}})[0].tier,'10x');
});

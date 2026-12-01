import {test} from 'node:test';import assert from 'node:assert/strict';import {signal} from '../src/signal.js';
const now=10000000,old={liq:4000,time:now-60000},p={created:now-120000,mc:10000,liq:4600,change:20};
test('watch requires two observations',()=>{assert.equal(signal(p,null,now),false);assert.equal(signal(p,old,now),true)});test('rejects stale, thin and out-of-range observations',()=>{for(const q of [{...p,mc:40000},{...p,liq:2000},{...p,change:0},{...p,created:now-4000000}])assert.equal(signal(q,old,now),false);assert.equal(signal(p,{...old,time:now-400000},now),false)});

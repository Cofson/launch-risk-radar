import test from 'node:test';
import assert from 'node:assert/strict';
import {selectMints,markChecked} from '../src/watchlist.js';
const now=1e12,MIN=60000,HOUR=60*MIN;
const token=(mint,ageMin,extra={})=>({chain:'solana',mint,created:now-ageMin*MIN,time:now-MIN,...extra});
const pick=(history,hints=[],limit=180)=>selectMints({hints:new Set(hints),history,chain:'solana',now,limit});
const many=(n,age,prefix)=>Array.from({length:n},(_,i)=>token(prefix+i,age));

test('a new token is still checked when old ones exceed the limit',()=>{
 const ids=pick([...many(500,600,'old'),token('new',3)],['unseen']);
 assert.equal(ids.length,180);assert.ok(ids.includes('new'));assert.ok(ids.includes('unseen'));
});
test('a flood of young tokens leaves room for unseen launches',()=>{
 const ids=pick(many(400,10,'young'),['a','b']);
 assert.ok(ids.includes('a')&&ids.includes('b'));assert.equal(ids.length,180);
});
test('a flood of unseen hints leaves room for young tokens',()=>{
 const ids=pick(many(50,10,'young'),Array.from({length:500},(_,i)=>'h'+i));
 assert.equal(ids.filter(m=>m.startsWith('young')).length,50);
});
test('older tokens take turns, even when their pool no longer answers',()=>{
 const history=many(300,600,'old'),seen=new Set();
 for(let i=0;i<2;i++){const ids=pick(history);ids.forEach(m=>seen.add(m));markChecked(history,'solana',ids,now+i+1);}
 assert.equal(seen.size,300);
});
test('no duplicates, other chains and day-old tokens stay out',()=>{
 const ids=pick([token('a',5),token('a',90),token('b',5,{chain:'base'}),token('c',3000,{time:now-25*HOUR})],['a']);
 assert.deepEqual(ids,['a']);
});
test('a token last seen over a day ago is checked again when hinted',()=>{
 assert.deepEqual(pick([token('c',3000,{time:now-25*HOUR})],['c']),['c']);
});

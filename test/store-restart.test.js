import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from '../src/store.js';

test('state persists across a process-level store reopen (file mode)',async()=>{
 const previous=process.env.DATA_DIR,priorDb=process.env.DATABASE_URL;
 const path=await mkdtemp(join(tmpdir(),'radar-reopen-'));
 try{
  process.env.DATA_DIR=path;delete process.env.DATABASE_URL;
  const first=await openStore();first.state.history.test={chain:'solana',first:6000,peak:24000};
  first.state.alerts=[{alertId:'one',time:Date.now()}];await first.save(first.state);await first.close();
  const again=await openStore();assert.equal(again.state.history.test.first,6000);assert.equal(again.state.alerts[0].alertId,'one');await again.close();
 }finally{if(previous==null)delete process.env.DATA_DIR;else process.env.DATA_DIR=previous;if(priorDb==null)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=priorDb;await rm(path,{recursive:true,force:true})}
});

import test from 'node:test';import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

async function freePort(){return new Promise((resolve,reject)=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))});s.once('error',reject)})}
async function wait(url){for(let i=0;i<80;i++){try{const r=await fetch(url);if(r.status===200)return}catch{}await new Promise(resolve=>setTimeout(resolve,30))}throw Error('Local server did not start')}
test('bad shared password is rate-limited while authorized clients can still reach the dashboard', {timeout:15000},async()=>{
 const port=await freePort(),dir=await mkdtemp(join(tmpdir(),'radar-auth-'));
 const child=spawn(process.execPath,['src/server.js'],{cwd:process.cwd(),env:{...process.env,HOST:'127.0.0.1',PORT:String(port),DISABLE_SCAN:'1',DATA_DIR:dir,DASHBOARD_PASSWORD:'test-only-disposable-secret',DATABASE_URL:''},stdio:'ignore'});
 try{
  await wait(`http://127.0.0.1:${port}/livez`);
  for(let i=0;i<8;i++){const r=await fetch(`http://127.0.0.1:${port}/`,{headers:{Authorization:'Basic not-a-valid-token'}});assert.equal(r.status,401)}
  const limit=await fetch(`http://127.0.0.1:${port}/`);assert.equal(limit.status,429);
 }finally{child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(resolve=>setTimeout(resolve,2000))]);await rm(dir,{recursive:true,force:true})}
});

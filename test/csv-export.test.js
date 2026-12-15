import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {csvField,outcomesCsv} from '../src/csv.js';
import {firstSeenTime,observedOutcomeReport} from '../src/outcomes.js';

const HEADER='chain,mint,pool,first_seen,first_mc,first_alert_mc,peak_mc,multiple,outcome';
const seen=Date.UTC(2026,0,2,3,4,5,6);
const alerted={chain:'solana',mint:'mintA',pool:'poolA',symbol:'A',first:8000,peak:100000,firstAlert:9000.5,firstSeen:seen};
const legacy={chain:'base',mint:'mintB',pool:'poolB',symbol:'B',first:6000,peak:20000,firstAlert:null};
const password='test-only-disposable-secret';
const authorized={Authorization:'Basic '+Buffer.from('radar:'+password).toString('base64')};

// Minimal independent RFC 4180 reader, so escaping is checked by a round trip.
function parse(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c!=='"')field+=c;else if(text[i+1]==='"'){field+='"';i++}else quoted=false}
  else if(c==='"')quoted=true;
  else if(c===','){row.push(field);field=''}
  else if(c==='\r'&&text[i+1]==='\n'){row.push(field);rows.push(row);row=[];field='';i++}
  else field+=c;
 }
 return rows;
}
async function freePort(){return new Promise((resolve,reject)=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))});s.once('error',reject)})}
async function until(check){for(let i=0;i<150;i++){try{const value=await check();if(value)return value}catch{}await new Promise(resolve=>setTimeout(resolve,30))}throw Error('Condition not reached')}
async function withServer({history={},env={},args=[]},run){
 const port=await freePort(),dir=await mkdtemp(join(tmpdir(),'radar-csv-')),base=`http://127.0.0.1:${port}`;
 await writeFile(join(dir,'state.json'),JSON.stringify({history}));
 const child=spawn(process.execPath,[...args,'src/server.js'],{cwd:process.cwd(),env:{...process.env,HOST:'127.0.0.1',PORT:String(port),DISABLE_SCAN:'1',DATA_DIR:dir,DASHBOARD_PASSWORD:password,DATABASE_URL:'',...env},stdio:'ignore'});
 try{await until(async()=>(await fetch(base+'/livez')).status===200);await run(base)}
 finally{child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(resolve=>setTimeout(resolve,2000))]);await rm(dir,{recursive:true,force:true})}
}

test('REQ-003 REQ-004: one nine-field row per report entry, in report order',()=>{
 const report=observedOutcomeReport({b:legacy,a:alerted,out:{...alerted,pool:'poolC',first:200000,peak:400000}});
 const rows=parse(outcomesCsv(report));
 assert.deepEqual(rows,[HEADER.split(','),
  ['solana','mintA','poolA','2026-01-02T03:04:05.006Z','8000','9000.5','100000','12.5','10x'],
  ['base','mintB','poolB','','6000','','20000',String(20000/6000),'below_10x']]);
});
test('REQ-003: report keeps its existing fields and adds firstSeen and firstAlert',()=>{
 assert.deepEqual(observedOutcomeReport({a:alerted}),[{chain:'solana',mint:'mintA',pool:'poolA',symbol:'A',first:8000,firstSeen:seen,firstAlert:9000.5,peak:100000,multiple:12.5,tier:'10x',missed:false,qualification:'Observed MC ratio only; not a realized or tradable return'}]);
});
test('REQ-005: commas, quotes and new lines are quoted and survive a round trip',()=>{
 assert.equal(csvField('a,b'),'"a,b"');
 assert.equal(csvField('a"b'),'"a""b"');
 assert.equal(csvField('a\nb'),'"a\nb"');
 assert.equal(csvField('a\rb'),'"a\rb"');
 assert.equal(csvField('plain'),'plain');
 const mint='m,"x"\r\ny\nz',rows=parse(outcomesCsv(observedOutcomeReport({a:{...alerted,mint}})));
 assert.equal(rows.length,2);assert.equal(rows[1].length,9);assert.equal(rows[1][1],mint);
});
test('REQ-005: formula-like text is prefixed, numbers are not',()=>{
 for(const c of '=+-@')assert.equal(csvField(c+'x'),"'"+c+'x');
 assert.equal(csvField('=a,"b"'),`"'=a,""b"""`);
 assert.equal(csvField(-1),'-1');
});
test('REQ-001 REQ-002: export needs dashboard credentials and downloads CSV',{timeout:15000},async()=>{
 await withServer({history:{a:alerted,b:legacy}},async base=>{
  for(const headers of [{},{Authorization:'Basic not-a-valid-token'}]){
   const [denied,dashboard]=[await fetch(base+'/api/export.csv',{headers}),await fetch(base+'/',{headers})];
   assert.equal(denied.status,401);assert.equal(denied.status,dashboard.status);
   assert.equal(denied.headers.get('www-authenticate'),dashboard.headers.get('www-authenticate'));
   assert.equal(await denied.text(),await dashboard.text());
  }
  const ok=await fetch(base+'/api/export.csv',{headers:authorized});
  assert.equal(ok.status,200);assert.match(ok.headers.get('content-type'),/^text\/csv/);
  assert.equal(ok.headers.get('content-disposition'),'attachment; filename="launch-risk-radar-outcomes.csv"');
  assert.equal(ok.headers.get('cache-control'),'no-store');
  assert.deepEqual(parse(await ok.text()).map(r=>r[2]),['pool','poolA','poolB']);
 });
});
test('REQ-001: empty history exports only the header',{timeout:15000},async()=>{
 await withServer({},async base=>{
  const r=await fetch(base+'/api/export.csv',{headers:authorized});
  assert.equal(r.status,200);assert.equal(await r.text(),HEADER+'\r\n');
 });
});
test('REQ-009: first observation time is set once and never invented for stored records',()=>{
 assert.equal(firstSeenTime(undefined,1000),1000);
 assert.equal(firstSeenTime({firstSeen:1000},2000),1000);
 assert.equal(firstSeenTime({first:6000},2000),undefined);
});
test('REQ-009: scanner stores firstSeen for new pools and keeps it on later scans',{timeout:20000},async()=>{
 // The child process gets a fake fetch: one quoted token with a stored pool and a new pool, no network.
 const pair=pool=>({baseToken:{address:'mintB',symbol:'B'},pairAddress:pool,marketCap:7000,liquidity:{usd:1000}});
 const mock=`globalThis.fetch=async url=>String(url).includes('/tokens/v1/base/')?Response.json(${JSON.stringify([pair('poolB'),pair('poolNew')])}):Response.json([]);`;
 const args=['--import','data:text/javascript,'+encodeURIComponent(mock)];
 const env={DISABLE_SCAN:'',TELEGRAM_BOT_TOKEN:'',TELEGRAM_CHAT_ID:'',PUMP_STREAM:'',SCAN_MS:'600000'};
 const before=Date.now(),history={'base:poolB':{...legacy,key:'base:poolB',mc:6000,liq:1000,time:before}};
 await withServer({history,args,env},async base=>{
  const scanned=async n=>until(async()=>{const s=await(await fetch(base+'/api/state',{headers:authorized})).json();return s.runs.length===n&&!s.busy&&s});
  const first=await scanned(1),row=(s,pool)=>s.rows.find(r=>r.pool===pool);
  const time=row(first,'poolNew').firstSeen;
  assert.equal(time,row(first,'poolNew').time);assert.ok(time>=before);
  assert.equal('firstSeen' in row(first,'poolB'),false);
  assert.equal((await fetch(base+'/api/scan',{method:'POST',headers:authorized})).status,202);
  const second=await scanned(2);
  assert.ok(row(second,'poolNew').time>time);assert.equal(row(second,'poolNew').firstSeen,time);
  assert.equal('firstSeen' in row(second,'poolB'),false);
  const rows=parse(await(await fetch(base+'/api/export.csv',{headers:authorized})).text());
  assert.equal(rows.find(r=>r[2]==='poolNew')[3],new Date(time).toISOString());
  assert.equal(rows.find(r=>r[2]==='poolB')[3],'');
 });
});

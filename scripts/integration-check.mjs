#!/usr/bin/env node
// Optional LIVE BASE_URL smoke check. Never prints secrets or invokes live trading.
// Usage: LIVE_BASE_URL=https://your-deployed-app.example DASHBOARD_PASSWORD=... npm run check:integration
const base=process.env.LIVE_BASE_URL;
if(!base||!process.env.DASHBOARD_PASSWORD){console.error('Set LIVE_BASE_URL (https://...) and DASHBOARD_PASSWORD privately.');process.exit(2)}
const endpoint=new URL(base);if(endpoint.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(endpoint.hostname))throw Error('Only HTTPS remote endpoints supported');
const secret='Basic '+Buffer.from('radar:'+process.env.DASHBOARD_PASSWORD).toString('base64');
const call=(path,auth=false)=>fetch(new URL(path,endpoint),{headers:auth?{Authorization:secret}:{},signal:AbortSignal.timeout(12000)});
const checks=[['/livez',false,200],['/',false,401],['/',true,200],['/api/state',true,200]];
let failures=0;
for(const [path,authorized,expected] of checks){try{const r=await call(path,authorized);const pass=r.status===expected;console.log(`${pass?'PASS':'FAIL'} ${path} auth=${authorized}: ${r.status} expected=${expected}`);if(!pass)failures++}catch(e){console.log(`FAIL ${path} connection error: ${e.message}`);failures++}}
if(failures)process.exitCode=1;

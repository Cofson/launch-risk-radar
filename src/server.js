import {assessPoolLiquidity,analyzeDeployer,solanaCohortRpc,consolidateForensics} from './forensics.js';
import {evmDeployer,evmLpIndicators} from './evm-forensics.js';
import {rugcheck} from './rugcheck.js';
import {stonkfunLaunches} from './stonkfun.js';
import {blueskyHints} from './bluesky.js';
import {solanaGoPlus,riskVerdict} from './security-extra.js';
import {monitorSummary,recordMonitorStart,recordMonitorRun} from './monitor.js';
import {goPlus} from './risk.js';
import {externalHints} from './feeds.js';
import {windowChanges,missedReport} from './analytics.js';
import {observedOutcomeReport,firstSeenTime} from './outcomes.js';
import {outcomesCsv} from './csv.js';
import {selectMints,markChecked} from './watchlist.js';
import {falsePrice,observedPeak} from './liquidity.js';
import {drainAlerts} from './telegram.js';
import {health} from './health.js';
import {provider} from './provider.js';
import {security} from './security.js';import {launchStream} from './launch.js';import {socialHints} from './social.js';
import {enrich} from './intelligence.js';import {mayEnrich,needsTrades} from './enrichment.js';import http from 'node:http';import {readFile} from 'node:fs/promises';import {timingSafeEqual} from 'node:crypto';import {discover,json} from './discovery.js';import {openStore} from './store.js';import {evaluate} from './engine.js';import {deliver} from './alerts.js';
import {shouldAlert,nextAlertedLevel} from './alert-policy.js';
const launch=launchStream();const store=await openStore(),state=store.state;let busy=false,lastManual=0;recordMonitorStart(state);const interval=Math.max(60000,Number(process.env.SCAN_MS)||60000);const page=await readFile(new URL('../public/index.html',import.meta.url));
async function scan(){if(busy)return false;busy=true;const start=Date.now(),errors=[];let success=0, enriched=0, forensicAttempts=0;try{const d=await discover();errors.push(...d.errors);for(const mint of launch.recent().slice(0,90))d.groups.solana.add(mint);const ext=await externalHints();errors.push(...ext.errors);for(const hint of ext.hints)d.groups[hint.chain].add(hint.mint);
 const feeds=await Promise.allSettled([stonkfunLaunches(),...(process.env.BLUESKY_ENABLED==='1'?[blueskyHints()]:[])]);
 for(let n=0;n<feeds.length;n++){const f=feeds[n];const source=n===0?'StonkFun':'Bluesky';if(f.status==='rejected'){errors.push(`${source}: ${f.reason?.message||'unavailable'}`);continue;}for(const hint of f.value){if(d.groups[hint.chain])d.groups[hint.chain].add(hint.mint)}}const rows=[];for(const [chain,hints] of Object.entries(d.groups)){const ids=selectMints({hints,history:Object.values(state.history),chain,now:start}),set=new Set(ids);for(let i=0;i<ids.length;i+=30){try{const pairs=await json(`https://api.dexscreener.com/tokens/v1/${chain}/${ids.slice(i,i+30).map(encodeURIComponent).join(',')}`);if(!Array.isArray(pairs))throw Error('Invalid pairs');success++;markChecked(Object.values(state.history),chain,ids.slice(i,i+30),Date.now());for(const p of pairs){if(!set.has(p.baseToken?.address)||!p.pairAddress||p.marketCap==null||p.liquidity?.usd==null)continue;const key=chain+':'+p.pairAddress,old=state.history[key],time=Date.now(),mc=Number(p.marketCap),liq=Number(p.liquidity.usd);if(!Number.isFinite(mc)||mc<=0||!Number.isFinite(liq)||liq<0)continue;const drained=falsePrice(old?.samples,{mc,liq},old?.drained);const row={key,chain,symbol:p.baseToken.symbol,mint:p.baseToken.address,pool:p.pairAddress,mc,liq,change:p.priceChange?.m5??null,created:p.pairCreatedAt??null,time,firstSeen:firstSeenTime(old,time),first:old?.first??mc,peak:observedPeak(old?.peak,mc,liq,drained),drained,checked:time,holders:null,netFlow:null,security:null};if(row.mc>=5000&&row.mc<=30000&&row.liq>=3000&&row.created&&time-row.created<=3600000&&mayEnrich(row,old,enriched,time)){enriched++;if(needsTrades(row,old,time))try{row.trades=await enrich(row,time);row.netFlow=row.trades.netFlow}catch(e){errors.push(`trades ${chain}: ${e.message}`)}try{row.security=await security(row)}catch(e){errors.push(`security ${chain}: ${e.message}`)}try{if(chain==='solana'&&process.env.RUGCHECK_ENABLED==='1'){
 try{const report=await rugcheck(row.mint);row.rugcheck=report;row.security={...row.security,critical:row.security?.critical===true||report.critical===true,verified:false};}
 catch(e){errors.push(`Rugcheck ${chain}: ${e.message}`)}
 }
 if(chain==='solana'&&process.env.GOPLUS_ENABLED==='1'){try{const gp=await solanaGoPlus(row.mint);row.security={...row.security,goPlus:gp,critical:row.security?.critical===true||gp.critical===true,verified:false};}catch(e){errors.push(`GoPlus solana: ${e.message}`)}}
 if(chain!=='solana'&&process.env.GOPLUS_ENABLED==='1'){try{row.security=await goPlus(row);if(row.security.holders!=null)row.holders=row.security.holders}catch(e){errors.push(`GoPlus ${chain}: ${e.message}`)}}}catch(e){errors.push(`onchain ${chain}: ${e.message}`)}}// Pool identity is critical: token-wide LP claims do not certify THIS pool.
 if(row.mc>=5000&&row.mc<=30000&&row.liq>=3000&&row.created&&time-row.created<=3600000){
  const poolProof=row.chain==='solana'&&row.rugcheck?assessPoolLiquidity(row.rugcheck,row.pool):
   row.chain!=='solana'?evmLpIndicators(row.security,row.pool):null;
  const deployerProof=row.chain==='solana'&&row.rugcheck?analyzeDeployer(row.rugcheck):null;
  let cohortProof=null, evmProof=null;
  const cap=Math.max(0,Math.min(3,Number(process.env.MAX_FORENSICS_PER_SCAN)||1));
  if(forensicAttempts<cap){forensicAttempts++;
   if(row.chain==='solana'&&process.env.SOLANA_COHORT_ENABLED==='1'){
    try{cohortProof=await solanaCohortRpc(row,{sampleLimit:Math.max(1,Math.min(16,Number(process.env.COHORT_TX_LIMIT)||8))});}
    catch(e){errors.push(`cohort ${chain}: ${e.message}`)}
   } else if(row.chain!=='solana'&&process.env.ETHERSCAN_API_KEY){
    try{evmProof=await evmDeployer(row);}catch(e){errors.push(`evm forensic ${chain}: ${e.message}`)}
   }
  }
  row.forensics=consolidateForensics({pool:poolProof,deployer:deployerProof,cohort:cohortProof,
     solanaRpc:row.security?.source?.startsWith('Solana RPC')?row.security:null,
     goplus:row.security?.goPlus??(row.chain!=='solana'?row.security:null),rugcheck:row.rugcheck});
  if(evmProof)row.forensics.evmDeployer=evmProof;
  if(row.forensics.critical===true)row.security={...row.security,critical:true,verified:false};
 }
 if(row.trades&&process.env.INTELLIGENCE_URL){try{const evidence=await provider(row);if(evidence){row.holders=evidence.holders;row.security={...row.security,external:evidence,critical:row.security?.critical===true||evidence.critical,verified:false}}}catch(e){errors.push(`intelligence ${chain}: ${e.message}`)}}row.riskAssessment=riskVerdict({solanaRpc:row.security?.source==='Solana RPC; token accounts, not owners'?row.security:null,goplus:row.security?.goPlus||row.security,rugcheck:row.rugcheck});
 if(row.riskAssessment.critical)row.security={...row.security,critical:true,verified:false};
 if(row.drained)row.security={...row.security,critical:true,verified:false};
 const result=evaluate(row,old,time);Object.assign(row,result);row.watch=result.label!=='OBSERVE';row.firstAlert=old?.firstAlert??(row.watch?mc:null);row.alertedLevel=shouldAlert(old,row)?nextAlertedLevel(old,row):(old?.alertedLevel??(old?.firstAlert?1:0));row.samples=[...(old?.samples??[]),{time,mc,liq}].filter(s=>time-s.time<=86400000).slice(-1440);row.windows=windowChanges(row.samples,time);state.history[key]=row;rows.push(row);if(shouldAlert(old,row))state.alerts.unshift({...row,delivery:{status:'pending'},attempts:0,alertId:key+':'+row.label+':'+time});}}catch(e){errors.push(`${chain}: ${e.message}`)}}}state.rows=rows; if(success)state.last=new Date().toISOString();for(const [key,p] of Object.entries(state.history))if(start-p.time>7*86400000&&!p.firstAlert)delete state.history[key];state.alerts=state.alerts.slice(0,1000);state.status=success?(errors.length?'Partial scan':'Scan complete'):'No successful pool requests';await store.save(state);await drainAlerts(state,store.save,Date.now())}catch(e){errors.push(e.message);state.status='Scan failed'}finally{const run={start,end:Date.now(),success,enriched,errors};state.runs.unshift(run);state.runs=state.runs.slice(0,200);recordMonitorRun(state,run);try{await store.save(state)}catch(e){console.error('Persistence failed',e.message);state.status='Persistence failed'}busy=false}return true}
const secret=process.env.DASHBOARD_PASSWORD;const host=process.env.HOST||(process.env.RAILWAY_ENVIRONMENT?'0.0.0.0':'127.0.0.1');if(host!=='127.0.0.1'&&!secret)throw Error('DASHBOARD_PASSWORD required for non-loopback binding');function auth(req){if(!secret)return true;const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Basic '+Buffer.from('radar:'+secret).toString('base64'));return a.length===b.length&&timingSafeEqual(a,b)}
const badAuth=new Map();
function protectedAuth(req,res){
 const ip=req.socket.remoteAddress||'unknown',now=Date.now();
 const recent=(badAuth.get(ip)||[]).filter(t=>now-t<15*60000);
 if(recent.length>=8){res.writeHead(429,{'Retry-After':'900','Cache-Control':'no-store'});res.end('Too many authentication attempts');return false;}
 if(auth(req)){badAuth.delete(ip);return true;}
 recent.push(now);badAuth.set(ip,recent);
 if(badAuth.size>1000)badAuth.delete(badAuth.keys().next().value);
 res.writeHead(401,{'WWW-Authenticate':'Basic realm="Radar"','Cache-Control':'no-store'});res.end('Unauthorized');return false;
}
const server=http.createServer((req,res)=>{
 if(req.url==='/api/scan'&&req.method==='POST'){
  if(!protectedAuth(req,res))return;
  const origin=req.headers.origin;if(origin){try{const parsed=new URL(origin);const hostHeader=req.headers.host;const forwarded=req.headers['x-forwarded-host'];if(!['https:','http:'].includes(parsed.protocol)||!hostHeader||![hostHeader,forwarded].includes(parsed.host)){res.writeHead(403);return res.end('Invalid origin')}}catch{res.writeHead(403);return res.end('Invalid origin')}}
  if(req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);return res.end('Cross-site request denied')}
  if(busy){res.writeHead(409,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:false,message:'Scan already running'}))}
  if(Date.now()-lastManual<20000){res.writeHead(429,{'Content-Type':'application/json','Retry-After':'20'});return res.end(JSON.stringify({ok:false,message:'Wait 20 seconds between manual scans'}))}
  lastManual=Date.now();void scan().catch(e=>console.error('Manual scan failed:',e.message));
  res.writeHead(202,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true,message:'Server-side scan started',startedAt:new Date(lastManual).toISOString()}));
 }
if(req.url==='/livez'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true}));}if(req.url==='/healthz'){const h=health(state);res.writeHead(h.ok?200:503,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(h))}if(!protectedAuth(req,res))return;if(req.url==='/api/state'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({rows:state.rows,alerts:state.alerts,status:state.status,last:state.last,runs:state.runs,missed:missedReport(state.history),outcomes:observedOutcomeReport(state.history),launch:launch.status,monitor:monitorSummary(state),telegram:{tokenConfigured:Boolean(process.env.TELEGRAM_BOT_TOKEN),chatConfigured:Boolean(process.env.TELEGRAM_CHAT_ID),lastDelivery:(state.alerts||[]).find(a=>a.delivery?.status==='sent')?.time??null},busy}))}
// REQ-001, REQ-002: placed after the shared dashboard auth check above.
if(req.url==='/api/export.csv'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="launch-risk-radar-outcomes.csv"','Cache-Control':'no-store'});return res.end(outcomesCsv(observedOutcomeReport(state.history)))}
if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(page)}res.writeHead(404);res.end()});server.listen(Number(process.env.PORT||3000),host);if(process.env.DISABLE_SCAN!=='1'){void scan();setInterval(()=>{void scan()},interval)}

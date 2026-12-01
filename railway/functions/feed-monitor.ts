// Railway Function: public-provider health telemetry (not the full scanner or a trading signal engine).
// Deployment: Railway Function, runtime Bun 1.4+, cron */5 * * * *, env DATABASE_URL, optionally TELEGRAM_BOT_TOKEN.
// Compatible with the separate Node.js scanner; stores monitoring logs in radar_probe_runs.
import pg from 'pg@8.13.0';
const db=new pg.Pool({connectionString:Bun.env.DATABASE_URL,connectionTimeoutMillis:12000,max:1});
const started=Date.now();
const endpoints=[
 ['dex_profiles','https://api.dexscreener.com/token-profiles/latest/v1'],
 ['gt_solana','https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1'],
 ['gt_base','https://api.geckoterminal.com/api/v2/networks/base/new_pools?page=1'],
 ['gt_eth','https://api.geckoterminal.com/api/v2/networks/eth/new_pools?page=1'],
 ['gt_bsc','https://api.geckoterminal.com/api/v2/networks/bsc/new_pools?page=1']
];
const results=await Promise.all(endpoints.map(async([name,url])=>{
 try{
  const response=await fetch(url,{headers:{Accept:'application/json','User-Agent':'LaunchRiskRadar/1.0 (public research)'},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(`HTTP ${response.status}`);
  const body=await response.json();const list=Array.isArray(body)?body:Array.isArray(body?.data)?body.data:null;
  if(!list)throw Error('unexpected response');return {name,ok:true,count:list.length};
 }catch(error){return {name,ok:false,error:String(error.message).slice(0,100)}}
}));
if(Bun.env.TELEGRAM_BOT_TOKEN){
 try{
  const response=await fetch('https://api.telegram.org/bot'+Bun.env.TELEGRAM_BOT_TOKEN+'/getMe',{signal:AbortSignal.timeout(10000)});
  const info=await response.json();results.push({name:'telegram_auth',ok:Boolean(response.ok&&info.ok),username:info.ok?info.result.username:null});
  if(response.ok&&info.ok){try{const updatesResponse=await fetch('https://api.telegram.org/bot'+Bun.env.TELEGRAM_BOT_TOKEN+'/getUpdates',{signal:AbortSignal.timeout(10000)});const updates=await updatesResponse.json();const chats=new Map();if(updates.ok)for(const u of updates.result||[]){const msg=u.message;if(msg?.chat?.type==='private'&&msg.text?.startsWith('/start'))chats.set(String(msg.chat.id),true)}results.push({name:'telegram_started_chats',ok:Boolean(updatesResponse.ok&&updates.ok),count:chats.size,chatIds:[...chats.keys()]})}catch(e){results.push({name:'telegram_started_chats',ok:false,error:String(e.message).slice(0,100)})}}
 }catch(error){results.push({name:'telegram_auth',ok:false,error:String(error.message).slice(0,100)})}
}
const ok=results.filter(x=>x.ok&&!x.name.startsWith('telegram_')).length;
const status=ok===0?'FAILED':ok===endpoints.length?'SUCCESS':'PARTIAL';
try{
 await db.query('CREATE TABLE IF NOT EXISTS radar_probe_runs (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, run_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL, source_results jsonb NOT NULL, duration_ms integer NOT NULL)');
 await db.query('INSERT INTO radar_probe_runs(status,source_results,duration_ms) VALUES ($1,$2::jsonb,$3)',[status,JSON.stringify(results),Date.now()-started]);
 console.log(JSON.stringify({status,ok,total:endpoints.length,durationMs:Date.now()-started,results}));
}catch(error){console.error('Radar probe persistence failed:',String(error.message).slice(0,250),error.code||'');process.exitCode=1}
finally{await db.end()}

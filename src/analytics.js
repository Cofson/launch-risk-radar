export const WINDOWS=[1,5,15,30,60];
export function windowChanges(samples,now=Date.now()){
 const sorted=[...samples].filter(s=>Number.isFinite(s.time)&&s.time<=now).sort((a,b)=>a.time-b.time);
 const latest=sorted.at(-1);if(!latest)return {};
 const result={};for(const m of WINDOWS){const boundary=now-m*60000;const reference=[...sorted].reverse().find(s=>s.time<=boundary);result[`${m}m`]=reference?{mcPct:reference.mc>0?(latest.mc/reference.mc-1)*100:null,liqPct:reference.liq>0?(latest.liq/reference.liq-1)*100:null,from:reference.time,to:latest.time}:null}return result;
}
export function missedReport(history){return Object.values(history).filter(p=>p.first>=5000&&p.first<=30000&&p.peak>=p.first*10&&!p.firstAlert).sort((a,b)=>b.peak/b.first-a.peak/a.first).map(p=>({chain:p.chain,mint:p.mint,pool:p.pool,symbol:p.symbol,first:p.first,peak:p.peak,multiple:p.peak/p.first,qualification:'observed-only; not tradable returns'}));}

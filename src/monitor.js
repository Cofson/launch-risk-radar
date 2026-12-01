// Persisted rolling daily counters. Actual 7d uptime requires an external uptime probe.
const DAY=86400000;
export function recordMonitorStart(state,now=Date.now()){state.monitor??={start:now,days:{}};state.monitor.days??={};return state.monitor}
export function recordMonitorRun(state,run,now=Date.now()){
 const m=recordMonitorStart(state,now),key=new Date(now).toISOString().slice(0,10),day=m.days[key]??={success:0,failed:0,total:0,errors:0,first:now,last:now};
 day.total++;if(run.success>0)day.success++;else day.failed++;
 day.errors+=run.errors?.length||0;day.last=now;m.days[key]=day;
 for(const [date,v] of Object.entries(m.days))if(now-v.last>8*DAY)delete m.days[date];
 return day;
}
export function monitorSummary(state,now=Date.now()){
 const start=Number(state.monitor?.start)||null,days=Object.entries(state.monitor?.days||{}).filter(([,v])=>now-v.last<=7*DAY);
 const sum=k=>days.reduce((s,[,v])=>s+(v[k]||0),0);
 const elapsed=start==null?0:Math.max(0,now-start);
 return {start:start?new Date(start).toISOString():null,elapsedHours:+(elapsed/3600000).toFixed(2),sevenDayWindowComplete:elapsed>=7*DAY,
  successfulRuns:sum('success'),failedRuns:sum('failed'),totalRuns:sum('total'),providerErrors:sum('errors'),daily:days.map(([date,v])=>({date,...v})),
  alerts:(state.alerts||[]).filter(x=>x.time>=now-7*DAY).length,uptimeVerified:false,
  notes:'Process-based scan counters only; an independent availability check is needed for uptime/SLA.'};
}

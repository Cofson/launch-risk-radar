export function health(state,now=Date.now()){
 const last=Date.parse(state.last||'');const fresh=Number.isFinite(last)&&now-last<5*60*1000;
 return {ok:fresh,scanner:fresh?'active':'stale',lastSuccess:state.last||null,lastStatus:state.status||'not started',lastRun:(state.runs||[])[0]?.end||null};
}

// Ex-post market-cap observations, NOT achieved trading returns.
export function classifyObservedOutcome(row){
 const first=Number(row.firstObservedMc??row.first);
 const peak=Number(row.peakObservedMc??row.peak);
 if(!(first>0)||!(peak>=first))return {multiple:null,tier:'UNKNOWN',missed:false};
 const multiple=peak/first;
 const tier=multiple>=100?'100x':multiple>=50?'50x':multiple>=10?'10x':'below_10x';
 return {multiple,tier,missed:first>=5000&&first<=30000&&multiple>=10&&!row.firstAlert};
}
// REQ-009: set once on first observation; records stored before this field existed stay without it.
export function firstSeenTime(old,time){return old?old.firstSeen:time;}
export function observedOutcomeReport(history){
 return Object.values(history).map(row=>({...row,...classifyObservedOutcome(row)}))
  .filter(row=>row.multiple!==null&&row.first>=5000&&row.first<=30000)
  .sort((a,b)=>b.multiple-a.multiple)
  .map(row=>({chain:row.chain,mint:row.mint,pool:row.pool,symbol:row.symbol,first:row.first,firstSeen:row.firstSeen??null,firstAlert:row.firstAlert??null,peak:row.peak,multiple:row.multiple,tier:row.tier,missed:row.missed,qualification:'Observed MC ratio only; not a realized or tradable return'}));
}

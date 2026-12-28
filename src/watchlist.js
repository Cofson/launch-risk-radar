// Which tokens one scan asks about, when a chain has more of them than the limit.
// A signal compares two snapshots at most three minutes apart, so a new token
// that is seen once and then dropped can never raise one.
export const SCAN_LIMIT=180;
const YOUNG_SHARE=2/3,DAY=86400000,HOUR=3600000;
export function selectMints({hints,history,chain,now=Date.now(),limit=SCAN_LIMIT}){
 const known=new Map();
 for(const p of history){
  if(p.chain!==chain)continue;
  const k=known.get(p.mint)??{mint:p.mint,created:0,seen:0,checked:0,alerted:false};
  k.created=Math.max(k.created,p.created??0);
  k.seen=Math.max(k.seen,p.time??0);
  k.checked=Math.max(k.checked,p.checked??p.time??0);
  k.alerted||=Boolean(p.firstAlert);
  known.set(p.mint,k);
 }
 const tracked=[...known.values()].filter(k=>now-k.seen<DAY);
 // Only the first hour of a pool can raise a signal: check these on every scan.
 const isYoung=k=>k.created>0&&now-k.created<=HOUR;
 const young=tracked.filter(isYoung).sort((a,b)=>b.created-a.created).map(k=>k.mint);
 const reserved=Math.ceil(limit*YOUNG_SHARE);
 const unseen=[...hints].filter(m=>!known.has(m));
 const older=tracked.filter(k=>!isYoung(k)).sort((a,b)=>a.checked-b.checked);
 const order=[
  ...young.slice(0,reserved),
  ...unseen,
  ...young.slice(reserved),
  ...older.filter(k=>k.alerted).map(k=>k.mint),
  ...older.map(k=>k.mint),   // least recently checked first, so all take turns
  ...hints,                  // known, last seen more than a day ago, hinted again
 ];
 return [...new Set(order)].slice(0,limit);
}
/** Record that these tokens were asked about, including pools missing from the reply. */
export function markChecked(history,chain,mints,now=Date.now()){
 const asked=new Set(mints);
 for(const p of history)if(p.chain===chain&&asked.has(p.mint))p.checked=now;
}

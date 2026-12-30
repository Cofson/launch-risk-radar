// A pool can keep showing a price, even a rising one, that nobody can sell at.
export const MIN_POOL=3000,GONE_SHARE=0.2,JUMP=20;
const usable=s=>Number.isFinite(s?.mc)&&s.mc>0&&Number.isFinite(s?.liq)&&s.liq>=0;
/** Liquidity fell below 20% of its high in the stored samples. */
function drained(samples,current,previous){
 let peak=previous?.peakLiq>0?{liq:previous.peakLiq,mc:previous.peakLiqMc??0,time:previous.peakAt}:null;
 for(const s of samples)if(!peak||s.liq>peak.liq)peak=s;
 if(!peak||peak.liq<MIN_POOL||!(current.liq<peak.liq*GONE_SHARE))return null;
 const priceHeld=peak.mc>0&&current.mc>=peak.mc*0.5;
 return {kind:'drained',peakLiq:peak.liq,peakLiqMc:peak.mc,peakAt:peak.time,liq:current.liq,priceHeld,
  message:priceHeld?'Price shown, liquidity gone':'Liquidity gone'};
}
/**
 * The price rose 20 times or more from one snapshot to the next while liquidity
 * did not follow. In a constant-product pool a price m times higher comes with
 * about sqrt(m) times more liquidity; less than a fifth of that is not a trade.
 */
function unbacked(samples,current,previous){
 let from=previous?.jumpFrom>0?previous.jumpFrom:null;
 const all=[...samples,current];
 for(let i=1;i<all.length;i++){
  const a=all[i-1],b=all[i],m=b.mc/a.mc;
  if(a.liq>0&&m>=JUMP&&b.liq<a.liq*Math.sqrt(m)*GONE_SHARE)from=a.mc;
 }
 // The mark stays until the price is back near the level it jumped from.
 if(!from||current.mc<from*5)return null;
 return {kind:'unbacked',jumpFrom:from,liq:current.liq,priceHeld:true,message:'Price not backed by liquidity'};
}
/** Null when the shown price is plausible. `previous` keeps a mark after old samples expire. */
export function falsePrice(samples,current,previous=null){
 const list=(samples??[]).filter(usable);
 if(!usable(current))return null;
 const gone=drained(list,current,previous),jump=unbacked(list,current,previous);
 if(gone)return jump?{...gone,jumpFrom:jump.jumpFrom}:gone;
 return jump&&previous?.peakLiq?{...jump,peakLiq:previous.peakLiq,peakLiqMc:previous.peakLiqMc,peakAt:previous.peakAt}:jump;
}
/** Highest market cap seen while the pool had liquidity to support it. */
export function observedPeak(oldPeak,mc,liq,mark){
 if(oldPeak==null)return mc;
 return mark||!(liq>=MIN_POOL)?oldPeak:Math.max(oldPeak,mc);
}

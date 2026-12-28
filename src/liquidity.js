// A pool can keep showing a price, even a rising one, after its liquidity is gone.
// Nobody can sell at that price.
export const MIN_POOL=3000,GONE_SHARE=0.2;
export function drainedPool(samples,current){
 let peak=null;
 for(const s of samples??[])if(Number.isFinite(s.liq)&&(!peak||s.liq>peak.liq))peak=s;
 if(!peak||peak.liq<MIN_POOL||!(current.liq<peak.liq*GONE_SHARE))return null;
 const priceHeld=peak.mc>0&&current.mc>=peak.mc*0.5;
 return {peakLiq:peak.liq,peakAt:peak.time,liq:current.liq,priceHeld,
  message:priceHeld?'Price shown, liquidity gone':'Liquidity gone'};
}
/** Highest market cap seen while the pool still had liquidity behind it. */
export function observedPeak(oldPeak,mc,drained){
 if(oldPeak==null)return mc;
 return drained?oldPeak:Math.max(oldPeak,mc);
}

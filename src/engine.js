export function evaluate(p, previous, now=Date.now()) {
 const fresh=previous && now-previous.time<=180000 && now>previous.time;
 const eligible=p.mc>=5000&&p.mc<=30000&&p.liq>=3000&&p.created>0&&now>=p.created&&now-p.created<=3600000;
 const reasons=[];
 if(fresh&&p.liq>=previous.liq*1.12&&previous.liq>0) reasons.push('Liquidity growth >=12%');
 if(fresh&&p.holders!=null&&previous.holders>0&&p.holders>=previous.holders*1.15) reasons.push('Holder growth >=15%');
 // Baseline: the last complete snapshot, or the five minutes before the current window from the same reply.
 const baseline=previous?.trades?.complete===true&&previous.netFlow!=null?previous.netFlow:p.trades?.priorNetFlow;
 if(fresh&&p.trades?.complete===true&&p.netFlow!=null&&p.netFlow>1000&&baseline!=null&&p.netFlow>Math.max(0,baseline)*1.2) reasons.push('Positive net flow acceleration');
 const risk=p.security?.critical===true;
 const verified=p.security?.verified===true&&p.security?.critical===false;
 const label=!eligible||risk||reasons.length<2?'OBSERVE':verified&&reasons.length===3?'BUY':verified?'PRE-BUY':'EARLY WATCH';
 return {label,reasons,risk,verified};
}

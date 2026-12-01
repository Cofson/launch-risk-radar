// Solana mint/owner concentration: owner-level analysis of largest token accounts.
// Incomplete largest-account lists are *not* full supply distribution.
export function concentration(accounts, totalSupplyRaw){
  const total=Number(totalSupplyRaw);
  if(!Number.isFinite(total)||total<=0||!Array.isArray(accounts))return {top10OwnersShare:null,largestOwners:[],complete:false};
  const owners=new Map();let unknown=0;
  for(const a of accounts){
    const amount=Number(a.amount);
    if(!Number.isFinite(amount)||amount<0)continue;
    if(typeof a.owner!=='string'||!a.owner){unknown+=amount;continue}
    owners.set(a.owner,(owners.get(a.owner)||0)+amount);
  }
  const ranked=[...owners].sort((a,b)=>b[1]-a[1]);
  return {top10OwnersShare:ranked.slice(0,10).reduce((s,[,v])=>s+v,0)/total,largestOwners:ranked.slice(0,10).map(([owner,amount])=>({owner,share:amount/total})),complete:false,unattributedShare:unknown/total};
}
export function walletGrowth(current,old){
  if(!Number.isInteger(current)||!Number.isInteger(old)||old<=0)return null;
  return (current-old)/old;
}

// Official, documented StonkFun read API. Never performs launches, signs transactions, or claims fees.
import {validMint} from './feeds.js';
const BASE='https://www.stonkfun.me';
export function extractStonkLaunches(data,now=Date.now()){
 if(!data||data.degraded===true)throw Error('StonkFun data degraded');
 if(!Array.isArray(data.pools))throw Error('StonkFun missing pools');
 return data.pools.map(p=>{
  const mint=p.mint??p.baseMint??p.token?.mint??p.base?.mint??p.baseToken?.address;
  const t=p.createdAt??p.launchedAt??p.launchAt??p.created_at??p.timestamp;
  const time=typeof t==='number'?(t>1e12?t:t*1000):Date.parse(t);
  return {chain:'solana',mint,time,source:'StonkFun official launches'};
 }).filter(x=>validMint(x.chain,x.mint)&&Number.isFinite(x.time)&&x.time<=now&&now-x.time<3600000);
}
export async function stonkfunLaunches(get=fetch,now=Date.now()){
 const u=new URL('/api/v2/launches/recent?limit=100&order=desc',BASE);
 const r=await get(u.toString(),{signal:AbortSignal.timeout(10000),headers:{'Accept':'application/json'}});
 if(!r.ok)throw Error(`StonkFun HTTP ${r.status}`);
 const j=await r.json();return extractStonkLaunches(j,now);
}

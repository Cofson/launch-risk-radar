// Optional external intelligence. Unknown evidence never becomes a verified safety claim.
export function normalizeEvidence(x,row,now=Date.now()){
 if(!x||x.chain!==row.chain||x.mint!==row.mint||x.pool!==row.pool||!Number.isFinite(Date.parse(x.time))||Math.abs(now-Date.parse(x.time))>120000)throw Error('Evidence identity or freshness mismatch');
 const fields=['lpSafe','deployerSafe','bundlesSafe','ownersSafe','contractSafe'];
 const critical=fields.some(k=>x[k]===false);
 return {holders:Number.isInteger(x.holders)&&x.holders>=0?x.holders:null,critical,verified:false,unknown:fields.filter(k=>typeof x[k]!=='boolean'),externalClaims:Object.fromEntries(fields.map(k=>[k,x[k]??null]))};
}
export async function provider(row){if(!process.env.INTELLIGENCE_URL)return null;const u=new URL(process.env.INTELLIGENCE_URL);if(u.protocol!=='https:')throw Error('HTTPS required');for(const k of ['chain','mint','pool'])u.searchParams.set(k,row[k]);const r=await fetch(u,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Intelligence HTTP '+r.status);return normalizeEvidence(await r.json(),row);}

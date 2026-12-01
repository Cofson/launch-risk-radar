// Conservative third-party security enrichment; UNKNOWN is not safe.
export const CHAIN_IDS={ethereum:'1',bsc:'56',base:'8453'};
const FLAG_FIELDS=['is_honeypot','cannot_sell_all','is_blacklisted','is_mintable','hidden_owner','can_take_back_ownership','owner_change_balance','transfer_pausable','is_proxy'];
export function parseGoPlus(x){
 if(!x||typeof x!=='object')return {source:'GoPlus',critical:null,verified:false,unknown:['provider did not return data']};
 const flags=Object.fromEntries(FLAG_FIELDS.map(k=>[k,x[k]??null]));
 const critical=FLAG_FIELDS.some(k=>String(x[k])==='1');
 const ownerPercent=Number(x.owner_percent),holderCount=Number(x.holder_count);
 return {source:'GoPlus Token Security',critical,verified:false,flags,holders:Number.isFinite(holderCount)&&holderCount>=0?holderCount:null,
 ownerShare:Number.isFinite(ownerPercent)&&ownerPercent>=0?ownerPercent:null,
 unknown:FLAG_FIELDS.filter(k=>x[k]==null),
 // lp_holders and locks need independent cross-validation; do not mark verified.
 lpHolders:Array.isArray(x.lp_holders)?x.lp_holders.slice(0,10).map(h=>({address:h.address,percent:h.percent,is_locked:h.is_locked})):null};
}
export async function goPlus(row){
 const chainId=CHAIN_IDS[row.chain];if(!chainId)return null;
 const token=process.env.GOPLUS_ACCESS_TOKEN;
 const path=`https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${encodeURIComponent(row.mint)}`;
 const headers={};if(token)headers.Authorization=`Bearer ${token}`;
 const r=await fetch(path,{headers,signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error(`GoPlus HTTP ${r.status}`);
 const j=await r.json();if(j.code!==1&&String(j.code)!=='1')throw Error('GoPlus API error');
 const value=j.result?.[row.mint.toLowerCase()];if(!value)throw Error('GoPlus token result unavailable');return parseGoPlus(value);
}

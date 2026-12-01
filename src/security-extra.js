// Risk indicators are deliberately NOT "safe" verdicts. Unknown LP/deployer/bundle => BUY gated off.
export function parseSolanaGoPlus(data,mint){
 const result=data?.result??{};const x=result[mint]??result[mint.toLowerCase()]??null;
 if(!x)return {critical:null,verified:false,source:'GoPlus Solana',unknown:['token security unavailable']};
 const flags=['mintable','freezable','close_authority','is_blacklisted','transfer_fee','transfer_hook'];
 const set=Object.fromEntries(flags.map(k=>[k,x[k]??null]));
 const critical=Object.entries(set).some(([k,v])=>['mintable','freezable','close_authority','is_blacklisted'].includes(k)&&String(v)==='1');
 const lpLocked=x.is_locked==='1'?true:x.is_locked==='0'?false:null;
 return {source:'GoPlus Solana',critical,verified:false,flags:set,lpLocked,lockedDetail:x.locked_detail??null,
  deployer:x.creator??x.creator_address??null,unknown:['LP lock independent confirmation','linked deployer wallets','bundled first-block buyers','control of pool reserves']};
}
export async function solanaGoPlus(mint,get=fetch){const token=process.env.GOPLUS_ACCESS_TOKEN;const headers=token?{Authorization:`Bearer ${token}`}:{},u=new URL('https://api.gopluslabs.io/api/v1/solana/token_security');u.searchParams.set('contract_addresses',mint);const r=await get(u.toString(),{headers,signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('GoPlus Solana HTTP '+r.status);const j=await r.json();if(String(j.code)!=='1')throw Error('GoPlus Solana response error');return parseSolanaGoPlus(j,mint)}
export function riskVerdict(sources={}){
 const checks=Object.values(sources).filter(Boolean);const critical=checks.some(c=>c.critical===true);
 const lpSafe=checks.some(c=>c.lpLocked===true||c.lpSafe===true);
 const deployerVerified=checks.some(c=>c.deployerVerified===true);
 const bundleVerified=checks.some(c=>c.bundleVerified===true);
 const unknown=['LP unlock and ownership','deployer funding history','first-block bundle graph'].filter((x,i)=>![lpSafe,deployerVerified,bundleVerified][i]);
 return {critical,verified:false,lpSafe,deployerVerified,bundleVerified,unknown,source:checks.map(c=>c.source||'unknown').join(', ')};
}

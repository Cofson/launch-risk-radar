// Public-source launch discovery. One GeckoTerminal network per minute;
// with SCAN_MS=60000, each supported network is sampled about every four minutes.
// This is NOT pre-DEX coverage or a guarantee of detecting every launch.
// Network rotation limits GeckoTerminal calls
// while DexScreener profiles and boosts are polled on every cycle.
const networks={solana:'solana',base:'base',bsc:'bsc',ethereum:'eth'};
// Bounded upstream retries: honor Retry-After, otherwise use short backoff.
// A single scan never waits indefinitely for one unreliable provider.
export async function json(url,{get=fetch,timeoutMs=12000,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),attempts=2}={}){
 for(let attempt=0;attempt<Math.min(3,Math.max(1,attempts));attempt++){
  const response=await get(url,{signal:AbortSignal.timeout(timeoutMs),headers:{Accept:'application/json'}});
  if(response.ok)return response.json();
  if(![429,502,503,504].includes(response.status)||attempt===attempts-1)throw Error(`HTTP ${response.status}`);
  const retryAfter=response.headers?.get?.('retry-after');
  const seconds=retryAfter&&/^\d{1,2}$/.test(retryAfter)?Number(retryAfter):null;
  await sleep(Math.min(4000,seconds===null?300*(2**attempt):Math.max(250,seconds*1000)));
 }
 throw Error('Provider unavailable');
}
export function geckoBaseMints(data,network,chain){
 if(!Array.isArray(data?.data))throw Error('Invalid GeckoTerminal response');
 const mints=new Set();
 for(const pool of data.data){
  const id=pool?.relationships?.base_token?.data?.id;
  if(typeof id!=='string'||!id.startsWith(`${network}_`))continue;
  const mint=id.slice(network.length+1);
  const valid=chain==='solana'?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint):/^0x[\da-fA-F]{40}$/.test(mint);
  if(valid)mints.add(mint);
 }
 return mints;
}
export function rotatingNetwork(now=Date.now()){
 const entries=Object.entries(networks);
 return entries[Math.floor(now/60000)%entries.length];
}
export async function discover({now=Date.now(),get=fetch}={}){
 const groups=Object.fromEntries(Object.keys(networks).map(c=>[c,new Set()]));
 const errors=[];
 const [chain,network]=rotatingNetwork(now);
 const tasks=[(async()=>{
  try{
   const result=await json(`https://api.geckoterminal.com/api/v2/networks/${network}/new_pools?page=1`,{get});
   for(const mint of geckoBaseMints(result,network,chain))groups[chain].add(mint);
  }catch(error){errors.push(`${chain} new pools: ${error.message}`)}
 })()];
 for(const path of ['token-profiles/latest/v1','token-boosts/latest/v1'])tasks.push((async()=>{
  try{
   const result=await json('https://api.dexscreener.com/'+path,{get});
   if(!Array.isArray(result))throw Error('Invalid response');
   for(const item of result){
    if(!groups[item.chainId]||typeof item.tokenAddress!=='string')continue;
    const valid=item.chainId==='solana'?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(item.tokenAddress):/^0x[\da-fA-F]{40}$/.test(item.tokenAddress);
    if(valid)groups[item.chainId].add(item.tokenAddress);
   }
  }catch(error){errors.push(`${path}: ${error.message}`)}
 })());
 await Promise.all(tasks);
 return {groups,errors,geckoNetwork:chain};
}

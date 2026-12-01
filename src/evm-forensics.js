/** Optional Etherscan v2 on-chain data. Paid API/rate limits may apply.
 * This is an evidence graph, not proof of safety or private block-level bundles.
 */
const CHAINS={ethereum:1,base:8453,bsc:56};
const EVM=/^0x[a-fA-F0-9]{40}$/;
export function parseEvmDeployer(creation,transactions=[],token){
 const c=Array.isArray(creation)?creation.find(x=>String(x.contractAddress).toLowerCase()===String(token).toLowerCase()):null;
 if(!c||!EVM.test(c.contractCreator||''))return {source:'Etherscan contract creation',creator:null,critical:null,verified:false,unknown:['contract creator not identified']};
 const creator=c.contractCreator.toLowerCase();
 const txs=Array.isArray(transactions)?transactions.filter(x=>String(x.from||'').toLowerCase()===creator):[];
 const first=txs.filter(x=>String(x.isError??'0')==='0').slice(0,50);
 const contractCreations=first.filter(x=>!x.to&&EVM.test(x.contractAddress||''));
 return {source:'Etherscan v2 creation + sampled native transfers',creator,creationTx:c.txHash||null,
  sampledCreatorTransactions:txs.length,observedContractDeployments:contractCreations.length,
  fundingSenders:[...new Set((Array.isArray(transactions)?transactions:[]).filter(x=>String(x.to||'').toLowerCase()===creator).map(x=>String(x.from||'').toLowerCase()).filter(x=>EVM.test(x)))].slice(0,30),
  critical:null,verified:false,unknown:['internal calls and funding bridges excluded','creator token history is partial','shared wallets and private bundles not proven']};
}
export async function evmDeployer(row,{get=fetch,apiKey=process.env.ETHERSCAN_API_KEY}={}){
 const chain=CHAINS[row.chain];if(!chain||!EVM.test(row.mint))return null;
 if(!apiKey)return {source:'Etherscan v2',verified:false,critical:null,unknown:['ETHERSCAN_API_KEY missing']};
 const base='https://api.etherscan.io/v2/api';
 async function call(params){const url=new URL(base);for(const [k,v] of Object.entries({chainid:chain,apikey:apiKey,...params}))url.searchParams.set(k,String(v));const res=await get(url.toString(),{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('Etherscan HTTP '+res.status);const js=await res.json();if(String(js.status)!=='1'||!Array.isArray(js.result))throw Error('Etherscan response: '+String(js.message||'not available'));return js.result}
 const creation=await call({module:'contract',action:'getcontractcreation',contractaddresses:row.mint});
 const creator=creation.find(x=>String(x.contractAddress).toLowerCase()===row.mint.toLowerCase())?.contractCreator;
 if(!creator)return parseEvmDeployer(creation,[],row.mint);
 let txs=[];try{txs=await call({module:'account',action:'txlist',address:creator,startblock:0,endblock:99999999,sort:'asc',page:1,offset:100})}catch{}
 return parseEvmDeployer(creation,txs,row.mint);
}
export function evmLpIndicators(goplus,pool){
 const entries=Array.isArray(goplus?.lpHolders)?goplus.lpHolders:[];
 const matches=entries.filter(x=>String(x.address||'').toLowerCase()===String(pool||'').toLowerCase());
 return {source:'GoPlus LP holder metadata',poolMatched:matches.length===1,verified:false,critical:null,
  locked:matches.length===1?matches[0].is_locked:null,
  unknown:['LP holders describe token custody, not necessarily pool reserve removability','pool-specific lock proof unavailable']};
}

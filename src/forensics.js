/**
 * Evidence-limited forensics. No signal in this module is a proof of safety.
 * RPC signature windows are RECENT, not guaranteed first-block, unless exhausted.
 */
const B58=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const toNumber=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
const validAddress=x=>typeof x==='string'&&B58.test(x);
const asAddress=x=>typeof x==='string'?x:(x?.pubkey||x?.address||null);

export function assessPoolLiquidity(report,pool){
 const markets=Array.isArray(report?.markets)?report.markets:[];
 const normalized=markets.map(m=>({market:m,identity:[m.pubkey,m.pairAddress,m.market,m.address,m.id,m.marketId].filter(Boolean).map(String)}));
 const matches=normalized.filter(x=>x.identity.some(a=>a.toLowerCase()===String(pool||'').toLowerCase()));
 if(matches.length!==1)return {source:'Rugcheck markets',status:'UNKNOWN',poolMatched:false,marketCount:markets.length,lockedPct:null,critical:null,verified:false,unknown:matches.length>1?'ambiguous market identity':'pool not matched in provider report'};
 const m=matches[0].market;
 const lockedPct=toNumber(m.lpLockedPct??m.lp?.lpLockedPct??m.lp?.lockedPct);
 const burnedPct=toNumber(m.lpBurnedPct??m.lp?.lpBurnedPct);
 // Explicit Rugcheck percentage-point contract: 1 means 1%, not a 100% fraction.
 const validRatio=lockedPct!==null&&lockedPct>=0&&lockedPct<=100;
 const validBurn=burnedPct!==null&&burnedPct>=0&&burnedPct<=100;
 const percent=validRatio?lockedPct/100:null;
 const burned=validBurn?burnedPct/100:null;
 const unlockTimestamp=toNumber(m.unlockDate??m.unlockAt??m.lp?.unlockDate);
 const lockExpired=unlockTimestamp!==null&&(unlockTimestamp<1e12?unlockTimestamp*1000:unlockTimestamp)<=Date.now();
 const critical=(validRatio&&percent<0.5)||(validBurn&&burned<0.5&&percent===null)||lockExpired?true:null;
 return {source:'Rugcheck pool-specific market indicator',status:critical?'RISK':validRatio||validBurn?'INDICATOR':'UNKNOWN',poolMatched:true,
  lockedPct:validRatio?percent*100:null,burnedPct:validBurn?burned*100:null,unlockTimestamp,lockExpired,critical,verified:false,
  unknown:'provider lock/burn indicator does not prove reserves are non-removable or lock ownership'};
}

export function analyzeDeployer(report){
 const address=report?.creator||report?.creatorAddress||null;
 const history=Array.isArray(report?.creatorTokens)?report.creatorTokens:[];
 const rugged=history.filter(t=>t?.rugged===true||t?.rug===true||t?.risks?.some?.(r=>/rug/i.test(r.name||''))).length;
 return {source:'Rugcheck creator metadata',address:validAddress(address)?address:null,historySample:history.length,observedPriorRugs:rugged,
  critical:rugged>0?true:null,verified:false,unknown:['creator funding provenance','coverage of historical token launches','linked deployer wallets']};
}

export function analyzeTxCohort(transactions,{fullHistory=false,maxSignatures=0}={}){
 const valid=(transactions||[]).filter(x=>x?.meta?.err==null&&Number.isInteger(x.slot));
 const slots=new Map(),funders=new Map(),signers=new Set();let minSlot=Infinity,maxSlot=-Infinity;
 for(const tx of valid){
  const signerKeys=(tx.transaction?.message?.accountKeys||[]).filter(k=>k?.signer===true||typeof k==='string'&&k===tx.transaction?.message?.accountKeys?.[0]).map(asAddress).filter(validAddress);
  if(!signerKeys.length)continue;
  const first=signerKeys[0];signers.add(first);minSlot=Math.min(minSlot,tx.slot);maxSlot=Math.max(maxSlot,tx.slot);
  if(!slots.has(tx.slot))slots.set(tx.slot,new Set());slots.get(tx.slot).add(first);
  const instructions=[...(tx.transaction?.message?.instructions||[]),...(tx.meta?.innerInstructions||[]).flatMap(x=>x.instructions||[])];
  for(const instr of instructions){if(instr.program!=='system'||!['transfer','transferWithSeed'].includes(instr.parsed?.type))continue;
   const info=instr.parsed?.info||{};if(!validAddress(info.source)||!validAddress(info.destination)||Number(info.lamports)<=0)continue;
   if(!funders.has(info.source))funders.set(info.source,new Set());funders.get(info.source).add(info.destination);
  }
 }
 const sharedSlotGroups=[...slots.entries()].filter(([,set])=>set.size>=2).map(([slot,set])=>({slot,signers:[...set].slice(0,15),count:set.size}));
 const fundingGroups=[...funders.entries()].map(([funder,recipients])=>({funder,recipients:[...recipients].filter(a=>signers.has(a))})).filter(x=>x.recipients.length>=2).sort((a,b)=>b.recipients.length-a.recipients.length).slice(0,10);
 return {source:'Solana RPC sampled transactions',sampledTransactions:valid.length,sampledDistinctSigners:signers.size,
  minSlot:Number.isFinite(minSlot)?minSlot:null,maxSlot:maxSlot>=0?maxSlot:null,
  sharedSlotGroups,sharedFundingGroups:fundingGroups,
  potentialCoordination:sharedSlotGroups.length>0||fundingGroups.length>0,
  firstBlockCovered:fullHistory===true,completeHistory:fullHistory===true,
  critical:null,verified:false,unknown:[fullHistory?'initial transaction sample still misses non-wallet aggregation':'sample is not verified first block',
  'same slot is not proof of a Jito bundle','common funding is not proof of coordinated buying','RPC access and attribution can be partial'],
  checkedSignatureCount:maxSignatures};
}

export function consolidateForensics({pool,deployer,cohort,solanaRpc,goplus,rugcheck}={}){
 const reports=[pool,deployer,cohort,solanaRpc,goplus,rugcheck].filter(Boolean);
 const critical=reports.some(x=>x.critical===true);
 return {source:'Multi-source pool/deployer/cohort forensics',critical,verified:false,
  pool:pool||null,deployer:deployer||null,bundles:cohort||null,
  riskLevel:critical?'HIGH':reports.length?'UNKNOWN / PARTIAL':'UNKNOWN',
  unknown:['pool reserves and actual removability not independently certified','wallet funding graph is not complete','bundle builder/order flow and private mempool not observed']};
}

export async function solanaCohortRpc(row,{get=fetch,url=process.env.SOLANA_RPC_URL||'https://api.mainnet-beta.solana.com',sampleLimit=10}={}){
 if(row.chain!=='solana'||!validAddress(row.mint)||!validAddress(row.pool))return {source:'Solana RPC cohort',critical:null,verified:false,unknown:['unsupported chain or invalid identity']};
 async function rpc(method,params){const r=await get(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(11000)});if(!r.ok)throw Error(`RPC ${method} HTTP ${r.status}`);const x=await r.json();if(x.error)throw Error(`RPC ${method} error ${x.error.code??'unknown'}`);return x.result;}
 // 100 latest pool signatures; a full page means the early history is NOT established.
 const signatures=await rpc('getSignaturesForAddress',[row.pool,{limit:100}]);
 if(!Array.isArray(signatures))throw Error('Invalid getSignaturesForAddress response');
 const sorted=[...signatures].filter(s=>!s.err&&s.signature).sort((a,b)=>a.slot-b.slot);
 const oldest=sorted.slice(0,Math.max(1,Math.min(16,sampleLimit)));
 // An RPC page shorter than 100 does not prove the endpoint retained full launch history.
 const fullHistory=false;
 const txs=await Promise.all(oldest.map(async sig=>{try{return await rpc('getTransaction',[sig.signature,{encoding:'jsonParsed',maxSupportedTransactionVersion:0,commitment:'confirmed'}])}catch{return null}}));
 const summary=analyzeTxCohort(txs.filter(Boolean),{fullHistory,maxSignatures:signatures.length});
 return {...summary,requestedTransactions:oldest.length,resolvedTransactions:txs.filter(Boolean).length,
  poolIdentity:row.pool,mintIdentity:row.mint};
}

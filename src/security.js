import {concentration} from './wallet.js';
import {json} from './discovery.js';
export function assessSolana(mint,largest,supply){
 const amount=Number(supply?.value?.amount), accounts=largest?.value;
 const top10=amount>0&&Array.isArray(accounts)?accounts.slice(0,10).reduce((s,a)=>s+Number(a.amount),0)/amount:null;
 const critical=Boolean(mint?.mintAuthority||mint?.freezeAuthority||mint?.isInitialized===false);
 return {critical,verified:false,top10:Number.isFinite(top10)?top10:null,mintAuthority:mint?.mintAuthority??null,freezeAuthority:mint?.freezeAuthority??null,unknown:['LP control','deployer history','linked wallets','bundles','beneficial owners'],source:'Solana RPC; token accounts, not owners'};
}
export async function security(row){
 if(row.chain!=='solana')return {critical:null,verified:false,unknown:['EVM contract security','LP control','holders']};
 const url=process.env.SOLANA_RPC_URL||'https://api.mainnet-beta.solana.com';
 async function rpc(method,params){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('RPC HTTP '+r.status);const j=await r.json();if(j.error||!j.result)throw Error('RPC unavailable');return j.result;}
 const [a,b,c]=await Promise.all([rpc('getAccountInfo',[row.mint,{encoding:'jsonParsed'}]),rpc('getTokenLargestAccounts',[row.mint]),rpc('getTokenSupply',[row.mint])]);
 const mint=a.value?.data?.parsed?.info;if(!mint)throw Error('Mint data unavailable');const initial=assessSolana(mint,b,c);try{const addresses=(b.value||[]).slice(0,20).map(x=>x.address);if(addresses.length){const raw=await rpc('getMultipleAccounts',[addresses,{encoding:'jsonParsed'}]);const accounts=raw.value.map((v,i)=>({owner:v?.data?.parsed?.info?.owner||null,amount:b.value[i].amount}));return {...initial,concentration:concentration(accounts,c.value?.amount)};}}catch{}return initial;
}

import {json} from './discovery.js';
const networks={solana:'solana',base:'base',bsc:'bsc',ethereum:'eth'};
export const TRADE_PAGE=300;
export function aggregateTrades(data,pool,now=Date.now(),created=null){
 const end=now-300000, start=end-300000; const seen=new Set(), buyers=new Set(), sellers=new Set();let buy=0,sell=0,prior=0,oldest=Infinity;
 for(const t of data){const a=t.attributes??{},time=Date.parse(a.block_timestamp),usd=Number(a.volume_in_usd),id=t.id;if(!id||seen.has(id)||!Number.isFinite(time)||time>now||!Number.isFinite(usd)||usd<0||!['buy','sell'].includes(a.kind))continue;seen.add(id);oldest=Math.min(oldest,time);if(time<start)continue;if(time<end){prior+=(a.kind==='buy'?usd:-usd);continue}if(a.kind==='buy'){buy+=usd;if(a.tx_from_address)buyers.add(a.tx_from_address)}else{sell+=usd;if(a.tx_from_address)sellers.add(a.tx_from_address)}}
 // A full page may truncate the requested window. Never treat a truncated window as complete.
 // A page holds the last 300 trades of 24 hours. For a pool younger than that, a page that is not full is its whole history.
 const wholeHistory=data.length<TRADE_PAGE&&created>0&&created<=now&&now-created<86400000;
 const complete=data.length>0&&(oldest<=start||wholeHistory); // otherwise unknown
 return {source:'GeckoTerminal pool trades',pool,time:now,complete,buyUsd:buy,sellUsd:sell,netFlow:complete?buy-sell:null,priorNetFlow:complete?prior:null,buyers:buyers.size,sellers:sellers.size,uniqueWalletsAreSigners:true};
}
export async function enrich(row,now=Date.now()){
 const r=await json(`https://api.geckoterminal.com/api/v2/networks/${networks[row.chain]}/pools/${encodeURIComponent(row.pool)}/trades`);if(!Array.isArray(r.data))throw Error('Invalid trades response');return aggregateTrades(r.data,row.pool,now,row.created);
}
export function missed(history){return Object.values(history).filter(p=>p.first>=5000&&p.first<=30000&&p.peak>=p.first*10&&!p.firstAlert).sort((a,b)=>b.peak/b.first-a.peak/a.first).map(p=>({chain:p.chain,mint:p.mint,pool:p.pool,symbol:p.symbol,first:p.first,peak:p.peak,multiple:p.peak/p.first}));}

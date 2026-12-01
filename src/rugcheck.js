// Independent third-party indicators, not a pool-specific proof of locked liquidity.
import {validMint} from './feeds.js';
export function parseRugcheck(report,mint){
 if(!report||report.mint!==mint)throw Error('Rugcheck mint mismatch or unavailable');
 const pct=Number(report.lpLockedPct),score=Number(report.score_normalised);
 const lpLockedPct=report.lpLockedPct!=null&&Number.isFinite(pct)?pct:null;
 const risks=Array.isArray(report.risks)?report.risks.slice(0,20).map(r=>({name:String(r.name||r.description||'risk').slice(0,120),level:r.level??null,score:Number.isFinite(Number(r.score))?Number(r.score):null})):[];
 const insiders=Array.isArray(report.insiderNetworks)?report.insiderNetworks.length:null;
 const topHolders=Array.isArray(report.topHolders)?report.topHolders.slice(0,10).map(h=>({owner:h.owner??null,percent:Number.isFinite(Number(h.pct))?Number(h.pct):null,insider:h.insider===true})):null;
 const critical=report.rugged===true||report.mintAuthority!=null||report.freezeAuthority!=null||risks.some(x=>/danger|critical/i.test(String(x.level)));
 return {source:'Rugcheck token report',critical,verified:false,score:Number.isFinite(score)?score:null,lpLockedPct,
 markets:Array.isArray(report.markets)?report.markets.slice(0,20).map(m=>({pubkey:m.pubkey??null,pairAddress:m.pairAddress??null,market:m.market??null,address:m.address??null,id:m.id??null,marketId:m.marketId??null,lpLockedPct:m.lpLockedPct??m.lp?.lpLockedPct??null,lpBurnedPct:m.lpBurnedPct??m.lp?.lpBurnedPct??null,unlockAt:m.unlockAt??null})):[],
 creator:report.creator??null,creatorTokenHistoryCount:Array.isArray(report.creatorTokens)?report.creatorTokens.length:null,
 insiderNetworkCount:insiders,topHolders,risks,
 unknown:['pool-specific LP ownership','bundle transaction grouping','deployer common funding trace'],
 lpSafe:false,deployerVerified:false,bundleVerified:false};
}
export async function rugcheck(mint,get=fetch){
 if(!validMint('solana',mint))throw Error('Invalid Solana mint');
 const u=`https://api.rugcheck.xyz/v1/tokens/${encodeURIComponent(mint)}/report`;
 const headers=process.env.RUGCHECK_API_TOKEN?{Authorization:`Bearer ${process.env.RUGCHECK_API_TOKEN}`}:{ };
 const r=await get(u,{headers,signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error(`Rugcheck HTTP ${r.status}`);
 return parseRugcheck(await r.json(),mint);
}

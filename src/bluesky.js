// Bluesky public search: discovery hints only, not independently validated organic interest.
// Works without a session only when the AppView permits unauthenticated search.
import {validMint} from './feeds.js';
const SOL=/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
const EVM=/\b0x[a-fA-F0-9]{40}\b/g;
export function parseSocialPosts(data,now=Date.now()){
 if(!Array.isArray(data?.posts))throw Error('Invalid Bluesky posts');
 const result=new Map();
 for(const post of data.posts){const content=post.record?.text||'',time=Date.parse(post.record?.createdAt||post.indexedAt||'');
  if(!Number.isFinite(time)||time>now||now-time>3600000)continue;
  for(const mint of content.match(SOL)||[])if(validMint('solana',mint))result.set('solana:'+mint,{chain:'solana',mint,time,source:'Bluesky public search'});
  for(const mint of content.match(EVM)||[]){const m=content.match(/\b(ethereum|eth|base|bsc|bnb)\b/i);if(!m)continue;const chain=({eth:'ethereum',bnb:'bsc'})[m[1].toLowerCase()]||m[1].toLowerCase();result.set(chain+':'+mint.toLowerCase(),{chain,mint,time,source:'Bluesky post chain claim (unverified)'});}
 }
 return [...result.values()].slice(0,150);
}
export async function blueskyHints(get=fetch,now=Date.now()){
 const queries=['pump.fun','solana meme'];const out=[];
 for(const q of queries){const u=new URL('https://api.bsky.app/xrpc/app.bsky.feed.searchPosts');u.searchParams.set('q',q);u.searchParams.set('limit','50');u.searchParams.set('sort','latest');
  const headers=process.env.BLUESKY_ACCESS_TOKEN?{Authorization:`Bearer ${process.env.BLUESKY_ACCESS_TOKEN}`}:{ };const r=await get(u.toString(),{headers,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Bluesky HTTP '+r.status);
  out.push(...parseSocialPosts(await r.json(),now));}
 return [...new Map(out.map(x=>[x.chain+':'+x.mint,x])).values()];
}

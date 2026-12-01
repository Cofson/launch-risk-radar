import {json} from './discovery.js';
const CHAINS=new Set(['solana','base','bsc','ethereum']);
export function validMint(chain,mint){return chain==='solana'?typeof mint==='string'&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint):typeof mint==='string'&&/^0x[a-fA-F0-9]{40}$/.test(mint)}
export function normalizeHints(data,now=Date.now()){
 if(!Array.isArray(data))throw Error('Feed should return JSON array');
 return data.filter(x=>CHAINS.has(x.chain)&&validMint(x.chain,x.mint)&&Number.isFinite(Date.parse(x.time))&&now>=Date.parse(x.time)&&now-Date.parse(x.time)<3600000).slice(0,300).map(x=>({chain:x.chain,mint:x.mint,source:String(x.source||'external feed').slice(0,50),time:x.time}));
}
export async function externalHints(){const feeds=[['social',process.env.SOCIAL_FEED_URL],['StonkFun',process.env.STONKFUN_FEED_URL],['launch',process.env.LAUNCH_FEED_URL]].filter(([,v])=>Boolean(v));const hints=[],errors=[];
 await Promise.all(feeds.map(async([name,url])=>{try{const u=new URL(url);if(u.protocol!=='https:')throw Error('HTTPS required');hints.push(...normalizeHints(await json(u.toString())).map(x=>({...x,source:name})));}catch(e){errors.push(`${name}: ${e.message}`)}}));return {hints,errors};
}

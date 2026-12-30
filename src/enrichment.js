// Detailed checks cost provider requests, so they go where a signal is possible.
const EXTRA=4;
export function liquidityGrew(row,old,now){
 return Boolean(old)&&now-old.time<=180000&&now>old.time&&old.liq>0&&row.liq>=old.liq*1.12;
}
export function enrichLimit(env=process.env){
 return Math.max(1,Math.min(8,Number(env.MAX_ENRICH_PER_SCAN)||4));
}
export function mayEnrich(row,old,done,now,env=process.env){
 return done<enrichLimit(env)+(liquidityGrew(row,old,now)?EXTRA:0);
}
// The built-in providers give no holder count on Solana, so two positives always
// include liquidity growth there. A configured external provider can supply one.
export function needsTrades(row,old,now,env=process.env){
 return row.chain!=='solana'||Boolean(env.INTELLIGENCE_URL)||liquidityGrew(row,old,now);
}

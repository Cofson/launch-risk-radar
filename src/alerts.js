// Positive alerts only. No routine summaries or automatic trades.
export function formatAlert(a){
 const money=n=>Number.isFinite(Number(n))?'$'+Math.round(Number(n)).toLocaleString('en-US'):'unknown';
 const first=Number(a.firstAlert);
 const targets=Number.isFinite(first)&&first>0?`10× ${money(first*10)} | 50× ${money(first*50)} | 100× ${money(first*100)}`:'Targets unknown';
 const forensic=a.forensics;const unknown=forensic?.unknown?.join('; ')||'LP and deployer checks incomplete';
 const poolEvidence=forensic?.pool?`Pool-specific LP: ${forensic.pool.status||'unknown'}; locked ${forensic.pool.lockedPct??'unknown'}%`: 'Pool-specific LP: unknown';
 const cohortEvidence=forensic?.bundles?`Sampled signers ${forensic.bundles.sampledDistinctSigners??'unknown'}; shared-slot clusters ${forensic.bundles.sharedSlotGroups?.length??0}; funding clusters ${forensic.bundles.sharedFundingGroups?.length??0} (NOT bundle proof)`:'First-block bundler analysis unavailable';
 const poolUrl=`https://dexscreener.com/${encodeURIComponent(a.chain)}/${encodeURIComponent(a.pool)}`;
 return `${a.label}: ${a.symbol} (${a.chain})\nFirst alert MC ${money(first)} | Current MC ${money(a.mc)} | LP ${money(a.liq)}\nMint: ${a.mint}\nPool: ${a.pool}\n${targets}\nEvidence: ${(a.reasons||[]).join('; ')||'not listed'}\nRisk: ${a.risk?'critical flag':'security not independently verified'}\n${poolEvidence}\n${cohortEvidence}\nUnknown: ${unknown}\nInvalidation: liquidity reversal, sustained selling, critical security warning or broken momentum.\n${poolUrl}\nResearch only; not financial advice.`;
}
export async function deliver(a){
 const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;
 if(!token||!chat)return {status:'not_configured'};
 try{
  const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text:formatAlert(a),disable_web_page_preview:true}),signal:AbortSignal.timeout(10000)});
  const j=await r.json();
  if(!r.ok||!j.ok)return {status:'failed',code:r.status};
  return {status:'sent',messageId:j.result.message_id};
 }catch{return {status:'failed'}}
}

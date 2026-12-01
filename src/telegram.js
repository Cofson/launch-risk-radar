import {deliver} from './alerts.js';
// Dedupe at the alert-record level; retry under backoff. Telegram can't guarantee exactly-once.
export function retryAt(attempts,now=Date.now()){return now+Math.min(600000,30000*2**Math.max(0,attempts-1))}
export async function drainAlerts(state,save,now=Date.now()){
 for(const a of state.alerts){
  if(a.delivery?.status==='sent'||a.delivery?.status==='expired'||(a.attempts||0)>=5)continue;
  // Fail closed: onboarding a bot must not replay old or un-timestamped alerts.
  if(!Number.isFinite(a.time)||a.time>now+60000||now-a.time>5*60000){
   a.delivery={status:'expired'};await save(state);continue;
  }
  if((a.nextRetry||0)>now)continue;
  if(!process.env.TELEGRAM_BOT_TOKEN||!process.env.TELEGRAM_CHAT_ID){
   a.delivery={status:'not_configured'};continue;
  }
  a.attempts=(a.attempts||0)+1;
  a.delivery=await deliver(a);a.nextRetry=retryAt(a.attempts,now);
  await save(state);
 }
}

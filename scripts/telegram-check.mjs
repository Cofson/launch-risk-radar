// Telegram diagnostics: credentials stay in environment; never print token or raw URL.
// --discover-chat identifies an already-started conversation; never automatically binds unknown users.
// --send-test sends only to an explicit TELEGRAM_CHAT_ID.
const token=process.env.TELEGRAM_BOT_TOKEN;
const chat=process.env.TELEGRAM_CHAT_ID;
const args=new Set(process.argv.slice(2));
if(args.has('--help')){
 console.log('Usage: node --env-file=.env scripts/telegram-check.mjs [--discover-chat] [--send-test]');
 console.log('Start the bot in Telegram and send /start before --discover-chat. Store chosen id as TELEGRAM_CHAT_ID.');
 process.exit(0);
}
if(!token){console.error('Missing TELEGRAM_BOT_TOKEN. Set it privately in your environment.');process.exit(2)}
async function call(method,body){
 const response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{
  method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)
 });
 const result=await response.json();
 if(!response.ok||!result.ok)throw new Error(`${method} failed (${response.status}): ${String(result.description||'API error').slice(0,120)}`);
 return result.result;
}
try{
 const me=await call('getMe');
 console.log('Verified Telegram bot: @'+me.username);
 if(args.has('--discover-chat')){
  const updates=await call('getUpdates',{limit:100,timeout:0,allowed_updates:['message']});
  const chats=new Map();
  for(const update of updates){const c=update.message?.chat;if(c?.id!=null)chats.set(String(c.id),{type:c.type||'unknown',title:c.title||c.username||c.first_name||'chat'});}
  if(!chats.size)console.log('No visible chat updates. Open the bot and send /start; if a webhook is configured, getUpdates cannot be used.');
  for(const [id,c] of chats)console.log(`Chat ID: ${id} (${c.type}, ${c.title})`);
 }
 if(args.has('--send-test')){
  if(!chat)throw Error('Set TELEGRAM_CHAT_ID before --send-test; no message was sent.');
  const message=await call('sendMessage',{chat_id:chat,text:'Memecoin Radar connectivity test. This is not a trading signal.',disable_notification:true});
  console.log('Test message delivered with Telegram message ID:',message.message_id);
 }
 if(!args.has('--send-test')&&!args.has('--discover-chat'))console.log('No message sent. Use --discover-chat after /start or --send-test with an explicit chat ID.');
}catch(error){console.error('Telegram check failed:',String(error.message).replaceAll(token,'[REDACTED]'));process.exitCode=1}

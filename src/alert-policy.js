// Upgrade-only alert policy. UNKNOWN or OBSERVE does not produce Telegram messages.
export const LEVEL={OBSERVE:0,'EARLY WATCH':1,'PRE-BUY':2,BUY:3};
export function shouldAlert(previous,current){
  if(!current||!current.label||!(LEVEL[current.label]>0))return false;
  if(current.security?.critical===true)return false;
  const last=previous?.alertedLevel??(previous?.firstAlert?LEVEL[previous.label]??1:0);
  return LEVEL[current.label]>last;
}
export function nextAlertedLevel(previous,current){
  return Math.max(previous?.alertedLevel??0,LEVEL[current?.label]??0);
}

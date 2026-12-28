// UTC+5. Schedules and completion use the same Almaty day as the study plan.
export const reminderDayMs=86400000,reminderOffset=18000000;
export const reminderDay=now=>Math.floor((now+reminderOffset)/reminderDayMs);
export const reminderAt=(day,minute)=>day*reminderDayMs-reminderOffset+minute*60000;

export function scheduleReminder(prefs,complete,previous,chat,now=Date.now()){
 const today=reminderDay(now),lastDay=previous?.lastDay??0;
 const until=prefs.date?Math.floor(Date.parse(prefs.date)/reminderDayMs):0;
 const enabled=prefs.telegram===true&&!!prefs.time&&(!until||today<=until);
 if(!enabled&&!previous)return null;
 const [h,m]=(prefs.time||'00:00').split(':').map(Number),minute=h*60+m;
 let nextAt=null;
 if(enabled){
  const existing=previous?.minute===minute&&previous?.nextAt&&reminderDay(previous.nextAt)===today;
  const tomorrow=complete||lastDay>=today||(!existing&&reminderAt(today,minute)<=now);
  if(!until||today+Number(tomorrow)<=until)nextAt=reminderAt(today+Number(tomorrow),minute);
 }
 return {chat,minute,until,lastDay,nextAt};
}

export function claimReminder(row,now){
 const today=reminderDay(now);
 if(!row?.nextAt||row.nextAt>now)return null;
 const active=!row.until||row.until>=today;
 const send=active&&reminderDay(row.nextAt)===today&&row.lastDay<today;
 const dueToday=row.lastDay<today&&reminderAt(today,row.minute)>now;
 const day=dueToday?today:today+1;
 return {send,lastDay:send?today:row.lastDay,
  nextAt:!row.until||row.until>=day?reminderAt(day,row.minute):null};
}

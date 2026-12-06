import {dayKey,streakInfo} from './needs-model.js';

export function streakCalendar(streak,at=Date.now()){
 const today=dayKey(at),anchor=Date.parse(today+'T12:00:00Z');
 const monday=anchor-((new Date(anchor).getUTCDay()+6)%7)*86400000;
 const studied=new Set(streakInfo(streak,at).days);
 return ['Дс','Сс','Ср','Бс','Жм','Сб','Жс'].map((label,index)=>{
  const date=new Date(monday+index*86400000),key=date.toISOString().slice(0,10);
  return {key,label,date:date.getUTCDate(),done:key<=today&&studied.has(key),today:key===today,future:key>today};
 });
}

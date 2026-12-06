export const COMPETITIONS=Object.freeze({
 mix:{label:'Аралас блиц',description:'Математикалық сауаттылықтың 10 түрлі тақырыбы.'},
 sprint:{label:'Есеп спринті',description:'Күн сайын бір деңгейде 10 есеп.'}
});
export const COMPETITION_REWARDS=Object.freeze({week:30,month:100});
const dayMillis=86400000;
export const competitionDay=(now=Date.now())=>Math.floor((now+18000000)/dayMillis);
export const competitionAttempt=(day,kind)=>day+'_'+kind;
export function competitionPeriod(day,period){
 if(period==='week'){
  const start=day-((day+3)%7+7)%7;
  return {start,end:start+7};
 }
 const date=new Date(day*dayMillis),year=date.getUTCFullYear(),month=date.getUTCMonth();
 return {start:Date.UTC(year,month,1)/dayMillis,end:Date.UTC(year,month+1,1)/dayMillis};
}
export function competitionBoard(kind,period,day){
 return kind+'_'+period+'_'+competitionPeriod(day,period).start;
}
export function competitionTotals(prior,score,seconds,attempt){
 const correct=(prior?.score??0)+score,totalSeconds=(prior?.seconds??0)+seconds;
 return {score:correct,seconds:totalSeconds,played:(prior?.played??0)+1,rank:correct*10000-totalSeconds,lastAttempt:attempt};
}
export const competitionAlias=uid=>'Талапкер '+uid.slice(-6).toUpperCase();

import {doc,getDoc,getDocs,collection,query,orderBy,limit,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {currentUser,db} from '../cloud.js';
import {trainingDay,trainingWeek} from '../growth-model.js?v=37';
import {advanceCity,weekId} from './model.js';
const member=(uid,path,id)=>doc(db,'members',uid,path,String(id));
function check(uid){
 if(!uid||uid!==currentUser()?.uid)throw Error('Telegram аккаунтыңмен қайта кір.');
}
export async function syncCity(uid,join=false,notify){
 check(uid);
 const state=member(uid,'city','state'),day=trainingDay();
 const key=crypto.randomUUID();
 const {old,updated}=await runTransaction(db,async tx=>{
  check(uid);
  const [saved,growth,quiz,exam]=await Promise.all([state,member(uid,'growth','progress'),
   member(uid,'quizResults',day),member(uid,'studyRewardDays',day)].map(ref=>tx.get(ref)));
  const old=saved.data()||{};
  const next=advanceCity(old,day,{days:growth.data()?.days,daily:growth.data()?.lastDay===day,quiz:quiz.data()?.score,exam:exam.data()?.total});
  next.alias=old.alias||(join?key:'');
  check(uid);
  if(next.alias&&!old.alias)tx.set(doc(db,'cityHandles',key),{uid});
  if(Object.keys(next).some(k=>old[k]!==next[k])){
   tx.set(state,next);
   if(next.alias&&next.points>0){
    tx.set(doc(db,'cityWeeks',String(next.week),'entries',next.alias),{points:next.points,level:next.level});
   }
  }
  return {old,updated:next};
 });
 const credited=updated.paid?await payBank(uid,updated.paid):0;
 notify?.(old,updated,credited);
 return updated;
}
// Payment is independently retryable after a lost connection. The entitlement
// comes from committed study totals, never from the companion or the UI.
async function payBank(uid,paid){
 const ledger=member(uid,'city','bank'),wallet=member(uid,'coins','wallet');
 return runTransaction(db,async tx=>{
  const bonus=paid-((await tx.get(ledger)).data()?.paid||0);
  if(bonus<=0)return 0;
  const prior=(await tx.get(wallet)).data();
  check(uid);
  const id='city_'+paid;
  tx.set(ledger,{paid});
  tx.set(member(uid,'coinEvents',id),{kind:'city',delta:bonus,sourceId:String(paid),createdAt:serverTimestamp()});
  tx.set(wallet,{balance:(prior?.balance||0)+bonus,earned:(prior?.earned||0)+bonus,spent:prior?.spent||0,lastEventId:id,updatedAt:serverTimestamp()});
  return bonus;
 });
}
export async function cityBoard(uid,previous=false,count=20){
 check(uid);
 const week=trainingWeek(trainingDay())-Number(previous);
 const entries=await getDocs(query(collection(db,'cityWeeks',String(week),'entries'),orderBy('points','desc'),limit(count)));
 return entries.docs.map(s=>({alias:s.id,...s.data()}));
}
export async function cityUses(uid){
 check(uid);
 const day=trainingDay();
 const [test,full]=await Promise.all([member(uid,'cityTests',day),member(uid,'redemptions',weekId(day))].map(ref=>getDoc(ref)));
 return {day,test:test.exists(),full:full.exists()};
}
export async function reserveLibrary(uid,id){
 check(uid);
 const ref=member(uid,'cityTests',trainingDay());
 return runTransaction(db,async tx=>{
  const old=await tx.get(ref);check(uid);
  if(old.exists()&&old.data().id!==id)throw Error('Кітапхана тестін бүгін бастадың. Ертең қайта ашылады.');
  if(!old.exists())tx.set(ref,{id,createdAt:serverTimestamp()});
 });
}

export async function cityGuest(uid,{week,alias}){
 check(uid);
 const row=await getDoc(doc(db,'cityWeeks',week,'entries',alias));
 check(uid);
 return row.exists()?{alias,...row.data()}:null;
}

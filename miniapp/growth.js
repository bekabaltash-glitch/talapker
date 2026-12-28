import {doc,getDoc,getDocs,collection,query,where,serverTimestamp,Timestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,ensureReady,currentUser,verifiedGamePlan,availableDuelTickets} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {trainingDay,trainingWeek} from './growth-model.js?v=10';
import {gameLimits} from './game-limits.js';
const rows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
export const millis=t=>t?.toMillis?.()||t?.seconds*1000||0;
async function user(){await ensureReady();const u=currentUser();if(!u)throw new Error('Бірге дайындалу үшін Telegram арқылы кір.');return u;}
function nickname(value){const name=String(value||'').trim();if(name.length<2||name.length>30)throw new Error('Көрінетін атыңды 2–30 таңбамен жаз.');return name;}
const roomRef=id=>doc(db,'challenges',id),groupRef=id=>doc(db,'studyGroups',id);
function ids(questions,n){const values=questions.map(q=>q.id);if(values.length!==n||new Set(values).size!==n)throw new Error('Сұрақтар нұсқасы жарамсыз.');return values;}
const duelCounter=(uid,day)=>doc(db,'members',uid,'duelDays',String(day));
export async function dashboard(){
 const u=await user(),duelDay=trainingDay();
 const [progress,rooms,groups,duels,tickets]=await Promise.all([
  getDoc(doc(db,'members',u.uid,'growth','progress')),
  getDocs(collection(db,'members',u.uid,'growthRooms')),
  getDocs(collection(db,'members',u.uid,'growthGroups')),
  getDoc(duelCounter(u.uid,duelDay)),availableDuelTickets(u.uid)
 ]);
 return {
  uid:u.uid,duelDay,duelUsed:duels.data()?.used||0,duelTickets:tickets.length,progress:progress.data()||{days:0,lastDay:-1},
  rooms:await Promise.all(rows(rooms).map(async x=>({id:x.id,...(await getDoc(roomRef(x.id))).data()}))),
  groups:await Promise.all(rows(groups).map(async x=>({id:x.id,...(await getDoc(groupRef(x.id))).data()})))
 };
}
export async function createDuel(id,questions,name){const u=await user();name=nickname(name);return runTransaction(db,async tx=>{const room=await tx.get(roomRef(id));if(room.exists())return id;tx.set(roomRef(id),{kind:'duel',title:'Достық дуэль',subject:questions[0].subject,questionIds:ids(questions,10),hostUid:u.uid,guestUid:'',groupId:'',doneUids:[],createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+7*86400000-60000)});tx.set(doc(db,'challenges',id,'players',u.uid),{nickname:name,joinedAt:serverTimestamp()});tx.set(doc(db,'members',u.uid,'growthRooms',id),{createdAt:serverTimestamp()});return id;});}
export async function joinDuel(id,name){const u=await user();name=nickname(name);return runTransaction(db,async tx=>{const r=await tx.get(roomRef(id));if(!r.exists())throw new Error('Дуэль табылмады.');const d=r.data();if(d.kind!=='duel')throw new Error('Бұл дуэль сілтемесі емес.');if(d.hostUid===u.uid||d.guestUid===u.uid)return;if(millis(d.expiresAt)<Date.now())throw new Error('Дуэльдің уақыты өткен.');if(d.guestUid)throw new Error('Бұл дуэльге басқа дос қосылып қойған. Жаңа дуэль аш.');tx.update(roomRef(id),{guestUid:u.uid});tx.set(doc(db,'challenges',id,'players',u.uid),{nickname:name,joinedAt:serverTimestamp()});tx.set(doc(db,'members',u.uid,'growthRooms',id),{createdAt:serverTimestamp()});});}
export async function challenge(id){const u=await user(),snap=await getDoc(roomRef(id));if(!snap.exists())throw new Error('Тест табылмады.');const d=snap.data(),member=d.kind==='duel'?[d.hostUid,d.guestUid].includes(u.uid):(await getDoc(doc(db,'studyGroups',d.groupId,'members',u.uid))).exists();if(!member)return {id,...d,member:false,results:[],players:[]};const complete=d.kind!=='duel'||!!d.guestUid&&d.doneUids.includes(d.hostUid)&&d.doneUids.includes(d.guestUid);return {id,...d,member:true,complete,players:rows(await getDocs(collection(db,'challenges',id,'players'))),results:complete?rows(await getDocs(collection(db,'challenges',id,'results'))).map(x=>({...x,uid:x.id,finishedAt:millis(x.finishedAt)})):[]};}
export async function startChallenge(id,name){
 const u=await user();
 const ref=roomRef(id),start=doc(db,'challenges',id,'starts',u.uid);
 const [room,started]=await Promise.all([getDoc(ref),getDoc(start)]);
 if(!room.exists())throw new Error('Тест табылмады.');
 const plan=room.data().kind==='duel'&&!started.exists()?await verifiedGamePlan(u):null;
 const reserve=tickets=>runTransaction(db,async tx=>{
  const [r,s,result]=await Promise.all([tx.get(ref),tx.get(start),tx.get(doc(db,'challenges',id,'results',u.uid))]);
  if(!r.exists())throw new Error('Тест табылмады.');
  if(result.exists())throw new Error('Бұл тестті аяқтап қойғансың.');
  if(millis(r.data().expiresAt)<Date.now())throw new Error('Тест мерзімі аяқталған.');
  if(s.exists())return {startedAt:millis(s.data().startedAt),...r.data()};
  const displayName=nickname(name);
  const newStart={nickname:displayName,startedAt:serverTimestamp()};
  if(r.data().kind==='duel'){
   if(!plan)throw new Error('Дуэльді қайта ашып көр.');
   const city=(await tx.get(doc(db,'members',u.uid,'city','state'))).data();
   const counter=duelCounter(u.uid,plan.day),limit=gameLimits(plan.tier).duels+Number(city?.level>=4);
   const used=(await tx.get(counter)).data()?.used||0;
   if(used<limit)tx.set(counter,{used:used+1,lastDuelId:id,updatedAt:serverTimestamp()});
   else{
    let available=null;
    for(const ticketId of tickets){
     const use=doc(db,'members',u.uid,'duelTicketUses',ticketId);
     if(!(await tx.get(use)).exists()){available={ticketId,use};break;}
    }
    if(!available){
     const error=new Error('Бүгінгі дуэль лимиті бітті. Қосымша дуэльге билет қажет.');
     error.code='duel-ticket-required';throw error;
    }
    newStart.ticketId=available.ticketId;
    tx.set(available.use,{duelId:id,usedAt:serverTimestamp()});
   }
  }
  tx.set(start,newStart);
  return {...r.data(),startedAt:null};
 });
 let challenge;
 try{challenge=await reserve([]);}
 catch(error){
  if(error.code!=='duel-ticket-required')throw error;
  const tickets=await availableDuelTickets(u.uid);
  if(!tickets.length)throw error;
  challenge=await reserve(tickets);
 }
 if(challenge.startedAt===null){
  const saved=await getDoc(start);
  if(!saved.data()?.startedAt)throw new Error('Дуэльдің басталу уақыты жүктелмеді. Қайта ашып көр.');
  challenge.startedAt=millis(saved.data().startedAt);
 }
 return challenge;
}
export async function startPersonal(questions,day=trainingDay()){const u=await user(),ref=doc(db,'members',u.uid,'dailyStarts',String(day));return runTransaction(db,async tx=>{const [old,finished]=await Promise.all([tx.get(ref),tx.get(doc(db,'members',u.uid,'dailyResults',String(day)))]);if(finished.exists())throw new Error('Бүгінгі бес сұрақ аяқталған. Келесі қадам — ертең.');if(old.exists()){if(Date.now()-millis(old.data().createdAt)>660000)throw new Error('Бүгінгі жаттығу уақыты өтіп кетті. Келесі бес сұрақ ертең ашылады.');return old.data();}const data={questionIds:ids(questions,5),createdAt:serverTimestamp()};tx.set(ref,data);return {...data,createdAt:Timestamp.fromMillis(Date.now())};});}
export async function submitTraining(attempt){
 const u=await user();
 if(attempt.trainingOwner!==u.uid)throw new Error('Тестті бастаған Telegram аккаунтымен кір.');
 const daily=attempt.mode==='personal';
 const id=String(attempt.trainingId);
 const answerRef=daily?doc(db,'members',u.uid,'dailyAnswers',id):doc(db,'challenges',id,'answers',u.uid);
 const resultRef=daily?doc(db,'members',u.uid,'dailyResults',id):doc(db,'challenges',id,'results',u.uid);
 const priorResult=await runTransaction(db,async tx=>{
  const [result,submitted]=await Promise.all([tx.get(resultRef),tx.get(answerRef)]);
  if(result.exists())return {existing:true,...result.data()};
  if(submitted.exists())return null;
  const definition=await tx.get(daily?doc(db,'members',u.uid,'dailyStarts',id):roomRef(id));
  const questionIds=definition.data()?.questionIds;
  if(!Array.isArray(questionIds)||questionIds.length!==(daily?5:10)
   ||!Array.isArray(attempt.questions)||attempt.questions.length!==questionIds.length
   ||attempt.questions.some((question,index)=>question.id!==questionIds[index])){
   throw new Error('Сұрақ нұсқасы жарамсыз. Сақталған тестті қайта аш.');
  }
  const answers=questionIds.map(questionId=>(attempt.answers?.[questionId]||[]).join(''));
  if(daily&&answers.some(answer=>!answer))throw new Error('Бес сұрақтың бәріне жауап бер.');
  tx.set(answerRef,{answers,createdAt:serverTimestamp()});
  return null;
 });
 if(priorResult)return priorResult;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 let data;
 try{const r=await fetch(telegramConfig.apiOrigin+'/api/training-result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:await getIdToken(u),kind:daily?'daily':'challenge',id}),signal:controller.signal});data=await r.json();if(!r.ok){const errors={TRAINING_EXPIRED:'Тест уақыты аяқталған. Нәтиже құрылғыда сақталды.',TRAINING_TOO_FAST:'Жауапты тым тез жібердің. Бірнеше секундтан соң қайта тексер.',ALREADY_FINISHED:'Бұл нәтиже бұрын сақталған.',INVALID_EXAM:'Сұрақ нұсқасы жарамсыз.',INVALID_LOGIN:'Telegram арқылы қайта кір.'};throw new Error(errors[data.error]||'Нәтиже расталмады. Интернетті тексеріп, қайта жібер.');}}finally{clearTimeout(timer);}
 if(data.existing)return data;
 await signInWithCustomToken(auth,data.token);if(currentUser()?.uid!==u.uid)throw new Error('Аккаунт өзгерді. Тестті бастаған аккаунтпен кір.');
 return runTransaction(db,async tx=>{
 const ref=resultRef,progress=doc(db,'members',u.uid,'growth','progress'),wallet=doc(db,'members',u.uid,'coins','wallet');
 let coinsAwarded=0;
 const [old,p,w,room]=await Promise.all([tx.get(ref),daily?tx.get(progress):Promise.resolve(null),daily?tx.get(wallet):Promise.resolve(null),daily?Promise.resolve(null):tx.get(roomRef(attempt.trainingId))]);if(old.exists())return {existing:true,...old.data()};
 tx.set(ref,{score:data.score,maximum:data.maximum,seconds:data.seconds,day:data.day,finishedAt:serverTimestamp(),...(daily?{}:{nickname:data.nickname})});
 if(daily){const prior=p.data()||{days:0,lastDay:-1};if(prior.lastDay>=data.day)throw new Error('Бүгінгі прогресс бұрын сақталған.');const days=prior.days+1;tx.set(progress,{days,lastDay:data.day,updatedAt:serverTimestamp()});const priorWallet=w.data()||{balance:0,earned:0,spent:0},event='daily_'+data.day,points=days%7===0?35:5;coinsAwarded=points;tx.set(doc(db,'members',u.uid,'coinEvents',event),{kind:'daily',delta:points,sourceId:String(data.day),createdAt:serverTimestamp()});tx.set(wallet,{balance:priorWallet.balance+points,earned:priorWallet.earned+points,spent:priorWallet.spent,lastEventId:event,updatedAt:serverTimestamp()});}
 else if(room.data().kind==='duel')tx.update(roomRef(attempt.trainingId),{doneUids:[...new Set([...room.data().doneUids,u.uid])]});return {...data,coinsAwarded};});
}
export async function createGroup(id,title,name){const u=await user();title=String(title||'').trim();if(title.length<2||title.length>60)throw new Error('Топ атауы 2–60 таңба болсын.');name=nickname(name);await runTransaction(db,async tx=>{const old=await tx.get(groupRef(id));if(old.exists())return;tx.set(groupRef(id),{title,ownerUid:u.uid,joinOpen:true,createdAt:serverTimestamp()});tx.set(doc(db,'studyGroups',id,'members',u.uid),{nickname:name,joinedAt:serverTimestamp()});tx.set(doc(db,'members',u.uid,'growthGroups',id),{createdAt:serverTimestamp()});});return id;}
export async function joinGroup(id,name){const u=await user();name=nickname(name);await runTransaction(db,async tx=>{const [g,m]=await Promise.all([tx.get(groupRef(id)),tx.get(doc(db,'studyGroups',id,'members',u.uid))]);if(!g.exists())throw new Error('Топ табылмады.');if(m.exists())return;if(!g.data().joinOpen)throw new Error('Топқа қосылу жабылған.');tx.set(doc(db,'studyGroups',id,'members',u.uid),{nickname:name,joinedAt:serverTimestamp()});tx.set(doc(db,'members',u.uid,'growthGroups',id),{createdAt:serverTimestamp()});});}
export async function group(id){const u=await user(),g=await getDoc(groupRef(id));if(!g.exists())throw new Error('Топ табылмады.');const member=await getDoc(doc(db,'studyGroups',id,'members',u.uid));if(!member.exists())return {id,...g.data(),member:false};const assignments=rows(await getDocs(collection(db,'studyGroups',id,'assignments')));return {id,...g.data(),member:true,members:rows(await getDocs(collection(db,'studyGroups',id,'members'))),assignments:await Promise.all(assignments.map(a=>challenge(a.id)))};}
export async function toggleGroup(id,joinOpen){const u=await user();await runTransaction(db,async tx=>{const g=await tx.get(groupRef(id));if(g.data()?.ownerUid!==u.uid)throw new Error('Тек топ иесі өзгерте алады.');tx.update(groupRef(id),{joinOpen});});}
export async function assignTest(groupId,id,title,questions){const u=await user();title=String(title||'').trim();if(title.length<2||title.length>60)throw new Error('Тест атауы 2–60 таңба болсын.');await runTransaction(db,async tx=>{const [g,old]=await Promise.all([tx.get(groupRef(groupId)),tx.get(roomRef(id))]);if(g.data()?.ownerUid!==u.uid)throw new Error('Тестті топ иесі тағайындайды.');if(old.exists())return;tx.set(roomRef(id),{kind:'assignment',title,subject:questions[0].subject,questionIds:ids(questions,10),hostUid:u.uid,guestUid:'',groupId,doneUids:[],createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+7*86400000-60000)});tx.set(doc(db,'studyGroups',groupId,'assignments',id),{createdAt:serverTimestamp()});});return id;}

export async function leaveGroup(id){const u=await user();await runTransaction(db,async tx=>{const g=await tx.get(groupRef(id));if(g.data()?.ownerUid===u.uid)throw new Error('Топ иесі топтан шыға алмайды. Қосылуды жабуға болады.');tx.delete(doc(db,'studyGroups',id,'members',u.uid));tx.delete(doc(db,'members',u.uid,'growthGroups',id));});}

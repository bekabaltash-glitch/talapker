import {doc,getDoc,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,ensureReady,currentUser,verifiedGamePlan} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {gameLimits,quizAttemptId} from './game-limits.js';

const today=()=>Math.floor((Date.now()+18000000)/86400000);
const memberDoc=(uid,collection,id)=>doc(db,'members',uid,collection,id);
async function gameUser(){
 await ensureReady();
 const user=currentUser();
 if(!user)throw new Error('Токен жинау үшін Telegram арқылы кір.');
 return user;
}
async function attempts(uid,day,limit){
 return Promise.all(Array.from({length:limit},async (_,index)=>{
  const slot=index+1,id=quizAttemptId(day,slot);
  const [start,result]=await Promise.all([getDoc(memberDoc(uid,'quizStarts',id)),getDoc(memberDoc(uid,'quizResults',id))]);
  return {slot,id,start:start.data(),result:result.data()};
 }));
}
function canPlay(attempt,now=Date.now()){
 return !attempt.result&&(!attempt.start||now-attempt.start.issuedAt<=360000);
}
export async function gameStatus(tier){
 const user=await gameUser(),day=today(),limit=gameLimits(tier).quizzes;
 const [rounds,daily,progress]=await Promise.all([
  attempts(user.uid,day,limit),getDoc(memberDoc(user.uid,'dailyResults',String(day))),
  getDoc(memberDoc(user.uid,'growth','progress'))
 ]);
 const last=[...rounds].reverse().find(item=>item.result);
 return {
  uid:user.uid,day,quiz:rounds[0]?.result||null,quizLast:last?{...last.result,slot:last.slot}:null,
  quizLimit:limit,quizRemaining:rounds.filter(item=>!item.start&&!item.result).length,quizPlayable:rounds.some(item=>canPlay(item)),
  daily:daily.data()||null,progress:progress.data()||{days:0,lastDay:-1}
 };
}
async function quizRequest(path,user,body){
 const errors={
  QUIZ_TOO_FAST:'Нәтижені тексеруге бірнеше секундтан соң қайта жібер.',
  QUIZ_EXPIRED:'Бұл квиздің уақыты аяқталған.',
  QUIZ_NOT_FOUND:'Квиз табылмады. Сол Telegram аккаунтымен қайта аш.',
  QUIZ_LIMIT:'Бұл квиз жазылым деңгейіңде қолжетімсіз.',
  INVALID_QUIZ:'Квиз дерегі өзгерген. Бастапқы терезеден жалғастыр.',
  INVALID_LOGIN:'Telegram арқылы қайта кір.',INVALID_ANSWERS:'Жауаптар нұсқасы жарамсыз.'
 };
 const r=await fetch(telegramConfig.apiOrigin+'/api/'+path,{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),
  body:JSON.stringify({...body,idToken:await getIdToken(user)})
 });
 const data=await r.json();
 if(!r.ok)throw new Error(errors[data.error]||'Квиз серверіне қосылу мүмкін болмады. Қайта байқап көр.');
 return data;
}
async function applyToken(user,token){
 await signInWithCustomToken(auth,token);
 if(currentUser()?.uid!==user.uid)throw new Error('Аккаунт өзгерді. Mini App-ты қайта аш.');
}
export async function startQuiz(level,step){
 const user=await gameUser();
 const plan=await verifiedGamePlan(user),day=plan.day,limit=gameLimits(plan.tier).quizzes;
 const authorized=currentUser();
 if(authorized?.uid!==user.uid)throw new Error('Аккаунт өзгерді. Mini App-ты қайта аш.');
 const rounds=await attempts(user.uid,day,limit);
 const selected=rounds.find(item=>item.start&&canPlay(item))||rounds.find(item=>canPlay(item));
 if(!selected){
  return {exhausted:true,day,limit};
 }
 const {id,slot}=selected;
 const data=await quizRequest('quiz-start',authorized,{slot,level,step});
 if(data.day!==day)throw new Error('Квиздің күні ауысты. Қайта ашып көр.');
 if(data.existing)return {...data,owner:user.uid,slot,done:true};
 const ref=memberDoc(user.uid,'quizStarts',id);
 if(data.token)await applyToken(user,data.token);
 const start=await runTransaction(db,async tx=>{
  const [existing,result,answers]=await Promise.all([
   tx.get(ref),tx.get(memberDoc(user.uid,'quizResults',id)),tx.get(memberDoc(user.uid,'quizAnswers',id))
  ]);
  if(result.exists())return {done:true,...result.data()};
  if(existing.exists())return {...existing.data(),submittedAnswers:answers.data()?.answers||null};
  if(!data.payload||!Array.isArray(data.questions))throw new Error('Квизді қайта жүкте.');
  const value={questions:data.questions,payload:data.payload,issuedAt:data.issuedAt,startedAt:serverTimestamp()};
  tx.set(ref,value);
  return value;
 });
 return {...start,owner:user.uid,day,slot};
}
export async function submitQuiz(quiz){
 const user=await gameUser();
 if(quiz.owner!==user.uid)throw new Error('Квизді бастаған Telegram аккаунтымен кір.');
 if(quiz.day!==today())throw new Error('Квиздің күні ауысты. Бүгінгі жаңа квизді аш.');
 const slot=quiz.slot??1,id=quizAttemptId(quiz.day,slot);
 const answersRef=memberDoc(user.uid,'quizAnswers',id);
 quiz.answers=await runTransaction(db,async tx=>{
  const prior=await tx.get(answersRef);
  if(prior.exists())return prior.data().answers;
  tx.set(answersRef,{answers:quiz.answers,createdAt:serverTimestamp()});
  return quiz.answers;
 });
 const data=await quizRequest('quiz-finish',user,{slot});
 if(data.day!==quiz.day)throw new Error('Квиздің күні ауысты.');
 if(data.existing)return data;
 await applyToken(user,data.token);
 await runTransaction(db,async tx=>{
  const ref=memberDoc(user.uid,'quizResults',id),wallet=memberDoc(user.uid,'coins','wallet');
  const old=await tx.get(ref);
  if(old.exists())return;
  const earn=slot===1&&data.coins===5;
  const prior=earn?(await tx.get(wallet)).data()||{balance:0,earned:0,spent:0}:null;
  tx.set(ref,{score:data.score,maximum:10,coins:earn?5:0,seconds:data.seconds,createdAt:serverTimestamp()});
  if(earn){
   const event='quiz_'+data.day;
   tx.set(memberDoc(user.uid,'coinEvents',event),{kind:'quiz',delta:5,sourceId:String(data.day),createdAt:serverTimestamp()});
   tx.set(wallet,{balance:prior.balance+5,earned:prior.earned+5,spent:prior.spent,lastEventId:event,updatedAt:serverTimestamp()});
  }
 });
 return data;
}

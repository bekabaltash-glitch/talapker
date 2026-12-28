import {collection,doc,getDoc,getDocs,limit,orderBy,query,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,ensureReady,currentUser,verifiedGamePlan} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {gameLimits,quizAttemptId,quizBonusAttempt} from './game-limits.js';
import {ARENA_PASS,arenaJourneyStep} from './arena-journey.js';
import {COMPETITIONS,competitionAttempt,competitionBoard,competitionPeriod,competitionTotals} from './competition-model.js';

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
 const [rounds,daily,progress,journey,bonus]=await Promise.all([
  attempts(user.uid,day,limit),getDoc(memberDoc(user.uid,'dailyResults',String(day))),
  getDoc(memberDoc(user.uid,'growth','progress')),getDoc(memberDoc(user.uid,'arenaJourney','progress')),
  getDoc(memberDoc(user.uid,'quizResults',quizBonusAttempt(day)))
 ]);
 const last=[...rounds].reverse().find(item=>item.result);
 return {
  uid:user.uid,day,quiz:rounds[0]?.result||null,quizLast:last?{...last.result,slot:last.slot}:null,
  quizLimit:limit,quizRemaining:rounds.filter(item=>!item.start&&!item.result).length,quizPlayable:rounds.some(item=>canPlay(item)),
  daily:daily.data()||null,bonus:bonus.data()||null,progress:progress.data()||{days:0,lastDay:-1},journeyNext:journey.data()?.next??1
 };
}
async function quizRequest(path,user,body){
 const errors={
  QUIZ_TOO_FAST:'Нәтижені тексеруге бірнеше секундтан соң қайта жібер.',
  QUIZ_EXPIRED:'Бұл квиздің уақыты аяқталған.',
  QUIZ_NOT_FOUND:'Квиз табылмады. Сол Telegram аккаунтымен қайта аш.',
  QUIZ_LIMIT:'Бұл квиз жазылым деңгейіңде қолжетімсіз.',
  QUIZ_JOURNEY_COMPLETE:'450 квиздің бәрін аяқтадың. Пән бойынша жаттығуды жалғастыра аласың.',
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
export async function startQuiz(level,step,journey=false){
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
 const data=await quizRequest('quiz-start',authorized,{slot,level,step,...(journey?{journey:true,...(journey==='profile'?{selectedJourney:true}:{})}:{})});
 if(data.day!==day)throw new Error('Квиздің күні ауысты. Қайта ашып көр.');
 if(data.existing)return {...data,owner:user.uid,slot,done:true};
 if(journey&&data.questions&&!arenaJourneyStep(data.questions))throw new Error('Квиз жолы серверге әлі қосылмаған.');
 return {...await persistQuizStart(user,id,data),owner:user.uid,day,slot};
}
export async function startQuizBonus(){
 const user=await gameUser(),day=today();
 const data=await quizRequest('quiz-start',user,{bonus:true});
 if(data.day!==day||data.bonus!==true)throw new Error('Күндік бонусты қайта ашып көр.');
 if(data.existing)return {...data,owner:user.uid,done:true};
 const start=await persistQuizStart(user,quizBonusAttempt(day),data);
 if(!start.done&&!canPlay({start}))throw new Error('Күндік бонус уақыты аяқталды. Ертең қайта ойна.');
 return {...start,owner:user.uid,day,slot:1,bonus:true};
}
async function persistQuizStart(user,id,data){
 const ref=memberDoc(user.uid,'quizStarts',id);
 if(data.token)await applyToken(user,data.token);
 return runTransaction(db,async tx=>{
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
}
export async function startCompetition(kind){
 if(!Object.hasOwn(COMPETITIONS,kind))throw new Error('Жарысты таңда.');
 const user=await gameUser(),day=today(),id=competitionAttempt(day,kind);
 const data=await quizRequest('quiz-start',user,{competition:kind});
 if(data.day!==day)throw new Error('Жарыстың күні ауысты. Қайта ашып көр.');
 if(data.competition!==kind)throw new Error('Жарыс серверге әлі қосылмаған.');
 if(data.existing)return {...data,owner:user.uid,done:true};
 const start=await persistQuizStart(user,id,data);
 if(!start.done&&!canPlay({start}))return {expired:true};
 return {...start,owner:user.uid,day,slot:1,competition:kind};
}
function rankRef(board,uid){return doc(db,'arenaRankings',board,'rankEntries',uid);}
export async function competitionStatus(kind,period,previous){
 const user=await gameUser(),day=today();
 const selectedDay=previous?competitionPeriod(day,period).start-1:day;
 const board=competitionBoard(kind,period,selectedDay),attempt=competitionAttempt(day,kind);
 const [ranking,own,award,start,result]=await Promise.all([
  getDocs(query(collection(db,'arenaRankings',board,'rankEntries'),orderBy('rank','desc'),limit(20))),
  getDoc(rankRef(board,user.uid)),getDoc(doc(db,'arenaRankings',board)),
  getDoc(memberDoc(user.uid,'quizStarts',attempt)),getDoc(memberDoc(user.uid,'quizResults',attempt))
 ]);
 return {day,range:competitionPeriod(selectedDay,period),uid:user.uid,
  rows:ranking.docs.map(row=>({uid:row.id,...row.data()})),own:own.data(),award:award.data(),
  done:result.data(),started:start.exists(),expired:start.exists()&&!canPlay({start:start.data(),result:result.data()})};
}
async function saveCompetitionResult(uid,id,data){
 const result=memberDoc(uid,'quizResults',id);
 const periods=['week','month'].map(period=>rankRef(competitionBoard(data.competition,period,data.day),uid));
 await runTransaction(db,async tx=>{
  if((await tx.get(result)).exists())return;
  const entries=await Promise.all(periods.map(ref=>tx.get(ref)));
  const time=serverTimestamp();
  tx.set(result,{competition:data.competition,score:data.score,maximum:10,coins:0,seconds:data.seconds,createdAt:time});
  for(const [i,ref] of periods.entries())tx.set(ref,{...competitionTotals(entries[i].data(),data.score,data.seconds,id),updatedAt:time});
 });
}
export async function submitQuiz(quiz){
 const user=await gameUser();
 if(quiz.owner!==user.uid)throw new Error('Квизді бастаған Telegram аккаунтымен кір.');
 if(quiz.day!==today())throw new Error('Квиздің күні ауысты. Бүгінгі жаңа квизді аш.');
 const slot=quiz.slot??1,kind=quiz.competition,bonus=quiz.bonus===true;
 const id=bonus?quizBonusAttempt(quiz.day):kind?competitionAttempt(quiz.day,kind):quizAttemptId(quiz.day,slot);
 const answersRef=memberDoc(user.uid,'quizAnswers',id);
 quiz.answers=await runTransaction(db,async tx=>{
  const prior=await tx.get(answersRef);
  if(prior.exists())return prior.data().answers;
  tx.set(answersRef,{answers:quiz.answers,createdAt:serverTimestamp()});
  return quiz.answers;
 });
 const data=await quizRequest('quiz-finish',user,bonus?{bonus:true}:kind?{competition:kind}:{slot});
 if(data.day!==quiz.day)throw new Error('Квиздің күні ауысты.');
 if(kind){
  if(data.competition!==kind)throw new Error('Жарыс нәтижесін тексеру мүмкін болмады.');
  if(!data.existing){await applyToken(user,data.token);await saveCompetitionResult(user.uid,id,data);}
  return data;
 }
 const progressRef=memberDoc(user.uid,'arenaJourney','progress');
 if(data.token)await applyToken(user,data.token);
 if(data.existing){
  await saveArenaQuality(user.uid,id,data);
  return data.journeyStep?{...data,journeyNext:(await getDoc(progressRef)).data()?.next??1}:data;
 }
 const journeyNext=await runTransaction(db,async tx=>{
  const ref=memberDoc(user.uid,'quizResults',id),wallet=memberDoc(user.uid,'coins','wallet');
  const old=await tx.get(ref);
  const next=data.journeyStep?(await tx.get(progressRef)).data()?.next??1:null;
  if(old.exists())return next;
  const earn=slot===1&&data.coins>0;
  const prior=earn?(await tx.get(wallet)).data()||{balance:0,earned:0,spent:0}:null;
  const stage=data.journeyStep?{journeyStep:data.journeyStep}:{};
  const advance=(data.journeyFrom??data.journeyStep)===next&&data.journeyStep>=next&&data.score>=ARENA_PASS;
  tx.set(ref,{score:data.score,maximum:10,coins:earn?data.coins:0,seconds:data.seconds,createdAt:serverTimestamp(),...stage});
  if(advance)tx.set(progressRef,{next:data.journeyStep+1,updatedAt:serverTimestamp()});
  if(earn){
   const event='quiz_'+data.day;
   tx.set(memberDoc(user.uid,'coinEvents',event),{kind:'quiz',delta:data.coins,sourceId:String(data.day),createdAt:serverTimestamp()});
   tx.set(wallet,{balance:prior.balance+data.coins,earned:prior.earned+data.coins,spent:prior.spent,lastEventId:event,updatedAt:serverTimestamp()});
  }
  return advance?data.journeyStep+1:next;
 });
 await saveArenaQuality(user.uid,id,data);
 return {...data,journeyNext};
}
async function saveArenaQuality(uid,id,data){
 if(!data.quality)return;
 const ref=doc(db,'arenaQualityResults',uid+'_'+id);
 try{
  await runTransaction(db,async tx=>{
   if((await tx.get(ref)).exists())return;
   tx.set(ref,{day:data.day,attempt:id,...data.quality,createdAt:serverTimestamp()});
  });
 }catch{/* An analytics retry must never block a saved quiz result. */}
}
export async function reportArenaQuestion(result,index,reason){
 const user=await gameUser();
 const question=result.reportQuestions?.[index];
 if(result.owner!==user.uid||!result.journeyStep||!/^aq_[a-f0-9]{20}$/.test(question?.key||'')
   ||!['unclear','wrong_key'].includes(reason))throw new Error('Бұл сұрақты белгілей алмадық.');
 const attempt=quizAttemptId(result.day,result.slot??1),ref=doc(db,'arenaQuestionReports',user.uid+'_'+question.key+'_'+reason);
 return runTransaction(db,async tx=>{
  if((await tx.get(ref)).exists())return;
  tx.set(ref,{question:question.key,attempt,index,reason,day:today(),createdAt:serverTimestamp()});
 });
}

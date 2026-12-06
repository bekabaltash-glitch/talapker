import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,currentUser,ensureReady,verifiedGamePlan} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {STUDY_REWARD_LIMITS} from './study-rewards.js';

const ref=(uid,path,id)=>doc(db,'members',uid,path,String(id));
const errors={
 INVALID_LOGIN:'Тестті бастаған Telegram аккаунтымен кір.',
 ASSESSMENT_TOO_FAST:'Тест сұрақтарын қарап, жауап беруді жалғастыр.',
 ASSESSMENT_EXPIRED:'Тест уақыты өтті. Жаңа тест аш.',
 ASSESSMENT_VERSION_EXPIRED:'Бұл нұсқаның мерзімі аяқталды. Жаңа тест аш.'
};

async function rewardUser(owner){
 await ensureReady();
 const user=currentUser();
 if(!user||user.uid!==owner)throw new Error('Тестті бастаған Telegram аккаунтымен кір.');
 return user;
}
async function request(path,user,payload){
 const response=await fetch(telegramConfig.apiOrigin+'/api/assessment-'+path,{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),
  body:JSON.stringify({...payload,idToken:await getIdToken(user)})
 });
 const data=await response.json();
 if(!response.ok)throw new Error(errors[data.error]||'Тест серверіне қосылу мүмкін болмады. Қайта байқап көр.');
 return data;
}
async function useProof(user,token){
 await signInWithCustomToken(auth,token);
 if(currentUser()?.uid!==user.uid)throw new Error('Аккаунт өзгерді. Тестті қайта аш.');
}

export async function rewardForm({id,mode,rewardSelection,activationOwner}){
 const user=await rewardUser(activationOwner);
 const data=await request('start',user,{id,mode,selection:rewardSelection});
 if(data.mode!==mode||data.selection!==rewardSelection||!Array.isArray(data.questions)||data.questions.length!==(mode==='full'?120:10))
  throw new Error('Тест дерегі өзгерді. Тестті қайта аш.');
 return data;
}

export async function startRewardSession(session,form){
 const user=await rewardUser(session.activationOwner);
 const start=ref(user.uid,'rewardExamStarts',session.id);
 const data=form||await rewardForm(session);
 if(data.token){
  await useProof(user,data.token);
  await runTransaction(db,async tx=>{
   if((await tx.get(start)).exists())return;
   tx.set(start,{mode:session.mode,selection:session.rewardSelection,version:data.version,issuedAt:data.issuedAt,createdAt:serverTimestamp()});
  });
 }
 const saved=(await getDoc(start)).data();
 if(!saved||saved.mode!==session.mode||saved.selection!==session.rewardSelection)
  throw new Error('Тесттің басталғанын растау мүмкін болмады. Қайта байқап көр.');
 return {...data,issuedAt:saved.issuedAt,endsAt:saved.issuedAt+(session.mode==='full'?240:20)*60000};
}

export async function finishRewardSession(session){
 const user=await rewardUser(session.activationOwner);
 const answerRef=ref(user.uid,'rewardExamAnswers',session.id);
 await runTransaction(db,async tx=>{
  if((await tx.get(answerRef)).exists())return;
  const answers=session.questions.map(q=>(session.answers[q.id]||[]).join(''));
  tx.set(answerRef,{answers,createdAt:serverTimestamp()});
 });
 await verifiedGamePlan(user);
 const authorized=await rewardUser(user.uid);
 const data=await request('finish',authorized,{id:session.id});
 if(data.existing)return {...data.grade,reward:true,earnedCoins:data.coins};
 await useProof(authorized,data.token);
 const result=ref(user.uid,'rewardExamResults',session.id);
 const day=ref(user.uid,'studyRewardDays',data.day);
 const wallet=ref(user.uid,'coins','wallet');
 const eventId='exam_'+session.id;
 const coins=await runTransaction(db,async tx=>{
  const existing=await tx.get(result);
  if(existing.exists())return existing.data().coins;
  const total=(await tx.get(day)).data()?.total??0;
  const earned=Math.min(data.grade.baseCoins,Math.max(0,STUDY_REWARD_LIMITS[data.tier]-total));
  const previous=earned?(await tx.get(wallet)).data()||{balance:0,earned:0,spent:0}:null;
  const stamp=serverTimestamp();
  tx.set(result,{score:data.grade.score,maximum:data.grade.maximum,coins:earned,tier:data.tier,day:data.day,createdAt:stamp});
  if(earned){
   tx.set(day,{total:total+earned,lastAttempt:session.id,updatedAt:stamp});
   tx.set(ref(user.uid,'coinEvents',eventId),{kind:'exam',delta:earned,sourceId:session.id,createdAt:stamp});
   tx.set(wallet,{balance:previous.balance+earned,earned:previous.earned+earned,spent:previous.spent,lastEventId:eventId,updatedAt:stamp});
  }
  return earned;
 });
 return {...data.grade,reward:true,earnedCoins:coins};
}

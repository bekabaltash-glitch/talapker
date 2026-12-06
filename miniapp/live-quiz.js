import {doc,collection,getDocFromServer,getDocsFromServer,query,orderBy,limit,onSnapshot,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,ensureReady,currentUser,verifiedGamePlan} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {validLiveCode,newLiveCode,liveMillis} from './live-quiz-model.js';
import {gameLimits} from './game-limits.js';

const roomRef=code=>doc(db,'liveRooms',code);
const playerRef=(code,uid)=>doc(db,'liveRooms',code,'players',uid);
const roundRef=(code,index)=>doc(db,'liveRooms',code,'rounds',String(index));
const answerRef=(code,index,uid)=>doc(db,'liveRooms',code,'rounds',String(index),'answers',uid);
async function user(){
 await ensureReady();
 const account=currentUser();
 if(!account)throw new Error('Тікелей квизге Telegram ішінен кір.');
 return account;
}
function fresh(room){return room&&Date.now()-(liveMillis(room.createdAt)??Date.now())<7200000;}
function missingRoom(){return new Error('Бөлме табылмады немесе мерзімі аяқталды.');}
export async function createLiveRoom(){
 const account=await user();
 const plan=await verifiedGamePlan(account);
 const limits=gameLimits(plan.tier);
 const counter=doc(db,'members',account.uid,'liveRoomDays',String(plan.day));
 for(let retry=0;retry<3;retry++){
  const code=newLiveCode();
  const created=await runTransaction(db,async tx=>{
   const ref=roomRef(code);
   if((await tx.get(ref)).exists())return false;
   const used=(await tx.get(counter)).data()?.used||0;
   if(used>=limits.rooms)throw new Error('Бүгінгі бөлме лимитіне жеттің. Алматы уақытымен 00:00-де жаңарады.');
   tx.set(ref,{hostUid:account.uid,phase:'lobby',index:-1,players:0,capacity:limits.capacity,createdAt:serverTimestamp()});
   tx.set(counter,{used:used+1,lastCode:code,updatedAt:serverTimestamp()});
   return true;
  });
  if(created)return {code,uid:account.uid};
 }
 throw new Error('Код жасалмады. Бөлмені қайта ашып көр.');
}
export async function joinLiveRoom(code,name){
 if(!validLiveCode(code))throw new Error('Бөлме кодында 8 таңба болуы керек.');
 const account=await user();
 const r=roomRef(code),p=playerRef(code,account.uid);
 const joined=await runTransaction(db,async tx=>{
  const room=(await tx.get(r)).data();
  if(!fresh(room))throw missingRoom();
  if(room.hostUid===account.uid||(await tx.get(p)).exists())return false;
  const nickname=name.trim();
  if(nickname.length<2||nickname.length>30)throw new Error('Бөлмеде көрінетін атыңды 2–30 таңбамен жаз.');
  if(room.phase!=='lobby')throw new Error('Ойын басталып кетті. Келесі бөлмеге қосыл.');
  if(room.players>=(room.capacity??30))throw new Error('Бөлме толды.');
  tx.set(p,{name:nickname,joinedAt:serverTimestamp()});
  tx.update(r,{players:room.players+1});
  return true;
 });
 return {code,uid:account.uid,joined};
}
export function watchLiveRoom(code,receive,error){
 const unsubs=[onSnapshot(roomRef(code),snap=>{
  const room=snap.data();
  if(!fresh(room)){error(missingRoom());return;}
  receive('room',room);
 },error),onSnapshot(query(collection(db,'liveRooms',code,'players'),orderBy('joinedAt'),limit(30)),snap=>{
  receive('players',snap.docs.map(d=>({id:d.id,...d.data()})));
 },error)];
 return ()=>unsubs.forEach(stop=>stop());
}
export function watchLiveRound(code,index,uid,receive,error){
 const unsubs=[onSnapshot(roundRef(code,index),snap=>receive('round',snap.data()||null),error),
  onSnapshot(answerRef(code,index,uid),snap=>receive('answer',snap.data()?.choice||''),error)];
 return ()=>unsubs.forEach(stop=>stop());
}
export async function readRevealedRound(code,index){
 const round=(await getDocFromServer(roundRef(code,index))).data();
 if(!round?.revealedAt)return null;
 const answers=await getDocsFromServer(query(collection(db,'liveRooms',code,'rounds',String(index),'answers'),limit(30)));
 return {...round,answers:answers.docs.map(d=>({id:d.id,...d.data()}))};
}
export async function saveLiveAnswer(code,index,choice){
 const account=await user();
 return runTransaction(db,async tx=>{
  const ref=answerRef(code,index,account.uid);
  const saved=(await tx.get(ref)).data();
  if(saved)return saved.choice;
  tx.set(ref,{choice,answeredAt:serverTimestamp()});
  return choice;
 });
}
export async function advanceLiveRoom(code,expected,action){
 const account=await user();
 const ref=roomRef(code);
 if(action==='finish'){
  await runTransaction(db,async tx=>{
   const room=(await tx.get(ref)).data();
   if(room?.phase==='reveal'&&room.index===9)tx.update(ref,{phase:'finished'});
  });
  return;
 }
 const r=await fetch(telegramConfig.apiOrigin+'/api/live-quiz',{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),
  body:JSON.stringify({idToken:await getIdToken(account),code,action})
 });
 const data=await r.json();
 if(!r.ok){
  const message=data.error==='LIVE_TIME_REMAINING'?'Жауап беруге әлі уақыт бар.':data.error==='LIVE_ROUND_CHANGED'?'Айналым өзгерді. Бөлмені қайта тексер.':'Квиз серверіне қосыла алмадық. Қайта байқап көр.';
  throw new Error(message);
 }
 const targetIndex=action==='open'?expected.index+1:expected.index;
 if(data.index!==targetIndex)return;
 await signInWithCustomToken(auth,data.token);
 if(currentUser()?.uid!==account.uid)throw new Error('Telegram аккаунты өзгерді. Бөлмені қайта аш.');
 await runTransaction(db,async tx=>{
  const room=(await tx.get(ref)).data();
  if(room?.phase!==expected.phase||room.index!==expected.index)return;
  const target=roundRef(code,targetIndex);
  if(action==='open'){
   tx.set(target,{text:data.text,options:data.options,seal:data.seal,openedAt:serverTimestamp()});
   tx.update(ref,{phase:'question',index:targetIndex});
  }else{
   tx.update(target,{correct:data.correct,revealedAt:serverTimestamp()});
   tx.update(ref,{phase:'reveal'});
  }
 });
}

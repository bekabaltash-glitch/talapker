import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js';
import {initializeAuth,inMemoryPersistence,onAuthStateChanged,signInWithCustomToken,getIdTokenResult,getIdToken,signOut} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,getDocs,collection,serverTimestamp,runTransaction,query,where,limit} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';
import {telegramConfig,telegramLink} from './telegram-config.js';
import {PAYMENT_ADMIN_UID,PACKAGES,DUEL_TICKET_PACKAGES,duelTicketOffer,duelTicketIds,paymentCode,normalizeBankReference,purchasedCreditIds,promoPrice,promoDefinition} from './payment-model.js';
import {REFERRAL_PLUS_FRIENDS,subscriptionEntitlement} from './subscription.js';
import {profileLocked,profilePair} from './profile-combinations.js';
const app=initializeApp(firebaseConfig);
const auth=initializeAuth(app,{persistence:inMemoryPersistence});
const db=getFirestore(app);
let telegramClaims=null,telegramUid='',loginAttempt=null;
const memberRef=uid=>doc(db,'members',uid);
const paymentSettingsRef=key=>doc(db,'settings',key);
const initialAuth=new Promise(resolve=>{let stop;stop=onAuthStateChanged(auth,()=>{resolve();queueMicrotask(()=>stop?.());});});
function consoleAdmin(uid,claims){
 if(!['admin_bekasyl','admin_admin2'].includes(uid)||claims?.console_admin!==true)return false;
 const now=Date.now()/1000;
 return claims.firebase?.sign_in_provider==='password'
  ? Number.isSafeInteger(claims.auth_time)&&claims.auth_time+4*3600>now
  : claims.console_until>now;
}
async function telegramLogin(){
 telegramClaims=null;telegramUid='';
 const initData=window.Telegram?.WebApp?.initData;
 if(initData){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let data;
  try{
   const response=await fetch(telegramConfig.apiOrigin+'/api/telegram',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData}),signal:controller.signal});
   if(!response.ok){const error=new Error(response.status===401?'Telegram кіру дерегінің мерзімі өткен. Mini App-ты жауып, қайта ашыңыз.':'Telegram арқылы кіру сервері әзірге қолжетімсіз. Қысқа тесттерді жалғастыра аласыз.');error.code=response.status===401?'auth/telegram-expired':'unavailable';throw error;}
   data=await response.json();if(typeof data.token!=='string')throw new Error('Кіруді растау мүмкін болмады.');
  }finally{clearTimeout(timer);}
  await signInWithCustomToken(auth,data.token);
 }
 if(auth.currentUser){const user=auth.currentUser,result=await getIdTokenResult(user);if(auth.currentUser?.uid!==user.uid)throw new Error('Аккаунт өзгерді. Кіруді қайта жаңартыңыз.');if(result.claims.telegram===true||consoleAdmin(user.uid,result.claims)){telegramClaims=result.claims;telegramUid=user.uid;}else await signOut(auth);}
}
// A rejected ES-module promise cannot be repaired by importing that module again.
// Keep a retryable gate, sharing only the currently running authentication attempt.
export async function ensureReady(){
 await initialAuth;
 if(telegramClaims&&auth.currentUser?.uid===telegramUid)return;
 if(!loginAttempt)loginAttempt=telegramLogin().finally(()=>{loginAttempt=null;});
 await loginAttempt;
}
export async function publishedNews(){
 const snapshot=await getDoc(doc(db,'untNews','feed'));
 return snapshot.data()?.items||[];
}
export const ready=ensureReady();
ready.catch(()=>{}); // Callers still receive the rejection; avoid an unobserved startup rejection.
export const currentUser=()=>telegramClaims&&auth.currentUser?.uid===telegramUid?auth.currentUser:null;
export {telegramLink,auth,db};
export async function registerCoinExam(session){return (await import('./coins.js?v=9')).registerCoinExam(session);}
async function ensureInviteCode(uid){
 const ref=doc(db,'inviteCodes',uid);
 await runTransaction(db,async tx=>{if(!(await tx.get(ref)).exists())tx.set(ref,{uid,createdAt:serverTimestamp()});});
}
async function ensureMember(){
 const user=currentUser();if(!user)throw new Error('Mini App-ты Telegram ішінен ашыңыз.');
 const ref=memberRef(user.uid);
 const member=await runTransaction(db,async tx=>{
  const existing=await tx.get(ref);if(existing.exists())return existing.data();
  let invitedBy=telegramClaims.telegram_referrer||'';
  if(invitedBy===user.uid||!/^tg_[a-f0-9]{32}$/.test(invitedBy))invitedBy='';
  if(invitedBy&&!(await tx.get(doc(db,'inviteCodes',invitedBy))).exists())invitedBy='';
  const data={invitedBy,createdAt:serverTimestamp()};tx.set(ref,data);return data;
 });
 await ensureInviteCode(user.uid);return member;
}
export async function registerProfileName(uid,value){
 const name=typeof value==='string'?value.trim().replace(/\s+/gu,' '):'';
 if(name.length>40||!/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(name)){
  throw new Error('Атыңды әріптермен жаз. Ең көбі 40 таңба.');
 }
 await ensureReady();
 if(currentUser()?.uid!==uid||telegramClaims.telegram!==true)throw new Error('Telegram аккаунтыңмен қайта кір.');
 const ref=memberRef(uid);
 return runTransaction(db,async tx=>{
  const existing=(await tx.get(ref)).data()?.profileName;
  if(existing)return existing;
  tx.update(ref,{profileName:name});
  return name;
 });
}
export async function claimReferral(){
 await ensureReady();const user=currentUser();if(!user)return;
 const member=await ensureMember(),inviter=member.invitedBy;if(!inviter||inviter===user.uid)return;
 const ref=doc(db,'members',inviter,'rewards',user.uid);
 await runTransaction(db,async tx=>{if(!(await tx.get(ref)).exists())tx.set(ref,{friendUid:user.uid,coinOnly:true,createdAt:serverTimestamp()});});
}
const timestampMillis=value=>Math.trunc(value?.toMillis?.()??value?.seconds*1000);
function referralPlusRef(uid){return doc(db,'members',uid,'subscriptionBonuses','referralPlus');}
async function referralPlus(uid,rewards,prior){
 const friendUids=rewards.docs.map(reward=>reward.id).filter(id=>id!==uid&&/^tg_[a-f0-9]{32}$/.test(id));
 let grant=prior;
 if(!grant.exists()&&!rewards.metadata?.fromCache&&friendUids.length>=REFERRAL_PLUS_FRIENDS){
  const ref=referralPlusRef(uid);
  const granted=await runTransaction(db,async tx=>{
   if((await tx.get(ref)).exists())return false;
   tx.set(ref,{friendUids:friendUids.slice(0,REFERRAL_PLUS_FRIENDS),createdAt:serverTimestamp()});
   return true;
  });
  grant=await getDoc(ref);
  if(granted)import('./admin-metrics-cloud.js').then(m=>m.recordMetric('plus_referral',String(Math.floor((Date.now()+18000000)/86400000)),0,uid)).catch(()=>{});
 }
 return {registered:friendUids.length,grantedAt:grant.metadata?.fromCache?0:timestampMillis(grant.data()?.createdAt)||0};
}
async function walletSnapshot(){
 await ensureReady();const user=currentUser();if(!user)return null;
 const member=await ensureMember();
 const [rewards,spent,purchases,exchanges,bonus,grants,city]=await Promise.all([getDocs(collection(db,'members',user.uid,'rewards')),getDocs(collection(db,'members',user.uid,'redemptions')),getDocs(collection(db,'members',user.uid,'purchases')),getDocs(query(collection(db,'coinExchanges'),where('uid','==',user.uid))),getDoc(referralPlusRef(user.uid)),getDocs(collection(db,'members',user.uid,'subscriptionGrants')),getDoc(doc(db,'members',user.uid,'city','state'))]);
 const referral=await referralPlus(user.uid,rewards,bonus);
 const purchaseRows=purchases.docs.map(d=>({id:d.id,...d.data()})),now=Date.now(),subscriptionDay=Math.floor((now+18000000)/86400000);
 const plan=planFromRecords(purchases.metadata?.fromCache?[]:purchaseRows,now,
  exchanges.metadata?.fromCache||purchases.metadata?.fromCache?[]:exchanges.docs.map(d=>({id:d.id,...d.data()})),referral.grantedAt,
  grants.metadata?.fromCache?[]:grants.docs.map(d=>({id:d.id,...d.data()})));
 const daily=plan.tier?await getDoc(doc(db,'members',user.uid,'subscriptionDays',String(subscriptionDay))):null;
 const subscriptionUsed=daily?.data()?.used||0;
 const subscriptionRemaining=daily&&!daily.metadata?.fromCache?Math.max(0,plan.dailyLimit-subscriptionUsed):0;
 const cityState=city.data()||null,weekCredit='city_'+Math.floor((subscriptionDay+3)/7);
 const university=cityState?.level>=10&&!spent.docs.some(d=>d.id===weekCredit);
 const used=new Set(spent.docs.map(d=>d.id)),credits=[...university?[weekCredit]:[],'welcome',...rewards.docs.filter(d=>d.data().coinOnly!==true).map(d=>d.id),...exchanges.docs.filter(d=>d.data().kind==='test'&&d.data().status==='fulfilled').map(d=>'coin_'+d.id),...purchasedCreditIds(purchases.docs.map(d=>({id:d.id,...d.data()})))].filter(id=>!used.has(id));
 return {state:{uid:user.uid,cityState,university,isAdmin:isPaymentAdmin(),displayName:telegramClaims.telegram_first_name||'Талапкер',profileName:telegramClaims.telegram===true?member.profileName??null:undefined,username:telegramClaims.telegram_username||'',telegram:true,credits,rewards:rewards.docs.map(d=>({id:d.id,...d.data()})),referralPlus:referral,used:used.size,reviewExpiresAt:plan.expiresAt,subscriptionExpiresAt:plan.expiresAt,subscriptionTier:plan.tier,subscriptionTierExpiresAt:plan.tierExpiresAt,subscriptionDailyLimit:plan.dailyLimit,subscriptionDay,subscriptionUsed,subscriptionRemaining},redemptions:spent.docs.map(d=>({id:d.id,...d.data()}))};
}
export async function wallet(){return (await walletSnapshot())?.state||null;}
export async function profileSelection(initialId,choice,{confirm=false}={}){
 await ensureReady();
 const user=currentUser();
 if(!user)throw new Error('Telegram аккаунтыңмен қайта кір.');
 if(!profilePair(initialId)||(choice!==undefined&&!profilePair(choice)))throw new Error('Пәндер комбинациясын таңда.');
 const ref=doc(db,'members',user.uid,'preferences','combination');
 const read=snapshot=>{
  const value=snapshot.data();
  return {id:value.id,changedAt:value.changedAt===null?null:timestampMillis(value.changedAt),confirmed:value.confirmed===true||value.changedAt!==null};
 };
 if(choice===undefined){
  const snapshot=await getDoc(ref);
  if(snapshot.exists())return read(snapshot);
 }
 const existing=await runTransaction(db,async tx=>{
  const snapshot=await tx.get(ref);
  const prior=snapshot.exists()?read(snapshot):{id:initialId,changedAt:null,confirmed:false};
  const initial=confirm&&choice!==undefined&&!prior.confirmed;
  const change=!confirm&&choice!==undefined&&choice!==prior.id&&!profileLocked(prior.changedAt);
  if(snapshot.exists()&&!initial&&!change)return prior;
  tx.set(ref,{id:initial||change?choice:prior.id,changedAt:change?serverTimestamp():null,...(initial||prior.confirmed?{confirmed:true}:{})});
  return null;
 });
 return existing??read(await getDoc(ref));
}
export async function reserveTest(sessionId){
 if(typeof sessionId!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(sessionId))throw new Error('Тест идентификаторы жарамсыз.');
 await ensureReady();const user=currentUser();if(!user)throw new Error('Толық тесттер үшін Telegram-нан кіріңіз.');
 const start=doc(db,'members',user.uid,'testStarts',sessionId),prior=await getDoc(start);
 if(prior.exists())return prior.data().creditId;
 const snapshot=await walletSnapshot(),state=snapshot?.state;if(!state)throw new Error('Толық тесттер үшін Telegram-нан кіріңіз.');
 // Recover starts made by the previous client, which did not write a session pointer.
 const legacy=snapshot.redemptions.find(r=>r.sessionId===sessionId);if(legacy)return legacy.id;
 const subscribed=state.subscriptionExpiresAt>Date.now();
 if(subscribed&&(!state.university||state.subscriptionRemaining>0))return reserveSubscriptionTest(user,sessionId,start);
 if(!state.credits.length)throw new Error('Тесттер аяқталды. Жаңа пакет ал немесе токендеріңді тестке айырбаста.');
 for(const credit of subscribed?state.credits.slice(0,1):state.credits){
  const ref=doc(db,'members',state.uid,'redemptions',credit);
  try{return await runTransaction(db,async tx=>{
   const existing=await tx.get(start);if(existing.exists())return existing.data().creditId;
   const spent=await tx.get(ref);if(spent.exists()){if(spent.data().sessionId===sessionId)return credit;const error=new Error('CREDIT_USED');error.code='credit-used';throw error;}
   tx.set(ref,{sessionId,createdAt:serverTimestamp()});tx.set(start,{creditId:credit,createdAt:serverTimestamp()});return credit;
  });}catch(error){if(error.code!=='credit-used'&&error.message!=='CREDIT_USED')throw error;}
 }
 throw new Error('Тест басқа терезеде басталған. Балансты жаңартыңыз.');
}
async function verifySubscription(user,{allowFree=false}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let data;
 try{const r=await fetch(telegramConfig.apiOrigin+'/api/subscription-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:await getIdToken(user)}),signal:controller.signal});data=await r.json();if(allowFree&&r.status===403&&data.error==='SUBSCRIPTION_INACTIVE')return {tier:'free',day:Math.floor((Date.now()+18000000)/86400000)};if(!r.ok)throw new Error(data.error==='SUBSCRIPTION_INACTIVE'?'Жазылым мерзімі аяқталған. Жазылымды жаңартып көр.':'Жазылымды серверде растау мүмкін болмады. Қайта байқап көр.');}finally{clearTimeout(timer);}
 await signInWithCustomToken(auth,data.token);if(currentUser()?.uid!==user.uid)throw new Error('Аккаунт өзгерді. Mini App-ты қайта аш.');
 return data;
}
export async function verifiedGamePlan(user){return verifySubscription(user,{allowFree:true});}
async function reserveSubscriptionTest(user,sessionId,start){
 const data=await verifySubscription(user);
 const counter=doc(db,'members',user.uid,'subscriptionDays',String(data.day));
 return runTransaction(db,async tx=>{
  const [existing,day]=await Promise.all([tx.get(start),tx.get(counter)]);if(existing.exists())return existing.data().creditId;
  const limit=data.tier==='pro'&&data.dailyLimit===10?10:5;
  const used=day.data()?.used||0;if(used>=limit)throw new Error('Бүгінгі '+limit+' тест қолданылды. Лимит Алматы уақытымен 00:00-де жаңарады. Пакеттегі тесттерің сақтаулы.');
  const creditId='sub_'+data.day+'_'+(used+1),ref=doc(db,'members',user.uid,'redemptions',creditId),spent=await tx.get(ref);if(spent.exists())throw new Error('Күндік тест дерегі өзгерді. Бетті жаңартып көр.');
  tx.set(ref,{sessionId,createdAt:serverTimestamp()});tx.set(start,{creditId,createdAt:serverTimestamp()});tx.set(counter,{used:used+1,lastSessionId:sessionId,updatedAt:serverTimestamp()});return creditId;
 });
}
export function errorMessage(error){
 if(error.name==='AbortError'||error.name==='TimeoutError')return 'Кіру сервері жауап бермеді. Интернетті тексеріп, қайта қосылыңыз.';
 const errors={'auth/invalid-custom-token':'Telegram арқылы кіру расталмады. Mini App-ты қайта ашыңыз.','auth/network-request-failed':'Интернет байланысын тексеріңіз.','permission-denied':'Кіру дерегін жаңарту үшін Mini App-ты Telegram ішінен қайта ашыңыз.','unavailable':'Бұлтпен байланыс жоқ. Интернетті тексеріп қайталаңыз.'};
 return errors[error.code]||error.message||'Әрекет орындалмады. Қайта көріңіз.';
}

export function isPaymentAdmin(){const uid=currentUser()?.uid;return uid===PAYMENT_ADMIN_UID||consoleAdmin(uid,telegramClaims);}
const rows=snapshot=>snapshot.docs.map(d=>({id:d.id,...d.data()}));
export async function availableDuelTickets(uid){
 const ids=DUEL_TICKET_PACKAGES.map(offer=>offer.id);
 const [purchases,uses]=await Promise.all([
  getDocs(query(collection(db,'members',uid,'purchases'),where('packageId','in',ids))),
  getDocs(collection(db,'members',uid,'duelTicketUses'))
 ]);
 const spent=new Set(uses.docs.map(item=>item.id));
 return duelTicketIds(rows(purchases)).filter(ticketId=>!spent.has(ticketId));
}
function acceptsBankTransfer(settings){
 return settings?.enabled===true&&typeof settings.cardNumber==='string'&&/^[0-9]{16}$/.test(settings.cardNumber);
}
async function receivingSettings(){
 for(const key of ['donation','manualPayments']){
  const ref=paymentSettingsRef(key);
  try{
   const snapshot=await getDoc(ref),settings=snapshot.data();
   if(!snapshot.metadata?.fromCache&&acceptsBankTransfer(settings))return {ref,settings};
  }catch(error){
   if(key!=='donation'||error.code!=='permission-denied')throw error;
  }
 }
 return null;
}
export async function paymentState(){
 await ensureReady();const user=currentUser();if(!user)return {settings:null,orders:[],queue:[],admin:false};
 const [orders,pointer,tickets]=await Promise.all([getDocs(query(collection(db,'payments'),where('uid','==',user.uid))),getDoc(doc(db,'members',user.uid,'checkout','current')),availableDuelTickets(user.uid)]);
 const stamp=x=>x.createdAt?.toMillis?.()||x.createdAt?.seconds*1000||0;
 const owned=rows(orders).sort((a,b)=>stamp(b)-stamp(a)).slice(0,50);if(pointer.exists()&&!owned.some(o=>o.id===pointer.data().code)){const active=await getDoc(doc(db,'payments',pointer.data().code));if(active.exists())owned.push({id:active.id,...active.data()});}
 const admin=isPaymentAdmin(),queue=admin?rows(await getDocs(query(collection(db,'payments'),where('status','in',['submitted','pending'])))):[];
 return {settings:null,orders:owned.sort((a,b)=>stamp(b)-stamp(a)),queue:queue.sort((a,b)=>(a.status==='submitted'?-1:1)-(b.status==='submitted'?-1:1)||stamp(a)-stamp(b)),admin,duelTickets:tickets.length};
}
async function priceWithCode(tx,offer,input){
 const {code}=promoDefinition(input,1);
 const snap=await tx.get(doc(db,'promos',code));
 if(!snap.exists())throw Error('Промокод табылмады.');
 return promoPrice(offer,{...snap.data(),code});
}
export async function promoQuote(packageId,code){
 await ensureReady();
 const offer=PACKAGES.find(p=>p.id===packageId);
 if(!offer||!currentUser())throw Error('Пакетті таңдап, Telegram арқылы кір.');
 return runTransaction(db,tx=>priceWithCode(tx,offer,code));
}
export async function createPayment(packageId,{throughSupport=false,promo=null}={}){
 await ensureReady();const user=currentUser();if(!user)throw new Error('Төлем коды үшін Telegram арқылы кіріңіз.');
 const offer=PACKAGES.find(p=>p.id===packageId);if(!offer)throw new Error('Пакет табылмады.');
 const recipient=throughSupport?null:await receivingSettings();
 if(!throughSupport&&!recipient)throw new Error('Төлем қабылдау әзірге қосылмаған.');
 await ensureMember();const code=paymentCode(),pointer=doc(db,'members',user.uid,'checkout','current');
 return runTransaction(db,async tx=>{
  if(recipient){
   const settings=await tx.get(recipient.ref);
   if(!acceptsBankTransfer(settings.data()))throw new Error('Төлем қабылдау әзірге қосылмаған.');
  }
  const active=await tx.get(pointer);
  if(active.exists()){
   const existing=await tx.get(doc(db,'payments',active.data().code));
   if(existing.exists()&&['pending','submitted'].includes(existing.data().status))return {code:existing.id,reused:true};
  }
  const price=promo?await priceWithCode(tx,offer,promo.promoCode):{amountKzt:offer.amountKzt};
  if(promo&&(promo.promoPercent!==price.promoPercent||promo.amountKzt!==price.amountKzt))throw Error('Жеңілдік өзгерді. Промокодты қайта қолдан.');
  tx.set(doc(db,'payments',code),{uid:user.uid,packageId:offer.id,quantity:offer.quantity,...price,status:'pending',createdAt:serverTimestamp(),...(throughSupport?{channel:'support'}:{})});
  tx.set(pointer,{code,updatedAt:serverTimestamp()});return {code,reused:false};
 });
}
export async function changePayment(code,status){
 await ensureReady();const user=currentUser();if(!user||!['submitted','canceled'].includes(status))throw new Error('Әрекет қолжетімсіз.');
 return runTransaction(db,async tx=>{
  const ref=doc(db,'payments',code),snapshot=await tx.get(ref);
  if(!snapshot.exists()||snapshot.data().uid!==user.uid)throw new Error('Төлем табылмады.');
  const old=snapshot.data().status;if(old===status||(status==='submitted'&&old==='approved'))return;
  if(old!=='pending')throw new Error('Бұл төлемнің күйі өзгерген. Тізімді жаңартыңыз.');
  tx.update(ref,{status,[status==='submitted'?'submittedAt':'canceledAt']:serverTimestamp()});
 });
}
export async function approvePayment(code,bankReference){
 await ensureReady();if(!isPaymentAdmin())throw new Error('Растау тек әкімшіге қолжетімді.');
 const reference=normalizeBankReference(bankReference),ref=doc(db,'payments',code),bank=doc(db,'bankTransfers',reference);
 return runTransaction(db,async tx=>{
  const snapshot=await tx.get(ref);if(!snapshot.exists())throw new Error('Төлем табылмады.');const order=snapshot.data();
  if(order.status==='approved'){if(order.bankReference===reference)return;throw new Error('Бұл төлем бұрын расталған.');}
  if(!['pending','submitted'].includes(order.status))throw new Error('Жабылған төлемді растауға болмайды.');
  const purchase=doc(db,'members',order.uid,'purchases',code),[bankSnapshot,creditSnapshot]=await Promise.all([tx.get(bank),tx.get(purchase)]);
  if(bankSnapshot.exists())throw new Error('Бұл Kaspi операциясы бұрын есептелген.');
  if(creditSnapshot.exists())throw new Error('Бұл пакет бұрын қосылған.');
  tx.set(bank,{paymentCode:code,uid:order.uid,quantity:order.quantity,amountKzt:order.amountKzt,reference,approvedAt:serverTimestamp(),approvedBy:currentUser().uid});
  // Existing entitlements use the catalog amount. Keep the actual settlement on the receipt too.
  tx.set(purchase,{paymentCode:code,quantity:order.quantity,amountKzt:order.listKzt??order.amountKzt,
   ...(order.promoCode?{paidKzt:order.amountKzt}:{}),bankReference:reference,createdAt:serverTimestamp(),approvedBy:currentUser().uid,
   ...(duelTicketOffer(order.packageId)?{packageId:order.packageId}:{})});
  tx.update(ref,{status:'approved',approvedAt:serverTimestamp(),approvedBy:currentUser().uid,bankReference:reference});
 });
}
export async function rejectPayment(code,reason){
 await ensureReady();if(!isPaymentAdmin())throw new Error('Әрекет тек әкімшіге қолжетімді.');
 reason=String(reason||'').trim();if(!reason||reason.length>200)throw new Error('Қысқаша себебін жазыңыз.');
 return runTransaction(db,async tx=>{
  const ref=doc(db,'payments',code),snap=await tx.get(ref);if(!snap.exists()||!['pending','submitted'].includes(snap.data().status))throw new Error('Төлемнің күйі өзгерген.');
  tx.update(ref,{status:'rejected',rejectedAt:serverTimestamp(),reviewedBy:currentUser().uid,reason});
 });
}

function planFromRecords(purchases,now,exchanges,referralAt=0,manualGrants=[]){
 const withMillis=row=>({...row,at:timestampMillis(row.createdAt)});
 return subscriptionEntitlement(purchases.map(withMillis),exchanges.map(withMillis),now,referralAt,manualGrants.map(withMillis));
}
export function reviewExpiry(purchases,now=Date.now(),exchanges=[]){
 return planFromRecords(purchases,now,exchanges).expiresAt;
}

// Owner-private study notes. Never consumed by billing, token or ranking code.
export async function exchangeStudyPlan(uid,snapshot,combine,pack=value=>value,schedule){
 const ref=doc(db,'members',uid,'preferences','studyPlan');
 return runTransaction(db,async tx=>{
  if(currentUser()?.uid!==uid)throw new Error('Аккаунт өзгерді.');
  const old=(await tx.get(ref)).data()?.payload;
  let prior={};
  if(old){try{prior=JSON.parse(old);}catch{throw new Error('Жоспарды оқу мүмкін болмады.');}}
  const merged=combine(snapshot,prior),payload=JSON.stringify(pack(merged));
  if(currentUser()?.uid!==uid)throw new Error('Аккаунт өзгерді.');
  if(schedule&&(merged.prefs.telegram||prior?.prefs?.telegram)){
   if(!telegramClaims?.telegram_id)throw new Error('Telegram аккаунты расталмады.');
   const reminderRef=doc(db,'studyReminders',uid);
   const previous=(await tx.get(reminderRef)).data();
   const next=schedule(merged,previous,telegramClaims.telegram_id);
   if(next&&Object.keys(next).some(k=>previous?.[k]!==next[k]))tx.set(reminderRef,next);
  }
  if(payload!==old&&(old||payload!==JSON.stringify(combine())))tx.set(ref,{payload,updatedAt:serverTimestamp()});
  return merged;
 });
}

export async function reminderServiceReady(){
 try{
  const res=await fetch(telegramConfig.apiOrigin+'/health',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  return res.ok&&(await res.json()).studyReminders===true;
 }catch{return false;}
}

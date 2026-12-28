import {doc,getDoc,getDocs,collection,query,where,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {getIdToken,signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import {auth,db,ensureReady,currentUser,isPaymentAdmin} from './cloud.js';
import {telegramConfig} from './telegram-config.js';
import {BUILTIN_PRIZES,paidPrizeSubscription,prizeProgress,prizeMinimumDays,prizeReady,safePrizeUrl,deliveryAddress} from './prize-model.js?v=36';
export const BUILTINS=BUILTIN_PRIZES;
const walletRef=uid=>doc(db,'members',uid,'coins','wallet'),eventRef=(uid,id)=>doc(db,'members',uid,'coinEvents',id);
const rows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
const prizeProgressRefs=uid=>[doc(db,'members',uid),doc(db,'members',uid,'growth','progress')];
async function user(){await ensureReady();const u=currentUser();if(!u)throw new Error('Токен жинау үшін Telegram арқылы кіріңіз.');return u;}
const prizeStamp=prize=>prize?.updatedAt?.toMillis?.()??prize?.updatedAt?.seconds*1000;
async function prizePurchase(uid){
 const result=await getDocs(query(collection(db,'members',uid,'purchases'),where('amountKzt','in',[1000,2000,2990,3000,4900])));
 return rows(result).find(paidPrizeSubscription)?.id||'';
}
export async function importPrize(productUrl){
 const u=await user();
 if(!isPaymentAdmin())throw new Error('Бұл әрекет әкімшіге арналған.');
 if(!safePrizeUrl(productUrl))throw new Error('Тауар бетінің HTTPS сілтемесін енгізіңіз.');
 const result=await fetch(telegramConfig.apiOrigin+'/api/prize-product',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({idToken:await getIdToken(u),url:productUrl}),signal:AbortSignal.timeout(14000)
 });
 const data=await result.json();
 if(!result.ok){
  if(data.error==='UNSUPPORTED_STORE')throw new Error('Kaspi, Sulpak немесе Technodom дүкеніндегі тауар бетін пайдаланыңыз. Басқа дүкеннің деректерін қолмен енгізуге болады.');
  throw new Error('Дүкеннен тауар деректерін алу мүмкін болмады. Атауын, фото сілтемесін және сипаттамасын қолмен енгізе аласыз.');
 }
 return data;
}
function record(tx,uid,eventId,old,delta,kind,source){
 const balance=old?.balance||0,earned=old?.earned||0,spent=old?.spent||0;if(balance+delta<0)throw new Error('Токен жеткіліксіз. Дос шақыр, күндік тапсырманы орында немесе Квиз Arena ойна.');
 tx.set(eventRef(uid,eventId),{kind,delta,sourceId:source,createdAt:serverTimestamp()});
 tx.set(walletRef(uid),{balance:balance+delta,earned:earned+(kind==='referral'||kind==='exam'||kind==='daily'||kind==='quiz'?delta:0),spent:spent+(kind==='spend'?-delta:kind==='refund'?-delta:0),lastEventId:eventId,updatedAt:serverTimestamp()});
}
export async function claimReferralCoins(){
 const u=await user(),rewards=await getDocs(collection(db,'members',u.uid,'rewards'));
 // Replay-safe per-friend awards; failed requests can be resumed without duplicate coins.
 for(const reward of rewards.docs){
  const id='ref_'+reward.id;
  const granted=await runTransaction(db,async tx=>{
   const [event,wallet,proof]=await Promise.all([tx.get(eventRef(u.uid,id)),tx.get(walletRef(u.uid)),tx.get(doc(db,'members',u.uid,'rewards',reward.id))]);
   if(event.exists()||!proof.exists())return false;
   record(tx,u.uid,id,wallet.data(),20,'referral',reward.id);return true;
  });
  if(granted)import('./admin-metrics-cloud.js').then(m=>m.recordMetric('coins_referral',reward.id,20,u.uid)).catch(()=>{});
 }
}
function cityPrize(prize,level){
 if(!(level>=7)||!['redmi-power-bank-10000','xiaomi-smart-band-9'].includes(prize.id)||!(prize.cost>=20))return prize;
 return {...prize,listCost:prize.cost,cost:prize.cost-Math.floor(prize.cost/20)};
}
export async function coinState({summary=false}={}){
 const u=await user();await claimReferralCoins();await claimDailyPoints();const admin=isPaymentAdmin();
 const [wallet,events,prizes,orders,purchase,progress]=await Promise.all([getDoc(walletRef(u.uid)),summary?Promise.resolve({docs:[]}):getDocs(collection(db,'members',u.uid,'coinEvents')),getDocs(admin?collection(db,'coinPrizes'):query(collection(db,'coinPrizes'),where('active','==',true))),summary?Promise.resolve({docs:[]}):getDocs(query(collection(db,'coinExchanges'),where('uid','==',u.uid))),summary?'':prizePurchase(u.uid),
  summary?null:Promise.all(prizeProgressRefs(u.uid).map(ref=>getDoc(ref)))]);
 const city=(await getDoc(doc(db,'members',u.uid,'city','state'))).data();
 const stamp=o=>o.createdAt?.toMillis?.()||o.createdAt?.seconds*1000||0;
 return {uid:u.uid,admin,canRedeemPrizes:!!purchase,prizeProgress:progress?prizeProgress(progress[0].data()?.createdAt,progress[1].data()?.days):null,
  wallet:wallet.data()||{balance:0,earned:0,spent:0},events:rows(events).sort((a,b)=>stamp(b)-stamp(a)),prizes:rows(prizes).map(p=>admin?p:cityPrize(p,city?.level)),orders:rows(orders).sort((a,b)=>stamp(b)-stamp(a)),queue:admin&&!summary?rows(await getDocs(query(collection(db,'coinExchanges'),where('status','==','requested')))).sort((a,b)=>stamp(a)-stamp(b)):[]};
}
export async function registerCoinExam(session){
 const u=await user();if(session.mode!=='full'||session.questions.length!==120||session.activationOwner!==u.uid)return;
 const ref=doc(db,'members',u.uid,'coinExamStarts',session.id);
 await runTransaction(db,async tx=>{const existing=await tx.get(ref);if(existing.exists())return;tx.set(ref,{questionIds:session.questions.map(q=>q.id),createdAt:serverTimestamp()});});
}
export async function claimExamCoins(attempt){
 const u=await user();if(attempt.mode!=='full'||!attempt.questions?.length)throw new Error('Токен тек жаңа толық тесттің тексерілген нәтижесі үшін беріледі.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);let data;
 try{const response=await fetch(telegramConfig.apiOrigin+'/api/exam-reward',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:await getIdToken(u),sessionId:attempt.id,answers:attempt.answers}),signal:controller.signal});data=await response.json();if(!response.ok){const messages={SCORE_TOO_LOW:'Токен үшін кемінде 112/140 балл қажет.',ALREADY_CLAIMED:'Бұл тесттің немесе бүгінгі күннің сыйлығы бұрын алынған.',EXAM_NOT_FOUND:'Бұл тест токен жүйесі іске қосылғанға дейін басталған немесе басқа аккаунтқа тиесілі.',EXAM_EXPIRED:'Токенді толық тест аяқталғаннан кейін уақытында алу керек.'};throw new Error(messages[data.error]||'Нәтижені серверде растау мүмкін болмады. Кейінірек қайталаңыз.');}}finally{clearTimeout(timer);}
 await signInWithCustomToken(auth,data.token);if(currentUser()?.uid!==u.uid)throw new Error('Аккаунт өзгерді. Бетті қайта ашыңыз.');
 await runTransaction(db,async tx=>{const claim=doc(db,'members',u.uid,'coinExamClaims',attempt.id);const [event,wallet,prior]=await Promise.all([tx.get(eventRef(u.uid,data.eventId)),tx.get(walletRef(u.uid)),tx.get(claim)]);if(event.exists()||prior.exists())return;record(tx,u.uid,data.eventId,wallet.data(),data.coins,'exam',attempt.id);tx.set(claim,{eventId:data.eventId,coins:data.coins,createdAt:serverTimestamp()});});return data;
}
export async function exchangePrize(prizeId,orderId,expectedCost=null,expectedRevision=null,expectedOwner=null,delivery=null){
 const u=await user();
 if(expectedOwner!==null&&u.uid!==expectedOwner)throw new Error('Аккаунт өзгерді. Сөрені жаңартып, қайта таңда.');
 if(!/^[a-f0-9-]{36}$/.test(orderId))throw new Error('Өтінім коды жарамсыз.');const order=doc(db,'coinExchanges',orderId),builtin=BUILTINS.find(p=>p.id===prizeId),prizeRef=builtin?null:doc(db,'coinPrizes',prizeId);
 const purchase=builtin?'':await prizePurchase(u.uid);
 return runTransaction(db,async tx=>{const [existing,wallet,prize]=await Promise.all([tx.get(order),tx.get(walletRef(u.uid)),prizeRef?tx.get(prizeRef):Promise.resolve(null)]);if(existing.exists()){if(existing.data().uid!==u.uid||existing.data().prizeId!==prizeId)throw new Error('Өтінім басқа аккаунтқа тиесілі.');return orderId;}
 const city=prizeRef&&!isPaymentAdmin()?(await tx.get(doc(db,'members',u.uid,'city','state'))).data():null;
 const item=builtin||(prize?.exists()?cityPrize({...prize.data(),id:prizeId},city?.level):null);if(!item||!builtin&&(!item.active||item.stock<1))throw new Error('Сыйлық таусылған немесе әзірге қолжетімсіз.');if(expectedCost!==null&&item.cost!==expectedCost)throw new Error('Сыйлық бағасы өзгерді. Сөрені жаңартып, жаңа бағамен қайта таңда.');
 if(!builtin&&!purchase)throw new Error('Сыйлық алу үшін кемінде бір рет ақылы Plus немесе Pro сатып алу қажет.');
 if(!builtin&&expectedRevision!==null&&(item.productRevision||'')!==expectedRevision)throw new Error('Сыйлық ауысты. Сөрені жаңартып, қайта таңда.');
 if(prizeRef){
  const [member,progress]=await Promise.all(prizeProgressRefs(u.uid).map(ref=>tx.get(ref)));
  if(!prizeReady(prizeProgress(member.data()?.createdAt,progress.data()?.days),prizeId)){
   const days=prizeMinimumDays(prizeId);
   throw new Error(`Сыйлыққа тіркелгеннен бері ${days} күн өтіп, ${days} күндік тапсырма орындалған соң өтінім бере аласың.`);
  }
 }
 const shipping=prizeRef?deliveryAddress(delivery):null;
 record(tx,u.uid,'spend_'+orderId,wallet.data(),-item.cost,'spend',orderId);
 tx.set(order,{uid:u.uid,prizeId,title:item.title,cost:item.cost,kind:builtin?builtin.kind:'physical',status:builtin?'fulfilled':'requested',createdAt:serverTimestamp(),
  ...(builtin?{}:{delivery:shipping,subscriptionPurchaseId:purchase,...(item.productRevision?{productRevision:item.productRevision}:{})})});
 if(prizeRef)tx.update(prizeRef,{stock:item.stock-1,lastOrderId:orderId});return orderId;});
}
export async function savePrize(id,values,expected){
 await user();if(!isPaymentAdmin())throw new Error('Бұл әрекет әкімшіге арналған.');
 const title=String(values.title||'').trim(),description=String(values.description||'').trim(),emoji=String(values.emoji||'🎁').trim();
 const active=values.active===true;
 const productUrl=values.productUrl?safePrizeUrl(values.productUrl):'',imageUrl=values.imageUrl?safePrizeUrl(values.imageUrl):'';
 if(!title||title.length>80||description.length>400||!Number.isSafeInteger(values.cost)||values.cost<0||values.cost>1000000||!Number.isSafeInteger(values.stock)||values.stock<0||values.stock>100000||emoji.length>12)throw new Error('Атау, токен бағасы және сыйлық санын дұрыс толтырыңыз.');
 if(active&&values.cost===0)throw new Error('Тапсырысты ашу үшін токен бағасын енгізіңіз.');
 if((values.productUrl&&!productUrl)||(values.imageUrl&&!imageUrl))throw new Error('Тауар мен сурет сілтемелері HTTPS болуы керек.');
 const ref=doc(db,'coinPrizes',id),newRevision=crypto.randomUUID();
 await runTransaction(db,async tx=>{
  const prior=(await tx.get(ref)).data();
  if(expected!==undefined&&(prior?.stock!==expected?.stock||!Object.is(prizeStamp(prior),prizeStamp(expected))||(prior?.productRevision||'')!==(expected?.productRevision||''))){
   throw new Error('Сыйлық немесе саны өзгерді. Сөрені жаңартып, өңдеуді қайта ашыңыз.');
  }
  const replaced=!prior||(prior.productUrl||'')!==productUrl||(!productUrl&&prior.title!==title);
  const productRevision=replaced?newRevision:prior.productRevision;
  tx.set(ref,{title,description,emoji,cost:values.cost,stock:values.stock,active,
   lastOrderId:replaced?'':prior.lastOrderId||'',updatedAt:serverTimestamp(),productUrl,imageUrl,
   ...(productRevision?{productRevision}:{})});
 });
}
export async function resolveExchange(id,status,note){
 await user();if(!isPaymentAdmin()||!['fulfilled','rejected'].includes(status))throw new Error('Әрекет қолжетімсіз.');note=String(note||'').trim();if(!note||note.length>200)throw new Error('Берілгені немесе бас тарту себебі туралы қысқа белгі жазыңыз.');
 const ref=doc(db,'coinExchanges',id);return runTransaction(db,async tx=>{const order=await tx.get(ref);if(!order.exists())throw new Error('Өтінім табылмады.');const o=order.data();if(o.status===status)return;if(o.status!=='requested'||o.kind!=='physical')throw new Error('Өтінімнің күйі өзгерген.');
 if(status==='rejected'){const [wallet,event,prize]=await Promise.all([tx.get(walletRef(o.uid)),tx.get(eventRef(o.uid,'refund_'+id)),tx.get(doc(db,'coinPrizes',o.prizeId))]);if(event.exists())throw new Error('Токендер бұған дейін қайтарылған.');record(tx,o.uid,'refund_'+id,wallet.data(),o.cost,'refund',id);if(prize.exists()&&(prize.data().productRevision||'')===(o.productRevision||'')&&prize.data().stock<100000)tx.update(doc(db,'coinPrizes',o.prizeId),{stock:prize.data().stock+1});}
 tx.update(ref,{status,note,resolvedAt:serverTimestamp(),resolvedBy:currentUser().uid});});
}

export async function claimDailyPoints(){
 const u=await user(),day=String(Math.floor((Date.now()+18000000)/86400000)),id='daily_'+day;
 const granted=await runTransaction(db,async tx=>{
  const [event,wallet,proof]=await Promise.all([tx.get(eventRef(u.uid,id)),tx.get(walletRef(u.uid)),tx.get(doc(db,'members',u.uid,'dailyResults',day))]);
  if(event.exists()||!proof.exists())return false;
  record(tx,u.uid,id,wallet.data(),5,'daily',day);return true;
 });
 if(granted)import('./admin-metrics-cloud.js').then(m=>m.recordMetric('coins_daily',day,5,u.uid)).catch(()=>{});
}

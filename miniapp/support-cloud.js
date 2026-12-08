import {collection,doc,getDocFromServer,getDocsFromServer,query,orderBy,limit,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {currentUser,db,ensureReady,isPaymentAdmin} from './cloud.js';

const donationRef=()=>doc(db,'settings','donation');
const grantCollection=uid=>collection(db,'members',uid,'subscriptionGrants');
const validAccount=uid=>/^tg_[a-f0-9]{32}$/.test(uid);
const validCard=card=>/^[0-9]{16}$/.test(card);

async function admin(){
 await ensureReady();
 const user=currentUser();
 if(!user?.uid.startsWith('admin_')||!isPaymentAdmin())throw Error('Әкімші қайта кіруі керек.');
 return user.uid;
}

export async function donationDetails(){
 await ensureReady();
 const result=(await getDocFromServer(donationRef())).data();
 return result?.enabled===true&&validCard(result.cardNumber)?result.cardNumber:null;
}

function donationSummary(result){
 return {enabled:result?.enabled===true,last4:validCard(result?.cardNumber)?result.cardNumber.slice(-4):''};
}

export async function donationSettings(){
 await admin();
 return donationSummary((await getDocFromServer(donationRef())).data());
}

export async function saveDonation({cardNumber,enabled}){
 const uid=await admin();
 const entered=String(cardNumber||'').replace(/[ -]/g,'');
 if(entered&&!validCard(entered))throw Error('Картаның 16 санын енгізіңіз.');
 const ref=donationRef();
 return runTransaction(db,async tx=>{
  const snapshot=await tx.get(ref);
  const saved=entered||snapshot.data()?.cardNumber||'';
  if(enabled&&!validCard(saved))throw Error('Қолдау бөлімін ашу үшін карта нөмірін енгізіңіз.');
  tx.set(ref,{enabled:enabled===true,cardNumber:saved,updatedAt:serverTimestamp(),updatedBy:uid});
  return donationSummary({enabled,cardNumber:saved});
 });
}

export async function lookupSubscriptionAccount(code){
 await admin();
 const uid=String(code||'').trim().toLowerCase();
 if(!validAccount(uid))throw Error('Оқушының профилінен алынған қолдау кодын енгізіңіз.');
 const marker=await getDocFromServer(doc(db,'inviteCodes',uid));
 if(!marker.exists())throw Error('Аккаунт табылмады. Оқушы алдымен Mini App-ты Telegram ішінде ашуы керек.');
 const snapshots=await getDocsFromServer(query(grantCollection(uid),orderBy('createdAt','desc'),limit(15)));
 return {uid,grants:snapshots.docs.map(row=>({id:row.id,...row.data()}))};
}

export async function grantSubscription({uid,id,tier,days,reason}){
 const grantedBy=await admin();
 reason=String(reason||'').trim();
 if(!validAccount(uid)||!/^[a-f0-9-]{36}$/.test(id)||!['plus','pro'].includes(tier)||
  !Number.isInteger(days)||days<1||days>90||!reason||reason.length>160){
  throw Error('Аккаунтты, жазылымды, 1–90 күн аралығындағы мерзімді және себепті тексеріңіз.');
 }
 const ref=doc(grantCollection(uid),id);
 await runTransaction(db,async tx=>{
  const prior=(await tx.get(ref)).data();
  if(prior){
   if(prior.tier!==tier||prior.days!==days||prior.reason!==reason||prior.grantedBy!==grantedBy)throw Error('Бұл әрекет коды қолданылған. Аккаунтты қайта тексеріңіз.');
   return;
  }
  tx.set(ref,{tier,days,reason,grantedBy,createdAt:serverTimestamp()});
 });
}

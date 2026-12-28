import {editBulletins} from './shared/news.js';
import {summarizeMetrics} from './shared/admin-metrics-model.js';

const authModule=()=>import('https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js');
const cloudModule=()=>import('./shared/cloud.js');

export async function hostedSession(credentials){
 const [cloud,auth]=await Promise.all([cloudModule(),authModule()]);
 await cloud.ready;
 if(credentials){
  const login=credentials.login.trim().toLowerCase();
  if(!['bekasyl','admin2'].includes(login))throw Error('Логин немесе пароль қате.');
  await auth.signInWithEmailAndPassword(cloud.auth,login+'@admin.talapker.invalid',credentials.password);
  await cloud.ensureReady();
 }
 if(!cloud.isPaymentAdmin()||!cloud.currentUser()?.uid.startsWith('admin_')){
  if(cloud.auth.currentUser)await auth.signOut(cloud.auth);
  if(credentials)throw Error('Әкімші рұқсаты қажет.');
  return null;
 }
 const user=cloud.currentUser(),tokenInfo=await auth.getIdTokenResult(user);
 return {login:user.uid.slice(6),end:(tokenInfo.claims.auth_time+4*3600)*1000,live:true,connection:await liveConnection(cloud,auth.signOut)};
}

export async function connectLive(){
 const response=await fetch('/auth/firebase',{method:'POST'});
 if(!response.ok)throw Error('Әкімші сессиясын растау мүмкін болмады.');
 const {token}=await response.json();
 const cloud=await cloudModule();
 const {signInWithCustomToken,signOut}=await authModule();
 await cloud.ready;
 await signInWithCustomToken(cloud.auth,token);
 await cloud.ensureReady();
 if(!cloud.isPaymentAdmin()){await signOut(cloud.auth);throw Error('Әкімші рұқсаты қажет.');}
 return liveConnection(cloud,signOut);
}

async function liveConnection(cloud,signOut){
 const {collection,getDocsFromServer,query,where,doc,runTransaction,serverTimestamp}=await import('https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js');
 const {fetchAdminMetrics,fetchTopicMetrics,fetchArenaQuality}=await import('./shared/admin-metrics-cloud.js');
 const coins=await import('./shared/coins.js');
 const support=await import('./shared/support-cloud.js');
 const rows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
 return {
  async promos(){return rows(await getDocsFromServer(collection(cloud.db,'promos')));},
  savePromo({id,percent,active},previous){
   const ref=doc(cloud.db,'promos',id);
   return runTransaction(cloud.db,async tx=>{
    const old=await tx.get(ref);
    if(!previous&&old.exists())throw Error('Бұл промокод бұрын қосылған.');
    if(previous&&(!old.exists()||!old.data().updatedAt.isEqual(previous.updatedAt)))throw Error('Код өзгерді. Тізімді жаңартыңыз.');
    tx.set(ref,{percent,active,updatedAt:serverTimestamp(),updatedBy:cloud.currentUser().uid});
   });
  },
  news(post,previous){
   const feed=doc(cloud.db,'untNews','feed'),hidden=doc(cloud.db,'untNews','hidden');
   return runTransaction(cloud.db,async tx=>{
    const [live,drafts]=await Promise.all([tx.get(feed),tx.get(hidden)]);
    const rows=[...(live.data()?.items||[]),...(drafts.data()?.items||[])];
    if(!post)return rows;
    const next=editBulletins(rows,post,previous);
    tx.set(feed,{items:next.filter(p=>!p.hidden),updatedAt:serverTimestamp()});
    tx.set(hidden,{items:next.filter(p=>p.hidden),updatedAt:serverTimestamp()});
   });
  },
  topics:fetchTopicMetrics,
  quality:fetchArenaQuality,
  donation:support.donationSettings,
  saveDonation:support.saveDonation,
  findAccount:support.lookupSubscriptionAccount,
  grantSubscription:support.grantSubscription,
  async load(days){
   const [report,payments,orders,prizes]=await Promise.all([fetchAdminMetrics(days),
    getDocsFromServer(query(collection(cloud.db,'payments'),where('status','in',['pending','submitted']))),
    getDocsFromServer(query(collection(cloud.db,'coinExchanges'),where('status','==','requested'))),
    getDocsFromServer(collection(cloud.db,'coinPrizes'))]);
   return {report:{...summarizeMetrics(report,report.range),limited:report.limited},payments:rows(payments),orders:rows(orders).filter(o=>o.kind==='physical'),prizes:rows(prizes)};
  },
  approve:cloud.approvePayment,reject:cloud.rejectPayment,resolve:coins.resolveExchange,save:coins.savePrize,logout:()=>signOut(cloud.auth)
 };
}

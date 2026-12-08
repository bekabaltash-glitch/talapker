import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as paymentModel from '../payment-model.js';
const FRIEND='tg_'+'b'.repeat(32),INVITER='tg_'+'a'.repeat(32);
import * as subscription from '../subscription.js';
import {profilePair,profileLocked} from '../profile-combinations.js';
let serial=0;
async function fixture({uid=FRIEND,claims={},initData='',fetchFailures=0,awaitReady=true,publicBrowser=false,currentTime=1793613600}={}){
 const records=new Map(),versions=new Map(),writes=[],auth={currentUser:initData||publicBrowser?null:{uid}},stats={fetches:0,exchanges:0},now={seconds:currentTime};let failCommitOnce=false;
 const put=(path,data)=>{records.set(path,structuredClone(data));versions.set(path,(versions.get(path)||0)+1);};
 const snap=(path,data=records.get(path))=>({id:path.split('/').at(-1),exists:()=>data!==undefined,data:()=>structuredClone(data)});
 const inMemoryPersistence={type:'NONE'};
 const sdk={initializeApp:()=>({}),inMemoryPersistence,initializeAuth:(_app,options)=>{
  assert.equal(options.persistence,inMemoryPersistence);
  return auth;
 },getFirestore:()=>({}),onAuthStateChanged:(_a,fn)=>{queueMicrotask(fn);return()=>{};},getIdToken:async()=> 'fixture-only-id-token',getIdTokenResult:async()=>({claims:{telegram:true,telegram_first_name:'Fixture',...claims}}),signInWithCustomToken:async()=>{stats.exchanges++;auth.currentUser={uid};},signOut:async()=>{auth.currentUser=null;},doc:(_db,...parts)=>parts.join('/'),collection:(_db,...parts)=>parts.join('/'),serverTimestamp:()=>now,getDoc:async path=>snap(path),setDoc:async(path,data)=>put(path,data),where:(field,operator,value)=>({field,operator,value}),limit:value=>({limit:value}),query:(path,...filters)=>({path,filters}),getDocs:async input=>{
  const {path,filters=[]}=typeof input==='string'?{path:input}:input;
  let docs=[...records.keys()].filter(p=>p.startsWith(path+'/')&&p.split('/').length===path.split('/').length+1).sort().map(p=>snap(p));
  for(const f of filters)if(f.field)docs=docs.filter(d=>f.operator==='in'?f.value.includes(d.data()[f.field]):d.data()[f.field]===f.value);else if(f.limit)docs=docs.slice(0,f.limit);
  return {docs};
 },runTransaction:async(_db,fn)=>{
  // Optimistic document versions exercise the same retry condition as Firestore.
  for(let attempt=0;attempt<100;attempt++){
   const reads=new Map(),pending=[];let writing=false;
   const value=await fn({get:async path=>{assert.equal(writing,false,'Transaction read after write');reads.set(path,versions.get(path)||0);return snap(path);},set:(path,data)=>{writing=true;pending.push([path,data]);},update:(path,data)=>{writing=true;assert.ok(records.has(path));pending.push([path,{...records.get(path),...data}]);}});
   if([...reads].some(([path,v])=>(versions.get(path)||0)!==v))continue;
   for(const [path,data]of pending){
    const old=records.get(path);
    const nameSetup=/^members\/[^/]+$/.test(path)&&old?.profileName===undefined&&typeof data.profileName==='string';
    if(old&&!nameSetup&&(/^members\/[^/]+$|^inviteCodes\/|\/rewards\/|\/redemptions\/|\/testStarts\/|\/subscriptionBonuses\//).test(path)){
     const error=new Error('immutable document update');error.code='permission-denied';throw error;
    }
    put(path,data);writes.push(path);
   }
   if(failCommitOnce&&pending.some(([path])=>path.includes('/redemptions/'))){failCommitOnce=false;const e=new Error('reply lost');e.code='unavailable';throw e;}
   return value;
  }
  throw new Error('Transaction retries exhausted');
 }};
 globalThis.__LAUNCH_SDK=sdk;globalThis.__SUBSCRIPTION=subscription;globalThis.__LAUNCH_PAYMENT=paymentModel;globalThis.__PROFILE_COMBINATIONS={profilePair,profileLocked};globalThis.window=initData?{Telegram:{WebApp:{initData}}}:{};
 globalThis.fetch=async url=>{if(String(url).endsWith('/api/subscription-access'))return {ok:true,json:async()=>({token:'subscription-fixture',day:Math.floor((Date.now()+18000000)/86400000),expiresAt:Date.now()+86400000})};stats.fetches++;return stats.fetches<=fetchFailures?{ok:false,status:503}:{ok:true,json:async()=>({token:'fixture-only-token'})};};
 const imports=`const {${Object.keys(sdk).join(',')}}=globalThis.__LAUNCH_SDK;const {PAYMENT_ADMIN_UID,PACKAGES,DUEL_TICKET_PACKAGES,duelTicketOffer,duelTicketIds,paymentCode,normalizeBankReference,purchasedCreditIds}=globalThis.__LAUNCH_PAYMENT;const {REFERRAL_PLUS_FRIENDS,subscriptionEntitlement}=globalThis.__SUBSCRIPTION;const {profilePair,profileLocked}=globalThis.__PROFILE_COMBINATIONS;const firebaseConfig={},telegramConfig={apiOrigin:'https://fixture.invalid'},telegramLink=()=>'';`;
 const source=imports+readFileSync(new URL('../cloud.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+`\n// launch fixture ${serial++}`;
 const cloud=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 if(awaitReady)await cloud.ready;
 return {cloud,records,auth,sdk,stats,now,put,writes,loseNextRedemptionReply:()=>{failCommitOnce=true;}};
}
test('an account can change combination once per Almaty month across parallel requests',async()=>{
 const f=await fixture({currentTime:Math.floor(Date.now()/1000)});
 const initial='mathematics_informatics',choices=['biology_chemistry','mathematics_physics'];
 const path='members/'+FRIEND+'/preferences/combination';
 assert.deepEqual(await f.cloud.profileSelection(initial),{id:initial,changedAt:null});
 assert.deepEqual(await f.cloud.profileSelection(initial,initial),{id:initial,changedAt:null});
 const states=await Promise.all(choices.map(choice=>f.cloud.profileSelection(initial,choice)));
 assert.equal(states[0].id,states[1].id);
 assert.equal(f.writes.filter(p=>p===path).length,2);
 f.put(path,{id:states[0].id,changedAt:{seconds:0}});
 assert.equal((await f.cloud.profileSelection(initial,initial)).id,initial);
});
test('the combination unlocks at midnight in Almaty on the first of the month',()=>{
 const changedAt=Date.parse('2026-12-15T07:00:00Z'),boundary=Date.parse('2026-12-31T19:00:00Z');
 assert.equal(profileLocked(changedAt,boundary-1),true);
 assert.equal(profileLocked(changedAt,boundary),false);
 assert.equal(profileLocked(null,boundary),false);
});
test('concurrent first entries create one immutable member, code and registration reward',async()=>{
 const f=await fixture({claims:{telegram_referrer:INVITER}});f.put('members/'+INVITER,{invitedBy:'',createdAt:f.now});f.put('inviteCodes/'+INVITER,{uid:INVITER,createdAt:f.now});
 await Promise.all(Array.from({length:10},()=>Promise.all([f.cloud.wallet(),f.cloud.claimReferral()])));
 assert.equal(f.records.get('members/'+FRIEND).invitedBy,INVITER);
 for(const path of ['members/'+FRIEND,'inviteCodes/'+FRIEND,'members/'+INVITER+'/rewards/'+FRIEND])assert.equal(f.writes.filter(p=>p===path).length,1,path);
});
test('transient initial Telegram login can retry through the cached ES module',async()=>{
 const f=await fixture({initData:'fixture-not-real',fetchFailures:1,awaitReady:false});await assert.rejects(f.cloud.ready,/қолжетімсіз/);assert.equal(f.cloud.currentUser(),null);
 await Promise.all([f.cloud.ensureReady(),f.cloud.ensureReady()]);assert.equal(f.stats.fetches,2);assert.equal(f.stats.exchanges,1);assert.equal(f.cloud.currentUser().uid,FRIEND);
});
test('the learner name is saved once across concurrent launches and preserves account data',async()=>{
 const f=await fixture(),path='members/'+FRIEND;
 assert.equal((await f.cloud.wallet()).profileName,null);
 const member=f.records.get(path);
 await assert.rejects(f.cloud.registerProfileName(FRIEND,' '),/әріптермен/);
 await assert.rejects(f.cloud.registerProfileName(FRIEND,'А'.repeat(41)),/40 таңба/);
 const names=await Promise.all([
  f.cloud.registerProfileName(FRIEND,'  Айсұлу  Әли  '),
  f.cloud.registerProfileName(FRIEND,'Айша')
 ]);
 assert.equal(names[0],names[1]);
 assert.equal((await f.cloud.wallet()).profileName,names[0]);
 assert.deepEqual(f.records.get(path),{...member,profileName:names[0]});
 assert.equal(await f.cloud.registerProfileName(FRIEND,'Жаңа ат'),names[0]);
});

test('one session retains its one credit through parallel retries and later rewards',async()=>{
 const f=await fixture(),id='same-session-12345678';await f.cloud.wallet();f.put('members/'+FRIEND+'/rewards/reward0',{friendUid:'reward0'});
 const results=await Promise.all(Array.from({length:12},()=>f.cloud.reserveTest(id)));
 assert.deepEqual(new Set(results),new Set(['welcome']));assert.equal(f.records.get('members/'+FRIEND+'/testStarts/'+id).creditId,'welcome');
 f.put('members/'+FRIEND+'/rewards/new-reward',{friendUid:'new-reward'});assert.equal(await f.cloud.reserveTest(id),'welcome');
 assert.equal([...f.records.keys()].filter(p=>p.includes('/redemptions/')).length,1);assert.equal((await f.cloud.wallet()).credits.length,2);
});
test('a committed start with a lost network reply recovers without requiring another credit',async()=>{
 const f=await fixture(),id='lost-response-session-123';await f.cloud.wallet();f.loseNextRedemptionReply();
 await assert.rejects(f.cloud.reserveTest(id),e=>e.code==='unavailable');assert.equal((await f.cloud.wallet()).credits.length,0);
 assert.equal(await f.cloud.reserveTest(id),'welcome');assert.equal([...f.records.keys()].filter(p=>p.includes('/redemptions/')).length,1);
});
test('legacy exhausted starts recover by their existing session ID',async()=>{
 const f=await fixture(),id='legacy-start-session-123';await f.cloud.wallet();f.put('members/'+FRIEND+'/redemptions/welcome',{sessionId:id,createdAt:f.now});
 assert.equal(await f.cloud.reserveTest(id),'welcome');assert.equal([...f.records.keys()].filter(p=>p.includes('/redemptions/')).length,1);await assert.rejects(f.cloud.reserveTest('short'),/идентификаторы/);
});
test('two different sessions consume distinct credits under contention',async()=>{
 const f=await fixture();await f.cloud.wallet();f.put('members/'+FRIEND+'/rewards/reward0',{friendUid:'reward0'});
 const results=await Promise.all([f.cloud.reserveTest('different-session-0001'),f.cloud.reserveTest('different-session-0002')]);assert.equal(new Set(results).size,2);assert.equal((await f.cloud.wallet()).credits.length,0);
});
test('admin sees a submitted request even after more than 100 pending requests',async()=>{
 const f=await fixture({uid:paymentModel.PAYMENT_ADMIN_UID});await f.cloud.wallet();
 for(let i=0;i<110;i++)f.put('payments/TP-A'+String(i).padStart(7,'0'),{uid:'other',status:'pending',createdAt:{seconds:i}});
 f.put('payments/TP-ZZZZZZZZ',{uid:'other',status:'submitted',createdAt:{seconds:999}});
 const state=await f.cloud.paymentState();assert.equal(state.queue.length,111);assert.equal(state.queue[0].id,'TP-ZZZZZZZZ');
});
test('payment history keeps the newest 50 plus an older active checkout',async()=>{
 const f=await fixture();await f.cloud.wallet();
 for(let i=0;i<70;i++)f.put('payments/TP-'+String(i).padStart(8,'0'),{uid:FRIEND,status:i===0?'pending':'approved',createdAt:{seconds:i}});
 f.put('members/'+FRIEND+'/checkout/current',{code:'TP-00000000'});
 const state=await f.cloud.paymentState();assert.equal(state.orders.length,51);assert.equal(state.orders[0].id,'TP-00000069');assert.ok(state.orders.some(p=>p.id==='TP-00000000'));assert.equal(state.orders.some(p=>p.id==='TP-00000001'),false);
});
test('claims never authorize a different Firebase identity until revalidated',async()=>{
 const f=await fixture({uid:paymentModel.PAYMENT_ADMIN_UID});assert.equal(f.cloud.isPaymentAdmin(),true);f.auth.currentUser={uid:FRIEND};assert.equal(f.cloud.currentUser(),null);assert.equal(f.cloud.isPaymentAdmin(),false);
 await f.cloud.ensureReady();assert.equal(f.cloud.currentUser().uid,FRIEND);assert.equal(f.cloud.isPaymentAdmin(),false);
});
test('new coin-only referrals never mint a legacy free full-test credit',async()=>{const f=await fixture();await f.cloud.wallet();f.put('members/'+FRIEND+'/rewards/new-friend',{friendUid:'new-friend',coinOnly:true});f.put('members/'+FRIEND+'/rewards/old-friend',{friendUid:'old-friend'});const wallet=await f.cloud.wallet();assert.deepEqual(wallet.credits,['welcome','old-friend']);assert.equal(wallet.rewards.length,2);});

function activatePlan(f){const at=Math.floor(Date.now()/1000)-100;f.put('members/'+FRIEND+'/purchases/TP-ABCDEFGH',{quantity:0,amountKzt:3000,createdAt:{seconds:at}});}
test('twelve simultaneous Plus starts grant exactly five and never spend package credits',async()=>{const f=await fixture();await f.cloud.wallet();activatePlan(f);f.put('members/'+FRIEND+'/purchases/TP-BCDEFGHJ',{quantity:5,amountKzt:800,createdAt:f.now});const results=await Promise.allSettled(Array.from({length:12},(_,i)=>f.cloud.reserveTest('subscription-session-'+String(i).padStart(4,'0'))));assert.equal(results.filter(r=>r.status==='fulfilled').length,5);assert.equal(results.filter(r=>r.status==='rejected').length,7);const w=await f.cloud.wallet();assert.equal(w.subscriptionRemaining,0);assert.equal(w.subscriptionUsed,5);assert.equal(w.credits.length,6);assert.equal(f.records.has('members/'+FRIEND+'/redemptions/welcome'),false);assert.equal(new Set(results.filter(r=>r.status==='fulfilled').map(r=>r.value)).size,5);});
test('same subscribed session and lost reply count once, including after expiry and midnight',async()=>{const f=await fixture();await f.cloud.wallet();activatePlan(f);const id='subscription-lost-reply-001';f.loseNextRedemptionReply();await assert.rejects(f.cloud.reserveTest(id),/reply lost/);const first=f.records.get('members/'+FRIEND+'/testStarts/'+id).creditId;assert.equal(await f.cloud.reserveTest(id),first);assert.equal((await f.cloud.wallet()).subscriptionUsed,1);const original=Date.now;Date.now=()=>original()+31*86400000;try{assert.equal(await f.cloud.reserveTest(id),first);assert.equal(f.records.size>0,true);}finally{Date.now=original;}});
test('new Almaty day resets quota without accumulating unused tests; renewals do not reset it mid-day',async()=>{const f=await fixture();await f.cloud.wallet();activatePlan(f);await f.cloud.reserveTest('subscription-today-session');f.put('members/'+FRIEND+'/purchases/TP-BCDEFGHJ',{quantity:0,amountKzt:3000,createdAt:{seconds:Math.floor(Date.now()/1000)}});assert.equal((await f.cloud.wallet()).subscriptionRemaining,4);const original=Date.now;Date.now=()=>original()+86400000;try{let w=await f.cloud.wallet();assert.equal(w.subscriptionRemaining,5);await f.cloud.reserveTest('subscription-tomorrow-session');w=await f.cloud.wallet();assert.equal(w.subscriptionRemaining,4);assert.equal([...f.records.keys()].filter(p=>p.includes('/subscriptionDays/')).length,2);}finally{Date.now=original;}});
test('failed subscription verification never consumes prepaid credits or a daily slot',async()=>{const f=await fixture();await f.cloud.wallet();activatePlan(f);const original=fetch;globalThis.fetch=async()=>({ok:false,json:async()=>({error:'SUBSCRIPTION_UNAVAILABLE'})});try{await assert.rejects(f.cloud.reserveTest('subscription-offline-session'),/растау мүмкін/);assert.equal([...f.records.keys()].filter(p=>p.includes('/redemptions/')).length,0);assert.equal((await f.cloud.wallet()).subscriptionRemaining,5);}finally{globalThis.fetch=original;}});

test('a fresh public browser page cannot reuse a Telegram account session',async()=>{
 const f=await fixture({uid:paymentModel.PAYMENT_ADMIN_UID,publicBrowser:true});
 assert.equal(f.cloud.currentUser(),null);
 assert.equal(f.cloud.isPaymentAdmin(),false);
 assert.equal(await f.cloud.wallet(),null);
 assert.deepEqual(await f.cloud.paymentState(),{settings:null,orders:[],queue:[],admin:false});
 assert.equal(f.stats.fetches,0);
});

test('upgrading from Plus to Pro continues the same daily counter and unlocks slots 6 through 10',async()=>{
 const f=await fixture();
 const base='members/'+FRIEND;
 const at=Math.floor(Date.now()/1000)-100;
 f.put(base+'/purchases/TP-ABCDEFGH',{quantity:0,amountKzt:3000,createdAt:{seconds:at}});
 const day=Math.floor((Date.now()+18000000)/86400000);
 f.put(base+'/subscriptionDays/'+day,{used:5});
 assert.equal((await f.cloud.wallet()).subscriptionRemaining,0);
 f.put(base+'/purchases/TP-BCDEFGHJ',{quantity:0,amountKzt:4900,createdAt:{seconds:at}});
 const priorFetch=globalThis.fetch;
 globalThis.fetch=async()=>({ok:true,json:async()=>({token:'subscription-fixture',day,tier:'pro',dailyLimit:10})});
 try{
  const active=await f.cloud.wallet();
  assert.equal(active.subscriptionTier,'pro');
  assert.equal(active.subscriptionRemaining,5);
  const completed=await Promise.allSettled(Array.from({length:12},(_,i)=>f.cloud.reserveTest('pro-session-upgrade-'+i)));
  assert.equal(completed.filter(result=>result.status==='fulfilled').length,5);
  assert.equal(f.records.get(base+'/subscriptionDays/'+day).used,10);
  assert.equal((await f.cloud.wallet()).subscriptionRemaining,0);
 }finally{globalThis.fetch=priorFetch;}
});

test('ten verified friends unlock Plus automatically once across simultaneous refreshes',async()=>{
 const at=Math.floor(Date.now()/1000)-1,f=await fixture({currentTime:at});
 const base='members/'+FRIEND,grant=base+'/subscriptionBonuses/referralPlus';
 const friend=i=>'tg_'+i.toString(16).padStart(32,'0');
 const register=i=>f.put(base+'/rewards/'+friend(i),{friendUid:friend(i),coinOnly:true});
 for(let i=0;i<9;i++)register(i);
 f.put(base+'/rewards/legacy-nontelegram',{friendUid:'legacy-nontelegram',coinOnly:true});
 const before=await f.cloud.wallet();
 assert.deepEqual(before.referralPlus,{registered:9,grantedAt:0});
 assert.equal(f.records.has(grant),false);
 register(9);
 const refreshed=await Promise.all(Array.from({length:6},()=>f.cloud.wallet()));
 assert.ok(refreshed.every(w=>w.subscriptionTier==='plus'&&w.subscriptionRemaining===5&&w.credits.length===1));
 assert.equal(refreshed[0].subscriptionExpiresAt,at*1000+30*86400000);
 assert.equal(f.writes.filter(path=>path===grant).length,1);
 assert.equal(f.records.get(grant).friendUids.length,10);
 register(10);
 assert.equal((await f.cloud.wallet()).referralPlus.grantedAt,at*1000);
 assert.equal(f.writes.filter(path=>path===grant).length,1);
});

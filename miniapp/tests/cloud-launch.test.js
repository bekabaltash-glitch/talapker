import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as paymentModel from '../payment-model.js';
const FRIEND='tg_'+'b'.repeat(32),INVITER='tg_'+'a'.repeat(32);
let serial=0;
async function fixture({uid=FRIEND,claims={},initData='',fetchFailures=0,awaitReady=true}={}){
 const records=new Map(),versions=new Map(),writes=[],auth={currentUser:initData?null:{uid}},stats={fetches:0,exchanges:0},now={seconds:1793613600};let failCommitOnce=false;
 const put=(path,data)=>{records.set(path,structuredClone(data));versions.set(path,(versions.get(path)||0)+1);};
 const snap=(path,data=records.get(path))=>({id:path.split('/').at(-1),exists:()=>data!==undefined,data:()=>structuredClone(data)});
 const sdk={initializeApp:()=>({}),getAuth:()=>auth,getFirestore:()=>({}),onAuthStateChanged:(_a,fn)=>{queueMicrotask(fn);return()=>{};},getIdTokenResult:async()=>({claims:{telegram:true,telegram_first_name:'Fixture',...claims}}),signInWithCustomToken:async()=>{stats.exchanges++;auth.currentUser={uid};},signOut:async()=>{auth.currentUser=null;},doc:(_db,...parts)=>parts.join('/'),collection:(_db,...parts)=>parts.join('/'),serverTimestamp:()=>now,getDoc:async path=>snap(path),setDoc:async(path,data)=>put(path,data),where:(field,operator,value)=>({field,operator,value}),limit:value=>({limit:value}),query:(path,...filters)=>({path,filters}),getDocs:async input=>{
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
   for(const [path,data]of pending){if(records.has(path)&&(/^members\/[^/]+$|^inviteCodes\/|\/rewards\/|\/redemptions\/|\/testStarts\//).test(path)){const e=new Error('immutable document update');e.code='permission-denied';throw e;}put(path,data);writes.push(path);}
   if(failCommitOnce&&pending.some(([path])=>path.includes('/redemptions/'))){failCommitOnce=false;const e=new Error('reply lost');e.code='unavailable';throw e;}
   return value;
  }
  throw new Error('Transaction retries exhausted');
 }};
 globalThis.__LAUNCH_SDK=sdk;globalThis.__LAUNCH_PAYMENT=paymentModel;globalThis.window=initData?{Telegram:{WebApp:{initData}}}:{};
 globalThis.fetch=async()=>{stats.fetches++;return stats.fetches<=fetchFailures?{ok:false,status:503}:{ok:true,json:async()=>({token:'fixture-only-token'})};};
 const imports=`const {${Object.keys(sdk).join(',')}}=globalThis.__LAUNCH_SDK;const {PAYMENT_ADMIN_UID,PACKAGES,paymentCode,normalizeBankReference,purchasedCreditIds}=globalThis.__LAUNCH_PAYMENT;const firebaseConfig={},telegramConfig={apiOrigin:'https://fixture.invalid'},telegramLink=()=>'';`;
 const source=imports+readFileSync(new URL('../cloud.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+`\n// launch fixture ${serial++}`;
 const cloud=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 if(awaitReady)await cloud.ready;
 return {cloud,records,auth,sdk,stats,now,put,writes,loseNextRedemptionReply:()=>{failCommitOnce=true;}};
}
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

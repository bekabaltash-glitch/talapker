import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as model from '../payment-model.js';
import * as subscription from '../subscription.js';
let serial=0;
async function fixture(uid='alice'){
 let cached=false;
 const records=new Map(),auth={currentUser:{uid}},now='2026-10-29T13:00:00Z';
 const snap=path=>({id:path.split('/').at(-1),exists:()=>records.has(path),data:()=>structuredClone(records.get(path))});
 const inMemoryPersistence={type:'NONE'};
 const sdk={initializeApp:()=>({}),inMemoryPersistence,initializeAuth:(_app,options)=>{
  assert.equal(options.persistence,inMemoryPersistence);
  return auth;
 },getFirestore:()=>({}),onAuthStateChanged:(_a,fn)=>{queueMicrotask(fn);return()=>{};},getIdToken:async()=> 'fixture-only-id-token',getIdTokenResult:async()=>({claims:{telegram:true,telegram_first_name:'Fixture'}}),signInWithCustomToken:async()=>{},signOut:async()=>{auth.currentUser=null;},doc:(_db,...parts)=>parts.join('/'),collection:(_db,...parts)=>parts.join('/'),getDoc:async path=>snap(path),setDoc:async(path,data)=>records.set(path,structuredClone(data)),serverTimestamp:()=>now,where:(field,operator,value)=>({field,operator,value}),limit:value=>({limit:value}),query:(path,...filters)=>({path,filters}),getDocs:async input=>{
  const {path,filters=[]}=typeof input==='string'?{path:input}:input;
  let values=[...records.keys()].filter(k=>k.startsWith(path+'/')&&k.split('/').length===path.split('/').length+1).map(k=>snap(k));
  for(const f of filters)if(f.field)values=values.filter(v=>f.operator==='in'?f.value.includes(v.data()[f.field]):v.data()[f.field]===f.value);else if(f.limit)values=values.slice(0,f.limit);
  return {docs:values,metadata:{fromCache:cached}};
 },runTransaction:async(_db,fn)=>{
  const writes=[];let writing=false;
  const result=await fn({get:async path=>{assert.equal(writing,false,'Firestore reads must precede writes');return snap(path);},set:(path,data)=>{writing=true;writes.push([path,data]);},update:(path,data)=>{writing=true;if(!records.has(path))throw new Error('Missing document');writes.push([path,{...records.get(path),...data}]);}});
  for(const [path,data]of writes)records.set(path,structuredClone(data));return result;
 }};
 globalThis.fetch=async()=>({ok:true,json:async()=>({token:'subscription-fixture',day:Math.floor((Date.now()+18000000)/86400000),expiresAt:Date.now()+86400000})});
 globalThis.__PAYMENT_SDK=sdk;globalThis.__SUBSCRIPTION=subscription;globalThis.__PAYMENT_MODEL=model;globalThis.window={};
 const imports=`const {${Object.keys(sdk).join(',')}}=globalThis.__PAYMENT_SDK;const {PAYMENT_ADMIN_UID,PACKAGES,DUEL_TICKET_PACKAGES,duelTicketOffer,duelTicketIds,paymentCode,normalizeBankReference,purchasedCreditIds}=globalThis.__PAYMENT_MODEL;const {REFERRAL_PLUS_FRIENDS,subscriptionEntitlement}=globalThis.__SUBSCRIPTION;const firebaseConfig={},telegramConfig={},telegramLink=()=>'';`;
 const source=imports+readFileSync(new URL('../cloud.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+`\n// fixture ${serial++}`;
 const cloud=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));await cloud.ready;
 records.set('members/alice',{invitedBy:'',createdAt:now});records.set('members/'+uid,{invitedBy:'',createdAt:now});records.set('settings/manualPayments',{enabled:true,cardNumber:'4242424242424242'});
 return {cloud,records,auth,now,setCached:()=>{cached=true;}};
}
function submitted(f,code='TP-ABCDEFGH'){f.records.set('payments/'+code,{uid:'alice',packageId:'twenty',quantity:20,amountKzt:2400,status:'submitted',createdAt:f.now});return code;}
test('creating a quote freezes the discounted amount and reuses an active request',async()=>{
 const f=await fixture(),first=await f.cloud.createPayment('five'),second=await f.cloud.createPayment('twenty');
 assert.equal(first.reused,false);assert.equal(second.reused,true);assert.equal(second.code,first.code);
 const order=f.records.get('payments/'+first.code);assert.equal(order.amountKzt,800);assert.equal(order.quantity,5);assert.equal(order.status,'pending');
 assert.equal(f.records.get('members/alice/checkout/current').code,first.code);
 await assert.rejects(f.cloud.createPayment('forged-package'),/Пакет/);
});
test('customer submission leaves purchases and the credit balance untouched',async()=>{
 const f=await fixture(),order=await f.cloud.createPayment('single');await f.cloud.changePayment(order.code,'submitted');await f.cloud.changePayment(order.code,'submitted');
 assert.equal(f.records.get('payments/'+order.code).status,'submitted');assert.equal([...f.records.keys()].some(k=>k.includes('/purchases/')),false);
 assert.deepEqual((await f.cloud.wallet()).credits,['welcome']);await assert.rejects(f.cloud.approvePayment(order.code,'BANK123456'),/әкімші/);
});
test('a confirmed five-ticket order adds five duel starts without changing test or subscription credit',async()=>{
 const f=await fixture(),{code}=await f.cloud.createPayment('duel5');
 const order=f.records.get('payments/'+code);
 assert.equal(order.quantity,0);
 assert.equal(order.amountKzt,200);
 await f.cloud.changePayment(code,'submitted');
 assert.equal((await f.cloud.paymentState()).duelTickets,0);
 f.auth.currentUser={uid:model.PAYMENT_ADMIN_UID};
 await f.cloud.approvePayment(code,'DUELBANK123');
 await f.cloud.approvePayment(code,'DUELBANK123');
 assert.equal(f.records.get('members/alice/purchases/'+code).packageId,'duel5');
 f.auth.currentUser={uid:'alice'};
 assert.equal((await f.cloud.paymentState()).duelTickets,5);
 const wallet=await f.cloud.wallet();
 assert.deepEqual(wallet.credits,['welcome']);
 assert.equal(wallet.reviewExpiresAt,0);
 f.records.set('members/alice/duelTicketUses/'+code+'_0',{duelId:'fixture',usedAt:f.now});
 assert.equal((await f.cloud.paymentState()).duelTickets,4);
});
test('owner approval atomically records the bank reference and all 20 test entitlements once',async()=>{
 const f=await fixture(model.PAYMENT_ADMIN_UID),code=submitted(f);await f.cloud.approvePayment(code,'bank-123 456');await f.cloud.approvePayment(code,'BANK123456');
 assert.equal(f.records.get('payments/'+code).status,'approved');assert.equal(f.records.get('bankTransfers/BANK123456').paymentCode,code);
 assert.equal(f.records.get('members/alice/purchases/'+code).quantity,20);
 assert.equal([...f.records.keys()].filter(k=>k.startsWith('bankTransfers/')).length,1);
 f.auth.currentUser={uid:'alice'};assert.equal((await f.cloud.wallet()).credits.length,21);
 f.records.set('members/alice/redemptions/welcome',{sessionId:'existing-welcome-session'});
 assert.equal(await f.cloud.reserveTest('first-paid-session-uuid'),code+'_0');assert.equal(await f.cloud.reserveTest('second-paid-session-uuid'),code+'_1');assert.equal((await f.cloud.wallet()).credits.length,18);
});
test('a reused bank transfer aborts the entire grant without partial credits',async()=>{
 const f=await fixture(model.PAYMENT_ADMIN_UID),code=submitted(f);f.records.set('bankTransfers/BANK123456',{paymentCode:'TP-BCDEFGHJ'});
 const before=JSON.stringify([...f.records]);await assert.rejects(f.cloud.approvePayment(code,'BANK123456'),/бұрын есептелген/);assert.equal(JSON.stringify([...f.records]),before);
});
test('closed requests cannot be approved or reopened by the customer',async()=>{
 const f=await fixture(),order=await f.cloud.createPayment('five');await f.cloud.changePayment(order.code,'canceled');await assert.rejects(f.cloud.changePayment(order.code,'submitted'),/күйі/);
 f.auth.currentUser={uid:model.PAYMENT_ADMIN_UID};await assert.rejects(f.cloud.approvePayment(order.code,'BANK123456'),/Жабылған/);assert.equal([...f.records.keys()].some(k=>k.includes('/purchases/')),false);
});
test('a disabled payment configuration prevents creating an order',async()=>{
 const f=await fixture();f.records.set('settings/manualPayments',{enabled:false});await assert.rejects(f.cloud.createPayment('single'),/қосылмаған/);assert.equal([...f.records.keys()].some(k=>k.startsWith('payments/')),false);
});

test('combined subscription costs 2990 KZT and grants review plus five daily tests',async()=>{
 const f=await fixture(),created=await f.cloud.createPayment('review30'),order=f.records.get('payments/'+created.code);
 assert.equal(order.quantity,0);assert.equal(order.amountKzt,2990);
 assert.equal((await f.cloud.wallet()).reviewExpiresAt,0);
 await f.cloud.changePayment(created.code,'submitted');assert.equal((await f.cloud.wallet()).reviewExpiresAt,0);
 f.auth.currentUser={uid:model.PAYMENT_ADMIN_UID};await f.cloud.approvePayment(created.code,'SUBBANK123');
 const path='members/alice/purchases/'+created.code,p=f.records.get(path);assert.equal(p.quantity,0);
 const at=Math.floor(Date.now()/1000)-10;f.records.set(path,{...p,createdAt:{seconds:at}});
 f.auth.currentUser={uid:'alice'};const wallet=await f.cloud.wallet();assert.equal(wallet.reviewExpiresAt,at*1000+30*86400000);assert.deepEqual(wallet.credits,['welcome']);assert.equal(wallet.subscriptionRemaining,5);
});
test('review time stacks early renewals, restarts late renewals, and rejects forged shapes',async()=>{
 const f=await fixture(),day=86400000,at=1700000000000;
 const p=(id,time,extra={})=>({id,quantity:0,amountKzt:3000,createdAt:{seconds:time/1000},...extra});
 const a=p('TP-ABCDEFGH',at),early=p('TP-BCDEFGHJ',at+10*day,{amountKzt:2990}),late=p('TP-CDEFGHJK',at+90*day);
 assert.equal(f.cloud.reviewExpiry([early,a,a]),at+60*day);
 assert.equal(f.cloud.reviewExpiry([a,early,late]),at+120*day);
 assert.equal(f.cloud.reviewExpiry([p('bad',at),p('TP-ABCDEFGH',at,{quantity:1}),p('TP-BCDEFGHJ',at,{amountKzt:200}),p('TP-CDEFGHJK',Date.now()+day)]),0);
});
test('cached purchase snapshots never unlock paid reviews',async()=>{
 const f=await fixture(),path='members/alice/purchases/TP-ABCDEFGH';f.records.set(path,{quantity:0,amountKzt:3000,createdAt:{seconds:Math.floor(Date.now()/1000)-1}});
 assert.ok((await f.cloud.wallet()).reviewExpiresAt>Date.now());
 f.setCached();const wallet=await f.cloud.wallet();assert.equal(wallet.reviewExpiresAt,0);assert.deepEqual(wallet.credits,['welcome']);
});
test('coin tests remain separate and seven-day subscription includes ten daily tests',async()=>{const f=await fixture(),id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',at=Math.floor(Date.now()/1000)-100;f.records.set('coinExchanges/'+id,{uid:'alice',kind:'test',status:'fulfilled',cost:100,createdAt:{seconds:at}});let wallet=await f.cloud.wallet();assert.deepEqual(wallet.credits,['welcome','coin_'+id]);f.records.set('members/alice/redemptions/welcome',{sessionId:'existing-welcome-123'});assert.equal(await f.cloud.reserveTest('coin-test-session-12345'),'coin_'+id);assert.equal((await f.cloud.wallet()).credits.length,0);f.records.set('coinExchanges/'+other,{uid:'alice',kind:'review7',status:'fulfilled',cost:250,createdAt:{seconds:at}});wallet=await f.cloud.wallet();assert.equal(wallet.reviewExpiresAt,at*1000+7*86400000);assert.equal(wallet.subscriptionRemaining,5);});

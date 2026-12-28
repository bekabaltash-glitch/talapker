import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as prizeModel from '../prize-model.js';
let serial=0;
const ADMIN='tg_b8bb23e5933312e135d9748161988d02',USER='tg_'+'a'.repeat(32);
async function fixture(){
 const records=new Map(),versions=new Map(),auth={currentUser:{uid:USER}};let loseReply=false;
 const put=(path,value)=>{records.set(path,structuredClone(value));versions.set(path,(versions.get(path)||0)+1);};
 const snap=path=>({id:path.split('/').at(-1),exists:()=>records.has(path),data:()=>structuredClone(records.get(path))});
 const sdk={doc:(_db,...parts)=>parts.join('/'),collection:(_db,...parts)=>parts.join('/'),where:(field,op,value)=>({field,op,value}),query:(path,...filters)=>({path,filters}),getDoc:async path=>snap(path),getDocs:async input=>{const {path,filters=[]}=typeof input==='string'?{path:input}:input;let docs=[...records.keys()].filter(p=>p.startsWith(path+'/')&&p.split('/').length===path.split('/').length+1).map(snap);for(const f of filters)docs=docs.filter(d=>f.op==='in'?f.value.includes(d.data()[f.field]):d.data()[f.field]===f.value);return {docs};},serverTimestamp:()=>({seconds:1794852000}),runTransaction:async(_db,fn)=>{
  for(let i=0;i<50;i++){const reads=new Map(),writes=[];let writing=false;const result=await fn({get:async path=>{assert.equal(writing,false,'all reads precede writes');reads.set(path,versions.get(path)||0);return snap(path);},set:(path,value)=>{writing=true;writes.push([path,value]);},update:(path,value)=>{writing=true;writes.push([path,{...records.get(path),...value}]);}});if([...reads].some(([p,v])=>(versions.get(p)||0)!==v))continue;for(const [p,v]of writes)put(p,v);if(loseReply&&writes.some(([p])=>p.startsWith('coinExchanges/'))){loseReply=false;throw new Error('reply lost');}return result;}throw new Error('retry exhausted');},getIdToken:async()=> 'fixture-token',signInWithCustomToken:async()=>{}};
 globalThis.__COINS_SDK=sdk;globalThis.__PRIZE_MODEL=prizeModel;globalThis.__COINS_AUTH=auth;
 const source=`const {${Object.keys(sdk).join(',')}}=globalThis.__COINS_SDK;const {BUILTIN_PRIZES,paidPrizeSubscription,prizeProgress,prizeMinimumDays,prizeReady,safePrizeUrl,deliveryAddress}=globalThis.__PRIZE_MODEL;const auth=globalThis.__COINS_AUTH,db={},currentUser=()=>auth.currentUser,ensureReady=async()=>{},isPaymentAdmin=()=>auth.currentUser?.uid==='${ADMIN}',telegramConfig={apiOrigin:'https://fixture.invalid'};`+readFileSync(new URL('../coins.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+'\n//'+serial++;
 const coins=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const wallet=(balance=100)=>put('members/'+USER+'/coins/wallet',{balance,earned:balance,spent:0,lastEventId:'fixture'});
 const subscription=(amountKzt=1000,owner=USER)=>put('members/'+owner+'/purchases/TP-ABCDEFGH',{paymentCode:'TP-ABCDEFGH',quantity:0,amountKzt,createdAt:{seconds:1600000000}});
 const progress=(active=60,elapsed=60)=>{
  put('members/'+USER,{createdAt:{seconds:Math.floor(Date.now()/1000)-elapsed*86400}});
  put('members/'+USER+'/growth/progress',{days:active});
 };
 return {coins,records,put,auth,wallet,subscription,progress,loseReply:()=>{loseReply=true;}};
}
const order1='11111111-1111-4111-8111-111111111111',order2='22222222-2222-4222-8222-222222222222';
const delivery={recipient:'Сынақ алушы',phone:'+77000000000',locality:'Алматы',address:'Сынақ көшесі, 1',postalCode:'050000'};
test('a physical exchange requires a Kazakhstan postal code before debiting tokens',async()=>{
 const f=await fixture(),path='coinExchanges/'+order1;
 f.wallet(100);f.subscription();f.progress();
 f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});
 for(const postalCode of ['', '12345', 'ABC1234']){
  await assert.rejects(f.coins.exchangePrize('book',order1,null,null,null,{...delivery,postalCode}),/Пошта индексін/);
  assert.equal(f.records.has(path),false);
  assert.equal(f.records.get('coinPrizes/book').stock,1);
  assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);
 }
 await f.coins.exchangePrize('book',order1,null,null,null,{...delivery,postalCode:'z11c9h6'});
 assert.equal(f.records.get(path).delivery.postalCode,'Z11C9H6');
});
test('parallel referral collection awards each verified friend exactly once',async()=>{const f=await fixture();f.put('members/'+USER+'/rewards/friend',{friendUid:'friend',coinOnly:true});await Promise.all(Array.from({length:8},()=>f.coins.claimReferralCoins()));assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,20);assert.equal([...f.records].filter(([p])=>p.includes('/coinEvents/')).length,1);});
test('digital exchange is atomic and retry after lost reply never spends twice',async()=>{const f=await fixture();f.wallet(50);f.loseReply();await assert.rejects(f.coins.exchangePrize('test',order1),/reply lost/);await f.coins.exchangePrize('test',order1);assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,0);assert.equal(f.records.get('coinExchanges/'+order1).status,'fulfilled');await assert.rejects(f.coins.exchangePrize('test',order2),/жеткіліксіз/);assert.equal(f.records.has('coinExchanges/'+order2),false);});
test('a confirmation from a different account cannot spend the current wallet',async()=>{
 const f=await fixture();f.wallet(300);
 await assert.rejects(f.coins.exchangePrize('test',order1,100,'',ADMIN),/Аккаунт өзгерді/);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,300);
 assert.equal(f.records.has('coinExchanges/'+order1),false);
});
test('competing exchanges cannot oversell the last prize or overdraw balance',async()=>{const f=await fixture();f.wallet(100);f.subscription();f.progress();f.put('coinPrizes/book',{title:'Кітап',description:'Оқу',cost:50,stock:1,active:true});const results=await Promise.allSettled([f.coins.exchangePrize('book',order1,null,null,null,delivery),f.coins.exchangePrize('book',order2,null,null,null,delivery)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.records.get('coinPrizes/book').stock,0);assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,50);assert.equal([...f.records].filter(([p])=>p.startsWith('coinExchanges/')).length,1);});
test('owner rejection refunds once, restores stock and preserves frozen price',async()=>{const f=await fixture();f.wallet(100);f.subscription();f.progress();f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});await f.coins.exchangePrize('book',order1,null,null,null,delivery);f.put('coinPrizes/book',{...f.records.get('coinPrizes/book'),cost:500});await assert.rejects(f.coins.resolveExchange(order1,'rejected','Жоқ'),/қолжетімсіз/);f.auth.currentUser={uid:ADMIN};await f.coins.resolveExchange(order1,'rejected','Қолда жоқ');await f.coins.resolveExchange(order1,'rejected','Қолда жоқ');assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);assert.equal(f.records.get('members/'+USER+'/coins/wallet').spent,0);assert.equal(f.records.get('coinPrizes/book').stock,1);assert.equal(f.records.get('members/'+USER+'/coinEvents/refund_'+order1).delta,50);await assert.rejects(f.coins.resolveExchange(order1,'fulfilled','Берілді'),/күйі/);});
test('fulfillment never recharges coins and invalid prize edits do not write',async()=>{const f=await fixture();f.wallet(100);f.subscription();f.progress();f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});await f.coins.exchangePrize('book',order1,null,null,null,delivery);await assert.rejects(f.coins.savePrize('new',{title:'Кітап',cost:10,stock:1}),/әкімші/);f.auth.currentUser={uid:ADMIN};await f.coins.resolveExchange(order1,'fulfilled','Оқушыға берілді');assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,50);await assert.rejects(f.coins.savePrize('new',{title:'Кітап',cost:0,stock:1,active:true}),/токен бағасын/);assert.equal(f.records.has('coinPrizes/new'),false);});

test('an admin can save a draft prize quantity before setting a token price',async()=>{
 const f=await fixture(),id='ray-ban-wayfarer-rb2140',path='coinPrizes/'+id;
 f.auth.currentUser={uid:ADMIN};
 await f.coins.savePrize(id,{title:'Ray-Ban Original Wayfarer',stock:4,cost:0,active:false},null);
 const draft=f.records.get(path);
 assert.equal(draft.stock,4);
 assert.equal(draft.cost,0);
 assert.equal(draft.active,false);
 await assert.rejects(f.coins.savePrize(id,{...draft,active:true},draft),/токен бағасын/);
 await f.coins.savePrize(id,{...draft,stock:3},draft);
 const restocked=f.records.get(path);
 await f.coins.savePrize(id,{...restocked,cost:1800,active:true},restocked);
 const active=f.records.get(path);
 assert.equal(active.stock,3);
 assert.equal(active.cost,1800);
 assert.equal(active.active,true);
 assert.equal(active.productRevision,draft.productRevision);
});
test('exam attestation retries cannot award again across different event days',async()=>{const f=await fixture();const attempt={id:'exam-session-id-123',mode:'full',questions:[{}],answers:{}};let event='exam_1';globalThis.fetch=async()=>({ok:true,json:async()=>({token:'fixture-only',eventId:event,coins:30})});await f.coins.claimExamCoins(attempt);event='exam_2';await f.coins.claimExamCoins(attempt);assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,30);assert.equal(f.records.get('members/'+USER+'/coinExamClaims/'+attempt.id).eventId,'exam_1');});

test('daily result points are replay-safe and do not retroactively multiply marathon rewards',async()=>{const f=await fixture(),d=Math.floor((Date.now()+18000000)/86400000);f.put('members/'+USER+'/dailyResults/'+d,{day:d,score:1,maximum:5,finishedAt:{seconds:Date.now()/1000}});f.put('members/'+USER+'/growth/progress',{days:7,lastDay:d});await Promise.all(Array.from({length:8},()=>f.coins.claimDailyPoints()));const w=f.records.get('members/'+USER+'/coins/wallet');assert.equal(w.balance,5);assert.equal(w.earned,5);assert.equal([...f.records.keys()].filter(p=>p.includes('/coinEvents/')).length,1);});

test('a changed physical prize price requires a new confirmation without spending or reserving stock',async()=>{const f=await fixture();f.wallet(100);f.put('coinPrizes/book',{title:'Book fixture',cost:70,stock:1,active:true});await assert.rejects(f.coins.exchangePrize('book',order1,50,null,null,delivery),/бағасы өзгерді/);assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);assert.equal(f.records.get('coinPrizes/book').stock,1);assert.equal(f.records.has('coinExchanges/'+order1),false);});

test('a physical prize requires an actual historical Plus or Pro receipt',async()=>{
 const f=await fixture();f.wallet(100);
 f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});
 f.put('coinExchanges/'+order2,{uid:USER,kind:'review7',status:'fulfilled',cost:250});
 f.put('members/'+USER+'/subscriptionBonuses/referralPlus',{createdAt:{seconds:Math.floor(Date.now()/1000)}});
 f.subscription(4900,'tg_'+'b'.repeat(32));
 f.subscription(200);
 assert.equal((await f.coins.coinState()).canRedeemPrizes,false);
 await assert.rejects(f.coins.exchangePrize('book',order1,null,null,null,delivery),/ақылы Plus немесе Pro/);
 assert.equal(f.records.get('coinPrizes/book').stock,1);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);
 f.subscription(2000);f.progress();
 assert.equal((await f.coins.coinState()).canRedeemPrizes,true);
 await f.coins.exchangePrize('book',order1,null,null,null,delivery);
 assert.equal(f.records.get('coinExchanges/'+order1).subscriptionPurchaseId,'TP-ABCDEFGH');
 assert.equal(f.records.get('coinPrizes/book').stock,0);
});

test('a replaced slot preserves pending refunds without adding the old item to the new stock',async()=>{
 const f=await fixture(),oldProduct={title:'Кітап',productUrl:'https://www.sulpak.kz/g/book',description:'Оқу кітабы',
  imageUrl:'https://example.com/book.jpg',cost:50,stock:1,active:true};
 f.wallet(100);f.subscription();f.progress();f.auth.currentUser={uid:ADMIN};
 await f.coins.savePrize('slot-1',oldProduct,null);
 const before=f.records.get('coinPrizes/slot-1');
 f.auth.currentUser={uid:USER};
 await f.coins.exchangePrize('slot-1',order1,50,before.productRevision,null,delivery);
 f.auth.currentUser={uid:ADMIN};
 const next={...oldProduct,title:'Ноутбук',imageUrl:'https://example.com/laptop.jpg',productUrl:'https://www.sulpak.kz/g/laptop',stock:2};
 await assert.rejects(f.coins.savePrize('slot-1',next,before),/саны өзгерді/);
 await f.coins.savePrize('slot-1',next,f.records.get('coinPrizes/slot-1'));
 const current=f.records.get('coinPrizes/slot-1');
 assert.notEqual(current.productRevision,before.productRevision);
 assert.equal(current.imageUrl,next.imageUrl);
 await f.coins.resolveExchange(order1,'rejected','Кітап таусылды');
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);
 assert.equal(f.records.get('coinPrizes/slot-1').stock,2);
 f.auth.currentUser={uid:USER};
 await assert.rejects(f.coins.exchangePrize('slot-1',order2,50,before.productRevision,null,delivery),/Сыйлық ауысты/);
});

test('a physical prize stays locked until both sixty-day conditions are met despite abundant tokens',async()=>{
 const f=await fixture();f.wallet(100000);f.subscription();f.progress(59,120);
 f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});
 await assert.rejects(f.coins.exchangePrize('book',order1,null,null,null,delivery),/60 күн/);
 f.progress(60,59);
 await assert.rejects(f.coins.exchangePrize('book',order1,null,null,null,delivery),/60 күн/);
 assert.equal(f.records.get('coinPrizes/book').stock,1);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100000);
 f.progress(60,60);
 assert.deepEqual((await f.coins.coinState()).prizeProgress,{active:60,elapsed:60,ready:true});
 await f.coins.exchangePrize('book',order1,null,null,null,delivery);
 assert.equal(f.records.get('coinPrizes/book').stock,0);
});

test('the sixty-day reward total and elapsed threshold match the prize policy',()=>{
 const day=86400000,created={toMillis:()=>5*day};
 assert.equal(prizeModel.PRIZE_BASE_TOKENS,720);
 assert.deepEqual(prizeModel.prizeProgress(created,60,65*day-1),{elapsed:59,active:60,ready:false});
 assert.deepEqual(prizeModel.prizeProgress(created,62,65*day),{elapsed:60,active:60,ready:true});
});

test('a physical checkout requires validated delivery and persists it in the same order',async()=>{
 const f=await fixture();f.wallet();f.subscription();f.progress();
 f.put('coinPrizes/book',{title:'Кітап',cost:50,stock:1,active:true});
 await assert.rejects(f.coins.exchangePrize('book',order1),/аты-жөнін/);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,100);
 assert.equal(f.records.get('coinPrizes/book').stock,1);
 f.loseReply();
 await assert.rejects(f.coins.exchangePrize('book',order1,50,null,USER,{...delivery,phone:'8 (700) 000 00 00'}),/reply lost/);
 await f.coins.exchangePrize('book',order1,50,null,USER,delivery);
 assert.deepEqual(f.records.get('coinExchanges/'+order1).delivery,delivery);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,50);
});

test('starter prize requires fourteen elapsed and active days before debiting tokens',async()=>{
 const f=await fixture(),id='casio-fx-82ms-2';
 f.wallet(450);f.subscription();
 f.put('coinPrizes/'+id,{title:'Casio',cost:450,stock:1,active:true});
 for(const [active,elapsed] of [[13,14],[14,13]]){
  f.progress(active,elapsed);
  await assert.rejects(f.coins.exchangePrize(id,order1,450,null,null,delivery),/14 күн/);
 }
 f.progress(14,14);
 await f.coins.exchangePrize(id,order1,450,null,null,delivery);
 assert.equal(f.records.get('coinPrizes/'+id).stock,0);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,0);
});

test('City discount applies to eligible stock only, while paying and refunding the actual order amount',async()=>{
 const f=await fixture(),prizeId='redmi-power-bank-10000';
 f.wallet(700);f.subscription();f.progress();
 f.put('coinPrizes/'+prizeId,{title:'Power',cost:700,stock:1,active:true});
 await assert.rejects(f.coins.exchangePrize(prizeId,order1,665,null,USER,delivery),/бағасы/);
 f.put('members/'+USER+'/city/state',{level:7});
 await f.coins.exchangePrize(prizeId,order1,665,null,USER,delivery);
 assert.equal(f.records.get('coinExchanges/'+order1).cost,665);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,35);
 assert.equal(f.records.get('coinPrizes/'+prizeId).cost,700);
 f.auth.currentUser={uid:ADMIN};
 await f.coins.resolveExchange(order1,'rejected','Сынақ');
 assert.equal(f.records.get('members/'+USER+'/coinEvents/refund_'+order1).delta,665);
 assert.equal(f.records.get('members/'+USER+'/coins/wallet').balance,700);
});

// Run from the repo root against a dedicated localhost Firestore emulator on 18274.
// Requires @firebase/rules-unit-testing 5 and firebase 12.5. Clears demo-talapker only.
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {writeBatch,doc,setDoc,getDoc,getDocs,collection,query,limit,orderBy,serverTimestamp,runTransaction,setLogLevel} from 'firebase/firestore';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
setLogLevel('silent');
const env=await initializeTestEnvironment({projectId:'demo-talapker',firestore:{host:'127.0.0.1',port:18274,rules:fs.readFileSync('miniapp/firestore.rules','utf8')}});
try{
 await env.clearFirestore();
 const uid='tg_'+'1'.repeat(32),user=env.authenticatedContext(uid,{telegram:true}).firestore();
 const guest=env.authenticatedContext('tg_'+'2'.repeat(32),{telegram:true}).firestore();
 const base='members/'+uid+'/',day=Math.floor((Date.now()+18000000)/86400000),week=Math.floor((day+3)/7);
 const seed=(data)=>env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const [key,obj] of Object.entries(data))await setDoc(doc(db,base+key),obj)});
 const model=await import(path.resolve('miniapp/city/model.js'));
 const sdk={...model,db:user,currentUser:()=>({uid}),trainingDay:()=>day,trainingWeek:()=>week,doc,getDoc,getDocs,collection,query,orderBy,limit,serverTimestamp,runTransaction};
 const source=fs.readFileSync('miniapp/city/cloud.js','utf8').replace(/^import .*$/gm,'').replaceAll('export async function','async function');
 const {syncCity,cityBoard,reserveLibrary,cityGuest}=Function(...Object.keys(sdk),source+';return {syncCity,cityBoard,reserveLibrary,cityGuest}')( ...Object.values(sdk));
 const city=doc(user,base+'city/state');
 let a=await syncCity(uid);
 assert.equal(a.level,0);
 await assertFails(setDoc(city,{...a,level:11}));
 await assertFails(getDoc(doc(guest,base+'city/state')));
 console.log('empty state OK');
 await seed({'growth/progress':{days:8,lastDay:day},['dailyResults/'+day]:{score:4},['quizResults/'+day]:{score:7},['studyRewardDays/'+day]:{total:2}});
 a=await syncCity(uid,true);
 assert.equal(a.level,10);
 assert.equal(a.points,14);
 assert.equal(a.paid,0);
 assert.deepEqual(await syncCity(uid),a);
 assert.equal((await cityBoard(uid))[0].points,14);
 assert.deepEqual(await cityGuest(uid,{week:String(week),alias:a.alias}),{alias:a.alias,points:14,level:10});
 await assertFails(getDoc(doc(guest,'cityHandles/'+a.alias)));
 await assertFails(getDocs(collection(guest,'cityWeeks/'+week+'/entries')));
 await assertFails(setDoc(doc(guest,'cityWeeks/'+week+'/entries/'+a.alias),{level:10,points:15}));
 await assertFails(setDoc(city,{...a,points:50}));
 await assertFails(setDoc(city,{...a,paid:2,bank:40}));
 await assertFails(setDoc(city,{...a,alias:crypto.randomUUID()}));
 console.log('leaderboard OK');
 await seed({['studyRewardDays/'+day]:{total:23}});
 const receipts=[];
 const collect=()=>syncCity(uid,false,(old,next,credited)=>receipts.push(credited));
 await Promise.all([collect(),collect()]);
 assert.equal(receipts.filter(n=>n===1).length,1);
 const wallet=doc(user,base+'coins/wallet');
 assert.equal((await getDoc(wallet)).data().balance,1);
 const next=await syncCity(uid);
 assert.equal(next.paid,1);
 await assertFails(setDoc(city,{...next,bank:0,paid:0}));
 await assertFails(setDoc(doc(user,base+'city/bank'),{paid:2}));
 await assertFails(setDoc(doc(user,base+'city/bank'),{paid:0}));
 await assertFails(setDoc(doc(user,base+'coinEvents/city_2'),{sourceId:'2',kind:'city',delta:1,createdAt:serverTimestamp()}));
 console.log('bank OK');
 const id=crypto.randomUUID();
 await reserveLibrary(uid,id);await reserveLibrary(uid,id);
 await assert.rejects(reserveLibrary(uid,crypto.randomUUID()));
 await seed({'':{createdAt:serverTimestamp()}});
 const credit='city_'+week;
 const redeem=async(creditId)=>{
 const batch=writeBatch(user),sessionId=crypto.randomUUID();
 batch.set(doc(user,base+'redemptions/'+creditId),{sessionId,createdAt:serverTimestamp()});
 batch.set(doc(user,base+'testStarts/'+sessionId),{creditId,createdAt:serverTimestamp()});
 return batch.commit();
 };
 await redeem(credit);await assertFails(redeem(credit));await assertFails(redeem('city_'+(week+1)));
 console.log('weekly credit and library OK');
 async function duel(used){
  const id=crypto.randomUUID();
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'challenges/'+id),{kind:'duel',hostUid:uid,guestUid:'friend',expiresAt:new Date(Date.now()+60000)}));
  const batch=writeBatch(user);
  batch.set(doc(user,'challenges/'+id+'/starts/'+uid),{nickname:'Test',startedAt:serverTimestamp()});
  batch.set(doc(user,base+'duelDays/'+day),{used,lastDuelId:id,updatedAt:serverTimestamp()});
  return batch.commit();
 }
 await duel(1);await duel(2);await assertFails(duel(3));
 console.log('duel OK');
 const prizeId='redmi-power-bank-10000',code='TP-ABCDEFGH';
 await seed({'':{createdAt:new Date(1600000000000)},'growth/progress':{days:30,lastDay:day},['purchases/'+code]:{paymentCode:code,quantity:0,amountKzt:1000},'coins/wallet':{balance:700,earned:700,spent:0}});
 await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'coinPrizes/'+prizeId),{title:'Power',cost:700,stock:1,active:true}));
 function buy(cost){
  const batch=writeBatch(user),id=crypto.randomUUID(),event='spend_'+id;
  batch.update(doc(user,'coinPrizes/'+prizeId),{stock:0,lastOrderId:id});
  batch.set(doc(user,base+'coinEvents/'+event),{kind:'spend',sourceId:id,delta:-cost,createdAt:serverTimestamp()});
  batch.set(wallet,{balance:700-cost,earned:700,spent:cost,lastEventId:event,updatedAt:serverTimestamp()});
  batch.set(doc(user,'coinExchanges/'+id),{uid,title:'Power',prizeId,cost,kind:'physical',status:'requested',createdAt:serverTimestamp(),subscriptionPurchaseId:code,
   delivery:{recipient:'Test',phone:'+77000000000',address:'Test 01',locality:'City',postalCode:'000000'}});
  return batch.commit();
 }
 await assertFails(buy(664));await buy(665);
 console.log('discount OK');
}finally{await env.cleanup()}

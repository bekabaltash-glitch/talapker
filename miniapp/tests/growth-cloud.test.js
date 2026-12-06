import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {duelTicketIds} from '../payment-model.js';
import {gameLimits} from '../game-limits.js';
import {trainingDay,trainingWeek} from '../growth-model.js';
let serial=0;const USER='tg_'+'a'.repeat(32),OTHER='tg_'+'b'.repeat(32),THIRD='tg_'+'c'.repeat(32),ROOM='11111111-1111-4111-8111-111111111111',GROUP='22222222-2222-4222-8222-222222222222';
async function fixture(tier='free',serverOffsetMs=0){
 const records=new Map(),versions=new Map(),auth={currentUser:{uid:USER}},reads=[];let loseReply=false;
 const put=(p,v)=>{records.set(p,structuredClone(v));versions.set(p,(versions.get(p)||0)+1);},snap=p=>({id:p.split('/').at(-1),exists:()=>records.has(p),data:()=>structuredClone(records.get(p))});
 const sdk={doc:(_db,...p)=>p.join('/'),collection:(_db,...p)=>p.join('/'),query:(path,...filters)=>({path,filters}),where:(field,op,value)=>({field,op,value}),Timestamp:{fromMillis:value=>({seconds:value/1000})},serverTimestamp:()=>({seconds:(Date.now()+serverOffsetMs)/1000}),getDoc:async p=>snap(p),getDocs:async input=>{const path=typeof input==='string'?input:input.path;reads.push(path);return {docs:[...records.keys()].filter(p=>p.startsWith(path+'/')&&p.split('/').length===path.split('/').length+1).map(snap)};},runTransaction:async(_db,fn)=>{for(let i=0;i<50;i++){const rs=new Map(),ws=[];let writing=false;const result=await fn({get:async p=>{assert.equal(writing,false);rs.set(p,versions.get(p)||0);return snap(p);},set:(p,v)=>{writing=true;ws.push([p,v]);},update:(p,v)=>{writing=true;ws.push([p,{...records.get(p),...v}]);},delete:p=>{writing=true;ws.push([p,undefined]);}});if([...rs].some(([p,v])=>(versions.get(p)||0)!==v))continue;for(const [p,v]of ws){if(v===undefined){records.delete(p);versions.set(p,(versions.get(p)||0)+1);}else put(p,v);}if(loseReply&&ws.length){loseReply=false;throw new Error('reply lost');}return result;}throw new Error('too many retries');},getIdToken:async()=> 'fixture-only',signInWithCustomToken:async()=>{}};
 const availableDuelTickets=async uid=>{
  const prefix='members/'+uid;
  const purchases=[...records].filter(([path])=>path.startsWith(prefix+'/purchases/'))
   .map(([path,data])=>({id:path.split('/').at(-1),...data}));
  return duelTicketIds(purchases).filter(id=>!records.has(prefix+'/duelTicketUses/'+id));
 };
 globalThis.__TRAINING_SDK=sdk;globalThis.__TRAINING_AUTH=auth;globalThis.__TRAINING_MODEL={trainingDay,trainingWeek,gameLimits,tier,availableDuelTickets};
 const source=`const {${Object.keys(sdk).join(',')}}=globalThis.__TRAINING_SDK;const auth=globalThis.__TRAINING_AUTH,db={},currentUser=()=>auth.currentUser,ensureReady=async()=>{},telegramConfig={apiOrigin:'https://fixture.invalid'}, {trainingDay,trainingWeek,gameLimits,tier,availableDuelTickets}=globalThis.__TRAINING_MODEL;const verifiedGamePlan=async()=>({tier,day:trainingDay()});`+readFileSync(new URL('../growth.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+'\n//'+serial++;
 const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 return {api,records,put,auth,reads,loseReply:()=>{loseReply=true;}};
}
const qs=n=>Array.from({length:n},(_,i)=>({id:'q'+i,subject:'mathematics'}));
test('only one competing friend can claim a duel slot and reply-loss retry does not duplicate it',async()=>{const f=await fixture();await f.api.createDuel(ROOM,qs(10),'Host');f.auth.currentUser={uid:OTHER};f.loseReply();await assert.rejects(f.api.joinDuel(ROOM,'Friend'),/reply lost/);await f.api.joinDuel(ROOM,'Friend');assert.equal(f.records.get('challenges/'+ROOM).guestUid,OTHER);f.auth.currentUser={uid:THIRD};await assert.rejects(f.api.joinDuel(ROOM,'Third'),/басқа дос/);assert.equal([...f.records.keys()].filter(p=>p.includes('/players/')).length,2);});
test('a shared test resumes the same server timer and cannot restart after final result',async()=>{const f=await fixture('free',1500);await f.api.createDuel(ROOM,qs(10),'Host');const a=await f.api.startChallenge(ROOM,'Host'),b=await f.api.startChallenge(ROOM,'Changed');assert.equal(a.startedAt,b.startedAt);assert.equal(f.records.get('challenges/'+ROOM+'/starts/'+USER).nickname,'Host');f.put('challenges/'+ROOM+'/results/'+USER,{score:0});await assert.rejects(f.api.startChallenge(ROOM,'Host'),/аяқтап/);});
test('duel summary never queries sealed rival results before both are complete',async()=>{const f=await fixture();await f.api.createDuel(ROOM,qs(10),'Host');const path='challenges/'+ROOM;f.put(path,{...f.records.get(path),guestUid:OTHER,doneUids:[USER]});let r=await f.api.challenge(ROOM);assert.equal(r.complete,false);assert.ok(!f.reads.includes(path+'/results'));f.put(path,{...f.records.get(path),doneUids:[USER,OTHER]});r=await f.api.challenge(ROOM);assert.equal(r.complete,true);assert.ok(f.reads.includes(path+'/results'));});
test('personal start preserves original questions across retries and completed days cannot restart',async()=>{const f=await fixture(),day=trainingDay();const a=await f.api.startPersonal(qs(5),day),b=await f.api.startPersonal(qs(5).reverse(),day);assert.deepEqual(a.questionIds,b.questionIds);f.put('members/'+USER+'/dailyResults/'+day,{score:1});await assert.rejects(f.api.startPersonal(qs(5),day),/аяқталған/);});
test('parallel seventh-day submissions mint daily five and marathon thirty once and a gap keeps prior progress',async()=>{const f=await fixture(),day=trainingDay(),path='members/'+USER;f.put(path+'/growth/progress',{days:6,lastDay:day-3});const questions=qs(5);f.put(path+'/dailyStarts/'+day,{questionIds:questions.map(q=>q.id)});const prior=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({token:'fixture',score:4,maximum:5,seconds:60,day}));try{await Promise.all(Array.from({length:8},()=>f.api.submitTraining({mode:'personal',trainingOwner:USER,trainingId:String(day),questions,answers:Object.fromEntries(questions.map(q=>[q.id,['A']]))})));assert.equal(f.records.get(path+'/growth/progress').days,7);assert.equal(f.records.get(path+'/coins/wallet').balance,35);assert.equal(f.records.get(path+'/coins/wallet').earned,35);assert.equal([...f.records.keys()].filter(p=>p.includes('/coinEvents/')).length,1);assert.deepEqual(f.records.get(path+'/dailyAnswers/'+day).answers,['A','A','A','A','A']);}finally{globalThis.fetch=prior;}});
test('only group owner assigns common questions and group creation retries preserve membership',async()=>{const f=await fixture();await f.api.createGroup(GROUP,'11 A','Host');await f.api.createGroup(GROUP,'Changed','Other');assert.equal(f.records.get('studyGroups/'+GROUP).title,'11 A');await f.api.assignTest(GROUP,ROOM,'Апта тесті',qs(10));assert.equal(f.records.get('challenges/'+ROOM).groupId,GROUP);f.auth.currentUser={uid:OTHER};await assert.rejects(f.api.assignTest(GROUP,'another','Тест',qs(10)),/топ иесі/);});

test('leaving removes only own membership and list entry while retaining prior common results',async()=>{const f=await fixture();await f.api.createGroup(GROUP,'11 A','Host');await assert.rejects(f.api.leaveGroup(GROUP),/Топ иесі/);f.auth.currentUser={uid:OTHER};await f.api.joinGroup(GROUP,'Friend');f.put('challenges/'+ROOM+'/results/'+OTHER,{score:4});await f.api.leaveGroup(GROUP);assert.equal(f.records.has('studyGroups/'+GROUP+'/members/'+OTHER),false);assert.equal(f.records.has('members/'+OTHER+'/growthGroups/'+GROUP),false);assert.equal(f.records.has('studyGroups/'+GROUP+'/members/'+USER),true);assert.equal(f.records.has('challenges/'+ROOM+'/results/'+OTHER),true);});

test('each plan counts only unique duel starts and can resume the same duel at the cap',async()=>{
 for(const [tier,limit] of [['free',1],['plus',5],['pro',10]]){
  const f=await fixture(tier);
  const rooms=Array.from({length:limit+2},(_,i)=>'11111111-1111-4111-8111-'+String(i+1).padStart(12,'0'));
  await Promise.all(rooms.map(id=>f.api.createDuel(id,qs(10),'Player')));
  const starts=await Promise.allSettled(rooms.map(id=>f.api.startChallenge(id,'Player')));
  assert.equal(starts.filter(result=>result.status==='fulfilled').length,limit);
  const chosen=rooms[starts.findIndex(result=>result.status==='fulfilled')];
  const when=await f.api.startChallenge(chosen,'Player');
  assert.equal(when.startedAt,f.records.get('challenges/'+chosen+'/starts/'+USER).startedAt.seconds*1000);
  assert.equal((await f.api.dashboard()).duelUsed,limit);
 }
});

test('the free slot is spent first and simultaneous extra duels cannot share a purchased ticket',async()=>{
 const f=await fixture(),prefix='members/'+USER,ticket='TP-ABCDEFGH_0';
 const rooms=[ROOM,GROUP,'33333333-3333-4333-8333-333333333333'];
 f.put(prefix+'/purchases/TP-ABCDEFGH',{packageId:'duel1',quantity:0,amountKzt:50});
 await Promise.all(rooms.map(id=>f.api.createDuel(id,qs(10),'Player')));
 await f.api.startChallenge(ROOM,'Player');
 assert.equal((await f.api.dashboard()).duelTickets,1);
 const results=await Promise.allSettled(rooms.slice(1).map(id=>f.api.startChallenge(id,'Player')));
 assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
 assert.equal(results.find(result=>result.status==='rejected').reason.code,'duel-ticket-required');
 const usedOn=rooms[1+results.findIndex(result=>result.status==='fulfilled')];
 assert.equal(f.records.get(prefix+'/duelTicketUses/'+ticket).duelId,usedOn);
 const {startedAt}=await f.api.startChallenge(usedOn,'Player');
 assert.equal(startedAt,f.records.get('challenges/'+usedOn+'/starts/'+USER).startedAt.seconds*1000);
 const dashboard=await f.api.dashboard();
 assert.equal(dashboard.duelUsed,1);
 assert.equal(dashboard.duelTickets,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
import {readFileSync} from 'node:fs';
import {quizSlots,arenaLevels} from './quiz-tasks.js';
import {makeQuiz,makeJourneyQuiz,makeCompetitionQuiz,quizHash,quizCanonical,sealQuiz,openQuiz,scoreQuiz} from './quiz.js';
import {ARENA_QUIZZES,ARENA_SUBJECTS,arenaSubject} from '../../miniapp/arena-journey.js';
import {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS} from '../../miniapp/arena-topics.js';
import {gameLimits} from '../../miniapp/game-limits.js';
import {competitionBoard} from '../../miniapp/competition-model.js';
const project='talapker-mini-20261028',uid='tg_'+'a'.repeat(32),other='tg_'+'b'.repeat(32);
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const secret='-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await crypto.subtle.exportKey('pkcs8',key.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----';
const env={FIREBASE_SIGNER_JSON:JSON.stringify({project_id:project,client_email:'fixture@'+project+'.iam.gserviceaccount.com',private_key:secret})};
const encode=v=>v===null?{nullValue:null}:Array.isArray(v)?{arrayValue:{values:v.map(encode)}}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}}:typeof v==='number'?{integerValue:String(v)}:{stringValue:String(v)};
function fixture(tier='free',expired=false,legacy){let now=Date.parse('2026-11-20T08:00:00Z'),identity=uid,badLogin=false,reads=0;const records=new Map();return {records,get now(){return now;},advance:n=>now+=n,identity:v=>identity=v,badLogin:()=>badLogin=true,get reads(){return reads;},async request(path,body={}){const originalFetch=fetch,originalNow=Date.now;Date.now=()=>now;const idToken='e30.'+Buffer.from(JSON.stringify({user_id:identity,aud:project,telegram:true,telegram_id:'123',telegram_first_name:'Fixture',plan_tier:tier,plan_until:now+(expired?-1000:60000),plan_day:Math.floor((now+18000000)/86400000)})).toString('base64url')+'.fixture';globalThis.fetch=async(url,init)=>{if(url==='https://talapker-telegram-api.jorahamyaibella1.chatgpt.site/api/quiz-finish')return legacy.response(init,idToken);if(String(url).includes('accounts:lookup'))return new Response(JSON.stringify({users:[{localId:identity}]}),{status:badLogin?400:200});reads++;assert.equal(init.headers.Authorization,'Bearer '+idToken);const id=String(url).split('/').slice(-2).join('/'),value=records.get(id);return value?new Response(JSON.stringify({fields:encode(value).mapValue.fields})):new Response('{}',{status:404});};try{const r=await worker.fetch(new Request('https://fixture.invalid/api/'+path,{method:'POST',headers:{Origin:'https://'+project+'.web.app','Content-Type':'application/json'},body:JSON.stringify({idToken,...body})}),{...env,LEGACY_QUIZ_FALLBACK_UNTIL:legacy?.cutoff});return {status:r.status,data:await r.json()};}finally{Date.now=originalNow;globalThis.fetch=originalFetch;}}};}
async function begun(f){const r=await f.request('quiz-start');assert.equal(r.status,200);f.records.set('quizStarts/'+r.data.day,{questions:r.data.questions,payload:r.data.payload,issuedAt:r.data.issuedAt});const sealed=await openQuiz(secret,uid,r.data.payload);return {start:r.data,correct:sealed.a};}
test('all Arena families match independently solved examples and every supported variant has one key',()=>{
 const examples=[
  [3,10,2700,4200],[3500,20,310,10],[60,500,15,150],[14,16,27,70],
  [10,25,10,25],[40,12,120,'7/12'],[1030,10,150,6],[34,72,7,36],
  [40,50,50,64],[350,6,200,800]
 ];
 const guest=JSON.parse(readFileSync(new URL('../../miniapp/quiz-data/guest.json',import.meta.url)));
 const unique=new Set();
 for(const [index,slot] of quizSlots.entries()){
  assert.deepEqual(slot.map(task=>task(5)[1][0]),examples[index]);
  assert.deepEqual(guest[index],slot.flatMap((task,i)=>[2,3,4].map(k=>[...task(k),arenaLevels[index][i]])));
  for(const task of slot)for(let k=2;k<=16;k++){
   const [text,options]=task(k);
   assert.ok(!unique.has(text),text);
   unique.add(text);
   const numeric=options.map(option=>{
    const [a,b=1]=String(option).split('/').map(Number);
    return a/b;
   });
   assert.equal(new Set(numeric).size,4,text);
   assert.ok(numeric.every(Number.isFinite),text);
   if(options.some(option=>String(option).includes('/')))assert.ok(numeric.every(n=>n>=0&&n<=1),text);
  }
 }
 assert.equal(unique.size,600);
 for(const sample of [0,.25,.5,.75,.9999]){
  const quiz=makeQuiz(()=>sample);
  assert.equal(quiz.questions.length,10);
  for(const [index,q] of quiz.questions.entries()){
   const task=quizSlots[index][Math.floor(sample*4)];
   const [text,options]=task(5+Math.floor(sample*12));
   assert.equal(q.text,text);
   assert.equal(q.options.find(o=>o.id===quiz.answers[index]).text,String(options[0]));
  }
 }
});
test('seals are bound to the user and cannot be edited; question hash is canonical across map-key order',async()=>{const q=makeQuiz(),hash=await quizHash(q.questions),payload=await sealQuiz(secret,uid,{a:q.answers,h:hash,d:1,t:100});assert.equal((await openQuiz(secret,uid,payload)).h,hash);await assert.rejects(openQuiz(secret,other,payload));await assert.rejects(openQuiz(secret,uid,payload.slice(0,-3)+'abc'));assert.equal(await quizHash(q.questions.map(x=>({options:x.options.map(o=>({text:o.text,id:o.id})),text:x.text,id:x.id}))),hash);assert.notEqual(quizCanonical(q.questions),quizCanonical(q.questions.map((x,i)=>({...x,text:i?'same':x.text}))));});
test('public quiz start includes no answer key and signs only the exact sealed start',async()=>{const f=fixture(),{start}=await begun(f);assert.equal(start.questions.length,10);assert.equal(start.answers,undefined);assert.ok(start.questions.every(q=>!('correctAnswers'in q)&&!('answer'in q)));const claims=JSON.parse(Buffer.from(start.token.split('.')[1],'base64url')).claims;assert.equal(claims.quiz_payload,start.payload);assert.equal(claims.quiz_day,start.day);assert.equal(claims.quiz_issued,start.issuedAt);assert.ok(Buffer.byteLength(JSON.stringify(claims))<1000);assert.equal((await f.request('quiz-start')).data.existingStart,true);});
test('score oracle is closed: answers must first be immutable, and request-body changes never alter scoring',async()=>{const f=fixture(),{start,correct}=await begun(f);f.advance(20000);let r=await f.request('quiz-finish',{answers:correct});assert.equal(r.data.error,'QUIZ_ANSWERS_REQUIRED');assert.equal(r.data.token,undefined);const wrong=correct.map(a=>'ABCD'[('ABCD'.indexOf(a)+1)%4]);f.records.set('quizAnswers/'+start.day,{answers:wrong});r=await f.request('quiz-finish',{answers:correct,score:10,coins:9999});assert.equal(r.data.score,0);assert.equal(r.data.coins,0);assert.equal((await f.request('quiz-finish',{answers:correct})).data.score,0);});
test('one valid quiz signs the exact three-token result; completed result is replay-safe',async()=>{const f=fixture(),{start,correct}=await begun(f);f.records.set('quizAnswers/'+start.day,{answers:correct});f.advance(30000);const r=await f.request('quiz-finish');assert.equal(r.status,200);assert.equal(r.data.score,10);assert.equal(r.data.coins,3);const claims=JSON.parse(Buffer.from(r.data.token.split('.')[1],'base64url')).claims;assert.equal(claims.quiz_coins,3);assert.equal(claims.quiz_score,10);f.records.set('quizResults/'+start.day,{score:10,coins:3,seconds:30});const retry=await f.request('quiz-finish');assert.equal(retry.data.existing,true);assert.equal(retry.data.token,undefined);});
test('edited questions, another identity, invalid login and expired games cannot earn points',async()=>{let f=fixture(),q=await begun(f);f.records.set('quizAnswers/'+q.start.day,{answers:q.correct});f.records.get('quizStarts/'+q.start.day).questions[0].text+=' edited';f.advance(20000);assert.equal((await f.request('quiz-finish')).data.error,'INVALID_QUIZ');f=fixture();q=await begun(f);f.records.set('quizAnswers/'+q.start.day,{answers:q.correct});f.identity(other);f.advance(20000);assert.equal((await f.request('quiz-finish')).data.error,'INVALID_QUIZ');f=fixture();f.badLogin();assert.equal((await f.request('quiz-start')).status,401);assert.equal(f.reads,0);f=fixture();q=await begun(f);f.records.set('quizAnswers/'+q.start.day,{answers:q.correct});assert.equal((await f.request('quiz-finish')).data.error,'QUIZ_TOO_FAST');f.advance(360001);assert.equal((await f.request('quiz-finish')).data.error,'QUIZ_EXPIRED');});
test('a quiz started under the old signing key can finish only during the cutover window',async()=>{
 let requests=0;
 const legacy={response(init,idToken){
  requests++;
  assert.deepEqual(JSON.parse(init.body),{idToken,slot:1});
  return Response.json({score:8,maximum:10,coins:5,token:'old-server-result'});
 }};
 const f=fixture('free',false,legacy),{start,correct}=await begun(f);
 const attempt=f.records.get('quizStarts/'+start.day);
 attempt.payload=await sealQuiz('previous-key',uid,{a:correct,h:await quizHash(start.questions),d:start.day,t:f.now});
 f.records.set('quizAnswers/'+start.day,{answers:correct});
 f.advance(20000);
 legacy.cutoff=f.now+60000;
 assert.equal((await f.request('quiz-finish')).data.token,'old-server-result');
 f.advance(60001);
 assert.equal((await f.request('quiz-finish')).data.error,'INVALID_QUIZ');
 assert.equal(requests,1);
});
test('quiz threshold is deterministic, never a paid or chance-based reward',()=>{const key=Array(10).fill('A');assert.equal(scoreQuiz(key,[...Array(6).fill('A'),...Array(4).fill(null)]).coins,1);assert.equal(scoreQuiz(key,[...Array(5).fill('A'),...Array(5).fill('B')]).coins,0);assert.throws(()=>scoreQuiz(key,['A']));assert.throws(()=>scoreQuiz(key,Array(10).fill('Z')));});

test('current subscription authorizes the extra slots and only slot one can earn tokens',async()=>{
 assert.equal((await fixture().request('quiz-start',{slot:2,tier:'pro'})).data.error,'QUIZ_LIMIT');
 assert.equal((await fixture('pro',true).request('quiz-start',{slot:2})).data.error,'QUIZ_LIMIT');
 const plus=fixture('plus');
 assert.equal((await plus.request('quiz-start',{slot:3})).status,200);
 assert.equal((await plus.request('quiz-start',{slot:4})).data.error,'QUIZ_LIMIT');
 const pro=fixture('pro'),open=await pro.request('quiz-start',{slot:5});
 assert.equal(open.status,200);
 const id=open.data.day+'_5',seal=await openQuiz(secret,uid,open.data.payload);
 pro.records.set('quizStarts/'+id,{questions:open.data.questions,payload:open.data.payload,issuedAt:open.data.issuedAt});
 pro.records.set('quizAnswers/'+id,{answers:seal.a});
 pro.advance(20000);
 const finish=await pro.request('quiz-finish',{slot:5});
 assert.equal(finish.status,200);
 assert.equal(finish.data.score,10);
 assert.equal(finish.data.coins,0);
 assert.equal((await pro.request('quiz-start',{slot:6})).status,400);
});

test('each selected level covers all ten slots with matching server keys',async()=>{
 for(const level of [1,2,3]){
  const {status,data}=await fixture().request('quiz-start',{level});
  assert.equal(status,200);
  const sealed=await openQuiz(secret,uid,data.payload);
  assert.equal(data.questions.length,10);
  for(const [round,q] of data.questions.entries()){
   assert.equal(q.id,`l${level}-q${round}`);
   const pool=quizSlots[round].filter((_,i)=>arenaLevels[round][i]===level);
   const tasks=pool.flatMap(task=>Array.from({length:12},(_,i)=>task(i+5)));
   const found=tasks.find(([text])=>text===q.text);
   assert.ok(found);
   assert.equal(q.options.find(o=>o.id===sealed.a[round]).text,String(found[1][0]));
  }
 }
 assert.equal((await fixture().request('quiz-start',{level:4})).status,400);
});

test('the nine ordered Arena quizzes use distinct questions and signed step IDs',async()=>{
 const seen=new Set();
 for(let step=1;step<=9;step++){
  const level=Math.ceil(step/3);
  const {status,data}=await fixture().request('quiz-start',{level,step});
  assert.equal(status,200);
  assert.equal((await openQuiz(secret,uid,data.payload)).h,await quizHash(data.questions));
  for(const [index,q] of data.questions.entries()){
   assert.equal(q.id,`l${level}-s${step}-q${index}`);
   assert.ok(!seen.has(q.text));
   seen.add(q.text);
  }
 }
 assert.equal(seen.size,90);
 assert.equal((await fixture().request('quiz-start',{level:1,step:4})).status,400);
});

test('Arena covers 16 subjects over 90 Pro quota days with ten distinct questions per focused quiz',()=>{
 const seen=new Set(),counts=new Map();
 for(let step=1;step<=ARENA_QUIZZES;step++){
  const subject=arenaSubject(step),quiz=makeJourneyQuiz(step,()=>0.7);
  counts.set(subject,(counts.get(subject)||0)+1);
  assert.equal(quiz.questions.length,10);
  assert.equal(quiz.answers.length,10);
  const currentRound=new Set();
  const topic=ARENA_STAGE_TOPICS[step-1];
  assert.ok(topic.startsWith(subject+'_'));
  assert.ok(ARENA_TOPIC_LABELS[topic]);
  for(const [i,q] of quiz.questions.entries()){
   assert.equal(q.id,'a'+step+'-q'+i);
   assert.match(q.key,/^aq_[a-f0-9]{20}$/);
   assert.equal(q.topic,topic);
   assert.equal(q.explanation,undefined);
   assert.equal(new Set(q.options.map(o=>o.text)).size,4);
   assert.ok(q.options.some(o=>o.id===quiz.answers[i]));
   const content=JSON.stringify([q.text,q.context]);
   assert.ok(!currentRound.has(content));
   currentRound.add(content);
   seen.add(content);
  }
 }
 assert.ok(seen.size>=1700);
 assert.deepEqual([...counts.keys()],ARENA_SUBJECTS);
 assert.ok([...counts.values()].every(count=>count===28||count===29));
 assert.equal(ARENA_QUIZZES/gameLimits('pro').quizzes,90);
});

test('the selected Arena route skips other subjects and signs the original cursor',async()=>{
 const f=fixture('pro');
 f.records.set('preferences/combination',{id:'biology_chemistry'});
 f.records.set('arenaJourney/progress',{next:4});
 const start=await f.request('quiz-start',{journey:true,selectedJourney:true});
 assert.equal(start.status,200);
 assert.equal(start.data.questions[0].id,'a7-q0');
 const sealed=await openQuiz(secret,uid,start.data.payload);
 assert.equal(sealed.f,4);
 assert.equal(sealed.j,7);
 f.records.set('quizStarts/'+start.data.day,{questions:start.data.questions,payload:start.data.payload,issuedAt:start.data.issuedAt});
 f.records.set('quizAnswers/'+start.data.day,{answers:sealed.a});
 f.advance(20000);
 const finish=await f.request('quiz-finish');
 assert.equal(finish.status,200);
 assert.equal(finish.data.journeyFrom,4);
 assert.equal(finish.data.journeyStep,7);
 const claims=JSON.parse(Buffer.from(finish.data.token.split('.')[1],'base64url')).claims;
 assert.equal(claims.arena_from,4);
 assert.equal(claims.arena_step,7);
});

test('server chooses the next stored stage and binds the result proof to that exact stage',async()=>{
 const f=fixture('pro');
 const path='arenaJourney/progress';
 const first=await f.request('quiz-start',{journey:true,step:9,level:3});
 assert.equal(first.data.questions[0].id,'a1-q0');
 f.records.set(path,{next:3});
 const start=await f.request('quiz-start',{slot:2,journey:true});
 assert.equal(start.status,200);
 assert.equal(start.data.questions[0].id,'a3-q0');
 const id=start.data.day+'_2',sealed=await openQuiz(secret,uid,start.data.payload);
 const changed=start.data.questions.map((q,i)=>i? q:{...q,context:'Other reading passage'});
 assert.notEqual(await quizHash(changed),sealed.h);
 f.records.set('quizStarts/'+id,{questions:start.data.questions,payload:start.data.payload,issuedAt:start.data.issuedAt});
 f.records.set('quizAnswers/'+id,{answers:sealed.a.map((a,i)=>i===0?null:a)});
 f.advance(20000);
 const finish=await f.request('quiz-finish',{slot:2,journeyStep:450});
 const claims=JSON.parse(Buffer.from(finish.data.token.split('.')[1],'base64url')).claims;
 assert.equal(finish.data.journeyStep,3);
 assert.equal(claims.arena_step,3);
 assert.equal(finish.data.review.length,1);
 assert.deepEqual(finish.data.review[0].index,0);
 assert.equal(finish.data.review[0].correct,start.data.questions[0].options.find(o=>o.id===sealed.a[0]).text);
 assert.ok(finish.data.review[0].explanation.length>=20);
 assert.deepEqual(finish.data.quality.keys,start.data.questions.map(q=>q.key));
 assert.deepEqual(claims.arena_keys,finish.data.quality.keys);
 assert.equal(claims.arena_marks,'sccccccccc');
 assert.ok(Buffer.byteLength(JSON.stringify(claims))<1000);
 f.records.set('quizResults/'+id,{score:9,coins:0,seconds:20,journeyStep:3});
 f.advance(360001);
 const retry=await f.request('quiz-finish',{slot:2});
 assert.equal(retry.data.existing,true);
 assert.deepEqual(retry.data.quality,finish.data.quality);
 f.records.set(path,{next:ARENA_QUIZZES+1});
 assert.equal((await f.request('quiz-start',{slot:3,journey:true})).data.error,'QUIZ_JOURNEY_COMPLETE');
});
test('ranked rounds vary numeric inputs independently and have distinct answers',()=>{
 for(const kind of ['mix','sprint'])for(let day=20792;day<20804;day++){
  const first=makeCompetitionQuiz(day,kind,()=>0.1);
  const second=makeCompetitionQuiz(day,kind,()=>0.9);
  assert.deepEqual(first.questions.map(q=>q.topic),second.questions.map(q=>q.topic));
  assert.equal(new Set(first.questions.map(q=>q.id)).size,10);
  for(const [index,question] of first.questions.entries()){
   assert.notEqual(question.text,second.questions[index].text);
   assert.equal(new Set(question.options.map(option=>option.text)).size,4);
   assert.deepEqual(question.options.map(option=>option.id),['A','B','C','D']);
  }
  assert.equal(scoreQuiz(first.answers,first.answers).score,10);
 }
});
test('a free competition has a separate attempt, period-bound grading proof and no per-play wallet award',async()=>{
 const f=fixture(),competition='mix';
 const start=await f.request('quiz-start',{competition});
 assert.equal(start.status,200);
 assert.equal(start.data.competition,competition);
 assert.equal((await f.request('quiz-start',{competition,slot:2})).status,400);
 assert.equal((await f.request('quiz-start',{competition,journey:true})).status,400);
 assert.equal((await f.request('quiz-start',{competition:'unknown'})).status,400);
 const day=start.data.day,id=day+'_'+competition;
 f.records.set('quizStarts/'+id,{questions:start.data.questions,payload:start.data.payload,issuedAt:start.data.issuedAt});
 assert.equal((await f.request('quiz-start',{competition})).data.existingStart,true);
 assert.equal((await f.request('quiz-start')).status,200);
 const sealed=await openQuiz(secret,uid,start.data.payload);
 f.records.set('quizAnswers/'+id,{answers:sealed.a});
 f.advance(20000);
 const finish=await f.request('quiz-finish',{competition});
 assert.equal(finish.status,200);
 assert.equal(finish.data.score,10);
 assert.equal(finish.data.coins,0);
 const claims=JSON.parse(Buffer.from(finish.data.token.split('.')[1],'base64url')).claims;
 assert.equal(claims.quiz_attempt,id);
 assert.equal(claims.rank_week,competitionBoard(competition,'week',day));
 assert.equal(claims.rank_month,competitionBoard(competition,'month',day));
 assert.equal(claims.quiz_competition,competition);
 assert.equal(claims.arena_step,undefined);
});
test('the independent daily bonus pays only the exact score band or zero after an earlier award',async()=>{
 for(const [score,coins,previouslyPaid] of [[5,0,false],[6,1,false],[7,1,false],[8,2,false],[9,3,false],[10,3,false],[10,0,true]]){
  const f=fixture();
  const start=await f.request('quiz-start',{bonus:true});
  assert.equal(start.status,200);
  assert.equal(start.data.bonus,true);
  const {day,questions,payload,issuedAt}=start.data;
  const id=day+'_bonus';
  f.records.set('quizStarts/'+id,{questions,payload,issuedAt});
  const {a}=await openQuiz(secret,uid,payload);
  f.records.set('quizAnswers/'+id,{answers:a.map((key,index)=>index<score?key:null)});
  if(previouslyPaid)f.records.set('coinEvents/quiz_'+day,{delta:5});
  f.advance(20000);
  const result=await f.request('quiz-finish',{bonus:true});
  assert.equal(result.status,200);
  assert.equal(result.data.score,score);
  assert.equal(result.data.coins,coins);
  const claims=JSON.parse(Buffer.from(result.data.token.split('.')[1],'base64url')).claims;
  assert.equal(claims.quiz_attempt,id);
  assert.equal(claims.quiz_coins,coins);
 }
});

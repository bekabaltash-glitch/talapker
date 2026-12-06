import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameLimits,quizAttemptId,quizBonusAttempt} from '../game-limits.js';
import {ARENA_PASS,arenaJourneyStep} from '../arena-journey.js';
let serial=0;const UID='tg_'+'a'.repeat(32),day=()=>Math.floor((Date.now()+18000000)/86400000),questions=Array.from({length:10},(_,i)=>({id:'q'+i,text:'Task '+i,options:['A','B','C','D'].map((id,n)=>({id,text:String(n+1)}))}));
async function fixture(tier='free'){const records=new Map(),versions=new Map(),auth={currentUser:{uid:UID}};let losePath='',requests=[];const put=(p,v)=>{records.set(p,structuredClone(v));versions.set(p,(versions.get(p)||0)+1);},snap=p=>({exists:()=>records.has(p),data:()=>structuredClone(records.get(p))});
 const sdk={doc:(_db,...parts)=>parts.join('/'),getDoc:async p=>snap(p),serverTimestamp:()=>({seconds:Date.now()/1000}),getIdToken:async()=> 'fixture-only',signInWithCustomToken:async()=>{},runTransaction:async(_db,fn)=>{for(let i=0;i<50;i++){const reads=new Map(),writes=[];let writing=false;const result=await fn({get:async p=>{assert.equal(writing,false);reads.set(p,versions.get(p)||0);return snap(p);},set:(p,v)=>{writing=true;writes.push([p,v]);}});if([...reads].some(([p,v])=>(versions.get(p)||0)!==v))continue;for(const [p,v]of writes){if(/quizStarts|quizAnswers|quizResults/.test(p))assert.equal(records.has(p),false,'immutable quiz write');put(p,v);}if(losePath&&writes.some(([p])=>p.includes(losePath))){losePath='';throw new Error('reply lost');}return result;}throw new Error('retry exhausted');}};
 globalThis.__QUIZ_PLAN={gameLimits,quizAttemptId,quizBonusAttempt,tier,day,ARENA_PASS,arenaJourneyStep};globalThis.__QUIZ_SDK=sdk;globalThis.__QUIZ_AUTH=auth;const source=`const {${Object.keys(sdk).join(',')}}=globalThis.__QUIZ_SDK;const auth=globalThis.__QUIZ_AUTH,db={},ensureReady=async()=>{},currentUser=()=>auth.currentUser,telegramConfig={apiOrigin:'https://fixture.invalid'};const {gameLimits,quizAttemptId,quizBonusAttempt,tier,day,ARENA_PASS,arenaJourneyStep}=globalThis.__QUIZ_PLAN;const verifiedGamePlan=async()=>({tier,day:day()});`+readFileSync(new URL('../game.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+'\n//'+serial++;const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 globalThis.fetch=async(url,init)=>{
  const body=JSON.parse(init.body);
  requests.push({url,body});
  const d=day(),slot=body.slot??1,bonus=body.bonus===true,id=bonus?quizBonusAttempt(d):quizAttemptId(d,slot),prefix='members/'+UID+'/';
  const result=records.get(prefix+'quizResults/'+id);
  if(result)return new Response(JSON.stringify({existing:true,day:d,bonus,...result}));
  if(String(url).endsWith('quiz-start')){
   const step=records.get(prefix+'arenaJourney/progress')?.next??1;
   const issued=body.journey?questions.map((q,i)=>({...q,id:'a'+step+'-q'+i,key:'aq_'+i.toString(16).padStart(20,'0')})):questions;
   return new Response(JSON.stringify({day:d,bonus,questions:issued,payload:'sealed-fixture',issuedAt:Date.now()-20000,token:'fixture'}));
  }
  const answers=records.get(prefix+'quizAnswers/'+id)?.answers||[];
  const score=answers.filter(x=>x==='A').length;
  const issued=records.get(prefix+'quizStarts/'+id)?.questions;
  const journeyStep=arenaJourneyStep(issued);
  const quality=journeyStep?{keys:issued.map(q=>q.key),marks:answers.map(a=>a==='A'?'c':a===null?'s':'w').join('')}:null;
  const coins=journeyStep||slot!==1||score<6?0:(score>=9?3:score>=8?2:1);
  return new Response(JSON.stringify({day:d,bonus,score,maximum:10,coins,seconds:20,token:'fixture',journeyStep,quality}));
 };
 return {api,records,put,auth,requests,lose:path=>{losePath=path;}};
}
test('parallel quiz starts preserve one immutable question set and start time',async()=>{const f=await fixture(),starts=await Promise.all(Array.from({length:8},()=>f.api.startQuiz()));assert.equal([...f.records.keys()].filter(p=>p.includes('quizStarts')).length,1);assert.equal(new Set(starts.map(x=>x.issuedAt)).size,1);assert.ok(starts.every(x=>x.owner===UID));});
test('first submitted answers survive lost reply and cannot be replaced before grading',async()=>{const f=await fixture(),start=await f.api.startQuiz(),q={...start,answers:Array(10).fill('A')};f.lose('quizAnswers');await assert.rejects(f.api.submitQuiz(q),/reply lost/);q.answers=Array(10).fill('B');const result=await f.api.submitQuiz(q);assert.equal(result.score,10);assert.deepEqual(q.answers,Array(10).fill('A'));assert.ok(f.requests.filter(r=>r.url.endsWith('quiz-finish')).every(r=>r.body.answers===undefined));assert.equal(f.records.get('members/'+UID+'/coins/wallet').balance,3);});
test('concurrent result retries and committed lost replies never award twice',async()=>{const f=await fixture(),q={...await f.api.startQuiz(),answers:Array(10).fill('A')};f.lose('quizResults');await assert.rejects(f.api.submitQuiz(q),/reply lost/);await Promise.all(Array.from({length:8},()=>f.api.submitQuiz(q)));const w=f.records.get('members/'+UID+'/coins/wallet');assert.equal(w.balance,3);assert.equal(w.earned,3);assert.equal([...f.records.keys()].filter(p=>p.includes('/coinEvents/')).length,1);});
test('low scores are final without spending or minting points; another account cannot submit',async()=>{const f=await fixture(),q={...await f.api.startQuiz(),answers:Array(10).fill('B')},r=await f.api.submitQuiz(q);assert.equal(r.coins,0);assert.equal(f.records.has('members/'+UID+'/coins/wallet'),false);assert.equal((await f.api.startQuiz()).exhausted,true);f.auth.currentUser={uid:'tg_'+'b'.repeat(32)};await assert.rejects(f.api.submitQuiz(q),/аккаунтымен/);});
test('new device resumes already committed answers for delivery rather than a second attempt',async()=>{const f=await fixture();await f.api.startQuiz();f.put('members/'+UID+'/quizAnswers/'+day(),{answers:Array(10).fill('A')});const resumed=await f.api.startQuiz();assert.deepEqual(resumed.submittedAnswers,Array(10).fill('A'));});

test('Plus consumes three distinct daily attempts with a single token reward',async()=>{
 const f=await fixture('plus');
 for(let slot=1;slot<=3;slot++){
  const quiz=await f.api.startQuiz();
  assert.equal(quiz.slot,slot);
  const result=await f.api.submitQuiz({...quiz,answers:Array(10).fill('A')});
  assert.equal(result.coins,slot===1?3:0);
 }
 assert.equal((await f.api.startQuiz()).exhausted,true);
 assert.equal(f.records.get('members/'+UID+'/coins/wallet').balance,3);
 assert.equal([...f.records.keys()].filter(path=>path.includes('/quizResults/')).length,3);
});

test('Pro uses five slots across the journey and resumes the saved next stage',async()=>{
 const f=await fixture('pro');
 for(let slot=1;slot<=5;slot++){
  const quiz=await f.api.startQuiz(undefined,undefined,true);
  assert.equal(quiz.slot,slot);
  const expected=slot<=2?1:slot-1;
  assert.equal(arenaJourneyStep(quiz.questions),expected);
  const value={...quiz,answers:Array(10).fill(slot===1?'B':'A')};
  if(slot===2)f.lose('quizResults');
  if(slot===2)await assert.rejects(f.api.submitQuiz(value),/reply lost/);
  const result=await f.api.submitQuiz(value);
  assert.equal(result.journeyNext,slot===1?1:slot);
 }
 assert.equal((await f.api.startQuiz(undefined,undefined,true)).exhausted,true);
 const status=await f.api.gameStatus('pro');
 assert.equal(status.quizRemaining,0);
 assert.equal(status.journeyNext,5);
 assert.equal(status.quizPlayable,false);
});
test('the app stores the signed quality marks and reports a question only once per reason',async()=>{
 const f=await fixture('pro'),attempt=await f.api.startQuiz(undefined,undefined,true);
 const graded=await f.api.submitQuiz({...attempt,answers:[null,'B',...Array(8).fill('A')]});
 const id=quizAttemptId(attempt.day,attempt.slot),key=attempt.questions[0].key;
 assert.equal(f.records.get('arenaQualityResults/'+UID+'_'+id).marks,'swcccccccc');
 const result={...graded,owner:UID,slot:attempt.slot,reportQuestions:attempt.questions};
 await Promise.all(Array.from({length:5},()=>f.api.reportArenaQuestion(result,0,'unclear')));
 await f.api.reportArenaQuestion(result,0,'wrong_key');
 const reports=[...f.records].filter(([path])=>path.startsWith('arenaQuestionReports/')).map(([,data])=>data);
 assert.equal(reports.length,2);
 assert.ok(reports.every(report=>report.question===key&&report.attempt===id&&report.index===0));
 f.auth.currentUser={uid:'tg_'+'b'.repeat(32)};
 await assert.rejects(f.api.reportArenaQuestion(result,0,'unclear'),/белгілей алмадық/);
});

test('daily score bonus is separate from Arena slots and preserves a single award on retry',async()=>{
 const f=await fixture(),quiz=await f.api.startQuizBonus();
 assert.equal(quiz.bonus,true);
 const answers=[...Array(8).fill('A'),null,null];
 const result=await f.api.submitQuiz({...quiz,answers});
 assert.equal(result.coins,2);
 const [repeat,status]=await Promise.all([f.api.submitQuiz({...quiz,answers}),f.api.gameStatus('free')]);
 assert.equal(repeat.coins,2);
 assert.equal(status.bonus.score,8);
 assert.equal(status.quizRemaining,1);
 assert.equal(f.records.get('members/'+UID+'/coins/wallet').balance,2);
});

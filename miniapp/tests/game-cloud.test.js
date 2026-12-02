import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameLimits,quizAttemptId} from '../game-limits.js';
let serial=0;const UID='tg_'+'a'.repeat(32),day=()=>Math.floor((Date.now()+18000000)/86400000),questions=Array.from({length:10},(_,i)=>({id:'q'+i,text:'Task '+i,options:['A','B','C','D'].map((id,n)=>({id,text:String(n+1)}))}));
async function fixture(tier='free'){const records=new Map(),versions=new Map(),auth={currentUser:{uid:UID}};let losePath='',requests=[];const put=(p,v)=>{records.set(p,structuredClone(v));versions.set(p,(versions.get(p)||0)+1);},snap=p=>({exists:()=>records.has(p),data:()=>structuredClone(records.get(p))});
 const sdk={doc:(_db,...parts)=>parts.join('/'),getDoc:async p=>snap(p),serverTimestamp:()=>({seconds:Date.now()/1000}),getIdToken:async()=> 'fixture-only',signInWithCustomToken:async()=>{},runTransaction:async(_db,fn)=>{for(let i=0;i<50;i++){const reads=new Map(),writes=[];let writing=false;const result=await fn({get:async p=>{assert.equal(writing,false);reads.set(p,versions.get(p)||0);return snap(p);},set:(p,v)=>{writing=true;writes.push([p,v]);}});if([...reads].some(([p,v])=>(versions.get(p)||0)!==v))continue;for(const [p,v]of writes){if(/quizStarts|quizAnswers|quizResults/.test(p))assert.equal(records.has(p),false,'immutable quiz write');put(p,v);}if(losePath&&writes.some(([p])=>p.includes(losePath))){losePath='';throw new Error('reply lost');}return result;}throw new Error('retry exhausted');}};
 globalThis.__QUIZ_PLAN={gameLimits,quizAttemptId,tier,day};globalThis.__QUIZ_SDK=sdk;globalThis.__QUIZ_AUTH=auth;const source=`const {${Object.keys(sdk).join(',')}}=globalThis.__QUIZ_SDK;const auth=globalThis.__QUIZ_AUTH,db={},ensureReady=async()=>{},currentUser=()=>auth.currentUser,telegramConfig={apiOrigin:'https://fixture.invalid'};const {gameLimits,quizAttemptId,tier,day}=globalThis.__QUIZ_PLAN;const verifiedGamePlan=async()=>({tier,day:day()});`+readFileSync(new URL('../game.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'')+'\n//'+serial++;const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 globalThis.fetch=async(url,init)=>{requests.push({url,body:JSON.parse(init.body)});const d=day(),slot=JSON.parse(init.body).slot??1,id=quizAttemptId(d,slot),result=records.get('members/'+UID+'/quizResults/'+id);if(result)return new Response(JSON.stringify({existing:true,day:d,...result}));if(String(url).endsWith('quiz-start'))return new Response(JSON.stringify({day:d,questions,payload:'sealed-fixture',issuedAt:Date.now()-20000,token:'fixture'}));const answers=records.get('members/'+UID+'/quizAnswers/'+id)?.answers||[],score=answers.filter(x=>x==='A').length;return new Response(JSON.stringify({day:d,score,maximum:10,coins:slot===1&&score>=6?5:0,seconds:20,token:'fixture'}));};
 return {api,records,put,auth,requests,lose:path=>{losePath=path;}};
}
test('parallel quiz starts preserve one immutable question set and start time',async()=>{const f=await fixture(),starts=await Promise.all(Array.from({length:8},()=>f.api.startQuiz()));assert.equal([...f.records.keys()].filter(p=>p.includes('quizStarts')).length,1);assert.equal(new Set(starts.map(x=>x.issuedAt)).size,1);assert.ok(starts.every(x=>x.owner===UID));});
test('first submitted answers survive lost reply and cannot be replaced before grading',async()=>{const f=await fixture(),start=await f.api.startQuiz(),q={...start,answers:Array(10).fill('A')};f.lose('quizAnswers');await assert.rejects(f.api.submitQuiz(q),/reply lost/);q.answers=Array(10).fill('B');const result=await f.api.submitQuiz(q);assert.equal(result.score,10);assert.deepEqual(q.answers,Array(10).fill('A'));assert.ok(f.requests.filter(r=>r.url.endsWith('quiz-finish')).every(r=>r.body.answers===undefined));assert.equal(f.records.get('members/'+UID+'/coins/wallet').balance,5);});
test('concurrent result retries and committed lost replies never award twice',async()=>{const f=await fixture(),q={...await f.api.startQuiz(),answers:Array(10).fill('A')};f.lose('quizResults');await assert.rejects(f.api.submitQuiz(q),/reply lost/);await Promise.all(Array.from({length:8},()=>f.api.submitQuiz(q)));const w=f.records.get('members/'+UID+'/coins/wallet');assert.equal(w.balance,5);assert.equal(w.earned,5);assert.equal([...f.records.keys()].filter(p=>p.includes('/coinEvents/')).length,1);});
test('low scores are final without spending or minting points; another account cannot submit',async()=>{const f=await fixture(),q={...await f.api.startQuiz(),answers:Array(10).fill('B')},r=await f.api.submitQuiz(q);assert.equal(r.coins,0);assert.equal(f.records.has('members/'+UID+'/coins/wallet'),false);assert.equal((await f.api.startQuiz()).exhausted,true);f.auth.currentUser={uid:'tg_'+'b'.repeat(32)};await assert.rejects(f.api.submitQuiz(q),/аккаунтымен/);});
test('new device resumes already committed answers for delivery rather than a second attempt',async()=>{const f=await fixture();await f.api.startQuiz();f.put('members/'+UID+'/quizAnswers/'+day(),{answers:Array(10).fill('A')});const resumed=await f.api.startQuiz();assert.deepEqual(resumed.submittedAnswers,Array(10).fill('A'));});

test('Plus consumes three distinct daily attempts with a single token reward',async()=>{
 const f=await fixture('plus');
 for(let slot=1;slot<=3;slot++){
  const quiz=await f.api.startQuiz();
  assert.equal(quiz.slot,slot);
  const result=await f.api.submitQuiz({...quiz,answers:Array(10).fill('A')});
  assert.equal(result.coins,slot===1?5:0);
 }
 assert.equal((await f.api.startQuiz()).exhausted,true);
 assert.equal(f.records.get('members/'+UID+'/coins/wallet').balance,5);
 assert.equal([...f.records.keys()].filter(path=>path.includes('/quizResults/')).length,3);
});

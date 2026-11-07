import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import * as model from '../model.js';
import * as paymentModel from '../payment-model.js';
import {telegramLink} from '../telegram-config.js';

// Exercise the shipped event handlers with fake cloud/storage boundaries. The
// normal app tests cover the real bank and model; these isolate failure recovery.
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8')
 .replace(/^import .*?;\n/,'const {SUBJECTS,COMBINATIONS,TOPICS,topicName,isMulti,shuffle,buildFullExam,buildPractice,isCorrect,questionScore,scoreSession,motivationDue,subjectCompleted,formatTime}=globalThis.__MODEL;\n')
 .replace("import {telegramLink as telegramUrl} from './telegram-config.js';",'const {telegramLink:telegramUrl}=globalThis.__TELEGRAM;')
 .replace("import {PACKAGES,paymentStatus,formatKzt} from './payment-model.js';",'const {PACKAGES,paymentStatus,formatKzt}=globalThis.__PAYMENT;')
 .replace("import('./cloud.js')",'Promise.resolve(globalThis.__CLOUD)')
 .replaceAll('Date.now()','globalThis.__NOW()');
const settle=async()=>{for(let i=0;i<15;i++)await new Promise(resolve=>setImmediate(resolve));};
const question=(id='launch-q',extra={})=>({id,subject:'mathematics',topic:'equations',text:'2 + 2?',type:'singleChoice',difficulty:'easy',points:1,options:[{id:'A',text:'4'},{id:'B',text:'5'}],correctAnswers:['A'],explanation:'2 + 2 = 4.',...extra});
function activeSession(extra={}){
 const now=Date.now();
 return {id:'launch-session',mode:'quick',scoringVersion:2,questions:[question()],answers:{},index:0,startedAt:now,endsAt:now+120000,flagged:[],motivatedHour:0,motivatedSubjects:[],warnings:[],...extra};
}
const account=()=>({uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test',telegram:true,used:0});
async function harness({seed={},raw={},legacy={},user=null,reserve=async()=>{},deferBanks=false,now=()=>Date.now()}={}){
 const w=new Window({url:'https://talapker.test/',settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}});
 w.document.body.innerHTML='<div id="app"></div><div id="toast" hidden></div><dialog id="modal"></dialog>';
 w.__MODEL={...model,buildFullExam:()=>[question()],buildPractice:()=>[question()]};
 w.__PAYMENT=paymentModel;w.__TELEGRAM={telegramLink};w.__NOW=now;
 w.__CLOUD={ready:Promise.resolve(),currentUser:()=>user,wallet:async()=>user,claimReferral:async()=>{},reserveTest:reserve,paymentState:async()=>({settings:{enabled:false},orders:[],queue:[],admin:false}),errorMessage:error=>error.message};
 w.scrollTo=()=>{};w.setInterval=()=>1;
 const pendingBanks=[];
 w.fetch=async url=>{
  const path=String(url).split('?')[0];
  if(deferBanks&&path!=='data/catalog.json')await new Promise(resolve=>pendingBanks.push(resolve));
  return new w.Response(path==='data/catalog.json'?'{"total":1,"subjects":{"mathematics":1}}':'[]',{status:200});
 };
 const storage=w.localStorage;
 for(const [key,value] of Object.entries(seed))storage.setItem(`talapker_${key}`,JSON.stringify(value));
 for(const [key,value] of Object.entries(raw))storage.setItem(`talapker_${key}`,value);
 for(const [key,value] of Object.entries(legacy))storage.setItem(`flutter.${key}`,JSON.stringify(value));
 let storageFault=()=>false;
 // Happy DOM treats assigning Storage.setItem as a new stored key. Install a
 // storage adapter so quota errors occur at the actual persistence boundary.
 Object.defineProperty(w,'localStorage',{value:{getItem:key=>storage.getItem(key),removeItem:key=>storage.removeItem(key),setItem:(key,value)=>{if(storageFault(key,value))throw new Error('Quota exceeded');storage.setItem(key,value);}}});
 try{w.eval(source);await settle();}catch(error){await w.happyDOM.abort();throw error;}
 return {
  w,storage,
  read:key=>JSON.parse(storage.getItem(`talapker_${key}`)),
  failStorage:predicate=>{storageFault=predicate;},
  click:async selector=>{const element=w.document.querySelector(selector);assert.ok(element,`Missing control ${selector}`);element.click();await settle();},
  releaseBanks:async()=>{assert.ok(pendingBanks.length,'Expected an outstanding bank request');for(const resolve of pendingBanks.splice(0))resolve();await settle();},
  close:()=>w.happyDOM.abort()
 };
}

test('full test storage checkpoint fails before reserve and can be retried without lost credit',async()=>{
 const reservations=[],h=await harness({user:account(),reserve:async id=>reservations.push(id)});
 try{
  h.failStorage(key=>key==='talapker_active');
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  assert.deepEqual(reservations,[]);
  assert.equal(h.read('active'),null);
  assert.equal(h.read('guestUsed'),null);
  assert.match(h.w.document.querySelector('#start-error').textContent,/сақтау|жады/);
  h.failStorage(()=>false);await h.click('[data-action="start"]');
  assert.equal(reservations.length,1);
  assert.equal(h.read('active').activation,'ready');
  assert.equal(h.read('active').id,reservations[0]);
  assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('failed post-reserve promotion survives reload and retries the same session only',async()=>{
 const reservations=[],debits=new Set(),reserve=async id=>{reservations.push(id);debits.add(id);};
 let h=await harness({user:account(),reserve});
 try{
  h.failStorage((key,value)=>key==='talapker_active'&&JSON.parse(value).activation==='ready');
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  const pending=h.read('active');
  assert.equal(pending.activation,'pending');assert.equal(pending.activationOwner,account().uid);
  assert.deepEqual(reservations,[pending.id]);
  assert.ok(h.w.document.querySelector('[data-action="activate-pending"]'));
  assert.equal(h.w.document.querySelector('.question-card'),null);
  await h.close();h=await harness({seed:{active:pending},user:account(),reserve});
  await h.click('[data-action="activate-pending"]');
  assert.deepEqual(reservations,[pending.id,pending.id]);assert.equal(debits.size,1);
  assert.equal(h.read('active').activation,'ready');assert.equal(h.read('active').id,pending.id);
  assert.deepEqual(h.read('active').questions,pending.questions);
  assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('guest activation retry reuses the saved guest claim after promotion storage failure',async()=>{
 let h=await harness();
 try{
  h.failStorage((key,value)=>key==='talapker_active'&&JSON.parse(value).activation==='ready');
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  const pending=h.read('active'),guestStartId=h.read('guestStartId');
  assert.equal(pending.activation,'pending');assert.equal(h.read('guestUsed'),true);assert.equal(guestStartId,pending.id);
  await h.close();h=await harness({seed:{active:pending,guestUsed:true,guestStartId}});
  await h.click('[data-action="activate-pending"]');
  assert.equal(h.read('active').activation,'ready');assert.equal(h.read('active').id,pending.id);
  assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('a lost reserve response retries the durable session even when its credit is already spent',async()=>{
 const reservations=[],debits=new Set(),user=account();
 const h=await harness({user,reserve:async id=>{
  reservations.push(id);debits.add(id);user.credits=[];
  if(reservations.length===1)throw new Error('Response lost after server commit');
 }});
 try{
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  const pending=h.read('active');assert.equal(pending.activation,'pending');assert.deepEqual(user.credits,[]);
  await h.click('[data-action="activate-pending"]');
  assert.deepEqual(reservations,[pending.id,pending.id]);assert.equal(debits.size,1);
  assert.equal(h.read('active').activation,'ready');assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('pending full test cannot be activated by a different Telegram account',async()=>{
 const reservations=[],pending=activeSession({mode:'full',activation:'pending',activationOwner:'tg_'+'b'.repeat(32)});
 const h=await harness({seed:{active:pending},user:account(),reserve:async id=>reservations.push(id)});
 try{
  await h.click('[data-action="activate-pending"]');
  assert.deepEqual(reservations,[]);assert.equal(h.read('active').activation,'pending');
  assert.match(h.w.document.querySelector('#modal').textContent,/аккаунтымен қайта кіріңіз/);
  assert.equal(h.w.document.querySelector('.question-card'),null);
 }finally{await h.close();}
});

for(const cancel of ['button','native-cancel'])test(`canceling a loading full test through ${cancel} does not reserve credit or create a session`,async()=>{
 const reservations=[],h=await harness({user:account(),reserve:async id=>reservations.push(id),deferBanks:true});
 try{
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  assert.equal(h.w.document.querySelector('[data-action="start"]').disabled,true);
  if(cancel==='button')await h.click('[data-action="close-modal"]');
  else{
   // Browsers dispatch cancel for native Escape. Happy DOM does not implement
   // keyboard defaults, so apply the browser close default after that event.
   const modal=h.w.document.querySelector('#modal'),event=new h.w.Event('cancel',{cancelable:true});
   modal.dispatchEvent(event);assert.equal(event.defaultPrevented,false);if(!event.defaultPrevented)modal.close();
  }
  await h.releaseBanks();
  assert.deepEqual(reservations,[]);assert.equal(h.read('active'),null);assert.equal(h.read('guestUsed'),null);
  assert.equal(h.w.document.querySelector('.question-card'),null);
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  assert.equal(reservations.length,1);assert.equal(h.read('active').activation,'ready');
 }finally{await h.close();}
});

test('native Escape cannot hide activation after the durable pending checkpoint',async()=>{
 let releaseReserve;
 const h=await harness({user:account(),reserve:()=>new Promise(resolve=>{releaseReserve=resolve;})});
 try{
  await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');
  assert.equal(h.read('active').activation,'pending');assert.equal(typeof releaseReserve,'function');
  const modal=h.w.document.querySelector('#modal'),event=new h.w.Event('cancel',{cancelable:true});
  modal.dispatchEvent(event);assert.equal(event.defaultPrevented,true);assert.equal(modal.open,true);
  releaseReserve();await settle();
  assert.equal(h.read('active').activation,'ready');assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('history quota failure retains active answers and truthful completed count until retry succeeds',async()=>{
 const h=await harness({seed:{active:activeSession()}});
 try{
  await h.click('[data-action="resume"]');await h.click('[data-option="A"]');
  h.failStorage(key=>key==='talapker_history');
  await h.click('.exam-top [data-action="finish"]');await h.click('[data-action="confirm-finish"]');
  assert.equal(h.read('history'),null);assert.deepEqual(h.read('active').answers,{'launch-q':['A']});
  assert.equal(h.w.document.querySelector('.result-score-card'),null);
  assert.match(h.w.document.querySelector('#toast').textContent,/сақтау мүмкін болмады/);
  await h.click('[data-action="close-modal"]');await h.click('[data-action="leave-exam"]');await h.click('[data-action="leave-confirmed"]');
  assert.ok(h.w.document.querySelector('[data-action="resume"]'));
  assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');
  h.failStorage(()=>false);await h.click('[data-action="resume"]');
  await h.click('.exam-top [data-action="finish"]');await h.click('[data-action="confirm-finish"]');
  assert.equal(h.read('history').length,1);assert.equal(h.read('history')[0].score,1);
  assert.equal(h.read('active'),null);assert.ok(h.w.document.querySelector('.result-score-card'));
 }finally{await h.close();}
});

test('an answer arriving after the deadline is excluded even before the next timer tick',async()=>{
 const active=activeSession();let now=active.startedAt;
 const h=await harness({seed:{active},now:()=>now});
 try{
  await h.click('[data-action="resume"]');now=active.endsAt+1;
  await h.click('[data-option="A"]');
  const saved=h.read('history')[0];
  assert.deepEqual(saved.answers,{});assert.equal(saved.score,0);assert.equal(saved.unanswered,1);
  assert.equal(h.read('active'),null);assert.ok(h.w.document.querySelector('.result-score-card'));
 }finally{await h.close();}
});

test('shared text stays collapsed across answers and grouped questions while controls retain focus',async()=>{
 const context={context:'Ортақ мәтін. Екі сұрақ осы мәтінге негізделген.',contextId:'launch-context',contextSize:2};
 const h=await harness({seed:{active:activeSession({questions:[question('launch-q',{...context,contextPosition:0}),question('launch-q-2',{...context,contextPosition:1})]})}});
 try{
  await h.click('[data-action="resume"]');
  const details=h.w.document.querySelector('.shared-context');assert.equal(details.open,true);
  details.open=false;details.dispatchEvent(new h.w.Event('toggle'));await settle();
  assert.equal(h.read('active').contextOpen['launch-context'],false);
  await h.click('[data-option="A"]');
  assert.equal(h.w.document.querySelector('.shared-context').open,false);
  assert.equal(h.w.document.activeElement.dataset.option,'A');
  await h.click('[data-action="flag"]');assert.equal(h.w.document.activeElement.dataset.action,'flag');
  await h.click('[data-action="next"]');assert.equal(h.w.document.querySelector('.shared-context').open,false);
  assert.equal(h.w.document.activeElement.id,'main-heading');
  await h.click('[data-action="question-map"]');await h.click('[data-filter="unanswered"]');
  assert.equal(h.w.document.activeElement.dataset.filter,'unanswered');
  await h.click('[data-action="map-jump"][data-index="1"]');assert.equal(h.w.document.activeElement.id,'main-heading');
 }finally{await h.close();}
});

test('invalid JSON and wrong top-level storage shapes recover to usable free practice',async()=>{
 const h=await harness({seed:{profiles:{invalid:true},history:{invalid:true},active:{questions:'corrupted'}},raw:{recentQuestionIds:'{broken json'}});
 try{
  assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');
  assert.ok(h.w.document.querySelector('.profile-selector'));
  await h.click('[data-action="setup-quick"]');await h.click('[data-action="start"]');
  assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('malformed legacy history is ignored instead of preventing application startup',async()=>{
 const h=await harness({legacy:{attempt_history_v1:{invalid:true}}});
 try{assert.ok(h.w.document.querySelector('[data-action="setup-quick"]'));assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');}finally{await h.close();}
});

test('malformed saved answer values are discarded when a test resumes',async()=>{
 const h=await harness({seed:{active:activeSession({answers:{'launch-q':{invalid:true}},index:999,flagged:null,contextOpen:null})}});
 try{
  await h.click('[data-action="resume"]');
  assert.ok(h.w.document.querySelector('.question-card'));
  assert.equal(h.w.document.querySelector('[data-option="A"]').getAttribute('aria-pressed'),'false');
  await h.click('[data-option="A"]');assert.deepEqual(h.read('active').answers,{'launch-q':['A']});
 }finally{await h.close();}
});

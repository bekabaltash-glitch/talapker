import {createFamily} from '../family-ui.js';
import {createGuidance} from '../guidance.js';
import {createCity} from '../city/ui.js';
import {createAlbumUI} from '../album-ui.js';
import {createRise} from '../rise.js';
import * as learningPath from '../path.js';
import {createNews} from '../news.js';
import {createPlanner} from '../planner-ui.js';
import {diagnostic} from '../planner.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import * as model from '../model.js';
import * as growthModel from '../growth-model.js';
import * as gameModel from '../game-model.js';
import * as paymentModel from '../payment-model.js';
import {proProgress} from '../pro-progress.js';
import {gameLimits} from '../game-limits.js';
import * as arenaJourney from '../arena-journey.js';
import * as profileCombinations from '../profile-combinations.js';
import * as arenaTopics from '../arena-topics.js';
import {ARENA_STUDY_NOTES} from '../arena-study.js';
import * as competitionModel from '../competition-model.js';
import * as subscription from '../subscription.js';
import * as adminMetricsModel from '../admin-metrics-model.js';
import * as adminMetricsView from '../admin-metrics-view.js';
import * as prizeModel from '../prize-model.js';
import {telegramLink,telegramConfig,parseFiveInvite,fiveLink} from '../telegram-config.js';
import {liveQuizUI} from '../live-quiz-ui.js';
import {validLiveCode} from '../live-quiz-model.js';

// Exercise the shipped event handlers with fake cloud/storage boundaries. The
// normal app tests cover the real bank and model; these isolate failure recovery.
import * as studyRewards from '../study-rewards.js';
import {createCompanionUI} from '../companion/ui.js';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8')
 .replace(/^import .*?;\n/,'const {SUBJECTS,COMBINATIONS,TOPICS,UNT_SPECIFICATION,topicName,isMulti,shuffle,buildFullExam,buildPractice,isCorrect,questionScore,scoreSession,motivationDue,subjectCompleted,formatTime}=globalThis.__MODEL;\n')
  .replace("import {telegramLink as telegramUrl,telegramConfig,parseFiveInvite,fiveLink} from './telegram-config.js?v=2';",'const {telegramLink:telegramUrl,telegramConfig,parseFiveInvite,fiveLink}=globalThis.__TELEGRAM;')
  .replace("import {liveQuizUI} from './live-quiz-ui.js';",'const liveQuizUI=globalThis.__LIVE_UI;')
  .replace("import {validLiveCode} from './live-quiz-model.js';",'const validLiveCode=globalThis.__LIVE_CODE;')
  .replace("import('./live-quiz.js?v=24')",'Promise.resolve(globalThis.__LIVE_API)')
 .replace("import {PACKAGES,SUBSCRIPTION_PLANS,DUEL_TICKET_PACKAGES,duelTicketOffer,paymentStatus,formatKzt} from './payment-model.js';",'const {PACKAGES,SUBSCRIPTION_PLANS,DUEL_TICKET_PACKAGES,duelTicketOffer,paymentStatus,formatKzt}=globalThis.__PAYMENT;')
 .replace("import {proProgress} from './pro-progress.js';",'const proProgress=globalThis.__PRO_PROGRESS;')
 .replace("import {BUILTIN_PRIZES,PRIZE_SLOTS,STARTER_PRIZE_PRICES,STARTER_PRIZE_DAYS,PRIZE_MIN_DAYS,PRIZE_BASE_TOKENS,prizeMinimumDays,prizeReady,prizeShelf,safePrizeUrl,deliveryAddress} from './prize-model.js?v=37';",'const {BUILTIN_PRIZES,PRIZE_SLOTS,STARTER_PRIZE_PRICES,STARTER_PRIZE_DAYS,PRIZE_MIN_DAYS,PRIZE_BASE_TOKENS,prizeMinimumDays,prizeReady,prizeShelf,safePrizeUrl,deliveryAddress}=globalThis.__PRIZE_MODEL;')
 .replace("import {REFERRAL_PLUS_FRIENDS,REFERRAL_PLUS_DAYS} from './subscription.js';",'const {REFERRAL_PLUS_FRIENDS,REFERRAL_PLUS_DAYS}=globalThis.__SUBSCRIPTION;')
 .replace("import {METRIC_SECTIONS,metricRange,summarizeMetrics} from './admin-metrics-model.js';",'const {METRIC_SECTIONS,metricRange,summarizeMetrics}=globalThis.__ADMIN_METRICS_MODEL;')
 .replace("import {adminMetricsContent,adminMetricsCSV} from './admin-metrics-view.js';",'const {adminMetricsContent,adminMetricsCSV}=globalThis.__ADMIN_METRICS_VIEW;')
 .replace("import('./admin-metrics-cloud.js')",'Promise.resolve(globalThis.__ADMIN_METRICS_CLOUD)')
 .replace("import {STUDY_REWARD_LIMITS,DAILY_QUIZ_MAXIMUM,REWARD_GOAL_COST,assessmentPoints,studyRewardDaysFor} from './study-rewards.js';",'const {STUDY_REWARD_LIMITS,DAILY_QUIZ_MAXIMUM,REWARD_GOAL_COST,assessmentPoints,studyRewardDaysFor}=globalThis.__STUDY_REWARDS;')
 .replace("import {createFamily} from './family-ui.js';",'const createFamily=globalThis.__FAMILY;')
 .replace("import {createGuidance} from './guidance.js?v=101';",'const createGuidance=globalThis.__GUIDANCE;')
 .replace("import {createCity} from './city/ui.js';",'const createCity=globalThis.__CITY;')
 .replace("import {createAlbumUI} from './album-ui.js';",'const createAlbumUI=globalThis.__ALBUM;')
 .replace("import {createRise} from './rise.js?v=102';",'const createRise=globalThis.__RISE;')
 .replace("import {STEP_SIZE,STEP_PASS,pathUnits,pathState,playMark,createPathView} from './path.js';",'const {STEP_SIZE,STEP_PASS,pathUnits,pathState,playMark,createPathView}=globalThis.__PATH;')
 .replace("import {createNews} from './news.js';",'const createNews=globalThis.__NEWS;')
 .replace("import {createPlanner} from './planner-ui.js?v=100';",'const createPlanner=globalThis.__PLANNER;')
 .replace("import {diagnostic} from './planner.js?v=100';",'const diagnostic=globalThis.__DIAGNOSTIC;')
 .replace("import {createCompanionUI} from './companion/ui.js';",'const createCompanionUI=globalThis.__COMPANION_UI;')
 .replace("import {gameLimits} from './game-limits.js';",'const gameLimits=globalThis.__GAME_LIMITS;')
 .replace("import {trainingDay,trainingLink,incomingTraining,selectTraining,dailyFive,personalPlan,weeklyLeaders} from './growth-model.js?v=37';",'const {trainingDay,trainingLink,incomingTraining,selectTraining,dailyFive,personalPlan,weeklyLeaders}=globalThis.__GROWTH_MODEL;')
  .replace("import('./growth.js?v=20')",'Promise.resolve(globalThis.__GROWTH)')
  .replace("import {playerLevel,prizeProgress,quizPosition,validQuiz} from './game-model.js?v=12';",'const {playerLevel,prizeProgress,quizPosition,validQuiz}=globalThis.__GAME_MODEL;')
 .replace("import {ARENA_PASS,ARENA_SUBJECTS,arenaSubject,arenaJourneyStep,learningArenaSteps} from './arena-journey.js';",'const {ARENA_PASS,ARENA_SUBJECTS,arenaSubject,arenaJourneyStep,learningArenaSteps}=globalThis.__ARENA_JOURNEY;')
 .replace("import('./game.js?v=46')",'Promise.resolve(globalThis.__GAME)')
 .replace("import {COMPETITIONS,COMPETITION_REWARDS,competitionAlias} from './competition-model.js';",'const {COMPETITIONS,COMPETITION_REWARDS,competitionAlias}=globalThis.__COMPETITIONS;')
 .replace("import {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS,ARENA_STUDY_TOPICS} from './arena-topics.js';",'const {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS,ARENA_STUDY_TOPICS}=globalThis.__ARENA_TOPICS;')
 .replace("import {ARENA_STUDY_NOTES} from './arena-study.js';",'const ARENA_STUDY_NOTES=globalThis.__ARENA_STUDY_NOTES;')
 .replace("import {profileId,profilePair,profileLocked,nextProfileChange} from './profile-combinations.js';",'const {profileId,profilePair,profileLocked,nextProfileChange}=globalThis.__PROFILE_COMBINATIONS;')
 .replace("import('./cloud.js')",'Promise.resolve(globalThis.__CLOUD)')
 .replaceAll('Date.now()','globalThis.__NOW()');
const settle=async()=>{for(let i=0;i<15;i++)await new Promise(resolve=>setImmediate(resolve));};
const question=(id='launch-q',extra={})=>({id,subject:'mathematics',topic:'equations',text:'2 + 2?',type:'singleChoice',difficulty:'easy',points:1,options:[{id:'A',text:'4'},{id:'B',text:'5'}],correctAnswers:['A'],explanation:'2 + 2 = 4.',...extra});
function activeSession(extra={}){
 const now=Date.now();
 return {id:'launch-session',mode:'quick',scoringVersion:2,questions:[question()],answers:{},index:0,startedAt:now,endsAt:now+120000,flagged:[],motivatedHour:0,motivatedSubjects:[],warnings:[],...extra};
}
const account=()=>({uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test',telegram:true,used:0});
async function harness({seed={},raw={},legacy={},user=null,reserve=async()=>{},deferBanks=false,materials=null,now=()=>Date.now()}={}){
 const w=new Window({url:'https://talapker.test/',settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}});
 w.document.body.innerHTML='<div id="app"></div><div id="toast" hidden></div><dialog id="modal"></dialog>';
 w.__MODEL={...model,buildFullExam:()=>[question()],buildPractice:()=>[question()]};
 w.__GAME_MODEL=gameModel;w.__GAME={gameStatus:async()=>({progress:{days:0,lastDay:-1}})};w.__COINS={coinState:async()=>({wallet:{balance:0,earned:0,spent:0},prizes:[],events:[],orders:[]})};w.__GROWTH_MODEL=growthModel;w.__PAYMENT=paymentModel;w.__ADMIN_METRICS_MODEL=adminMetricsModel;w.__ADMIN_METRICS_VIEW=adminMetricsView;w.__ADMIN_METRICS_CLOUD={recordMetric:async()=>{}};w.__SUBSCRIPTION=subscription;w.__PRIZE_MODEL=prizeModel;w.__PRO_PROGRESS=proProgress;w.__GAME_LIMITS=gameLimits;w.__STUDY_REWARDS=studyRewards;w.__ARENA_JOURNEY=arenaJourney;w.__ARENA_TOPICS=arenaTopics;w.__ARENA_STUDY_NOTES=ARENA_STUDY_NOTES;w.__COMPETITIONS=competitionModel;w.__PROFILE_COMBINATIONS=profileCombinations;w.__TELEGRAM={telegramLink,telegramConfig,parseFiveInvite,fiveLink};w.__LIVE_UI=liveQuizUI;w.__LIVE_CODE=validLiveCode;w.__NOW=now;
 w.__CLOUD={ready:Promise.resolve(),currentUser:()=>user,wallet:async()=>user,claimReferral:async()=>{},profileSelection:async id=>({id,changedAt:null}),reserveTest:reserve,paymentState:async()=>({settings:{enabled:false},orders:[],queue:[],admin:false}),errorMessage:error=>error.message};
 w.__FAMILY=createFamily;w.__GUIDANCE=createGuidance;w.__CITY=createCity;w.__ALBUM=createAlbumUI;w.__RISE=createRise;w.__PATH=learningPath;w.__NEWS=createNews;w.__COMPANION_UI=createCompanionUI;w.__PLANNER=createPlanner;w.__DIAGNOSTIC=diagnostic;
  w.scrollTo=()=>{};w.setInterval=()=>1;
 const pendingBanks=[];
 w.fetch=async url=>{
  const path=String(url).split('?')[0];
  if(materials&&path==='data/materials.json')return new w.Response(JSON.stringify(await materials()),{status:200});
  if(deferBanks&&path!=='data/catalog.json')await new Promise(resolve=>pendingBanks.push(resolve));
  return new w.Response(path==='data/catalog.json'?'{"total":1,"subjects":{"mathematics":1}}':'[]',{status:200});
 };
 const storage=w.localStorage;
 for(const [key,value] of Object.entries({welcomed:true,...seed}))storage.setItem(`talapker_${key}`,JSON.stringify(value));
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
  await h.click('[data-action="all-open"]');await h.click('#modal [data-page="more"]');
  assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');
  await h.click('.page-back');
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
 const h=await harness({seed:{profiles:{invalid:true},history:{invalid:true},active:{id:'old-test',questions:'corrupted'}},raw:{recentQuestionIds:'{broken json'}});
 try{
  await h.click('[data-action="all-open"]');await h.click('#modal [data-page="more"]');
  assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');
  assert.ok(h.w.document.querySelector('.profile-selector'));
  await h.click('[data-action="setup-quick"]');await h.click('[data-action="start"]');
  assert.ok(h.w.document.querySelector('.question-card'));
 }finally{await h.close();}
});

test('malformed legacy history is ignored instead of preventing application startup',async()=>{
 const h=await harness({legacy:{attempt_history_v1:{invalid:true}}});
 try{await h.click('[data-action="all-open"]');await h.click('#modal [data-page="more"]');assert.ok(h.w.document.querySelector('[data-action="setup-quick"]'));assert.equal(h.w.document.querySelector('.mini-stat strong').textContent,'0');}finally{await h.close();}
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


test('previously downloaded lessons survive a failed refresh and update on retry without losing completion',async()=>{
 const lesson={id:'history-first',subject:'history',title:'Бірінші сабақ',summary:'Сабақ мәтіні',notes:[]};
 const first=await harness({materials:()=>[lesson]});
 let cached;
 try{
  cached=first.read('materialLibrary');
  assert.deepEqual(cached,[lesson]);
 }finally{await first.close();}
 let offline=true;
 const h=await harness({seed:{materialLibrary:cached},materials:()=>{
  if(offline)throw new Error('offline');
  return [lesson,{...lesson,id:'history-next',title:'Келесі тақырып'}];
 }});
 try{
  await h.click('[data-action="all-open"]');await h.click('#modal [data-page="more"]');
  await h.click('.study-hero [data-action="study-continue"]');
  assert.ok(h.w.document.querySelector('#study-history-first[open]'));
  assert.match(h.w.document.querySelector('.page-materials [role="status"]').textContent,/Сақталған сабақтар/);
  await h.click('#study-history-first [data-action="study-complete"]');
  offline=false;
  await h.click('[data-action="study-retry"]');
  assert.equal(h.read('materialLibrary').length,2);
  assert.deepEqual(h.read('studyProgress').completed,['history-first']);
  assert.equal(h.w.document.querySelector('.study-overview [role="progressbar"]').getAttribute('aria-valuenow'),'1');
  assert.match(h.w.document.querySelector('.study-overview-copy').textContent,/Келесі тақырып/);
  assert.equal(h.w.document.querySelector('[data-action="study-retry"]'),null);
 }finally{await h.close();}
});

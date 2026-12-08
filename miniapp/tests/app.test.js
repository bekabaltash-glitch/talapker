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
import {telegramLink,telegramConfig} from '../telegram-config.js';
import {liveQuizUI} from '../live-quiz-ui.js';
import {validLiveCode} from '../live-quiz-model.js';

import * as studyRewards from '../study-rewards.js';
import {createCompanionUI} from '../companion/ui.js';
import {freshState as freshCompanionState} from '../companion/model.js';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8')
  .replace(/^import .*?;\n/,'const {SUBJECTS,COMBINATIONS,TOPICS,UNT_SPECIFICATION,topicName,isMulti,shuffle,buildFullExam,buildPractice,isCorrect,questionScore,scoreSession,motivationDue,subjectCompleted,formatTime}=globalThis.__MODEL;\n')
  .replace("import {telegramLink as telegramUrl,telegramConfig} from './telegram-config.js';",'const {telegramLink:telegramUrl,telegramConfig}=globalThis.__TELEGRAM;')
  .replace("import {liveQuizUI} from './live-quiz-ui.js';",'const liveQuizUI=globalThis.__LIVE_UI;')
  .replace("import {validLiveCode} from './live-quiz-model.js';",'const validLiveCode=globalThis.__LIVE_CODE;')
  .replace("import('./live-quiz.js?v=24')",'Promise.resolve(globalThis.__LIVE_API)')
  .replace("import {PACKAGES,SUBSCRIPTION_PLANS,DUEL_TICKET_PACKAGES,duelTicketOffer,paymentStatus,formatKzt} from './payment-model.js';",'const {PACKAGES,SUBSCRIPTION_PLANS,DUEL_TICKET_PACKAGES,duelTicketOffer,paymentStatus,formatKzt}=globalThis.__PAYMENT;')
 .replace("import {proProgress} from './pro-progress.js';",'const proProgress=globalThis.__PRO_PROGRESS;')
 .replace("import {BUILTIN_PRIZES,PRIZE_SLOTS,STARTER_PRIZE_PRICES,STARTER_PRIZE_DAYS,PRIZE_MIN_DAYS,PRIZE_BASE_TOKENS,prizeMinimumDays,prizeReady,prizeShelf,safePrizeUrl,deliveryAddress} from './prize-model.js?v=36';",'const {BUILTIN_PRIZES,PRIZE_SLOTS,STARTER_PRIZE_PRICES,STARTER_PRIZE_DAYS,PRIZE_MIN_DAYS,PRIZE_BASE_TOKENS,prizeMinimumDays,prizeReady,prizeShelf,safePrizeUrl,deliveryAddress}=globalThis.__PRIZE_MODEL;')
 .replace("import {REFERRAL_PLUS_FRIENDS,REFERRAL_PLUS_DAYS} from './subscription.js';",'const {REFERRAL_PLUS_FRIENDS,REFERRAL_PLUS_DAYS}=globalThis.__SUBSCRIPTION;')
 .replace("import {METRIC_SECTIONS,metricRange,summarizeMetrics} from './admin-metrics-model.js';",'const {METRIC_SECTIONS,metricRange,summarizeMetrics}=globalThis.__ADMIN_METRICS_MODEL;')
 .replace("import {adminMetricsContent,adminMetricsCSV} from './admin-metrics-view.js';",'const {adminMetricsContent,adminMetricsCSV}=globalThis.__ADMIN_METRICS_VIEW;')
 .replace("import('./admin-metrics-cloud.js')",'Promise.resolve(globalThis.__ADMIN_METRICS_CLOUD)')
 .replace("import {STUDY_REWARD_LIMITS,DAILY_QUIZ_MAXIMUM,REWARD_GOAL_COST,studyRewardDaysFor} from './study-rewards.js';",'const {STUDY_REWARD_LIMITS,DAILY_QUIZ_MAXIMUM,REWARD_GOAL_COST,studyRewardDaysFor}=globalThis.__STUDY_REWARDS;')
 .replace("import {createCompanionUI} from './companion/ui.js';",'const createCompanionUI=globalThis.__COMPANION_UI;')
 .replace("import {gameLimits} from './game-limits.js';",'const gameLimits=globalThis.__GAME_LIMITS;')
  .replace("import {trainingDay,trainingLink,incomingTraining,selectTraining,personalPlan,weeklyLeaders} from './growth-model.js?v=36';",'const {trainingDay,trainingLink,incomingTraining,selectTraining,personalPlan,weeklyLeaders}=globalThis.__GROWTH_MODEL;')
  .replace("import('./growth.js?v=20')",'Promise.resolve(globalThis.__GROWTH)')
  .replace("import {playerLevel,prizeProgress,quizPosition,validQuiz} from './game-model.js?v=12';",'const {playerLevel,prizeProgress,quizPosition,validQuiz}=globalThis.__GAME_MODEL;')
 .replace("import {ARENA_QUIZZES,ARENA_PASS,ARENA_SUBJECTS,arenaSubject,arenaJourneyStep} from './arena-journey.js';",'const {ARENA_QUIZZES,ARENA_PASS,ARENA_SUBJECTS,arenaSubject,arenaJourneyStep}=globalThis.__ARENA_JOURNEY;')
 .replace("import('./game.js?v=46')",'Promise.resolve(globalThis.__GAME)')
 .replace("import {COMPETITIONS,COMPETITION_REWARDS,competitionAlias} from './competition-model.js';",'const {COMPETITIONS,COMPETITION_REWARDS,competitionAlias}=globalThis.__COMPETITIONS;')
 .replace("import {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS,ARENA_STUDY_TOPICS} from './arena-topics.js';",'const {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS,ARENA_STUDY_TOPICS}=globalThis.__ARENA_TOPICS;')
 .replace("import {ARENA_STUDY_NOTES} from './arena-study.js';",'const ARENA_STUDY_NOTES=globalThis.__ARENA_STUDY_NOTES;')
 .replace("import {profileId,profilePair,profileLocked,nextProfileChange} from './profile-combinations.js';",'const {profileId,profilePair,profileLocked,nextProfileChange}=globalThis.__PROFILE_COMBINATIONS;')
 .replace("import('./cloud.js')",'Promise.resolve(globalThis.__CLOUD)')
  .replace("import('./coins.js?v=34')",'Promise.resolve(globalThis.__COINS)');
const settle=async()=>{for(let i=0;i<15;i++)await new Promise(r=>setImmediate(r));};
async function harness(seed={},cloudUser=null,legacySeed={}){
  const w=new Window({url:'https://talapker.test/',settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}});
  w.document.body.innerHTML='<div id="app"></div><div id="toast" hidden></div><dialog id="modal"></dialog>';
  w.__MODEL=model;w.__GAME_MODEL=gameModel;w.__GAME={gameStatus:async()=>({progress:{days:0,lastDay:-1}})};w.__COINS={coinState:async()=>({wallet:{balance:0,earned:0,spent:0},prizes:[],events:[],orders:[]})};w.__GROWTH_MODEL=growthModel;w.__PAYMENT=paymentModel;w.__ADMIN_METRICS_MODEL=adminMetricsModel;w.__ADMIN_METRICS_VIEW=adminMetricsView;w.__ADMIN_METRICS_CLOUD={recordMetric:async()=>{}};w.__SUBSCRIPTION=subscription;w.__PRIZE_MODEL=prizeModel;w.__PRO_PROGRESS=proProgress;w.__GAME_LIMITS=gameLimits;w.__STUDY_REWARDS=studyRewards;w.__ARENA_JOURNEY=arenaJourney;w.__ARENA_TOPICS=arenaTopics;w.__ARENA_STUDY_NOTES=ARENA_STUDY_NOTES;w.__COMPETITIONS=competitionModel;w.__PROFILE_COMBINATIONS=profileCombinations;w.__TELEGRAM={telegramLink,telegramConfig};w.__LIVE_UI=liveQuizUI;w.__LIVE_CODE=validLiveCode;w.__CLOUD={ready:Promise.resolve(),currentUser:()=>cloudUser,wallet:async()=>cloudUser,claimReferral:async()=>{},profileSelection:async id=>({id,changedAt:null}),paymentState:async()=>({settings:{enabled:true,cardNumber:'4242424242424242'},orders:[],queue:[],admin:!!cloudUser?.isAdmin}),errorMessage:e=>e.message};
  w.__COMPANION_UI=createCompanionUI;
  w.scrollTo=()=>{};w.setInterval=()=>1;
  w.fetch=async url=>new w.Response(readFileSync(new URL('../'+String(url).split('?')[0],import.meta.url),'utf8'),{status:200});
  for(const [key,value] of Object.entries(seed))w.localStorage.setItem(`talapker_${key}`,JSON.stringify(value));
  for(const [key,value] of Object.entries(legacySeed))w.localStorage.setItem(`flutter.${key}`,JSON.stringify(value));
  w.eval(source);await settle();
  const click=async selector=>{const el=w.document.querySelector(selector);assert.ok(el,`Missing control ${selector}`);el.click();await settle();};
  return {w,click,close:()=>w.happyDOM.abort()};
}
test('test and quiz lead the dashboard with study, live and competitions still available',async()=>{
  const {w,close}=await harness();
  try{
    assert.ok(w.document.querySelector('.topbar + .start-actions [data-action="setup-full"]'));
    assert.ok(w.document.querySelector('.start-actions [data-action="quiz-open"]'));
    assert.ok(w.document.querySelector('.study-hero [data-action="study-continue"]'));
    assert.ok(w.document.querySelector('.home-events [data-page="competitions"]'));
    assert.ok(w.document.querySelector('.home-events [data-page="live"]'));
    assert.equal(w.document.querySelector('.home-more').open,false);
    assert.ok(w.document.querySelector('.test-hero [data-action="setup-full"]'));
    assert.equal(w.document.querySelectorAll('.format-card').length,3);
    assert.equal(w.document.querySelectorAll('.sidebar nav button').length,5);
    assert.ok(w.document.querySelector('.resources[data-page="materials"]'));
  }finally{await close();}
});
test('assessment preparation follows the chosen subjects and topic without starting an attempt',async()=>{
 const {w,click,close}=await harness({profileChoice:{id:'biology_chemistry',changedAt:null}});
 const modal=w.document.querySelector('#modal');
 try{
  await click('[data-action="setup-full"]');
  const full=[...modal.querySelectorAll('.prep-subject>summary')].map(item=>item.textContent);
  assert.deepEqual(full,['history','reading','mathLiteracy','biology','chemistry'].map(id=>model.SUBJECTS[id]));
  assert.equal(w.localStorage.getItem('talapker_active'),null);
  await click('#modal [data-action="close-modal"]');
  await click('[data-action="setup-subject"]');
  const picker=modal.querySelector('#setup-subject');
  picker.value='physics';picker.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.equal(modal.querySelector('.prep-subject>summary').textContent,'Физика');
  await click('#modal [data-action="spec-topics"]');
  await click('#modal [data-action="topic-practice"]');
  const unit=model.UNT_SPECIFICATION.physics.topics[0];
  assert.equal(modal.querySelector('.prep-scope').textContent,unit.label);
  assert.equal(modal.querySelector('.prep-note').textContent,ARENA_STUDY_NOTES[arenaTopics.ARENA_STUDY_TOPICS[unit.id]]);
  assert.equal(w.localStorage.getItem('talapker_active'),null);
  await click('#modal [data-action="close-modal"]');
  await click('[data-action="quiz-open"]');
  assert.match(modal.querySelector('.prep-note').textContent,/Пайыздың негізін/);
  assert.equal(w.localStorage.getItem('talapker_quizActive'),null);
  assert.equal(w.localStorage.getItem('talapker_guestQuizDay'),null);
 }finally{await close();}
});
test('completed lessons update the study path and the last open lesson resumes after reload',async()=>{
  const {w,click,close}=await harness();
  let progress;
  try{
    assert.equal(w.document.querySelector('.study-hero [role="progressbar"]').getAttribute('aria-valuenow'),'0');
    await click('.study-hero [data-action="study-continue"]');
    assert.ok(w.document.querySelector('#study-history_variant_analysis_2026[open] [data-action="material-practice"]'));
    await click('#study-history_variant_analysis_2026 [data-action="study-complete"]');
    assert.equal(w.document.querySelector('.study-overview [role="progressbar"]').getAttribute('aria-valuenow'),'1');
    assert.ok(w.document.querySelector('.study-step.is-done [data-study-module="history"]'));
    assert.ok(w.document.querySelector('.study-step.is-current [data-study-module="reading"]'));
    await click('#study-history_variant_analysis_2026 [data-action="study-continue"]');
    progress=JSON.parse(w.localStorage.getItem('talapker_studyProgress'));
    assert.deepEqual(progress,{lastId:'reading_strategy',completed:['history_variant_analysis_2026']});
  }finally{await close();}
  const reloaded=await harness({studyProgress:progress});
  try{
    assert.equal(reloaded.w.document.querySelector('.study-hero [role="progressbar"]').getAttribute('aria-valuenow'),'1');
    assert.match(reloaded.w.document.querySelector('.study-hero-lesson').textContent,/Оқу сауаттылығы/);
    await reloaded.click('.study-hero [data-action="study-continue"]');
    assert.ok(reloaded.w.document.querySelector('#study-reading_strategy[open]'));
  }finally{await reloaded.close();}
});
test('quick test can be completed and shows real score, weak topics, explanations and history',async()=>{
  const {w,click,close}=await harness();
  try{
    await click('[data-action="setup-quick"]');await click('[data-action="start"]');
    assert.ok(w.document.querySelector('.question-card'));
    let active=JSON.parse(w.localStorage.getItem('talapker_active'));
    assert.equal(active.questions.length,10);
    for(let i=0;i<10;i++){
      active=JSON.parse(w.localStorage.getItem('talapker_active'));
      const q=active.questions[active.index];
      // One correct question; all others deliberately wrong for meaningful analysis.
      const option=i===0?q.correctAnswers[0]:q.options.find(o=>!q.correctAnswers.includes(o.id)).id;
      await click(`[data-action="answer"][data-option="${option}"]`);
      if(i<9)await click('[data-action="next"]');
    }
    await click('.exam-top [data-action="finish"]');await click('[data-action="confirm-finish"]');
    const attempts=JSON.parse(w.localStorage.getItem('talapker_history'));
    assert.equal(attempts.length,1);assert.equal(attempts[0].incorrect+attempts[0].correct,10);
    assert.ok(w.document.querySelector('.result-score-card'));
    assert.ok(w.document.querySelector('.weak-row'));
    assert.ok(w.document.querySelector('.review-item'));
    assert.equal(w.localStorage.getItem('talapker_active'),null);
    await click('[data-action="nav"][data-page="stats"]');
    assert.ok(w.document.querySelector('.history-row'));
  }finally{await close();}
});
test('answer selection survives leaving a test and resuming it',async()=>{
  const {w,click,close}=await harness();
  try{
    await click('[data-action="setup-quick"]');await click('[data-action="start"]');
    await click('[data-action="answer"][data-option="A"]');
    await click('[data-action="leave-exam"]');await click('[data-action="leave-confirmed"]');
    assert.ok(w.document.querySelector('[data-action="resume"]'));
    await click('[data-action="resume"]');
    assert.equal(w.document.querySelector('[data-option="A"]').getAttribute('aria-pressed'),'true');
  }finally{await close();}
});
test('guest receives one full test while free practice remains available afterward',async()=>{
  const {w,click,close}=await harness({guestUsed:true});
  try{
    await click('[data-action="setup-full"]');await click('[data-action="start"]');
    assert.ok(w.document.querySelector('[data-action="open-telegram"]'));
    assert.equal(w.localStorage.getItem('talapker_active'),null);
    await click('[data-action="nav"][data-page="home"]');
    await click('[data-action="setup-quick"]');await click('[data-action="start"]');
    assert.ok(w.document.querySelector('.question-card'));
  }finally{await close();}
});
test('an expired test is scored automatically without adding extra time',async()=>{
  const q={id:'q',subject:'mathematics',topic:'equations',text:'2 + 2?',type:'singleChoice',difficulty:'easy',points:1,options:[{id:'A',text:'4'},{id:'B',text:'5'}],correctAnswers:['A'],explanation:'2 + 2 = 4.'};
  const now=Date.now(),active={id:'expired-session-123',mode:'quick',questions:[q],answers:{q:['A']},startedAt:now-90000,endsAt:now-1000,index:0,flagged:[],motivatedHour:0,motivatedSubjects:[],warnings:[]};
  const {w,close}=await harness({active});
  try{await new Promise(r=>setTimeout(r,20));await settle();const h=JSON.parse(w.localStorage.getItem('talapker_history'));assert.equal(h[0].score,1);assert.equal(h[0].seconds,89);assert.ok(w.document.querySelector('.result-score-card'));}finally{await close();}
});
test('cloud failures do not prevent a visitor from starting free practice',async()=>{
  const {w,click,close}=await harness();
  try{w.__CLOUD.wallet=async()=>{throw new Error('offline');};await click('[data-action="setup-daily"]');await click('[data-action="start"]');assert.ok(w.document.querySelector('.question-card'));}finally{await close();}
});
test('hourly motivation remains visible when it coincides with a time warning',async()=>{
  const q={id:'q',subject:'mathematics',topic:'equations',text:'2 + 2?',type:'singleChoice',difficulty:'easy',points:1,options:[{id:'A',text:'4'},{id:'B',text:'5'}],correctAnswers:['A'],explanation:'4'};
  const now=Date.now(),active={id:'motivation-session-123',mode:'full',questions:[q],answers:{},startedAt:now-10800001,endsAt:now+3599999,index:0,flagged:[],motivatedHour:0,motivatedSubjects:[],warnings:[]};
  const {w,click,close}=await harness({active});
  try{await click('[data-action="resume"]');assert.ok(w.document.querySelector('#toast.motivational'));const saved=JSON.parse(w.localStorage.getItem('talapker_active'));assert.equal(saved.motivatedHour,3);assert.ok(saved.warnings.includes(60));}finally{await close();}
});
test('the previous Flutter profile selection and attempt history remain available',async()=>{
  const oldAttempt={id:'legacy-1',mode:'full',completedAt:'2026-10-27T12:00:00Z',score:80,maxScore:140,correct:70,incorrect:40,unanswered:10,durationSeconds:3600,bySubject:{mathematics:30},subjectMaximums:{mathematics:50}};
  const {w,click,close}=await harness({},null,{profile_combination:'biology_chemistry',attempt_history_v1:JSON.stringify([oldAttempt])});
  try{
    assert.match(w.document.querySelector('.profile-selector').textContent,/Биология \+ Химия/);
    await click('[data-page="stats"]');assert.match(w.document.querySelector('.history-score').textContent,/80/);
  }finally{await close();}
});
test('one combination change locks home, settings and full-test setup after reloading',async()=>{
 const {w,click,close}=await harness();
 let saved;
 try{
  await click('[data-action="setup-full"]');
  await click('#modal [data-action="profiles"]');
  w.document.querySelector('#profile-select').value='biology_chemistry';
  await click('[data-action="save-profiles"]');
  assert.match(w.document.querySelector('#modal').textContent,/Биология \+ Химия/);
  assert.ok(w.document.querySelector('#modal [data-action="start"]'));
  await click('#modal [data-action="profiles"]');
  assert.equal(w.document.querySelector('#profile-select').disabled,true);
  assert.equal(w.document.querySelector('[data-action="save-profiles"]'),null);
  saved=JSON.parse(w.localStorage.getItem('talapker_profileChoice'));
 }finally{await close();}
 const reload=await harness({profileChoice:saved});
 try{
  assert.match(reload.w.document.querySelector('.profile-selector').textContent,/Биология \+ Химия/);
  await reload.click('[data-page="profile"]');
  await reload.click('[data-action="profiles"]');
  assert.equal(reload.w.document.querySelector('#profile-select').disabled,true);
  assert.match(reload.w.document.querySelector('#modal').textContent,/Алматы уақытымен 00:00/);
 }finally{await reload.close();}
});
test('a signed-in learner saves a first name before continuing and sees it under the same account',async()=>{
  const account={uid:'tg_'+'a'.repeat(32),telegram:true,displayName:'Telegram name',profileName:null,credits:[],rewards:[]};
  const {w,click,close}=await harness({},account);
  let stored,attempts=0;
  w.__CLOUD.registerProfileName=async(uid,value)=>{
    assert.equal(uid,account.uid);
    if(++attempts===1)throw new Error('Қайта байқап көр.');
    return stored=value.trim();
  };
  try{
    const prompt=w.document.querySelector('#profile-name-prompt');
    assert.ok(prompt.open);
    prompt.querySelector('input').value=' Айсұлу ';
    const submit=()=>prompt.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
    submit();await settle();
    assert.match(prompt.querySelector('[role="alert"]').textContent,/Қайта байқап көр/);
    assert.equal(prompt.querySelector('input').value,' Айсұлу ');
    assert.ok(prompt.open);
    submit();await settle();
    assert.equal(w.document.querySelector('#profile-name-prompt'),null);
    await click('[data-page="profile"]');
    assert.equal(w.document.querySelector('.account-name').textContent,'Айсұлу');
    assert.equal(w.document.querySelector('.profile-account-id code').textContent,account.uid);
  }finally{await close();}
  const reopened=await harness({}, {...account,profileName:stored});
  try{
    assert.equal(reopened.w.document.querySelector('#profile-name-prompt'),null);
    await reopened.click('[data-page="profile"]');
    assert.equal(reopened.w.document.querySelector('.account-name').textContent,'Айсұлу');
  }finally{await reopened.close();}
});

test('the profile shows the account ID below the name and copies it in full',async()=>{
  const account={uid:'tg_'+'a'.repeat(32),telegram:true,displayName:'Айша',username:'aisha',credits:[],rewards:[]};
  const {w,click,close}=await harness({},account);
  const copied=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>copied.push(value)}});
  try{
    await click('[data-page="profile"]');
    const name=w.document.querySelector('.account-name');
    const idRow=name.nextElementSibling;
    assert.equal(name.textContent,account.displayName);
    assert.equal(idRow.querySelector('code').textContent,account.uid);
    assert.equal(w.document.querySelectorAll('[data-action="copy-support-code"]').length,1);
    assert.equal(idRow.querySelector('button').getAttribute('aria-label'),'ID-ді көшіру');
    await click('.profile-account-id [data-action="copy-support-code"]');
    assert.deepEqual(copied,[account.uid]);
    assert.match(w.document.querySelector('#toast').textContent,/Көшірілді/);
  }finally{await close();}
});

test('profile uses Telegram entry and never asks for email or password',async()=>{
  const {w,click,close}=await harness();
  try{await click('[data-page="profile"]');assert.ok(w.document.querySelector('[data-action="open-telegram"]'));assert.equal(w.document.querySelector('.profile-account-id'),null);assert.equal(w.document.querySelectorAll('input[type="email"],input[type="password"]').length,0);assert.match(w.document.querySelector('[data-action="open-telegram"]').href,/t\.me\/talapker_unt_bot\/test\?startapp/);}finally{await close();}
});
test('referral links launch the Telegram Mini App with a start parameter',async()=>{
  const account={uid:'tg_'+ 'a'.repeat(32),displayName:'Талапкер',username:'student',telegram:true,credits:['welcome'],rewards:[],used:0};
  const {w,click,close}=await harness({},account);
  try{await click('[data-page="invite"]');const link=w.document.querySelector('#share-link').value;assert.equal(link,`https://t.me/talapker_unt_bot/test?startapp=ref_${account.uid}`);assert.doesNotMatch(w.document.querySelector('.main').textContent,/email|Email|құпиясөз/);}finally{await close();}
});

test('packages offer 20, 30 and 40 percent savings with no exposed recipient name',async()=>{
 const {w,click,close}=await harness({}, {uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test'});
 try{await click('[data-page="payments"]');const grid=w.document.querySelector('[data-package="single"]').parentElement;assert.equal(grid.querySelectorAll('.package-option').length,4);for(const price of ['800','1 400','2 400'])assert.ok(grid.textContent.replaceAll(' ',' ').includes(price));assert.match(grid.textContent,/40%/);assert.doesNotMatch(w.document.body.textContent,/4242424242424242/);}finally{await close();}
});
test('duel shop prices larger packs at a lower rate and opens the selected checkout',async()=>{
 const account={uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test'};
 const {w,click,close}=await harness({},account);
 let selected;
 w.__CLOUD.createPayment=async id=>{selected=id;return {code:'TP-ABCDEFGH',reused:false};};
 w.__CLOUD.paymentState=async()=>({settings:{enabled:true},orders:[],queue:[],duelTickets:3});
 try{
  await click('[data-page="payments"]');
  const shop=w.document.querySelector('#duel-ticket-shop');
  assert.match(shop.textContent,/3 билет бар/);
  const expected=[[1,50,50,0],[5,200,40,20],[10,350,35,30],[20,600,30,40]];
  for(const [count,total,unit,discount] of expected){
   const card=shop.querySelector('[data-package="duel'+count+'"]');
   assert.equal(card.querySelector('strong').textContent,count+' билет');
   assert.equal(card.querySelector('b').textContent,total+' ₸');
   assert.equal(card.querySelector('small').textContent,unit+' ₸ / билет');
   assert.equal(card.querySelector('.chip')?.textContent,discount?'−'+discount+'%':undefined);
  }
  await click('[data-package="duel20"]');
  assert.equal(selected,'duel20');
 }finally{await close();}
});
test('claiming a transfer only requests review and never grants test credit',async()=>{
 const account={uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test'},order={id:'TP-ABCDEFGH',quantity:5,amountKzt:800,status:'pending'};
 const {w,click,close}=await harness({},account);let approved=0;
 w.__CLOUD.paymentState=async()=>({settings:{enabled:true,cardNumber:'4242424242424242'},orders:[order],queue:[],admin:false});
 w.__CLOUD.changePayment=async(code,status)=>{assert.equal(code,order.id);order.status=status;};w.__CLOUD.approvePayment=async()=>{approved++;};
 try{await click('[data-page="payments"]');assert.doesNotMatch(w.document.body.textContent,/4242424242424242/);await click('[data-action="submit-payment"]');assert.match(w.document.querySelector('.payment-active').textContent,/Растау күтілуде/);assert.equal(approved,0);assert.deepEqual(account.credits,['welcome']);assert.equal(w.document.querySelectorAll('[data-action="review-payment"]').length,0);}finally{await close();}
});
test('administrator must attest to a bank-confirmed transfer before approving',async()=>{
 const account={uid:paymentModel.PAYMENT_ADMIN_UID,isAdmin:true,credits:['welcome'],rewards:[],displayName:'Owner'},order={id:'TP-ABCDEFGH',quantity:20,amountKzt:2400,status:'submitted'};
 const {w,click,close}=await harness({},account);let calls=0;
 w.__CLOUD.paymentState=async()=>({settings:{enabled:true},orders:[],queue:calls?[]:[order],admin:true});w.__CLOUD.approvePayment=async(code,reference)=>{assert.equal(code,order.id);assert.equal(reference,'BANK123456');calls++;};
 try{await click('[data-page="profile"]');await click('[data-page="admin"]');await click('[data-action="review-payment"]');await click('[data-action="confirm-payment"]');assert.equal(calls,0);assert.match(w.document.querySelector('#payment-action-error').textContent,/Kaspi/);w.document.querySelector('#bank-reference').value='BANK123456';w.document.querySelector('#bank-confirmed').checked=true;await click('[data-action="confirm-payment"]');assert.equal(calls,1);assert.equal(w.document.querySelector('#modal').open,false);}finally{await close();}
});

 test('resume identifies the actual practice format instead of relabeling it as a full exam',async()=>{
 const {w,click,close}=await harness();
 try{await click('[data-action="setup-quick"]');await click('[data-action="start"]');await click('[data-action="answer"][data-option="A"]');await click('[data-action="next"]');await click('[data-action="leave-exam"]');await click('[data-action="leave-confirmed"]');const resume=w.document.querySelector('.resume-card');assert.match(resume.textContent,/Жылдам тест/);assert.match(resume.textContent,/1\/10/);assert.match(resume.textContent,/2-сұрақтан/);assert.ok(w.document.querySelector('.test-hero [data-action="setup-full"]'));await click('.resume-card [data-action="resume"]');assert.match(w.document.querySelector('.question-position').textContent,/Сұрақ 2/);}finally{await close();}
 });
 test('question map filters unanswered and flagged questions and jumps without losing answers',async()=>{
 const {w,click,close}=await harness();
 try{await click('[data-action="setup-quick"]');await click('[data-action="start"]');await click('[data-action="answer"][data-option="A"]');await click('[data-action="flag"]');await click('[data-action="question-map"]');assert.equal(w.document.querySelectorAll('[data-action="map-jump"]').length,10);await click('[data-filter="unanswered"]');assert.equal(w.document.querySelectorAll('[data-action="map-jump"]').length,9);assert.equal(w.document.querySelector('[data-action="map-jump"][data-index="0"]'),null);await click('[data-filter="flagged"]');assert.equal(w.document.querySelectorAll('[data-action="map-jump"]').length,1);await click('[data-action="map-jump"][data-index="0"]');assert.equal(w.document.querySelector('#modal').open,false);assert.equal(w.document.querySelector('[data-option="A"]').getAttribute('aria-pressed'),'true');await click('[data-action="finish"]');await click('[data-action="review-unanswered"]');assert.equal(w.document.querySelectorAll('[data-action="map-jump"]').length,9);assert.equal(w.document.querySelector('[data-filter="unanswered"]').getAttribute('aria-pressed'),'true');await click('[data-action="map-jump"][data-index="1"]');assert.match(w.document.querySelector('.question-position').textContent,/Сұрақ 2/);assert.match(w.document.querySelector('.exam-overview').textContent,/1 \/ 10/);}finally{await close();}
 });
test('question inventory shows real published counts for every subject and the intensive preflight',async()=>{
 const {w,click,close}=await harness();
 try{await click('[data-action="question-catalog"]');assert.match(w.document.querySelector('#modal').textContent,/Әр пәнде кемінде 500/);assert.equal(w.document.querySelectorAll('.catalog-list>div').length,16);for(const node of w.document.querySelectorAll('.catalog-list strong'))assert.ok(Number(node.textContent.replace(/\D/g,''))>=500);await click('[data-action="close-modal"]');await click('[data-action="setup-full"]');assert.match(w.document.querySelector('#modal').textContent,/12 жеңіл, 48 орташа, 60 күрделі/);}finally{await close();}
});

function reviewAttempt(){return model.scoreSession({id:'review-access-case',mode:'quick',scoringVersion:2,startedAt:Date.now()-60000,endsAt:Date.now()+60000,questions:[{id:'review-q',subject:'mathematics',topic:'equations',text:'Теңдеуді шешіңіз',type:'singleChoice',difficulty:'medium',points:1,options:[{id:'A',text:'SECRET-CORRECT'},{id:'B',text:'Мен таңдаған жауап'}],correctAnswers:['A'],explanation:'SECRET-EXPLANATION'}],answers:{'review-q':['B']}});}
test('free result keeps score and mistakes but never renders paid answer text or explanation',async()=>{
 const {w,click,close}=await harness({history:[reviewAttempt()]});
 try{await click('[data-page="stats"]');await click('[data-action="view-result"]');assert.ok(w.document.querySelector('.result-score-card'));assert.ok(w.document.querySelector('.review-locked'));assert.equal(w.document.querySelector('.answer-correct'),null);assert.doesNotMatch(w.document.body.innerHTML,/SECRET-CORRECT|SECRET-EXPLANATION/);await click('[data-action="subscribe-review"]');assert.match(w.document.querySelector('#modal').textContent,/2[\s,]?990/);assert.match(w.document.querySelector('#modal').textContent,/30 күн/);}finally{await close();}
});
test('only a verified current active subscription opens reviews; expiration and lookup failure relock them',async()=>{
 const user={uid:'tg_'+'a'.repeat(32),displayName:'Subscriber',telegram:true,credits:[],rewards:[],reviewExpiresAt:Date.now()+86400000};
 const {w,click,close}=await harness({history:[reviewAttempt()]},user);
 try{await click('[data-page="stats"]');await click('[data-action="view-result"]');assert.ok(w.document.querySelector('.review-unlocked'));assert.match(w.document.querySelector('.answer-correct').textContent,/SECRET-CORRECT/);assert.match(w.document.querySelector('.explanation').textContent,/SECRET-EXPLANATION/);
 user.reviewExpiresAt=Date.now()-1;await click('[data-action="nav"][data-page="stats"]');await click('[data-action="view-result"]');assert.ok(w.document.querySelector('.review-locked'));assert.equal(w.document.querySelector('.answer-correct'),null);
 user.reviewExpiresAt=Date.now()+86400000;w.__CLOUD.wallet=async()=>{throw new Error('offline');};await click('[data-action="check-review"]');assert.ok(w.document.querySelector('.review-locked'));assert.equal(w.document.querySelector('.answer-correct'),null);
 }finally{await close();}
});

test('coin shop shows genuine balance, earning policy and safe exchange confirmation',async()=>{
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,displayName:'Student',credits:[],rewards:[]};const {w,click,close}=await harness({},user);let exchanged=0;
 const state={wallet:{balance:100,earned:100,spent:0},events:[],prizes:[],orders:[],queue:[],admin:false};
 w.__COINS={coinState:async()=>state,exchangePrize:async(prize,id)=>{assert.equal(prize,'test');exchanged++;state.wallet.balance=50;state.orders=[{id,kind:'test',title:'1 толық тест',cost:50,status:'fulfilled'}];}};
 try{await click('[data-page="coins"]');assert.match(w.document.querySelector('.coin-wallet').textContent,/100/);assert.doesNotMatch(w.document.querySelector('.coin-earn').textContent,/112/);await click('[data-prize="test"]');assert.equal(exchanged,0);assert.match(w.document.querySelector('#modal').textContent,/50 токен/);await click('[data-action="coin-confirm-exchange"]');assert.equal(exchanged,1);assert.match(w.document.querySelector('.coin-order').textContent,/Берілді/);assert.match(w.document.querySelector('.coin-wallet').textContent,/50/);}finally{await close();}
});
test('a lost checkout reply survives reopening and reloading without a second charge', async()=>{
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,displayName:'Student',credits:[],rewards:[]};
 const key='exchange_'+user.uid+'_test',initial=await harness({},user);
 const state={wallet:{balance:500,earned:500,spent:0},events:[],prizes:[],orders:[]};
 let id;
 initial.w.__COINS={coinState:async()=>state,exchangePrize:async(_prize,orderId)=>{
  id=orderId;throw new Error('reply lost');
 }};
 try{
  await initial.click('[data-page="coins"]');await initial.click('[data-prize="test"]');
  await initial.click('[data-action="coin-confirm-exchange"]');
  assert.match(initial.w.document.querySelector('#coin-action-error').textContent,/reply lost/);
  assert.equal(JSON.parse(initial.w.localStorage.getItem('talapker_'+key)),id);
 }finally{await initial.close();}
 const retry=await harness({[key]:id},user);let finish,calls=0;
 retry.w.__COINS={coinState:async()=>state,exchangePrize:async(_prize,orderId)=>{
  assert.equal(orderId,id);calls++;await new Promise(resolve=>{finish=resolve});
  state.wallet.balance=450;state.orders=[{id,kind:'test',title:'1 толық тест',cost:50,status:'fulfilled'}];
 }};
 try{
  await retry.click('[data-page="coins"]');await retry.click('[data-prize="test"]');
  await retry.click('[data-action="coin-confirm-exchange"]');
  await retry.click('#modal [data-action="close-modal"]');await retry.click('[data-prize="test"]');
  assert.equal(retry.w.document.querySelector('#modal').open,false);
  assert.equal(calls,1);finish();await settle();
  assert.match(retry.w.document.querySelector('.coin-wallet').textContent,/450/);
  assert.match(retry.w.document.querySelector('.coin-order').textContent,/Берілді/);
  assert.equal(retry.w.localStorage.getItem('talapker_'+key),null);
 }finally{await retry.close();}
});

test('reopening a committed order shows the receipt even if no balance remains',async()=>{
 const user={uid:'account',credits:[],rewards:[]},id='11111111-1111-4111-8111-111111111111';
 const h=await harness({exchange_account_test:id},user);
 h.w.__COINS.coinState=async()=>({uid:user.uid,wallet:{balance:0},prizes:[],events:[],orders:[
  {id,kind:'test',prizeId:'test',title:'1 толық тест',cost:100,status:'fulfilled'}
 ]});
 try{
  await h.click('[data-page="coins"]');
  assert.match(h.w.document.querySelector('.coin-order').textContent,/Берілді/);
  assert.equal(h.w.localStorage.getItem('talapker_exchange_account_test'),null);
 }finally{await h.close();}
});

test('a late shop refresh cannot overwrite a newer wallet with a stale balance',async()=>{
 const user={uid:'account',credits:[],rewards:[]},h=await harness({},user);
 const state=balance=>({uid:user.uid,wallet:{balance},prizes:[],orders:[],events:[]});
 let finish;
 try{
  h.w.__COINS.coinState=async()=>new Promise(resolve=>{finish=resolve});
  await h.click('[data-page="coins"]');
  h.w.__COINS.coinState=async()=>state(300);
  await h.click('[data-action="coin-refresh"]');
  finish(state(100));await settle();
  assert.match(h.w.document.querySelector('.coin-wallet').textContent,/300/);
 }finally{await h.close();}
});

test('coin admin can add and hide a prize while ordinary students see no admin tab',async()=>{
 const user={uid:paymentModel.PAYMENT_ADMIN_UID,telegram:true,isAdmin:true,displayName:'Owner',credits:[],rewards:[]};const {w,click,close}=await harness({},user);const state={wallet:{balance:0},events:[],prizes:[],orders:[],queue:[],admin:true};let saved;
 w.__COINS={coinState:async()=>state,savePrize:async(id,p)=>{saved=p;state.prizes=[{id,...p}];}};
 try{await click('[data-page="coins"]');await click('[data-tab="admin"]');await click('[data-action="coin-edit-prize"]');w.document.querySelector('#prize-title').value='<b>Кітап</b>';w.document.querySelector('#prize-description').value='Оқуға арналған';w.document.querySelector('#prize-cost').value='500';w.document.querySelector('#prize-stock').value='2';await click('[data-action="coin-save-prize"]');assert.equal(saved.cost,500);assert.equal(saved.stock,2);assert.equal(w.document.querySelector('.page-coins h3 b'),null);await click('[data-action="coin-edit-prize"]');w.document.querySelector('#prize-active').checked=false;await click('[data-action="coin-save-prize"]');assert.equal(saved.active,false);state.admin=false;await click('[data-action="coin-refresh"]');assert.equal(w.document.querySelector('[data-tab="admin"]'),null);}finally{await close();}
});

test('personal five saves recoverable questions, requires every answer and retries a failed sync',async()=>{
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,credits:[],rewards:[],displayName:'Student'},h=await harness({},user);const {w,click,close}=h;let failed=true,days=0;
 w.__GROWTH={dashboard:async()=>({uid:user.uid,progress:{days,lastDay:days?modelDay():-1},rooms:[],groups:[]}),startPersonal:async questions=>({questionIds:questions.map(q=>q.id),createdAt:{seconds:(Date.now()-20000)/1000}}),submitTraining:async()=>{if(failed)throw new Error('Offline fixture');days++;return {score:3};}};
 function modelDay(){return growthModel.trainingDay();}
 try{
  await click('[data-page="training"]');
  await click('[data-action="training-personal"]');
  const active=JSON.parse(w.localStorage.getItem('talapker_active'));
  assert.equal(active.mode,'personal');
  assert.equal(active.questions.length,5);
  assert.equal(active.trainingOwner,user.uid);
  await click('.exam-top [data-action="finish"]');
  assert.match(w.document.querySelector('#modal').textContent,/түгел аяқта/);
  await click('[data-action="review-unanswered"]');
  await click('[data-action="map-jump"][data-index="0"]');
  for(const [i,q] of active.questions.entries()){
   const wrong=q.options.find(option=>!q.correctAnswers.includes(option.id));
   await click(`[data-option="${wrong.id}"]`);
   if(i<4)await click('[data-action="next"]');
  }
  await click('.exam-top [data-action="finish"]');
  await click('[data-action="confirm-finish"]');
  assert.match(w.document.querySelector('.training-result').textContent,/Offline fixture/);
  failed=false;
  await click('[data-action="training-sync-result"]');
  assert.equal(days,1);
  const saved=JSON.parse(w.localStorage.getItem('talapker_history'))[0];
  assert.equal(saved.trainingVerified,true);
  assert.equal(w.document.querySelectorAll('.review-unlocked .answer-correct').length,5);
  assert.equal(w.document.querySelectorAll('.review-unlocked .explanation').length,5);
  const opened=w.document.querySelector('.review-item');
  opened.open=true;
  w.document.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(w.document.querySelector('.review-item[open]'),opened);
  await click('[data-action="training-result-share"]');
  assert.match(w.document.querySelector('#modal').textContent,/Карточканы сақтау/);
 }finally{await close();}
});
test('paid duel review stays sealed until both finish, then follows the subscription gate',async()=>{
 const q=JSON.parse(readFileSync(new URL('../data/mathematics.json',import.meta.url),'utf8'))[0],uid='tg_'+'a'.repeat(32),rid='11111111-1111-4111-8111-111111111111',bad=q.options.find(o=>!q.correctAnswers.includes(o.id)).id;
 const attempt={id:'duel-result',mode:'duel',trainingId:rid,trainingOwner:uid,trainingVerified:true,score:0,maximum:q.points,completedAt:Date.now(),seconds:45,subjects:[],topics:[],questions:[q],answers:{[q.id]:[bad]}},user={uid,telegram:true,credits:[],rewards:[],reviewExpiresAt:Date.now()+86400000};const {w,click,close}=await harness({history:[attempt]},user);let complete=false;
 w.__GROWTH={dashboard:async()=>({uid,progress:{days:0,lastDay:-1},rooms:[],groups:[]}),challenge:async()=>({id:rid,kind:'duel',title:'Duel',subject:q.subject,member:true,complete,hostUid:uid,guestUid:'friend',doneUids:complete?[uid,'friend']:[uid],expiresAt:{seconds:(Date.now()+86400000)/1000},players:[],results:complete?[{uid,nickname:'Student',score:0,maximum:q.points,seconds:45}]:[]})};
 try{await click('[data-page="stats"]');await click('[data-action="view-result"]');assert.equal(w.document.querySelector('.answer-correct'),null);await click('[data-action="training-open-room"]');await click('[data-action="training-local-result"]');assert.equal(w.document.querySelector('.answer-correct'),null);complete=true;await click('[data-action="training-open-room"]');await click('[data-action="training-local-result"]');assert.ok(w.document.querySelector('.answer-correct'));}finally{await close();}
});
test('group creation and assignment keep setup inside the app with clear shared-name disclosure',async()=>{
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,credits:[],rewards:[],displayName:'Student'}, {w,click,close}=await harness({},user);let created=null,assigned=null;const gid='22222222-2222-4222-8222-222222222222';
 w.__GROWTH={dashboard:async()=>({uid:user.uid,progress:{days:0,lastDay:-1},rooms:[],groups:[]}),createGroup:async(id,title,name)=>{created={id,title,name};},group:async id=>({id,title:created.title,ownerUid:user.uid,joinOpen:true,member:true,members:[{id:user.uid}],assignments:[]}),assignTest:async(g,id,title,questions)=>{assigned={g,id,title,questions};},challenge:async id=>({id,kind:'assignment',title:assigned.title,subject:assigned.questions[0].subject,groupId:created.id,hostUid:user.uid,guestUid:'',member:true,complete:true,doneUids:[],players:[],results:[],expiresAt:{seconds:(Date.now()+86400000)/1000}})};
 try{await click('[data-page="training"]');await click('[data-action="training-new-group"]');assert.match(w.document.querySelector('#modal').textContent,/қатысушылар көреді/);w.document.querySelector('#training-title').value='11 A';await click('[data-action="training-confirm-create"]');assert.equal(created.title,'11 A');await click('[data-action="training-new-assignment"]');w.document.querySelector('#training-title').value='Апта тесті';await click('[data-action="training-confirm-create"]');assert.equal(assigned.g,created.id);assert.equal(assigned.questions.length,10);assert.match(w.document.querySelector('main').textContent,/ТОПТЫҚ ТЕСТ/);}finally{await close();}
});

test('Plus combines daily five and paid analysis for 2990 KZT',async()=>{const user={uid:'tg_'+'a'.repeat(32),telegram:true,credits:['saved-credit'],rewards:[],reviewExpiresAt:Date.now()+86400000,subscriptionExpiresAt:Date.now()+86400000,subscriptionRemaining:2,subscriptionUsed:3};const {w,click,close}=await harness({},user);try{assert.match(w.document.querySelector('.hero-access').textContent,/2 \/ 5/);await click('[data-page="payments"]');const offer=w.document.querySelector('.bundle-offer');assert.match(offer.textContent,/Күніне 5 толық тест/);assert.match(offer.textContent,/Дұрыс жауаптар мен түсіндірмелер/);assert.match(offer.textContent,/2\s990/);assert.doesNotMatch(offer.textContent,/тесттер бөлек/);await click('.bundle-offer [data-action="subscribe-review"]');assert.match(w.document.querySelector('#modal').textContent,/Күніне 5 толық ҰБТ тесті/);assert.match(w.document.querySelector('#modal').textContent,/00:00/);assert.match(w.document.querySelector('#modal').textContent,/Пакеттегі тесттерің сақталады/);}finally{await close();}});
test('active daily quota can start a full exam with zero prepaid credits and a spent quota cannot',async()=>{const user={uid:'tg_'+'a'.repeat(32),telegram:true,credits:[],rewards:[],reviewExpiresAt:Date.now()+86400000,subscriptionExpiresAt:Date.now()+86400000,subscriptionRemaining:5};const {w,click,close}=await harness({},user);let starts=0;w.__CLOUD.reserveTest=async()=>{starts++;return 'sub_today_1';};try{await click('[data-action="setup-full"]');await click('[data-action="start"]');assert.ok(w.document.querySelector('.exam-shell'));assert.equal(starts,1);}finally{await close();}const spent={...user,credits:['saved-credit'],subscriptionRemaining:0},h=await harness({},spent);h.w.__CLOUD.reserveTest=async()=>{throw new Error('must not start');};try{await h.click('[data-action="setup-full"]');await h.click('[data-action="start"]');assert.equal(h.w.document.querySelector('.exam-shell'),null);assert.match(h.w.document.querySelector('#toast').textContent,/5 тест қолданылды/);assert.equal(h.w.localStorage.getItem('talapker_active'),null);}finally{await h.close();}});

async function waitForQuizAdvance(w,index){
 assert.equal(w.document.querySelector('[data-action="quiz-next"]'),null);
 const deadline=Date.now()+3500;
 while(Date.now()<deadline){
  const active=JSON.parse(w.localStorage.getItem('talapker_quizActive'));
  if(!active||active.index!==index)return;
  await new Promise(resolve=>setTimeout(resolve,25));
 }
 assert.fail('Quiz did not advance after answering question '+(index+1));
}
test('guest quiz is playable, persists each answer and never mints points or consumes a full test',async()=>{const {w,click,close}=await harness();try{await click('[data-action="quiz-open"]');await click('[data-action="quiz-start"]');assert.ok(w.document.querySelector('.quiz-shell'));const first=JSON.parse(w.localStorage.getItem('talapker_quizActive'));assert.equal(first.guest,true);assert.equal(first.questions.length,10);assert.equal(first.questions[0].options.length,4);for(let i=0;i<10;i++){const q=JSON.parse(w.localStorage.getItem('talapker_quizActive'));assert.equal(q.index,i);await click('[data-action="quiz-answer"][data-option="'+q.correct[i]+'"]');await waitForQuizAdvance(w,i);}const saved=JSON.parse(w.localStorage.getItem('talapker_quizLast'));assert.equal(saved.score,10);assert.equal(saved.coins,0);assert.equal(saved.guest,true);assert.equal(w.localStorage.getItem('talapker_quizActive'),null);assert.equal(w.localStorage.getItem('talapker_guestUsed'),null);assert.equal(w.localStorage.getItem('talapker_active'),null);assert.match(w.document.querySelector('.quiz-result-card').textContent,/Токен жинау Telegram/);}finally{await close();}});
test('authenticated quiz keeps answer keys out of local state and can retry delivery without replaying questions',async()=>{const uid='tg_'+'a'.repeat(32),user={uid,telegram:true,credits:[],rewards:[]}, {w,click,close}=await harness({},user);let attempts=0;const questions=Array.from({length:10},(_,i)=>({id:'private-'+i,text:'Private task '+i,options:['A','B','C','D'].map((id,n)=>({id,text:String(n)}))}));w.__GAME={gameStatus:async()=>({uid,day:growthModel.trainingDay(),progress:{days:0}}),startQuiz:async()=>({questions,owner:uid,day:growthModel.trainingDay(),issuedAt:Date.now()-20000}),submitQuiz:async()=>{attempts++;if(attempts===1)throw new Error('Network fixture');return {score:6,maximum:10,coins:5,seconds:35,token:'test-only-grant'};}};try{await click('[data-action="quiz-open"]');await click('[data-action="quiz-start"]');assert.equal(JSON.parse(w.localStorage.getItem('talapker_quizActive')).correct,undefined);for(let i=0;i<10;i++){await click('[data-action="quiz-answer"][data-option="A"]');await waitForQuizAdvance(w,i);}assert.match(w.document.querySelector('.quiz-finalizing').textContent,/Network fixture/);assert.equal(JSON.parse(w.localStorage.getItem('talapker_quizActive')).status,'submitting');await click('[data-action="quiz-submit"]');assert.equal(attempts,2);assert.equal(JSON.parse(w.localStorage.getItem('talapker_quizLast')).token,undefined);assert.match(w.document.querySelector('.quiz-result-card').textContent,/\+5 токен/);assert.equal(w.localStorage.getItem('talapker_quizActive'),null);}finally{await close();}});
test('real prize goal shows progress without reserving or spending and spending does not lower level',async()=>{const uid='tg_'+'a'.repeat(32),user={uid,telegram:true,credits:[],rewards:[]},{w,click,close}=await harness({},user);let exchanges=0;const prize={id:'test-prize',title:'Ноутбук · test fixture only',cost:500,stock:1,active:true,emoji:'🎁',description:'Fixture'};w.__GAME={gameStatus:async()=>({uid,day:growthModel.trainingDay(),progress:{days:0}})};w.__COINS={coinState:async()=>({uid,admin:false,wallet:{balance:100,earned:200,spent:100},prizes:[prize],orders:[],events:[]}),exchangePrize:async()=>{exchanges++;}};try{await click('[data-page="coins"]');await click('[data-action="goal-set"]');assert.equal(JSON.parse(w.localStorage.getItem('talapker_prizeGoal_'+uid)),prize.id);assert.match(w.document.querySelector('.goal-card').textContent,/20%/);assert.equal(exchanges,0);assert.equal(prize.stock,1);await click('[data-page="home"]');assert.match(w.document.querySelector('.player-banner').textContent,/3-деңгей/);assert.match(w.document.querySelector('.goal-card').textContent,/400 токен/);}finally{await close();}});
test('the empty shelf displays all catalog models without accepting orders for unstocked prizes',async()=>{const {w,click,close}=await harness();try{await click('[data-page="coins"]');assert.equal(w.document.querySelector('[data-action="goal-set"]'),null);assert.doesNotMatch(w.document.querySelector('main').textContent,/60 күнде сыйлық аласың/);assert.equal(w.document.querySelectorAll('.prize-placeholder').length,prizeModel.PRIZE_SLOTS.length);assert.equal(w.document.querySelector('.prize-placeholder [data-action=coin-exchange]'),null);}finally{await close();}});

test('a previous-day unfinished quiz is archived so the new daily game is reachable',async()=>{const questions=Array.from({length:10},(_,i)=>({id:'q'+i,text:'Archived task '+i,options:['A','B','C','D'].map(id=>({id,text:id}))})),old={owner:'guest',guest:true,day:growthModel.trainingDay()-1,issuedAt:Date.now()-86400000,questionEndsAt:Date.now()-86370000,index:2,status:'playing',questions,correct:Array(10).fill('A'),answers:['A','B',...Array(8).fill(null)]};const {w,click,close}=await harness({quizActive:old});try{await click('[data-action="quiz-open"]');assert.equal(w.localStorage.getItem('talapker_quizActive'),null);assert.deepEqual(JSON.parse(w.localStorage.getItem('talapker_quizArchive')).answers,old.answers);assert.match(w.document.querySelector('#modal').textContent,/Квиз Arena/);await click('[data-action="quiz-start"]');assert.equal(JSON.parse(w.localStorage.getItem('talapker_quizActive')).day,growthModel.trainingDay());}finally{await close();}});
test('live quiz host opens a room and a player joins, answers, and sees the revealed ranking',async()=>{
 const host={uid:'host',displayName:'Host',credits:[],rewards:[]};
 const player={uid:'player',displayName:'Student',credits:[],rewards:[]};
 const h=await harness({},host),p=await harness({},player);
 const code='ABCD2345',roomListeners=new Set(),roundListeners=new Set();
 let room={hostUid:host.uid,phase:'lobby',index:-1,players:0};
 let players=[],round=null,answer=null;
 const publish=()=>{for(const fn of roomListeners){fn('room',room);fn('players',players);}};
 const roundPublish=()=>{for(const [uid,fn] of roundListeners){fn('round',round);fn('answer',uid===player.uid?answer?.choice||'':'');}};
 const toTime=value=>({toMillis:()=>value});
 const api=uid=>({
  createLiveRoom:async()=>({code,uid}),
  joinLiveRoom:async (key,name)=>{
   assert.equal(key,code);
   room={...room,players:1};players=[{id:player.uid,name}];publish();
   return {code,uid};
  },
  watchLiveRoom(_code,receive){roomListeners.add(receive);publish();return ()=>roomListeners.delete(receive);},
  watchLiveRound(_code,_index,_uid,receive){const listener=[uid,receive];roundListeners.add(listener);roundPublish();return ()=>roundListeners.delete(listener);},
  readRevealedRound:async()=>round?.revealedAt?{...round,answers:answer?[answer]:[]}:null,
  saveLiveAnswer:async (_code,index,choice)=>{
   assert.equal(index,0);
   answer={id:player.uid,choice,answeredAt:toTime(Date.now())};roundPublish();
   return choice;
  },
  advanceLiveRoom:async (_code,_expected,action)=>{
   if(action==='open'){
    round={text:'2 + 2?',options:['4','5','6','7'],openedAt:toTime(Date.now())};
    room={...room,phase:'question',index:0};
   }else{
    round={...round,correct:'A',revealedAt:toTime(Date.now())};
    room={...room,phase:'reveal'};
   }
   publish();roundPublish();
  }
 });
 h.w.__LIVE_API=api(host.uid);p.w.__LIVE_API=api(player.uid);
 try{
  await h.click('[data-page="live"]');await h.click('[data-action="live-create"]');
  assert.match(h.w.document.querySelector('.live-room-bar').textContent,/ABCD2345/);
  assert.equal(h.w.document.querySelector('[data-action="live-open"]').disabled,true);
  await p.click('[data-page="live"]');
  p.w.document.querySelector('#live-code').value=code;
  p.w.document.querySelector('#live-name').value='Айша';
  p.w.document.querySelector('#live-join-form').dispatchEvent(new p.w.Event('submit',{bubbles:true,cancelable:true}));await settle();
  assert.match(h.w.document.querySelector('.live-names').textContent,/Айша/);
  await h.click('[data-action="live-open"]');
  assert.equal(h.w.document.querySelector('[data-action="live-reveal"]').disabled,true);
  await p.click('[data-choice="A"]');
  assert.equal(p.w.document.querySelector('[data-choice="B"]').disabled,true);
  assert.equal(p.w.document.querySelector('.live-ranks'),null);
  round={...round,openedAt:toTime(Date.now()-31000)};
  answer={...answer,answeredAt:toTime(round.openedAt.toMillis()+1000)};roundPublish();
  await h.click('[data-action="live-reveal"]');
  assert.match(p.w.document.querySelector('.live-ranks').textContent,/Айша.*1 дұрыс/);
  assert.match(p.w.document.querySelector('.live-correct').textContent,/Дұрыс жауап/);
  players=[...players,{id:'peer1',name:'Али'},{id:'peer2',name:'Дана'}];
  room={...room,phase:'finished'};publish();await settle();
  const podium=p.w.document.querySelector('.arena-podium');
  assert.match(podium.querySelector('[data-place="1"]').textContent,/Айша · сен.*1 дұрыс/);
  assert.match(podium.querySelector('[data-place="2"]').textContent,/Али.*Дана/);
  assert.equal(podium.children.length,2);
 }finally{await h.close();await p.close();}
});

test('Pro displays a 10-test balance, weekly changes and a focused ten-question drill',async()=>{
 const future=Date.now()+86400000,oneDay=86400000;
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,rewards:[],credits:[],reviewExpiresAt:future,subscriptionExpiresAt:future,subscriptionTierExpiresAt:future,subscriptionTier:'pro',subscriptionDailyLimit:10,subscriptionRemaining:6,subscriptionUsed:4};
 const attempt=(id,days,score)=>({id,completedAt:Date.now()-days*oneDay,score,maximum:10,mode:'subject',seconds:90,
  subjects:[{subject:'mathematics',score,maximum:10}],topics:[{subject:'mathematics',topic:'equations',score,maximum:10,total:10,correct:score}],questions:[],answers:{}});
 const {w,click,close}=await harness({history:[attempt('new',1,5),attempt('old',8,3)]},user);
 try{
  assert.match(w.document.querySelector('.hero-access').textContent,/6 \/ 10/);
  await click('[data-page="stats"]');
  assert.match(w.document.querySelector('.pro-progress table').textContent,/30%.*50%.*\+20/);
  await click('[data-action="setup-focus"]');
  await click('#modal [data-action="start"]');
  const saved=JSON.parse(w.localStorage.getItem('talapker_active'));
  assert.equal(saved.mode,'focus');
  assert.equal(saved.questions.length,10);
  assert.ok(saved.questions.every(q=>q.topic==='equations'));
 }finally{await close();}
});
test('Pro checkout opens the Pro package while Plus is also offered',async()=>{
 const user={uid:'tg_'+'a'.repeat(32),telegram:true,rewards:[],credits:[]}, {w,click,close}=await harness({},user);
 let selected;
 w.__CLOUD.createPayment=async id=>{selected=id;return {code:'TP-ABCDEFGH',reused:false};};
 try{
  await click('[data-page="payments"]');
  assert.match(w.document.querySelector('.plan-plus').textContent,/Күніне 5/);
  assert.match(w.document.querySelector('.plan-pro').textContent,/Күніне 10/);
  await click('[data-action="subscribe-review"][data-tier="pro"]');
  assert.match(w.document.querySelector('#modal').textContent,/4\s900/);
  await click('[data-action="buy-review"]');
  assert.equal(selected,'pro30');
 }finally{await close();}
});

test('prize shelf shows each slot, remaining stock, and an eligibility action',async()=>{
 const account={uid:'tg_'+'a'.repeat(32),telegram:true,credits:[],rewards:[],displayName:'Test'};
 const {w,click,close}=await harness({},account);
 const prize={id:'slot-2',title:'Ноутбук',description:'Экран 14″\n16 ГБ',productUrl:'https://kaspi.kz/shop/p/laptop-123/',
  imageUrl:'https://example.com/laptop.jpg',cost:500,stock:2,active:true};
 let eligible=false,progress={active:60,elapsed:60,ready:true};
 w.__COINS={coinState:async()=>({wallet:{balance:600,earned:600,spent:0},prizes:[prize],canRedeemPrizes:eligible,prizeProgress:progress,events:[],orders:[]})};
 try{
  await click('[data-page="coins"]');
  const cards=[...w.document.querySelectorAll('.coin-prize')];
  const placeholders=cards.filter(card=>card.classList.contains('prize-placeholder'));
  assert.equal(placeholders.length,prizeModel.PRIZE_SLOTS.length);
  assert.equal(new Set(placeholders.map(card=>card.querySelector('img')?.getAttribute('src'))).size,placeholders.length);
  for(const card of placeholders)assert.match(card.querySelector('img')?.getAttribute('src'),/^prize-photos\/.+\.webp$/);
  assert.match(cards.find(card=>card.querySelector('h3')?.textContent.includes('iPhone 16 Pro Max')).textContent,/iPhone 16 Pro Max.*Тапсырыс әлі ашылмады.*A18 Pro/s);
  const laptop=cards.find(card=>card.querySelector('h3').textContent==='Ноутбук');
  assert.match(laptop.textContent,/16 ГБ.*2 дана/s);
  assert.equal(laptop.querySelector('img').src,prize.imageUrl);
  assert.match(laptop.querySelector('.prize-plan-chip').textContent,/Ақылы жазылым қажет/);
  assert.ok(placeholders.every(card=>card.querySelector('.prize-plan-chip')));
  assert.equal(w.document.querySelector('.bonus-shelf .prize-plan-chip'),null);
  assert.equal(laptop.querySelector('[data-action="coin-exchange"]'),null);
  assert.ok(laptop.querySelector('[data-page="payments"]'));
  progress={active:59,elapsed:60,ready:false};
  await click('[data-action="coin-refresh"]');
  const locked=w.document.querySelector('[data-prize="slot-2"]');
  assert.equal(locked.disabled,true);
  assert.match(locked.closest('.coin-prize').querySelector('.prize-plan-chip').textContent,/Ақылы жазылым қажет/);
  eligible=true;
  await click('[data-action="coin-refresh"]');
  assert.match(w.document.querySelector('.prize-unlock').textContent,/59 \/ 60/);
  assert.match(w.document.querySelector('.prize-unlock').textContent,/720 токен/);
  assert.equal(w.document.querySelector('[data-prize="slot-2"]').disabled,true);
  assert.match(w.document.querySelector('[data-prize="slot-2"]').closest('.coin-prize').querySelector('.prize-plan-chip').textContent,/Жазылым шарты орындалды/);
  progress={active:60,elapsed:60,ready:true};
  await click('[data-action="coin-refresh"]');
  assert.equal(w.document.querySelector('[data-prize="slot-2"]').disabled,false);
 }finally{await close();}
});

test('the shelf uses bundled photos for matching products and preserves images for replaced slots',()=>{
 const [preset]=prizeModel.prizeShelf([]);
 const active={id:preset.id,title:preset.title,productUrl:preset.kaspiUrl,cost:500,stock:1,active:true};
 assert.equal(prizeModel.prizeShelf([active])[0].catalogPhoto,preset.catalogPhoto);
 const replacement={...active,title:'Басқа тінтуір',productUrl:'https://example.com/new-product'};
 assert.equal(prizeModel.prizeShelf([replacement])[0].catalogPhoto,undefined);
});

test('an administrator imports a product into a placeholder and saves their own count',async()=>{
 const account={uid:'tg_b8bb23e5933312e135d9748161988d02',telegram:true,credits:[],rewards:[],isAdmin:true};
 const {w,click,close}=await harness({},account);
 const product={productUrl:'https://kaspi.kz/shop/p/laptop-123/',imageUrl:'https://example.com/laptop.jpg',title:'Ноутбук',description:'16 ГБ'};
 let saved;
 w.__COINS={
  coinState:async()=>({admin:true,wallet:{balance:0,earned:0,spent:0},prizes:[],events:[],orders:[],queue:[]}),
  importPrize:async url=>{assert.equal(url,product.productUrl);return product;},
  savePrize:async(id,values)=>{saved={id,values};}
 };
 try{
  await click('[data-page="coins"]');
  await click('[data-tab="admin"]');
  await click('[data-action="coin-edit-prize"][data-id="iphone-18-pro"]');
  const field=name=>w.document.querySelector('#prize-'+name);
  field('product-url').value=product.productUrl;
  await click('[data-action="coin-import-prize"]');
  assert.equal(field('title').value,product.title);
  assert.equal(field('image-url').value,product.imageUrl);
  assert.equal(field('description').value,product.description);
  field('stock').value='2';field('cost').value='800';
  await click('[data-action="coin-save-prize"]');
  assert.equal(saved.id,'iphone-18-pro');
  assert.equal(saved.values.stock,2);
  assert.equal(saved.values.cost,800);
  assert.equal(saved.values.imageUrl,product.imageUrl);
 }finally{await close();}
});

test('exclusive thirty-day Plus offer shows referral progress and activation',async()=>{
 const account={uid:'tg_'+'a'.repeat(32),telegram:true,credits:['welcome'],rewards:[],referralPlus:{registered:9,grantedAt:0}};
 const {w,click,close}=await harness({},account);
 try{
  assert.match(w.document.querySelector('.invite-banner').textContent,/Эксклюзивті ұсыныс.*30 күндік Plus/s);
  await click('.invite-banner');
  const offer=()=>w.document.querySelector('.referral-plus');
  assert.match(offer().textContent,/10 дос шақыр да, 30 күндік Plus ал/);
  assert.equal(offer().querySelector('progress').value,9);
  account.referralPlus={registered:11,grantedAt:Date.now()};
  await click('[data-action="refresh-wallet"]');
  assert.match(offer().textContent,/Plus бонусы қосылды/);
  assert.equal(offer().querySelector('progress').value,10);
 }finally{await close();}
});

test('the admin dashboard loads one selected period and shows the payment breakdown',async()=>{
 const admin={uid:'tg_b8bb23e5933312e135d9748161988d02',telegram:true,credits:[],rewards:[],isAdmin:true};
 const {w,click,close}=await harness({},admin),calls=[];
 w.__ADMIN_METRICS_CLOUD.fetchAdminMetrics=async days=>{
  calls.push(days);
  const range=adminMetricsModel.metricRange(days),at={seconds:adminMetricsModel.metricDayStart(range.to)/1000};
  return {range,rollups:[{day:range.to,counts:{visit_0_r:2,learner_0_r:1},values:{}}],
   orders:[],approved:[{uid:'student-fixture',packageId:'review30',amountKzt:3000,approvedAt:at}],
   exchanges:[],resolved:[],inventory:[],paymentStatus:{},limited:false};
 };
 try{
  await click('[data-page="profile"]');
  await click('[data-page="admin"]');
  await click('[data-page="admin-metrics"]');
  assert.equal(w.document.querySelector('h1').textContent,'Әкімші статистикасы');
  assert.deepEqual(calls,[7]);
  await click('[data-action="metrics-period"][data-days="30"]');
  await click('[data-action="metrics-tab"][data-tab="money"]');
  const report=w.document.querySelector('.metric-table').textContent;
  assert.match(report,/Plus · 30 күн/);
  assert.match(report,/3\s000/);
  assert.doesNotMatch(report,/student-fixture/);
  assert.deepEqual(calls,[7,30]);
 }finally{await close();}
});

test('a guest can reopen today’s practice score after a reload without spending another attempt',async()=>{
 const day=growthModel.trainingDay();
 const value={owner:'guest',day,guest:true,score:7,maximum:10,coins:0,slot:1};
 const {w,click,close}=await harness({quizLast:value,guestQuizDay:day});
 try{
  await click('[data-action="quiz-open"]');
  assert.equal(w.document.querySelector('[data-action="quiz-start"]'),null);
  await click('[data-action="quiz-last"]');
  assert.match(w.document.querySelector('.quiz-score').textContent,/7.*10/);
 }finally{await close();}
});

test('a timed-out guest practice keeps answered questions when reopened later the same day',async()=>{
 const day=growthModel.trainingDay(),issuedAt=Date.now()-420000;
 const question={id:'test',text:'test',options:['A','B','C','D'].map(id=>({id,text:id}))};
 const quiz={owner:'guest',guest:true,day,status:'playing',issuedAt,questionEndsAt:issuedAt+60000,index:1,
  questions:Array(10).fill(question),answers:['A',...Array(9).fill(null)],correct:Array(10).fill('A')};
 const {w,click,close}=await harness({guestQuizDay:day,quizActive:quiz});
 try{
  await click('[data-action="quiz-open"]');
  assert.equal(w.localStorage.getItem('talapker_quizActive'),null);
  assert.match(w.document.querySelector('.quiz-score').textContent,/1.*10/);
 }finally{await close();}
});

test('a profile retry recovers the confirmed account with one wallet snapshot',async()=>{
 const user={uid:'student',displayName:'Айша',telegram:true,credits:[],rewards:[]};
 const {w,click,close}=await harness({},user);
 try{
  let reads=0;
  w.__CLOUD.wallet=async()=>{reads++;throw new Error('Байланыс үзілді');};
  await click('.sidebar [data-page="profile"]');
  assert.equal(reads,1);
  assert.match(w.document.querySelector('.page-profile [role="alert"]').textContent,/Байланыс үзілді/);
  w.__CLOUD.wallet=async()=>{reads++;return user;};
  await click('.page-profile [data-action="refresh-wallet"]');
  assert.equal(reads,2);
  assert.equal(w.document.querySelector('.page-profile [role="alert"]'),null);
  assert.equal(w.document.querySelector('.account-name').textContent,'Айша');
 }finally{await close();}
});

test('classic navigation opens cat care and persists feeding, sleep and names without spending a test',async()=>{
 const {w,click,close}=await harness();
 const state=()=>JSON.parse(w.localStorage.getItem('talapker_companion_guest'));
 try{
  assert.equal(w.document.documentElement.style.getPropertyValue('--bg'),'#212325');
  assert.equal(w.document.querySelectorAll('.mobile-nav .nav-button').length,5);
  await click('.classic-companion-entry');
  assert.equal(w.document.querySelector('.companion').dataset.companionPage,'pet');
  await click('[data-companion-action="food"]');
  await click('[data-companion-action="pet-feed"][data-id="kibble"]');
  assert.equal(state().food.kibble,2);assert.ok(state().petCare.hunger>95);
  await click('[data-companion-action="pet-sleep"]');assert.equal(state().petCare.sleeping,true);
  await click('[data-companion-action="pet-sleep"]');assert.equal(state().petCare.sleeping,false);
  await click('[data-companion-action="pet-settings"]');
  w.document.querySelector('#pet-name').value='<b>Миу</b>';
  w.document.querySelector('#pet-name-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await settle();
  assert.equal(w.document.querySelector('#main-heading').textContent,'<b>Миу</b>');
  assert.equal(w.document.querySelector('#main-heading b'),null);
  assert.equal(w.localStorage.getItem('talapker_guestUsed'),null);
  assert.equal(state().coins,0);
 }finally{await close();}
});

test('mini games retain their rewards and return through the real home and quiz routes',async()=>{
 const {w,click,close}=await harness();
 try{
  await click('.classic-companion-entry');await click('[data-companion-action="games"]');await click('[data-companion-action="start-sprint"]');
  await click('.mobile-nav [data-page="home"]');
  assert.ok(w.document.querySelector('#modal [data-companion-action="confirm-exit"]'));
  await click('[data-companion-action="close-dialog"]');
  for(let i=0;i<5;i++){
   const [a,op,b]=w.document.querySelector('.math-prompt strong').textContent.split(' '),answer=op==='×'?Number(a)*Number(b):Number(a)+Number(b);
   await click(`[data-companion-action="sprint-answer"][data-value="${answer}"]`);await click('[data-companion-action="sprint-next"]');
  }
  const state=JSON.parse(w.localStorage.getItem('talapker_companion_guest'));
  assert.equal(state.xp,70);assert.equal(state.coins,20);assert.equal(state.history.length,1);
  await click('.round-result [data-companion-action="home"]');assert.ok(w.document.querySelector('.start-actions'));
  await click('.classic-companion-entry');await click('[data-companion-action="games"]');await click('[data-companion-action="quiz"]');
  assert.ok(w.document.querySelector('.route-focus [data-action="quiz-start"]'));
  assert.equal(w.localStorage.getItem('talapker_guestUsed'),null);
 }finally{await close();}
});

test('classic theme is the base while the four free and nine priced companion themes stay available',async()=>{
 const {w,click,close}=await harness({companion_guest:{...freshCompanionState(),coins:320}});
 try{
  await click('.classic-companion-entry');await click('[data-companion-action="themes"]');
  assert.equal(w.document.querySelectorAll('.theme-product').length,13);
  assert.equal(Array.from(w.document.querySelectorAll('.theme-product-meta>span')).filter(e=>e.textContent==='Тегін').length,4);
  await click('[data-companion-theme="emerald"]');assert.equal(w.document.documentElement.style.getPropertyValue('--bg'),'#0a231e');
  await click('[data-companion-action="preview-close"]');assert.equal(w.document.documentElement.style.getPropertyValue('--bg'),'#212325');
  await click('[data-companion-theme="emerald"]');await click('[data-companion-action="theme-offer"]');await click('[data-companion-action="theme-buy"]');
  let state=JSON.parse(w.localStorage.getItem('talapker_companion_guest'));assert.equal(state.coins,80);assert.deepEqual(state.ownedThemes,['emerald']);
  await click('[data-companion-action="themes"]');await click('[data-companion-action="classic-theme"]');
  state=JSON.parse(w.localStorage.getItem('talapker_companion_guest'));assert.equal(state.theme,'classic');assert.equal(state.coins,80);
  await click('.mobile-nav [data-page="home"]');assert.equal(w.document.documentElement.style.getPropertyValue('--accent'),'#ceff66');
 }finally{await close();}
});

test('a future-level preview gives no rewards, while earned XP triggers the real level reveal',async()=>{
 const {w,click,close}=await harness({companion_guest:{...freshCompanionState(),xp:420,coins:320}});
 const state=()=>JSON.parse(w.localStorage.getItem('talapker_companion_guest'));
 try{
  await click('.classic-companion-entry');await click('.companion-tabs [data-companion-action="roadmap"]');await click('[data-companion-action="level"][data-level="4"]');
  assert.ok(w.document.querySelector('.level-preview'));assert.equal(w.document.querySelector('.level-preview .medal-face strong').textContent,'4');assert.equal(state().xp,420);assert.equal(state().coins,320);
  await click('[data-companion-action="close-dialog"]');await click('.companion-tabs [data-companion-action="games"]');await click('[data-companion-action="start-sprint"]');
  for(let i=0;i<5;i++){const [a,op,b]=w.document.querySelector('.math-prompt strong').textContent.split(' '),answer=op==='×'?Number(a)*Number(b):Number(a)+Number(b);await click(`[data-companion-action="sprint-answer"][data-value="${answer}"]`);await click('[data-companion-action="sprint-next"]');}
  assert.ok(w.document.querySelector('.level-celebration[data-level-up="4"]'));assert.equal(state().xp,490);assert.equal(state().coins,340);
  await click('.round-result [data-companion-action="roadmap"]');assert.equal(w.document.querySelector('.level-node.current').dataset.level,'4');assert.ok(w.document.querySelector('.level-node.just-unlocked'));
  await click('.motion-switch');assert.ok(w.document.querySelector('.companion.no-motion'));assert.equal(state().motion,false);assert.equal(state().coins,340);assert.equal(state().xp,490);
 }finally{await close();}
});
test('the full streak screen shows real progress without awarding anything on open',async()=>{
 const {w,click,close}=await harness();
 try{
  await click('.classic-companion-entry');
  const before=JSON.parse(w.localStorage.getItem('talapker_companion_guest'));
  await click('.streak-trigger');
  assert.equal(w.document.querySelector('.companion').dataset.companionPage,'streak');
  assert.equal(w.document.querySelector('.streak-number strong').textContent,'0');
  assert.equal(w.document.querySelectorAll('.streak-calendar li').length,7);
  assert.equal(w.document.querySelectorAll('.streak-calendar .studied').length,0);
  assert.equal(w.document.querySelectorAll('.streak-calendar [aria-current="date"]').length,1);
  assert.deepEqual(JSON.parse(w.localStorage.getItem('talapker_companion_guest')),before);
  await click('.streak-continue');
  assert.ok(w.document.querySelector('[data-companion-action="start-sprint"]'));
 }finally{await close();}
});


test('the companion uses study completions for the calendar without changing either balance',async()=>{
 const uid='tg_'+'a'.repeat(32);
 const user={uid,telegram:true,credits:[],rewards:[]};
 const {w,click,close}=await harness({},user);
 w.__COINS={coinState:async()=>({uid,wallet:{balance:700,earned:710,spent:10},events:[],prizes:[],orders:[]})};
 try{
  await click('.study-hero [data-action="study-continue"]');
  await click('[data-action="study-complete"]');
  await click('.mobile-nav [data-page="home"]');
  await click('.classic-companion-entry');
  await click('.streak-trigger');
  assert.ok(w.document.querySelector('.streak-calendar .today.studied'));
  const pet=JSON.parse(w.localStorage.getItem('talapker_companion_'+uid));
  assert.equal(pet.coins,0);
  assert.equal(pet.xp,0);
  await click('.mobile-nav [data-page="coins"]');
  assert.match(w.document.querySelector('.coin-wallet').textContent,/700/);
 }finally{await close();}
});

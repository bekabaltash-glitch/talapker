import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import * as model from '../model.js';
import * as paymentModel from '../payment-model.js';
import {telegramLink} from '../telegram-config.js';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8')
  .replace(/^import .*?;\n/,'const {SUBJECTS,COMBINATIONS,TOPICS,topicName,isMulti,shuffle,buildFullExam,buildPractice,isCorrect,questionScore,scoreSession,motivationDue,subjectCompleted,formatTime}=globalThis.__MODEL;\n')
  .replace("import {telegramLink as telegramUrl} from './telegram-config.js';",'const {telegramLink:telegramUrl}=globalThis.__TELEGRAM;')
  .replace("import {PACKAGES,paymentStatus,formatKzt} from './payment-model.js';",'const {PACKAGES,paymentStatus,formatKzt}=globalThis.__PAYMENT;')
  .replace("import('./cloud.js')",'Promise.resolve(globalThis.__CLOUD)');
const settle=async()=>{for(let i=0;i<15;i++)await new Promise(r=>setImmediate(r));};
async function harness(seed={},cloudUser=null,legacySeed={}){
  const w=new Window({url:'https://talapker.test/',settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}});
  w.document.body.innerHTML='<div id="app"></div><div id="toast" hidden></div><dialog id="modal"></dialog>';
  w.__MODEL=model;w.__PAYMENT=paymentModel;w.__TELEGRAM={telegramLink};w.__CLOUD={ready:Promise.resolve(),currentUser:()=>cloudUser,wallet:async()=>cloudUser,claimReferral:async()=>{},paymentState:async()=>({settings:{enabled:true,cardNumber:'4242424242424242'},orders:[],queue:[],admin:!!cloudUser?.isAdmin}),errorMessage:e=>e.message};
  w.scrollTo=()=>{};w.setInterval=()=>1;
  w.fetch=async url=>new w.Response(readFileSync(new URL('../'+String(url).split('?')[0],import.meta.url),'utf8'),{status:200});
  for(const [key,value] of Object.entries(seed))w.localStorage.setItem(`talapker_${key}`,JSON.stringify(value));
  for(const [key,value] of Object.entries(legacySeed))w.localStorage.setItem(`flutter.${key}`,JSON.stringify(value));
  w.eval(source);await settle();
  const click=async selector=>{const el=w.document.querySelector(selector);assert.ok(el,`Missing control ${selector}`);el.click();await settle();};
  return {w,click,close:()=>w.happyDOM.abort()};
}
test('test actions lead the dashboard and course materials remain secondary',async()=>{
  const {w,close}=await harness();
  try{
    assert.match(w.document.querySelector('.test-hero').textContent,/Біліміңді тексер/);
    assert.ok(w.document.querySelector('.test-hero [data-action="setup-full"]'));
    assert.equal(w.document.querySelectorAll('.format-card').length,3);
    assert.equal(w.document.querySelectorAll('.sidebar nav button').length,4);
    assert.ok(w.document.querySelector('.resources[data-page="materials"]'));
  }finally{await close();}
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
test('profile uses Telegram entry and never asks for email or password',async()=>{
  const {w,click,close}=await harness();
  try{await click('[data-page="profile"]');assert.ok(w.document.querySelector('[data-action="open-telegram"]'));assert.equal(w.document.querySelectorAll('input[type="email"],input[type="password"]').length,0);assert.match(w.document.querySelector('[data-action="open-telegram"]').href,/t\.me\/talapker_unt_bot\/test\?startapp/);}finally{await close();}
});
test('referral links launch the Telegram Mini App with a start parameter',async()=>{
  const account={uid:'tg_'+ 'a'.repeat(32),displayName:'Талапкер',username:'student',telegram:true,credits:['welcome'],rewards:[],used:0};
  const {w,click,close}=await harness({},account);
  try{await click('[data-page="invite"]');const link=w.document.querySelector('#share-link').value;assert.equal(link,`https://t.me/talapker_unt_bot/test?startapp=ref_${account.uid}`);assert.doesNotMatch(w.document.querySelector('.main').textContent,/email|Email|құпиясөз/);}finally{await close();}
});

test('packages offer 20, 30 and 40 percent savings with no exposed recipient name',async()=>{
 const {w,click,close}=await harness({}, {uid:'tg_'+'a'.repeat(32),credits:['welcome'],rewards:[],displayName:'Test'});
 try{await click('[data-page="payments"]');assert.equal(w.document.querySelectorAll('.package-option').length,4);for(const price of ['800','1 400','2 400'])assert.ok(w.document.querySelector('.package-grid').textContent.replaceAll(' ',' ').includes(price));assert.match(w.document.querySelector('.package-grid').textContent,/40%/);assert.doesNotMatch(w.document.body.textContent,/4242424242424242/);}finally{await close();}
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

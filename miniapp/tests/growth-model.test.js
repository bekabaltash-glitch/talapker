import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SUBJECTS,isAuthored} from '../model.js';
import {dailyFive,trainingDay,trainingWeek,trainingLink,incomingTraining,selectTraining,personalPlan,weeklyLeaders} from '../growth-model.js';
const banks=Object.keys(SUBJECTS).map(s=>JSON.parse(readFileSync(new URL('../data/'+s+'.json',import.meta.url),'utf8')));
test('daily and weekly boundaries follow Almaty rather than device timezone',()=>{const before=Date.parse('2026-11-15T18:59:59Z'),after=before+1000;assert.equal(trainingDay(after),trainingDay(before)+1);assert.equal(trainingWeek(trainingDay(after)),trainingWeek(trainingDay(before))+1);});
test('every subject supports a hard shared ten and a stable five without duplicate stems',()=>{for(const bank of banks){for(const n of [5,10]){const q=selectTraining(bank,n,123);assert.equal(q.length,n);assert.equal(new Set(q.map(q=>JSON.stringify([q.text,q.context||'',q.code||'']))).size,n);assert.equal(q.filter(q=>q.difficulty==='easy').length,0);assert.deepEqual(q.map(q=>q.id),selectTraining(bank,n,123).map(q=>q.id));const fresh=selectTraining(bank,n,124,q.map(q=>q.id));assert.ok(fresh.every(x=>!q.some(y=>y.id===x.id)));}}});
test('personal plan targets the weak topic, then rechecks only when its latest test is due',()=>{const bank=banks.find(b=>b[0].subject==='mathematics'),t=bank.find(q=>q.difficulty==='hard'),day=trainingDay(),stamp=d=>d*86400000-18000000+3600000;const focus={subject:t.subject,topic:t.topic,label:'Тақырып',baseline:10};const old={mode:'personal',focus,score:3,maximum:5,completedAt:stamp(day-4),topics:[]};const first=personalPlan(bank,[old],day);assert.equal(first.focus.baseline,60);assert.ok(first.questions.every(q=>q.topic===t.topic));const recent={...old,completedAt:stamp(day-1),score:4};const other=bank.find(q=>q.topic!==t.topic&&q.difficulty==='hard');const weak={completedAt:stamp(day),topics:[{subject:other.subject,topic:other.topic,label:'Әлсіз',percent:10,total:3}]};assert.equal(personalPlan(bank,[recent,weak,old],day).focus.topic,other.topic);});
test('daily selection includes authored questions and does not repeat a reading passage when choices remain',()=>{
 const reading=banks.find(bank=>bank[0].subject==='reading');
 const selected=selectTraining(reading,5,11);
 assert.deepEqual(selected.map(q=>q.difficulty),['hard','hard','hard','medium','medium']);
 assert.ok(selected.some(isAuthored));
 assert.equal(new Set(selected.map(q=>q.context||q.contextId)).size,5);
});
test('daily plan uses the next actionable weak topic and compares the corresponding score',()=>{
 const bank=banks.find(bank=>bank[0].subject==='mathematics');
 const unsupported={subject:'history',topic:'unavailable',total:4,percent:0};
 const supported={subject:'mathematics',topic:'equations',label:'Теңдеулер',total:5,percent:40};
 const day=trainingDay();
 const attempt={completedAt:(day-1)*86400000,topics:[unsupported,supported]};
 const plan=personalPlan(bank,[attempt],day);
 assert.deepEqual(plan.focus,{subject:'mathematics',topic:'equations',label:'Теңдеулер',baseline:40});
 assert.equal(plan.questions.length,5);
 assert.ok(plan.questions.every(q=>q.subject===plan.focus.subject&&q.topic===plan.focus.topic));
 assert.ok(plan.questions.some(isAuthored));
});
test('Telegram links preserve challenge kind without becoming referral claims',()=>{const id='11111111-1111-4111-8111-111111111111';assert.equal(incomingTraining(trainingLink('duel',id),{initDataUnsafe:{start_param:'duel_'+id}}).id,id);assert.deepEqual(incomingTraining('https://example.test/?group='+id),{kind:'group',id});assert.equal(incomingTraining('https://example.test/?tgWebAppStartParam=ref_tg_abc'),null);assert.throws(()=>trainingLink('duel','<script>'));});
test('weekly leaders include only current common tasks and improvement requires two results',()=>{const day=trainingDay(),r=(uid,score,d,finishedAt)=>({uid,nickname:uid,score,maximum:10,day:d,finishedAt});const leaders=weeklyLeaders([{results:[r('a',4,day,1),r('b',9,day,1)]},{results:[r('a',8,day,2),r('old',10,day-8,1)]}],day);assert.deepEqual(leaders.scores.map(r=>r.uid),['b','a']);assert.deepEqual(leaders.improvements,[{uid:'a',nickname:'a',value:40}]);});

test('daily five rotates 150 different questions in 30 days and keeps each invite reproducible',()=>{
 const bank=banks.filter(items=>['mathLiteracy','history'].includes(items[0].subject)).flat();
 const ids=new Set();
 for(let day=20800;day<20830;day++){
  const questions=dailyFive(bank,day);
  assert.equal(questions.length,5);
  assert.equal(questions.filter(q=>q.subject==='history').length,2);
  assert.deepEqual(questions.map(q=>q.id),dailyFive(bank,day).map(q=>q.id));
  for(const q of questions)ids.add(q.id);
 }
 assert.equal(ids.size,150);
});

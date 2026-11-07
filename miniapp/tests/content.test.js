import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SUBJECTS,COMBINATIONS,buildFullExam,buildPractice,questionScore,scoreSession} from '../model.js';
const banks=Object.fromEntries(Object.keys(SUBJECTS).map(s=>[s,JSON.parse(readFileSync(new URL('../data/'+s+'.json',import.meta.url)))]));
const bank=Object.values(banks).flat();
let state=20261031;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
const countLevels=qs=>Object.fromEntries(['easy','medium','hard'].map(l=>[l,qs.filter(q=>q.difficulty===l).length]));
test('each of 16 published subjects has >=500 distinct v3 questions and <=10% easy items',()=>{
 const ids=new Set();for(const [subject,qs] of Object.entries(banks)){
  assert.ok(qs.length>=500,subject);assert.ok(qs.filter(q=>q.difficulty==='easy').length/qs.length<=.1,subject);
  const content=new Set();for(const q of qs){assert.equal(q.subject,subject);assert.equal(q.contentVersion,3);assert.ok(!ids.has(q.id));ids.add(q.id);
   const fingerprint=JSON.stringify([q.text,q.context||'',q.code||'',q.options.map(o=>[o.text,q.correctAnswers.includes(o.id)]).sort()]);assert.ok(!content.has(fingerprint),q.id);content.add(fingerprint);
   assert.ok(q.difficultyRationale.length>25,q.id);assert.ok(q.explanation.length>5,q.id);assert.ok(q.source.startsWith('https://'),q.id);
   const multi=['matching','multipleChoice'].includes(q.type);assert.equal(q.options.length,multi?6:4,q.id);assert.equal(new Set(q.options.map(o=>o.text)).size,q.options.length,q.id);
   assert.ok(q.correctAnswers.every(id=>q.options.some(o=>o.id===id)),q.id);assert.equal(q.points,multi?2:1,q.id);
   if(q.type==='matching')assert.equal(q.correctAnswers.length,2,q.id);else if(!multi)assert.equal(q.correctAnswers.length,1,q.id);else assert.ok(q.correctAnswers.length>=1&&q.correctAnswers.length<=3,q.id);
  }
 }
});
test('shared context blocks are complete and reading lengths follow the 2/3/5 blueprint',()=>{
 const groups=new Map();for(const q of bank)if(q.contextId){const key=q.subject+q.contextId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);}
 for(const qs of groups.values()){
  const q=qs[0];assert.equal(qs.length,q.contextSize,q.id);assert.equal(new Set(qs.map(q=>q.context)).size,1,q.id);assert.equal(new Set(qs.map(q=>q.contextPosition)).size,q.contextSize,q.id);
  if(q.subject==='reading'){
   const words=q.context.split(/\s+/).length,[min,max]=({2:[60,100],3:[100,150],5:[150,350]})[q.contextSize];assert.ok(words>=min&&words<=max,`${q.id}: ${words}`);
   assert.deepEqual(countLevels(qs),({2:{easy:1,medium:1,hard:0},3:{easy:0,medium:2,hard:1},5:{easy:0,medium:1,hard:4}})[q.contextSize]);
  }else assert.deepEqual(countLevels(qs),{easy:0,medium:2,hard:3},q.id);
 }
});
test('all 12 combinations keep the exact intensive quotas, complete blocks and no repeated recent IDs',()=>{
 for(const profiles of COMBINATIONS){let recent=[];for(let round=0;round<3;round++){
  const qs=buildFullExam(bank,profiles,random,{recentIds:recent});assert.deepEqual(countLevels(qs),{easy:12,medium:48,hard:60});assert.equal(qs.length,120);assert.equal(qs.reduce((n,q)=>n+q.points,0),140);
  assert.equal(qs.filter(q=>recent.includes(q.id)).length,0,profiles.join()+' round '+round);
  const reading=qs.filter(q=>q.subject==='reading');assert.deepEqual([...new Set(reading.map(q=>q.contextSize))],[2,3,5]);assert.equal(new Set(reading.map(q=>q.contextId)).size,3);
  for(const sub of profiles){const context=qs.filter(q=>q.subject===sub&&q.type==='contextSingle');assert.equal(context.length,5);assert.equal(new Set(context.map(q=>q.contextId)).size,1);}
  recent=[...recent,...qs.map(q=>q.id)];
 }}
});
test('short practice also contains only 1 easy,4 medium,5 hard questions',()=>{for(const qs of Object.values(banks))assert.deepEqual(countLevels(buildPractice(qs,{random})),{easy:1,medium:4,hard:5});});
test('partial-credit scoring follows 1/2/3-key cases and rejects invalid or duplicated option IDs',()=>{
 const options='ABCDEF'.split('').map(id=>({id,text:id}));
 for(const total of [1,2,3]){
  const q={id:'q',subject:'mathematics',topic:'equations',type:'multipleChoice',points:2,options,correctAnswers:'ABC'.slice(0,total).split('')};
  assert.equal(questionScore(q,q.correctAnswers),2);assert.equal(questionScore(q,[]),0);assert.equal(questionScore(q,['Z']),0);assert.equal(questionScore(q,['A','A']),0);assert.equal(questionScore(q,['A','D','E']),0);
  assert.equal(questionScore(q,['A']),total===1?2:total===3?0:1);assert.equal(questionScore(q,['A','D']),total===3?0:1);
  if(total===3){assert.equal(questionScore(q,['A','B']),1);assert.equal(questionScore(q,['A','B','D']),1);}
  assert.equal(questionScore(q,['A','D'],1),0);
 }
 const q={id:'partial',subject:'mathematics',topic:'equations',type:'matching',points:2,options,correctAnswers:['A','B']};
 const scored=scoreSession({questions:[q],answers:{partial:['A']},scoringVersion:2,startedAt:0,endsAt:10000},1000);assert.equal(scored.score,1);assert.equal(scored.partial,1);assert.equal(scored.subjects[0].score,1);assert.equal(scored.topics[0].percent,50);
});

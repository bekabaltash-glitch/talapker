import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SUBJECTS,COMBINATIONS,buildFullExam,isCorrect,scoreSession,motivationDue,subjectCompleted} from '../model.js';

const bank=Object.keys(SUBJECTS).flatMap(subject=>JSON.parse(readFileSync(new URL(`../data/${subject}.json`,import.meta.url))));
const question=(id,subject='mathematics',topic='equations',points=1)=>({id,subject,topic,points,text:'x?',correctAnswers:['B'],options:[{id:'A',text:'1'},{id:'B',text:'2'}]});
test('all 12 profile combinations preserve 120 questions, subject counts and 140 points',()=>{
  for(const profiles of COMBINATIONS){
    const qs=buildFullExam(bank,profiles);
    assert.equal(qs.length,120);assert.equal(new Set(qs.map(q=>q.id)).size,120);assert.equal(qs.reduce((n,q)=>n+q.points,0),140);
    for(const [subject,count] of [['history',20],['reading',10],['mathLiteracy',10],...profiles.map(s=>[s,40])])assert.equal(qs.filter(q=>q.subject===subject).length,count);
    for(const profile of profiles)for(const [type,count] of [['singleChoice',25],['contextSingle',5],['multipleChoice',5],['matching',5]])assert.equal(qs.filter(q=>q.subject===profile&&q.type===type).length,count);
  }
});
test('invalid or duplicate profile combinations and incomplete banks are rejected',()=>{
  assert.throws(()=>buildFullExam(bank,['mathematics','mathematics']));
  assert.throws(()=>buildFullExam(bank,['history','mathematics']));
  assert.throws(()=>buildFullExam([],COMBINATIONS[0]));
});
test('a fully correct full exam earns exactly 140 points',()=>{
  const questions=buildFullExam(bank,COMBINATIONS[0]);
  const session={id:'perfect',questions,answers:Object.fromEntries(questions.map(q=>[q.id,q.correctAnswers])),startedAt:0,endsAt:14400000};
  const result=scoreSession(session,600000);
  assert.equal(result.score,140);assert.equal(result.correct,120);assert.equal(result.incorrect,0);assert.equal(result.unanswered,0);assert.equal(result.seconds,600);
});
test('multiple-choice scoring requires exact sets and rejects duplicate or extra choices',()=>{
  const q={...question('multi'),correctAnswers:['B','D']};
  assert.equal(isCorrect(q,['D','B']),true);
  for(const answers of [[],['B'],['B','B'],['B','D','E'],['A','D']])assert.equal(isCorrect(q,answers),false);
});
test('results distinguish incorrect and unanswered questions with weighted topic statistics',()=>{
  const session={id:'mixed',questions:[question('q1'),question('q2','mathematics','equations',2),question('q3','history','ancient')],answers:{q1:['B'],q2:['A']},startedAt:0,endsAt:100000};
  const r=scoreSession(session,30000);
  assert.deepEqual([r.score,r.maximum,r.correct,r.incorrect,r.unanswered],[1,4,1,1,1]);
  assert.equal(r.topics.find(t=>t.topic==='equations').percent,33);
  assert.equal(r.topics[0].topic,'ancient');assert.equal(r.subjects.find(s=>s.subject==='history').score,0);
});
test('topics with the same name in different subjects remain separate',()=>{
  const r=scoreSession({questions:[question('q1','kazakhLanguage','syntax'),question('q2','russianLanguage','syntax')],answers:{q1:['B']},startedAt:0,endsAt:10000},5000);
  assert.equal(r.topics.length,2);assert.deepEqual(r.topics.map(t=>t.percent),[0,100]);
});
test('elapsed time is clamped at the actual deadline',()=>{
  const s={questions:[question('q')],answers:{},startedAt:1000,endsAt:61000};
  assert.equal(scoreSession(s,100000).seconds,60);assert.equal(scoreSession(s,0).seconds,0);
});
test('hourly motivation fires once per elapsed hour and never after expiry',()=>{
  const s={startedAt:1000,endsAt:14401000,motivatedHour:0};
  assert.equal(motivationDue(s,3600999),null);assert.equal(motivationDue(s,3601000),1);
  s.motivatedHour=1;assert.equal(motivationDue(s,5000000),null);assert.equal(motivationDue(s,7201000),2);
  assert.equal(motivationDue(s,s.endsAt),null);
});
test('returning from a background tab offers one current message, not a backlog',()=>{
  const s={startedAt:0,endsAt:14400000,motivatedHour:0};
  assert.equal(motivationDue(s,10801000),3);s.motivatedHour=3;
  assert.equal(motivationDue(JSON.parse(JSON.stringify(s)),10802000),null);
});
test('subject motivation requires all answers and does not repeat on revisits',()=>{
  const s={questions:[question('q1'),question('q2'),question('q3','history')],answers:{q1:['B']},motivatedSubjects:[]};
  assert.equal(subjectCompleted(s,'mathematics','history'),false);
  s.answers.q2=['A'];assert.equal(subjectCompleted(s,'mathematics','history'),true);
  assert.equal(subjectCompleted(s,'mathematics','mathematics'),false);
  s.motivatedSubjects.push('mathematics');assert.equal(subjectCompleted(s,'mathematics','history'),false);
});

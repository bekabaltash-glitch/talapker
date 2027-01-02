import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SUBJECTS,COMBINATIONS} from '../model.js';
import {trainingDay} from '../growth-model.js';
import {rehearse,revisionCalendar,diagnostic,merge,mergeRoad,record,reviewQuestions,plan,preferences,reminder,calendar} from '../planner.js';

const now=Date.parse('2026-12-21T12:00:00Z'),day=trainingDay(now);
const required=['history','reading','mathLiteracy'],subjects=[...required,...COMBINATIONS[0]];
const baseline={id:'abc',completedAt:now,mode:'diagnostic',score:12,maximum:15,correct:12,incorrect:3,unanswered:0,
 subjects:subjects.map((subject,i)=>({subject,maximum:3,score:i===3?0:3}))};
test('all combinations receive three real, single-point items per subject at distinct levels',()=>{
 const bank=Object.keys(SUBJECTS).flatMap(id=>JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url))));
 for(const pair of COMBINATIONS){
  const selected=[...required,...pair],questions=diagnostic(bank,selected);
  assert.equal(new Set(questions.map(q=>q.id)).size,15);
  assert.ok(questions.every(q=>q.points===1&&q.correctAnswers.length===1&&!q.mixedTopics));
  for(const id of selected)assert.deepEqual(questions.filter(q=>q.subject===id).map(q=>q.difficulty),['easy','medium','hard']);
 }
});
test('incomplete diagnostics, other profiles and short scores cannot count as full tests',()=>{
 const rows=[{...baseline,unanswered:1}];
 assert.equal(plan(merge(),rows,subjects,day).next.type,'diagnostic');
 assert.equal(plan(merge(),[baseline],[...required,...COMBINATIONS[3]],day).next.type,'diagnostic');
 const after=plan(merge(),[baseline],subjects,day);
 assert.equal(after.next.subject,'mathematics');
 assert.equal(after.full,undefined);
 const practice={...baseline,id:'practice',mode:'subject',subjects:[baseline.subjects[3]]};
 const book=merge({quiz:day,rows:[baseline,practice]});
 assert.equal(plan(book,book.rows,subjects,day).next,undefined);
 assert.ok(plan(book,book.rows,subjects,day+1).next);
});
test('corrected items stay resolved after merging offline data and private keys stay local',()=>{
 const q={id:'mathematics_v3_00001',subject:'mathematics',correctAnswers:['A'],text:'private text'};
 const wrong=record(merge(),{...baseline,questions:[q],answers:{[q.id]:['B']}});
 assert.deepEqual(reviewQuestions(wrong,subjects,[q]),[q]);
 assert.deepEqual(reviewQuestions(wrong,required,[q]),[]);
 assert.doesNotMatch(JSON.stringify(wrong),/correctAnswers|private text|answers|questions/);
 const corrected=record(wrong,{...baseline,id:'fix',mode:'mistakes',completedAt:now+1,questions:[q],answers:{[q.id]:['A']}});
 assert.deepEqual(reviewQuestions(merge(wrong,corrected),subjects,[q],day),[]);
 assert.ok(corrected.earned.includes('review'));
 assert.deepEqual(merge(corrected,corrected),corrected);
 for(const mode of ['duel','assignment'])assert.deepEqual(record(merge(),{...baseline,mode,questions:[q]}).reviews,[]);
});
test('the personal goal ignores retired admission settings and keeps complete exams from the selected profile',()=>{
 const exam={...baseline,id:'full',mode:'full',maximum:140,score:93,
 subjects:subjects.map((subject,i)=>({subject,score:[15,2,8,36,32][i],maximum:[20,10,10,50,50][i]}))};
 const book=record(merge({prefs:{updated:now,goal:90,track:'national',cutoff:100}}),exam);
 const {full}=plan(book,book.rows,subjects,day);
 assert.equal(full.score,93);
 assert.equal(book.prefs.goal,90);
 assert.equal('track' in book.prefs||'program' in book.prefs||'cutoff' in book.prefs,false);
 assert.ok(book.earned.includes('goal'));
 const more=merge(book,{rows:Array.from({length:60},(_,i)=>({...baseline,id:'r'+i,mode:'quick',completedAt:now+i+1}))});
 assert.equal(more.rows.length,50);
 assert.equal(plan(more,more.rows,subjects,day).full.score,93);
 assert.equal(plan(more,more.rows,[...required,...COMBINATIONS[3]],day).full,undefined);
});
test('Almaty reminders respect completed tasks, opt out, expiry and daily suppression',()=>{
 const prefs=preferences({date:'2026-12-24',time:'17:00'}),current=plan(merge({prefs}),[],subjects,day);
 assert.equal(current.daysLeft,3);
 assert.ok(reminder(current,prefs,now,0));
 assert.equal(reminder(current,prefs,now-1,0),false);
 assert.equal(reminder(current,prefs,now,day),false);
 assert.equal(reminder({...current,next:null},prefs,now,0),false);
 assert.equal(reminder({...current,daysLeft:-1},prefs,now,0),false);
 assert.equal(reminder(current,preferences(),now,0),false);
 assert.match(calendar(prefs,now,'https://example.com'),/DTSTART:20261222T120000Z[\s\S]+UNTIL=20261224T185959Z/);
 assert.equal(calendar({...prefs,date:'2026-12-21'},now,'x'),'');
});
test('packed topic breakdown round trips with curriculum labels',async()=>{
 const {pack}=await import('../planner.js');
 const topics=['equations','math_1'].map(topic=>({subject:'mathematics',topic,score:2,maximum:3,correct:2,total:3,label:topic==='equations'?'Теңдеулер':'Сызықтық теңдеу'}));
 const book=record(merge(),{...baseline,topics});
 assert.deepEqual(merge(JSON.parse(JSON.stringify(pack(book)))),book);
});

test('today, tomorrow, three and seven days later use real answers and preserve older corrections',()=>{
 const q={id:'history_5',subject:'history'},next=n=>now+n*86400000;
 let book=rehearse(merge(),[q],[q.id],[],now);
 for(const [offset,wait] of [[0,1],[1,3],[4,7]]){
  assert.equal(reviewQuestions(book,subjects,[q],day+offset).length,1);
  book=rehearse(book,[q],[],[],next(offset)+1);
  assert.equal(revisionCalendar(book,subjects,day+offset)[wait],1);
  assert.equal(reviewQuestions(book,subjects,[q],day+offset+wait-1).length,0);
 }
 book=rehearse(book,[q],[],[],next(11));
 assert.deepEqual(reviewQuestions(book,subjects,[q],day+30),[]);
 assert.deepEqual(reviewQuestions(merge({reviews:[[q.id,q.subject,now,false]]}),subjects,[q],day+30),[]);
 const marked=rehearse(book,[q],[],[q.id],next(12));
 assert.deepEqual(reviewQuestions(marked,subjects,[q],day+13),[q]);
});

test('topic progress keeps the best result of each device and ignores damaged entries',()=>{
 const phone={'history:unt26_history_01':{read:true,quiz:80,step:40},'reading:unt26_reading_01':{step:60}};
 const tablet={'history:unt26_history_01':{quiz:60,test:70,step:100}};
 const expected={'history:unt26_history_01':{read:true,quiz:80,test:70,step:100},'reading:unt26_reading_01':{step:60}};
 assert.deepEqual(mergeRoad(phone,tablet),expected);
 assert.equal(JSON.stringify(mergeRoad(tablet,phone)),JSON.stringify(mergeRoad(phone,tablet)));
 assert.deepEqual(merge({road:phone},{road:tablet}).road,expected);
 assert.deepEqual(merge({road:phone},{}).road,phone);
 assert.deepEqual(mergeRoad(null,'x',[1],{'history:a':null,'nope:a':{step:90},'history':{step:90},'history:a b':{step:90},'history:a:b':{step:90},
  '__proto__:a':{step:90},'history:b':{step:101,quiz:-1,test:'90',read:'yes'}}),{});
});

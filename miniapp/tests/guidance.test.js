import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBINATIONS,profileId} from '../profile-combinations.js';
import {byPair,programs,universities,priorScores} from '../grant-data.js';
import {focusTopics,matches,opportunities} from '../guidance.js';

test('every profile leads to real program and institution records with distinct historical cutoffs',()=>{
 assert.deepEqual(Object.keys(byPair).sort(),COMBINATIONS.map(profileId).sort());
 assert.equal(Object.keys(programs).length,91);
 assert.equal(Object.keys(universities).length,88);
 const seen=new Set();
 for(const pair of Object.keys(byPair)){
  const list=opportunities(pair);
  assert.ok(list.length);
  assert.equal(new Set(list.map(r=>r.id)).size,list.length);
  for(const row of list){
   assert.ok(row.name&&row.title);
   assert.ok(row.placed||row.score!=null);
   assert.ok(row.group>=50&&row.group<=140);
   assert.ok(row.score===null||row.score>=50&&row.score<=140);
   seen.add(row.code);
  }
 }
 assert.equal(seen.size,91);
 for(const [key,[score]] of Object.entries(priorScores))assert.ok(seen.has(key)&&score>=50&&score<=140);
 assert.equal(priorScores.B057[0],110);
 assert.equal(programs.B057.score,99);
 assert.equal(programs.BM086.cutoffs[117],128);
});

test('an institution without an individual result is never counted as an individual match',()=>{
 const rows=opportunities('mathematics_informatics');
 const a=matches(rows,{query:'астана',code:'B011'},null);
 assert.ok(a.some(r=>r.score===103));
 assert.equal(matches(rows,{query:'В057 ASTANA IT'},null)[0].score,null);
 assert.deepEqual(matches(rows,{code:'B057',eligible:true},null),[]);
 assert.equal(matches(rows,{code:'B057',eligible:true},{score:72})[0].score,72);
 assert.equal(matches(rows,{code:'B057',eligible:true},{score:71}).length,0);
 assert.equal(matches(rows,{code:'B057',group:true},{score:98}).length,0);
 assert.ok(matches(rows,{code:'B057',group:true},{score:99}).every(r=>r.score==null));
 assert.equal(matches(rows,{query:'B049'},null).length,0);
});

test('prior results must be comparable, partial points count, and practice can update the priority',()=>{
 const subject='mathematics',subjects=[{subject,maximum:50,score:34}];
 const first={subject,topic:'trigonometry',score:2,maximum:8,total:5};
 const other={subject,topic:'equations',score:0,maximum:2,total:2};
 const result={mode:'full',completedAt:5,maximum:140,subjects,topics:[other,first]};
 const prior={...result,completedAt:1,topics:[{...first,score:3}]};
 const mismatched={...prior,completedAt:4,mode:'quick',topics:[{...first,score:7}]};
 const [top]=focusTopics(result,[mismatched,prior],[subject]);
 assert.equal(top.gap,6);
 assert.equal(top.prior.score,3);
 assert.equal(focusTopics({...result,unanswered:3},[],[subject]).length,0);
 assert.equal(focusTopics(result,[],['physics']).length,0);
 const retry={mode:'topic',completedAt:8,topics:[{...first,score:8}]};
 const next=focusTopics(result,[retry],[subject]);
 assert.equal(next[0].topic,'equations');
 assert.equal(next[1].retry.score,8);
});

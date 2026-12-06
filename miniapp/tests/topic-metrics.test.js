import test from 'node:test';
import assert from 'node:assert/strict';
import {accuracy,summarizeBreakdown,testBreakdown} from '../topic-metrics.js';
const question=(id,subject,topic,extras={})=>({id,subject,topic,type:'singleChoice',correctAnswers:['A'],...extras});
test('subject and topic statistics distinguish correct, wrong and unanswered across subjects',()=>{
 const attempt={questions:[question('a','physics','mechanics'),question('b','physics','mechanics'),
  question('c','physics','optics'),question('d','reading','text',{mixedTopics:true})],answers:{a:['A'],b:['B'],d:['A']}};
 const row=testBreakdown(attempt);
 assert.deepEqual(row.items,{'physics:':[3,2,1],'physics:mechanics':[2,2,1],'physics:optics':[1,0,0],'reading:':[1,1,1]});
 const subjects=summarizeBreakdown([row,row]);
 assert.equal(subjects.length,16);
 const physics=subjects.find(x=>x.id==='physics');
 assert.deepEqual([physics.attempts,physics.correct,physics.total,physics.answered,accuracy(physics)],[2,2,6,4,50]);
 assert.equal(physics.topics[0].id,'mechanics');
 assert.equal(accuracy(physics.topics[1]),null);
 assert.equal(subjects.find(x=>x.id==='reading').topics.length,0);
});
test('impossible topic totals and malformed counts cannot inflate reports',()=>{
 const rows=[{items:{'physics:':[2,1,1],'physics:mechanics':[3,1,1]}},{items:{'physics:':[3,2,10]}}];
 const physics=summarizeBreakdown(rows).find(x=>x.id==='physics');
 assert.equal(physics.attempts,1);assert.equal(physics.topics.length,0);
});

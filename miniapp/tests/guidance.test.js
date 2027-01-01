import test from 'node:test';
import assert from 'node:assert/strict';
import {focusTopics} from '../guidance.js';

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

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SUBJECTS,TOPICS,UNT_SPECIFICATION,buildPractice} from '../model.js';
import {QUESTION_KEYS} from '../../telegram-api/worker/question-keys.js';

test('all 358 numbered specification rows in 16 subjects have a playable, gradeable question',()=>{
 assert.deepEqual(Object.keys(UNT_SPECIFICATION).sort(),Object.keys(SUBJECTS).sort());
 const sources=JSON.parse(readFileSync(new URL('../../scripts/question_bank_v3/spec_2026/sources.json',import.meta.url)));
 let total=0;
 const added=new Set();
 for(const [subject,{source,topics}] of Object.entries(UNT_SPECIFICATION)){
  assert.equal(source,sources[subject].url);
  assert.equal(topics.length,sources[subject].rows);
  const file=JSON.parse(readFileSync(new URL('../data/'+subject+'.json',import.meta.url)));
  const bank=new Map(file.map(question=>[question.id,question]));
  for(const [index,topic] of topics.entries()){
   assert.equal(topic.number,index+1);
   const anchor=bank.get(topic.questionId);
   assert.equal(anchor.topic,topic.id);
   assert.equal(TOPICS[topic.id],topic.label);
   assert.deepEqual(anchor.specification,{year:2026,row:topic.number});
   assert.ok(!added.has(anchor.id));added.add(anchor.id);
   assert.ok(topic.practiceIds.includes(anchor.id));
   assert.equal(topic.practiceIds.length,new Set(topic.practiceIds).size);
   const drill=buildPractice(topic.practiceIds.map(id=>bank.get(id)));
   assert.equal(drill.length,topic.practiceIds.length);
   for(const q of drill)assert.deepEqual(QUESTION_KEYS[q.id],[subject,q.type,q.points,q.correctAnswers.join(''),q.options.map(o=>o.id).join('')]);
   total++;
  }
 }
 assert.equal(total,358);
});

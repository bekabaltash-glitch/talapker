import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessmentForm,assessmentPrompts,gradeAssessment} from './assessment.js';
import {COMBINATIONS,SUBJECTS} from '../../miniapp/model.js';
import {assessmentPoints,studyRewardDaysFor,REWARD_GOAL_COST} from '../../miniapp/study-rewards.js';

test('private forms cover every profile and subject, and withhold grading keys',async()=>{
 const stem=q=>JSON.stringify([q.text,q.context??'',q.code??'']);
 const publicStems=new Set(Object.keys(SUBJECTS).flatMap(subject=>JSON.parse(
  readFileSync(new URL('../../miniapp/data/'+subject+'.json',import.meta.url),'utf8')
 ).map(stem)));
 for(const [mode,selections] of [['full',COMBINATIONS.map(pair=>pair.join(','))],['subject',Object.keys(SUBJECTS)]]){
  for(const selection of selections){
   const form=await assessmentForm('isolated-fixture','student-a','first',mode,selection);
   assert.ok(form.every(q=>!publicStems.has(stem(q))));
   assert.ok(assessmentPrompts(form).every(q=>!Object.hasOwn(q,'correctAnswers')));
   const grade=gradeAssessment(form,selection,mode,'first',{began:0,ended:150000},form.map(q=>q.correctAnswers.join('')));
   assert.equal(grade.maximum,mode==='full'?140:10);
   assert.equal(grade.score,grade.maximum);
   assert.equal(grade.baseCoins,mode==='full'?12:6);
   assert.equal(form.length,mode==='full'?120:10);
  }
 }
 assert.deepEqual(await assessmentForm('isolated-fixture','student-a','first','subject','biology'),
  await assessmentForm('isolated-fixture','student-a','first','subject','biology'));
 assert.notDeepEqual(await assessmentForm('isolated-fixture','student-a','first','subject','biology'),
  await assessmentForm('isolated-fixture','student-b','first','subject','biology'));
});

test('score cutoffs use the exact ratio and the prize goal excludes referral and competition tokens',()=>{
 assert.deepEqual([83,84,104,105,125,126].map(score=>assessmentPoints('full',score,140)),[0,4,4,8,8,12]);
 assert.deepEqual([5,6,7,8,9,10].map(score=>assessmentPoints('subject',score,10)),[0,2,2,4,6,6]);
 assert.equal(REWARD_GOAL_COST,4230);
 assert.equal(studyRewardDaysFor('plus'),150);
 assert.equal(studyRewardDaysFor('pro'),120);
});

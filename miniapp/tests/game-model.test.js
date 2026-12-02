import test from 'node:test';
import assert from 'node:assert/strict';
import {playerLevel,prizeProgress,quizPosition,validQuiz} from '../game-model.js';
test('level is based on lifetime earned points so redemption does not reduce it',()=>{assert.equal(playerLevel(0).level,1);assert.equal(playerLevel(50).level,2);assert.equal(playerLevel(200).level,3);assert.equal(playerLevel(200).remaining,250);assert.equal(playerLevel(-100).level,1);assert.equal(playerLevel(NaN).progress,0);});
test('prize progress requires a real active stocked item and never reserves it',()=>{const p={cost:1000,stock:1,active:true};assert.deepEqual(prizeProgress(250,p),{percent:25,remaining:750,ready:false});assert.equal(prizeProgress(1000,p).ready,true);assert.equal(prizeProgress(1000,{...p,stock:0}).ready,false);assert.equal(prizeProgress(1000,{...p,active:false}).ready,false);assert.equal(prizeProgress(1,{cost:0}),null);assert.equal(p.stock,1);});
test('returning after background time advances all elapsed questions and cannot reset five minutes',()=>{const q={index:2,issuedAt:0,questionEndsAt:60000};assert.deepEqual(quizPosition(q,65000),{index:3,questionEndsAt:90000,finished:false});assert.equal(quizPosition(q,300001).finished,true);assert.equal(quizPosition(q,300001).index,10);assert.equal(validQuiz({}),false);});

test('a damaged saved quiz cannot break app startup or leave guest grading without keys',()=>{
 const options=['A','B','C','D'].map(id=>({id,text:id}));
 const question={id:'q',text:'Question',options};
 const quiz={questions:Array(10).fill(question),answers:Array(10).fill(null),index:0,issuedAt:0,questionEndsAt:30000};
 assert.equal(validQuiz(quiz),true);
 for(const damaged of [null,{...question,options:[null,...options.slice(1)]},{...question,options:Array(4).fill(options[0])}]){
  assert.equal(validQuiz({...quiz,questions:[damaged,...quiz.questions.slice(1)]}),false);
 }
 assert.equal(validQuiz({...quiz,guest:true}),false);
 assert.equal(validQuiz({...quiz,guest:true,correct:Array(10).fill('A')}),true);
});

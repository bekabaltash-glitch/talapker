import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gradeTraining} from './training-grade.js';
import {QUESTION_KEYS} from './question-keys.js';
import worker from './index.js';
import {selectTraining,trainingDay} from '../../miniapp/growth-model.js';
const bank=JSON.parse(readFileSync(new URL('../../miniapp/data/mathematics.json',import.meta.url),'utf8')),questions=selectTraining(bank,10),daily=questions.slice(0,5),answers=qs=>Object.fromEntries(qs.map(q=>[q.id,q.correctAnswers]));
const project='talapker-mini-20261028',uid='tg_'+'a'.repeat(32),id='11111111-1111-4111-8111-111111111111';
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const env={FIREBASE_SIGNER_JSON:JSON.stringify({project_id:project,client_email:'fixture@'+project+'.iam.gserviceaccount.com',private_key:'-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await crypto.subtle.exportKey('pkcs8',key.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----'})};
const idToken='e30.'+Buffer.from(JSON.stringify({user_id:uid,aud:project,telegram:true,telegram_id:'123'})).toString('base64url')+'.fixture';
async function request(body={},o={}){const original=fetch,day=trainingDay(),isDaily=body.kind==='daily',qs=isDaily?daily:questions,began=Date.now()-(o.expired?1500000:o.fast?100:60000);let reads=0;globalThis.fetch=async(url,init)=>{if(String(url).includes('accounts:lookup'))return new Response(JSON.stringify({users:[{localId:uid}]}),{status:o.badLogin?400:200});reads++;assert.equal(init.headers.Authorization,'Bearer '+idToken);if(String(url).includes('/results/')||String(url).includes('/dailyResults/'))return o.existing?new Response(JSON.stringify({fields:{score:{integerValue:'4'},maximum:{integerValue:'10'}}})):new Response('{}',{status:404});if(String(url).includes('/answers/')||String(url).includes('/dailyAnswers/')){
 if(o.noSubmission)return new Response('{}',{status:404});
 const submitted=o.submitted??answers(qs);
 return new Response(JSON.stringify({fields:{
  createdAt:{timestampValue:new Date(began+50).toISOString()},
  answers:{arrayValue:{values:qs.map(q=>({stringValue:(submitted[q.id]||[]).join('')}))}}
 }}));
}if(String(url).includes('/starts/'))return new Response(JSON.stringify({fields:{nickname:{stringValue:'Aruzhan'},startedAt:{timestampValue:new Date(began).toISOString()}}}));if(o.denied)return new Response('{}',{status:403});return new Response(JSON.stringify({fields:{kind:{stringValue:'duel'},questionIds:{arrayValue:{values:qs.map(q=>({stringValue:q.id}))}},createdAt:{timestampValue:new Date(began).toISOString()},expiresAt:{timestampValue:new Date(Date.now()+86400000).toISOString()}}}));};try{const r=await worker.fetch(new Request('https://fixture.invalid/api/training-result',{method:'POST',headers:{Origin:'https://'+project+'.web.app','Content-Type':'application/json'},body:JSON.stringify({idToken,kind:'challenge',id:isDaily?String(day):id,answers:answers(qs),...body})}),env);return {status:r.status,body:await r.json(),reads};}finally{globalThis.fetch=original;}}
test('training grader rejects foreign answers, duplicate IDs and client score fabrication',()=>{const ids=questions.map(q=>q.id);assert.equal(gradeTraining(ids,answers(questions),QUESTION_KEYS,10).score,questions.reduce((n,q)=>n+q.points,0));assert.equal(gradeTraining(ids,{},QUESTION_KEYS,10).score,0);assert.throws(()=>gradeTraining([ids[0],...ids.slice(0,-1)],{},QUESTION_KEYS,10));assert.throws(()=>gradeTraining(ids,{unknown:['A']},QUESTION_KEYS,10));assert.throws(()=>gradeTraining(ids,{[ids[0]]:['Z']},QUESTION_KEYS,10));});
test('challenge server attests exact room, canonical grade, nickname and elapsed time',async()=>{const r=await request({score:999,maximum:999});assert.equal(r.status,200);const token=JSON.parse(Buffer.from(r.body.token.split('.')[1],'base64url'));assert.equal(token.uid,uid);assert.equal(token.claims.training_id,id);assert.equal(token.claims.training_name,'Aruzhan');assert.equal(token.claims.training_score,questions.reduce((n,q)=>n+q.points,0));assert.equal(token.claims.training_committed,true);assert.equal(token.claims.training_seconds,10);});
test('daily completion requires all five answered and respects elapsed time',async()=>{const missing=await request({kind:'daily'},{submitted:{}});assert.equal(missing.body.error,'ANSWER_ALL_FIVE');assert.equal(missing.body.token,undefined);const valid=await request({kind:'daily'});assert.equal(valid.status,200);assert.equal(JSON.parse(Buffer.from(valid.body.token.split('.')[1],'base64url')).claims.training_kind,'daily');assert.equal((await request({}, {fast:true})).body.error,'TRAINING_TOO_FAST');});
test('expired, unauthorized and inaccessible tests never reach signing; retries return existing result',async()=>{assert.equal((await request({}, {expired:true})).body.error,'TRAINING_EXPIRED');const bad=await request({}, {badLogin:true});assert.equal(bad.status,401);assert.equal(bad.reads,0);assert.equal((await request({}, {denied:true})).status,403);const prior=await request({}, {existing:true});assert.deepEqual(prior.body,{existing:true,score:4,maximum:10});});

test('training requires a committed submission and always grades it instead of the request body',async()=>{
 const missing=await request({}, {noSubmission:true});
 assert.equal(missing.status,409);
 assert.equal(missing.body.token,undefined);
 const first=await request({answers:{}});
 const retry=await request({answers:{ignored:['Z']},score:0});
 assert.equal(first.status,200);
 assert.equal(retry.body.score,first.body.score);
});

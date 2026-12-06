import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

test('the public exam bank cannot trigger an exam reward attestation',async()=>{
 const response=await worker.fetch(new Request('https://fixture.invalid/api/exam-reward',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({sessionId:'practice-attempt-12345678'})
 }),{});
 assert.equal(response.status,410);
 assert.deepEqual(await response.json(),{error:'EXAM_REWARDS_PAUSED'});
});

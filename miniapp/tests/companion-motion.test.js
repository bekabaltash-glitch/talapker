import test from 'node:test';
import assert from 'node:assert/strict';
import {motionAllowed,createFeedback,roadmapCurve,levelMedal} from '../companion/motion.js';
import {catSVG} from '../companion/cat-art.js';

test('motion respects both the saved pause control and the device reduced-motion setting',()=>{
 assert.equal(motionAllowed({},true),true);assert.equal(motionAllowed({},false),false);
 assert.equal(motionAllowed({matchMedia:()=>({matches:true})},true),false);
 assert.equal(motionAllowed({matchMedia:()=>({matches:false})},true),true);
});
test('haptics only run on explicit supported actions and are throttled',()=>{
 const calls=[],env={matchMedia:()=>({matches:false}),Telegram:{WebApp:{platform:'android',isVersionAtLeast:()=>true,HapticFeedback:{impactOccurred:v=>calls.push(v),notificationOccurred:v=>calls.push(v)}}}};
 const feedback=createFeedback(env,()=>true);assert.deepEqual(calls,[]);assert.equal(feedback('light'),true);assert.equal(feedback('light'),false);assert.deepEqual(calls,['light']);
 assert.equal(createFeedback(env,()=>false)('success'),false);
 env.matchMedia=()=>({matches:true});assert.equal(createFeedback(env,()=>true)('success'),false);assert.deepEqual(calls,['light']);
 env.matchMedia=()=>({matches:false});assert.equal(createFeedback(env,()=>true)('success'),true);assert.deepEqual(calls,['light','success']);
 assert.equal(createFeedback({},()=>true)('light'),false);
});
test('the roadmap curves connect the measured node centers and ignore invalid coordinates',()=>{
 assert.equal(roadmapCurve([]),'');assert.equal(roadmapCurve([{x:70,y:30},{x:140,y:120},{x:210,y:210}]),'M 70 30 C 70 75, 140 75, 140 120 C 140 165, 210 165, 210 210');
 assert.equal(roadmapCurve([{x:NaN,y:5},{x:3,y:4}]),'M 3 4');
});
test('the cat has independent motion parts while sleeping keeps closed eyes',()=>{
 const awake=catSVG(),sleeping=catSVG({sleeping:true});for(const part of ['cat-head','cat-torso','cat-ear-left','cat-ear-right','cat-tail','cat-eyes'])assert.ok(awake.includes(part));
 assert.ok(sleeping.includes('cat-asleep'));assert.equal(sleeping.includes('ellipse cx="113" cy="137"'),false);assert.ok(levelMedal(4).includes('<strong>4</strong>'));assert.ok(levelMedal('bad').includes('<strong>1</strong>'));
});

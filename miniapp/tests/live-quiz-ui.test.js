import test from 'node:test';
import assert from 'node:assert/strict';
import {liveQuizUI} from '../live-quiz-ui.js';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('an unavailable live result can be retried and ranks only the returned answers',async()=>{
 let reads=0;
 const round={text:'2 + 2?',options:['4','5','6','7'],openedAt:{toMillis:()=>1000}};
 const confirmed={...round,correct:'A',answers:[{id:'p',choice:'A',answeredAt:{toMillis:()=>2000}}]};
 const api={
  joinLiveRoom:async()=>({code:'ABCD2345',uid:'p'}),
  watchLiveRoom(_code,receive){
   receive('room',{hostUid:'host',index:0,phase:'reveal'});
   receive('players',[{id:'p',name:'Айша'}]);
   return ()=>{};
  },
  watchLiveRound(_code,_index,_uid,receive){receive('round',round);receive('answer','A');return ()=>{};},
  readRevealedRound:async()=>++reads===1?null:confirmed
 };
 const ui=liveQuizUI({button:(_label,action)=>action,esc:String,paint(){},remember(){},load:async()=>api});
 await ui.enter('Айша','ABCD2345');
 await flush();
 assert.match(ui.view(),/live-ranking-retry/);
 assert.doesNotMatch(ui.view(),/class="live-ranks"/);
 await ui.act('live-ranking-retry');
 await flush();
 assert.equal(reads,2);
 assert.match(ui.view(),/live-correct/);
 assert.match(ui.view(),/1 дұрыс/);
 assert.doesNotMatch(ui.view(),/live-ranking-retry/);
 ui.stop();
});

test('live sound follows phase transitions once and ignores callbacks after leaving',async()=>{
 let update;
 const cues=[];
 const api={
  joinLiveRoom:async()=>({code:'ABCD2345',uid:'p'}),
  watchLiveRoom(_code,receive){update=receive;return ()=>{};},
  watchLiveRound(){return ()=>{};},
  readRevealedRound:async()=>null
 };
 const ui=liveQuizUI({remember(){},paint(){},load:async()=>api,cue:name=>cues.push(name)});
 await ui.enter('Айша','ABCD2345');
 for(const phase of ['lobby','question','question','reveal','reveal','finished']){
  update('room',{hostUid:'p',index:phase==='lobby'?-1:0,phase});
 }
 ui.stop();
 update('room',{index:1,phase:'question'});
 assert.deepEqual(cues,['start','reveal','finish']);
});

test('a live participant hears one graded cue per published answer and none for a skipped round',async()=>{
 for(const [choice,expected] of [['A','correct'],['B','incorrect'],[null,null]]){
  const cues=[];
  let update;
  const api={
   joinLiveRoom:async()=>({code:'ABCD2345',uid:'player'}),
   watchLiveRoom(_code,receive){update=receive;return ()=>{};},
   watchLiveRound(){return ()=>{};},
   readRevealedRound:async()=>({correct:'A',answers:choice?[{id:'player',choice}]:[]})
  };
  const ui=liveQuizUI({load:async()=>api,paint(){},remember(){},cue:name=>cues.push(name)});
  await ui.enter('Оқушы','ABCD2345');
  const room={hostUid:'host',index:0};
  update('room',{...room,phase:'question'});
  assert.deepEqual(cues,[]);
  update('room',{...room,phase:'reveal'});
  await flush();
  update('room',{...room,phase:'reveal'});
  assert.deepEqual(cues,expected?[expected]:[]);
  ui.stop();
 }
});

test('live XP is awarded once from completed ranking after delayed answers arrive',async()=>{
 let update;
 const credits=[];
 const api={
  joinLiveRoom:async()=>({code:'ABCD2345',uid:'p'}),
  watchLiveRoom(_code,receive){update=receive;return ()=>{};},
  watchLiveRound(){return ()=>{};},
  readRevealedRound:async()=>({correct:'A',openedAt:{toMillis:()=>1000},answers:[{id:'p',choice:'A',answeredAt:{toMillis:()=>3000}}]})
 };
 const ui=liveQuizUI({paint(){},remember(){},load:async()=>api,onFinish:(...result)=>credits.push(result)});
 await ui.enter('Айша','ABCD2345');
 const room={hostUid:'host',index:0,phase:'finished',createdAt:{toMillis:()=>1000}};
 update('room',room);
 await flush();
 assert.equal(credits.length,0);
 update('players',[{id:'p',name:'Айша'}]);
 update('room',room);
 assert.deepEqual(credits,[['p','ABCD2345-1000',1]]);
 ui.stop();
});

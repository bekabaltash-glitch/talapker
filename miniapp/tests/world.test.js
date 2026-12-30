import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,restoreState,awardRun} from '../companion/model.js';
import {newBoard,boardHint,moveBoard,resetBoard,regions,todayMask,worldPoints,nextRegion} from '../companion/world.js';
import {replayCompanionActions} from '../companion/sync.js';
import {travelDay,trail} from '../companion/travel.js';

test('all worlds have solvable openings and hints work after a detour and reset',()=>{
 let seed=481;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const kind of Object.keys(regions)){
  for(let i=0;i<120;i++){
   const g=newBoard(kind,rng);
   assert.equal(moveBoard(g,12),false);
   assert.equal(moveBoard(g,boardHint(g)),true);
   resetBoard(g);
   assert.equal(g.moves,0);
   assert.equal(g.board,g.start);
   for(let j=0;j<9;j++)moveBoard(g,Math.floor(rng()*9));
   for(let j=0;j<30&&!g.won;j++)assert.equal(moveBoard(g,boardHint(g)),true);
   assert.equal(g.won,true);
   assert.equal(moveBoard(g,1),false);
   if(kind==='water')assert.ok(g.board.includes(g.pool[2]));
   if(kind==='stars')assert.equal(g.board,511);
   if(kind==='slide')assert.equal(g.board,'123456780');
  }
 }
});
const event=(kind,id,score,at)=>({kind:'run',at,run:{kind,id,at,score,xp:regions[kind]?.xp??worldPoints(kind,score)}});
test('lesson, live quiz and travel share one daily bonus even after sync retries',()=>{
 const at=Date.now()-10,base=freshState(at);
 const actions=[event('lesson','a',1,at),event('live','b',6,at),{kind:'travel',walk:trail(travelDay(at)),at}];
 for(const batch of [actions,[...actions].reverse()]){
  const state=restoreState(replayCompanionActions(base,batch));
  assert.equal(state.xp,10+30+25+30);
  assert.equal(state.coins,0);
  assert.equal(todayMask(state,at),7);
  assert.equal(state.history.filter(r=>r.bonus).length,1);
  assert.deepEqual(replayCompanionActions(state,actions),state);
  assert.equal(nextRegion(state.xp).title,'Орбита');
 }
});
test('an Almaty day resets the combo and light reward independently of currency',()=>{
 const at=Date.parse('2026-01-02T18:59:59Z');
 const events=[event('exam','1',14,at),event('light','2',1,at),event('light','3',1,at),event('quiz','4',5,at+2000)];
 const result=replayCompanionActions(freshState(at),events);
 assert.equal(result.xp,28+25+25);
 assert.equal(todayMask(result,at),5);
 assert.equal(todayMask(result,at+2000),2);
 assert.equal(result.coins,0);
 assert.equal(worldPoints('group',8),16);
 assert.equal(worldPoints('duel',8),40);
 assert.equal(worldPoints('exam',120),120);
});
test('new games respect XP gates and each round pays once',()=>{
 const at=Date.now(),state=freshState(at);
 const water=event('water','b',6,at);
 assert.throws(()=>awardRun(state,water.run));
 const next=replayCompanionActions(state,[event('stars','a',5,at),water,water]);
 assert.equal(next.xp,110);
 assert.equal(next.coins,40);
 assert.equal(next.history.length,2);
 assert.throws(()=>awardRun(next,{...water.run,id:'c',xp:300}));
});

test('retired room awards can only replay once from the offline queue without losing later study events',()=>{
 const at=Date.now(),base=freshState(at);
 const win={kind:'run',at,run:{kind:'mafia',id:'mafia:ABCD2345',at,score:1,xp:40,centre:true}};
 assert.equal(worldPoints('mafia',1),0);
 assert.throws(()=>awardRun(base,win.run));
 const batch=[win,event('lesson','lesson:1',1,at)];
 const next=replayCompanionActions(base,batch);
 assert.equal(next.xp,54);
 assert.equal(next.cityXP,44);
 assert.equal(next.coins,base.coins);
 assert.deepEqual(replayCompanionActions(restoreState(next),batch),next);
});

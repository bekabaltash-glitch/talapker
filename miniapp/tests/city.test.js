import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCity,buildings,available,weekId} from '../city/model.js';
import {cityMap} from '../city/map.js';
import {freshState,awardRun,restoreState} from '../companion/model.js';
import {trainingDay} from '../growth-model.js';

const day=trainingDay(Date.parse('2026-12-28T01:00:00Z'));
test('TALAPKER City progresses once per source per day even across repeated syncs',()=>{
 const initial=advanceCity({},day,{days:1,daily:true});
 const input={days:1,daily:true,quiz:6,exam:2};
 const next=advanceCity(initial,day,input);
 assert.deepEqual(advanceCity(next,day,input),next);
 assert.equal(next.level,3);
 assert.equal(next.points,13);
 assert.equal(next.energy,1);
 const later=advanceCity(next,day,{...input,exam:23});
 assert.equal(later.points,19);
 assert.equal(later.level,3);
 assert.equal(available(later.level,'arena'),false);
 const tomorrow=advanceCity(later,day+1,{days:2,daily:true});
 assert.equal(tomorrow.points,24);
 assert.equal(available(tomorrow.level,'arena'),true);
 assert.equal(advanceCity(tomorrow,day+7,{days:2}).points,0);
 assert.equal(weekId(day),weekId(day+6));
 assert.notEqual(weekId(day),weekId(day+7));
});
test('Bank carries fractional rewards and never credits old tests on unlock',()=>{
 const first=advanceCity({},day,{days:4,exam:6});
 assert.equal(first.bank,0);
 const b=advanceCity(first,day,{days:4,exam:16});
 const c=advanceCity(b,day+1,{days:4,exam:8});
 assert.equal(c.paid,0);
 const d=advanceCity(c,day+2,{days:4,exam:23});
 assert.equal(d.bank,41);
 assert.equal(d.paid,2);
 assert.equal(advanceCity(d,day+2,{days:4,exam:23}).paid,2);
});
test('City XP comes only from games and the game centre does not multiply tokens or exam XP',()=>{
 const run={kind:'stars',id:'first',at:Date.now(),xp:50,centre:true};
 const first=awardRun(freshState(),run);
 assert.equal(first.gained,55);
 assert.equal(first.coinsGained,20);
 assert.equal(first.state.cityXP,55);
 assert.equal(awardRun(first.state,run).gained,0);
 const next=awardRun(first.state,{...run,kind:'exam',score:10,id:'exam:1',xp:20});
 assert.equal(next.gained,20);
 assert.equal(restoreState(next.state).cityXP,55);
});
test('Eight buildings and the collection tower each have an independent map control',()=>{
 const html=cityMap(10,true,'arena');
 for(const b of buildings)assert.ok(html.includes('data-id="'+b.id+'"'));
 assert.ok(html.includes('data-id="museum"'));
 assert.equal(buildings.length,8);
 assert.doesNotMatch(cityMap(10,true,'',true),/data-action/);
});

test('Library and laboratory deliver ten questions for all 16 subjects including reading passages',async()=>{
 const {readFileSync}=await import('node:fs');
 const {SUBJECTS}=await import('../model.js');
 const {cityQuestions}=await import('../city/model.js');
 for(const id of Object.keys(SUBJECTS)){
  const bank=JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url),'utf8'));
  for(const mode of ['library','lab']){
   const qs=cityQuestions(bank,mode);
   assert.equal(new Set(qs.map(q=>q.id)).size,10,id+' '+mode);
   if(mode==='lab')assert.ok(qs.every(q=>q.difficulty==='hard'));
   if(id==='reading')assert.ok(qs.every(q=>q.context));
  }
 }
});
test('City invite links select just one public week and city',async()=>{
 const {cityInvitation}=await import('../city/model.js');
 const alias=crypto.randomUUID();
 assert.deepEqual(cityInvitation('city_2972_'+alias),{week:'2972',alias});
 for(const value of ['city_2972_../../private','mafia_ABCD2345','city_2972_abc','city_2972_'+alias+'_'])assert.equal(cityInvitation(value),null);
});

test('City receipts reveal the actual building, bank credit and daily gains once',async()=>{
 const {cityGain}=await import('../city/model.js');
 const a=advanceCity({},day,{days:1,daily:true});
 assert.deepEqual(cityGain({},a,'daily'),['+1 материал','Кітапхана ашылды']);
 const b=advanceCity(a,day,{days:1,daily:true,quiz:5});
 assert.deepEqual(cityGain(a,b,'quiz'),['+1 энергия','Ойын орталығы ашылды']);
 assert.deepEqual(cityGain(b,b,'quiz'),[]);
 assert.deepEqual(cityGain(b,b,'test',1),['Банк +1 токен']);
});

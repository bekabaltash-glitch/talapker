import test from 'node:test';
import assert from 'node:assert/strict';
import {competitionBoard,competitionDay,competitionPeriod,competitionTotals,COMPETITION_REWARDS} from '../competition-model.js';
import {closedCompetitionBoards,settleCompetitionAwards} from '../../functions/competition-awards.js';

test('Almaty midnight opens the next Monday and calendar month boards',()=>{
 for(const [window,boundary] of [['week','2026-12-06T19:00:00Z'],['month','2026-12-31T19:00:00Z'],['month','2028-02-29T19:00:00Z']]){
  const now=Date.parse(boundary),before=competitionDay(now-1),after=competitionDay(now);
  const old=competitionBoard('mix',window,before),current=competitionBoard('mix',window,after);
  assert.notEqual(old,current);
  const closed=closedCompetitionBoards(now);
  assert.ok(closed.some(board=>board.id===old&&board.points===COMPETITION_REWARDS[window]));
  assert.ok(closed.every(board=>board.id!==current));
  assert.equal(competitionPeriod(before,window).end,after);
 }
});

test('correct answers outrank speed and equal scores prefer the faster total time',()=>{
 const ten=competitionTotals(null,10,300,'today');
 const nine=competitionTotals(null,9,12,'today');
 assert.ok(ten.rank>nine.rank);
 const next=competitionTotals(ten,9,10,'tomorrow');
 assert.deepEqual([next.score,next.seconds,next.played,next.lastAttempt],[19,310,2,'tomorrow']);
 assert.ok(competitionTotals(null,10,299,'today').rank>ten.rank);
});

function awardFixture(initial){
 const docs=new Map(Object.entries(initial));
 const snap=id=>({id:id.split('/').at(-1),exists:docs.has(id),data:()=>docs.get(id)});
 const ref=path=>({path,collection:key=>collection(path+'/'+key)});
 const collection=path=>({doc:key=>ref(path+'/'+key),orderBy:(field,order)=>({limit:count=>({path,field,order,count})})});
 const db={collection,runTransaction:async fn=>{
  const changes=[];
  await fn({get:async ref=>{
   if(!ref.count)return snap(ref.path);
   const matching=[...docs.keys()].filter(key=>key.startsWith(ref.path+'/'))
    .sort((a,b)=>docs.get(b)[ref.field]-docs.get(a)[ref.field]||b.localeCompare(a));
   return {docs:matching.slice(0,ref.count).map(snap)};
  },set:(ref,doc)=>changes.push([ref.path,doc])});
  for(const [path,doc] of changes)docs.set(path,doc);
 }};
 return {db,docs};
}
test('payout honors ranked winner and settles repeated runs without minting twice',async()=>{
 const now=Date.parse('2026-12-31T19:10:00Z'),day=competitionDay(now);
 const winner='tg_'+'a'.repeat(32),loser='tg_'+'b'.repeat(32);
 const weekly=competitionBoard('mix','week',competitionPeriod(day,'week').start-1);
 const monthly=competitionBoard('sprint','month',day-1);
 const current=competitionBoard('mix','month',day);
 const wallet='members/'+winner+'/coins/wallet';
 const prefix=id=>'arenaRankings/'+id+'/rankEntries/';
 const f=awardFixture({
  [prefix(weekly)+winner]:{score:27,seconds:60,rank:269940},
  [prefix(weekly)+loser]:{score:27,seconds:80,rank:269920},
  [prefix(monthly)+winner]:{score:100,seconds:250,rank:999750},
  [prefix(current)+loser]:{score:8,seconds:50,rank:79950},
  [wallet]:{balance:22,earned:100,spent:78}
 });
 await settleCompetitionAwards(f.db,()=>now,now);
 await settleCompetitionAwards(f.db,()=>now+5000,now+5000);
 assert.equal(f.docs.get(wallet).balance,152);
 assert.equal(f.docs.get(wallet).earned,230);
 assert.equal(f.docs.get(wallet).spent,78);
 assert.equal(f.docs.get('arenaRankings/'+weekly).winner,winner);
 assert.equal(f.docs.get('arenaRankings/'+monthly).points,100);
 assert.ok(!f.docs.has('arenaRankings/'+current));
 assert.equal([...f.docs.keys()].filter(path=>path.includes('/coinEvents/')).length,2);
});

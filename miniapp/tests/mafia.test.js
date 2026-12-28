import test from 'node:test';
import assert from 'node:assert/strict';
import {createMafia} from '../mafia/ui.js';
import {awardRun,freshState} from '../companion/model.js';

function host(){
 const sent=[],saved=new Map(),earned=[];
 const user={uid:'tg_user',telegram:true};
 let last={name:'Ойыншы 15',createdToday:0,wins:0,played:0,roomLimit:5,rooms:[]};
 const api={active:()=>true,account:()=>user,sound:()=>'',esc:String,url:'https://t.me/fixture/game?startapp',
  paint(){},token:async()=>user.uid,toast(){},cue(){},read:k=>saved.get(k),write:(k,v)=>saved.set(k,v),
  earn:(...args)=>earned.push(args),tier:()=>user.tier,share:url=>sent.push(url),
  post:async body=>{sent.push(body);return Response.json({now:Date.now(),session:'temporary',...last});}};
 return {ui:createMafia(api),api,sent,earned,user,update:changes=>last={...last,...changes}};
}
test('Mafia invite prefills a code but never joins or spends automatically',async()=>{
 const {ui,sent}=host();
 ui.prepare('ABCD2345');
 await ui.refresh();
 assert.match(ui.view(),/value="ABCD2345"/);
 assert.deepEqual(sent.map(b=>b.action),['sync']);
 await ui.act('mf-join',{dataset:{code:'ABCD2345'}});
 assert.equal(sent[1].session,'temporary');
 assert.equal(sent[1].idToken,undefined);
 ui.stop();
 assert.doesNotMatch(ui.view(),/ABCD2345/);
});
test('Mafia refresh does not duplicate XP or mint currency and a new user cannot see the prior seat',async()=>{
 const {ui,update,earned,user}=host();
 const room={code:'ABCD2345',phase:'night',role:'doctor',round:1,turn:1,seat:1,alive:true,people:[{seat:1,name:'First',alive:true,role:'doctor'}],targets:[1],chat:[],log:[],until:Date.now()+30000};
 update({room});
 await ui.refresh();
 assert.match(ui.view(),/Рөлді ашу/);
 assert.doesNotMatch(ui.view(),/Дәрігер/);
 await ui.act('mf-role',{dataset:{}},{querySelector:()=>null});
 assert.match(ui.view(),/Дәрігер/);
 await ui.act('mf-role',{dataset:{}},{querySelector:()=>null});
 update({reward:room.code,wins:1,xp:40,room:{...room,phase:'end',winner:'town',won:true}});
 await ui.refresh();await ui.refresh();
 assert.deepEqual(earned,[[user.uid,room.code]]);
 const run={id:'mafia:'+room.code,kind:'mafia',score:1,xp:40};
 const once=awardRun(freshState(),run);
 assert.equal(once.state.coins,0);assert.equal(once.state.xp,40);
 assert.equal(awardRun(once.state,run).gained,0);
 user.uid='different';
 assert.doesNotMatch(ui.view(),/Дәрігер|Қала жеңді/);
});
test('Mafia offers creation only to subscribers with rooms left, joining remains available',async()=>{
 const {ui,user,update,sent}=host();
 update({rooms:[{code:'ABCD2345',count:4}]});
 await ui.refresh();
 assert.doesNotMatch(ui.view(),/mf-create|mf-unlock/);
 assert.match(ui.view(),/data-page="payments"/);
 for(const tier of ['plus','pro']){
  user.tier=tier;
  update({createdToday:2});
  await ui.refresh();
  assert.match(ui.view(),/3 \/ 5 бөлме/);
  await ui.act('mf-create',{dataset:{visibility:'public'}});
  assert.equal(sent.at(-1).idToken,user.uid);
  assert.equal(sent.at(-1).session,'');
  update({createdToday:5});
  await ui.refresh();
  assert.equal(ui.view().match(/mf-create[^>]+disabled/g)?.length,2);
  assert.doesNotMatch(ui.view(),/mf-join[^>]*disabled/);
 }
});

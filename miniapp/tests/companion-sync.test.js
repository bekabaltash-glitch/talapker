import assert from 'node:assert/strict';
import test from 'node:test';
import {dayKey,freshState,recordStudyDay} from '../companion/model.js';
import {createCompanionSync,mergeLegacyCompanion,replayCompanionActions} from '../companion/sync.js';

const today=Date.now(),dayMs=86400000;
const sprint=(id,at=today)=>({kind:'run',at,run:{kind:'sprint',id,score:5,xp:70,at}});
const action=(kind,properties)=>({kind,at:today,...properties});

function storage(){
 const data=new Map();
 return {
  get length(){return data.size;},key:index=>[...data.keys()][index]??null,
  getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)
 };
}
function backend(){
 const accounts=new Map(),checkpoints=new Map();
 return {
  accounts,offline:false,dropAck:false,
  async exchange(uid,{seed,stream,entries}){
   if(this.offline)throw Error('offline');
   const existing=accounts.get(uid);
   const imported=!!seed&&!existing?.imported;
   const base=imported?mergeLegacyCompanion(existing?.state,seed):existing?.state||freshState();
   const key=uid+':'+stream,cursor=checkpoints.get(key)||0;
   const pending=entries.filter(row=>row.seq>cursor);
   const state=replayCompanionActions(base,pending.map(row=>row.action));
   if(imported||pending.length)accounts.set(uid,{state,imported:imported||existing?.imported});
   if(pending.length)checkpoints.set(key,pending.at(-1).seq);
   if(this.dropAck){this.dropAck=false;throw Error('response lost');}
   return accounts.get(uid)?.state??null;
  }
 };
}
function device(cloud,id,disk=storage()){
 let callback,latest=null,status='';
 const sync=createCompanionSync({
  storage:disk,id:()=>id,schedule:fn=>{callback=fn;return id;},cancel:()=>{callback=null;},
  exchange:cloud.exchange.bind(cloud),update:(state,next)=>{if(state)latest=state;status=next;}
 });
 return {
  disk,activate:(uid,legacy=freshState())=>sync.activate(uid,legacy),append:sync.append,request:sync.request,
  get latest(){return latest;},get status(){return status;},
  async flush(){
   while(callback){
    const run=callback;
    callback=null;
    run();
    await new Promise(resolve=>setImmediate(resolve));
   }
  }
 };
}

test('a second device restores migrated coins, level, theme, care and streak while another member starts empty',async()=>{
 const cloud=backend(),first=device(cloud,'a'),second=device(cloud,'b');
 const legacy=replayCompanionActions({...freshState(),coins:180,petName:'Бұлт'},[
  sprint('original'),action('buy-theme',{id:'cherry'}),action('feed',{id:'kibble'})
 ]);
 first.activate('owner',legacy);
 await first.flush();
 second.activate('owner');
 await second.flush();
 assert.equal(second.latest.petName,'Бұлт');
 assert.equal(second.latest.xp,70);
 assert.equal(second.latest.coins,80);
 assert.equal(second.latest.theme,'cherry');
 assert.equal(second.latest.food.kibble,2);
 assert.equal(second.latest.streak.lastDay,dayKey(today));
 second.activate('other');
 await second.flush();
 assert.equal(second.latest.coins,0);
 assert.equal(second.latest.petName,'Миу');
});

test('offline actions survive a restart and retry safely when the commit acknowledgement is lost',async()=>{
 const cloud=backend(),first=device(cloud,'a');
 first.activate('owner');
 await first.flush();
 cloud.offline=true;
 first.append(sprint('offline'));
 first.append(action('buy-food',{id:'fish'}));
 await first.flush();
 assert.equal(first.status,'retry');
 const reloaded=device(cloud,'b',first.disk);
 const local=reloaded.activate('owner');
 assert.equal(local.coins,8);
 assert.equal(local.food.fish,2);
 cloud.offline=false;
 cloud.dropAck=true;
 await reloaded.flush();
 assert.equal(reloaded.status,'retry');
 reloaded.request();
 await reloaded.flush();
 assert.equal(reloaded.status,'saved');
 assert.equal(reloaded.latest.coins,8);
 assert.equal(reloaded.latest.food.fish,2);
 assert.equal(reloaded.latest.history.length,1);
});

test('two devices replay their own actions on the shared balance and keep delayed days',async()=>{
 const cloud=backend(),first=device(cloud,'a'),second=device(cloud,'b');
 first.activate('owner');
 second.activate('owner');
 await Promise.all([first.flush(),second.flush()]);
 first.append(sprint('today'));
 second.append(sprint('yesterday',today-dayMs));
 second.append(action('name',{value:'Аппақ'}));
 await first.flush();
 await second.flush();
 first.request();
 await first.flush();
 assert.equal(first.latest.coins,40);
 assert.equal(first.latest.xp,140);
 assert.equal(first.latest.petName,'Аппақ');
 assert.equal(first.latest.streak.count,2);
 assert.equal(first.latest.streak.lastDay,dayKey(today));
 assert.equal(first.latest.streak.days.length,2);
});

test('legacy progress imports once even if a clean device has already started using the account',async()=>{
 const cloud=backend(),first=device(cloud,'a'),second=device(cloud,'b'),third=device(cloud,'c');
 first.activate('owner');
 first.append(sprint('new-device'));
 await first.flush();
 const legacy={...freshState(),xp:80,coins:100,food:{kibble:2,fish:1,treat:0},
  streak:recordStudyDay(freshState().streak,today-dayMs)};
 second.activate('owner',legacy);
 await second.flush();
 third.activate('owner',legacy);
 await third.flush();
 assert.equal(third.latest.xp,150);
 assert.equal(third.latest.coins,120);
 assert.equal(third.latest.food.kibble,2);
 assert.equal(third.latest.streak.count,2);
});

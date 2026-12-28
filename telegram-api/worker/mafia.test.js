import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {MafiaCity,mafiaGame as game,mafiaEndpoint} from './mafia.js';

function lab(){
 const db=new DatabaseSync(':memory:');
 const storage={
  sql:{exec:(s,...args)=>db.prepare(s).all(...args)},
  transactionSync(f){
   db.exec('BEGIN');
   try{const result=f();db.exec('COMMIT');return result;}
   catch(e){db.exec('ROLLBACK');throw e;}
  }
 };
 const city=new MafiaCity({storage});
 let now=Date.now();
 const cmd=(n,action,fields={})=>storage.transactionSync(()=>city.process('uid_'+n,{action,plan:n===1?{tier:'plus',tierExpiresAt:now+86400000}:null,...fields},now));
 const at=t=>{now=t;};
 const join=(n,code)=>cmd(n,'join',{code});
 const make=(count=6,visibility='private')=>{
  const {code}=cmd(1,'create',{visibility}).room;
  for(let i=2;i<=count;i++)join(i,code);
  return code;
 };
 return {city,cmd,at,join,make};
}
test('Mafia charges the owner when creating, guests join for free and cannot start',()=>{
 const {cmd,make,join}=lab(),code=make(5);
 assert.deepEqual(cmd(6,'sync').rooms,[]);
 assert.throws(()=>cmd(1,'start',{code}));
 assert.equal(cmd(1,'sync').createdToday,1);
 assert.throws(()=>cmd(1,'create'));
 join(6,code);
 assert.throws(()=>cmd(2,'start',{code}));
 assert.equal(cmd(1,'start',{code}).createdToday,1);
 assert.throws(()=>cmd(1,'start',{code}));
 assert.throws(()=>join(8,code));
 for(let n=2;n<=6;n++)assert.equal(cmd(n,'sync').createdToday,0);
});
test('Plus and Pro share five creations across public and private rooms per Almaty day',()=>{
 const {cmd,at,join}=lab();
 const midnight=Date.parse('2026-12-28T19:00:00Z');
 at(midnight-1000);
 const pro={tier:'pro',tierExpiresAt:midnight+86400000};
 assert.throws(()=>cmd(2,'create'),/Plus/);
 assert.throws(()=>cmd(1,'create',{plan:{...pro,tierExpiresAt:midnight-1000}}),/Plus/);
 for(let n=1;n<=5;n++){
  const result=cmd(1,'create',{visibility:n%2?'private':'public',...n>2&&{plan:pro}});
  assert.equal(result.createdToday,n);
  assert.equal(result.roomLimit,5);
  const {code}=result.room;
  join(2,code);
  cmd(1,'leave',{code});
  assert.equal(cmd(2,'sync').room,undefined);
  assert.throws(()=>join(2,code));
 }
 assert.throws(()=>cmd(1,'create',{plan:pro}),/лимиті/);
 assert.throws(()=>cmd(1,'create'),/лимиті/);
 const {code}=cmd(2,'create',{plan:pro}).room;
 assert.equal(join(1,code).createdToday,5);
 cmd(1,'leave',{code});
 at(midnight);
 assert.equal(cmd(1,'create',{plan:pro}).createdToday,1);
});
test('Mafia seats hide unrelated roles, private choices, UID and reports at every table size',()=>{
 for(let count=6;count<=12;count++){
  const {cmd,make,join}=lab(),code=make(count,'public');
  if(count===12)assert.throws(()=>join(13,code));
  else assert.equal(cmd(13,'sync').rooms[0].count,count);
  cmd(1,'start',{code});
  const views=Array.from({length:count},(_,i)=>cmd(i+1,'sync').room);
  assert.equal(views.filter(r=>r.role==='maniac').length,Number(count>=9));
  assert.equal(views.filter(r=>r.role==='mafia').length,count>=10?2:1);
  for(const r of views){
   assert.doesNotMatch(JSON.stringify(r),/uid_/);
   assert.equal(r.people.filter(p=>p.role).length,game.side(r)==='mafia'?(count>=10?3:2):1);
   if(r.role==='citizen')assert.equal(r.targets.length,0);
   if(!r.targets.length)continue;
   const pick={code,turn:r.turn,target:r.targets[0]};
   assert.throws(()=>cmd(r.seat,'pick',{...pick,turn:0}));
   assert.equal(cmd(r.seat,'pick',pick).room.picked,pick.target);
   assert.throws(()=>cmd(r.seat,'pick',pick));
  }
 }
});
test('Mafia doctor saves, detective learns privately, time advances, chat and moderation respect permissions',()=>{
 const {cmd,make,at}=lab(),code=make();
 const night=cmd(1,'start',{code}).room;
 const views=night.people.map(p=>cmd(p.seat,'sync').room);
 const citizen=views.find(r=>r.role==='citizen'),cop=views.find(r=>r.role==='detective'),don=views.find(r=>r.role==='don');
 for(const r of views.filter(r=>r.targets.length)){
  cmd(r.seat,'pick',{code,turn:night.turn,target:r===cop?don.seat:citizen.seat});
 }
 at(night.until);
 const morning=cmd(cop.seat,'sync').room;
 assert.deepEqual(morning.checks,[{seat:don.seat,side:'mafia'}]);
 assert.equal(morning.people.filter(p=>p.alive).length,6);
 assert.deepEqual(cmd(1,'sync').room.seat===cop.seat?cmd(2,'sync').room.checks:cmd(1,'sync').room.checks,[]);
 const say={code,turn:morning.turn,line:0,target:2};
 assert.throws(()=>cmd(1,'say',{...say,line:99}));
 cmd(1,'say',say);
 assert.throws(()=>cmd(1,'say',say));
 assert.equal(cmd(2,'sync').room.chat.length,1);
 assert.equal(cmd(2,'report',{code,target:1,reason:'spam'}).room.chat.length,0);
 assert.throws(()=>cmd(3,'reports'));
 const flag=cmd(42,'reports',{admin:true}).reports[0];
 assert.equal(flag.messages.length,1);
 cmd(42,'resolve',{admin:true,id:flag.id,suspend:true});
 assert.throws(()=>cmd(1,'sync'));
 at(morning.until);
 const vote=cmd(3,'sync').room;
 assert.equal(vote.phase,'vote');
 at(vote.until);
 const doc=views.find(r=>r.role==='doctor');
 if(doc.seat!==1)assert.ok(!cmd(doc.seat,'sync').room.targets.includes(citizen.seat));
});
test('Mafia settlement credits each winner once across re-entry',()=>{
 const {cmd,at,make}=lab(),code=make();
 const r=cmd(1,'start',{code}).room;
 const views=r.people.map(p=>cmd(p.seat,'sync').room);
 const bad=views.filter(v=>game.side(v)==='mafia');
 const town=views.filter(v=>game.side(v)==='town');
 for(const p of bad)cmd(p.seat,'pick',{code,turn:r.turn,target:town[0].seat});
 at(r.until+50000);
 const vote=cmd(1,'sync').room;
 for(const p of vote.people.filter(p=>p.alive)){
  cmd(p.seat,'pick',{code,turn:vote.turn,target:p.seat===town[1].seat?bad[0].seat:town[1].seat});
 }
 const result=cmd(bad[0].seat,'sync');
 assert.equal(result.room.winner,'mafia');
 assert.equal(result.room.xp,40);
 for(const player of views){
  const data=cmd(player.seat,'sync');
  assert.equal(data.played,1);assert.equal(data.wins,Number(bad.includes(player)));
  assert.equal(data.room.people.filter(p=>p.role).length,6);
 }
 assert.equal(cmd(1,'board').leaders.length,2);
 cmd(1,'leave',{code});
 assert.equal(cmd(1,'sync').played,1);
});
test('a maniac wins only without a mafia opponent, and a split vote eliminates nobody',()=>{
 const r={people:[{alive:true,role:'maniac'},{alive:true,role:'don'}],turn:2,phase:'vote',round:2,log:[],until:1};
 assert.equal(game.result(r,0),null);
 game.tick(r,1);
 assert.equal(r.phase,'night');
 r.people[1].role='citizen';
 assert.equal(game.result(r,10),'maniac');
});
test('public transport rejects forged plans, rechecks subscriptions and removes study unlocks',async()=>{
 const {city}=lab();
 const env={MAFIA:{idFromName:name=>name,get:()=>({fetch:(url,init)=>city.fetch(new Request(url,init))})}};
 const plan={tier:'pro',tierExpiresAt:Date.now()+86400000};
 let paid=false;
 const send=body=>mafiaEndpoint({method:'POST'},env,null,{bodyJson:async()=>body,response:(data,status)=>({data,status}),
  adminUid:'manager',login:async token=>{
   if(token!=='verified')throw Object.assign(Error(),{status:401});
   return {profile:{uid:'member'},claims:{exp:Date.now()/1000+100}};
  },loadSubscription:async(uid,token)=>uid==='member'&&token==='verified'&&paid?plan:null});
 const idToken='verified';
 const ok=await send({action:'sync',uid:'manager',admin:true,idToken});
 const {session}=ok.data;
 assert.equal(ok.data.admin,false);
 assert.equal((await send({action:'reports',session,admin:true})).status,409);
 assert.equal((await send({action:'sync',session:'not-a-session'})).status,401);
 assert.equal((await send({action:'unlock',session})).status,400);
 assert.equal((await send({action:'create',session,plan})).status,401);
 assert.match((await send({action:'create',session,idToken,plan})).data.error,/Plus/);
 paid=true;
 const created=await send({action:'create',session,idToken});
 assert.equal(created.data.createdToday,1);
 paid=false;
 await send({action:'leave',code:created.data.room.code,session:created.data.session});
 assert.match((await send({action:'create',session:created.data.session,idToken})).data.error,/Plus/);
});
test('Mafia closes a lobby when the host disconnects without transferring ownership',()=>{
 const {cmd,make,at,join}=lab(),code=make(7,'public');
 const base=Date.now();
 at(base+35000);
 for(let i=2;i<=7;i++)cmd(i,'sync');
 at(base+65000);
 assert.deepEqual(cmd(8,'sync').rooms,[]);
 assert.throws(()=>join(8,code));
 assert.equal(cmd(2,'sync').room,undefined);
 assert.throws(()=>cmd(2,'start',{code}));
 assert.equal(cmd(1,'sync').createdToday,1);
});
test('Mafia expires abandoned rooms, auto-resolves idle rounds and does not grant idle XP',()=>{
 const {cmd,make,at}=lab(),code=make(9);
 const r=cmd(1,'start',{code}).room;
 at(r.until+1200000);
 const {room,xp}=cmd(1,'sync');
 assert.equal(room.winner,'draw');
 assert.equal(xp,0);
 at(r.until+5000000);
 assert.equal(cmd(1,'sync').room,undefined);
});

import {worldPoints,restoreDays} from './world.js';
import {travelAction,travelDay} from './travel.js';
import {applyOwnedTheme,awardRun,buyFood,buyTheme,feedPet,freshState,levelInfo,petStatus,recordStudyDay,restoreState,toggleSleep} from './model.js';

const looks={plain:1,scarf:3,explorer:6,scholar:10};

export function applyCompanionAction(state,action){
 const {kind,id,at,value}=action;
 switch(kind){
  case 'scene':return travelAction(state,action);
  case 'travel':{
   const next=travelAction(state,action);
   if(next===state)return state;
   return awardRun(next,{kind,id:'travel:'+travelDay(at),score:1,xp:worldPoints(kind),at}).state;
  }
  case 'study':{
   const streak=recordStudyDay(state.streak,at);
   return streak===state.streak?state:{...state,streak};
  }
  case 'run':return awardRun(state,action.run).state;
  case 'touch':return state.careCount<1000000?{...state,careCount:state.careCount+1}:state;
  case 'feed':return feedPet(state,id,Math.max(at,state.petCare.updatedAt)).state;
  case 'sleep':return petStatus(state,at).sleeping===value?state:toggleSleep(state,Math.max(at,state.petCare.updatedAt));
  case 'buy-food':return buyFood(state,id).state;
  case 'buy-theme':return buyTheme(state,id).state;
  case 'theme':return applyOwnedTheme(state,id).state;
  case 'name':return {...state,petName:value};
  case 'look':return looks[id]<=levelInfo(state.xp).level?{...state,petLook:id}:state;
  case 'motion':return {...state,motion:value};
  default:return state;
 }
}

// An older offline activity can arrive after a newer day on another device.
export function mergeCompanionStreak(previous,updated){
 const days=[...new Set([...previous.days,...updated.days])].sort().slice(-31);
 const lastDay=days.at(-1);
 if(!lastDay)return previous;
 const day=date=>Date.parse(date+'T00:00:00Z')/86400000;
 let count=1;
 for(let i=days.length-2;i>=0&&day(days[i+1])-day(days[i])===1;i--)count++;
 for(const streak of [previous,updated]){
  if(streak.lastDay&&day(lastDay)-day(streak.lastDay)<count){
   count=Math.max(count,streak.count+day(lastDay)-day(streak.lastDay));
  }
 }
 return {days,lastDay,count};
}

export function replayCompanionActions(state,actions){
 for(const action of actions){
  if(action.kind!=='run'&&action.kind!=='study'){
   state=applyCompanionAction(state,action);
   continue;
  }
  const at=action.kind==='run'?action.run.at:action.at;
  const next=action.kind==='run'?awardRun(state,action.run,{replay:true}).state:applyCompanionAction(state,action);
  state=next.streak===state.streak?next:{...next,streak:mergeCompanionStreak(state.streak,recordStudyDay({days:[],lastDay:null,count:0},at))};
 }
 return state;
}

export function mergeLegacyCompanion(current,legacy){
 if(!current)return restoreState(legacy);
 const defaults=freshState();
 const add=(left,right,limit=1000000)=>Math.min(limit,left+right);
 const history=[...new Map([...current.history,...legacy.history].map(run=>[run.id,run])).values()]
  .sort((a,b)=>b.at-a.at).slice(0,20);
 const food=Object.fromEntries(Object.keys(defaults.food).map(id=>[
  id,Math.max(0,add(current.food[id],legacy.food[id],999+defaults.food[id])-defaults.food[id])
 ]));
 const appearance=current.themeChoice==='custom'?current:legacy;
 return restoreState({...current,
  worldDays:restoreDays(Object.fromEntries([...new Set([...Object.keys(current.worldDays||{}),...Object.keys(legacy.worldDays||{})])]
   .map(day=>[day,(current.worldDays?.[day]||0)|(legacy.worldDays?.[day]||0)]))),
  travel:{days:[...current.travel.days,...legacy.travel.days],scene:current.travel.scene>=0?current.travel.scene:legacy.travel.scene},
  cityXP:add(current.cityXP||0,legacy.cityXP||0),xp:add(current.xp,legacy.xp),coins:add(current.coins,legacy.coins),careCount:add(current.careCount,legacy.careCount),
  ownedThemes:[...new Set([...current.ownedThemes,...legacy.ownedThemes])],
  petName:current.petName===defaults.petName?legacy.petName:current.petName,
  petLook:current.petLook===defaults.petLook?legacy.petLook:current.petLook,
  petCare:current.petCare.sleeping||current.careCount>0?current.petCare:legacy.petCare,
  theme:appearance.theme,themeChoice:appearance.themeChoice,motion:current.motion&&legacy.motion,
  food,history,completed:[...new Set([...legacy.completed,...current.completed])].slice(-100),
  streak:mergeCompanionStreak(current.streak,legacy.streak)
 });
}

function meaningful(state){
 return state.travel.days.length>0||state.xp>0||state.coins>0||state.careCount>0||state.ownedThemes.length>0||state.history.length>0
  ||!!state.streak.lastDay||state.themeChoice==='custom'||state.petName!=='Миу'||!state.motion
  ||state.petCare.sleeping||state.food.kibble!==3||state.food.fish!==1||state.food.treat!==0;
}

export function createCompanionSync({storage,id,schedule,cancel,exchange,update}){
 const stream=id();
 const volatile=new Map();
 let owner=null,session=null,sequence=0,timer=null;
 const baseKey=uid=>'talapker_miu_base_'+uid;
 const prefix=uid=>'talapker_miu_outbox_'+uid+'_';
 function read(key){
  try{return JSON.parse(storage.getItem(key)||'null');}catch{return null;}
 }
 function write(key,value){
  try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
 }
 function remove(key){volatile.delete(key);try{storage.removeItem(key);}catch{/* The server checkpoint makes a retry safe. */}}
 function queued(uid){
  const pending=new Map();
  try{
   for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(key?.startsWith(prefix(uid))){const row=read(key);if(row)pending.set(key,row);}
   }
  }catch{/* Keep processing actions still in memory. */}
  for(const [key,row] of volatile){if(key.startsWith(prefix(uid)))pending.set(key,row);}
  const streams=new Map();
  for(const row of pending.values()){
   const first=streams.get(row.stream);
   if(!first||row.seq<first.seq)streams.set(row.stream,row);
  }
  return [...pending].sort(([,a],[,b])=>
   streams.get(a.stream).action.at-streams.get(b.stream).action.at||a.stream.localeCompare(b.stream)||a.seq-b.seq
  );
 }
 function activate(uid,legacy){
  if(uid===owner&&session)return session.base;
  cancel(timer);timer=null;
  owner=uid;session=null;
  if(!uid)return legacy;
  const saved=read(baseKey(uid));
  const base=restoreState(saved?.state||legacy);
  session={uid,base,seed:saved?saved.seed:meaningful(base)?base:null,busy:false,requested:false};
  cache(session);
  const pending=queued(uid).map(([,row])=>row.action);
  request();
  return replayCompanionActions(base,pending);
 }
 function cache(current){write(baseKey(current.uid),{state:current.base,seed:current.seed});}
 function append(action){
  if(!session)return;
  const row={stream,seq:++sequence,action};
  const key=prefix(owner)+stream+'_'+row.seq;
  if(!write(key,row))volatile.set(key,row);
  request();
 }
 function request(immediate=false){
  if(!session)return;
  if(session.busy){session.requested=true;return;}
  cancel(timer);
  timer=schedule(()=>{timer=null;void flush(session);},immediate?0:350);
 }
 async function flush(current){
  if(!current)return;
  current.busy=true;
  current.requested=false;
  let failed=false;
  try{
   const pending=queued(current.uid);
   const first=pending[0]?.[1].stream;
   const batch=pending.filter(([,row])=>row.stream===first).sort(([,a],[,b])=>a.seq-b.seq).slice(0,50);
   const remote=await exchange(current.uid,{
    seed:current.seed,stream:first,entries:batch.map(([,row])=>row)
   });
   current.base=restoreState(remote||current.base);
   current.seed=null;
   cache(current);
   for(const [key] of batch)remove(key);
   if(current===session){
    const remaining=queued(current.uid);
    update(replayCompanionActions(current.base,remaining.map(([,row])=>row)),remaining.length?'saving':'saved');
    if(remaining.length)current.requested=true;
   }
  }catch{
   failed=true;
   if(current===session)update(null,'retry');
  }finally{
   current.busy=false;
   if(current===session&&current.requested&&!failed)request(true);
  }
 }
 return {activate,append,request};
}

// Only this service sees the full role deck. Clients get a seat-specific projection.
export const mafiaGame=(()=>{
 const mob=p=>p.role==='don'||p.role==='mafia';
 const alive=r=>r.people.filter(p=>p.alive);
 const side=p=>mob(p)?'mafia':p.role==='maniac'?'maniac':'town';
 const day=now=>Math.floor((now+18000000)/86400000);
 const random=n=>{
  const v=new Uint32Array(1),max=Math.floor(4294967296/n)*n;
  do crypto.getRandomValues(v);while(v[0]>=max);
  return v[0]%n;
 };
 function check(ok,message='Бұл әрекет қазір қолжетімсіз.'){
  if(!ok)throw new MafiaError(message);
 }
 class MafiaError extends Error{}
 function deck(n){
  check(Number.isInteger(n)&&n>=6&&n<=12,'Ойынға 6–12 адам қажет.');
  const roles=['don','mafia','doctor','detective'];
  if(n>=9)roles.push('maniac');
  if(n>=10)roles.push('mafia');
  while(roles.length<n)roles.push('citizen');
  for(let i=n-1;i>0;i--){
   const j=random(i+1);
   [roles[i],roles[j]]=[roles[j],roles[i]];
  }
  return roles;
 }
 const duration={night:35000,day:50000,vote:30000};
 function phase(r,key,at){
  r.phase=key;r.until=at+(duration[key]||0);r.turn++;
  for(const p of r.people)p.pick=null;
 }
 function start(r,now){
  const roles=deck(r.people.length);
  r.round=1;r.log=[];r.chat=[];r.msgId=0;
  r.people.forEach((p,i)=>Object.assign(p,{role:roles[i],alive:true,checks:[],acted:false}));
  phase(r,'night',now);
 }
 function result(r,at){
  const left=alive(r),bad=left.filter(mob).length,solo=left.some(p=>p.role==='maniac');
  const win=!left.length?'draw':solo&&left.length<=2&&!bad?'maniac':
   !bad&&!solo?'town':bad&&!solo&&2*bad>=left.length?'mafia':null;
  if(win){r.winner=win;phase(r,'end',at);}
  return win;
 }
 function targets(r,p){
  if(!p.alive||p.pick!==null)return [];
  const list=alive(r);
  if(r.phase==='vote')return list.filter(q=>q!==p);
  if(r.phase!=='night'||p.role==='citizen')return [];
  if(p.role==='doctor')return list.filter(q=>q.seat!==p.lastHeal);
  if(mob(p))return list.filter(q=>!mob(q));
  return list.filter(q=>q!==p);
 }
 function majority(people,don){
  const tally=new Map();
  for(const p of people)if(p.pick)tally.set(p.pick,(tally.get(p.pick)||0)+1);
  const top=Math.max(...tally.values());
  const best=[...tally].filter(([,n])=>n===top);
  if(best.length===1)return best[0][0];
  return don?.pick&&tally.get(don.pick)===top?don.pick:null;
 }
 function advance(r,at){
  const people=alive(r),byRole=role=>people.find(p=>p.role===role);
  if(r.phase==='day'){phase(r,'vote',at);return;}
  const night=r.phase==='night';
  const votes=night?people.filter(mob):people;
  const remove=new Set([majority(votes,night?byRole('don'):null)]);
  if(night){
   remove.add(byRole('maniac')?.pick);
   const doctor=byRole('doctor'),cop=byRole('detective');
   if(doctor){doctor.lastHeal=doctor.pick;remove.delete(doctor.pick);}
   const suspect=people.find(p=>p.seat===cop?.pick);
   if(suspect)cop.checks.push({seat:suspect.seat,side:side(suspect)});
  }
  const out=people.filter(p=>remove.has(p.seat));
  for(const p of out)p.alive=false;
  r.log.push({phase:r.phase,round:r.round,out:out.map(p=>p.seat)});
  if(result(r,at))return;
  if(!night&&r.round>=10){r.winner='draw';phase(r,'end',at);return;}
  if(!night)r.round++;
  phase(r,night?'day':'night',at);
 }
 function tick(r,now){
  while(duration[r.phase]&&r.until<=now)advance(r,r.until);
 }
 function act(r,p,body,now){
  check(r.turn===body.turn&&duration[r.phase]&&p.alive,'Кезең ауысты немесе сен бақылаушысың.');
  if(body.action==='say'){
   check(r.phase==='day'&&Number.isInteger(body.line)&&body.line>=0&&body.line<8);
   check(!p.lastChat||now-p.lastChat>=3000,'Келесі хабарламаға 3 секунд күт.');
   check(r.chat.filter(m=>m.round===r.round&&m.seat===p.seat).length<6,'Осы талқылауда алты хабарлама жібердің.');
   const target=body.line<4?body.target:null;
   if(body.line<4)check(alive(r).some(q=>q!==p&&q.seat===target));
   p.lastChat=now;p.acted=true;
   r.chat.push({id:++r.msgId,round:r.round,seat:p.seat,line:body.line,target});
   r.chat=r.chat.slice(-80);return;
  }
  check(body.action==='pick'&&targets(r,p).some(q=>q.seat===body.target),'Таңдау жарамсыз немесе жауап қабылданды.');
  p.pick=body.target;p.acted=true;
  // Night always uses the full clock so timing cannot expose surviving roles.
  if(r.phase==='vote'&&alive(r).every(q=>q.pick!==null))advance(r,now);
 }
 function view(r,user,blocks){
  const me=r.people.find(p=>p.uid===user),end=r.phase==='end';
  check(me);
  const hidden=new Set(r.people.filter(p=>blocks.includes(p.uid)).map(p=>p.seat));
  return {code:r.code,public:r.public,host:r.host===user,phase:r.phase,turn:r.turn,round:r.round,
   until:r.until,winner:r.winner,seat:me.seat,role:me.role,checks:me.checks,alive:me.alive,
   picked:me.pick,targets:targets(r,me).map(p=>p.seat),xp:me.xp,won:me.won,
   log:r.log,chat:r.chat.filter(m=>!hidden.has(m.seat)),
   people:r.people.map(p=>({seat:p.seat,name:p.name,alive:p.alive,host:r.host===p.uid,blocked:hidden.has(p.seat),
    ...(end||me===p||mob(me)&&mob(p)?{role:p.role}:{}),
    ...(r.phase==='vote'?{voted:p.pick!=null}:{})}))};
 }
 return {day,random,check,MafiaError,side,start,result,act,tick,view};
})();

const DAILY_ROOM_LIMIT=5;
const hostPresent=(room,now)=>room.people.some(p=>p.uid===room.host&&now-p.seen<60000);

export class MafiaCity {
 constructor(ctx){
  this.storage=ctx.storage;
  this.sql=(...args)=>[...ctx.storage.sql.exec(...args)];
  this.sessions=new Map();
  this.sql('CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, data TEXT NOT NULL, xp INTEGER NOT NULL)');
  this.sql('CREATE INDEX IF NOT EXISTS leaders ON users(xp DESC)');
  this.sql('CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL, listed INTEGER, expires INTEGER)');
  this.sql('CREATE INDEX IF NOT EXISTS lobby ON rooms(listed,expires)');
  this.sql('CREATE INDEX IF NOT EXISTS expiry ON rooms(expires)');
  this.sql('CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,data TEXT NOT NULL,expires INTEGER)');
 }
 user(uid,now){
  const row=this.sql('SELECT data FROM users WHERE uid=?',uid)[0];
  const p=row?JSON.parse(row.data):{uid,name:'Ойыншы '+crypto.randomUUID().slice(0,6).toUpperCase(),xp:0,wins:0,played:0,blocks:[],room:'',banned:0};
  if(p.roomDay!==mafiaGame.day(now)){p.roomDay=mafiaGame.day(now);p.createdToday=0;}
  return p;
 }
 save(p){
  this.sql('INSERT OR REPLACE INTO users VALUES (?,?,?)',p.uid,JSON.stringify(p),p.xp);
 }
 room(code,now){
  const row=this.sql('SELECT data FROM rooms WHERE code=? AND expires>?',code,now)[0];
  return row?JSON.parse(row.data):null;
 }
 store(r){
  this.sql('INSERT OR REPLACE INTO rooms VALUES (?,?,?,?)',r.code,JSON.stringify(r),Number(r.public&&r.phase==='lobby'&&r.people.length<12),r.expires);
 }
 closeLobby(r,now){
  for(const p of r.people){
   const member=this.user(p.uid,now);
   if(member.room===r.code){member.room='';this.save(member);}
  }
  this.sql('DELETE FROM rooms WHERE code=?',r.code);
 }
 settle(r,now){
  if(r.phase!=='end'||r.paid)return;
  r.paid=true;r.expires=now+3600000;
  for(const p of r.people){
   const user=this.user(p.uid,now);
   user.played++;
   p.won=!p.quit&&p.acted&&user.banned<=now&&mafiaGame.side(p)===r.winner;
   p.xp=p.won?40:0;
   if(p.won){user.wins++;user.xp+=p.xp;user.reward=r.code;}
   this.save(user);
  }
 }
 board(){
  return this.sql('SELECT data FROM users WHERE xp>0 ORDER BY xp DESC,uid LIMIT 20').map(row=>{
   const {name,wins,played,xp}=JSON.parse(row.data);return {name,wins,played,xp};
  });
 }
 process(uid,b,now){
  const {check}=mafiaGame;
  const action=b.action;
  let user=this.user(uid,now);
  check(user.banned<=now,'Модератор ойынға кіруді уақытша шектеді.');
  if(b.admin&&['reports','resolve'].includes(action)){
   if(action==='resolve'){
    const row=this.sql('SELECT data FROM reports WHERE id=?',String(b.id))[0];
    check(row);
    const flag=JSON.parse(row.data);
    if(b.suspend===true){
     const target=this.user(flag.target,now);
     target.banned=now+86400000;this.save(target);
    }
    this.sql('DELETE FROM reports WHERE id=?',flag.id);
   }
   return {reports:this.sql('SELECT data FROM reports WHERE expires>? ORDER BY expires DESC LIMIT 50',now).map(row=>{
    const {target,reporter,...safe}=JSON.parse(row.data);return safe;
   })};
  }
  let r=user.room?this.room(user.room,now):null;
  if(r?.phase==='lobby'&&!hostPresent(r,now)){
    this.closeLobby(r,now);r=null;user.room='';
  }else if(r?.phase==='lobby'){
    const remaining=r.people.filter(p=>now-p.seen<60000);
    const own=remaining.find(p=>p.uid===uid);
    const heartbeat=own&&now-own.seen>=10000;
    if(heartbeat)own.seen=now;
    if(remaining.length!==r.people.length||heartbeat){
     for(const p of r.people)if(!remaining.includes(p)){
      const inactive=this.user(p.uid,now);
      if(inactive.room===r.code){inactive.room='';this.save(inactive);}
     }
     r.people=remaining;
     this.store(r);
    }
    if(!own){r=null;user.room='';this.save(user);}
  }
  if(r){
   const turn=r.turn;
   mafiaGame.tick(r,now);
   if(turn!==r.turn){
    this.settle(r,now);this.store(r);
    user=this.user(uid,now);
   }
  }
  if(action==='create'||action==='join'){
   check(!r,'Алдымен қазіргі бөлмеден шық.');
   if(action==='create'){
    check(['plus','pro'].includes(b.plan?.tier)&&Number.isSafeInteger(b.plan.tierExpiresAt)&&b.plan.tierExpiresAt>now,
     'Бөлме ашу үшін Plus немесе Pro жазылымы қажет.');
    check(user.createdToday<DAILY_ROOM_LIMIT,'Бүгінгі бөлме ашу лимиті бітті. Алматы уақытымен 00:00-де жаңарады.');
    const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do code=Array.from({length:8},()=>alphabet[mafiaGame.random(32)]).join('');while(this.room(code,now));
    r={code,phase:'lobby',host:uid,public:b.visibility==='public',turn:0,people:[],chat:[],log:[],expires:now+1200000};
    user.createdToday++;
   }else{
    check(typeof b.code==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(b.code));
    r=this.room(b.code,now);
    check(r&&r.phase==='lobby'&&hostPresent(r,now),'Бөлме жабық немесе ойын басталды.');
    check(r.people.length<12,'Бөлме толды.');
    check(!r.people.some(p=>user.blocks.includes(p.uid)||this.user(p.uid,now).blocks.includes(uid)),'Бұл бөлмеге қосылу мүмкін емес.');
   }
   const seat=Array.from({length:12},(_,i)=>i+1).find(i=>!r.people.some(p=>p.seat===i));
   r.people.push({uid,name:user.name,seat,alive:true,seen:now});
   user.room=r.code;this.save(user);this.store(r);
  }else if(action!=='sync'&&action!=='board'){
   check(r&&r.code===b.code,'Бөлме өзгерді. Жаңартып көр.');
   const me=r.people.find(p=>p.uid===uid);
   check(me);
   const target=r.people.find(p=>p.seat===b.target);
   if(action==='leave'){
    if(r.phase==='lobby'){
     r.people=r.people.filter(p=>p!==me);
    }else if(r.phase!=='end'){
     me.quit=true;
     if(me.alive){
      me.alive=false;me.pick=null;
      r.log.push({phase:'left',round:r.round,out:[me.seat]});
      mafiaGame.result(r,now);
     }
    }
    user.room='';this.save(user);
    // A departed player may already be in another room when this one ends.
    if(r.phase==='lobby'&&r.host===uid)this.closeLobby(r,now);
    else{this.settle(r,now);this.store(r);}
    user=this.user(uid,now);r=null;
   }else if(action==='start'){
    check(r.phase==='lobby'&&r.host===uid&&r.people.length>=6,'Кемінде алты ойыншы жиналсын.');
    for(const p of r.people){
     const member=this.user(p.uid,now);
     check(member.room===r.code&&member.banned<=now,'Ойыншылардың бірінде рұқсат жоқ.');
    }
    r.expires=now+3600000;mafiaGame.start(r,now);this.store(r);
    user=this.user(uid,now);
   }else if(action==='block'||action==='report'){
    check(target&&target!==me);
    if(action==='report'){
     check(['spam','bully','cheat'].includes(b.reason));
     const id=r.code+'-'+me.seat+'-'+target.seat;
     check(!this.sql('SELECT id FROM reports WHERE id=?',id).length,'Шағым қабылданған.');
     const report={id,reporter:uid,target:target.uid,name:target.name,at:now,reason:b.reason,
      code:r.code,seat:target.seat,messages:r.chat.filter(m=>m.seat===target.seat).slice(-10)};
     this.sql('INSERT INTO reports VALUES (?,?,?)',id,JSON.stringify(report),now+30*86400000);
    }
    user.blocks=user.blocks.filter(id=>id!==target.uid);
    if(action==='report'||b.blocked===true)user.blocks.push(target.uid);
    user.blocks=user.blocks.slice(-100);this.save(user);
   }else{
    mafiaGame.act(r,me,b,now);this.settle(r,now);this.store(r);
    user=this.user(uid,now);
   }
  }
  const {name,xp,wins,played,createdToday,reward}=user;
  const data={now,name,xp,wins,played,createdToday,roomLimit:DAILY_ROOM_LIMIT,reward,admin:b.admin};
  if(r)data.room=mafiaGame.view(r,uid,user.blocks);
  else data.rooms=this.sql('SELECT data FROM rooms WHERE listed=1 AND expires>? ORDER BY expires DESC LIMIT 24',now).map(row=>JSON.parse(row.data))
    .filter(room=>hostPresent(room,now)&&!room.people.some(p=>user.blocks.includes(p.uid)))
    .map(({code,people})=>({code,count:people.length}));
  if(action==='board')data.leaders=this.board();
  return data;
 }

 async fetch(request){
  const {login,session,command}=await request.json(),now=Date.now();
  const token=login?crypto.randomUUID():session;
  const identity=login||this.sessions.get(token);
  if(!identity||identity.until<=now)return Response.json({error:'SESSION'},{status:401});
  if(login){
   for(const [key,s] of this.sessions)if(s.until<=now)this.sessions.delete(key);
   this.sessions.set(token,login);
  }
  const cmd={...command,admin:identity.admin};
  try{
   const result=this.storage.transactionSync(()=>{
    if(login){
     this.sql('DELETE FROM rooms WHERE expires<=?',now);
     this.sql('DELETE FROM reports WHERE expires<=?',now);
     const user=this.user(login.uid,now);
     this.save(user);
    }
    return this.process(identity.uid,cmd,now);
   });
   return Response.json({...result,...login&&{session:token}});
  }catch(e){
   if(e instanceof mafiaGame.MafiaError)return Response.json({error:e.message},{status:409});
   throw e;
  }
 }
}

// The public route only forwards authenticated identities, never caller-supplied seat, role or points.
export async function mafiaEndpoint(request,env,origin,{bodyJson,response,login,loadSubscription,adminUid}){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 if(!env.MAFIA)return response({error:'SERVER_OFFLINE'},503,origin);
 try{
  const body=await bodyJson(request);
  const {action,session,idToken,code,target,turn,line,visibility,reason,blocked,id,suspend}=body||{};
  if(!['sync','create','join','start','pick','leave','board','say','report','block','reports','resolve'].includes(action))return response({error:'BAD_ACTION'},400,origin);
  const command={action,code,target,turn,line,visibility,reason,blocked,id,suspend};
  let identity;
  if(!session||action==='create'){
   const {profile,claims}=await login(idToken,env);
   const now=Date.now(),uid=profile.uid;
   identity={uid,admin:uid===adminUid,until:Math.min(now+900000,(claims.exp||0)*1000)};
   if(action==='create')command.plan=await loadSubscription(uid,idToken);
  }
  const city=env.MAFIA.get(env.MAFIA.idFromName('talapker-mafia-v1'));
  const res=await city.fetch('https://mafia.internal/',{method:'POST',body:JSON.stringify({command,session,login:identity})});
  return response(await res.json(),res.status,origin);
 }catch(e){
  const status=e.status||503;
  return response({error:status===401?'SESSION':'SERVER_OFFLINE'},status,origin);
 }
}

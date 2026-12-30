import {SUBJECTS} from '../../miniapp/model.js';
import {telegramLink} from '../../miniapp/telegram-config.js';
import {telegramAccountId} from './support-reply.js';
import {schedulerLogin} from './reminders.js';

const familyDay=86400000,familyWeek=7*familyDay,familyOffset=5*3600000;
const familyCode=/^[0-9a-f]{32}$/;
const familyUid=/^tg_[0-9a-f]{32}$/;
const familyMonday=now=>Math.floor((now+familyOffset+3*familyDay)/familyWeek)*familyWeek-3*familyDay-familyOffset;
const familyDelivery=now=>familyMonday(now)+familyWeek+9*3600000;
const familyName=p=>p.firstName.replace(/[\p{C}\r\n]/gu,' ').trim().slice(0,48)||'Талапкер';
const familyDate=t=>new Date(t+familyOffset).toISOString().slice(5,10).split('-').reverse().join('.');
const familySecret=env=>env.PARENT_BOT_TOKEN||env.TELEGRAM_BOT_TOKEN;
const familyValid=s=>Number.isInteger(s?.maximum)&&s.maximum>0&&s.maximum<=140&&Number.isInteger(s.score)&&s.score>=0&&s.score<=s.maximum;

export function familyReport(rows,start,now){
 const seen=new Set(),days=new Set(),subjects=new Map();
 let best=null,full=0;
 const data=Array.isArray(rows)?rows.slice(0,50):[];
 for(const r of data){
  if(!familyValid(r)||typeof r.id!=='string'||seen.has(r.id)||!Number.isSafeInteger(r.completedAt)
    ||r.completedAt<start||r.completedAt>=start+familyWeek||r.completedAt>now)continue;
  seen.add(r.id);
  days.add(Math.floor((r.completedAt-start)/familyDay));
  if(r.mode==='full'&&r.maximum===140){full++;best=Math.max(best??0,r.score);}
  const used=new Set();
  for(const s of Array.isArray(r.subjects)?r.subjects.slice(0,20):[]){
   if(!familyValid(s)||typeof s.subject!=='string'||!Object.hasOwn(SUBJECTS,s.subject)||used.has(s.subject))continue;
   used.add(s.subject);
   const item=subjects.get(s.subject)||{name:SUBJECTS[s.subject],score:0,maximum:0};
   item.score+=s.score;item.maximum+=s.maximum;subjects.set(s.subject,item);
  }
 }
 return {period:familyDate(start)+' – '+familyDate(Math.min(now,start+familyWeek-1)),count:seen.size,days:days.size,full,best,
  limited:data.length===50&&data.every(r=>r?.completedAt>=start),
  subjects:[...subjects.values()].map(s=>({...s,percent:Math.round(100*s.score/s.maximum)})).sort((a,b)=>b.percent-a.percent)};
}

export function familyText(name,r){
 const lines=['TALAPKER · Апталық есеп',name+' · '+r.period,''];
 if(r.count){
  lines.push('Тапсырған тест саны — '+r.count,'Тест тапсырған күн саны — '+r.days);
  if(r.full)lines.push('Толық ҰБТ сынағы — '+r.full+' рет. Үздік нәтиже — '+r.best+'/140');
  if(r.subjects.length)lines.push('','Пәндер бойынша жиналған балл',...r.subjects.map(s=>s.name+' — '+s.score+'/'+s.maximum+' ('+s.percent+'%)'));
  const last=r.subjects.at(-1);
  if(last&&last.percent<80)lines.push('','Қайталауға ұсынылатын пән — '+last.name+'.');
 }else lines.push('Осы аптаға сақталған тест нәтижесі жоқ.');
 if(r.limited)lines.push('Есеп соңғы 50 тестпен шектелген.');
 lines.push('','Кабинеттен нәтижелерді қарап, хабарламаны тоқтата аласыз.');
 return lines.join('\n');
}

// Only the Worker receives this short-lived role. All family records use flat scalar fields.
async function familyStore(env,services,now){
 const token=await schedulerLogin(env,services,now,'family');
 const root='projects/'+services.project+'/databases/(default)/documents/';
 const call=async(path,body)=>{
  const res=await fetch('https://firestore.googleapis.com/v1/'+root.slice(0,-1)+path,{
   method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)});
  if(!body&&res.status===404)return null;
  if(!res.ok)throw Error('Family database '+res.status);
  return res.json();
 };
 const decode=d=>d&&({path:d.name.slice(root.length),version:d.updateTime,...Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>
  [k,v.stringValue??v.booleanValue??(v.integerValue!==undefined?Number(v.integerValue):null)]))});
 const field=v=>typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:v};
 const get=async path=>decode(await call('/'+path));
 const list=async(key,op,value,limit)=>(await call(':runQuery',{structuredQuery:{from:[{collectionId:'familyLinks'}],
  where:{fieldFilter:{field:{fieldPath:key},op,value:field(value)}},limit}})).filter(x=>x.document).map(x=>decode(x.document));
 const save=async(...changes)=>{
  const writes=changes.map(([path,old,data])=>{
   const name=root+path,currentDocument=old?{updateTime:old.version}:{exists:false};
   if(!data)return {delete:name,currentDocument};
   const fields=Object.fromEntries(Object.entries(data).filter(([k,v])=>!['path','version'].includes(k)&&v!=null).map(([k,v])=>[k,field(v)]));
   return {update:{name,fields},currentDocument};
  });
  return (await call(':commit',{writes})).writeResults[0].updateTime;
 };
 return {get,list,save};
}

async function familyRows(db,child){
 const doc=await db.get('members/'+child+'/preferences/studyPlan');
 if(!doc)return [];
 const book=JSON.parse(doc.payload);
 if(!Array.isArray(book?.rows))throw Error('Missing history');
 return book.rows;
}

export async function familyAction(db,me,body,now,ready){
 const childPath='familyLinks/'+me.uid,invitePath=code=>'familyInvites/'+code;
 const bad=error=>({error});
 const pending=row=>row?.state==='pending'&&row.expires>now;
 const live=row=>row?.state==='active'||pending(row);
 const {action,code}=body;
 if(action==='request'){
  if(typeof code!=='string'||!familyCode.test(code)||body.consent!==true)return bad('INVALID_INVITE');
  const invite=await db.get(invitePath(code));
  if(!invite||invite.expires<=now||invite.child===me.uid)return bad('INVALID_INVITE');
  const link=await db.get('familyLinks/'+invite.child);
  if(link?.state!=='invite'||link.code!==code)return bad('INVALID_INVITE');
  const next={child:invite.child,state:'pending',parent:me.uid,chat:me.id,parentName:familyName(me),
   username:me.username,weekly:body.weekly===true,expires:now+familyDay};
  await db.save([link.path,link,next],[invite.path,invite,null]);
  return {ok:true};
 }
 if(action==='leave'||action==='weekly'){
  if(typeof body.child!=='string'||!familyUid.test(body.child))return bad('NO_LINK');
  const link=await db.get('familyLinks/'+body.child);
  if(!link||link.parent!==me.uid||link.chat!==me.id)return bad('NO_LINK');
  if(action==='leave')await db.save([link.path,link,null]);
  else{
   if(link.state!=='active'||typeof body.weekly!=='boolean')return bad('NO_LINK');
   await db.save([link.path,link,{...link,weekly:body.weekly,nextAt:body.weekly?familyDelivery(now):null,delivery:''}]);
  }
  return {ok:true};
 }
 const own=await db.get(childPath);
 const removeInvite=async()=>{
  if(own?.state!=='invite')return [];
  const doc=await db.get(invitePath(own.code));
  return doc?[[doc.path,doc,null]]:[];
 };
 if(action==='invite'){
  if(live(own))return bad('NO_LINK');
  const key=crypto.randomUUID().replaceAll('-',''),expires=now+20*60000;
  await db.save([childPath,own,{state:'invite',code:key,expires}],[invitePath(key),null,{child:me.uid,expires}],...await removeInvite());
  return {ok:true};
 }
 if(action==='approve'||action==='remove'){
  if(!own||own.version!==body.version)return bad('NO_LINK');
  if(action==='remove')await db.save([childPath,own,null],...await removeInvite());
  else{
   if(!pending(own)||body.consent!==true)return bad('NO_LINK');
   await db.save([childPath,own,{...own,state:'active',expires:null,childName:familyName(me),nextAt:own.weekly?familyDelivery(now):null}]);
  }
  return {ok:true};
 }
 if(action!=='status')return bad('INVALID_REQUEST');
 const mine=live(own)?{state:own.state,parentName:own.parentName,username:own.username,version:own.version,weekly:own.weekly}
  :own?.state==='invite'&&own.expires>now?{state:'invite',code:own.code,expires:own.expires,version:own.version}:null;
 const children=[];
 for(const row of await db.list('parent','EQUAL',me.uid,24)){
  if(!live(row)||row.chat!==me.id)continue;
  if(pending(row)){children.push({state:'pending',child:row.child});continue;}
  const rows=await familyRows(db,row.child),start=familyMonday(now);
  const check=await db.get(row.path);
  if(check?.version!==row.version)continue;
  children.push({child:row.child,name:row.childName,state:'active',weekly:row.weekly,delivery:row.delivery,
   current:familyReport(rows,start,now),previous:familyReport(rows,start-familyWeek,now)});
 }
 return {mine,children,ready};
}

export async function familyEndpoint(request,env,services,origin){
 const {response,verify,bodyJson}=services;
 try{
  if(request.method!=='POST')return response({error:'METHOD'},405,origin);
  const body=await bodyJson(request),me=await verify(body?.initData,{botId:env.TELEGRAM_BOT_ID||'9166719804'});
  const now=Date.now(),db=await familyStore(env,services,now);
  const result=await familyAction(db,me,body,now,!!familySecret(env));
  return response(result,result.error?409:200,origin);
 }catch(e){
  return response({error:e.status===401?'LOGIN':'UNAVAILABLE'},e.status===401?401:503,origin);
 }
}

export async function familySend(secret,chat,text,post=fetch){
 try{
  // Workers with this compatibility date reject redirect: 'error'. Never follow a redirect with a private report.
  const r=await post('https://api.telegram.org/bot'+secret+'/sendMessage',{method:'POST',redirect:'manual',
   signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({
    chat_id:chat,text,protect_content:true,reply_markup:{inline_keyboard:[[{text:'Ата-ана кабинеті',url:telegramLink()+'=family'}]]}
   })});
  if(r.status===403||r.status===400)return 'blocked';
  if(r.status===429)return 'limited';
  return r.ok&&(await r.json()).ok?'sent':'failed';
 }catch{return 'failed';}
}

export async function deliverFamily(db,botId,now,send){
 const stats={sent:0,skipped:0,failed:0};
 for(const row of await db.list('nextAt','LESS_THAN_OR_EQUAL',now,7)){
  try{
   if(row.state!=='active'||!row.weekly||row.path!=='familyLinks/'+row.child||await telegramAccountId(botId,row.chat)!==row.parent){stats.skipped++;continue;}
   const start=familyMonday(now-9*3600000)-familyWeek;
   const report=familyReport(await familyRows(db,row.child),start,now);
   // Claim the week with the exact version read before sending. A disconnect or another cron invalidates it.
   const claim={...row,nextAt:start+2*familyWeek+9*3600000,delivery:'sending'};
   const version=await db.save([row.path,row,claim]);
   const delivery=await send(row.chat,familyText(row.childName,report));
   const next={...claim,delivery};
   if(delivery==='blocked'){next.weekly=false;next.nextAt=null;}
   if(delivery==='limited')next.nextAt=now+15*60000;
   await db.save([row.path,{version},next]);
   if(delivery==='sent')stats.sent++;else stats.failed++;
  }catch{stats.failed++;}
 }
 return stats;
}

export async function runFamilyCron(env,services,now=Date.now()){
 const secret=familySecret(env);
 const sweep=new Date(now).getUTCMinutes()===0;
 if(!env.FIREBASE_SIGNER_JSON||(!secret&&!sweep))return;
 const db=await familyStore(env,services,now);
 if(sweep){
  for(const old of await db.list('expires','LESS_THAN_OR_EQUAL',now,6)){
   if(!['pending','invite'].includes(old.state))continue;
   const invite=old.code&&await db.get('familyInvites/'+old.code);
   try{await db.save([old.path,old,null],...invite?[[invite.path,invite,null]]:[]);}
   catch{/* An invite replaced concurrently is no longer eligible. */}
  }
 }
 if(!secret)return;
 const result=await deliverFamily(db,env.TELEGRAM_BOT_ID||'9166719804',now,
  (chat,text)=>familySend(secret,chat,text));
 if(result.failed)console.warn('Family reports',result);
 return result;
}

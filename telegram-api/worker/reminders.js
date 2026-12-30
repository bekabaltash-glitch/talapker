import {claimReminder} from '../../miniapp/reminder-model.js';
import {telegramAccountId} from './support-reply.js';
import {telegramLink} from '../../miniapp/telegram-config.js';

const reminderLimit=32;
const reminderActor='talapker_study_scheduler';
const reminderInteger=n=>({integerValue:String(n)});
const readReminder=f=>({
 chat:f.chat?.stringValue,minute:Number(f.minute?.integerValue),lastDay:Number(f.lastDay?.integerValue),
 nextAt:Number(f.nextAt?.integerValue),until:Number(f.until?.integerValue)
});

export async function schedulerLogin(env,{project,webKey,sign},now,role="study"){
 const family=role==="family";
 const account=JSON.parse(env.FIREBASE_SIGNER_JSON);
 const token=await sign({uid:family?'talapker_family_scheduler':reminderActor,id:'',firstName:'',username:'',inviter:''},account,Math.floor(now/1000),
  family?{telegram:false,family_scheduler:true,family_scheduler_until:now+180000}:{telegram:false,study_scheduler:true,study_scheduler_until:now+180000});
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key='+webKey,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,returnSecureToken:true}),signal:AbortSignal.timeout(10000)
 });
 if(!r.ok)throw Error('Study scheduler login failed');
 const {idToken}=await r.json();
 if(!idToken)throw Error('Study scheduler token unavailable');
 return idToken;
}

export async function sendStudyReminder(secret,chat,post=fetch){
 try{
  const res=await post('https://api.telegram.org/bot'+secret+'/sendMessage',{
   method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(8000),
   body:JSON.stringify({chat_id:chat,text:'📚 Бүгінгі жоспарыңды жалғастыратын уақыт келді!\nTALAPKER-ді ашып, келесі қадамыңды орында.\n\nУақытты өзгерту немесе өшіру үшін «Еске салу» бөлімін аш.',
    reply_markup:{inline_keyboard:[[{text:'Оқуды жалғастыру →',url:telegramLink()}]]}})
  });
  const result=await res.json();
  if(res.ok&&result.ok)return 'sent';
  return res.status===403||res.status===400?'blocked':res.status===429?'limited':'failed';
 }catch{return 'failed';} // Do not log a URL containing a bot credential.
}

export async function runStudyCron(env,services,now=Date.now()){
 const secret=env.TELEGRAM_BOT_TOKEN;
 if(!secret)return {disabled:true};
 const token=await schedulerLogin(env,services,now);
 const root='projects/'+services.project+'/databases/(default)/documents';
 const api=async(method,body)=>{
  const r=await fetch('https://firestore.googleapis.com/v1/'+root+':'+method,{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify(body),signal:AbortSignal.timeout(10000)
  });
  if(!r.ok)throw Error('Study scheduler '+method+' failed ('+r.status+')');
  return r.json();
 };
 const field={fieldPath:'nextAt'};
 const rows=await api('runQuery',{structuredQuery:{from:[{collectionId:'studyReminders'}],
  where:{fieldFilter:{field,op:'LESS_THAN_OR_EQUAL',value:reminderInteger(now)}},
  orderBy:[{field,direction:'ASCENDING'}],limit:reminderLimit}});
 const jobs=[];
 for(const {document} of rows){
  if(!document)continue;
  const row=readReminder(document.fields),claim=claimReminder(row,now);
  if(!claim)continue;
  const uid=document.name.split('/').at(-1);
  if(!/^[1-9]\d{0,15}$/.test(row.chat)||await telegramAccountId(env.TELEGRAM_BOT_ID,row.chat)!==uid)throw Error('Reminder owner mismatch');
  const fields={lastDay:reminderInteger(claim.lastDay),nextAt:claim.nextAt?reminderInteger(claim.nextAt):{nullValue:null}};
  jobs.push({row,claim,write:{update:{name:document.name,fields},updateMask:{fieldPaths:['lastDay','nextAt']},
   currentDocument:{updateTime:document.updateTime}}});
 }
 // Compare-and-set before delivery. A concurrent opt-out or another cron invalidates the batch.
 if(jobs.length)await api('commit',{writes:jobs.map(job=>job.write)});
 const result={sent:0,blocked:0,limited:0,failed:0};
 for(const job of jobs){
  if(!job.claim.send)continue;
  const status=await sendStudyReminder(secret,job.row.chat);
  result[status]++;
  if(jobs.length>1)await new Promise(resolve=>setTimeout(resolve,45));
 }
 if(result.failed||result.limited||result.blocked)console.warn('Study reminders',result);
 return result;
}

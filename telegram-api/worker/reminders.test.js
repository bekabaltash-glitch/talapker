import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduleReminder,claimReminder,reminderDay} from '../../miniapp/reminder-model.js';
import {telegramAccountId} from './support-reply.js';
import {runStudyCron,sendStudyReminder} from './reminders.js';
const now=Date.parse('2026-12-21T13:00:00Z'),day=reminderDay(now);
const prefs={telegram:true,time:'18:00',date:'2026-12-25'};
const record=scheduleReminder(prefs,false,null,'123',now-5000);
test('Almaty schedule needs opt-in, skips complete work and honors opt-out and expiry',()=>{
 assert.equal(scheduleReminder({time:prefs.time},false,null,'123',now),null);
 assert.equal(record.nextAt,now);
 assert.equal(scheduleReminder(prefs,true,record,'123',now).nextAt,now+86400000);
 assert.equal(scheduleReminder({...prefs,telegram:false},false,record,'123',now).nextAt,null);
 assert.equal(scheduleReminder({...prefs,time:''},false,record,'123',now).nextAt,null);
 assert.equal(claimReminder(record,now-1),null);
 assert.equal(claimReminder({...record,until:day-1},now).send,false);
 assert.equal(claimReminder({...record,until:day},now).nextAt,null);
 const claim=claimReminder(record,now);
 assert.equal(claim.send,true);
 assert.equal(claim.lastDay,day);
 assert.equal(scheduleReminder({...prefs,time:'19:00'},false,claim,'123',now).nextAt,now+90000000);
 assert.equal(claimReminder({...record,lastDay:day},now).send,false);
 assert.equal(claimReminder(record,now+86400000).send,false);
});
test('bad Telegram responses never expose secrets or claim success',async()=>{
 assert.equal(await sendStudyReminder('private','123',async()=>{throw Error('private');}),'failed');
 assert.equal(await sendStudyReminder('private','123',async()=>Response.json({ok:false},{status:403})),'blocked');
 assert.equal(await sendStudyReminder('private','123',async()=>Response.json({ok:false},{status:429})),'limited');
 assert.deepEqual(await runStudyCron({},{}),{disabled:true});
});
test('cron sends only to the claimed Telegram account, refuses conflicting writes and ignores stale dispatches',async t=>{
 const old=globalThis.fetch;t.after(()=>{globalThis.fetch=old;});
 const uid=await telegramAccountId('9166719804','123');
 const env={TELEGRAM_BOT_TOKEN:'fixture',TELEGRAM_BOT_ID:'9166719804',FIREBASE_SIGNER_JSON:'{}'};
 const services={project:'fixture',webKey:'test',sign:async()=> 'fixture'};
 const fields=Object.fromEntries(Object.entries(record).map(([k,v])=>[k,k==='chat'?{stringValue:v}:{integerValue:String(v)}]));
 const doc={fields,updateTime:'2026-12-21T12:00:00Z',name:'projects/fixture/databases/(default)/documents/studyReminders/'+uid};
 let conflict=true,sent=0;
 globalThis.fetch=async(url,opts)=>{
  const data=JSON.parse(opts.body);
  if(url.includes('signInWithCustomToken'))return Response.json({idToken:'fake'});
  if(url.endsWith(':runQuery'))return Response.json([{document:doc}]);
  if(url.endsWith(':commit')){
   const w=data.writes[0];assert.equal(w.currentDocument.updateTime,doc.updateTime);
   if(conflict)return Response.json({},{status:409});
   Object.assign(fields,w.update.fields);return Response.json({});
  }
  assert.ok(url.endsWith('/sendMessage'));assert.equal(data.chat_id,'123');
  assert.equal(data.reply_markup.inline_keyboard[0][0].url,'https://t.me/talapker_unt_bot/test?startapp');
  sent++;return Response.json({ok:true});
 };
 await assert.rejects(runStudyCron(env,services,now),/409/);
 assert.equal(sent,0);
 conflict=false;fields.chat.stringValue='124';
 await assert.rejects(runStudyCron(env,services,now),/owner/);
 fields.chat.stringValue='123';
 assert.equal((await runStudyCron(env,services,now)).sent,1);
 await runStudyCron(env,services,now);
 assert.equal(sent,1);
});

test('the deployed five-field minute trigger leaves competition settlement separate',async()=>{
 const {readFileSync}=await import('node:fs');
 const config=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 const {default:worker}=await import('./index.js');
 assert.deepEqual(config.triggers.crons,['10 19 * * *','* * * * *']);
 const jobs=[];
 worker.scheduled({cron:config.triggers.crons[1]}, {},{waitUntil:job=>jobs.push(job)});
 assert.deepEqual(await jobs[0],{disabled:true});
});

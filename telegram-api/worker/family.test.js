import test from 'node:test';
import assert from 'node:assert/strict';
import {familyAction,familyReport,familyText,familySend,deliverFamily} from './family.js';
import {telegramAccountId} from './support-reply.js';
import worker from './index.js';

const due=Date.parse('2026-12-28T04:00:00Z'),week=604800000,start=due-week-9*3600000;
const exam={mode:'full',id:'one',completedAt:start,score:118,maximum:140,subjects:[{subject:'history',score:14,maximum:20}],answers:'private'};
test('Almaty week boundaries, best full score, subject totals, deduplication and privacy',()=>{
 const rows=[exam,exam,{...exam,id:'two',completedAt:start+week-1,mode:'topic',score:140},
  {...exam,id:'three',completedAt:start-1},{...exam,id:'four',completedAt:start+week},{...exam,id:'bad',score:999}];
 const report=familyReport(rows,start,due);
 assert.deepEqual([report.count,report.days,report.best,report.full],[2,2,118,1]);
 assert.equal(report.subjects[0].percent,70);
 assert.equal(report.subjects[0].maximum,40);
 assert.doesNotMatch(JSON.stringify(report)+familyText('Аружан',report),/private|answers|tg_/);
 assert.match(familyText('Аружан',familyReport([],start,due)),/нәтижесі жоқ/);
 assert.equal(familyReport(Array.from({length:50},(_,id)=>({...exam,id:String(id)})),start,due).limited,true);
});
test('Family endpoint rejects unsigned Telegram identity before reading any plan',async()=>{
 const res=await worker.fetch(new Request('https://example.org/api/family',{method:'POST',body:JSON.stringify({initData:'bad',action:'status'})}),{});
 assert.equal(res.status,401);
 assert.equal(res.headers.get('Cache-Control'),'no-store');
});
test('Expired invites, self-invites and replacing the parent before approval are denied',async()=>{
 const code='a'.repeat(32),me={uid:'tg_'+'1'.repeat(32)},other='tg_'+'2'.repeat(32);
 const request={action:'request',code,consent:true};
 for(const r of [{child:me.uid,expires:due+1},{child:other,expires:due}]){
  assert.equal((await familyAction({get:async()=>r},me,request,due)).error,'INVALID_INVITE');
 }
 const db={get:async()=>({version:'new',state:'pending',expires:due+1})};
 assert.equal((await familyAction(db,me,{action:'approve',version:'old',consent:true},due)).error,'NO_LINK');
});
test('Only the signed parent chat receives a weekly message, even with competing cron jobs',async()=>{
 const child='tg_'+'a'.repeat(32),bot='123';
 let row={path:'familyLinks/'+child,parent:await telegramAccountId(bot,'25'),child,chat:'25',weekly:true,state:'active',version:1,childName:'Айша'};
 const db={list:async()=>[{...row}],get:async()=>({payload:JSON.stringify({rows:[exam]})}),
  save:async([path,old,data])=>{if(row.version!==old.version)throw Error('Conflict');row={...data,version:old.version+1};return row.version;}};
 const sent=[],run=()=>deliverFamily(db,bot,due,async(chat,text)=>{sent.push({chat,text});return 'sent';});
 await Promise.all([run(),run()]);
 assert.equal(sent.length,1);assert.equal(sent[0].chat,'25');
 assert.equal(row.nextAt,due+week);
 row.chat='99';await run();assert.equal(sent.length,1);
 row.chat='25';await deliverFamily(db,bot,due,async()=>'blocked');
 assert.equal(row.weekly,false);assert.equal(row.nextAt,null);
});

test('Parent report uses Workers-compatible non-following requests and requires Telegram confirmation',async()=>{
 const calls=[];
 const post=async(url,options)=>{
  calls.push({url,options});
  return calls.length===1?Response.redirect('https://example.org/',307):Response.json({ok:true});
 };
 assert.equal(await familySend('demo','25','Үлгі есеп',post),'failed');
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'https://api.telegram.org/botdemo/sendMessage');
 assert.equal(calls[0].options.redirect,'manual');
 const data=JSON.parse(calls[0].options.body);
 assert.equal(data.chat_id,'25');
 assert.equal(data.protect_content,true);
 assert.equal(data.reply_markup.inline_keyboard[0][0].url,'https://t.me/talapker_unt_bot/test?startapp=family');
 assert.equal(await familySend('demo','25','Үлгі есеп',post),'sent');
});

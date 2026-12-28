import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
import {telegramAccountId} from './support-reply.js';

const secret='test_only_support_secret_0000000001';
const invoice='https://t.me/invoice/DEMO_INVOICE_ONLY';
const env={
 TELEGRAM_BOT_ID:'9166719804',
 TELEGRAM_SUPPORT_WEBHOOK_SECRET:secret,
 TELEGRAM_SUPPORT_INVOICES:JSON.stringify({review30:invoice})
};
const uid=await telegramAccountId(env.TELEGRAM_BOT_ID,12345);
const draft=[
 '@talapker_unt_bot',
 'Сәлеметсіз бе! TALAPKER төлемі бойынша жазып тұрмын.',
 'Пакет: TALAPKER Plus · 30 күн',
 'Пакет коды: review30',
 'Өтінім: TP-ABCDEFGH',
 'TALAPKER ID: '+uid
].join('\n');
const message={chat:{type:'private'},from:{id:12345,is_bot:false},guest_query_id:'test-query',text:draft};

function post(update,{key=secret,settings=env}={}){
 return worker.fetch(new Request('https://worker.example.test/api/telegram-support',{
  method:'POST',
  headers:{'Content-Type':'application/json','X-Telegram-Bot-Api-Secret-Token':key},
  body:JSON.stringify(update)
 }),settings);
}

test('an authenticated private checkout mention gets one Telegram Stars reply',async()=>{
 const result=await post({guest_message:message});
 assert.equal(result.status,200);
 const payload=await result.json();
 assert.equal(payload.method,'answerGuestQuery');
 assert.equal(payload.guest_query_id,message.guest_query_id);
 assert.match(payload.result.input_message_content.message_text,/TP-ABCDEFGH/);
 assert.equal(payload.result.reply_markup.inline_keyboard[0][0].url,invoice);
 assert.doesNotMatch(payload.result.input_message_content.message_text,new RegExp(uid));
});

test('unrelated chats, profiles and malformed drafts are ignored',async()=>{
 const cases=[
  {message},
  {guest_message:{...message,chat:{type:'supergroup'}}},
  {guest_message:{...message,from:{id:54321}}},
  {guest_message:{...message,from:{id:12345,is_bot:true}}},
  {guest_message:{...message,text:'@talapker_unt_bot Сәлем'}},
  {guest_message:{...message,text:draft.replace('review30','unknown')}}
 ];
 for(const update of cases)assert.deepEqual(await(await post(update)).json(),{ok:true});
});

test('webhook authorization and invoice configuration fail closed',async()=>{
 assert.equal((await post({guest_message:message},{key:'x'.repeat(secret.length)})).status,401);
 assert.equal((await post({guest_message:message},{settings:{}})).status,503);
 for(const invalid of ['','{"review30":"https://example.com/pay"}','{"review30":"https://t.me/another_account"}']){
  const result=await post({guest_message:message},{settings:{...env,TELEGRAM_SUPPORT_INVOICES:invalid}});
  const reply=await result.json();
  assert.match(reply.result.input_message_content.message_text,/қолдау қызметі/);
  assert.equal(reply.result.reply_markup,undefined);
 }
});

test('discounted requests do not get the normal full-price invoice',async()=>{
 const payload=await (await post({guest_message:{...message,text:draft+'\nПромокод: GRANT20 · −20% · 800 ₸'}})).json();
 assert.equal(payload.method,'answerGuestQuery');
 assert.equal(payload.result.reply_markup,undefined);
 assert.match(payload.result.input_message_content.message_text,/TP-ABCDEFGH/);
});

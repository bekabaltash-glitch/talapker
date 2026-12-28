import {PACKAGES} from '../../miniapp/payment-model.js';
import {telegramConfig} from '../../miniapp/telegram-config.js';

const supportEncoder=new TextEncoder();
const requestHeader='X-Telegram-Bot-Api-Secret-Token';
const validSecret=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{32,256}$/.test(value);

function matchesSecret(actual,expected){
 if(!validSecret(actual)||actual.length!==expected.length)return false;
 let mismatch=0;
 for(let index=0;index<expected.length;index++)mismatch|=actual.charCodeAt(index)^expected.charCodeAt(index);
 return mismatch===0;
}

export async function telegramAccountId(botId,userId){
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',supportEncoder.encode(`${botId}:${userId}`)));
 return 'tg_'+Array.from(hash.slice(0,16),byte=>byte.toString(16).padStart(2,'0')).join('');
}

function invoiceFor(config,packageId){
 let link;
 try{link=JSON.parse(config||'{}')?.[packageId];}catch{return '';}
 if(typeof link!=='string'||!/^https:\/\/t\.me\/(?:invoice\/|\$)[A-Za-z0-9_-]+$/.test(link))return '';
 return link;
}

function supportReply(message,orderCode,invoice){
 const text=invoice
  ? `Өтінім ${orderCode}\nТөлемді төмендегі Telegram Stars батырмасы арқылы жаса. Пакет төлем расталғанда қосылады.`
  : `Өтінім ${orderCode}\nТөлем сілтемесін қолдау қызметі осы чатқа жібереді.`;
 return {
  method:'answerGuestQuery',
  guest_query_id:message.guest_query_id,
  result:{
   type:'article',id:'talapker-support',title:'TALAPKER төлемі',
   input_message_content:{message_text:text},
   ...(invoice?{reply_markup:{inline_keyboard:[[{text:'Telegram Stars арқылы төлеу',url:invoice}]]}}:{})
  }
 };
}

export async function supportReplyEndpoint(request,env,{bodyJson,response}){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,null);
 if(!validSecret(env.TELEGRAM_SUPPORT_WEBHOOK_SECRET))return response({error:'SUPPORT_REPLY_UNAVAILABLE'},503,null);
 if(!matchesSecret(request.headers.get(requestHeader),env.TELEGRAM_SUPPORT_WEBHOOK_SECRET)){
  return response({error:'UNAUTHORIZED'},401,null);
 }
 let update;
 try{update=await bodyJson(request);}catch(error){return response({error:'INVALID_UPDATE'},error.status||400,null);}
 const message=update?.guest_message,user=message?.from;
 if(message?.chat?.type!=='private'||!Number.isSafeInteger(user?.id)||user.id<=0||user.is_bot||
    typeof message.guest_query_id!=='string'||!message.guest_query_id||typeof message.text!=='string'){
  return response({ok:true},200,null);
 }
 const lines=message.text.split('\n');
 const packageId=/^Пакет коды: ([a-z0-9]+)$/.exec(lines[3]||'')?.[1];
 const orderCode=/^Өтінім: (TP-[A-HJ-NP-Z2-9]{8})$/.exec(lines[4]||'')?.[1];
 const uid=/^TALAPKER ID: (tg_[a-f0-9]{32})$/.exec(lines[5]||'')?.[1];
 // A package's normal invoice must not be sent for a discounted order.
 // Support verifies the actual amount from the stored request, never from this message.
 const discounted=lines.length===7&&/^Промокод: [A-Z0-9][A-Z0-9_-]{2,31} · −[1-9][0-9]?% · [1-9][0-9]* ₸$/.test(lines[6]);
 if((lines.length!==6&&!discounted)||lines[0].toLowerCase()!=='@'+telegramConfig.botUsername.toLowerCase()||
    !orderCode||!uid||!PACKAGES.some(offer=>offer.id===packageId)||
    uid!==await telegramAccountId(env.TELEGRAM_BOT_ID||telegramConfig.botId,user.id)){
  return response({ok:true},200,null);
 }
 return response(supportReply(message,orderCode,discounted?'':invoiceFor(env.TELEGRAM_SUPPORT_INVOICES,packageId)),200,null);
}

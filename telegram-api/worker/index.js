import {familyEndpoint,runFamilyCron} from './family.js';
import {untNews} from './unt-news.js';
import {adminLoginEndpoint} from './admin-login.js';
import {QUESTION_KEYS} from './question-keys.js';
import {gradeTraining} from './training-grade.js';
import {subscriptionEntitlement} from './subscription.js';
import {makeQuiz,makeJourneyQuiz,makeCompetitionQuiz,journeyReview,quizHash,sealQuiz,openQuiz,scoreQuiz} from './quiz.js';
import {ARENA_QUIZZES,arenaJourneyStep,learningArenaSteps} from '../../miniapp/arena-journey.js';
import {parseFiveInvite} from '../../miniapp/telegram-config.js';
import {profilePair} from '../../miniapp/profile-combinations.js';
import {COMPETITIONS,competitionAttempt,competitionBoard} from '../../miniapp/competition-model.js';
import {quizBonusAttempt} from '../../miniapp/game-limits.js';
import {runStudyCron} from './reminders.js';
import {runCompetitionCron} from './competition-cron.js';
import {assessmentEndpoint} from './assessment.js';
import {prizeProductUrl,loadPrizeProduct} from './prize-product.js';
import {supportReplyEndpoint,telegramAccountId} from './support-reply.js';
const TELEGRAM_PUBLIC_KEY='e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const PROJECT='talapker-mini-20261028';
const ALLOWED_ORIGINS=new Set([`https://${PROJECT}.web.app`,`https://${PROJECT}.firebaseapp.com`]);
const LEGACY_ORIGIN='https://talapker-telegram-api.jorahamyaibella1.chatgpt.site';
const encoder=new TextEncoder();
class RequestError extends Error{constructor(message,status=401){super(message);this.status=status;}}
function unbase64(value){const plain=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4));return Uint8Array.from(plain,c=>c.charCodeAt(0));}
function base64url(bytes){let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
const encodeJson=value=>base64url(encoder.encode(JSON.stringify(value)));
export async function verifyTelegram(initData,{botId,now=Math.floor(Date.now()/1000),publicKeyHex=TELEGRAM_PUBLIC_KEY}={}){
  if(typeof initData!=='string'||!initData||initData.length>12000||!/^\d+$/.test(botId||''))throw new RequestError('INVALID_INIT_DATA');
  const params=new URLSearchParams(initData),seen=new Set();
  for(const [key]of params){if(seen.has(key))throw new RequestError('DUPLICATE_FIELDS');seen.add(key);}
  const signature=params.get('signature'),authDate=Number(params.get('auth_date'));
  if(!signature||!Number.isSafeInteger(authDate)||authDate<=0||now-authDate>86400||authDate>now+60)throw new RequestError('EXPIRED_OR_INVALID_LOGIN');
  let sig;try{sig=unbase64(signature);}catch{throw new RequestError('INVALID_SIGNATURE');}
  if(sig.length!==64)throw new RequestError('INVALID_SIGNATURE');
  const fields=[...params.entries()].filter(([key])=>!['hash','signature'].includes(key)).sort(([a],[b])=>a<b?-1:a>b?1:0);
  const check=`${botId}:WebAppData\n`+fields.map(([key,value])=>`${key}=${value}`).join('\n');
  const keyBytes=Uint8Array.from(publicKeyHex.match(/../g)||[],x=>parseInt(x,16));
  const key=await crypto.subtle.importKey('raw',keyBytes,{name:'Ed25519'},false,['verify']);
  if(!await crypto.subtle.verify('Ed25519',key,sig,encoder.encode(check)))throw new RequestError('INVALID_SIGNATURE');
  let user;try{user=JSON.parse(params.get('user'));}catch{throw new RequestError('INVALID_USER');}
  if(!user||!Number.isSafeInteger(user.id)||user.id<=0||user.is_bot)throw new RequestError('INVALID_USER');
  const uid=await telegramAccountId(botId,user.id),ref=params.get('start_param')||'';
  const today=Math.floor((now+18000)/86400);
  const inviter=/^ref_tg_[a-f0-9]{32}$/.test(ref)?ref.slice(4):parseFiveInvite(ref,today)?.inviter||'';
  return {uid,id:String(user.id),firstName:String(user.first_name||'Талапкер').slice(0,80),username:String(user.username||'').slice(0,40),inviter:inviter===uid?'':inviter};
}
export async function createCustomToken(profile,serviceAccount,now=Math.floor(Date.now()/1000),extras={}){
  if(serviceAccount.project_id!==PROJECT||!serviceAccount.client_email?.endsWith(`@${PROJECT}.iam.gserviceaccount.com`)||!serviceAccount.private_key)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
  const claims={telegram:true,telegram_id:profile.id,telegram_first_name:profile.firstName,telegram_username:profile.username,telegram_referrer:profile.inviter,...extras};
  const header=encodeJson({alg:'RS256',typ:'JWT'}),body=encodeJson({iss:serviceAccount.client_email,sub:serviceAccount.client_email,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:now,exp:now+300,uid:profile.uid,claims});
  const pem=serviceAccount.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
  const signingKey=await crypto.subtle.importKey('pkcs8',unbase64(pem),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',signingKey,encoder.encode(`${header}.${body}`));
  return `${header}.${body}.${base64url(new Uint8Array(signature))}`;
}
async function bodyJson(request){
  if(Number(request.headers.get('content-length')||0)>16384)throw new RequestError('REQUEST_TOO_LARGE',413);
  const reader=request.body?.getReader();if(!reader)throw new RequestError('INVALID_REQUEST',400);
  let size=0;const chunks=[];
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw new RequestError('REQUEST_TOO_LARGE',413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw new RequestError('INVALID_JSON',400);}
}
function response(data,status,origin){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(origin?{'Access-Control-Allow-Origin':origin}:{})}});}
async function finishLegacyQuiz(env,origin,path,body,startedAt,maxAge){
 const cutoff=Number(env.LEGACY_QUIZ_FALLBACK_UNTIL),now=Date.now();
 if(!Number.isSafeInteger(cutoff)||now>=cutoff||!Number.isSafeInteger(startedAt)||startedAt>now||now-startedAt>maxAge)return null;
 try{
  const previous=await fetch(LEGACY_ORIGIN+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  return response(await previous.json(),previous.status,origin);
 }catch{return null;}
}
// Keep the deployed namespace intact without opening any rooms or reading storage.
export class MafiaCity {
 async fetch(){return Response.json({error:'GAME_RETIRED'},{status:410});}
}

export default{
  scheduled(_event,env,ctx){
   const services={project:PROJECT,webKey:FIREBASE_WEB_KEY,sign:createCustomToken};
   if(_event.cron==='* * * * *'){
    ctx.waitUntil(runStudyCron(env,services));
    const at=new Date(_event.scheduledTime||Date.now());
    if(at.getUTCDay()===1||at.getUTCMinutes()===0)ctx.waitUntil(runFamilyCron(env,services));
   }
   else ctx.waitUntil(runCompetitionCron(env,services));
  },
  async fetch(request,env){
    const origin=request.headers.get('origin'),path=new URL(request.url).pathname;
    if(path==='/api/telegram-support')return supportReplyEndpoint(request,env,{bodyJson,response});
    if(path==='/api/admin-login')return adminLoginEndpoint(request,env,{bodyJson,createCustomToken,adminUid:PRIZE_ADMIN_UID,project:PROJECT});
    if(origin&&!ALLOWED_ORIGINS.has(origin))return response({error:'ORIGIN_NOT_ALLOWED'},403,null);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin||`https://${PROJECT}.web.app`,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}});
    if((path==='/'||path==='/health')&&request.method==='GET')return response({service:'TALAPKER Telegram sign-in',ready:!!env.FIREBASE_SIGNER_JSON,studyReminders:!!env.TELEGRAM_BOT_TOKEN,familyReports:!!(env.PARENT_BOT_TOKEN||env.TELEGRAM_BOT_TOKEN),coinRewards:true,examRewards:true,trainingCommit:true,training:true,subscriptionDaily:5,subscriptionProDaily:10,referralPlus:true,quiz:true,quizBonus:true,competitionAwards:true,liveQuiz:true,mafia:false,gameTiers:true,botId:env.TELEGRAM_BOT_ID||'9166719804'},200,origin);
    if(path==='/api/family')return familyEndpoint(request,env,{bodyJson,response,verify:verifyTelegram,project:PROJECT,webKey:FIREBASE_WEB_KEY,sign:createCustomToken},origin);
    if(path==='/api/unt-news'&&request.method==='GET'){
     const items=await untNews();
     return response({items},items.length?200:503,origin);
    }
    if(path==='/api/quiz-start'||path==='/api/quiz-finish')return quizEndpoint(request,env,origin,path.endsWith('finish'));
    if(path==='/api/assessment-start'||path==='/api/assessment-finish')return assessmentEndpoint(request,env,origin,path.endsWith('finish'),{
     bodyJson,response,RequestError,login:assessmentLogin,readMember:assessmentMember,createCustomToken
    });
    if(path==='/api/mafia')return response({error:'GAME_RETIRED'},410,origin);
    if(path==='/api/live-quiz')return liveQuizEndpoint(request,env,origin);
    if(path==='/api/prize-product')return prizeProductEndpoint(request,origin);
    if(path==='/api/subscription-access')return subscriptionAccess(request,env,origin);
    if(path==='/api/training-result')return trainingResult(request,env,origin);
    if(path==='/api/exam-reward'){
      const post=request.method==='POST';
      return response({error:post?'EXAM_REWARDS_PAUSED':'METHOD_NOT_ALLOWED'},post?410:405,origin);
    }
    if(path!=='/api/telegram')return response({error:'NOT_FOUND'},404,origin);
    if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
    try{
      const body=await bodyJson(request);
      const profile=await verifyTelegram(body.initData,{botId:env.TELEGRAM_BOT_ID||'9166719804'});
      let account;try{account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');}catch{throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);}
      if(!account)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
      return response({token:await createCustomToken(profile,account)},200,origin);
    }catch(error){return response({error:error instanceof RequestError?error.message:'AUTH_SERVICE_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);}
  }
};

const FIREBASE_WEB_KEY='AIzaSyC334mY4EU9dWJPMSwaQsMPkTEP1RDLchA';
const PRIZE_ADMIN_UID='tg_b8bb23e5933312e135d9748161988d02';
async function assessmentLogin(idToken,env){
 if(typeof idToken!=='string'||idToken.length>6000||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken))throw new RequestError('INVALID_LOGIN');
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken}),signal:AbortSignal.timeout(8000)
 });
 if(!r.ok)throw new RequestError('INVALID_LOGIN');
 const uid=(await r.json()).users?.[0]?.localId;
 let claims;
 try{claims=JSON.parse(new TextDecoder().decode(unbase64(idToken.split('.')[1])));}catch{throw new RequestError('INVALID_LOGIN');}
 if(!/^tg_[a-f0-9]{32}$/.test(uid||'')||claims.user_id!==uid||claims.aud!==PROJECT||claims.telegram!==true)throw new RequestError('INVALID_LOGIN');
 const account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');
 if(!account?.private_key)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
 return {account,claims,profile:{uid,id:claims.telegram_id,firstName:claims.telegram_first_name,username:claims.telegram_username,inviter:claims.telegram_referrer||''}};
}
async function assessmentMember(uid,idToken,path){
 const r=await fetch('https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents/members/'+uid+'/'+path,{
  headers:{Authorization:'Bearer '+idToken},signal:AbortSignal.timeout(8000)
 });
 if(r.status===404)return null;
 if(!r.ok)throw new RequestError('ASSESSMENT_UNAVAILABLE',503);
 return (await r.json()).fields;
}
async function prizeProductEndpoint(request,origin){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
  const {idToken,url:input}=await bodyJson(request)??{};
  if(typeof idToken!=='string'||idToken.length>6000||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken))throw new RequestError('INVALID_LOGIN');
  let claims;
  try{claims=JSON.parse(new TextDecoder().decode(unbase64(idToken.split('.')[1])));}catch{throw new RequestError('INVALID_LOGIN');}
  if(claims?.user_id!==PRIZE_ADMIN_UID||claims?.aud!==PROJECT||claims?.telegram!==true)throw new RequestError('ADMIN_ONLY',403);
  const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken}),signal:AbortSignal.timeout(3500)
  });
  if(!lookup.ok||(await lookup.json()).users?.[0]?.localId!==PRIZE_ADMIN_UID)throw new RequestError('INVALID_LOGIN');
  const url=prizeProductUrl(input);
  if(!url)throw new RequestError('UNSUPPORTED_STORE',400);
  const product=await loadPrizeProduct(url);
  if(!product)throw new RequestError('PRODUCT_UNAVAILABLE',422);
  return response(product,200,origin);
 }catch(error){
  return response({error:error instanceof RequestError?error.message:'PRODUCT_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);
 }
}
async function liveQuizEndpoint(request,env,origin){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
  const {idToken,code,action}=await bodyJson(request)??{};
  if(typeof idToken!=='string'||idToken.length>6000||typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{8}$/.test(code)||!['open','reveal'].includes(action)){
   throw new RequestError('INVALID_REQUEST',400);
  }
  const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken})
  });
  const uid=lookup.ok?(await lookup.json()).users?.[0]?.localId:null;
  if(!/^tg_[a-f0-9]{32}$/.test(uid||''))throw new RequestError('INVALID_LOGIN');
  const claims=JSON.parse(new TextDecoder().decode(unbase64(idToken.split('.')[1])));
  if(claims.user_id!==uid||claims.aud!==PROJECT||claims.telegram!==true)throw new RequestError('INVALID_LOGIN');
  const read=async suffix=>{
   const url=`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/liveRooms/${code}${suffix}`;
   const result=await fetch(url,{headers:{Authorization:'Bearer '+idToken}});
   if(result.status===403||result.status===404)throw new RequestError('LIVE_ROOM_UNAVAILABLE',404);
   if(!result.ok)throw new RequestError('LIVE_SERVICE_UNAVAILABLE',503);
   return (await result.json()).fields;
  };
  const room=await read('');
  if(room.hostUid?.stringValue!==uid)throw new RequestError('LIVE_HOST_ONLY',403);
  const phase=room.phase?.stringValue,current=Number(room.index?.integerValue),now=Date.now();
  const created=Date.parse(room.createdAt?.timestampValue);
  if(!Number.isSafeInteger(current)||current < -1||current > 9||!Number.isFinite(created)||now<created||now-created>=7200000){
   throw new RequestError('LIVE_ROOM_UNAVAILABLE',404);
  }
  const account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');
  if(!account?.private_key)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
  const profile={uid,id:claims.telegram_id,firstName:claims.telegram_first_name,username:claims.telegram_username,inviter:claims.telegram_referrer||''};
  const index=action==='open'?current+1:current;
  const extras={live_code:code,live_index:index,live_action:action};
  const context=`live:${code}:${uid}:${index}`;
  let payload;
  if(action==='open'){
   if(!['lobby','reveal'].includes(phase)||index>9)throw new RequestError('LIVE_ROUND_CHANGED',409);
   const quiz=makeQuiz(),question=quiz.questions[index];
   const options=question.options.map(o=>o.text);
   const seal=await sealQuiz(account.private_key,context,{correct:quiz.answers[index]});
   Object.assign(extras,{live_text:question.text,live_options:options,live_seal:seal});
   payload={text:question.text,options,seal};
  }else{
   if(phase!=='question'||index<0)throw new RequestError('LIVE_ROUND_CHANGED',409);
   const round=await read('/rounds/'+index);
   const opened=Date.parse(round.openedAt?.timestampValue);
   if(!Number.isFinite(opened)||now-opened<30000)throw new RequestError('LIVE_TIME_REMAINING',409);
   let correct;
   try{({correct}=await openQuiz(account.private_key,context,round.seal?.stringValue));}
   catch(error){
    const legacy=await finishLegacyQuiz(env,origin,'/api/live-quiz',{idToken,code,action},opened,7200000);
    if(legacy)return legacy;
    throw error;
   }
   if(!['A','B','C','D'].includes(correct))throw new RequestError('LIVE_ROUND_CHANGED',409);
   Object.assign(extras,{live_correct:correct,live_seal:round.seal.stringValue});
   payload={correct};
  }
  return response({index,...payload,token:await createCustomToken(profile,account,Math.floor(now/1000),extras)},200,origin);
 }catch(error){
  return response({error:error instanceof RequestError?error.message:'LIVE_SERVICE_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);
 }
}
async function trainingResult(request,env,origin){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
 const body=await bodyJson(request);if(typeof body.idToken!=='string'||body.idToken.length>6000||!['daily','challenge'].includes(body.kind)||typeof body.id!=='string'||!(body.kind==='daily'?/^\d{5}$/:/^[a-f0-9-]{36}$/).test(body.id))throw new RequestError('INVALID_REQUEST',400);
 const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:body.idToken})});
 if(!lookup.ok)throw new RequestError('INVALID_LOGIN');const users=await lookup.json(),uid=users.users?.[0]?.localId;if(!/^tg_[a-f0-9]{32}$/.test(uid||''))throw new RequestError('INVALID_LOGIN');
 const claims=JSON.parse(new TextDecoder().decode(unbase64(body.idToken.split('.')[1])));if(claims.user_id!==uid||claims.aud!==PROJECT||claims.telegram!==true)throw new RequestError('INVALID_LOGIN');
 const read=async path=>{const r=await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${path}`,{headers:{Authorization:'Bearer '+body.idToken}});if(r.status===404)return null;if(!r.ok)throw new RequestError('TRAINING_NOT_FOUND',403);return (await r.json()).fields;};
 const now=Date.now(),daily=body.kind==='daily',day=Math.floor((now+18000000)/86400000);
 const [definition,start,existing,submission]=await Promise.all(daily?[
   read(`members/${uid}/dailyStarts/${body.id}`),Promise.resolve(null),
   read(`members/${uid}/dailyResults/${body.id}`),read(`members/${uid}/dailyAnswers/${body.id}`)
 ]:[
   read(`challenges/${body.id}`),read(`challenges/${body.id}/starts/${uid}`),
   read(`challenges/${body.id}/results/${uid}`),read(`challenges/${body.id}/answers/${uid}`)
 ]);
 if(existing)return response({existing:true,score:Number(existing.score.integerValue),maximum:Number(existing.maximum.integerValue)},200,origin);
 if(!definition||!daily&&!start)throw new RequestError('TRAINING_NOT_FOUND',404);
 const kind=daily?'daily':definition.kind?.stringValue;
 if(!daily&&!['duel','assignment'].includes(kind))throw new RequestError('INVALID_EXAM',422);
 const began=Date.parse(daily?definition.createdAt?.timestampValue:start.startedAt?.timestampValue),limit=kind==='duel'?600000:kind==='daily'?600000:1200000;
 // A minute allows delivery of an auto-finished test without extending answering time.
 if(!Number.isFinite(began)||now<began||now-began>limit+60000||daily&&Number(body.id)!==day||!daily&&Date.parse(definition.expiresAt?.timestampValue)<now)throw new RequestError('TRAINING_EXPIRED',422);
 if(now-began<10000)throw new RequestError('TRAINING_TOO_FAST',422);
 if(!submission)throw new RequestError('TRAINING_ANSWERS_REQUIRED',409);
 const submittedAt=Date.parse(submission.createdAt?.timestampValue);
 if(!Number.isFinite(submittedAt)||submittedAt>now||submittedAt>began+limit+60000)throw new RequestError('TRAINING_EXPIRED',422);
 const questionIds=definition.questionIds?.arrayValue?.values?.map(v=>v.stringValue);
 const responseValues=submission.answers?.arrayValue?.values;
 if(!Array.isArray(questionIds)||!Array.isArray(responseValues)||responseValues.length!==questionIds.length||
   responseValues.some(v=>typeof v.stringValue!=='string'||!/^[A-Z]{0,6}$/.test(v.stringValue))){
   throw new RequestError('INVALID_EXAM',422);
 }
 const answers=Object.fromEntries(questionIds.map((id,index)=>[id,[...responseValues[index].stringValue]]));
 let graded;
 try{graded=gradeTraining(questionIds,answers,QUESTION_KEYS,daily?5:10);}
 catch{throw new RequestError('INVALID_EXAM',422);}
 if(daily&&graded.answered!==5)throw new RequestError('ANSWER_ALL_FIVE',422);
 const seconds=Math.min(Math.max(10,Math.floor((submittedAt-began)/1000)),limit/1000);
 const name=daily?'':String(start.nickname?.stringValue||'Талапкер').slice(0,30);
 const account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');if(!account)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
 const profile={uid,id:claims.telegram_id,firstName:claims.telegram_first_name,username:claims.telegram_username,inviter:claims.telegram_referrer||''};
 const token=await createCustomToken(profile,account,Math.floor(now/1000),{training_committed:true,training_id:body.id,training_kind:body.kind,training_score:graded.score,training_max:graded.maximum,training_seconds:seconds,training_day:day,training_name:name});
 return response({token,score:graded.score,maximum:graded.maximum,seconds,day,nickname:name},200,origin);
 }catch(error){return response({error:error instanceof RequestError?error.message:'TRAINING_SERVICE_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);}
}

async function loadSubscription(uid,idToken){
  const base=`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`,headers={Authorization:'Bearer '+idToken,'Content-Type':'application/json'};
  async function listSubscriptionRows(path){
   const rows=[];let page='';
   do{
    const r=await fetch(base+`/members/${uid}/${path}?pageSize=300`+(page?'&pageToken='+encodeURIComponent(page):''),{headers});
    if(!r.ok)throw new RequestError('SUBSCRIPTION_UNAVAILABLE',503);
    const data=await r.json();
    rows.push(...(data.documents||[]));
    page=data.nextPageToken||'';
   }while(page);
   return rows;
  }
  const [purchases,manualGrants,query,bonus]=await Promise.all([
   listSubscriptionRows('purchases'),
   listSubscriptionRows('subscriptionGrants'),
   fetch(base+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery:{from:[{collectionId:'coinExchanges'}],where:{fieldFilter:{field:{fieldPath:'uid'},op:'EQUAL',value:{stringValue:uid}}}}})}),
   fetch(base+`/members/${uid}/subscriptionBonuses/referralPlus`,{headers})
  ]);
  if(!query.ok||(!bonus.ok&&bonus.status!==404))throw new RequestError('SUBSCRIPTION_UNAVAILABLE',503);
  const exchanges=(await query.json()).flatMap(r=>r.document?[r.document]:[]);
  const referralAt=bonus.ok?Date.parse((await bonus.json()).fields?.createdAt?.timestampValue):0;
  const convert=d=>{const f=d.fields||{};return {id:d.name?.split('/').at(-1)||'',quantity:Number(f.quantity?.integerValue),amountKzt:Number(f.amountKzt?.integerValue),kind:f.kind?.stringValue,status:f.status?.stringValue,cost:Number(f.cost?.integerValue),at:Date.parse(f.createdAt?.timestampValue)};};
  const now=Date.now();
  const grants=manualGrants.map(d=>({id:d.name?.split('/').at(-1),tier:d.fields?.tier?.stringValue,
   days:Number(d.fields?.days?.integerValue),at:Date.parse(d.fields?.createdAt?.timestampValue)}));
  return subscriptionEntitlement(purchases.map(convert),exchanges.map(convert),now,referralAt,grants);
}

async function subscriptionAccess(request,env,origin){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
  const body=await bodyJson(request);if(typeof body.idToken!=='string'||body.idToken.length>6000)throw new RequestError('INVALID_REQUEST',400);
  const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:body.idToken})});
  if(!lookup.ok)throw new RequestError('INVALID_LOGIN');const users=await lookup.json(),uid=users.users?.[0]?.localId;if(!/^tg_[a-f0-9]{32}$/.test(uid||''))throw new RequestError('INVALID_LOGIN');
  const claims=JSON.parse(new TextDecoder().decode(unbase64(body.idToken.split('.')[1])));if(claims.user_id!==uid||claims.aud!==PROJECT||claims.telegram!==true)throw new RequestError('INVALID_LOGIN');
  const plan=await loadSubscription(uid,body.idToken),now=Date.now();
  if(!plan.tier)throw new RequestError('SUBSCRIPTION_INACTIVE',403);
  const day=Math.floor((now+18000000)/86400000),account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');if(!account)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
  const profile={uid,id:claims.telegram_id,firstName:claims.telegram_first_name,username:claims.telegram_username,inviter:claims.telegram_referrer||''};
  const token=await createCustomToken(profile,account,Math.floor(now/1000),{plan_until:plan.tierExpiresAt,plan_day:day,plan_tier:plan.tier,plan_limit:plan.dailyLimit});
  return response({token,day,...plan},200,origin);
 }catch(error){return response({error:error instanceof RequestError?error.message:'SUBSCRIPTION_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);}
}

async function quizEndpoint(request,env,origin,finish){
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
  const body=await bodyJson(request);if(typeof body.idToken!=='string'||body.idToken.length>6000)throw new RequestError('INVALID_REQUEST',400);
  const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_WEB_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:body.idToken})});
  if(!lookup.ok)throw new RequestError('INVALID_LOGIN');const users=await lookup.json(),uid=users.users?.[0]?.localId;if(!/^tg_[a-f0-9]{32}$/.test(uid||''))throw new RequestError('INVALID_LOGIN');
  const claims=JSON.parse(new TextDecoder().decode(unbase64(body.idToken.split('.')[1])));if(claims.user_id!==uid||claims.aud!==PROJECT||claims.telegram!==true)throw new RequestError('INVALID_LOGIN');
  const now=Date.now(),day=Math.floor((now+18000000)/86400000),base=`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/members/${uid}`;
  const slot=body.slot??1,competition=body.competition??'',bonus=body.bonus===true;
  if(!Number.isInteger(slot)||slot<1||slot>5)throw new RequestError('INVALID_REQUEST',400);
  if(typeof competition!=='string'||competition&&(!Object.hasOwn(COMPETITIONS,competition)||slot!==1||body.journey||body.level!==undefined||body.step!==undefined))throw new RequestError('INVALID_REQUEST',400);
  if(bonus&&(competition||slot!==1||body.journey||body.level!==undefined||body.step!==undefined))throw new RequestError('INVALID_REQUEST',400);
  const id=bonus?quizBonusAttempt(day):competition?competitionAttempt(day,competition):slot===1?String(day):day+'_'+slot;
  const read=async path=>{const r=await fetch(base+'/'+path,{headers:{Authorization:'Bearer '+body.idToken}});if(r.status===404)return null;if(!r.ok)throw new RequestError('QUIZ_UNAVAILABLE',503);return (await r.json()).fields;};
  const [start,done,submitted]=await Promise.all([read('quizStarts/'+id),read('quizResults/'+id),finish?read('quizAnswers/'+id):Promise.resolve(null)]);
  const previous=done?{existing:true,day,slot,competition,bonus,score:Number(done.score.integerValue),maximum:10,coins:Number(done.coins.integerValue),seconds:Number(done.seconds.integerValue),journeyStep:Number(done.journeyStep?.integerValue)||0}:null;
  if(previous&&(!finish||!previous.journeyStep||!start||!submitted))return response(previous,200,origin);
  const account=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');
  if(!account?.private_key){
   if(previous)return response(previous,200,origin);
   throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
  }
  const profile={uid,id:claims.telegram_id,firstName:claims.telegram_first_name,username:claims.telegram_username,inviter:claims.telegram_referrer||''};
  if(!finish){
   if(start)return response({existingStart:true,day,slot,competition,bonus},200,origin);
   const paid=claims.plan_day===day&&Number.isSafeInteger(claims.plan_until)&&claims.plan_until>now;
   const limit=paid&&claims.plan_tier==='pro'?5:paid&&claims.plan_tier==='plus'?3:1;
   if(slot>limit)throw new RequestError('QUIZ_LIMIT',403);
   if(body.level!==undefined&&![1,2,3].includes(body.level))throw new RequestError('INVALID_REQUEST',400);
   if(body.step!==undefined&&(!Number.isInteger(body.step)||body.step<1||body.step>9||Math.ceil(body.step/3)!==body.level))throw new RequestError('INVALID_REQUEST',400);
   const [progress,selection]=body.journey===true?await Promise.all([
    read('arenaJourney/progress'),body.selectedJourney===true?read('preferences/combination'):null
   ]):[null,null];
   const journeyFrom=body.journey===true?Number(progress?.next.integerValue??1):0;
   const pair=profilePair(selection?.id?.stringValue);
   const journeyStep=pair?learningArenaSteps(pair).find(step=>step>=journeyFrom)??ARENA_QUIZZES+1:journeyFrom;
   if(journeyStep>ARENA_QUIZZES)throw new RequestError('QUIZ_JOURNEY_COMPLETE',409);
   const quiz=bonus?makeCompetitionQuiz(day,'bonus'):competition?makeCompetitionQuiz(day,competition):journeyStep?makeJourneyQuiz(journeyStep):makeQuiz(undefined,body.level,body.step);
   const payload=await sealQuiz(account.private_key,uid,{a:quiz.answers,h:await quizHash(quiz.questions),d:day,t:now,s:slot,j:journeyStep,c:competition,...(journeyStep>journeyFrom?{f:journeyFrom}:{}),...(bonus?{b:true}:{})});
   const grant={quiz_payload:payload,quiz_day:day,quiz_issued:now,quiz_attempt:id};
   if(slot>1)grant.quiz_access_until=claims.plan_until;
   return response({day,slot,competition,bonus,questions:quiz.questions,payload,issuedAt:now,token:await createCustomToken(profile,account,Math.floor(now/1000),grant)},200,origin);
  }
  if(!start)throw new RequestError('QUIZ_NOT_FOUND',404);if(!submitted)throw new RequestError('QUIZ_ANSWERS_REQUIRED',409);
  const decode=v=>{if(v?.stringValue!==undefined)return v.stringValue;if(v?.arrayValue)return (v.arrayValue.values||[]).map(decode);if(v?.mapValue)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)]));return null;};
  const questions=decode(start.questions),payload=start.payload?.stringValue;let sealed;
  try{sealed=await openQuiz(account.private_key,uid,payload);if(sealed.d!==day||(sealed.s??1)!==slot||(sealed.c||'')!==competition||!!sealed.b!==bonus||(sealed.j||0)!==arenaJourneyStep(questions)||sealed.h!==await quizHash(questions))throw new Error();}
  catch{
   if(previous)return response(previous,200,origin);
   if(!competition&&!bonus){
    const legacy=await finishLegacyQuiz(env,origin,'/api/quiz-finish',{idToken:body.idToken,slot},Number(start.issuedAt?.integerValue),360000);
    if(legacy)return legacy;
   }
   throw new RequestError('INVALID_QUIZ',422);
  }
  if(!previous){
   if(now-sealed.t<10000)throw new RequestError('QUIZ_TOO_FAST',422);
   if(now-sealed.t>360000)throw new RequestError('QUIZ_EXPIRED',422);
  }
  const answers=decode(submitted.answers);
  let result;try{result=scoreQuiz(sealed.a,answers);}catch{throw new RequestError('INVALID_ANSWERS',422);}
  const seconds=previous?.seconds??Math.min(300,Math.floor((now-sealed.t)/1000));
  if(slot>1||competition||sealed.j)result.coins=0;
  if(!previous&&result.coins&&await read('coinEvents/quiz_'+day))result.coins=0;
  if(previous&&(previous.score!==result.score||previous.coins!==result.coins||previous.journeyStep!==sealed.j))return response(previous,200,origin);
  const proof={quiz_day:day,quiz_attempt:id,quiz_score:result.score,quiz_coins:result.coins,quiz_seconds:seconds};
  if(competition)Object.assign(proof,{quiz_competition:competition,rank_week:competitionBoard(competition,'week',day),rank_month:competitionBoard(competition,'month',day)});
  if(sealed.j)Object.assign(proof,{arena_step:sealed.j,...(sealed.f?{arena_from:sealed.f}:{})});
  const review=sealed.j?journeyReview(sealed.j,questions,sealed.a,result.verdicts):[];
  const keys=questions.map(q=>q.key);
  const quality=sealed.j&&keys.every(key=>/^aq_[a-f0-9]{20}$/.test(key||''))&&new Set(keys).size===10
   ?{keys,marks:result.verdicts.map((correct,i)=>correct?'c':answers[i]===null?'s':'w').join('')}:null;
  if(quality)Object.assign(proof,{arena_keys:quality.keys,arena_marks:quality.marks});
  return response({...previous,...result,review,quality,day,slot,competition,bonus,seconds,journeyStep:sealed.j||0,journeyFrom:sealed.f||sealed.j||0,token:await createCustomToken(profile,account,Math.floor(now/1000),proof)},200,origin);
 }catch(error){return response({error:error instanceof RequestError?error.message:'QUIZ_UNAVAILABLE'},error instanceof RequestError?error.status:503,origin);}
}

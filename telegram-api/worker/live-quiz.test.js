import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
import {openQuiz} from './quiz.js';

const project='talapker-mini-20261028';
const uid='tg_'+'a'.repeat(32);
const code='ABCD2345';
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const pem='-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await crypto.subtle.exportKey('pkcs8',key.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----';
const env={FIREBASE_SIGNER_JSON:JSON.stringify({project_id:project,client_email:'fixture@'+project+'.iam.gserviceaccount.com',private_key:pem})};
const idToken='e30.'+Buffer.from(JSON.stringify({user_id:uid,aud:project,telegram:true,telegram_id:'1'})).toString('base64url')+'.fixture';
const textValue=value=>({stringValue:value});
async function call(action,{seal,openedAgo=32000,host=uid,phase=action==='open'?'lobby':'question',legacy,cutoff}={}){
 const previous=globalThis.fetch;
 globalThis.fetch=async (url,init)=>{
  const path=String(url);
  if(path==='https://talapker-telegram-api.jorahamyaibella1.chatgpt.site/api/live-quiz'){
   assert.deepEqual(JSON.parse(init.body),{idToken,code,action:'reveal'});
   return legacy();
  }
  if(path.includes('accounts:lookup'))return Response.json({users:[{localId:uid}]});
  if(path.endsWith('/rounds/0'))return Response.json({fields:{
   seal:textValue(seal),openedAt:{timestampValue:new Date(Date.now()-openedAgo).toISOString()}
  }});
  assert.ok(path.endsWith('/liveRooms/'+code));
  return Response.json({fields:{hostUid:textValue(host),phase:textValue(phase),index:{integerValue:action==='open'?'-1':'0'},createdAt:{timestampValue:new Date(Date.now()-60000).toISOString()}}});
 };
 try{
  const result=await worker.fetch(new Request('https://fixture.invalid/api/live-quiz',{method:'POST',body:JSON.stringify({idToken,code,action})}),{...env,LEGACY_QUIZ_FALLBACK_UNTIL:cutoff});
  return {status:result.status,data:await result.json()};
 }finally{globalThis.fetch=previous;}
}
test('live questions keep answers sealed until a host reveals after 30 seconds',async()=>{
 const open=await call('open');
 assert.equal(open.status,200);
 assert.equal(open.data.index,0);
 assert.equal(open.data.options.length,4);
 assert.equal(open.data.correct,undefined);
 const openClaims=JSON.parse(Buffer.from(open.data.token.split('.')[1],'base64url')).claims;
 assert.deepEqual(openClaims.live_options,open.data.options);
 assert.equal(openClaims.live_correct,undefined);
 assert.equal((await call('reveal',{seal:open.data.seal,openedAgo:1000})).data.error,'LIVE_TIME_REMAINING');
 const reveal=await call('reveal',{seal:open.data.seal});
 assert.equal(reveal.status,200);
 assert.equal(reveal.data.correct,(await openQuiz(pem,'live:'+code+':'+uid+':0',open.data.seal)).correct);
 assert.equal((await call('open',{host:'somebody-else'})).data.error,'LIVE_HOST_ONLY');
});
test('an old signed live round can finish through the original server during cutover',async()=>{
 let requests=0;
 const legacy=()=>{requests++;return Response.json({index:0,correct:'A',token:'old-server-result'});};
 const options={seal:'previously-encrypted',legacy,cutoff:Date.now()+60000};
 assert.equal((await call('reveal',{...options,openedAgo:1000})).data.error,'LIVE_TIME_REMAINING');
 assert.equal((await call('reveal',{...options,host:'somebody-else'})).data.error,'LIVE_HOST_ONLY');
 assert.equal((await call('reveal',options)).data.token,'old-server-result');
 assert.equal((await call('reveal',{...options,cutoff:Date.now()-1})).status,503);
 assert.equal(requests,1);
});

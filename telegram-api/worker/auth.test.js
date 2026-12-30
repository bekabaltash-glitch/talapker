import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{verifyTelegram,createCustomToken} from './index.js';
const pair=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
const raw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
const publicKeyHex=Buffer.from(raw).toString('hex'),botId='9166719804',now=1800000000;
async function payload(changes={}){
  const p=new URLSearchParams({auth_date:String(now),query_id:'test-query',user:JSON.stringify({id:123456789,first_name:'Талапкер',username:'test_user'}),start_param:'ref_tg_'+ 'a'.repeat(32),...changes});
  const text=`${botId}:WebAppData\n`+[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
  p.set('signature',Buffer.from(await crypto.subtle.sign('Ed25519',pair.privateKey,new TextEncoder().encode(text))).toString('base64url'));
  p.set('hash','ignored-because-signature-authenticates-fields');return p.toString();
}
const options={botId,now,publicKeyHex};
const expectedUid='tg_'+Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${botId}:123456789`))).toString('hex').slice(0,32);
const inviter='tg_'+ 'a'.repeat(32);
test('signed Telegram user and referral are verified without email or bot token',async()=>{
  const profile=await verifyTelegram(await payload(),options);
  assert.deepEqual(profile,{uid:expectedUid,id:'123456789',firstName:'Талапкер',username:'test_user',inviter});
});
test('five-question invites only attribute valid, current referrals to other accounts',async()=>{
 const day=Math.floor((now+18000)/86400);
 for(const [start_param,expected] of [
  [`five1_${day}_0_${inviter}`,inviter],
  [`five1_${day-6}_5_${inviter}`,inviter],
  [`five1_${day-7}_4_${inviter}`,''],
  [`five1_${day+1}_2_${inviter}`,''],
  [`five1_${day}_6_${inviter}`,''],
  [`five1_${day}_1_${expectedUid}`,''],
  [`five1_${day}_3`,'']
 ])assert.equal((await verifyTelegram(await payload({start_param}),options)).inviter,expected);
});
test('tampered Telegram identity is rejected',async()=>{
  const data=new URLSearchParams(await payload());data.set('user',JSON.stringify({id:999,first_name:'Forged'}));
  await assert.rejects(verifyTelegram(data.toString(),options),/INVALID_SIGNATURE/);
});
test('a signature for a different bot is rejected',async()=>{await assert.rejects(verifyTelegram(await payload(),{...options,botId:'11111111'}),/INVALID_SIGNATURE/);});
test('outdated and future login payloads are rejected',async()=>{
  await assert.rejects(verifyTelegram(await payload({auth_date:String(now-86401)}),options),/EXPIRED/);
  await assert.rejects(verifyTelegram(await payload({auth_date:String(now+61)}),options),/EXPIRED/);
});
test('duplicate fields and malformed signatures are rejected',async()=>{
  await assert.rejects(verifyTelegram((await payload())+'&auth_date='+now,options),/DUPLICATE/);
  const p=new URLSearchParams(await payload());p.set('signature','invalid');await assert.rejects(verifyTelegram(p.toString(),options),/INVALID_SIGNATURE/);
});
test('self referrals are removed and invalid user IDs are rejected',async()=>{
  assert.equal((await verifyTelegram(await payload({start_param:'ref_'+expectedUid}),options)).inviter,'');
  await assert.rejects(verifyTelegram(await payload({user:JSON.stringify({id:-1})}),options),/INVALID_USER/);
  await assert.rejects(verifyTelegram(await payload({user:JSON.stringify({id:123,is_bot:true})}),options),/INVALID_USER/);
});
test('a private signing key creates a project-bound, short-lived Firebase identity',async()=>{
  const rsa=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const key=Buffer.from(await crypto.subtle.exportKey('pkcs8',rsa.privateKey)).toString('base64');
  const account={project_id:'talapker-mini-20261028',client_email:'telegram-signin@talapker-mini-20261028.iam.gserviceaccount.com',private_key:`-----BEGIN PRIVATE KEY-----\n${key}\n-----END PRIVATE KEY-----`};
  const profile=await verifyTelegram(await payload(),options),token=await createCustomToken(profile,account,now),[h,b,s]=token.split('.');
  const body=JSON.parse(Buffer.from(b,'base64url'));
  assert.equal(body.uid,expectedUid);assert.equal(body.exp-body.iat,300);assert.equal(body.claims.telegram,true);assert.equal(body.claims.telegram_referrer,inviter);assert.equal(body.claims.email,undefined);
  assert.equal(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',rsa.publicKey,Buffer.from(s,'base64url'),new TextEncoder().encode(`${h}.${b}`)),true);
  await assert.rejects(createCustomToken(profile,{...account,project_id:'other-project'}),/UNAVAILABLE/);
});
test('public HTTP endpoint rejects untrusted origins and unsigned requests',async()=>{
  assert.equal((await worker.fetch(new Request('https://api.test/api/telegram',{method:'POST',headers:{Origin:'https://attacker.test'},body:'{}'}),{})).status,403);
  const response=await worker.fetch(new Request('https://api.test/api/telegram',{method:'POST',body:JSON.stringify({initData:'user=forged'})}),{});
  assert.equal(response.status,401);assert.equal(response.headers.get('cache-control'),'no-store');
});
test('oversized and invalid JSON bodies cannot reach signing',async()=>{
  assert.equal((await worker.fetch(new Request('https://api.test/api/telegram',{method:'POST',body:'x'.repeat(17000)}),{})).status,413);
  assert.equal((await worker.fetch(new Request('https://api.test/api/telegram',{method:'POST',body:'not-json'}),{})).status,400);
});
test('the signing credential is never exposed by health checks',async()=>{
  const response=await worker.fetch(new Request('https://api.test/health'),{FIREBASE_SIGNER_JSON:'private-value'});
  const body=await response.text();assert.doesNotMatch(body,/private-value/);assert.equal(JSON.parse(body).ready,true);
});

test('retired game endpoint is closed even with the legacy binding present',async()=>{
 const env={MAFIA:{get(){assert.fail('No access to old game storage');}}};
 const health=await worker.fetch(new Request('https://api.test/health'),env);
 const status=await health.json();
 assert.equal(status.mafia,false);
 assert.equal(status.liveQuiz,true);
 for(const action of ['create','join','sync']){
  const res=await worker.fetch(new Request('https://api.test/api/mafia',{method:'POST',body:JSON.stringify({action})}),env);
  assert.equal(res.status,410);
  assert.equal((await res.json()).error,'GAME_RETIRED');
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {subscriptionExpiry,subscriptionEntitlement} from './subscription.js';
import {subscriptionEntitlement as browserEntitlement} from '../../miniapp/subscription.js';
import worker from './index.js';
const project='talapker-mini-20261028',uid='tg_'+'a'.repeat(32),day=86400000;
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const env={FIREBASE_SIGNER_JSON:JSON.stringify({project_id:project,client_email:'fixture@'+project+'.iam.gserviceaccount.com',private_key:'-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await crypto.subtle.exportKey('pkcs8',key.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----'})};
const idToken='e30.'+Buffer.from(JSON.stringify({user_id:uid,aud:project,telegram:true,telegram_id:'123',telegram_first_name:'Fixture'})).toString('base64url')+'.fixture';
const purchase=(id,at,amount=2990)=>({name:'members/'+uid+'/purchases/'+id,fields:{quantity:{integerValue:'0'},amountKzt:{integerValue:String(amount)},createdAt:{timestampValue:new Date(at).toISOString()}}});
async function request(options={}){const original=fetch;let reads=0,pages=0;const at=Date.now()-(options.expired?31*day:1000);globalThis.fetch=async(url,init)=>{if(String(url).includes('accounts:lookup'))return new Response(JSON.stringify({users:[{localId:uid}]}),{status:options.badLogin?400:200});reads++;assert.equal(init.headers.Authorization,'Bearer '+idToken);if(options.unavailable)return new Response('{}',{status:503});if(String(url).endsWith('/subscriptionBonuses/referralPlus')){assert.ok(String(url).includes('/members/'+uid+'/'));return options.referral?Response.json({fields:{createdAt:{timestampValue:new Date(at).toISOString()}}}):new Response('{}',{status:404});}if(String(url).includes('/subscriptionGrants?')){assert.ok(String(url).includes('/members/'+uid+'/'));return Response.json({documents:options.manual?[{name:'members/'+uid+'/subscriptionGrants/00000000-0000-4000-8000-000000000001',fields:{tier:{stringValue:'pro'},days:{integerValue:'7'},createdAt:{timestampValue:new Date(at).toISOString()}}}]:[]});}if(String(url).includes(':runQuery')){const q=JSON.parse(init.body);assert.equal(q.structuredQuery.where.fieldFilter.value.stringValue,uid);return new Response(JSON.stringify(options.coin?[{document:{name:'coinExchanges/11111111-1111-4111-8111-111111111111',fields:{kind:{stringValue:'review7'},status:{stringValue:'fulfilled'},cost:{integerValue:String(options.coinCost??250)},createdAt:{timestampValue:new Date(at).toISOString()}}}}]:[]));}pages++;if(options.paginated&&pages===1)return new Response(JSON.stringify({documents:[purchase('TP-ABCDEFGH',at)],nextPageToken:'next safe token'}));return new Response(JSON.stringify({documents:options.none||options.coin?[]:[purchase(options.paginated?'TP-BCDEFGHJ':'TP-ABCDEFGH',at,options.pro?4900:2990)]}));};try{const r=await worker.fetch(new Request('https://fixture.invalid/api/subscription-access',{method:'POST',headers:{Origin:'https://'+project+'.web.app','Content-Type':'application/json'},body:JSON.stringify({idToken,expiresAt:Date.now()+999*day})}),env);return {status:r.status,body:await r.json(),at,reads,pages};}finally{globalThis.fetch=original;}}
test('stacked subscription terms preserve early renewals, gaps and coin review periods',()=>{const at=1700000000000,p=(id,when)=>({id,quantity:0,amountKzt:3000,at:when}),coin={id:'11111111-1111-4111-8111-111111111111',kind:'review7',status:'fulfilled',cost:250,at};assert.equal(subscriptionExpiry([p('TP-ABCDEFGH',at),p('TP-BCDEFGHJ',at+day)],[],at+2*day),at+60*day);assert.equal(subscriptionExpiry([p('TP-ABCDEFGH',at)], [coin],at+day),at+37*day);assert.equal(subscriptionExpiry([{...p('TP-ABCDEFGH',at),amountKzt:1}],[],at+day),0);assert.equal(subscriptionExpiry([], [{...coin,status:'requested'}],at+day),0);});
test('subscription access signs only server-verified expiry, identity and today without granting database roles',async()=>{const r=await request();assert.equal(r.status,200);assert.equal(r.body.expiresAt,r.at+30*day);assert.equal(r.body.dailyLimit,5);const parts=r.body.token.split('.'),t=JSON.parse(Buffer.from(parts[1],'base64url'));assert.equal(t.uid,uid);assert.equal(t.claims.plan_until,r.at+30*day);assert.equal(t.claims.plan_day,r.body.day);assert.equal(t.claims.plan_tier,'plus');assert.equal(t.claims.plan_limit,5);assert.equal(t.claims.admin,undefined);assert.ok(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key.publicKey,Buffer.from(parts[2],'base64url'),new TextEncoder().encode(parts[0]+'.'+parts[1])));});
test('all purchase pages and fulfilled seven-day subscriptions contribute to entitlement',async()=>{const p=await request({paginated:true});assert.equal(p.status,200);assert.equal(p.pages,2);assert.equal(p.body.expiresAt,p.at+60*day);for(const coinCost of [210,250]){const c=await request({coin:true,coinCost});assert.equal(c.body.expiresAt,c.at+7*day);}});
test('expired, missing, unverified and unavailable subscriptions never issue plan claims',async()=>{for(const o of [{expired:true},{none:true}]){const r=await request(o);assert.equal(r.body.error,'SUBSCRIPTION_INACTIVE');assert.equal(r.body.token,undefined);}const bad=await request({badLogin:true});assert.equal(bad.status,401);assert.equal(bad.reads,0);const down=await request({unavailable:true});assert.equal(down.status,503);assert.equal(down.body.token,undefined);});

test('Pro starts on upgrade, preserves unused Plus and expires before the resumed Plus term',()=>{
 const at=1700000000000;
 const purchases=[
  {id:'TP-ABCDEFGH',quantity:0,amountKzt:3000,at},
  {id:'TP-BCDEFGHJ',quantity:0,amountKzt:4900,at:at+10*day}
 ];
 const upgraded={tier:'pro',dailyLimit:10,expiresAt:at+60*day,tierExpiresAt:at+40*day};
 assert.deepEqual(subscriptionEntitlement(purchases,[],at+10*day),upgraded);
 assert.deepEqual(browserEntitlement(purchases,[],at+10*day),upgraded);
 const resumed={tier:'plus',dailyLimit:5,expiresAt:at+60*day,tierExpiresAt:at+60*day};
 assert.deepEqual(subscriptionEntitlement(purchases,[],at+40*day),resumed);
 assert.deepEqual(browserEntitlement(purchases,[],at+40*day),resumed);
});
test('Pro signs ten slots only through the end of the Pro period',async()=>{
 const r=await request({paginated:true,pro:true});
 assert.equal(r.status,200);
 assert.equal(r.body.tier,'pro');
 assert.equal(r.body.dailyLimit,10);
 assert.equal(r.body.expiresAt,r.at+60*day);
 const {claims}=JSON.parse(Buffer.from(r.body.token.split('.')[1],'base64url'));
 assert.equal(claims.plan_limit,10);
 assert.equal(claims.plan_tier,'pro');
 assert.equal(claims.plan_until,r.at+30*day);
});

test('a referral-only account receives an attested 30-day Plus term, which expires naturally',async()=>{
 const r=await request({none:true,referral:true});
 assert.equal(r.status,200);
 assert.equal(r.body.tier,'plus');
 assert.equal(r.body.dailyLimit,5);
 assert.equal(r.body.expiresAt,r.at+30*day);
 const {claims}=JSON.parse(Buffer.from(r.body.token.split('.')[1],'base64url'));
 assert.equal(claims.plan_until,r.at+30*day);
 assert.equal(claims.plan_tier,'plus');
 const expired=await request({none:true,referral:true,expired:true});
 assert.equal(expired.body.error,'SUBSCRIPTION_INACTIVE');
});

test('the referral month extends Plus and waits until Pro ends on client and server',()=>{
 const at=1700000000000,grantAt=at+3*day,plus={id:'TP-ABCDEFGH',quantity:0,amountKzt:3000,at};
 const pro={...plus,amountKzt:4900};
 for(const entitlement of [subscriptionEntitlement,browserEntitlement]){
  assert.equal(entitlement([plus],[],grantAt,grantAt).expiresAt,at+60*day);
  assert.deepEqual(entitlement([pro],[],grantAt,grantAt),{tier:'pro',expiresAt:at+60*day,
   tierExpiresAt:at+30*day,dailyLimit:10});
  assert.equal(entitlement([pro],[],at+31*day,grantAt).tier,'plus');
  assert.equal(entitlement([],[],at,grantAt).tier,null);
 }
});

test('a manual grant issues game and test claims without a paid purchase record',async()=>{
 const result=await request({none:true,manual:true});
 assert.equal(result.status,200);
 assert.equal(result.body.tier,'pro');
 assert.equal(result.body.tierExpiresAt,result.at+7*day);
 const {claims}=JSON.parse(Buffer.from(result.body.token.split('.')[1],'base64url'));
 assert.equal(claims.plan_limit,10);
 assert.equal(claims.plan_tier,'pro');
 const expired=await request({none:true,manual:true,expired:true});
 assert.equal(expired.body.error,'SUBSCRIPTION_INACTIVE');
});

test('manual grants stack once with paid time, pause Plus, and ignore invalid grant records',()=>{
 const at=1700000000000;
 const plus={id:'TP-ABCDEFGH',quantity:0,amountKzt:3000,at};
 const grant={id:'11111111-1111-4111-8111-111111111111',tier:'pro',days:7,at:at+day};
 const invalid={id:'22222222-2222-4222-8222-222222222222',tier:'plus',days:91,at:at+day};
 for(const entitlement of [subscriptionEntitlement,browserEntitlement]){
  const active=entitlement([plus],[],at+day,0,[grant,grant,invalid]);
  assert.deepEqual(active,{tier:'pro',dailyLimit:10,tierExpiresAt:at+8*day,expiresAt:at+37*day});
  assert.equal(entitlement([plus],[],at+8*day,0,[grant]).tier,'plus');
 }
});

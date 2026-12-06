import test from 'node:test';
import assert from 'node:assert/strict';
import {adminLoginEndpoint} from './admin-login.js';
import worker from './index.js';

const origin='https://console.example',env={ADMIN_WEB_ORIGIN:origin,TELEGRAM_LOGIN_CLIENT_SECRET:'fixture',FIREBASE_SIGNER_JSON:'{"project_id":"test"}'};
const api='https://api.example/api/admin-login';
const request=(method,body)=>new Request(api,{method,headers:{origin},body:body&&JSON.stringify(body)});
test('admin login only accepts its configured origin and never serves the secret',async()=>{
 assert.equal((await worker.fetch(new Request(api,{headers:{origin:'https://other.example'}}),env)).status,403);
 assert.deepEqual(await (await worker.fetch(request('GET'),env)).json(),{clientId:'9166719804',redirectUri:origin+'/'});
 assert.equal((await worker.fetch(request('POST',{}),env)).status,400);
});
test('only a signed, current Telegram admin identity with the matching audience and nonce gets a Firebase token',async t=>{
 const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',keys.publicKey),kid:'test'};
 const now=Math.floor(Date.now()/1000),nonce=crypto.randomUUID(),id=1234;
 const good={iss:'https://oauth.telegram.org',aud:'9166719804',id,nonce,iat:now,exp:now+90};
 const adminUid='tg_'+Buffer.from(await crypto.subtle.digest('SHA-256',Buffer.from('9166719804:'+id))).toString('hex').slice(0,32);
 let claims=good,badSignature=false,issued=0;
 t.mock.method(globalThis,'fetch',async url=>{
  if(url.endsWith('/jwks.json'))return Response.json({keys:[jwk]});
  const b64=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
  const text=b64({alg:'RS256',kid:'test'})+'.'+b64(claims);
  const sig=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,Buffer.from(text)));
  if(badSignature)sig[0]^=1;
  return Response.json({id_token:text+'.'+sig.toString('base64url')});
 });
 const check=()=>adminLoginEndpoint(request('POST',{code:'sample',verifier:'a'.repeat(43),nonce}),env,{project:'test',adminUid,bodyJson:r=>r.json(),createCustomToken:async()=>{issued++;return 'fixture-token';}});
 assert.equal((await check()).status,200);
 for(const change of [{aud:'other'},{nonce:'wrong'},{exp:now-1},{iss:'wrong'}]){claims={...good,...change};assert.equal((await check()).status,401);}
 claims={...good,id:987};assert.equal((await check()).status,403);
 claims=good;badSignature=true;assert.equal((await check()).status,401);
 assert.equal(issued,1);
});

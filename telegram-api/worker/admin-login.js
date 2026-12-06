// Only the configured admin website can exchange its own Telegram authorization code.
export async function adminLoginEndpoint(request,env,{bodyJson,createCustomToken,adminUid,project}){
 const origin=request.headers.get('Origin');
 const allowed=origin && origin===env.ADMIN_WEB_ORIGIN && origin.startsWith('https://');
 const headers={'Cache-Control':'no-store','Vary':'Origin'};
 if(allowed)Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});
 const reply=(status,body)=>Response.json(body,{status,headers});
 if(!allowed)return reply(403,{error:'ORIGIN_NOT_ALLOWED'});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 const clientId=String(env.TELEGRAM_LOGIN_CLIENT_ID||env.TELEGRAM_BOT_ID||'9166719804'),redirectUri=origin+'/';
 if(!env.TELEGRAM_LOGIN_CLIENT_SECRET||!env.FIREBASE_SIGNER_JSON)return reply(503,{error:'LOGIN_UNAVAILABLE'});
 if(request.method==='GET')return reply(200,{clientId,redirectUri});
 if(request.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
 try{
  const {code,verifier,nonce}=await bodyJson(request);
  if(typeof code!=='string'||!code||code.length>2048||!/^[-\w]{43}$/.test(verifier)||!/^[-\da-f]{36}$/.test(nonce))return reply(400,{error:'INVALID_REQUEST'});
  const tokenResponse=await fetch('https://oauth.telegram.org/token',{method:'POST',headers:{Authorization:'Basic '+btoa(clientId+':'+env.TELEGRAM_LOGIN_CLIENT_SECRET)},body:new URLSearchParams({grant_type:'authorization_code',client_id:clientId,redirect_uri:redirectUri,code,code_verifier:verifier}),signal:AbortSignal.timeout(10000)});
  if(!tokenResponse.ok)return reply(401,{error:'INVALID_LOGIN'});
  const {id_token}=await tokenResponse.json();
  const parts=id_token.split('.');
  if(parts.length!==3)throw Error();
  const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const json=s=>JSON.parse(new TextDecoder().decode(decode(s)));
  const head=json(parts[0]),claims=json(parts[1]),now=Math.floor(Date.now()/1000);
  if(head.alg!=='RS256'||claims.iss!=='https://oauth.telegram.org'||claims.aud!==clientId||claims.nonce!==nonce||!Number.isSafeInteger(claims.exp)||claims.exp<=now||!Number.isSafeInteger(claims.iat)||claims.iat>now+60||now-claims.iat>600||!Number.isSafeInteger(claims.id)||claims.id<=0)throw Error();
  const keys=await fetch('https://oauth.telegram.org/.well-known/jwks.json',{signal:AbortSignal.timeout(10000)});
  if(!keys.ok)throw Error();
  const jwk=(await keys.json()).keys.find(k=>k.kid===head.kid&&k.kty==='RSA');
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const bytes=new TextEncoder();
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),bytes.encode(parts[0]+'.'+parts[1])))throw Error();
  const digest=await crypto.subtle.digest('SHA-256',bytes.encode((env.TELEGRAM_BOT_ID||'9166719804')+':'+claims.id));
  const uid='tg_'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
  if(uid!==adminUid)return reply(403,{error:'ADMIN_ONLY'});
  const signer=JSON.parse(env.FIREBASE_SIGNER_JSON);
  if(signer.project_id!==project)return reply(503,{error:'LOGIN_UNAVAILABLE'});
  const token=await createCustomToken({uid,id:String(claims.id),firstName:'Әкімші',username:'',inviter:''},signer);
  return reply(200,{token});
 }catch{return reply(401,{error:'INVALID_LOGIN'});}
}

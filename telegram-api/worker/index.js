const TELEGRAM_PUBLIC_KEY='e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const PROJECT='talapker-mini-20261028';
const ALLOWED_ORIGINS=new Set([`https://${PROJECT}.web.app`,`https://${PROJECT}.firebaseapp.com`]);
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
  const identityHash=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(`${botId}:${user.id}`)));
  const uid='tg_'+Array.from(identityHash,b=>b.toString(16).padStart(2,'0')).join('').slice(0,32),ref=params.get('start_param')||'';
  const inviter=/^ref_tg_[a-f0-9]{32}$/.test(ref)?ref.slice(4):'';
  return {uid,id:String(user.id),firstName:String(user.first_name||'Талапкер').slice(0,80),username:String(user.username||'').slice(0,40),inviter:inviter===uid?'':inviter};
}
export async function createCustomToken(profile,serviceAccount,now=Math.floor(Date.now()/1000)){
  if(serviceAccount.project_id!==PROJECT||!serviceAccount.client_email?.endsWith(`@${PROJECT}.iam.gserviceaccount.com`)||!serviceAccount.private_key)throw new RequestError('AUTH_SERVICE_UNAVAILABLE',503);
  const claims={telegram:true,telegram_id:profile.id,telegram_first_name:profile.firstName,telegram_username:profile.username,telegram_referrer:profile.inviter};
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
export default{
  async fetch(request,env){
    const origin=request.headers.get('origin'),path=new URL(request.url).pathname;
    if(origin&&!ALLOWED_ORIGINS.has(origin))return response({error:'ORIGIN_NOT_ALLOWED'},403,null);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin||`https://${PROJECT}.web.app`,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}});
    if((path==='/'||path==='/health')&&request.method==='GET')return response({service:'TALAPKER Telegram sign-in',ready:!!env.FIREBASE_SIGNER_JSON,botId:env.TELEGRAM_BOT_ID||'9166719804'},200,origin);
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

import http from 'node:http';
import {randomBytes,scrypt,timingSafeEqual,sign} from 'node:crypto';
import {promisify} from 'node:util';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const derive=promisify(scrypt);
const credentials=JSON.parse(await readFile(new URL('../.appdata/admin-access/accounts.json',import.meta.url),'utf8'));
const port=Number(process.env.PORT||8796);
const origin=process.env.ADMIN_PUBLIC_ORIGIN||'http://127.0.0.1:'+port;
const secure=new URL(origin).protocol==='https:';
if(!secure&&origin!=='http://127.0.0.1:'+port)throw Error('ADMIN_PUBLIC_ORIGIN must use HTTPS');
const signer=process.env.FIREBASE_SIGNER_JSON?JSON.parse(process.env.FIREBASE_SIGNER_JSON):null;
if(signer&&signer.project_id!=='talapker-mini-20261028')throw Error('Unexpected Firebase project');
const sessions=new Map(),attempts=new Map();
const ttl=4*3600,cookie=secure?'__Host-talapker_admin':'talapker_admin';
const dist=new URL('dist/',import.meta.url);
function prune(map,time){for(const [key,item] of map)if(item.end<=time)map.delete(key);}
setInterval(()=>{prune(sessions,Date.now());prune(attempts,Date.now());},60000).unref();
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(value));}
function setCookie(res,token,age){res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':''));}
const jwtPart=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function firebaseTicket(session){
  const iat=Math.floor(Date.now()/1000);
  const body={iss:signer.client_email,sub:signer.client_email,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat,exp:Math.min(iat+120,Math.floor(session.end/1000)),uid:'admin_'+session.login,
    claims:{console_admin:true,console_until:Math.floor(session.end/1000)}};
  const text=jwtPart({alg:'RS256',typ:'JWT'})+'.'+jwtPart(body);
  return text+'.'+sign('RSA-SHA256',Buffer.from(text),signer.private_key).toString('base64url');
}
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
  try{
    if(req.headers.host!==new URL(origin).host)return json(res,403,{});
    const path=new URL(req.url,origin).pathname;
    const token=req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
    const found=sessions.get(token),session=found?.end>Date.now()?found:null;
    if(req.method==='POST'&&req.headers.origin!==origin)return json(res,403,{});
    if(path==='/auth/login'&&req.method==='POST'){
      if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{});
      let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>2048)return json(res,413,{});}
      let fields;try{fields=JSON.parse(body);}catch{return json(res,400,{});}
      const {login,password}=fields||{};
      if(typeof login!=='string'||typeof password!=='string'||password.length>256)return json(res,400,{});
      const address=req.socket.remoteAddress,now=Date.now();
      let limit=attempts.get(address);
      if(!limit||limit.end<=now){limit={count:0,end:now+60000};attempts.set(address,limit);}
      if(limit.count>=10){res.setHeader('Retry-After','60');return json(res,429,{});}
      limit.count++;
      const account=credentials.find(u=>u.login===login),record=account||credentials[0];
      const hash=await derive(password,record.salt,64);
      if(!timingSafeEqual(hash,Buffer.from(record.hash,'hex'))||!account)return json(res,401,{});
      limit.count--;sessions.delete(token);
      const key=randomBytes(32).toString('hex');
      sessions.set(key,{login:account.login,end:Date.now()+ttl*1000});setCookie(res,key,ttl);
      return json(res,200,{login:account.login,live:!!signer});
    }
    if(path==='/auth/logout'&&req.method==='POST'){sessions.delete(token);setCookie(res,'',0);return json(res,200,{});}
    if(path==='/auth/session'&&req.method==='GET')return session?json(res,200,{login:session.login,live:!!signer,end:session.end}):json(res,401,{});
    if(path==='/auth/firebase'&&req.method==='POST'){
      if(!session)return json(res,401,{});
      return signer?json(res,200,{token:firebaseTicket(session)}):json(res,503,{});
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{});
    const publicFiles=['/','/index.html','/admin.css','/entry.js','/runtime.js'];
    if(!publicFiles.includes(path)&&!session)return json(res,401,{});
    if(!publicFiles.includes(path)&&!/^\/(?:shared\/)?[a-z][a-z0-9-]*\.js$/.test(path))return json(res,404,{});
    const file=path==='/'?'index.html':path.slice(1);
    let data;try{data=await readFile(new URL(file,dist));}catch{return json(res,404,{});}
    res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[extname(file)]+';charset=utf-8'});
    res.end(req.method==='HEAD'?undefined:data);
  }catch{json(res,500,{});}
});
server.listen(port,'127.0.0.1',()=>console.log('TALAPKER admin: '+origin));

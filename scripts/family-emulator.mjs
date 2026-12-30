// Run from repository root with the same local demo emulator as city-emulator.mjs.
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,serverTimestamp,setLogLevel} from 'firebase/firestore';
import {createMockUserToken} from '@firebase/util';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {familyEndpoint,runFamilyCron}=await import(path.resolve('telegram-api/worker/family.js'));
const {telegramAccountId}=await import(path.resolve('telegram-api/worker/support-reply.js'));
setLogLevel('silent');
const project='demo-talapker',port=18274,host='127.0.0.1';
const emulator=await initializeTestEnvironment({projectId:project,firestore:{host,port,rules:fs.readFileSync('miniapp/firestore.rules','utf8')}});
const realFetch=globalThis.fetch;
try{
 await emulator.clearFirestore();
 const bot='9166719804',env={FIREBASE_SIGNER_JSON:'{}',TELEGRAM_BOT_ID:bot,PARENT_BOT_TOKEN:'demo'};
 const make=async id=>({id,uid:await telegramAccountId(bot,id),firstName:'Есім '+id,username:'demo'+id});
 const child=await make('12'),parent=await make('34'),other=await make('56');
 const db=emulator.authenticatedContext(child.uid,{telegram:true}).firestore();
 const viewer=emulator.authenticatedContext(parent.uid,{telegram:true}).firestore();
 const now=Date.now(),plan='members/'+child.uid+'/preferences/studyPlan',link='familyLinks/'+child.uid;
 const payload=JSON.stringify({rows:[{id:'one',mode:'full',maximum:140,score:118,completedAt:now,subjects:[{subject:'history',maximum:20,score:15}],answers:'secret'}]});
 await setDoc(doc(db,plan),{payload,updatedAt:serverTimestamp()});
 await assertFails(getDoc(doc(viewer,plan)));
 await assertFails(setDoc(doc(db,link),{parent:parent.uid}));
 const sent=[];
 globalThis.fetch=async(url,opts)=>{
  if(url.startsWith('https://identitytoolkit.googleapis.com/'))return Response.json({idToken:JSON.parse(opts.body).token});
  if(url.startsWith('https://api.telegram.org/botdemo/')){sent.push(JSON.parse(opts.body));return Response.json({ok:true});}
  assert.ok(url.startsWith('https://firestore.googleapis.com/v1/projects/demo-talapker/'));
  const res=await realFetch(url.replace('https://firestore.googleapis.com','http://'+host+':'+port),opts);
  if(!res.ok&&res.status!==404)console.log(res.status,(await res.clone().text()).slice(0,300));
  return res;
 };
 const services={project,webKey:'demo',sign:async({uid},account,t,claims)=>createMockUserToken({sub:uid,...claims},project),
  bodyJson:async req=>req.body,verify:async profile=>profile,response:(data,status)=>({status,...data})};
 const api=(me,action='status',params={})=>familyEndpoint({method:'POST',body:{initData:me,action,...params}},env,services);
 assert.equal((await api(child,'invite')).status,200);
 const {code}=(await api(child)).mine;
 await assertFails(getDoc(doc(viewer,'familyInvites/'+code)));
 assert.equal((await api(parent,'request',{code,weekly:true,consent:true})).ok,true);
 assert.equal((await api(other,'request',{code,consent:true})).status,409);
 const pending=(await api(parent)).children[0];
 assert.equal(pending.state,'pending');assert.ok(!pending.current);
 const {version}=(await api(child)).mine;
 assert.equal((await api(child,'approve',{version,consent:true})).ok,true);
 const active=await api(parent);
 assert.equal(active.children[0].current.best,118);
 assert.ok(!JSON.stringify(active).includes('secret'));
 await assertFails(getDoc(doc(viewer,link)));
 await assertFails(getDoc(doc(viewer,plan)));
 assert.equal((await api(other,'leave',{child:child.uid})).status,409);
 const monday=Math.floor((now+18000000+3*86400000)/604800000)*604800000-3*86400000-18000000;
 const due=monday+604800000+9*3600000;
 await runFamilyCron(env,services,due-1);assert.equal(sent.length,0);
 await runFamilyCron(env,services,due);await runFamilyCron(env,services,due+60000);
 assert.equal(sent.length,1);assert.equal(sent[0].chat_id,parent.id);assert.match(sent[0].text,/118\/140/);
 assert.equal((await api(parent,'weekly',{child:child.uid,weekly:false})).status,200);
 await runFamilyCron(env,services,due+604800000);assert.equal(sent.length,1);
 assert.equal((await api(parent,'leave',{child:child.uid})).status,200);
 assert.deepEqual((await api(parent)).children,[]);
 assert.equal((await api(child)).mine,null);
 console.log('Family REST access, opt-in, report, scheduling, opt-out and disconnect passed');
}finally{globalThis.fetch=realFetch;await emulator.cleanup();}

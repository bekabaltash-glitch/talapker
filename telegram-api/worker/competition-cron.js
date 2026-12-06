import {settleCompetitionAwards} from '../../functions/competition-awards.js';

const awardTimestamp=Symbol('competition server timestamp');

export function competitionAwardDatabase(project,idToken){
 const root='projects/'+project+'/databases/(default)/documents';
 const headers={Authorization:'Bearer '+idToken,'Content-Type':'application/json'};
 const read=async (path,body)=>{
  const res=await fetch('https://firestore.googleapis.com/v1/'+root+path,{
   method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(12000)
  });
  if(!res.ok)throw Error('Competition Firestore '+path.split(':').at(-1)+' failed ('+res.status+').');
  return res.json();
 };
 const field=value=>typeof value==='number'?{integerValue:String(value)}:{stringValue:value};
 const snapshot=doc=>({
  id:doc?.name.split('/').at(-1),exists:!!doc,data:()=>doc&&Object.fromEntries(Object.entries(doc.fields).map(([name,value])=>[
   name,value.integerValue===undefined?value.stringValue:Number(value.integerValue)
  ]))
 });
 const collection=path=>({doc:id=>({path:path+'/'+id,collection:name=>collection(path+'/'+id+'/'+name)}),
  orderBy:(name,direction)=>({limit:limit=>({path,name,direction,limit})})});
 return {collection,async runTransaction(run){
  const {transaction}=await read(':beginTransaction',{});
  const writes=[];
  try{
   await run({
    async get(ref){
     if(!ref.limit){
      const [row]=await read(':batchGet',{transaction,documents:[root+'/'+ref.path]});
      return snapshot(row.found);
     }
     const parts=ref.path.split('/'),collectionId=parts.pop();
     const rows=await read('/'+parts.join('/')+':runQuery',{transaction,structuredQuery:{
      from:[{collectionId}],orderBy:[{field:{fieldPath:ref.name},direction:ref.direction==='desc'?'DESCENDING':'ASCENDING'}],limit:ref.limit
     }});
     return {docs:rows.filter(row=>row.document).map(row=>snapshot(row.document))};
    },
    set(ref,values){
     const fields={},updateTransforms=[];
     for(const [name,value] of Object.entries(values)){
      if(value===awardTimestamp)updateTransforms.push({fieldPath:name,setToServerValue:'REQUEST_TIME'});
      else fields[name]=field(value);
     }
     writes.push({update:{name:root+'/'+ref.path,fields},updateTransforms});
    }
   });
   if(writes.length)await read(':commit',{transaction,writes});
   else await read(':rollback',{transaction});
  }catch(error){await read(':rollback',{transaction}).catch(()=>{});throw error;}
 }};
}

export async function runCompetitionCron(env,{project,webKey,sign},now=Date.now()){
 const signer=JSON.parse(env.FIREBASE_SIGNER_JSON||'null');
 if(!signer)throw Error('Competition signer is unavailable.');
 const uid='talapker_competition_scheduler';
 const token=await sign({uid,id:'',firstName:'',username:'',inviter:''},signer,Math.floor(now/1000),{
  telegram:false,competition_scheduler:true,competition_scheduler_until:now+300000
 });
 const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key='+webKey,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,returnSecureToken:true}),signal:AbortSignal.timeout(12000)
 });
 if(!res.ok)throw Error('Competition scheduler authentication failed ('+res.status+').');
 const {idToken}=await res.json();
 if(typeof idToken!=='string'||!idToken)throw Error('Competition scheduler did not receive an authenticated session.');
 await settleCompetitionAwards(competitionAwardDatabase(project,idToken),()=>awardTimestamp,now);
}

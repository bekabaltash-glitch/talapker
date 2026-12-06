import {buildFullExam,buildPractice,COMBINATIONS,SUBJECTS,shuffle,scoreSession} from '../../miniapp/model.js';
import {assessmentPoints} from '../../miniapp/study-rewards.js';
import {PRIVATE_ASSESSMENT_BANK} from './private-assessment-bank.js';

export const ASSESSMENT_VERSION=1;
const duration={full:240*60000,subject:20*60000};
const assessmentEncoder=new TextEncoder();

export function assessmentSelection(mode,selection){
 if(typeof selection!=='string')return null;
 if(mode==='subject'&&Object.hasOwn(SUBJECTS,selection))return [selection];
 if(mode==='full')return COMBINATIONS.find(pair=>pair.join(',')===selection)||null;
 return null;
}

export async function assessmentForm(secret,uid,id,mode,selection){
 const selected=assessmentSelection(mode,selection);
 if(!selected)throw Error('INVALID_ASSESSMENT');
 const digest=new DataView(await crypto.subtle.digest('SHA-256',assessmentEncoder.encode(
  JSON.stringify(['reward-exam',ASSESSMENT_VERSION,secret,uid,id,mode,selection])
 )));
 let state=digest.getUint32(0);
 const random=()=>{
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  return state/4294967296;
 };
 const bank=subjects=>subjects.flatMap(subject=>PRIVATE_ASSESSMENT_BANK[subject].map(q=>({...q,subject})));
 const questions=mode==='full'
  ?buildFullExam(bank(['history','reading','mathLiteracy',...selected]),selected,random)
  :buildPractice(bank(selected).filter(q=>q.type==='singleChoice'),{count:10,random});
 if(questions.length!==(mode==='full'?120:10))throw Error('ASSESSMENT_NOT_READY');
 return questions.map((q,index)=>{
  const map=new Map(),options=shuffle(q.options,random).map((o,i)=>{
   const optionId='ABCDEF'[i];
   map.set(o.id,optionId);
   return {id:optionId,text:o.text};
  });
  return {...q,id:'q'+index,options,correctAnswers:q.correctAnswers.map(key=>map.get(key))};
 });
}

export function assessmentPrompts(form){
 return form.map(({correctAnswers,...prompt})=>prompt);
}

export function gradeAssessment(form,selection,mode,id,{began,ended},submitted){
 if(!Array.isArray(submitted)||submitted.length!==form.length)throw Error('INVALID_ASSESSMENT_ANSWERS');
 const answers={};
 for(const [index,question] of form.entries()){
  const raw=submitted[index];
  if(typeof raw!=='string'||!/^[A-F]{0,6}$/.test(raw))throw Error('INVALID_ASSESSMENT_ANSWERS');
  const selected=[...raw];
  if(new Set(selected).size!==selected.length||selected.some(key=>!question.options.some(o=>o.id===key)))throw Error('INVALID_ASSESSMENT_ANSWERS');
  answers[question.id]=selected;
 }
 const {questions,answers:gradedAnswers,...grade}=scoreSession({
  mode,id,questions:form,answers,scoringVersion:2,contentVersion:3,difficultyProfile:'reward',startedAt:began,endsAt:began+duration[mode]
 },ended);
 return {...grade,selection,baseCoins:assessmentPoints(mode,grade.score,grade.maximum)};
}

export async function assessmentEndpoint(request,env,origin,finish,services){
 const {bodyJson,response,RequestError,login,readMember,createCustomToken}=services;
 if(request.method!=='POST')return response({error:'METHOD_NOT_ALLOWED'},405,origin);
 try{
  const input=await bodyJson(request);
  const {idToken,id}=input;
  if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))throw new RequestError('INVALID_ASSESSMENT',422);
  const {profile,claims,account}=await login(idToken,env);
  const now=Date.now(),day=Math.floor((now+18000000)/86400000);
  const read=path=>readMember(profile.uid,idToken,path);
  const start=await read('rewardExamStarts/'+id);
  const pack={mode:start?.mode.stringValue??input.mode,selection:start?.selection.stringValue??input.selection};
  if(!assessmentSelection(pack.mode,pack.selection))throw new RequestError('INVALID_ASSESSMENT',422);
  if(start&&Number(start.version.integerValue)!==ASSESSMENT_VERSION)throw new RequestError('ASSESSMENT_VERSION_EXPIRED',409);
  if(!finish){
   const issuedAt=Number(start?.issuedAt.integerValue??now);
   const form=await assessmentForm(account.private_key,profile.uid,id,pack.mode,pack.selection);
   const token=start?null:await createCustomToken(profile,account,Math.floor(now/1000),{
    assessment_start:id,assessment_mode:pack.mode,assessment_selection:pack.selection,
    assessment_version:ASSESSMENT_VERSION,assessment_issued:issuedAt
   });
   return response({...pack,version:ASSESSMENT_VERSION,questions:assessmentPrompts(form),issuedAt,endsAt:issuedAt+duration[pack.mode],token},200,origin);
  }
  if(!start)throw new RequestError('ASSESSMENT_NOT_FOUND',404);
  const [submission,result]=await Promise.all([read('rewardExamAnswers/'+id),read('rewardExamResults/'+id)]);
  if(!submission)throw new RequestError('ASSESSMENT_ANSWERS_REQUIRED',409);
  const began=Number(start.issuedAt.integerValue),ended=Date.parse(submission.createdAt?.timestampValue);
  const minimum=pack.mode==='full'?120000:25000;
  if(!Number.isFinite(ended)||ended>now||ended<began+minimum||ended>began+duration[pack.mode]+60000||(!result&&now-ended>7*86400000))
   throw new RequestError(ended<began+minimum?'ASSESSMENT_TOO_FAST':'ASSESSMENT_EXPIRED',422);
  const form=await assessmentForm(account.private_key,profile.uid,id,pack.mode,pack.selection);
  const submitted=submission.answers?.arrayValue?.values?.map(v=>v.stringValue);
  const grade=gradeAssessment(form,pack.selection,pack.mode,id,{began,ended},submitted);
  if(result)return response({grade,coins:Number(result.coins.integerValue),existing:true},200,origin);
  const tier=claims.plan_day===day&&Number.isSafeInteger(claims.plan_until)&&claims.plan_until>now&&['plus','pro'].includes(claims.plan_tier)
   ?claims.plan_tier:'free';
  const token=await createCustomToken(profile,account,Math.floor(now/1000),{
   assessment_result:id,assessment_day:day,assessment_tier:tier,assessment_score:grade.score,
   assessment_max:grade.maximum,assessment_base:grade.baseCoins
  });
  return response({grade,day,tier,token},200,origin);
 }catch(error){
  const validation=['INVALID_ASSESSMENT','INVALID_ASSESSMENT_ANSWERS'].includes(error.message);
  const status=error instanceof RequestError?error.status:validation?422:503;
  return response({error:status===503?'ASSESSMENT_UNAVAILABLE':error.message},status,origin);
 }
}

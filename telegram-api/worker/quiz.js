import {generateArenaQuiz,generateCompetitionQuiz} from './quiz-tasks.js';
import {ARENA_DECK,ARENA_ITEMS} from './arena-deck.js';
import {ARENA_SUBJECTS,arenaSubject} from '../../miniapp/arena-journey.js';
const arenaRandom=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
export function makeQuiz(random=arenaRandom,level,step){return generateArenaQuiz(random,level,step);}
export function makeJourneyQuiz(step,random=arenaRandom){
 const [topic,items]=journeyRound(step);
 return issueArenaItems(items.map(item=>({topic,item})),index=>'a'+step+'-q'+index,random);
}
export function makeCompetitionQuiz(day,kind,random=arenaRandom){
 return generateCompetitionQuiz(day,kind,random);
}
function issueArenaItems(items,questionId,random){
 const answers=[];
 const questions=items.map(({item,topic},index)=>{
  const [text,choices,correct,,context,key]=ARENA_ITEMS[item];
  const shuffled=choices.map((choice,i)=>({text:choice,correct:i===correct}));
  for(let i=shuffled.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  const options=shuffled.map((choice,i)=>{
   const id='ABCD'[i];
   if(choice.correct)answers.push(id);
   return {id,text:choice.text};
  });
  return {id:questionId(index),key,text,topic,options,...(context?{context}:{})};
 });
 return {questions,answers};
}
function journeyRound(step){
 const subject=arenaSubject(step);
 if(!subject)throw new RangeError('Invalid Arena step');
 return ARENA_DECK[subject][Math.floor((step-1)/ARENA_SUBJECTS.length)];
}
export function journeyReview(step,questions,answers,verdicts){
 const [topic,items]=journeyRound(step);
 return questions.flatMap((q,index)=>{
  if(verdicts[index]||q.topic!==topic)return [];
  const [text,choices,correct,explanation,context]=ARENA_ITEMS[items[index]];
  const correctOption=q.options.find(o=>o.id===answers[index]);
  if(q.text!==text||(q.context??null)!==context||correctOption?.text!==choices[correct]
    ||q.options.some(o=>!choices.includes(o.text)))return [];
  return [{index,text,context,correct:correctOption.text,explanation}];
 });
}
export const quizCanonical=questions=>JSON.stringify(questions.map(q=>{
 const fields=[q.id,q.text,q.options.map(o=>[o.id,o.text])];
 if(/^a\d+-q\d+$|^c\d+-(mix|sprint)-q\d+$/.test(q.id))fields.push(q.context||'');
 if(q.topic)fields.push(q.topic);
 if(q.key)fields.push(q.key);
 return fields;
}));
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export async function quizHash(questions){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(quizCanonical(questions)))));}
const quizB64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function quizUnb64(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
async function quizKey(secret,uid){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('talapker-quiz-v1:'+uid+':'+secret));return crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function sealQuiz(secret,uid,value){const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await quizKey(secret,uid),new TextEncoder().encode(JSON.stringify(value)));return quizB64(iv)+'.'+quizB64(new Uint8Array(body));}
export async function openQuiz(secret,uid,payload){if(typeof payload!=='string'||payload.length>1000)throw new Error('INVALID_QUIZ');const [iv,data,...rest]=payload.split('.');if(rest.length)throw new Error('INVALID_QUIZ');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:quizUnb64(iv)},await quizKey(secret,uid),quizUnb64(data))));}
export function scoreQuiz(correct,answers){if(!Array.isArray(answers)||answers.length!==10||answers.some(a=>a!==null&&!['A','B','C','D'].includes(a)))throw new Error('INVALID_ANSWERS');const verdicts=answers.map((a,i)=>a===correct[i]),score=verdicts.filter(Boolean).length;return {score,maximum:10,coins:quizBonusPoints(score),verdicts};}
export function quizBonusPoints(score){return score>=9?3:score>=8?2:score>=6?1:0;}

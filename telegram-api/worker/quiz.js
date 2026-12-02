import {generateArenaQuiz} from './quiz-tasks.js';
export function makeQuiz(random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,level,step){return generateArenaQuiz(random,level,step);}
export const quizCanonical=questions=>JSON.stringify(questions.map(q=>[q.id,q.text,q.options.map(o=>[o.id,o.text])]));
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export async function quizHash(questions){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(quizCanonical(questions)))));}
const quizB64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function quizUnb64(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
async function quizKey(secret,uid){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('talapker-quiz-v1:'+uid+':'+secret));return crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function sealQuiz(secret,uid,value){const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await quizKey(secret,uid),new TextEncoder().encode(JSON.stringify(value)));return quizB64(iv)+'.'+quizB64(new Uint8Array(body));}
export async function openQuiz(secret,uid,payload){if(typeof payload!=='string'||payload.length>1000)throw new Error('INVALID_QUIZ');const [iv,data,...rest]=payload.split('.');if(rest.length)throw new Error('INVALID_QUIZ');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:quizUnb64(iv)},await quizKey(secret,uid),quizUnb64(data))));}
export function scoreQuiz(correct,answers){if(!Array.isArray(answers)||answers.length!==10||answers.some(a=>a!==null&&!['A','B','C','D'].includes(a)))throw new Error('INVALID_ANSWERS');const verdicts=answers.map((a,i)=>a===correct[i]),score=verdicts.filter(Boolean).length;return {score,maximum:10,coins:score>=6?5:0,verdicts};}

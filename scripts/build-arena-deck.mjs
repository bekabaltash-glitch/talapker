import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ARENA_QUIZZES,ARENA_SUBJECTS,arenaSubject} from '../miniapp/arena-journey.js';
import {UNT_SPECIFICATION} from '../miniapp/specification-2026.js';
import {arenaTopicPlan} from './arena-topic-plan.mjs';

const check=process.argv.includes('--check');
const read=path=>JSON.parse(readFileSync(new URL('../miniapp/data/'+path+'.json',import.meta.url)));
const cases=JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./question_bank_v3/export_arena_cases.py',import.meta.url))],{encoding:'utf8'}));
const drills=['arena-language-drills.txt','arena-extended-drills.txt'].flatMap(file=>
 readFileSync(new URL('./'+file,import.meta.url),'utf8').trim().split('\n'));
for(const [index,line] of drills.entries()){
 const fields=line.split('|');
 if(fields.length!==8||fields.some(field=>!field))throw new Error('Invalid Arena drill on line '+(index+1));
 const [subject,topic,text,answer,a,b,c,explanation]=fields;
 const id='arena_case_language_'+(index+1);
 (cases[subject]??=[]).push({id,subject,topic,text,explanation,family:id,type:'singleChoice',difficulty:'medium',
  options:[answer,a,b,c].map((text,i)=>({id:'ABCD'[i],text})),correctAnswers:['A']});
}
const order=id=>createHash('sha256').update('arena-v2:'+id).digest('hex');
const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const signature=q=>JSON.stringify([normalize(q.text),normalize(q.context)]);
const template=q=>signature(q).replace(/[−+\-]?\d+(?:[,.]\d+)?/gu,'#');
const rowNumbers=ranges=>ranges.split(',').flatMap(range=>{
 const [start,end=start]=range.split('-').map(Number);
 return Array.from({length:end-start+1},(_,i)=>start+i);
});
const authored=q=>q.family.startsWith('authored_')||q.family.startsWith('arena_case_');
const blocked=/^(integrated_|shared_text_analysis|chronology_and_interval|chronology_comparison|timeline_)/;
const emptyDistractor=/қаріп өлшемі|кеңсенің қабырғасы|құжатқа түскен жарық|ақпараттың түсі|кітап мұқабасын|абзац санын|орындық өндірісі/i;
const choiceKey=text=>{
 const normalized=normalize(text).replace('−','-');
 const rational=/^(-?\d+)\s*\/\s*(\d+)$/.exec(normalized);
 if(rational&&Number(rational[2]))return Number(rational[1])/Number(rational[2]);
 return /^-?\d+(?:[.,]\d+)?$/.test(normalized)?Number(normalized.replace(',','.')):normalized;
};
function playable(q){
 return ['singleChoice','contextSingle'].includes(q.type)&&!q.mixedTopics&&!blocked.test(q.family)
  &&(q.difficulty!=='easy'||authored(q))&&normalize(q.explanation).length>=20
  &&q.options.length===4&&q.correctAnswers.length===1&&q.options.some(o=>o.id===q.correctAnswers[0])
  &&!q.options.some(o=>emptyDistractor.test(o.text))
  &&new Set(q.options.map(o=>choiceKey(o.text))).size===4;
}
function relevantTopic(q){
 if(q.subject==='informatics'&&q.topic==='information_systems'){
  if(/sql|authored_information_systems/.test(q.family))return q.topic;
  if(/bytes|depth|network|transmission|budget/.test(q.family))return 'information_objects';
  return 'computational_thinking';
 }
 if(q.subject==='mathematics'&&q.topic==='modelling_analysis'&&q.family==='context_investigation')return 'planimetry';
 return q.topic;
}
function compareCandidates(a,b){
 return Number(Boolean(b.specification))-Number(Boolean(a.specification))
  ||Number(authored(b))-Number(authored(a))||a.order.localeCompare(b.order);
}
function collect(candidates,seen){
 const templates=new Map(),familyCounts=new Map(),pool=[];
 for(const q of candidates.sort(compareCandidates)){
  const key=signature(q),pattern=template(q);
  // Cap parameter substitutions globally, and limit stock reading passages per prompt.
  const familyLimit=q.subject==='reading'&&!authored(q)?10:Infinity;
  if(seen.has(key)||(templates.get(pattern)||0)>=5||(familyCounts.get(q.family)||0)>=familyLimit)continue;
  seen.add(key);
  pool.push({...q,key,pattern,uses:0,lastRound:-4});
  templates.set(pattern,(templates.get(pattern)||0)+1);
  familyCounts.set(q.family,(familyCounts.get(q.family)||0)+1);
 }
 return pool;
}
function schedule(groups,total){
 for(const group of groups)group.rounds=Math.max(1,Math.ceil(group.pool.filter(q=>q.specification).length/10));
 for(let i=groups.reduce((sum,g)=>sum+g.rounds,0);i<total;i++){
  const [best]=[...groups].sort((a,b)=>b.pool.length/(b.rounds+1)-a.pool.length/(a.rounds+1));
  best.rounds++;
 }
 const remaining=groups.map(g=>({...g}));
 const result=[];
 while(result.length<total){
  for(const group of remaining)if(group.rounds>0){
   result.push(group);
   group.rounds--;
  }
 }
 return result;
}
function pickRound(pool,n){
 const used=new Set(),families=new Map(),patterns=new Set(),byContext=new Map(),round=[];
 for(let i=0;i<10;i++){
  const eligible=pool.filter(q=>!used.has(q.id));
  const rank=q=>(
   (q.uses===0&&q.specification?-80:0)
   +q.uses*30+(q.lastRound===n-1?80:0)
   +(families.get(q.family)||0)*10+(patterns.has(q.pattern)?45:0)
   +(q.context&&byContext.get(q.context)>=2?15:0)
   -(q.difficulty==='hard'?1:0)
  );
  eligible.sort((a,b)=>rank(a)-rank(b)||compareCandidates(a,b));
  const [q]=eligible;
  if(!q)throw new Error('Insufficient questions for a round');
  used.add(q.id);
  families.set(q.family,(families.get(q.family)||0)+1);
  if(q.context)byContext.set(q.context,(byContext.get(q.context)||0)+1);
  patterns.add(q.pattern);
  q.uses++;
  q.lastRound=n;
  round.push(q);
 }
 // Keep consecutive questions about the same source next to one another.
 return round.flatMap((q,i)=>q.context?(round.findIndex(row=>row.context===q.context)===i?round.filter(row=>row.context===q.context):[]):[q]);
}
const seen=new Set(),appeared=new Set(),items=[],itemIds=new Map(),decks={},labels={},practice={},reviewCatalog={},studyTopics={};
const totalCoverage=new Set();
for(const subject of ARENA_SUBJECTS){
 const spec=UNT_SPECIFICATION[subject].topics;
 const bank=read(subject).concat(cases[subject]||[]).filter(playable)
  .map(q=>({...q,order:order(q.id)}));
 const mapped=new Set();
 const groups=arenaTopicPlan[subject].map(([label,ranges,legacy],i)=>{
  const id=subject+'_'+(i+1);
  const keys=new Set(rowNumbers(ranges).map(number=>{
   const topic=spec.find(t=>t.number===number);
   if(!topic||mapped.has(topic.id))throw new Error(subject+' invalid specification row '+number);
   mapped.add(topic.id);
   studyTopics[topic.id]=id;
   return topic.id;
  }));
  const compatible=new Set(legacy.split(' ').filter(Boolean));
  const pool=collect(bank.filter(q=>keys.has(q.topic)||compatible.has(relevantTopic(q))),seen);
  if(pool.length<10)throw new Error(id+' has only '+pool.length+' approved questions');
  for(const key of keys)if(!pool.some(q=>q.topic===key))throw new Error(key+' has no approved question');
  labels[id]=label;
  return {id,pool};
 });
 if(mapped.size!==spec.length)throw new Error('Incomplete topic plan for '+subject);
 const count=Array.from({length:ARENA_QUIZZES},(_,i)=>arenaSubject(i+1)).filter(id=>id===subject).length;
 decks[subject]=schedule(groups,count).map(({id,pool},n)=>[id,pickRound(pool,n).map(q=>{
  appeared.add(q.id);
  if(q.specification)totalCoverage.add(q.topic);
  if(!itemIds.has(q.id)){
   itemIds.set(q.id,items.length);
   const key='aq_'+createHash('sha256').update(q.id+':'+q.key).digest('hex').slice(0,20);
   if(Object.hasOwn(reviewCatalog,key))throw new Error('Duplicate Arena item key '+key);
   reviewCatalog[key]=[subject,labels[id],q.text,...(q.context?[q.context]:[])];
   const row=[q.text,q.options.map(o=>o.text),q.options.findIndex(o=>o.id===q.correctAnswers[0]),q.explanation,q.context||null,key];
   items.push(row);
  }
  return itemIds.get(q.id);
 })]);
 if(spec.some(t=>!totalCoverage.has(t.id)))throw new Error('Missing in sequence: '+spec.filter(t=>!totalCoverage.has(t.id)).map(t=>t.id).join(', '));
 practice[subject]=groups.map(({id,pool})=>[id,pool.map(q=>q.id)]);
 console.log(subject+': '+groups.map(g=>g.pool.length).join('/')+' vetted by topic, '+bank.filter(q=>appeared.has(q.id)).length+' unique in journey');
}
const stageTopics=Array.from({length:ARENA_QUIZZES},(_,i)=>decks[arenaSubject(i+1)][Math.floor(i/ARENA_SUBJECTS.length)][0]);
function emit(path,source){
 const url=new URL(path,import.meta.url);
 if(check){
  if(readFileSync(url,'utf8')!==source)throw new Error(path+' is stale');
 }else writeFileSync(url,source);
}
const notice='// Generated by scripts/build-arena-deck.mjs.\n';
emit('../telegram-api/worker/arena-deck.js',notice+'export const ARENA_ITEMS=[\n'+items.map(row=>JSON.stringify(row)).join(',\n')+'\n];\nexport const ARENA_DECK='+JSON.stringify(decks)+';\n');
emit('../miniapp/arena-topics.js',notice+'export const ARENA_TOPIC_LABELS='+JSON.stringify(labels)+';\nexport const ARENA_STAGE_TOPICS='+JSON.stringify(stageTopics)+';\nexport const ARENA_STUDY_TOPICS='+JSON.stringify(studyTopics)+';\n');
emit('../miniapp/quiz-data/arena-practice.json',JSON.stringify({subjects:practice,cases})+'\n');
emit('../admin-site/arena-catalog.js',notice+'export const arenaCatalog='+JSON.stringify(reviewCatalog)+';\n');
console.log(items.length+' distinct questions across '+ARENA_QUIZZES+' quizzes, '+totalCoverage.size+' official topics covered.');

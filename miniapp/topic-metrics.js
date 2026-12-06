import {SUBJECTS,TOPICS,isCorrect} from './model.js';

const topicKey=/^[a-z0-9_]{1,70}$/;
const labelOrder=new Intl.Collator('kk');
const subjects=Object.keys(SUBJECTS);
const empty=()=>({total:0,answered:0,correct:0,attempts:0});

export function testBreakdown({questions,answers}){
 if(!Array.isArray(questions)||questions.length<1||questions.length>120||!answers)return null;
 const items={};
 for(const q of questions){
  if(!Object.hasOwn(SUBJECTS,q.subject))continue;
  const choices=answers[q.id]||[];
  const answered=choices.length>0,correct=answered&&isCorrect(q,choices);
  const add=key=>{
   const count=items[key]||=[0,0,0];
   count[0]++;
   if(answered)count[1]++;
   if(correct)count[2]++;
  };
  add(q.subject+':');
  if(!q.mixedTopics&&typeof q.topic==='string'&&topicKey.test(q.topic))add(q.subject+':'+q.topic);
 }
 return Object.keys(items).length?{items}:null;
}

function validCount(count){
 return Array.isArray(count)&&count.length===3&&count.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=120)
  &&count[0]>0&&count[2]<=count[1]&&count[1]<=count[0];
}
function add(target,[total,answered,correct]){
 target.total+=total;
 target.answered+=answered;
 target.correct+=correct;
 target.attempts++;
}
const topicLabel=topic=>Object.hasOwn(TOPICS,topic)?TOPICS[topic]:topic.replaceAll('_',' ');
export function summarizeBreakdown(rows,catalog={}){
 const result=new Map(subjects.map(id=>[id,{id,label:SUBJECTS[id],...empty(),topics:new Map((catalog[id]||[]).map(topic=>[topic,{id:topic,label:topicLabel(topic),...empty()}]))}]));
 for(const {items} of rows){
  if(!items||typeof items!=='object'||Array.isArray(items))continue;
  let testTotal=0;
  for(const id of subjects)testTotal+=validCount(items[id+':'])?items[id+':'][0]:0;
  if(!testTotal||testTotal>120)continue;
  const grouped=new Map();
  for(const [key,count] of Object.entries(items)){
   const [id,topic,extra]=key.split(':');
   if(extra!==undefined||!result.has(id)||!topic||!topicKey.test(topic)||!validCount(count))continue;
   const group=grouped.get(id)||[];
   group.push([topic,count]);grouped.set(id,group);
  }
  for(const [id,subject] of result){
   const overall=items[id+':'];
   if(!validCount(overall))continue;
   add(subject,overall);
   const entries=grouped.get(id)||[];
   if(overall.some((n,i)=>entries.reduce((sum,[,c])=>sum+c[i],0)>n))continue;
   for(const [topic,count] of entries){
    const current=subject.topics.get(topic)||{id:topic,label:topicLabel(topic),...empty()};
    add(current,count);
    subject.topics.set(topic,current);
   }
  }
 }
 return [...result.values()].map(row=>({...row,topics:[...row.topics.values()].sort((a,b)=>(b.answered-b.correct)-(a.answered-a.correct)||b.attempts-a.attempts||labelOrder.compare(a.label,b.label))}));
}
export const accuracy=({answered,correct})=>answered?Math.round(1000*correct/answered)/10:null;

import {SUBJECTS} from './model.js?v=37';
import {trainingDay} from './growth-model.js?v=36';
import {arenaSubject} from './arena-journey.js';

export const tiers=[['Ұшқын',60],['Сәуле',80],['Жұлдыз',90]];
const subjects=Object.keys(SUBJECTS);
const valid=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const list=value=>Array.isArray(value)?value:[];
const validScore=(score,max)=>valid(max,5,140)&&valid(score,0,max);

// Each subject needs at most its three strongest distinct Almaty days.
// An offline replay can improve a day, never add a second copy of it.
export function mergeAlbum(a,b,attempts=[]){
 const days=new Map();
 let bestFull=0,fastest=0;
 function add(subject,day,percent){
  if(!subjects.includes(subject)||!valid(day,1,50000)||!valid(percent,1,100))return;
  if(!days.has(subject))days.set(subject,new Map());
  const scores=days.get(subject);
  scores.set(day,Math.max(scores.get(day)||0,percent));
 }
 for(const album of [a,b]){
  for(const subject of subjects){
   for(const pair of list(album?.scores?.[subject]))if(Array.isArray(pair))add(subject,pair[0],pair[1]);
  }
  if(valid(album?.bestFull,1,140))bestFull=Math.max(bestFull,album.bestFull);
  if(valid(album?.fastest,1,300))fastest=Math.min(fastest||Infinity,album.fastest);
 }
 for(const row of attempts){
  if(row?.unanswered!==0||!validScore(row.score,row.maximum)||!valid(row.completedAt,1,8640000000000000))continue;
  const day=trainingDay(row.completedAt);
  for(const part of list(row.subjects)){
   if(validScore(part?.score,part?.maximum))add(part.subject,day,Math.floor(100*part.score/part.maximum));
  }
  if(row.mode==='full'&&row.maximum===140&&row.subjects?.length===5)bestFull=Math.max(bestFull,row.score);
 }
 const scores={};
 for(const subject of subjects)if(days.has(subject)){
  scores[subject]=[...days.get(subject)].sort((x,y)=>y[1]-x[1]||x[0]-y[0]).slice(0,3);
 }
 return {scores,bestFull,fastest};
}

export function quizAlbum(q){
 if(!validScore(q?.score,q?.maximum)||!valid(q.day,1,50000)||!Array.isArray(q.answered)||
    q.answered.length!==q.maximum||!q.answered.every(Boolean))return {};
 const subject=q.studyTopic?.subject||q.reviewSubject||arenaSubject(q.journeyStep);
 const scores=subjects.includes(subject)?{[subject]:[[q.day,Math.floor(100*q.score/q.maximum)]]}:{};
 const fastest=q.maximum===10&&q.score>=8&&valid(q.seconds,1,300)?q.seconds:0;
 return {scores,fastest};
}

export function albumViewModel(album,active){
 const {scores,bestFull,fastest}=album;
 const count=(id,min)=>(scores[id]||[]).filter(([,v])=>v>=min).length;
 const sets=[...active,...subjects.filter(id=>!active.includes(id)&&count(id,60))].map(id=>{
  const cards=tiers.map(([name,min],index)=>{
   const need=index+1,have=Math.min(need,count(id,min));
   return {name,min,need,have,won:have===need};
  });
  return {id,cards,owned:cards.filter(c=>c.won).length,active:active.includes(id)};
 });
 const distinct=new Set(Object.values(scores).flat().filter(([,score])=>score>=60).map(([day])=>day)).size;
 const strong=subjects.filter(id=>count(id,80)).length;
 const history=count('history',90),math=Math.max(count('mathematics',90),count('mathLiteracy',90));
 const titles=[
  ['Стратег','Үш бөлек күнде кемінде бір пәннен 60% жина.',distinct>=3,Math.min(3,distinct)+'/3 күн','strategy'],
  ['Аналитик','Үш пәннің әрқайсысынан кемінде 80% жина.',strong>=3,Math.min(3,strong)+'/3 пән','analysis'],
  ['Жылдам ойлаушы','10 сұрақтық квизді 90 секунд ішінде аяқтап, кемінде 8 дұрыс жауап бер.',fastest>0&&fastest<=90,fastest?fastest+' с':'8/10 · 90 с','speed'],
  ['Тарих білгірі','Қазақстан тарихынан екі бөлек күнде кемінде 90% жина.',history>=2,Math.min(history,2)+'/2 күн','history'],
  ['Математика шебері','Математика не математикалық сауаттылық пәнінің бірінен екі бөлек күнде кемінде 90% жина.',math>=2,Math.min(math,2)+'/2 күн','mathematics'],
  ['130+ элитасы','Толық ҰБТ-да кемінде 130 балл жина.',bestFull>=130,bestFull+'/140','elite']
 ].map(([name,rule,won,progress,id])=>({name,rule,won,progress,id}));
 const earned=titles.filter(t=>t.won);
 const frames=sets.filter(s=>s.owned===3);
 return {sets,titles,title:earned.at(-1)?.name||'Талапкер',earned:earned.length,frames,
  owned:sets.reduce((n,s)=>n+s.owned,0),total:sets.length*3};
}

export function newAwards(before,after){
 const items=after.titles.filter((t,i)=>t.won&&!before.titles[i].won).map(t=>t.name);
 for(const set of after.sets){
  const old=before.sets.find(s=>s.id===set.id)?.owned||0;
  if(set.owned>old)items.push(SUBJECTS[set.id]+' · '+set.cards[set.owned-1].name+(set.owned===3?' + жақтау':''));
 }
 return items;
}

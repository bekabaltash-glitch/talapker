import {trainingDay} from './growth-model.js?v=10';

export function proProgress(history,now=Date.now()){
 const today=trainingDay(now),subjects=new Map(),topics=new Map();
 for(const attempt of history){
  const offset=today-trainingDay(attempt.completedAt);
  if(offset<0||offset>=14)continue;
  for(const result of attempt.subjects){
   if(!Number.isFinite(result.score)||!(result.maximum>0))continue;
   if(!subjects.has(result.subject))subjects.set(result.subject,[{score:0,maximum:0},{score:0,maximum:0}]);
   const row=subjects.get(result.subject)[offset<7?0:1];
   row.score+=result.score;
   row.maximum+=result.maximum;
  }
  for(const result of attempt.topics){
   if(!result.topic||!Number.isFinite(result.score)||!(result.maximum>0))continue;
   const key=result.subject+':'+result.topic;
   if(!topics.has(key))topics.set(key,{subject:result.subject,topic:result.topic,score:0,maximum:0});
   const row=topics.get(key);
   row.score+=result.score;
   row.maximum+=result.maximum;
  }
 }
 const percent=({score,maximum})=>maximum?Math.round(score/maximum*100):null;
 return {
  subjects:[...subjects].map(([subject,[current,previous]])=>({subject,current:percent(current),previous:percent(previous)})),
  focus:[...topics.values()].filter(row=>row.score<row.maximum)
   .sort((a,b)=>a.score/a.maximum-b.score/b.maximum||b.maximum-a.maximum).slice(0,3)
 };
}

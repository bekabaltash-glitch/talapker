import {isAuthored,isMulti,shuffle} from './model.js';

// Dates, question selection and rankings shared by the training interface.
export const trainingDay=(now=Date.now())=>Math.floor((now+18000000)/86400000);
export const trainingWeek=day=>Math.floor((day+3)/7); // Monday in Almaty
export function trainingLink(kind,id){
 if(!['duel','group'].includes(kind)||!/^[-a-f0-9]{36}$/.test(id))throw new Error('Сілтеме жарамсыз.');
 return `https://t.me/talapker_unt_bot/test?startapp=${kind}_${id}`;
}
export function incomingTraining(url,webApp){
 const params=new URL(url).searchParams,start=webApp?.initDataUnsafe?.start_param||params.get('tgWebAppStartParam')||'';
 const match=/^(duel|group)_([a-f0-9-]{36})$/.exec(start);
 if(match)return {kind:match[1],id:match[2]};
 for(const kind of ['duel','group'])if(/^[a-f0-9-]{36}$/.test(params.get(kind)||''))return {kind,id:params.get(kind)};
 return null;
}
function seeded(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}

// Stable decks let both players see the same five regardless of their practice history.
export function dailyFive(bank,day){
 const eligible=bank.filter(q=>q.correctAnswers?.length===1&&!isMulti(q)&&q.options.length===4&&q.explanation);
 const history=eligible.filter(q=>q.subject==='history');
 const math=eligible.filter(q=>q.subject==='mathLiteracy');
 const random=seeded(20261223);
 function pick(pool){
  if(!pool.length)throw new Error('Күн сынағының сұрақтары табылмады.');
  return shuffle(pool,random)[day%pool.length];
 }
 const hard=math.filter(q=>q.difficulty==='hard');
 const families=[...new Set(hard.map(q=>q.family))];
 const firstGroup=new Set(families.filter((_,i)=>i%2===0));
 return [
  pick(history.filter(isAuthored)),
  pick(math.filter(q=>q.difficulty==='medium')),
  pick(hard.filter(q=>firstGroup.has(q.family))),
  pick(history.filter(q=>!isAuthored(q)&&q.difficulty==='hard')),
  pick(hard.filter(q=>!firstGroup.has(q.family)))
 ];
}
function pickTraining(bank,count,seed,recent){
 const random=seeded(seed),seen=new Set(recent);
 const pool=bank.filter(q=>Array.isArray(q.options)).map(q=>({
  q,rank:random(),seen:seen.has(q.id),authored:isAuthored(q),
  stem:JSON.stringify([q.text,q.context||'',q.code||'']),
  passage:q.context||q.contextId||'',
  family:q.subject+':'+(q.family||q.subtopic||q.topic),topic:q.subject+':'+q.topic
 }));
 const used=new Set(),pick=[];
 const families=new Map(),topics=new Map(),contexts=new Set();
 let preferAuthored=true;
 for(const difficulty of [...Array(Math.floor(count*.6)).fill('hard'),...Array(count-Math.floor(count*.6)).fill('medium'),'easy']){
  if(pick.length===count)break;
  const remaining=pool.filter(entry=>!used.has(entry.q.id)&&!used.has(entry.stem)&&(entry.q.difficulty===difficulty||entry.q.difficulty!=='easy'));
  const compare=(a,b)=>Number(b.q.difficulty===difficulty)-Number(a.q.difficulty===difficulty)
   || Number(a.seen)-Number(b.seen)
   || Number(contexts.has(a.passage))-Number(contexts.has(b.passage))
   || (preferAuthored?Number(b.authored)-Number(a.authored):0)
   || (families.get(a.family)||0)-(families.get(b.family)||0)
   || (topics.get(a.topic)||0)-(topics.get(b.topic)||0)
   || a.rank-b.rank;
  if(!remaining.length)break;
  const entry=remaining.reduce((best,candidate)=>compare(candidate,best)<0?candidate:best);
  const {q}=entry;
  pick.push(q);used.add(q.id);used.add(entry.stem);
  if(entry.passage)contexts.add(entry.passage);
  families.set(entry.family,(families.get(entry.family)||0)+1);
  topics.set(entry.topic,(topics.get(entry.topic)||0)+1);
  if(entry.authored)preferAuthored=false;
 }
 return pick;
}
export function selectTraining(bank,count,seed=trainingDay(),recent=[]){
 const pick=pickTraining(bank,count,seed,recent);
 if(pick.length!==count)throw new Error('Жаттығуға сұрақ жеткіліксіз. Басқа пәнді таңда.');
 return pick;
}
export function personalPlan(bank,attempts,day=trainingDay(),recent=[]){
 const latest=new Map();for(const a of attempts)for(const t of a.topics||[]){const key=t.subject+':'+t.topic;if(!latest.has(key))latest.set(key,{...t,completedAt:a.completedAt});}
 const personals=new Map();for(const a of attempts)if(a.mode==='personal'&&a.focus&&!personals.has(a.focus.subject+':'+a.focus.topic))personals.set(a.focus.subject+':'+a.focus.topic,a);
 const due=[...personals.values()].filter(a=>day-trainingDay(a.completedAt)>=3).sort((a,b)=>a.completedAt-b.completedAt);
 const weak=[...latest.values()].filter(t=>t.total>0&&t.percent<70).sort((a,b)=>a.percent-b.percent||b.total-a.total);
 const candidates=new Map();
 for(const t of [...due.map(a=>a.focus),...weak]){
  const key=t.subject+':'+t.topic;
  if(!candidates.has(key))candidates.set(key,t);
 }
 for(const [key,target] of candidates){
  const pool=bank.filter(q=>!q.mixedTopics&&q.subject===target.subject&&q.topic===target.topic);
  const questions=pickTraining(pool,5,day,recent);
  if(questions.length!==5)continue;
  const prior=personals.get(key);
  const baseline=prior?.maximum>0?Math.round(prior.score/prior.maximum*100):latest.get(key)?.percent;
  return {questions,focus:{subject:target.subject,topic:target.topic,label:target.label||target.topic,baseline}};
 }
 const subject=candidates.values().next().value?.subject;
 const fallback=subject?pickTraining(bank.filter(q=>q.subject===subject),5,day,recent):[];
 return {questions:fallback.length===5?fallback:selectTraining(bank,5,day,recent),focus:null};
}
export function weeklyLeaders(assignments,day=trainingDay()){
 const week=trainingWeek(day),people=new Map();
 for(const a of assignments)for(const r of a.results||[]){if(trainingWeek(r.day)!==week)continue;const list=people.get(r.uid)||[];list.push({...r,percent:Math.round(r.score/r.maximum*100)});people.set(r.uid,list);}
 const scores=[],improvements=[];for(const [uid,list] of people){list.sort((a,b)=>a.finishedAt-b.finishedAt);const best=Math.max(...list.map(r=>r.percent));scores.push({uid,nickname:list.at(-1).nickname,value:best});if(list.length>=2)improvements.push({uid,nickname:list.at(-1).nickname,value:list.at(-1).percent-list[0].percent});}
 scores.sort((a,b)=>b.value-a.value||a.nickname.localeCompare(b.nickname));improvements.sort((a,b)=>b.value-a.value||a.nickname.localeCompare(b.nickname));return {scores,improvements:improvements.filter(r=>r.value>0)};
}

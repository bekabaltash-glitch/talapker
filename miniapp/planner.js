import {mergeAlbum} from './album.js';
import {SUBJECTS,TOPICS,isCorrect,shuffle,isAuthored} from './model.js?v=40';
import {trainingDay} from './growth-model.js?v=36';

export const medals=[
 ['first','Алғашқы қадам','Бір тестті толық тапсыр','flag'],
 ['diagnostic','Бағытың айқын','Диагностиканы аяқта','target'],
 ['review','Түзеттім','Қайталауда кемінде бір қатені түзет','refresh'],
 ['perfect','Дәлдік','Кемінде 10 сұрақтың бәріне дұрыс жауап бер','spark'],
 ['week','Табандылық','7 бөлек күнде жаттық','flame'],
 ['goal','Белес','Толық сынақта мақсатыңа жет','chart']
];
const isId=id=>typeof id==='string'&&/^[\w-]{1,110}$/.test(id);
const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
export const dateOf=day=>new Date(day*86400000).toISOString().slice(0,10);
export function preferences(input={}){
 const {date,time}=input||{};
 return {updated:validTime(input?.updated)?input.updated:0,goal:integer(input?.goal,140),
  date:typeof date==='string'&&/^20\d\d-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&dateOf(Date.parse(date)/86400000)===date?date:'',
  time:typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?time:'',
  telegram:input?.telegram===true&&typeof time==='string'&&!!time};
}

// One question at each difficulty, with distinct topics whenever the bank allows.
export function diagnostic(bank,subjects,recentIds=[],random=Math.random){
 const recent=new Set(recentIds);
 return subjects.flatMap(subject=>{
  const pool=shuffle(bank.filter(q=>q.subject===subject&&q.points===1&&!q.mixedTopics),random);
  const chosen=[];
  for(const level of ['easy','medium','hard']){
   const rank=q=>(q.difficulty!==level)*16+chosen.some(c=>c.topic===q.topic)*4+recent.has(q.id)*2+Number(!isAuthored(q));
   const next=pool.filter(q=>!chosen.some(c=>c.id===q.id||c.text===q.text&&c.context===q.context)).sort((a,b)=>rank(a)-rank(b))[0];
   if(!next)throw new Error('Диагностикаға сұрақ жетіспейді. Бетті жаңартып көр.');
   chosen.push(next);
  }
  return chosen;
 });
}
// Store repeated topic fields as tuples so even full-test histories fit in a single snapshot.
export function pack(book){
 return {...book,rows:book.rows.map(a=>({...a,topics:a.topics.map(t=>[
  t.subject,t.topic,t.score,t.maximum,t.correct,t.total,...(TOPICS[t.topic]===t.label?[]:[t.label])
 ])}))};
}
function part(row,topic=false){
 if(topic&&Array.isArray(row)){
  const [subject,topicId,score,maximum,correct,total,label]=row;
  row={subject,topic:topicId,score,maximum,correct,total,label};
 }
 if(typeof row?.subject!=='string'||!Object.hasOwn(SUBJECTS,row.subject)||!integer(row.maximum,140)||topic&&!isId(row.topic))return null;
 const score=integer(row.score,row.maximum);
 return {subject:row.subject,score,maximum:row.maximum,percent:Math.round(score*100/row.maximum),
  total:integer(row.total,120),correct:integer(row.correct,120),
  ...(topic?{topic:row.topic,label:typeof row.label==='string'?row.label.slice(0,160):TOPICS[row.topic]||row.topic}:{})};
}
// A remote summary cannot initiate a reward, a training submission or paid review.
export function summary(a){
 if(!isId(a?.id)||!isId(a.mode)||!validTime(a.completedAt)||!integer(a.maximum,140)||!Array.isArray(a.subjects))return null;
 return {id:a.id,mode:a.mode,completedAt:a.completedAt,score:integer(a.score,a.maximum),maximum:a.maximum,
  correct:integer(a.correct,120),incorrect:integer(a.incorrect,120),unanswered:integer(a.unanswered,120),partial:integer(a.partial,120),
  seconds:integer(a.seconds,86400),subjects:a.subjects.slice(0,5).map(s=>part(s)).filter(Boolean),
  topics:Array.isArray(a.topics)?a.topics.slice(0,120).map(t=>part(t,true)).filter(Boolean):[]};
}
const list=v=>Array.isArray(v)?v:[];
export function recent(...sources){
 const byId=new Map();
 for(const a of sources.flat())if(a&&!byId.has(a.id))byId.set(a.id,a);
 return [...byId.values()].sort((a,b)=>b.completedAt-a.completedAt).slice(0,50);
}

// Topic and path progress: {'subject:topic': {read, quiz, test, step}}. Both copies are kept,
// with the best percentage for each stage, so an older device cannot undo a finished step.
export function mergeRoad(...sources){
 const road={};
 for(const source of sources)for(const [key,value] of Object.entries(source&&typeof source==='object'?source:{})){
  const [subject,topic,rest]=key.split(':');
  if(rest!==undefined||!Object.hasOwn(SUBJECTS,subject)||!isId(topic)||!value||typeof value!=='object')continue;
  const prior=road[key]||{},next={};
  if(prior.read||value.read===true)next.read=true;
  for(const stage of ['quiz','test','step']){
   const best=Math.max(prior[stage]??-1,Number.isInteger(value[stage])&&value[stage]>=0&&value[stage]<=100?value[stage]:-1);
   if(best>=0)next[stage]=best;
  }
  if(Object.keys(next).length)road[key]=next;
 }
 return Object.fromEntries(Object.entries(road).sort(([a],[b])=>a<b?-1:1).slice(0,1000));
}

// Use the latest answer per question. Keep corrections so an offline copy cannot
// bring an older error back when it reconnects.
export function merge(a={},b={}){
 const prefs=[preferences(a?.prefs),preferences(b?.prefs)].sort((x,y)=>y.updated-x.updated)[0];
 const rows=recent(list(a?.rows).map(summary),list(b?.rows).map(summary));
 // Retain the last baseline for each combination even after 50 newer drills.
 const benchmarks=[],pairs=new Set();
 for(const r of [...rows,...list(a?.benchmarks).map(summary),...list(b?.benchmarks).map(summary)].filter(Boolean).sort((x,y)=>y.completedAt-x.completedAt)){
  if(!['full','diagnostic'].includes(r.mode)||r.subjects.length!==5||r.unanswered||!(r.correct+r.incorrect))continue;
  const pair=r.mode+':'+r.subjects.map(s=>s.subject).sort().join(',');
  if(!pairs.has(pair)&&pairs.size<24){pairs.add(pair);benchmarks.push({...r,topics:[]});}
 }
 const seen=new Map();
 for(const item of [...list(a?.reviews),...list(b?.reviews)]){
  if(!Array.isArray(item))continue;
  const [id,subject,modified,wrong]=item;
  if(!isId(id)||typeof subject!=='string'||!Object.hasOwn(SUBJECTS,subject)||!validTime(modified)||typeof wrong!=='boolean')continue;
  const prior=seen.get(id);
  const stage=wrong?0:integer(item[4],4)||4;
  if(!prior||modified>prior[2]||modified===prior[2]&&stage>prior[4])seen.set(id,[id,subject,modified,wrong,stage]);
 }
 const reviews=[...seen.values()].sort((x,y)=>y[2]-x[2]||x[0].localeCompare(y[0])).slice(0,4000);
 const days=[...new Set([...list(a?.days),...list(b?.days)].filter(n=>integer(n,50000)))].sort((x,y)=>y-x).slice(0,365);
 const earned=medals.map(m=>m[0]).filter(id=>list(a?.earned).includes(id)||list(b?.earned).includes(id)||id==='week'&&days.length>=7);
 const album=mergeAlbum(a?.album,b?.album,[...rows,...benchmarks]);
 return {prefs,rows,benchmarks,reviews,days,earned,album,road:mergeRoad(a?.road,b?.road),quiz:Math.max(integer(a?.quiz,50000),integer(b?.quiz,50000))};
}
const gaps=[0,1,3,7];
const dueDay=row=>trainingDay(row[2])+(gaps[row[4]]??Infinity);
export function rehearse(book,questions,missed,unsure=[],at=Date.now()){
 const prior=new Map(book.reviews.map(row=>[row[0],row]));
 const reviews=[];
 for(const q of questions){
  const last=prior.get(q.id);
  if(last&&last[2]>=at)continue;
  const wrong=missed.includes(q.id);
  let stage;
  if(wrong)stage=0;
  else if(unsure.includes(q.id))stage=1;
  else if(last&&trainingDay(at)>=dueDay(last))stage=last[4]+1;
  else continue;
  reviews.push([q.id,q.subject,at,wrong,stage]);
 }
 return reviews.length?merge(book,{reviews}):book;
}
export function record(book,attempt){
 const earned=[],days=[];
 if(attempt.correct+attempt.incorrect>0){
  days.push(trainingDay(attempt.completedAt));
  if(!attempt.unanswered){
   earned.push('first');
   if(attempt.mode==='diagnostic')earned.push('diagnostic');
   if(attempt.correct>=10&&attempt.score===attempt.maximum)earned.push('perfect');
   if(attempt.mode==='full'&&attempt.maximum===140&&book.prefs.goal&&attempt.score>=book.prefs.goal)earned.push('goal');
  }
  if(attempt.mode==='mistakes'&&attempt.correct>0)earned.push('review');
  if(!attempt.reward&&!['duel','assignment'].includes(attempt.mode)){
   const questions=(attempt.questions||[]).filter(q=>Array.isArray(q.correctAnswers));
   const missed=questions.filter(q=>!isCorrect(q,attempt.answers?.[q.id]||[])).map(q=>q.id);
   book=rehearse(book,questions,missed,attempt.flagged,attempt.completedAt);
  }
 }
 return merge(book,{rows:[attempt],days,earned});
}
export function pending(book,subjects,day=trainingDay()){
 return book.reviews.filter(row=>subjects.includes(row[1])&&dueDay(row)<=day)
  .sort((a,b)=>dueDay(a)-dueDay(b)||a[2]-b[2]);
}
export function revisionCalendar(book,subjects,day=trainingDay()){
 const days=Array(8).fill(0);
 for(const row of book.reviews){
  const offset=Math.max(0,dueDay(row)-day);
  if(subjects.includes(row[1])&&offset<days.length)days[offset]++;
 }
 return days;
}
export function reviewQuestions(book,subjects,bank,day=trainingDay()){
 const index=new Map(bank.map(q=>[q.id,q]));
 return pending(book,subjects,day).map(([id,subject])=>index.get(id)?.subject===subject?index.get(id):null).filter(Boolean).slice(0,10);
}
export function plan(book,history,subjects,day=trainingDay()){
 const active=history.filter(a=>(a.correct+a.incorrect>0||a.score>0)&&a.subjects.every(s=>subjects.includes(s.subject)));
 const baselines=[...active,...book.benchmarks].filter(a=>!a.unanswered).sort((a,b)=>b.completedAt-a.completedAt);
 const same=a=>subjects.every(id=>a.subjects.some(s=>s.subject===id));
 const full=baselines.find(a=>a.mode==='full'&&a.maximum===140&&same(a));
 const tested=baselines.some(a=>['diagnostic','full'].includes(a.mode)&&!a.unanswered&&same(a));
 const today=active.filter(a=>trainingDay(a.completedAt)===day&&!a.unanswered);
 const totals=new Map(subjects.map(id=>[id,{id,score:0,max:0}]));
 const prior=active.filter(a=>trainingDay(a.completedAt)<day||['full','diagnostic'].includes(a.mode)).slice(0,15);
 for(const a of prior)for(const s of a.subjects){
  const v=totals.get(s.subject);
  v.score+=s.score;v.max+=s.maximum;
 }
 const weakest=[...totals.values()].sort((a,b)=>(a.max?a.score/a.max:1)-(b.max?b.score/b.max:1)||b.max-a.max)[0];
 const focus=weakest.max?weakest.id:subjects[3];
 const practice=today.find(a=>['subject','topic','personal','focus'].includes(a.mode)&&a.subjects.some(s=>s.subject===focus));
 const count=pending(book,subjects,day).length,review=today.find(a=>a.mode==='mistakes');
 const tasks=[];
 if(!tested||today.some(a=>a.mode==='diagnostic'))tasks.push({type:'diagnostic',label:'Бастапқы диагностика',detail:'5 пән · 15 сұрақ',done:tested});
 if(!tested&&count)tasks.push({type:'mistakes',label:'Бүгін қайталау',detail:count+' сұрақ',done:false});
 if(tested){
  const v=totals.get(focus);
  tasks.push({type:'subject',subject:focus,label:SUBJECTS[focus],detail:practice?'Жаттығу аяқталды':'Пәндік жаттығу'+(v.max?' · '+Math.round(v.score*100/v.max)+'%':''),done:!!practice});
  if(count||review)tasks.push({type:'mistakes',label:'Бүгін қайталау',detail:count?count+' сұрақ қалды':'Қайталау аяқталды',done:!!review&&!count});
  tasks.push({type:'quiz',label:'Квиз жолы',detail:'1 квиз',done:book.quiz===day});
 }
 const daysLeft=book.prefs.date?Math.round(Date.parse(book.prefs.date)/86400000)-day:null;
 return {full,tasks,daysLeft,count,next:tasks.find(t=>!t.done)};
}
export function reminder(plan,prefs,now,lastShown){
 const day=trainingDay(now),time=new Date(now+18000000).toISOString().slice(11,16);
 return !!(prefs.time&&time>=prefs.time&&day!==lastShown&&plan.next&&(plan.daysLeft===null||plan.daysLeft>=0));
}
export function calendar(prefs,now,link){
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 let first=Date.parse(dateOf(trainingDay(now))+'T'+prefs.time+':00+05:00');
 if(first<=now)first+=86400000;
 const until=prefs.date?Date.parse(prefs.date+'T23:59:59+05:00'):first+29*86400000;
 if(!Number.isFinite(first)||first>until)return '';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TALAPKER//Study//KK','BEGIN:VEVENT',
  'UID:study-'+stamp(first)+'@talapker','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(first),'DURATION:PT20M',
  'RRULE:FREQ=DAILY;UNTIL='+stamp(until),'SUMMARY:TALAPKER · Күндік жоспар','URL:'+link,
  'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:TALAPKER','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}

import {SUBJECTS,TOPICS,UNT_SPECIFICATION} from './model.js?v=40';
// Do not infer topic losses from question counts. Some answers earn partial credit.
export function focusTopics(attempt,history,subjects){
 if(!attempt||attempt.unanswered||!attempt.subjects?.every(s=>subjects.includes(s.subject)))return [];
 const valid=t=>t&&typeof t.topic==='string'&&subjects.includes(t.subject)&&Number.isInteger(t.maximum)&&t.maximum>0&&
  Number.isInteger(t.score)&&t.score>=0&&t.score<t.maximum&&
  Object.hasOwn(TOPICS,t.topic)&&(!t.topic.startsWith('unt26_')||UNT_SPECIFICATION[t.subject]?.topics.some(u=>u.id===t.topic));
 return (attempt.topics||[]).filter(valid).map(t=>{
  const subject=attempt.subjects.find(s=>s.subject===t.subject);
  const prior=history.filter(a=>a.mode===attempt.mode&&!a.unanswered&&a.completedAt<attempt.completedAt&&
   a.maximum===attempt.maximum&&a.subjects?.length===attempt.subjects.length&&
   a.subjects.every(s=>attempt.subjects.some(n=>s.subject===n.subject&&s.maximum===n.maximum)))
   .sort((a,b)=>b.completedAt-a.completedAt).flatMap(a=>a.topics||[])
   .find(p=>p.subject===t.subject&&p.topic===t.topic&&p.maximum>0&&p.score>=0&&p.score<=p.maximum);
  const retries=history.filter(a=>a.mode==='topic'&&!a.unanswered&&a.completedAt>attempt.completedAt&&
   a.topics?.length===1&&a.topics[0].subject===t.subject&&a.topics[0].topic===t.topic&&a.topics[0].maximum>0)
   .sort((a,b)=>b.completedAt-a.completedAt);
  return {...t,subjectResult:subject,gap:t.maximum-t.score,prior,retry:retries[0]?.topics[0]};
 }).filter(t=>t.subjectResult).sort((a,b)=>Number(!!a.retry)-Number(!!b.retry)||b.gap-a.gap||b.maximum-a.maximum);
}

// Questions per subject in the 2026 full exam, 120 in total.
const EXAM=[['history',20],['reading',10],['mathLiteracy',10]];
export function createGuidance({esc,icon,planner,pair,history,dateLabel,bubbles}){
 const full=()=>planner.home().full;
 // One circle stands for five questions. After an exam the circles fill up to the subject score.
 const sheet=last=>`<ul class="exam-sheet">${[...EXAM,...pair().split('_').map(k=>[k,40])].map(([subject,count])=>{
  const row=last?.subjects.find(s=>s.subject===subject),size=count/5;
  return `<li><span>${esc(SUBJECTS[subject])}</span><small>${row?row.score+' / '+row.maximum+' балл':count+' сұрақ'}</small>${bubbles(size,row?Math.floor(row.score/row.maximum*size):0)}</li>`;
 }).join('')}</ul>`;
 function examHub(resume,access){
  const a=full(),plan=planner.home();
  return `<div class="guide-page"><section class="unt-intro">
   <h2>Толық ҰБТ сынағы</h2>
   <p>120 сұрақ, 240 минут, ең көбі 140 балл</p>
   ${a?`<div class="unt-last">Соңғы сынақ <b>${a.score} / 140</b></div>`:''}
   ${sheet(a)}
   <button class="btn wide" data-action="${resume?'resume':'setup-full'}">${resume?'Тестті жалғастыру':'Сынақты бастау'}</button>
   <small>${esc(resume||access)}</small>
  </section>
  <section class="guide-links">
   ${[['nav','chart','Нәтижелерім'],['setup-diagnostic','check','Деңгейімді анықтау'],['plan-settings','target',plan.goal?'Мақсатым '+plan.goal+' балл':'Мақсат пен ҰБТ күні']].map(([action,symbol,label])=>`<button data-action="${action}" ${action==='nav'?'data-page="stats"':''}>${icon(symbol)}<span>${label}</span>${icon('chevron')}</button>`).join('')}
  </section></div>`;
 }
 function insight(attempt,subjects,caption){
  if(!attempt)return '';
  const topics=focusTopics(attempt,history(),subjects);
  if(!topics.length)return '';
  const row=(t,i)=>{
   const s=t.subjectResult;
   const prior=t.prior?`Алдыңғы сынақта ${t.prior.score}/${t.prior.maximum} балл. `:'';
   const retry=t.retry?`Қайталау нәтижесі · ${t.retry.score}/${t.retry.maximum} балл`:'';
   return `<article class="insight-row">
    <div class="insight-subject">${esc(SUBJECTS[t.subject])} · ${s.score}/${s.maximum} балл</div>
    <h3>${esc(TOPICS[t.topic]||t.label)}</h3>
    <div class="insight-tally"><div><b>${t.score}/${t.maximum}</b> тақырып балы</div><span>${t.gap} балл жоғалттың</span></div>
    <div class="insight-meter"><i style="width:${100*t.score/t.maximum}%"></i></div>
    <p>${prior}${t.total<3?'Сұрақ аз, тағы бір жаттығумен тексер.':''}</p>
    ${retry?`<p class="reached">${retry}</p>`:''}
    <button class="btn ${i?'secondary small':''}" data-action="topic-practice" data-subject="${esc(t.subject)}" data-topic="${esc(t.topic)}">${t.retry?'Қайта жаттығу':'Әлсіз тақырыпты түзету'} ${icon('arrow')}</button>
   </article>`;
  };
  return `<section class="insights" aria-label="Жеке талдау"><div class="guide-caption">${esc(caption)} · ${esc(dateLabel(attempt.completedAt))}</div>
   <h2>Қай тақырыптан бастаймын?</h2>${row(topics[0],0)}
   ${topics.length>1?`<details><summary>Тағы ${topics.length-1} тақырып</summary>${topics.slice(1).map((t,i)=>row(t,i+1)).join('')}</details>`:''}
  </section>`;
 }
 return {examHub,insight};
}

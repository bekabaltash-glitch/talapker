import {SUBJECTS,TOPICS,UNT_SPECIFICATION} from './model.js?v=37';
import {byPair,programs,universities,aliases,priorScores} from './grant-data.js';

// Keep university-specific scores distinct from the national program group.
export function opportunities(pair){
 return (byPair[pair]||[]).flatMap(code=>{
  const p=programs[code],ids=new Set([...p.universities,...Object.keys(p.cutoffs).map(Number)]);
  return [...ids].map(uid=>({
   id:code+'-'+uid,code,uid,title:p.label,name:universities[uid],alias:aliases[uid]||'',
   placed:p.universities.includes(uid),group:p.score,score:p.cutoffs[uid]??null
  }));
 });
}
const lower=s=>s.trim().toLowerCase().replace(/ё/g,'е').replace(/в(?=\d{3})/g,'b');
export function matches(rows,{code='',query='',eligible=false,group=false},full){
 const words=lower(query).split(/\s+/);
 return rows.filter(r=>(!code||r.code===code)&&(!eligible||full&&r.score!=null&&r.score<=full.score)
   &&(!group||full&&r.score==null&&r.group<=full.score)
   &&words.every(w=>lower([r.name,r.alias,r.title,r.code].join(' ')).includes(w)))
  .sort((a,b)=>Number(b.score!=null)-Number(a.score!=null)||
   (full&&a.score!=null&&b.score!=null?Math.abs(full.score-a.score)-Math.abs(full.score-b.score):0)||
   a.name.localeCompare(b.name,'kk')||a.code.localeCompare(b.code));
}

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

export function createGuidance({esc,icon,read,write,toast,planner,pair,history,dateLabel,document}){
 let state,rows;
 const key=()=> 'grantChoice_'+planner.owner()+'_'+pair();
 function ensure(){
  if(state?.key===key())return;
  rows=opportunities(pair());
  const chosen=rows.find(r=>r.id===read(key(),''));
  state={key:key(),chosen,query:'',code:'',eligible:false,limit:10};
 }
 const full=()=>planner.home().full;
 const pairName=()=>pair().split('_').map(k=>SUBJECTS[k]).join(' · ');
 const compare=(n,score)=>n<score?`${score-n} балл төмен`:n===score?'Өту балына тең':`${n-score} балл жоғары`;
 function target(r,a){
  if(!r)return 'Университет пен бағдарлама таңда';
  if(!a)return 'Салыстыру үшін толық сынақ тапсыр';
  const ref=r.score??r.group;
  return (r.score==null?'Топ · ':'ЖОО · ')+ '2025 · '+(a.score<ref?'Тағы '+(ref-a.score)+' балл':compare(a.score,ref));
 }
 function shortcut(){
  ensure();
  const r=state.chosen;
  return `<button class="guide-link" data-action="nav" data-page="grants">
   ${icon('flag')}<span><strong>${r?esc(r.name):'Грант навигаторы'}</strong>
   <small>${r?r.code+' · '+target(r,full()):'Мамандықтар, ЖОО және өту балдары'}</small></span>${icon('chevron')}</button>`;
 }
 function examHub(resume,access){
  const a=full(),plan=planner.home();
  return `<div class="guide-page"><section class="unt-intro">
   <div class="guide-caption">${esc(pairName())}</div><h2>Толық ҰБТ сынағы</h2>
   <p>5 пән · 120 сұрақ · 140 балл</p>
   ${a?`<div class="unt-last">Соңғы сынақ <b>${a.score} / 140</b></div>`:''}
   ${plan.goal?`<p>Мақсатым · ${plan.goal} балл</p>`:''}
   <button class="btn wide" data-action="${resume?'resume':'setup-full'}">${resume?'Тестті жалғастыру':'Сынаққа өту'} ${icon('arrow')}</button>
   <small>${esc(resume||access)}</small>
  </section>${shortcut()}
  <section class="guide-links">
   ${[['plan-settings','target','Мақсат пен ҰБТ күні'],['setup-diagnostic','chart','Деңгейімді анықтау'],['nav','layers','Сынақ нәтижелері']].map(([action,symbol,label])=>`<button data-action="${action}" ${action==='nav'?'data-page="stats"':''}>${icon(symbol)}<span>${label}</span>${icon('chevron')}</button>`).join('')}
  </section></div>`;
 }
 function card(r,a,pinned=false){
  const known=r.score!=null,ref=known?r.score:r.group,prior=priorScores[r.code]?.[0];
  return `<article class="grant-row ${pinned?'pinned':''}">
   <div class="grant-code">${pinned?'Менің таңдауым · ':''}${r.code} · ${esc(r.title)}</div>
   <h3>${esc(r.name)}</h3>
   <div class="grant-summary"><span>${known?'ЖОО балы':'ЖОО тобы'} · 2025 <b>${ref}</b></span>
   ${a?`<strong class="${a.score>=ref?'reached':''}">${a.score<ref?'Тағы '+(ref-a.score)+' балл':compare(a.score,ref)}</strong>`:''}</div>
   ${known?'':'<small>Бұл ЖОО-ның жеке балы көрсетілмеген.</small>'}
   <details><summary>${prior?'Жылдар бойынша':'Конкурс деректері'}</summary>
    <p>ЖОО тобы · ${prior?'2024 — '+prior+' балл · ':''}2025 — ${r.group} балл</p>
    <p>${r.placed?'2026–2027 тізімінде бар.':'Тек 2025 жылғы дерек. Биылғы қабылдауды ЖОО-дан тексер.'}</p>
   </details>
   <button data-action="grant-pick" data-id="${r.id}" aria-pressed="${pinned}">${icon(pinned?'check':'flag')}${pinned?'Таңдауды алып тастау':'Мақсат ету'}</button>
   </article>`;
 }
 function results(){
  const a=full(),list=matches(rows,state,a).filter(r=>r.id!==state.chosen?.id);
  return `<div class="grant-count" role="status">${list.length} ${state.chosen?'басқа ':''}нұсқа${state.eligible?' · ЖОО-ның жеке балы бойынша':state.group?' · ЖОО тобы бойынша':''}</div>
   ${list.length?`<div class="grant-rows">${list.slice(0,state.limit).map(r=>card(r,a)).join('')}</div>`:
    '<p>Сәйкес нұсқа табылмады. Іздеуді немесе сүзгіні өзгерт.</p><button class="text-link" data-action="grant-reset">Сүзгіні тазарту</button>'}
   ${list.length>state.limit?'<button class="btn secondary wide" data-action="grant-more">Тағы көрсету</button>':''}`;
 }
 function catalog(){
  ensure();
  const a=full();
  if(!a){state.eligible=false;state.group=false;}
  return `<div class="guide-page grant-page">
   <section class="grant-head">
    <div class="grant-context"><button class="text-link" data-action="nav" data-page="unt">${icon('back')} ҰБТ</button><span>${esc(pairName())}</span></div>
    ${a?`<div class="unt-last">Сынақ · ${esc(dateLabel(a.completedAt))} <b>${a.score} / 140</b></div>`:
    '<button class="btn wide" data-action="setup-full">Салыстыру үшін толық сынақ тапсыр</button>'}
    <p>2025 жылғы жалпы конкурс. Биылғы өту балы өзгеруі мүмкін.</p>
    <details><summary>Балдар мен дереккөздер</summary>
     <p>Топ балы бірнеше ЖОО-ға ортақ. Оны жеке университеттің өту балы деп қабылдама. Квоталар есепке алынбайды. 2024 жылғы дерек бар болса, оны да көресің.</p>
     <button class="text-link" data-action="plan-grant">Пәндік шектерді тексеру ${icon('chevron')}</button>
     <div class="guide-sources">ҰТО · <a href="https://testcenter.kz/?page_id=23112" target="_blank" rel="noopener">Конкурс</a> · <a href="https://testcenter.kz/?page_id=49763" target="_blank" rel="noopener">ЖОО тізімі</a></div>
     <small>Таңдауың осы құрылғыда сақталады.</small>
    </details>
   </section>
   ${state.chosen?card(state.chosen,a,true):''}
   <div class="grant-filters">
   <select id="grant-code" aria-label="Бағдарлама тобы"><option value="">Барлық бағыттар</option>${byPair[pair()].map(code=>`<option value="${code}" ${state.code===code?'selected':''}>${code} · ${esc(programs[code].label)}</option>`).join('')}</select>
   <input id="grant-query" aria-label="ЖОО немесе мамандық іздеу" value="${esc(state.query)}" type="search" maxlength="80" placeholder="ЖОО, мамандық немесе код">
   ${a?`<div class="grant-options" role="group" aria-label="Балым жеткен нұсқалар">
    <button data-action="grant-all" aria-pressed="${!state.eligible&&!state.group}">Барлығы</button>
    <button data-action="grant-match" id="grant-match" aria-pressed="${!!state.eligible}">ЖОО ≤ ${a.score}</button>
    <button data-action="grant-group" aria-pressed="${!!state.group}">Топ ≤ ${a.score}</button>
   </div>`:''}
   </div>
   <div id="grant-results">${results()}</div></div>`;
 }
 function filter(input){
  ensure();
  if(input.id==='grant-query')state.query=input.value.slice(0,80);
  else if(input.id==='grant-code')state.code=input.value;
  else return;
  state.limit=10;
  document.querySelector('#grant-results').innerHTML=results();
 }
 function act(action,id){
  ensure();
  if(action==='grant-more'){
   const start=state.limit;
   state.limit+=10;
   document.querySelector('#grant-results').innerHTML=results();
   document.querySelectorAll('.grant-rows .grant-row')[start]?.querySelector('button')?.focus({preventScroll:true});
   return;
  }
  if(['grant-match','grant-group','grant-all'].includes(action)){
   state.eligible=action==='grant-match';
   state.group=action==='grant-group';
   state.limit=10;
   for(const b of document.querySelectorAll('.grant-options button'))b.setAttribute('aria-pressed',String(b.dataset.action===action));
   document.querySelector('#grant-results').innerHTML=results();
   return;
  }
  if(action==='grant-reset')state=null;
  else if(action==='grant-pick'){
   const next=rows.find(r=>r.id===id);
   if(!next)return;
   const selected=state.chosen?.id===id?null:next;
   try{write(key(),selected?.id||'');}catch{return toast('Таңдау сақталмады','Құрылғы жадын тексер.');}
   state.chosen=selected;
   toast(selected?'Мақсат сақталды':'Таңдау алынды',next.name);
  }else return;
  document.querySelector('.grant-page').outerHTML=catalog();
  document.querySelector(state.chosen?'.grant-row.pinned':'.grant-filters')?.scrollIntoView?.({block:'start'});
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
 return {shortcut,examHub,catalog,filter,act,insight};
}

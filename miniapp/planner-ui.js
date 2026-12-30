import {albumViewModel,mergeAlbum,quizAlbum,newAwards} from './album.js';
import {scheduleReminder} from './reminder-model.js';
import {SUBJECTS} from './model.js?v=37';
import {trainingDay} from './growth-model.js?v=36';
import {rehearse,revisionCalendar,calendar,dateOf,grant,medals,merge,pack,pending,plan,preferences,recent,record,reminder,reviewQuestions,tracks} from './planner.js';

export function createPlanner({window,read,write,button,icon,esc,subjects,attempts,restore,paint,toast,open,close,setup,quiz,link,canRemind}){
 const {document}=window;
 let syncedSubjects='';
 const schedule=(merged,old,chat)=>{
  syncedSubjects=subjects().join(',');
  const complete=!plan(merged,recent(merged.rows,attempts()),subjects()).next;
  return scheduleReminder(merged.prefs,complete,old,chat);
 };
 const show=html=>{
  open(html);
  const dialog=document.querySelector('#modal');
  if(dialog)dialog.scrollTop=0;
 };
 let owner='guest',book=merge(read('plan_guest',{})),connection=null,status='',day=trainingDay(),flight=null,dirty=false;
 let lastReminder=read('reminder_guest',0);
 const key=()=>'plan_'+owner;
 const current=()=>plan(book,attempts(),subjects());
 const archived=()=>book.rows.map(r=>({...r,localOwner:owner,answers:{},questions:[]}));

 const store=()=>{
  try{write(key(),pack(book));}catch{toast('Жоспар құрылғыға сақталмады','Құрылғы жадын тексер.');}
 };
 async function sync(){
  if(owner==='guest'||!connection?.exchangeStudyPlan)return;
  if(flight){dirty=true;return flight.done;}
  const uid=owner,request=flight={};
  request.done=new Promise(resolve=>{request.resolve=resolve;});
  status='Сақталуда…';
  try{
   const data=await connection.exchangeStudyPlan(uid,book,merge,pack,schedule);
   if(flight!==request||owner!==uid)return;
   book=merge(book,data);
   store();
   restore(recent(attempts(),archived()));
   status='Аккаунтта сақталды';
  }catch{
   if(flight===request)status='Байланыс жоқ · қайта көр';
  }finally{
   if(flight===request){
    flight=null;
    if(dirty){dirty=false;await sync();}
    paint();
   }
   request.resolve();
  }
 }
 function restoreAlbum(){
  const last=read('quizLast',null);
  const prior=attempts().filter(a=>a.localOwner===owner||owner==='guest'&&!a.localOwner);
  book.album=mergeAlbum(book.album,last?.owner===owner?quizAlbum(last):null,prior);
 }
 const album=()=>albumViewModel(book.album,subjects());
 restoreAlbum();
 function connect(uid,c){
  connection=c;
  if(uid===owner){
   if(status.includes('қайта'))void sync();
   if(uid==='guest'&&book.rows.length)restore(recent(attempts(),archived()));
   return;
  }
  flight=null;dirty=false;owner=uid;status='';
  book=merge(read(key(),{}));
  lastReminder=read('reminder_'+uid,0);
  const local=read('history',[]);
  const rows=(Array.isArray(local)?local:[]).filter(a=>a&&a.localOwner===uid&&Array.isArray(a.subjects)&&Number.isFinite(a.maximum));
  // Old unscoped attempts stay on this browser. Only attributed records sync.
  const legacy=attempts().filter(a=>!a.localOwner);
  restore(recent(rows,legacy,archived()));
  restoreAlbum();
  for(const a of rows.slice(0,3).reverse())if(!book.rows.some(r=>r.id===a.id))book=record(book,a);
  void sync();
 }
 function save(next,announce=false){
  const award=announce&&medals.find(([id])=>next.earned.includes(id)&&!book.earned.includes(id));
  book=next;store();const saving=sync();
  if(award)toast('Жаңа медаль',award[1]);
  return saving;
 }
 function mistakes(){
  let mixed=book;
  for(const a of attempts().slice(0,3).reverse())if(!a.localOwner&&a.questions?.length)mixed=record(mixed,a);
  return mixed;
 }
 function counter(n){
  if(n===null)return '';
  return n>0?'ҰБТ-ға '+n+' күн қалды':n===0?'Бүгін ҰБТ':'Күнді жаңарт';
 }
 function calendarView(){
  const days=revisionCalendar(book,subjects());
  if(!days.some(Boolean))return '';
  const today=trainingDay();
  return `<details class="review-calendar"><summary>Қайталау кестесі <span>${days[0]?'Бүгін · '+days[0]:days[1]?'Ертең · '+days[1]:days.findIndex(Boolean)+' күннен кейін'}</span></summary>
   <div>${days.map((n,i)=>`<span class="${n?'due':''}"><b>${n||'–'}</b><small>${i?dateOf(today+i).slice(5).split('-').reverse().join('.'):'Бүгін'}</small></span>`).join('')}</div>
   <p>Қате сұрақты бүгін түзет. Дұрыс жауап берген сайын келесі қайталауға дейінгі уақыт 1, 3, кейін 7 күнге ұзарады. Белгіленген дұрыс жауап ертең қайтады.</p></details>`;
 }
 function card(){
  const {tasks,daysLeft,full,next}=current(),{goal}=book.prefs;
  const done=tasks.filter(t=>t.done).length;
  const lead=goal?(full?full.score+' / '+goal+' балл':'Мақсат · '+goal+' балл'):'Мақсат қою';
  return `<section class="day-plan" aria-label="Жеке оқу жоспары">
   <div class="plan-caption"><h2>Бүгінгі жоспар <small>${done}/${tasks.length}</small></h2>
   <button data-action="plan-settings">${icon('target')}${lead}</button></div>
   ${goal&&full?`<progress max="${goal}" value="${Math.min(goal,full.score)}" aria-label="ҰБТ мақсатына дейінгі прогресс"></progress>`:''}
   ${daysLeft!==null||goal&&full?`<div class="plan-sub">${[counter(daysLeft),goal&&full?(full.score>=goal?'Мақсатыңа жеттің!':'Тағы '+(goal-full.score)+' балл'):''].filter(Boolean).join(' · ')}</div>`:''}
   <div class="plan-steps">${tasks.map((t,i)=>`<button class="plan-step ${t===next?'now':t.done?'done':''}" data-action="plan-task" data-step="${t.type}" ${t.done?'disabled':''}>
    <i>${t.done?icon('check'):i+1}</i><span><b>${esc(t.label)}</b><small>${esc(t.detail)}</small></span>${t.done?'':icon(t===next?'arrow':'chevron')}</button>`).join('')}</div>
   ${next?'':'<p class="plan-sub">Бүгінгі жоспар орындалды. Ертең жаңа тапсырмалар ашылады.</p>'}
   ${calendarView()}
   <div class="plan-foot"><button data-action="plan-medals">${icon('spark')}Медальдар · ${book.earned.length}/${medals.length}</button>
    <button data-action="nav" data-page="grants">${icon('chart')}Грант</button>
    <button data-action="plan-settings" aria-label="Еске салу уақытын баптау">${icon('clock')}${book.prefs.time||'Еске салу'}</button></div>
  </section>`;
 }
 function header(title){
  return `<div class="row between"><h2 id="modal-title">${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div>`;
 }
 function settings(){
  const p=book.prefs;
  show(`<div class="plan-dialog">${header('Жеке жоспар')}
   <label class="field">ҰБТ мақсаты · 1–140 балл<input id="plan-goal" type="number" inputmode="numeric" min="1" max="140" value="${p.goal||''}" placeholder="Мысалы, 120"></label>
   <label class="field">ҰБТ тапсыратын күнің<input type="date" id="plan-date" value="${p.date}" min="${dateOf(trainingDay())}" max="2099-12-31"></label>
   <label class="field">Еске салу · Алматы уақыты<input type="time" id="plan-time" value="${p.time}"></label>
   ${owner==='guest'?'<p>Telegram арқылы еске салу үшін боттан кір.</p>':`<label class="plan-telegram">
    <span><b>Telegram-ға хабарлама алу</b><small>Жоспар аяқталмаса, бот күніне бір рет жазады. Қолданба жабық болса да келеді.</small></span>
    <input type="checkbox" role="switch" id="plan-telegram" ${p.telegram?'checked':''}></label>`}
   <p>Уақытты бос қалдырсаң, еске салу өшеді. Күнтізбеге қосылған ескертулерді бөлек өшір.</p>
   ${p.time?button('Күнтізбеге жүктеу (.ics)','plan-calendar','secondary wide')+'<p>Сақталған уақыт бойынша күн сайын ҰБТ күніне дейін, күн көрсетілмесе 30 күнге. Файлды күнтізбеңе қос. Кейін өзгерістерді күнтізбеде бөлек жаса.</p>':''}
   <p id="plan-error" role="alert"></p>
   ${button('Сақтау','plan-save','wide')}
   <div class="plan-controls">${button('Диагностиканы бастау','plan-diagnose','secondary wide')}
   ${button('Грант шегін тексеру','plan-grant','secondary wide')}</div>
   ${owner==='guest'?'<p>Қонақ жоспары осы құрылғыда сақталады.</p>':`<button class="text-link" data-action="plan-sync">${icon('refresh')}${status||'Жоспарды жаңарту'}</button>`}
   </div>`);
 }
 function grantDialog(){
  const p=book.prefs,{full}=current(),check=grant(full,p);
  const result=check?`<section class="plan-comparison"><h3>${full.score} / 140 · соңғы толық сынақ</h3>
   <p>${check.gap?'Жалпы шекке '+check.gap+' балл жетпейді.':'Жалпы шекке жеттің.'} Шек — ${check.minimum} балл.</p>
   <p>${check.missing.length?'Пәндік шекке жетпегені — '+check.missing.map(s=>esc(SUBJECTS[s.subject])+' (тағы '+s.gap+' балл)').join(', ')+'.':'Бес пәннің де шегіне жеттің.'}</p>
   ${check.difference===null?'':`<p><b>${esc(p.program||'Таңдаған бағдарламаң')}</b> · ${p.cutoff} балл. ${check.difference===0?'Өткен жылғы балмен тең.':Math.abs(check.difference)+' балл '+(check.difference<0?'төмен.':'жоғары.')}</p>`}
   </section>`:full?'':'<p>Салыстыру үшін осы бес пәннен толық ҰБТ сынағын тапсыр. Қысқа тест балы қолданылмайды.</p>';
  show(`<div class="plan-dialog">${header('Грантқа дайындық')}
   ${result}
   <button class="text-link" data-action="nav" data-page="grants">Грант навигаторын ашу →</button>
   <label class="field">Бағыт немесе оқу орны · 2026<select id="plan-track"><option value="">Таңда</option>${Object.entries(tracks).map(([id,[name,min]])=>`<option value="${id}" ${id===p.track?'selected':''}>${name} · ${min}</option>`).join('')}</select></label>
   <label class="field">ЖОО мен бағдарлама (міндетті емес)<input id="plan-program" maxlength="72" placeholder="Мысалы, B057" value="${esc(p.program)}"></label>
   <label class="field">Өткен жылғы гранттың өту балы<input type="number" id="plan-cutoff" inputmode="numeric" min="1" max="140" placeholder="Өзің білсең, енгіз" value="${p.cutoff||''}"></label>
   <p id="plan-error" role="alert"></p>
   ${button(full?'Салыстыру':'Таңдауды сақтау','plan-compare','wide')}
   ${full?'':button('Толық сынаққа өту','plan-full','secondary wide')}
   <p>Бұл — бағдар. Конкурсқа қатысу шегі грант алуға кепілдік бермейді. ЖОО жоғары шек белгілей алады. Квота мен конкурс өзгеріп отырады.</p>
   <p><a href="https://www.gov.kz/org/sci/press/news/details/1256968" target="_blank" rel="noopener">2026 жылғы жалпы шектер</a> · <a href="https://testcenter.kz/?page_id=23360" target="_blank" rel="noopener">Пәндік шектер</a> · <a href="https://testcenter.kz/?page_id=23112" target="_blank" rel="noopener">ҰТО деректері</a></p></div>`);
 }
 function shelf(){
  return `<section class="medal-shelf">${medals.map(([id,title,text,symbol])=>{
   const won=book.earned.includes(id);
   return `<div class="study-medal ${won?'earned':''}"><i>${icon(symbol)}</i><span><b>${title}</b><small>${text}</small></span>${icon(won?'check':'lock')}</div>`;
  }).join('')}</section>`;
 }
 function tick(){
  if(trainingDay()!==day){day=trainingDay();paint();}
  if(book.prefs.telegram||!book.prefs.time||day===lastReminder||!canRemind()||new Date(Date.now()+18000000).toISOString().slice(11,16)<book.prefs.time)return;
  const state=current();
  if(!reminder(state,book.prefs,Date.now(),lastReminder))return;
  lastReminder=day;try{write('reminder_'+owner,day);}catch{}
  toast('Жоспарды жалғастыр',state.next.label+' · '+state.next.detail,true);
 }
 async function action(name,target){
  const field=id=>document.querySelector('#plan-'+id);
  const error=msg=>{field('error').textContent=msg;};
  if(name==='plan-settings')return settings();
  if(name==='plan-grant')return grantDialog();
  if(name==='plan-medals')return show(header('Медальдар · '+book.earned.length+' / '+medals.length)+shelf());
  if(name==='plan-sync'){target.disabled=true;await sync();if(target.isConnected&&document.querySelector('#modal')?.open)settings();return;}
  if(name==='plan-calendar'){
   const data=calendar(book.prefs,Date.now(),link);
   if(!data)return error('Келесі ескерту үшін күн мен уақытты жаңарт.');
   const a=document.createElement('a');
   a.download='talapker.ics';a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return;
  }
  if(name==='plan-save'||name==='plan-compare'){
   const compare=name==='plan-compare',id=compare?'cutoff':'goal';
   const changes=compare?{track:field('track').value,program:field('program').value}:{time:field('time').value,date:field('date').value};
   if(compare&&!changes.track)return error('Бағытыңды таңда.');
   if(!field(id).checkValidity())return error('1 мен 140 арасындағы бүтін санды енгіз.');
   if(!compare&&((!field('date').checkValidity()&&field('date').value!==book.prefs.date)||!field('time').checkValidity()))return error('Күн мен уақытты тексер.');
   if(!compare){
    changes.telegram=!!field('telegram')?.checked&&!!changes.time;
    if(!changes.time&&field('telegram')?.checked&&!book.prefs.telegram)return error('Еске салатын уақытты таңда.');
    if(changes.telegram&&changes.date&&changes.date<dateOf(trainingDay()))return error('ҰБТ күні өтіп кетті. Күнді жаңарт немесе өшір.');
    if(changes.telegram&&!book.prefs.telegram){
     const app=window.Telegram?.WebApp,uid=owner;
     target.disabled=true;
     const allowed=app?.initDataUnsafe?.user?.allows_write_to_pm===true||await new Promise(resolve=>{
      if(!app?.requestWriteAccess)return resolve(false);
      try{app.requestWriteAccess(result=>resolve(result===true));}catch{resolve(false);}
     });
     if(!target.isConnected||uid!==owner)return;
     target.disabled=false;
     if(!allowed)return error('Telegram-да ботқа хабарлама жіберуге рұқсат бер. Қажет болса, боттан Start басып, қайта кір.');
    }
   }
   const wasTelegram=book.prefs.telegram;
   const prefs=preferences({...book.prefs,...changes,[id]:Number(field(id).value),updated:Date.now()});
   const saving=save(merge(book,{prefs}));
   if(compare)return grantDialog();
   if(wasTelegram||prefs.telegram){
    const ready=prefs.telegram?connection?.reminderServiceReady?.():false;
    target.disabled=true;target.textContent='Сақталуда…';
    await saving;
    const serviceReady=await ready;
    if(!target.isConnected||!document.querySelector('#modal')?.open)return;
    target.disabled=false;target.textContent='Сақтау';
    if(status!=='Аккаунтта сақталды')return error('Telegram кестесін сервер растамады. Интернетті тексеріп, қайта сақта.');
    close();paint();
    if(prefs.telegram&&!serviceReady){
     toast('Кесте сақталды','Telegram қызметі әзірге расталмады. Қосылған соң бот жазады.');return;
    }
    toast(prefs.telegram?'Telegram еске салғышы қосылды':'Telegram еске салғышы өшті',prefs.telegram?prefs.time+' · Алматы уақыты':'');return;
   }
   close();paint();toast('Жоспар сақталды',prefs.time?'Еске салу уақыты · '+prefs.time:'');return;
  }
  if(name==='plan-full'||name==='plan-diagnose'){close();return setup(name==='plan-full'?'full':'diagnostic');}
  if(name==='plan-task'){
   const task=current().tasks.find(t=>t.type===target.dataset.step&&!t.done);
   if(!task)return paint();
   if(task.type==='quiz')return quiz();
   return setup(task.type,task.subject);
  }
 }
 window.addEventListener('online',()=>void sync());
 return {connect,card,tick,action,album,owner:()=>owner,home:()=>({...current(),goal:book.prefs.goal}),
  profileReady:()=>{if(book.prefs.telegram&&syncedSubjects!==subjects().join(','))void sync();},
  practice(questions,missed,unsure){
   const next=rehearse(book,questions,missed.map(q=>q.id),unsure);
   if(next!==book)save(next);
  },
  hasMistakes:()=>pending(mistakes(),subjects()).length>0,
  questions:bank=>reviewQuestions(mistakes(),subjects(),bank),
  record:a=>{
   if(a.localOwner!==owner)return [];
   const before=album();
   save(record(book,a),true);
   return newAwards(before,album());
  },
  quizDone:attempt=>{
   if(attempt.owner!==owner||!attempt.answered.length||!attempt.answered.every(Boolean))return;
   const today=trainingDay();
   const before=album();
   save(merge(book,{quiz:today,days:[today],album:quizAlbum(attempt)}),true);
   return newAwards(before,album());
  }
 };
}

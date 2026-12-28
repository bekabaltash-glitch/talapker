import {LIVE_SECONDS,validLiveCode,liveMillis,liveRanking} from './live-quiz-model.js';

export function liveQuizUI({onFinish=()=>0,button,esc,paint,account,limits,link,load,remember,lastRoom,toast,observe=()=>{},cue=()=>{},soundButton=()=>'',planOffer=()=>''}){
 let code='',uid='',room=null,round=null,players=[],answer='',error='',busy=false;
 let draftCode='',draftName='',watchRoom,watchRound,watchedIndex=-1,generation=0;
 let credited=false,worldXP=0;
 let revealed=new Map(),pending=new Set(),announcedIndex=-1;
 const remaining=()=>{
  const at=liveMillis(round?.openedAt);
  return at===null?null:Math.max(0,Math.ceil((at+LIVE_SECONDS*1000-Date.now())/1000));
 };
 function stop(){
  generation++;credited=false;worldXP=0;
  watchRoom?.();watchRound?.();watchRoom=watchRound=null;
  code=uid=answer=error='';room=round=null;busy=false;players=[];watchedIndex=-1;
  revealed=new Map();pending=new Set();announcedIndex=-1;
 }
 function prepare(value){if(validLiveCode(value))draftCode=value;}
 function announceVerdict(){
  if(room?.phase!=='reveal'||room.hostUid===uid||room.index===announcedIndex)return;
  const result=revealed.get(room.index);
  const mine=result?.answers.find(row=>row.id===uid);
  if(!mine)return;
  announcedIndex=room.index;
  cue(mine.choice===result.correct?'correct':'incorrect');
 }
 function finishWorld(){
  if(credited||room?.phase!=='finished'||room.hostUid===uid||revealed.size!==room.index+1)return;
  const mine=liveRanking(players,[...revealed.values()]).find(p=>p.id===uid);
  if(!mine?.correct)return;
  credited=true;
  worldXP=onFinish(uid,code+'-'+(liveMillis(room.createdAt)??''),mine.correct);
 }
 function syncResults(api,roomCode,index,current){
  for(let i=0;i<=index;i++){
   if(revealed.has(i)||pending.has(i))continue;
   pending.add(i);
   api.readRevealedRound(roomCode,i).then(result=>{
    if(current!==generation)return;
    if(result){
     revealed.set(i,result);finishWorld();
     announceVerdict();
    }
    else error='Рейтинг әлі дайын емес. Қайта жүктеп көр.';
    paint();
   }).catch(()=>{
    if(current!==generation)return;
    error='Рейтинг жүктелмеді. Қайта жүктеп көр.';
    paint();
   }).finally(()=>{if(current===generation)pending.delete(i);});
  }
 }
 function connect(api,joined,current){
  code=joined.code;uid=joined.uid;
  draftCode=code;remember(uid,code);
  const failed=e=>{if(current===generation){error=e.code==='permission-denied'?'Бөлме жабылды немесе мерзімі аяқталды.':e.message;paint();}};
  watchRoom=api.watchLiveRoom(code,(kind,data)=>{
   if(current!==generation)return;
   if(kind==='players'){players=data;finishWorld();paint();return;}
   const previous=room;
   room=data;finishWorld();
   if(previous&&(room.phase!==previous.phase||room.index!==previous.index)){
    if(room.phase==='question')cue('start');
    if(room.phase==='reveal'&&room.hostUid===uid)cue('reveal');
    if(room.phase==='finished')cue('finish');
   }
   if(room.index!==watchedIndex){
    watchRound?.();
    watchedIndex=room.index;round=null;answer='';
    if(room.index>=0){
     const index=room.index;
     watchRound=api.watchLiveRound(code,index,uid,(part,value)=>{
      if(current!==generation||watchedIndex!==index)return;
      if(part==='round'){
       round=value;
       if(round?.revealedAt)syncResults(api,code,index,current);
      }else answer=value;
      paint();
     },failed);
    }
   }
   announceVerdict();
   if(room.index>=0)syncResults(api,code,room.phase==='question'?room.index-1:room.index,current);
   paint();
  },failed);
 }
 async function run(operation){
  if(busy)return;
  const current=generation;
  busy=true;error='';paint();
  try{
   const api=await load();
   if(current===generation)await operation(api,current);
  }
  catch(e){if(current===generation){error=e.code==='permission-denied'?'Бұл әрекет қолжетімсіз. Бөлме күйін қайта тексер.':e.message;}}
  finally{if(current===generation){busy=false;paint();}}
 }
 const enter=(nickname,roomCode)=>run(async(api,current)=>{
  const joined=await api.joinLiveRoom(roomCode,nickname);
  if(joined.joined)observe('live_join',joined.code,0,joined.uid);
  if(current===generation)connect(api,joined,current);
 });
 function edit(id,value){
  if(id==='live-code')draftCode=value.toUpperCase().replace(/\s/g,'');
  if(id==='live-name')draftName=value;
 }
 async function act(action,target){
  if(action==='live-create')return run(async(api,current)=>{
   const joined=await api.createLiveRoom();
   observe('live_create',joined.code,0,joined.uid);
   if(current===generation)connect(api,joined,current);
  });
  if(action==='live-resume')return enter(draftName,target.dataset.code);
  if(action==='live-switch'){stop();draftCode='';paint();return;}
  if(action==='live-copy'){
   try{await navigator.clipboard.writeText(link(code));toast('Бөлме сілтемесі көшірілді');}
   catch{const input=document.querySelector('#live-link');input?.focus();input?.select();}
   return;
  }
  if(action==='live-ranking-retry')return run(async(api,current)=>{if(room&&room.index>=0)syncResults(api,code,room.phase==='question'?room.index-1:room.index,current);});
  if(action==='live-answer'){
   if(!room||room.phase!=='question'||!remaining()||answer)return;
   const index=room.index,choice=target.dataset.choice;
   return run(async(api,current)=>{
    const saved=await api.saveLiveAnswer(code,index,choice);
    if(current===generation&&room?.index===index){answer=saved;cue('answer');}
   });
  }
  if(['live-open','live-reveal','live-finish'].includes(action)&&room){
   const expected=room,roomCode=code,host=uid;
   return run(async api=>{
    await api.advanceLiveRoom(roomCode,expected,action.slice(5));
    if(action==='live-finish')observe('live_finish',roomCode,0,host);
   });
  }
 }
 function lobby(){
  if(!account())return `<section class="card live-card"><h2>Достарыңмен бір уақытта ойна</h2><p>Бөлме ашу немесе қосылу үшін Mini App-ты Telegram ішінен аш.</p><a href="${esc(link(draftCode))}" class="btn" data-action="open-telegram">Telegram-да ашу</a></section>`;
  const last=lastRoom(account().uid),plan=limits();
  return `<div class="live-grid"><section class="card live-card"><h2>Бөлме аш</h2><p>10 логикалық сұрақ. Әрқайсысына 30 секунд. Күніне ${plan.rooms} бөлме аша аласың. Бір бөлмеге ${plan.capacity} ойыншыға дейін қосылады.</p>${button('Бөлме ашу','live-create','',busy?'disabled':'')}${validLiveCode(last)?button('Соңғы бөлмеге оралу','live-resume','secondary',`data-code="${esc(last)}" ${busy?'disabled':''}`):''}</section><form id="live-join-form" class="card live-card"><h2>Ойынға қосыл</h2><label>Бөлме коды<input id="live-code" value="${esc(draftCode)}" required minlength="8" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD2345"></label><label>Бөлмеде көрінетін атың<input id="live-name" value="${esc(draftName)}" required minlength="2" maxlength="30" autocomplete="off" placeholder="Мысалы, Айша"></label><p class="profile-note">Атыңды бөлмедегілер көреді. Айналымнан кейін жауаптар мен нәтиже бөлме ішінде ашылады.</p><button type="submit" class="btn" ${busy?'disabled':''}>Қосылу</button></form></div>`;
 }
 function board(){
  const ready=revealed.size===room.index+1;
  const rows=ready?liveRanking(players,[...revealed.values()]):[];
  const mine=rows.find(player=>player.id===uid);
  const finished=room.phase==='finished';
  const rankRow=p=>`<li${p.id===uid?' class="live-self"':''}><span>${p.rank}</span><strong>${esc(p.name)}${p.id===uid?' · сен':''}</strong><small>${p.correct} дұрыс</small><b>${p.score}</b></li>`;
  const places=finished?[1,2,3].map(rank=>rows.filter(p=>p.rank===rank)).filter(group=>group.length):[];
  const podium=places.length?`<ol class="arena-podium" aria-label="Жүлделі орындар">${places.map(group=>`<li data-place="${group[0].rank}"><b>${group[0].rank}-орын</b>${group.map(p=>`<strong>${esc(p.name)}${p.id===uid?' · сен':''} <small>· ${p.correct} дұрыс</small></strong>`).join('')}<small>${group[0].score} ұпай</small></li>`).join('')}</ol>`:'';
  const list=finished?rows.filter(p=>p.rank>3):rows;
  return `<section class="card live-card arena-board" ${finished?'data-round-scene="finished"':''} aria-label="Рейтинг"><h2>${finished?'Қорытынды рейтинг':'Аралық рейтинг'}</h2>${mine?`<p class="arena-standing">Сенің орның <strong>${mine.rank} / ${rows.length}</strong> · ${mine.score} ұпай</p>`:''}${ready?'':'<p class="profile-note" role="status">Рейтинг жаңаруда…</p>'}${podium}${list.length?`<ol class="live-ranks">${list.map(rankRow).join('')}</ol>`:''}</section>`;
 }
 function view(){
  if(!code)return `${lobby()}${error?`<p class="error" role="alert">${esc(error)}</p>`:''}${planOffer()}`;
  const host=room?.hostUid===uid,waiting=room?.phase==='lobby',phase=room?.phase;
  const header=`<div class="live-room-bar"><div><small>Бөлме коды</small><strong>${esc(code)}</strong></div>${soundButton()}${button('Басқа бөлме','live-switch','secondary small')}</div>`;
  const alert=error?`<p class="error" role="alert">${esc(error)}</p>${phase==='reveal'||phase==='finished'?button('Рейтингті қайта жүктеу','live-ranking-retry','secondary small'):''}`:'';
  if(!room)return `${header}${alert||'<p role="status">Бөлме ашылуда…</p>'}`;
  if(waiting)return `${header}${alert}<div class="live-grid"><section class="card live-card"><h2>${host?'Қатысушыларды күт':'Жүргізушіні күт'}</h2><p>${host?'Достарыңа кодты немесе сілтемені бер. Бәрі жиналғанда ойынды баста.':'Жүргізуші ойынды бастағанда сұрақ осы жерде ашылады.'}</p>${host?`<label>Шақыру сілтемесі<input id="live-link" value="${esc(link(code))}" readonly></label>${button('Сілтемені көшіру','live-copy','secondary')}${button('Ойынды бастау','live-open','',busy||room.players===0?'disabled':'')}`:''}</section><section class="card live-card"><h2>Қатысушылар · ${room.players}/${room.capacity??30}</h2><ol class="live-names">${players.map(p=>`<li>${esc(p.name)}${p.id===uid?' · сен':''}</li>`).join('')}</ol></section></div>`;
  if(phase==='finished')return `${header}${alert}${worldXP?`<button class="world-receipt" data-action="world-return">+${worldXP} XP <span>Әлем картасы →</span></button>`:''}${board()}`;
  if(!round?.options)return `${header}${alert}<p role="status">Сұрақ жүктелуде…</p>`;
  const reveal=phase==='reveal',seconds=remaining();
  const result=revealed.get(room.index);
  let feedback=answer?'Жауабың қабылданды. Жүргізуші нәтижені ашады.':'';
  if(reveal&&!host&&result){
   const roundScore=liveRanking(players,[result]).find(player=>player.id===uid);
   if(roundScore)feedback=roundScore.correct?`Дұрыс! +${roundScore.score} ұпай`:answer?'Қате жауап · 0 ұпай.':'Жауап берілмеді.';
  }
  return `${header}${alert}<section class="card live-card live-question" data-round-scene="${room.index}-${phase}-${reveal&&answer&&(result?.correct??round.correct)?answer:''}"><div class="arena-prompt"><div class="row between"><span class="chip purple">${room.index+1} / 10 сұрақ</span>${reveal?'<span class="chip">Айналым аяқталды</span>':`<span class="chip" data-live-clock>${seconds===null?'—':seconds+' с'}</span>`}</div><h2>${esc(round.text)}</h2></div><div class="live-options">${round.options.map((label,i)=>{
   const choice='ABCD'[i],correct=reveal&&choice===(result?.correct??round.correct),picked=answer===choice;
   const verdict=picked&&reveal&&(result?.correct??round.correct)?(correct?'correct':'incorrect'):null;
   return `<button ${verdict?'data-outcome="'+verdict+'"':''} class="live-option arena-choice ${correct?'live-correct':''} ${picked?'live-picked':''}" data-action="live-answer" data-choice="${choice}" aria-pressed="${picked}" ${host||busy||reveal||seconds===null||seconds===0||answer?'disabled':''}><b>${choice}</b><span>${esc(label)}</span>${correct?'<small>Дұрыс жауап</small>':verdict==='incorrect'?'<small>× Қате жауап</small>':picked?'<small>Сенің жауабың</small>':''}</button>`;
  }).join('')}</div>${feedback?`<p class="arena-feedback" role="status">${esc(feedback)}</p>`:''}${host?(reveal?button(room.index===9?'Ойынды аяқтау':'Келесі сұрақ',room.index===9?'live-finish':'live-open','',busy?'disabled':''):button('Жауап пен рейтингті ашу','live-reveal','',busy||seconds!==0?'disabled':'')):''}${!host&&!reveal?`<p class="profile-note" data-live-wait${seconds!==0?' hidden':''}>Уақыт бітті. Жүргізуші рейтингті ашады.</p>`:''}</section>${reveal?board():''}`;
 }
 function tick(doc){
  if(room?.phase!=='question')return;
  const seconds=remaining(),clock=doc.querySelector('[data-live-clock]');
  if(!clock||seconds===null)return;
  clock.textContent=seconds+' с';
  clock.classList.toggle('live-last-seconds',seconds<=5);
  if(seconds!==0)return;
  doc.querySelectorAll('[data-action="live-answer"]').forEach(target=>target.disabled=true);
  const reveal=doc.querySelector('[data-action="live-reveal"]');
  if(reveal&&!busy)reveal.disabled=false;
  const wait=doc.querySelector('[data-live-wait]');
  if(wait)wait.hidden=false;
 }
 return {prepare,stop,edit,enter,act,view,tick};
}

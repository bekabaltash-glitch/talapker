const roles={
 citizen:['Тұрғын','Түнде демал. Күндіз талқылауға қатысып, күдіктіге дауыс бер.','♙'],
 detective:['Комиссар','Бір ойыншыны тексер. Оның қай жақта екенін таңертең тек сен көресің.','♞'],
 doctor:['Дәрігер','Бір адамды қорға. Бір ойыншыны екі түн қатарынан қорғай алмайсың.','✚'],
 mafia:['Мафия','Мафиямен бірге бір ойыншыны таңда. Топ дауысы тең болса, Дон шешеді.','♠'],
 don:['Дон','Мафияға жетекшілік ет. Мафия дауысы тең түссе, сенің таңдауың шешеді.','♛'],
 maniac:['Маньяк','Жеке ойнайсың. Түнде бір адамды таңда. Соңында мафиясыз бір тұрғынмен қалсаң, жеңесің.','♦']
};
const names={night:'Түн',day:'Талқылау',vote:'Дауыс беру',end:'Қорытынды',lobby:'Күту бөлмесі'};
const teams={town:'Қала',mafia:'Мафия',maniac:'Маньяк',draw:'Тең ойын'};
const lines=['№@ күдікті сияқты.','№@ ойыншысына сенемін.','№@, сен не ойлайсың?','№@ мені қорғады.','Мен тұрғынмын.','Мен комиссармын.','Дауыс беруге асықпайық.','Мен келіспеймін.'];
const rank=w=>w>=25?'Қала аңызы':w>=10?'Түн шебері':w>=3?'Із кесуші':w?'Бақылаушы':'Жаңа ойыншы';
const valid=s=>/^[A-HJ-NP-Z2-9]{8}$/.test(s);
const btn=(a,label,extra='',cls='')=>`<button class="mf-btn ${cls}" data-action="mf-${a}" ${extra}>${label}</button>`;
const num=n=>String(n).padStart(2,'0');
const message=m=>lines[m.line].replace('@',m.target);
const reportNames={bully:'Қысым көрсету',spam:'Спам',cheat:'Әділетсіз ойын'};
export const mafiaBanner=()=>`<button class="mf-banner" data-action="nav" data-page="mafia"><span><small>6–12 ОЙЫНШЫ</small><b>Мафия</b></span><span>Қалаға кіру →</span></button>`;

export function createMafia(host){
 const {esc,paint,account,active,toast,open,close}=host;
 let data=null,session='',uid='',error='',invite='',focusSeat=0,revealed=false,tab='play';
 let waiting=false,polling=false,generation=0,offset=0,nextPoll=0,leaders=[],reports=[],selected=0;
 function reset(){
  generation++;data=null;session='';error='';uid='';focusSeat=0;selected=0;tab='play';
  waiting=polling=revealed=false;leaders=[];reports=[];nextPoll=0;
 }
 function stop(){reset();invite='';}
 function prepare(code){if(valid(code))invite=code;}
 const link=code=>host.url+'=mafia_'+code;
 const seconds=()=>Math.max(0,Math.ceil(((data?.room?.until||0)-Date.now()-offset)/1000));
 const clock=()=>num(Math.floor(seconds()/60))+':'+num(seconds()%60);
 function award(d){
  if(!d.reward||host.read('mafiaWin_'+uid,'')===d.reward)return;
  host.earn(uid,d.reward);
  try{host.write('mafiaWin_'+uid,d.reward);}catch{}
 }
 async function send(action='sync',extra={},silent=false){
  if(!active()||!account()?.telegram)return;
  if(account().uid!==uid){reset();uid=account().uid;}
  if(waiting||silent&&polling)return;
  const run=++generation;
  if(silent)polling=true;else{waiting=true;polling=false;}
  const r=data?.room;
  const payload={action,code:r?.code,turn:r?.turn,...extra};
  const previous=JSON.stringify(data);
  try{
   const request=async retry=>{
    const key=retry||action==='create'?'':session;
    const idToken=key?undefined:await host.token(uid);
    if(run!==generation)return;
    const res=await host.post({...payload,session:key,idToken});
    if(res.status===401&&!retry&&key)return request(true);
    const d=await res.json();
    if(!res.ok)throw Error(d.error==='SESSION'?'Telegram арқылы қайта кір.':d.error==='SERVER_OFFLINE'?'Қала сервері әзірге қолжетімсіз.':d.error||'Әрекет орындалмады.');
    return d;
   };
   const d=await request(false);
   if(run!==generation||!active()||uid!==account()?.uid)return;
   if(d.session){session=d.session;delete d.session;}
   const failed=!!error;error='';
   if(d.reports){reports=d.reports;tab='reports';paint();return;}
   if(d.leaders){leaders=d.leaders;delete d.leaders;tab='board';}
   offset=d.now-Date.now();delete d.now;
   data=d;award(d);
   if(d.room)invite='';
   const changed=r?.code!==d.room?.code||r?.turn!==d.room?.turn;
   if(changed){
    selected=0;focusSeat=0;
    if(r?.code!==d.room?.code||!r?.role)revealed=false;
    const phase=d.room?.phase;
    if(phase&&phase!=='lobby')host.cue(({night:'incorrect',day:'reveal',vote:'next',end:'finish'})[phase]);
   }
   if(action==='report')toast('Шағым жіберілді. Ойыншы бұғатталды.');
   if(!silent||failed||previous!==JSON.stringify(data)){
    paint();
    host.afterPaint?.(changed);
   }
  }catch(e){
   if(run!==generation)return;
   const msg=e.name==='AbortError'||e.name==='TimeoutError'||e.name==='TypeError'?'Байланыс үзілді. Қайта қосылып жатырмыз.':e.message;
   if(!silent||error!==msg){error=msg;paint();}
  }finally{
   if(run===generation){
    waiting=polling=false;
    nextPoll=Date.now()+(error?5000:data?.room&&data.room.phase!=='end'?2200:9000);
   }
  }
 }
 function tick(doc){
  if(!active()||doc.hidden||!account()?.telegram)return;
  const timer=doc.querySelector('[data-mf-time]');
  if(timer)timer.textContent=clock();
  if(tab!=='play'||waiting||polling||doc.activeElement?.id==='mf-code')return;
  if(uid!==account().uid||Date.now()>=nextPoll||!error&&timer&&!seconds())void send('sync',{},true);
 }
 function help(){
  open(`<div class="mf-help"><h2 id="modal-title">Қала ережелері</h2>
   <p>6–12 ойыншы. Түнде рөліңе сай әрекет жаса. Күндіз 50 секунд талқылап, 30 секундта бір адамды таңда. Дауыстар тең болса, ешкім шықпайды.</p>
   <p>Қала барлық қарсыласты шығарса жеңеді. Маньяк жоқ кезде мафияның саны қалған тұрғындармен теңессе, мафия жеңеді. 10 айналымнан кейін тең ойын.</p>
   ${Object.values(roles).map(([name,desc,icon])=>`<p><b>${icon} ${name}</b> · ${desc}</p>`).join('')}
   <p>Маньяк 9 адамнан, үшінші мафия 10 адамнан бастап қосылады. Жеңген жақтағы белсенді ойыншыға +40 XP. Ойын кезінде шығып кетсең, жеңіс есептелмейді.</p>
   <p>Рейтингте бүркеншік атың ғана көрінеді. Шағым беру үшін ойыншының жанындағы «•••» батырмасын бас.</p>${btn('close','Түсіндім','','gold')}</div>`);
 }
 function entry(){
  const tier=host.tier();
  const subscribed=tier==='plus'||tier==='pro';
  const left=data?Math.max(0,data.roomLimit-data.createdToday):0;
  return `<section class="mf-poster"><small>ТҮНГІ ҚАЛА &nbsp; / &nbsp; 6–12 АДАМ</small><h2>Мафия</h2>
   <p>Қала ұйқыға кеткенде<br>кімге сенесің?</p>
   ${btn('help','Ойын ережесі ↗','','ghost')}</section>
   ${!account()?.telegram?`<p class="mf-panel">Достарыңмен ойнау үшін Telegram арқылы кір.</p><a class="mf-btn gold" href="${esc(invite?link(invite):host.url)}" data-action="open-telegram">Telegram-да ашу</a>`:!data?`<p>${error?'Сервер жауабын күтіп отырмыз.':'Қалаға қосылып жатырмыз…'}</p>`:`
   <section class="mf-panel"><small>${esc(data.name)} · ${rank(data.wins)}</small>
   ${subscribed?`<div class="mf-row"><b>${tier==='pro'?'Pro':'Plus'} · Бүгін ${left} / ${data.roomLimit} бөлме қалды</b></div>
   <p>${left?'Ашық және жеке бөлмелер бірге есептеледі.':'Бүгін басқа бөлмеге қосыла аласың.'} Лимит Алматы уақытымен 00:00-де жаңарады.</p></section>
   <div class="mf-row">${btn('create','＋ Ашық бөлме','data-visibility="public" '+(left?'':'disabled'),'gold')}${btn('create','Жеке бөлме','data-visibility="private" '+(left?'':'disabled'))}</div>`:`<h3>Бөлмеге тегін қосыл</h3>
   <p>Plus немесе Pro жазылымымен күніне ${data.roomLimit} бөлме аша аласың.</p>
   <button class="mf-btn" data-action="nav" data-page="payments">Жазылымдарды көру</button></section>`}
   <div class="mf-row"><input id="mf-code" value="${esc(invite)}" placeholder="Бөлме коды" aria-label="Бөлме коды" autocomplete="off" autocapitalize="characters" maxlength="8">${btn('join','Қосылу','',subscribed&&left?'':'gold')}</div>
   <section class="mf-panel"><div class="mf-row"><h3>Ашық бөлмелер</h3>${btn('sync','Жаңарту','','compact')}</div>
   ${data.rooms?.length?data.rooms.map(room=>`<div class="mf-row"><b>${room.code} · ${room.count}/12</b>${btn('join','Кіру','data-code="'+room.code+'"','compact')}</div>`).join(''):'<p>Әзірге ашық бөлме жоқ. Кодың болса, жоғарыға енгіз.</p>'}</section>`}`;
 }
 function roster(r){
  return `<div class="mf-people">${r.people.map(p=>{
   const target=(r.phase!=='night'||revealed)&&r.targets.includes(p.seat),isMe=p.seat===r.seat;
   const title=isMe?'Сен':p.host&&r.phase==='lobby'?'Бөлме иесі':p.name;
   const info=p.role&&(revealed||r.winner)?roles[p.role][0]:!p.alive?'Бақылаушы':p.voted?'Дауыс берді':p.blocked?'Бұғаттаулы':'';
   return `<div class="mf-seat ${p.alive?'':'out'} ${target?'can':''} ${r.picked===p.seat?'chosen':''}">
    <button class="mf-select" data-action="mf-pick" data-target="${p.seat}" ${target?'':'disabled'}>
     <strong>${num(p.seat)}</strong><span>${esc(title)}<small>${info}</small></span></button>
    ${isMe?'':btn('safety','•••',`data-target="${p.seat}" aria-label="№${p.seat} · Шағым немесе бұғаттау"`,'dots')}</div>`;
  }).join('')}</div>`;
 }
 function chat(r){
  const messages=r.chat.filter(m=>m.round===r.round).slice(-16);
  return `<section class="mf-panel"><h3>Қала чаты</h3><p>Дайын сөзді таңда. Жеке деректерді жіберу мүмкін емес.</p>
   <div class="mf-chat">${messages.map(m=>`<div><b>№${num(m.seat)}</b> ${message(m)}</div>`).join('')||'Әзірге хабар жоқ'}</div>
   ${r.alive?`<select id="mf-target" aria-label="Кім туралы?"><option value="">Ойыншыны таңда</option>${r.people.filter(p=>p.alive&&p.seat!==r.seat).map(p=>`<option value="${p.seat}" ${selected===p.seat?'selected':''}>№${num(p.seat)} · ${esc(p.name)}</option>`).join('')}</select>
    <div class="mf-lines">${lines.map((s,i)=>btn('say',s.replace('@',selected||'…'),'data-line="'+i+'" '+(!selected&&i<4?'disabled':''),'compact')).join('')}</div>`:''}</section>`;
 }

 function roomView(r){
  const end=r.phase==='end',lobby=r.phase==='lobby',day=r.phase==='day';
  const title=end?(r.winner==='draw'?teams.draw:teams[r.winner]+' жеңді'):names[r.phase];
  const role=roles[r.role];
  const info=()=>!r.alive?'Енді сен бақылаушысың.':r.picked?'№'+num(r.picked)+' таңдалды.':day?'Кімге сенесің? Чатта талқыла.':
   r.phase==='vote'?'Бір ойыншыға дауыс бер. Таңдау бір рет қабылданады.':revealed?role[1]:'Рөліңді өзің ғана көретіндей аш.';
  const last=r.log.at(-1);
  return `<section class="mf-poster small ${day||r.phase==='vote'?'day':''}" data-mf-phase="${r.phase}">
   <small>${lobby?(r.public?'АШЫҚ':'ЖЕКЕ')+' БӨЛМЕ':r.round+'-АЙНАЛЫМ'} · ${r.people.filter(p=>p.alive).length}/${lobby?12:r.people.length} АДАМ</small>
   <h2>${title}</h2>${lobby?`<b class="mf-code">${r.code}</b>`:end?'':`<b data-mf-time>${clock()}</b>`}</section>
  ${lobby?`<div class="mf-row">${btn('share','Дос шақыру ↗','','gold')}${btn('copy','Кодты көшіру')}</div>
   <p>${r.people.length<6?'Бастауға тағы '+(6-r.people.length)+' адам керек.':r.host?'Барлығы дайын болса, ойынды баста.':'Бөлме иесінің ойынды бастауын күт.'} Бөлме иесі шықса немесе бір минут байланысқа шықпаса, бөлме жабылады.</p>
   ${r.host?btn('start','Ойынды бастау',r.people.length<6?'disabled':'','gold'):''}`:
   end?`<div class="mf-panel"><h3>${r.won?'Жеңіс · +40 XP':r.winner==='draw'?'Тең ойын':'Матч аяқталды'}</h3>
    <p>Сенің рөлің — ${role[0]}. ${r.won?'Ұпай әлем картасына қосылды. Атағың — '+rank(data.wins)+'.':''}</p>${btn('leave','Бөлмелерге оралу','','gold')}<button class="mf-btn" data-action="world-return">Әлем картасына</button></div>`:
   `<section class="mf-role"><button data-action="mf-role" aria-expanded="${revealed}"><i>${revealed?role[2]:'?'}</i><b>${revealed?role[0]:'Рөлді ашу'}</b><small>${revealed?'Жасыру':'Тек саған'} ↗</small></button>
   <p>${info()}</p>${revealed&&r.checks?.length?`<p>Тексеру · ${r.checks.map(c=>'№'+c.seat+' — '+teams[c.side]).join(', ')}</p>`:''}</section>`}
   ${last?`<div class="mf-note">${last.phase==='night'?'Түн':last.phase==='vote'?'Дауыс беру':'Бөлмеден шықты'} · ${last.out.length?last.out.map(n=>'№'+num(n)).join(', ')+' ойыннан шықты':'Ешкім шықпады'}</div>`:''}
   ${day?chat(r):''}
   ${roster(r)}
   <div class="mf-row">${btn('help','Ереже','','compact')}${end?'':btn('exit','Бөлмеден шығу','','compact')}</div>`;
 }
 function stats(){
  return `<section class="mf-panel"><h3>${esc(data.name)} · ${rank(data.wins)}</h3>
   <div class="mf-stats"><span><b>${data.played}</b>Ойын</span><span><b>${data.wins}</b>Жеңіс</span><span><b>${data.xp}</b>Мафия XP</span></div>
   <p>1 жеңіс · Бақылаушы<br>3 жеңіс · Із кесуші<br>10 жеңіс · Түн шебері<br>25 жеңіс · Қала аңызы</p></section>
   <section class="mf-panel"><h3>Үздік 20 ойыншы</h3>${leaders.map((p,i)=>`<div class="mf-rank"><b>${i+1}</b> <span>${esc(p.name)}<small>${rank(p.wins)}</small></span>${p.xp} XP</div>`).join('')||'<p>Алғашқы жеңімпазды күтеміз.</p>'}</section>`;
 }
 function view(){
  if(uid&&uid!==account()?.uid)reset();
  const r=data?.room;
  return `<div class="mafia">
   <div class="mf-row mf-toolbar">${host.sound()}${data?btn(tab==='play'?'board':'back',tab==='play'?'Рейтинг':'← Ойын','','compact'):''}
    ${data?.admin?btn('reports','Шағымдар','','compact'):''}</div>
   ${error?`<div class="mf-note" role="alert">${esc(error)} ${btn('sync','Жаңарту','','compact')}</div>`:''}
   ${tab==='board'?stats():tab==='reports'?reports.map(f=>`<section class="mf-panel"><h3>${esc(f.name)} · №${f.seat}</h3><p>${reportNames[f.reason]} · ${f.code}</p>
    ${f.messages.map(m=>`<p>${message(m)}</p>`).join('')}${btn('resolve','24 сағатқа шектеу','data-id="'+esc(f.id)+'" data-ban="yes"')+btn('resolve','Жабу','data-id="'+esc(f.id)+'"')}</section>`).join('')||'<p>Ашық шағым жоқ.</p>':r?roomView(r):entry()}
   </div>`;
 }
 async function act(action,t,doc){
  const a=action.slice(3),r=data?.room,seat=Number(t.dataset.target);
  if(a==='close')return close();
  if(a==='help')return help();
  if(a==='back'){tab='play';paint();return send();}
  if(a==='role'){revealed=!revealed;host.cue('answer');paint();doc.querySelector('.mf-role button')?.classList.add('mf-flip');return;}
  if(a==='share')return host.share('https://t.me/share/url?url='+encodeURIComponent(link(r.code))+'&text='+encodeURIComponent('Талапкер · Мафия ойнайық!'));
  if(a==='copy')return host.copy(r.code);
  if(a==='exit')return open(`<h2 id="modal-title">Бөлмеден шығасың ба?</h2><p>${r.phase==='lobby'?r.host?'Бөлме бәріне жабылады. Ашылған бөлме күндік лимитке кіреді.':'Код арқылы қайта қосыла аласың.':'Шықсаң, матчтағы орның мен жеңіс ұпайын жоғалтасың.'}</p>${btn('leave','Шығу')+btn('close','Қалу')}`);
  if(a==='safety'){
   focusSeat=seat;
   const p=r.people.find(q=>q.seat===seat);
   return open(`<div class="mf-help"><h2 id="modal-title">№${num(seat)} · ${esc(p.name)}</h2>
    ${btn('block',p.blocked?'Бұғаттан шығару':'Бұғаттау','data-block="'+(!p.blocked)+'"')}
    <p>Шағым жіберсең, ойыншы бұғатталады. Оның хабарламалары жасырылып, келесі ойындарға бірге кіре алмайсыңдар.</p>
    ${Object.entries(reportNames).map(([id,label])=>btn('report',label,'data-reason="'+id+'"')).join('')}${btn('close','Жабу','','gold')}</div>`);
  }
  if(['leave','report','block'].includes(a))close();
  if(a==='join'){
   const code=t.dataset.code||doc.getElementById('mf-code').value.trim().toUpperCase();
   if(!valid(code))return toast('8 таңбалы бөлме кодын енгіз.');
   return send(a,{code});
  }
  if(a==='say')return send(a,{target:selected,line:Number(t.dataset.line)});
  if(a==='pick')return send(a,{target:seat});
  if(a==='resolve'&&t.dataset.ban==='yes'&&!host.confirm())return;
  return send(a,{visibility:t.dataset.visibility,target:focusSeat,blocked:t.dataset.block==='true',reason:t.dataset.reason,id:t.dataset.id,suspend:t.dataset.ban==='yes'});
 }
 function edit(t){
  if(t.id==='mf-code')invite=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  if(t.id==='mf-target'){selected=Number(t.value);paint();}
 }
 return {view,act,edit,stop,prepare,tick,refresh:()=>send()};
}

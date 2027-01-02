import {activities,regions,worldPoints,newBoard,resetBoard,boardHint,moveBoard,nextRegion,lightDone} from './world.js';
import {worldEntry,worldMap,boardView} from './world-view.js';
import {journey,landscape,neighbour,places,trail} from './travel.js';
import {streakCalendar} from './streak-calendar.js';
import {motionAllowed,createFeedback,paintRoadmap,levelMedal,celebrationSparks,affectionParticles} from './motion.js';
import {THEMES,CLASSIC_DARK,APPEARANCES,DEFAULT_THEME,FREE_THEMES,FOODS,themeCost,themeStyle,ownsTheme,restoreState,buyTheme,petStatus,buyFood,feedPet,levelInfo,levelTarget,awardRun,sprintQuestions,memoryDeck,MAZE,GATE,moveMaze,openMazeGate,streakInfo,catSVG,PUZZLE_KINDS,PUZZLE_ROUNDS,PUZZLE_COIN_THRESHOLD} from './model.js';
import {applyCompanionAction,createCompanionSync} from './sync.js';
import {PUZZLES,puzzleAnswer,puzzleRounds} from './puzzles.js';

const games={
 sprint:{title:'Сандар спринті',description:'5 есеп · әр есепке 20 секунд',symbol:'bolt',sample:'7 × 8'},
 memory:{title:'Жұбын тап',description:'Өрнек пен жауабын есте сақта',symbol:'layers',sample:'56 ↔ 7 × 8'},
 maze:{title:'Мысық лабиринті',description:'Миуды есепті көпірден өткіз',symbol:'grid'},
 ...regions,...PUZZLES
};
export function createCompanionUI(host){
 const env=host.env||globalThis,document=env.document,localStorage=env.localStorage,crypto=env.crypto;
 const setTimeout=env.setTimeout.bind(env),clearTimeout=env.clearTimeout.bind(env),setInterval=env.setInterval.bind(env);
 const IC={...host.icons,up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>'};IC.left=IC.back;IC.right=IC.arrow;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=(name)=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+(IC[name]||IC.spark)+'</svg>';
 let owner=host.owner()||'guest',page=['pet','games','roadmap','themes','streak','travel'].includes(new URL(env.location.href).searchParams.get('view'))?new URL(env.location.href).searchParams.get('view'):'pet',model=load(owner),activeGame=null,lastResult=null,petHappy=false,themeOverride=null,previewReturnPage='themes';
 let petReaction='',reactionSeq=0,roadmapReveal=0,motionFrame=0;
 const feedback=createFeedback(env,()=>model.motion);
 const dialog=host.modal;let flameSequence=0;
 let syncStatus='saving';
 const sync=host.exchange&&createCompanionSync({
  storage:localStorage,
  id:()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join(''),
  schedule:setTimeout,cancel:clearTimeout,exchange:host.exchange,
  update(next,status){
   const changed=next&&JSON.stringify(next)!==JSON.stringify(model),statusChanged=status!==syncStatus;
   syncStatus=status;
   if(changed){model=next;save();applyTheme();}
   if(dialog.open||page==='game'&&activeGame)return;
   if(changed&&!host.active())host.syncPaint?.();
   if((changed||statusChanged)&&page!=='result')renderPhone();
  }
 });
 env.addEventListener?.('online',()=>sync?.request(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync?.request(true);});
 function load(id){let saved;try{saved=JSON.parse(localStorage.getItem('talapker_companion_'+id)||(id==='guest'?localStorage.getItem('talapker_game_concept_v2'):null)||'null');}catch{}return restoreState(saved);}
 function syncOwner(){
  const next=host.owner()||'guest';
  if(next===owner)return;
  save();
  owner=next;model=load(next);walk=null;petReaction='';petHappy=false;reactionSeq++;
  syncStatus='saving';
  if(sync)model=sync.activate(host.account(),model);
  clearTimeout(reactPet.timer);
  roadmapReveal=0;activeGame=null;lastResult=null;themeOverride=null;
  if(page==='game'||page==='result')page='pet';
  if(dialog.open&&(dialog.classList.contains('companion-dialog')||dialog.querySelector('.rise-logic')))closeDialog();
  save();applyTheme();
 }
 const save=()=>{try{localStorage.setItem('talapker_companion_'+owner,JSON.stringify(model));}catch{}};
 function commit(action,next=applyCompanionAction(model,action)){
  if(next===model)return;
  if(host.account?.()){syncStatus='saving';sync?.append(action);}
  model=next;
  save();
 }
 // Light, dark or "same as the phone" applies to the classic design. It stays on this device; palettes keep their own colours.
 let appearance=(()=>{try{const v=JSON.parse(localStorage.getItem('talapker_appearance'));return APPEARANCES.includes(v)?v:'auto';}catch{return 'auto';}})();
 const telegram=()=>{const app=env.Telegram?.WebApp;return app&&app.platform!=='unknown'?app:null;};
 const darkQuery=env.matchMedia?.('(prefers-color-scheme: dark)');
 const isDark=()=>appearance==='auto'?(telegram()?.colorScheme?telegram().colorScheme==='dark':!!darkQuery?.matches):appearance==='dark';
 const theme=()=>{const t=THEMES.find(t=>t.id===(themeOverride||model.theme))||THEMES.find(t=>t.id===DEFAULT_THEME);return t.id==='classic'&&isDark()?CLASSIC_DARK:t;};
 function setAppearance(value){
  if(!APPEARANCES.includes(value))return;
  appearance=value;try{localStorage.setItem('talapker_appearance',JSON.stringify(value));}catch{}
  themeOverride=null;if(model.theme!=='classic')commit({kind:'theme',id:'classic',at:Date.now()});
  applyTheme();
 }
 function followPhone(){if(appearance!=='auto'||theme().id!=='classic')return;applyTheme();if(!dialog.open&&!(page==='game'&&activeGame))renderPhone();}
 darkQuery?.addEventListener?.('change',followPhone);telegram()?.onEvent?.('themeChanged',followPhone);
 const uid=()=>crypto.randomUUID?.()||'miu-'+Date.now()+'-'+Math.random().toString(36).slice(2),info=()=>levelInfo(model.xp);
 const pet=opts=>catSVG({look:model.petLook,happy:petHappy,sleeping:petStatus(model).sleeping,...opts});
 const btn=(label,action,kind='',extra='')=>'<button class="phone-btn '+kind+'" data-companion-action="'+action+'" '+extra+'>'+label+'</button>';
 const bar=(progress,extra='')=>'<div class="xp-meter '+extra+'" style="--progress:'+Math.max(0,Math.min(100,progress))+'%"><i></i></div>';
 const phoneRow=(name,title,sub,action)=>'<button class="phone-row" data-companion-action="'+action+'"><span class="row-icon">'+icon(name)+'</span><span class="grow"><strong>'+title+'</strong><small>'+sub+'</small></span>'+icon('chevron')+'</button>';
 const toast=message=>host.toast(message);

 function reactPet(kind,duration){
  const token=++reactionSeq;petReaction=kind;petHappy=kind==='pet'||kind==='feed';clearTimeout(reactPet.timer);
  reactPet.timer=setTimeout(()=>{if(token!==reactionSeq)return;petReaction='';petHappy=false;if(host.active()&&page==='pet')renderPhone();},duration);
 }
 function motionSwitch(){const reduced=!!env.matchMedia?.('(prefers-reduced-motion: reduce)').matches,on=motionAllowed(env,model.motion);return '<button class="motion-switch" data-companion-action="motion" aria-pressed="'+on+'" aria-label="'+(reduced?'Жүйеде қозғалыс азайтылған':on?'Қозғалысты тоқтату':'Қозғалысты қосу')+'" '+(reduced?'disabled':'')+'>'+careIcon(on?'pause':'play')+'</button>';}
 function scheduleStageMotion(){
  if(!host.active())return;if(motionFrame&&env.cancelAnimationFrame)env.cancelAnimationFrame(motionFrame);
  const frame=()=>{motionFrame=0;if(!host.active()||page!=='roadmap')return;const root=document.querySelector('.companion[data-companion-page="roadmap"]');paintRoadmap(root,info().level);if(roadmapReveal){const node=root?.querySelector('.just-unlocked');node?.scrollIntoView?.({block:'center',behavior:'instant'});clearTimeout(scheduleStageMotion.timer);scheduleStageMotion.timer=setTimeout(()=>{roadmapReveal=0;node?.classList.remove('just-unlocked');},1600);}};
  motionFrame=env.requestAnimationFrame?env.requestAnimationFrame(frame):setTimeout(frame,0);
 }
 env.addEventListener?.('resize',()=>{if(host.active()&&page==='roadmap')scheduleStageMotion();});

 function earn(expectedOwner,kind,id,score=1){
  syncOwner();
  if(expectedOwner!==owner||!id||!Object.hasOwn(activities,kind))return 0;
  const at=Date.now(),xp=worldPoints(kind,score);
  if(!xp){study(owner);return 0;}
  const run={id:kind+':'+id,kind,score,xp,at,centre:!!host.centre?.()};
  if(run.id.length>180)return 0;
  const award=awardRun(model,run);
  commit({kind:'run',at,run},award.state);
  return award.gained;
 }
 function study(expectedOwner){
  syncOwner();
  if(expectedOwner!==owner)return;
  commit({kind:'study',at:Date.now()});
 }
 function leave(next){
  if(activeGame&&page==='game'){leaveGame('host:'+next);return false;}
  if(themeOverride){themeOverride=null;page=previewReturnPage;applyTheme();}
  return true;
 }
 function back(){
  if(page==='travel'&&walk){walk=null;renderPhone(false);return;}
  if(themeOverride){themeOverride=null;page=previewReturnPage;renderStudio();return;}
  if(activeGame&&page==='game'){leaveGame('games');return;}
  if(page==='themes'){host.go('profile');return;}
  if(page==='pet'){host.go('home');return;}
  go(page==='result'?'games':'pet');
 }
 function go(next){if(page==='game'&&activeGame&&next!=='game'){leaveGame(next);return;}page=next;host.go('companion');}
 function renderPhone(keep=true){if(host.active()){const el=document.querySelector('.companion-content'),top=keep?el?.scrollTop:0;host.render();if(!keep)env.scrollTo?.(0,0);if(keep&&top)document.querySelector('.companion-content')?.scrollTo(0,top);}}
 function renderStudio(){applyTheme();renderPhone();}
 function closeDialog(){dialog.close();dialog.classList.remove('companion-dialog');}
 function openDialog(title,body,actions){host.openModal('<div class="companion companion-modal '+(motionAllowed(env,model.motion)?'':'no-motion')+'"><h2 id="modal-title">'+title+'</h2>'+body+'<div class="dialog-actions">'+(actions||btn('Түсінікті','close-dialog'))+'</div></div>');dialog.classList.add('companion-dialog');}
 function applyTheme(){const t=theme(),light=t.id==='classic'&&t.mode==='light',dark=t===CLASSIC_DARK,map={bg:t.bg,surface:t.surface,raised:t.raised,line:t.line,ink:t.ink,muted:t.muted,accent:t.accent,'accent-hover':light?'#094f6c':dark?'#9bd3ec':t.accent,'on-accent':t.on,'accent-tint':t.tint,success:t.softInk,'success-tint':t.soft,warm:t.gold,'warm-tint':light?'#ffefc7':dark?'#453714':t.tint,danger:t.danger,'danger-tint':light?'#fbe1de':`color-mix(in srgb, ${t.danger} 22%, ${t.surface})`,track:light?'#c9d8e1':dark?t.line:t.raised,depth:light?'#b7c9d4':dark?'#08121a':t.bg};for(const[k,v]of Object.entries(map))document.documentElement.style.setProperty('--'+k,v);document.documentElement.style.colorScheme=t.mode;
  document.documentElement.dataset.palette=t.id;document.documentElement.dataset.mode=t.mode;
  // appearance.js reads this before the next first paint; null lets the light/dark choice decide.
  if(!themeOverride)try{localStorage.setItem('talapker_paint',JSON.stringify(t.id==='classic'?null:t.mode));}catch{}
  const app=telegram();
  if(app?.isVersionAtLeast?.('6.1')){if(app.isVersionAtLeast('6.9'))app.setHeaderColor?.(t.bg);app.setBackgroundColor?.(t.bg);if(app.isVersionAtLeast('7.10'))app.setBottomBarColor?.(t.surface);}
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',t.bg);}
 let walk=null;
 function travelCard(){
  const j=journey(model);
  return `<button class="travel-card" data-action="companion-open" data-view="travel">
   <span class="travel-land">${landscape(j.next)}</span>
   <span><b>Миумен саяхат</b><small>${j.done?'Бүгінгі жол аяқталды':places[j.next][0]+' · +25 XP'} · ${j.week}/7 күн</small></span>${icon('chevron')}</button>`;
 }
 function travelView(){
  const j=journey(model);
  if(walk?.day!==j.today)walk=null;
  const place=places[j.next][0];
  const collected=j.unlocked===places.length;
  const label=collected?'Барлық көріністі жинадың':place+' көрінісіне дейін '+j.left+' күн';
  const gallery=places.map(([name],index)=>{
   const locked=index>=j.unlocked,active=j.scene===index;
   return `<button data-companion-action="travel-scene" data-index="${index}" ${locked?'disabled':''} aria-pressed="${active}">
    <span class="travel-land">${landscape(index)}${locked?icon('lock'):active?icon('check'):''}</span>${name}</button>`;
  }).join('');
  const intro=`<section class="travel-banner">${landscape(j.next)}<span>${pet({small:true,happy:true})}</span>
   <div><small>Осы апта · ${j.week}/7 күн</small><h2>${place}</h2></div></section>
   <div class="travel-progress"><b>${label}</b>
    ${!collected?bar((3-j.left)*100/3):''}
    <p>${j.done?'Бүгінгі жолдан өттің. Жаңа жол ертең ашылады.':'Күніне бір жолдан өт. Әр үш күн сайын Миуға жаңа көрініс ашылады.'}</p></div>
   ${btn(j.done?'Қайта ойнау':'Жолға шығу '+icon('arrow'),'travel-start')}
   <div class="travel-heading"><h2>Көріністерім · ${j.unlocked}/${places.length}</h2>${j.scene>=0?btn('Бөлмеге оралу','travel-clear','secondary'):''}</div>
   <div class="travel-gallery">${gallery}</div>`;
  if(!walk)return `<div class="travel-view">${intro}</div>`;
  const {route,steps,hint,note}=walk;
  const last=steps.at(-1),end=route.at(-1);
  const board=Array.from({length:16},(_,i)=>{
   const visited=steps.includes(i),available=route.includes(i);
   const type=i===last?'current':visited?'used':i===end?'finish':available?'free':'stone';
   const symbol=i===last?pet({small:true}):visited?careIcon('paw'):i===end?icon('flag'):available?'✦':'';
   const canMove=available&&!visited&&neighbour(last,i);
   return `<button class="trail-cell ${type} ${i===hint?'hint':''}" data-companion-action="travel-move" data-index="${i}"
    aria-label="${Math.floor(i/4)+1}-қатар, ${i%4+1}-баған${i===end?', мәре':''}${i===hint?', келесі қадам':''}" ${canMove?'':'disabled'}>${symbol}</button>`;
  }).join('');
  return `<section class="travel-view">
   <div class="travel-heading"><h2>${place} · ${steps.length}/${route.length}</h2>${btn('Артқа','travel-close','secondary')}</div>
   <p>Миуды көрші ұяшыққа жылжыт. Барлық жұлдызды бір реттен жинап, соңында туға жет.</p>
   <div class="trail-board">${board}</div>
   <p role="status" class="trail-note">${note||'Жоғары, төмен, оңға немесе солға жүр.'}</p>
   <div class="trail-controls">${btn('Бір қадам кері','travel-undo','secondary',steps.length<2?'disabled':'')}${btn('Көмек','travel-hint')}</div>
  </section>`;
 }
 function travelAct(action,target){
  if(page!=='travel'||!host.active())return;
  const at=Date.now(),j=journey(model);
  const pos=Number(target.dataset.index);
  if(action==='travel-scene'||action==='travel-clear'){
   commit({kind:'scene',id:action==='travel-clear'?-1:pos,at});
   go('pet');return;
  }
  if(action==='travel-start'){
   const route=trail(j.today);
   walk={day:j.today,route,steps:[route[0]]};
   renderPhone(false);return;
  }
  if(!walk||walk.day!==j.today||action==='travel-close'){walk=null;renderPhone(false);return;}
  const {route,steps}=walk;
  walk.note='';walk.hint=null;
  if(action==='travel-undo'&&steps.length>1)steps.pop();
  if(action==='travel-hint'){
   const exact=steps.every((cell,i)=>route[i]===cell);
   if(exact){walk.hint=route[steps.length];walk.note='Жиектелген ұяшыққа жүр.';}
   else walk.note='Бір қадам кері қайтып, басқа бағытты байқап көр.';
  }
  if(action==='travel-move'){
   if(!neighbour(steps.at(-1),pos)||!route.includes(pos)||steps.includes(pos))return;
   if(pos===route.at(-1)&&steps.length!==route.length-1)walk.note='Алдымен барлық жұлдызды жина.';
   else{
    steps.push(pos);feedback('light');
    if(steps.length===route.length){
     const oldXP=model.xp;commit({kind:'travel',at,walk:steps});
     walk=null;feedback('success');renderPhone(false);
     const unlocked=journey(model).unlocked>j.unlocked;
     const title=unlocked?places[j.next][0]+' ашылды!':'Мәреге жеттің!';
     const body=unlocked?'Жаңа көріністі Миудың бөлмесіне қойып көр.':j.done?'Бүгінгі белгің сақталған.':'Саяхат күнтізбесіне бір күн қосылды.';
     openDialog(title,'<span class="travel-land travel-win">'+landscape(j.next)+'</span><p>'+(model.xp>oldXP?'+'+(model.xp-oldXP)+' XP · ':'')+body+'</p>',btn('Көріністерім','close-dialog'));
     return;
    }
    if(!route.some(i=>neighbour(steps.at(-1),i)&&!steps.includes(i)&&(i!==route.at(-1)||steps.length===route.length-1)))walk.note='Тұйық жол. Бір қадам кері қайт.';
   }
  }
  renderPhone();
 }

 function gamesView(){
  const tiles=Object.entries(games).filter(([kind])=>!Object.hasOwn(regions,kind)).map(([kind,game])=>`<article class="game-tile" data-miu-game="${kind}">
   <div class="game-art game-art-${kind}" aria-hidden="true">${kind==='maze'?pet({small:true}):''}${icon(game.symbol)}<span>${game.sample||''}</span></div>
   <div class="game-tile-copy"><h2>${game.title}</h2><p>${game.description}</p></div>
   <small class="game-tile-prize"><b>${kind==='maze'?60:kind==='memory'?'30–80':kind==='sprint'?'10–70':'0–70'} XP</b> ${coinIcon()} ${PUZZLE_KINDS.includes(kind)?`${PUZZLE_COIN_THRESHOLD}/${PUZZLE_ROUNDS} үшін +20`:'+20 койн'}</small>
   ${btn('Ойнау '+icon('arrow'),'start-'+kind,'',`aria-label="${game.title} · ойнау"`)}
  </article>`);
  return `${worldMap(model,info(),icon)}${host.cityEntry?.()||''}${host.albumEntry?.()||''}
   ${travelCard()}${phoneRow('grid','Жарықты жеткіз',lightDone(model)?'Бүгін +25 XP алдың':'Күніне бір рет · +25 XP','world-light')}
   <div class="companion-game-grid">${tiles.join('')}</div>
   ${phoneRow('bolt','Квиз Arena','Әр дұрыс жауапқа +5 XP','quiz')}`;
 }

function roundHeader(title,sub,tail=''){return `<div class="round-top"><button class="phone-icon-button" data-companion-action="exit-game" aria-label="Ойыннан шығу">${icon('back')}</button><div class="grow"><h1>${title}</h1><small>${sub}</small></div>${tail}</div>`;}

function gameView(){
 if(!activeGame)return gamesView();
 if(Object.hasOwn(regions,activeGame.kind))return boardView(activeGame,roundHeader,icon);
 if(PUZZLE_KINDS.includes(activeGame.kind))return puzzleView(activeGame);
 return activeGame.kind==='sprint'?sprintView():activeGame.kind==='memory'?memoryView():mazeView();
}

function puzzleView(game){
 const {kind,index,rounds,choice,answerState}=game,round=rounds[index];
 const complete=answerState==='correct'||answerState==='revealed';
 const selected=choice.map(pos=>round.tiles[pos]);
 const isWord=kind==='word',isSum=kind==='sum';
 const hint=isWord?'Сөздің мағынасын оқы':isSum?'Осы қосындыны үш санмен жина':'Келесі санды тап';
 let selection='';
 if(isWord)selection=`<p class="miu-puzzle-selection" aria-label="Құралған сөз">${Array.from({length:round.picks},(_,pos)=>`<span>${selected[pos]||'·'}</span>`).join('')}</p>`;
 if(isSum)selection=`<p class="miu-puzzle-selection" aria-label="Жиналған қосынды">${selected.length?selected.join(' + ')+' = '+puzzleAnswer(kind,round,choice):'Үш санды таңда'}</p>`;
 const tiles=round.tiles.map((value,pos)=>{
  const selected=choice.includes(pos),used=isWord&&selected;
  return `<button type="button" class="miu-puzzle-tile ${selected?'picked':''}" data-companion-action="puzzle-pick" data-tile="${pos}"
   ${isWord?'':`aria-pressed="${selected}"`} ${used||complete?'disabled':''}>${value}</button>`;
 }).join('');
 const note=complete
  ?`<p class="game-feedback good" role="status">${answerState==='correct'?'Дұрыс! ':'Шешімі: '}${kind==='pattern'?round.answer+'. ':''}${round.explanation}</p>`
  :answerState==='incorrect'?'<p class="game-feedback bad" role="status">Әлі дәл келмеді. Таңдауыңды өзгерт.</p>':'';
 return `${roundHeader(PUZZLES[kind].title,`${index+1} / ${rounds.length} тапсырма`)}
  <div class="game-progress" aria-hidden="true">${rounds.map((_,i)=>`<i class="${i<index?'done':i===index?'current':''}"></i>`).join('')}</div>
  <section class="miu-puzzle" data-puzzle="${kind}">
   <div class="math-prompt miu-puzzle-prompt"><small>${hint}</small><strong>${round.prompt}</strong></div>
   ${selection}<div class="miu-puzzle-tiles" role="group" aria-label="${isWord?'Әріптер':'Сандар'}">${tiles}</div>
   ${note}
   ${complete?btn(index+1===rounds.length?'Нәтижені көру':'Келесі тапсырма '+icon('arrow'),'puzzle-next')
    :`<div class="miu-puzzle-actions">${btn('Тексеру','puzzle-check','',choice.length===round.picks?'':'disabled')}
     ${isWord?btn('Соңғы әріпті өшіру','puzzle-undo','secondary',choice.length?'':'disabled'):''}
     ${btn('Шешімін көру','puzzle-reveal','secondary')}</div>`}
  </section>`;
}

function playPuzzle(action,target){
 const game=activeGame;
 if(page!=='game'||!PUZZLE_KINDS.includes(game?.kind))return;
 const round=game.rounds[game.index],complete=game.answerState==='correct'||game.answerState==='revealed';
 let focus;
 if(action==='puzzle-next'){
  if(!complete)return;
  if(game.index+1===game.rounds.length){finishGame();return;}
  game.index++;
  game.choice=[];
  game.answerState='';
  focus='puzzle-pick';
 }else{
  if(complete)return;
  if(action==='puzzle-pick'){
   const pos=Number(target.dataset.tile),from=game.choice.indexOf(pos);
   if(!Number.isInteger(pos)||!Object.hasOwn(round.tiles,pos))return;
   if(round.picks===1)game.choice=[pos];
   else if(from>=0&&game.kind!=='word')game.choice.splice(from,1);
   else if(from===-1&&game.choice.length<round.picks)game.choice.push(pos);
   game.answerState='';
   focus=game.choice.length===round.picks?'puzzle-check':'puzzle-pick';
  }else if(action==='puzzle-undo'){
   game.choice.pop();
   game.answerState='';
   focus=game.choice.length?'puzzle-undo':'puzzle-pick';
  }else if(action==='puzzle-check'){
   if(game.choice.length!==round.picks)return;
   const correct=puzzleAnswer(game.kind,round,game.choice)===round.answer;
   game.answerState=correct?'correct':'incorrect';
   if(correct)game.correct++;
   feedback(correct?'success':'light');
   focus=correct?'puzzle-next':'puzzle-pick';
  }else if(action==='puzzle-reveal'){
   game.answerState='revealed';
   focus='puzzle-next';
  }else return;
 }
 renderPhone(action!=='puzzle-next');
 document.querySelector(`[data-companion-action="${focus}"]:not(:disabled)`)?.focus({preventScroll:true});
}

function sprintView(){const g=activeGame,q=g.questions[g.index],left=g.answered?g.left:Math.max(0,Math.ceil((g.endsAt-Date.now())/1000));return `${roundHeader('Сандар спринті',`${g.index+1} / 5 есеп`,`<div class="round-timer ${left<=5?'urgent':''}" id="round-clock">${left}<small> с</small></div>`)}<div class="game-progress">${g.questions.map((_,i)=>`<i class="${i<g.index?'done':i===g.index?'current':''}"></i>`).join('')}</div><div class="math-prompt"><small>Дұрыс жауапты тап</small><strong>${q.text}</strong></div><div class="math-options">${q.options.map(v=>`<button class="math-option ${g.answered&&v===q.answer?'correct':g.answered&&g.answer===v?'wrong':''}" data-companion-action="sprint-answer" data-value="${v}" ${g.answered?'disabled':''}>${v}</button>`).join('')}</div><div class="game-feedback ${g.answered?(g.answer===q.answer?'good':'bad'):''}">${g.answered?(g.answer===q.answer?'Дұрыс! +12 XP':`Дұрыс жауап: ${q.answer}`):'Бес есептен кейін нәтижені көресің.'}</div>${g.answered?btn(g.index===4?'Нәтижені көру':'Келесі есеп '+icon('arrow'),'sprint-next'):''}`;}

function memoryView(){const g=activeGame;return `${roundHeader('Жұбын тап','Өрнек пен жауабын жұптастыр')}<div class="memory-top"><span>${g.matched.length} / 6 жұп</span><span>${g.moves} әрекет</span></div><div class="memory-grid">${g.deck.map(card=>{const matched=g.matched.includes(card.pair),flipped=matched||g.open.includes(card.id);return `<button class="memory-card ${flipped?'flipped':''} ${matched?'matched':''}" data-companion-action="memory-card" data-card="${card.id}" ${matched?'disabled':''} aria-label="${flipped?esc(card.label):'Жасырын карта'}">${flipped?esc(card.label):'?'}</button>`;}).join('')}</div><p class="memory-note">Екі картаны аш. Бірі өрнек, бірі оның жауабы.</p>`;}

function mazeView(){const g=activeGame;return `${roundHeader('Мысық лабиринті','Миуды мәреге жеткіз')}<div class="memory-top"><span>${g.moves} қадам</span><span>${g.gateOpen?'Көпір ашылды':'Көпірде есеп бар'}</span></div><div class="maze-grid" role="img" aria-label="Лабиринт. Миудың орны: ${g.x+1}-баған, ${g.y+1}-қатар">${MAZE.flatMap((line,y)=>[...line].map((cell,x)=>`<div class="maze-cell ${cell==='#'?'wall':cell==='G'&&!g.gateOpen?'gate':cell==='E'?'exit':''}">${g.x===x&&g.y===y?pet({small:true}):cell==='G'&&!g.gateOpen?'?':cell==='E'?icon('flag'):''}</div>`)).join('')}</div>${g.pending?`<section class="gate-card"><h2>Көпірді ашу үшін есепті шеш</h2><strong>${GATE.text}</strong><div class="gate-options">${GATE.options.map(n=>`<button data-companion-action="maze-answer" data-value="${n}">${n}</button>`).join('')}</div><p>${g.gateError||'Дұрыс жауап көпірді ашады.'}</p></section>`:`<div class="maze-controls" aria-label="Қозғалу батырмалары">${[['up',0,-1,'Жоғары'],['left',-1,0,'Солға'],['down',0,1,'Төмен'],['right',1,0,'Оңға']].map(([d,dx,dy,label])=>`<button data-companion-action="maze-move" data-dx="${dx}" data-dy="${dy}" aria-label="${label}">${icon(d)}</button>`).join('')}</div><div class="game-feedback">${g.note||'Бағыт батырмаларын не пернетақта тілшелерін қолдан.'}</div>`}`;}

function petView(){
 const l=info(),care=petStatus(model),sleep=care.sleeping,hunger=Math.round(care.hunger),energy=Math.round(care.energy);
 return `<div class="pet-heading-meta"><span>${l.level}-деңгей</span><span>${sleep?'Тәтті ұйқыда':petHappy?'Қуанып қалды':hunger<45?'Қарны ашты':energy<30?'Демалғысы келеді':'Көңілі жақсы'}</span></div><section class="pet-scene pet-room ${sleep?'sleeping':''}" data-reaction="${petReaction}">${model.travel.scene>=0?landscape(model.travel.scene):''}<div class="room-window" aria-hidden="true">${careIcon(sleep?'moon':'sun')}</div><div class="cat-rug" aria-hidden="true"></div><button class="pet-touch-target" data-companion-action="pet-touch" aria-label="${esc(model.petName)} мысықты сипау">${pet()}</button>${['pet','feed'].includes(petReaction)?affectionParticles(petReaction):''}${petReaction==='feed'?`<span class="feeding-bowl" aria-hidden="true">${foodArt('kibble')}</span>`:''}${sleep?'<span class="sleep-sign" aria-hidden="true">z<span>z</span></span>':''}</section><section class="care-tray" aria-label="Миуға күтім"><div class="care-meters"><div><div class="care-meter-label">${careIcon('bowl')}<span>Тоқтық</span><b>${hunger}%</b></div>${bar(hunger,'hunger-meter')}</div><div><div class="care-meter-label">${careIcon('moon')}<span>Қуат</span><b>${energy}%</b></div>${bar(energy,'energy-meter')}</div></div><div class="pet-actions care-actions"><button data-companion-action="food">${careIcon('bowl')}<span>Тамақ беру</span></button><button data-companion-action="pet-sleep">${careIcon(sleep?'sun':'moon')}<span>${sleep?'Ояту':'Ұйықтату'}</span></button><button data-companion-action="pet-touch" ${sleep?'disabled':''}>${careIcon('paw')}<span>Сипау</span></button></div></section><div class="pet-schedule-note">${sleep?`Қуаты минут сайын толады. ${Math.max(0,Math.ceil((100-care.energy)/8))} минуттан кейін сергиді.`:''}</div>${travelCard()}<button class="journey-link" data-companion-action="roadmap"><span class="journey-number">${l.level}</span><span class="grow"><b>Деңгейлер жолы</b><small>${l.remaining} XP жинап, жолыңды жалғастыр</small>${bar(l.progress)}</span>${icon('chevron')}</button><button class="pet-play-link" data-companion-action="games" ${sleep?'disabled':''}>${sleep?careIcon('moon')+' Миу демалып жатыр':icon('bolt')+' Бірге ойнау <span>+20</span>'+coinIcon()}</button>`;
}

function roadmapView(){
 const l=info(),milestones={3:['scarf','Шарф'],6:['explorer','Зерттеуші'],10:['scholar','Білімпаз']};
 let path='<svg class="roadmap-track" aria-hidden="true"><path class="road-track-base"/><path class="road-track-done"/></svg>';
 for(let n=1;n<=Math.max(12,l.level+3);n++){
  if([1,5,9].includes(n))path+=`<div class="chapter-label">${n===1?'Алғашқы қадамдар':n===5?'Зерттеу жолы':'Білім шыңы'}</div>`;
  const offset=[-65,0,65,0][(n-1)%4],done=n<l.level,current=n===l.level,gift=milestones[n];
  path+=`<div class="level-stop" style="--offset:${offset}px"><button class="level-node ${done?'done':current?'current':''} ${n===roadmapReveal?'just-unlocked':''}" data-companion-action="level" data-level="${n}" ${current?'aria-current="step"':''} aria-label="${n}-деңгей, ${done?'аяқталған':current?'қазіргі деңгей':levelTarget(n)+' XP қажет'}">${done?icon('check'):n}${n>l.level?`<span class="node-lock">${careIcon('lock')}</span>`:''}</button><span class="level-label">${current?'Қазір осындасың':n===1?'Бастау':levelTarget(n)+' XP'}</span>${gift?`<span class="level-gift ${offset>0?'on-left':''}">${catSVG({look:gift[0],small:true})}<span>${gift[1]}${n<=l.level?' ашылды':''}</span></span>`:''}</div>`;
 }
 return `<div class="level-overview"><strong>${l.level}</strong><span>деңгей</span></div><section class="roadmap-summary"><div class="row between"><strong>${l.level}-деңгей</strong><span>${l.xp} / ${l.to} XP</span></div>${bar(l.progress)}<small style="display:block;margin-top:7px">Келесі деңгейге ${l.remaining} XP</small></section><div class="roadmap">${path}</div><div class="roadmap-continue">${btn('Ойынмен жалғастыру '+icon('arrow'),'games')}</div>`;
}
function resultView(){
 if(!lastResult)return gamesView();const l=info(),r=lastResult;
 const puzzle=PUZZLE_KINDS.includes(r.kind),region=regions[r.kind],next=nextRegion(model.xp);
 const score=puzzle||r.kind==='sprint'?`${r.score}<small> / ${puzzle?PUZZLE_ROUNDS:5}</small>`:r.kind==='memory'?'6<small> / 6 жұп</small>':'Мәре!';
 const caption=region?region.title+' · '+r.moves+' қадам. '+(next?'Келесі ойынға '+(next.need-model.xp)+' XP қалды.':'Барлық аймақ ашық!'):puzzle
  ?(r.coins?'Тапсырмаларды шешіп, Миу койнын жинадың.':`20 койн алу үшін кемінде ${PUZZLE_COIN_THRESHOLD} тапсырманы шеш.`)
  :r.kind==='sprint'?'Дұрыс жауаптар тәжірибе ұпайын қосты.':r.kind==='memory'?r.moves+' әрекетте барлық жұпты таптың.':'Мысық көпірден өтіп, мәреге жетті.';
 const hero=r.levelledUp?`<div class="level-celebration" data-level-up="${r.levelTo}" aria-hidden="true">${celebrationSparks()}${levelMedal(r.levelTo)}<div class="celebration-cat">${pet({happy:true,sleeping:false})}</div></div>`:`<div class="result-cat">${pet({happy:true})}</div>`;
 return `<section class="round-result ${r.levelledUp?'level-up-result':''}">${hero}<h1>${r.levelledUp?r.levelTo+'-деңгей ашылды!':'Жарайсың!'}</h1><div class="big-score">${score}</div><div class="result-rewards"><span class="reward-pill">+${r.xp} XP</span><span class="reward-pill coin-reward">${coinIcon()} +${r.coins||0}</span></div><p>${caption}${r.bonus?' Күндік үштік үшін +30 XP қосылды.':''}</p>
 ${r.extra?`<p>Ойын орталығынан +${r.extra} XP есептелді</p>`:''}${r.unlocked?`<p>${r.unlocked} ашылды!</p>`:''}${btn('Әлем картасы '+icon('arrow'),'games')}<section class="phone-card level-progress"><div class="row between"><strong>${l.level}-деңгей</strong><span>${l.xp} / ${l.to} XP</span></div>${bar(l.progress)}<small style="display:block;margin-top:8px">Келесі деңгейге ${l.remaining} XP</small></section>${btn('Тағы ойнау '+icon('refresh'),'start-'+r.kind)}${btn('Деңгейлер жолы','roadmap','secondary')}${btn('Басты бет','home','secondary')}</section>`;
}
function startGame(kind){
 if(!Object.hasOwn(games,kind))return;
 const run={id:uid(),kind};
 if(Object.hasOwn(regions,kind)){
  if(model.xp<regions[kind].need)return;
  activeGame={...run,...newBoard(kind)};
 }else if(PUZZLE_KINDS.includes(kind))activeGame={...run,rounds:puzzleRounds(kind),index:0,choice:[],answerState:'',correct:0};
 else if(kind==='sprint')activeGame={...run,questions:sprintQuestions(),index:0,correct:0,answered:false,endsAt:Date.now()+20000,left:20};
 else if(kind==='memory')activeGame={...run,deck:memoryDeck(),open:[],matched:[],moves:0,locked:false};
 else activeGame={...run,x:1,y:1,moves:0,gateOpen:false,pending:null,note:''};
 page='game';renderPhone(false);
}

function finishGame(){
 const g=activeGame;if(!g||g.finished)return;g.finished=true;
 const before=info(),hadStudyDay=streakInfo(model.streak).today,puzzle=PUZZLE_KINDS.includes(g.kind);
 const region=regions[g.kind],next=nextRegion(before.xp);
 const reward=region?region.xp:puzzle?(g.correct?10+g.correct*12:0):g.kind==='sprint'?10+g.correct*12:g.kind==='memory'?Math.max(30,80-Math.max(0,g.moves-6)*2):60;
 const at=Date.now(),run={id:g.id,kind:g.kind,centre:!!host.centre?.(),score:puzzle||g.kind==='sprint'?g.correct:g.kind==='memory'?6:g.moves,xp:reward,at};
 const awarded=awardRun(model,run);
 commit({kind:'run',at,run},awarded.state);const after=info();
 lastResult={extra:awarded.extra,bonus:awarded.bonus,unlocked:next&&after.xp>=next.need?next.title:'',kind:g.kind,score:g.correct,moves:g.moves,xp:awarded.gained,coins:awarded.coinsGained,levelledUp:awarded.levelledUp,levelFrom:before.level,levelTo:after.level,firstStudyDay:!hadStudyDay&&streakInfo(model.streak).today&&awarded.gained>0};
 roadmapReveal=awarded.levelledUp?after.level:0;activeGame=null;page='result';petHappy=true;petReaction='';
 if(awarded.gained>0)feedback(awarded.levelledUp?'success':'light');renderPhone(false);
}
function sprintAnswer(value){const g=activeGame;if(!g||g.kind!=='sprint'||g.answered)return;const q=g.questions[g.index];g.left=Math.max(0,Math.ceil((g.endsAt-Date.now())/1000));if(g.left===0)value=null;g.answered=true;g.answer=value;if(value===q.answer)g.correct++;renderPhone();}

function sprintNext(){const g=activeGame;if(!g||g.kind!=='sprint'||!g.answered)return;if(g.index===4){finishGame();return;}g.index++;g.answered=false;g.answer=undefined;g.left=20;g.endsAt=Date.now()+20000;renderPhone(false);}

function flipMemory(id){const g=activeGame;if(!g||g.kind!=='memory'||g.locked)return;const card=g.deck.find(c=>c.id===id);if(!card||g.open.includes(id)||g.matched.includes(card.pair))return;g.open.push(id);if(g.open.length===2){g.moves++;g.locked=true;const [a,b]=g.open.map(v=>g.deck.find(c=>c.id===v)),match=a.pair===b.pair;renderPhone();setTimeout(()=>{if(activeGame!==g)return;if(match)g.matched.push(a.pair);g.open=[];g.locked=false;if(g.matched.length===6)finishGame();else renderPhone();},match?350:850);}else renderPhone();}

function mazeMove(dx,dy){const g=activeGame;if(!g||g.kind!=='maze'||g.pending)return;const moved=moveMaze(g,dx,dy);if(moved.kind==='wall'){g.note='Бұл жол жабық. Басқа бағытты көр.';renderPhone();return;}if(moved.kind==='gate'){g.pending=moved.pending;g.gateError='';renderPhone();return;}activeGame=moved.game;activeGame.note='';if(moved.kind==='finish')finishGame();else renderPhone();}

function mazeAnswer(value){const g=activeGame;if(!g||g.kind!=='maze'||!g.pending)return;const opened=openMazeGate(g,g.pending,value);if(!opened.ok){g.gateError='8 × 7 = 56. Қайта таңда.';renderPhone();return;}activeGame={...opened.game,pending:null,note:'Көпір ашылды! Мәреге жет.'};renderPhone();}

function leaveGame(next='games'){openDialog('Ойыннан шығасың ба?','<p>Осы айналым аяқталғаннан кейін XP қосылады.</p>',btn('Қалу','close-dialog','secondary')+btn('Шығу','confirm-exit','',`data-next="${next}"`));}

function touchPet(){
 if(petStatus(model).sleeping){toast(`${model.petName} ұйықтап жатыр. Алдымен оят.`);return;}
 commit({kind:'touch',at:Date.now()});reactPet('pet',1250);feedback('light');renderPhone();
}
function showLevel(n){
 const l=info();if(n>l.level){const look=n===3?'scarf':n===6?'explorer':n===10?'scholar':null;
  openDialog(`${n}-деңгей`,`<div class="level-preview">${levelMedal(n,true)}${look?`<div class="result-cat">${catSVG({look})}</div>`:''}<p>Келесі меже</p></div><p>Осы деңгейге ${Math.max(0,levelTarget(n)-l.xp)} XP қажет.</p>`,btn('Жабу','close-dialog','secondary')+btn('Ойындар','dialog-games'));
 }else go('games');
}
function coinIcon(){return '<svg class="coin-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#e9c574" stroke="#b68c37" stroke-width="1.3"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#b68c37" stroke-width="1"/><path d="M9 9h6m-3 0v7" fill="none" stroke="#79591e" stroke-width="1.7" stroke-linecap="round"/></svg>';}

function flameIcon(){
 const id='miu-flame-'+(++flameSequence);
 return '<svg class="flame-icon" viewBox="0 0 24 28" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" style="stop-color:var(--ink)"/><stop offset=".35" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient></defs><g class="flame-embers" fill="var(--accent)"><path d="M6 4q-2 2-1 4q2-1 1-4M19 1q-1 1-1 3q2-1 1-3M21 8q-1 1-1 3q2-1 1-3"/></g><path class="flame-outer" d="M10 2c7 2 8 6 7 10c2-1 3-3 3-3c5 9 2 17-7 18C3 28 0 20 5 13c2-3 4-6 5-11Z" fill="url(#'+id+')"/><path class="flame-core" d="M13 13c0 4 5 5 4 9c-1 5-8 5-10 1c-2-4 1-7 3-9c-1 3 0 4 1 4c1-1 2-3 2-5Z" fill="var(--ink)" opacity=".85"/></svg>';
}

function careIcon(name){
 const paths={pause:'<path d="M9 5v14m6-14v14"/>',play:'<path d="m8 5 11 7-11 7Z"/>',bowl:'<path d="M4 12h16l-2 7H6Z"/><path d="M2 20h20M9 8c-3-2 2-3 0-5m6 5c-3-2 2-3 0-5"/>',moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',paw:'<path d="M7.5 15.5c2-1 2.5-4 4.5-4s2.5 3 4.5 4c4 3-1 6-4.5 4-3.5 2-8.5-1-4.5-4Z"/><ellipse cx="5.5" cy="10" rx="2" ry="2.5"/><ellipse cx="10" cy="6" rx="1.8" ry="2.5"/><ellipse cx="15" cy="6" rx="1.8" ry="2.5"/><ellipse cx="19" cy="10" rx="2" ry="2.5"/>',settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--bg)"/><circle cx="15" cy="17" r="3" fill="var(--bg)"/>',palette:'<path d="M12 3a9 9 0 1 0 0 18h1c3 0 2-4 4-4h1c5 0 4-14-6-14Z"/><circle cx="7" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/><circle cx="18" cy="11" r="1"/>',lock:'<rect x="6" y="10" width="12" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'};
 return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.paw}</svg>`;
}

function foodArt(id){
 return `<svg class="food-art" viewBox="0 0 64 64" aria-hidden="true">${id==='fish'?'<path d="M15 33Q29 12 48 31Q33 51 15 33Z" fill="#89aea6"/><path d="m17 32-10-9v18Z" fill="#5e8f86"/><path d="M30 23l3-8 8 8m-11 18 3 6 8-8" fill="#5e8f86"/><circle cx="42" cy="30" r="2" fill="#23493f"/><path d="M26 27v12" stroke="#cfdbca" stroke-width="2"/>':id==='treat'?'<path d="m20 20 7 5 15-5 5 23-18 4-10-8Z" fill="#dfaf76"/><path d="M27 28h12m-11 6h13m-11 6h9" stroke="#ad774b" stroke-width="3" stroke-linecap="round"/>':'<ellipse cx="32" cy="32" rx="23" ry="8" fill="#795c3d"/><g fill="#bd8e54"><circle cx="19" cy="29" r="4"/><circle cx="28" cy="26" r="4"/><circle cx="38" cy="27" r="4"/><circle cx="46" cy="31" r="4"/><circle cx="30" cy="33" r="4"/></g><path d="M9 31q23 10 46 0l-5 17q-18 10-36 0Z" fill="#80a58e"/><path d="M18 42q15 4 28 0" fill="none" stroke="#b7cdb4" stroke-width="2"/>'}</svg>`;
}

function themesView(){
 const cards=items=>items.map(t=>{const owned=ownsTheme(model,t.id),active=model.theme===t.id&&!themeOverride;return `<button class="theme-product ${active?'selected':''}" data-companion-theme="${t.id}" aria-label="${esc(t.name)}, ${owned?'қолдану':themeCost(t.id)+' койн, алдын ала көру'}"><span class="theme-thumbnail" style="${themeStyle(t)}"><span class="theme-thumb-brand">talapker.</span><span class="theme-thumb-actions"><span>${icon('test')}<b>Тест</b></span><span>${icon('bolt')}<b>Квиз</b></span></span><span class="theme-thumb-bottom">${catSVG({small:true})}<span><b>Миу</b><i></i></span></span>${!owned?`<span class="theme-lock">${careIcon('lock')}</span>`:active?`<span class="theme-check">${icon('check')}</span>`:''}</span><span class="theme-product-meta"><strong>${esc(t.name)}</strong><span>${active?'Қолданылып тұр':owned?themeCost(t.id)?'Сатып алынған':'Тегін':`${coinIcon()} ${themeCost(t.id)}`}</span></span></button>`;}).join('');
 return `<button class="classic-reset phone-btn secondary" data-companion-action="classic-theme">${icon('refresh')} Бастапқы дизайн</button><div class="shop-intro"><p>Қосымша палитраларды Миу койнымен аш.</p><button data-companion-action="games">Койн жинау ${icon('chevron')}</button></div><h2 class="shop-section-heading">Тегін палитралар <span>4</span></h2><div class="theme-products">${cards(THEMES.filter(t=>FREE_THEMES.includes(t.id)))}</div><h2 class="shop-section-heading">Қосымша палитралар <span>9</span></h2><div class="theme-products">${cards(THEMES.filter(t=>t.id!=='classic'&&!FREE_THEMES.includes(t.id)))}</div>`;
}

function themePreviewBar(){const t=theme(),owned=ownsTheme(model,t.id);return `<div class="theme-preview-bar"><button data-companion-action="preview-close" aria-label="Алдын ала қарауды жабу">${icon('close')}</button><span class="grow"><b>${esc(t.name)}</b><small>Алдын ала қарау</small></span><button class="preview-buy" data-companion-action="theme-offer" data-id="${t.id}">${owned?'Қолдану':`${coinIcon()} ${themeCost(t.id)}`}</button></div>`;}

function previewTheme(id){
 if(!THEMES.some(t=>t.id===id))return;
 if(ownsTheme(model,id)){commit({kind:'theme',id,at:Date.now()});themeOverride=null;renderStudio();toast('Палитра қолданылды.');return;}
 previewReturnPage=page==='game'?'pet':page;themeOverride=id;page='pet';renderStudio();
}

function offerTheme(id){
 if(ownsTheme(model,id)){commit({kind:'theme',id,at:Date.now()});if(themeOverride)page=previewReturnPage;themeOverride=null;renderStudio();return;}
 const t=THEMES.find(t=>t.id===id),price=themeCost(id);if(!t)return;
 openDialog(esc(t.name),`<p>Палитраны бір рет ашып, қалаған кезіңде қолдан.</p><div class="purchase-total"><span>Палитра бағасы</span><b>${coinIcon()} ${price}</b></div><div class="purchase-balance"><span>Балансың</span><b>${model.coins} койн</b></div>${model.coins<price?`<p class="balance-error">Тағы ${price-model.coins} койн керек.</p>`:''}`,btn('Қайту','close-dialog','secondary')+(model.coins>=price?btn('Сатып алу','theme-buy','',`data-id="${id}"`):btn('Койн жинау','dialog-games')));
}

function purchaseTheme(id){const result=buyTheme(model,id);if(!result.ok){toast('Койн жеткіліксіз. Ойыннан жинап көр.');return;}commit({kind:'buy-theme',id,at:Date.now()},result.state);if(themeOverride)page=previewReturnPage;themeOverride=null;closeDialog();renderStudio();toast(result.spent?'Палитра ашылды және қолданылды.':'Палитра қолданылды.');}

function foodDialog(message=''){
 const care=petStatus(model);if(care.sleeping){openDialog('Миу демалып жатыр','<p>Тамақ беру үшін алдымен оят.</p>',btn('Ұйықтай берсін','close-dialog','secondary')+btn('Ояту','dialog-wake'));return;}
 openDialog('Миудың асы',`<div class="pantry-top"><span>Тоқтық: ${Math.round(care.hunger)}%</span><b>${coinIcon()} ${model.coins}</b></div>${message?`<p class="food-message" role="status">${esc(message)}</p>`:''}<div class="food-list">${FOODS.map(f=>`<div class="food-item">${foodArt(f.id)}<div class="grow"><h3>${f.name}</h3><small>${f.description} · Қорда ${model.food[f.id]}</small><div class="food-item-actions"><button data-companion-action="pet-feed" data-id="${f.id}" ${!model.food[f.id]||care.hunger>=95?'disabled':''}>${care.hunger>=95?'Миу тоқ':'Тамақ беру'}</button><button data-companion-action="food-buy" data-id="${f.id}" ${model.coins<f.price?'disabled':''} aria-label="${f.name} сатып алу, ${f.price} койн">+1 ${coinIcon()} ${f.price}</button></div></div></div>`).join('')}</div>`,btn('Дайын','close-dialog','secondary'));
}

function feedCompanion(id){
 const at=Date.now(),result=feedPet(model,id,at);if(!result.ok){toast(result.error==='full'?'Миу тоқ. Кейін тамақтандырамыз.':result.error==='sleeping'?'Алдымен Миуды оят.':'Қорда тамақ жоқ. Бір порция сатып ал.');return;}
 commit({kind:'feed',id,at},result.state);closeDialog();reactPet('feed',1550);feedback('light');renderPhone();
}
function sleepCompanion(){commit({kind:'sleep',value:!model.petCare.sleeping,at:Date.now()});reactPet(model.petCare.sleeping?'sleep':'wake',900);feedback('light');renderPhone();}
function petSettings(){
 const l=info();openDialog('Миудың кейпі',`<form class="pet-name-row" id="pet-name-form"><label>Мысықтың аты<input id="pet-name" maxlength="18" autocomplete="off" value="${esc(model.petName)}"></label><button aria-label="Атын сақтау">${icon('check')}</button></form><h3 class="wardrobe-heading">Кейіптері</h3><div class="pet-looks">${[['plain','Бала мысық',1],['scarf','Шарф',3],['explorer','Зерттеуші',6],['scholar','Білімпаз',10]].map(([look,label,level])=>`<button class="pet-look ${model.petLook===look?'selected':''} ${l.level<level?'locked':''}" data-companion-action="pet-look" data-look="${look}" data-level="${level}">${catSVG({look,small:true})}<b>${label}</b><small>${level}-деңгей</small></button>`).join('')}</div>`,btn('Дайын','close-dialog','secondary'));
}

function weekStrip(){
 const days=streakCalendar(model.streak);
 return '<ol class="streak-calendar" aria-label="Осы аптадағы оқу күндері">'+days.map((d,i)=>'<li class="'+(d.done?'studied ':'')+(d.today?'today ':'')+(d.future?'future ':'')+(d.done&&days[i+1]?.done?'connected ':'')+'" aria-label="'+d.key+', '+(d.done?'оқыдың':d.today?'бүгін':d.future?'алдағы күн':'оқылмаған күн')+'" '+(d.today?'aria-current="date"':'')+'><span class="week-label">'+d.label+'</span><span class="week-mark">'+(d.done?icon('check'):d.date)+'</span></li>').join('')+'</ol>';
}
function streakView(){
 const s=streakInfo(model.streak);
 return '<section class="streak-screen" aria-label="Күнделікті оқу сериясы"><div class="streak-visual" aria-hidden="true">'+flameIcon()+'</div><div class="streak-number"><strong>'+s.count+'</strong><span>күн қатарынан</span></div><div class="streak-panel">'+weekStrip()+'<div class="streak-message"><strong>'+(s.today?'Бүгінгі қадам жасалды':s.count?'Серияңды жалғастыр':'Алғашқы қадамыңды жаса')+'</strong><p>'+(s.today?'Ертең тағы кездесеміз.':s.count?'Бүгін сабақ, тест, квиз немесе ойын аяқта.':'Бір тапсырманы аяқта да, серияңды баста.')+'</p></div></div>'+btn(s.today?'Тағы ойнау':'Ойынға өту','games','streak-continue')+'</section>';
}

 function act(event){
 const target=event.target.closest('[data-companion-action],[data-companion-theme]');if(!target||target.disabled)return false;event.preventDefault();
 syncOwner();
 if(target.dataset.companionTheme){previewTheme(target.dataset.companionTheme);return;}

 const action=target.dataset.companionAction;
 if(action==='world-study'){host.openStudy();return true;}
 if(action==='world-light'){host.openLight();return true;}
 if(action==='world-play'){startGame(Object.keys(regions).filter(k=>regions[k].need<=model.xp).at(-1));return true;}
 if(action==='world-help'||action==='unlock'){
  const need=regions[target.dataset.region]?.need;
  openDialog(need?'Тағы '+(need-model.xp)+' XP қажет':'Ортақ ұпай',
   '<p>Сабақты аяқтасаң +10 XP. Тест пен топтық тапсырмада әр дұрыс жауапқа +2 XP (ең көбі 120), квиз бен дуэльде +5 XP (ең көбі 60).</p><p>Саяхат пен «Жарықты жеткіз» күніне бір рет +25 XP береді. Бір күнде оқу, квиз және ойыннан ұпай жинасаң, тағы 30 XP аласың.</p><p>XP жаңа ойындар мен Миудың кейіптерін ашады. Сыйлыққа арналған токендер мен Миу койны бөлек жиналады.</p>',btn('Түсіндім','close-dialog'));return true;
 }
 if(['world-move','world-hint','world-reset'].includes(action)){
  const g=activeGame;
  if(!g||!Object.hasOwn(regions,g.kind)||page!=='game'||g.finished)return;
  if(action==='world-reset')resetBoard(g);
  if(action==='world-hint')g.hint=boardHint(g);
  if(action==='world-move'){
   if(!moveBoard(g,Number(target.dataset.cell)))return;
   if(g.won){finishGame();return;}
   feedback('light');
  }
  renderPhone();return true;
 }
 if(action==='home'||action==='profile'){host.go(action);return true;}
 if(action.startsWith('travel-')){travelAct(action,target);return true;}
 if(['games','roadmap','pet','themes','travel'].includes(action)){go(action);return true;}
 if(action.startsWith('start-')){startGame(action.slice(6));return;}
 if(action==='sprint-answer')sprintAnswer(Number(target.dataset.value));
 else if(action==='sprint-next')sprintNext();
 else if(action.startsWith('puzzle-'))playPuzzle(action,target);
 else if(action==='memory-card')flipMemory(target.dataset.card);
 else if(action==='maze-move')mazeMove(Number(target.dataset.dx),Number(target.dataset.dy));
 else if(action==='maze-answer')mazeAnswer(Number(target.dataset.value));
 else if(action==='pet-touch')touchPet();
 else if(action==='food')foodDialog();
 else if(action==='pet-feed')feedCompanion(target.dataset.id);
 else if(action==='food-buy'){const id=target.dataset.id,r=buyFood(model,id);if(r.ok){commit({kind:'buy-food',id,at:Date.now()},r.state);renderPhone();foodDialog('Бір порция қосылды.');}else toast('Койн жеткіліксіз.');}
 else if(action==='pet-sleep')sleepCompanion();
 else if(action==='dialog-wake'){closeDialog();sleepCompanion();}
 else if(action==='pet-settings')petSettings();
 else if(action==='streak')go('streak');
 else if(action==='theme-offer')offerTheme(target.dataset.id);
 else if(action==='theme-buy')purchaseTheme(target.dataset.id);
 else if(action==='preview-close'){themeOverride=null;page=previewReturnPage;renderStudio();}
 else if(action==='motion'){commit({kind:'motion',value:!model.motion,at:Date.now()});renderPhone();}
 else if(action==='pet-look'){const level=Number(target.dataset.level);if(info().level<level){openDialog('Жаңа кейіп',`<div class="result-cat">${catSVG({look:target.dataset.look})}</div><p>Бұл кейіп ${level}-деңгейде ашылады. Тағы ${levelTarget(level)-model.xp} XP қажет.</p>`);}else{commit({kind:'look',id:target.dataset.look,at:Date.now()});renderPhone();if(dialog.open)petSettings();}}
 else if(action==='level')showLevel(Number(target.dataset.level));
 else if(action==='exit-game')leaveGame();
 else if(action==='confirm-exit'){closeDialog();activeGame=null;if(target.dataset.next?.startsWith('host:'))host.go(target.dataset.next.slice(5));else{page=target.dataset.next||'games';renderPhone(false);}}
 else if(action==='close-dialog')closeDialog();
 else if(action==='dialog-games'){closeDialog();go('games');}
 else if(action==='classic-theme'){commit({kind:'theme',id:'classic',at:Date.now()});themeOverride=null;renderStudio();}
 else if(action==='sync-miu'){syncStatus='saving';sync?.request(true);renderPhone();}
 else if(action==='quiz'){host.openQuiz();}
 else if(action==='history'){openDialog('Ұпай тарихы',model.history.length?`<div class="result-history">${model.history.slice(0,8).map(r=>`<div class="history-item">${icon(games[r.kind]?.symbol||'grid')}<span>${esc(games[r.kind]?.title||activities[r.kind]||'Ойын')}</span><b>+${esc(r.xp)} XP${r.bonus?' (30 бонус)':''}</b></div>`).join('')}</div>`:'<p>Ойыннан, квизден және сабақтан алған ұпайың осында көрінеді.</p>');}
return true;
}
 function submitName(event){if(event.target.id!=='pet-name-form')return;event.preventDefault();syncOwner();const name=document.querySelector('#pet-name').value.trim().slice(0,18);if(!name){toast('Мысықтың атын енгіз.');return;}commit({kind:'name',value:name,at:Date.now()});renderPhone();if(dialog.open)petSettings();toast('Аты сақталды.');}
 setInterval(()=>{const g=activeGame;if(!host.active()||page!=='game'||!g||g.kind!=='sprint'||g.answered)return;const left=Math.max(0,Math.ceil((g.endsAt-Date.now())/1000)),clock=document.querySelector('#round-clock');if(clock)clock.innerHTML=left+'<small> с</small>';if(left===0)sprintAnswer(null);},250);
 let travelDate=journey(model).today;
 setInterval(()=>{
  const today=journey(model).today;
  if(!dialog.open&&host.active()&&(page==='pet'||['travel','games'].includes(page)&&today!==travelDate))renderPhone();
  if(today!==travelDate&&!dialog.open){travelDate=today;host.syncPaint?.();}
 },30000);
 document.addEventListener('keydown',event=>{if(!host.active()||event.target.matches('input'))return;if(page==='game'&&activeGame?.kind==='maze'&&!dialog.open){const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(keys[event.key]){event.preventDefault();mazeMove(...keys[event.key]);}}});
 save();applyTheme();
 function view(){
  syncOwner();const views={travel:travelView,pet:petView,games:gamesView,roadmap:roadmapView,themes:themesView,streak:streakView,game:gameView,result:resultView};
  scheduleStageMotion();const content=(views[page]||petView)(),t=theme(),tabs=[['pet','Мысығым'],['games','Ойындар'],['travel','Саяхат'],['roadmap','Деңгейлер']];
  const streak=streakInfo(model.streak);
  const paletteOpen=page==='themes';
  const lead=paletteOpen?'<button class="palette-back" data-companion-action="profile">'+icon('back')+' Баптаулар</button>':page==='streak'?'<button class="streak-back" data-companion-action="pet" aria-label="Мысығыма оралу">'+icon('back')+'</button>':'<button class="streak-trigger '+(streak.today?'lit':'')+' '+(page==='result'&&lastResult?.firstStudyDay?'is-new-day':'')+'" data-companion-action="streak" aria-label="Күн сериясы">'+flameIcon()+' '+streak.count+'</button>';
  const navigation='<nav class="companion-tabs" aria-label="Миу бөлімдері">'+tabs.map(([id,label])=>'<button class="'+(id===page?'active':'')+'" data-companion-action="'+id+'" '+(id===page?'aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav>';
  return '<section class="companion '+(motionAllowed(env,model.motion)?'':'no-motion')+'" data-companion-page="'+page+'" style="--on:'+t.on+';--tint:'+t.tint+';--soft:'+t.soft+';--softInk:'+t.softInk+';--gold:'+t.gold+'">'+(themeOverride?themePreviewBar():'')+
   '<div class="companion-toolbar">'+lead+'<span class="grow"></span>'+(page==='streak'?'':'<span class="companion-coin-balance">'+coinIcon()+' '+model.coins+' <small>Миу койны</small></span>')+(paletteOpen?'':motionSwitch())+(page==='pet'?'<button data-companion-action="pet-settings" aria-label="Мысықтың атын және кейпін өзгерту">'+careIcon('settings')+'</button>':'')+'</div>'+
   (page==='streak'||paletteOpen?'':navigation)+'<div class="companion-content">'+content+'</div>'+(page==='streak'?'':syncNote())+'</section>';
 }
 function syncNote(){
  if(!host.account?.())return '<p class="companion-note">Миудың прогресі осы құрылғыда сақталады.</p>';
  if(syncStatus==='retry')return '<p class="companion-note">Өзгерістер құрылғыда сақталды. <button class="text-link" data-companion-action="sync-miu">Қайта қосылу</button></p>';
  return '<p class="companion-note">'+(syncStatus==='saved'?'Миу прогресі Telegram аккаунтыңда сақталды.':'Миу прогресі синхрондалып жатыр…')+'</p>';
 }

 return {setAppearance,get appearance(){return model.theme==='classic'?appearance:null},get paletteName(){return theme().name},travelCard,earn,level:info,world:()=>worldEntry(model,info().level,icon),streak:()=>streakInfo(model.streak).count,view,act,submitName,syncOwner,study,back,hasActiveGame:()=>page==='game'&&!!activeGame,get state(){return model},get game(){return activeGame},get page(){return page},title:()=>({travel:'Миумен саяхат',pet:esc(model.petName),games:'Талапкер әлемі',themes:'Түс палитрасы',streak:'Күн сериясы',roadmap:'Деңгейлер жолы',game:'Ойын',result:'Ойын нәтижесі'}[page]||'Миу'),section:()=>({games:'training',game:'training',result:'training',roadmap:'stats'}[page]||'profile'),open(next='pet'){syncOwner();page=next;host.go('companion');},canLeave:leave,entry(){syncOwner();return '<button class="classic-companion-entry '+(motionAllowed(env,model.motion)?'miu-entry-alive':'')+'" data-action="companion-open" data-view="pet"><span class="entry-copy"><small>Кішкентай серігің</small><strong>'+esc(model.petName)+'</strong><span>'+info().level+'-деңгей</span><b>Мысығымды көру '+icon('arrow')+'</b></span><span class="entry-cat">'+pet({small:true})+'</span><span class="entry-streak">'+flameIcon()+' '+streakInfo(model.streak).count+'</span></button>';},shortcut(next,label,sub=''){return '<button class="classic-companion-link" data-action="companion-open" data-view="'+next+'">'+icon(next==='roadmap'?'flag':'spark')+'<span class="grow"><strong>'+label+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+icon('chevron')+'</button>';}};
}

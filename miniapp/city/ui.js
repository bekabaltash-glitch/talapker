import {cityGain,cityQuestions,cityInvitation,advanceCity,buildings,cityTitle,cityName,available} from './model.js';
import {cityMap} from './map.js';
import {trainingDay,trainingWeek} from '../growth-model.js?v=37';

const museum={id:'museum',title:'Коллекция мұнарасы',detail:'Бір пәннің үш картасын жина. Мұнара қалаңда қалады.',action:'Карталарды ашу'};
const lots=[...buildings,museum];
const medals=['Алтын кубок','Күміс кубок','Қола кубок'];
const blank=()=>advanceCity({},trainingDay());
const number=i=>'0'+(i+1);
export function createCity(host){
 const {icon,paint,open,owner,account,active}=host;
 let tab='map',selected='',visiting=null,uses={},board=[],previous=[],busy=false,error='',generation=0;
 const state=()=>account()?.cityState||blank();
 const here=()=>owner()===uid&&active();
 let uid=null;
 const connected=()=>!!account()?.telegram;
 const has=id=>connected()&&available(state().level,id);
 function entry(){
  const n=state().level;
  return `<button data-action="city-open" class="city-entry"><span>${cityMap(n,false,'',true)}</span>
   <span><b>Менің қалам</b><small>${cityTitle(n)} · ${buildings.filter(b=>b.need<=n).length}/8 ғимарат</small></span>${icon('chevron')}</button>`;
 }
 async function arrive(raw){
  const invite=cityInvitation(raw);
  if(!connected())return;
  paint();
  if(!invite)return sync(false,true);
  const user=owner();
  busy=true;paint();
  try{
   const v=await (await host.api()).cityGuest(user,invite);
   if(!active()||user!==owner())return;
   if(v)visiting=v;
   else error='Бұл қала осы аптада жарысқа қатыспаған.';
  }catch{error='Қала ашылмады. Байланысты тексер.';}
  finally{busy=false;if(active())paint();}
 }
 async function sync(join=false,show=false,receipt=null){
  const user=owner();
  if(!connected()||!user)return;
  const run=++generation;
  if(show){busy=true;error='';paint();}
  try{
   const api=await host.api();
   const next=await api.syncCity(user,join,(old,saved,paid)=>{
    if(!receipt||user!==owner())return;
    const source=receipt.mode==='personal'?'daily':receipt.reward?'test':'quiz';
    host.gain(receipt,cityGain(old,saved,source,paid));
   });
   if(user!==owner()||generation!==run)return;
   account().cityState=next;
   if(here()){
    const limits=await api.cityUses(user);
    const results=await Promise.all([tab==='week'?api.cityBoard(user):[],api.cityBoard(user,true,tab==='previous'?20:3)]);
    if(user===owner()&&generation===run){uses=limits;[board,previous]=results;}
   }
  }catch{
   if(user===owner()&&generation===run)error='Қала деректері жаңармады. Байланысты тексеріп, қайта көр.';
  }finally{
   if(generation===run){busy=false;if(here())paint();}
  }
 }
 function visit(){
  const v=visiting;
  return `<button class="text-link" data-action="city-return">← Өз қалама қайту</button>
   <div class="city-sky"><strong>${cityName(v.alias)}</strong><small>${cityTitle(v.level)} · ${v.points} ұпай</small>
   ${cityMap(v.level,false,'',true)}</div>
   <div class="city-list">${buildings.filter(b=>v.level>=b.need).map(b=>`<div>✓ ${b.title}</div>`).join('')}</div>`;
 }
 function standings(s){
  const old=tab==='previous',rows=old?previous:board;
  return `<div class="city-copy">Апта дүйсенбіде Алматы уақытымен басталады. Күндік тапсырмаға 5 ұпай, алғашқы Arena квизіндегі әр дұрыс жауапқа 1 ұпай, тесттен тапқан әр токенге 1 ұпайдан, күніне ең көбі 8 ұпай беріледі.</div>
   ${!s.alias?`<p>Қатыссаң, басқа оқушылар қала кодыңды, даму деңгейіңді және апталық ұпайыңды көреді. Атың көрсетілмейді.</p><button class="btn" data-action="city-join" ${!connected()||busy?'disabled':''}>Жарысқа қосылу</button>`:
   `<div class="city-row"><b>${cityName(s.alias)}</b><strong>${s.week===trainingWeek(trainingDay())?s.points:0} ұпай · осы апта</strong></div>`}
   ${s.alias&&s.points&&!old?'<button class="text-link" data-action="city-share">Қала сілтемесін көшіру</button>':''}
   <h2>${old?'Өткен апта':'Осы апта'} · Үздік 20</h2>
   <p>Үздік үш қала келесі аптаға кубок алады. Қаланы көру үшін атауын бас.</p>
   ${rows.map((v,i)=>`<button class="city-rank" data-action="city-visit" data-index="${i}"><b>${i+1}</b><span>${cityName(v.alias)}${s.alias===v.alias?' · Сен':''}
   <small>${old&&i<3?medals[i]:cityTitle(v.level)}</small></span><strong>${v.points}</strong>${icon('chevron')}</button>`).join('')||`<p>${busy?'Жүктелуде…':'Әзірге нәтиже жоқ.'}</p>`}`;
 }
 function map(s){
  const level=s.level,monument=host.album().frames.length>0;
  const chosen=lots.find(b=>b.id===selected)||buildings.find(b=>b.need>level)||buildings[0];
  const unlocked=b=>b===museum?monument:b.need<=level;
  const trophy=previous.findIndex(r=>r.alias===s.alias);
  const idx=lots.indexOf(chosen),locked=!unlocked(chosen);
  const today=uses.day===trainingDay();
  const used=today&&(chosen.id==='library'&&uses.test||chosen.id==='university'&&uses.full);
  const left=chosen.need-level;
  const hint=chosen===museum?'Пән жинағы':locked?'Тағы '+left+' ресурс':chosen.id==='bank'?'Келесі бонусқа '+(20-s.bank%20)+' токен':used?'Қолданылды':'Ашық';
  const lights=host.gameXP()>=100;
  const current=s.day===trainingDay();
  const daily=current&&s.today-s.quiz-Math.min(s.exam,8)===5;
  const exam=current&&s.exam>0,quiz=current&&s.quiz>0;
  const mission=!daily?['daily','5 сұраққа жауап бер · +1 материал']:!exam?['exam','Тесттен токен ал · +1 материал']:!quiz?['quiz','Arena квизі · +1 энергия']:null;
  const people=1+(account()?.rewards?.length||0);
  return `<section class="city-sky ${lights?'city-lights':''} stage-${level>=10?3:level>=5?2:1}">
   <div class="city-row"><strong>${cityTitle(level)}</strong><span>${level} ресурс</span></div>
   <small>${trophy>=0&&trophy<3?medals[trophy]+' · ':''}${people} тұрғын · ${host.gameXP()} ойын XP</small>
   ${cityMap(level,monument,chosen.id)}
   <div class="city-stock"><span>Материал <b>${s.days+s.tests}</b></span><span>Энергия <b>${s.energy}</b></span></div>
  </section>
  <section class="city-info" aria-live="polite">
   <div class="city-row"><h2>${idx===8?'✦':number(idx)} · ${chosen.title}</h2><small>${hint}</small></div>
   <p>${chosen.detail}</p>
   ${locked&&chosen!==museum?`<progress aria-label="Ғимарат прогресі" value="${level}" max="${chosen.need}"></progress>
    ${connected()?(mission?`<button class="btn city-mission" data-action="city-${mission[0]}">${mission[1]}</button>`:'<p>Бүгінгі үш ресурсты жинадың. Келесі тапсырмалар түнгі 00:00-де ашылады.</p>'):''}`:
    `<button class="btn" data-action="city-use" data-id="${chosen.id}" ${used||!connected()&&chosen!==museum&&chosen.id!=='hall'?'disabled':''}>${used?(chosen.id==='library'?'Ертең ашылады':'Дүйсенбіде ашылады'):chosen.action}</button>`}
  </section>
  <div class="city-tasks"><button data-action="city-daily" ${daily?'disabled':''}>${daily?'✓ ':''}Күндік 5</button><button data-action="city-exam">${exam?'✓ ':''}Тест</button><button data-action="city-quiz">${quiz?'✓ ':''}Квиз</button></div>
  <p>Күндік 5 сұрақты аяқта немесе «Токенге тапсыру» арқылы тесттен токен ал. Әрқайсысы күніне бір материал береді. Бүгінгі алғашқы Arena квизінде кемінде бір дұрыс жауап берсең, бір энергия аласың. Ғимараттар автоматты түрде ашылады.</p>
  <div class="city-list">${lots.map((b,i)=>`<button data-action="city-select" data-id="${b.id}" aria-pressed="${chosen===b}"><span>${i===8?'✦':number(i)}</span>${b.title}<small>${unlocked(b)?'✓':i===8?'3 карта':b.need+' ресурс'}</small></button>`).join('')}</div>
  <button class="city-rank" data-action="nav" data-page="invite">${icon('user')} Дос шақыру · +1 тұрғын ${icon('chevron')}</button>`;
 }
 function view(){
  if(uid!==owner()){uid=owner();generation++;busy=false;error='';board=[];previous=[];uses={};visiting=null;selected='';tab='map';}
  if(visiting)return `<div class="city-view">${visit()}</div>`;
  return `<div class="city-view">
    <div class="city-row"><button class="text-link" data-action="world-return">← Талапкер әлемі</button>
    ${connected()?`<button class="text-link" data-action="city-refresh" ${busy?'disabled':''}>${busy?'Жүктелуде…':'Жаңарту'}</button>`:''}</div>
    <div class="city-tabs">${[['map','Қалам'],['week','Жарыс'],['previous','Өткен апта']].map(([id,name])=>`<button data-action="city-tab" data-tab="${id}" ${busy?'disabled':''} aria-pressed="${tab===id}">${name}</button>`).join('')}</div>
    ${error?`<p role="alert">${error}</p>`:''}
    ${connected()?'':`<p>Бұл қаланың үлгісі. Құрылысты бастау үшін <a href="${host.url}" data-action="open-telegram">Telegram арқылы кір.</a></p>`}
    ${tab==='map'?map(state()):standings(state())}</div>`;
 }
 async function act(action,target){
  const id=target.dataset.id;
  if(action==='city-open'){tab='map';visiting=null;selected='';error='';host.go('city');return sync(false,true);}
  if(action==='city-refresh'||action==='city-join')return sync(action==='city-join',true);
  if(action==='city-tab'){
   tab=target.dataset.tab;visiting=null;paint();
   if(connected()&&tab!=='map'){
    const user=owner(),prior=tab==='previous',run=++generation;
    busy=true;error='';paint();
    try{
     const rows=await (await host.api()).cityBoard(user,prior);
     if(user===owner()&&run===generation){if(prior)previous=rows;else board=rows;}
    }catch{if(run===generation)error='Рейтинг жүктелмеді. Жаңартып көр.';}
    finally{if(run===generation){busy=false;if(here())paint();}}
   }
   return;
  }
  if(action==='city-visit'){visiting=(tab==='previous'?previous:board)[Number(target.dataset.index)];paint();return host.top();}
  if(action==='city-return'){visiting=null;host.top();tab='map';paint();return sync(false,true);}
  if(action==='city-share'){
   const {alias,week,points}=state();
   if(alias&&points)return host.copy(host.url+'=city_'+week+'_'+alias);
  }
  if(action==='city-select'){selected=id;paint();return host.focus();}
  if(action==='city-exam')return host.setup('subject');
  if(action==='city-quiz')return host.quiz();
  if(action==='city-daily')return host.daily();
  if(action!=='city-use')return;
  if(id==='museum')return host.albumOpen();
  if(id==='hall')return open(`<h2 id="modal-title">Қала атақтары</h2><p>100 ойын XP жинасаң, қаланың түнгі шамдары жанады.</p>${[0,2,5,10].map(n=>`<p>${cityTitle(n)} · ${n} ресурс</p>`).join('')}<button class="btn" data-action="close-modal">Жабу</button>`);
  if(!has(id))return;
  if(id==='library'||id==='lab')return host.setup(id);
  if(id==='university')return host.setup('full');
  if(id==='games')return host.world();
  if(id==='arena')return host.duel();
  if(id==='bank'||id==='shop')return host.coins(id==='bank'?'history':'shop');
 }
 return {act,view,entry,has,sync,record:a=>sync(false,false,a),arrive,invite:cityInvitation,questions:cityQuestions};
}

import {SUBJECTS} from './model.js?v=37';

// A separate engraved emblem and foil colour for each subject.
const art={
 history:['#ffc377','M4 32h36M8 28h28M11 28V16m7 12V16m8 12V16m7 12V16M5 13l17-9 17 9z'],
 reading:['#89dbff','M22 13Q13 6 4 9v24q9-3 18 4 9-7 18-4V9q-9-3-18 4v24M10 17l6 2m-6 5 6 2m12-7 6-2m-6 9 6-2'],
 mathLiteracy:['#bca1ff','M6 14h12M12 8v12M6 32h12m8-18h12m-12 15h12m-12 6h12M7 6'],
 mathematics:['#99f8ce','M4 24h8l6 12L26 8h14m-12 12 10 12m-10 0 10-12'],
 informatics:['#80e4ff','M14 11 3 22l11 11m16-22 11 11-11 11M26 5l-8 34'],
 physics:['#fba9ff','M38 22a16 6 0 1 1-32 0 16 6 0 1 1 32 0M30 36a16 6 60 1 1-16-28 16 6 60 1 1 16 28M14 36a16 6 120 1 1 16-28 16 6 120 1 1-16 28'],
 chemistry:['#8ee6cf','M15 5h14m-11 0v13L6 36q0 3 4 3h24q4 0 4-3L26 18V5M13 26q4-3 9 0t9 0M18 32h1m7 1h1'],
 biology:['#b3f47f','M6 39 30 15M11 34Q-3 10 37 6q3 38-26 28M20 25V15m0 10h10'],
 geography:['#81dfff','M39 22a17 17 0 1 1-34 0 17 17 0 1 1 34 0M22 5q-16 17 0 34 16-17 0-34M6 22h32M9 12q13 6 26 0M9 32q13-6 26 0'],
 worldHistory:['#fca991','M9 5h26M9 39h26M13 5q0 11 9 17-9 6-9 17m18-34q0 11-9 17 9 6 9 17M16 34l6-5 6 5z'],
 law:['#ffd579','M22 6v32M13 38h18M4 12l18-3 18 3M10 12 3 26h14zM34 12l-7 14h14zM3 26q7 10 14 0m10 0q7 10 14 0'],
 foreignLanguage:['#91f2e9','M7 7h30v23H21L10 38v-8H7zM13 15h18M13 22h11'],
 kazakhLanguage:['#9dd1ff','M9 7v30m0-15L28 7M9 22h9l11 11h5v6M27 15l6-6'],
 russianLanguage:['#feb891','M10 36 22 7l12 29M14 26h16M6 36h8m16 0h8'],
 kazakhLiterature:['#d9afff','M5 38 31 12M12 31Q7 12 38 5q0 20-13 22l-4 5zM21 22l1-8m-1 8 9-1'],
 russianLiterature:['#ffadcc','M7 38h30M13 33l-4-9L26 7l11 11-17 17zM13 33l11-11m0 0 1 1M23 10l11 11'],
 strategy:['#cfff77','M6 34h10V22h12V9h10m-6-5 6 5-6 5M6 31v6'],
 analysis:['#cfff77','M7 35V23m10 12V13m10 22V19m10 16V6M6 16l10-9 11 6 9-10'],
 speed:['#cfff77','M26 3 8 26h13l-3 15 19-25H24z'],
 elite:['#ffda86','M6 33 3 12l11 8 8-14 8 14 11-8-3 21zM8 38h28M22 22v4']
};
function emblem(id,level=3){
 const [,path]=art[id];
 return `<svg class="album-gem" viewBox="0 0 100 100" aria-hidden="true">
  <path fill="currentColor" opacity=".16" d="M50 3 90 26v48L50 97 10 74V26Z"/>
  <path fill="currentColor" opacity=".36" d="M10 26 50 3 90 26 80 32 50 15 20 32ZM10 74l10-6 30 17v12Z"/>
  <g fill="none" stroke="currentColor">
   <path d="M50 3 90 26v48L50 97 10 74V26Z M50 15 80 32v36L50 85 20 68V32Z"/>
   ${level>1?'<circle cx="50" cy="50" r="39" stroke-dasharray="1 4"/>':''}
   ${level>2?'<path d="m2 50 8-9 8 9-8 9zM82 50l8-9 8 9-8 9z" fill="currentColor"/>':''}
   <path d="${path}" transform="translate(28 28)" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7"/>
  </g></svg>`;
}
const tint=id=>`style="--foil:${art[id][0]}"`;
const header=(m,id)=>`<div class="album-crest ${m.frames.length?'framed':''}" ${tint(id)}>${emblem(id)}
 <span><small>${m.earned?'МЕНІҢ АТАҒЫМ':'МЕНІҢ ЖИНАҒЫМ'}</small><strong>${m.title}</strong>
 <span>${m.owned}/${m.total} карта · ${m.earned}/6 атақ</span></span></div>`;
function card(set,c,i,icon){
 return `<button data-action="album-card" data-subject="${set.id}" data-index="${i}" class="album-card rarity-${i} ${c.won?'won':''}" ${tint(set.id)}>
 <span class="album-num"><span>${'◆'.repeat(i+1)}</span>${c.won?'✓':icon('lock')}</span>${emblem(set.id,i+1)}
 <b>${c.name}</b><small>${c.won?'Жиналды':c.min+'% · '+c.have+'/'+c.need+' күн'}</small></button>`;
}
export function createAlbumUI({planner,icon,read,write,open,close,go,paint,setup,world}){
 let tab='cards',fromWorld=false;
 const key=()=>'albumFrame_'+planner.owner();
 const frame=m=>{
  const pick=read(key(),null);
  return m.frames.find(s=>s.id===pick)?.id||m.frames[0]?.id||m.titles.filter(t=>t.won).at(-1)?.id||'strategy';
 };
 function entry(){
  const m=planner.album();
  return `<button class="album-entry" data-action="album-open">${header(m,frame(m))}${icon('chevron')}</button>`;
 }
 function view(){
  const m=planner.album(),selected=frame(m);
  return `<div class="album-wrap">
   <button class="text-link back-link" data-action="album-back">${icon('back')} ${fromWorld?'Талапкер әлемі':'Профиль'}</button>
   ${header(m,selected)}
   <div class="album-tabs">${[['cards','Карталар'],['titles','Атақтар']].map(([id,label])=>`<button data-action="album-tab" data-tab="${id}" aria-pressed="${tab===id}">${label}</button>`).join('')}</div>
   ${tab==='titles'?`<p>Ең жоғары атағың профильде автоматты түрде көрінеді. Бұрын алған атақтарың сақталады.</p>
    <div class="album-titles">${m.titles.map(t=>`<article class="album-title ${t.won?'won':''}" ${tint(t.id)}>
    ${emblem(t.id)}<div><h3>${t.name}</h3><p>${t.rule}</p><b>${t.won?'✓ Алдың · ':''}${t.progress}</b></div></article>`).join('')}</div>`:
    `<p>Пәннен үш карта жинап, профильге жақтау аш. Тест пен квизде барлық сұраққа жауап бер. Әр пәннен күніне ең жақсы нәтижең есептеледі.</p>
    <div class="album-sets">${m.sets.map(set=>`<section>
     <div class="album-row"><h2>${SUBJECTS[set.id]}</h2><span>${set.owned}/3</span></div>
     <div class="album-hand">${set.cards.map((c,i)=>card(set,c,i,icon)).join('')}</div>
     ${set.owned===3?`<button class="album-frame" data-action="album-frame" data-subject="${set.id}" ${selected===set.id?'disabled':''}>${selected===set.id?'✓ Профильдегі жақтау':'Осы жақтауды таңдау'}</button>`:''}
    </section>`).join('')}</div>`}
  </div>`;
 }
 function back(){return fromWorld?world():go('profile');}
 function act(action,t,page){
  const {subject,index}=t.dataset;
  if(action==='album-back')return back();
  if(action==='album-open'){
   fromWorld=page==='companion';tab=t.dataset.tab==='titles'?'titles':'cards';
   return go('album');
  }
  if(action==='album-tab'){tab=t.dataset.tab;return paint();}
  const set=planner.album().sets.find(s=>s.id===subject);
  if(!set)return;
  if(action==='album-frame'&&set.owned===3){write(key(),subject);return paint();}
  if(action==='album-test'&&set.active){close();return setup('subject',subject);}
  if(action!=='album-card')return;
  const c=set.cards[Number(index)];
  if(!c)return;
  const days=['Бір рет','Екі бөлек күнде','Үш бөлек күнде'][c.need-1];
  open(`<div class="album-detail" ${tint(subject)}>
   <button type="button" class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button>
   ${emblem(subject,c.need)}<small>${SUBJECTS[subject]}</small>
   <h2 id="modal-title">${c.name}</h2><b>${c.won?'✓ Карта сенікі':c.have+' / '+c.need+' күн'}</b>
   <p>${days} осы пәннен кемінде ${c.min}% жина. Барлық сұраққа жауап бер. Осы пәнге кемінде 5 ұпай бөлінген тест пен квиз есептеледі.</p>
   ${set.active?`<button class="btn" data-action="album-test" data-subject="${subject}">Пәндік тестті ашу</button>`:'<p>Бұл пән бұрынғы комбинацияңда болды.</p>'}
   </div>`);
 }
 return {view,entry,act,back};
}

import {regions,nextRegion,todayMask} from './world.js';

const worlds=Object.entries(regions);
function destination(xp){
 const next=nextRegion(xp);
 return next?next.title+' · тағы '+(next.need-xp)+' XP':'Үш аймақ та ашылды';
}
export function worldEntry(state,level,icon){
 return `<button class="world-entry" data-action="companion-open" data-view="games">
  <span class="planet planet-stars" aria-hidden="true"></span>
  <span><b>Талапкер әлемі</b><small>${level}-деңгей · ${state.xp} XP</small></span>
  <span class="world-enter">Кіру ${icon('arrow')}</span></button>`;
}
export function worldMap(state,level,icon){
 const mask=todayMask(state),xp=state.xp;
 const nodes=worlds.map(([kind,r],i)=>{
  const open=r.need<=xp;
  return `<button class="world-stop stop-${i} ${open?'':'locked'}" data-companion-action="${open?'start-'+kind:'unlock'}" data-region="${kind}" aria-label="${r.title} · ${open?'Ойнау':'Тағы '+(r.need-xp)+' XP'}">
    <span class="planet planet-${kind}"></span><b>${r.title}</b>
    <small>${open?'Ойнау · +'+r.xp+' XP':r.need+' XP'}</small></button>`;
 }).join('');
 const tasks=[[1,'Оқу','world-study'],[2,'Квиз','quiz'],[4,'Ойын','world-play']];
 return `<section class="world-map">
  <div class="world-summary"><strong>${xp} XP</strong><span>${level.level}-деңгей</span>
   <button data-companion-action="history" aria-label="Ұпай тарихы">Тарих ${icon('chevron')}</button></div>
  <div class="world-orbit">${nodes}</div>
  <div class="world-target"><span>${destination(xp)}</span><button data-companion-action="world-help">XP қалай жиналады?</button></div>
  </section>
  <section class="world-day"><div><b>Күндік үштік</b><strong>${mask===7?'✓ +30 XP алдың':'+30 XP'}</strong></div>
   <div>${tasks.map(([bit,title,action])=>`<button class="${mask&bit?'done':''}" data-companion-action="${action}">${mask&bit?'✓ ':''}${title}${mask&bit?'':' ↗'}</button>`).join('')}</div></section>`;
}
export function boardView(g,roundHeader,icon){
 const r=regions[g.kind],water=g.kind==='water',stars=g.kind==='stars';
 const key=(i,body,disabled,label='')=>`<button data-companion-action="world-move" data-cell="${i}" ${disabled?'disabled':''} class="${g.hint===i?'suggested':''}" ${label?'aria-label="'+label+'"':''}>${body}</button>`;
 let content;
 if(water){
  const [a,b]=g.board,[x,y,goal]=g.pool;
  content=`<div class="world-lake"><strong>Кез келген ыдысқа ${goal} л жина</strong>
   <div class="world-jugs">${[a,b].map((v,i)=>`<div><span style="--amount:${v/g.pool[i]*100}%"><b>${v} л</b></span>${g.pool[i]} литр</div>`).join('')}</div>
   <div class="world-taps">${['Толтыр','Толтыр','Оңға →','← Солға','Босат','Босат'].map((s,i)=>key(i,s,[a===x,b===y,!a||b===y,!b||a===x,!a,!b][i],(i%2?y:x)+' л · '+s)).join('')}</div></div>`;
 }else{
  content=`<div class="world-grid ${g.kind}">${Array.from({length:9},(_,i)=>{
   const lit=g.board&(1<<i),v=stars?null:Number(g.board[i]);
   return stars?key(i,'<span class="'+(lit?'shining':'')+'">✦</span>',false,(i+1)+' · '+(lit?'Жанып тұр':'Сөнген')):
    key(i,v||'',!v,String(v||'Бос орын'));
  }).join('')}</div>`;
 }
 return `<section class="world-round">${roundHeader(r.title,'+'+r.xp+' XP · 20 Миу койны')}
 <p>${r.description}</p>${content}
 <div class="world-tools"><button data-companion-action="world-reset">${icon('refresh')} Қайта</button>
 <b aria-live="polite">${g.moves} қадам</b>
 <button data-companion-action="world-hint">Көмек</button></div>
 <small role="status">${g.hint==null?'':g.kind==='slide'?'Белгіленген тасты бос орынға жылжыт.':'Белгіленген батырманы бас.'}</small></section>`;
}

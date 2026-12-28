// The personal score target comes from the synced planner. Tuition estimates stay on this device.
const money=value=>String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₸';
const logo='<svg aria-hidden="true" viewBox="0 0 30 30"><path d="M0 4H30L26 10H4ZM6 13H13V29H11L6 21ZM17 13H24L17 23Z" fill="#ffcf90"/></svg>';
const cap='<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 9 12 4l10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8"/></svg>';
export function createRise({onSolve,read,write,owner,icon,esc,open,close,modal,paint}){
 const key=()=>'tuition_'+owner();
 function estimate(){
  const saved=read(key(),null);
  if([3,4,5,6].includes(saved?.years)&&Number.isSafeInteger(saved.fee)&&saved.fee>0&&saved.fee<=99999999)return saved;
  return {fee:1500000,years:4,example:true};
 }
 function hero({news,avatar,streak,balance,goal,full,prior,diagnose}){
  const change=full&&prior?full.score-prior.score:null;
  const delta=change===null?'':`<span class="rise-delta ${change<=0?'neutral':''}">${change>0?'↗ +'+change:change<0?'↘ '+change:'±0'} балл</span>`;
  const target=goal?goal+' балл':'Мақсат қою';
  const lead=full&&goal?(goal>full.score?'Тағы '+(goal-full.score)+' балл қалды':'Мақсатыңа жеттің!'):
   full?'Келесі мақсатың':diagnose?'Грантқа алғашқы қадам':'Толық сынаққа дайынсың ба?';
  return `<section class="rise-hero">
   <header class="topbar"><h1 id="main-heading" tabindex="-1">${logo}TALAPKER</h1>
    <div class="rise-wallet"><button data-action="companion-open" data-view="streak" aria-label="${streak} күн қатарынан">${icon('flame')}${streak}</button>
    <button data-action="nav" data-page="coins" aria-label="Сыйлықтар · ${balance} токен"><i>T</i>${balance}</button>
    <button class="avatar" data-action="nav" data-page="profile" aria-label="Профиль">${esc(avatar)}</button></div></header>
   ${news}
   <button class="rise-score" ${full?'data-action="nav" data-page="stats"':'data-action="plan-settings"'}>
    <span>${full?'Соңғы ҰБТ сынағы':goal?'ҰБТ-дағы мақсатым':'ҰБТ · Ең жоғары балл'}</span>
    <strong>${full?full.score:goal||140}${full||goal?'<small> / 140</small>':''}</strong>
    ${full?(delta||'<span>Нәтижені көру →</span>'):'<span>'+(goal?'Мақсатты өзгерту':'Мақсат қою')+' ↗</span>'}
   </button>
   <button class="rise-goal" ${full?'data-action="plan-settings"':diagnose?'data-action="plan-task" data-step="diagnostic"':'data-action="setup-full"'}>
    <b>${lead}</b><small>${full?'Мақсатым · <em>'+target+' ↗</em>':diagnose?'Алдымен деңгейіңді анықта':'120 сұрақ · 5 пән'}</small>
   </button></section>`;
 }
 function rewards({prize,photo,progress}){
  const {fee,years,example}=estimate();
  return `<div class="rise-rewards">
   <button data-action="rise-fees">${cap}<span><small>Толық грант · ${years} жылдық ${example?'есеп үлгісі':'ықтимал үнем'}</small><strong>${money(fee*years)}</strong></span>${icon('chevron')}</button>
   <button class="rise-gift" data-action="nav" data-page="coins">
    ${prize?`<span class="rise-photo">${photo}</span><span><b>${esc(prize.title)}</b>
      <span class="rise-meter"><i style="width:${progress.percent}%"></i></span>
      <small>${progress.ready?'Токен жеткілікті · Шарттарын көру':'Тағы '+progress.remaining+' токен қалды'}</small></span>`:
      icon('gift')+'<span><b>Сыйлық таңдау</b><small>Жинаған токендеріңді сыйлыққа айырбаста</small></span>'}
    ${icon('chevron')}</button></div>`;
 }
 function fees(){
  const {fee,years,example}=estimate(),uid=owner();
  open(`<h2 id="modal-title">Грантпен қанша үнемдеймін?</h2>
   <p>${example?'Мысал ретінде жылына 1 500 000 ₸ алынды. ':''}Өзің таңдаған оқу орнының жылдық ақысын енгіз.</p>
   <form id="rise-fees"><label>Жылдық ақы, ₸<input type="number" name="fee" min="1" max="99999999" required inputmode="numeric" value="${fee}"></label>
   <label>Оқу мерзімі<select name="years">${[3,4,5,6].map(y=>`<option value="${y}" ${y===years?'selected':''}>${y} жыл</option>`).join('')}</select></label>
   <output>${money(fee*years)}</output><p>Бұл есеп грант оқу ақысын толық өтейді және жылдық баға өзгермейді деген болжамға негізделген. Сома қолыңа берілмейді. Есеп осы құрылғыда сақталады.</p>
   <small role="alert"></small><div class="dialog-actions"><button class="btn secondary" type="button" data-action="close-modal">Жабу</button>
   <button class="btn" type="submit">Сақтау</button></div></form>`);
  const form=modal.querySelector('#rise-fees');
  const values=()=>({fee:Number(form.querySelector('input').value),years:Number(form.querySelector('select').value)});
  form.oninput=()=>{
   const {fee,years}=values();
   form.querySelector('output').textContent=form.checkValidity()?money(fee*years):'—';
  };
  form.onsubmit=e=>{
   e.preventDefault();
   if(uid!==owner())return close();
   if(!form.checkValidity())return;
   try{write(key(),values());}catch{form.querySelector('[role=alert]').textContent='Құрылғы жадын тексер.';return;}
   close();paint();
  };
 }
 // Tile masks in clockwise order: north, east, south, west.
 let turns,finished,amount,player;
const target=[10,12,6,12,6,9,6,12,3,10,9,5,3,9,5,3];
const rotate=v=>((v<<1)&15)|(v>>3);
function startGrid(){
 turns=target.map((v,i)=>[1,4,7,9,10].includes(i)?rotate(v):v);
 finished=false;amount=0;player=owner();
 open(`<div class="rise-logic"><h2 id="modal-title">Жарықты жеткіз</h2><p>Бөліктерді түртіп бұр. Екі алтын нүктені бір жолмен қос.</p><div class="rise-lines"></div><div class="rise-status" aria-live="polite"></div><button data-action="close-modal" class="btn secondary wide">Жабу</button></div>`);
 draw();
}
function draw(){
 const lit=new Set();
 if(turns[0]&8)lit.add(0);
 const step=[-4,1,4,-1];
 for(const i of lit){
  for(let j=0;j<4;j++){
   const next=i+step[j];
   if(next<0||next>15||j===1&&i%4===3||j===3&&i%4===0)continue;
   if(turns[i]&(1<<j)&&turns[next]&(1<<((j+2)%4)))lit.add(next);
  }
 }
 finished=!!(lit.has(15)&&(turns[15]&2));
 modal.querySelector('.rise-lines').innerHTML=turns.map((v,i)=>{
  const paths=['V0','H60','V60','H0'].map((c,j)=>v&(1<<j)?'M30 30'+c:'').join('');
  return `<button class="tile ${lit.has(i)?'live':''}" data-action="rise-rotate" data-rotate="${i}" aria-label="${i+1}-бөлікті бұру"><svg viewBox="0 0 60 60"><path d="${paths}" fill="none" stroke="${lit.has(i)?'#ffdb94':'#767797'}" stroke-width="5" stroke-linecap="round"/>${i===0||i===15?'<circle cx="'+(i?59:1)+'" cy="30" r="6.5" fill="#ffc97f"/>':''}</svg></button>`;
 }).join('');
 const status=modal.querySelector('.rise-status');
 if(finished){
  const xp=onSolve?.(player);
  status.textContent='Жол қосылды! '+amount+' қадам. '+(xp?'+'+xp+' XP':'Бүгінгі XP алынды.');
  modal.querySelector('[data-action="close-modal"]').insertAdjacentHTML('beforebegin','<button class="world-receipt" data-action="world-return">Әлем картасы →</button>');
 }else status.textContent='Қадам саны · '+amount;
}
 function turn(i){
  if(!turns||finished||!Number.isInteger(i)||i<0||i>15)return;
  turns[i]=rotate(turns[i]);amount++;draw();
  modal.querySelector('[data-rotate="'+i+'"]').focus({preventScroll:true});
 }
 return {logo,hero,rewards,fees,startGrid,turn};
}

const logo='<svg aria-hidden="true" viewBox="0 0 30 30"><path d="M0 4H30L26 10H4ZM6 13H13V29H11L6 21ZM17 13H24L17 23Z" fill="currentColor"/></svg>';
const photo='<img src="hero.webp?v=1" width="1200" height="1400" alt="" decoding="async">';
// One printed answer row. The letter fills with graphite while it is pressed.
const choice=(letter,action,title,detail,{style='',extra=''}={})=>`<button class="choice ${style}" data-action="${action}" ${extra}>
  <span class="choice-letter" aria-hidden="true">${letter}</span>
  <span class="choice-copy"><strong>${title}</strong><small>${detail}</small></span></button>`;
// Progress on the answer sheet: one circle per unit, filled as units are finished.
const bubbles=(total,filled)=>`<span class="bubbles" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<filled?'on':''}" style="--i:${i}"></i>`).join('')}</span>`;
export function createRise({onSolve,owner,icon,esc,open,modal}){
 function welcome(){
  return `<main class="welcome page-welcome">
   <div class="welcome-photo">${photo}</div>
   <section class="welcome-sheet">
    <p class="welcome-brand">${logo}TALAPKER</p>
    <h1 id="main-heading" tabindex="-1">ҰБТ-ға қалай дайындаламыз?</h1>
    <ol class="welcome-steps">
     <li><span class="choice-letter" aria-hidden="true">1</span><span><strong>Деңгейіңді анықта</strong><small>5 пәннен 15 сұрақ</small></span></li>
     <li><span class="choice-letter" aria-hidden="true">2</span><span><strong>Күн сайын жаттық</strong><small>Қателеріңе арналған қысқа тапсырмалар</small></span></li>
     <li><span class="choice-letter" aria-hidden="true">3</span><span><strong>Толық ҰБТ тапсырып көр</strong><small>120 сұрақ, алғашқысы тегін</small></span></li>
    </ol>
    <button class="btn wide" data-action="welcome-start">Бастау</button>
    <p class="welcome-note">Жаттығу сұрақтары. Ресми ҰБТ базасы емес.</p>
   </section></main>`;
 }
 function hero({avatar,streak,balance,goal,full,prior}){
  const change=full&&prior?full.score-prior.score:null;
  const delta=change===null?'':`<span class="rise-delta ${change<0?'down':change?'':'neutral'}">${change>0?'+'+change:change<0?'−'+-change:'±0'} балл</span>`;
  const lead=full&&goal?(goal>full.score?'Тағы '+(goal-full.score)+' балл қалды':'Мақсатыңа жеттің!'):goal?'Мақсатың · '+goal+' балл':'Қанша балл жинағың келеді?';
  return `<section class="rise-hero">
   <header class="topbar"><h1 id="main-heading" tabindex="-1">${logo}TALAPKER</h1>
    <div class="rise-wallet"><button data-action="companion-open" data-view="streak" aria-label="${streak} күн қатарынан">${icon('flame')}${streak}</button>
    <button data-action="nav" data-page="coins" aria-label="Сыйлықтар · ${balance} токен"><i class="token-mark" aria-hidden="true"></i>${balance}</button>
    <button class="avatar" data-action="nav" data-page="profile" aria-label="Профиль">${esc(avatar)}</button></div></header>
   <div class="hero-photo">${photo}
    <div class="hero-score${full?' has-score':''}">${full?`<button class="rise-score" data-action="nav" data-page="stats"><span>Соңғы ҰБТ</span>
      <strong>${full.score}<small> / ${full.maximum}</small></strong>${delta}</button>`:''}
     <button class="rise-goal" data-action="plan-settings"><b>${lead}</b><small>${goal?(full?'Мақсатың '+goal:'Өзгерту'):'Мақсат қою'}</small></button></div></div></section>`;
 }
 function rewards({prize,photo,progress}){
  return `<div class="rise-rewards">
   <button class="rise-gift" data-action="nav" data-page="coins">
    ${prize?`<span class="rise-photo">${photo}</span><span><b>${esc(prize.title)}</b>
      <span class="rise-meter"><i style="width:${progress.percent}%"></i></span>
      <small>${progress.ready?'Токен жеткілікті · Шарттарын көру':'Тағы '+progress.remaining+' токен қалды'}</small></span>`:
      icon('gift')+'<span><b>Сыйлық таңдау</b><small>Жинаған токендеріңді сыйлыққа айырбаста</small></span>'}
    ${icon('chevron')}</button></div>`;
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
  return `<button class="tile ${lit.has(i)?'live':''}" data-action="rise-rotate" data-rotate="${i}" aria-label="${i+1}-бөлікті бұру"><svg viewBox="0 0 60 60"><path d="${paths}" fill="none" stroke="${lit.has(i)?'var(--accent)':'var(--muted)'}" stroke-width="5" stroke-linecap="round"/>${i===0||i===15?'<circle cx="'+(i?59:1)+'" cy="30" r="6.5" fill="var(--cta)"/>':''}</svg></button>`;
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
 return {logo,choice,bubbles,welcome,hero,rewards,startGrid,turn};
}

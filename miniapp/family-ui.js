import {telegramConfig,telegramLink} from './telegram-config.js?v=2';

export function createFamily({window,start,esc,icon,paint,toast}){
 const app=()=>window.Telegram?.WebApp;
 const link=code=>telegramLink()+'=family'+(code?'_'+code:'');
 let code=/^family_[a-f0-9]{32}$/.test(start)?start.slice(7):'';
 let state=null,busy=false,error='',previous=false;
 const api=async(action,params={})=>{
  const response=await window.fetch(telegramConfig.apiOrigin+'/api/family',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({initData:app().initData,action,...params}),signal:AbortSignal.timeout(18000)});
  const value=await response.json();
  if(!response.ok||value.error)throw Error(value.error||'UNAVAILABLE');
  return value;
 };
 const btn=(label,action,child='',style='secondary')=>`<button class="${style==='family-quiet'?style:'btn '+style}" data-action="family-${action}" data-child="${esc(child)}" ${busy?'disabled':''}>${label}</button>`;
 const schedule='Дүйсенбі сайын Алматы уақытымен 09:00-ден бастап өткен аптаның есебі келеді.';
 const disclosure='Осы және өткен аптаның тест саны, тест тапсырған күндер саны, ҰБТ сынағының үздік балы және пәндер бойынша нәтиже көрінеді. Жеке жауаптар көрсетілмейді.';
 function report(r){
  const last=r.subjects.at(-1);
  return `<p class="family-date">${esc(r.period)}</p>
   ${r.count?`<div class="family-figures">
   <div><strong>${r.count}</strong>Тест</div><div><strong>${r.days}</strong>Күн</div>
   <div><strong>${r.best===null?'—':r.best+'<small>/140</small>'}</strong>Үздік ҰБТ</div></div>
   ${r.subjects.length?'<h3>Пәндер бойынша балл</h3>':''}
   ${r.subjects.map(s=>`<div class="family-subject"><span>${esc(s.name)}</span><b>${s.score} / ${s.maximum} · ${s.percent}%</b><progress max="100" value="${s.percent}" aria-label="${esc(s.name)}"></progress></div>`).join('')}
   ${last&&last.percent<80?`<p class="family-tip">Қайталауға ұсынылатын пән — <b>${esc(last.name)}</b>.</p>`:''}`:'<p>Бұл аптаға сақталған тест нәтижесі жоқ.</p>'}
   ${r.limited?'<p>Осы кезеңдегі барлық тест қамтылмауы мүмкін. Есеп соңғы 50 тестпен шектелген.</p>':''}`;
 }
 function childPanel(c){
  if(c.state==='pending')return `<section class="grant-head"><h2>Сұрау жіберілді</h2><p>Оқушы профилінен «Ата-ана кабинетін» ашып, сұрауды 24 сағат ішінде растауы керек.</p>${btn('Сұрауды қайтару','leave',c.child)}</section>`;
  return `<section class="grant-head"><h2>${esc(c.name)}</h2>
   <div class="family-tabs"><button aria-pressed="${!previous}" data-action="family-current">Осы апта</button><button aria-pressed="${previous}" data-action="family-previous">Өткен апта</button></div>
   ${report(previous?c.previous:c.current)}
   <div class="family-notify"><h3>Telegram есебі</h3>
   ${c.delivery==='blocked'?'<p>Ботқа хабарлама жіберуге рұқсат беріп, есепті қайта қосыңыз.</p>':c.delivery==='failed'?'<p>Соңғы есеп жіберілмеді. Нәтиже кабинетте сақталған.</p>':''}
   <p>${c.weekly?(state.ready?schedule:'Есепке жазылдыңыз. Бот қосылғанша нәтижені осы жерден көре аласыз.'):'Апталық хабарлама өшірулі.'}</p>
   ${btn(c.weekly?'Есепті тоқтату':'Апталық есепке жазылу',c.weekly?'off':'on',c.child,c.weekly?'secondary':'')}
   ${btn('Байланысты үзу','leave',c.child,'family-quiet')}</div></section>`;
 }
 function student(mine){
  if(!mine)return `<section class="grant-head"><h2>Ата-анаға шақыру</h2><p>${disclosure}</p><p>Сілтемені тек ата-анаңа жібер. Ол сұрау жібергенде осы жерден растайсың.</p>${btn('Шақыру сілтемесін жасау','invite','','')}</section>`;
  if(mine.state==='invite')return `<section class="grant-head"><h2>Сілтеме дайын</h2><p>Бір рет қолдануға болады. Жарамдылық мерзімі 20 минут. Сұрау келгенде «Жаңарту» батырмасын бас.</p>
   ${btn(icon('share')+' Telegram арқылы жіберу','share','','')}${btn(icon('copy')+' Сілтемені көшіру','copy')}
   ${btn('Шақыруды жою','remove','','family-quiet')}</section>`;
  const pending=mine.state==='pending';
  return `<section class="grant-head"><p class="family-date">${pending?'Қолжетімділік сұрауы':'Нәтижеңді көретін аккаунт'}</p>
   <h2><bdi>${esc(mine.parentName)}</bdi></h2>${mine.username?'<p>@'+esc(mine.username)+'</p>':''}
   <p>${disclosure}</p><p>Ата-ана Telegram арқылы апталық есепке жазыла алады.</p>
   ${pending?`<p>Аккаунтты тексер. Тек өз ата-анаң болса раста.</p>${btn('Нәтижемді көрсетуге келісемін','approve','','')}`:''}
   ${btn(pending?'Қабылдамау':'Байланысты үзу','remove')}</section>`;
 }
 function view(){
  if(!app()?.initData)return `<section class="guide-page grant-head"><h2>Telegram арқылы кіріңіз</h2><p>Нәтижелер тек расталған аккаунттарға көрсетіледі.</p><a class="btn" href="${esc(link(code))}">Telegram-да ашу</a></section>`;
  const children=state?.children||[];
  return `<div class="guide-page family-page" aria-busy="${busy}">
   <div class="family-tools"><span>${busy||!state&&!error?'Жүктелуде…':'Апталық нәтиже'}</span>${btn(icon('refresh')+' Жаңарту','refresh','','family-quiet')}</div>
   ${error?`<p role="alert">${esc(error)}</p>`:''}
   ${!state?'':`${code?`<section class="grant-head"><h2>Ата-анаға шақыру</h2><p>${disclosure}</p><p>Оқушыға Telegram атыңыз бен пайдаланушы атыңыз көрінеді. Сұрауды оқушы растаған соң кабинет ашылады.</p>
   <p>${state.ready?schedule:'Бот қосылған соң апталық есеп Telegram арқылы келеді.'}</p>
   ${btn('Сұрау жіберу және есепке жазылу','subscribe','','')}${btn('Тек кабинетке сұрау жіберу','request')}${btn('Бас тарту','cancel')}</section>`:''}
   ${children.map(childPanel).join('')}
   ${!code&&(!children.length||state.mine)?student(state.mine):''}
   ${children.length||code?'<p>Есеп құрылғыдан бұлтқа сақталған соңғы 50 тест бойынша жасалады. Апта дүйсенбіден басталады.</p>':''}
   ${!children.length&&!code&&!state.mine?'<p>Ата-ана болсаңыз, балаңыз жіберген шақыру сілтемесін Telegram арқылы ашыңыз.</p>':''}
   ${children.some(c=>c.state==='active'&&!c.weekly)?`<p>${state.ready?schedule:'Автоматты жіберу әзірге қолжетімсіз.'}</p>`:''}`}
   </div>`;
 }
 async function act(key,target){
  if(!app()?.initData||busy)return;
  const action=key.slice(7),child=target?.dataset.child;
  if(['current','previous'].includes(action)){previous=action==='previous';paint();return;}
  if(action==='cancel'){code='';paint();return;}
  if(action==='copy'||action==='share'){
   if(!state?.mine?.code||state.mine.expires<=Date.now())return toast('Сілтеменің мерзімі өтті. Бетті жаңарт.');
   const url=link(state.mine.code);
   if(action==='share'&&app().openTelegramLink)return app().openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent('TALAPKER · Ата-ана кабинетіне шақыру'));
   try{await window.navigator.clipboard.writeText(url);toast('Сілтеме көшірілді');}catch{window.prompt('Сілтемені көшіріңіз',url);}
   return;
  }
  if(['leave','remove'].includes(action)&&!window.confirm('Байланысты немесе сұрауды жоясыз ба? Нәтижеге қолжетімділік тоқтайды.'))return;
  busy=true;error='';paint();
  try{
   if(['on','subscribe'].includes(action)&&!app().initDataUnsafe?.user?.allows_write_to_pm){
    const allowed=await new Promise(resolve=>{
     if(!app().requestWriteAccess)return resolve(false);
     try{app().requestWriteAccess(ok=>resolve(ok===true));}catch{resolve(false);}
    });
    if(!allowed)throw Error('PERMISSION');
   }
   if(action!=='refresh'){
    const weekly=['on','off'].includes(action);
    await api(weekly?'weekly':action==='subscribe'?'request':action,{child,code,weekly:['subscribe','on'].includes(action),version:state?.mine?.version,consent:['subscribe','request','approve'].includes(action)});
    if(['subscribe','request'].includes(action))code='';
   }
   state=await api('status');
  }catch(e){
   if(e.message!=='PERMISSION')state=null;
   if(e.message==='INVALID_INVITE')code='';
   error=({PERMISSION:'Ботқа Telegram арқылы хабарлама жіберуге рұқсат қажет.',INVALID_INVITE:'Сілтеме жарамсыз немесе мерзімі өткен. Оқушыдан жаңа сілтеме сұраңыз.',NO_LINK:'Байланыс өзгерді. Бетті жаңартыңыз.',LOGIN:'Telegram арқылы қайта кіріңіз.'})[e.message]||'Кабинетті ашу мүмкін болмады. Бетті жаңартыңыз.';
  }finally{busy=false;paint();}
 }
 return {view,act,refresh:()=>act('family-refresh'),clear:()=>{state=null;previous=false;error='';}};
}

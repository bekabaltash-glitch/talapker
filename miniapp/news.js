import {SUBJECTS} from './model.js?v=37';

function safeSource(value){
 if(!value)return '';
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password||url.href.length>1200)throw Error();
 return url.href;
}
export function newsPost(input){
 const title=String(input.title||'').trim(),body=String(input.body||'').trim();
 if(!title||title.length>150||!body||body.length>1800)throw Error('Тақырып пен мәтінді толтыр.');
 let source;
 try{source=safeSource(input.source);}catch{throw Error('Дереккөздің https:// сілтемесін тексер.');}
 const subject=input.subject||'';
 if(subject&&!Object.hasOwn(SUBJECTS,subject))throw Error('Пәнді қайта таңда.');
 return {title,body,subject,source,pinned:!!input.pinned};
}

export function editBulletins(posts,post,previous){
 const current=posts.find(p=>p.id===post.id);
 if(current?.revision!==previous?.revision)throw Error('Жазба өзгерді. Тізімді жаңартып, қайта аш.');
 if(!post.id||!previous&&current)throw Error('Жазба бұрын сақталған. Тізімді жаңарт.');
 const next={...newsPost(post),id:post.id,hidden:!!post.hidden,at:current?.at||Date.now(),revision:crypto.randomUUID()};
 const rows=[next,...posts.filter(p=>p.id!==post.id)];
 if(rows.filter(p=>p.hidden).length>150)throw Error('Жасырын жазбалар саны 150-ге жетті.');
 if(rows.filter(p=>!p.hidden).length>50)throw Error('Алдымен ескі жазбаны жасыр. Лентаға 50 жазба сыяды.');
 return rows;
}

const archive=[
 ['2026-12-21','Қаңтар ҰБТ-сына берген өтінішті қайдан көруге болады?','Өтінішіңді app.testcenter.kz сайтындағы «Менің іс-әрекетім» бөлімінен тексер.','👋сәлеметсіздер-ме-қаңтар-ұбт-сына-қа'],
 ['2026-12-20','ҰБТ-ға тіркелу нұсқаулығы','Ұлттық тестілеу орталығы өтініш беру қадамдарын бейненұсқаулықта көрсетті.','ұбт-ға-тіркелу-бойынша-нұсқаулық-2'],
 ['2026-12-18','Қаңтар ҰБТ-сына өтініш беру мерзімі','Өтініш қабылдау 2026 жылғы 30 желтоқсанда сағат 18:00-де аяқталады. Тестілеу 2027 жылғы 10 қаңтар мен 10 ақпан аралығында өтеді.','қаңтар-айында-өтетін-ұбт-ға-қатысу-үші-2']
].map(([date,title,body,slug])=>({at:Date.parse(date),title,body,source:'https://testcenter.kz/?custom_news_section='+encodeURIComponent(slug)+'&lang=kk'}));

export function createNews({read,write,owner,subjects,esc,icon,dateLabel,loadPosts,loadOfficial,paint,modal,open,close}){
 let official=read('officialNews',[]),posts=[],filter='all',loading=false,issue='',last=0;
 if(!Array.isArray(official))official=[];
 const key=()=> 'news_'+owner();
 const flags=()=>{
  const data=read(key(),{});
  return {saved:Array.isArray(data?.saved)?data.saved:[],seen:Array.isArray(data?.seen)?data.seen:[]};
 };
 const list=()=>{
  const items=new Map();
  for(const row of [...official,...archive]){
   try{
    const source=safeSource(row.source);
    if(!source.startsWith('https://testcenter.kz/?custom_news_section=')||!row.title||!Number.isFinite(row.at))continue;
    items.set(source,{source,title:row.title,body:row.body||'',id:source,at:row.at,official:true});
   }catch{continue;}
  }
  for(const item of posts){
   try{
    if(item.hidden||!item.id||!Number.isFinite(item.at)||item.subject&&!subjects().includes(item.subject))continue;
    items.set(item.id,{...item,...newsPost(item),official:false});
   }catch{continue;}
  }
  return [...items.values()].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.at-a.at);
 };
 const revision=item=>item.revision||item.id;
 async function refresh(force=false){
  if(loading||!force&&Date.now()-last<300000)return;
  loading=true;
  const [editor,center]=await Promise.allSettled([loadPosts(),loadOfficial()]);
  if(editor.status==='fulfilled'&&Array.isArray(editor.value))posts=editor.value;
  if(center.status==='fulfilled'&&Array.isArray(center.value)&&center.value.length){
   const unique=new Map([...official,...center.value].filter(row=>row&&typeof row.source==='string').map(row=>[row.source,row]));
   official=[...unique.values()].sort((a,b)=>b.at-a.at).slice(0,60);
   try{write('officialNews',official);}catch{}
  }
  issue=editor.status==='rejected'||center.status==='rejected'||!center.value?.length?'Кейбір жаңалықтар жаңармады.':'';
  last=Date.now();loading=false;paint();
 }
 const filtered=()=>{
  const {saved}=flags();
  return list().filter(item=>filter==='saved'?saved.includes(item.id):filter==='official'?item.official:filter==='mine'?!!item.subject:true);
 };
 function covers(rows,home){
  const {seen}=flags();
  return rows.map(item=>{
   const [label,art,tone]=cover(item),fresh=!seen.includes(revision(item));
   return `<button class="story-cover ${tone}" data-action="news-open" data-id="${esc(item.id)}" data-new="${fresh}"
    aria-label="${fresh?'Жаңа · ':''}${esc(item.title)}" title="${esc(item.title)}">
    <span class="story-ring">${illustration(art)}</span><span>${esc(home?label:item.title)}</span>
    ${home?'':`<small>${item.official?'ҰТО':'TALAPKER'} · ${esc(dateLabel(item.at))}</small>`}</button>`;
  }).join('');
 }
 function teaser(){
  const {seen}=flags(),rows=list(),fresh=rows.filter(row=>!seen.includes(revision(row)));
  const first=fresh[0]||rows[0];
  return `<section class="story-rail" aria-label="ҰБТ жаңалықтары">
   <button data-action="news-open" data-id="${esc(first.id)}" data-new="${!!fresh.length}"><i aria-hidden="true">▶</i> ҰБТ жаңалықтары
   <small>${fresh.length?fresh.length+' жаңа':''}</small></button>
   <button data-action="nav" data-page="news" aria-label="Барлық жаңалықтар">${icon('chevron')}</button></section>`;
 }
 function view(){
  return `<div class="news-nav"><button data-action="nav" data-page="home">${icon('back')} Басты бет</button>
   <button data-action="news-refresh" ${loading?'disabled':''}>${icon('refresh')} ${loading?'Жүктелуде…':'Жаңарту'}</button></div>
   <div class="news-tabs">${[['all','Барлығы'],['official','ҰТО'],['mine','Пәндерім'],['saved','Сақталған']].map(([id,label])=>`<button data-action="news-filter" data-id="${id}" aria-pressed="${filter===id}">${label}</button>`).join('')}</div>
   ${issue?'<p role="status" class="profile-note">'+issue+'</p>':''}
   <div class="story-grid">${covers(filtered(),false)||'<p class="profile-note">'+(filter==='saved'?'Жаңалықты кейін оқу үшін «Сақтау» батырмасын бас.':'Пәндеріңе қатысты жаңа жазба әзірге жоқ.')+'</p>'}</div>`;
 }
 let queue=[],index=0,touch=null;
 function persist(state){
  try{write(key(),state);return true;}catch{issue='Құрылғы жадын тексер. Белгі сақталмады.';return false;}
 }
 function saveLabel(kept){
  return icon(kept?'check':'flag')+(kept?'Сақталды':'Сақтау');
 }
 function show(position){
  if(position<0)return;
  if(position>=queue.length)return close();
  index=position;
  const item=queue[index],state=flags(),token=revision(item);
  state.seen=[token,...state.seen.filter(key=>key!==token)].slice(0,150);
  persist(state);
  const [label,art,tone]=cover(item),kept=state.saved.includes(item.id);
  const date=dateLabel(item.at)+' '+new Date(item.at+18000000).getUTCFullYear();
  const offset=Math.max(0,Math.min(index-5,queue.length-12));
  const switching=modal.open,focus=modal.querySelector(':focus')?.dataset.action;
  modal.classList.add('story-dialog');
  open(`<article class="story-sheet ${tone}">
    <div class="story-meter" aria-hidden="true">${queue.slice(offset,offset+12).map((_,i)=>`<i class="${i+offset<=index?'lit':''}"></i>`).join('')}</div>
    <header><div><b>${item.official?'ҰТО':'TALAPKER'}</b> <span>${index+1} / ${queue.length}</span>
    <small>${esc(date)}${item.pinned?' · Бекітілген':''}</small></div>
    <button data-action="news-save" data-id="${esc(item.id)}" aria-pressed="${kept}">${saveLabel(kept)}</button>
    <button data-action="news-close" aria-label="Жабу" autofocus>${icon('close')}</button></header>
    <div class="story-reader" tabindex="0">
     <div class="story-art">${illustration(art)}</div>
     <div class="story-copy" aria-live="polite">
      <strong>${esc(item.subject?SUBJECTS[item.subject]:label)}</strong>
      <h2 id="modal-title">${esc(item.title)}</h2>
      ${item.body?'<p>'+esc(item.body)+'</p>':''}
      ${item.source?`<a target="_blank" rel="noopener noreferrer" href="${esc(item.source)}">${item.official?'ҰТО сайтынан оқу':'Дереккөзді ашу'} ↗</a>`:''}
     </div>
    </div>
    <footer><button data-action="news-prev" aria-label="Алдыңғы жаңалық" ${index?'':'disabled'}>${icon('back')}</button>
    <button data-action="news-next">${index===queue.length-1?'Аяқтау':'Келесі'} ${icon(index===queue.length-1?'check':'arrow')}</button></footer>
   </article>`);
  if(switching){
   const button=focus&&modal.querySelector('[data-action="'+focus+'"]:not(:disabled)');
   (button||modal.querySelector('.story-reader')).focus({preventScroll:true});
  }
 }
 modal?.addEventListener('close',()=>{
  if(!queue.length||modal.open)return;
  const rail=()=>modal.ownerDocument.querySelector('.story-strip');
  const left=rail()?.scrollLeft;
  queue=[];touch=null;modal.classList.remove('story-dialog');
  paint();
  if(left&&rail())rail().scrollLeft=left;
 });
 modal?.addEventListener('keydown',event=>{
  if(!queue.length||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  show(index+(event.key==='ArrowRight'?1:-1));
 });
 modal?.addEventListener('click',event=>{
  const reader=event.target.closest('.story-reader');
  if(!queue.length||!reader||event.target.closest('a,button')||modal.ownerDocument.getSelection()?.toString())return;
  const {left,width}=reader.getBoundingClientRect(),part=(event.clientX-left)/width;
  if(part<.28)show(index-1);
  else if(part>.72)show(index+1);
 });
 modal?.addEventListener('touchstart',event=>{
  touch=queue.length&&event.touches.length===1?event.touches[0]:null;
 },{passive:true});
 modal?.addEventListener('touchend',event=>{
  if(!touch||!queue.length)return;
  const dx=event.changedTouches[0].clientX-touch.clientX,dy=event.changedTouches[0].clientY-touch.clientY;
  touch=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy)){
   if(event.cancelable)event.preventDefault();
   show(index+(dx<0?1:-1));
  }
 });
 function act(action,id,home=false){
  if(action==='news-refresh'){void refresh(true);paint();return;}
  if(action==='news-filter'){filter=id;paint();return;}
  if(action==='news-open'){
   const rows=home?list():filtered(),start=rows.findIndex(row=>row.id===id);
   if(start<0)return;
   queue=rows;show(start);return;
  }
  if(action==='news-close')return close();
  if(action==='news-prev'||action==='news-next')return show(index+(action==='news-prev'?-1:1));
  if(action!=='news-save'||!(queue.length?queue:list()).some(row=>row.id===id))return;
  const state=flags(),kept=!state.saved.includes(id);
  state.saved=kept?[id,...state.saved]:state.saved.filter(key=>key!==id);
  const success=persist(state);
  if(!queue.length)return paint();
  const button=modal.querySelector('[data-action="news-save"]');
  if(success)button.setAttribute('aria-pressed',String(kept));
  button.innerHTML=success?saveLabel(kept):'Сақталмады';
 }
 return {teaser,refresh,view,act};
}

function cover(item){
 if(item.subject==='informatics')return ['Информатика','code','sky'];
 if(item.subject)return [SUBJECTS[item.subject],'book','violet'];
 if(/IELTS|TOEFL/i.test(item.title))return ['IELTS','book','sky'];
 if(/IB\b|A Level/i.test(item.title))return ['IB · A Level','book','peach'];
 if(/^(АСТ|ACT)\s/iu.test(item.title))return ['ACT','paper','violet'];
 if(/мерзім|уақыт|аяқтала/iu.test(item.title))return ['Мерзім','time','gold'];
 if(/тіркел|нұсқаулық/iu.test(item.title))return ['Тіркелу','video','violet'];
 if(/өтініш/iu.test(item.title))return ['Өтініш','paper','mint'];
 return [item.title.split(/\s+/).slice(0,2).join(' '),'paper',item.official?'sky':'peach'];
}
function illustration(art){
 const drawing={
  paper:'<rect x="28" y="18" width="46" height="64" rx="7"/><path d="M39 32h24M39 42h16"/><circle cx="63" cy="66" r="18" fill="#ceff66"/><path d="m54 66 6 6 12-13"/>',
  time:'<circle cx="50" cy="52" r="32"/><path d="M50 32v21l14 8" stroke-width="6"/><path d="m19 31-5-6q-2-6 12-12l6 6zm62 0 5-6q2-6-12-12l-6 6z" fill="#ff977e"/>',
  code:'<rect x="21" y="25" width="58" height="43" rx="7"/><path d="m21 68-8 7q0 5 7 5h60q7 0 7-5l-8-7z" fill="#ceff66"/><path d="m38 40-8 7 8 7m24-14 8 7-8 7M54 36l-8 22" fill="none"/>',
  video:'<rect x="16" y="24" width="68" height="53" rx="13"/><path d="M43 37v28l21-14z" fill="#ff8568"/>',
  book:'<path d="M50 32Q34 20 16 24v48q18-4 34 8 16-12 34-8V24q-18-4-34 8v48z"/><path d="m26 39 13 3m-13 9 13 3m22-12 13-3m-13 15 13-3"/>'
 };
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--story-color)"/>
 <g fill="#fffdf0" stroke="#181c24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-10 50 50)">${drawing[art]}</g>
 <path fill="#fff" d="m81 10 3 9 8 3-8 3-3 9-3-9-9-3 9-3zM16 56l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>`;
}

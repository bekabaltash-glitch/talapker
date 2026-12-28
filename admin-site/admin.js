import {editBulletins} from './shared/news.js';
import {accuracy,summarizeBreakdown} from './shared/topic-metrics.js';
import {topicCatalog} from './topic-catalog.js';
import {UNT_SPECIFICATION} from './shared/specification-2026.js';
import {connectLive} from './data.js';
import {hosted} from './runtime.js';
import {demo,demoReport} from './demo.js';
import {metricDayStart,metricRatio} from './shared/admin-metrics-model.js';
import {adminMetricsCSV} from './shared/admin-metrics-view.js';
import {summarizeArenaQuality,arenaQualityView,demoArenaQuality} from './arena-quality.js';
import {SUBJECTS} from './shared/model.js';
import {normalizeBankReference,promoDefinition,promoPrice,SUBSCRIPTION_PLANS} from './shared/payment-model.js';
import {prizeShelf,safePrizeUrl} from './shared/prize-model.js';

const app=document.querySelector('#app'),dialog=document.querySelector('#detail');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=value=>value==null?'—':String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const monthNames=['қаң','ақп','нау','сәу','мам','мау','шіл','там','қыр','қаз','қар','жел'];
function date(value){
 const parts=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'numeric',timeZone:'Asia/Almaty'}).formatToParts(value);
 const part=type=>Number(parts.find(item=>item.type===type).value);
 return part('day')+' '+monthNames[part('month')-1];
}
let demoNews=[];
const demoPromos=[];
const names={overview:'Шолу',news:'Жаңалықтар',tests:'Тесттер',quality:'Квиз сапасы',payments:'Төлемдер',promos:'Промокодтар',orders:'Жеткізу',prizes:'Сыйлықтар',support:'Қолдау және жазылым'};
const icons={promos:'%',overview:'▦',news:'▤',tests:'▤',quality:'⚑',payments:'₸',orders:'⇄',prizes:'◇',support:'+'};
const subtitles={promos:'Жеңілдік жазылымға, тест пакеттеріне және дуэль билеттеріне қолданылады.',news:'TALAPKER жазбалары. ҰТО хабарлары оқушы лентасына автоматты түрде қосылады.',overview:'Оқушылардың белсенділігі және өңделетін өтінімдер.',tests:'Тест форматтары және әр пән бойынша жауаптар.',quality:'Оқушы белгілері мен сұрақтардың нәтижелері.',payments:'Kaspi аударымдары мен тексеруді күткен өтінімдер.',orders:'Сыйлықтарды жеткізу және өтінімдердің орындалуы.',prizes:'Сөредегі тауарлар, токен бағасы және қоймадағы қалдық.',support:'Ерікті қолдау реквизиті және оқушыға қолмен берілетін жазылым.'};
const labels={submitted:'Тексеру керек',pending:'Төлем күтілуде',requested:'Жеткізу керек'};
let operator='',mode='gate',view='overview',days=7,live=null,data=null,error='',busy=false,search='',filter='all',saving=false;
let subjectId='',qualitySubject='',qualityLimit=50;
let supportAccount=null,grantRequest=null;
const demoDonation={enabled:false,last4:''},demoGrants=new Map();
const demoMode=()=>mode==='demo';
function notify(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove('show'),3200);}
function bars(report){
 const rows=report.timeline,max=Math.max(1,...rows.map(r=>r.visits),...rows.map(r=>r.finishes));
 if(!rows.length)return '<p>Осы кезеңге дерек жоқ.</p>';
 return `<div class="chart" role="img" aria-label="Күндер бойынша кірген оқушылар және аяқталған тесттер">${rows.map(r=>`<div title="${date(metricDayStart(r.day))} · ${r.visits} оқушы · ${r.finishes} тест"><i style="height:${100*r.visits/max}%"></i><i style="height:${100*r.finishes/max}%"></i></div>`).join('')}</div><div class="axis"><span>${date(metricDayStart(rows[0].day))}</span><span>${date(metricDayStart(rows.at(-1).day))}</span></div>`;
}
function growthPanel(report){
 const [all,invited]=report.cohort;
 if(!all||!invited)return '';
 const target=23300;
 const progress=days===30
  ?`<div class="growth-goal"><strong>${fmt(all.activated)} / ${fmt(target)}</strong>
    <progress aria-label="30 күндік мақсат" max="${target}" value="${Math.min(all.activated,target)}"></progress>
    <span>${pct(metricRatio(all.activated,target))} орындалды</span></div>`
  :'<button class="link" data-action="growth-month">30 күндік мақсат →</button>';
 const rows=[all,invited].map(group=>{
  const rate=(value,total)=>`<td>${fmt(value)} / ${fmt(total)} <strong>${pct(metricRatio(value,total))}</strong></td>`;
  return `<tr><th scope="row">${escape(group.segment)}</th>${rate(group.activated,group.registered)}
   ${group.days.map(day=>rate(day.returned,day.registered)).join('')}</tr>`;
 });
 return `<section class="panel growth-panel">
  <header><h2>Жаңа оқушылар · ${days} күн</h2>${progress}</header>
  <div class="table-wrap"><table><thead><tr><th>Келген жолы</th><th>Тіркелген күні</th><th>Келесі күні</th><th>7 күннен соң</th></tr></thead>
  <tbody>${rows.join('')}</tbody></table></div>
  <p class="info-note">Тест не жаттығу аяқтағандар / тіркелгендер. Қайта оралғандар үлесіне тиісті күні толық өткен топтар ғана кіреді.</p>
  ${days===30?'<p class="info-note">Мақсатқа тіркелген күні жаттыққан Telegram аккаунттары кіреді. Әр аккаунт бір рет саналады.</p>':''}
 </section>`;
}
function overview(){
 const {report,payments,orders,prizes}=data;
 const stats=[['Күндік белсенді оқушы',fmt(report.stats.dailyActive)],['Аяқталған тест',fmt(report.stats.finishes)],['Расталған түсім',fmt(report.stats.revenue)+' ₸'],['Жаңа оқушы',fmt(report.stats.newUsers)]];
 return `<section class="kpis">${stats.map(([label,value],i)=>`<article><span>${label}</span><strong>${value}</strong><small>${i===0?'Кезеңдегі орташа мән':'Таңдалған кезеңде'}</small></article>`).join('')}</section>
 ${growthPanel(report)}
 <div class="overview-grid"><section class="panel"><header><h2>Оқу белсенділігі</h2><span class="muted">${days} күн</span></header><div class="legend"><span>Кірген оқушы</span><span>Аяқталған тест</span></div>${bars(report)}</section>
 <section class="panel"><header><h2>Жұмыс кезегі</h2></header>${[['payments','Төлем өтінімдері',payments.length],['orders','Жеткізуге дайын',orders.length],['prizes','Белсенді сыйлықтар',prizes.filter(p=>p.active).length]].map(([key,title,n])=>`<button class="queue" data-view="${key}"><b class="symbol">${icons[key]}</b><span>${title}</span><strong>${fmt(n)}</strong> ›</button>`).join('')}</section></div>
 <section class="panel"><header><h2>Соңғы төлем өтінімдері</h2><button class="link" data-view="payments">Барлығы →</button></header>${table('payments',sorted(payments).slice(0,5))}</section>`;
}
const sorted=rows=>[...rows].sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
const packageNames={review30:'Plus · 30 күн',pro30:'Pro · 30 күн',five:'5 тест',ten:'10 тест',twenty:'20 тест',single:'1 тест'};
function table(type,rows){
 const heads=type==='prizes'?['Сыйлық','Токен','Қалдық','Күйі']:type==='orders'?['Тапсырыс','Сыйлық','Күні','Күйі']:['Өтінім','Сома','Күні','Күйі'];
 if(!rows.length)return '<div class="empty">Бұл тізімде жазба жоқ.</div>';
 return `<div class="table-wrap"><table><thead><tr>${heads.map(t=>'<th>'+t+'</th>').join('')}<th aria-label="Әрекет"></th></tr></thead><tbody>${rows.map(r=>{
 const first=type==='prizes'?r.title:r.id,secondary=type==='payments'?(packageNames[r.packageId]||r.packageId):'';
 const value=type==='prizes'?fmt(r.cost||null):type==='payments'?fmt(r.amountKzt)+' ₸':r.title;
 const third=type==='prizes'?fmt(r.stock):r.createdAt?date(r.createdAt.seconds*1000):'—';
 const status=type==='prizes'?(r.placeholder?'Қор енгізілмеді':r.active?(r.stock?'Белсенді':'Таусылды'):'Қаралама'):labels[r.status];
 const photo=type==='prizes'?prizePhoto(r):'';
 const actions=type==='prizes'
  ?`<button data-stock="${escape(r.id)}" aria-label="${escape(first)} қор саны">Қор саны</button><button data-detail="${escape(r.id)}" data-type="prizes" aria-label="${escape(first)} өңдеу">Өңдеу</button>`
  :`<button data-detail="${escape(r.id)}" data-type="${type}" aria-label="${escape(first)} ашу">Ашу ↗</button>`;
 return `<tr><td><div class="${photo?'prize-row-title':''}">${photo}<div><b>${escape(first)}</b><small>${escape(secondary)}</small></div></div></td><td>${escape(value)}</td><td>${third}</td><td><span class="pill ${r.status==='pending'||type==='prizes'&&!r.active?'quiet':''}">${escape(status)}</span></td><td><div class="row-actions">${actions}</div></td></tr>`;
 }).join('')}</tbody></table></div>`;
}
function prizePhoto(prize){
 const url=safePrizeUrl(prize.imageUrl)||prize.catalogPhoto;
 return url?`<img class="prize-thumbnail" src="${escape(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'';
}
function viewRows(){
 return view==='prizes'?prizeShelf(data.prizes,{admin:true}):data[view];
}
function filtered(){
 return sorted(viewRows()).filter(r=>(filter==='all'||r.status===filter||String(Boolean(r.active))===filter)&&[r.id,r.title,r.packageId].some(v=>String(v||'').toLowerCase().includes(search.toLowerCase())));
}
function list(){
 const options=view==='payments'?[['submitted','Тексеру керек'],['pending','Төлем күтілуде']]:view==='prizes'?[['true','Белсенді'],['false','Тапсырыс жабық']]:[];
 return `<section class="panel"><header><h2>${names[view]} <small>${viewRows().length}</small></h2>${view==='prizes'?'<button class="primary" data-action="new">+ Сыйлық қосу</button>':''}</header><div class="filters"><input id="search" type="search" aria-label="Іздеу" placeholder="Атауы немесе коды бойынша іздеу" value="${escape(search)}">${options.length?`<select id="filter" aria-label="Күйі"><option value="all">Барлық күй</option>${options.map(([v,t])=>`<option value="${v}" ${v===filter?'selected':''}>${t}</option>`).join('')}</select>`:''}</div><div id="rows">${table(view,filtered())}</div></section>`;
}
const pct=value=>value==null?'—':fmtPercent(value)+'%';
const fmtPercent=value=>String(value).replace('.',',');
function tests(){
 const selected=data.subjects.find(row=>row.id===subjectId)||data.subjects.find(row=>row.attempts)||data.subjects[0];
 const specification=UNT_SPECIFICATION[selected.id];
 const summary=selected.attempts?`<section class="kpis topic-kpis">${[
  ['Тест саны',selected.attempts],['Жауап берілгені',selected.answered],['Дұрыс жауап',selected.correct],['Жауапсыз',selected.total-selected.answered]
 ].map(([label,value])=>`<article><span>${label}</span><strong>${fmt(value)}</strong></article>`).join('')}</section>`:'';
 return `<section class="panel"><header><h2>Пәндер</h2><span class="muted">Соңғы ${days} күн</span></header>
 <div class="subject-grid">${data.subjects.map(row=>`<button data-subject="${row.id}" aria-pressed="${row.id===selected.id}"><span>${escape(row.label)}</span><b>${pct(accuracy(row))}</b><small>${UNT_SPECIFICATION[row.id].topics.length} ҰБТ тақырыбы · ${row.attempts?fmt(row.answered)+' жауап':'дерек жоқ'}</small></button>`).join('')}</div>
 </section><section class="panel topic-panel"><header><h2>${escape(selected.label)}</h2><a class="muted" href="${escape(specification.source)}" target="_blank" rel="noopener noreferrer">ҰТО спецификациясы ↗</a></header>
 ${data.topicsLimited?'<p class="info-note">Кезеңде 5 000-нан көп тест бар. Кестеде соңғы 5 000 нәтиже көрсетілді.</p>':''}
 ${selected.attempts?summary:'<p class="info-note no-data">Бұл пән бойынша осы кезеңде нәтиже жиналмаған.</p>'}
 ${selected.topics.length?`<div class="table-wrap" tabindex="0" aria-label="Тақырыптар кестесі"><table><thead><tr><th>Тақырып</th><th>Жауап</th><th>Дұрыс</th><th>Қате</th><th>Жауапсыз</th><th>Дұрыс жауап үлесі</th></tr></thead><tbody>${selected.topics.map(t=>`<tr><td><b>${escape(t.label)}</b></td><td>${fmt(t.attempts?t.answered:null)}</td><td>${fmt(t.attempts?t.correct:null)}</td><td>${fmt(t.attempts?t.answered-t.correct:null)}</td><td>${fmt(t.attempts?t.total-t.answered:null)}</td><td><span class="topic-rate">${pct(accuracy(t))}</span></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Осы кезеңде тақырыптар бойынша дерек жиналмаған.</p>'}
 <p class="info-note">Дұрыс жауап үлесі берілген жауаптардан есептеледі. Пән мен тақырып статистикасы жаңа тесттерден жиналады.</p>
 </section><section class="panel topic-panel"><header><h2>Тест форматтары</h2></header>
 <div class="table-wrap" tabindex="0" aria-label="Тест форматтарының кестесі"><table><thead><tr><th>Формат</th><th>Басталды</th><th>Аяқталды</th><th>Орташа балл</th></tr></thead><tbody>
 ${(data.report.modeRows||[]).map(row=>`<tr><td><b>${escape(row.label)}</b></td><td>${fmt(row.started)}</td><td>${fmt(row.finished)}</td><td>${pct(row.average)}</td></tr>`).join('')}
 </tbody></table></div></section>`;
}
function supportView(){
 const donation=data.donation,account=supportAccount;
 return `<div class="support-grid">
  <section class="panel"><header><h2>Бұрынғы аударым реквизиттері</h2></header>
   <p class="muted">Жаңа төлем өтінімдерінде оқушы қолдауға пакет атауын, өтінім кодын және ID-сін жібереді.</p>
   <form id="donation-settings" class="support-form">
    ${field('cardNumber','Алушының карта нөмірі','','inputmode="numeric" autocomplete="off" maxlength="19" placeholder="'+(donation.last4?'•••• •••• •••• '+donation.last4:'16 сан')+'"')}
    ${donation.last4?'<small class="muted">Бос қалдырсаңыз, сақталған нөмір қолданылады.</small>':''}
    <label class="check"><input name="enabled" type="checkbox" ${donation.enabled?'checked':''}>Бұрынғы аударым реквизитін қосулы ұстау</label>
    <p class="support-status" role="alert"></p><button class="primary">Реквизитті сақтау</button>
   </form>
  </section>
  <section class="panel"><header><h2>Жазылым беру</h2></header>
   <p class="muted">Оқушы TALAPKER профилінде атының астындағы ID-ді көшіріп бере алады.</p>
   <form id="subscription-lookup" class="support-form">
    ${field('code','Оқушының ID-сі',account?.uid,'required maxlength="40" autocomplete="off" placeholder="tg_…"')}
    <p class="support-status" role="alert"></p><button type="submit">Аккаунтты табу</button>
   </form>
   ${account?`<div id="subscription-account">
    <form id="subscription-grant" class="support-form">
     <p class="support-account-code">Табылған аккаунт <b>${escape(account.uid)}</b></p>
     <div class="support-plan-fields"><label>Жазылым<select name="tier"><option value="plus">Plus</option><option value="pro">Pro</option></select></label>
      ${field('days','Мерзімі, күн',7,'type="number" required min="1" max="90" step="1"')}</div>
     ${field('reason','Беру себебі','','required maxlength="160" placeholder="Мысалы, пилот қатысушысы"')}
     <p class="support-status" role="alert"></p><button class="primary">Жазылымды беру</button>
    </form>
    <h3>Соңғы берілген жазылымдар</h3>
    ${account.grants.length?`<ul class="support-grants">${account.grants.map(grant=>`<li><div><b>${grant.tier==='pro'?'Pro':'Plus'} · ${fmt(grant.days)} күн</b><small>${escape(grant.reason)}</small></div><small>${grant.createdAt?date(grant.createdAt.seconds*1000):'Қазір'}</small></li>`).join('')}</ul>`:'<p class="muted">Бұл аккаунтқа қолмен жазылым берілмеген.</p>'}
   </div>`:''}
  </section>
 </div>`;
}
function promoList(){
 const sorted=data.promos.slice().sort((a,b)=>Number(b.active)-Number(a.active)||a.id.localeCompare(b.id));
 return `<section class="panel"><header><h2>Кодтар <small>${sorted.length}</small></h2><button class="primary" data-action="promo-new">Промокод қосу</button></header>
 ${sorted.map(item=>`<button class="promo-row" data-type="promos" data-detail="${escape(item.id)}">
   <strong>${escape(item.id)}</strong><b>−${item.percent}%</b><span class="${item.active?'enabled':''}">${item.active?'Белсенді':'Өшірулі'}</span> →</button>`).join('')||'<p class="promo-info">Әзірге промокод жоқ. Кодты қосып, жеңілдік пайызын белгілеңіз.</p>'}
 </section><p class="promo-info">Белсенді кодты бірнеше адам қайта қолдана алады. Пайызды өзгерту немесе кодты өшіру жаңа өтінімдерге ғана әсер етеді.</p>`;
}
function previewPromo(){
 const form=dialog.querySelector('form'),out=form?.querySelector('output');
 if(!out)return;
 const percent=Number(form.elements.percent.value);
 out.textContent=Number.isInteger(percent)&&percent>0&&percent<=99?SUBSCRIPTION_PLANS.map(plan=>{
  const {amountKzt}=promoPrice(plan,{code:'EXAMPLE',percent,active:true});
  return plan.name+'   '+fmt(plan.amountKzt)+' ₸ → '+fmt(amountKzt)+' ₸';
 }).join('\n'):'1–99 аралығындағы бүтін пайызды енгізіңіз.';
}
function newsList(){
 const items=data.news.slice().sort((a,b)=>Number(a.hidden)-Number(b.hidden)||Number(b.pinned)-Number(a.pinned)||b.at-a.at);
 return `<section class="panel"><header><h2>Жазбалар</h2><button class="primary" data-action="news-new">Жаңалық қосу</button></header>
  ${items.map(item=>`<button class="editor-row" data-type="news" data-detail="${escape(item.id)}">
   <span><small>${date(item.at)} · ${escape(SUBJECTS[item.subject]||'Барлығы')} · ${item.hidden?'Жасырын':item.pinned?'Бекітілген':'Жарияланған'}</small>
   <strong>${escape(item.title)}</strong></span>Өзгерту</button>`).join('')||'<p class="info-note">Жазба қосылғанда осы тізімде көрінеді.</p>'}</section>`;
}
function render(){

 app.innerHTML=`<div class="layout"><aside><div class="brand"><b>T</b>TALAPKER</div><div class="side-label">БАСҚАРУ ОРТАЛЫҒЫ</div><nav>${Object.keys(names).map(k=>`<button data-view="${k}" aria-current="${view===k?'page':'false'}"><span>${icons[k]}</span>${names[k]}</button>`).join('')}</nav><div class="operator"><b>Т</b><div>${escape(operator)}<small>${demoMode()?'Үлгі деректері':'Әкімші'}</small></div></div></aside>
 <main class="work"><div class="top"><span>TALAPKER &nbsp; / &nbsp; ${names[view]} ${demoMode()?'<small class="demo-label">Демо</small>':''}</span><button data-action="exit">Шығу ↗</button></div><div class="heading"><div><h1>${view==='overview'?'Басқару орталығы':names[view]}</h1><p>${subtitles[view]}</p></div><div class="tools">${['overview','tests','quality'].includes(view)?`<select id="days" aria-label="Есеп кезеңі">${[7,30,90].map(d=>`<option value="${d}" ${d===days?'selected':''}>Соңғы ${d} күн</option>`).join('')}</select>${view==='overview'?`<button data-action="csv" ${!data||busy?'disabled':''}>CSV ↓</button>`:''}`:''}<button data-action="refresh" aria-label="Жаңарту" ${busy?'disabled':''}>↻</button></div></div>
 ${error?`<p class="error" role="alert">${escape(error)}</p>`:''}${busy?'<p role="status">Деректер жүктелуде…</p>':''}${data?.report?.limited?'<p>Кейбір көрсеткіштер сұраудың шегіне жетті.</p>':''}${data?(view==='promos'?promoList():view==='news'?newsList():view==='overview'?overview():view==='tests'?tests():view==='quality'?arenaQualityView(data,{days,filter,subject:qualitySubject,limit:qualityLimit,subjects:SUBJECTS,escape,fmt,pct}):view==='support'?supportView():list()):''}</main></div>`;
}
let request=0;
async function load(){
 const id=++request;busy=true;error='';data=null;render();
 try{
  if(view==='promos'){
   const promos=demoMode()?demoPromos:await live.promos();
   if(id===request)data={promos};
   return;
  }
  if(view==='news'){
   const news=demoMode()?demoNews:await live.news();
   if(id===request)data={news};
   return;
  }
  if(view==='support'){
   const donation=demoMode()?demoDonation:await live.donation();
   if(id===request)data={donation};
   return;
  }
  if(view==='quality'){
   const [{arenaCatalog},quality]=await Promise.all([import('./arena-catalog.js'),demoMode()?null:live.quality(days)]);
   const report=quality||demoArenaQuality(arenaCatalog);
   if(id===request)data={quality:summarizeArenaQuality(report.results,report.reports,arenaCatalog),qualityLimited:report.limited};
   return;
  }
  const [result,topics]=await Promise.all([
   demoMode()?{...demo,report:demoReport(days)}:live.load(days),
   view==='tests'?(demoMode()?{rows:demo.topicRows}:live.topics(days)):null
  ]);
  if(id===request)data={...result,...(topics?{subjects:summarizeBreakdown(topics.rows,topicCatalog),topicsLimited:topics.limited}:{})};
 }
 catch(e){if(id===request)error=e.message;}
 finally{if(id===request){busy=false;render();}}
}
function field(name,label,value='',attrs=''){return `<label>${label}<input name="${name}" value="${escape(value)}" ${attrs}></label>`;}
let selection;
function show(type,id,stockOnly=false){
 const previous=id==null?null:data[type].find(item=>item.id===id)||null;
 const r=type==='prizes'&&id!=null?prizeShelf(data.prizes,{admin:true}).find(item=>item.id===id):previous;
 if(id!=null&&!r)return;
 selection={type,id,r,previous,stockOnly};
 let body='',actions='';
 if(type==='promos'){
  body=field('code','Промокод',r?.id||'',(r?'readonly ':'')+'required minlength="3" maxlength="32" placeholder="Мысалы, GRANT20" autocapitalize="characters" autocomplete="off"')+
   field('percent','Жеңілдік, %',r?.percent??'','type="number" min="1" max="99" step="1" placeholder="20" required inputmode="numeric"')+
   `<output class="promo-preview"></output><label class="check"><input type="checkbox" name="active" ${!r||r.active?'checked':''}>Белсенді</label>`;
  actions='<button class="primary">Сақтау</button>';
 }else if(type==='news'){
  body=field('title','Тақырып',r?.title,'maxlength="150" required')+
   `<label>Мәтін<textarea name="body" rows="6" maxlength="1800" required>${escape(r?.body)}</textarea></label>
    <label>Кімге көрсетіледі<select name="subject"><option value="">Барлық оқушыға</option>${Object.entries(SUBJECTS).map(([key,name])=>`<option value="${key}" ${r?.subject===key?'selected':''}>${escape(name)}</option>`).join('')}</select></label>`+
   field('source','Дереккөз сілтемесі',r?.source,'type="url" placeholder="https://" maxlength="1200"')+
   `<label class="check"><input type="checkbox" name="pinned" ${r?.pinned?'checked':''}>Жоғары бекіту</label>`;
  actions=`<div class="editor-actions"><button class="primary" value="publish">${r&&!r.hidden?'Өзгерісті жариялау':'Жариялау'}</button>
   <button value="hide">${r&&!r.hidden?'Лентадан жасыру':'Жасырын сақтау'}</button></div>`;
 }else if(stockOnly){
  body=`<div class="prize-row-title">${prizePhoto(r)}<b>${escape(r.title)}</b></div>`+
   field('stock','Қоймадағы саны',r.stock,'required type="number" min="0" max="100000" step="1"');
  actions='<button class="primary">Санын сақтау</button>';
 }else if(type==='prizes'){
  body=field('title','Сыйлық атауы',r?.title,'required maxlength="80"')+field('description','Сипаттамасы',r?.description,'maxlength="400"')+field('cost','Токен бағасы',r?.cost||'','type="number" min="1" max="1000000"')+field('stock','Қоймадағы саны',r?.stock??0,'required type="number" min="0" max="100000"')+field('productUrl','Тауар сілтемесі',r?.placeholder?r.kaspiUrl||r.productUrl:r?.productUrl,'type="url"')+field('imageUrl','Сурет сілтемесі',r?.imageUrl,'type="url"')+`<label class="check"><input name="active" type="checkbox" ${r?.active?'checked':''}>Тапсырысқа ашу</label><p class="muted">Тапсырыс ашу үшін токен бағасын енгізіңіз.</p>`;
  actions='<button class="primary" value="save">Сақтау</button>';
 }else if(type==='payments'){
  body=`<p>${escape(r.id)} · <b>${fmt(r.amountKzt)} ₸</b></p>${r.promoCode?`<p>${escape(r.promoCode)} · −${r.promoPercent}% · Бастапқы баға ${fmt(r.listKzt)} ₸</p>`:''}<label>Шешім<select name="decision"><option value="approve">Төлемді растау</option><option value="reject">Бас тарту</option></select></label><div id="decision-fields"></div>`;
  actions='<button class="primary">Шешімді сақтау</button>';
 }else{
  const d=r.delivery||{};
  body=`<p><b>${escape(r.title)}</b> · ${fmt(r.cost)} токен</p><div class="address">${[d.recipient,d.phone,d.locality,d.address,d.postalCode].filter(Boolean).map(escape).join('<br>')||'Мекенжай көрсетілмеген'}</div><label>Шешім<select name="decision"><option value="fulfilled">Жеткізілді</option><option value="rejected">Бас тарту және токенді қайтару</option></select></label>${field('note','Орындалуы немесе себебі','','required maxlength="200"')}`;
  actions='<button class="primary">Шешімді сақтау</button>';
 }
 dialog.innerHTML=`<form><header><h2 id="dialog-title">${type==='promos'?(r?'Промокодты өзгерту':'Жаңа промокод'):type==='news'?'ҰБТ жаңалығы':stockOnly?'Қор санын өзгерту':id==null?'Сыйлық қосу':names[type]}</h2><button type="button" data-action="close" aria-label="Жабу">×</button></header>${body}<p id="msg" role="alert"></p>${actions}</form>`;
 if(type==='promos')previewPromo();
 if(type==='payments')decisionFields();
 dialog.showModal();
}
function decisionFields(){dialog.querySelector('#decision-fields').innerHTML=dialog.querySelector('[name=decision]').value==='approve'?field('reference','Kaspi операциясының нөмірі','','required maxlength="50"')+'<label class="check"><input type="checkbox" required>Kaspi-де соманы және төлем кодын тексердім.</label>':field('note','Бас тарту себебі','','required maxlength="200"');}
dialog.oninput=e=>{if(e.target.name==='percent')previewPromo();};
dialog.onchange=e=>{if(e.target.name==='decision'&&selection.type==='payments')decisionFields();};
dialog.oncancel=e=>{if(saving)e.preventDefault();};
dialog.onsubmit=async e=>{
 e.preventDefault();if(saving)return;saving=true;
 const form=e.target,values=Object.fromEntries(new FormData(form)),{type,id,r,previous,stockOnly}=selection;
 const buttons=form.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
 try{
  if(type==='promos'){
   const {code,percent}=promoDefinition(id||values.code,Number(values.percent));
   const item={id:code,percent,active:values.active==='on'};
   if(demoMode()){
    if(previous)Object.assign(previous,item);
    else if(demoPromos.some(p=>p.id===code))throw Error('Бұл промокод бұрын қосылған.');
    else demoPromos.push(item);
   }else await live.savePromo(item,previous);
  }else if(type==='news'){
   const post={...values,id:id||crypto.randomUUID(),hidden:e.submitter?.value!=='publish'};
   if(demoMode())demoNews=editBulletins(demoNews,post,previous);
   else await live.news(post,previous);
  }else if(type==='prizes'){
   const item=stockOnly?{title:r.title,description:r.description,emoji:r.emoji,cost:r.cost??0,stock:Number(values.stock),active:r.active===true,
    productUrl:r.placeholder?r.kaspiUrl||r.productUrl:r.productUrl,imageUrl:r.imageUrl}
    :{...values,active:values.active==='on',cost:Number(values.cost),stock:Number(values.stock),emoji:r?.emoji||'🎁'};
   if(item.active&&item.cost===0)throw new Error('Тапсырысты ашу үшін токен бағасын енгізіңіз.');
   const key=id||crypto.randomUUID();
   if(demoMode()){if(previous)Object.assign(previous,item);else demo.prizes.push({id:key,...item});}
   else await live.save(key,item,previous);
  }else{
   if(type==='payments'&&values.decision==='approve')normalizeBankReference(values.reference);
   if(demoMode())demo[type].splice(demo[type].findIndex(x=>x.id===id),1);
   else if(type==='orders')await live.resolve(id,values.decision,values.note);
   else if(values.decision==='approve')await live.approve(id,values.reference);
   else await live.reject(id,values.note);
  }
  dialog.close();notify('Сақталды');await load();
 }catch(err){dialog.querySelector('#msg').textContent=err.message;}
 finally{buttons.forEach(b=>b.disabled=false);saving=false;}
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {action,view:next,detail,type}=b.dataset;
 if(next){
  view=next;search='';filter='all';qualityLimit=50;
  if(busy||!data||view==='promos'||view==='news'||(view==='support'?!data.donation:view==='quality'?!data.quality:!data.report||(view==='tests'&&!data.subjects)))await load();
  else render();
  return;
 }
 if(action==='quality-more'){qualityLimit+=50;render();return;}
 if(action==='growth-month'){days=30;await load();return;}
 if(b.dataset.subject){
  subjectId=b.dataset.subject;
  render();
  document.querySelector('[data-subject="'+subjectId+'"]')?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.stock){show('prizes',b.dataset.stock,true);return;}
 if(detail){show(type,detail);return;}
 if(action==='exit'){
  b.disabled=true;
  try{
   if(!hosted){
    const response=await fetch('/auth/logout',{method:'POST'});
    if(!response.ok)throw Error();
   }
   request++;await live?.logout();location.replace('/');
  }catch{notify('Шығу орындалмады. Қайта көріңіз.');b.disabled=false;}
 }
 if(action==='promo-new')show('promos',null);
 if(action==='news-new')show('news',null);
 if(action==='new')show('prizes',null);
 if(action==='close'&&!saving)dialog.close();
 if(action==='refresh')await load();
 if(action==='csv'&&data?.report){
  const csv=adminMetricsCSV(data.report,'overview'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='talapker-'+(demoMode()?'demo-':'')+days+'d.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
});
app.oninput=e=>{
 if(e.target.id==='search'){search=e.target.value;document.querySelector('#rows').innerHTML=table(view,filtered());}
 if(e.target.name==='code'&&e.target.form?.id==='subscription-lookup'){
  supportAccount=null;
  const account=document.querySelector('#subscription-account');
  if(account)account.hidden=true;
 }
};
async function findSupportAccount(code){
 if(!demoMode())return live.findAccount(code);
 const uid=code.trim().toLowerCase();
 if(!/^tg_[a-f0-9]{32}$/.test(uid))throw Error('Қолдау коды tg_ таңбаларынан басталуы керек.');
 return {uid,grants:demoGrants.get(uid)||[]};
}
app.onsubmit=async e=>{
 const form=e.target;
 if(!['donation-settings','subscription-lookup','subscription-grant'].includes(form.id))return;
 e.preventDefault();
 const submit=form.querySelector('button'),status=form.querySelector('.support-status');
 if(submit.disabled)return;
 submit.disabled=true;status.textContent='';
 const fields=new FormData(form),screen=data;
 try{
  if(form.id==='donation-settings'){
   const cardNumber=String(fields.get('cardNumber')||'').replace(/[ -]/g,''),enabled=fields.has('enabled');
   if(cardNumber&&!/^\d{16}$/.test(cardNumber))throw Error('Картаның 16 санын енгізіңіз.');
   const last4=cardNumber.slice(-4)||screen.donation.last4;
   if(enabled&&!last4)throw Error('Төлем үшін карта нөмірін енгізіңіз.');
   screen.donation=demoMode()?Object.assign(demoDonation,{enabled,last4}):await live.saveDonation({cardNumber,enabled});
   notify('Төлем реквизиті сақталды.');
  }else if(form.id==='subscription-lookup'){
   const account=await findSupportAccount(String(fields.get('code')||''));
   if(form.isConnected&&form.elements.code.value.trim().toLowerCase()===account.uid)supportAccount=account;
   else return;
  }else{
   const uid=supportAccount?.uid,tier=String(fields.get('tier')),days=Number(fields.get('days')),reason=String(fields.get('reason')).trim();
   if(!uid||!reason||!Number.isInteger(days)||days<1||days>90)throw Error('Мерзімі мен себебін толтырыңыз.');
   const signature=JSON.stringify([uid,tier,days,reason]);
   if(grantRequest?.signature!==signature)grantRequest={signature,id:crypto.randomUUID()};
   if(demoMode()){
    const previous=demoGrants.get(uid)||[];
    demoGrants.set(uid,[{id:grantRequest.id,tier,days,reason},...previous]);
   }else await live.grantSubscription({uid,id:grantRequest.id,tier,days,reason});
   grantRequest=null;
   notify((tier==='pro'?'Pro':'Plus')+' жазылымы '+days+' күнге берілді.');
   if(supportAccount?.uid===uid){
    supportAccount=null;
    try{
     const account=await findSupportAccount(uid);
     if(data===screen&&view==='support')supportAccount=account;
    }catch{notify('Жазылым берілді. Тарихты көру үшін аккаунтты қайта табыңыз.');}
   }
  }
  if(data===screen&&view==='support')render();
 }catch(error){status.textContent=error.message;}
 finally{submit.disabled=false;}
};
app.onchange=e=>{
 if(['quality-subject','quality-filter'].includes(e.target.id)){
  const {id,value}=e.target;
  if(id==='quality-subject')qualitySubject=value;else filter=value;
  qualityLimit=50;render();
  document.getElementById(id)?.focus({preventScroll:true});
  return;
 }
 if(e.target.id==='days'){days=Number(e.target.value);load();}if(e.target.id==='filter'){filter=e.target.value;render();}};
export async function start(session){
 operator=session.login;
 if(session.live){live=session.connection||await connectLive();mode='live';}
 else mode='demo';
 await load();
}

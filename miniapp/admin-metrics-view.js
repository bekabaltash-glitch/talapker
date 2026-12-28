import {METRICS_START_DAY,METRIC_GAMES,METRIC_SECTIONS,metricDayStart,metricRatio} from './admin-metrics-model.js';
import {PACKAGES,duelTicketOffer,formatKzt} from './payment-model.js';

const number=new Intl.NumberFormat('kk-KZ');
const shortDate=new Intl.DateTimeFormat('kk-KZ',{day:'numeric',month:'short',timeZone:'Asia/Almaty'});
const fullDate=new Intl.DateTimeFormat('kk-KZ',{dateStyle:'medium',timeZone:'Asia/Almaty'});
const date=(day,full=false)=>(full?fullDate:shortDate).format(metricDayStart(day));
const num=value=>value==null?'—':number.format(value);
const pct=value=>value==null?'—':num(value)+'%';
const cash=value=>formatKzt(value);
const metric=(report,key,field='counts')=>report.totals[field][key]||0;
const labels={single:'1 толық тест',five:'5 толық тест',ten:'10 толық тест',twenty:'20 толық тест',review30:'Plus · 30 күн',pro30:'Pro · 30 күн'};
const packageName=id=>labels[id]||(duelTicketOffer(id)?duelTicketOffer(id).tickets+' дуэль билеті':'Басқа пакет');
const outputDate=day=>new Date(metricDayStart(day)+18000000).toISOString().slice(0,10);
const dailyHeaders=['Күні','Кірген аккаунт','Жаңа тіркелу','Жаттығу аяқтаған адам','Аяқталған тест','Arena аяқталған','Шақырумен тіркелген'];
const dailyRows=report=>report.timeline.slice().reverse().map(row=>[outputDate(row.day),row.visits,row.newUsers,row.learners,row.finishes,row.quiz,row.referrals]);
const retentionHeaders=['Келген жолы','Тіркелген','Сол күні жаттықты','1-күні қайта тапсырды','7-күні қайта тапсырды'];
const retentionRows=report=>report.cohort.map(row=>[row.segment,row.registered,row.activated,...row.days.map(item=>
 item.registered?num(item.returned)+' / '+num(item.registered)+' · '+pct(metricRatio(item.returned,item.registered)):'—')]);
const testHeaders=['Формат','Басталды','Аяқталды','Орташа балл'];
const testRows=report=>report.modeRows.map(row=>[row.label,row.started,row.finished,pct(row.average)]);
const gamesHeaders=['Көрсеткіш','Саны'];
const gamesRows=report=>Object.entries(METRIC_GAMES).map(([key,label])=>[label,metric(report,key)]);
const referralRows=report=>[
 ['Сілтемемен жаңа тіркелу',report.cohort[1].registered],
 ['Сол күні жаттыққан',report.cohort[1].activated],
 ['Қосылған 30 күндік Plus',metric(report,'plus_referral')],
 ['Шақыру үшін берілген токен',metric(report,'coins_referral','values')]
];
const paymentHeaders=['Пакет','Ашылған өтінім','Расталған төлем','Түсім'];
const paymentRows=report=>{
 const known=new Set(PACKAGES.map(p=>p.id));
 const group=(order,id)=>id==='other'?!known.has(order.packageId):order.packageId===id;
 return [...known,'other'].map(id=>{
  const orders=report.payments.filter(order=>group(order,id));
  const approved=report.approved.filter(order=>group(order,id));
  return [packageName(id),orders.length,approved.length,approved.reduce((sum,row)=>sum+row.amountKzt,0)];
 }).filter(([label,orders,approved])=>label!=='Басқа пакет'||orders+approved>0);
};
const paymentStateRows=report=>[
 ['Ашылған өтінім',report.payments.length],['Тексеруге жіберілген',report.orderStats.find(([key])=>key==='submitted')[1]],
 ['Расталған',report.approved.length],['Қабылданбаған',report.orderStats.find(([key])=>key==='rejected')[1]],
 ['Жабылған',report.orderStats.find(([key])=>key==='canceled')[1]],['Төлеген аккаунттар',report.stats.payers]
];
const paymentDays=report=>[...report.settlements].sort(([a],[b])=>b-a).map(([day,row])=>[outputDate(day),row.orders,row.revenue]);
const coinRows=report=>[
 ['Күндік тапсырма мен марафоннан берілген токен',metric(report,'coins_daily','values')],
 ['Тест нәтижесі үшін берілген токен',metric(report,'coins_exam','values')],
 ['Arena-дан берілген токен',metric(report,'coins_quiz','values')],
 ['Шақырудан берілген токен',metric(report,'coins_referral','values')],
 ['Айырбасқа жұмсалған токен',report.exchanges.reduce((n,x)=>n+x.cost,0)],
 ['Қайтарылған токен',report.resolved.filter(x=>x.status==='rejected').reduce((n,x)=>n+x.cost,0)],
 ['Алынған толық тест',report.exchanges.filter(x=>x.kind==='test').length],
 ['Алынған 7 күндік Plus',report.exchanges.filter(x=>x.kind==='review7').length],
 ['Заттай сыйлыққа өтінім',report.exchanges.filter(x=>x.kind==='physical').length],
 ['Берілген заттай сыйлық',report.resolved.filter(x=>x.kind==='physical'&&x.status==='fulfilled').length],
 ['Бас тартылған заттай сыйлық',report.resolved.filter(x=>x.kind==='physical'&&x.status==='rejected').length]
];
const stockHeaders=['Сыйлық','Сөреде','Қалған дана','Токен бағасы','Жаңа өтінім','Берілген'];
const stockRows=report=>{
 const key=(id,item)=>id+'_'+(item.productRevision||'');
 const items=new Map(report.inventory.map(x=>[key(x.id,x),{...x,requests:0,fulfilled:0}]));
 const add=(record,field)=>{
  if(record.kind!=='physical')return;
  const id=key(record.prizeId,record),row=items.get(id)||{title:record.title,requests:0,fulfilled:0};
  row[field]++;
  items.set(id,row);
 };
 for(const order of report.exchanges)add(order,'requests');
 for(const order of report.resolved)if(order.status==='fulfilled')add(order,'fulfilled');
 return [...items.values()].map(x=>[x.title,x.active?'Иә':'—',x.stock??'—',x.cost??'—',x.requests,x.fulfilled]);
};

export function metricsTables(report,tab){
 const stats=report.stats,kpi=[['Көрсеткіш','Мәні'],[
  ['Жаңа тіркелу',report.covered?stats.newUsers:'—'],['Күніне орташа кірген аккаунт',stats.dailyActive??'—'],
  ['Күніне орташа жаттығу аяқтаған адам',stats.dailyLearners??'—'],['Аяқталған тест',report.covered?stats.finishes:'—'],
  ['Расталған түсім, теңге',stats.revenue],['Расталған төлем',report.approved.length]
 ]];
 const daily=[dailyHeaders,dailyRows(report)],retention=[retentionHeaders,retentionRows(report)];
 switch(tab){
  case 'audience':return [retention,daily];
  case 'tests':return [[testHeaders,testRows(report)],daily];
  case 'games':return [[gamesHeaders,gamesRows(report)]];
  case 'referrals':return [[gamesHeaders,referralRows(report)],retention];
  case 'money':return [[paymentHeaders,paymentRows(report)],[gamesHeaders,paymentStateRows(report)],[['Күні','Расталған төлем','Түсім'],paymentDays(report)]];
  case 'prizes':return [[gamesHeaders,coinRows(report)],[stockHeaders,stockRows(report)]];
  default:return [kpi,daily];
 }
}
export function adminMetricsCSV(report,tab){
 const safe=raw=>{
  const value=String(raw??'');
  const cell=/^[=+\-@\t\r\n]/.test(value)?"'"+value:value;
  return '"'+cell.replaceAll('"','""')+'"';
 };
 return '\uFEFF'+metricsTables(report,tab).map(([headers,rows])=>[headers,...rows].map(row=>row.map(safe).join(';')).join('\r\n')).join('\r\n\r\n');
}
export function adminMetricsContent({state,range,tab,busy,error,esc,button}){
 const control=(label,action,data='',variant='secondary small')=>button(label,action,variant,data);
 const table=(title,headers,rows)=>`<section class="card metric-table"><h2>${esc(title)}</h2><div class="metric-scroll" tabindex="0" aria-label="${esc(title)}"><table><thead><tr>${headers.map(label=>`<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map((value,i)=>i===0?`<th scope="row">${esc(value)}</th>`:`<td>${esc(value)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}">Бұл аралықта дерек жоқ.</td></tr>`}</tbody></table></div></section>`;
 const tools=`<div class="metric-toolbar"><div class="metric-controls" role="group" aria-label="Есеп мерзімі">${[7,30,90].map(days=>control(days+' күн','metrics-period','data-days="'+days+'" aria-pressed="'+(range.days===days)+'"',range.days===days?'small':'secondary small')).join('')}</div>
  <div class="metric-controls">${control('Жаңарту','metrics-refresh',busy?'disabled':'')}${control('CSV жүктеу','metrics-export',!state||busy?'disabled':'')}</div></div>
  <div class="metric-window"><span>${date(range.from,true)} – ${date(range.to,true)}</span><span>Алматы уақыты</span></div>
  <div class="metric-controls metric-tabs" role="group" aria-label="Статистика бөлімдері">${Object.entries(METRIC_SECTIONS).map(([key,label])=>control(label,'metrics-tab','data-tab="'+key+'" aria-pressed="'+(tab===key)+'"',tab===key?'small':'secondary small')).join('')}</div>`;
 if(!state)return tools+(error?`<p class="error" role="alert">${esc(error)}</p>`:'<p class="profile-note" role="status">Есеп жүктелуде…</p>');
 const tiles=items=>`<section class="metric-grid">${items.map(([label,value])=>`<article class="card metric-tile"><small>${esc(label)}</small><strong>${esc(value)}</strong></article>`).join('')}</section>`;
 const charts=()=>{
  const rows=state.timeline.slice(-14),max=Math.max(1,...rows.flatMap(row=>[row.visits,row.learners]));
  return `<section class="card metric-trend"><h2>Соңғы ${rows.length} күн</h2>${rows.length?`<small>Кірген аккаунт / жаттығу аяқтаған адам</small>
    <div class="metric-bars">${rows.map(r=>`<div class="metric-bar-row"><time>${date(r.day)}</time><div aria-hidden="true"><i style="width:${r.visits/max*100}%"></i><b style="width:${r.learners/max*100}%"></b></div><strong>${num(r.visits)} / ${num(r.learners)}</strong></div>`).join('')}</div>`:'<p class="profile-note">Дерек жиналып жатыр.</p>'}</section>`;
 };
 const sectionNote={
  audience:'Тіркелген топтар үшін 1 және 7 күннен кейін кемінде бір тест немесе жаттығу аяқтағандар өлшенеді. Бүгінгі толық аяқталмаған күн бұл пайызға кірмейді.',
  tests:'Бастау және аяқтау сол әрекет болған күнге жазылады. Орташа балл әр аяқталған тестің пайызы бойынша есептеледі.',
  games:'Arena қорытындысы мен тікелей квиз бөлмелерінің әрекеті бөлек көрсетіледі.',
  referrals:'Шақырумен тіркелгендер алғаш кірген күні есепке түседі. Plus бонусы нақты қосылған күнге жазылады.',
  money:'Түсім Kaspi аударымы расталған күні есептеледі. Өтінім мен төлем әртүрлі күні болуы мүмкін.',
  prizes:'Қоймадағы қалдық қазір қолдағы санды көрсетеді. Өтінім ашылған, ал қайтарым шешілген күні есептеледі.'
 };
 const sectionTitle={
  overview:['Жиынтық көрсеткіштер','Күн сайынғы белсенділік'],
  audience:['Тестке қайта оралу','Күн сайынғы белсенділік'],tests:['Формат бойынша','Күн бойынша'],
  games:['Ойындар мен қате талдауы'],referrals:['Шақыру нәтижесі','Қайта оралу'],
  money:['Пакеттер бойынша сату','Төлем кезеңдері','Күн бойынша расталған түсім'],prizes:['Токен қозғалысы және айырбас','Сыйлықтар бойынша']
 };
 const stats=state.stats;
 const cards=tab==='overview'?tiles([['Жаңа тіркелу',state.covered?num(stats.newUsers):'—'],['Күніне орташа жаттыққан',num(stats.dailyLearners)],['Аяқталған тест',state.covered?num(stats.finishes):'—'],['Расталған түсім',cash(stats.revenue)]]):
  tab==='money'?tiles([['Расталған түсім',cash(stats.revenue)],['Расталған төлем',num(state.approved.length)],['Төлеген аккаунт',num(stats.payers)]]):
  tab==='games'?tiles([['Arena аяқталды',num(metric(state,'quiz_finish'))],['Arena орташа балл',pct(metricRatio(metric(state,'quiz_finish','values'),metric(state,'quiz_finish')*100))],['Құрылған тікелей квиз',num(metric(state,'live_create'))]]):'';
 const tables=metricsTables(state,tab).map(([headers,rows],index)=>table(sectionTitle[tab][index],headers,
  tab==='money'&&index!==1?rows.map(row=>[...row.slice(0,-1),cash(row.at(-1))]):rows)).join('');
 return tools+`<p class="profile-note metric-note">Оқу белсенділігі ${date(METRICS_START_DAY,true)} бастап Telegram аккаунттары бойынша жиналады.</p>`+
  (busy?'<p class="profile-note" role="status">Есеп жаңаруда…</p>':'')+
  (error?`<p class="error" role="alert">${esc(error)}</p>`:'')+
  (state.limited?'<p class="error" role="status">Кей дереккөзде жазба 5 000-нан асты. Толық есеп үшін қысқа мерзімді таңдаңыз.</p>':'')+
  (sectionNote[tab]?`<p class="profile-note">${sectionNote[tab]}</p>`:'')+cards+(tab==='overview'?charts():'')+tables;
}

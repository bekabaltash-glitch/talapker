export const METRICS_START_DAY=Math.floor((Date.parse('2026-11-25T00:00:00+05:00')+18000000)/86400000);
const DAY_MS=86400000,ALMATY_OFFSET=18000000;
export const metricDay=(time=Date.now())=>Math.floor((time+ALMATY_OFFSET)/DAY_MS);
export const metricDayStart=day=>day*DAY_MS-ALMATY_OFFSET;
export const METRIC_MODES=Object.freeze({
 full:'Толық ҰБТ',quick:'Жылдам тест',diagnostic:'Диагностика',daily:'Күннің 10 сұрағы',subject:'Пән бойынша',topic:'Тақырып бойынша',
 mistakes:'Қателермен жұмыс',focus:'Pro жеке жаттығу',personal:'Күндік 5 сұрақ',duel:'Дуэль',assignment:'Топтық тест'
});
export const METRIC_GAMES=Object.freeze({
 quiz_start:'Arena · бастады',quiz_finish:'Arena · аяқтады',live_create:'Тікелей квиз · бөлме ашылды',
 live_join:'Тікелей квиз · қосылды',live_finish:'Тікелей квиз · аяқталған бөлме',duel_create:'Ашылған дуэль',
 duel_join:'Дуэльге қосылған дос',group_create:'Ашылған оқу тобы',group_join:'Оқу тобына қосылу',
 assignment_create:'Тағайындалған ортақ тест',review_open:'Ашылған қате талдауы'
});
export const METRIC_SECTIONS=Object.freeze({overview:'Шолу',audience:'Аудитория',tests:'Тесттер',games:'Ойындар',referrals:'Реферал',money:'Төлемдер',prizes:'Токен мен сыйлық'});
export const asTime=value=>value?.toMillis?.()??(typeof value?.seconds==='number'?value.seconds*1000:NaN);
export function cohortKey(prefix,member,day){
 const age=day-metricDay(asTime(member?.createdAt));
 const offset=[0,1,7].includes(age)?age:'x';
 return prefix+'_'+offset+'_'+(member?.invitedBy?'r':'o');
}
export const within=(value,range)=>metricDay(asTime(value))>=range.from&&metricDay(asTime(value))<=range.to;
export function metricRange(days,today=metricDay()){
 const period=[7,30,90].includes(days)?days:7;
 return {from:today-period+1,to:today,days:period};
}
const inRange=(day,range)=>day>=range.from&&day<=range.to;
const count=(row,key)=>row?.counts[key]||0;
export const metricRatio=(n,d)=>d>0?Math.round(n*1000/d)/10:null;
export function groupMetricDays(rollups,from,to){
 const days=new Map(Array.from({length:Math.max(0,to-from+1)},(_,n)=>[from+n,{day:from+n,counts:{},values:{}}]));
 for(const bucket of rollups){
  const row=days.get(bucket.day);
  if(!row)continue;
  for(const field of ['counts','values'])for(const [key,value] of Object.entries(bucket[field]||{})){
   if(Number.isSafeInteger(value)&&value>=0)row[field][key]=(row[field][key]||0)+value;
  }
 }
 return days;
}
const keysWith=(row,prefix)=>Object.keys(row?.counts||{}).filter(key=>key.startsWith(prefix));
const groupCount=(row,prefix)=>keysWith(row,prefix).reduce((sum,key)=>sum+count(row,key),0);
export function summarizeMetrics(source,range){
 const days=groupMetricDays(source.rollups,range.from,range.to),rows=[...days.values()].filter(row=>row.day>=METRICS_START_DAY);
 const totals={counts:{},values:{}};
 for(const row of rows)for(const field of ['counts','values'])for(const [key,value] of Object.entries(row[field]))totals[field][key]=(totals[field][key]||0)+value;
 const data=key=>count(totals,key),covered=rows.length;
 const modeRows=Object.entries(METRIC_MODES).map(([key,label])=>{
  const started=data('test_start_'+key),finished=data('test_finish_'+key);
  return {label,started,finished,average:finished?Math.round((totals.values['test_finish_'+key]||0)/finished):null};
 });
 const cohort=[];
 for(const [segment,suffix] of [['Барлығы',''],['Шақырумен','r'],['Тікелей','o']]){
  const metric=(row,kind,offset)=>suffix?count(row,kind+'_'+offset+'_'+suffix):count(row,kind+'_'+offset+'_r')+count(row,kind+'_'+offset+'_o');
  cohort.push({segment,registered:rows.reduce((n,row)=>n+metric(row,'visit',0),0),
   activated:rows.reduce((n,row)=>n+metric(row,'learner',0),0),
   days:[1,7].map(lag=>{
    const cohorts=rows.filter(row=>row.day+lag<range.to);
    return {lag,registered:cohorts.reduce((n,row)=>n+metric(row,'visit',0),0),
     returned:cohorts.reduce((n,row)=>n+metric(days.get(row.day+lag),'learner',lag),0)};
   })});
 }
 const timeline=rows.map(row=>{
  const payments=source.approved.filter(order=>metricDay(asTime(order.approvedAt))===row.day);
  return {day:row.day,visits:groupCount(row,'visit_'),learners:groupCount(row,'learner_'),
   newUsers:count(row,'visit_0_r')+count(row,'visit_0_o'),
   finishes:groupCount(row,'test_finish_'),quiz:count(row,'quiz_finish'),
   referrals:count(row,'visit_0_r'),revenue:payments.reduce((n,order)=>n+order.amountKzt,0)};
 });
 const events={counts:totals.counts, values:totals.values};
 const approved=source.approved.filter(x=>within(x.approvedAt,range)), payments=source.orders.filter(x=>within(x.createdAt,range));
 const settlements=new Map();
 for(const order of approved){
  const day=metricDay(asTime(order.approvedAt)),row=settlements.get(day)||{orders:0,revenue:0};
  settlements.set(day,{orders:row.orders+1,revenue:row.revenue+order.amountKzt});
 }
 const orderStats=['submitted','rejected','canceled'].map(status=>[status,(source.paymentStatus[status]||[]).filter(x=>within(x[status+'At'],range)).length]);
 const exchanges=source.exchanges.filter(x=>within(x.createdAt,range));
 const resolved=source.resolved.filter(x=>within(x.resolvedAt,range));
 return {rows,timeline,totals:events,covered,modeRows,cohort,approved,payments,orderStats,exchanges,resolved,settlements,
  stats:{dailyActive:covered?Math.round(groupCount(totals,'visit_')/covered):null,dailyLearners:covered?Math.round(groupCount(totals,'learner_')/covered):null,
   newUsers:data('visit_0_r')+data('visit_0_o'),activeDays:groupCount(totals,'visit_'),starts:groupCount(totals,'test_start_'),
   finishes:groupCount(totals,'test_finish_'),revenue:approved.reduce((n,order)=>n+order.amountKzt,0),
   payers:new Set(approved.map(order=>order.uid).filter(Boolean)).size},
  inventory:source.inventory};
}

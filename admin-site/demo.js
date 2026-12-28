import {PACKAGES} from './shared/payment-model.js';
import {metricRange} from './shared/admin-metrics-model.js';
const now=Date.now();
const when=n=>({seconds:Math.floor(now/1000)-n*900});
export const demo={
 payments:['PLUS-2048','PRO-2047','TEST-2046','PLUS-2045'].map((id,i)=>({id,packageId:['review30','pro30','five','review30'][i],status:i===2?'pending':'submitted',createdAt:when(i+1)})).map(order=>({...order,amountKzt:PACKAGES.find(p=>p.id===order.packageId).amountKzt})),
 orders:[{id:'TK-1032',title:'JBL Tune 510BT',cost:8200,createdAt:when(3),delivery:{recipient:'Үлгі алушы',locality:'Алматы',address:'Үлгі мекенжай',phone:'Демо'},status:'requested'}],
 topicRows:[{items:{'mathematics:':[20,19,13],'mathematics:equations':[12,11,6],'mathematics:planimetry':[8,8,7],'history:':[10,10,7],'history:ancient':[10,10,7]}}],
 prizes:[['JBL Tune 510BT',8200,6],['MacBook Air',98000,2],['Logitech M185',3400,12]].map(([title,cost,stock],i)=>({id:'demo-'+i,title,cost,stock,active:true,description:'',emoji:'🎁'}))
};
export function demoReport(days){
 const range=metricRange(days);
 const timeline=Array.from({length:days},(_,i)=>{
   const day=range.from+i, visits=Math.round(144+42*Math.sin(day*.82)+32*Math.cos(day*.43));
   return {day,visits,finishes:Math.round(visits*.62),learners:Math.round(visits*.55),newUsers:Math.round(visits*.14),referrals:2,quiz:Math.round(visits*.7)};
 });
 const sum=key=>timeline.reduce((n,row)=>n+row[key],0);
 const cohort=[['Барлығы','newUsers'],['Шақырумен','referrals']].map(([segment,key])=>({
  segment,registered:sum(key),activated:Math.round(sum(key)*.6),
  days:[1,7].map(lag=>{
   const registered=timeline.filter(row=>row.day+lag<range.to).reduce((n,row)=>n+row[key],0);
   return {lag,registered,returned:Math.round(registered*(lag===1?.35:.18))};
  })
 }));
 return {timeline,modeRows:[{label:'Толық ҰБТ',started:35,finished:28,average:68},{label:'Жылдам тест',started:54,finished:51,average:74}],covered:days,approved:Array(days).fill(null),cohort,stats:{dailyActive:Math.round(sum('visits')/days),finishes:sum('finishes'),revenue:days*26700,newUsers:sum('newUsers')},limited:false};
}

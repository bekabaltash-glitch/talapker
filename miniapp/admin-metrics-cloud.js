import {collection,doc,getDoc,getDocsFromServer,increment,limit,orderBy,query,runTransaction,serverTimestamp,Timestamp,where} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {db,currentUser,ensureReady,isPaymentAdmin} from './cloud.js';
import {testBreakdown} from './topic-metrics.js';
import {cohortKey,metricDay,metricDayStart,metricRange,METRIC_MODES,METRIC_GAMES,METRICS_START_DAY} from './admin-metrics-model.js';

const delivered=new Set(),pending=new Map();
let currentDay=-1;
let cachedMember={};
async function actor(uid){
 if(cachedMember.uid===uid)return cachedMember.promise;
 const promise=getDoc(doc(db,'members',uid)).then(snapshot=>snapshot.data());
 cachedMember={uid,promise};
 try{return await promise;}catch(error){if(cachedMember.uid===uid)cachedMember={};throw error;}
}

export async function recordMetric(kind,subject='',value=0,owner='',attempt=null){
 const uid=currentUser()?.uid;
 if(!/^tg_[a-f0-9]{32}$/.test(uid||'')||(owner&&owner!==uid))return;
 const day=metricDay();
 if(day<METRICS_START_DAY)return;
 if(day!==currentDay){currentDay=day;delivered.clear();}
 const cohort=kind==='visit'||kind==='learner';
 const key=cohort?cohortKey(kind,await actor(uid),day):kind;
 if(!cohort&&!Object.hasOwn(METRIC_GAMES,key)&&!/^plus_referral$|^coins_(referral|daily|quiz)$/.test(key)){
  const mode=key.replace(/^test_(?:start|finish)_/,'');
  if(mode===key||!Object.hasOwn(METRIC_MODES,mode))return;
 }
 const eventId=cohort?kind:kind+'_'+subject;
 if(!/^[a-z0-9_-]{1,112}$/.test(eventId))return;
 const cacheId=uid+'/'+day+'/'+eventId;
 if(delivered.has(cacheId))return;
 if(pending.has(cacheId))return pending.get(cacheId);
 const event=doc(db,'analyticsUsers',uid,'days',String(day),'events',eventId),bucket=uid[3];
 const journal=doc(db,'analyticsUsers',uid,'days',String(day));
 const rollup=doc(db,'analyticsDaily',day+'_'+bucket);
 const breakdown=attempt&&kind.startsWith('test_finish_')?testBreakdown(attempt):null;
 const task=runTransaction(db,async tx=>{
  const [prior,log]=await Promise.all([tx.get(event),tx.get(journal)]);
  if(prior.exists()||(log.data()?.total||0)>=120)return;
  const createdAt=serverTimestamp();
  tx.set(event,{key,value,source:subject,bucket,createdAt});
  if(breakdown)tx.set(doc(db,'analyticsTestTopics',uid+'_'+day+'_'+eventId),{day,eventId,items:breakdown.items,createdAt});
  tx.set(journal,{total:(log.data()?.total||0)+1,lastEvent:eventId,updatedAt:createdAt});
  tx.set(rollup,{day,bucket,lastEvent:eventId,updatedAt:createdAt,counts:{[key]:increment(1)},values:{[key]:increment(value)}},{merge:true});
 }).then(()=>delivered.add(cacheId)).finally(()=>pending.delete(cacheId));
 pending.set(cacheId,task);
 return task;
}

const MAX_REPORT_ROWS=5000;
async function rangeRows(name,field,range){
 const start=field==='day'?range.from:Timestamp.fromMillis(metricDayStart(range.from));
 const end=field==='day'?range.to+1:Timestamp.fromMillis(metricDayStart(range.to+1));
 const result=await getDocsFromServer(query(collection(db,name),where(field,'>=',start),where(field,'<',end),
  orderBy(field,'desc'),limit(MAX_REPORT_ROWS+1)));
 return {rows:result.docs.slice(0,MAX_REPORT_ROWS).map(doc=>doc.data()),limited:result.docs.length>MAX_REPORT_ROWS};
}
export async function fetchTopicMetrics(days){
 await ensureReady();
 if(!isPaymentAdmin())throw Error('Пән статистикасын әкімші ғана аша алады.');
 return rangeRows('analyticsTestTopics','day',metricRange(days));
}
export async function fetchArenaQuality(days){
 await ensureReady();
 if(!isPaymentAdmin())throw Error('Квиз сапасын әкімші ғана қарай алады.');
 const range=metricRange(days);
 const [results,reports]=await Promise.all([
  rangeRows('arenaQualityResults','day',range),rangeRows('arenaQuestionReports','day',range)
 ]);
 return {results:results.rows,reports:reports.rows,limited:results.limited||reports.limited};
}
export async function fetchAdminMetrics(days){
 await ensureReady();
 if(!isPaymentAdmin())throw new Error('Статистиканы әкімші ғана аша алады.');
 const range=metricRange(days);
 const [rollups,orders,approved,submitted,rejected,canceled,exchanges,resolved,prizes]=await Promise.all([
  rangeRows('analyticsDaily','day',range),rangeRows('payments','createdAt',range),rangeRows('payments','approvedAt',range),
  rangeRows('payments','submittedAt',range),rangeRows('payments','rejectedAt',range),rangeRows('payments','canceledAt',range),
  rangeRows('coinExchanges','createdAt',range),rangeRows('coinExchanges','resolvedAt',range),
  getDocsFromServer(query(collection(db,'coinPrizes'),limit(MAX_REPORT_ROWS+1)))
 ]);
 const inventory=prizes.docs.slice(0,MAX_REPORT_ROWS).map(doc=>({id:doc.id,...doc.data()}));
 return {range,rollups:rollups.rows,orders:orders.rows,approved:approved.rows.filter(order=>order.status==='approved'),
  paymentStatus:{submitted:submitted.rows,rejected:rejected.rows,canceled:canceled.rows},exchanges:exchanges.rows,resolved:resolved.rows,inventory,
  limited:[rollups,orders,approved,submitted,rejected,canceled,exchanges,resolved].some(result=>result.limited)||prizes.docs.length>MAX_REPORT_ROWS};
}

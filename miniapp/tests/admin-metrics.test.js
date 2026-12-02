import test from 'node:test';
import assert from 'node:assert/strict';
import {METRICS_START_DAY,cohortKey,metricDay,metricDayStart,metricRange,summarizeMetrics} from '../admin-metrics-model.js';
import {adminMetricsCSV,metricsTables} from '../admin-metrics-view.js';

const today=METRICS_START_DAY+12,range=metricRange(30,today);
const at=day=>({seconds:metricDayStart(day)/1000});
function report(extra={}){
 return summarizeMetrics({rollups:[],orders:[],approved:[],exchanges:[],resolved:[],inventory:[],paymentStatus:{},...extra},range);
}
test('activity uses midnight in Almaty and counts only mature retention cohorts separately',()=>{
 const first=METRICS_START_DAY;
 assert.equal(metricDay(metricDayStart(first)-1),first-1);
 assert.equal(cohortKey('learner',{invitedBy:'fixture',createdAt:at(first)},first+7),'learner_7_r');
 const rollups=[
  {day:first,counts:{visit_0_r:6,visit_0_o:4,learner_0_r:2},values:{}},
  {day:first,counts:{visit_0_r:4},values:{}},
  {day:first+1,counts:{learner_1_r:3,learner_1_o:1},values:{}},
  {day:first+7,counts:{learner_7_r:2,learner_7_o:1},values:{}},
  {day:today-1,counts:{visit_0_r:1},values:{}},
  {day:today,counts:{learner_1_r:1},values:{}}
 ];
 const result=report({rollups});
 assert.deepEqual(result.cohort[1],{segment:'Шақырумен',registered:11,activated:2,
  days:[{lag:1,registered:10,returned:3},{lag:7,registered:10,returned:2}]});
 assert.equal(result.cohort[2].days[0].returned,1);
 assert.equal(result.covered,13);
 assert.equal(result.timeline[0].newUsers,14);
});
test('payouts use the actual resolution date and revenue uses approval instead of request date',()=>{
 const old=range.from-1,order={uid:'fixture',packageId:'duel5',amountKzt:200,createdAt:at(old),approvedAt:at(today),status:'approved'};
 const refund={kind:'physical',prizeId:'slot-1',title:'Кітап',status:'rejected',createdAt:at(old),resolvedAt:at(today),cost:500};
 const result=report({orders:[order],approved:[order],exchanges:[refund],resolved:[refund]});
 assert.equal(result.payments.length,0);
 assert.equal(result.stats.revenue,200);
 assert.deepEqual(metricsTables(result,'money')[0][1].find(r=>r[0]==='5 дуэль билеті'),['5 дуэль билеті',0,1,200]);
 const coins=metricsTables(result,'prizes')[0][1];
 assert.deepEqual(coins.find(r=>r[0]==='Қайтарылған токен'),['Қайтарылған токен',500]);
 assert.deepEqual(coins.find(r=>r[0]==='Айырбасқа жұмсалған токен'),['Айырбасқа жұмсалған токен',0]);
});
test('tests average recorded percentage per completed attempt and CSV does not run a prize title as a formula',()=>{
 const result=report({rollups:[{day:today,counts:{test_start_quick:3,test_finish_quick:2},values:{test_finish_quick:130}}],
  inventory:[{id:'slot-1',title:'=SUM(2;2)',active:true,stock:4,cost:500}]});
 assert.deepEqual(result.modeRows.find(row=>row.label==='Жылдам тест'),{label:'Жылдам тест',started:3,finished:2,average:65});
 assert.match(adminMetricsCSV(result,'prizes'),/"'=SUM\(2;2\)"/);
});

test('one user-day contributes one visit across simultaneous record calls',async()=>{
 const {readFile}=await import('node:fs/promises');
 const model=await import('../admin-metrics-model.js');
 const uid='tg_'+'a'.repeat(32),member='members/'+uid,day=model.metricDay();
 const docs=new Map([[member,{createdAt:{seconds:model.metricDayStart(day)/1000},invitedBy:''}]]);
 let writes=0;
 const snap=path=>({exists:()=>docs.has(path),data:()=>docs.get(path)});
 const sdk={
  doc:(_db,...parts)=>parts.join('/'),getDoc:async path=>snap(path),serverTimestamp:()=>({seconds:Date.now()/1000}),
  runTransaction:async(_db,Fn)=>Fn({get:async path=>snap(path),set:(path,data)=>{docs.set(path,data);writes++;}}),
  increment:n=>n
 };
 globalThis.__METRIC_TEST={sdk,model,uid};
 const source=await readFile(new URL('../admin-metrics-cloud.js',import.meta.url),'utf8');
 const mock=`const {sdk,model,uid}=globalThis.__METRIC_TEST;const {doc,getDoc,increment,runTransaction,serverTimestamp}=sdk;const {cohortKey,metricDay,metricDayStart,metricRange,METRIC_MODES,METRIC_GAMES,METRICS_START_DAY}=model;const db={},currentUser=()=>({uid});\n`;
 const api=await import('data:text/javascript;base64,'+Buffer.from(mock+source.replace(/^import .*;$/gm,'')).toString('base64'));
 try{
  await Promise.all(Array.from({length:7},()=>api.recordMetric('visit')));
  await api.recordMetric('visit');
  assert.equal(writes,3);
  assert.deepEqual(docs.get('analyticsDaily/'+day+'_a').counts,{visit_0_o:1});
  assert.equal(docs.get('analyticsUsers/'+uid+'/days/'+day).total,1);
  await api.recordMetric('quiz_finish','123_1',50,'tg_'+'b'.repeat(32));
  assert.equal(writes,3);
 }finally{delete globalThis.__METRIC_TEST;}
});

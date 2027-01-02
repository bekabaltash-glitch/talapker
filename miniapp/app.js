import {SUBJECTS,COMBINATIONS,TOPICS,UNT_SPECIFICATION,topicName,isMulti,shuffle,buildFullExam,buildPractice,isCorrect,questionScore,scoreSession,motivationDue,subjectCompleted,formatTime} from './model.js?v=40';
import {telegramLink as telegramUrl,telegramConfig,parseFiveInvite,fiveLink} from './telegram-config.js?v=2';
import {createFamily} from './family-ui.js';
import {createGuidance} from './guidance.js?v=101';
import {createCity} from './city/ui.js';
import {createAlbumUI} from './album-ui.js';
import {liveQuizUI} from './live-quiz-ui.js';
import {validLiveCode} from './live-quiz-model.js';
import {PACKAGES,SUBSCRIPTION_PLANS,DUEL_TICKET_PACKAGES,duelTicketOffer,paymentStatus,formatKzt} from './payment-model.js';
import {proProgress} from './pro-progress.js';
import {gameLimits} from './game-limits.js';
import {STUDY_REWARD_LIMITS,DAILY_QUIZ_MAXIMUM,REWARD_GOAL_COST,assessmentPoints,studyRewardDaysFor} from './study-rewards.js';
import {ARENA_PASS,ARENA_SUBJECTS,arenaSubject,arenaJourneyStep,learningArenaSteps} from './arena-journey.js';
import {ARENA_TOPIC_LABELS,ARENA_STAGE_TOPICS,ARENA_STUDY_TOPICS} from './arena-topics.js';
import {ARENA_STUDY_NOTES} from './arena-study.js';
import {COMPETITIONS,COMPETITION_REWARDS,competitionAlias} from './competition-model.js';
import {profileId,profilePair,profileLocked,nextProfileChange} from './profile-combinations.js';
import {METRIC_SECTIONS,metricRange,summarizeMetrics} from './admin-metrics-model.js';
import {adminMetricsContent,adminMetricsCSV} from './admin-metrics-view.js';
import {REFERRAL_PLUS_FRIENDS,REFERRAL_PLUS_DAYS} from './subscription.js';
import {BUILTIN_PRIZES,PRIZE_SLOTS,STARTER_PRIZE_PRICES,STARTER_PRIZE_DAYS,PRIZE_MIN_DAYS,PRIZE_BASE_TOKENS,prizeMinimumDays,prizeReady,prizeShelf,safePrizeUrl,deliveryAddress} from './prize-model.js?v=37';
import {trainingDay,trainingLink,incomingTraining,selectTraining,dailyFive,personalPlan,weeklyLeaders} from './growth-model.js?v=37';
import {playerLevel,prizeProgress,quizPosition,validQuiz} from './game-model.js?v=12';
import {createRise} from './rise.js?v=102';
import {STEP_SIZE,STEP_PASS,pathUnits,pathState,playMark,createPathView} from './path.js';
import {createNews} from './news.js';
import {createPlanner} from './planner-ui.js?v=100';
import {diagnostic} from './planner.js?v=100';
import {createCompanionUI} from './companion/ui.js';

const $=selector=>document.querySelector(selector),root=$('#app'),modal=$('#modal');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tokenMark='<i class="token-mark" aria-hidden="true"></i>';
const icons={route:'<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',palette:'<path d="M12 3a9 9 0 1 0 0 18h1.5a1.8 1.8 0 0 0 1.3-3.1 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><path d="M7 11h.01M9 7h.01M14 7h.01m3 3h.01"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',test:'<path d="M9 4H5v17h14V4h-4"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 12 2 2 5-5M8 18h7"/>',chart:'<path d="M4 4v16h17M9 15v-4m5 4V7m5 8v-6"/>',gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3Zm0 0h4a3 3 0 1 0-3-3Z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',book:'<path d="M12 5v16m0-15C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2Z"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',layers:'<path d="m12 3 10 5-10 5L2 8Zm-10 10 10 5 10-5M2 18l10 5 10-5"/>',refresh:'<path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m5 12 4 4L19 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',chevron:'<path d="m9 6 6 6-6 6"/>',flag:'<path d="M5 22V3c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',flame:'<path d="M13 2c1 7-8 6-8 13a7 7 0 0 0 14 0c0-3-2-6-4-7 0 4-2 5-3 6 1-5 3-7 1-12Z"/>',share:'<path d="M12 16V3m-5 5 5-5 5 5M5 13v8h14v-8"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4"/>'};
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.test}</svg>`;
const button=(label,action,style='',extra='')=>`<button class="btn ${style}" data-action="${action}" ${extra}>${label}</button>`;
function read(key,fallback){try{const raw=localStorage.getItem(`talapker_${key}`);return raw===null?fallback:JSON.parse(raw);}catch{return fallback;}}
function legacy(key){try{let data=JSON.parse(localStorage.getItem(`flutter.${key}`)||'null');if(typeof data==='string'){try{return JSON.parse(data);}catch{return data;}}return data;}catch{return null;}}
function write(key,value){localStorage.setItem(`talapker_${key}`,JSON.stringify(value));}
const oldCombo=legacy('profile_combination'),defaultProfiles=COMBINATIONS.find(c=>`${c[0]}_${c[1]}`===oldCombo)||COMBINATIONS[0];
let reviewVerified=false;
const openHomeSections=new Set();
const arenaPass=ARENA_PASS, arenaLength=9;
const arenaReasons={unclear:'Сұрақ түсініксіз',wrong_key:'Жауап қате'};
const sentArenaFeedback=new Set();
let competitionKind='mix',competitionWindow='week',competitionPrevious=false,competitionData=null,competitionError='',competitionLoad=0;
const stageLevel=step=>Math.ceil(step/3);
let gameHub=null,gameError='',quizSession=read('quizActive',null),quizResult=null,quizBusy=false,quizSubmitError='';
if(!validQuiz(quizSession))quizSession=null;
let trainingData=null,trainingError='',trainingRoomId='',trainingRoom=null,trainingGroupId='',trainingGroup=null,trainingDraft=null,trainingCard=null;
let appleCollection=false;
let coinData=null,coinError='',coinTab='shop',coinRequest=null,coinSubmitting=false,coinLoadVersion=0,prizeEdit=null;
function guestProfile(){
 const saved=read('profileChoice',null),legacyId=profileId(read('profiles',defaultProfiles));
 return profilePair(saved?.id)?saved:{id:profilePair(legacyId)?legacyId:profileId(defaultProfiles),changedAt:null};
}
let profileState=guestProfile(),profileOwner='guest',profiles=profilePair(profileState.id);
const requiredLearningSubjects=['history','reading','mathLiteracy'];
const learningSubjects=()=>[...requiredLearningSubjects,...profiles];
const isLearningSubject=subject=>learningSubjects().includes(subject);
let roadPosition=null;
let history=read('history',null),session=read('active',null),page='home',result=null,walletState=null,cloudModule=null,cloudPromise=null,cloudError='',startBusy=false,finishBusy=false,startOperation=null,finishErrorShown=false;
function applyProfile(state,owner){
 if(profileOwner===owner&&((profileState.changedAt??0)>(state.changedAt??0)||profileState.confirmed&&!state.confirmed))return;
 profiles=profilePair(state.id);
 profileState=state;
 profileOwner=owner;
}
const companion=createCompanionUI({
 env:window,icons,modal,owner:()=>walletState?.uid,active:()=>page==='companion',
 account:()=>walletState?.telegram===true?walletState.uid:null,
 exchange:async(uid,pending)=>{
  const [connection,module]=await Promise.all([cloud(),import('./companion/cloud.js')]);
  return module.exchangeCompanion(connection,uid,pending);
 },
 syncPaint:()=>{if(onHome()&&!modal.open)render();},
 render:()=>render(),go:next=>go(next),openModal:html=>openModal(html),toast:text=>showToast(text),
 cityEntry:()=>city.entry(),centre:()=>city.has('games'),albumEntry:()=>album.entry(),openStudy:()=>continueStudy(),openLight:()=>rise.startGrid(),openQuiz:()=>openQuiz()
});

if(!history){const oldHistory=legacy('attempt_history_v1');history=(Array.isArray(oldHistory)?oldHistory:[]).filter(a=>a&&a.bySubject&&a.subjectMaximums).map(a=>({id:a.id,mode:a.mode,completedAt:Date.parse(a.completedAt),score:a.score,maximum:a.maxScore,correct:a.correct,incorrect:a.incorrect,unanswered:a.unanswered,seconds:a.durationSeconds,subjects:Object.entries(a.subjectMaximums||{}).map(([subject,maximum])=>({subject,maximum,score:a.bySubject[subject]||0,percent:Math.round((a.bySubject[subject]||0)/maximum*100)})),topics:[],questions:[],answers:{}}));}
if(!session){const old=legacy('active_exam_v1');if(old?.questions?.length){session={...old,startedAt:Date.parse(old.startedAt),endsAt:Date.parse(old.endsAt),index:old.currentIndex||0,motivatedHour:Math.floor((Date.now()-Date.parse(old.startedAt))/3600000),motivatedSubjects:[]};}}
if(!Array.isArray(history))history=[];
history=history.filter(a=>a&&Number.isFinite(a.score)&&Number.isFinite(a.maximum)&&a.maximum>0&&Number.isFinite(a.completedAt)&&Array.isArray(a.subjects)).map(a=>({...a,topics:Array.isArray(a.topics)?a.topics:[],questions:Array.isArray(a.questions)?a.questions:[],answers:a.answers&&typeof a.answers==='object'?a.answers:{}}));
function resumableExam(value){
  return value && typeof value.id==='string' && value.id.length>0
    && Number.isFinite(value.startedAt) && Number.isFinite(value.endsAt)
    && Array.isArray(value.questions) && value.questions.length>0
    && value.questions.every(q=>q && typeof q.id==='string' && typeof q.text==='string'
      && Array.isArray(q.options) && q.options.length>0 && q.options.every(o=>o && typeof o.id==='string' && typeof o.text==='string')
      && (value.reward===true || Array.isArray(q.correctAnswers) && q.correctAnswers.length>0));
}
let pathShown=false,pathDrawing=0,roadWaiting=false;
const planner=createPlanner({window,
 read,write,button,icon,esc,subjects:learningSubjects,attempts:()=>history,
 restore:rows=>{history=rows;},
 paint:function paint(road=false){
  // A finished step is still being drawn on the path: repaint after it.
  if(['home','path'].includes(page)&&Date.now()<pathDrawing)return void setTimeout(paint,1600,road);
  if(road&&modal.open)roadWaiting=true;
  if(!modal.open&&(road&&page==='topic-road'||['home','path','more','stats','result','profile','album','unt'].includes(page)||page==='companion'&&companion.page==='games'))render();},
 toast:showToast,open:openModal,close:closeModal,setup,quiz:()=>openQuiz(),link:telegramUrl(),
 canRemind:()=>!document.hidden&&!modal.open&&$('#toast').hidden&&['home','path','more','stats','profile'].includes(page)
});
history=history.filter(a=>!a.localOwner||a.localOwner==='guest');
planner.connect('guest',null);
const guidance=createGuidance({esc,icon,planner,bubbles:(...args)=>rise.bubbles(...args),pair:()=>profileState.id,history:()=>history,dateLabel:a=>dateLabel(a)});
const cityApi=()=>import('./city/cloud.js');
const cityAwards=new WeakMap();
const city=createCity({
 gain:(attempt,gains)=>{
  if(!gains.length)return;
  cityAwards.set(attempt,gains);
  if(!modal.open&&(page==='result'&&result===attempt||page==='quiz-result'&&quizResult===attempt))render();
 },
 owner:planner.owner,account:()=>walletState,active:()=>page==='city',api:cityApi,icon,paint:render,open:openModal,
 copy:copyPayment,gameXP:()=>companion.state.cityXP,album:planner.album,url:telegramUrl(),go,setup,world:()=>companion.open('games'),
 top:()=>window.scrollTo(0,0),focus:()=>$('.city-info')?.scrollIntoView?.({block:'nearest'}),
 albumOpen:()=>album.act('album-open',{dataset:{}},'city'),
 quiz:()=>openQuiz(),daily:()=>startTrainingSession('personal'),duel:()=>trainingCreateModal('duel'),
 coins:async tab=>{coinTab=tab;go('coins');await loadCoins();if(page==='coins')render();}
});
const album=createAlbumUI({planner,icon,read,write,open:openModal,close:closeModal,go,paint:render,setup,world:()=>companion.open('games')});
if(session&&!resumableExam(session))session=null;
if(session&&history.some(a=>a.id===session.id))session=null;
if(session){session.scoringVersion||=1;session.warnings=Array.isArray(session.warnings)?session.warnings:[];session.motivatedSubjects=Array.isArray(session.motivatedSubjects)?session.motivatedSubjects:[];session.motivatedHour||=0;session.flagged=Array.isArray(session.flagged)?session.flagged:[];session.answers=Object.fromEntries(session.questions.map(q=>[q.id,Array.isArray(session.answers?.[q.id])?[...new Set(session.answers[q.id].filter(id=>q.options.some(o=>o.id===id)))]:[]]).filter(([,values])=>values.length));session.index=Number.isInteger(session.index)?Math.max(0,Math.min(session.index,session.questions.length-1)):0;session.contextOpen=session.contextOpen&&typeof session.contextOpen==='object'?session.contextOpen:{};}
const incoming=new URL(location.href);const ref=incoming.searchParams.get('ref');
if(ref && /^[\w-]{20,128}$/.test(ref) && !read('pendingInvite',''))try{write('pendingInvite',ref);}catch{}
const liveLink=code=>`https://t.me/${telegramConfig.botUsername}/${telegramConfig.appShortName}?startapp`+(validLiveCode(code)?'=live_'+code:'');
let matchAudio=null, matchSoundOn=read('matchSound',true)!==false;
function primeMatchAudio(){
 if(!matchSoundOn)return;
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try{
  matchAudio||=new Audio();
  if(matchAudio.state==='suspended')matchAudio.resume().catch(()=>{});
 }catch{}
}
async function matchCue(kind){
 if(!matchSoundOn||!matchAudio||document.hidden)return;
 if(matchAudio.state==='suspended'&&window.navigator.userActivation?.isActive){
  try{await matchAudio.resume();}catch{return;}
 }
 if(!matchSoundOn||matchAudio.state!=='running'||document.hidden)return;
 const notes={start:[392,523],answer:[587],next:[440],reveal:[523,659],finish:[392,494,659],correct:[523.25,659.25,783.99],incorrect:[329.63,261.63]};
 try{
  notes[kind].forEach((frequency,i)=>{
   const start=matchAudio.currentTime+i*.085;
   const tone=matchAudio.createOscillator(),gain=matchAudio.createGain();
   tone.type='sine';tone.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(kind==='next' ? .025 : .07,start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.13);
   tone.connect(gain);gain.connect(matchAudio.destination);
   tone.onended=()=>{tone.disconnect();gain.disconnect();};
   tone.start(start);tone.stop(start+.14);
  });
 }catch{}
}
const verdictLabels={correct:'Дұрыс жауап',incorrect:'Қате жауап',partial:'Жартылай дұрыс',skipped:'Жауапсыз',unknown:'Қате немесе жауапсыз'};
const verdictMarks={correct:'✓',incorrect:'×',partial:'½',skipped:'—',unknown:'·'};
function answerRecap(outcomes){
 const items=outcomes.map((outcome,index)=>`<button type="button" class="verdict-key" data-action="answer-feedback" data-outcome="${outcome}" data-number="${index+1}" aria-label="${index+1}-сұрақ. ${verdictLabels[outcome]}" aria-pressed="false"><small>${index+1}</small><b aria-hidden="true">${verdictMarks[outcome]}</b></button>`).join('');
 return `<section class="answer-recap"><div class="row between"><h3>Жауаптарың</h3>${matchSoundButton()}</div><div class="verdict-grid" role="group" aria-label="Сұрақтар бойынша нәтиже">${items}</div><p role="status">Нәтижесін көру үшін сұрақ нөмірін таңда.</p></section>`;
}
const matchMode=mode=>mode==='duel'||mode==='assignment';
function matchSoundButton(){
 return `<button type="button" class="match-sound" data-action="match-sound" aria-label="Жарыс дыбысы" aria-pressed="${matchSoundOn}"><span aria-hidden="true">♫</span> Дыбыс ${matchSoundOn?'қосулы':'өшірулі'}</button>`;
}
const live=liveQuizUI({
 button,esc,soundButton:matchSoundButton,cue:matchCue,account:()=>walletState,paint:()=>{if(page==='live')render();},limits:()=>gameLimits(currentTier()),
 planOffer:()=>limitPlanPrompt('live'),onFinish:(uid,id,score)=>companion.earn(uid,'live',id,score),
 link:liveLink,load:()=>import('./live-quiz.js?v=24'),toast:showToast,
 remember:(uid,code)=>{try{write('lastLiveRoom_'+uid,code);}catch{}},
 lastRoom:uid=>read('lastLiveRoom_'+uid,''),observe:observeMetric
});
const rise=createRise({onSolve:(uid)=>companion.earn(uid,'light',String(trainingDay())),owner:planner.owner,icon,esc,open:openModal,modal});
const news=createNews({
 modal,open:openModal,close:closeModal,
 read,write,owner:()=>planner.owner(),subjects:learningSubjects,esc,icon,dateLabel:stamp=>dateLabel(stamp),
 loadPosts:async()=>{const c=await cloud();return c.publishedNews();},
 loadOfficial:async()=>{
  const res=await fetch(telegramConfig.apiOrigin+'/api/unt-news');
  if(!res.ok)throw Error();
  return (await res.json()).items;
 },
 paint:()=>{if(!modal.open&&['home','more','news'].includes(page))render();}
});
const requestedTab=incoming.searchParams.get('tab');if(['family','unt','news','invite','profile','stats','payments','admin','admin-metrics','coins','training','quiz','live','competitions','companion','topic-road'].includes(requestedTab))page=requestedTab;
const trainingIncoming=incomingTraining(location.href,window.Telegram?.WebApp);if(trainingIncoming){page='training';if(trainingIncoming.kind==='duel')trainingRoomId=trainingIncoming.id;else trainingGroupId=trainingIncoming.id;}
const liveInvite=String(window.Telegram?.WebApp?.initDataUnsafe?.start_param||incoming.searchParams.get('tgWebAppStartParam')||'');
const family=createFamily({window,start:liveInvite,esc,icon,paint:()=>{if(page==='family')render();},toast:showToast});
if(/^family(_[a-f0-9]{32})?$/.test(liveInvite))page='family';
if(city.invite(liveInvite))page='city';
let fiveInvite=parseFiveInvite(liveInvite,trainingDay());
// First visit only. Shared links and returning learners go straight to their page.
if(page==='home'&&!read('welcomed',false)&&!history.length&&!session&&!quizSession&&!liveInvite&&!requestedTab)page='welcome';
if(liveInvite.startsWith('live_')&&validLiveCode(liveInvite.slice(5))){live.prepare(liveInvite.slice(5));page='live';}
const bankCache=new Map();let materialCache=null,materialRequest=null,materialError='',paymentData=null,paymentError='',bankSummary=null;
async function cloud(){if(!cloudPromise){cloudPromise=import('./cloud.js').then(async m=>{cloudModule=m;if(m.ensureReady)await m.ensureReady();else await m.ready;return m;}).catch(e=>{cloudPromise=null;throw e;});}return cloudPromise;}
function metricsCloud(){return import('./admin-metrics-cloud.js');}
function observeMetric(kind,source='',value=0,owner=walletState?.uid,attempt=null){
 if(!owner)return;
 if(/^test_(start|finish)_(lab|library)$/.test(kind))kind=kind.replace(/(lab|library)$/,'subject');
 metricsCloud().then(m=>m.recordMetric(kind,source.toLowerCase(),value,owner,attempt)).catch(()=>{});
}
function observeTestResult(attempt,score=attempt){
 const percent=score.maximum?Math.round(score.score*100/score.maximum):0;
 observeMetric('test_finish_'+attempt.mode,attempt.id,percent,attempt.trainingOwner||walletState?.uid,attempt);
 if(attempt.trainingId||attempt.correct+attempt.incorrect>0)observeMetric('learner');
}
let walletReadVersion=0,referralClaimedFor='';
async function refreshWallet(){
 const version=++walletReadVersion;
 reviewVerified=false;
 try{
  const c=await cloud(),state=await c.wallet();
  if(version!==walletReadVersion)return;
  if(state?.uid&&c.currentUser()?.uid!==state.uid)throw new Error('Аккаунт өзгерді. Қайта кіріңіз.');
  if(state?.profileName===null&&state.uid===walletState?.uid&&walletState.profileName){
   state.profileName=walletState.profileName;
  }
  walletState=state;companion.syncOwner();planner.connect(state?.telegram?state.uid:'guest',c);cloudError='';reviewVerified=true;
  syncProfileNamePrompt();
  if(!state?.telegram){applyProfile(guestProfile(),'guest');referralClaimedFor='';return;}
  c.profileSelection(guestProfile().id).then(selection=>{
   if(version===walletReadVersion&&c.currentUser()?.uid===state.uid){
    applyProfile(selection,state.uid);
    planner.profileReady();
    if(!modal.open&&['home','path','more','profile','materials','training','topic-road','stats','album'].includes(page))render();
    else syncInitialProfile();
   }
  }).catch(()=>{});
  observeMetric('visit');
  if(referralClaimedFor!==state.uid){
   // Attribution credits the inviter. The learner's wallet snapshot is already current.
   try{await c.claimReferral();if(version===walletReadVersion)referralClaimedFor=state.uid;}catch{/* Retry on the next wallet refresh. */}
  }
 }catch(error){
  if(version!==walletReadVersion)return;
  if(walletState?.uid!==cloudModule?.currentUser()?.uid){walletState=null;companion.syncOwner();planner.connect('guest',null);}
  cloudError=cloudModule?.errorMessage?.(error)||'Аккаунт жүктелмеді. Интернетті тексеріп, қайта қосылыңыз.';
  syncProfileNamePrompt();
 }
}
function persistActive(value){
 try{if(value)write('active',value);else localStorage.removeItem('talapker_active');}
 catch(error){const failure=new Error('Құрылғы жадына сақтау мүмкін болмады. Тест үшін бос орын қажет. Соңғы сақталған жауаптарың сақталады.');failure.code='storage/full';throw failure;}
}
function saveSession(){try{persistActive(session);}catch(error){session=read('active',null);throw error;}}
function saveHistory(next){const saved=next.slice(0,50).map((a,i)=>i<3?a:{...a,questions:[],answers:{}});write('history',saved);return saved;}
function cancelLoadingStart(){if(startOperation?.phase==='loading')startOperation.cancelled=true;}
function pendingStartModal(message='Сұрақтар сақталған. Байланысты тексеріп, сол тесттің басталуын аяқтаңыз. Бір тестке қайта төлем алынбайды.'){
 openModal(`<h2 id="modal-title">Тестті бастауды аяқтау</h2><p>${esc(message)}</p><div class="dialog-actions">${button('Кейінірек','close-modal','secondary')}${button('Қайта тексеру','activate-pending')}</div>`);
}
function rememberRecent(questions){try{const ids=read('recentQuestionIds',[]);write('recentQuestionIds',[...questions.map(q=>q.id),...(Array.isArray(ids)?ids:[]).filter(id=>!questions.some(q=>q.id===id))].slice(0,1500));}catch{}}
async function activatePendingSession(connection=null,form=null){
 if(!session||session.activation!=='pending')return;
 const pending=session;
 if(pending.activationOwner==='guest'){
  if(read('guestUsed',false)&&read('guestStartId','')!==pending.id)throw new Error('Қонақ тесті қолданылған. Telegram арқылы кіріңіз.');
  write('guestStartId',pending.id);write('guestUsed',true);
 }else{
  const c=connection||await cloud();if(c.currentUser()?.uid!==pending.activationOwner)throw new Error('Бұл тест басталған Telegram аккаунтымен қайта кіріңіз.');
  if(pending.mode==='full')await c.reserveTest(pending.id);
  if(pending.mode==='library')await (await cityApi()).reserveLibrary(pending.activationOwner,pending.id);
 }
 const saved=pending.reward?await (await import('./assessments.js')).startRewardSession(pending,form):null;
 const now=Date.now(),active={...pending,activation:'ready',startedAt:saved?.issuedAt??now,endsAt:saved?.endsAt??now+(pending.mode==='library'?20:240)*60000};
 if(saved)active.questions=saved.questions;
 persistActive(active);session=active;rememberRecent(active.questions);closeModal();go('exam');
 if(active.activationOwner!=='guest')observeMetric('test_start_'+active.mode,active.id,0,active.activationOwner);
 refreshWallet();
}
async function recoverPendingStart(){
 if(startBusy)return;startBusy=true;startOperation={phase:'activating'};
 try{openModal('<h2 id="modal-title">Тест тексерілуде…</h2><p>Сақталған тесттің қолжетімділігі расталып жатыр.</p>');await activatePendingSession();}
 catch(error){pendingStartModal(cloudModule?.errorMessage(error)||error.message);}
 finally{startBusy=false;startOperation=null;}
}
function showToast(title,text='',motivation=false){const el=$('#toast');el.className=`toast ${motivation?'motivational':''}`;el.innerHTML=`${title?`<strong>${esc(title)}</strong>`:''}${esc(text)}<button data-action="dismiss-toast" aria-label="Жабу">${icon('close')}</button>`;el.hidden=false;clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.hidden=true,motivation?12000:6500);}
function openModal(html,drilling=false){modal.classList.remove('companion-dialog');modal.classList.toggle('drill-dialog',drilling);modal.innerHTML=html;if(!modal.open)modal.showModal();}
function closeModal(){cancelLoadingStart();modal.close();}
// Opens over the first page at launch. Unfinished work, shared links and deep links are never covered.
function showPromo(){
 if(!['home','welcome'].includes(page)||session||quizSession||liveInvite||requestedTab||trainingIncoming||modal.open)return;
 const dialog=document.createElement('dialog');
 dialog.id='promo';
 dialog.setAttribute('aria-labelledby','promo-heading');
 dialog.innerHTML=`<button type="button" class="promo-close" data-promo-close aria-label="Жабу"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
  <img src="promo.webp?v=1" width="1080" height="780" alt="">
  <div class="promo-copy"><h2 id="promo-heading" tabindex="-1" autofocus>Дәстүрлі дайындықтың дәуірі аяқталды</h2>
   <button type="button" class="btn wide" data-promo-close>Бізбен дайындал</button></div>`;
 dialog.addEventListener('click',event=>{if(event.target===dialog||event.target.closest('[data-promo-close]'))dialog.close();});
 dialog.addEventListener('close',()=>{dialog.remove();syncProfileNamePrompt();syncInitialProfile();});
 document.body.append(dialog);
 dialog.showModal();
}
function syncProfileNamePrompt(){
 if($('#promo'))return;
 const account=walletState;
 const existing=$('#profile-name-prompt');
 const needsName=page!=='family'&&account?.telegram===true&&account.profileName===null;
 if(existing){
  if(needsName&&existing.dataset.uid===account.uid)return;
  existing.close();
  existing.remove();
 }
 if(!needsName||modal.open||page==='exam'||page==='welcome'||(page==='quiz'&&quizSession))return;
 const dialog=document.createElement('dialog');
 dialog.id='profile-name-prompt';
 dialog.dataset.uid=account.uid;
 dialog.setAttribute('aria-labelledby','profile-name-heading');
 dialog.innerHTML=`<form>
  <h2 id="profile-name-heading">Сені қалай атаймыз?</h2>
  <p>Атың TALAPKER профилінде көрінеді.</p>
  <label class="field">Атың
   <input name="profileName" type="text" autocomplete="given-name" maxlength="40" required autofocus>
  </label>
  <p class="error" role="alert" hidden></p>
  <div class="dialog-actions"><button type="submit" class="btn">Жалғастыру</button></div>
 </form>`;
 const form=dialog.querySelector('form'),submit=form.querySelector('button'),errorBox=form.querySelector('[role="alert"]');
 dialog.addEventListener('cancel',event=>event.preventDefault());
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;
  submit.textContent='Сақталуда…';
  errorBox.hidden=true;
  try{
   const connection=await cloud();
   const name=await connection.registerProfileName(account.uid,form.elements.profileName.value);
   if(walletState?.uid===account.uid&&connection.currentUser()?.uid===account.uid){
    walletState.profileName=name;
    render();
   }
  }catch(error){
   errorBox.textContent=cloudModule?.errorMessage?.(error)||'Атың сақталмады. Қайта байқап көр.';
   errorBox.hidden=false;
  }finally{
   submit.disabled=false;
   submit.textContent='Жалғастыру';
  }
 });
 document.body.append(dialog);
 dialog.showModal();
}
function go(next){if(page==='family'&&next!=='family')family.clear();if(page==='companion'&&next!=='companion'&&!companion.canLeave(next))return false;cancelLoadingStart();if(page==='live'&&next!=='live')live.stop();page=next;if(next!=='result')result=null;render();window.scrollTo({top:0,behavior:'instant'});$('#main-heading')?.focus({preventScroll:true});return true;}
const modeName=mode=>({library:'Кітапхана тесті',lab:'Зертхана · күрделі тест',full:'Толық ҰБТ тесті',quick:'Жылдам тест',diagnostic:'Бастапқы диагностика',daily:'Күнделікті тест',subject:'Пәндік тест',topic:'Тақырыптық тест',personal:'Күнделікті 5 сұрақ',duel:'Достық дуэль',assignment:'Топтық тест',mistakes:'Қателермен жұмыс',focus:'Жеке жаттығу'}[mode]||'Тест');
const dateLabel=stamp=>{const parts=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'numeric',timeZone:'Asia/Almaty'}).formatToParts(new Date(stamp)),part=type=>Number(parts.find(p=>p.type===type)?.value);return `${part('day')} ${['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'][part('month')-1]}`;};
// The wide sidebar. On a phone every page has a way back and «Барлығы» instead.
function nav(active){
  return [
    ['home','home','Басты бет'],['path','route','Жолым'],['training','book','Дайындық'],['unt','test','ҰБТ'],
    ['stats','chart','Нәтижелер'],['coins','gift','Сыйлықтар'],['profile','user','Профиль']
  ].map(([key,name,label])=>{
    const selected=key===active;
    return `<button type="button" class="nav-button ${selected?'active':''}" data-action="nav" data-page="${key}" ${selected?'aria-current="page"':''}>${icon(name)}<span>${label}</span></button>`;
  }).join('');
}
const onHome=()=>['home','path','more'].includes(page);
const allButton=()=>`<button type="button" class="all-open" data-action="all-open" aria-haspopup="dialog">${icon('grid')}<span>Барлығы</span></button>`;
const parentPage=()=>['payments','admin','admin-metrics','family','invite','album'].includes(page)?'profile':'home';
function allMenu(){
  const rows=[
    ...[['home','Басты бет','','nav','home'],['route','Менің жолым','','nav','path']].filter(row=>row[4]!==page),
    ['test','Толық ҰБТ','120 сұрақ','nav','unt'],['bolt','Квиз','5 минут','quiz-open'],['layers','Тақырыптар','','open-topic-road'],
    ['refresh','Қателерім','','setup-mistakes'],['chart','Нәтижелерім','','nav','stats'],['book','Сабақ пен дуэль','','nav','training'],
    ['gift','Сыйлықтар','','nav','coins'],['user','Профиль','','nav','profile'],['spark','Басқа бөлімдер','ойын, жаңалық','nav','more']
  ];
  openModal(`<div class="all-menu"><div class="row between"><h2 id="modal-title">Барлығы</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div>
   ${rows.map(([symbol,label,note,action,destination])=>`<button type="button" class="all-row" data-action="${action}" ${destination?`data-page="${destination}"`:''}>${icon(symbol)}<span>${label}</span>${note?`<small>${note}</small>`:''}</button>`).join('')}</div>`);
}
function shell(content,title='Білім жолы',eyebrow='TALAPKER'){
  const section=page==='companion'?companion.section():({
    more:'home',family:'profile',news:'home',materials:'training',result:'stats','quiz-result':'training','topic-road':'training',live:'training',competitions:'training',
    city:'training',album:'profile',invite:'profile',payments:'profile',admin:'profile','admin-metrics':'profile'
  })[page]||page;
  return `<aside class="sidebar"><a href="/" class="brand">${rise.logo}TALAPKER</a><nav aria-label="Негізгі мәзір">${nav(section)}</nav></aside><main class="main page-${page}">${page==='home'?'':`<header class="topbar rise-heading"><button type="button" class="page-back" data-action="nav" data-page="${parentPage()}" aria-label="${parentPage()==='home'?'Басты бетке қайту':'Профильге қайту'}">${icon('back')}</button>${eyebrow==='TALAPKER'?'':`<p class="eyebrow">${eyebrow}</p>`}<h1 id="main-heading" tabindex="-1">${title}</h1><div class="top-actions">${allButton()}</div></header>`}${content}</main>`;
}
function render(studyChange){
  // A wallet or news refresh can re-render the page while a section is open.
  for(const section of root.querySelectorAll('.page-more details[data-section]')){
    if(section.open)openHomeSections.add(section.dataset.section);
    else openHomeSections.delete(section.dataset.section);
  }
  document.body.classList.toggle('exam-active',page==='exam');document.body.classList.toggle('quiz-active',page==='quiz');root.innerHTML=page==='welcome'?rise.welcome():page==='family'?shell(family.view(),'Ата-ана кабинеті'):page==='unt'?untView():page==='city'?shell(city.view(),'Талапкер қаласы'):page==='album'?shell(album.view(),'Жетістіктерім'):page==='news'?shell(news.view(),'ҰБТ жаңалықтары'):page==='topic-road'?topicRoadView():page==='companion'?shell(companion.view(),companion.title()):page==='competitions'?competitionsView():page==='live'?shell(live.view(),'Тікелей квиз'):page==='quiz'?quizView():page==='quiz-result'?quizResultView():page==='exam'?examView():page==='result'?resultView():page==='stats'?statsView():page==='invite'?inviteView():page==='profile'?profileView():page==='training'?trainingView():page==='coins'?coinsView():page==='payments'?paymentsView():page==='admin'?adminView():page==='admin-metrics'?adminMetricsView():page==='materials'?materialsView(studyChange):page==='more'?moreView():page==='path'?pathPage():homeView();if(page==='exam')updateClock();
  const stage=root.querySelector('[data-round-scene]');
  const scene=page+'-'+(stage?.dataset.roundScene||'');
  if(root.dataset.scene!==scene){
    (stage||root.querySelector('main'))?.classList.add('scene-enter');
    root.dataset.scene=scene;
  }
  syncProfileNamePrompt();
  syncInitialProfile();
  syncTelegramNavigation();
  if(page==='path'&&!pathShown){pathShown=true;$('.path-row.is-now')?.scrollIntoView?.({block:'center',behavior:'instant'});}
  if(page!=='path')pathShown=false;
  // The next five questions are fetched early, so the step opens at once.
  if(['home','path'].includes(page)&&!navigator.connection?.saveData)setTimeout(()=>{const next=['home','path'].includes(page)&&learningPath().next;if(next)loadBank([next.subject]).catch(()=>{});},1200);
}
function fiveRound(){
 const today=trainingDay();
 const invite=fiveInvite&&today>=fiveInvite.day&&today-fiveInvite.day<7?fiveInvite:null;
 const day=invite?.day??today;
 return {day,friend:invite?.score};
}
function fiveResults(){
 const stored=read('five1_'+planner.owner(),{});
 const today=trainingDay();
 return Object.fromEntries(Object.entries(stored||{}).filter(([day,ids])=>
  day<=today&&today-day<7&&Array.isArray(ids)&&ids.length<=5&&new Set(ids).size===ids.length));
}
function fiveCard(){
 const {day,friend}=fiveRound();
 const missed=fiveResults()[day];
 const label=friend!=null?'Досыңның нәтижесі · '+friend+'/5':'Күн сынағы';
 const action=missed?'Нәтижең · '+(5-missed.length)+'/5':friend!=null?'Сол 5 сұраққа жауап бер':'Күн сынағын бастау';
 return `<button class="five-card" data-action="five-start" data-day="${day}">
  <span>${action} <small>· ${friend!=null||missed?label:'5 сұрақ'}</small></span>${icon(missed?'check':'arrow')}
 </button>`;
}
const subjectStyle={
 mathematics:['∑','#ffcf90','теңдеу'],informatics:['</>','#56dccc','алгоритм'],
 biology:['ДНҚ','#90e997','тұқымқуалаушылық'],chemistry:['H₂O','#79cfff','реакция'],
 physics:['F','#ffba72','динамика'],geography:['N','#66dcca','карто'],
 foreignLanguage:['Aa','#ffc584','лексика'],worldHistory:['IV','#ffc390','египет'],
 law:['§','#bab1ff','құқық'],kazakhLanguage:['Ә','#f598b2','дыбыс'],
 kazakhLiterature:['А','#ffbc89','халық'],russianLanguage:['Я','#92c7ff','орфография'],
 russianLiterature:['Я','#fec493','природа']
};
function mySubjects(){
 const all=read(topicRoadKey(),{});
 const cards=profiles.map(subject=>{
  const [symbol,tone,keyword]=subjectStyle[subject];
  const topics=UNT_SPECIFICATION[subject].topics;
  const stage=t=>topicStageIndex(topicRoadProgress(subject,t.id,all));
  const done=topics.filter(t=>stage(t)===3).length;
  const focus=topics.find(t=>stage(t)>0&&stage(t)<3)
   ||topics.find(t=>!stage(t)&&t.label.toLowerCase().includes(keyword))
   ||topics.find(t=>!stage(t))||topics[0];
  return `<button data-action="topic-practice" data-subject="${subject}" data-topic="${esc(focus.id)}" style="--subject-tone:${tone}">
   <span class="subject-symbol" aria-hidden="true">${esc(symbol)}</span>
   <span class="subject-direction"><b>${esc(SUBJECTS[subject])}</b><span>${esc(focus.label)}</span></span>
   <span class="subject-count">${done}/${topics.length} ${icon('chevron')}</span>${rise.bubbles(topics.length,done)}</button>`;
 }).join('');
 return `<section class="directions"><h2>Бейіндік пәндерім</h2><div>${cards}</div></section>`;
}
function previousMatching(latest){
 return history.find(a=>a.mode===latest.mode&&!a.unanswered&&a.completedAt<latest.completedAt&&
  a.maximum===latest.maximum&&latest.subjects.every(s=>a.subjects.some(p=>p.subject===s.subject&&p.maximum===s.maximum)));
}
function pointMap(latest){
 if(!latest||!['full','diagnostic'].includes(latest.mode)||latest.unanswered||latest.subjects.length!==5||
  !learningSubjects().every(id=>latest.subjects.some(s=>s.subject===id)))return '';
 const prior=previousMatching(latest);
 const lost=latest.subjects.map(s=>({...s,gap:s.maximum-s.score})).sort((a,b)=>b.gap-a.gap);
 const delta=value=>value>0?'+'+value:String(value);
 return `<section class="point-map card">
  <div class="row between"><h2>Ұпай картасы</h2><b>${latest.score}/${latest.maximum}</b></div>
  <p>${modeName(latest.mode)} · ${esc(dateLabel(latest.completedAt))}${prior?' · Алдыңғы сынақтан '+delta(latest.score-prior.score)+' балл':''}</p>
  <div class="point-row legend"><span>Пән</span><span>Жетіспегені</span><span>Өзгеріс</span></div>
  ${lost.map(s=>{
   const prev=prior?.subjects.find(p=>p.subject===s.subject);
   return `<div class="point-row"><span>${esc(SUBJECTS[s.subject])}</span><b>${s.gap} балл</b><strong>${prev?delta(s.score-prev.score):'—'}</strong></div>`;
  }).join('')}
  ${prior?'':'<p>Өзгерісті көру үшін осы форматтағы тағы бір сынақты аяқта.</p>'}
 </section>`;
}

function untView(){
 const active=session&&!history.some(a=>a.id===session.id);
 const resume=active?modeName(session.mode)+' · '+session.questions.filter(q=>session.answers[q.id]?.length).length+'/'+session.questions.length+' сұрақ':'';
 const access=walletState?fullTestAccess():read('guestUsed',false)?'Telegram арқылы кір':'Алғашқы тест тегін';
 return shell(guidance.examHub(resume,access),'ҰБТ');
}
function homeSection(key,symbol,title,content){
  return `<details class="home-more" data-section="${key}" ${openHomeSections.has(key)?'open':''}>
    <summary>${icon(symbol)}<span>${title}</span>${icon('chevron')}</summary>
    <div class="home-more-body">${content}</div>
  </details>`;
}
// A step is done after 60% on the path, or when its topics were finished in «Тақырыптар».
const pathView=createPathView({esc,icon,subjects:SUBJECTS});
let pathCache=null,pathJust='';
function learningPath(){
 const key=learningSubjects().join();
 if(pathCache?.key!==key)pathCache={key,units:pathUnits(learningSubjects(),UNT_SPECIFICATION)};
 const entries=read(topicRoadKey(),{})||{};
 const done=step=>(topicRoadProgress(step.subject,step.topic,entries).step??0)>=STEP_PASS||
  step.topics.every(topic=>topicStageIndex(topicRoadProgress(step.subject,topic,entries))===3);
 return {units:pathCache.units,done,...pathState(pathCache.units,done)};
}
const diagnosed=()=>planner.home().tasks.find(task=>task.type==='diagnostic')?.done!==false;
// The current unit as rows, and the one action that comes next.
function currentPath(){
  const {units,unit,next,done}=learningPath(),steps=units[unit],tested=diagnosed();
  const access=walletState?fullTestAccess():read('guestUsed',false)?'Telegram-нан кіру керек':'Алғашқы тест тегін';
  const day=fiveRound().day,first=!tested&&unit===0&&!steps.some(done);
  const rows=[
   ...(unit===0?[{id:'diagnostic',action:'plan-task',extra:`data-step="diagnostic" data-day="${day}"`,title:'Деңгейіңді анықта',note:'5 пәннен 15 сұрақ',icon:'target',state:tested?'done':first?'now':''}]:[]),
   ...steps.map(step=>({...pathView.stepRow(step,done(step)?'done':!first&&step===next?'now':''),just:pathJust===step.id})),
   {id:'full',action:'setup-full',title:'Толық ҰБТ',note:access,noteClass:'hero-access',icon:'flag',state:''}
  ];
  const go=first?{action:'plan-task',extra:`data-step="diagnostic" data-day="${day}"`,label:'Деңгейіңді анықта',note:'15 сұрақ'}
   :next?{action:'path-start',extra:`data-step="${esc(next.id)}"`,label:next.label,note:STEP_SIZE+' сұрақ'}
   :{action:'setup-full',extra:'',label:'Толық ҰБТ',note:'120 сұрақ'};
  pathJust='';
  return {rows,go:{...go,verb:first?'Бастау':'Жалғастыру'},unit,access,total:steps.length,passed:steps.filter(done).length};
}
// Unfinished work and a friend's challenge come before the next step.
function nextBlock({go},big=false){
  const resume=session&&!history.some(a=>a.id===session.id),answered=resume?session.questions.filter(q=>session.answers[q.id]?.length).length:0;
  return resume?`<section class="resume-card" aria-label="Аяқталмаған тест"><div class="grow"><h2>${modeName(session.mode)}</h2><p>${answered}/${session.questions.length} сұраққа жауап бердің</p></div>${button(session.activation==='pending'?'Бастауды аяқтау':'Жалғастыру',session.activation==='pending'?'activate-pending':'resume')}</section>`
   :quizSession?`<section class="quiz-resume-banner"><span>Аяқталмаған квиз. Уақыт жүріп жатыр</span>${button('Жалғастыру','quiz-open')}</section>`
   :fiveRound().friend!=null?fiveCard()
   :`<button type="button" class="btn wide path-cta ${big?'is-big':''}" data-action="${go.action}" ${go.extra}><strong>${go.verb}</strong><small>${esc(go.label)}, ${go.note.replace(' ','\u00a0')}</small>${big?`<i>${playMark}</i>`:''}</button>`;
}
function homeView(){
  const path=currentPath(),{rows,unit,total,passed,access}=path,streak=companion.streak(),again=planner.mistakeCount();
  const name=walletState?.profileName||walletState?.displayName;
  const tile=(symbol,title,note,action,noteClass='')=>`<button type="button" class="home-tile" data-action="${action}">${icon(symbol)}<strong>${title}</strong><small class="${noteClass}">${note}</small></button>`;
  return shell(`<header class="topbar home-top"><p class="home-brand">${rise.logo}TALAPKER</p>
    <div class="top-actions">${streak?`<button type="button" class="path-streak" data-action="companion-open" data-view="streak" aria-label="${streak} күн қатарынан">${icon('flame')}${streak}</button>`:''}${allButton()}</div>
    <h1 id="main-heading" tabindex="-1">Сәлем, ${esc(name||'талапкер')}!</h1></header>
   <div class="home-next">${nextBlock(path,true)}</div>
   <div class="home-tiles">
    ${tile('test','Толық ҰБТ',access,'setup-full','hero-access')}
    ${tile('bolt','Квиз','5 минут','quiz-open')}
    ${tile('layers','Тақырыптар','Пән бойынша','open-topic-road')}
    ${tile('refresh','Қателерім',again?again+' сұрақты қайтала':'Қате әзірге жоқ','setup-mistakes')}
   </div>
   <button type="button" class="home-road" data-action="nav" data-page="path">
    <strong>Менің жолым</strong><small>${unit+1}-бөлім · ${passed}/${total} қадам</small>${icon('chevron')}
    ${pathView.strip(rows)}</button>`,'Басты бет');
}
function pathPage(){
  const path=currentPath();
  return shell(`<p class="path-unit">${path.unit+1}-бөлім ${rise.bubbles(path.total,path.passed)}<span class="sr-only">${path.total} қадамның ${path.passed} өтілді</span></p>
   ${pathView.list(path.rows)}
   <div class="path-go">${nextBlock(path)}</div>`,'Менің жолым');
}
// Everything that is not the next step: reached from «Барлығы».
function moreView(){
  const full=history.filter(a=>a.mode==='full'),average=full.length?Math.round(full.reduce((n,a)=>n+a.score,0)/full.length):null;
  const last=history[0],plan=planner.home();
  const data=walletState?.uid?(gameHub?.uid===walletState.uid?gameHub:coinData?.uid===walletState.uid?coinData:null):null;
  const balance=data?.wallet?.balance;
  const target=selectedGoal(data?.prizes||[]);
  const prize=target&&prizeShelf([target]).find(p=>p.id===target.id);
  return shell(`
    ${rise.score({goal:plan.goal,full:plan.full,prior:plan.full&&previousMatching(plan.full)})}
    ${planner.card()}
    <div class="daily-links">${fiveCard()}</div>
    ${mySubjects()}
    ${studyHomeCard()}
    ${news.teaser()}
    ${rise.rewards(prize&&balance!=null?{prize,photo:prizePhoto(prize),progress:prizeProgress(balance,prize)}:{})}
    <div class="home-sections">
      ${homeSection('practice','book','Барлық жаттығу',`
        <section class="home-practice" aria-labelledby="practice-heading">
          <div class="section-title"><h2 id="practice-heading">Тегін жаттығулар</h2><span class="practice-free">Шектеусіз</span></div>
          <div class="practice-list" role="group" aria-label="Жаттығу түрлері">
            ${formatCard('check','Бірден тексеру','5 сұрақ · таймерсіз','drill-open','drill-card')}
            ${formatCard('book','Тақырыптар','Квиз және тест','open-topic-road','road-card')}
            ${formatCard('bolt','Жылдам тест','','setup-quick')}
            ${formatCard('layers','Пән бойынша','','setup-subject')}
            ${formatCard('target','Күндік тест','','setup-daily','daily-card')}
            ${formatCard('refresh','Қателерім','','setup-mistakes')}
          </div>
        </section>
      `)}
      ${homeSection('play','bolt','Жарыстар мен ойындар',`
        ${companion.world()}
        <section class="home-events" aria-label="Квиз жарыстары">${competitionCard()}${liveQuizCard()}</section>
        <div class="daily-links">${companion.travelCard()}
          <button class="travel-card rise-open" data-action="rise-logic">${icon('grid')}<span><b>Логика</b><small>Жарықты жеткіз</small></span>${icon('chevron')}</button>
        </div>
        ${companion.entry()}
      `)}
      ${homeSection('progress','grid','Токен, бонус, жазылым',`
        <button type="button" class="token-guide-link" data-action="nav" data-page="coins" data-coin-tab="earn">
          ${tokenMark}<span>Токенді қалай жинаймын?</span>${icon('chevron')}
        </button>
        ${homePlanPrompt()}
        ${gameHeader()}${gameQuests()}${goalView()}${companion.shortcut('roadmap','Деңгейлер жолы')}
        <section class="stat-row" aria-label="Сенің көрсеткіштерің"><div class="mini-stat"><strong>${history.length}</strong><small>аяқталған тест</small></div><div class="mini-stat"><strong>${average??'—'}</strong><small>орташа ҰБТ балы</small></div><div class="mini-stat"><strong>${last?Math.round(last.score/last.maximum*100)+'%':'—'}</strong><small>соңғы нәтиже</small></div></section>
        <button class="profile-selector" data-action="profiles" aria-label="Бейіндік пәндер"><span><small>Бейіндік пәндер</small><strong>${profiles.map(s=>esc(SUBJECTS[s])).join(' + ')}</strong></span><span class="profile-edit">${profileActionLabel()} ${icon('chevron')}</span></button>
        <div class="home-more-links">
          <button class="resources" data-action="nav" data-page="coins"><span>${icon('gift')} Токендер мен сыйлықтар</span>${icon('chevron')}</button>
          <button class="resources invite-banner" data-action="nav" data-page="invite">
            <span>${icon('share')}<span><small>Эксклюзивті ұсыныс</small><strong>${walletState?.referralPlus?.grantedAt?'Plus бонусың қосылды':`${REFERRAL_PLUS_FRIENDS} досқа — ${REFERRAL_PLUS_DAYS} күндік Plus`}</strong></span></span>${icon('chevron')}
          </button>
          <button class="resources" data-action="nav" data-page="payments"><span>${icon('layers')} Жазылым және тесттер</span>${icon('chevron')}</button>
          <button class="resources" data-action="nav" data-page="materials"><span>${icon('book')} Барлық сабақтар</span>${icon('chevron')}</button>
          ${bankSummary?`<button class="resources bank-summary" data-action="question-catalog"><span>${icon('test')} Сұрақтар қоры</span>${icon('chevron')}</button>`:''}
        </div>
      `)}
    </div>
    <p class="notice">Жаттығу сұрақтары. Ресми ҰБТ базасы емес.</p>`,'Басқа бөлімдер');
}
function formatCard(name,title,description,action,variant=''){return `<button class="${variant||'format-card'} practice-row" data-action="${action}"><span class="row-icon">${icon(name)}</span><span class="format-copy"><span class="row-title">${title}</span>${description?`<span class="row-detail">${description}</span>`:''}</span><span class="arrow">${icon('chevron')}</span></button>`;}

const profileLabel=pair=>pair.map(s=>esc(SUBJECTS[s])).join(' + ');
const profileActionLabel=()=>profileLocked(profileState.changedAt)?'Көру':'Өзгерту';
function appearanceSetting(){
 const now=companion.appearance;
 return `<fieldset class="appearance"><legend>Көрініс</legend><div>${[['light','Ашық'],['dark','Қараңғы'],['auto','Телефондағыдай']].map(([id,label])=>`<label><input type="radio" name="appearance" value="${id}" ${now===id?'checked':''}><span>${label}</span></label>`).join('')}</div>${now?'':`<p class="profile-note">Қазір «${esc(companion.paletteName)}» палитрасы тұр. Біреуін таңдасаң, бастапқы дизайн қосылады.</p>`}</fieldset>`;
}
function profileSetting(fromTest=false){
 return `<div class="row between"><div><small>Бейіндік пәндер</small><p><strong>${profileLabel(profiles)}</strong></p></div>
 ${button(profileActionLabel(),'profiles','secondary small',fromTest?'data-from-test="true"':'')}</div><p class="profile-note">${profileLockMessage()}</p>`;
}
function profileLockMessage(){
 return profileLocked(profileState.changedAt)?`Келесі өзгеріс ${nextProfileChange(profileState.changedAt)} күні Алматы уақытымен 00:00-де ашылады.`:'Комбинацияны айына бір рет өзгерте аласың.';
}
async function readProfile(connection,choice,confirm=false){
 const owner=connection?.currentUser()?.uid;
 if(owner){
  const state=await connection.profileSelection(guestProfile().id,choice,{confirm});
  if(connection.currentUser()?.uid!==owner)throw new Error('Аккаунт өзгерді. Қайта ашып көр.');
  applyProfile(state,owner);
 }else{
  let state=guestProfile();
  if(choice&&choice!==state.id&&!profileLocked(state.changedAt)){
   state={id:choice,changedAt:Date.now()};
   write('profileChoice',state);
  }
  applyProfile(state,'guest');
 }
}
async function profileConnection(){
 if(!walletState&&!cloudModule?.currentUser()&&!window.Telegram?.WebApp?.initData)return null;
 const connection=await cloud();
 if(!connection.currentUser())throw new Error('Telegram аккаунтыңмен қайта кір.');
 return connection;
}
function syncInitialProfile(){
 if(walletState?.telegram!==true||profileOwner!==walletState.uid||profileState.confirmed!==false||
    modal.open||$('#promo')||$('#profile-name-prompt')?.open||['family','exam','quiz','live','welcome'].includes(page)||startBusy)return;
 profilePicker(false,true);
}
function profilePicker(fromTest,firstVisit=false){
 const back=firstVisit?'':button('Қайту',fromTest?'setup-full':'close-modal','secondary');
 const locked=!firstVisit&&profileLocked(profileState.changedAt);
 const options=COMBINATIONS.map(pair=>`<option value="${profileId(pair)}" ${!firstVisit&&profileId(pair)===profileState.id?'selected':''}>${profileLabel(pair)}</option>`).join('');
 const intro=firstVisit?'ҰБТ-да тапсыратын екі бейіндік пәнді таңда. Дайындық жолы осы таңдауға сай құрылады.':profileLockMessage();
 openModal(`<h2 id="modal-title">${firstVisit?'Бейіндік пәндеріңді таңда':'Бейіндік пәндерің'}</h2><p>${intro}</p>
 <label class="field">Пәндер комбинациясы<select id="profile-select" ${locked?'disabled':''}>${firstVisit?'<option value="" selected disabled>Комбинацияны таңда</option>':''}${options}</select></label>
 <p id="profile-error" class="error" role="alert"></p><div class="dialog-actions">${back}${locked?'':button(firstVisit?'Жалғастыру':'Сақтау','save-profiles','',firstVisit?'data-initial-profile="true"':fromTest?'data-from-test="true"':'')}</div>`);
}
async function profilesModal(fromTest){
 openModal(`<h2 id="modal-title">Бейіндік пәндерің</h2><p id="profile-loading" role="status">Пәндер жүктелуде…</p>${button('Қайту',fromTest?'setup-full':'close-modal','secondary')}`);
 const loading=$('#profile-loading');
 try{
  await readProfile(await profileConnection());
  if(loading.isConnected&&modal.open)profilePicker(fromTest);
 }catch(error){
  if(loading.isConnected&&modal.open)loading.textContent=cloudModule?.errorMessage(error)||error.message;
 }
}
async function saveProfile(target){
 const choice=$('#profile-select')?.value;
 if(!profilePair(choice)){
  $('#profile-error').textContent='Екі пәннің комбинациясын таңда.';
  $('#profile-select')?.focus();
  return;
 }
 const fromTest=target.dataset.fromTest==='true',firstVisit=target.dataset.initialProfile==='true';
 target.disabled=true;
 try{
  await readProfile(await profileConnection(),choice,firstVisit);
  render();
  if(!target.isConnected||!modal.open)return;
  if(profileState.id!==choice&&!firstVisit){profilePicker(fromTest);return;}
  if(fromTest)setup('full');
  else closeModal();
  showToast('Пәндер сақталды');
 }catch(error){
  const note=$('#profile-error');
  if(target.isConnected&&note)note.textContent=cloudModule?.errorMessage(error)||error.message;
 }finally{if(target.isConnected)target.disabled=false;}
}
function topicRoadKey(){return 'topicRoad_'+(walletState?.uid||'guest');}
function topicRoadProgress(subject,topic,entries=read(topicRoadKey(),{})){return entries?.[subject+':'+topic]||{};}
function topicStageIndex(progress){return !progress.read?0:(progress.quiz??0)<60?1:(progress.test??0)<60?2:3;}
function saveTopicStage(subject,topic,stage,percent){
 const cache=read(topicRoadKey(),{})||{},key=subject+':'+topic;
 const previous=cache[key]||{};
 if(stage==='read')cache[key]={...previous,read:true};
 else cache[key]={...previous,[stage]:Math.max(0,previous[stage]||0,percent)};
 try{write(topicRoadKey(),cache);}catch{showToast('Кезең сақталмады','Құрылғы жадын тексеріп, қайта көр.');}
 planner.road(walletState?.uid||'guest',cache);
}
function roadUnit(){
 const key=topicRoadKey(),position=roadPosition?.key===key?roadPosition:read(key+'_position',null);
 const subject=isLearningSubject(position?.subject)?position.subject:learningSubjects()[0];
 const topics=UNT_SPECIFICATION[subject].topics,entries=read(key,{});
 const unit=topics.find(item=>item.id===position?.topic)||topics.find(item=>topicStageIndex(topicRoadProgress(subject,item.id,entries))<3)||topics.at(-1);
 return {subject,topics,unit,entries};
}
function selectRoadUnit(subject,topic=''){
 const key=topicRoadKey();
 roadPosition={key,subject,topic};
 try{write(key+'_position',{subject,topic});}catch{}
}
function openTopicRoad(subject,topic){
 if(subject&&isLearningSubject(subject))selectRoadUnit(subject,topic);
 if(modal.open)closeModal();
 go('topic-road');
 if(!materialCache)loadMaterials();
}
function topicStatus(progress){
 const stages=topicStageIndex(progress);
 return stages===3?'Аяқталды':stages>0?stages+' / 3 кезең':'Басталмады';
}
function openTopicPicker(){
 const {subject,topics,unit,entries}=roadUnit();
 openModal(`<div class="topic-picker">
  <div class="row between"><div><h2 id="modal-title" tabindex="-1">Тақырыптар</h2><p>${esc(SUBJECTS[subject])}</p></div>
   <button type="button" class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div>
  <label class="field">Тақырып іздеу<input id="topic-picker-search" type="search" placeholder="Атауы немесе нөмірі" autocomplete="off"></label>
  <div class="topic-picker-filters" role="group" aria-label="Тақырып күйі">
   ${[['all','Барлығы'],['remaining','Қалғаны'],['done','Аяқталды']].map(([id,label])=>button(label,'topic-filter','secondary small',`data-filter="${id}" aria-pressed="${id==='all'}"`)).join('')}
  </div>
  <p class="topic-picker-count" id="topic-picker-count" role="status">${topics.length} тақырып</p>
  <ol class="topic-picker-list" id="topic-picker-list" aria-label="Тақырыптар тізімі">${topics.map((item,index)=>{
   const progress=topicRoadProgress(subject,item.id,entries),done=topicStageIndex(progress)===3,current=item===unit;
   const number=item.number??index+1;
   return `<li data-done="${done}" data-search="${esc(number+' '+item.label)}">
    <button type="button" class="topic-picker-item" data-action="topic-pick" data-topic="${esc(item.id)}" ${current?'aria-current="true"':''}>
     <span class="topic-picker-number">${number}</span><span class="topic-picker-text"><strong>${esc(item.label)}</strong><small>${current?'Ашық тұр · ':''}${topicStatus(progress)}</small></span>
     <span class="topic-picker-mark">${icon(done?'check':current?'bolt':'chevron')}</span>
    </button></li>`;
  }).join('')}</ol>
  <p id="topic-picker-empty" class="topic-picker-empty" hidden>Тақырып табылмады.</p>
 </div>`);
 $('#modal-title')?.focus({preventScroll:true});
 const list=$('#topic-picker-list'),current=list.querySelector('[aria-current]');
 if(current&&current.parentElement.offsetTop+current.offsetHeight>list.clientHeight){
  list.scrollTop=Math.max(0,current.parentElement.offsetTop-8);
 }
}
function filterTopicPicker(){
 const list=$('#topic-picker-list');
 if(!list)return;
 const normalize=value=>value.normalize('NFKC').toLocaleLowerCase('kk-KZ');
 const terms=normalize($('#topic-picker-search').value).trim().split(/\s+/).filter(Boolean);
 const filter=modal.querySelector('[data-action="topic-filter"][aria-pressed="true"]').dataset.filter;
 let count=0;
 for(const row of list.children){
  const done=row.dataset.done==='true',name=normalize(row.dataset.search);
  row.hidden=(filter==='done'&&!done)||(filter==='remaining'&&done)||!terms.every(term=>name.includes(term));
  if(!row.hidden)count++;
 }
 list.scrollTop=0;
 $('#topic-picker-count').textContent=count+' тақырып';
 $('#topic-picker-empty').hidden=count!==0;
}
function showRoadTopic(topic){
 const {subject,topics}=roadUnit();
 if(!topics.some(item=>item.id===topic))return;
 selectRoadUnit(subject,topic);
 if(modal.open)closeModal();
 render();
 const heading=$('.topic-road-title');
 heading?.focus({preventScroll:true});
 heading?.scrollIntoView?.({block:'nearest'});
}
function topicRoadView(){
 const {subject,topics,unit,entries}=roadUnit(),progress=topicRoadProgress(subject,unit.id,entries);
 const active=topicStageIndex(progress);
 const passed=topics.filter(item=>topicStageIndex(topicRoadProgress(subject,item.id,entries))===3).length;
 const stage=(index,symbol,title,description,action,label,detail='')=>{
  const done=index<active,locked=index>active;
  return `<li class="topic-stage ${done?'is-done':locked?'is-locked':'is-current'}" ${index===active?'aria-current="step"':''}>
   <span class="topic-stage-node" aria-hidden="true">${icon(done?'check':locked?'lock':symbol)}</span>
   <div class="topic-stage-content"><h3>${index+1}. ${title}</h3><p>${description}</p>${detail}
    ${done&&index===0?'':button(locked?'Жабық':done?'Қайталау':label,action,done?'secondary small':'small',locked?'disabled':'')}
   </div></li>`;
 };
 const lesson=ARENA_STUDY_NOTES[ARENA_STUDY_TOPICS[unit.id]];
 const note=lesson?`<p class="topic-road-note">${esc(lesson)}</p>`:'';
 const review=lesson?(progress.read?`<details class="topic-road-recap"><summary>Конспектті ашу</summary>${note}</details>`:note)
  :assessmentPreparation([subject],{scope:unit.label});
 const score=(key,caption)=>typeof progress[key]==='number'?caption+' · Үздік нәтиже '+progress[key]+'%':caption;
 const position=topics.indexOf(unit),next=topics[position+1];
 const subjectGroup=(heading,ids)=>`<section class="topic-subject-group" aria-label="${heading}"><h2>${heading}</h2>
  <ul>${ids.map(id=>`<li><button type="button" class="topic-subject" data-action="topic-subject" data-subject="${id}" aria-pressed="${id===subject}">
   <span>${esc(SUBJECTS[id])}</span>${icon(id===subject?'check':'chevron')}
  </button></li>`).join('')}</ul></section>`;
 return shell(`<div class="topic-road-layout">
  <div class="topic-subjects card">
   ${subjectGroup('Міндетті пәндер',requiredLearningSubjects)}
   ${subjectGroup('Бейіндік пәндер',profiles)}
  </div>
  <div class="topic-road-content">
   <section class="topic-road-header card" aria-labelledby="topic-road-subject">
    <div class="topic-road-header-top">
     <h2 id="topic-road-subject" tabindex="-1">${esc(SUBJECTS[subject])}</h2>
     ${button(icon('grid')+' Тақырыптар','topic-picker','secondary small','aria-haspopup="dialog"')}
    </div>
    <div class="topic-feature ${active===3?'is-done':''}" data-topic="${esc(unit.id)}">
     <span class="topic-feature-icon" aria-hidden="true">${icon(active===3?'check':'book')}</span>
     <div><p>${unit.number??position+1}-тақырып · ${topicStatus(progress)}</p><h2 class="topic-road-title" tabindex="-1">${esc(unit.label)}</h2></div>
    </div>
    <div class="topic-road-progress"><div class="row between"><span>Аяқталған тақырыптар</span><strong>${passed} / ${topics.length}</strong></div>
     <progress max="${topics.length}" value="${passed}" aria-label="Аяқталған тақырыптар"></progress></div>
    <a class="text-link" href="${esc(UNT_SPECIFICATION[subject].source)}" target="_blank" rel="noopener noreferrer">ҰТО спецификациясы ↗</a>
   </section>
   <ol class="topic-road-stages" aria-label="Тақырып кезеңдері">
   ${stage(0,'book','Қайталау','Тақырыпты оқып, негізгі ойды еске түсір.','topic-read','Оқып шықтым',review)}
   ${stage(1,'bolt','Квиз',score('quiz','Осы тақырыптан кемінде 60% жина.'),'topic-quiz','Квизді бастау')}
   ${stage(2,'test','Тақырыптық тест',score('test','Тақырыпты аяқтау үшін 60% жина.'),'topic-test','Тестті бастау')}
   </ol>
   ${active===3&&next?button('Келесі тақырып '+icon('arrow'),'topic-next','','data-topic="'+esc(next.id)+'"'):''}
  </div>
 </div>`,'Тақырыптық оқу жолы');
}
function preparationLessons(subjects){
 if(!materialCache)return materialError
  ?`<p role="status">Материалдар жүктелмеді.</p>${button('Қайта жүктеу','study-retry','secondary small')}`
  :'<p role="status">Материалдар жүктелуде…</p>';
 return subjects.map(subject=>{
  const lessons=materialCache.filter(lesson=>lesson.subject===subject);
  if(!lessons.length)return '';
  return `<details class="prep-subject"><summary>${esc(SUBJECTS[subject])}</summary>${lessons.map(lesson=>`
   <article><h4>${esc(lesson.title)}</h4><ul>${lesson.notes.map(note=>`<li>${esc(note)}</li>`).join('')}</ul>
   ${/^https:\/\//.test(lesson.sourceUrl)?`<a href="${esc(lesson.sourceUrl)}" target="_blank" rel="noopener noreferrer">Дереккөзді ашу</a>`:''}</article>`).join('')}</details>`;
 }).join('')||'<p>Осы пәндер бойынша конспект әзірге қосылмаған.</p>';
}
function assessmentPreparation(subjects,{scope='',note='',expanded=false}={}){
 const selected=[...new Set(subjects)].filter(id=>Object.hasOwn(SUBJECTS,id));
 return `<details class="assessment-prep" ${expanded?'open':''}>
  <summary>${icon('book')} Тапсырма алдындағы қайталау</summary>
  ${scope?`<p class="prep-scope">${esc(scope)}</p>`:''}${note?`<p class="prep-note">${esc(note)}</p>`:''}
  <div class="prep-lessons" data-prep-subjects="${selected.join(',')}">${preparationLessons(selected)}</div>
 </details>`;
}
function refreshPreparation(){
 const lessons=modal.querySelector('[data-prep-subjects]');
 if(lessons)lessons.innerHTML=preparationLessons(lessons.dataset.prepSubjects.split(','));
}
function freeReview(mode){
 return ['library','lab','personal','daily','diagnostic','topic','mistakes'].includes(mode);
}

// Untimed practice uses the public bank and never starts a scored exam or a paid quiz.
let drill=null;
function chooseDrillSubject(subject){
 drill=null;
 const options=learningSubjects().map(id=>`<option value="${id}" ${id===subject?'selected':''}>${esc(SUBJECTS[id])}</option>`);
 openModal(`<h2 id="modal-title">Бірден тексеру</h2>
  <p>Әр жауаптан кейін түсіндірме шығады. Соңында қателескен сұрақтарыңды қайталай аласың.</p>
  <label class="field">Пәнді таңда<select id="drill-subject">${options.join('')}</select></label>
  <p class="profile-note">5 сұрақ · Таймерсіз · Токен есептелмейді</p>
  <div class="drill-error error" role="alert"></div>
  <div class="dialog-actions">${button('Жабу','close-modal','secondary')}${button('Бастау','drill-start')}</div>`);
}
// Opens the questions out of the pressed button, so it is clear where they came from and where closing leads.
function growFrom(origin){
 if(!origin||!modal.animate||window.matchMedia?.('(prefers-reduced-motion: reduce), (min-width: 801px)').matches)return;
 const radius=Math.min(origin.height/2,40);
 modal.animate([{clipPath:`inset(${Math.max(0,origin.top)}px ${window.innerWidth-origin.right}px ${Math.max(0,window.innerHeight-origin.bottom)}px ${origin.left}px round ${radius}px)`},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:380,easing:'cubic-bezier(.32,.72,0,1)'});
}
async function startDrill(target,round=null,stepId=''){
 const step=stepId?learningPath().steps.find(item=>item.id===stepId):null;
 if(stepId&&!step)return;
 const from=page,origin=step&&!modal.open?target.getBoundingClientRect():null;
 const subject=round?null:step?.subject||target.dataset.subject||$('#drill-subject')?.value;
 if(!round&&!isLearningSubject(subject))return;
 const owner=planner.owner();
 if(round){
  openModal(`<h2 id="modal-title">Күн сынағы</h2>
   <p class="drill-error" role="status">5 сұрақ жүктелуде…</p>
   <div class="dialog-actions">${button('Жабу','close-modal','secondary')}${button('Қайталау','five-start','','hidden')}</div>`);
  target=modal.querySelector('[data-action="five-start"]');
 }
 const errorBox=modal.querySelector('.drill-error');
 if(!round&&errorBox)errorBox.textContent='';
 target.disabled=true;target.setAttribute('aria-busy','true');
 const picker=$('#drill-subject');
 if(picker)picker.disabled=true;
 try{
  const bank=await loadBank(round?['history','mathLiteracy']:[subject]);
  if(origin?modal.open||page!==from:!modal.open||!target.isConnected)return;
  if(owner!==planner.owner()||(!round&&!isLearningSubject(subject)))return closeModal();
  let questions;
  if(round)questions=dailyFive(bank,round.day);
  else{
   const ids=step&&new Set(step.questions);
   const pool=bank.filter(q=>q.correctAnswers?.length===1&&!isMulti(q)&&q.options.length===4&&q.explanation&&(!ids||ids.has(q.id)));
   const recent=read('recentQuestionIds',[]);
   questions=buildPractice(pool,{count:5,recentIds:Array.isArray(recent)?recent:[]});
  }
  if(questions.length<(step?3:5))throw new Error('Бұл пәнде сұрақтар жеткіліксіз. Басқа пәнді таңда.');
  const previous=round&&fiveResults()[round.day];
  const finished=previous&&previous.every(id=>questions.some(q=>q.id===id));
  const missed=finished?questions.filter(q=>previous.includes(q.id)):[];
  if(!finished)rememberRecent(questions);
  drill={attemptId:round?'five-'+round.day:'drill-'+Date.now(),owner,subject,step,questions,picked:null,outcomes:[],index:finished?questions.length:0,missed,round,unsure:[]};
  if(finished&&round.friend!=null){
   fiveInvite=null;
   if(onHome())render();
  }
  renderDrill();
  growFrom(origin);
 }catch(error){
  if(step&&!errorBox)showToast('Сұрақтар ашылмады',error.message);
  else if(target.isConnected&&modal.open){
   errorBox.textContent=error.message;
   target.hidden=false;
  }
 }finally{
  target.disabled=false;target.removeAttribute('aria-busy');
  if(picker)picker.disabled=false;
 }
}
function fiveSummary(){
 const {round,missed,questions}=drill;
 const score=5-missed.length;
 const link=fiveLink(round.day,score,walletState?.uid);
 const text=`TALAPKER · Күн сынағы\nМенің нәтижем ${score}/5. Сен осы 5 сұрақтың қаншасына дұрыс жауап бересің?`;
 const comparison=round.friend==null?'':`<p>Досыңның нәтижесі ${round.friend}/5 · ${score===round.friend?'Тең түстіңдер':score>round.friend?'Сен алдасың':'Досың алда'}</p>`;
 const marks=questions.map(q=>missed.includes(q)?'<span class="miss">×</span>':'<span>✓</span>');
 return `<div class="five-summary">
  <div class="five-marks" aria-hidden="true">${marks.join('')}</div>
  ${comparison}
  ${button(icon('share')+' Досыңа осы 5 сұрақты жібер','training-share','','data-link="'+esc(link)+'" data-text="'+esc(text)+'"')}
 </div>`;
}
function stepResult(){
 const {step,questions,missed,retry}=drill,right=questions.length-missed.length;
 const marks=`<div class="five-marks" aria-hidden="true">${questions.map((q,i)=>`<span class="${missed.includes(q)?'miss':''}" style="--i:${i}">${missed.includes(q)?'×':'✓'}</span>`).join('')}</div>`;
 const {next,done}=learningPath(),passed=retry?done(step):right*100>=STEP_PASS*questions.length;
 const review=missed.length?button('Қателерді қайталау · '+missed.length,'drill-retry','secondary'):'';
 return `<section class="drill-result step-result">${marks}
  <h2 id="modal-title" tabindex="-1">${passed?'Қадам өтілді!':'Тағы бір рет көрейік'}</h2>
  <p>${right} / ${questions.length} дұрыс${passed||retry?'':'. Өту үшін кемінде '+Math.ceil(questions.length*STEP_PASS/100)+' керек'}</p>
  ${worldReceipt(drill.worldXP)}
  <div class="step-actions">${passed?(next?`<button type="button" class="btn wide path-cta" data-action="path-start" data-step="${esc(next.id)}"><strong>Келесі қадам</strong><small>${esc(next.label)}</small></button>`:'')
   :`<button type="button" class="btn wide" data-action="path-start" data-step="${esc(step.id)}">Қайта көру</button>`}
  ${review}${button(page==='path'?'Жолыма оралу':'Басты бетке оралу','close-modal','secondary')}</div>
  <div class="drill-error error" role="alert"></div></section>`;
}
function renderDrill(){
 const {questions,index,subject,missed,outcomes}=drill;
 const q=questions[index];
 modal.scrollTop=0;
 if(!q&&drill.step){
  openModal(stepResult(),true);
  $('#modal-title').focus({preventScroll:true});
  return;
 }
 if(!q){
  openModal(`<section class="drill-result">
   <span class="drill-label">${subject?esc(SUBJECTS[subject]):'Күн сынағы'}</span>
   <h2 id="modal-title">${questions.length-missed.length} / ${questions.length} дұрыс</h2>
   ${worldReceipt(drill.worldXP)}${drill.round?fiveSummary():''}
   ${drill.unsure.length?'<p>Ертең қайталауға '+drill.unsure.length+' сұрақ белгіленді.</p>':''}
   ${missed.length?button(`Қателерді қайталау · ${missed.length}`,'drill-retry',drill.round?'secondary':''):'<p>Барлық сұраққа дұрыс жауап бердің!</p>'}
   <div class="drill-error error" role="alert"></div>
   ${subject?button('Тағы 5 сұрақ','drill-start',missed.length?'secondary':'',`data-subject="${subject}"`):''}
   ${button(subject?'Пәнді ауыстыру':'Пән таңдап жаттығу','drill-open','secondary')}${button('Жабу','close-modal','secondary')}
  </section>`,true);
  modal.querySelector('button').focus();
  return;
 }
 openModal(`<section class="drill-question" data-id="${esc(q.id)}">
  <header class="drill-top"><button type="button" class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button>
   <div class="drill-dots" role="progressbar" aria-label="Жауап берілген сұрақтар" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="${index}">${questions.map((item,i)=>`<i class="${outcomes[i]===undefined?'':outcomes[i]?'right':'wrong'}"></i>`).join('')}</div></header>
  <span class="drill-label">${esc(SUBJECTS[q.subject])}</span>
  ${q.context?`<div class="question-context">${esc(q.context)}</div>`:''}
  <h2 id="modal-title" tabindex="-1">${esc(q.text)}</h2>
  ${q.code?`<pre class="code">${esc(q.code)}</pre>`:''}
  <div class="drill-options">${q.options.map((o,i)=>`<button class="drill-option" style="--i:${i}" data-action="drill-answer" data-option="${esc(o.id)}"><b>${esc(o.id)}</b><span>${esc(o.text)}</span></button>`).join('')}</div>
  <div class="drill-feedback" role="status"></div>
 </section>`,true);
 $('#modal-title').focus({preventScroll:true});
 modal.scrollTop=0;
}
function drillAction(action,target){
 if(!drill||drill.owner!==planner.owner()||(drill.subject&&!isLearningSubject(drill.subject)))return closeModal();
 const question=drill.questions[drill.index];
 if(action==='drill-retry'&&!question&&drill.missed.length){
  drill.round=null;
  drill.retry=true;drill.worldXP=0;
  drill.questions=drill.missed;
  drill.missed=[];drill.outcomes=[];
  drill.index=0;
  return renderDrill();
 }
 if(action==='drill-unsure'&&question&&drill.answered){
  const marked=drill.unsure.includes(question.id);
  drill.unsure=marked?drill.unsure.filter(id=>id!==question.id):[...drill.unsure,question.id];
  target.setAttribute('aria-pressed',String(!marked));
  target.textContent=marked?'Күмәнім бар · Ертең қайталау':'✓ Ертең қайталаймын';
  return;
 }
 if(action==='drill-next'&&drill.answered){
  drill.index++;
  drill.answered=false;
  if(drill.index===drill.questions.length){
   if(!drill.retry)drill.worldXP=companion.earn(drill.owner,'exam',drill.attemptId,drill.questions.length-drill.missed.length);
   planner.practice(drill.questions,drill.missed,drill.unsure);
   if(drill.step&&!drill.retry){
    const {subject,topic,id}=drill.step,before=learningPath();
    saveTopicStage(subject,topic,'step',Math.round((drill.questions.length-drill.missed.length)*100/drill.questions.length));
    if(!before.done(drill.step)&&learningPath().done(drill.step))pathJust=id;
   }
   if(!drill.retry)observeMetric('learner');
   if(drill.round){
    const results=fiveResults();
    results[drill.round.day]=drill.missed.map(q=>q.id);
    try{write('five1_'+drill.owner,results);}catch{showToast('Нәтиже осы құрылғыға сақталмады.');}
    fiveInvite=null;
   }
   if(onHome()&&!drill.step)render();
  }
  return renderDrill();
 }
 if(action!=='drill-answer'||drill.answered||!question)return;
 const selected=target.dataset.option;
 const correct=isCorrect(question,[selected]);
 drill.answered=true;
 if(!correct)drill.missed.push(question);
 drill.outcomes[drill.index]=correct;target.classList.add('is-picked');
 primeMatchAudio();
 matchCue(correct?'correct':'incorrect');
 for(const option of modal.querySelectorAll('.drill-option')){
  option.disabled=true;
  if(option.dataset.option===question.correctAnswers[0])option.classList.add('is-correct');
  else if(option===target)option.classList.add('is-incorrect');
 }
 const dots=modal.querySelector('.drill-dots');
 dots.setAttribute('aria-valuenow',drill.index+1);dots.children[drill.index].className=correct?'right':'wrong';
 const feedback=modal.querySelector('.drill-feedback');
 const next=drill.index+1===drill.questions.length?'Нәтижені көру':'Келесі сұрақ';
 feedback.classList.add(correct?'is-right':'is-wrong');
 feedback.innerHTML=`<strong>${correct?'Дұрыс!':`Дұрысы: ${esc(question.correctAnswers[0])}`}</strong>
  <p>${esc(question.explanation)}</p>
  ${button(next,'drill-next')}
  ${correct?button('Күмәнім бар · Ертең қайталау','drill-unsure','secondary small','aria-pressed="false"'):''}`;
 feedback.querySelector('[data-action="drill-next"]').focus({preventScroll:true});
 feedback.scrollIntoView?.({block:'nearest'});
}
function setup(mode,subject='',topic='',road=false){
  if(session?.activation==='pending'){pendingStartModal();return;}
  if(session && !history.some(a=>a.id===session.id)){openModal(`<h2 id="modal-title">Аяқталмаған тест бар</h2><p>Жауаптарың сақталған. Алдымен сол тестті аяқта немесе одан бас тарт.</p><div class="dialog-actions">${button('Бас тарту','discard-active','secondary')}${button('Жалғастыру','resume')}</div>`);return;}
  if(mode==='mistakes'&&!planner.hasMistakes()){showToast('Қате сұрақтар әзірге жоқ','Жаңа тест аяқтағаннан кейін қателерің осы жерде жиналады.');return;}
  const targetUnit=mode==='topic'?UNT_SPECIFICATION[subject]?.topics.find(unit=>unit.id===topic):null;
  const selected=isLearningSubject(subject)?subject:learningSubjects()[0];
  const prepSubjects=mode==='focus'?proFocus().map(row=>row.subject):['subject','topic','lab','library'].includes(mode)?[selected]:['history','reading','mathLiteracy',...profiles];
  const preparation=mode==='mistakes'?'':assessmentPreparation(prepSubjects,{
   scope:targetUnit?.label,note:ARENA_STUDY_NOTES[ARENA_STUDY_TOPICS[topic]],expanded:mode==='topic'||mode==='subject'
  });
  openModal(`<h2 id="modal-title">${modeName(mode)}</h2><div class="preflight"><span class="tiny-icon">${icon(mode==='full'?'test':'bolt')}</span><div><h3>${mode==='diagnostic'?'5 пәннен 3 сұрақтан · тегін':mode==='full'?'Өзіңді ҰБТ жағдайында сына':mode==='topic'?esc(targetUnit?.label||TOPICS[topic]||'Тақырыптық жаттығу'):mode==='focus'?'Әлсіз тақырыптарыңды бекіт':'Бүгінгі шағын қадамың'}</h3><p>${mode==='diagnostic'?'Жеке жоспар құру үшін 15 сұраққа түгел жауап бер. Бұл нәтиже ҰБТ балына айналдырылмайды. ':''}Жауаптарың сақталады. ${freeReview(mode)?'Соңында қате кеткен сұрақтардың дұрыс жауабы мен түсіндірмесін тегін көресің.':'Соңында балың мен әлсіз тақырыптарыңды көресің. Жауаптарды бірден талдау үшін Plus немесе Pro қажет.'}</p></div></div>${mode==='full'?`${profileSetting(true)}`:''}${['subject','lab','library'].includes(mode)?`<label class="field">Пәнді таңда<select id="setup-subject">${learningSubjects().map(s=>`<option value="${s}" ${selected===s?'selected':''}>${esc(SUBJECTS[s])}</option>`).join('')}</select></label>${button('Тақырыптық оқу жолы','spec-topics','secondary')}`:''}${preparation}${walletState&&(mode==='full'||mode==='subject')?`<p class="profile-note">Токен есептелетін нұсқа бөлек ашылады. Дайындық материалын қарап, содан кейін тестті баста.</p>`:''}<div class="preflight-metrics"><div><strong>${mode==='full'?120:mode==='diagnostic'?15:Math.min(10,targetUnit?.practiceIds.length??10)}</strong><small>${!targetUnit&&(mode==='topic'||mode==='mistakes')?'сұраққа дейін':'сұрақ'}</small></div><div><strong>${mode==='full'?240:20}</strong><small>минут</small></div><div><strong>${mode==='full'?140:'✓'}</strong><small>${mode==='full'?'ең көп балл':freeReview(mode)?'қатені талдау':'тақырыптар'}</small></div></div>${mode==='full'?'<p class="profile-note">Күшейтілген нұсқа: 12 жеңіл, 48 орташа, 60 күрделі сұрақ. Бұл — дайындыққа арналған үлес; ресми ҰБТ-ның қиындық үлесінен өзгеше. Көпжауапты тапсырмада ішінара дұрыс жауапқа 1 балл берілуі мүмкін.</p>':''}<p>${mode==='full'?(walletState?`${activePlan()?`Жазылым: бүгін <b>${availableFullTests()} / ${dailyPlanLimit()}</b> толық тест қалды. Лимит 00:00-де жаңарады. Басталған тест есептеледі; пакет тесттері сақталады.`:`Қолжетімді толық тест: <b>${walletState.credits.length}</b>. Дос шақырсаң +20 токен жинайсың.`}`:read('guestUsed',false)?'Қонақ тесті қолданылған. Telegram-нан кіріп, 1 тегін тест ал немесе дос шақыр.':'Бірінші толық тест — тегін. Telegram-нан кіріп, дос шақыру арқылы қосымша тесттер ал.'):'Қысқа тесттер тегін. Толық тест лимиті жұмсалмайды.'}</p><p id="start-error" class="error" role="alert"></p><div class="dialog-actions">${button('Кейінірек','close-modal','secondary')}${button(`Тестті бастау ${icon('arrow')}`,'start','','data-mode="'+mode+'" data-subject="'+esc(subject)+'" data-topic="'+esc(topic)+'"'+(mode==='full'?' data-profile="'+profileState.id+'"':'')+(road?' data-topic-road="true"':''))}</div>`);
  if(mode==='full'&&!activePlan())modal.querySelector('#start-error').insertAdjacentHTML('beforebegin',homePlanPrompt());
  if(walletState&&(mode==='full'||mode==='subject')){
   const actions=modal.querySelector('.dialog-actions');
   actions.insertAdjacentHTML('beforeend',button('Токенге тапсыру','start-reward','',`data-mode="${mode}" data-profile="${profileState.id}"`));
  }
  if(preparation&&!materialCache)loadMaterials();
}
// Only existing rooms and daily assignments can request retired question IDs.
async function assignedQuestions(bank,ids){
 const byId=new Map(bank.map(q=>[q.id,q]));
 const missing=new Set(ids.filter(id=>!byId.has(id)));
 const subjects=new Set(bank.map(q=>q.subject));
 const retired=new Set([...missing].map(id=>id.split('_v3_')[0]).filter(s=>subjects.has(s)));
 for(const subject of retired){
  const response=await fetch(`legacy-training/${subject}.json?v=1`);
  if(!response.ok)continue;
  for(const q of await response.json()){
   if(missing.has(q.id)&&q.subject===subject)byId.set(q.id,q);
  }
 }
 return ids.map(id=>byId.get(id));
}
async function loadBank(subjects){return (await Promise.all(subjects.map(async s=>{if(!bankCache.has(s))bankCache.set(s,fetch(`data/${s}.json?v=40`).then(r=>{if(!r.ok)throw new Error('Сұрақтар жүктелмеді. Интернетті тексеріңіз.');return r.json();}).catch(e=>{bankCache.delete(s);throw e;}));return bankCache.get(s);}))).flat();}
async function startTest(mode,subject='',topic='',reward=false){
 if(startBusy)return;startBusy=true;
 const operation=startOperation={phase:'loading',cancelled:false};
 const trigger=$(reward?'[data-action="start-reward"]':'[data-action="start"]'),label=trigger?.textContent;
 if(trigger){trigger.disabled=true;trigger.textContent='Сұрақтар жүктелуде…';}
 try{
  let connection=null,owner='guest';
  if(['library','lab'].includes(mode)&&!city.has(mode))throw Error('Ғимаратты алдымен қалада аш.');
  if(mode==='full'||reward||mode==='library'){
   try{connection=await cloud();}catch(error){if(reward||window.Telegram?.WebApp?.initData)throw error;}
   if(operation.cancelled||!modal.open)return;
   owner=connection?.currentUser()?.uid||'guest';
   if(reward&&owner==='guest')throw new Error('Токен үшін Telegram арқылы кір.');
   if(mode==='full')await readProfile(connection);
   if(operation.cancelled||!modal.open)return;
   if(mode==='full'&&trigger?.dataset.profile&&trigger.dataset.profile!==profileState.id){
    setup('full');
    $('#start-error').textContent='Пәндер комбинациясы жаңарды. Тестті осы пәндермен бастай аласың.';
    return;
   }
  }
  const selectedProfiles=profiles;
  if(['subject','library','lab'].includes(mode))subject=$('#setup-subject').value;
  if(subject&&!isLearningSubject(subject))throw new Error('Таңдаған пәндеріңнің бірін аш.');
  if(mode==='focus'){
   await refreshWallet();
   if(!hasPro())throw new Error('Жеке жаттығу үшін белсенді Pro жазылымы керек.');
  }
  const focus=mode==='focus'?proFocus():[];
  if(mode==='focus'&&!focus.length)throw new Error('Жеке жаттығу құру үшін алдымен тест тапсырып көр.');
  const wanted=focus.length?[...new Set(focus.map(row=>row.subject))]:subject?[subject]:['history','reading','mathLiteracy',...selectedProfiles],storedRecent=read('recentQuestionIds',[]),recentIds=Array.isArray(storedRecent)?storedRecent:[];let questions;
  const id=crypto.randomUUID(),rewardSelection=mode==='full'?selectedProfiles.join(','):subject;
  let form=null;
  if(reward){
   form=await (await import('./assessments.js')).rewardForm({id,mode,rewardSelection,activationOwner:owner});
   if(operation.cancelled||!modal.open)return;
   questions=form.questions;
  }else if(mode==='mistakes'){
   const bank=await loadBank(wanted);
   if(operation.cancelled||!modal.open)return;
   questions=planner.questions(bank);
  }
  else{
   const bank=await loadBank(wanted);if(operation.cancelled||!modal.open)return;
   if(mode==='diagnostic')questions=diagnostic(bank,wanted,recentIds);
   else if(mode==='full')questions=buildFullExam(bank,selectedProfiles,Math.random,{recentIds:Array.isArray(recentIds)?recentIds:[]});
   else if(mode==='focus'){
    const available=bank.filter(q=>!q.contextId&&q.type!=='contextSingle'&&q.type!=='contextMultiple');
    questions=focus.flatMap((row,index)=>buildPractice(available.filter(q=>!q.mixedTopics&&q.subject===row.subject&&q.topic===row.topic),{
     count:Math.floor(10/focus.length)+(index<10%focus.length?1:0),recentIds
    }));
    const picked=new Set(questions.map(q=>q.id));
    if(questions.length<10)questions.push(...buildPractice(available.filter(q=>!picked.has(q.id)),{count:10-questions.length,recentIds}));
    questions=shuffle(questions);
   }
   else if(subject){
    const unit=mode==='topic'?UNT_SPECIFICATION[subject].topics.find(row=>row.id===topic):null;
    if(['lab','library'].includes(mode)){
     questions=city.questions(bank,mode,recentIds);
    }else if(unit){
     const ids=new Set(unit.practiceIds);
     questions=buildPractice(bank.filter(q=>ids.has(q.id)).map(q=>({...q,topic:unit.id})),{recentIds});
    }else questions=buildPractice(bank.filter(q=>(!topic||!q.mixedTopics&&q.topic===topic)&&q.type!=='contextSingle'),{recentIds});
   }
   else{let random=Math.random;if(mode==='daily'){let seed=Number(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replace(/\D/g,''));random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}questions=buildPractice(bank.filter(q=>q.type!=='contextSingle'),{random,recentIds});}
  }
  if(!questions.length)throw new Error('Бұл тақырыпта сұрақ жоқ. Басқа пәнді таңдаңыз.');
  if(mode==='full'){
   if((connection?.currentUser()?.uid||'guest')!==owner)throw new Error('Аккаунт өзгерді. Тестті қайта аш.');
   if(owner==='guest'&&read('guestUsed',false)){closeModal();go('profile');throw new Error('Қонақ тесті қолданылған. Telegram-нан кіріп, алғашқы тегін тестіңізді алыңыз.');}
   if(owner!=='guest'){const state=await connection.wallet();if(operation.cancelled||!modal.open)return;walletState=state;if(!availableFullTests(state)){closeModal();if(activePlan(state)){go('home');throw new Error('Бүгінгі '+dailyPlanLimit(state)+' тест қолданылды. Лимит Алматы уақытымен 00:00-де жаңарады.');}go('payments');await loadPayments();render();throw new Error('Толық тесттер аяқталды. Жазылым немесе тест пакетін алыңыз.');}}
  }
  if(operation.cancelled||!modal.open)return;
  const stored=read('active',null);if(resumableExam(stored)&&!history.some(a=>a.id===stored.id)&&stored.id!==session?.id)throw new Error('Басқа терезеде тест басталған. Бетті жаңартып, сол тестті жалғастырыңыз.');
  const now=Date.now(),candidate={id,mode,localOwner:planner.owner(),...(reward?{reward:true,rewardSelection}:{}),...(trigger?.dataset.topicRoad==='true'?{studyTopic:{subject,id:topic,owner:walletState?.uid||'guest'}}:{}),scoringVersion:2,contentVersion:3,difficultyProfile:mode==='diagnostic'?'balanced':'intensive',questions,answers:{},flagged:[],contextOpen:{},index:0,startedAt:now,endsAt:now+(mode==='full'?240:20)*60000,motivatedHour:0,motivatedSubjects:[],warnings:[],activation:mode==='full'||reward||mode==='library'?'pending':'ready',activationOwner:owner};
  // Persist the entire recoverable payload before consuming any credit.
  persistActive(candidate);session=candidate;operation.phase='activating';
  if(candidate.activation==='pending'){openModal('<h2 id="modal-title">Тест дайындалды</h2><p>Сұрақтар сақталды. Қолжетімділік тексерілуде…</p>');await activatePendingSession(connection,form);}
  else{observeMetric('test_start_'+mode,candidate.id);rememberRecent(questions);closeModal();go('exam');}
 }catch(error){const message=cloudModule?.errorMessage(error)||error.message;if(session?.activation==='pending')pendingStartModal(message);else if($('#start-error')&&modal.open)$('#start-error').textContent=message;else showToast('',message);}
 finally{if(startOperation===operation)startOperation=null;startBusy=false;if(trigger?.isConnected){trigger.disabled=false;trigger.textContent=label;}}
}
function examView(){
  if(!session||session.activation==='pending'){page='home';return homeView();}
  const q=session.questions[session.index],selected=session.answers[q.id]||[],subjects=[...new Set(session.questions.map(q=>q.subject))],local=session.questions.filter(x=>x.subject===q.subject),localIndex=local.findIndex(x=>x.id===q.id),answered=Object.values(session.answers).filter(a=>a.length).length;
  return `<main class="exam-shell"><header class="exam-top"><div class="row"><button class="icon-btn" data-action="leave-exam" aria-label="Тесттен шығу">${icon('back')}</button><span class="exam-title">${modeName(session.mode)}</span></div><a class="brand" href="/" data-action="leave-exam">${rise.logo}TALAPKER</a><div class="row"><span class="timer" id="timer">${icon('clock')}<span id="clock-value">${formatTime((session.endsAt-Date.now())/1000)}</span></span>${button('Аяқтау','finish','secondary small')}</div></header><div class="exam-progress" role="progressbar" aria-label="Жауап берілген сұрақтар" aria-valuenow="${answered}" aria-valuemin="0" aria-valuemax="${session.questions.length}"><span style="width:${answered/session.questions.length*100}%"></span></div><div class="exam-overview">${matchMode(session.mode)?matchSoundButton():''}<span><b>${answered}</b> / ${session.questions.length} жауап берілді</span><button class="btn secondary small" data-action="question-map">${icon('grid')} Сұрақтар ${icon('chevron')}</button></div><div class="exam-layout"><section><div class="card question-card" ${matchMode(session.mode)?'data-round-scene="match-'+session.index+'"':''}><div class="question-meta"><div class="pill-line"><span class="question-position">${esc(SUBJECTS[q.subject])}<small>Сұрақ ${session.index+1} / ${session.questions.length}</small></span><span class="chip">${({easy:'Базалық',medium:'Орташа',hard:'Күрделі'})[q.difficulty]||'Жаттығу'}</span></div><button class="icon-btn" data-action="flag" aria-label="Сұрақты белгілеу" aria-pressed="${session.flagged.includes(q.id)}" style="${session.flagged.includes(q.id)?'color:var(--peach-ink);background:var(--peach)':''}">${icon('flag')}</button></div>${q.context?`<details class="shared-context" data-context-key="${esc(q.contextId||q.id)}" ${session?.contextOpen?.[q.contextId||q.id]===false?'':'open'}><summary>${q.contextId?'Ортақ мәтін · '+(q.contextPosition+1)+'/'+q.contextSize:'Мәтін'}<span>Оқу / жинау</span></summary><div class="question-context">${esc(q.context)}</div></details>`:''}<h1 class="question-text" id="main-heading" tabindex="-1">${esc(q.text.replace(/^№\d+\.\s*/,''))}</h1>${q.code?`<pre class="code">${esc(q.code)}</pre>`:''}${isMulti(q)?`<p class="multi-hint">${icon('check')} ${q.type==='matching'?'Екі дұрыс сәйкестікті таңдаңыз.':'Бір немесе бірнеше дұрыс жауапты таңдаңыз (үштен аспайды).'}</p>`:''}<div class="options" role="group" aria-label="Жауап нұсқалары">${q.options.map(o=>`<button class="option ${selected.includes(o.id)?'selected':''}" data-action="answer" data-option="${esc(o.id)}" aria-pressed="${selected.includes(o.id)}"><span class="letter">${esc(o.id)}</span><span class="option-text">${esc(o.text)}</span>${selected.includes(o.id)?`<span class="check">${icon('check')}</span>`:''}</button>`).join('')}</div></div><div class="exam-controls">${button(`${icon('back')} Алдыңғы`,'previous','secondary',session.index===0?'disabled':'')}${button(session.index===session.questions.length-1?`Нәтижені көру ${icon('check')}`:`Келесі сұрақ ${icon('arrow')}`,session.index===session.questions.length-1?'finish':'next')}</div></section><aside class="card question-nav"><div class="subject-tabs">${subjects.map(s=>`<button class="subject-tab ${s===q.subject?'active':''}" data-action="jump-subject" data-subject="${s}"><span>${SUBJECTS[s]}</span><span>${session.questions.filter(x=>x.subject===s&&session.answers[x.id]?.length).length}/${session.questions.filter(x=>x.subject===s).length}</span></button>`).join('')}</div><div class="question-grid">${local.map((x,i)=>`<button class="question-number ${session.answers[x.id]?.length?'answered':''} ${x.id===q.id?'current':''} ${session.flagged.includes(x.id)?'flagged':''}" data-action="jump" data-index="${session.questions.indexOf(x)}" aria-label="${i+1}-сұрақ${session.answers[x.id]?.length?', жауап берілген':''}" ${x.id===q.id?'aria-current="step"':''}>${i+1}</button>`).join('')}</div><p class="exam-help">${localIndex+1} / ${local.length} · ${SUBJECTS[q.subject]}<br>Жасыл — жауап берілген<br>Лайм — ағымдағы сұрақ<br>Жауаптарың автоматты сақталады.</p></aside></div></main>`;
}
function navigateQuestion(index){
  if(!session||index<0||index>=session.questions.length)return;
  const previous=session.questions[session.index].subject,next=session.questions[index].subject;
  if(subjectCompleted(session,previous,next)){session.motivatedSubjects.push(previous);if(read('motivations',true))showToast(`${SUBJECTS[previous]} аяқталды!`,'Бір белестен өттің. Иығыңды босатып, келесі пәнге сеніммен кіріс.',true);}
  session.index=index;saveSession();render();window.scrollTo({top:0,behavior:'instant'});$('#main-heading')?.focus({preventScroll:true});
}
function questionMap(filter='all'){
  if(!session)return;
  const subjects=[...new Set(session.questions.map(q=>q.subject))],unanswered=session.questions.filter(q=>!session.answers[q.id]?.length).length,flagged=session.flagged.length;
  openModal(`<div class="row between"><h2 id="modal-title">Сұрақтарға өту</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div><p>Жауапсыз: ${unanswered} · Белгіленген: ${flagged}</p><div class="map-filters" aria-label="Сұрақтарды сүзу">${[['all','Барлығы'],['unanswered','Жауапсыз'],['flagged','Белгіленген']].map(([key,label])=>`<button class="btn small ${filter===key?'':'secondary'}" data-action="map-filter" data-filter="${key}" aria-pressed="${filter===key}">${label}</button>`).join('')}</div><div class="map-sections">${subjects.map(subject=>{const questions=session.questions.map((q,index)=>({q,index})).filter(({q})=>q.subject===subject&&(filter==='all'||filter==='unanswered'&&!session.answers[q.id]?.length||filter==='flagged'&&session.flagged.includes(q.id)));return questions.length?`<section class="map-section"><h3>${esc(SUBJECTS[subject])}</h3><div class="question-grid">${questions.map(({q,index})=>`<button class="question-number ${session.answers[q.id]?.length?'answered':''} ${session.index===index?'current':''} ${session.flagged.includes(q.id)?'flagged':''}" data-action="map-jump" data-index="${index}" aria-label="${index+1}-сұрақ${session.answers[q.id]?.length?', жауап берілген':', жауапсыз'}${session.flagged.includes(q.id)?', белгіленген':''}" ${session.index===index?'aria-current="step"':''}>${index+1}${session.flagged.includes(q.id)?'<span aria-hidden="true">•</span>':''}</button>`).join('')}</div></section>`:'';}).join('')||'<p class="map-empty">Бұл сүзгіге сәйкес сұрақ жоқ.</p>'}</div><p class="map-legend"><span>✓ Жасыл — жауап берілген</span><span>Лайм — ағымдағы сұрақ</span><span>• Жиек — белгіленген</span></p>`);
}
function updateClock(){
  if(!session)return;
  const left=Math.max(0,(session.endsAt-Date.now())/1000);const el=$('#clock-value');if(el)el.textContent=formatTime(left);$('#timer')?.classList.toggle('urgent',left<600);
}
function tick(){
 if($('.five-card')&&!modal.open&&Number($('.five-card')?.dataset.day)!==fiveRound().day)render();
 if(page==='result'&&!freeReview(result?.mode)&&$('.review-unlocked')&&!hasReview())render();
  if(!session||session.activation==='pending'||history.some(a=>a.id===session.id))return;
  const now=Date.now();
  if(now>=session.endsAt){if(!finishErrorShown)finishTest(true);return;}
  if(page!=='exam')return;updateClock();
  const hour=motivationDue(session,now);
  const minute=Math.ceil((session.endsAt-now)/60000);
  if(hour && read('motivations',true)){session.motivatedHour=hour;if([60,30,10,5,1].includes(minute)&&!session.warnings.includes(minute))session.warnings.push(minute);saveSession();const messages=['Бір сағаттық еңбегің бар. Көзіңді сәл демалдырып, өз ырғағыңмен жалғастыр.','Жақсы қарқын! Күрделі сұраққа кейін оралуға болады. Сенің еңбегің маңызды.','Соңғы бөлікке жақындадың. Әр сұрақты мұқият оқы, өзіңе сен.'];showToast('Сен алға жылжып келесің',messages[Math.min(hour-1,2)]+` Қалған уақыт: ${formatTime((session.endsAt-now)/1000)}.`,true);}
  if([60,30,10,5,1].includes(minute)&&!session.warnings.includes(minute)){session.warnings.push(minute);saveSession();showToast('Уақытты бақыла',`${minute} минут қалды. Жауапсыз сұрақтарды тексеріп үлгер.`);}
}
function finishPrompt(){if(!session)return;const count=session.questions.filter(q=>!session.answers[q.id]?.length).length;if(session.mode==='diagnostic'&&count){openModal('<h2 id="modal-title">Диагностиканы аяқта</h2><p>Тағы '+count+' сұраққа жауап бер.</p>'+button('Жауапсыз сұрақтарға өту','review-unanswered'));return;}if(session.mode==='personal'&&count){openModal('<h2 id="modal-title">Бес сұрақты түгел аяқта</h2><p>Марафонға күн қосылуы үшін әр сұраққа жауап бер. '+count+' сұрақ қалды.</p>'+button('Жауапсыз сұрақтарға өту','review-unanswered'));return;}openModal(`<h2 id="modal-title">Тестті аяқтаймыз ба?</h2><p>${count?`${count} сұрақ жауапсыз қалды. Оларға қайта оралуға болады.`:'Барлық сұраққа жауап бердің. Енді әлсіз тақырыптарыңды талдаймыз.'}</p><div class="dialog-actions">${count?button('Жауапсыз сұрақтар','review-unanswered','secondary'):button('Қайта оралу','close-modal','secondary')}${button('Нәтижені көру','confirm-finish')}</div>`);}
async function finishTest(auto=false){
 if(!session||session.activation==='pending'||finishBusy)return;finishBusy=true;
 try{
  const startedAsGuest=session.mode==='full'&&session.activationOwner==='guest';
  let rewardGrade;
  if(session.reward){
   if(Date.now()-session.startedAt<(session.mode==='full'?120000:25000)){
    showToast('Тестті жалғастыр','Сұрақтарды асықпай қарап, жауаптарыңды тексер.');
    return;
   }
   if(!session.rewardLocked){session.rewardLocked=true;saveSession();}
   rewardGrade=await (await import('./assessments.js')).finishRewardSession(session);
  }
  const scored=rewardGrade?{...rewardGrade,questions:[],answers:{}}:{...scoreSession(session),
   ...(session.trainingId?{trainingId:session.trainingId,trainingOwner:session.trainingOwner,focus:session.focus,trainingVerified:false}:{})};
  scored.localOwner=session.localOwner||session.trainingOwner||session.activationOwner||planner.owner();
  if(session.studyTopic)scored.studyTopic=session.studyTopic;
  const saved=saveHistory([scored,...history.filter(a=>a.id!==scored.id)]);
  if(scored.correct+scored.incorrect>0){
   const kind=({duel:'duel',assignment:'group'})[scored.mode]||'exam';
   scored.worldXP=companion.earn(scored.localOwner,kind,scored.id,scored.correct);
  }
  if(scored.studyTopic&&(walletState?.uid||'guest')===scored.studyTopic.owner){
   saveTopicStage(scored.studyTopic.subject,scored.studyTopic.id,'test',Math.round(100*scored.score/scored.maximum));
  }
  if(scored.reward&&scored.localOwner===planner.owner())void city.record(scored);
  history=saved;scored.awards=planner.record({...scored,flagged:session.flagged});result=scored;if(matchMode(scored.mode))matchCue('finish');session=null;try{localStorage.removeItem('talapker_active');}catch{}finishErrorShown=false;
  closeModal();page='result';reviewVerified=false;render();refreshWallet().then(()=>{if(page==='result'&&result?.id===scored.id){render();if(hasReview()&&!startedAsGuest)observeMetric('review_open',scored.id);}});window.scrollTo(0,0);if(scored.trainingId)syncTrainingResult(scored);else if(!startedAsGuest)observeTestResult(scored);if(scored.earnedCoins)observeMetric('coins_exam',scored.id,scored.earnedCoins);if(auto)showToast('Тест уақыты аяқталды','Жауаптарың сақталып, нәтиже есептелді.');
 }catch(error){finishErrorShown=true;showToast('Нәтижені сақтау мүмкін болмады',session?.reward?error.message:'Тест пен жауаптарың сақталған. Бос орын ашып, «Аяқтау» батырмасын қайта басыңыз.');}
 finally{finishBusy=false;}
}
function bars(subjects){return subjects.map(s=>`<div class="bar-row"><div class="bar-label"><span>${SUBJECTS[s.subject]}</span><span>${s.score} / ${s.maximum}</span></div><div class="bar"><span style="width:${s.percent}%"></span></div></div>`).join('');}
function weakList(topics){return topics.filter(topic=>isLearningSubject(topic.subject)).map((t,i)=>`<div class="weak-row"><span class="weak-rank">${i+1}</span><div class="grow"><h3>${esc(t.label)}</h3><small>${SUBJECTS[t.subject]} · ${t.correct}/${t.total} дұрыс${t.total<3?' · дерек аз':''}</small></div><span class="weak-value">${t.percent}%</span><button class="btn soft small" data-action="topic-practice" data-subject="${t.subject}" data-topic="${esc(t.topic)}">Бекіту ${icon('arrow')}</button></div>`).join('');}
function awardReceipt(items){
 if(!Array.isArray(items)||!items.length)return '';
 return `<button class="album-award" data-action="album-open" data-tab="${items[0].includes(' · ')?'cards':'titles'}">
  ${icon('spark')}<span>Жаңа жетістік<b>${items.map(esc).join('<br>')}</b></span>${icon('chevron')}</button>`;
}
function cityReceipt(a){
 if(!walletState?.telegram)return '';
 const gains=cityAwards.get(a);
 if(gains)return `<button class="album-award" data-action="city-open">${icon('spark')}<span>Талапкер қаласы<b>${gains.map(esc).join('<br>')}</b></span>${icon('chevron')}</button>`;
 if(!(a.reward&&a.earnedCoins>0||a.mode==='personal'&&a.trainingVerified||a.slot===1&&!a.guest&&!a.competition&&!a.bonus&&a.score>0))return '';
 return `<button class="text-link city-receipt" data-action="city-open">Қаладағы прогресті көру ${icon('arrow')}</button>`;
}
function worldReceipt(xp){
 return Number.isSafeInteger(xp)&&xp>0?`<button class="world-receipt" data-action="world-return">+${xp} XP <span>Әлем картасы →</span></button>`:'';
}
function resultView(){
  const a=result||history[0];if(!a){page='stats';return statsView();}
  const percent=Math.round(a.score/a.maximum*100),weak=(a.topics||[]).filter(t=>t.percent<70).slice(0,5),mistakes=(a.questions||[]).filter(q=>!isCorrect(q,a.answers[q.id]));
  return shell(`${worldReceipt(a.worldXP)}${cityReceipt(a)}${awardReceipt(a.awards)}${a.studyTopic?button('Тақырып жолына оралу','topic-practice','secondary','data-subject="'+esc(a.studyTopic.subject)+'" data-topic="'+esc(a.studyTopic.id)+'"'):''}<section class="result-grid"><div><div class="card result-score-card"><div class="score-ring" style="--percent:${percent}"><div class="score-inner"><strong>${a.score}</strong><small>${a.maximum} балдың ішінен</small></div></div><div><span class="chip purple">${percent}% нәтиже</span><h2 style="margin-top:12px">${percent>=80?'Еңбегің нәтиже берді!':percent>=50?'Жақсы бастама!':'Алғашқы қадамың жасалды!'}</h2><p>${weak.length?'Енді қай тақырыпты бекіту керек екенін білесің.':'Біліміңді келесі тестпен нығайт.'}<br>${modeName(a.mode)} · ${Math.floor(a.seconds/60)} минут</p></div></div><div class="result-counts"><div class="count-card"><strong style="color:var(--mint-ink)">${a.correct}</strong><small>дұрыс жауап</small></div><div class="count-card"><strong style="color:var(--danger)">${a.incorrect}</strong><small>қате жауап</small></div><div class="count-card"><strong style="color:var(--peach-ink)">${a.unanswered}</strong><small>жауапсыз сұрақ</small></div></div>${a.partial?`<p class="scoring-note">${a.partial} тапсырмаға ішінара дұрыс жауап үшін 1 балдан берілді. Олар толық дұрыс жауаптар санына кірмейді.</p>`:''}${a.difficultyProfile==='intensive'?'<p class="scoring-note">Күшейтілген дайындық · 10% жеңіл / 40% орташа / 50% күрделі</p>':''}</div><div class="card"><div class="section-title" style="margin-top:0"><h2>Пәндер бойынша</h2></div>${bars(a.subjects)}</div></section>${guidance.insight(a,learningSubjects(),modeName(a.mode))}${pointMap(a)}<div class="section-title"><h2>Қай тақырыпты бекітеміз?</h2><small>70%-дан төмен нәтиже</small></div><section class="card">${weak.length?weakList(weak):`<div class="row"><span class="tiny-icon">${icon('check')}</span><div><h3>${a.topics?.length?'Әлсіз тақырып анықталмады':'Тақырыптық талдау жоқ'}</h3><p class="muted" style="font-size:12px">${a.topics?.length?'Осы тесттегі барлық тақырыпта кемінде 70% жинадың.':'Бұрынғы нұсқада тек пән нәтижесі сақталған. Жаңа тестте тақырыптар да талданады.'}</p></div></div>`}${weak.length?'<p class="profile-note">Талдау осы тесттің сұрақтарына негізделген. Сұрақ аз болған тақырыпта қорытынды алдын ала беріледі.</p>':''}</section>${a.mode==='diagnostic'||a.mode==='full'?planner.card():''}${coinResult(a)}${trainingResultPanel(a)}${reviewSection(a,mistakes)}<div class="page-actions">${button(`${icon('test')} Жаңа тест`,'nav','','data-page="home"')}${button('Барлық нәтижелер','nav','secondary','data-page="stats"')}</div>`,'Тест нәтижесі',dateLabel(a.completedAt));
}
function answerTexts(q,ids=[]){return ids.length?ids.map(id=>esc(`${id}. ${q.options.find(o=>o.id===id)?.text||id}`)).join('; '):'Жауап берілмеді';}
function statsView(){
  if(!history.length)return shell(`<div class="card empty stats-start"><span class="tiny-icon">${icon('chart')}</span><h2>Әзірге нәтиже жоқ</h2><p>Алғашқы тесттен кейін әр пәннің нәтижесін, үлгеріміңді және қай тақырыпты қайталау керегін көресің.</p>${button(icon('test')+' Тест тапсыру','setup-full')}</div>${planner.card()}${proPanel()}`,'Аналитика');
  const aggregate={},topics={};for(const a of history){for(const s of a.subjects.filter(s=>isLearningSubject(s.subject))){aggregate[s.subject]||={subject:s.subject,score:0,maximum:0};aggregate[s.subject].score+=s.score;aggregate[s.subject].maximum+=s.maximum;}for(const t of (a.topics||[]).filter(t=>isLearningSubject(t.subject))){const key=t.subject+':'+t.topic;topics[key]||={...t,score:0,maximum:0,total:0,correct:0};for(const f of ['score','maximum','total','correct'])topics[key][f]+=t[f];}}
  const subjects=Object.values(aggregate).map(s=>({...s,percent:Math.round(s.score/s.maximum*100)})),weak=Object.values(topics).map(t=>({...t,percent:Math.round(t.score/t.maximum*100)})).filter(t=>t.percent<70).sort((a,b)=>a.percent-b.percent||b.total-a.total).slice(0,5),recent=history.slice(0,7).reverse();
  const baseline=planner.home().full||history.find(a=>['diagnostic','full'].includes(a.mode)&&!a.unanswered&&learningSubjects().every(id=>a.subjects.some(s=>s.subject===id)));
  const focus=baseline?.topics?.length?baseline:history.find(a=>!a.unanswered&&a.topics?.length&&a.subjects.every(s=>isLearningSubject(s.subject)));
  return shell(`${focus?guidance.insight(focus,learningSubjects(),modeName(focus.mode)):''}${pointMap(baseline)}<section class="result-grid"><div class="card"><div class="row between"><h2>Соңғы тесттер</h2><span class="chip purple">${history.length} тест</span></div><div class="chart" role="img" aria-label="Соңғы ${recent.length} тесттің пайыздық нәтижелері">${recent.map(a=>`<div class="chart-col"><b>${Math.round(a.score/a.maximum*100)}%</b><i style="height:${Math.max(5,a.score/a.maximum*75)}%"></i><span>${esc(dateLabel(a.completedAt))}</span></div>`).join('')}</div><p class="profile-note">Әртүрлі форматтарды салыстыру үшін нәтиже пайызбен берілген.</p></div><div class="card"><div class="section-title" style="margin-top:0"><h2>Пәндеріңнің деңгейі</h2></div>${bars(subjects)}</div></section><div class="section-title"><h2>Көбірек көңіл бөлетін тақырыптар</h2></div><div class="card">${weak.length?weakList(weak):'<p class="muted" style="font-size:13px">Әзірге әлсіз тақырып анықталмады. Жаңа тестпен деректі толықтыр.</p>'}</div>
  <div class="stats-tools">${planner.card()}${proPanel()}</div>
  <div class="section-title"><h2>Тест тарихы</h2><small>Осы құрылғыда сақталады</small></div><div class="card">${history.map(a=>`<div class="history-row"><span class="tiny-icon">${icon('test')}</span><div class="grow"><h3>${modeName(a.mode)}</h3><small>${esc(dateLabel(a.completedAt))} · ${Math.floor(a.seconds/60)} мин</small></div><span class="history-score">${a.score}<small>/${a.maximum}</small></span><button class="btn soft small" data-action="view-result" data-id="${esc(a.id)}">Талдау ${icon('chevron')}</button></div>`).join('')}</div>`,'Аналитика');
}
function accountForm(){return `<div class="empty account-entry"><h2>Telegram арқылы кіру</h2><p>Аккаунтың автоматты танылады. Бөлек тіркелу қажет емес.</p><a class="btn wide" href="${trainingRoomId?trainingLink('duel',trainingRoomId):trainingGroupId?trainingLink('group',trainingGroupId):telegramUrl(read('pendingInvite',''))}" data-action="open-telegram">Telegram-да ашу ${icon('arrow')}</a></div>`;}
function referralPlusOffer(){
 const bonus=walletState?.referralPlus;
 const progress=Math.min(bonus?.registered||0,REFERRAL_PLUS_FRIENDS);
 return `<section class="card referral-plus">
  <div><span class="chip purple">Эксклюзивті ұсыныс</span></div>
  <h2>${REFERRAL_PLUS_FRIENDS} дос шақыр да, ${REFERRAL_PLUS_DAYS} күндік Plus ал</h2>
  <p>Достарың жеке сілтемеңмен алғаш тіркелгенде есептеледі. Бонус автоматты түрде бір рет қосылады.</p>
  ${walletState?`<div class="row between"><strong>${bonus?.grantedAt?'Plus бонусы қосылды':'Тіркелген достар'}</strong><span>${progress} / ${REFERRAL_PLUS_FRIENDS}</span></div>
   <progress aria-label="Тіркелген достар" max="${REFERRAL_PLUS_FRIENDS}" value="${progress}"></progress>`:''}
 </section>`;
}
function inviteView(){
  const share=walletState?telegramUrl(walletState.uid):'';
  return shell(`${referralPlusOffer()}<section class="profile-grid"><div class="stack">${walletState?`<div class="card"><div class="row between"><h2>Пакеттегі тесттер</h2>${button('Жаңарту','refresh-wallet','secondary small')}</div><div class="balance">${walletState.credits.length}<small>толық тест</small></div><p class="muted detail">${walletState.rewards.length} дос тіркелді</p></div><div class="card"><h2>Шақыру сілтемең</h2><div class="copy-box"><input class="input" id="share-link" value="${esc(share)}" readonly aria-label="Жеке шақыру сілтемесі"><div class="copy-actions">${button(`${icon('copy')} Көшіру`,'copy-link','secondary')}${button(`${icon('share')} Бөлісу`,'share-link')}</div></div></div>`:`<div class="card">${accountForm()}</div>`}${cloudError?`<p class="error">${esc(cloudError)}</p>${button('Қайта қосылу','refresh-wallet','secondary small')}`:''}</div><div class="stack"><div class="card"><h2>1 дос = 20 токен</h2><p class="profile-note">Сыйлық досың Telegram арқылы алғаш тіркелгенде қосылады. Тест аяқтау міндетті емес.</p><ol class="steps"><li>Сілтемеңді досыңа жібер.</li><li>Досың Mini App-ты Telegram-нан ашады.</li><li>Саған +20 токен қосылады.</li></ol></div>${button('Токендер мен сыйлықтар','nav','secondary','data-page="coins"')}${walletState?`<div class="card"><h3>Сыйлықтар тарихы</h3>${walletState.rewards.length?walletState.rewards.map((r,i)=>`<div class="reward-item"><span>${i+1}-дос тіркелді</span><span class="chip">${r.coinOnly?'+20 токен':'+1 тест · бұрынғы сыйлық'}</span></div>`).join(''):'<p class="profile-note">Әзірге шақырылған дос жоқ.</p>'}</div>`:''}</div></section>`,'Дос шақыру');
}
function profileIdentity(account){
  const id=account.telegram===true&&account.uid?esc(account.uid):'';
  return `<p class="account-name">${esc(account.profileName||account.displayName)}</p>${id?`
    <div class="profile-account-id">
      <span class="profile-account-id-label">ID</span>
      <code>${id}</code>
      <button type="button" class="profile-copy-id" data-action="copy-support-code" aria-label="ID-ді көшіру" title="ID-ді көшіру">${icon('copy')}</button>
    </div>`:''}${account.username?`<p class="profile-note">@${esc(account.username)}</p>`:''}`;
}
function profileView(){
  const account=walletState?`
    ${profileIdentity(walletState)}
    <div class="pill-line">
      <span class="chip">${activePlan()?'TALAPKER '+planName(currentTier()):'Telegram арқылы кірген'}</span>
      <span class="chip purple">${activePlan()?fullTestAccess():walletState.credits.length+' толық тест'}</span>
    </div>
    <div class="account-actions">
      ${button('Жазылым және төлем','nav','','data-page="payments"')}
      ${button('Дос шақыру','nav','secondary','data-page="invite"')}
      ${hasPro()?button('Pro прогресі','nav','secondary','data-page="stats"'):''}
      ${walletState.isAdmin?button('Әкімші статистикасы','nav','secondary','data-page="admin-metrics"')+button('Төлемдерді растау','nav','secondary','data-page="admin"'):''}
    </div>
    <p class="profile-note">Нәтижелер осы құрылғыда, сыйлықтар Telegram аккаунтыңда сақталады.</p>`:accountForm();
  return shell(`<section class="profile-grid">
    <div class="stack">
      <div class="card profile-identity" aria-label="Telegram аккаунты">${account}${cloudError?`<p role="alert" class="error">${esc(cloudError)}</p>${button('Қайта қосылу','refresh-wallet','secondary small')}`:''}</div>
      <div class="profile-links">
        <button class="guide-link" data-action="nav" data-page="family">${icon('user')}<span><strong>Ата-ана кабинеті</strong><small>Апталық нәтиже және Telegram есебі</small></span>${icon('chevron')}</button>
        <button class="guide-link" data-action="nav" data-page="stats">${icon('chart')}<span><strong>Нәтижелерім</strong><small>Пән, тақырып және тест тарихы</small></span>${icon('chevron')}</button>
        <button class="guide-link" data-action="nav" data-page="materials">${icon('book')}<span><strong>Оқу материалдары</strong></span>${icon('chevron')}</button>
      </div>
      ${walletState?'':homePlanPrompt()}
    </div>
    <div class="stack">
      <div class="card"><h2>Баптаулар</h2>${profileSetting()}
        ${appearanceSetting()}
        <button type="button" class="settings-item palette-setting" data-action="companion-open" data-view="themes"><span>${icon('palette')} <strong>Түс палитрасы</strong></span>${icon('chevron')}</button>
        <label class="settings-item"><span>Тест кезіндегі мотивация</span><input class="switch" type="checkbox" id="motivation-setting" ${read('motivations',true)?'checked':''}></label><p class="profile-note">Әр сағаттан және аяқталған пәннен кейін шығады. Таймер тоқтамайды.</p></div>
      <div class="profile-collection">${album.entry()}${city.entry()}${companion.shortcut('pet','Менің мысығым')}</div>
    </div>
  </section><div class="page-actions">${button(icon('book')+' Көмек және қолдау','help','secondary')}${button('Кіріспе бет','welcome-open','secondary')}<a class="btn secondary" href="privacy.html" target="_blank" rel="noopener">Деректер туралы</a></div>`,'Профиль');
}

async function loadPayments(){
 paymentError='';try{const c=await cloud();paymentData=await c.paymentState();}catch(error){paymentError=cloudModule?.errorMessage(error)||error.message;}
}
function moneyDate(stamp){const value=stamp?.toMillis?.()||stamp?.seconds*1000;return value?new Intl.DateTimeFormat('kk-KZ',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(value)):'';}
function planName(tier){return tier==='pro'?'Pro':'Plus';}
function orderLabel(order){
 const ticket=duelTicketOffer(order.packageId);
 if(ticket)return ticket.tickets+' дуэль билеті';
 return order.quantity===0?'TALAPKER '+planName(order.packageId==='pro30'?'pro':'plus')+' · 30 күн':order.quantity+' тест';
}
function activePlan(state=walletState){return !!state?.telegram&&(state.subscriptionExpiresAt||state.reviewExpiresAt||0)>Date.now();}
function currentTier(state=walletState){
 if(!activePlan(state))return null;
 return state.subscriptionTier==='pro'&&state.subscriptionTierExpiresAt>Date.now()?'pro':'plus';
}
function dailyPlanLimit(state=walletState){return currentTier(state)==='pro'?10:5;}
function availableFullTests(state=walletState){
 if(!activePlan(state))return state?.credits?.length||0;
 const limit=dailyPlanLimit(state);
 if(state.subscriptionRemaining===0)return state.university?1:0;
 return Math.max(0,Math.min(state.subscriptionRemaining??limit,limit-(state.subscriptionUsed??0)));
}
function fullTestAccess(){return activePlan()?(walletState.university&&!walletState.subscriptionRemaining?'Университеттен 1 тегін тест':`Бүгін ${availableFullTests()} / ${dailyPlanLimit()} тест қалды${walletState.university?' · +1 университет тесті':''}`):`${walletState?.credits?.length||0} тест қолжетімді`;}
function hasReview(){return reviewVerified&&!cloudError&&walletState?.telegram===true&&walletState.uid===cloudModule?.currentUser()?.uid&&Number.isFinite(walletState.reviewExpiresAt)&&walletState.reviewExpiresAt>Date.now();}
function hasPro(){return hasReview()&&currentTier()==='pro';}
function planPrompt(title,detail,{symbol='layers',label='Жазылымдарды көру'}={}){
 return `<section class="plan-callout" aria-label="${esc(title)}">
  <span class="plan-callout-icon" aria-hidden="true">${icon(symbol)}</span>
  <div class="plan-callout-copy"><strong>${esc(title)}</strong><p>${esc(detail)}</p></div>
  ${button(esc(label),'nav','secondary small','data-page="payments"')}
 </section>`;
}
function homePlanPrompt(){
 const tier=currentTier(),[plus,pro]=SUBSCRIPTION_PLANS;
 return tier
  ?planPrompt('TALAPKER '+planName(tier),fullTestAccess(),{label:'Жазылымым'})
  :planPrompt('TALAPKER Plus және Pro',`Күніне ${plus.dailyTests} немесе ${pro.dailyTests} толық ҰБТ, көбірек квиз және толық тестті бірден талдау.`);
}
function limitPlanPrompt(section,limitReached=false){
 const tier=currentTier();
 if(tier==='pro')return '';
 const plus=gameLimits('plus'),pro=gameLimits('pro');
 const offers={
  quiz:['Күндік квиз санын көбейт',`Plus — ${plus.quizzes}, Pro — ${pro.quizzes} квиз/күн.`,`Pro — күніне ${pro.quizzes} квиз.`,'bolt'],
  duel:['Күніне көбірек дуэль',`Plus — ${plus.duels}, Pro — ${pro.duels} дуэль/күн.`,`Pro — күніне ${pro.duels} дуэль.`,'target'],
  live:['Көбірек тікелей бөлме аш',`Plus — күніне ${plus.rooms} бөлме, ${plus.capacity} ойыншыға дейін. Pro — ${pro.rooms} бөлме, ${pro.capacity} ойыншыға дейін.`,`Pro — күніне ${pro.rooms} бөлме, әр бөлмеде ${pro.capacity} ойыншыға дейін.`,'user']
 };
 const [title,comparison,upgrade,symbol]=offers[section];
 return planPrompt(limitReached?'Қосымша мүмкіндікке жазылым':title,tier==='plus'?upgrade:comparison,{symbol});
}
function proFocus(){return proProgress(history).focus.filter(row=>isLearningSubject(row.subject));}
function proPanel(){
 if(!hasPro())return `<section class="card pro-progress"><span class="chip purple">Pro жазылымы қажет</span><h2>Дайындық прогресің</h2><p>Әр пән бойынша екі аптаның нәтижесін салыстыр және әлсіз тақырыптарыңа арналған 10 сұрақтық жаттығуды аш.</p>${button('Pro туралы','subscribe-review','secondary','data-tier="pro"')}</section>`;
 const subjects=proProgress(history).subjects.filter(row=>isLearningSubject(row.subject)),focus=proFocus();
 const percentage=value=>value===null?'—':value+'%';
 return `<section class="card pro-progress"><span class="chip purple">PRO</span><h2>Дайындық прогресің</h2><p>Осы құрылғыдағы соңғы 7 күнді алдыңғы 7 күнмен салыстыр.</p>${subjects.length?`<div class="pro-table-wrap"><table><thead><tr><th scope="col">Пән</th><th scope="col">Алдыңғы 7 күн</th><th scope="col">Соңғы 7 күн</th><th scope="col">Өзгеріс</th></tr></thead><tbody>${subjects.map(({subject,current,previous})=>{
  const difference=current===null||previous===null?null:current-previous;
  return `<tr><th scope="row">${esc(SUBJECTS[subject]||subject)}</th><td>${percentage(previous)}</td><td>${percentage(current)}</td><td>${difference===null?'—':(difference>0?'+':'')+difference+' п.т.'}</td></tr>`;
 }).join('')}</tbody></table></div>`:'<p>Апталық салыстыру тесттерді аяқтағаннан кейін шығады.</p>'}${focus.length?`<h3>Жеке жаттығу · 10 сұрақ</h3><p>${focus.map(row=>esc(topicName(row))).join(' · ')}</p>${button('Жеке жаттығуды бастау','setup-focus')}`:'<p>Қате кеткен тақырыптар анықталғанда жеке жаттығу осында шығады.</p>'}</section>`;
}
function subscriptionOffer(){
 const tier=currentTier(),expires=tier==='pro'?walletState.subscriptionTierExpiresAt:walletState?.reviewExpiresAt;
 return `<section class="plan-grid" aria-label="Жазылым нұсқалары">${SUBSCRIPTION_PLANS.map(plan=>`<article class="card review-offer bundle-offer plan-${plan.tier}"><h2>TALAPKER ${plan.name}</h2><div class="plan-price">${formatKzt(plan.amountKzt)} <small>/ 30 күн</small></div><div class="bundle-benefits"><span>${icon('test')} Күніне ${plan.dailyTests} толық тест</span><span>${icon('book')} Дұрыс жауаптар мен түсіндірмелер</span><span>${icon('bolt')} Күніне ${gameLimits(plan.tier).quizzes} Arena квизі</span><span>${icon('user')} Күніне ${gameLimits(plan.tier).rooms} квиз бөлмесі · ${gameLimits(plan.tier).capacity} ойыншыға дейін</span><span>${icon('target')} Күніне ${gameLimits(plan.tier).duels} достық дуэль</span><span>${icon('bolt')} Тест нәтижесінен күніне ${STUDY_REWARD_LIMITS[plan.tier]} токенге дейін</span><span>${icon('gift')} Заттай сыйлықтың жазылым шарты орындалады</span>${plan.tier==='pro'?`<span>${icon('chart')} Апталық салыстыру</span><span>${icon('target')} Әлсіз тақырыптарға жеке жаттығу</span>`:''}</div>${tier===plan.tier?`<p class="profile-note">Белсенді · ${dateLabel(expires)} дейін · ${fullTestAccess()}</p>`:''}${button(tier===plan.tier?plan.name+' мерзімін ұзарту':plan.name+' таңдау','subscribe-review',plan.tier==='plus'?'secondary':'','data-tier="'+plan.tier+'"')}</article>`).join('')}</section>`;
}
function promoBox(offer){
 if(!walletState?.telegram)return '';
 return `<section class="promo-box" data-offer="${offer.id}">
  <label for="promo-input">Промокод</label>
  <div><input id="promo-input" maxlength="32" placeholder="Кодты енгіз" autocapitalize="characters" autocomplete="off" spellcheck="false">
   ${button('Қолдану','promo-apply','small secondary')}</div>
  <output aria-live="polite"></output></section>`;
}
const quotes=new WeakMap();
function resetQuote(box){
 const out=box.querySelector('output');
 quotes.delete(box);out.textContent='';
 const submit=modal.querySelector('[data-action="buy-review"]');
 if(submit)submit.textContent='Қолдау арқылы төлеу';
 const error=modal.querySelector('#subscription-error');
 if(error)error.textContent='';
}
modal.addEventListener('input',e=>{
 if(e.target.id==='promo-input')resetQuote(e.target.closest('.promo-box'));
});
modal.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='promo-input'){
  e.preventDefault();modal.querySelector('[data-action="promo-apply"]').click();
 }
});
async function applyPromo(target){
 const box=target.closest('.promo-box'),input=box.querySelector('input');
 const raw=input.value.trim(),out=box.querySelector('output');
 resetQuote(box);
 if(!raw){out.textContent='Промокодты енгіз.';input.focus();return;}
 target.disabled=true;out.textContent='Тексерілуде…';
 try{
  const quote=await (await cloud()).promoQuote(box.dataset.offer,raw);
  if(!modal.open||!target.isConnected||raw!==input.value.trim())return;
  quotes.set(box,quote);
  out.innerHTML=`<s>${formatKzt(quote.listKzt)}</s> −${quote.promoPercent}% · <b>${formatKzt(quote.amountKzt)}</b>`;
  modal.querySelector('[data-action="buy-review"]').textContent='Төлеу · '+formatKzt(quote.amountKzt);
 }catch(err){if(input.value.trim()===raw)out.textContent=cloudModule?.errorMessage?.(err)||err.message;}
 finally{target.disabled=false;}
}
function packageModal(id){
 const offer=PACKAGES.find(p=>p.id===id);if(!offer||offer.tier)return;
 openModal(`<h2 id="modal-title">${orderLabel({...offer,packageId:id})}</h2>
   <p>${formatKzt(offer.amountKzt)}</p>${promoBox(offer)}<p id="subscription-error" class="error" role="alert"></p>
   <div class="dialog-actions">${button('Кейінірек','close-modal','secondary')}${button('Қолдау арқылы төлеу','buy-review','','data-package="'+id+'"')}</div>`);
}
function subscriptionModal(tier='plus'){
 const plan=SUBSCRIPTION_PLANS.find(item=>item.tier===tier)||SUBSCRIPTION_PLANS[0];
 const pro=plan.tier==='pro';
 openModal(`<h2 id="modal-title">TALAPKER ${plan.name}</h2><span class="chip purple">30 күн · ${formatKzt(plan.amountKzt)}</span><details class="checkout-benefits"><summary>Жазылым мүмкіндіктері · күніне ${plan.dailyTests} тест</summary><ul class="review-benefits"><li><b>Күніне ${plan.dailyTests} толық ҰБТ тесті</b></li><li>Қате және жауапсыз сұрақтардың дұрыс жауаптары мен түсіндірмелері</li><li>Күніне ${gameLimits(plan.tier).quizzes} Arena квизі</li><li>Күніне ${gameLimits(plan.tier).rooms} тікелей бөлме, әрқайсысына ${gameLimits(plan.tier).capacity} ойыншыға дейін</li><li>Күніне ${gameLimits(plan.tier).duels} достық дуэль</li><li>Тест нәтижесінен күніне ${STUDY_REWARD_LIMITS[plan.tier]} токенге дейін</li><li>Заттай сыйлыққа қойылатын ақылы жазылым шарты орындалады</li>${pro?'<li>Апталық прогресті пән бойынша салыстыру</li><li>Әлсіз тақырыптарға арналған 10 сұрақтық жеке жаттығу</li>':''}</ul><p class="profile-note">Күндік лимит Алматы уақытымен 00:00-де жаңарады. Пакеттегі тесттерің сақталады.</p><p class="profile-note">${pro?'Pro төлем расталғанда қосылады. Қалған Plus күндері Pro мерзімінен кейін жалғасады.':'Plus төлем расталғанда қосылады. Белсенді Pro болса, Plus күндері одан кейін басталады.'} Автоматты төлем жоқ.</p></details>${promoBox(plan)}<p id="subscription-error" class="error" role="alert"></p><div class="dialog-actions">${button('Кейінірек','close-modal','secondary')}${button(walletState?'Қолдау арқылы төлеу':'Telegram арқылы кіру','buy-review','','data-package="'+plan.id+'"')}</div>`);
}

function reviewSection(a,mistakes){
 if(a.reward)return '<section class="card"><h3>Қайталауды жалғастыр</h3><p class="profile-note">Жабық тест пәндер мен тақырыптар бойынша нәтиже көрсетеді. Жауап түсіндірмелерін ашық жаттығудан қарай аласың.</p>'+button('Пән бойынша жаттығу','setup-subject','secondary')+'</section>';
 if(a.mode==='duel'&&!(trainingRoom?.id===a.trainingId&&trainingRoom.complete&&trainingRoom.member))return '<section class="card"><h3>Досың да аяқтаған соң</h3><p class="profile-note">Дұрыс жауаптар екеуің де аяқтағаннан кейін жазылыммен ашылады.</p>'+button('Дуэль күйін тексеру','training-open-room','secondary','data-id="'+esc(a.trainingId)+'"')+'</section>';
 if(!a.questions?.length)return '<div class="card"><p class="muted detail">Бұл тесттің сұрақтары архивтелген. Пәндер статистикасы сақталған.</p></div>';
 const included=freeReview(a.mode);
 const unlocked=included||hasReview();
 const retry=!unlocked&&['quick','subject','full'].includes(a.mode)&&planner.hasMistakes();
 let recap='';
 if(matchMode(a.mode)&&unlocked){
  const outcomes=a.questions.map(q=>{
   const selected=a.answers[q.id]||[];
   if(!selected.length)return 'skipped';
   if(isCorrect(q,selected))return 'correct';
   return questionScore(q,selected,a.scoringVersion||2)>0?'partial':'incorrect';
  });
  recap=answerRecap(outcomes);
 }
 if(!mistakes.length)return recap+'<div class="card"><h3>Бәрі дұрыс!</h3><p class="muted detail">Осы тестте барлық сұраққа дұрыс жауап бердің.</p></div>';
 return recap+`<section class="review-panel ${unlocked?'review-unlocked':'review-locked'}" aria-label="Қателерді талдау"><div class="section-title"><h2>Қателерді түсініп ал</h2><span class="chip ${unlocked?'':'purple'}">${included?'Тегін талдау':unlocked?'Жазылым белсенді':'Plus немесе Pro қажет'}</span></div>${unlocked?`<p class="profile-note">${included?'Дұрыс жауаптар мен түсіндірмелер':dateLabel(walletState.reviewExpiresAt)+' дейін ашық'} · ${mistakes.length} сұрақ</p>`:`<div class="review-upsell"><span class="tiny-icon">${icon('book')}</span>${retry?`<h3>Қателерді қайта тапсыр</h3><p>Қайта қателескен сұрақтардың түсіндірмесін тегін көресің.</p>${button('Қателерді қайталау','setup-mistakes','secondary')}`:''}<p>Нәтижең мен әлсіз тақырыптарың ашық. Plus немесе Pro арқылы дұрыс жауаптар мен түсіндірмелерді бірден көр.</p><div class="account-actions">${button('Plus · '+formatKzt(SUBSCRIPTION_PLANS[0].amountKzt),'subscribe-review')}${button('Төлемді тексеру','check-review','secondary')}</div><small>30 күн · автоматты ұзартусыз</small></div>`}${mistakes.map(q=>`<details class="review-item"><summary>${esc(q.text)}<small style="display:block;font-size:11px;margin-top:6px">${esc(SUBJECTS[q.subject])} · ${esc(topicName(q))} · ${a.answers[q.id]?.length?'Қате жауап':'Жауапсыз'}</small></summary><div class="review-body"><p class="answer-incorrect">Сенің жауабың: ${answerTexts(q,a.answers[q.id])}</p>${unlocked?`${q.context?`<div class="question-context">${esc(q.context)}</div>`:''}${q.code?`<pre class="code">${esc(q.code)}</pre>`:''}<p class="answer-correct">Дұрыс жауап: ${answerTexts(q,q.correctAnswers)}</p><div class="explanation">${esc(q.explanation)}</div>`:`<p class="review-lock-note">Дұрыс жауап пен түсіндірме жазылыммен ашылады.</p>${button('Жазылым туралы','subscribe-review','secondary small')}`}</div></details>`).join('')}</section>`;
}
function duelTicketShop(active){
 const tickets=paymentData?.duelTickets;
 return `<section id="duel-ticket-shop" aria-label="Дуэль билеттері"><div class="section-title"><h2>Дуэль билеттері</h2>${walletState&&Number.isInteger(tickets)?`<small>${tickets} билет бар</small>`:''}</div><p class="profile-note">Күндік лимит біткенде бір билет бір қосымша дуэльге жұмсалады. Билеттер төлем расталғаннан кейін қосылады.</p><div class="package-grid">${DUEL_TICKET_PACKAGES.map(offer=>`<button class="package-option" data-action="buy-package" data-package="${offer.id}" ${!walletState||active?'disabled':''}><span class="row between"><strong>${offer.tickets} билет</strong>${offer.discount?`<span class="chip purple">−${offer.discount}%</span>`:''}</span><b>${formatKzt(offer.amountKzt)}</b><small>${formatKzt(offer.unitKzt)} / билет</small></button>`).join('')}</div></section>`;
}
const supportChat='https://t.me/ltls777';
function promoDetail(order){
 return order.promoCode?`<p class="profile-note">${esc(order.promoCode)} · −${order.promoPercent}% · <s>${formatKzt(order.listKzt)}</s> → ${formatKzt(order.amountKzt)}</p>`:'';
}
function paymentSupportDetails(order){
 const draft=[
  ...(order.channel==='support'?['@'+telegramConfig.botUsername]:[]),
  'Сәлеметсіз бе! TALAPKER төлемі бойынша жазып тұрмын.',
  'Пакет: '+orderLabel(order),
  ...(order.channel==='support'?['Пакет коды: '+order.packageId]:[]),
  'Өтінім: '+order.id,
  'TALAPKER ID: '+walletState.uid,
  ...(order.promoCode?['Промокод: '+order.promoCode+' · −'+order.promoPercent+'% · '+order.amountKzt+' ₸']:[])
 ].join('\n');
 const link=supportChat+'?text='+encodeURIComponent(draft);
 return `<p class="profile-note">Қолдауға жаз. Дайын хабарламада пакет, өтінім коды және ID-ің бар.</p>
  <div class="payment-detail">
   <span>Өтінім коды</span><strong class="payment-code">${esc(order.id)}</strong>
  </div>
  <div class="account-actions"><a class="btn" href="${esc(link)}" data-action="open-telegram">Қолдауға жазу</a>
   ${button('ID-ді көшіру','copy-support-code','secondary small')}
  </div>`;
}
function paymentsView(){
 const orders=paymentData?.orders||[],active=walletState&&orders.find(p=>['pending','submitted'].includes(p.status));
 const offers=`<div class="package-grid">${PACKAGES.filter(p=>p.quantity>0).map(p=>`<button class="package-option" data-action="buy-package" data-package="${p.id}" ${!walletState||active||activePlan()?'disabled':''}><span class="row between"><strong>${p.quantity} тест</strong>${p.discount?`<span class="chip purple">−${p.discount}%</span>`:''}</span><b>${formatKzt(p.amountKzt)}</b><small>${formatKzt(p.unitKzt)} / тест</small></button>`).join('')}</div>`;
 return shell(`<p class="payment-intro">Төлемді қолдау арқылы рәсімде. Пакетті таңдап, дайын өтінімді Telegram-да жібер.</p>${paymentError?`<p class="error">${esc(paymentError)}</p>`:''}${!walletState?`<div class="card">${accountForm()}</div>`:!paymentData?'<p class="muted detail">Төлемдер жүктелуде…</p>':''}${active?`<section class="card payment-active"><div class="row between"><h2>${orderLabel(active)}</h2><strong>${formatKzt(active.amountKzt)}</strong></div>${promoDetail(active)}<span class="chip ${active.status==='approved'?'':'purple'}">${paymentStatus(active.status,active.packageId)}</span>${active.status==='pending'?`${paymentSupportDetails(active)}<div class="account-actions">${active.channel==='support'?'':button('Бұрынғы төлемді тексеруге жіберу','submit-payment','secondary','data-code="'+esc(active.id)+'"')}${button('Өтінімді жабу','cancel-payment','secondary','data-code="'+esc(active.id)+'"')}</div>`:`<p class="profile-note">Код: <b>${esc(active.id)}</b>. Аударым тексерілген соң ${duelTicketOffer(active.packageId)?orderLabel(active)+' қосылады.':active.quantity===0?'30 күнге тесттер мен талдау бірге ашылады.':active.quantity+' тест қосылады.'}</p>${button('Күйін жаңарту','refresh-payments','secondary','style="margin-top:16px"')}`}</section>`:''}${subscriptionOffer()}${duelTicketShop(active)}<div class="section-title"><h2>Жеке тест пакеттері</h2><small>20–40% үнемде</small></div>${activePlan()?'<p class="profile-note">Жазылым белсенді кезде оның күндік лимиті қолданылады. Пакеттегі тесттерің сақталады.</p>':''}${offers}${active?'<p class="profile-note">Жаңа пакет үшін ашық өтінімді аяқта. Қайта төлем жасама.</p>':''}<div class="section-title"><h2>Төлем тарихы</h2>${button('Жаңарту','refresh-payments','secondary small')}</div><div class="card">${orders.length?orders.map(o=>`<div class="payment-history"><div class="grow"><h3>${orderLabel(o)} · ${formatKzt(o.amountKzt)}</h3>${promoDetail(o)}<small>${esc(o.id)} · ${moneyDate(o.createdAt)}</small>${o.reason?`<p class="error">${esc(o.reason)}</p>`:''}</div><span class="chip ${o.status==='approved'?'':'purple'}">${paymentStatus(o.status,o.packageId)}</span></div>`).join(''):'<p class="muted detail">Әзірге төлем жоқ.</p>'}</div>${walletState?.isAdmin?`<div class="account-actions">${button('Төлемдерді растау','nav','secondary','data-page="admin"')}</div>`:''}`,'Жазылым және тесттер');
}
let adminMetricDays=7,adminMetricTab='overview',adminMetricData=null,adminMetricError='',adminMetricRequest=0,adminMetricBusy=false;
function adminMetricsView(){
 if(!walletState?.isAdmin)return shell('<p class="profile-note">Бұл бөлімге әкімші аккаунтымен кіріңіз.</p>','Әкімші статистикасы');
 const range=metricRange(adminMetricDays),report=adminMetricData?.range.days===adminMetricDays?adminMetricData.report:null;
 return shell(`${button('Төлем өтінімдеріне қайту','nav','secondary small','data-page="admin"')}
  ${adminMetricsContent({state:report,range,tab:adminMetricTab,busy:adminMetricBusy,error:adminMetricError,esc,button})}`,'Әкімші статистикасы');
}
async function loadAdminMetrics(){
 if(!walletState?.isAdmin||page!=='admin-metrics')return;
 const uid=walletState.uid,request=++adminMetricRequest,days=adminMetricDays;
 adminMetricBusy=true;adminMetricError='';render();
 try{
  const source=await(await metricsCloud()).fetchAdminMetrics(days);
  if(request!==adminMetricRequest||walletState?.uid!==uid||!walletState.isAdmin)return;
  adminMetricData={range:source.range,report:{...summarizeMetrics(source,source.range),limited:source.limited}};
 }catch(error){
  if(request===adminMetricRequest)adminMetricError=cloudModule?.errorMessage(error)||error.message;
 }finally{
  if(request===adminMetricRequest){adminMetricBusy=false;if(page==='admin-metrics')render();}
 }
}
function exportAdminMetrics(data,tab){
 if(data.range.days!==adminMetricDays||adminMetricBusy)return;
 const blob=new Blob([adminMetricsCSV(data.report,tab)],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=`talapker-${tab}-${data.range.days}d.csv`;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function adminView(){
 if(!walletState?.isAdmin)return shell('<div class="card"><h2>Бұл бөлім әкімшіге арналған</h2><p class="profile-note">Бот иесінің Telegram аккаунтымен кіріңіз.</p></div>','Төлемдерді растау');
 const queue=paymentData?.queue||[];
 return shell(`<div class="account-actions">${button('Статистика','nav','','data-page="admin-metrics"')}${button('Токендер мен сыйлықтарды басқару','nav','secondary','data-page="coins" data-coin-tab="admin"')}</div><div class="row between"><p class="muted detail">${queue.length} ашық өтінім</p>${button('Жаңарту','refresh-payments','secondary small')}</div><p class="profile-note">Төлемді ресми операциялар тізімінен тексерген соң ғана раста.</p>${paymentError?`<p class="error">${esc(paymentError)}</p>`:''}<div class="stack admin-orders">${queue.length?queue.map(o=>`<div class="card"><div class="row between"><h2 class="payment-code">${esc(o.id)}</h2><span class="chip purple">${paymentStatus(o.status,o.packageId)}</span></div><p class="admin-amount">${formatKzt(o.amountKzt)} <small>· ${orderLabel(o)}</small></p><p class="muted detail">${moneyDate(o.createdAt)}</p><p class="profile-note">Оқушы ID-сі <code class="payment-account-id">${esc(o.uid)}</code></p><div class="account-actions">${button('Аударымды растау','review-payment','','data-code="'+esc(o.id)+'"')}${button('Растамау','reject-payment','secondary','data-code="'+esc(o.id)+'"')}</div></div>`).join(''):'<div class="card"><p class="muted detail">Тексеруді күтетін өтінім жоқ.</p></div>'}</div>`,'Төлемдерді растау');
}
function reviewPayment(code,reject=false){
 const order=paymentData?.queue.find(o=>o.id===code);if(!walletState?.isAdmin||!order)throw new Error('Өтінім табылмады.');
 const provider=order.channel==='support'?'Төлем':'Kaspi';
 openModal(`<h2 id="modal-title">${reject?'Өтінімді растамау':'Аударымды растау'}</h2><p><b>${esc(code)}</b> · ${formatKzt(order.amountKzt)} · ${orderLabel(order)}</p>${promoDetail(order)}${reject?'<label class="field">Себебі<input id="rejection-reason" maxlength="200" placeholder="Мысалы, аударым табылмады"></label>':`<label class="field">${provider} операциясының толық нөмірі<input id="bank-reference" maxlength="50" autocomplete="off" placeholder="Операция нөмірі"></label><label class="payment-confirm"><input id="bank-confirmed" type="checkbox">Осы өтінім бойынша төлемнің түскенін тексердім.</label>`}<p id="payment-action-error" class="error" role="alert"></p><div class="dialog-actions">${button('Қайту','close-modal','secondary')}${button(reject?'Растамау':duelTicketOffer(order.packageId)?'Билеттерді қосу':order.quantity===0?'Жазылымды қосу':'Тесттерді қосу',reject?'confirm-rejection':'confirm-payment','','data-code="'+esc(code)+'"')}</div>`);
}
async function copyPayment(value){try{await navigator.clipboard.writeText(value);showToast('Көшірілді');}catch{showToast('Көшіру орындалмады','Браузердің көшіруге рұқсатын тексеріңіз.');}}
function validMaterials(value){
  return Array.isArray(value) && value.every(lesson=>lesson && ['id','subject','title','summary'].every(key=>typeof lesson[key]==='string')
    && Array.isArray(lesson.notes) && lesson.notes.every(note=>typeof note==='string'));
}

function loadMaterials(retry=false){
  if(materialCache&&!retry)return Promise.resolve();
  if(!materialRequest){
    materialError='';
    if(!materialCache){
      const cached=read('materialLibrary',null);
      if(validMaterials(cached)&&cached.length)materialCache=cached;
    }
    materialRequest=fetch('data/materials.json').then(async response=>{
      if(!response.ok)throw new Error('materials');
      const lessons=await response.json();
      if(!validMaterials(lessons))throw new Error('materials');
      materialCache=lessons;
      try{write('materialLibrary',lessons);}catch{/* Reading works even when the cache is full. */}
    }).catch(()=>{
      materialError=materialCache?'Сақталған сабақтар көрсетіліп тұр.':'Материалдар жүктелмеді.';
    }).finally(()=>{
      materialRequest=null;
      if(onHome()||page==='materials'||page==='topic-road')render();
      refreshPreparation();
    });
    if(page==='materials')render();
  }
  return materialRequest;
}

function studyProgress(){
  const lessons=(materialCache||[]).filter(lesson=>isLearningSubject(lesson.subject));
  const saved=read('studyProgress',null);
  const savedIds=new Set(Array.isArray(saved?.completed)?saved.completed:[]);
  const completed=lessons.filter(lesson=>savedIds.has(lesson.id)).map(lesson=>lesson.id);
  const lastIndex=lessons.findIndex(lesson=>lesson.id===saved?.lastId);
  const last=lessons[lastIndex];
  const start=Math.max(0,lastIndex);
  const order=[...lessons.slice(start),...lessons.slice(0,start)];
  const next=order.find(lesson=>!savedIds.has(lesson.id));
  return {completed,last,next,total:lessons.length};
}

function saveStudyProgress(lastId,completed){
  const visible=new Set((materialCache||[]).filter(lesson=>isLearningSubject(lesson.subject)).map(lesson=>lesson.id));
  const stored=read('studyProgress',null)?.completed;
  const hidden=Array.isArray(stored)?stored.filter(id=>!visible.has(id)):[];
  try{write('studyProgress',{lastId,completed:[...new Set([...hidden,...completed])]});}
  catch{throw new Error('Оқу барысын осы құрылғыға сақтау мүмкін болмады.');}
}

function studyMeter(completed,total,previous){
  const percent=completed/total*100;
  const animation=previous===undefined?'':`--study-from:${previous/total*100}%;`;
  return `<div class="study-meter">
    <div class="study-meter-label"><span>Аяқталған сабақтар</span><strong>${completed} / ${total}</strong></div>
    <div class="study-meter-track" role="progressbar" aria-label="Аяқталған сабақтар" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${completed}">
      <span class="${animation?'study-meter-animate':''}" style="${animation}--study-to:${percent}%"></span>
    </div>
  </div>`;
}

function studyHomeCard(){
  const {completed,last,next,total}=studyProgress();
  const title=next?(last?'Оқуды жалғастыру':'Сабақ оқу'):total?'Сабақтарды қайталау':'Сабақ оқу';
  const progress=total?Math.round(completed.length/total*100):0;
  return `<section class="study-hero study-shortcut" aria-label="Оқу материалдары">
    <button class="study-shortcut-button" data-action="study-continue">
      <span class="study-shortcut-icon">${icon('book')}</span>
      <span class="grow"><strong>${title}</strong><span class="study-hero-lesson">${next?esc(next.title):'ҰБТ пәндері бойынша сабақтар'}</span></span>
      ${total?`<span class="study-shortcut-count">${completed.length}/${total}</span>`:''}${icon('chevron')}
    </button>
    ${total?`<div class="study-shortcut-meter" role="progressbar" aria-label="Аяқталған сабақтар" aria-valuenow="${completed.length}" aria-valuemin="0" aria-valuemax="${total}"><span style="width:${progress}%"></span></div>`:''}
  </section>`;
}

function studyLesson(lesson,{completed,last,next,openLessons},change){
  const done=completed.includes(lesson.id);
  const current=lesson.id===next?.id;
  const isOpen=openLessons?openLessons.has(lesson.id):current&&lesson.id===last?.id;
  const showNext=done&&lesson.id===last?.id&&next;
  return `<details class="study-lesson${current?' is-current':''}" data-study-lesson="${esc(lesson.id)}" id="study-${esc(lesson.id)}" ${isOpen?'open':''}>
    <summary data-action="study-toggle" ${current?'aria-current="step"':''}>
      <span class="study-lesson-state${change?.id===lesson.id?' study-check-animate':''}">${done?icon('check'):icon('book')}</span>
      <span>${esc(lesson.title)}${done?'<small>Аяқталды</small>':current?'<small>Келесі сабақ</small>':''}</span>
      ${icon('chevron')}
    </summary>
    <div class="study-lesson-body">
      <p>${esc(lesson.summary)}</p>
      <ul>${lesson.notes.map(note=>`<li>${esc(note)}</li>`).join('')}</ul>
      ${/^https:\/\//.test(lesson.sourceUrl)?`<a href="${esc(lesson.sourceUrl)}" class="text-link study-source" target="_blank" rel="noopener noreferrer">Дереккөзді ашу ↗</a>`:''}
      <div class="study-lesson-actions">
        ${showNext?button(`Келесі сабақ ${icon('arrow')}`,'study-continue','small'):done?'':button(`Аяқтадым ${icon('check')}`,'study-complete','small',`data-id="${esc(lesson.id)}"`)}
        ${button('Пәндік тестпен бекіту','material-practice','secondary small',`data-subject="${esc(lesson.subject)}"`)}
      </div>
    </div>
  </details>`;
}

function materialsView(change){
  const title='Оқу материалдары';
  if(!materialCache)return shell(`<div class="card"><p class="muted">${materialError||'Материалдар жүктелуде…'}</p>${materialError?button('Қайта жүктеу','study-retry','secondary small'):''}</div>`,title);
  const progress=studyProgress(),{completed,last,next,total}=progress;
  if(!total)return shell('<div class="card"><p>Оқу материалдары әлі қосылмаған.</p></div>',title);
  const previousPath=$('.study-path');
  const openModules=previousPath?new Set([...previousPath.querySelectorAll('[data-study-module][open]')].map(element=>element.dataset.studyModule)):null;
  const openLessons=previousPath?new Set([...previousPath.querySelectorAll('[data-study-lesson][open]')].map(element=>element.dataset.studyLesson)):null;
  const lessonState={...progress,openLessons};
  const modules=new Map();
  for(const lesson of materialCache.filter(lesson=>isLearningSubject(lesson.subject))){
    if(!modules.has(lesson.subject))modules.set(lesson.subject,[]);
    modules.get(lesson.subject).push(lesson);
  }
  const steps=[...modules].map(([subject,lessons],index)=>{
    const count=lessons.filter(lesson=>completed.includes(lesson.id)).length;
    const done=count===lessons.length;
    const current=subject===next?.subject;
    const isOpen=openModules?openModules.has(subject):current||(!next&&subject===last?.subject);
    const status=done?'Аяқталды':current?'Ағымдағы модуль':'Алдағы модуль';
    const animate=done&&lessons.some(lesson=>lesson.id===change?.id);
    return `<li class="study-step ${done?'is-done':current?'is-current':''}">
      <details class="study-module" data-study-module="${esc(subject)}" ${isOpen?'open':''}>
        <summary aria-label="${esc(SUBJECTS[subject]||subject)} · ${status} · ${count} / ${lessons.length} сабақ" ${current?'aria-current="step"':''}>
          <span class="study-node${animate?' study-check-animate':''}" aria-hidden="true">${done?icon('check'):current?icon('book'):index+1}</span>
          <span class="study-module-name">${esc(SUBJECTS[subject]||subject)}${done||current?`<small>${status}</small>`:''}</span>
          <span class="study-module-count">${count} / ${lessons.length}</span>
          ${icon('chevron')}
        </summary>
        <div class="study-module-lessons">${lessons.map(lesson=>studyLesson(lesson,lessonState,change)).join('')}</div>
      </details>
    </li>`;
  }).join('');
  const cacheNotice=materialError?`<div class="card row between"><p role="status">${materialError}</p>${button('Қайта жүктеу','study-retry','secondary small')}</div>`:'';
  return shell(`${cacheNotice}<div class="study-layout"><section class="card study-overview" aria-labelledby="study-path-title">
    <div class="study-overview-copy">
      <h2 id="study-path-title">${next?'Оқу жолы':'Барлық сабақ аяқталды'}</h2>
      ${next?`<p><span>Келесі сабақ</span> ${esc(next.title)}</p>`:''}
      ${studyMeter(completed.length,total,change?.previous)}
    </div>
    ${button(`${next?(last?'Сабаққа өту':'Сабақты бастау'):'Сабақтарды қайталау'} ${icon('arrow')}`,'study-continue','study-primary')}
    ${button('Тақырыптық квиз және тест','open-topic-road','secondary small')}
  </section>
  <ol class="study-path" aria-label="Оқу модульдері">${steps}</ol></div>`,title);
}

async function continueStudy(){
  if(!materialCache){
    if(page!=='materials')go('materials');
    await loadMaterials();
    if(page!=='materials')return;
  }
  const {last,next,completed}=studyProgress();
  const lesson=next||last;
  if(!lesson)return;
  if(lesson.id!==last?.id)saveStudyProgress(lesson.id,completed);
  if(page!=='materials')go('materials');else render();
  const detail=document.getElementById('study-'+lesson.id);
  detail.closest('.study-module').open=true;
  detail.open=true;
  detail.querySelector('summary').focus();
}

function toggleStudyLesson(summary){
  const detail=summary.parentElement;
  if(detail.open){detail.open=false;return;}
  const {last,completed}=studyProgress(),id=detail.dataset.studyLesson;
  if(last?.id!==id)saveStudyProgress(id,completed);
  detail.open=true;
  render();
  document.getElementById('study-'+id).querySelector('summary').focus({preventScroll:true});
}

function completeStudyLesson(id){
  const {completed}=studyProgress();
  if(completed.includes(id)||!materialCache?.some(lesson=>lesson.id===id))return;
  saveStudyProgress(id,[...completed,id]);
  const xp=companion.earn(walletState?.uid||'guest','lesson',id);
  if(xp)showToast('Сабақ аяқталды','Талапкер әлемі · +'+xp+' XP');
  render({id,previous:completed.length});
  const lesson=document.getElementById('study-'+id);
  (lesson.querySelector('[data-action="study-continue"]')||lesson.querySelector('summary')).focus({preventScroll:true});
}

document.addEventListener('click',async event=>{
  if(event.target.closest('[data-companion-action],[data-companion-theme]')){
   if(!startBusy||startOperation?.phase!=='activating')companion.act(event);
   return;
  }
  const target=event.target.closest('[data-action]');if(!target||target.disabled)return;event.preventDefault();const action=target.dataset.action;
  try{
    if(startBusy&&startOperation?.phase==='activating')return;
    if(action.startsWith('family-'))return await family.act(action,target);
    if(action.startsWith('city-'))return await city.act(action,target);
    if(action.startsWith('album-'))return album.act(action,target,page);
    if(action==='welcome-start'){
     write('welcomed',true);go('home');void news.refresh();
     await loadGameHub();if(page==='home'&&!modal.open)render();return;
    }
    if(action==='welcome-open')return go('welcome');
    if(action==='world-return'){if(modal.open)closeModal();companion.open('games');return;}
    if(action==='rise-logic')return rise.startGrid();
    if(action==='rise-rotate')return rise.turn(Number(target.dataset.rotate));
    if(action.startsWith('news-'))return news.act(action,target.dataset.id,page==='more');
    if(action.startsWith('plan-'))return await planner.action(action,target);
    if(action==='match-sound'){
     matchSoundOn=!matchSoundOn;
     try{write('matchSound',matchSoundOn);}catch{}
     if(matchSoundOn){primeMatchAudio();matchCue('answer');}
     target.setAttribute('aria-pressed',String(matchSoundOn));
     target.innerHTML='<span aria-hidden="true">♫</span> Дыбыс '+(matchSoundOn?'қосулы':'өшірулі');
     return;
    }
    if(action==='answer-feedback'){
     const group=target.closest('.answer-recap'),outcome=target.dataset.outcome;
     primeMatchAudio();
     if(outcome==='correct'||outcome==='incorrect')matchCue(outcome);
     group.querySelector('[aria-pressed="true"].verdict-key')?.setAttribute('aria-pressed','false');
     target.setAttribute('aria-pressed','true');
     const status=group.querySelector('[role="status"]');
     status.dataset.outcome=outcome;
     status.textContent=target.dataset.number+'-сұрақ · '+verdictLabels[outcome];
     target.classList.remove('verdict-play');
     void target.offsetWidth;
     target.classList.add('verdict-play');
     return;
    }
    if(action.startsWith('quiz-')||action.startsWith('competition-')||action.startsWith('live-')||action.startsWith('training-')||matchMode(session?.mode))primeMatchAudio();
    if(action==='companion-open'){companion.open(target.dataset.view||'pet');return;}
    if(action==='all-open')return allMenu();
    if(action==='path-start')return await startDrill(target,null,target.dataset.step);
    if(action==='nav'){
     const destination=target.dataset.page;
     if((destination==='payments'||target.closest('.all-menu'))&&modal.contains(target))closeModal();
     if(destination==='coins')appleCollection=false;
     if(destination==='coins')coinTab=['admin','earn'].includes(target.dataset.coinTab)?target.dataset.coinTab:'shop';
     if(destination==='competitions'&&['week','month'].includes(target.dataset.period)){
      competitionWindow=target.dataset.period;competitionPrevious=false;
     }
     if(!go(destination))return;
     if(destination==='news')void news.refresh();
     if(destination==='materials')await loadMaterials();
     else if(['family','unt','invite','profile','stats','payments','admin','admin-metrics','home','path','more','training','coins','competitions'].includes(destination)){
      await refreshWallet();
      if(page===destination)await refreshPageData(destination);
     }
    }
    else if(action.startsWith('live-'))await live.act(action,target);
    else if(action==='metrics-period'){const days=Number(target.dataset.days);if(![7,30,90].includes(days))return;adminMetricDays=days;await loadAdminMetrics();}
    else if(action==='metrics-tab'){const tab=target.dataset.tab;if(Object.hasOwn(METRIC_SECTIONS,tab)){adminMetricTab=tab;render();}}
    else if(action==='metrics-refresh')await loadAdminMetrics();
    else if(action==='metrics-export'){if(walletState?.isAdmin&&adminMetricData)exportAdminMetrics(adminMetricData,adminMetricTab);}
    else if(action==='game-refresh'){target.disabled=true;await refreshWallet();await loadGameHub();}
    else if(action==='competition-kind'&&Object.hasOwn(COMPETITIONS,target.dataset.kind)){
     competitionKind=target.dataset.kind;await loadCompetitions();
    }
    else if(action==='competition-window'&&Object.hasOwn(COMPETITION_REWARDS,target.dataset.window)){
     competitionWindow=target.dataset.window;competitionPrevious=false;await loadCompetitions();
    }
    else if(action==='competition-history'){competitionPrevious=!competitionPrevious;await loadCompetitions();}
    else if(action==='competition-refresh')await loadCompetitions();
    else if(action==='competition-start')await startQuizGame(false,undefined,undefined,undefined,competitionKind);
    else if(action==='quiz-bonus-open')await openQuizBonus();
    else if(action==='quiz-bonus-start')await startQuizGame(false,undefined,undefined,undefined,undefined,true);
    else if(action==='quiz-open')await openQuiz();
    else if(action==='quiz-start'||action==='quiz-practice'||action==='quiz-replay')await startQuizGame(action!=='quiz-start',Number(target.dataset.step));
    else if(action==='arena-review'){
     const subject=target.dataset.subject||$('#arena-review-subject')?.value;
     if(!isLearningSubject(subject)){openTopicRoad();return;}
     await startQuizGame(true,undefined,subject,target.dataset.topic||$('#arena-review-topic')?.value);
    }
    else if(action==='arena-feedback')await sendArenaFeedback(target);
    else if(action==='quiz-last'){const last=lastQuizToday();if(last){quizResult=last;closeModal();go('quiz-result');}}
    else if(action==='quiz-answer')quizSelect(target.dataset.option);
    else if(action==='quiz-skip'&&quizSession&&!quizSession.answers[quizSession.index]){if(Date.now()>=quizSession.questionEndsAt)quizTick();else nextQuiz();}
    else if(action==='quiz-submit')await finishQuizGame();
    else if(action==='quiz-leave')openModal('<h2 id="modal-title">Квиз сақталады</h2><p>Басты беттен жалғастыра аласың. Уақыт тоқтамайды; күндік мүмкіндік қайта берілмейді.</p><div class="dialog-actions">'+button('Квизге қайту','close-modal','secondary')+button('Басты бет','quiz-leave-confirmed')+'</div>');
    else if(action==='quiz-leave-confirmed'){closeModal();go('home');await loadGameHub();}
    else if(action==='goal-set'){if(!walletState)return;const prize=coinData?.prizes.find(p=>p.id===target.dataset.id&&p.active&&p.stock>0);if(!prize)return;write('prizeGoal_'+walletState.uid,prize.id);render();showToast('Мақсат сақталды',prize.title);}
    else if(action==='goal-clear'){if(walletState)write('prizeGoal_'+walletState.uid,'');render();if(page!=='coins'){go('coins');await loadCoins();render();}}
    else if(action==='training-home'){trainingRoomId='';trainingGroupId='';go('training');await loadTraining();}
    else if(action==='training-refresh'){target.disabled=true;await refreshWallet();await loadTraining();}
    else if(action==='training-open-room'){trainingRoomId=target.dataset.id;trainingGroupId='';trainingRoom=null;go('training');await loadTraining();}
    else if(action==='training-open-group'){trainingGroupId=target.dataset.id;trainingRoomId='';trainingGroup=null;go('training');await loadTraining();}
    else if(action==='training-new-duel')trainingCreateModal('duel');
    else if(action==='training-new-group')trainingCreateModal('group');
    else if(action==='training-new-assignment')trainingCreateModal('assignment');
    else if(action==='training-confirm-create')await confirmTrainingCreate(target);
    else if(action==='training-join-duel')trainingJoinModal('duel');
    else if(action==='training-join-group')trainingJoinModal('group');
    else if(action==='training-confirm-join'){target.disabled=true;try{const api=await growthApi(),name=$('#training-name').value;if(target.dataset.kind==='duel')await api.joinDuel(trainingRoomId,name);else await api.joinGroup(trainingGroupId,name);observeMetric(target.dataset.kind==='duel'?'duel_join':'group_join',target.dataset.kind==='duel'?trainingRoomId:trainingGroupId);write('trainingName',name.trim());closeModal();await loadTraining();}catch(e){$('#training-action-error').textContent=e.message;target.disabled=false;}}
    else if(action==='training-leave-group')openModal('<h2 id="modal-title">Топтан шығу</h2><p>Жаңа тапсырмалар мен рейтингті көрмейсің. Бұрынғы ортақ нәтижелерің топта сақталады. Қосылу ашық болса, сілтемемен қайта кіре аласың.</p><div class="dialog-actions">'+button('Қайту','close-modal','secondary')+button('Топтан шығу','training-confirm-leave','secondary')+'</div>');
    else if(action==='training-confirm-leave'){target.disabled=true;try{await(await growthApi()).leaveGroup(trainingGroupId);trainingGroupId='';trainingGroup=null;closeModal();go('training');await loadTraining();}finally{if(target.isConnected)target.disabled=false;}}
    else if(action==='training-toggle-group'){target.disabled=true;await(await growthApi()).toggleGroup(trainingGroupId,!trainingGroup.joinOpen);await loadTraining();}
    else if(action==='duel-ticket-shop'){
     closeModal();go('payments');await loadPayments();render();
     $('#duel-ticket-shop')?.scrollIntoView?.({block:'start'});
    }
    else if(action==='training-personal'||action==='training-start-room'){
     target.disabled=true;
     try{await startTrainingSession(action==='training-personal'?'personal':'room');}
     catch(error){
      if(error.code!=='duel-ticket-required')throw error;
      openModal('<h2 id="modal-title">Қосымша дуэльге билет</h2><p>Бүгінгі дуэль лимитің бітті. Бір билетпен тағы бір дуэль бастай аласың.</p><div class="dialog-actions">'+button('Кейінірек','close-modal','secondary')+button('Билеттерді көру','duel-ticket-shop')+'</div>');
     }finally{if(target.isConnected)target.disabled=false;}
    }
    else if(action==='training-sync-result'){target.disabled=true;await syncTrainingResult(history.find(a=>a.id===target.dataset.id));if(target.isConnected)target.disabled=false;}
    else if(action==='training-local-result'){result=history.find(a=>a.id===target.dataset.id);page='result';render();await refreshWallet();if(page==='result')render();}
    else if(action==='training-result-share')resultShareModal(target.dataset.id);
    else if(action==='training-share-card'){if(trainingCard&&navigator.canShare?.({files:[trainingCard.file]})){try{await navigator.share({files:[trainingCard.file],title:'TALAPKER',text:trainingCard.text});}catch(e){if(e.name!=='AbortError')showToast('Бөлісу орындалмады','Карточканы сурет ретінде сақтап, өзің жібере аласың.');}}}
    else if(action==='training-save-card')await saveTrainingCard(target.dataset.id);
    else if(action==='training-share')await shareTraining(target.dataset.link,target.dataset.text);
    else if(action==='coin-refresh'){target.disabled=true;await refreshWallet();await loadCoins();render();}
    else if(action==='apple-collection'){
     appleCollection=!appleCollection;
     render();
     root.querySelector('[data-action="apple-collection"]')?.focus({preventScroll:true});
    }
    else if(action==='coin-tab'){if(['shop','earn','orders','history','admin'].includes(target.dataset.tab)){coinTab=target.dataset.tab;render();}}
    else if(action==='coin-edit-prize')prizeModal(target.dataset.id);
    else if(action==='coin-import-prize')await importPrizeDetails(target);
    else if(action==='coin-save-prize'){
     target.disabled=true;
     try{
      await(await coinApi()).savePrize(target.dataset.id,{
       productUrl:$('#prize-product-url').value,imageUrl:$('#prize-image-url').value,title:$('#prize-title').value,
       description:$('#prize-description').value,emoji:$('#prize-emoji').value,cost:$('#prize-cost').valueAsNumber,
       stock:$('#prize-stock').valueAsNumber,active:$('#prize-active').checked
      },prizeEdit);
      closeModal();await loadCoins();render();showToast('Сыйлық сақталды');
     }catch(e){$('#coin-action-error').textContent=e.message;target.disabled=false;}
    }
    else if(action==='coin-exchange'){
     if(coinSubmitting){showToast('Өтінім өңделіп жатыр');return;}
     const p=BUILTIN_PRIZES.find(p=>p.id===target.dataset.prize)||coinData?.prizes.find(p=>p.id===target.dataset.prize);if(!p||!coinData||p.stock===0||!walletState?.uid||coinData.uid!==walletState.uid)return;
     const owner=walletState.uid,key='exchange_'+owner+'_'+p.id;
     const pendingId=read(key,'');
     if(p.stock!==undefined&&!prizeReady(coinData.prizeProgress,p.id)){
      const days=prizeMinimumDays(p.id);
      showToast(days+' күндік шарт',`Сыйлық тіркелгеннен бері ${days} күн өтіп, ${days} күндік тапсырма орындалғанда ашылады.`);
      return;
     }
     if(p.stock!==undefined&&!coinData.canRedeemPrizes){go('payments');await loadPayments();render();return;}
     if(coinData.wallet.balance<p.cost){showToast('Токен жеткіліксіз',`Тағы ${p.cost-coinData.wallet.balance} токен жина. Дос шақыр, күндік тапсырманы орында немесе Квиз Arena ойна.`);return;}
     coinRequest={owner,key,prize:p.id,cost:p.cost,id:/^[a-f0-9-]{36}$/.test(pendingId)?pendingId:crypto.randomUUID(),revision:p.productRevision||'',physical:p.stock!==undefined};openModal(`<h2 id="modal-title">${esc(p.title)}</h2><p>${coinNumber(p.cost)} токен жұмсалады. Айырбастағаннан кейін балансың: ${coinNumber(coinData.wallet.balance-p.cost)} токен.</p><p class="profile-note">${p.stock===undefined?'Бонус аккаунтыңа бірден қосылады.':'Мекенжай мен телефонды әкімші жеткізуді ұйымдастыру үшін қолданады. Өтінімнен бас тартылса, токендер қайтарылады.'}</p>${coinRequest.physical?deliveryFields():''}<p id="coin-action-error" class="error" role="alert"></p><div class="dialog-actions">${button('Кейінірек','close-modal','secondary')}${button('Айырбастауды растау','coin-confirm-exchange')}</div>`);
    }
    else if(action==='coin-confirm-exchange'){
     const request=coinRequest;
     if(!request||coinSubmitting||request.owner!==walletState?.uid)return;
     coinSubmitting=true;target.disabled=true;
     try{
      const delivery=request.physical?deliveryAddress(Object.fromEntries(
       [...modal.querySelectorAll('.delivery-fields input')].map(input=>[input.name,input.value])
      )):null;
      // Keep the idempotency key before sending. A reload or a lost reply can reuse it.
      try{write(request.key,request.id);}catch{throw new Error('Өтінімді құрылғыға сақтау мүмкін болмады. Бос орын ашып, қайта көр.');}
      await(await coinApi()).exchangePrize(request.prize,request.id,request.cost,request.revision,request.owner,delivery);
      if(target.isConnected&&modal.open)closeModal();
      coinRequest=null;
      if(request.owner!==walletState?.uid)return;
      coinTab='orders';await refreshWallet();await loadCoins();
      if(request.owner!==walletState?.uid)return;
      if(page==='coins')render();
      showToast('Айырбасталды','Өтінімің мен бонусың өтінімдер бөлімінде көрсетіледі.');
     }catch(e){
      if(target.isConnected&&modal.open){
       $('#coin-action-error').textContent=e.message;target.disabled=false;
      }else showToast('Өтінімді тексер', 'Сыйлықтар бөлімін ашып, өтінімдеріңді қара.');
     }finally{coinSubmitting=false;}
    }
    else if(action==='coin-resolve'){if(!coinData?.admin)return;const reject=target.dataset.status==='rejected';openModal(`<h2 id="modal-title">${reject?'Сыйлықтан бас тарту':'Берілгенін растау'}</h2><p>${reject?'Токен толық қайтарылады. Сол сыйлық әлі сөреде болса, саны қалпына келеді.':'Нақты берілген сыйлықты ғана раста. Бұл әрекет токенді қайта шегермейді.'}</p><label class="field">${reject?'Себебі':'Берілгені туралы белгі'}<input id="coin-resolution" maxlength="200"></label><p id="coin-action-error" class="error" role="alert"></p><div class="dialog-actions">${button('Қайту','close-modal','secondary')}${button('Растау','coin-confirm-resolve','','data-id="'+esc(target.dataset.id)+'" data-status="'+esc(target.dataset.status)+'"')}</div>`);}
    else if(action==='coin-confirm-resolve'){target.disabled=true;try{await(await coinApi()).resolveExchange(target.dataset.id,target.dataset.status,$('#coin-resolution').value);closeModal();await loadCoins();render();}catch(e){$('#coin-action-error').textContent=e.message;target.disabled=false;}}
    else if(action==='subscribe-review')subscriptionModal(target.dataset.tier);
    else if(action==='setup-focus'){if(hasPro())setup('focus');else subscriptionModal('pro');}
    else if(action==='check-review'){await refreshWallet();render();if(!hasReview())showToast('Жазылым әзірге расталмады','Төлем расталған соң осы батырманы қайта бас.');else if(result)observeMetric('review_open',result.id);}
    else if(action==='promo-apply')return applyPromo(target);
    else if(action==='buy-package')return packageModal(target.dataset.package);
    else if(action==='buy-review'){
     if(walletState?.telegram!==true){closeModal();go('profile');return;}
     target.disabled=true;
     try{
      const box=modal.querySelector('.promo-box'),promo=quotes.get(box);
      if(box&&box.querySelector('input').value.trim()&&(!promo||promo.promoCode!==box.querySelector('input').value.trim().toUpperCase())){
       throw Error('Промокодты қолдан немесе жолды тазала.');
      }
      const c=await cloud(),created=await c.createPayment(target.dataset.package,{throughSupport:true,promo});
      if(created.reused)showToast('Ашық өтінім бар','Қолдауға осы өтінім бойынша жаз.');
      closeModal();go('payments');await loadPayments();render();
      $('.payment-active')?.scrollIntoView?.({block:'start'});
     }catch(error){
      const inline=$('#subscription-error');
      if(inline)inline.textContent=cloudModule?.errorMessage(error)||error.message;
      else throw error;
     }finally{if(target.isConnected)target.disabled=false;}
    }
    else if(action==='submit-payment'){target.disabled=true;await (await cloud()).changePayment(target.dataset.code,'submitted');await loadPayments();render();showToast('Тексеруге жіберілді','Ақша түскені расталғанда сатып алым қосылады.');}
    else if(action==='cancel-payment'){openModal(`<h2 id="modal-title">Өтінімді жабу</h2><p>Егер ақшаны аударып қойсаң, өтінімді жаппа. «Төледім» батырмасын бас.</p><div class="dialog-actions">${button('Қайту','close-modal','secondary')}${button('Аударған жоқпын — жабу','confirm-cancel','secondary','data-code="'+esc(target.dataset.code)+'"')}</div>`);}
    else if(action==='confirm-cancel'){target.disabled=true;await (await cloud()).changePayment(target.dataset.code,'canceled');closeModal();await loadPayments();render();}
    else if(action==='refresh-payments'){target.disabled=true;await refreshWallet();await loadPayments();render();}
    else if(action==='copy-support-code'){if(walletState?.telegram===true)await copyPayment(walletState.uid);}
    else if(action==='review-payment')reviewPayment(target.dataset.code);
    else if(action==='reject-payment')reviewPayment(target.dataset.code,true);
    else if(action==='confirm-payment'||action==='confirm-rejection'){
      const error=$('#payment-action-error');
      try{if(action==='confirm-payment'&&!$('#bank-confirmed')?.checked)throw new Error('Алдымен төлемнің түскенін тексеріп, белгі қойыңыз.');target.disabled=true;
       const c=await cloud();if(action==='confirm-payment')await c.approvePayment(target.dataset.code,$('#bank-reference').value);else await c.rejectPayment(target.dataset.code,$('#rejection-reason').value);
       closeModal();await refreshWallet();await loadPayments();render();showToast(action==='confirm-payment'?'Төлем расталды':'Өтінім расталмады');
      }catch(e){if(error)error.textContent=cloudModule?.errorMessage(e)||e.message;target.disabled=false;}
    }
    else if(action==='five-start')await startDrill(target,fiveRound());
    else if(action==='drill-open')chooseDrillSubject(drill?.subject);
    else if(action==='drill-start')await startDrill(target);
    else if(action.startsWith('drill-'))drillAction(action,target);
    else if(action.startsWith('setup-'))setup(action.slice(6));
    else if(action==='question-map')questionMap();
    else if(action==='map-filter'){questionMap(target.dataset.filter);$(`[data-filter="${target.dataset.filter}"]`)?.focus({preventScroll:true});}
    else if(action==='review-unanswered')questionMap('unanswered');
    else if(action==='map-jump'){closeModal();navigateQuestion(Number(target.dataset.index));}
    else if(action==='question-catalog'&&bankSummary)openModal(`<div class="row between"><h2 id="modal-title">Сұрақтар қоры</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div><p>Әр пәнде кемінде 500 сұрақ. Толық тест: 10% жеңіл, 40% орташа, 50% күрделі.</p><div class="catalog-list">${Object.entries(bankSummary.subjects).map(([s,count])=>`<div><span>${esc(SUBJECTS[s])}</span><strong>${String(count).replace(/\B(?=(\d{3})+(?!\d))/g,' ')}</strong></div>`).join('')}</div>`);
    else if(action==='help')helpModal();
    else if(action==='profiles')await profilesModal(target.dataset.fromTest==='true');
    else if(action==='save-profiles')await saveProfile(target);
    else if(action==='close-modal')closeModal();
    else if(action==='start')await startTest(target.dataset.mode,target.dataset.subject,target.dataset.topic);
    else if(action==='start-reward')await startTest(target.dataset.mode,'','',true);
    else if(action==='activate-pending')await recoverPendingStart();
    else if(action==='resume'){if(session?.activation==='pending')await recoverPendingStart();else{closeModal();go('exam');tick();}}
    else if(action==='discard-active'){if(session?.activation==='pending'){pendingStartModal();return;}const old=session;try{persistActive(null);session=null;}catch(error){session=old;throw error;}closeModal();render();showToast('Аяқталмаған тест жабылды','Жұмсалған толық тест бонусы қайтарылмайды.');}
    else if(action==='answer'){if(!session||session.activation==='pending'||session.rewardLocked)return;if(Date.now()>=session.endsAt){finishTest(true);return;}const q=session.questions[session.index],values=session.answers[q.id]||[],chosen=target.dataset.option;session.answers[q.id]=isMulti(q)?values.includes(chosen)?values.filter(v=>v!==chosen):[...values,chosen]:[chosen];saveSession();if(matchMode(session.mode)&&!values.includes(chosen))matchCue('answer');render();$(`[data-option="${chosen}"]`)?.focus({preventScroll:true});}
    else if(action==='previous')navigateQuestion(session.index-1);
    else if(action==='next')navigateQuestion(session.index+1);
    else if(action==='jump')navigateQuestion(Number(target.dataset.index));
    else if(action==='jump-subject')navigateQuestion(session.questions.findIndex(q=>q.subject===target.dataset.subject));
    else if(action==='flag'){const id=session.questions[session.index].id;session.flagged=session.flagged.includes(id)?session.flagged.filter(x=>x!==id):[...session.flagged,id];saveSession();render();$('[data-action="flag"]')?.focus({preventScroll:true});}
    else if(action==='finish')finishPrompt();
    else if(action==='confirm-finish')await finishTest();
    else if(action==='leave-exam'){openModal(`<h2 id="modal-title">Жауаптарың сақталды</h2><p>Басты бетке оралып, кейін жалғастыра аласың. Тест уақыты тоқтамайды.</p><div class="dialog-actions">${button('Тестке қайту','close-modal','secondary')}${button('Басты бетке','leave-confirmed')}</div>`);}
    else if(action==='leave-confirmed'){closeModal();go('home');}
    else if(action==='view-result'){reviewVerified=false;result=history.find(a=>a.id===target.dataset.id);page='result';render();window.scrollTo(0,0);await refreshWallet();if(page==='result'){render();if(result&&hasReview())observeMetric('review_open',result.id);}}
    else if(action==='spec-topics')openTopicRoad($('#setup-subject')?.value);
    else if(action==='topic-practice'){
     if(isLearningSubject(target.dataset.subject)&&UNT_SPECIFICATION[target.dataset.subject].topics.some(unit=>unit.id===target.dataset.topic))openTopicRoad(target.dataset.subject,target.dataset.topic);
     else setup('topic',target.dataset.subject,target.dataset.topic);
    }
    else if(action==='open-topic-road')openTopicRoad();
    else if(action==='topic-subject'){
     const {subject}=target.dataset;
     if(!isLearningSubject(subject))return;
     if(subject!==roadUnit().subject){selectRoadUnit(subject);render();}
     if(window.matchMedia?.('(max-width: 949px)').matches){
      const heading=$('#topic-road-subject');
      heading?.focus({preventScroll:true});
      heading?.scrollIntoView({block:'start'});
     }else $(`.topic-subject[data-subject="${subject}"]`)?.focus({preventScroll:true});
    }
    else if(action==='topic-picker')openTopicPicker();
    else if(action==='topic-filter'){
     for(const filter of modal.querySelectorAll('[data-action="topic-filter"]'))filter.setAttribute('aria-pressed',filter===target);
     filterTopicPicker();
    }
    else if(action==='topic-pick'||action==='topic-next')showRoadTopic(target.dataset.topic);
    else if(action==='topic-read'){const {subject,unit}=roadUnit();saveTopicStage(subject,unit.id,'read');render();$('.topic-stage.is-current button')?.focus();}
    else if(action==='topic-quiz'){const {subject,unit}=roadUnit();if(topicRoadProgress(subject,unit.id).read)await startTopicQuiz(subject,unit);}
    else if(action==='topic-test'){const {subject,unit}=roadUnit();if((topicRoadProgress(subject,unit.id).quiz??0)>=60)setup('topic',subject,unit.id,true);}
    else if(action==='study-continue')await continueStudy();
    else if(action==='study-retry')await loadMaterials(true);
    else if(action==='study-toggle')toggleStudyLesson(target);
    else if(action==='study-complete')completeStudyLesson(target.dataset.id);
    else if(action==='material-practice')setup('subject',target.dataset.subject);
    else if(action==='dismiss-toast')$('#toast').hidden=true;
    else if(action==='refresh-wallet'){target.disabled=true;await refreshWallet();render();}
    else if(action==='open-telegram'){const url=target.getAttribute('href');if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(url);else window.open(url,'_blank','noopener,noreferrer');}
    else if(action==='copy-link'){await copyInvite();}
    else if(action==='share-link'){const url=$('#share-link').value,text='TALAPKER-де бірге ҰБТ-ға дайындалайық! Тіркеліп, алғашқы тегін тестіңді тапсыр.';if(navigator.share){try{await navigator.share({title:'TALAPKER',text,url});}catch(e){if(e.name!=='AbortError')await copyInvite();}}else await copyInvite();}
  }catch(error){const message=cloudModule?.errorMessage(error)||error.message;showToast('',message);}finally{if(target.isConnected&&['training-refresh','training-toggle-group','coin-refresh','verify','resend','refresh-wallet','buy-package','submit-payment','refresh-payments','confirm-cancel'].includes(action))target.disabled=false;}
});
async function copyInvite(){const input=$('#share-link');try{await navigator.clipboard.writeText(input.value);showToast('Сілтеме көшірілді','Енді оны досыңа жібере аласың.');}catch{input.focus();input.select();showToast('Сілтемені белгіледім','Көшіріп, досыңа жіберіңіз.');}}
document.addEventListener('change',event=>{
  if(event.target.name==='appearance'){companion.setAppearance(event.target.value);event.target.closest('.appearance').querySelector('.profile-note')?.remove();return;}
 const {id,value,checked}=event.target;
 if(id==='setup-subject'){
  const lessons=modal.querySelector('[data-prep-subjects]');
  if(lessons){lessons.dataset.prepSubjects=value;refreshPreparation();}
 }
 if(id==='arena-review-subject')$('#arena-review-topic').innerHTML=arenaTopicOptions(value);
 if(id==='arena-review-subject'||id==='arena-review-topic')$('#arena-review-note').textContent=ARENA_STUDY_NOTES[$('#arena-review-topic').value]||'';
 if(id==='motivation-setting')write('motivations',checked);
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();quizTick();}});
window.addEventListener('beforeunload',event=>{if(session&&page==='exam'||quizSession&&page==='quiz'){event.preventDefault();event.returnValue='';}});
document.addEventListener('input',event=>{
 if(event.target.id==='topic-picker-search')filterTopicPicker();
 else if(page==='live')live.edit(event.target.id,event.target.value);
});
document.addEventListener('submit',event=>{
 if(event.target.id==='pet-name-form'){companion.submitName(event);return;}
 if(page!=='live'||event.target.id!=='live-join-form')return;
 event.preventDefault();
 primeMatchAudio();
 live.enter($('#live-name').value,$('#live-code').value.toUpperCase().replace(/\s/g,''));
});
// The home screen shares its URL with in-app views, so a reload starts at its own top.
if(page==='home'){window.history.scrollRestoration='manual';window.scrollTo(0,0);}
render();showPromo();setInterval(()=>{tick();quizTick();planner.tick();if(page==='live')live.tick(document);},1000);setTimeout(()=>{tick();quizTick();},0);
// Cloud authentication loads independently; offline practice never waits for it.
async function refreshPageData(destination){
 if(destination==='family')await family.refresh();
 else if(destination==='city')await city.arrive(liveInvite);
 else if(['home','more'].includes(destination)){void news.refresh();await loadGameHub();}
 else if(destination==='competitions')await loadCompetitions();
 else if(destination==='training')await Promise.all([loadTraining(),loadGameHub()]);
 else if(destination==='admin-metrics')await loadAdminMetrics();
 else if(destination==='coins')await loadCoins();
 else if(destination==='payments'||destination==='admin')await loadPayments();
 else if(destination==='topic-road'&&!materialCache)await loadMaterials();
 if(page===destination&&page!=='exam'&&(page!=='quiz'||!quizSession)&&!modal.open)render();
}
const entryPage=page;
if(['home','more','news'].includes(page))void news.refresh();
setInterval(()=>{if(!document.hidden&&page==='news')void news.refresh();},300000);
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&page==='family')void family.refresh();
 if(!document.hidden&&['home','more','news'].includes(page))void news.refresh();
});
refreshWallet().then(()=>{if(page===entryPage)return refreshPageData(entryPage);});
if(['home','welcome','materials'].includes(page))loadMaterials();

fetch('data/catalog.json?v=40').then(r=>{if(!r.ok)throw new Error('catalog');return r.json();}).then(data=>{bankSummary=data;if(page==='more'&&!modal.open)render();}).catch(()=>{});

modal.addEventListener('cancel',event=>{if(startOperation?.phase==='activating'||modal.querySelector('[data-initial-profile]'))event.preventDefault();else cancelLoadingStart();});
modal.addEventListener('close',()=>{if(!modal.open){const stepped=drill?.step,waiting=roadWaiting;roadWaiting=false;drill=null;modal.classList.remove('drill-dialog');if(stepped&&['home','path'].includes(page)){if(pathJust)pathDrawing=Date.now()+1500;render();$('.path-row:is(.just-done, .is-now)')?.scrollIntoView?.({block:'center',behavior:'instant'});}else if(waiting&&['home','path','topic-road'].includes(page)||modal.querySelector('.rise-logic,.world-receipt')&&['companion','home','more'].includes(page))render();}cancelLoadingStart();syncProfileNamePrompt();syncInitialProfile();});
document.addEventListener('toggle',event=>{const el=event.target;if(page==='exam'&&session&&el.isConnected&&el.matches?.('.shared-context[data-context-key]')){session.contextOpen||={};session.contextOpen[el.dataset.contextKey]=el.open;try{saveSession();}catch(error){showToast('Мәтін күйі сақталмады',error.message);}}},true);

function helpModal(){openModal(`<h2 id="modal-title">Көмек және қолдау</h2><p><b>Тегін жаттығулар.</b> «Бірден тексеру» режимінде әр жауаптан кейін түсіндірме шығады. Диагностикада, күндік және тақырыптық тестте, қателерді қайталағанда талдау тегін.</p><p><b>Жазылым.</b> Plus 30 күнге ${formatKzt(SUBSCRIPTION_PLANS[0].amountKzt)}, күніне 5 толық тест. Pro 30 күнге ${formatKzt(SUBSCRIPTION_PLANS[1].amountKzt)}, күніне 10 тест, апталық салыстыру және жеке жаттығу. Екі жазылымда да дұрыс жауаптар мен түсіндірмелер ашылады. Лимит Алматы уақытымен 00:00-де жаңарады, автоматты ақша алынбайды.</p><p><b>Толық тест</b> — 120 сұрақ, 240 минут. Қысқа тесттер тегін, толық тестке 1 қолжетімділік жұмсалады. Тест жалғасып тұрғанда таймер тоқтамайды.</p><p><b>Дос шақыру:</b> досың жеке сілтемеңмен алғаш Telegram арқылы тіркелгенде +20 токен беріледі.</p><p><b>Нәтиже:</b> жауаптар мен статистика осы құрылғыда сақталады. Браузер деректерін тазартсаң, жергілікті тарих өшеді. Сатып алған тесттер мен бонустар Telegram аккаунтыңда қалады.</p><p><b>Төлем.</b> Пакетті таңда да, «Қолдауға жазу» батырмасымен өтінімді жібер. Сатып алым төлем расталғанда қосылады.</p><p>Сұрақтағы қатені хабарлағанда пәнін, сұрақ мәтінін және қажет болса скриншотын жібер. Карта деректерін немесе SMS кодты жіберме.</p><div class="dialog-actions"><a class="btn secondary" href="${supportChat}" data-action="open-telegram">@ltls777 · қолдау</a>${button('Түсінікті','close-modal')}</div>`);}
function syncTelegramNavigation(){
 const app=window.Telegram?.WebApp;if(!app||app.platform==='unknown')return;
 try{if(app.isVersionAtLeast?.('6.1')){if(['home','welcome'].includes(page))app.BackButton?.hide();else app.BackButton?.show();}if(app.isVersionAtLeast?.('6.2')){if(page==='exam'&&session||page==='quiz'&&quizSession||page==='companion'&&companion.hasActiveGame())app.enableClosingConfirmation?.();else app.disableClosingConfirmation?.();}}catch{}
}
window.Telegram?.WebApp?.onEvent?.('backButtonClicked',()=>{
 if(startOperation?.phase==='activating'||$('#profile-name-prompt')?.open||modal.querySelector('[data-initial-profile]'))return;
 if($('#promo')){$('#promo').close();return;}
 if(modal.open){closeModal();return;}
 if(page==='coins'&&coinTab==='shop'&&appleCollection){appleCollection=false;render();return;}
 if(page==='city'){companion.open('games');return;}
 if(page==='album'){album.back();return;}
 if(page==='companion'){companion.back();return;}
 if(page==='quiz'){const leave=$('[data-action="quiz-leave"]');if(leave)leave.click();else go('home');return;}if(page==='exam'){$('[data-action="leave-exam"]')?.click();return;}if(page==='live'){go('training');return;}
 go(parentPage());
});


function coinApi(){return import('./coins.js?v=34');}
async function loadCoins(){
 const version=++coinLoadVersion,owner=walletState?.uid;
 coinError='';
 if(!owner){coinData=null;return;}
 if(coinData?.uid!==owner)coinData=null;
 try{
  const data=await(await coinApi()).coinState();
  if(version!==coinLoadVersion||owner!==walletState?.uid||(data.uid&&data.uid!==owner))return;
  coinData={...data,uid:owner};
  // A confirmed order may already be on the server when the app reopens.
  const confirmed=new Set(data.orders.map(order=>order.id));
  for(const prize of new Set(data.orders.map(order=>order.prizeId||order.kind))){
   const key='exchange_'+owner+'_'+prize;
   if(confirmed.has(read(key,''))){
    try{localStorage.removeItem('talapker_'+key);}catch{}
    if(page==='coins')coinTab='orders';
   }
  }
 }catch(e){
  if(version===coinLoadVersion&&owner===walletState?.uid){coinData=null;coinError=cloudModule?.errorMessage(e)||e.message;}
 }
}
function coinNumber(n){return Number(n||0).toLocaleString('kk-KZ');}
function prizePhoto(prize){
 const uploaded=safePrizeUrl(prize.imageUrl),image=uploaded||prize.catalogPhoto;
 if(!image)return `<div class="prize-illustration" aria-hidden="true"><span class="coin-emoji">${esc(prize.emoji||'🎁')}</span></div>`;
 const fallback=uploaded&&prize.catalogPhoto?` data-fallback="${esc(prize.catalogPhoto)}"`:'';
 return `<div class="prize-photo"><span class="coin-emoji" aria-hidden="true">${esc(prize.emoji||'🎁')}</span><img src="${esc(image)}" alt="${esc(prize.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${fallback}></div>`;
}
root.addEventListener('error',event=>{
 const img=event.target;
 if(!img.matches?.('.prize-photo img'))return;
 if(img.dataset.fallback){
  const fallback=img.dataset.fallback;
  delete img.dataset.fallback;
  img.src=fallback;
 }else img.hidden=true;
},true);
function deliveryFields(){
 return `<fieldset class="delivery-fields"><legend>Жеткізу мекенжайы</legend>
  <label class="field">Алушының аты-жөні<input name="recipient" autocomplete="shipping name" maxlength="80" required></label>
  <label class="field">Телефон<input name="phone" type="tel" autocomplete="shipping tel" maxlength="24" placeholder="+7 700 000 00 00" required></label>
  <label class="field">Қала немесе елді мекен<input name="locality" autocomplete="shipping address-level2" maxlength="100" required></label>
  <label class="field">Көше, үй, пәтер<input name="address" autocomplete="shipping street-address" maxlength="200" required></label>
  <label class="field">Пошта индексі<input name="postalCode" autocomplete="shipping postal-code" autocapitalize="characters" placeholder="050000 немесе Z11C9H6" maxlength="7" required></label>
 </fieldset>`;
}
function deliverySummary(delivery){
 if(!delivery)return '';
 return `<details class="order-delivery"><summary>Жеткізу мекенжайы</summary>
  <p>${esc(delivery.recipient)} · ${esc(delivery.phone)}<br>${esc(delivery.locality)}, ${esc(delivery.address)}${delivery.postalCode?', '+esc(delivery.postalCode):''}</p>
 </details>`;
}
function prizeOrderLock(prize,data,missing){
 if(prize.placeholder)return 'Тапсырыс әлі ашылмады';
 if(prize.stock<=0)return 'Қорда жоқ';
 if(!data)return 'Тапсырыс беру үшін Telegram арқылы кіріп, балансыңды жүкте.';
 if(!data.canRedeemPrizes)return 'Ақылы Plus немесе Pro жазылымы қажет.';
 if(!prizeReady(data.prizeProgress,prize.id))return prizeMinimumDays(prize.id)+' күндік шарт әлі орындалмады.';
 if(missing)return 'Тағы '+coinNumber(missing)+' токен қажет.';
 return '';
}
function prizeTokenCost(prize){return prize.placeholder?STARTER_PRIZE_PRICES[prize.id]:prize.cost;}
function coinPrizeCard(prize,data){
 const cost=prizeTokenCost(prize);
 const price=cost?`${prize.listCost?'<small>Қала · −5% · <s>'+coinNumber(prize.listCost)+'</s></small>':''}<div class="exchange-price">${tokenMark}<strong>${coinNumber(cost)}</strong> токен</div>`:'';
 const missing=data&&cost?Math.max(0,cost-data.wallet.balance):0;
 const specs=prize.description?`<p class="prize-description">${esc(prize.description)}</p>`:'';
 const prizeAttr='data-prize="'+esc(prize.id)+'"';
 if(prize.stock===undefined){
  return `<article class="card coin-prize"><div class="bonus-art ${prize.id==='review7'?'plus-pass':''}" aria-hidden="true"><span class="bonus-ticket">${icon(prize.id==='review7'?'layers':'test')}<i></i></span></div><h3>${esc(prize.title)}</h3>${specs}<small>Бірден қосылады</small>${price}${missing?`<small class="exchange-shortfall">Тағы ${coinNumber(missing)} токен қажет</small>`:''}${button('Айырбастау','coin-exchange',missing||!data?'secondary':'',prizeAttr+(!data?' disabled':''))}</article>`;
 }
 const lock=prizeOrderLock(prize,data,missing);
 const goalSelected=data&&selectedGoal(data.prizes)?.id===prize.id;
 const goalLabel=goalSelected?'Мақсатым':'Мақсат етіп таңдау';
 const goal=data&&prize.stock>0?`<button type="button" class="prize-goal" data-action="goal-set" data-id="${esc(prize.id)}" aria-pressed="${!!goalSelected}" aria-label="${goalLabel}" title="${goalLabel}">${icon('target')}</button>`:'';
 const source=safePrizeUrl(prize.productUrl);
 const kaspi=prize.placeholder?safePrizeUrl(prize.kaspiUrl):'';
 const details=`<details class="prize-specs"><summary>Толығырақ</summary><div class="prize-detail-content">
  ${lock?`<p>${esc(lock)}</p>`:''}
  ${prize.placeholder?'':`<small>Қалғаны <strong>${coinNumber(prize.stock)} дана</strong></small>`}
  ${specs}
  ${source?`<a class="prize-source" href="${esc(source)}" target="_blank" rel="noopener noreferrer">${prize.placeholder?'Өндіруші сипаттамасы':'Тауар беті'}</a>`:''}
  ${kaspi?`<a class="prize-source" href="${esc(kaspi)}" target="_blank" rel="noopener noreferrer">${prize.kaspiPrice?'Kaspi · шамамен '+coinNumber(prize.kaspiPrice)+' ₸':'Kaspi-де бағасын көру'}</a>`:''}
 </div></details>`;
 return `<article class="card coin-prize physical-prize ${prize.placeholder?'prize-placeholder':''}">
  <div class="prize-media">${prizePhoto(prize)}${goal}${lock?`<span class="prize-lock" role="img" aria-label="${esc(lock)}" title="${esc(lock)}">${icon('lock')}</span>`:''}</div>
  <h3>${esc(prize.title)}</h3>${details}${price}
  ${button('Тапсырыс беру','coin-exchange','prize-order','type="button" '+prizeAttr+(lock?' disabled':''))}
 </article>`;
}
function studyRewardsView(){
 const plus=studyRewardDaysFor('plus'),pro=studyRewardDaysFor('pro');
 const limit=STUDY_REWARD_LIMITS[currentTier()||'free'];
 return `<section class="card coin-earn">
  <h2>Тест балы токенге қалай айналады?</h2>
  <div class="reward-table"><table><thead><tr><th scope="col">Нәтиже</th><th scope="col">Толық ҰБТ</th><th scope="col">Пәндік тест</th></tr></thead>
   <tbody>${[[60,'60–74%'],[75,'75–89%'],[90,'90–100%']].map(([minimum,label])=>`<tr><th scope="row">${label}</th><td>+${assessmentPoints('full',minimum,100)}</td><td>+${assessmentPoints('subject',minimum,100)}</td></tr>`).join('')}</tbody></table></div>
  <p class="profile-note">«Токенге тапсыру» нұсқасын таңда. Өту шегі 60%. Тесттен жиналатын бүгінгі шек — ${limit} токен.</p>
  <details class="reward-explainer"><summary>Сыйлыққа қанша күнде жетемін?</summary><p>Samsung Galaxy Buds FE межесі — ${coinNumber(REWARD_GOAL_COST)} токен. Күндік шекті толық жинасаң, Plus-пен ${plus} оқу күні, Pro-мен ${pro} оқу күні керек. Шақыру мен жарыс бонусы бұл есепке кірмейді.</p></details>
 </section>`;
}
function tokenSourcesView(){
 const source=(symbol,amount,title,condition,action,extra='')=>
  `<button type="button" class="reward-source" data-action="${action}" ${extra}>
   <span class="reward-source-top"><span class="reward-source-icon">${icon(symbol)}</span><b>${tokenMark}${amount}</b></span>
   <strong>${title}</strong><small>${condition}</small><span class="reward-source-arrow">${icon('chevron')}</span></button>`;
 const to=page=>`data-page="${page}"`;
 return `<section class="reward-board" aria-labelledby="reward-board-title">
  <header class="reward-board-header"><span class="reward-board-coin">${tokenMark}</span><div><h2 id="reward-board-title">Токен жинау</h2><p>Жинаған токендеріңді сыйлыққа айырбаста.</p></div></header>
  <h3>Күн сайын</h3><div class="reward-source-grid">
   ${source('target','+5','Күндік 5 сұрақ','Бәріне жауап беріп, нәтижені раста.','nav',to('training'))}
   ${source('bolt','+1–'+DAILY_QUIZ_MAXIMUM,'Күндік квиз бонусы','6–7 дұрыс жауап = 1, 8 = 2, 9–10 = 3.','quiz-bonus-open')}
  </div>
  <h3>Тест тапсыру</h3><div class="reward-source-grid">
   ${source('test','+4–12','Толық ҰБТ','Кемінде 60% және «Токенге тапсыру».','setup-full')}
   ${source('book','+2–6','Пәндік тест','Кемінде 60% және «Токенге тапсыру».','setup-subject')}
  </div>
  <h3>Қосымша бонустар</h3><div class="reward-source-grid">
   ${source('flame','+30','Марафон','Әр 7 аяқталған күндік миссия үшін.','nav',to('training'))}
   ${source('share','+20','Дос шақыру','Досың сілтемеңмен алғаш тіркелгенде.','nav',to('invite'))}
   ${source('spark','+'+COMPETITION_REWARDS.week,'Апта жеңімпазы','Апталық рейтингте 1‑орын.','nav',to('competitions')+' data-period="week"')}
   ${source('spark','+'+COMPETITION_REWARDS.month,'Ай жеңімпазы','Айлық рейтингте 1‑орын.','nav',to('competitions')+' data-period="month"')}
  </div>
  <p class="reward-board-note">${icon('chart')} Жарыста әр дұрыс жауап 1 рейтинг ұпайын береді. Жеңімпаздың жүлдесі токен балансына түседі.</p>
 </section>${studyRewardsView()}`;
}
function prizeUnlockView(progress){
 const days=PRIZE_MIN_DAYS;
 return `<details class="card prize-unlock"><summary>Заттай сыйлық алу шарттары <small>${progress?progress.active+' / '+days+' күн':days+' күн'}</small></summary><div class="unlock-body">
  <p class="profile-note">Алғашқы сыйлықтар тіркелгенге ${STARTER_PRIZE_DAYS} күн толып, ${STARTER_PRIZE_DAYS} күндік тапсырма орындалғанда ашылады. Қалған сыйлықтарға ${days} күн және ${days} тапсырма қажет. Заттай сыйлық үшін кемінде бір рет ақылы Plus немесе Pro сатып алу керек.</p>
  ${progress?`<div class="row between"><strong>Орындалған күндік тапсырмалар</strong><span>${progress.active} / ${days}</span></div>
   <progress aria-label="Орындалған күндік тапсырмалар" value="${progress.active}" max="${days}"></progress>
   <small class="profile-note">Тіркелгеннен бері ${progress.elapsed} / ${days} күн · Үзіліс прогресті өшірмейді.</small>
   ${progress.ready?'':button('Күндік тапсырмаға өту','nav','secondary small','data-page="training"')}`:''}
  <small class="profile-note">${days} күнде тапсырма, квиз және марафоннан ${coinNumber(PRIZE_BASE_TOKENS)} токенге дейін. Шақырған әр тіркелген дос үшін тағы 20 токен қосылады.</small>
 </div></details>`;
}
function coinsView(){
 const data=coinData?.uid===walletState?.uid?coinData:null,admin=data?.admin===true,activeTab=coinTab==='admin'&&!admin?'shop':coinTab;
 const tabs=[['shop','Сөре','gift'],['earn','Жинау','spark'],['orders','Өтінімдер','test'],['history','Тарих','clock'],...(admin?[['admin','Әкімші','grid']]:[])];
 const card=p=>coinPrizeCard(p,data);
 const shelf=prizeShelf(data?.prizes||[]).map(prize=>{
  const tokens=prizeTokenCost(prize),reference=prize.kaspiPrice;
  // Show premium catalog previews first and keep tenge estimates separate from token prices.
  return {prize,group:tokens?1:reference?0:2,price:tokens||reference||0};
 }).sort((a,b)=>a.group-b.group||b.price-a.price).map(item=>item.prize);
 const status=o=>({requested:'Өтінім қабылданды',fulfilled:'Берілді',rejected:'Бас тартылды · токен қайтарылды'}[o.status]||o.status);
 const orders=(items,controls=false)=>items.length?items.map(o=>`<article class="card coin-order"><div class="row between"><h3>${esc(o.title)}</h3><span class="chip ${o.status==='rejected'?'peach':'purple'}">${status(o)}</span></div><p class="profile-note">${coinNumber(o.cost)} токен · ${moneyDate(o.createdAt)}<br>Код: <span class="coin-order-id">${esc(o.id)}</span></p>${o.note?`<p>${esc(o.note)}</p>`:''}${deliverySummary(o.delivery)}${controls?`<p class="profile-note">Аккаунт: ${esc(o.uid)}</p><div class="account-actions">${button('Берілгенін растау','coin-resolve','','data-id="'+esc(o.id)+'" data-status="fulfilled"')}${button('Бас тарту және қайтару','coin-resolve','secondary','data-id="'+esc(o.id)+'" data-status="rejected"')}</div>`:o.kind==='physical'&&o.status==='requested'?`<p class="profile-note">${o.delivery?'Өтінім әкімшіге жіберілді. Жеткізу үшін көрсетілген телефон арқылы хабарласады.':'Сыйлықты алу үшін кодты қолдауға жібер.'}</p><a class="btn secondary small" href="https://t.me/ltls777?text=${encodeURIComponent('TALAPKER сыйлық өтінімім: '+o.id)}" data-action="open-telegram">Қолдауға жазу</a>`:''}</article>`).join(''):'<div class="card empty"><h3>Әзірге өтінім жоқ</h3><p>Токен жинап, өзіңе ұнаған сыйлыққа айырбаста.</p></div>';
 const labels={city:'Қала банкі · 5%',quiz:'Квиз Arena',competition:'Жарыс жеңімпазы',daily:'Күндік тапсырма / марафон',referral:'Дос тіркелді',marathon:'7 күндік марафон',exam:'Жоғары балл сыйлығы',spend:'Сыйлыққа айырбастау',refund:'Токен қайтарылды'};
 const bonuses=`<div class="section-title"><h2>Платформа бонустары</h2></div><section class="coin-prize-grid bonus-shelf">${[...BUILTIN_PRIZES].sort((a,b)=>b.cost-a.cost).map(card).join('')}</section>`;
 const prizeOffer=data?.canRedeemPrizes?'':planPrompt('Заттай сыйлыққа ақылы жазылым қажет',
  'Кемінде бір рет ақылы Plus немесе Pro ал. Айырбастау үшін күндік тапсырма, токен және қор шарттары да орындалуы керек.',{symbol:'gift'});
 const walletPanel=`<section class="coin-hero"><div class="coin-wallet"><small>Сенің балансың</small><strong>${data?coinNumber(data.wallet.balance):'—'} <span>токен</span></strong>${walletState?button(icon('refresh')+' Жаңарту','coin-refresh','secondary small'):`<a class="btn secondary small" href="${telegramUrl(read('pendingInvite',''))}" data-action="open-telegram">Telegram арқылы кіру</a>`}</div><div class="wallet-art" aria-hidden="true">${tokenMark}${tokenMark}${tokenMark}</div></section>`;
 const catalogBalance=data?`<span class="catalog-balance" role="group" aria-label="Баланс">${tokenMark}<strong>${coinNumber(data.wallet.balance)}</strong><span>токен</span></span>`:'';
 const apple=shelf.filter(p=>p.apple).sort((a,b)=>Number(!!b.recent)-Number(!!a.recent));
 const selected=appleCollection&&apple.length>0;
 const visiblePrizes=selected?apple:shelf;
 const feature=apple.length?`<button class="apple-collection" type="button" data-action="apple-collection" aria-pressed="${selected}" aria-controls="physical-prizes">
  <span class="apple-copy"><strong>Apple топтамасы</strong><span>${selected?'Барлығын көрсету':apple.length+' сыйлықты көру'} ${icon(selected?'back':'arrow')}</span></span>
  <span class="apple-products" aria-hidden="true"><img src="prize-photos/apple-watch-s12.webp" alt=""><img src="prize-photos/airpods-pro-3.webp" alt=""></span>
 </button>`:'';
 const physicalShelf=`${feature}<div class="section-title prize-catalog-heading"><h2 id="prize-catalog-title">${selected?'Apple сыйлықтары':'Заттай сыйлықтар'}</h2>${catalogBalance}</div>
 <section id="physical-prizes" class="coin-prize-grid physical-shelf" aria-labelledby="prize-catalog-title">${visiblePrizes.map(card).join('')}</section>
 ${visiblePrizes.some(p=>p.placeholder&&p.kaspiPrice)?'<p class="profile-note catalog-note">Kaspi бағасы анықтама үшін берілген. Ол қала мен сатушыға қарай өзгеруі мүмкін.</p>':''}`;
 const content=activeTab==='shop'?`${physicalShelf}
 <div class="prize-catalog-info">${prizeUnlockView(data?.prizeProgress)}${prizeOffer}${selectedGoal(data?.prizes||[])?goalView(data.prizes):''}${walletPanel}</div>
 ${bonuses}`:activeTab==='earn'?tokenSourcesView():activeTab==='orders'?`<section class="stack">${orders(data?.orders||[])}</section>`:activeTab==='history'?`<section class="card">${data?.events.length?data.events.map(e=>`<div class="coin-event"><div><h3>${labels[e.kind]||'Операция'}</h3><small>${moneyDate(e.createdAt)}</small></div><strong class="${e.delta>0?'coin-positive':''}">${e.delta>0?'+':''}${coinNumber(e.delta)}</strong></div>`).join(''):'<div class="empty"><h3>Алғашқы токеніңді жина</h3><p>Дос шақыр, күндік тапсырманы орында немесе Квиз Arena ойна.</p></div>'}</section>`:`<div class="row between"><h2>Сыйлықтар</h2>${button('Сыйлық қосу','coin-edit-prize','','data-id=""')}</div><p class="profile-note">Орынды ашып, тауар сілтемесін енгізіңіз. Деректерді жүктеген соң токен бағасы мен қолдағы санын қойып, сақтаңыз.</p><section class="stack">${prizeShelf(data?.prizes||[],{admin:true}).map(p=>`<div class="card row between"><div><h3>${esc(p.title)}</h3><p class="profile-note">${PRIZE_SLOTS.includes(p.id)?PRIZE_SLOTS.indexOf(p.id)+1+'-орын · ':''}${p.placeholder?'Баға мен қорды енгіз':`${coinNumber(p.cost)} токен · ${coinNumber(p.stock)} дана · ${p.active?'Сөреде':'Жасырылған'}`}</p></div>${button(p.placeholder?'Баптау':'Өзгерту','coin-edit-prize','secondary small','data-id="'+esc(p.id)+'"')}</div>`).join('')}</section><div class="section-title"><h2>Беруді күтетін сыйлықтар</h2><small>${data?.queue.length||0} өтінім</small></div><section class="stack">${orders(data?.queue||[],true)}</section>`;
 return shell(`${['shop','earn'].includes(activeTab)?'':walletPanel}${walletState&&!data&&!coinError?'<p role="status" class="profile-note">Балансың мен сыйлықтар жүктелуде…</p>':''}${coinError?`<div class="card"><p role="alert" class="error">${esc(coinError)}</p>${button('Қайта жүктеу','coin-refresh','secondary small')}</div>`:''}<div class="coin-tabs section-actions" role="group" aria-label="Токендер мен сыйлықтар бөлімдері">${tabs.map(([id,label,symbol])=>button(icon(symbol)+'<span>'+label+'</span>','coin-tab',activeTab===id?'':'secondary','data-tab="'+id+'" aria-pressed="'+(activeTab===id)+'"')).join('')}</div>${content}<p class="notice">Токен — TALAPKER ішінде сыйлықтарға айырбастауға болатын бонус.</p>`,'Сыйлықтар');
}
function coinResult(attempt){
 if(!attempt.reward)return '';
 const earned=attempt.earnedCoins??0;
 const message=earned?('+'+earned+' токен балансыңа қосылды.'):attempt.baseCoins?'Тесттерден жинайтын бүгінгі токен шегіне жеттің.':'Токен алу үшін кемінде 60% жинау керек.';
 return `<section class="card coin-result"><h3>Тест бонусы</h3><p>${message}</p>${earned>0&&earned<attempt.baseCoins?'<small>Күндік шектің қалған бөлігі қосылды.</small>':''}</section>`;
}
function prizeModal(id){
 if(!coinData?.admin)return;
 const saved=coinData.prizes.find(prize=>prize.id===id);
 const p=saved||prizeShelf([]).find(prize=>prize.id===id);
 prizeEdit=saved||null;
 const slot=PRIZE_SLOTS.indexOf(id);
 openModal(`<h2 id="modal-title">${slot>=0?`${slot+1}-орындағы сыйлық`:p?'Сыйлықты өзгерту':'Жаңа сыйлық'}</h2>
  <label class="field">Тауар сілтемесі<input id="prize-product-url" type="url" maxlength="1600" value="${esc(p?.kaspiUrl||p?.productUrl||'')}" placeholder="https://…" inputmode="url"></label>
  ${button('Деректерді алу','coin-import-prize','secondary small')}
  <p class="profile-note">Kaspi, Sulpak немесе Technodom тауар бетінен жүктеңіз. Өрістерді қолмен де өңдеуге болады.</p>
  <p id="prize-import-status" class="profile-note" role="status"></p>
  <label class="field">Атауы<input id="prize-title" maxlength="80" value="${esc(p?.title||'')}"></label>
  <label class="field">Фото сілтемесі<input id="prize-image-url" type="url" maxlength="1600" value="${esc(p?.imageUrl||'')}" placeholder="https://…" inputmode="url"></label>
  <label class="field">Сипаттамасы мен сипаттамалары<textarea id="prize-description" maxlength="400" rows="4">${esc(p?.description||'')}</textarea></label>
  <div class="coin-form-grid"><label class="field">Бағасы, токен<input id="prize-cost" type="number" min="0" max="1000000" value="${p?.cost??''}"></label>
  <label class="field">Қолда бар саны<input id="prize-stock" type="number" min="0" max="100000" value="${p?.stock??0}"></label></div>
  <label class="field">Фото жоқ кездегі белгі<input id="prize-emoji" maxlength="12" value="${esc(p?.emoji||'🎁')}"></label>
  <label class="payment-confirm"><input id="prize-active" type="checkbox" ${p?.active!==false?'checked':''}>Сыйлық сөресінде көрсету</label>
  <p id="coin-action-error" class="error" role="alert"></p><div class="dialog-actions">${button('Болдырмау','close-modal','secondary')}${button('Сақтау','coin-save-prize','','data-id="'+esc(id||crypto.randomUUID())+'"')}</div>`);
}
async function importPrizeDetails(target){
 const input=$('#prize-product-url'),status=$('#prize-import-status'),save=$('#modal [data-action="coin-save-prize"]'),url=input.value.trim();
 target.disabled=true;save.disabled=true;status.textContent='Тауар деректері жүктелуде…';
 try{
  const product=await(await coinApi()).importPrize(url);
  if(!target.isConnected)return;
  if(input.value.trim()!==url){status.textContent='Сілтеме өзгерді. Жаңа сілтемені жүктеңіз.';return;}
  if(prizeEdit&&(prizeEdit.productUrl||'')!==product.productUrl)$('#prize-stock').value=0;
  input.value=product.productUrl;
  $('#prize-title').value=product.title;
  $('#prize-image-url').value=product.imageUrl;
  $('#prize-description').value=product.description;
  status.textContent=product.imageUrl&&product.description?'Деректер толтырылды. Токен бағасы мен қолдағы санын тексеріңіз.':'Дүкендегі қолжетімді деректер толтырылды. Бос өрістерді қолмен енгізіңіз.';
 }catch(e){status.textContent=e.message;}
 finally{target.disabled=false;save.disabled=false;}
}

function growthApi(){return import('./growth.js?v=20');}
async function loadTraining(){trainingError='';try{const c=await cloud();if(!c.currentUser()){trainingData=null;trainingRoom=null;trainingGroup=null;return;}if(trainingData&&trainingData.uid!==c.currentUser().uid){trainingData=null;trainingRoom=null;trainingGroup=null;}const api=await growthApi();trainingData=await api.dashboard();if(trainingRoomId)trainingRoom=await api.challenge(trainingRoomId);if(trainingGroupId)trainingGroup=await api.group(trainingGroupId);}catch(e){trainingError=e.message;}if(page==='training')render();}
function duelQuotaNote(){
 const limit=gameLimits(currentTier()).duels+Number(city.has('arena'));
 if(!walletState||trainingData?.duelDay!==trainingDay())return 'Күніне '+limit+' дуэль.';
 const remaining=Math.max(0,limit-trainingData.duelUsed);
 return 'Бүгін '+remaining+' / '+limit+' дуэль қалды. Билет: '+(trainingData.duelTickets??0)+'.';
}
function trainingView(){
 const progress=trainingData?.progress||{days:0,lastDay:-1},done=progress.lastDay===trainingDay(),step=progress.days%7,completedCycle=step===0&&progress.days>0&&done;
 let content='';
 if(trainingRoomId)content=trainingRoomView();
 else if(trainingGroupId)content=trainingGroupView();
 else content=`<section class="training-hero card"><h2>Күн сайын 5 сұрақ</h2><p>Әлсіз тақырыбыңа 5 сұрақ. Үш күннен кейін қайта тексеріп, өзгерісті көр.</p>${button(done?'Бүгінгі қадам аяқталды ✓':'Бүгінгі 5 сұрақты бастау','training-personal','',done?'disabled':'')}<small>Тегін, 10 минут. Күніне бір рет +5 токен</small></section><section class="card marathon-card"><div class="row between"><div><p class="marathon-name">7 күндік марафон</p><h2>${step||completedCycle?completedCycle?'Тағы бір белес аяқталды!':`${step} / 7 күн`:'Бүгіннен баста'}</h2></div><span class="chip purple">+30 токен</span></div><div class="marathon-days" aria-label="${step} күн орындалған">${Array.from({length:7},(_,i)=>`<span class="${i<step||completedCycle?'done':''}">${i<step||completedCycle?'✓':i+1}</span>`).join('')}</div><p class="profile-note">Күнделікті бес сұраққа түгел жауап беріп, нәтижені раста. Әр 7 аяқталған күнге 30 токен қосылады. Үзіліс прогресті өшірмейді.${progress.days?` Барлығы: ${progress.days} күн.`:''}</p></section>${trainingData?.rooms.length?`<div class="section-title"><h2>Дуэльдерің</h2></div><section class="card">${trainingData.rooms.sort((a,b)=>stampTraining(b.createdAt)-stampTraining(a.createdAt)).slice(0,20).map(r=>`<button class="training-list-row" data-action="training-open-room" data-id="${esc(r.id)}"><span><strong>${esc(SUBJECTS[r.subject]||r.title)}</strong><small>${r.doneUids.length===2?'Аяқталды':stampTraining(r.expiresAt)<Date.now()?'Мерзімі өтті':r.guestUid?'Досың қосылды':'Досыңды күтуде'}</small></span>${icon('chevron')}</button>`).join('')}</section>`:''}${trainingData?.groups.length?`<div class="section-title"><h2>Топтарың</h2></div><section class="card">${trainingData.groups.map(g=>`<button class="training-list-row" data-action="training-open-group" data-id="${esc(g.id)}"><span><strong>${esc(g.title)}</strong><small>${g.ownerUid===trainingData.uid?'Сен топ иесісің':'Оқу тобы'}</small></span>${icon('chevron')}</button>`).join('')}</section>`:''}`;
 const inMatch=Boolean(trainingRoomId||trainingGroupId);
 const matchNav=`<div class="match-nav">${button(icon('back')+' Жарыстар','training-home','secondary small')}${matchSoundButton()}</div>`;
 const account=`${!walletState?`<section class="card">${accountForm()}</section>`:''}${trainingError?`<div class="card"><p role="alert" class="error">${esc(trainingError)}</p>${button('Қайта жүктеу','training-refresh','secondary')}</div>`:walletState&&!trainingData?'<p class="profile-note" role="status">Прогресс жүктелуде…</p>':''}`;
 if(inMatch)return shell(matchNav+account+content,'Дайындық');
 return shell(`${quizLaunchCard()}
   <div class="section-title"><h2>Өзің дайындал</h2></div>
   ${quizEntry('layers','Тақырып оқу','Қысқа түсіндірме, квиз, тест','open-topic-road')}
   ${quizEntry('book','Сабақтар','ҰБТ пәндері бойынша материалдар','nav','data-page="materials"')}
   ${quizEntry('test','Пәндік тест','Бір пәннен қысқа тест','setup-subject')}
   ${quizEntry('refresh','Қателерім','Қате кеткен сұрақтарды қайтала','setup-mistakes')}
   ${content}
   <div class="section-title"><h2>Достармен дайындал</h2>${button('Билет алу','duel-ticket-shop','secondary small')}</div>
   <div class="training-practice">
     ${button(icon('bolt')+' Дуэль ашу','training-new-duel','secondary')}
     ${button(icon('user')+' Топ құру','training-new-group','secondary')}
   </div>
   <p class="profile-note">Дуэльде 10 сұрақ, 10 минут. ${duelQuotaNote()}<br>Топта сыныптастарыңмен ортақ рейтингке қатысасың.</p>
   ${competitionCard()}${liveQuizCard()}
   ${account}
   ${companion.shortcut('games','Талапкер әлемі','Миумен бірге')+limitPlanPrompt('duel')}`,'Дайындық');
}
function stampTraining(t){return t?.toMillis?.()||t?.seconds*1000||0;}
function duelLineup(room,uid){
 const sides=[room.hostUid,room.guestUid].map((id,index)=>{
  const player=room.players.find(person=>person.id===id);
  const label=player?.nickname||(id?'Қатысушы':'Қарсылас күтілуде');
  const done=id&&room.doneUids.includes(id);
  return `<div class="match-player ${!id?'open-slot':''}">
   <span class="match-emblem" aria-hidden="true">${id?esc(Array.from(label.trim())[0]||'•'):'+'}</span>
   <strong>${esc(label)}</strong><small>${!id?'Сілтемемен шақыр':(id===uid?'Сен · ':'')+(done?'Аяқтады ✓':index===0?'Бөлме иесі':'Қосылды')}</small></div>`;
 });
 return `<div class="match-lineup">${sides[0]}<b class="match-vs" aria-hidden="true">VS</b>${sides[1]}</div>`;
}
function trainingRoomView(){
 const r=trainingRoom;if(!walletState)return '<p class="profile-note">Осы дуэльді ашу үшін жоғарыдағы батырмамен Telegram-ға өт.</p>';if(!r||r.id!==trainingRoomId)return '<p class="profile-note" role="status">Тест жүктелуде…</p>';
 const uid=trainingData?.uid,ended=stampTraining(r.expiresAt)<Date.now(),own=r.doneUids.includes(uid)||r.results.some(x=>x.uid===uid),link=r.kind==='duel'?trainingLink('duel',r.id):trainingLink('group',r.groupId);
 const ranks=[...r.results].sort((a,b)=>b.score-a.score||a.seconds-b.seconds),tie=ranks.length===2&&ranks[0].score===ranks[1].score&&ranks[0].seconds===ranks[1].seconds;
 const local=history.find(a=>a.trainingId===r.id&&a.trainingOwner===uid);
 return `<section class="card match-hero" data-round-scene="room-${esc(r.id)}-${r.complete}"><span class="chip purple">${r.kind==='duel'?(r.complete?'АЯҚТАЛДЫ':ended?'УАҚЫТ БІТТІ':r.guestUid?'ЕКІ ОЙЫНШЫ':'АШЫҚ ШАҚЫРУ'):'ТОПТЫҚ ТЕСТ'}</span><h2>${esc(r.title)}</h2><p>${esc(SUBJECTS[r.subject])} · 10 сұрақ · ${r.kind==='duel'?10:20} минут</p>${r.member&&r.kind==='duel'?duelLineup(r,uid):r.member?`<div class="match-summary"><b>${r.results.length}</b> нәтиже тіркелді</div>`:''}${r.member?`${!own&&!ended&&r.kind==='duel'?`<p class="profile-note">${duelQuotaNote()} Лимиттен кейін бір билет жұмсалады.</p>`:''}<div class="account-actions">${own?button('Нәтижені жаңарту','training-refresh','secondary'):ended?'<span class="chip">Тест мерзімі өтті</span>':button('Тестті бастау','training-start-room')}${r.kind==='duel'?button('Досқа жіберу','training-share','secondary','data-link="'+esc(link)+'"')+
 button('Билет алу','duel-ticket-shop','secondary'):button('Топқа қайту','training-open-group','secondary','data-id="'+esc(r.groupId)+'"')}${local?button(local.trainingVerified?'Өз талдауым':'Нәтижені растау','training-local-result','secondary','data-id="'+esc(local.id)+'"'):''}</div>`:r.kind==='duel'?(ended?'<p>Дуэль мерзімі аяқталған.</p>':button('Дуэльге қосылу','training-join-duel')):button('Топқа қосылу','training-open-group','','data-id="'+esc(r.groupId)+'"')}<details class="match-rules"><summary>Жарыс ережесі</summary><p>Уақыт тестті бастаған сәттен есептеледі. ${r.kind==='duel'?`${duelQuotaNote()} Күндік лимит Алматы уақытымен 00:00-де жаңарады. Лимиттен кейін бір билет жұмсалады. Екеуің аяқтағанда ұпайлар ашылады.`:'Топ мүшелері таңдаған атың мен нәтижеңді көреді.'}</p></details></section>${r.complete&&ranks.length?`<section class="card match-board"><h2>${r.kind==='duel'?tie?'Тең нәтиже!':`${esc(ranks[0].nickname)} алда!`:'Ортақ нәтиже'}</h2><p class="profile-note">Балл жоғары болғаны алда. Балл тең болса, жұмсалған уақыт салыстырылады.</p>${ranks.map((x,i)=>`<div class="leader-row match-rank"><b>${r.kind==='duel'&&tie?1:i+1}</b><span class="grow">${esc(x.nickname)}${x.uid===uid?' · сен':''}</span><strong>${x.score}/${x.maximum}</strong><small>${formatTime(x.seconds)}</small></div>`).join('')}</section>`:own&&r.kind==='duel'?'<section class="card"><h3>Досыңды күтеміз</h3><p class="profile-note">Өз нәтижең сақталды. Досың да аяқтаған соң ортақ нәтиже ашылады. Дұрыс жауаптар қосымша жазылымды қажет етеді.</p></section>':''}`;
}
function trainingGroupView(){
 const g=trainingGroup;if(!walletState)return '<p class="profile-note">Топты ашу үшін жоғарыдағы батырмамен Telegram-ға өт.</p>';if(!g||g.id!==trainingGroupId)return '<p class="profile-note">Топ жүктелуде…</p>';const owner=g.ownerUid===trainingData?.uid;
 if(!g.member)return `<section class="card match-hero match-club" data-round-scene="group-${esc(g.id)}"><span class="chip purple">ОҚУ ТОБЫ</span><h2>${esc(g.title)}</h2><p>Көрінетін атың мен тапсырма нәтижелеріңді осы топ мүшелері көреді. Telegram нөмірің көрсетілмейді.</p>${g.joinOpen?button('Топқа қосылу','training-join-group'):'<p>Қазір жаңа қатысушыларға қосылу жабық.</p>'}</section>`;
 const leaders=weeklyLeaders(g.assignments);
 const myScore=leaders.scores.find(row=>row.uid===trainingData.uid);
 const place=myScore?1+leaders.scores.filter(row=>row.value>myScore.value).length:null;
 const list=(items,suffix)=>items.slice(0,10).map((person,index)=>{
  const mine=person.uid===trainingData.uid;
  const percent=Math.max(0,Math.min(100,Number(person.value)||0));
  return `<div class="leader-row match-rank" ${mine?'data-mine':''}><b>${1+items.slice(0,index).filter(row=>row.value>person.value).length}</b><div class="grow"><strong>${esc(person.nickname)}${mine?' · сен':''}</strong><div class="match-meter" aria-hidden="true"><i style="width:${percent}%"></i></div></div><strong>${suffix==='п.т.'?'+':''}${person.value}${suffix}</strong></div>`;
 }).join('')||'<p class="profile-note">Әзірге дерек жеткіліксіз.</p>';
 return `<section class="card match-hero match-club" data-round-scene="group-${esc(g.id)}"><span class="chip purple">${g.members.length} ҚАТЫСУШЫ</span><h2>${esc(g.title)}</h2><div class="match-summary"><div><b>${g.assignments.length}</b><span>Ортақ тапсырма</span></div>${place?`<div><b>${place}<small> / ${leaders.scores.length}</small></b><span>Аптадағы орның</span></div>`:''}</div><p class="profile-note">Топта тек таңдаған атың мен тапсырма нәтижелерің көрінеді. Жеке тест тарихың топқа берілмейді.</p><div class="account-actions">${button('Топ сілтемесі','training-share','secondary','data-link="'+esc(trainingLink('group',g.id))+'"')}${owner?button('Тест тағайындау','training-new-assignment')+button(g.joinOpen?'Қосылуды жабу':'Қосылуды ашу','training-toggle-group','secondary'):button('Топтан шығу','training-leave-group','secondary')}</div></section><div class="section-title"><h2>Ортақ тапсырмалар</h2></div><section class="card">${g.assignments.length?g.assignments.sort((a,b)=>stampTraining(b.createdAt)-stampTraining(a.createdAt)).map(a=>`<button class="training-list-row" data-action="training-open-room" data-id="${esc(a.id)}"><span><strong>${esc(a.title)}</strong><small>${esc(SUBJECTS[a.subject])} · ${a.results.length} нәтиже${a.results.some(r=>r.uid===trainingData.uid)?' · сен аяқтадың':''}</small></span>${icon('chevron')}</button>`).join(''):'<p class="profile-note">Топ иесі алғашқы тестті тағайындағанда осы жерде шығады.</p>'}</section><div class="section-title"><h2>Осы апта</h2><small>Дүйсенбі–жексенбі · Алматы</small></div><section class="training-grid"><div class="card match-board"><h3>Жоғары нәтиже</h3>${list(leaders.scores,'%')}</div><div class="card match-board"><h3>Ең үлкен өсім</h3><p class="profile-note">Аптаның алғашқы және соңғы тапсырмасы. Кемінде екі нәтиже қажет; әртүрлі тақырыптардан болған өсім — алдын ала көрсеткіш.</p>${list(leaders.improvements,'п.т.')}</div></section>`;
}
function trainingIdentityForm(){return `<label class="field">Топта көрінетін атың<input id="training-name" maxlength="30" value="${esc(read('trainingName',walletState?.displayName||''))}" autocomplete="nickname" placeholder="Атың немесе лақап атың"></label><p class="profile-note">Бұл атты қатысушылар көреді. Телефон немесе жеке мәлімет жазба.</p>`;}
function trainingCreateModal(kind){if(!walletState){go('profile');return;}trainingDraft={id:crypto.randomUUID(),kind};openModal(`<h2 id="modal-title">${kind==='group'?'Оқу тобын құру':kind==='assignment'?'Ортақ тест':'Досқа дуэль'}</h2>${kind!=='assignment'?trainingIdentityForm():''}${kind!=='duel'?'<label class="field">Атауы<input id="training-title" maxlength="60" placeholder="'+(kind==='group'?'Мысалы, 11А — ҰБТ':'Мысалы, апталық математика')+'"></label>':''}${kind!=='group'?`<label class="field">Пән<select id="training-subject">${learningSubjects().map(s=>`<option value="${s}" ${s===profiles[0]?'selected':''}>${esc(SUBJECTS[s])}</option>`).join('')}</select></label><p>Бірдей 10 сұрақ · ${kind==='duel'?10:20} минут · 7 күн ішінде тапсыруға болады.</p>`:''}<p id="training-action-error" role="alert" class="error"></p><div class="dialog-actions">${button('Болдырмау','close-modal','secondary')}${button('Құру','training-confirm-create')}</div>`);}
async function confirmTrainingCreate(target){if(!trainingDraft)return;target.disabled=true;try{const d=trainingDraft,api=await growthApi(),name=$('#training-name')?.value,title=$('#training-title')?.value;if(name)write('trainingName',name.trim());if(d.kind==='group'){await api.createGroup(d.id,title,name);trainingGroupId=d.id;trainingRoomId='';trainingGroup=null;}else{const bank=await loadBank([$('#training-subject').value]),questions=selectTraining(bank,10,Math.floor(Math.random()*4294967296),read('recentQuestionIds',[]));if(d.kind==='duel')await api.createDuel(d.id,questions,name);else await api.assignTest(trainingGroupId,d.id,title,questions);trainingRoomId=d.id;trainingGroupId='';trainingRoom=null;}observeMetric(d.kind==='assignment'?'assignment_create':d.kind+'_create',d.id);closeModal();go('training');await loadTraining();}catch(e){$('#training-action-error').textContent=e.message;target.disabled=false;}}
function trainingJoinModal(kind){openModal(`<h2 id="modal-title">${kind==='duel'?'Дуэльге қосылу':'Топқа қосылу'}</h2>${trainingIdentityForm()}<p id="training-action-error" class="error" role="alert"></p><div class="dialog-actions">${button('Болдырмау','close-modal','secondary')}${button('Қосылу','training-confirm-join','','data-kind="'+kind+'"')}</div>`);}
async function startTrainingSession(kind){
 if(startBusy)return;
 if(session&&!history.some(a=>a.id===session.id)){setup('quick');return;}if(!walletState){go('profile');return;}
 startBusy=true;const operation=startOperation={phase:'loading',cancelled:false};try{
 const api=await growthApi(),uid=(await cloud()).currentUser()?.uid;if(!uid)throw new Error('Telegram арқылы кір.');let questions,start,mode,focus=null,id;
 if(kind==='personal'){
  id=String(trainingDay());const bank=await loadBank(['history','reading','mathLiteracy',...profiles]),plan=personalPlan(bank,history,trainingDay(),read('recentQuestionIds',[]));focus=plan.focus;if(operation.cancelled)return;operation.phase='activating';start=await api.startPersonal(plan.questions,Number(id));const missing=[...new Set(start.questionIds.map(key=>key.split('_v3_')[0]))].filter(s=>SUBJECTS[s]&&!bank.some(q=>q.subject===s));if(missing.length)bank.push(...await loadBank(missing));questions=await assignedQuestions(bank,start.questionIds);if(focus&&questions.some(q=>!q||q.mixedTopics||q.subject!==focus.subject||q.topic!==focus.topic))focus=null;mode='personal';
 }else{const r=trainingRoom;if(!r?.member)throw new Error('Алдымен тестке қосыл.');id=r.id;const bank=await loadBank([r.subject]);questions=await assignedQuestions(bank,r.questionIds);if(operation.cancelled)return;if(questions.some(q=>!q))throw new Error('Сұрақ нұсқасы жүктелмеді. Қайта ашып көр.');operation.phase='activating';start=await api.startChallenge(id,read('trainingName',walletState.displayName||'Талапкер'));mode=r.kind==='duel'?'duel':'assignment';}
 if(questions.some(q=>!q))throw new Error('Сұрақ нұсқасы жүктелмеді. Қайта ашып көр.');
 const began=kind==='personal'?stampTraining(start.createdAt):start.startedAt,now=Date.now();
 const candidate={id:'training_'+id+'_'+uid,mode,trainingId:id,trainingOwner:uid,focus,scoringVersion:2,contentVersion:3,difficultyProfile:'focused',questions,answers:{},flagged:[],contextOpen:{},index:0,startedAt:began||now,endsAt:(began||now)+(mode==='assignment'?20:10)*60000,motivatedHour:0,motivatedSubjects:[],warnings:[],activation:'ready',activationOwner:uid};
 const stored=read('active',null);if(resumableExam(stored)&&!history.some(a=>a.id===stored.id))throw new Error('Басқа терезеде тест басталған. Бетті жаңартып, соны жалғастыр.');
 persistActive(candidate);session=candidate;if(matchMode(mode))matchCue('start');observeMetric('test_start_'+mode,candidate.id,0,uid);rememberRecent(questions);closeModal();go('exam');tick();
 }finally{startBusy=false;if(startOperation===operation)startOperation=null;}
}
async function syncTrainingResult(attempt){
 if(!attempt?.trainingId||attempt.trainingVerified)return;
 try{const mark=await(await growthApi()).submitTraining(attempt);observeTestResult(attempt,mark||attempt);if(mark?.coinsAwarded)observeMetric('coins_daily',String(mark.day),mark.coinsAwarded,attempt.trainingOwner);attempt.trainingVerified=true;if(attempt.mode==='personal'&&attempt.trainingOwner===planner.owner())void city.record(attempt);trainingError='';history=saveHistory(history.map(a=>a.id===attempt.id?{...a,trainingVerified:true}:a));if(result?.id===attempt.id)result=attempt;await loadTraining();await loadGameHub();if(page==='result')render();showToast('Нәтиже расталды',attempt.mode==='personal'?'Бүгінгі +5 токен және марафон прогресі сақталды.':'Ортақ тестке нәтижең сақталды.');}catch(e){attempt.trainingSyncError=e.message;if(page==='result')render();}
}
function trainingResultPanel(a){
 const comparison=a.mode==='personal'&&a.focus&&Number.isFinite(a.focus.baseline)?`<p class="focus-change"><b>${esc(a.focus.label)}</b> · бұрын ${a.focus.baseline}% → қазір ${Math.round(a.score/a.maximum*100)}%<small>Сұрақ саны аз болғандықтан, бұл — жаттығу көрсеткіші.</small></p>`:'';
 return `${a.trainingId?`<section class="card training-result"><span class="chip purple">${a.mode==='personal'?'Марафон қадамы':'Бірге дайындал'}</span><h3>${a.trainingVerified?'Нәтиже расталған ✓':'Нәтижені серверде растау'}</h3><p class="profile-note">${a.trainingVerified?a.mode==='personal'?'Бүгінгі күн прогреске қосылды. Келесі қадам — ертең.':'Салыстыруды ортақ тест бетінен көр.':esc(a.trainingSyncError||'Байланыс болғанда нәтиже автоматты расталады. Дерек осы құрылғыда сақталған.')}</p>${comparison}<div class="account-actions">${!a.trainingVerified?button('Қайта растау','training-sync-result','','data-id="'+esc(a.id)+'"'):''}${a.mode==='personal'?button('Марафон','nav','secondary','data-page="training"'):button('Ортақ нәтиже','training-open-room','secondary','data-id="'+esc(a.trainingId)+'"')}</div></section>`:''}<section class="card result-share"><div><h3>Нәтижеңді бөліс</h3><p class="profile-note">Карточкаңды сақта немесе досыңды дуэльге шақыр.</p></div>${button(`${icon('share')} Бөлісу`,'training-result-share','secondary','data-id="'+esc(a.id)+'"')}</section>`;
}
function resultShareModal(id){const a=history.find(a=>a.id===id);if(!a)return;const link=a.mode==='duel'?trainingLink('duel',a.trainingId):telegramUrl(walletState?.uid||'');openModal(`<div class="row between"><h2 id="modal-title">Менің нәтижем — ${a.score}/${a.maximum}</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div><div class="share-card-preview"><span>TALAPKER</span><strong>${a.score}<small> / ${a.maximum}</small></strong><p>Бүгінгі еңбегімнің нәтижесі.<br>Бірге дайындалайық!</p></div><div class="stack">${button('Карточканы сақтау / бөлісу','training-save-card','','data-id="'+esc(id)+'"')}${button('Telegram-ға бөлісу','training-share','secondary','data-link="'+esc(link)+'" data-text="'+esc(`TALAPKER: ${a.score}/${a.maximum} балл жинадым. Сен қанша жинайсың?` )+'"')}${a.mode!=='duel'?button('Дуэль жасап, дос шақыру','training-new-duel','secondary'):''}</div><p class="profile-note">Бөлісу батырмасы чат таңдауды ашады. Жіберуді өзің растайсың.</p>`);}
async function shareTraining(link,text='TALAPKER-де бірге дайындалайық! Бірдей сұрақтармен өзіңді сына.'){
 if(!/^https:\/\/t\.me\/talapker_unt_bot\/test\?startapp/.test(link||''))throw new Error('Сілтеме жарамсыз.');
 const url='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(text);if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(url);else window.open(url,'_blank','noopener,noreferrer');
}
async function saveTrainingCard(id){
 const a=history.find(a=>a.id===id);if(!a)return;const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d'),theme=getComputedStyle(document.documentElement);ctx.fillStyle=theme.getPropertyValue('--bg').trim();ctx.fillRect(0,0,1080,1350);ctx.fillStyle=theme.getPropertyValue('--surface').trim();ctx.fillRect(72,72,936,1206);ctx.fillStyle=theme.getPropertyValue('--accent').trim();ctx.font='bold 46px system-ui';ctx.fillText('TALAPKER',132,185);ctx.fillStyle=theme.getPropertyValue('--ink').trim();ctx.font='bold 176px system-ui';ctx.fillText(String(a.score),132,470);ctx.font='44px system-ui';ctx.fillStyle=theme.getPropertyValue('--muted').trim();ctx.fillText(`${a.maximum} балдың ішінен`,142,550);ctx.fillStyle=theme.getPropertyValue('--ink').trim();ctx.font='bold 54px system-ui';ctx.fillText('Әр қадам — алға.',132,735);ctx.font='36px system-ui';ctx.fillText('Бүгінгі еңбегімнің нәтижесі.',132,810);ctx.fillText('Сен қанша жинайсың?',132,870);ctx.fillStyle=theme.getPropertyValue('--accent').trim();ctx.font='32px system-ui';ctx.fillText('t.me/talapker_unt_bot/test',132,1090);ctx.fillStyle=theme.getPropertyValue('--muted').trim();ctx.font='28px system-ui';ctx.fillText(dateLabel(a.completedAt)+' · Жаттығу тесті',132,1195);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Карточканы жасау мүмкін болмады.');const file=new File([blob],'talapker-result.png',{type:'image/png'}),url=a.mode==='duel'?trainingLink('duel',a.trainingId):telegramUrl(walletState?.uid||'');if(trainingCard?.url)URL.revokeObjectURL(trainingCard.url);trainingCard={file,url:URL.createObjectURL(blob),text:`${a.score}/${a.maximum} балл. Сен қанша жинайсың? ${url}`};
 openModal(`<div class="row between"><h2 id="modal-title">Карточка дайын</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div><img class="training-card-image" src="${trainingCard.url}" alt="TALAPKER нәтижесі: ${a.score}/${a.maximum} балл"><p class="profile-note">Телефонда суретті басып ұстап, сақтауға болады.</p><div class="stack"><a class="btn" href="${trainingCard.url}" download="talapker-result.png">Суретті жүктеу</a>${navigator.canShare?.({files:[file]})?button('Суретпен бөлісу','training-share-card','secondary'):''}${button('Telegram-ға сілтеме жіберу','training-share','secondary','data-link="'+esc(url)+'" data-text="'+esc(trainingCard.text)+'"')}</div>`);
}

function gameApi(){return import('./game.js?v=46');}
async function loadGameHub(){try{const c=await cloud(),u=c.currentUser();if(!u){gameHub=null;gameError='';return;}const [status,coins]=await Promise.all([(await gameApi()).gameStatus(currentTier()),(await coinApi()).coinState({summary:true})]);if(c.currentUser()?.uid!==u.uid)return;gameHub={...status,uid:u.uid,wallet:coins.wallet,prizes:coins.prizes};gameError='';}catch(e){gameHub=null;gameError=e.message;}if(['home','training'].includes(page))render();}
function gameHeader(){
 const wallet=gameHub?.uid===walletState?.uid?gameHub?.wallet:null;
 const level=wallet?playerLevel(wallet.earned):companion.level(),points=wallet?.balance;
 return `<section class="player-banner" aria-label="Ойыншы прогресі"><div class="player-emblem" aria-hidden="true">${icon('spark')}</div><div class="grow"><span class="player-greeting">${walletState?esc(walletState.profileName||walletState.displayName||'Талапкер'):'TALAPKER-ге қош келдің'}</span><h2>${level.level}-деңгей <span>· ${wallet?'Токен жинау':'Талапкер әлемі'}</span></h2><div class="level-track" role="progressbar" aria-label="Келесі деңгейге прогресс" aria-valuenow="${level.progress}" aria-valuemin="0" aria-valuemax="100"><i style="width:${level.progress}%"></i></div><small>Келесі деңгейге ${coinNumber(level.remaining)} ${wallet?'токен':'XP'}</small></div><button class="points-pill" data-action="nav" data-page="coins">${tokenMark} <strong>${points===undefined?'—':coinNumber(points)}</strong><span>токен</span></button></section>`;}
function gameQuests(){const dailyDone=!!gameHub?.daily,quizDone=!!gameHub?.bonus,cycle=(gameHub?.progress.days||0)%7;return `<section class="quests-panel"><div class="row between"><h2>Бүгінгі миссиялар</h2><span class="quest-count">${Number(dailyDone)+Number(quizDone)} / 2</span></div><div class="quest-grid"><button class="quest-card ${dailyDone?'quest-done':''}" data-action="nav" data-page="training"><span class="quest-badge mint">${icon(dailyDone?'check':'target')}</span><span class="grow"><strong>Күндік 5 сұрақ</strong><small>${dailyDone?'Орындалды · жарайсың!':'Әлсіз тақырыбыңды бекіт'}</small></span><b>${tokenMark}+5</b></button><button class="quest-card ${quizDone?'quest-done':''}" data-action="${walletState?'quiz-bonus-open':'quiz-open'}"><span class="quest-badge purple">${icon(quizDone?'check':'bolt')}</span><span class="grow"><strong>${walletState?'Күндік квиз бонусы':'Квиз Arena'}</strong><small>${!walletState?'Математикалық сауаттылық':quizDone?'Бүгін аяқталды':quizSession?.bonus?'Квизді жалғастыру':'10 есеп · баллға қарай токен'}</small></span>${walletState?`<b>${!quizDone||gameHub.bonus.coins?tokenMark:''}${quizDone?(gameHub.bonus.coins?'+'+gameHub.bonus.coins:'✓'):'+1–3'}</b>`:''}</button></div><div class="quest-cycle"><span>${icon('flame')} Марафон · ${cycle} / 7 күн</span><strong>Бонус +30 токен</strong></div>${gameError?`<p class="profile-note">Прогресс жүктелмеді. ${esc(gameError)}</p>${button('Жаңарту','game-refresh','secondary small')}`:''}</section>`;}
function quizEntry(symbol,title,caption,action,extra='',variant=''){
 return `<section class="quiz-launch quiz-entry ${variant}"><button class="quiz-entry-button" data-action="${action}" ${extra}>
  <span class="quiz-entry-icon">${icon(symbol)}</span><span class="grow"><strong>${title}</strong><small>${caption}</small></span>${icon('chevron')}
 </button></section>`;
}
function liveQuizCard(){
 return quizEntry('user','Тікелей квиз','Бөлме аш немесе кодпен қосыл','nav','data-page="live" aria-label="Бөлме ашу / қосылу"','live-launch');
}
function competitionCard(){
 return quizEntry('target','Жарыстар','Апталық және айлық рейтинг · жеңімпазға токен','nav','data-page="competitions" aria-label="Жарыстарды ашу"','competition-card');
}
async function loadCompetitions(){
 const version=++competitionLoad,owner=walletState?.uid;
 competitionData=null;
 competitionError='';
 if(page==='competitions')render();
 if(!owner)return;
 try{
  const state=await (await gameApi()).competitionStatus(competitionKind,competitionWindow,competitionPrevious);
  if(version===competitionLoad&&walletState?.uid===owner)competitionData=state;
 }catch(error){if(version===competitionLoad)competitionError=error.message;}
 if(version===competitionLoad&&page==='competitions')render();
}
function competitionsView(){
 const kind=COMPETITIONS[competitionKind],state=competitionData,reward=COMPETITION_REWARDS[competitionWindow];
 const kinds=Object.entries(COMPETITIONS).map(([id,info])=>button(info.label,'competition-kind',
  id===competitionKind?'':'secondary','data-kind="'+id+'" aria-pressed="'+(id===competitionKind)+'"')).join('');
 const windows=Object.entries({week:'Апталық',month:'Айлық'}).map(([id,label])=>button(label,'competition-window',
  id===competitionWindow?'':'secondary','data-window="'+id+'" aria-pressed="'+(id===competitionWindow)+'"')).join('');
 let status=state?.done?`<p class="profile-note">Бүгінгі нәтижең ${state.done.score} / 10</p>`
  :state?.expired?'<p class="profile-note">Келесі талпыныс Алматы уақытымен 00:00-де ашылады.</p>'
  :state?button(state.started?'Жалғастыру':'Жарысты бастау','competition-start'):'';
 if(quizSession?.competition===competitionKind&&state&&!state.done&&!state.expired)status=button('Жалғастыру','competition-start');
 const dayLabel=day=>new Intl.DateTimeFormat('kk-KZ',{month:'short',day:'numeric',timeZone:'UTC'}).format(day*86400000);
 const heading=state?`${dayLabel(state.range.start)} – ${dayLabel(state.range.end-1)}`:'';
 const rows=state?.rows.map((row,index)=>`<li class="${row.uid===state.uid?'rank-own':''}">
 <span class="rank-place">${index+1}</span><span class="grow">${esc(row.uid===state.uid?'Сен':competitionAlias(row.uid))}<small>${row.played} талпыныс</small></span>
 <strong>${row.score} ұпай</strong></li>`).join('');
 const own=state?.own&&!state.rows.some(row=>row.uid===state.uid)?`<p class="profile-note">Сенің нәтижең ${state.own.score} ұпай · топ-20-дан тыс</p>`:'';
 const winner=state?.award?`<p class="competition-winner">${icon('spark')} <b>${esc(state.award.winner===state.uid?'Сен жеңдің!':competitionAlias(state.award.winner))}</b> · +${state.award.points} токен</p>`:'';
 return shell(`<section class="card competition-hero"><div class="row between"><h2>${kind.label}</h2><span class="chip">${tokenMark} +${reward} токен</span></div>
 <div class="competition-tabs" role="group" aria-label="Жарыс форматы">${kinds}</div>
 <p>${kind.description} Күніне бір тегін талпыныс.</p>${status}
 </section>
 ${!walletState?`<section class="card">${accountForm()}</section>`:`<section class="card competition-board">
 <div class="row between"><h2>Рейтинг</h2><span class="muted">${heading}</span></div>
 <div class="competition-tabs" role="group" aria-label="Рейтинг кезеңі">${windows}</div>
 <button class="text-link" data-action="competition-history">${competitionPrevious?'Ағымдағы кезең':'Алдыңғы кезең'}</button>
 ${competitionError?`<p role="alert" class="error">${esc(competitionError)}</p>${button('Қайта жүктеу','competition-refresh','secondary')}`
 :!state?'<p role="status">Рейтинг жүктелуде…</p>':`${winner}${rows?`<ol class="competition-ranks">${rows}</ol>`:'<p class="profile-note">Бұл кезеңде нәтиже әзірге жоқ.</p>'}${own}
 <p class="profile-note">Әр дұрыс жауапқа 1 рейтинг ұпайы. Ұпай тең болса, жиынтық уақыты аз қатысушы жоғары тұрады.</p>`}
 </section>`}`,'Жарыстар');
}
function quizLaunchCard(){
 let summary, label;
 if(walletState){
  const {passed,total,subject}=journeyPath();
  summary=`${passed} / ${total} квиз · ${subject?esc(SUBJECTS[subject]):'Жол аяқталды'}`;
  label=quizSession?'Жалғастыру':subject?(passed+1)+'-квизді ашу':'Квиз жолы';
 }else{
  const path=arenaPath();
  summary=path.passed+' / 9 квиз аяқталды';
  label=quizSession?'Жалғастыру':path.passed===arenaLength?'Квиз жолы':path.current+'-квизге өту';
 }
 return quizEntry('bolt','Квиз жолы',summary,'quiz-open','aria-label="'+label+'"','arena-map-launch');
}
function selectedGoal(prizes=gameHub?.prizes||coinData?.prizes||[]){const uid=walletState?.uid;if(!uid)return null;const id=read('prizeGoal_'+uid,'');return prizes.find(p=>p.id===id&&p.active&&p.stock>0)||null;}
function goalView(prizes=gameHub?.prizes||coinData?.prizes||[]){const goal=selectedGoal(prizes);if(!goal)return `<section class="goal-prompt"><span class="quest-badge gold">${icon('gift')}</span><div class="grow"><h3>Өзіңе мақсат таңда</h3><p>Сөреге сыйлық қосылғанда, оны мақсат етіп белгілеп, жиналған токендеріңді бақылай аласың.</p></div>${button('Сыйлық сөресі','nav','secondary','data-page="coins"')}</section>`;const balance=(page==='coins'?coinData?.wallet.balance:gameHub?.wallet.balance)??0,p=prizeProgress(balance,goal);return `<section class="goal-card"><div class="row between"><span class="eyebrow">МЕНІҢ МАҚСАТЫМ</span><button class="text-link" data-action="goal-clear">Өзгерту</button></div><div class="row"><span class="goal-emoji" aria-hidden="true">${esc(goal.emoji||'🎁')}</span><div class="grow"><h3>${esc(goal.title)}</h3><p>${coinNumber(balance)} / ${coinNumber(goal.cost)} токен</p></div><b>${p.percent}%</b></div><div class="goal-track"><i style="width:${p.percent}%"></i></div><p class="profile-note">${p.ready?'Токендерің жеткілікті. Сыйлық сөресінен өтінім бере аласың.':`Тағы ${coinNumber(p.remaining)} токен қажет.`} Мақсатты белгілеу сыйлықты брондамайды.</p>${button(p.ready?'Сыйлыққа өтінім беру':'Токен жинауды жалғастыру','nav','secondary','data-page="'+(p.ready?'coins':'training')+'"')}</section>`;}
function quizSave(){write('quizActive',quizSession);}
function quizSelect(option){
  if(!quizSession||quizBusy||quizSession.status!=='playing'||quizSession.index>=quizSession.questions.length)return;
  if(Date.now()>=quizSession.questionEndsAt){quizTick();return;}
  const {answers,index,questions}=quizSession;
  if(answers[index]||!questions[index].options.some(choice=>choice.id===option))return;
  answers[index]=option;
  quizSession.questionEndsAt=Math.min(Date.now()+1200,quizSession.issuedAt+quizSession.questions.length*30000);
  const answeredRound=quizSession;
  function advanceAfterFeedback(){
    if(quizSession!==answeredRound||quizSession.index!==index||page!=='quiz')return;
    const remaining=quizSession.questionEndsAt-Date.now();
    if(remaining>0)setTimeout(advanceAfterFeedback,remaining);
    else quizTick();
  }
  setTimeout(advanceAfterFeedback,Math.max(0,quizSession.questionEndsAt-Date.now()));
  quizSave();
  matchCue(!quizSession.guest?'answer':option===quizSession.correct[index]?'correct':'incorrect');
  render();
  $('.quiz-stage .arena-feedback')?.focus({preventScroll:true});
}
function lastQuizToday(){
 const day=trainingDay(),owner=walletState?.uid||'guest';
 const local=read('quizLast',null);
 const saved=local?.owner===owner&&local.day===day?local:null;
 if(gameHub?.uid===owner&&gameHub.day===day&&gameHub.quizLast){
  const latest=gameHub.quizLast;
  if(saved&&(saved.guest||(saved.slot??1)===(latest.slot??1)))return saved;
  return {...latest,day,owner,guest:false};
 }
 return saved;
}
function arenaPath(owner=walletState?.uid||'guest'){
 const scores=Array.from({length:arenaLength},(_,index)=>{
  // Credit each former level as the first quiz in that level.
  const legacy=index%3===0?read(`arenaBest_${owner}_${stageLevel(index+1)}`,-1):-1;
  return read(`arenaStep_${owner}_${index+1}`,legacy);
 });
 const first=scores.findIndex(score=>!Number.isInteger(score)||score<arenaPass||score>10);
 return {scores,passed:first<0?arenaLength:first,current:first<0?arenaLength:first+1};
}
function quizStep(attempt){
 return attempt.journeyStep||attempt.step||(attempt.level?(attempt.level-1)*3+1:0);
}
function saveArenaProgress(attempt){
 const {owner,score}=attempt,step=quizStep(attempt);
 if(!step||!Number.isInteger(score)||score<0||score>10)return;
 const path=arenaPath(owner);
 if(step<=path.current&&score>path.scores[step-1])write(`arenaStep_${owner}_${step}`,score);
}
function arenaRouteMap(stages,position,summary){
 const marks={current:'bolt',passed:'check',past:'clock',locked:'lock'};
 return `<section class="arena-map" aria-labelledby="arena-map-heading">
  <header class="arena-map-header"><div><h3 id="arena-map-heading">Квиз жолы</h3><p>${summary}</p></div>
   <strong>${position}</strong></header>
  <ol class="arena-map-trail" aria-label="Квиз кезеңдері">${stages.map(stage=>`<li class="arena-map-step is-${stage.state}" ${stage.state==='current'?'aria-current="step"':''}>
   <span class="arena-map-node" aria-hidden="true">${icon(marks[stage.state])}</span>
   <div class="arena-map-card"><div class="arena-map-label"><span>${stage.index}-кезең</span><small>${stage.status}</small></div>
    ${stage.title?`<strong>${esc(stage.title)}</strong>`:''}
    ${stage.topic?`<p>${esc(stage.topic)}</p>`:''}
    ${stage.preparation||''}
    ${stage.action||''}
   </div></li>`).join('')}</ol>
 </section>`;
}
function arenaTrail(path,practice,preparation){
 const complete=path.passed===arenaLength;
 const first=complete?0:Math.max(0,path.current-2);
 const stages=path.scores.slice(first).map((score,offset)=>{
  const index=first+offset+1;
  if(index<=path.passed)return {index,state:'passed',status:score+'/10 · Аяқталды',action:button('Қайталау','quiz-replay','secondary small',`data-step="${index}" aria-label="${index}-квизді қайталау"`)};
  if(index===path.current)return {index,state:'current',status:'Қазір',title:score>=0?'Үздік нәтиже · '+score+'/10':'Математикалық сауаттылық',
   preparation,
   action:button(index+'-квизді '+(score>=0?'қайталау':'бастау'),practice?'quiz-practice':'quiz-start')};
  return {index,state:'locked',status:'Жабық'};
 });
 return arenaRouteMap(stages,(complete?path.passed:path.current)+' / '+arenaLength,complete?'Барлық квизден өттің!':'Өту шегі '+arenaPass+'/10 · Токенсіз жаттығу');
}
function arenaResult(attempt){
 if(attempt.studyTopic){
  const {subject,id}=attempt.studyTopic;
  const passed=attempt.score*100>=60*attempt.maximum;
  return `<div class="arena-path-result"><h3>${passed?'Тақырыптық тест ашылды':'Өту шегі 60%'}</h3>${button('Тақырып жолына оралу','topic-practice','','data-subject="'+esc(subject)+'" data-topic="'+esc(id)+'"')}</div>`;
 }
 if(attempt.competition)return `<div class="arena-path-result"><h3>${COMPETITIONS[attempt.competition].label}</h3><p>${attempt.score} ұпай рейтингке қосылды.</p>${button('Рейтингті көру','nav','','data-page="competitions"')}</div>`;
 if(attempt.journeyStep){
  const next=Math.max(attempt.journeyNext??attempt.journeyStep,gameHub?.journeyNext??1);
  const message=attempt.score<arenaPass?'Өту үшін кемінде 6 дұрыс жауап керек':learningArenaSteps(profiles).some(step=>step>=next)?'Келесі квиз ашылды':'Квиз жолын аяқтадың!';
  return `<div class="arena-path-result"><h3>${message}</h3>${button('Квиз жолына оралу','quiz-open')}</div>`;
 }
 if(attempt.reviewSubject)return `<div class="arena-path-result">${button('Квиз жолына оралу','quiz-open')}</div>`;
 if(!attempt.level)return '';
 const path=arenaPath(attempt.owner);
 if(path.passed===arenaLength)return `<div class="arena-path-result"><h3>9 квизден де өттің!</h3>${button('Квиз жолын ашу','quiz-open')}</div>`;
 const retry=path.current===quizStep(attempt);
 const practice=!walletState||gameHub?.day===trainingDay()&&gameHub.quizPlayable===false;
 return `<div class="arena-path-result"><h3>${retry?'Өту үшін кемінде 6 дұрыс жауап керек':path.current+'-квиз ашық'}</h3>
 ${button(path.current+'-квизді '+(retry?'қайталау':'бастау'),practice?'quiz-practice':'quiz-start')}
 ${practice?'<small>Токенсіз жаттығу</small>':''}<button class="text-link" data-action="quiz-open">Квиз жолын көру</button></div>`;
}
function journeyPath(){
 const cursor=gameHub?.uid===walletState?.uid?(gameHub?.journeyNext??1):1;
 const steps=learningArenaSteps(profiles),passed=steps.filter(step=>step<cursor).length,next=steps[passed];
 return {next,passed,total:steps.length,subject:arenaSubject(next),steps};
}
function arenaTopicOptions(subject){
 return Object.entries(ARENA_TOPIC_LABELS).filter(([id])=>id.startsWith(subject+'_'))
  .map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('');
}
function journeyTrail(){
 const {next,passed,total,subject,steps:route}=journeyPath(),limit=gameLimits(currentTier()).quizzes;
 const topic=ARENA_STAGE_TOPICS[next-1];
 const status=gameHub?.uid===walletState?.uid&&gameHub?.day===trainingDay()&&gameHub.quizLimit===limit?gameHub:null;
 const spent=status?.quizPlayable===false;
 const first=Math.max(0,next?passed-1:total-5);
 const stages=route.slice(first,first+5).map((step,offset)=>{
  const index=first+offset+1,title=SUBJECTS[arenaSubject(step)];
  if(step===next)return {index,title,topic:ARENA_TOPIC_LABELS[topic],state:'current',status:'Қазір',
   preparation:assessmentPreparation([subject],{note:ARENA_STUDY_NOTES[topic]}),
   action:spent?'<p>Келесі мүмкіндік Алматы уақытымен 00:00-де ашылады.</p>':button('Квизді бастау','quiz-start')};
  return {index,title,state:index<=passed?'past':'locked',status:index<=passed?'Өткен кезең':'Жабық'};
 });
 const options=learningSubjects().map(id=>`<option value="${id}" ${id===subject?'selected':''}>${esc(SUBJECTS[id])}</option>`).join('');
 const reviewSubject=isLearningSubject(subject)?subject:learningSubjects()[0];
 const availability=status?'Бүгін '+status.quizRemaining+' / '+limit+' мүмкіндік':'Күніне '+limit+' мүмкіндік';
 return `${arenaRouteMap(stages,(next?passed+1:total)+' / '+total,next?availability+' · Өту шегі '+arenaPass+'/10':'Квиз жолын аяқтадың!')}
 ${subject?limitPlanPrompt('quiz',spent):''}
 <details class="arena-review"><summary>Пән бойынша жаттығу</summary><p class="profile-note">Жаттығуда күндік мүмкіндік жұмсалмайды. Нәтиже жеке квиз жолына жазылмайды.</p>
 <label for="arena-review-subject">Пән</label><select id="arena-review-subject">${options}</select>
 <label for="arena-review-topic">Тақырып</label><select id="arena-review-topic">${arenaTopicOptions(reviewSubject)}</select>
 <p id="arena-review-note" class="profile-note">${esc(ARENA_STUDY_NOTES[reviewSubject+'_1'])}</p>
 ${button('Жаттығуды бастау','arena-review','secondary small')}</details>`;
}
async function openQuizBonus(){
 if(!walletState){await openQuiz();return;}
 if(gameHub?.uid!==walletState.uid||gameHub.day!==trainingDay())await loadGameHub();
 if(gameHub?.bonus){
  quizResult={...gameHub.bonus,day:gameHub.day,owner:walletState.uid,bonus:true};
  go('quiz-result');
  return;
 }
 openModal(`<h2 id="modal-title">Күндік квиз бонусы</h2><p>10 есеп · әр есепке 30 секунд · күніне бір мүмкіндік.</p>
 <p>6–7 дұрыс жауап: 1 токен. 8 дұрыс жауап: 2 токен. 9–10 дұрыс жауап: 3 токен.</p>
 ${assessmentPreparation(['mathLiteracy'],{scope:'Математикалық сауаттылық',expanded:true})}
 <p id="quiz-start-error" class="error" role="alert"></p>${button('Бастау','quiz-bonus-start')}`);
 if(!materialCache)loadMaterials();
}
async function openQuiz(){
 const day=trainingDay();
 if(quizSession&&(quizSession.day!==day||(!quizSession.guest&&Date.now()-quizSession.issuedAt>360000))){
  write('quizArchive',quizSession);localStorage.removeItem('talapker_quizActive');quizSession=null;
 }
 if(quizSession){go('quiz');quizTick();return;}
 if(walletState&&(gameHub?.uid!==walletState.uid||gameHub.day!==day))await loadGameHub();
 const limit=gameLimits(currentTier()).quizzes;
 const current=gameHub?.day===day&&gameHub.quizLimit===limit;
 const spent=walletState?current&&gameHub.quizPlayable===false:read('guestQuizDay',0)===day;
 const last=lastQuizToday();
 const path=arenaPath();
 const guestPreparation=walletState?'':assessmentPreparation(['mathLiteracy'],{
  scope:'Математикалық сауаттылық',
  note:'Пайыздың негізін белгіле, орташа мәнді табарда сандардың қосындысын олардың санына бөл. Аудан мен көлем есептерінде өлшем бірліктерін бірдей ал.'
 });
 openModal(`<div class="row between"><h2 id="modal-title">Квиз Arena</h2><button class="icon-btn" data-action="close-modal" aria-label="Жабу">${icon('close')}</button></div>
 <div class="arena-map-toolbar"><p>10 сұрақ · әр сұраққа 30 секунд</p>${button('Тақырыптық квиз және тест','open-topic-road','secondary small')}</div>
 <p id="quiz-start-error" class="error" role="alert"></p>
 ${walletState?journeyTrail():arenaTrail(path,spent,guestPreparation)}
 ${last?button('Соңғы нәтиже','quiz-last','secondary small'):''}`);
 if(!materialCache)loadMaterials();
}
let arenaPractice;
async function startArenaReview(subject,topic){
 const owner=walletState.uid;
 const questions=[],correct=[];
 arenaPractice??=fetch('quiz-data/arena-practice.json?v=2').then(response=>{
  if(!response.ok)throw new Error('Квиз сұрақтары жүктелмеді. Қайта ашып көр.');
  return response.json();
 }).catch(error=>{arenaPractice=null;throw error;});
 const [source,practice]=await Promise.all([loadBank([subject]),arenaPractice]);
 const entry=practice.subjects[subject]?.find(([id])=>id===topic);
 if(!entry)throw new Error('Жаттығу тақырыбын таңда.');
 const ids=new Set(entry[1]);
 const pool=shuffle(source.concat(practice.cases[subject]||[]).filter(q=>ids.has(q.id)));
 const families=new Set(),different=[],rest=[];
 for(const q of pool){
  (families.has(q.family)?rest:different).push(q);
  families.add(q.family);
 }
 for(const q of different.concat(rest).slice(0,10)){
  const choices=shuffle(q.options);
  correct.push('ABCD'[choices.findIndex(o=>o.id===q.correctAnswers[0])]);
  questions.push({id:q.id,text:q.text,context:q.context,topic,explanation:q.explanation,options:choices.map((o,i)=>({id:'ABCD'[i],text:o.text}))});
 }
 if(walletState?.uid!==owner)throw new Error('Аккаунт өзгерді. Квизді қайта аш.');
 return {questions,correct,reviewSubject:subject,issuedAt:Date.now(),day:trainingDay(),owner,guest:true};
}
async function startTopicQuiz(subject,unit){
 if(quizBusy)return;
 if(quizSession){await openQuiz();return;}
 const owner=walletState?.uid||'guest';
 quizBusy=true;
 try{
  const ids=new Set(unit.practiceIds),bank=await loadBank([subject]);
  if((walletState?.uid||'guest')!==owner)return;
  const pool=bank.filter(q=>ids.has(q.id)&&q.correctAnswers.length===1&&!isMulti(q)&&q.options.length===4);
  const selected=buildPractice(pool,{count:Math.min(10,pool.length)});
  const correct=[];
  const questions=selected.map(q=>{
   const choices=shuffle(q.options);
   correct.push('ABCD'[choices.findIndex(option=>option.id===q.correctAnswers[0])]);
   return {id:q.id,text:q.text,context:q.context,topic:unit.id,explanation:q.explanation,
    options:choices.map((option,index)=>({id:'ABCD'[index],text:option.text}))};
  });
  const issuedAt=Date.now(),value={questions,correct,issuedAt,day:trainingDay(),owner,guest:true,reviewSubject:subject,
   studyTopic:{subject,id:unit.id},answers:questions.map(()=>null),index:0,questionEndsAt:issuedAt+30000,status:'playing'};
  if(!validQuiz(value))throw new Error('Осы тақырыпқа арналған квиз жүктелмеді.');
  write('quizActive',value);quizSession=value;rememberRecent(questions);primeMatchAudio();closeModal();go('quiz');matchCue('start');
 }catch(error){showToast('Квиз ашылмады',error.message);}
 finally{quizBusy=false;}
}
async function startGuestArena(level,step){
 const response=await fetch('quiz-data/guest.json?v=41');
 if(!response.ok)throw new Error('Квиз сұрақтары жүктелмеді. Қайта ашып көр.');
 const slots=await response.json(),questions=[],correct=[];
 for(const tasks of slots){
  const variant=(step-1+questions.length)%3;
  const slot=tasks.filter((task,i)=>task[2]===level&&i%3===variant);
  if(!slot.length)throw new Error('Деңгей сұрақтары жүктелмеді. Бетті жаңартып көр.');
  const [text,values]=slot[Math.floor(Math.random()*slot.length)];
  const options=shuffle(values).map((value,i)=>({id:'ABCD'[i],text:String(value)}));
  questions.push({id:`l${level}-s${step}-q${questions.length}`,text,options});
  correct.push(options.find(option=>option.text===String(values[0])).id);
 }
 return {questions,correct,issuedAt:Date.now(),day:trainingDay(),owner:'guest',guest:true};
}
async function startQuizGame(practice=false,replay,reviewSubject,reviewTopic,competition,bonus=false){
 if(quizBusy)return;
 if(quizSession){
  const fresh=quizSession.day===trainingDay()&&Date.now()-quizSession.issuedAt<360000;
  if(fresh&&quizSession.owner===(walletState?.uid||'guest')){closeModal();go('quiz');return;}
  write('quizArchive',quizSession);
  localStorage.removeItem('talapker_quizActive');
  quizSession=null;
 }
 quizBusy=true;
 try{
 const owner=walletState?.uid||'guest',path=arenaPath(owner);
 const step=Number.isInteger(replay)&&replay>=1&&replay<=path.passed?replay:path.current;
 const level=stageLevel(step);
 let start;
 if(bonus){
  start=await (await gameApi()).startQuizBonus();
 }else if(competition){
  start=await (await gameApi()).startCompetition(competition);
  if(start.expired){await loadCompetitions();return;}
 }else if(walletState&&ARENA_SUBJECTS.includes(reviewSubject)&&isLearningSubject(reviewSubject)){
  start=await startArenaReview(reviewSubject,reviewTopic);
 }else if(!walletState||practice){
  start=await startGuestArena(level,step);
  start.owner=owner;
 }else{
  start=await(await gameApi()).startQuiz(undefined,undefined,'profile');
  if(start.exhausted){await loadGameHub();await openQuiz();return;}
 }
 if(start.done){quizResult={...start,guest:false};closeModal();go('quiz-result');await loadGameHub();return;}
 // Recover the actual level from the signed questions, including cross-device resumes.
 const identity=/^l([123])-(?:s([1-9])-)?q/.exec(start.questions?.[0]?.id);
 const actualLevel=Number(identity?.[1])||0;
 const actualStep=Number(identity?.[2])||quizStep({level:actualLevel});
 const journeyStep=arenaJourneyStep(start.questions);
 const value={...start,level:actualLevel,step:actualStep,journeyStep,index:start.submittedAnswers?10:0,answers:start.submittedAnswers||Array(10).fill(null),questionEndsAt:start.issuedAt+30000,status:start.submittedAnswers?'submitting':'playing'};if(!validQuiz(value))throw new Error('Квиз сұрақтарын жүктеу мүмкін болмады.');write('quizActive',value);if(value.owner==='guest')write('guestQuizDay',value.day);quizSession=value;quizResult=null;quizSubmitError='';closeModal();if(quizSession&&!quizSession.guest&&!quizSession.competition&&!quizSession.bonus)observeMetric('quiz_start',quizSession.day+'_'+(quizSession.slot??1),0,quizSession.owner);go('quiz');quizTick();
 }catch(e){const el=$('#quiz-start-error');if(el&&modal.open)el.textContent=e.message;else showToast('Квиз ашылмады',e.message);}finally{quizBusy=false;}if(quizSession?.status==='submitting'&&page==='quiz')await finishQuizGame();}
function quizView(){if(!quizSession)return quizResultView();const size=quizSession.questions.length,q=quizSession.questions[Math.min(size-1,quizSession.index)],index=quizSession.index,selected=quizSession.answers[index],seconds=Math.max(0,Math.ceil((quizSession.questionEndsAt-Date.now())/1000));if(quizSession.status==='submitting'||index>=size)return `<main class="quiz-shell quiz-finalizing"><div class="quiz-medal">${icon('spark')}</div><h1 id="main-heading">${quizBusy?'Нәтиже тексерілуде…':'Квиз жауаптары сақталған'}</h1><p>Сервер жауаптарыңды тексеріп, нәтижені сақтайды.</p>${quizSubmitError?`<p class="error" role="alert">${esc(quizSubmitError)}</p>`:''}<div class="account-actions">${button('Қайта тексеру','quiz-submit','',quizBusy?'disabled':'')}${button('Басты бет','nav','secondary','data-page="home"')}</div></main>`;
 const key=quizSession.guest&&quizSession.correct?.[index];
 const feedback=!selected?'Жауабыңды таңда':!key?'Жауабың сақталды':selected===key?'Дұрыс жауап!':`Қате жауап. Дұрысы · ${key}`;
 let streak=0;
 if(selected&&key){
   for(let i=index;i>=0&&quizSession.answers[i]===quizSession.correct[i];i--)streak++;
 }
 const hint=streak>1?`Қатарынан ${streak} дұрыс жауап`:index===size-1?'Қазір нәтижең ашылады':'Келесі сұрақ автоматты ашылады';
 const subject=arenaSubject(quizSession.journeyStep)||quizSession.reviewSubject;
 const material=q.context?`<p class="arena-material">${esc(q.context)}</p>`:'';
 const options=q.options.map(option=>{
   const picked=selected===option.id;
   const right=selected&&key===option.id;
   const wrong=picked&&key&&key!==option.id;
   const state=right?'correct':wrong?'incorrect':picked?'selected':'';
   return `<button class="quiz-option arena-choice ${state}" ${picked&&key?'data-outcome="'+(wrong?'incorrect':'correct')+'"':''} data-action="quiz-answer" data-option="${esc(option.id)}"
     aria-pressed="${picked}" ${selected?'disabled':''}>
     <span>${esc(option.id)}</span><strong>${esc(option.text)}</strong>
     ${right||picked?icon(wrong?'close':'check'):''}</button>`;
 }).join('');
 return `<main class="quiz-shell arena-circuit"><header class="quiz-top">
   <button class="icon-btn" data-action="quiz-leave" aria-label="Квизден шығу">${icon('back')}</button>
   <span>TALAPKER <small>${COMPETITIONS[quizSession.competition]?.label||(subject?esc(SUBJECTS[subject]):quizSession.guest?'Жеке жаттығу':'Күндік квиз')}</small></span>
   ${matchSoundButton()}<div class="quiz-clock ${!selected&&seconds<=5?'urgent':''}" id="quiz-clock" aria-label="${selected?'Жауап сақталды':'Қалған секунд'}">${selected?'✓':seconds+'<small>сек</small>'}</div>
 </header>
 <div class="quiz-steps" role="img" aria-label="${size} сұрақтың ${index+1}-сұрағы">${quizSession.answers.map((answer,i)=>
   `<i class="${i===index?'current':i<index?(answer?'done':'skipped'):''}"></i>`).join('')}</div>
 <section class="quiz-stage" data-round-scene="${index}">
   <div class="arena-prompt"><span class="quiz-position">${quizStep(quizSession)?quizStep(quizSession)+'-квиз':'Жеке квиз'} · Сұрақ ${index+1} / ${size}</span>
   ${q.topic?`<p class="arena-topic">${esc(ARENA_TOPIC_LABELS[q.topic]||TOPICS[q.topic]||UNT_SPECIFICATION[subject]?.topics.find(unit=>unit.id===q.topic)?.label)}</p>`:''}
   ${material}<h1 id="main-heading" tabindex="-1">${esc(q.text)}</h1></div>
   <div class="quiz-options" role="group" aria-label="Жауаптар">${options}</div>
   <div class="arena-turn ${selected?'arena-reveal':''}"><p role="status" class="arena-feedback" tabindex="-1">${esc(feedback)}${selected?`<small>${hint}</small>`:''}</p>
   ${selected?'<div class="arena-advance" aria-hidden="true"><i></i></div>':button('Сұрақты өткізу','quiz-skip','secondary')}</div>
 </section></main>`;
}
function showNextQuestion(){
 const focusQuestion=document.activeElement?.closest('.quiz-stage');
 matchCue('next');
 render();
 if(window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
 if(focusQuestion)$('#main-heading')?.focus({preventScroll:true});
}
function nextQuiz(){if(!quizSession||quizBusy)return;if(quizSession.index>=quizSession.questions.length){finishQuizGame();return;}quizSession.index++;quizSession.questionEndsAt=Math.min(Date.now()+30000,quizSession.issuedAt+quizSession.questions.length*30000);quizSave();if(quizSession.index>=quizSession.questions.length)finishQuizGame();else showNextQuestion();}
function quizTick(){if(!quizSession||quizBusy||quizSession.status!=='playing')return;if(page!=='quiz')return;const next=quizPosition(quizSession,Date.now());if(next.index!==quizSession.index){quizSession.index=next.index;quizSession.questionEndsAt=next.questionEndsAt;quizSave();if(next.finished){finishQuizGame();return;}showNextQuestion();}const left=Math.max(0,Math.ceil((quizSession.questionEndsAt-Date.now())/1000)),clock=$('#quiz-clock');if(clock&&!quizSession.answers[quizSession.index]){clock.innerHTML=`${left}<small>сек</small>`;clock.classList.toggle('urgent',left<=5);}}
async function finishQuizGame(){if(!quizSession||quizBusy)return;quizBusy=true;try{if(modal.open&&modal.querySelector('[data-action="quiz-leave-confirmed"]'))closeModal();quizSession.status='submitting';quizSession.index=quizSession.questions.length;quizSave();quizSubmitError='';render();let data;if(quizSession.guest){const verdicts=quizSession.answers.map((a,i)=>a===quizSession.correct[i]);data={score:verdicts.filter(Boolean).length,maximum:quizSession.questions.length,coins:0,verdicts,seconds:Math.min(300,Math.floor((Date.now()-quizSession.issuedAt)/1000))};}else data=await(await gameApi()).submitQuiz(quizSession);
 const {score,maximum,coins,seconds,verdicts}=data;
 const topic=quizSession.questions[0]?.topic;
 if(quizSession.studyTopic&&(walletState?.uid||'guest')===quizSession.owner){
  saveTopicStage(quizSession.studyTopic.subject,quizSession.studyTopic.id,'quiz',Math.round(100*score/maximum));
 }
 const review=quizSession.guest?quizSession.questions.flatMap((q,index)=>{
  if(verdicts[index]||!q.explanation)return [];
  return [{index,text:q.text,context:q.context,correct:q.options.find(option=>option.id===quizSession.correct[index])?.text,explanation:q.explanation}];
 }):data.review;
 const worldXP=quizSession.answers.some(Boolean)?companion.earn(quizSession.owner,'quiz',String(quizSession.issuedAt),score):0;
 const reportQuestions=!quizSession.guest&&quizSession.journeyStep&&quizSession.questions.every(q=>q.key)
  ?quizSession.questions.map(q=>({key:q.key,text:q.text})):null;
 const saved={worldXP,score,maximum,coins,seconds,verdicts,topic,review,reportQuestions,competition:quizSession.competition,bonus:quizSession.bonus,level:quizSession.level,step:quizStep(quizSession),journeyStep:data.journeyStep||quizSession.journeyStep,journeyNext:data.journeyNext,reviewSubject:quizSession.reviewSubject,studyTopic:quizSession.studyTopic,answered:quizSession.answers.map(Boolean),slot:quizSession.slot??1,owner:quizSession.owner,day:quizSession.day,guest:!!quizSession.guest};if(!saved.journeyStep&&!saved.reviewSubject)saveArenaProgress(saved);if(!saved.reviewSubject&&!saved.competition&&!saved.bonus)write('quizLast',saved);quizResult=saved;saved.awards=planner.quizDone(saved);if(!saved.guest&&saved.owner===planner.owner()&&saved.slot===1&&!saved.competition&&!saved.bonus)void city.record(saved);quizSession=null;try{localStorage.removeItem('talapker_quizActive');}catch{}if(page==='quiz'){matchCue('finish');page='quiz-result';window.scrollTo(0,0);}render();if(!saved.guest&&!saved.competition){if(!saved.bonus)observeMetric('quiz_finish',saved.day+'_'+saved.slot,Math.round(saved.score*100/saved.maximum),saved.owner);if(saved.coins)observeMetric('coins_quiz',String(saved.day),saved.coins,saved.owner);await loadGameHub();}
 }catch(e){quizSubmitError=e.message;render();}finally{quizBusy=false;if(page==='quiz'||page==='quiz-result')render();}}
function arenaMistakes(attempt){
 const subject=arenaSubject(attempt.journeyStep)||attempt.reviewSubject;
 const label=attempt.studyTopic
  ?UNT_SPECIFICATION[subject]?.topics.find(unit=>unit.id===attempt.studyTopic.id)?.label
  :ARENA_TOPIC_LABELS[attempt.topic];
 if(!label||!subject)return '';
 const items=(attempt.review||[]).map(q=>`<details class="arena-mistake"><summary>${q.index+1}-сұрақ · ${esc(q.text)}</summary>
 ${q.context?`<p class="arena-material">${esc(q.context)}</p>`:''}<p><b>Дұрыс жауап:</b> ${esc(q.correct)}</p><p>${esc(q.explanation)}</p></details>`).join('');
 return `<section class="arena-mistakes"><h3>${esc(label)}</h3>${items?`<p>Жауаптарды талдау</p>${items}${attempt.studyTopic?'':button('Осы тақырыпты жаттықтыру','arena-review','secondary','data-subject="'+subject+'" data-topic="'+attempt.topic+'"')}`:''}</section>`;
}
function arenaFeedbackId(attempt,question,reason){return attempt.owner+'/'+question.key+'/'+reason;}
function arenaFeedback(attempt){
 if(!attempt.reportQuestions?.length||attempt.owner!==walletState?.uid)return '';
 return `<details class="arena-feedback-form"><summary>Сұрақ туралы хабарлау</summary>
 <p>Сұрақты және байқаған мәселені таңда.</p>
 ${attempt.reportQuestions.map((q,index)=>`<details class="arena-mistake"><summary>${index+1}-сұрақ · ${esc(q.text)}</summary>
  <div class="account-actions">${Object.entries(arenaReasons).map(([reason,label])=>{
   const sent=sentArenaFeedback.has(arenaFeedbackId(attempt,q,reason));
   return button(sent?'Жіберілді':label,'arena-feedback','secondary small',`data-index="${index}" data-reason="${reason}" ${sent?'disabled':''}`);
  }).join('')}</div></details>`).join('')}</details>`;
}
async function sendArenaFeedback(target){
 const attempt=quizResult||lastQuizToday(),index=Number(target.dataset.index),reason=target.dataset.reason;
 const question=attempt?.reportQuestions?.[index];
 if(!question||!Object.hasOwn(arenaReasons,reason))return;
 target.disabled=true;
 try{
  await (await gameApi()).reportArenaQuestion(attempt,index,reason);
  sentArenaFeedback.add(arenaFeedbackId(attempt,question,reason));
  target.textContent='Жіберілді';
  showToast('Белгі жіберілді');
 }catch(error){
  target.disabled=false;
  throw error;
 }
}
function quizResultView(){
 const a=quizResult||lastQuizToday();
 if(!a)return `<main class="quiz-shell quiz-finalizing"><h1 id="main-heading">Жаңа квизден баста</h1>${button('Квизді ашу','quiz-open')}${button('Басты бет','nav','secondary','data-page="home"')}</main>`;
 const passed=a.score*100>=a.maximum*60;
 const score=`<div class="quiz-medal ${passed?'gold':''}">${icon(passed?'spark':'target')}</div><h2>Дұрыс жауаптар</h2><div class="quiz-score">${a.score}<span>/ ${a.maximum}</span></div>${worldReceipt(a.worldXP)}${cityReceipt(a)}${awardReceipt(a.awards)}`;
 const recap=Array.isArray(a.verdicts)?answerRecap(a.verdicts.map((good,i)=>good?'correct':a.answered?.[i]===true?'incorrect':a.answered?.[i]===false?'skipped':'unknown')):'';
 if(a.studyTopic)return shell(`<section class="quiz-result-card">${score}${arenaResult(a)}${arenaMistakes(a)}${recap}</section>`,'Тақырыптық квиз нәтижесі');
 return shell(`<section class="quiz-result-card"><span class="eyebrow">QUIZ ARENA · ${quizStep(a)?quizStep(a)+'-квиз · ':''}${a.guest?'ЖАТТЫҒУ':'БҮГІНГІ НӘТИЖЕ'}</span>${score}<p>${a.competition?'Жарыс нәтижесі сақталды.':a.guest?(a.owner==='guest'?'Жаттығу аяқталды. Токен жинау Telegram аккаунтымен күндік квизде қосылады.':'Токенсіз жаттығу аяқталды.'):a.coins?'+'+a.coins+' токен балансыңа қосылды.':a.journeyStep||(a.slot??1)>1?'Нәтижең сақталды.':passed?'Бүгінгі токен бонусы бұрын берілген.':'Бүгінгі нәтижең сақталды. Токен үшін кемінде 6 дұрыс жауап қажет.'}</p>${arenaResult(a)}${arenaMistakes(a)}${arenaFeedback(a)}${recap}<div class="account-actions">${button('Күндік миссиялар','nav','secondary','data-page="home"')}${button('Сыйлық сөресі','nav','secondary','data-page="coins"')}${!a.guest&&!a.level&&!a.journeyStep&&!a.competition?button('Квиздер','quiz-open','secondary'):''}</div></section>`,'Квиз нәтижесі');
}

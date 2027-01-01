import {UNT_SPECIFICATION} from './specification-2026.js?v=4';
import {COMBINATIONS} from './profile-combinations.js';
export {UNT_SPECIFICATION};
export {COMBINATIONS};

export const SUBJECTS = {
  history: 'Қазақстан тарихы', reading: 'Оқу сауаттылығы', mathLiteracy: 'Математикалық сауаттылық',
  mathematics: 'Математика', informatics: 'Информатика', physics: 'Физика', chemistry: 'Химия',
  biology: 'Биология', geography: 'География', worldHistory: 'Дүние жүзі тарихы',
  foreignLanguage: 'Шетел тілі', law: 'Құқық негіздері', kazakhLanguage: 'Қазақ тілі',
  russianLanguage: 'Орыс тілі', kazakhLiterature: 'Қазақ әдебиеті', russianLiterature: 'Орыс әдебиеті',
};
export const TOPICS = {
  equations:'Теңдеулер', equation_systems:'Теңдеулер жүйесі', inequalities:'Теңсіздіктер', numbers:'Сандар мен өрнектер',
  calculus:'Математикалық талдау', combinatorics:'Комбинаторика', modelling_analysis:'Модельдеу және талдау',
  planimetry:'Планиметрия', sequences:'Тізбектер', spatial_vectors:'Кеңістіктегі векторлар', stereometry:'Стереометрия', trigonometry:'Тригонометрия',
  computational_thinking:'Алгоритмдік ойлау', computer_systems:'Компьютерлік жүйелер', hardware_software:'Аппараттық және бағдарламалық қамту',
  information_objects:'Ақпараттық нысандар', information_processes:'Ақпараттық үдерістер', information_systems:'Ақпараттық жүйелер',
  ancient:'Ежелгі Қазақстан', early_modern:'Жаңа заман тарихы', independence:'Тәуелсіз Қазақстан', medieval:'Орта ғасырлар',
  twentieth_century_first_half:'XX ғасырдың бірінші жартысы', twentieth_century_second_half:'XX ғасырдың екінші жартысы',
  education_science_history_culture:'Білім, ғылым және мәдениет', people_nature:'Адам және табиғат', states_cities_social_relations:'Қоғам және мемлекет',
  change_dependencies:'Өзгерістер мен тәуелділіктер', quantitative_reasoning:'Сандық пайымдау', space_form:'Кеңістік пен пішін', uncertainty:'Ықтималдық және статистика',
  civil_law:'Азаматтық құқық', constitutional_law:'Конституциялық құқық', criminal_law:'Қылмыстық құқық', state_law:'Мемлекет және құқық',
  abai_studies:'Абайтану', folklore:'Фольклор', literary_history:'Әдебиет тарихы', poetry:'Поэзия', twentieth_century:'XX ғасыр әдебиеті',
  atomic_structure:'Атом құрылысы', chemical_bonding:'Химиялық байланыс', quantitative_chemistry:'Сандық химия', reaction_rates:'Реакция жылдамдығы', redox:'Тотығу-тотықсыздану', solutions:'Ерітінділер',
  population_geography:'Халық географиясы', ecology:'Экология',
  atmosphere:'Атмосфера', cartography:'Картография', earth_science:'Жер туралы ғылым', geoinformatics:'Геоинформатика', kazakhstan_geography:'Қазақстан географиясы', physical_geography:'Физикалық география',
  drama:'Драматургия', epic_prose:'Эпикалық проза', poetry_and_novel:'Поэзия және роман', psychological_novel:'Психологиялық роман',
  cell_biology:'Жасуша биологиясы', evolution:'Эволюция', genetics:'Генетика', human_biology:'Адам биологиясы', plant_biology:'Өсімдік биологиясы',
  electricity:'Электр құбылыстары', energy:'Энергия', mechanics:'Механика', molecular_physics:'Молекулалық физика', optics:'Оптика',
  lexis:'Лексика', morphology:'Морфология', phonetics:'Фонетика', syntax:'Синтаксис', word_formation:'Сөзжасам',
  ancient_history:'Ежелгі дүние', culture:'Мәдениет', international_relations:'Халықаралық қатынастар', medieval_history:'Орта ғасырлар', modern_history:'Жаңа заман', revolutions:'Революциялар',
  language_use:'Тілді қолдану', verb_forms:'Етістік формалары', atomic_physics:'Атом және ядро физикасы', organic_chemistry:'Органикалық химия',
};
for (const subject of Object.values(UNT_SPECIFICATION)) {
  for (const topic of subject.topics) TOPICS[topic.id] = topic.label;
}
export const topicName = q => TOPICS[q.topic] || q.curriculumObjective || q.topic;
export const isMulti = q => ['multipleChoice','contextMultiple','matching'].includes(q.type);
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export const CONTENT_VERSION=3;
export const DIFFICULTY_BLUEPRINT=Object.freeze({easy:10,medium:40,hard:50});
const LEVELS=['easy','medium','hard'];
const signature=q=>JSON.stringify([q.text,q.context||'',q.code||'']);
export const isAuthored=q=>typeof q.family==='string'&&q.family.startsWith('authored_');
function groupsFor(pool,size){
  const groups=new Map();
  for(const q of pool){if(q.contextId&&q.contextSize===size){if(!groups.has(q.contextId))groups.set(q.contextId,[]);groups.get(q.contextId).push(q);}}
  return [...groups.values()].filter(qs=>qs.length===size&&new Set(qs.map(q=>q.contextPosition)).size===size&&qs.every(q=>q.context===qs[0].context)).map(qs=>qs.sort((a,b)=>a.contextPosition-b.contextPosition));
}
function selectQuestions(pool,quotas,random,recent,used=new Set()){
  const result=[],families=new Map(),topics=new Map();
  for(const level of LEVELS){
    const candidates=shuffle(pool.filter(q=>q.difficulty===level),random);
    let preferAuthored=level!=='easy';
    for(let i=0;i<(quotas[level]||0);i++){
      const available=candidates.filter(q=>!used.has(q.id)&&!used.has('stem:'+signature(q))&&!result.some(p=>p.id===q.id));
      available.sort((a,b)=>Number(recent.has(a.id))-Number(recent.has(b.id))
        || (preferAuthored?Number(isAuthored(b))-Number(isAuthored(a)):0)
        || (families.get(a.family||a.subtopic)||0)-(families.get(b.family||b.subtopic)||0)
        || (topics.get(a.topic)||0)-(topics.get(b.topic)||0));
      const selected=available[0];if(!selected)throw new Error('Осы деңгейде сұрақ жеткіліксіз. Базаны жаңартып көріңіз.');
      if(isAuthored(selected))preferAuthored=false;
      result.push(selected);used.add(selected.id);used.add('stem:'+signature(selected));families.set(selected.family||selected.subtopic,(families.get(selected.family||selected.subtopic)||0)+1);topics.set(selected.topic,(topics.get(selected.topic)||0)+1);
    }
  }
  return shuffle(result,random);
}
function selectContext(pool,size,random,recent,preferAuthored){
  const groups=shuffle(groupsFor(pool,size),random);
  const editorialOrder=preferAuthored===undefined?0:preferAuthored?1:-1;
  groups.sort((a,b)=>a.filter(q=>recent.has(q.id)).length-b.filter(q=>recent.has(q.id)).length
    || editorialOrder*(Number(b.every(isAuthored))-Number(a.every(isAuthored))));
  if(!groups.length)throw new Error('Толық мәтіндік блок табылмады. Базаны жаңартыңыз.');
  return groups[0];
}
export function buildFullExam(bank, profiles, random = Math.random, options={}) {
  if (!COMBINATIONS.some(c=>c.join()===profiles.join())) throw new Error('Бейіндік пәндердің жарамды комбинациясын таңдаңыз.');
  const recent=new Set(options.recentIds||[]),result=[];
  for (const subject of ['history','reading','mathLiteracy',...profiles]) {
    const pool=bank.filter(q=>q.subject===subject);
    if(subject==='reading'){
      let preferAuthored=true;
      for(const size of [2,3,5]){
        const block=selectContext(pool,size,random,recent,preferAuthored);
        result.push(...block);
        if(block.every(isAuthored))preferAuthored=false;
      }
    }else if(subject==='history' && pool.some(q=>q.type==='contextSingle')){
      // Public intensive tests use two different five-item sources. Legacy
      // reward forms without these sources retain their original seeded order.
      const singles=pool.filter(q=>q.type==='singleChoice');
      result.push(...selectQuestions(singles,{easy:2,medium:4,hard:4},random,recent));
      const first=selectContext(pool,5,random,recent);
      const second=selectContext(pool.filter(q=>q.contextId!==first[0].contextId),5,random,recent);
      result.push(...first,...second);
    }else if(profiles.includes(subject)){
      const used=new Set();
      for(const [type,quotas] of [['singleChoice',{easy:4,medium:9,hard:12}],['multipleChoice',{medium:2,hard:3}],['matching',{medium:3,hard:2}]]){
        const selected=selectQuestions(pool.filter(q=>q.type===type),quotas,random,recent,used);
        if(type==='singleChoice'){result.push(...selected,...selectContext(pool.filter(q=>q.type==='contextSingle'),5,random,recent));}else result.push(...selected);
      }
    }else result.push(...selectQuestions(pool,{easy:subject==='history'?2:1,medium:subject==='history'?8:4,hard:subject==='history'?10:5},random,recent));
  }
  if(result.length!==120||result.reduce((n,q)=>n+q.points,0)!==140||new Set(result.map(q=>q.id)).size!==120)throw new Error('Тест құрылымы сәйкес емес.');
  for(const [level,count] of [['easy',12],['medium',48],['hard',60]])if(result.filter(q=>q.difficulty===level).length!==count)throw new Error('Күрделілік квотасы сәйкес емес.');
  return result;
}
export function buildPractice(bank,{count=10,random=Math.random,recentIds=[]}={}){
  const quotas={easy:Math.floor(count/10),medium:Math.round(count*.4),hard:count-Math.floor(count/10)-Math.round(count*.4)},recent=new Set(recentIds),used=new Set(),out=[];
  // Short topic drills may lack a level; fall back honestly to available items instead of relabeling.
  for(const level of LEVELS){const available=bank.filter(q=>q.difficulty===level);out.push(...selectQuestions(available,{[level]:Math.min(quotas[level],available.length)},random,recent,used));}
  if(out.length<count)out.push(...shuffle(bank.filter(q=>!used.has(q.id)),random).slice(0,count-out.length));
  return shuffle(out,random);
}
export function isCorrect(question, selected = []) {
  return selected.length > 0 && selected.length === question.correctAnswers.length && new Set(selected).size === selected.length && question.correctAnswers.every(a => selected.includes(a));
}
export function questionScore(question,selected=[],scoringVersion=2){
  if(!selected.length||new Set(selected).size!==selected.length||selected.some(id=>!question.options.some(o=>o.id===id)))return 0;
  if(isCorrect(question,selected))return question.points;
  if(scoringVersion===1||!isMulti(question)||question.points!==2)return 0;
  const good=selected.filter(id=>question.correctAnswers.includes(id)).length,bad=selected.length-good,total=question.correctAnswers.length;
  // UNT Rules §18: for 1/2 correct options, at least one correct and <=1 wrong;
  // for 3 correct options, at least two correct and <=1 wrong earn one point.
  return bad<=1&&good>=(total===3?2:1)?1:0;
}
export function scoreSession(session, now = Date.now()) {
  let score=0, maximum=0, correct=0, incorrect=0, unanswered=0,partial=0;
  const subjects={}, topics={};
  for (const q of session.questions) {
    const selected=session.answers[q.id] || [], good=isCorrect(q,selected);
    const earned=questionScore(q,selected,session.scoringVersion||2);maximum+=q.points;score+=earned;if(earned>0&&!good)partial++;if(good){correct++;}else if(selected.length)incorrect++;else unanswered++;
    const subject=subjects[q.subject] ||= {subject:q.subject,score:0,maximum:0,total:0,correct:0};
    subject.maximum+=q.points;subject.total++;subject.score+=earned;
    if(good)subject.correct++;
    if(q.mixedTopics)continue;
    const key=`${q.subject}:${q.topic}`;
    const topic=topics[key] ||= {subject:q.subject,topic:q.topic,label:topicName(q),score:0,maximum:0,total:0,correct:0};
    topic.maximum+=q.points;topic.total++;topic.score+=earned;
    if(good)topic.correct++;
  }
  const withPercent = row => ({...row,percent:Math.round(row.score/row.maximum*100)});
  return {id:session.id,mode:session.mode,scoringVersion:session.scoringVersion||2,contentVersion:session.contentVersion||1,difficultyProfile:session.difficultyProfile||'legacy',completedAt:now,score,maximum,correct,incorrect,unanswered,partial,
    seconds:Math.max(0,Math.floor((Math.min(now,session.endsAt)-session.startedAt)/1000)),
    subjects:Object.values(subjects).map(withPercent), topics:Object.values(topics).map(withPercent).sort((a,b)=>a.percent-b.percent || b.total-a.total),
    questions:session.questions,answers:session.answers};
}
// Hourly encouragement is driven by elapsed time, not by tick counts. A backgrounded
// browser produces at most one message on return, without extending the exam deadline.
export function motivationDue(session, now) {
  const hour=Math.floor((now-session.startedAt)/3600000);
  return hour>0 && hour>session.motivatedHour && now<session.endsAt ? hour : null;
}
export function subjectCompleted(session, previousSubject, nextSubject) {
  if(previousSubject===nextSubject || session.motivatedSubjects.includes(previousSubject)) return false;
  const qs=session.questions.filter(q=>q.subject===previousSubject);
  return qs.length>0 && qs.every(q=>session.answers[q.id]?.length);
}
export function formatTime(seconds) { const s=Math.max(0,Math.floor(seconds)); return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; }

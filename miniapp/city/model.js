import {buildPractice} from '../model.js?v=37';
import {trainingWeek} from '../growth-model.js?v=37';

export const buildings=[
 ['hall','Әкімдік',0,'Қала өскен сайын жаңа атақ пен қала көрінісі ашылады.','Қала атақтары'],
 ['library','Кітапхана',1,'Күніне бір қосымша пәндік тест. Әр жауапқа түсіндірме беріледі.','Пәнді таңдау'],
 ['games','Ойын орталығы',2,'Шағын ойындардан 10% артық XP жинайсың.','Ойындар'],
 ['lab','Зертхана',3,'Таңдаған пәніңнен 10 күрделі сұрақты шеш.','Тапсырмаларды ашу'],
 ['arena','Арена',4,'Күнделікті лимитіңе бір достық дуэль қосылады.','Дуэльге өту'],
 ['bank','Банк',5,'Банк ашылғаннан кейін тесттен жиналған әр 20 токенге 1 токен қосылады.','Токендер тарихы'],
 ['shop','Дүкен',7,'Redmi қуаттағышы мен Xiaomi Smart Band 9 білезігіне 5% жеңілдік. Сыйлықтың басқа шарттары сақталады.','Сыйлықтарды көру'],
 ['university','Университет',10,'Әр дүйсенбіде бір тегін толық ҰБТ ашылады. Өткен аптадағы мүмкіндік жиналмайды.','Толық ҰБТ']
].map(([id,title,need,detail,action])=>({id,title,need,detail,action}));
export const cityTitle=level=>level>=10?'Мегаполис әкімі':level>=5?'Бас сәулетші':level>=2?'Сәулетші':'Құрылысшы';
export const available=(level,id)=>buildings.some(b=>b.id===id&&level>=b.need);
export const cityName=id=>'Қала '+id.slice(0,6).toUpperCase();
export const weekId=day=>'city_'+trainingWeek(day);
export function advanceCity(old={},day,{days=0,daily=0,quiz=0,exam=0}={}){
 const week=trainingWeek(day),same=old.day===day;
 const tests=(old.tests||0)+Number(exam>0&&!(same&&old.exam));
 const energy=(old.energy||0)+Number(quiz>0&&!(same&&old.quiz));
 const level=days+tests+energy;
 const today=(daily?5:0)+quiz+Math.min(exam,8);
 const points=(old.week===week?old.points:0)+today-(same?old.today:0);
 const bank=(old.bank||0)+(available(old.level,'bank')?exam-(same?old.exam:0):0);
 return {day,week,days,tests,energy,level,quiz,exam,today,points,bank,paid:Math.floor(bank/20)};
}

export function cityQuestions(bank,mode,recentIds=[]){
 const pool=bank.filter(q=>mode!=='lab'||q.difficulty==='hard');
 return buildPractice(pool,{recentIds});
}
export function cityInvitation(raw){
 const match=/^city_([0-9]{4,5})_([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.exec(raw);
 return match?{week:match[1],alias:match[2]}:null;
}

export function cityGain(old,next,source,paid=0){
 const gained=source==='quiz'?next.energy>(old.energy||0):source==='daily'?next.days>(old.days||0):next.tests>(old.tests||0);
 const changes=gained?[source==='quiz'?'+1 энергия':'+1 материал']:[];
 if(paid)changes.push('Банк +'+paid+' токен');
 for(const b of buildings)if((old.level||0)<b.need&&next.level>=b.need)changes.push(b.title+' ашылды');
 return changes;
}

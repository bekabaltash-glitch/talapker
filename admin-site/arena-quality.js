export const ARENA_MIN_SAMPLE=5;
const itemKey=/^aq_[a-f0-9]{20}$/;

export function summarizeArenaQuality(results,reports,catalog){
 const counts=new Map();
 function row(key){
  if(!counts.has(key)){
   const [subject,topic,text,context]=catalog[key]||[];
   counts.set(key,{key,subject,topic,text,context,played:0,correct:0,wrong:0,skipped:0,unclear:0,wrong_key:0});
  }
  return counts.get(key);
 }
 for(const result of results){
  const {keys,marks}=result;
  if(!Array.isArray(keys)||keys.length!==10||new Set(keys).size!==10||keys.some(key=>!itemKey.test(key))
   ||typeof marks!=='string'||!(/^[cws]{10}$/).test(marks))continue;
  keys.forEach((key,i)=>{
   const entry=row(key);
   entry.played++;
   entry[marks[i]==='c'?'correct':marks[i]==='w'?'wrong':'skipped']++;
  });
 }
 for(const report of reports){
  if(itemKey.test(report.question)&&['unclear','wrong_key'].includes(report.reason))row(report.question)[report.reason]++;
 }
 return [...counts.values()].map(entry=>({...entry,flags:entry.unclear+entry.wrong_key,
  missedRate:entry.played>=ARENA_MIN_SAMPLE?Math.round(100*(entry.wrong+entry.skipped)/entry.played):null}));
}

export function demoArenaQuality(catalog){
 const keys=Object.keys(catalog).slice(0,10);
 return {results:Array.from({length:8},(_,i)=>({keys,marks:i<5?'wscccccccc':'cwcccccccc'})),
  reports:[{question:keys[0],reason:'unclear'},{question:keys[1],reason:'wrong_key'}]};
}

export function arenaQualityView(data,{days,filter,subject,limit,subjects,escape,fmt,pct}){
 const modes={all:'Барлығы',flagged:'Белгіленген',missed:'Қиын болған'};
 const rows=data.quality.filter(row=>(!subject||row.subject===subject)
  &&(filter==='all'||(filter==='flagged'?row.flags>0:row.missedRate>0)));
 rows.sort((a,b)=>filter==='missed'
  ?(b.missedRate??-1)-(a.missedRate??-1)||b.played-a.played
  :b.flags-a.flags||(b.missedRate??-1)-(a.missedRate??-1)||b.played-a.played);
 return `<section class="panel"><header><h2>Сұрақтарды тексеру</h2><span class="muted">Соңғы ${days} күн</span></header>
 <div class="filters quality-filters">
 <label>Пән <select id="quality-subject"><option value="">Барлық пән</option>${Object.entries(subjects).map(([id,label])=>`<option value="${id}" ${id===subject?'selected':''}>${escape(label)}</option>`).join('')}</select></label>
 <label>Сұрақтар <select id="quality-filter">${Object.entries(modes).map(([id,label])=>`<option value="${id}" ${id===filter?'selected':''}>${label}</option>`).join('')}</select></label>
 </div>
 ${data.qualityLimited?'<p class="info-note">Кесте кезеңдегі соңғы 5 000 квиз нәтижесі мен 5 000 белгіге дейін қамтиды.</p>':''}
 ${rows.length?`<div class="table-wrap" tabindex="0" aria-label="Квиз сұрақтары"><table class="quality-table">
 <thead><tr><th>Сұрақ</th><th>Талпыныс</th><th>Қате</th><th>Жауапсыз</th><th>Қате не жауапсыз</th><th>Түсініксіз</th><th>Жауап қате</th></tr></thead>
 <tbody>${rows.slice(0,limit).map(row=>`<tr><td><details><summary>${escape(row.text||row.key)}</summary>
 <small>${escape(subjects[row.subject]||'')} ${escape(row.topic||'')}</small>
 ${row.context?`<p>${escape(row.context)}</p>`:''}<code>${escape(row.key)}</code></details></td>
 <td>${fmt(row.played)}</td><td>${fmt(row.wrong)}</td><td>${fmt(row.skipped)}</td><td>${pct(row.missedRate)}</td>
 <td>${fmt(row.unclear)}</td><td>${fmt(row.wrong_key)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Бұл іріктеуде дерек әлі жиналмады.</p>'}
 ${rows.length>limit?'<button class="link" data-action="quality-more">Тағы көрсету</button>':''}
 <p class="info-note">Үлес кемінде ${ARENA_MIN_SAMPLE} талпыныстан кейін есептеледі. Оқушы белгілері бөлек саналады.</p></section>`;
}

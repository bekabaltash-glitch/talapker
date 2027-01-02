// The learning path: every exam topic in order, cut into steps of five short questions.
export const STEP_SIZE=5,STEP_PASS=60;
// Topics with few checked questions are joined with the next ones so that each step has enough of them.
export function pathSteps(subject,topics){
 const steps=[];let open=null;
 for(const topic of topics){
  if(!topic.practiceIds?.length)continue;
  open||={id:subject+':'+topic.id,subject,topic:topic.id,label:topic.label,topics:[],questions:[]};
  open.topics.push(topic.id);open.questions.push(...topic.practiceIds);
  if(open.questions.length>=STEP_SIZE){steps.push(open);open=null;}
 }
 if(open&&steps.length){const last=steps.at(-1);last.topics.push(...open.topics);last.questions.push(...open.questions);}
 else if(open)steps.push(open);
 return steps;
}
// One unit holds one step from every subject that still has steps left.
export function pathUnits(subjects,specification){
 const columns=subjects.map(id=>pathSteps(id,specification[id].topics)),units=[];
 for(let i=0;columns.some(steps=>steps[i]);i++)units.push(columns.map(steps=>steps[i]).filter(Boolean));
 return units;
}
export function pathState(units,done){
 const steps=units.flat(),next=steps.find(step=>!done(step))||null;
 return {steps,next,unit:next?units.findIndex(unit=>unit.includes(next)):units.length-1,passed:steps.filter(done).length};
}

const glyphs={history:'Қ',reading:'Аа',mathLiteracy:'%',mathematics:'∑',informatics:'{ }',biology:'ДНҚ',chemistry:'H₂O',physics:'F',geography:'N',
 foreignLanguage:'Ab',worldHistory:'IV',law:'§',kazakhLanguage:'Ә',kazakhLiterature:'А',russianLanguage:'Я',russianLiterature:'Р'};
const X=[24,72];
export const playMark='<svg class="icon path-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
// Rows: {id, action, extra, title, note, symbol, state: 'done' | 'now' | ''}. The row finished last is drawn with motion.
export function createPathView({esc,icon,subjects}){
 const stepRow=(step,state)=>({id:step.id,action:'path-start',extra:`data-step="${esc(step.id)}"`,title:step.label,note:subjects[step.subject],symbol:glyphs[step.subject]||'•',state});
 const markOf=item=>item.state==='done'?icon('check'):item.state==='now'?playMark:item.icon?icon(item.icon):`<b aria-hidden="true">${item.symbol}</b>`;
 const row=(item,i,rows)=>{
  const from=X[i%2],to=X[(i+1)%2],side=i%2?'left':'right';
  const spoken=item.title+', '+item.note+(item.state==='done'?', өтілді':item.state==='now'?', келесі қадам':'');
  return `<li class="path-row ${item.state?'is-'+item.state:''} ${item.just?'just-done':''}">
   ${i<rows.length-1?`<svg class="path-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${from} 0C${from} 56 ${to} 44 ${to} 100"/>${item.state==='done'?`<path class="walked" d="M${from} 0C${from} 56 ${to} 44 ${to} 100"/>`:''}</svg>`:''}
   <button type="button" class="path-node" style="left:${from}%" data-action="${item.action}" ${item.extra||''} aria-label="${esc(spoken)}">${markOf(item)}</button>
   <span class="path-text ${side}" aria-hidden="true"><strong>${esc(item.title)}</strong><small class="${item.noteClass||''}">${esc(item.state==='done'?'Өтілді':item.note)}</small></span></li>`;
 };
 // The same unit in one line, for the home page.
 const strip=rows=>`<span class="path-strip" aria-hidden="true">${rows.map(item=>`<i class="${item.state?'is-'+item.state:''} ${item.just?'just-done':''}">${markOf(item)}</i>`).join('')}</span>`;
 return {stepRow,strip,list:rows=>`<ol class="path" aria-label="Оқу жолы">${rows.map(row).join('')}</ol>`};
}

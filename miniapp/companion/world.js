import {dayKey} from './needs-model.js';

export const regions={
 stars:{title:'Шоқжұлдыз',need:0,xp:50,symbol:'spark',description:'Барлық жұлдызды жақ. Біреуін түртсең, өзі мен төрт жағындағы көршілері ауысады.'},
 water:{title:'Ай көлі',need:50,xp:60,symbol:'layers',description:'Суды бір ыдыстан екіншісіне құйып, қажетті көлемді өлше.'},
 slide:{title:'Орбита',need:140,xp:70,symbol:'grid',description:'Бос орынға көрші тасты жылжыт. 1-ден 8-ге дейін ретімен тізіп шық.'}
};
export const activities={
 mafia:'Мафия',lesson:'Сабақ',exam:'Тест',quiz:'Квиз',duel:'Дуэль',group:'Топтық тапсырма',live:'Тікелей квиз',travel:'Саяхат',light:'Жарықты жеткіз'
};
export const nextRegion=xp=>Object.values(regions).find(r=>r.need>xp);
export const todayMask=(state,at=Date.now())=>(state.worldDays?.[dayKey(at)]||0)&7;
export function restoreDays(days){
 return Object.fromEntries(Object.entries(days||{}).filter(([k,v])=>/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isInteger(v)&&v>0&&v<=15)
  .sort(([a],[b])=>a.localeCompare(b)).slice(-7));
}
export const lightDone=(state,at=Date.now())=>!!(state.worldDays?.[dayKey(at)]&8);
export function worldPoints(kind,correct){
 if(kind==='mafia')return correct===1?40:0;
 if(kind==='lesson')return 10;
 if(kind==='travel'||kind==='light')return 25;
 if(!Number.isSafeInteger(correct)||correct<1)return 0;
 return (kind==='exam'||kind==='group')?Math.min(120,correct*2):Math.min(60,correct*5);
}
export function addProgress(state,run){
 if(!run.xp)return {worldDays:state.worldDays,bonus:0};
 const date=dayKey(run.at),flags=state.worldDays?.[date]||0,prev=flags&7;
 const bit=['lesson','exam','group'].includes(run.kind)?1:['quiz','live','duel'].includes(run.kind)?2:4;
 const mask=prev|bit;
 return {worldDays:restoreDays({...state.worldDays,[date]:flags|mask|(run.kind==='light'?8:0)}),bonus:mask===7&&prev!==7?30:0};
}

// Every starting board comes from legal moves. Every hint leads to a solution.
const neighbours=i=>[i-3,i+3,i-1,i+1].filter(j=>j>=0&&j<9&&Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))===1);
const pick=(array,random)=>array[Math.floor(random()*array.length)];
const starMasks=Array.from({length:9},(_,i)=>[i,...neighbours(i)].reduce((m,j)=>m|(1<<j),0));
const pools=[[3,5,4],[5,8,6],[4,7,2],[3,7,5],[5,9,7],[4,9,6]];
const goal='123456780';
const swap=(board,a,b)=>{
 const next=board.split('');
 [next[a],next[b]]=[next[b],next[a]];
 return next.join('');
};
function pour([a,b],[x,y],key){
 const left=Math.min(a,y-b),right=Math.min(b,x-a);
 return [[x,b],[a,y],[a-left,b+left],[a+right,b-right],[0,b],[a,0]][key];
}
function waterHint(g){
 const queue=[[g.board,null]],seen=new Set([g.board.join()]);
 for(const [cells,first] of queue){
  for(let i=0;i<6;i++){
   const next=pour(cells,g.pool,i);
   if(next.includes(g.pool[2]))return first??i;
   if(!seen.has(next.join())){seen.add(next.join());queue.push([next,first??i]);}
  }
 }
}
function slideStart(random){
 const path=[goal];
 for(let i=0;i<10;i++){
  const last=path.at(-1),zero=last.indexOf('0');
  const next=neighbours(zero).map(j=>swap(last,j,zero)).filter(b=>!path.includes(b));
  if(!next.length)break;
  path.push(pick(next,random));
 }
 return path;
}
export function newBoard(kind,random=Math.random){
 if(!Object.hasOwn(regions,kind))throw Error('Unknown region');
 const game={kind,moves:0,won:false,hint:null};
 if(kind==='water'){
  game.pool=pick(pools,random);
  game.board=[0,0];
 }else if(kind==='stars'){
  let board=511;
  const keys=starMasks.map((_,i)=>i);
  for(let i=0;i<5;i++)board^=starMasks[keys.splice(Math.floor(keys.length*random()),1)[0]];
  game.board=board;
 }else{
  game.startPath=slideStart(random);game.path=game.startPath.slice();
  game.board=game.path.at(-1);
 }
 game.start=game.board;
 return game;
}
export function resetBoard(g){
 if(g.won)return;
 g.board=g.start;g.moves=0;g.hint=null;
 if(g.startPath)g.path=g.startPath.slice();
}
export function boardHint(g){
 if(g.won)return null;
 if(g.kind==='water')return waterHint(g);
 if(g.kind==='slide')return g.path.at(-2).indexOf('0');
 for(let mask=1;mask<512;mask++){
  let v=g.board;
  for(let i=0;i<9;i++)if(mask&(1<<i))v^=starMasks[i];
  if(v===511)return Math.log2(mask&-mask);
 }
}
export function moveBoard(g,key){
 if(g.won||!Number.isInteger(key)||key<0||key>8)return false;
 if(g.kind==='water'){
  const next=pour(g.board,g.pool,key);
  if(!next||next.join()===g.board.join())return false;
  g.board=next;g.won=next.includes(g.pool[2]);
 }else if(g.kind==='stars'){
  g.board^=starMasks[key];g.won=g.board===511;
 }else{
  const zero=g.board.indexOf('0');
  if(!neighbours(zero).includes(key))return false;
  g.board=swap(g.board,key,zero);
  const i=g.path.indexOf(g.board);
  if(i<0)g.path.push(g.board);else g.path.length=i+1;
  g.won=g.board===goal;
 }
 g.moves++;g.hint=null;
 return true;
}

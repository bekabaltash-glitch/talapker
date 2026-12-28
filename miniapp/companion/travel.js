import {dayKey} from './needs-model.js';

export const places=[
 ['Көлсай','#67bacc','#ffe5ad','#365e72','#174f51','#3b9992'],
 ['Шарын','#ee876c','#ffdd90','#b75c41','#743842','#ec945d'],
 ['Бурабай','#899ded','#fde0de','#5c7296','#273762','#659ed4'],
 ['Бозжыра','#ddad76','#fff1b8','#d8a884','#ac6959','#f7d8aa'],
 ['Алтай','#4085a8','#dbf4ff','#567790','#243452','#7094b5'],
 ['Алакөл','#8871bb','#ffceb5','#7f5a91','#40385c','#786ada'],
 ['Баянауыл','#6dbaa2','#f6edb7','#41765c','#183f43','#63a899'],
 ['Медеу','#39418a','#de8bc2','#574780','#2c2750','#766aaf']
];
export const travelDay=(at=Date.now())=>Date.parse(dayKey(at))/86400000;
const monday=day=>day-(day+3)%7;
export function restoreTravel(input,today=travelDay()){
 const days=Array.isArray(input?.days)?input.days:[];
 const unique=[...new Set(days.filter(day=>Number.isInteger(day)&&day>0&&day<=today))].sort((a,b)=>a-b).slice(-365);
 const unlocked=Math.min(places.length,Math.floor(unique.length/3));
 const scene=Number.isInteger(input?.scene)&&input.scene>=0&&input.scene<unlocked?input.scene:-1;
 return {days:unique,scene};
}
export function journey(state,today=travelDay()){
 const {days,scene}=restoreTravel(state.travel,today);
 const count=days.length,unlocked=Math.min(places.length,Math.floor(count/3));
 return {scene,unlocked,count,today,done:days.includes(today),week:days.filter(d=>d>=monday(today)).length,
  next:Math.floor(count/3)%places.length,left:3-count%3};
}
export function neighbour(a,b){
 return Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1;
}
// Generate a complete walk first so every board has at least one solution.
export function trail(day){
 let seed=day;
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 const cells=Array.from({length:16},(_,i)=>i);
 const target=12+day%4;
 const path=[];
 function extend(pos){
  path.push(pos);
  if(path.length===target)return true;
  const options=cells.filter(i=>neighbour(pos,i)&&!path.includes(i));
  while(options.length){
   const [next]=options.splice(Math.floor(random()*options.length),1);
   if(extend(next))return true;
  }
  path.pop();
  return false;
 }
 extend(Math.floor(random()*16));
 return path;
}
export function validWalk(route,walk){
 return Array.isArray(walk)&&walk.length===route.length&&walk[0]===route[0]&&walk.at(-1)===route.at(-1)
  &&new Set(walk).size===walk.length&&walk.every((pos,i)=>route.includes(pos)&&(!i||neighbour(pos,walk[i-1])));
}
export function travelAction(state,action){
 if(!Number.isSafeInteger(action.at)||action.at<=0||action.at>Date.now()+86400000)return state;
 const today=travelDay(action.at);
 const current=restoreTravel(state.travel);
 if(action.kind==='scene'){
  const next=restoreTravel({...current,scene:action.id});
  return action.id===next.scene?{...state,travel:next}:state;
 }
 if(today>travelDay()||current.days.includes(today)||!validWalk(trail(today),action.walk))return state;
 return {...state,travel:restoreTravel({...current,days:[...current.days,today]})};
}
export function landscape(index){
 const [,sky,light,far,near,water]=places[index];
 return `<span class="miu-land land-${index}" aria-hidden="true" style="--sky:${sky};--light:${light};--far:${far};--near:${near};--water:${water}">
  <i class="land-sun"></i><i class="land-far"></i><i class="land-near"></i><i class="land-water"></i></span>`;
}

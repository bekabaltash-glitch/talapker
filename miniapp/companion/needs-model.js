export const FREE_THEMES=['sky','apricot','sea','forest'];
export const DEFAULT_THEME='classic';
export const THEME_PRICES={cherry:120,sand:140,ocean:180,night:200,cocoa:160,mandarin:200,clean:100,mint:140,emerald:240};
export const FOODS=[
 {id:'kibble',name:'Құрғақ жем',price:6,fill:35,description:'Тоқтыққа +35'},
 {id:'fish',name:'Балық',price:12,fill:65,description:'Тоқтыққа +65'},
 {id:'treat',name:'Тәтті тіскебасар',price:8,fill:20,description:'Тоқтыққа +20'}
];
export const themeCost=id=>id==='classic'||FREE_THEMES.includes(id)?0:THEME_PRICES[id];
export const ownsTheme=(state,id)=>id==='classic'||FREE_THEMES.includes(id)||state.ownedThemes.includes(id);
export function buyTheme(state,id){
 const price=themeCost(id);
 if(price===undefined)return {ok:false,state,error:'unknown'};
 if(ownsTheme(state,id))return {ok:true,state:{...state,theme:id,themeChoice:'custom'},spent:0};
 if(state.coins<price)return {ok:false,state,error:'balance',missing:price-state.coins};
 return {ok:true,state:{...state,coins:state.coins-price,ownedThemes:[...state.ownedThemes,id],theme:id,themeChoice:'custom'},spent:price};
}
export function applyOwnedTheme(state,id){return ownsTheme(state,id)?{ok:true,state:{...state,theme:id,themeChoice:'custom'}}:{ok:false,state,error:'locked'};}
export function dayKey(at=Date.now()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Qyzylorda',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));
 const value=type=>parts.find(p=>p.type===type).value;
 return `${value('year')}-${value('month')}-${value('day')}`;
}
const dayNumber=key=>Date.parse(key+'T00:00:00Z')/86400000;
export function streakInfo(streak,at=Date.now()){
 const gap=streak.lastDay?dayNumber(dayKey(at))-dayNumber(streak.lastDay):Infinity;
 return {count:gap<=1?streak.count:0,today:gap===0,days:streak.days||[]};
}
export function recordStudyDay(streak,at=Date.now()){
 const today=dayKey(at),view=streakInfo(streak,at);
 if(view.today)return streak;
 return {count:view.count+1,lastDay:today,days:[...(streak.days||[]).filter(d=>d!==today),today].slice(-31)};
}
export function petStatus(state,at=Date.now()){
 const care=state.petCare,elapsed=Math.max(0,at-care.updatedAt),hours=elapsed/3600000;
 return {...care,hunger:Math.max(15,Math.min(100,care.hunger-hours*4)),energy:Math.max(10,Math.min(100,care.energy+(care.sleeping?elapsed/60000*8:-hours*5)))};
}
export function settlePet(state,at=Date.now()){return {...state,petCare:{...petStatus(state,at),updatedAt:at}};}
export function buyFood(state,id){
 const food=FOODS.find(f=>f.id===id);
 if(!food)return {ok:false,state,error:'unknown'};
 if(state.coins<food.price)return {ok:false,state,error:'balance',missing:food.price-state.coins};
 return {ok:true,state:{...state,coins:state.coins-food.price,food:{...state.food,[id]:state.food[id]+1}}};
}
export function feedPet(state,id,at=Date.now()){
 const food=FOODS.find(f=>f.id===id),care=petStatus(state,at);
 if(!food)return {ok:false,state,error:'unknown'};
 if(care.sleeping)return {ok:false,state,error:'sleeping'};
 if(care.hunger>=95)return {ok:false,state,error:'full'};
 if(!state.food[id])return {ok:false,state,error:'empty'};
 return {ok:true,state:{...state,food:{...state.food,[id]:state.food[id]-1},petCare:{...care,hunger:Math.min(100,care.hunger+food.fill),updatedAt:at},careCount:state.careCount+1}};
}
export function toggleSleep(state,at=Date.now()){
 const next=settlePet(state,at);
 return {...next,petCare:{...next.petCare,sleeping:!next.petCare.sleeping}};
}

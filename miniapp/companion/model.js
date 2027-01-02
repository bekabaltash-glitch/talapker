import {regions,activities,addProgress,restoreDays,worldPoints,lightDone} from './world.js';
import {restoreTravel} from './travel.js';
import {FREE_THEMES,THEME_PRICES,DEFAULT_THEME,recordStudyDay,dayKey} from './needs-model.js';
export * from './needs-model.js';
export {catSVG} from './cat-art.js';
export const THEMES=[
 {id:'classic',name:'Бастапқы дизайн',mode:'light',bg:'#eff4f6',surface:'#ffffff',raised:'#e2ecf1',ink:'#10283a',muted:'#4b6373',line:'#d0dde5',accent:'#0b6386',on:'#ffffff',tint:'#d6eaf3',soft:'#d9f1e4',softInk:'#17654a',gold:'#855600',danger:'#b02f2a'},
 {id:'sky',name:'Көк аспан',mode:'light',bg:'#f5f8fe',surface:'#ffffff',raised:'#edf2fa',ink:'#182b43',muted:'#5a6c82',line:'#d8e2ef',accent:'#2464cc',on:'#ffffff',tint:'#e5efff',soft:'#dff3ea',softInk:'#27664f',gold:'#95621b',danger:'#b13c52'},
 {id:'apricot',name:'Жылы өрік',mode:'light',bg:'#fff8f1',surface:'#fffefd',raised:'#f8eee3',ink:'#3c2c28',muted:'#78645b',line:'#e9dace',accent:'#ad4f31',on:'#ffffff',tint:'#fde8dc',soft:'#e5eee2',softInk:'#466541',gold:'#94631e',danger:'#ad354a'},
 {id:'sea',name:'Теңіз',mode:'light',bg:'#f1f9f9',surface:'#ffffff',raised:'#e7f2f1',ink:'#193a3d',muted:'#526e70',line:'#cfe2e1',accent:'#087479',on:'#ffffff',tint:'#d9f0ee',soft:'#fff0cf',softInk:'#805c1e',gold:'#8c621b',danger:'#b73f51'},
 {id:'forest',name:'Орман',mode:'light',bg:'#f4f8f1',surface:'#ffffff',raised:'#eaf0e5',ink:'#263a2d',muted:'#5f7263',line:'#d6e1d1',accent:'#2d6c4c',on:'#ffffff',tint:'#dfedde',soft:'#f7edcf',softInk:'#795e26',gold:'#8c671c',danger:'#b23c50'},
 {id:'cherry',name:'Шие',mode:'light',bg:'#fff6f7',surface:'#ffffff',raised:'#faecef',ink:'#422b34',muted:'#7d606c',line:'#ecd7df',accent:'#a43a57',on:'#ffffff',tint:'#f9e0e8',soft:'#e5efec',softInk:'#3b6b5d',gold:'#91601b',danger:'#ad344c'},
 {id:'sand',name:'Құм және көк',mode:'light',bg:'#f8f3e9',surface:'#fffefa',raised:'#eee8dc',ink:'#273a48',muted:'#64727a',line:'#dfd9cc',accent:'#285f8b',on:'#ffffff',tint:'#e1edf5',soft:'#f7e7bf',softInk:'#805f23',gold:'#8b641a',danger:'#ad3d4d'},
 {id:'ocean',name:'Қою мұхит',mode:'dark',bg:'#122538',surface:'#1b354b',raised:'#254257',ink:'#f0f7fb',muted:'#b6cbd8',line:'#3e5b70',accent:'#61d8d0',on:'#10343b',tint:'#244d59',soft:'#3b4250',softInk:'#f5d7aa',gold:'#efcf91',danger:'#ffb5bf'},
 {id:'night',name:'Түнгі көк',mode:'dark',bg:'#171e30',surface:'#222d43',raised:'#2d3a53',ink:'#f2f6ff',muted:'#b8c7df',line:'#485773',accent:'#a6c5ff',on:'#182e50',tint:'#304663',soft:'#354e47',softInk:'#bbe6d3',gold:'#edd098',danger:'#ffb8c5'},
 {id:'cocoa',name:'Какао',mode:'dark',bg:'#292321',surface:'#39302b',raised:'#493c34',ink:'#fff7ed',muted:'#d2bdad',line:'#675348',accent:'#f0bb85',on:'#382419',tint:'#5b4232',soft:'#3d4b3e',softInk:'#c3e0ba',gold:'#efcb85',danger:'#ffb5b6'},
 {id:'mandarin',name:'Графит + мандарин',mode:'dark',bg:'#23262a',surface:'#2e3339',raised:'#3b424a',ink:'#f6f8fa',muted:'#c0c9d1',line:'#535d68',accent:'#ffb77a',on:'#3d291a',tint:'#554136',soft:'#304c49',softInk:'#b1e1d6',gold:'#f3d294',danger:'#ffb6c2'},
 {id:'clean',name:'Таза ақ',mode:'light',bg:'#fafbfc',surface:'#ffffff',raised:'#edf1f5',ink:'#263547',muted:'#627184',line:'#d9e0e8',accent:'#3c4f67',on:'#ffffff',tint:'#e8edf3',soft:'#e4f1e9',softInk:'#3d6951',gold:'#916a23',danger:'#b63f51'},
 {id:'mint',name:'Балғын жалбыз',mode:'light',bg:'#f1faf5',surface:'#ffffff',raised:'#e5f1e9',ink:'#213d32',muted:'#587265',line:'#cfe3d7',accent:'#246e58',on:'#ffffff',tint:'#daeee2',soft:'#fff0c9',softInk:'#805f21',gold:'#8b651e',danger:'#b83c50'},
 {id:'emerald',name:'Emerald Luxury',mode:'dark',bg:'#0a231e',surface:'#12362d',raised:'#1c463a',ink:'#f7f2e4',muted:'#baccc1',line:'#3d6556',accent:'#d9bd7c',on:'#172a23',tint:'#3b4a34',soft:'#215647',softInk:'#ddf2e4',gold:'#e7cc8d',danger:'#ffb8b4'}
];
// The dark side of the free classic design. It is a display mode, so it is not listed or sold as a palette.
export const CLASSIC_DARK={id:'classic',name:'Бастапқы дизайн',mode:'dark',bg:'#0e1b26',surface:'#172a38',raised:'#223a4b',ink:'#eaf3f8',muted:'#a6bccb',line:'#2f4859',accent:'#7cc4e4',on:'#0b2533',tint:'#1d4257',soft:'#1b4436',softInk:'#8fe0b8',gold:'#f2c66a',danger:'#ffaea6'};
export const APPEARANCES=['auto','light','dark'];
export function themeStyle(t){return ['bg','surface','raised','ink','muted','line','accent','on','tint','soft','softInk','gold','danger'].map(k=>`--${k}:${t[k]}`).join(';');}
export function levelInfo(value=0){const xp=Number.isSafeInteger(value)&&value>0?value:0;const level=Math.floor(Math.sqrt(xp/50))+1,from=50*(level-1)**2,to=50*level**2;return {xp,level,from,to,remaining:to-xp,progress:Math.min(100,Math.round((xp-from)/(to-from)*100))};}
export const levelTarget=n=>50*(n-1)**2;
export const freshState=(at=Date.now())=>({version:3,cityXP:0,worldDays:{},travel:{days:[],scene:-1},xp:0,coins:0,ownedThemes:[],petName:'Миу',petLook:'plain',careCount:0,classicDesignVersion:1,theme:DEFAULT_THEME,themeChoice:'default',defaultThemeRevision:1,motion:true,food:{kibble:3,fish:1,treat:0},petCare:{hunger:62,energy:48,sleeping:false,updatedAt:at},streak:{count:0,lastDay:null,days:[]},completed:[],history:[],best:{}});
export function restoreState(input,at=Date.now()){
 const base=freshState(at);if(!input||![2,3].includes(input.version))return base;
 const int=(v,fallback,max=1000000)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:fallback;
 const ownedThemes=[...new Set(Array.isArray(input.ownedThemes)?input.ownedThemes.filter(id=>THEME_PRICES[id]!==undefined):[])];
 const xp=int(input.xp,base.xp),looks=['plain','scarf','explorer','scholar'],unlock={plain:1,scarf:3,explorer:6,scholar:10};
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&d<=dayKey(at);
 const streak=input.streak&&validDay(input.streak.lastDay)?{count:int(input.streak.count,0,10000),lastDay:input.streak.lastDay,days:[...new Set((Array.isArray(input.streak.days)?input.streak.days:[]).filter(validDay))].slice(-31)}:base.streak;
 const care=input.petCare||{},food=input.food||{};
 const allowedTheme=input.theme==='classic'||FREE_THEMES.includes(input.theme)||ownedThemes.includes(input.theme);
 // Restore the classic base once; subsequent explicit choices and existing purchases remain available.
 const customTheme=input.classicDesignVersion===1&&allowedTheme&&(input.themeChoice==='custom'||(!input.themeChoice&&input.theme!=='sky'));
 const selectedTheme=input.classicDesignVersion!==1?DEFAULT_THEME:customTheme?input.theme:input.defaultThemeRevision===1&&allowedTheme?input.theme:DEFAULT_THEME;
 return {...base,version:3,cityXP:int(input.cityXP,0),worldDays:restoreDays(input.worldDays),travel:restoreTravel(input.travel),xp,coins:int(input.coins,base.coins),ownedThemes,
  petName:typeof input.petName==='string'&&input.petName.trim()?input.petName.trim().slice(0,18):base.petName,
  petLook:looks.includes(input.petLook)&&unlock[input.petLook]<=levelInfo(xp).level?input.petLook:levelInfo(xp).level>=3?'scarf':'plain',
  careCount:int(input.careCount,0),motion:input.motion!==false,
  classicDesignVersion:1,theme:selectedTheme,themeChoice:customTheme?'custom':'default',defaultThemeRevision:1,
  food:{kibble:int(food.kibble,base.food.kibble,999),fish:int(food.fish,base.food.fish,999),treat:int(food.treat,base.food.treat,999)},
  petCare:{hunger:Number.isFinite(care.hunger)&&care.hunger>=0&&care.hunger<=100?care.hunger:62,energy:Number.isFinite(care.energy)&&care.energy>=0&&care.energy<=100?care.energy:48,sleeping:care.sleeping===true,updatedAt:Number.isFinite(care.updatedAt)&&care.updatedAt>0?Math.min(at,care.updatedAt):at},streak,
  completed:Array.isArray(input.completed)?input.completed.filter(s=>typeof s==='string').slice(-100):[],
  history:Array.isArray(input.history)?input.history.filter(r=>r&&typeof r.id==='string').slice(0,20):[],best:input.best&&typeof input.best==='object'?input.best:{}
 };
}
export const PUZZLE_KINDS=Object.freeze(['pattern','word','sum']);
export const PUZZLE_ROUNDS=5;
export const PUZZLE_COIN_THRESHOLD=3;

export function awardRun(state,run,{replay=false}={}){
 const puzzle=PUZZLE_KINDS.includes(run?.kind);
 // Pending offline wins from v91 still count once when the learner reconnects.
 const legacyWin=replay&&run?.kind==='mafia'&&/^mafia:[A-HJ-NP-Z2-9]{8}$/.test(run.id)&&run.score===1&&run.xp===40;
 const external=legacyWin||Object.hasOwn(activities,run?.kind),region=Object.hasOwn(regions,run?.kind)?regions[run.kind]:null;
 if(run?.id&&(state.completed.includes(run.id)||run.kind==='light'&&lightDone(state,run.at)))return {state,gained:0,coinsGained:0,levelledUp:false};
 if(!run||typeof run.id!=='string'||!run.id||run.id.length>180||
  (!external&&!region&&!puzzle&&!['sprint','memory','maze'].includes(run.kind))||
  !Number.isInteger(run.xp)||run.xp<0||run.xp>500||
  (external&&!legacyWin&&run.xp!==worldPoints(run.kind,run.score))||
  (region&&(state.xp<region.need||run.xp!==region.xp))||
  (puzzle&&(!Number.isInteger(run.score)||run.score<0||run.score>PUZZLE_ROUNDS)))throw new Error('Invalid run reward');
 const at=run.at||Date.now(),before=levelInfo(state.xp);
 const {worldDays,bonus}=addProgress(state,{...run,at});
 const game=!external||legacyWin||run.kind==='light';
 const extra=game&&run.centre===true?Math.floor(run.xp/10):0;
 const cityXP=Math.min(1000000,(state.cityXP||0)+(game?run.xp+extra:0));
 const xp=Math.min(1000000,state.xp+run.xp+bonus+extra),gained=xp-state.xp;
 const coinsGained=!external&&(!puzzle||run.score>=PUZZLE_COIN_THRESHOLD)?20:0;
 const streak=!['travel','light'].includes(run.kind)&&(!puzzle||run.score>0)?recordStudyDay(state.streak,at):state.streak;
 const next={...state,cityXP,xp,worldDays,coins:Math.min(1000000,state.coins+coinsGained),streak,
  completed:[...state.completed,run.id].slice(-100),
  history:[{id:run.id,kind:run.kind,score:run.score,xp:gained,bonus,coins:coinsGained,at},...state.history].slice(0,20)};
 return {state:next,gained,extra,bonus,coinsGained,levelledUp:levelInfo(xp).level>before.level};
}
export function shuffle(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function sprintQuestions(random=Math.random){return Array.from({length:5},(_,i)=>{const a=3+Math.floor(random()*10),b=2+Math.floor(random()*8),multiply=i%2===0,answer=multiply?a*b:a+b;const values=shuffle([answer,answer+2,answer-1,answer+5],random);return {id:'math-'+i,text:`${a} ${multiply?'×':'+'} ${b} = ?`,answer,options:values};});}
export const MEMORY_PAIRS=[['7 × 8','56'],['9²','81'],['√64','8'],['36 ÷ 4','9'],['25 + 17','42'],['60 − 14','46']];
export function memoryDeck(random=Math.random){return shuffle(MEMORY_PAIRS.flatMap(([a,b],i)=>[{id:'m'+i+'a',pair:i,label:a},{id:'m'+i+'b',pair:i,label:b}]),random);}
export const MAZE=['#######','#S..#.#','###.#.#','#...G.#','#.###.#','#...#E#','#######'];
export const GATE={text:'8 × 7 = ?',options:[54,56,63,64],answer:56};
export function moveMaze(game,dx,dy){if(![[0,-1],[0,1],[-1,0],[1,0]].some(([x,y])=>x===dx&&y===dy))return {kind:'invalid',game};const x=game.x+dx,y=game.y+dy,cell=MAZE[y]?.[x];if(!cell||cell==='#')return {kind:'wall',game};if(cell==='G'&&!game.gateOpen)return {kind:'gate',game,pending:{x,y}};const next={...game,x,y,moves:game.moves+1};return {kind:cell==='E'?'finish':'move',game:next};}
export function openMazeGate(game,pending,answer){if(Number(answer)!==GATE.answer)return {ok:false,game};if(!pending||MAZE[pending.y]?.[pending.x]!=='G')return {ok:false,game};return {ok:true,game:{...game,x:pending.x,y:pending.y,gateOpen:true,moves:game.moves+1}};}

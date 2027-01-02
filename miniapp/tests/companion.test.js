import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createCompanionUI} from '../companion/ui.js';
import {THEMES,FREE_THEMES,THEME_PRICES,freshState,restoreState,buyTheme,awardRun,feedPet,toggleSleep,petStatus,memoryDeck,moveMaze,openMazeGate,PUZZLE_KINDS,PUZZLE_ROUNDS} from '../companion/model.js';
import {puzzleAnswer,puzzleRounds} from '../companion/puzzles.js';
import {replayCompanionActions} from '../companion/sync.js';

test('restoring the classic design retains existing cat progress, inventory and purchases',()=>{
 const old={...freshState(),classicDesignVersion:0,theme:'emerald',themeChoice:'custom',ownedThemes:['emerald'],coins:128,xp:470,petName:'Мияу',food:{kibble:2,fish:2,treat:1}};
 const restored=restoreState(old);assert.equal(restored.theme,'classic');assert.equal(restored.coins,128);assert.equal(restored.xp,470);assert.equal(restored.petName,'Мияу');assert.deepEqual(restored.food,old.food);assert.deepEqual(restored.ownedThemes,['emerald']);
});
test('classic base is free, with four additional free themes and nine priced choices',()=>{
 assert.equal(freshState().theme,'classic');assert.equal(freshState().coins,0);assert.equal(freshState().xp,0);assert.equal(FREE_THEMES.length,4);assert.equal(Object.keys(THEME_PRICES).length,9);assert.equal(THEMES.length,14);assert.equal(buyTheme(freshState(),'classic').spent,0);
});
test('theme purchases and completed rounds cannot charge or award twice',()=>{
 const one=buyTheme({...freshState(),coins:320},'emerald');assert.equal(one.state.coins,80);assert.equal(buyTheme(one.state,'emerald').state.coins,80);
 const run={id:'finished-once',kind:'memory',score:6,xp:80},first=awardRun(one.state,run);assert.equal(first.state.coins,100);assert.equal(awardRun(first.state,run).state.coins,100);
});
test('cat care consumes inventory without earning currency and recovers energy during sleep',()=>{
 const at=Date.now(),state=freshState(at),fed=feedPet(state,'kibble',at);assert.equal(fed.state.food.kibble,2);assert.equal(fed.state.coins,state.coins);assert.equal(fed.state.xp,state.xp);
 const sleeping=toggleSleep(fed.state,at);assert.equal(feedPet(sleeping,'fish',at).error,'sleeping');assert.equal(petStatus(sleeping,at+3*60000).energy,72);assert.equal(restoreState(sleeping).petCare.sleeping,true);
});
test('memory keeps six pairs and the maze bridge still requires the correct answer',()=>{
 const cards=memoryDeck();assert.equal(cards.length,12);for(let pair=0;pair<6;pair++)assert.equal(cards.filter(c=>c.pair===pair).length,2);
 let game={x:1,y:1,moves:0,gateOpen:false};for(const [x,y]of [[1,0],[1,0],[0,1],[0,1]])game=moveMaze(game,x,y).game;
 const gate=moveMaze(game,1,0);assert.equal(gate.kind,'gate');assert.equal(openMazeGate(game,gate.pending,54).ok,false);assert.equal(openMazeGate(game,gate.pending,56).ok,true);
});
test('switching Telegram owners loads separate companion state',async()=>{
 const w=new Window({url:'http://localhost/'});w.setInterval=()=>1;w.document.body.innerHTML='<dialog id="modal"></dialog>';
 w.localStorage.setItem('talapker_companion_first',JSON.stringify({...freshState(),coins:111,petName:'Бірінші'}));w.localStorage.setItem('talapker_companion_second',JSON.stringify({...freshState(),coins:77,petName:'Екінші'}));
 let owner='first';const ui=createCompanionUI({env:w,icons:{},modal:w.document.querySelector('#modal'),owner:()=>owner,active:()=>false,render:()=>{},go:()=>{},openModal:()=>{},toast:()=>{}});
 assert.equal(ui.state.coins,111);owner='second';ui.view();assert.equal(ui.state.coins,77);assert.equal(ui.state.petName,'Екінші');owner='first';ui.view();assert.equal(ui.state.coins,111);assert.equal(ui.state.petName,'Бірінші');await w.happyDOM.abort();
});

test('"same as the phone" follows Telegram live, colours its bars and leaves a chosen palette alone',async()=>{
 const w=new Window({url:'http://localhost/'});w.setInterval=()=>1;w.document.body.innerHTML='<dialog id="modal"></dialog>';
 const bars={},events={};w.Telegram={WebApp:{platform:'android',colorScheme:'dark',isVersionAtLeast:()=>true,onEvent:(name,run)=>{events[name]=run;},setHeaderColor:c=>{bars.header=c;},setBackgroundColor:c=>{bars.page=c;},setBottomBarColor:c=>{bars.bottom=c;}}};
 w.localStorage.setItem('talapker_companion_second',JSON.stringify({...freshState(),theme:'sky',themeChoice:'custom'}));
 let owner='first';const ui=createCompanionUI({env:w,icons:{},modal:w.document.querySelector('#modal'),owner:()=>owner,active:()=>false,render:()=>{},go:()=>{},openModal:()=>{},toast:()=>{}}),root=w.document.documentElement;
 assert.equal(ui.appearance,'auto');assert.equal(root.dataset.mode,'dark');assert.deepEqual(bars,{header:'#0e1b26',page:'#0e1b26',bottom:'#172a38'});
 w.Telegram.WebApp.colorScheme='light';events.themeChanged();assert.equal(root.dataset.mode,'light');assert.equal(bars.header,'#eff4f6');
 ui.setAppearance('light');w.Telegram.WebApp.colorScheme='dark';events.themeChanged();assert.equal(root.dataset.mode,'light');
 ui.setAppearance('auto');assert.equal(root.dataset.mode,'dark');
 owner='second';ui.view();assert.equal(ui.appearance,null);assert.equal(root.dataset.palette,'sky');events.themeChanged();assert.equal(root.dataset.palette,'sky');
 await w.happyDOM.abort();
});

function correctTiles(kind,round){
 if(kind==='pattern')return [round.tiles.indexOf(round.answer)];
 if(kind==='word'){
  const used=new Set();
  return [...round.answer].map(letter=>{
   const index=round.tiles.findIndex((tile,index)=>tile===letter&&!used.has(index));
   used.add(index);
   return index;
  });
 }
 const indices=round.tiles.map((_,index)=>index);
 for(const a of indices)for(const b of indices.slice(a+1))for(const c of indices.slice(b+1)){
  if(round.tiles[a]+round.tiles[b]+round.tiles[c]===round.answer)return [a,b,c];
 }
 return [];
}

test('each new game generates five solvable rounds with distinct selectable positions',()=>{
 for(let seed=1;seed<=30;seed++){
  let randomState=seed;
  const random=()=>((randomState=randomState*16807%2147483647)/2147483647);
  for(const kind of PUZZLE_KINDS){
   const rounds=puzzleRounds(kind,random);
   assert.equal(rounds.length,PUZZLE_ROUNDS);
   for(const round of rounds){
    const answer=correctTiles(kind,round);
    assert.equal(answer.length,round.picks);
    assert.equal(new Set(answer).size,answer.length);
    assert.ok(answer.every(index=>Object.hasOwn(round.tiles,index)));
    assert.equal(puzzleAnswer(kind,round,answer),round.answer);
   }
  }
 }
});

test('new game actions support correction, reveal and a single shared reward',async()=>{
 const w=new Window({url:'http://localhost/'});
 w.setInterval=()=>1;
 w.document.body.innerHTML='<main></main><dialog id="modal"></dialog>';
 const root=w.document.querySelector('main');
 const render=()=>{root.innerHTML=ui.view();};
 const ui=createCompanionUI({env:w,icons:{},modal:w.document.querySelector('#modal'),
  owner:()=>null,active:()=>true,render,go:render,openModal:()=>{},toast:()=>{}});
 const action=(name,selector='')=>{
  const target=root.querySelector(`[data-companion-action="${name}"]${selector}`);
  assert.ok(target&&!target.disabled,name);
  ui.act({target,preventDefault(){}});
 };
 try{
  ui.open('games');
  assert.equal(root.querySelectorAll('.game-tile').length,6);
  for(const kind of PUZZLE_KINDS){
   action('start-'+kind);
   for(let index=0;index<PUZZLE_ROUNDS;index++){
    if(index===0){
     action('puzzle-reveal');
     action('puzzle-next');
     continue;
    }
    const round=ui.game.rounds[index],tiles=correctTiles(kind,round);
    if(kind==='word'&&index===1){
     action('puzzle-pick',`[data-tile="${tiles[0]}"]`);
     action('puzzle-undo');
    }
    if(kind==='pattern'&&index===1){
     action('puzzle-pick',`[data-tile="${(tiles[0]+1)%round.tiles.length}"]`);
     action('puzzle-check');
     assert.match(root.querySelector('.game-feedback').textContent,/Әлі дәл келмеді/);
    }
    for(const index of tiles)action('puzzle-pick',`[data-tile="${index}"]`);
    action('puzzle-check');
    action('puzzle-next');
   }
   assert.equal(ui.state.history[0].kind,kind);
   assert.equal(ui.state.history[0].score,4);
   assert.equal(ui.state.history[0].coins,20);
   ui.open('games');
  }
  assert.equal(ui.state.coins,60);
  const solved=ui.state.history[0],empty={id:'revealed',kind:'sum',score:0,xp:0,at:solved.at};
  const actions=[empty,solved,solved].map(run=>({kind:'run',at:run.at,run}));
  const initial=freshState();
  const fromReveal=replayCompanionActions(initial,actions.slice(0,1));
  assert.equal(fromReveal.coins,0);
  assert.equal(fromReveal.streak.count,0);
  assert.equal(replayCompanionActions(initial,actions).coins,20);
 }finally{await w.happyDOM.abort();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createCompanionUI} from '../companion/ui.js';
import {THEMES,FREE_THEMES,THEME_PRICES,freshState,restoreState,buyTheme,awardRun,feedPet,toggleSleep,petStatus,memoryDeck,moveMaze,openMazeGate} from '../companion/model.js';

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

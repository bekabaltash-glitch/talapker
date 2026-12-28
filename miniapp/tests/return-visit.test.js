import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {freshState,restoreState} from '../companion/model.js';
import {travelDay,trail,validWalk,journey} from '../companion/travel.js';
import {replayCompanionActions} from '../companion/sync.js';
import {parseNews} from '../../telegram-api/worker/unt-news.js';
import {editBulletins,createNews} from '../news.js';

test('daily trail is solvable, rejects duplicates and unlocks a scene in three separate days',()=>{
 const now=Date.now(),day=travelDay(now);
 for(let i=0;i<365;i++){
  const route=trail(day-i);
  assert.ok(route.length>=12&&validWalk(route,route));
 }
 const state=freshState();
 const events=[2,1,0].map(i=>({kind:'travel',at:now-i*86400000,walk:trail(day-i)}));
 const first=replayCompanionActions(state,[...events.slice(0,2),events[0],{...events[2],walk:[1,1]},{kind:'scene',at:now,id:0}]);
 assert.equal(journey(first).count,2);
 assert.equal(journey(first).scene,-1);
 const last=restoreState(replayCompanionActions(first,[...events,{kind:'scene',at:now,id:0}]));
 assert.equal(journey(last).unlocked,1);
 assert.equal(journey(last).scene,0);
 assert.equal(last.coins,state.coins);
 assert.deepEqual(last.streak,state.streak);
});
test('the official archive only supplies UNT links to the original site',()=>{
 const card=(host,category)=>`<div class="card h-100"><div class="post-date"> 18 декабря, 2026</div><h5 class="card-title"><a href="https://${host}/?custom_news_section=unt&#038;lang=kk"><b>ҰБТ</b></a></h5><div class="post-category"> ${category}</div></div>`;
 const result=parseNews(card('testcenter.kz','ҰБТ')+card('testcenter.kz','ПББ')+card('other.test','ҰБТ'));
 assert.deepEqual(result,[{title:'ҰБТ',at:Date.UTC(2026,11,18),source:'https://testcenter.kz/?custom_news_section=unt&lang=kk'}]);
});
test('news rejects stale edits and invalid links, applies subject filters and separates saved items by owner',async()=>{
 const post={id:'article',title:'Тақырып',body:'Емтихан',subject:'biology'};
 const rows=editBulletins([],post);
 assert.throws(()=>editBulletins(rows,post));
 assert.throws(()=>editBulletins(rows,{...post,source:'javascript:alert(1)'},rows[0]));
 const hidden=editBulletins(rows,{...post,hidden:true},rows[0]);
 assert.throws(()=>editBulletins(hidden,post,rows[0]));
 const store=new Map();
 let uid='first',subject='math';
 const news=createNews({read:(k,d)=>store.get(k)||d,write:(k,v)=>store.set(k,v),owner:()=>uid,subjects:()=>[subject],
  esc:s=>s,icon:()=>'',dateLabel:()=>'',loadPosts:async()=>rows,loadOfficial:async()=>[],paint:()=>{}});
 await news.refresh();
 assert.doesNotMatch(news.view(),/Тақырып/);
 subject='biology';
 news.act('news-save','article');
 news.act('news-filter','saved');
 assert.match(news.view(),/Тақырып/);
 uid='second';
 assert.doesNotMatch(news.view(),/Тақырып/);
});

test('stories only mark viewed revisions and stay in the active category',async()=>{
 const win=new Window(),modal=win.document.createElement('dialog'),store=new Map();
 win.document.body.append(modal);
 const post={id:'a',subject:'physics',title:'Күш',body:'Ньютон заңдары',pinned:true};
 let rows=editBulletins([],post);
 const news=createNews({read:(k,d)=>store.get(k)||d,write:(k,v)=>store.set(k,v),owner:()=>'student',subjects:()=>['physics'],
  esc:s=>s,icon:()=>'',dateLabel:()=>'',loadPosts:async()=>rows,loadOfficial:async()=>[],paint:()=>{},modal,
  open:html=>{modal.innerHTML=html;if(!modal.open)modal.showModal();},close:()=>modal.close()});
 await news.refresh();
 news.act('news-filter','mine');
 news.act('news-open','a');
 assert.equal(modal.querySelector('#modal-title').textContent,post.title);
 assert.deepEqual(store.get('news_student').seen,[rows[0].revision]);
 news.act('news-save','a');
 news.act('news-next');
 assert.equal(modal.open,false);
 assert.match(news.view(),/data-id="a" data-new="false"/);
 assert.doesNotMatch(news.teaser(),/data-id="a"/);
 rows=editBulletins(rows,{...post,body:'Жаңартылды'},rows[0]);
 await news.refresh(true);
 news.act('news-filter','saved');
 assert.match(news.view(),/data-id="a" data-new="true"/);
 news.act('news-open','a',true);
 news.act('news-next');
 assert.ok(modal.querySelector('a').href.startsWith('https://testcenter.kz/'));
 news.act('news-prev');
 assert.equal(modal.querySelector('.story-copy p').textContent,'Жаңартылды');
 win.close();
});

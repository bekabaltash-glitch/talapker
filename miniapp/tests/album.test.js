import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeAlbum,albumViewModel,newAwards,quizAlbum} from '../album.js';
import {merge,pack,record} from '../planner.js';
import {SUBJECTS,COMBINATIONS} from '../model.js';
import {createAlbumUI} from '../album-ui.js';

const subjects=['history','reading','mathLiteracy','mathematics','informatics'];
const at=Date.parse('2026-12-28T18:59:59Z');
const row=(completedAt,score=9,subject='history')=>({
 id:'x'+completedAt,mode:'subject',unanswered:0,correct:score,incorrect:10-score,maximum:10,
 score,completedAt,subjects:[{subject,score,maximum:10}]
});
const quiz={day:20800,journeyStep:2,maximum:10,score:8,seconds:90,answered:Array(10).fill(true)};
const model=album=>albumViewModel(album,subjects);
test('Album uses the best score per Almaty day and does not double count offline replays',()=>{
 const a=mergeAlbum(null,null,[row(at),row(at-5000,8),row(at+1000)]);
 const b=mergeAlbum(null,null,[row(at),row(at+86401000)]);
 assert.equal(model(a).owned,2);
 const final=mergeAlbum(a,b);
 assert.equal(model(final).frames[0].id,'history');
 assert.deepEqual(mergeAlbum(b,a),final);
 assert.deepEqual(mergeAlbum(a,final),final);
 assert.deepEqual(newAwards(model(final),model(final)),[]);
 assert.equal(model(final).title,'Тарих білгірі');
 assert.equal(albumViewModel(final,['mathematics']).sets.find(s=>s.id==='history').active,false);
});
test('Empty, incomplete, malformed and tiny exercises cannot unlock cards',()=>{
 const r=row(at);
 const album=mergeAlbum({scores:{history:[[50,200],[0,100],null]},fastest:-1},null,[
  {...r,unanswered:1},{...r,maximum:4,score:4},{...r,subjects:[{subject:'history',maximum:4,score:4}]},
  {...r,subjects:[{subject:'history',maximum:5,score:6}]},row(at,5)
 ]);
 assert.equal(model(album).owned,0);
 assert.equal(model(album).earned,0);
 assert.deepEqual(quizAlbum({...quiz,answered:[true]}),{});
 assert.deepEqual(quizAlbum({...quiz,answered:Array(10).fill(false)}),{});
 assert.equal(model(mergeAlbum(quizAlbum({...quiz,score:7}))).earned,0);
 assert.equal(model(mergeAlbum(quizAlbum({...quiz,seconds:91}))).earned,0);
 assert.equal(model(mergeAlbum(quizAlbum(quiz))).title,'Жылдам ойлаушы');
 assert.equal(model(mergeAlbum(quizAlbum(quiz))).sets[0].owned,1);
 assert.equal(model(mergeAlbum(quizAlbum({...quiz,journeyStep:null}))).owned,0);
});
test('All six titles unlock from results and survive 50 newer tests, history packing and resync',()=>{
 let book=merge({album:quizAlbum(quiz)});
 const full={...row(at),score:130,maximum:140,mode:'full',correct:110,incorrect:10,
  subjects:subjects.map((subject,i)=>({subject,score:[19,9,9,46,47][i],maximum:[20,10,10,50,50][i]}))};
 for(let i=0;i<3;i++)book=record(book,{...full,id:'full'+i,completedAt:at+86400000*i});
 assert.equal(model(book.album).title,'130+ элитасы');
 assert.equal(model(book.album).earned,6);
 assert.equal(model(book.album).owned,15);
 const prior=book.album;
 for(let i=3;i<58;i++)book=record(book,row(at+i*86400000,1));
 assert.equal(book.rows.length,50);
 const loaded=merge(JSON.parse(JSON.stringify(pack(book))));
 assert.deepEqual(loaded.album,prior);
 assert.deepEqual(merge(loaded,book).album,prior);
 assert.equal(model(mergeAlbum(null,null,[{...full,mode:'quick'}])).earned,1);
});
test('Every combination has five sets and a unique emblem per subject',()=>{
 const gems=new Set();
 for(const pair of COMBINATIONS){
  const active=[...subjects.slice(0,3),...pair];
  const m=albumViewModel(mergeAlbum(),active);
  assert.equal(m.total,15);
  const ui=createAlbumUI({planner:{album:()=>m,owner:()=>''},icon:()=>'',read:()=>null});
  const html=ui.view();
  for(const s of active){
   assert.ok(html.includes(SUBJECTS[s]));
   gems.add(html.split('data-subject="'+s+'"')[1].split('transform="translate')[0].split('<path d="').at(-1));
  }
 }
 assert.equal(gems.size,Object.keys(SUBJECTS).length);
});

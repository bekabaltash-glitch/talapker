import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeArenaQuality} from '../../admin-site/arena-quality.js';
import {arenaCatalog} from '../../admin-site/arena-catalog.js';

test('quality statistics separate unsubmitted, incorrect and flagged questions',()=>{
 const keys=Object.keys(arenaCatalog).slice(0,10);
 const attempts=[
  ...Array.from({length:4},()=>({keys,marks:'wscccccccc'})),{keys,marks:'ccwwcccccc'},
  {keys:Array(10).fill(keys[0]),marks:'wwwwwwwwww'},
  {keys,marks:'xxxxxxxxxx'}
 ];
 const [first,second,third]=summarizeArenaQuality(attempts,[
  {question:keys[0],reason:'unclear'},{question:keys[1],reason:'wrong_key'},
  {question:keys[0],reason:'other'}
 ],arenaCatalog);
 assert.deepEqual([first.played,first.wrong,first.skipped,first.unclear,first.missedRate],[5,4,0,1,80]);
 assert.deepEqual([second.played,second.wrong,second.skipped,second.wrong_key,second.missedRate],[5,0,4,1,80]);
 assert.equal(third.missedRate,20);
 assert.equal(summarizeArenaQuality(attempts.slice(0,4),[],arenaCatalog)[0].missedRate,null);
});
test('the added drills appear in the Arena catalog for all three requested subjects',()=>{
 const counts={};
 for(const [subject] of Object.values(arenaCatalog))counts[subject]=(counts[subject]||0)+1;
 assert.equal(counts.kazakhLanguage,72);
 assert.equal(counts.russianLanguage,72);
 assert.equal(counts.worldHistory,74);
});

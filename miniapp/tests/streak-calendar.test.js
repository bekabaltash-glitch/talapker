import test from 'node:test';
import assert from 'node:assert/strict';
import {streakCalendar} from '../companion/streak-calendar.js';

const empty={count:0,lastDay:null,days:[]};
test('the week starts on Monday after midnight in Qyzylorda, not UTC',()=>{
 const days=streakCalendar(empty,Date.parse('2026-12-06T19:01:00Z'));
 assert.equal(days[0].key,'2026-12-07');
 assert.equal(days[0].today,true);
 assert.equal(days[6].key,'2026-12-13');
 assert.equal(days.filter(d=>d.today).length,1);
});
test('a week spans the year boundary while retaining completed dates',()=>{
 const days=streakCalendar({count:2,lastDay:'2027-01-01',days:['2026-12-31','2027-01-01']},Date.parse('2027-01-01T10:00:00Z'));
 assert.equal(days[0].key,'2026-12-28');
 assert.equal(days[6].key,'2027-01-03');
 assert.deepEqual(days.filter(d=>d.done).map(d=>d.date),[31,1]);
 assert.deepEqual(days.filter(d=>d.future).map(d=>d.date),[2,3]);
});
test('calendar rendering does not invent completion or mutate stored progress',()=>{
 const streak={count:1,lastDay:'2026-12-02',days:['2026-12-02','2026-12-05']},before=structuredClone(streak);
 const days=streakCalendar(streak,Date.parse('2026-12-02T10:00:00Z'));
 assert.deepEqual(days.filter(d=>d.done).map(d=>d.key),['2026-12-02']);
 assert.deepEqual(streak,before);
 assert.equal(streakCalendar(empty,Date.now()).some(d=>d.done),false);
});

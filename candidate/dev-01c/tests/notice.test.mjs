import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/reminder-plan.js';
import {now,vector,month,days,hours,km,compressed} from './notice-cases.mjs';
const {current,next}=bsReminderPlan;
const day=86400000;
test('P11 actual civil boundaries, mode switch and cancellation',()=>{
  for(const [mode,count] of [['ANY',1],['ALL',2]]) {
    const item=vector(mode);
    assert.equal(next([item],now),now+day*count);
    assert.equal(next([compressed(mode)],0),60000*count);
    assert.equal(current(item,now+day*count),2);
    assert.equal(next([item],now+day*count),now+day*(count+1));
    assert.equal(next([{...item,allowed:[false,false,false]}],now),null);
  }
  assert.equal(next([],now),null);
});
test('P03 P11 known counters only and incomplete ALL',()=>{
  for(const c of [hours,km]) {
    const met={[c.unit]:c.interval};
    assert.equal(next([vector('ANY',[c])],now),null);
    assert.equal(next([vector('ALL',[c,month])],now),null);
    assert.equal(next([vector('ALL',[c,month],{})],now),null);
    assert.equal(next([vector('ALL',[c,month],met)],now),now+day);
    assert.equal(next([vector('ANY',[c,month],{})],now),now+day);
    assert.equal(next([vector('ANY',[c,month],met)],now),now+2*day);
  }
});
test('P02 P11 shorter delivery lead cannot advance visible status',()=>{
  const item=vector('ANY',[{...days,warning:'4'}],{},{days:1});
  assert.equal(item.timeline[0].status,1);
  assert.equal(current(item,now),0);
  item.allowed[0]=true;
  assert.equal(next([item],now),now+day);
  assert.equal(current(vector('ANY',[hours],{h:'60'},{hours:1}),now),0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,zone} from './storage_fixture.mjs';
import {materialize} from '../public/service-core/migration-local.mjs';
import {proposal,reviewPlans} from '../public/service-core/plan-change.mjs';
import {noticeItem} from '../public/service-core/notification-policy.mjs';
import {evaluate} from '../public/service-core/evaluate.mjs';
const seed=fixture();
const g=JSON.parse(seed.data);
const id='cfg-fork-full';
for(const b of Object.values(g.bikes)){
  b.services.push({id,name:'full',hours:200,lastHours:90,lastDate:'2025-01-31'});
}
seed.data=JSON.stringify(g);
const run=(...commands)=>materialize('guest',seed,zone,commands.map((change,i)=>({change,id:'op'+i})));
const find=(r,n=0)=>r.model.bikes[n].plans.find(x=>x.plan.planId===id);
const original=run();
const suggest=(rule,bike=0)=>proposal(g.bikes[bike?'b':'a'],find(original,bike).plan,
  {k:'fork-full',...rule},1);
const cmd={...suggest({hours:125}),confirmed:true};
test('D1-R09 template changes are read-only and replay never consults current templates',()=>{
  const snapshot=JSON.stringify(original);
  for(const hours of [125,120,199]){
    assert.equal(suggest({hours}).rule.hours,hours);
    assert.equal(JSON.stringify(original),snapshot);
  }
  assert.equal(suggest({hours:200}),null);
  assert.deepEqual(run(),original);
  assert.equal(run().model.autoApply,false);
  const old={...cmd,catalogue:'archived-template-version'};
  assert.deepEqual(run(old),run(cmd));
});
test('D1-R07 R10 stale proposal after override, model, or mount is refused',()=>{
  for(const patch of [{planRevision:0},{mount:'changed'},{component:{}},{confirmed:false},
    {rule:{hours:-1,days:null,months:null}},{rule:{hours:10,days:10,months:null}}])
    assert.throws(()=>run({...cmd,...patch}));
  const edit={kind:'shell',bikeId:'a',fields:{equipment:{fork:{type:'air',model:'other'}}}};
  assert.throws(()=>run(edit,{...cmd,revision:2}));
  for(const mode of ['ANY','ALL']){
    const conditions=[['h','2000'],['km','100000000'],['d','7'],['month','1']].map(([unit,interval])=>({id:unit,unit,interval,origin:'user'}));
    const own={kind:'rules',bikeId:'a',planId:id,confirmed:true,conditions,mode,observe:true};
    const r=run(own);
    const item=find(r);
    assert.equal(proposal(JSON.parse(r.data).bikes.a,item.plan,{k:'fork-full',hours:125},2),null);
    assert.throws(()=>run(own,{...cmd,revision:2,planRevision:2}));
    const reading=r.model.bikes[0].projection.reading;
    const at=Date.parse('2025-02-28T12:00Z');
    const result=evaluate(item.plan,item.anchors,reading,at);
    assert.equal(result.status,mode==='ANY'?3:0);
    assert.equal(noticeItem({...item,reading},{},[true,true,true],at).timeline[0].status,result.status);
  }
});
test('D1-R06 R09 R19 calendar day and month, two profiles of bike, independent cycles',()=>{
  for(const n of [0,1])for(const rule of [{days:28},{hours:125,calendarMonths:1}]){
    const c={...suggest(rule,n),confirmed:true};
    const r=run(c);
    const b=r.model.bikes[n];
    const item=find(r,n);
    assert.deepEqual(item.anchors,find(original,n).anchors);
    assert.deepEqual(b.history,original.model.bikes[n].history);
    assert.deepEqual(r.model.bikes[1-n],original.model.bikes[1-n]);
    assert.deepEqual(b.plans[0],original.model.bikes[n].plans[0]);
    assert.deepEqual(reviewPlans(r.model,JSON.parse(r.data),g,[{change:c}]),[]);
    const at=Date.parse('2025-02-28T12:00Z');
    const reading=b.projection.reading;
    const result=evaluate(item.plan,item.anchors,reading,at);
    assert.equal(result.status,2);
    const line=noticeItem({...item,reading},{},[true,true,true],at).timeline;
    assert.equal(line[1].at,Date.parse('2025-02-28T23:00Z'));
    assert.equal(line[1].status,3);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture,change,zone} from './storage_fixture.mjs';
import {materialize} from '../public/service-core/migration-local.mjs';
import {adaptLegacyService} from '../public/service-core/legacy-138.mjs';
import {evaluate} from '../public/service-core/evaluate.mjs';
import {assessHistory} from '../public/service-core/history-projection.mjs';
const build=(...changes)=>materialize('guest',fixture(),zone,changes.map((change,i)=>({id:'op'+i,change})));
const bike=state=>state.model.bikes[0];
const plan=state=>bike(state).plans[0];
const when=Date.parse('2025-04-02T12:00Z');

test('B garage fixture: no invented service events or W1 changes',()=>{
  const data=readFileSync(new URL('../../../recovery/dev-01b/stage-b/przykladowy-garaz.json',import.meta.url),'utf8');
  const state=materialize('guest',{...fixture(),data,distance:{}},zone);
  assert.equal(state.data,data);
  assert.equal(bike(state).plans.length,7);
  assert.equal(bike(state).history.revisions.length,0);
  assert.equal(state.model.autoApply,false);
});

test('E10 parity with the original legacy-138 adapter, annual and hour boundaries',()=>{
  const source=fixture(); source.distance={};
  const b=JSON.parse(source.data).bikes.a;
  const old=adaptLegacyService(b,b.services[0],{timeZone:zone});
  const state=materialize('guest',source,zone);
  const w2=plan(state);
  assert.equal(w2.plan.mode,'ANY');
  assert.deepEqual(w2.plan.conditions,old.plan.conditions);
  assert.equal(w2.plan.cycleAnchorId,old.plan.cycleAnchorId);
  for (const date of ['2025-04-10','2026-03-09','2026-03-10','2026-03-11']) {
    const now=Date.parse(date+'T12:00Z');
    assert.deepEqual(evaluate(w2.plan,w2.anchors,bike(state).projection.reading,now),
      evaluate(old.plan,old.anchors,old.reading,now));
  }
});

test('U07 matching distance remains an observation; mismatch retains raw data',()=>{
  const state=build();
  const [a,b]=state.model.bikes.map(x=>x.plans[0]);
  assert.equal(a.anchors['distance-start'].kind,'observation');
  assert.equal(a.anchors['distance-start'].counters.km,'1010000000');
  assert.equal(b.anchors['distance-start'].counters.km,null);
  assert.deepEqual(b.legacy.distance,fixture().distance['["b","fork"]']);
  assert.ok(b.issues.includes('legacyDistanceCycleMismatch'));
  assert.equal(evaluate(b.plan,b.anchors,bike(state).projection.reading,when).conditions[0].status,0);
});

test('H06 original hours without km, confirmed observation from current km',()=>{
  const source=fixture(); source.distance={};
  const state=materialize('guest',source,zone,[{id:'n',change:{kind:'distance',bikeId:'a',planId:'fork',
    interval:'50000000',confirmed:true}}]);
  assert.equal(state.data,source.data);
  assert.equal(bike(state).history.revisions.find(e=>e.id==='s-20').counters.km,null);
  assert.equal(plan(state).anchors['distance-start'].counters.km,'1050000000');
  assert.equal(plan(state).anchors['distance-start'].kind,'observation');
  assert.equal(plan(state).anchors['service-baseline'].counters.km,undefined);
});

test('legacy custom days retained with independent km; W1 hours and W2 updated together',()=>{
  const km={kind:'distance',bikeId:'a',planId:'custom',interval:'1000000',confirmed:true};
  const state=build(km);
  const item=bike(state).plans[1];
  assert.equal(item.plan.override.kind,'replace');
  assert.equal(item.plan.mode,'ANY');
  assert.deepEqual(item.byUnit,{d:'d',km:'km'});
  const edited=build(km,{...km,kind:'interval',unit:'h',interval:'500'});
  assert.equal(JSON.parse(edited.data).bikes.a.services[1].hours,50);
  assert.deepEqual(bike(edited).plans[1].byUnit,{h:'h',km:'km'});
  assert.deepEqual(item.anchors,bike(edited).plans[1].anchors);
});

test('CR1 dependency: service, revised ride, tombstone, restore original projection',()=>{
  const ride={kind:'history',bikeId:'a',expected:0,event:{kind:'ride',id:'r-35',order:35,
    date:'2025-03-25',counters:{h:'10',km:'20000000'},title:'Trail'}};
  const edited={...ride,expected:1,event:{...ride.event,date:'2025-04-02'}};
  const rm={kind:'history',bikeId:'a',expected:2,remove:'r-35'};
  const a=build(change(),ride), b=build(change(),ride,edited), c=build(change(),ride,edited,rm);
  for (const [s,start,reading] of [[a,1070,1070],[b,1050,1070],[c,1050,1050]]) {
    assert.equal(plan(s).anchors['service-baseline'].counters.km,String(start*1e6));
    assert.equal(bike(s).projection.reading.counters.km,String(reading*1e6));
    assert.equal(bike(s).history.revisions.find(e=>e.id==='s-40').counters.km,'1050000000');
    assert.equal(JSON.parse(s.data).bikes.a.history.filter(e=>e.id==='s-40').length,1);
  }
  assert.equal(bike(c).history.revisions.at(-1).deleted,true);
  assert.deepEqual(c.model.bikes[1],build().model.bikes[1]);
  const undone=build(change(),{kind:'history',bikeId:'a',expected:1,remove:'s-40'});
  assert.equal(plan(undone).plan.cycleAnchorId,'s-20');
});

test('W2-only mounted plan ALL, qualified mount and missing hours, cost absent from W1',()=>{
  const mount={kind:'history',bikeId:'a',expected:0,event:{kind:'mount',id:'m',mountId:'front1',slotId:'front',
    date:'2025-03-20',order:1,confirmed:true,counters:{km:'1050000000'},sources:{km:'manual'}}};
  const rule={kind:'plan',bikeId:'a',planId:'new',scopeId:'full',actionId:'oil',mode:'ALL',
    mountId:'front1',slotId:'front',conditions:[{id:'d',unit:'d',interval:'30',startAtMount:true},
      {id:'km',unit:'km',interval:'100000000',startAtMount:true}]};
  const event=change('newEvent');
  Object.assign(event.event,{mountId:'front1',counters:{km:'1050000000'},scopes:[
    {planId:'new',scopeId:'full',actionId:'oil',confirmed:true,planRevision:3}]});
  const b=bike(build(mount,rule,event));
  const result=assessHistory(b.history,b.plans.at(-1).plan,when);
  assert.equal(result.plan.cycleAnchorId,'newEvent');
  assert.equal(result.plan.mode,'ALL');
  assert.equal(build(mount,rule,event).data,fixture().data);
  assert.throws(()=>build(mount,rule,{...event,event:{...event.event,mountId:'other'}}));
  assert.throws(()=>build(mount,{...rule,conditions:[rule.conditions[0],rule.conditions[0]]}));
});

test('reject malformed, excessive or unsafe commands without mutation',()=>{
  const seed=fixture();
  const saved=structuredClone(seed);
  for (const patch of [{date:'2025-02-29'},{id:'bad!key'},{note:'a'.repeat(12001)},
    {verified:true},{scopes:[]},{id:'c-10'},{title:'a'.repeat(61000)},{counters:{h:'-1'}}]) {
    const cmd=change(); Object.assign(cmd.event,patch);
    assert.throws(()=>materialize('guest',seed,zone,[{id:'x',change:cmd}]));
  }
  assert.deepEqual(saved,seed);
  assert.throws(()=>build({kind:'zone',timeZone:'Fake/Zone',confirmed:true}));
  assert.throws(()=>build({kind:'zone',timeZone:'UTC',confirmed:false}));
});

test('unusual legacy ID and missing counters retained for review, no zero',()=>{
  const source=fixture(),g=JSON.parse(source.data);
  g.bikes.a.services[0].id='legacy!ID';
  delete g.bikes.a.km;
  source.data=JSON.stringify(g);
  const state=materialize('guest',source,zone);
  assert.equal(state.data,source.data);
  assert.ok(state.model.issues.some(i=>i.reason==='localIdOnly'));
  assert.equal(bike(state).projection.reading.counters.km,null);
});

test('undo restores the matching W1 observation rather than inventing service km',()=>{
  const state=build(change(),{kind:'history',bikeId:'a',expected:1,remove:'s-40'});
  assert.deepEqual(plan(state).anchors['distance-start'],plan(build()).anchors['distance-start']);
  assert.equal(plan(state).anchors['service-baseline'].counters.km,null);
  assert.throws(()=>build({kind:'history',bikeId:'a',expected:1,remove:'s-20'}),/missingW1Fallback/);
});

test('missing or duplicate identities, cross-bike links and unsafe extensions rejected',()=>{
  for (const patch of [g=>g.bikes.a.id='b',g=>g.bikes.a.history.push(g.bikes.a.history[0]),
    g=>g.bikes.a.services.push(g.bikes.a.services[0]),g=>g.bikes.a.autoApply=true]) {
    const source=fixture(),g=JSON.parse(source.data);
    patch(g);source.data=JSON.stringify(g);
    assert.throws(()=>materialize('guest',source,zone));
  }
  assert.throws(()=>build({...change(),bikeId:'other'}),/unknownBike/);
  assert.throws(()=>build({kind:'distance',bikeId:'a',planId:'fork',interval:'100',confirmed:false}));
});

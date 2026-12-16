// C-R.1: contract + integration with B, no browser, storage or network.
import {test} from 'node:test';
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import assert from 'node:assert/strict';
import {startHistory, recordEvent, removeEvent, projectHistory, assessHistory}
  from '../public/service-core/history-projection.mjs';
import {toTicks} from '../public/service-core/units-calendar.mjs';
import {adaptLegacyService} from '../public/service-core/legacy-138.mjs';
import {evaluate} from '../public/service-core/evaluate.mjs';

const owner = {profileId:'guest', bikeId:'bike'};
const date = '2026-03-24', before = '2026-03-23', after = '2026-03-25';
const at = day => Date.parse(day + 'T12:00:00Z');
const ticks = (value, unit) => value == null ? null : toTicks(String(value),unit);
const pair = (h,km) => ({h:ticks(h,'h'),km:ticks(km,'km')});
const start = (h=45,km=1050,rides=[]) => startHistory({...owner,counters:pair(h,km),rides});
const ride = (id,day,h,km) => ({...owner,id,kind:'ride',date:day,order:1,counters:pair(h,km)});
const scope = name => ({planId:name,scopeId:name,actionId:'maintain',confirmed:true,
  planRevision:1,evidenceRef:null});
const service = (extra={}) => ({...owner,id:'s',kind:'service',date,order:1,
  counters:pair(40,1000),sources:{h:'manual',km:'manual'},scopes:[scope('small')],...extra});
const mount = (mountId,day=before,slotId='front') => ({...owner,id:'install-'+mountId,
  kind:'mount',mountId,slotId,date:day,order:0,confirmed:true,counters:pair(10,100),
  sources:{h:'manual',km:'manual'}});
const condition = (unit,n,w=0) => ({id:unit,unit,interval:ticks(n,unit),
  warning:ticks(w,unit==='month'?'d':unit),anchorId:'service-baseline'});
const km = condition('km',100,10), hours = condition('h',50,5);
const plan = {...owner,...scope('small'),mode:'ANY',timeZone:'Europe/Warsaw',conditions:[km]};
const part = {...plan,mountId:'new',slotId:'front'};
const assess = (state,changes={},day=after) => assessHistory(state,{...plan,...changes},at(day));
const drop = (state,id,rev=1,confirmed) => removeEvent(state,{...owner,id},rev,confirmed);
const restored = state => JSON.parse(JSON.stringify(state));
const used = (state,unit='km') => {
  const {assessment} = assess(state,{conditions:[unit==='km'?km:hours]});
  const remaining = assessment.conditions[0].remaining;
  assert.notEqual(remaining,null);
  return String(BigInt(unit==='km'?km.interval:hours.interval)-BigInt(remaining));
};
const base = () => recordEvent(start(),service());
const extraRide = ride('r',before,2,20);

test('H02 backfill preserves readings and corrects bases independently',()=>{
  const state = recordEvent(base(),extraRide);
  const {rows,reading} = projectHistory(state);
  assert.deepEqual(rows[1].original.counters,pair(40,1000));
  assert.deepEqual(rows[1].projected,pair(42,1020));
  assert.deepEqual(reading.counters,pair(47,1070));
  assert.equal(used(state),ticks(50,'km'));
  assert.equal(used(state,'h'),ticks(5,'h'));
});

test('H03 crossing the boundary and undo',()=>{
  const a = recordEvent(base(),extraRide);
  const b = recordEvent(a,{...extraRide,date:after},1);
  const c = recordEvent(b,extraRide,2);
  assert.deepEqual([a,b,c].map(x=>used(x)),[50,70,50].map(n=>ticks(n,'km')));
  for (const state of [a,b,c]) assert.deepEqual(projectHistory(state).reading.counters,pair(47,1070));
  assert.equal(assess(a).assessment.cycleId,assess(c).assessment.cycleId);
});

test('H04 remove existing rides on both sides and rebuild from revisions',()=>{
  const state = recordEvent(start(45,1050,[extraRide,ride('later',after,3,10)]),service());
  const first = drop(state,'r'), second = drop(first,'later');
  for (const [s,h] of [[state,5],[first,5],[second,2]]) {
    assert.equal(used(s,'h'),ticks(h,'h'));
    const url = new URL('../public/service-core/history-projection.mjs',import.meta.url);
    const code = `import {projectHistory} from '${url.href}';
      process.stdout.write(JSON.stringify(projectHistory(JSON.parse(process.argv[1]))));`;
    const rebuilt = execFileSync(process.execPath,['--input-type=module','-e',code,JSON.stringify(s)],{stdio:['ignore','pipe','pipe'],timeout:5000});
    assert.deepEqual(JSON.parse(rebuilt),projectHistory(s));
  }
  assert.deepEqual(projectHistory(second).rows[0].original.counters,pair(40,1000));
});

test('H05 same-day order, replay and ambiguous W1 distance',()=>{
  const a = ride('a',date,1,1), z = ride('z',date,2,2);
  const left = recordEvent(recordEvent(base(),a),z);
  const right = recordEvent(recordEvent(base(),z),a);
  right.revisions.reverse();
  assert.deepEqual(projectHistory(left),projectHistory(right));
  assert.deepEqual(projectHistory(left).rows.map(r=>r.original.id),['a','s','z']);
  assert.deepEqual(assess(left).anchors.s.counters,pair(41,1001));
  const legacy = recordEvent(start(),service({legacy:true,order:null,id:'s_100'}));
  const ambiguous = recordEvent(legacy,{...a,legacy:true,order:null,id:'r_100'});
  const earlier = recordEvent(ambiguous,{...z,legacy:true,order:null,id:'r_099'});
  assert.deepEqual(assess(earlier).anchors.s_100.counters,pair(42,null));
  assert.equal(assess(earlier).assessment.status,null);
});

test('H08 rollback only within the installed instance and qualified condition',()=>{
  let h = recordEvent(start(),mount('old','2026-01-01'));
  h = recordEvent(h,service({id:'archived',mountId:'old',date:'2026-01-02'}));
  h = recordEvent(h,mount('new'));
  h = recordEvent(h,service({mountId:'new'}));
  h = recordEvent(h,service({mountId:'new',id:'second',date:after}));
  assert.equal(assess(h,part).plan.cycleAnchorId,'second');
  h = drop(h,'second');
  assert.equal(assess(h,part).plan.cycleAnchorId,'s');
  h = drop(h,'s');
  assert.equal(assess(h,part).plan.cycleAnchorId,null);
  const mixed = assess(h,{...part,conditions:[{...km,startAtMount:true},{...hours,anchorId:'install-new'}]});
  assert.equal(mixed.plan.cycleAnchorId,'install-new');
  assert.equal(mixed.assessment.conditions[1].reason,'missingAnchor');
  assert.throws(()=>assess(h,{...part,mountId:'old'}),/inactive/);
});

test('H09 EUR cost correction and explicit tyre reversal',()=>{
  const initial = recordEvent(start(),mount('old','2026-01-01'));
  const paid = service({mountId:'old',cost:{amount:'12.30',currency:'EUR'}});
  const state = recordEvent(recordEvent(initial,paid),extraRide);
  const old = {...part,mountId:'old'};
  const cleared = recordEvent(state,{...paid,cost:null},1);
  assert.deepEqual(assess(state,old),assess(cleared,old));
  assert.deepEqual(cleared.revisions[1].cost,paid.cost);
  assert.equal(projectHistory(cleared).rows.at(-1).original.cost,null);
  const replaced = recordEvent(cleared,{...mount('new',after),name:'Tyre'});
  assert.throws(()=>drop(replaced,'install-new'),/confirm/);
  assert.throws(()=>drop(replaced,'install-new',1,'other'),/confirm/);
  assert.deepEqual(assess(drop(replaced,'install-new',1,'old'),old),assess(cleared,old));
});

test('H10 no implicit covers, one cost for explicitly confirmed scopes',()=>{
  const initial = recordEvent(recordEvent(start(),mount('new')),service({mountId:'new'}));
  const full = service({id:'full',date:after,mountId:'new',scopes:[scope('full')],covers:['small']});
  const state = recordEvent(initial,full);
  assert.deepEqual(assess(state,part),assess(initial,part));
  assert.equal(assess(state,{...part,...scope('full')}).plan.cycleAnchorId,'full');
  const both = recordEvent(initial,{...full,scopes:[scope('full'),scope('small')],cost:{amount:'5',currency:'PLN'}});
  const replay = {...both,revisions:[...both.revisions,...restored(both.revisions)]};
  for (const name of ['small','full']) assert.equal(assess(replay,{...part,...scope(name)}).plan.cycleAnchorId,'full');
  assert.equal(projectHistory(replay).rows.filter(r=>r.original.cost).length,1);
});

test('H13 tyre replacement does not perform Tubeless or reset another slot',()=>{
  let h = recordEvent(start(),mount('old'));
  h = recordEvent(h,mount('rear',before,'rear'));
  h = recordEvent(h,service({scopes:[scope('Tubeless')]}));
  const sealant = {...plan,...scope('Tubeless')};
  const rear = {...plan,mountId:'rear',slotId:'rear',conditions:[{...km,startAtMount:true}]};
  const next = recordEvent(h,mount('new',after));
  for (const p of [sealant,rear]) assert.deepEqual(assess(h,p),assess(next,p));
  assert.equal(assess(next,{...part,...scope('Tubeless')}).plan.cycleAnchorId,null);
});

for (const [name,rule,values,statuses] of [
  ['E01',hours,[144.9,145,149.9,150,150.1],[0,1,1,2,3]],
  ['E02',km,[1089.999999,1090,1100,1100.000001],[0,1,2,3]],
  ['E04',condition('h',50),[149.9,150,150.1],[0,2,3]]
]) test(name+' projected counter thresholds',()=>{
  const results = values.map(value=>{
    const state = rule.unit==='km'?start(100,value):start(value,1000);
    const h = recordEvent(state,service({counters:pair(100,1000)}));
    return assess(h,{conditions:[rule]}).assessment.status;
  });
  assert.deepEqual(results,statuses);
});

test('E03 civil dates across Warsaw DST',()=>{
  const days = ['2026-03-28','2026-03-29','2026-03-30','2026-03-31','2026-04-01'];
  assert.deepEqual(days.map(day=>assess(base(),{conditions:[condition('d',7,2)]},day).assessment.status),[0,1,1,2,3]);
});

test('E05 all four units with identical projected inputs',()=>{
  const conditions = [hours,condition('km',55,10),condition('d',32),condition('month',1)];
  for (const [mode,status,reason] of [['ANY',3,'month'],['ALL',0,'h']]) {
    const {assessment:a} = assess(base(),{mode,conditions},'2026-04-25');
    assert.deepEqual(a.conditions.map(c=>c.status),[0,1,2,3]);
    assert.equal(a.status,status);
    assert.deepEqual(a.reasons,[reason]);
  }
});

test('D01 original January anchor independently for both intervals',()=>{
  const state = recordEvent(start(),service({date:'2027-01-31'}));
  const due = [1,2].map(n=>assess(state,{conditions:[condition('month',n)]},'2027-02-01').assessment.conditions[0].dueDate);
  assert.deepEqual(due,['2027-02-28','2027-03-31']);
});
for (const [name,year,months,dates,statuses] of [
  ['D02','2028-01-31',1,['2028-02-28','2028-02-29','2028-03-01'],[1,2,3]],
  ['D03','2028-02-29',12,['2029-02-28','2029-03-01'],[2,3]]
]) test(name+' leap year',()=>{
  const state = recordEvent(start(),service({date:year}));
  const results = dates.map(d=>assess(state,{conditions:[condition('month',months,1)]},d).assessment);
  assert.deepEqual(results.map(r=>r.status),statuses);
  assert.equal(results[0].conditions[0].dueDate,dates.at(-2));
});

test('profile, bike, action and plan isolation with coincident IDs',()=>{
  for (const change of [{profileId:'uid1'},{bikeId:'b2'}]) {
    assert.throws(()=>recordEvent(base(),{...extraRide,...change}),/profile/);
    assert.throws(()=>assess(base(),change),/profile/);
    assert.throws(()=>removeEvent(base(),{...owner,...change,id:'s'},1),/profile/);
    const alien = {...owner,...change};
    const h = recordEvent(startHistory({...alien,counters:pair(20,300)}),service({...alien,counters:pair(10,200)}));
    assert.deepEqual(assess(h,alien).anchors.s.counters,pair(10,200));
  }
  for (const change of [{actionId:'other'},{planId:'other'},{scopeId:'other'}])
    assert.equal(assess(base(),change).assessment.status,null);
});

test('append-only correction, late service, deletion and stale replay',()=>{
  const late = service({id:'older',date:before,counters:pair(35,900),note:'original',method:'manual'});
  const h = recordEvent(base(),late);
  const saved = restored(h);
  const corrected = recordEvent(h,service({counters:pair(42,1010)}),1);
  assert.deepEqual(assess(corrected).anchors.s.counters,pair(42,1010));
  assert.deepEqual(corrected.revisions[0].counters,pair(40,1000));
  assert.equal(assess(h).plan.cycleAnchorId,'s');
  assert.equal(assess(drop(corrected,'s',2)).plan.cycleAnchorId,'older');
  assert.throws(()=>drop(corrected,'s',1),/stale/);
  const rows = projectHistory(h).rows;
  rows[0].original.note = 'modified';
  rows[0].projected.h = '0';
  assert.deepEqual(h,saved);
  assert.deepEqual(projectHistory({...corrected,revisions:corrected.revisions.toReversed()}),projectHistory(corrected));
  assert.throws(()=>projectHistory({...h,revisions:[...h.revisions,{...h.revisions[0],date:after}]}),/conflict/);
});

test('missing km has no fallback to current counters or prior service',()=>{
  const h = recordEvent(base(),service({id:'later',date:after,counters:pair(42,null)}));
  const result = assess(h,{conditions:[hours,km]});
  assert.equal(result.anchors.later.counters.km,null);
  assert.equal(result.assessment.complete,false);
  assert.equal(result.assessment.status,null);
  assert.equal(result.assessment.conditions[0].status,0);
  assert.equal(result.assessment.conditions[1].reason,'missingBaseline');
  const incomplete = recordEvent(base(),ride('unknown',after,1,null));
  assert.deepEqual(projectHistory(incomplete).reading.counters,pair(46,null));
});

test('invalid inputs, absent confirmation and incoherent readings fail closed',()=>{
  for (const change of [{date:'2025-02-29'},{order:null},{counters:{km:'-1'}},
    {counters:{h:'NaN'}},{sources:{}},{scopes:[]},{scopes:[{...scope('small'),confirmed:false}]},
    {scopes:[scope('small'),scope('small')]},{cost:{amount:'2'}}])
    assert.throws(()=>recordEvent(start(),service(change)),TypeError);
  assert.throws(()=>recordEvent(start(),{...mount('new'),confirmed:false}),/unconfirmed/);
  assert.equal(assess(recordEvent(start(30,999),service())).assessment.conditions[0].reason,'readingBelowBaseline');
  for (const conditions of [[],[km,km],[condition('h',0)]]) assert.equal(assess(base(),{conditions}).assessment.valid,false);
});

test('legacy B evaluation matches h projection on the same recorded ride correction',()=>{
  const state = recordEvent(base(),extraRide);
  const b = adaptLegacyService({id:'bike',hours:47,km:1070},
    {id:'small',hours:50,lastDate:date,lastHours:42,lastEventId:'s'},{timeZone:plan.timeZone});
  const reference = evaluate(b.plan,b.anchors,b.reading,at(after));
  const actual = assess(state,{conditions:[hours]}).assessment;
  assert.equal(reference.valid,true);
  assert.equal(actual.status,reference.status);
  assert.equal(actual.conditions[0].remaining,reference.conditions[0].remaining);
  assert.equal(actual.conditions[0].remaining,'450');
});

test('correction of a single measurement preserves the other offset and original evidence',()=>{
  const cost = {amount:'20.00',currency:'EUR'};
  const performed = service({cost,scopes:[{...scope('small'),evidenceRef:'synthetic-v1'}]});
  const h = recordEvent(recordEvent(start(),performed),extraRide);
  const changed = recordEvent(h,{...performed,counters:pair(41,1000)},1);
  assert.deepEqual(assess(changed).anchors.s.counters,pair(41,1020));
  assert.deepEqual(changed.revisions[0].counters,pair(40,1000));
  performed.scopes[0].evidenceRef = 'changed';
  cost.amount = '0';
  assert.equal(changed.revisions[0].scopes[0].evidenceRef,'synthetic-v1');
  assert.equal(changed.revisions[0].cost.amount,'20.00');
  const moved = recordEvent(changed,{...changed.revisions.at(-1),date:'2026-03-20'},2);
  assert.deepEqual(assess(moved).anchors.s.counters,pair(41,1000));
  assert.equal(moved.revisions[0].date,date);
});

test('same-day keys precede lexical ID, duplicate seeds, amount edits and deletion replay',()=>{
  const earlier = {...ride('z',date,1,1),order:0};
  const h = recordEvent(start(45,1050,[earlier,restored(earlier)]),service());
  const changed = recordEvent(h,{...earlier,counters:pair(2,3)},1);
  assert.deepEqual(assess(changed).anchors.s.counters,pair(41,1002));
  assert.equal(used(changed),ticks(50,'km'));
  const removed = drop(changed,'z',2);
  assert.equal(used(removed),ticks(50,'km'));
  assert.deepEqual(projectHistory({...removed,revisions:[...removed.revisions,...removed.revisions]}),
    projectHistory(removed));
  assert.throws(()=>drop(removed,'z',2),/stale/);
  assert.throws(()=>recordEvent(removed,earlier,3),/identity/);
});

test('mount identity survives metadata corrections and cannot be reused',()=>{
  const m = mount('new');
  const state = recordEvent(recordEvent(start(),m),service({mountId:'new'}));
  const renamed = recordEvent(state,{...m,name:'corrected',year:2026},1);
  assert.deepEqual(assess(state,part),assess(renamed,part));
  assert.throws(()=>recordEvent(state,{...m,id:'another',slotId:'rear'}),/reused/);
  assert.throws(()=>recordEvent(state,{...m,slotId:'rear'},1),/identity/);
  assert.throws(()=>assess(state,{...part,slotId:'rear'}),/inactive/);
  assert.throws(()=>assess(state,{conditions:null}),/conditions/);
  assert.throws(()=>projectHistory({...state,revisions:[...state.revisions,{...m,id:'fake',revision:2}]}));
});

test('synthetic B garage remains intact after projecting and removing a ride',()=>{
  const fixture = new URL('../../../recovery/dev-01b/stage-b/przykladowy-garaz.json',import.meta.url);
  const garage = JSON.parse(readFileSync(fixture,'utf8'));
  const snapshot = restored(garage);
  const bike = garage.bikes[garage.activeBike];
  const state = start(bike.hours,bike.km);
  const performed = recordEvent(state,service());
  const cycle = recordEvent(performed,extraRide);
  assert.equal(used(cycle),ticks(11,'km'));
  assert.deepEqual(assess(drop(cycle,'r')),assess(performed));
  assert.deepEqual(garage,snapshot);
});

test('opening reading remains separate from projections, unknown installation cannot reset',()=>{
  const counters = pair(45,1050);
  const state = startHistory({...owner,counters,sources:{h:'manual',km:'manual'}});
  counters.km = '0';
  const projected = recordEvent(state,extraRide);
  assert.deepEqual(projected.opening.counters,pair(45,1050));
  assert.deepEqual(projectHistory(projected).reading.counters,pair(47,1070));
  assert.throws(()=>recordEvent(state,service({mountId:'unknown'})),/unknown installation/);
  assert.throws(()=>assess(state,{slotId:'front'}),/missing mount/);
});

test('missing km and unrecoverable legacy order never trigger a false green',()=>{
  const h = recordEvent(start(),service({id:'s_?',order:null,legacy:true}));
  const state = recordEvent(h,{...ride('r_?',date,2,20),order:null,legacy:true});
  assert.equal(assess(state).anchors['s_?'].counters.km,null);
  assert.equal(assess(state).anchors['s_?'].counters.h,ticks(40,'h'));
  assert.equal(assess(state).assessment.status,null);
  assert.equal(assess(state,{mode:'ALL',conditions:[hours,km]}).assessment.complete,false);
});

test('H11 confirmed covers, replay and obsolete evidence isolated',()=>{
  const initial=recordEvent(start(),mount('new'));
  const scopes=['full','small'].map(k=>({...scope(k),evidenceRef:'accepted-v2'}));
  const performed=service({mountId:'new',scopes,cost:{amount:'13',currency:'PLN'}});
  const state=recordEvent(initial,performed);
  const replay={...state,revisions:[...state.revisions,...restored(state.revisions)]};
  assert.deepEqual(projectHistory(replay),projectHistory(state));
  assert.equal(projectHistory(replay).rows.filter(r=>r.original.cost).length,1);
  for(const name of ['full','small'])
    assert.equal(assess(replay,{...part,...scope(name)}).plan.cycleAnchorId,'s');
  const stale=recordEvent(initial,service({mountId:'new',covers:['small'],
    scopes:[{...scope('full'),evidenceRef:'obsolete-v1'}]}));
  assert.deepEqual(assess(stale,part),assess(initial,part));
  assert.deepEqual(assess(replay,{...part,...scope('other')}),assess(initial,{...part,...scope('other')}));
});
